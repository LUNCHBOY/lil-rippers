// What does the ground change? The same battles, computer players with random parts, on each arena. Not one of the tests.
//   node tests/arena-field.mjs [seconds for each arena 8] [arena,arena ...] [ripMove.g=20 ...] [hill.hill.h=0.2 ...]
// Prints for each: how rounds end, how long, how fast, heavy hits, where they are, jumps, and which parts do better or worse than over all of them.
import { ARENAS, IDS, PHASE } from '../game/js/rip/words.js';
import { specOf } from '../game/js/rip/parts/catalogue.js';
import { Battle } from '../game/js/rip/sim/battle.js';
import { Bot } from '../game/js/rip/cup/bot.js';
import { build, shapeOf, SHAPES } from '../game/js/rip/arena/shape.js';
import { set } from '../game/js/tuning.js';
let secs = 8,
  list = ARENAS;
const own = {};
for (const a of process.argv.slice(2)) {
  const [k, v] = a.split('='),
    p = k.split('.');
  if (v !== undefined && ARENAS.includes(p[0])) {
    // another number in the table of shapes, only here
    let o = (own[p[0]] ||= structuredClone(SHAPES[p[0]]));
    for (const q of p.slice(1, -1)) o = o[q];
    o[p.at(-1)] = +v;
  } else if (v !== undefined) set(k, v);
  else if (+a) secs = +a;
  else list = a.split(',');
}
const STYLES = ['rusher', 'waiter', 'dancer', 'gambler', 'mirror'],
  SLOTS = ['crown', 'weight', 'tip', 'core'],
  all = {};
for (const arena of list) {
  let s = 11;
  const rand = () => (s = (s * 48271) % 2147483647) / 2147483647,
    pick = (l) => l[Math.floor(rand() * l.length)],
    land = own[arena] ? build(arena, own[arena]) : shapeOf(arena),
    A = (all[arena] = { n: 0, part: {}, how: {}, soon: {}, sec: [], v: [], heavy: 0, hop: 0, edge: 0, mid: 0, wall: 0, seen: 0, first: [], fast: 0 }), // prettier-ignore
    T0 = Date.now();
  while (Date.now() - T0 < secs * 1000) {
    const pair = [0, 1].map(() => ({ ...Object.fromEntries(Object.keys(IDS).map((k) => [k, pick(IDS[k])])), bond: 75 })), // prettier-ignore
      b = new Battle({ arena, seed: 1 + Math.floor(rand() * 1e9), specs: pair.map((r) => specOf(r, { person: 'p03', cord: r.cord })), rules: { toWin: 3 } }), // prettier-ignore
      bots = [0, 1].map((seat) => new Bot({ seat, seed: Math.floor(rand() * 1e9), skill: 0.6, style: pick(STYLES) }));
    if (own[arena]) b.land = land;
    let sec = 0,
      first = 0;
    const was = [1, 1];
    for (let t = 0; b.winner < 0 && t < 18000; t++) {
      b.step(bots.map((q) => q.think(b)));
      for (const e of b.events) {
        if (e.type === 'hit' && e.heavy) A.heavy++;
        if (e.type === 'hit' && !first) A.first.push((first = sec / 60 || 0.01));
        if (e.type === 'edge') A.edge++;
        if (e.type === 'finish') {
          A.how[e.how] = (A.how[e.how] || 0) + 1;
          A.sec.push(sec / 60);
          if (sec < 240) A.soon[e.how] = (A.soon[e.how] || 0) + 1;
          sec = first = 0;
        }
      }
      if (b.phase !== PHASE.FIGHT || b.freeze) continue;
      sec++;
      b.rippers.forEach((r, i) => {
        const d = Math.hypot(r.x, r.z),
          v = Math.hypot(r.vx, r.vz);
        if (t % 5 === 0) A.v.push(v);
        A.seen++;
        A.mid += d < 0.3;
        A.wall += d > land.foot * 0.85;
        if (was[i] && !r.ground) A.hop++;
        was[i] = r.ground;
      });
    }
    A.n++;
    if (b.winner >= 0)
      pair.forEach((r, i) => {
        for (const k of SLOTS) {
          const e = (A.part[k + ' ' + r[k]] ||= [0, 0]);
          e[0] += i === b.winner;
          e[1]++;
        }
      });
  }
}
const at = (l, p) => (l.sort((a, b) => a - b)[Math.floor((l.length - 1) * p)] || 0).toFixed(1),
  pc = (a, b) => Math.round((100 * a) / b) + '%';
console.log(
  'arena  battles  spent out broke   round 10/50/97%   first   speed 50/95%   heavy  edge  air   middle  wall   under 4 s: spent out broke',
);
for (const id of list) {
  const A = all[id],
    n = A.sec.length,
    h = (k) => pc(A.how[k] || 0, n).padStart(4);
  console.log(id.padEnd(7), String(A.n).padEnd(7), h('spent'), h('out'), h('broke'), '  ', [0.1, 0.5, 0.97].map((p) => at(A.sec, p)).join(' / ').padEnd(17), at(A.first, 0.5), '  ', at(A.v, 0.5), '/', at(A.v, 0.95), '      ', (A.heavy / n).toFixed(1), '  ', (A.edge / n).toFixed(1), ' ', (A.hop / n).toFixed(1), '  ', pc(A.mid, A.seen), '  ', pc(A.wall, A.seen), '      ', ['spent', 'out', 'broke'].map((k) => pc(A.soon[k] || 0, n)).join('  ')); // prettier-ignore
}
if (list.length > 1) {
  // each part against what it does over all of them, every arena counting the same
  const mean = {};
  for (const k of new Set(list.flatMap((id) => Object.keys(all[id].part))))
    mean[k] = list.reduce((a, id) => a + (all[id].part[k] ? all[id].part[k][0] / all[id].part[k][1] : 0.5), 0) / list.length; // prettier-ignore
  const n = Math.round(list.reduce((a, id) => a + all[id].n, 0) / list.length);
  console.log(
    `\nbetter or worse than over all of them, points. One tip has about ${Math.round((2 * n) / 7)} battles here: ±${Math.round(50 / Math.sqrt((2 * n) / 7))}`,
  );
  for (const id of list) {
    const d = Object.entries(all[id].part).map(([k, [w, m]]) => [k.split(' ')[1], Math.round(100 * (w / m - mean[k]))]).sort((a, b) => b[1] - a[1]); // prettier-ignore
    console.log(id.padEnd(6), d.slice(0, 6).map(([k, v]) => k + ' +' + v).join(' '), ' ... ', d.slice(-6).map((q) => q.join(' ')).join(' ')); // prettier-ignore
  }
  console.log('over all', Object.entries(mean).sort((a, b) => b[1] - a[1]).map(([k, v]) => k.split(' ')[1] + ' ' + Math.round(100 * v)).join(' ')); // prettier-ignore
}
