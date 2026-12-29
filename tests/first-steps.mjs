// How do the first evenings go for somebody new? Simple hands with late eyes go the way a player goes: a few battles at home, then the alley, then the
// first city, against the people who really stand there, with the kindness the game really shows whoever loses (forFun, learnt). Prints, checks nothing.
//   node tests/first-steps.mjs [players 24] [hands=letgo,mash,taught,mix] [late=24] [core=schnauzer] [group.key=value ...]
// For each: battles won at home, then how many battles it takes to beat everybody of a region once (– : gave up after MOST), the longest run of losses.
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { Battle } from '../game/js/rip/sim/battle.js';
import { T } from '../game/js/rip/sim/rules.js';
import { set } from '../game/js/tuning.js';
import { Bot } from '../game/js/rip/cup/bot.js';
import { atHome, forFun, learnt } from '../game/js/rip/cup/rivals.js';
import { specOf, strengthOf } from '../game/js/rip/parts/catalogue.js';
import { NEIGHBOURS } from '../game/js/rip/folk/neighbours.js';
import { seatOf } from '../game/js/rip/folk/town.js';
import { rules } from '../game/js/rip/tour/rules.js';
import { PHASE, BTN, SAMPLES, blank } from '../game/js/rip/words.js';
import { hash } from '../game/js/sim/dmath.js';
const MOST = 40, // battles in a region, then this player has had enough
  HOME = ['p01', 'p02', 'p07', 'p10', 'p12', 'p16'];
/** q: d how far, eta seconds until they meet as the eye sees it, me, drag: it has seen the sparks. -> [stick towards them, buttons] */
const HANDS = {
  nothing: () => [0, 0],
  // any button, all the time, but the stick like everybody
  mash: (q) => [q.drag ? 0 : 1, q.t % 14 < 3 ? (q.t % 28 < 14 ? BTN.DASH : BTN.GUARD) : 0],
  dashes: (q) => [q.drag ? 0 : 1, q.t % 14 < 3 ? BTN.DASH : 0],
  letgo: (q) => [q.drag ? 0 : 1, 0],
  // what the first battle teaches: push, let go at the sparks, dash when near, block a dash that comes
  taught: (q) => [q.drag ? 0 : 1, q.run && q.d < 0.9 && q.t % 40 < 3 ? BTN.GUARD : q.d < 0.8 && q.d > 0.4 && !q.drag && q.luck < 0.5 && q.t % 20 < 3 ? BTN.DASH : 0],
  mix: (q) => [q.drag ? 0 : 1, q.luck < 0.34 ? (q.eta < 0.22 && q.t % 40 < 3 ? BTN.GUARD : 0) : q.luck < 0.67 && q.eta < 0.35 && q.t % 40 < 3 ? BTN.DASH : 0],
};
function battle({ hand, late, me, foe, seed, arena, hot }) {
  const q = foe.soft ? foe : forFun(foe, hot, strengthOf(foe.ripper, foe) - strengthOf(me)),
    b = new Battle({ seed, arena, specs: [specOf(me, { person: 'p02', cord: 'string' }), specOf(foe.ripper, { ...foe, person: foe.person?.rival?.shout || foe.person?.id || foe.person })], rules: { toWin: 3 } }), // prettier-ignore
    bot = new Bot({ seat: 1, seed: seed + 1, skill: q.skill, style: foe.style, gentle: foe.gentle ?? (q.gentle || 0), dozy: foe.dozy ?? (q.dozy || 0) }),
    past = [];
  let drag = -999;
  while (b.winner < 0 && b.tick < 60 * 400) {
    const r = b.rippers[0], o = b.rippers[1], i = { b: 0, x: 0, z: 0 }; // prettier-ignore
    past.push([o.x, o.z, o.vx, o.vz, o.dashT || o.dashW]);
    const t = b.tick;
    if (b.phase === PHASE.RIP) i.b = b.phaseT < b.beat + (hash(seed, b.round, 5) + hash(seed, b.round, 6) - 1) * 40 ? BTN.RIP : 0;
    else if (b.bag.lock) i.b = b.bag.lock < T.ripLock.time - T.ripLock.beat + (hash(seed, b.round, 9) - 0.5) * 16 ? BTN.DASH : 0;
    else if (b.phase === PHASE.FIGHT) {
      if (r.scrape > 0.15 && t - drag > late + 45) drag = t;
      const [x, z, vx, vz, run] = past[Math.max(0, past.length - 1 - late)],
        k = (0.7 * late) / 60,
        dx = x + vx * k - r.x,
        dz = z + vz * k - r.z,
        d = Math.hypot(dx, dz) || 1,
        near = ((r.vx - vx) * dx + (r.vz - vz) * dz) / d,
        [a, bt] = HANDS[hand]({ t, d, me: r, run, eta: (d - 0.3) / Math.max(0.6, near), drag: t - drag > late && t - drag < late + 40, luck: hash(seed, Math.floor(t / 70), 7) }); // prettier-ignore
      i.b = bt;
      i.x = Math.round((127 * dx * a) / d);
      i.z = Math.round((127 * dz * a) / d);
      const m = b.can(0, 2) ? 1 : b.can(0, 1) ? 1 : 0;
      if (hand !== 'nothing' && m && t % 30 < 2) i.b |= BTN.SPECIAL;
      if (hand !== 'nothing' && b.can(0, 3) && b.bag.fightT > 200 && t % 30 < 2) i.b |= BTN.SHOUT;
    }
    b.step([i, bot.think(b)]);
  }
  return b;
}
const mexico = (await import('../game/js/rip/cities/mexico/people.js')).LOCALS;
/** one player, from the first evening on */
function player({ hand, late, core, n }) {
  const me = { ...SAMPLES[0], ...blank(), core, bond: 0 },
    out = { home: 0, alley: 0, mexico: 0, run: 0, rounds: [0, 0], close: 0, all: 0 };
  let hot, seed = 1000 + n * 977, run = 0; // prettier-ignore
  const go = (foe, arena) => {
    const b = battle({ hand, late, me, foe, seed: (seed += 37), arena, hot }),
      won = b.winner === 0;
    me.bond += won ? 3 : 2;
    if (!foe.soft) hot = learnt(hot, won);
    run = won ? 0 : run + 1;
    out.run = Math.max(out.run, run);
    out.all++;
    out.rounds[0] += b.points[0];
    out.rounds[1] += b.points[1];
    if (Math.abs(b.points[0] - b.points[1]) === 1) out.close++;
    return won;
  };
  for (let i = 0; i < 6; i++) out.home += go(atHome(HOME[(i + n) % HOME.length], me), 'round');
  const region = (seats, arenas) => {
    let k = 0;
    for (const s of seats)
      do {
        if (k++ >= MOST) return MOST;
      } while (!go(s, arenas[k % arenas.length]));
    return k;
  };
  out.alley = region(NEIGHBOURS.map(seatOf).filter(Boolean).sort((a, b) => a.skill - b.skill), ['round']);
  // by then they have bought and improved a little: about the alley's strength (docs: 170)
  me.steps = { crown: 1, weight: 0, tip: 0 };
  out.mexico = out.alley >= MOST ? MOST : region(mexico.map((p) => rules.seat?.('mexico', p.id) || { person: p, ...p.rival, strength: 185 }), ['round', 'hill']);
  return out;
}
if (!isMainThread) {
  for (const [k, v] of workerData.sets) set(k, v);
  parentPort.postMessage(workerData.list.map(player));
} else {
  const O = { hands: 'mash,letgo,taught,mix', late: '24', core: 'schnauzer' }, sets = []; // prettier-ignore
  let N = 24;
  for (const a of process.argv.slice(2)) {
    const [k, v] = a.split('=');
    if (v === undefined) N = +a;
    else if (k.includes('.')) sets.push([k, +v]);
    else O[k] = v;
  }
  const jobs = [];
  for (const late of O.late.split(',')) for (const hand of O.hands.split(',')) jobs.push({ hand, late: +late });
  console.log('hand'.padEnd(9), 'late  home won  rounds   alley: battles (gave up)   mexico   longest losing run   3:2 or 2:3');
  const one = (j) =>
    new Promise((ok, no) => {
      const list = Array.from({ length: N }, (_, n) => ({ ...j, core: O.core, n }));
      new Worker(fileURLToPath(import.meta.url), { workerData: { list, sets } }).on('message', (r) => ok([j, r])).on('error', no);
    });
  const mid = (l) => l.slice().sort((a, b) => a - b)[l.length >> 1];
  let next = 0;
  const lane = async () => {
    while (next < jobs.length) {
      const [j, r] = await one(jobs[next++]),
        sum = (f) => r.reduce((a, q) => a + f(q), 0);
      console.log(j.hand.padEnd(9), String(j.late).padEnd(5), `${Math.round((100 * sum((q) => q.home)) / (6 * N))}%`.padEnd(9), `${Math.round((100 * sum((q) => q.rounds[0])) / sum((q) => q.rounds[0] + q.rounds[1]))}%`.padEnd(8), `${mid(r.map((q) => q.alley))} (${sum((q) => q.alley >= MOST)} of ${N})`.padEnd(26), String(mid(r.map((q) => q.mexico))).padEnd(8), String(mid(r.map((q) => q.run))).padEnd(20), `${Math.round((100 * sum((q) => q.close)) / sum((q) => q.all))}%`); // prettier-ignore
    }
  };
  await Promise.all([lane(), lane()]);
}
