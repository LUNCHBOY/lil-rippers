// Where in a place can one get to and never get out of again? Floods the place from its spawn with the game's own movement, then looks from where the
// spawn can still be reached.   node tools/stuck.mjs <city> [person=p15] [metres=1]     prints the traps, each with its size and a spot in it
import { solid } from '../game/js/rip/cities/kit/check.js';
import { simOf } from '../game/js/rip/roam/sim.js';
import { pack, BTN } from '../game/js/sim/input.js';
import { TICK } from '../game/js/sim/sim.js';
import { MOVE } from '../game/js/sim/state.js';
const [, , id, person = 'p15', G = 1] = process.argv,
  { CITY: C } = await import(`../game/js/rip/cities/${id}/map.js`),
  { place, phys } = solid(C),
  g = +G,
  key = (p) => [Math.round(p.x / g), Math.round(p.z / g), Math.round(p.y * 1.5)].join(),
  sim = simOf(place, phys, { person }),
  p = sim.players[0],
  plain = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => typeof v !== 'function').map(([k, v]) => [k, v && typeof v === 'object' ? structuredClone(v) : v])), // prettier-ignore
  still = pack({ b: 0, mx: 0, mz: 0, yaw: 0, pitch: 0 });
for (let i = 0; i < 40; i++) sim.step([still]);
let fresh;
try { fresh = plain(p); } catch (e) { console.log('snapshot', e.message); process.exit(1); }
const back = (x, y, z) => { Object.assign(p, plain(fresh), { x, y, z, gy: y }); };
const spots = new Map([[key(p), [p.x, p.y, p.z]]]), edges = new Map(), queue = [key(p)], t0 = Date.now();
let steps = 0;
const ways = [];
for (let a = 0; a < 8; a++) for (const jump of [0, 1]) ways.push([(a * Math.PI) / 4, jump]);
for (let q = 0; q < queue.length && Date.now() - t0 < (+process.env.MAX || 100) * 1000; q++) {
  const k = queue[q], [x, y, z] = spots.get(k), to = new Set();
  for (const [yaw, jump] of ways) {
    back(x, y, z);
    for (let t = 0; t < 1.6; t += TICK) {
      const b = BTN.SPRINT | (jump && t % 0.5 < 0.3 ? BTN.JUMP : 0);
      sim.step([pack({ b, mx: 0, mz: t < 1.1 ? 1 : 0, yaw, pitch: 0 })]), steps++;
      if (p.mode === MOVE.GROUND) {
        const n = key(p);
        if (n !== k) {
          to.add(n);
          if (!spots.has(n)) spots.set(n, [p.x, p.y, p.z]), queue.push(n);
          if (!jump || t > 0.7) break;
        }
      }
    }
  }
  edges.set(k, to);
}
const rev = new Map();
for (const [a, l] of edges) for (const b of l) (rev.get(b) || rev.set(b, []).get(b)).push(a);
const good = new Set([queue[0]]), todo = [queue[0]];
while (todo.length) for (const a of rev.get(todo.pop()) || []) if (!good.has(a)) good.add(a), todo.push(a);
const trap = new Set([...edges.keys()].filter((k) => !good.has(k)));
console.log(id, person, `${queue.length} spots, ${edges.size} tried, ${trap.size} without a way back, ${steps} steps, ${Date.now() - t0} ms`);
while (trap.size) {
  const [s] = trap, part = [s];
  trap.delete(s);
  for (const k of part) { const [a, , c] = spots.get(k); for (const o of [...trap]) { const [u, , w] = spots.get(o); if (Math.hypot(u - a, w - c) < g * 2.2) trap.delete(o), part.push(o); } }
  const xs = part.map((k) => spots.get(k)), r = (i, f) => f(...xs.map((v) => v[i])).toFixed(1);
  console.log(`trap of ${part.length}: x ${r(0, Math.min)}..${r(0, Math.max)}  z ${r(2, Math.min)}..${r(2, Math.max)}  y ${r(1, Math.min)}..${r(1, Math.max)}`);
}
