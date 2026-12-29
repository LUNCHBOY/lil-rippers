// What is there to learn? One pair of hands that only steers in, and then the same hands with one thing more that somebody finds out after a week, a
// month or a year. Each must win more than without it: the same stick and two buttons, and more and more in them. Prints, checks nothing.
//   node tests/depth.mjs [battles 72] [only=let,punish] [with=let,punish] [late=14] [group.key=value ...]
// with: what these hands can do already. only: which one more to try. Against the computer player at .65, every style, equal parts, no moves
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { Battle } from '../game/js/rip/sim/battle.js';
import { T } from '../game/js/rip/sim/rules.js';
import { set } from '../game/js/tuning.js';
import { Bot } from '../game/js/rip/cup/bot.js';
import { specOf } from '../game/js/rip/parts/catalogue.js';
import { ARENAS, BTN, PHASE, SAMPLES, blank } from '../game/js/rip/words.js';
import { hash } from '../game/js/sim/dmath.js';
export const SKILLS = {
  let: 'lets go before it scrapes',
  brace: 'thrown: steers against the flight, not at the other one',
  rim: 'at the edge: steers back in',
  punish: 'dashes at whoever has no hands, scrapes or wobbles',
  react: 'blocks whatever comes in fast',
  exact: 'and blocks at the last moment, for a perfect one',
  bait: 'runs in, stops short of the block, then goes in',
  lock: 'hits the third slam of a lock on the beat',
  drop: 'waits up on the slope and comes down with it',
  wait: 'stays off while the other one leans in, comes when it stands up',
  runup: 'swings out first, to come in faster',
  side: 'comes in from the side, not head on',
  dodge: 'steps out of the way of a dash',
  late: 'leans in only just before they meet',
};
const STYLES = ['pusher', 'rusher', 'waiter', 'dancer', 'gambler', 'mirror'],
  KEYS = ['x', 'z', 'vx', 'vz', 'dashT', 'dashW', 'guardT', 'open', 'scrape', 'tilt', 'thrown', 'leanX', 'leanZ'];
// when these hands block: at anything that comes faster than so many m/s, so many seconds before it is there
const P = { fast: 2, react: 0.2, exact: 0.14 };
function play(can, n, late) {
  const spec = () => specOf({ ...SAMPLES[0], ...blank(), core: 'cat', bond: 0 }, { person: 'p02', cord: 'string' }),
    b = new Battle({ seed: 900 + n * 37, arena: ARENAS[n % ARENAS.length], specs: [spec(), spec()], rules: { toWin: 3 } }),
    bot = new Bot({ seat: 1, seed: n * 11 + 3, skill: 0.65, style: STYLES[Math.floor(n / ARENAS.length) % STYLES.length] }),
    past = [], out = { n: 0, won: 0, blocks: 0, perfect: 0, caught: 0, whiff: 0, at: 0 }; // prettier-ignore
  let rest = false;
  while (b.winner < 0 && b.tick < 60 * 300) {
    const [me, o] = b.rippers, i = { b: 0, x: 0, z: 0 }, t = b.tick; // prettier-ignore
    past.push(KEYS.map((k) => o[k]));
    if (b.phase === PHASE.RIP) i.b = b.phaseT < b.beat + (hash(n, b.round, 5) - 0.5) * 20 ? BTN.RIP : 0;
    else if (b.bag.lock) i.b = b.bag.lock < T.ripLock.time - T.ripLock.beat + (hash(n, b.round, 9) - 0.5) * (can.lock ? 6 : 24) ? BTN.DASH : 0;
    else if (b.phase === PHASE.FIGHT) {
      const it = Object.fromEntries(past[Math.max(0, past.length - 1 - late)].map((v, k) => [KEYS[k], v])),
        ahead = (0.7 * late) / 60,
        dx = it.x + it.vx * ahead - me.x,
        dz = it.z + it.vz * ahead - me.z,
        d = Math.hypot(dx, dz) || 1,
        X = dx / d,
        Z = dz / d,
        near = (me.vx - it.vx) * X + (me.vz - it.vz) * Z,
        eta = (d - 0.3) / Math.max(0.6, near),
        run = it.dashT || it.dashW,
        m = Math.hypot(me.x, me.z) || 1,
        lean = Math.hypot(me.leanX, me.leanZ),
        way = me.x * me.vz - me.z * me.vx > 0 ? 1 : -1,
        weak = it.open > 4 || it.scrape > 0.35 || it.tilt > 0.3 || it.thrown > 6,
        theirs = -(it.leanX * X + it.leanZ * Z); // how much of its edge it shows
      if (lean > 0.66) rest = true;
      if (lean < 0.35) rest = false;
      let x = X, z = Z; // prettier-ignore
      if (can.side && d > 0.45 && !weak) (x = X - 0.75 * way * Z), (z = Z + 0.75 * way * X);
      if (can.runup && d > 0.35 && d < 0.75 && near < 1 && !weak) (x = -me.z * way * 0.8 - X * 0.6), (z = me.x * way * 0.8 - Z * 0.6);
      if (can.wait && theirs > 0.6 && !weak && d < 0.9) (x = (-me.z * way) / m), (z = (me.x * way) / m);
      if (can.late && eta > 0.32 && !weak) x = z = 0;
      if (can.bait && !weak && d > 0.42 && d < 0.75 && near > 1 && !it.guardT && n % 1 === 0 && (t >> 5) % 3 === 0) (x = -X), (z = -Z);
      if (can.drop && !weak && !run && d > 0.5 && m < 0.6 && near < 1.5) (x = -X), (z = -Z);
      if (can.let && rest) x = z = 0;
      if (can.dodge && run && near > 1) (x = -Z * way), (z = X * way);
      if (can.brace && me.thrown > 3) (x = -me.vx), (z = -me.vz);
      if (can.rim && m > 0.78 && me.x * me.vx + me.z * me.vz > 0) (x = -me.x), (z = -me.z);
      const l = Math.hypot(x, z);
      if (l > 0.05) (i.x = Math.round((127 * x) / Math.max(1, l))), (i.z = Math.round((127 * z) / Math.max(1, l)));
      if (can.punish && weak && d < 1.1 && !me.dashCd && t % 8 < 3) (i.b |= BTN.DASH), (i.x = Math.round(127 * X)), (i.z = Math.round(127 * Z));
      if (can.react && -(it.vx * X + it.vz * Z) > P.fast && !me.guardCd && !me.dashT && eta < (can.exact ? P.exact : P.react)) i.b |= BTN.GUARD, (out.blocks += t !== out.at + 1), (out.at = t);
    }
    b.step([i, bot.think(b)]);
    for (const e of b.events) {
      if (e.type === 'finish') out.n++, (out.won += e.seat === 1);
      if (e.seat === 0 && e.type === 'guard') out.perfect += !!e.perfect, out.caught++;
      if (e.seat === 0 && e.type === 'whiff') out.whiff++;
    }
  }
  out.battle = b.winner === 0;
  return out;
}
if (!isMainThread) {
  for (const [k, v] of workerData.sets) k.startsWith('p.') ? (P[k.slice(2)] = v) : set(k, v);
  const s = { n: 0, won: 0, b: 0, perfect: 0, caught: 0, whiff: 0 };
  for (let n = 0; n < workerData.N; n++) {
    const r = play(workerData.can, n, workerData.late);
    (s.n += r.n), (s.won += r.won), (s.b += r.battle);
    for (const k of ['perfect', 'caught', 'whiff']) s[k] += r[k];
  }
  parentPort.postMessage(s);
} else {
  const O = { late: 14, with: '' }, sets = []; // prettier-ignore
  let N = 72;
  for (const a of process.argv.slice(2)) {
    const [k, v] = a.split('=');
    if (v === undefined) N = +a;
    else if (k.includes('.')) sets.push([k, +v]);
    else O[k] = v;
  }
  const has = O.with.split(',').filter(Boolean),
    list = [[], ...(O.only ? O.only.split(',') : Object.keys(SKILLS).filter((k) => !has.includes(k))).map((k) => (k === 'exact' ? ['react', k] : [k]))],
    one = (more) => new Promise((ok, no) => new Worker(fileURLToPath(import.meta.url), { workerData: { can: Object.fromEntries([...has, ...more].map((k) => [k, 1])), N, late: +O.late, sets } }).on('message', ok).on('error', no)),
    got = [];
  let next = 0;
  await Promise.all(Array.from({ length: 5 }, async () => { while (next < list.length) { const i = next++; got[i] = await one(list[i]); } })); // prettier-ignore
  const pc = (s) => (100 * s.won) / s.n;
  console.log(`hands that ${has.length ? 'can: ' + has.join(', ') : 'only steer in'}: ${pc(got[0]).toFixed(0)}% of the rounds, ${Math.round((100 * got[0].b) / N)}% of the battles`);
  got.slice(1).forEach((s, i) => console.log(`${pc(s) >= pc(got[0]) ? '+' : ''}${(pc(s) - pc(got[0])).toFixed(0)}`.padStart(5), `${pc(s).toFixed(0)}%`.padStart(5), list[i + 1].at(-1).padEnd(8), SKILLS[list[i + 1].at(-1)], s.caught || s.whiff ? `(blocked ${s.caught}, ${s.perfect} of them perfect, ${s.whiff} at nothing)` : '')); // prettier-ignore
}
