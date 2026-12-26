// Goes over a whole level and says what is broken in it. No page: it builds the shapes and the solid things as the game does.
//
//   node tools/level.mjs home|alley|mexico|orem|malibu|anatolia [walkers 24] [seconds 50] [more=1]
//
//   FALL     somebody running and jumping about ended up under the floor, and where they last stood
//   HOLE     from where one can stand one looks out of the world: below the horizon outside, anywhere inside. Backs of walls do not count as walls
//   FLOOR    one stands on something that is not drawn, or in the middle of what is drawn
//   GHOST    drawn as a wall or a big thing, and one walks through it
//   FIGHT    two surfaces of different colours in the same plane, both looking the same way: they flicker
//   PINCH    somebody got stuck: held a direction for long and did not get out of a small spot
// Numbers behind a line: how often, and where (x y z). tools/scenes/level-look.mjs takes a picture of any of them. Exits with 1 when there is a FALL, a HOLE, a FLOOR or a FIGHT.
import { level, drawnOf, Solid } from './place.mjs';
import { pack, BTN } from '../game/js/sim/input.js';
import { TICK } from '../game/js/sim/sim.js';
import { simOf } from '../game/js/rip/roam/sim.js';
import { inside } from '../game/js/rip/roam/near.js';
import { hash } from '../game/js/sim/dmath.js';
const { abs, min, max, hypot, floor, round, sin, cos, PI } = Math,
  id = process.argv[2] || 'home',
  WALKERS = +process.argv[3] || 24,
  SECS = +process.argv[4] || 50,
  MORE = process.argv.includes('more=1'),
  T0 = Date.now();
// ---------- the level, and what is drawn of it: place.mjs, shared with climbs.mjs
const { outs, indoor, place, starts } = await level(id),
  phys = new Solid(place, []),
  { N, V, nor, area, of, col, key, look, hit } = drawnOf(outs, { limbs: false });
// ---------- what is found, the same thing in the same corner only once
const found = new Map();
let fails = 0;
const note = (kind, what, x, y, z, step = 1.5, eye = null) => {
  const k = `${kind} ${what} ${round(x / step)} ${round(y / step)} ${round(z / step)}`, f = found.get(k); // prettier-ignore
  if (f) return void f.n++;
  found.set(k, { kind, what, n: 1, at: [x, y, z].map((v) => +v.toFixed(2)), eye: eye?.map((v) => +v.toFixed(2)) });
};
// ---------- people who run and jump about
const cells = new Map();
{
  for (let w = 0; w < WALKERS; w++) {
    const s = starts[floor(hash(w, 3, 1) * starts.length)], sim = simOf(place, phys, { person: 'p02' }), p = sim.players[0]; // prettier-ignore
    const y0 = phys.ground(s.x, (s.y || 0) + 1, s.z, 0, 'crew');
    Object.assign(p, { x: s.x, y: y0, z: s.z, gy: y0 });
    let yaw = hash(w, 1, 9) * 6.28, last = [p.x, p.y, p.z], was = [...last], b = 0, stuck = 0, from = [p.x, p.z]; // prettier-ignore
    for (let t = 0, n = SECS / TICK; t < n; t++) {
      if (t % 45 === 0) {
        const g = (k) => hash(w, t, k);
        yaw += (g(5) - 0.5) * (g(6) < 0.25 ? 6 : 1.8);
        b = (g(7) < 0.55 ? BTN.SPRINT : 0) | (g(8) < 0.45 ? BTN.JUMP : 0) | (g(9) < 0.08 ? BTN.SLIDE : 0);
      }
      const jump = b & BTN.JUMP && t % 45 > 12 && t % 45 < 24 ? 0 : b & BTN.JUMP; // press, let go, press again
      sim.step([pack({ b: (b & ~BTN.JUMP) | jump, mx: 0, mz: 1, yaw, pitch: 0 })]);
      if (t % 240 === 0) {
        stuck = hypot(p.x - from[0], p.z - from[1]) < 0.35 && p.mode === 0 ? stuck + 1 : 0;
        if (stuck === 4) note('PINCH', '', p.x, p.y, p.z);
        from = [p.x, p.z];
      }
      // put back by the game itself: from one moment to the next somewhere else
      const jumped = hypot(p.x - was[0], p.y - was[1], p.z - was[2]) > 1.2;
      was = [p.x, p.y, p.z];
      if (p.y < (place.low ?? 0) - 1.2 || jumped) {
        note('FALL', 'last stood', ...last);
        Object.assign(p, { x: s.x, y: y0, z: s.z, gy: y0, vx: 0, vy: 0, vz: 0, mode: 0 });
        was = [p.x, p.y, p.z];
        yaw += 2;
      }
      if (p.mode === 0 && abs(p.y - p.gy) < 0.03 && t % 3 === 0) {
        const k = `${round(p.x / 0.3)} ${round(p.y / 0.4)} ${round(p.z / 0.3)}`;
        if (!cells.has(k)) cells.set(k, [p.x, p.y, p.z]);
        last = [p.x, p.y, p.z];
      } else if (jumped) last = [p.x, p.y, p.z];
    }
    phys.movers.length = 0;
  }
}
// and every stand and path of the place, wherever they went: a pier over there is not left out by chance
for (const s of starts) {
  const y = phys.ground(s.x, (s.y || 0) + 1, s.z, 0, 'crew'), k = `${round(s.x / 0.3)} ${round(y / 0.4)} ${round(s.z / 0.3)}`; // prettier-ignore
  if (!cells.has(k)) cells.set(k, [s.x, y, s.z]);
}
// ---------- from everywhere they stood
const spots = [...cells.values()];
for (const [x, y, z] of spots) {
  // under the middle and round it: whoever stands on an edge has nothing under the middle
  let d = 99, t = -1; // prettier-ignore
  for (const [a, b] of [[0, 0], [0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]]) { // prettier-ignore
    look(x + a, y + 0.6, z + b, 0, -1, 1e-6, 30);
    if (hit.t >= 0 && abs(hit.d - 0.6) < abs(d)) (d = hit.d - 0.6), (t = hit.t);
  }
  hit.t = t;
  if (d > 0.2 || d < -0.2) note('FLOOR', d > 20 ? 'nothing drawn under them' : d > 0 ? `floats, over ${of[hit.t]}` : `sunk into ${of[hit.t]}`, x, y - (d > 20 ? 0 : d), z, 2); // prettier-ignore
}
const few = spots.filter((_, i) => i % max(1, round(spots.length / 900)) === 0),
  UPS = indoor ? [-0.9, -0.35, -0.08, 0.12, 0.45, 1.1] : [-0.9, -0.35, -0.14, -0.05];
for (const [x, y, z] of few)
  for (let a = 0; a < 32; a++) {
    const w = (a / 32) * 2 * PI + x, dx = sin(w), dz = cos(w); // prettier-ignore
    for (const e of UPS) {
      const l = hypot(1, e);
      look(x, y + 1.45, z, dx / l, e / l, dz / l);
      if (hit.t >= 0) continue;
      // where does it go out? the back it went through, or the edge of the last floor
      look(x, y + 1.45, z, dx / l, e / l, dz / l, 1e4, true);
      const t = hit.t, s = t < 0 ? (e < 0 ? min(60, 1.45 / -e) : 4) : hit.d; // prettier-ignore
      note('HOLE', t < 0 ? `nothing there (seen ${e < 0 ? 'down' : 'up'})` : `the back of ${of[t]}`, x + (dx * s) / l, y + 1.45 + (e * s) / l, z + (dz * s) / l, 2.5, [x, y + 1.45, z]); // prettier-ignore
    }
    // a wall one can walk through: drawn at knee, belly and head, and nothing solid there
    let far = 0, near = 9, t = -1; // prettier-ignore
    for (const h of [0.45, 0.95, 1.45]) {
      look(x, y + h, z, dx, 0, dz, 6);
      if (hit.t < 0) { near = -1; break; } // prettier-ignore
      far = max(far, hit.d);
      near = min(near, hit.d);
      t = hit.t;
    }
    if (near > 0.3 && far - near < 0.5) {
      const solid = min(...[0.45, 0.95, 1.45].map((h) => phys.ray(x, y + h, z, dx, 0, dz, 9, 0, 0, 'crew')));
      const q = { x: x + dx * (far + 0.1), z: z + dz * (far + 0.1) };
      if (solid > far + 0.45 && (!place.edge || inside(place.edge, q))) note('GHOST', of[t], x + dx * near, y + 1, z + dz * near, 1.2); // prettier-ignore
    }
  }
// ---------- two colours in one plane
{
  const by = new Map(), CELL = 1; // prettier-ignore
  const R = place.edge ? 26 : 1e9, near = (t) => { const q = t * 9; return starts.some((s) => hypot(V[q] - s.x, V[q + 2] - s.z) < R) }; // prettier-ignore
  const flat = (t) => { const n = [nor[t * 3], nor[t * 3 + 1], nor[t * 3 + 2]], x = abs(n[0]) > abs(n[1]) ? (abs(n[0]) > abs(n[2]) ? 0 : 2) : abs(n[1]) > abs(n[2]) ? 1 : 2; return [n, (x + 1) % 3, (x + 2) % 3]; }; // prettier-ignore
  for (let t = 0; t < N; t++) {
    if (area[t] < 2e-4 || /mark|pic|leaf|sand/.test(key[t]) || !near(t)) continue;
    const [n, u, v] = flat(t), q = t * 9, d = n[0] * V[q] + n[1] * V[q + 1] + n[2] * V[q + 2], U = [V[q + u], V[q + 3 + u], V[q + 6 + u]], W = [V[q + v], V[q + 3 + v], V[q + 6 + v]]; // prettier-ignore
    const me = { t, d, n, u, v, U, W };
    for (const dd of [0, 1])
      for (let i = floor(min(...U) / CELL); i <= min(floor(max(...U) / CELL), floor(min(...U) / CELL) + 60); i++)
        for (let j = floor(min(...W) / CELL); j <= min(floor(max(...W) / CELL), floor(min(...W) / CELL) + 60); j++) {
          const k = `${u} ${n.map((c) => round(c * 40)).join()} ${floor(d / 0.02) + dd} ${i} ${j}`;
          (by.get(k) || by.set(k, []).get(k)).push(me);
        }
  }
  /** how much of both lies on top of each other: one cut with the sides of the other */
  const over = (a, b) => {
    let P = a.U.map((x, i) => [x, a.W[i]]);
    const s = (b.U[1] - b.U[0]) * (b.W[2] - b.W[0]) - (b.U[2] - b.U[0]) * (b.W[1] - b.W[0]) > 0 ? 1 : -1;
    for (let i = 0; i < 3 && P.length; i++) {
      const x = b.U[i], y = b.W[i], ex = b.U[(i + 1) % 3] - x, ey = b.W[(i + 1) % 3] - y, f = (p) => s * (ex * (p[1] - y) - ey * (p[0] - x)), O = []; // prettier-ignore
      P.forEach((p, k) => {
        const q = P[(k + 1) % P.length], g = f(p), h = f(q); // prettier-ignore
        if (g >= 0) O.push(p);
        if (g * h < 0) O.push([p[0] + ((q[0] - p[0]) * g) / (g - h), p[1] + ((q[1] - p[1]) * g) / (g - h)]);
      });
      P = O;
    }
    let A = 0;
    P.forEach((p, k) => { const q = P[(k + 1) % P.length]; A += p[0] * q[1] - q[0] * p[1]; }); // prettier-ignore
    return [abs(A) / 2, P];
  };
  const seen = new Set();
  for (const l of by.values())
    for (let i = 0; i < l.length; i++)
      for (let j = i + 1; j < l.length; j++) {
        const a = l[i], b = l[j]; // prettier-ignore
        if (abs(a.d - b.d) > 0.02 || a.n[0] * b.n[0] + a.n[1] * b.n[1] + a.n[2] * b.n[2] < 0.9995) continue;
        if (col[a.t].every((c, k) => abs(c - col[b.t][k]) < 0.02)) continue;
        const k = a.t * N + b.t;
        if (seen.has(k)) continue;
        seen.add(k);
        const [A, P] = over(a, b);
        if (A < 0.002) continue;
        const m = P.reduce((s, p) => [s[0] + p[0] / P.length, s[1] + p[1] / P.length], [0, 0]), at = [0, 0, 0]; // prettier-ignore
        at[a.u] = m[0];
        at[a.v] = m[1];
        const x = 3 - a.u - a.v;
        at[x] = (a.d - a.n[a.u] * m[0] - a.n[a.v] * m[1]) / a.n[x];
        // nearer than 2.5 mm, measured on the spot: from a few metres away the picture cannot tell them apart
        if (abs(at.reduce((s, v, k) => s + v * b.n[k], -b.d)) > 0.0025) continue;
        // looks down and lies on the ground
        if (a.n[1] < -0.9 && phys.ground(at[0], at[1] + 0.3, at[2], 0, 'crew') > at[1] - 0.03) continue;
        // covered up: nobody can ever see it
        look(at[0] + a.n[0] * 0.004, at[1] + a.n[1] * 0.004, at[2] + a.n[2] * 0.004, ...a.n.map((v) => v + 1e-9), 0.03, true);
        if (hit.t >= 0) continue;
        const [p, q] = [of[a.t], of[b.t]].sort();
        note('FIGHT', p === q ? p : `${p} + ${q}`, ...at, 1.2);
      }
}
// ---------- the list
const all = [...found.values()], KINDS = ['FALL', 'HOLE', 'FLOOR', 'FIGHT', 'GHOST', 'PINCH']; // prettier-ignore
console.log(`${id}: ${N} triangles, ${cells.size} places stood on, ${((Date.now() - T0) / 1000).toFixed(0)} s | ` + KINDS.map((k) => `${k} ${all.filter((f) => f.kind === k).length}`).join('  ')); // prettier-ignore
for (const k of KINDS) {
  const l = all.filter((f) => f.kind === k).sort((a, b) => b.n - a.n);
  if (k !== 'GHOST' && k !== 'PINCH') fails += l.length;
  for (const f of l.slice(0, MORE ? 400 : 14)) console.log(`  ${k.padEnd(6)}${f.what.padEnd(46)} ${String(f.n).padStart(4)}x  ${f.at.join(' ')}${f.eye ? '  from ' + f.eye.join(' ') : ''}`);
  if (!MORE && l.length > 14) console.log(`  ${k}  and ${l.length - 14} more`);
}
process.exit(fails ? 1 : 0);
