// The house without a page: nothing broken in what is drawn, every way is free, a person with the engine's own movement walks through all of
// it, up both flights and back, and nobody who runs at everything gets out or stuck.
import assert from 'node:assert/strict';
import { Physics } from '../game/js/physics.js';
import { TICK } from '../game/js/sim/sim.js';
import { pack, BTN } from '../game/js/sim/input.js';
import { simOf } from '../game/js/rip/roam/sim.js';
import { before } from '../game/js/rip/roam/near.js';
import { dice } from '../game/js/map/shape.js';
import { EDGE, F, LAND, BOWL_ROOM, roomAt } from '../game/js/rip/home/plan.js';
import { furnish, SURF, SPAWN, DOORS, SEATS, STANDS, PATHS } from '../game/js/rip/home/rooms.js';
const { hypot, atan2, max, min, abs } = Math,
  t0 = performance.now(),
  { rooms, col, more } = furnish(),
  took = performance.now() - t0,
  place = { name: 'home', surf: SURF, col, more, dyn: [], edge: EDGE, spawn: SPAWN, low: -2 },
  phys = new Physics(place, []),
  bad = [];
// ---- what is drawn
let tri = 0;
const size = {};
for (const id in rooms)
  for (const o of [rooms[id].shell, ...rooms[id].things])
    for (const [k, g] of Object.entries(o.geo)) {
      assert.ok(g.p.every(Number.isFinite) && g.n.every(Number.isFinite), `${o.item.id} ${k} has a broken corner`);
      tri += g.i.length / 3;
      size[id] = (size[id] || 0) + g.i.length / 3;
    }
for (const c of [...col, ...more]) assert.ok(SURF[c.s], `the surface ${c.s} has a name`);
// ---- nobody stands in a wall
const free = (x, z, y = 0) => min(...[0.5, 1.0, 1.6].map((h) => phys.near(x, y + h, z, 0, 'crew').d)),
  floor = (x, y, z) => phys.ground(x, y + 1.0, z, 0, 'crew');
const stand = (what, p, r) => {
  const d = free(p.x, p.z, p.y || 0),
    g = floor(p.x, p.y || 0, p.z);
  if (!(d >= r)) bad.push(`${what}: ${d.toFixed(2)} m of room`);
  if (abs(g - (p.y || 0)) > 0.17) bad.push(`${what}: the ground is at ${g?.toFixed(2)}`);
};
stand('spawn', SPAWN, 0.45);
for (const [k, d] of Object.entries(DOORS)) stand('before ' + k, before(d), 0.3);
for (const s of STANDS) stand('stand ' + s.id, s, 0.18);
PATHS.points.forEach(([x, y, z], i) => stand('path ' + i, { x, y, z }, 0.3));
for (const [i, j] of PATHS.links) {
  const a = PATHS.points[i],
    b = PATHS.points[j];
  for (let t = 0; t <= 1; t += 0.05) {
    const [x, y, z] = a.map((v, k) => v + (b[k] - v) * t),
      d = min(...[0.9, 1.6].map((h) => phys.near(x, y + h, z, 0, 'crew').d));
    if (d < 0.27) bad.push(`way ${i}-${j}: ${d.toFixed(2)} m at ${t.toFixed(2)}`);
  }
}
const ids = [...SEATS, ...STANDS].map((s) => s.id);
assert.equal(new Set(ids).size, ids.length, 'every id once');
// ---- the camera of a battle has its room
let hit = 0;
for (let x = -3.2; x <= 3.2; x += 0.4)
  for (let z = -3.2; z <= 3.2; z += 0.4)
    for (const y of [0.35, 0.8, 1.6, 2.6]) if (hypot(x, z) < 3.2 && phys.near(x, y, z, 0, 'view').d < 0.12) hit++, process.env.SHOW && console.log(x, y, z); // prettier-ignore
if (hit) bad.push(`the battle's camera: ${hit} points are in something`);
assert.ok(BOWL_ROOM.max[1] <= 3);
// ---- a walk through all of it. way: [x, z, height of the feet when there]
const walk = (way, start, who = 'p01') => {
  const sim = simOf(place, phys, { person: who }),
    p = sim.players[0];
  Object.assign(p, { x: start[0], y: start[2] || 0, z: start[1], gy: start[2] || 0 });
  for (const [i, [x, z, y = 0]] of way.entries()) {
    let t = 0;
    for (; t < 8; t += TICK) {
      const dx = x - p.x,
        dz = z - p.z,
        l = hypot(dx, dz);
      if (l < 0.35 && abs(p.y - y) < 0.4) break;
      sim.step([pack({ b: 0, mx: 0, mz: l > 0.8 ? 1 : max(0.35, l), yaw: atan2(dx, dz), pitch: 0 })]);
    }
    if (t >= 8)
      return `${who} stuck before ${i} (${x}, ${z}, ${y}) at ${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)}`;
  }
  return 'there';
};
const WAYS = {
  'in, music, fire': [[-3.4, 11.8], [[-4.3, 10.4], [-3.4, 8.2], [-2.9, 4.8], [-2.6, 3.0], [0, 3.1], [2.85, 4.8], [2.85, 5.6], [2, 9.4], [2.1, 10.65], [0.5, 10.65], [-0.5, 11.5], [-3.4, 11.8]]],
  'up to the den and the bench': [[-0.5, 11.5], [[-1.2, 9.3], [-1.18, 6.4, LAND], [-1.0, 5.6, LAND], [0.4, 5.6, LAND], [0.4, 8.7, F], [-0.2, 9.8, F], [-1.2, 12.3, F], [-3, 12.5, F], [-5.7, 12.5, F], [-7.1, 12.1, F], [-5.7, 12.5, F], [-1, 12.4, F], [-0.3, 9.8, F], [0.5, 9.35, F], [2, 9.35, F], [2.6, 8, F]]],
  'to bed and to the bath': [[0.4, 9.4, F], [[-0.2, 9.9, F], [-0.1, 12.3, F], [2.3, 12.5, F], [2.6, 13.7, F], [2.35, 15.5, F], [2.05, 17.4, F], [2.2, 19.7, F], [3.4, 19.7, F], [2.05, 18.5, F], [2.05, 16.7, F], [2.4, 15.1, F], [2.4, 12.7, F], [0.4, 12.4, F], [-0.2, 11, F], [0.4, 8.6, F], [0.4, 5.7, LAND], [-1.2, 5.7, LAND], [-1.2, 9.3], [-0.3, 11]]],
  'to the mudroom, the small bath and the loft': [[2.2, 10.7], [[2.05, 13.7], [2.1, 15.6], [4.2, 15.7], [5.2, 16.75], [4.2, 15.7], [2.1, 15.9], [2.1, 17.4], [2.0, 16.1], [0, 16], [-1.4, 16.2], [2, 16], [2.05, 13.7], [2.2, 10.7]]],
}; // prettier-ignore
for (const [k, [s, w]] of Object.entries(WAYS))
  for (const who of ['p01', 'p14', 'p09']) {
    const r = walk(w, s, who);
    if (r !== 'there') bad.push(`${k}: ${r}`);
  }
// ---- people who run at everything, jumping: they stay in the house, on a floor, and never stop for good
let high = 0;
const starts = [[0, 2.6, 0], [-3.4, 11.8, 0], [-3.6, 8, 0], [2.4, 9.3, 0], [2.1, 13.6, 0], [2, 16, 0], [-1.6, 16.4, 0], [4.2, 15.9, 0], [-0.2, 9.6, F], [-6.9, 12.1, F], [3, 8.4, F], [2.6, 13.5, F], [2.2, 19.7, F], [0.4, 5.6, LAND], [-1, 5.6, LAND], [0.4, 12.3, F], [2.05, 17.4, F]]; // prettier-ignore
for (let n = 0; n < starts.length; n++) {
  const r = dice(n + 3),
    sim = simOf(place, phys, { person: n % 2 ? 'p02' : 'p14' }),
    p = sim.players[0],
    [x, z, y] = starts[n];
  Object.assign(p, { x, y, z, gy: y });
  let yaw = r() * 6.3,
    ox = x,
    oz = z,
    stuck = 0;
  for (let t = 0; t < 11; t += TICK) {
    if (r() < 0.02) yaw = r() * 6.3;
    sim.step([pack({ b: (r() < 0.3 ? BTN.JUMP : 0) | BTN.SPRINT, mx: 0, mz: 1, yaw, pitch: 0 })]);
    high = max(high, p.y);
    if (!(p.y > -2.1 && Number.isFinite(p.x + p.y + p.z))) assert.fail(`run ${n} fell at ${p.x} ${p.y} ${p.z}`);
    if (!roomAt(p.x, p.y + 0.6, p.z, 1.4)) assert.fail(`run ${n} got out at ${p.x.toFixed(2)} ${p.y.toFixed(2)} ${p.z.toFixed(2)}`); // prettier-ignore
    if (hypot(p.x - ox, p.z - oz) > 0.3) (stuck = 0), (ox = p.x), (oz = p.z);
    else if ((stuck += TICK) > 6.5) {
      bad.push(`run ${n} stands still at ${p.x.toFixed(2)} ${p.y.toFixed(2)} ${p.z.toFixed(2)}`);
      break;
    }
  }
}
assert.deepEqual(bad, []);
console.log(`${Math.round(tri)} triangles, ${col.length + more.length} solid things, made in ${took.toFixed(0)} ms, highest ${high.toFixed(1)} m`); // prettier-ignore
if (process.env.SHOW) console.log(size);
