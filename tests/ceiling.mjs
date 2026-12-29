// How deep does it go? Hands that think ahead: they see everything a moment late, like a person, try out what they could do now in a copy of the
// battle, and do what comes out best. The further they think, the more they should win: then there is something to find out for years. And without
// one of the things they can do they should win less: then that thing is worth learning. Prints, checks nothing.
//   node tests/ceiling.mjs [battles 48] [skill=1] [late=14] [only=far,noblock] [group.key=value ...]     against the computer player
//   node tests/ceiling.mjs [battles 48] duel=line,nolet                    two who think ahead, one of them without that. 50%: it is worth nothing
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { Battle } from '../game/js/rip/sim/battle.js';
import { T } from '../game/js/rip/sim/rules.js';
import { set } from '../game/js/tuning.js';
import { Bot } from '../game/js/rip/cup/bot.js';
import { specOf } from '../game/js/rip/parts/catalogue.js';
import { ARENAS, BTN, PHASE, SAMPLES, blank } from '../game/js/rip/words.js';
const HANDS = {
  all: { say: 'thinks 0.53 s ahead, can do everything' },
  near: { far: 16, say: 'thinks 0.27 s ahead' },
  mid: { far: 26, say: 'thinks 0.43 s ahead' },
  far: { far: 54, say: 'thinks 0.9 s ahead' },
  noblock: { block: 0, say: 'never blocks' },
  nodash: { dash: 0, say: 'never dashes' },
  nolet: { let: 0, say: 'never lets go of the stick' },
  line: { round: 0, say: 'only straight in, straight back or nothing' },
};
const EVERY = 8, STYLES = ['pusher', 'rusher', 'waiter', 'dancer', 'gambler', 'mirror']; // prettier-ignore
const REST = { b: 0, x: 0, z: 0 };
function worth(b, seat, me0, o0) {
  const m = b.rippers[seat],
    o = b.rippers[1 - seat],
    foot = b.land.foot,
    edge = (r) => Math.max(0, Math.hypot(r.x, r.z) / foot - 0.8),
    gone = (r) => (r.gone || !r.alive || r.y < -0.5 ? 1 : 0);
  return m.whole - me0 - (o.whole - o0) + 1.5 * (gone(o) - gone(m)) + 0.25 * (edge(o) - edge(m)) + 0.06 * (o.scrape + o.tilt - m.scrape - m.tilt) + 0.0015 * (Math.min(30, o.open + o.thrown) - Math.min(30, m.open + m.thrown)) + 0.05 * (m.spin - o.spin); // prettier-ignore
}
const pair = (seat, mine, his) => (seat ? [his, mine] : [mine, his]);
// What the other one may be up to, and how likely that is: goes on as before, but turned with the two of them; comes straight in; blocks when it gets close
const MIND = [0.4, 0.35, 0.25];
const foe_ = { b: 0, x: 0, z: 0 };
function guess(c, seat, old, q) {
  const m = c.rippers[seat], o = c.rippers[1 - seat], x = m.x - o.x, z = m.z - o.z, d = Math.hypot(x, z) || 1; // prettier-ignore
  foe_.b = 0;
  if (q === 0 && old.at !== undefined) {
    const a = Math.atan2(z, x) + old.at;
    foe_.x = Math.round(old.l * Math.cos(a));
    foe_.z = Math.round(old.l * Math.sin(a));
    return foe_;
  }
  foe_.x = Math.round((127 * x) / d);
  foe_.z = Math.round((127 * z) / d);
  if (q === 2 && d < 0.3 + (((o.vx - m.vx) * x + (o.vz - m.vz) * z) / d) * 0.1) foe_.b = BTN.GUARD;
  return foe_;
}
/** one who thinks ahead. c: a battle of its own to try things out in. S: how the battle was, for the last so many ticks. did: what both have done */
function thinker(H, seat, c) {
  const far = H.far || 32,
    start = c.save();
  let plan = [], from = 0; // prettier-ignore
  return (b, S, did) => {
    const t = b.tick;
    if (b.phase === PHASE.RIP) return { b: b.phaseT < b.beat ? BTN.RIP : 0, x: 0, z: 0 };
    if (b.bag.lock) return { b: b.bag.lock < T.ripLock.time - T.ripLock.beat ? BTN.DASH : 0, x: 0, z: 0 };
    if (b.phase !== PHASE.FIGHT || b.freeze) return REST;
    if (t % EVERY === 0) {
      // what it saw a moment ago, and what must have become of it since: its own hands it knows, the other one goes on as it did
      const mine = did[seat], theirs = did[1 - seat], old = theirs[theirs.length - S.length] || REST;
      c.load(S[0]);
      for (let k = S.length - 1; k > 0; k--) c.step(pair(seat, mine[mine.length - k] || REST, guess(c, seat, old, 0)));
      c.save(start);
      const m = c.rippers[seat], o = c.rippers[1 - seat], a0 = Math.atan2(o.z - m.z, o.x - m.x), m0 = m.whole, w0 = o.whole, cold = m.dashCd, shut = m.guardCd; // prettier-ignore
      let best = -1e9;
      const go = (a) => (a === null ? [0, 0] : [Math.round(127 * Math.cos(a0 + a)), Math.round(127 * Math.sin(a0 + a))]),
        turns = H.round === 0 ? [0, Math.PI] : [0, 0.8, -0.8, 1.6, -1.6, 2.4, -2.4, Math.PI];
      const test = (first, long, second, btn = 0, at = 0) => {
        const p = [], u = go(first), w = go(second); // prettier-ignore
        for (let k = 0; k < far; k++) {
          const [x, z] = k < long ? u : w;
          p.push({ b: btn && k >= at && k < at + 2 ? btn : 0, x, z });
        }
        let v = 0;
        for (let q = 0; q < MIND.length; q++) {
          c.load(start);
          for (let k = 0; k < far && c.phase === PHASE.FIGHT; k++) c.step(pair(seat, p[k], guess(c, seat, old, q)));
          v += MIND[q] * worth(c, seat, m0, w0);
        }
        if (v > best + 1e-6) (best = v), (plan = p), (from = t);
      };
      for (const a of H.let === 0 ? turns : [null, ...turns]) {
        test(a, 9, 0);
        if (H.let !== 0) test(a, 9, null);
        if (H.let !== 0) test(a, 18, null);
        else test(a, 18, 0);
      }
      if (H.dash !== 0 && !cold) for (const a of H.round === 0 ? [0, Math.PI] : [0, 1.6, -1.6, Math.PI]) test(a, 9, 0, BTN.DASH, 0), a || test(0, 9, 0, BTN.DASH, 8); // prettier-ignore
      if (H.block !== 0 && !shut) for (const at of [0, 3, 6, 12]) test(0, at, 0, BTN.GUARD, at);
    }
    return plan[t - from] || REST;
  };
}
/** an input, and with it which way it points from the other one: so it can be carried on while both move */
function told(i, b, seat) {
  const r = b.rippers[seat], o = b.rippers[1 - seat]; // prettier-ignore
  return { ...i, l: Math.hypot(i.x, i.z), at: Math.atan2(i.z, i.x) - Math.atan2(o.z - r.z, o.x - r.x) };
}
/** H against F, or against the computer player when there is no F. They change seats every other battle */
function play(H, F, n, late, skill) {
  const spec = () => specOf({ ...SAMPLES[0], ...blank(), core: 'cat', bond: 0 }, { person: 'p02', cord: 'string' }),
    opt = () => ({ seed: 900 + n * 37, arena: ARENAS[(n >> 1) % ARENAS.length], specs: [spec(), spec()], rules: { toWin: 3 } }),
    b = new Battle(opt()), seat = n & 1, S = [], did = [[], []], out = { n: 0, won: 0 }, // prettier-ignore
    bot = F ? null : new Bot({ seat: 1 - seat, seed: n * 11 + 3, skill, style: STYLES[(n >> 1) % STYLES.length] }),
    me = thinker(H, seat, new Battle(opt())),
    foe = F ? thinker(F, 1 - seat, new Battle(opt())) : (x) => ({ ...bot.think(x) });
  while (b.winner < 0 && b.tick < 60 * 240) {
    const old = S.length > late ? S.shift() : undefined;
    S.push(b.save(old));
    const i = me(b, S, did), j = foe(b, S, did); // prettier-ignore
    did[seat].push(told(i, b, seat));
    did[1 - seat].push(told(j, b, 1 - seat));
    b.step(pair(seat, i, j));
    for (const e of b.events) if (e.type === 'finish') out.n++, (out.won += e.seat === 1 - seat);
  }
  out.battle = b.winner === seat;
  return out;
}
if (!isMainThread) {
  for (const [k, v] of workerData.sets) set(k, v);
  parentPort.on('message', ([H, n]) => parentPort.postMessage(workerData.duel ? play(HANDS.all, HANDS[H], n, workerData.late) : play(HANDS[H], null, n, workerData.late, workerData.skill)));
} else {
  const O = { late: 14, skill: 1 }, sets = []; // prettier-ignore
  let N = 48;
  for (const a of process.argv.slice(2)) {
    const [k, v] = a.split('=');
    if (v === undefined) N = +a;
    else if (k.includes('.')) sets.push([k, +v]);
    else O[k] = v;
  }
  const names = O.duel ? O.duel.split(',') : O.only ? ['all', ...O.only.split(',')] : Object.keys(HANDS),
    jobs = names.flatMap((h) => Array.from({ length: N }, (_, n) => [h, n])),
    S = Object.fromEntries(names.map((h) => [h, { n: 0, won: 0, b: 0 }]));
  jobs.sort((a, b) => a[1] - b[1]);
  await Promise.all(Array.from({ length: +(O.hands || 10) }, () => new Promise((ok, no) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: { duel: !!O.duel, late: +O.late, skill: +O.skill, sets } });
    let j = null;
    const next = () => ((j = jobs.shift()) ? w.postMessage(j) : (w.terminate(), ok()));
    w.on('message', (r) => { const s = S[j[0]]; (s.n += r.n), (s.won += r.won), (s.b += r.battle); next(); }).on('error', no); // prettier-ignore
    next();
  }))); // prettier-ignore
  if (O.duel) console.log(sets.map((q) => q.join('=')).join(' ') || 'as it is', '| who can do everything wins against: ' + names.map((h) => `${h} ${((100 * S[h].won) / S[h].n).toFixed(0)}% (${S[h].n})`).join('  ')), process.exit();
  console.log(`against the computer at ${O.skill}, ${N} battles each`);
  for (const h of names) console.log(`${((100 * S[h].won) / S[h].n).toFixed(0)}% of the rounds`.padStart(18), `${((100 * S[h].b) / N).toFixed(0)}% of the battles`.padStart(21), ' ' + h.padEnd(8), HANDS[h].say);
}
