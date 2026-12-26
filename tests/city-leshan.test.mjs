// Leshan without a page: nothing broken, nobody in a wall, one can walk and climb everywhere, the battle's camera has room, the Buddha can be climbed to the top, and no fall from it is a bad one.
import assert from 'node:assert/strict';
import { TICK } from '../game/js/sim/sim.js';
import { pack, BTN } from '../game/js/sim/input.js';
import { simOf } from '../game/js/rip/roam/sim.js';
import { check, solid } from '../game/js/rip/cities/kit/check.js';
import { CITY } from '../game/js/rip/cities/leshan/map.js';
import { LINES } from '../game/js/rip/cities/leshan/lines.js';
import { SIGNS } from '../game/js/rip/cities/leshan/signs.js';
import { Y, RUN, TURN, laneZ } from '../game/js/rip/cities/leshan/plan.js';
import { Pour, CUPS, WON, SECS } from '../game/js/rip/cities/leshan/pour.js';
import { dice } from '../game/js/map/shape.js';
const t = Date.now(),
  { bad, got, text, outs } = check(CITY, {
    show: process.env.SHOW,
    ways: {
      'round the bowl and into the tea house': [[53.9, 9.8, Y.q], [[50, 7.4, Y.q], [43.5, 7, Y.q], [44.5, 0.7, Y.q], [46.6, -2.6, 1.66], [48.3, -4.4, 1.66]]],
      'round the stand and back': [[43.5, 7, Y.q], [[42.9, 10.3, Y.q], [38.1, 10.3, Y.q], [38, 7.4, Y.q], [38.2, 3.6, Y.q], [38, -1.4, Y.q], [39.5, -3.4, Y.q]]],
      'the yard of the fishermen': [[53.8, 6.2, Y.q], [[60.4, 6.6, Y.q], [61.2, 2.2, Y.q]]],
      'from the river up the steps of the village': [[39.4, 17.4, Y.bed], [[39.4, 11.4, Y.q]]],
      'from the river up to its feet': [[-16, 20, Y.bed], [[-16, 14.6, Y.f]]],
      'round the head to the temple': [[-22.6, -4.4, Y.t], [[-17.8, -5, Y.t], [-17.6, -15.6, Y.t], [0, -16.9, Y.t], [0, -19.5, Y.c], [-2.4, -26.2, Y.c], [0, -28.6, 35.16]]],
      'to the pagoda': [[0, -16.9, Y.t], [[14.8, -16.9, Y.t], [15.9, -8, Y.t], [17.6, -5.2, Y.t]]],
    },
    lines: LINES,
    wander: +(process.env.WANDER || 10),
  }); // prettier-ignore
console.log(text, Date.now() - t, 'ms', got);
assert.deepEqual(bad, []);
const used = new Set(outs.flatMap((o) => (o.soft || []).map((q) => q.sign).filter(Boolean)));
console.log('signs nobody hung up:', Object.keys(SIGNS).filter((k) => !used.has(k))); // prettier-ignore
// ---- the long pour: what one sees is what counts. Wherever the pot is tipped, tea that lands in the drawn mouth of a cup fills it, and beside the cup it does not
const MOUTH = 0.066 * 1.55, // drawn: house.js cup(), and K in tea.js
  THREAD = 0.0085; // half the stream
let inside = 0;
for (let i = 0; i < CUPS.length; i++)
  for (let v = 0.31; v < 1; v += 0.004) {
    const g = new Pour(5, () => 0);
    Object.assign(g, { i, v, w: 0, wait: 0 });
    g.step(1 / 60, false);
    if (!g.runs) continue;
    const d = Math.abs(g.lands - g.cup);
    if (d < MOUTH) assert.ok(g.hit && g.fill > 0, `cup ${i}, tipped ${v.toFixed(2)}: it is seen in the cup and does not count`), inside++;
    if (d > MOUTH + THREAD * 2 + 0.004) assert.ok(!g.hit && !g.fill, `cup ${i}, tipped ${v.toFixed(2)}: it is seen beside the cup and counts`);
  }
assert.ok(inside > 100, 'every cup can be hit');
/** somebody who watches where the tea lands and how quickly that moves, sees it late by so many seconds, and thinks so far ahead */
const pours = (late, ahead, seed = 74) => {
  const g = new Pour(CUPS.length, dice(seed)),
    seen = [];
  for (let t = 0; t < SECS && !g.over; t += 1 / 60) {
    seen.push(g.lands - g.cup);
    const k = Math.max(1, seen.length - 1 - Math.round(late * 60)),
      off = seen[k] ?? seen[0];
    g.step(1 / 60, off + (off - (seen[k - 1] ?? off)) * 60 * ahead < 0);
  }
  return g.full;
};
const poured = [0.15, 0.2].flatMap((late) => [0.3, 0.45].map((ahead) => pours(late, ahead)));
console.log('full cups of 5, seen .15 and .2 s late:', poured.join(' '));
assert.ok(poured.every((n) => n >= WON), 'leading the cup should win the pour');
for (let n = 1; n <= 100; n++) {
  assert.ok(pours(0.15, 0, n * 51261) < WON, 'chasing the stream spills too much');
  assert.ok(pours(0.15, 0.35, n * 51261) >= WON, 'anticipating the changing cup still works');
}
// ---- the great Buddha can be climbed: three ways (the lines 'up the Buddha' above, each with three bodies), and no fall from it is a bad one
const { place, phys } = solid(CITY),
  F = Y.f + 1.1, // on the ground before it
  up = Object.entries(LINES).filter(([k]) => k.startsWith('up the Buddha'));
assert.equal(up.length, 3);
for (const [k, l] of up) assert.ok(l.go.at(-1)[2] > 40 && l.from[2] < 2, k + ' goes from its feet to the top of its head');
const body = (x, y, z, person = 'p01') => {
    const sim = simOf(place, phys, { person }),
      p = sim.players[0];
    Object.assign(p, { x, y, z, gy: y });
    return [sim, p];
  },
  steer = (sim, yaw, on, b = 0) => sim.step([pack({ b, mx: 0, mz: on, yaw, pitch: 0 })]),
  down = (p) => p.y < F || p.y > Y.t - 0.3 && (p.z < -15.4 || Math.abs(p.x) > 12.2); // the ground before it, or the terraces beside its head
// Hold the camera still. Test a full sprint and a player following the route at jogging pace.
for (const who of ['p01', 'p04', 'p09']) for (const sprint of [true, false]) {
  const [x, y, z, yaw] = RUN.from, [sim, p] = body(x, y, z, who);
  let i = 0, elapsed = 0;
  const move = (mx, mz, stop) => {
    while (elapsed < RUN.secs && !stop()) {
      sim.step([pack({ b: sprint ? BTN.SPRINT : 0, mx, mz, yaw, pitch: 0 })]);
      elapsed += TICK;
      const g = RUN.gates[i];
      if (g && Math.hypot(p.x - g[0], p.z - g[2]) < g[3] && Math.abs(p.y - g[1]) < 1.7) i++;
    }
  };
  for (let k = TURN.n - 1; k >= 0; k--) {
    move(0, -1, () => p.z >= laneZ(k) - 0.27);
    move(k % 2 ? -1 : 1, 0, () => k % 2 ? p.x <= TURN.xb + 1 : p.x >= TURN.xa - 1);
  }
  move(0, -1, () => p.z >= 11.2);
  // The last turns reverse on the flat. Following the old straight finish misses three arches.
  for (const [dx, dz, stop] of [[1, -1, -12.6], [1, 1, -8], [1, -1, -4.1], [1, 1, -1.1]])
    move(dx, dz, () => p.x >= stop);
  console.log('Nine Turns', who, sprint ? 'sprint' : 'jog', elapsed.toFixed(2), i);
  if (!sprint) {
    assert.ok(i < RUN.gates.length, 'jogging the same route must miss the clock');
    continue;
  }
  assert.equal(i, RUN.gates.length, who + ' should finish Nine Turns with the directional keys and sprint');
}
const good = new Set(), // places from which it is known
  cell = (...v) => v.map((q) => Math.round(q)).join();
/** from here one gets away again: some way one runs, now and then jumping, at most to the back, to a side and then to the front, leads to the ground or to the terraces */
function free(at) {
  for (const [yaw, then] of [[0, 0], [0.7, 0.7], [-0.7, -0.7], [1.5, 1.5], [-1.5, -1.5], [Math.PI, 1.5], [Math.PI, -1.5], [Math.PI, Math.PI]]) {
    const [sim, p] = body(...at);
    for (let u = 0; u < 14; u += TICK) {
      steer(sim, u < 3 ? yaw : u < 7 ? then : 0, 1, u % 0.9 < 0.1 ? BTN.JUMP : 0);
      if (down(p) || (p.mode === 0 && good.has(cell(p.x, p.y, p.z)))) return good.add(cell(...at)), true;
    }
  }
  return false;
}
const bad2 = [],
  rest = new Map();
// 1. bodies dropped all over it, that do nothing or struggle: they come to rest somewhere, inside nothing and not under the world, and can go on
const D = +(process.env.DENSE || 1.9);
let n = 0;
for (let x = -11.2; x <= 11.2; x += D)
  for (let z = -14.4; z <= 6; z += D) {
    let top = phys.ground(x, 46, z, 0, 'crew'); // it looks 30 m down at most
    if (!(top > F)) top = phys.ground(x, 18, z, 0, 'crew');
    if (!(top > F)) continue;
    const calm = n++ % 2,
      [sim, p] = body(x, top + 0.6, z);
    for (let u = 0; u < 2.5; u += TICK) steer(sim, x * 3 + z * 5 + u, calm ? 0 : 1, !calm && u % 1 < 0.1 ? BTN.JUMP : 0);
    if (!(p.y > -1.6)) bad2.push(`${x.toFixed(1)}, ${z.toFixed(1)}: out of the world`);
    else if (!down(p)) rest.set(cell(p.x, p.y, p.z), [p.x, p.y, p.z]);
  }
for (const [k, at] of rest) if (!free(at)) bad2.push(`cannot get away from ${k}`);
// 2. whoever lets go on the way up: how much of the way is lost
let falls = 0, lost = 0, all = 0; // prettier-ignore
const seen = new Set();
for (const [k, l] of up)
  for (const [x, z, y] of l.go) {
    if (y < 8 || seen.has(cell(x, y, z))) continue;
    seen.add(cell(x, y, z));
    for (const yaw of [0.8, -0.8]) {
      const top = phys.ground(x, y + 0.7, z, 0, 'crew'),
        [sim, p] = body(x, top + 0.02, z);
      for (let u = 0; u < 3.5; u += TICK) steer(sim, yaw, u < 0.35 ? 1 : 0); // a step too far, then nothing
      falls++, (lost += Math.max(0, top - p.y)), (all += +(p.y < F && top > 21)); // prettier-ignore
      if (process.env.SHOW && p.y < F && top > 21) console.log(k, x, z, y, yaw, '-> the ground');
    }
  }
console.log(`${rest.size} places where a body comes to rest on it; one step too far costs ${(lost / falls).toFixed(1)} m of ${falls} falls, all the way from above the lap ${all} times`);
assert.deepEqual(bad2, []);
assert.ok(all / falls < 0.05, 'a fall costs a part of the way, not all of it');
