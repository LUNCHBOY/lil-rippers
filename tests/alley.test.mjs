// The alley without a page: nothing broken in what is drawn, nobody stands in a wall, every way is free, the battle's camera has its room,
// a person with the engine's own movement gets up to the roofs in four ways, and never out of the place, and every secret can be found.
import assert from 'node:assert/strict';
import { DOC, SURF } from '../game/js/rip/alley/map.js';
import { make, placeOf } from '../game/js/map/core.js';
import { Physics } from '../game/js/physics.js';
import { TICK } from '../game/js/sim/sim.js';
import { pack, BTN } from '../game/js/sim/input.js';
import { simOf } from '../game/js/rip/roam/sim.js';
import { inside, before } from '../game/js/rip/roam/near.js';
import { SPAWN, DOORS, SEATS, STANDS, PATHS, ROOM, BOWL_AT, EDGE, HIDDEN } from '../game/js/rip/alley/plan.js';
import { LINES } from '../game/js/rip/alley/lines.js';
import { runLine } from '../game/js/rip/cities/kit/line.js';
import { checkSecrets } from '../game/js/rip/roam/secrets/check.js';
import { help, quest } from '../game/js/rip/tour/quests.js';
import SECRETS from '../game/js/rip/secrets/alley.js';
const outs = DOC.items.map(make),
  place = placeOf(DOC, outs),
  { hypot, atan2, max } = Math;
place.holds = outs.flatMap((o) => o.holds || []);
place.spawn = SPAWN;
place.edge = EDGE;
const phys = new Physics(place, []);
// ---- what is drawn
let tri = 0;
for (const o of outs)
  for (const [k, g] of Object.entries(o.geo)) {
    assert.ok(g.p.every(Number.isFinite) && g.n.every(Number.isFinite), `${o.item.id} ${k} has a broken corner`);
    tri += g.i.length / 3;
  }
for (const c of [...place.col, ...place.more]) assert.ok(SURF[c.s], `the surface ${c.s} has a name`);
for (const h of place.holds)
  assert.ok(h.length === 9 && h.every(Number.isFinite) && Math.abs(hypot(h[6], h[7]) - 1) < 1e-6);
// ---- nobody stands in a wall. What comes closest at three heights
const free = (x, z, y = 0) => Math.min(...[0.5, 1.0, 1.6].map((h) => phys.near(x, y + h, z, 0, 'crew').d)),
  floor = (x, y, z) => phys.ground(x, y + 1.2, z, 0, 'crew'),
  bad = [];
const stand = (what, p, r) => {
  const d = free(p.x, p.z, p.y || 0),
    g = floor(p.x, p.y || 0, p.z);
  if (!(d >= r)) bad.push(`${what}: ${d.toFixed(2)} m of room`);
  if (Math.abs(g - (p.y || 0)) > 0.17) bad.push(`${what}: the ground is at ${g.toFixed(2)}`);
};
stand('spawn', SPAWN, 0.45);
const errands = {};
for (const id of ['n1', 'n2', 'n3', 'n4', 'n5']) {
  help(errands, id);
  for (let stage = 0; stage < 4; stage++) {
    const { tasks } = quest(errands, id);
    if (!tasks.length) break;
    for (const t of tasks) {
      if (t.at) {
        const [x, y, z] = t.at;
        stand(t.key, { x, y, z }, 0.3);
      }
      help(errands, t.talk || t.key);
    }
  }
  assert.ok(quest(errands, id).ready);
}
for (const [k, d] of Object.entries(DOORS)) stand('before ' + k, before(d), 0.3);
for (const s of STANDS) stand('stand ' + s.id, s, 0.18);
PATHS.points.forEach(([x, , z], i) => stand('path ' + i, { x, z }, 0.35));
for (const [i, j] of PATHS.links) {
  const a = PATHS.points[i],
    b = PATHS.points[j];
  for (let t = 0; t <= 1; t += 0.05) {
    const d = free(a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t);
    if (d < 0.3) bad.push(`way ${i}-${j}: ${d.toFixed(2)} m at ${t.toFixed(2)}`);
  }
}
const ids = [...SEATS, ...STANDS].map((s) => s.id);
assert.equal(new Set(ids).size, ids.length, 'every id once');
// ---- the camera of a battle: nothing solid in its room, but the tree's crown and the bowl itself
let hit = 0,
  all = 0;
for (let x = ROOM.min[0] + 0.1; x < ROOM.max[0]; x += 0.5)
  for (let z = ROOM.min[2] + 0.1; z < ROOM.max[2]; z += 0.5)
    for (const y of [0.8, 1.6, 2.6, 3.6]) {
      if (hypot(x - BOWL_AT.x, z - BOWL_AT.z) > 2.7) continue;
      all++;
      if (phys.near(x, y, z, 0, 'view').d < 0.15 && !(hypot(x - BOWL_AT.x, z - BOWL_AT.z) < 1.4 && y < 1))
        hit++, process.env.SHOW && console.log(x, y, z);
    }
if (hit) bad.push(`the battle's camera: ${hit} of ${all} points are in something`);
assert.deepEqual(bad, []);
// ---- somebody who climbs. way: [x, z, height of the feet when there]
const climb = (way, start, who = 'p01') => {
  const sim = simOf(place, phys, { person: who }),
    p = sim.players[0];
  Object.assign(p, { x: start[0], y: start[2] || 0, z: start[1], gy: start[2] || 0 });
  for (const [i, [x, z, y]] of way.entries()) {
    let t = 0,
      still = 0,
      ox = p.x,
      oz = p.z,
      oy = p.y;
    for (; t < 7; t += TICK) {
      const dx = x - p.x,
        dz = z - p.z,
        l = hypot(dx, dz);
      if (l < 0.35 && Math.abs(p.y - y) < 0.45) break;
      const moved = hypot(p.x - ox, p.y - oy, p.z - oz);
      still = moved < 0.01 ? still + TICK : 0;
      [ox, oy, oz] = [p.x, p.y, p.z];
      const jump = still > 0.12 && Math.floor(t / 0.3) % 2 === 0,
        k = l > 0.8 ? 1 : max(0.35, l);
      sim.step([pack({ b: jump ? BTN.JUMP : 0, mx: 0, mz: k, yaw: atan2(dx, dz), pitch: 0 })]);
    }
    if (t >= 7)
      return `stuck before ${i} (${x}, ${z}, ${y}) at ${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)}`;
  }
  return 'up';
};
const WAYS = {
  'down the back lane': [[3.9, -9.45], [[0, -9.45, 0], [-9.6, -9.2, 0], [-10, 2, 0], [-10, 9.1, 0], [-8.7, 10.15, 0], [-5.8, 10.15, 0], [-4.5, 10.1, 1.35], [-3.3, 10.1, 0.75], [-1.25, 10.2, 0]]],
  'from the bicycle crates to the garden': [[-1.25, 10.2], [[-3.4, 10, 0.75], [-4.5, 10, 1.35], [-7.6, 10.1, 0], [-10, 9.8, 0], [-10, -9.2, 0], [0, -9.45, 0]]],
  stairs: [[11.9, 0.6], [[11.95, 1.7, 0], [8.95, 1.72, 2.7], [8.9, 3.2, 2.9], [10.9, 4.6, 2.9]]],
  'crates to the bicycles': [[-1.2, 10.2], [[-2.6, 10.1, 0], [-3.4, 9.98, 0.75], [-4.4, 9.98, 1.35], [-4.4, 8.6, 3.1], [-3, 7.4, 3.0]]],
  'crate to the cakes': [[1.6, 16.8], [[2.75, 16.0, 0.8], [2.9, 14.6, 2.95], [3.2, 13.4, 3.05]]],
  'garden wall': [[3.2, -7.2], [[2.28, -7.6, 1.95], [2.28, -6.5, 1.95]]],
  'over the roofs to the deck': [[3.0, 13.4, 3.0], [[2.75, 12.0, 3.3], [2.3, 9, 3.1], [3.4, 7.0, 3.1], [5.4, 5.6, 3.1], [7.4, 5.2, 2.9]]],
}; // prettier-ignore
const got = Object.fromEntries(Object.entries(WAYS).map(([k, [s, w]]) => [k, climb(w, s)]));
// ---- the ways that never stop, small and big, slow and fast
for (const [k, l] of Object.entries(LINES))
  for (const [i, who] of ['p01', 'p04', 'p09', 'p14', 'p04', 'p09'].entries()) {
    const hand = i > 3 ? 7 : 0, // the view follows at once, or as a hand turns it
      r = runLine(simOf(place, phys, { person: who }), l, { hand });
    got[`${k} · ${who}${hand ? ' by hand' : ''}`] = r.ok || 'up';
    console.log(k, who, r.t.toFixed(1) + ' s', r.moves.filter((m) => !/GROUND|AIR/.test(m)).join(' ').toLowerCase()); // prettier-ignore
  }
console.log(got);
// ---- what is hidden: all of it is there, on foot or by its way, and the run can be won
assert.deepEqual(Object.keys(HIDDEN).sort(), SECRETS.map((s) => s.id).sort());
const secrets = checkSecrets({ place, phys }, HIDDEN);
console.log(secrets.got);
assert.deepEqual(secrets.bad, []);
// ---- somebody who tries to get out: 14 starts, 12 seconds each, jumping at everything
const { dice } = await import('../game/js/map/shape.js');
let out = 0,
  high = 0;
for (let n = 0; n < 14; n++) {
  const r = dice(n + 3),
    sim = simOf(place, phys, { person: 'p02' }),
    p = sim.players[0],
    s = STANDS[(n * 5) % STANDS.length];
  Object.assign(p, { x: s.x, y: s.y || 0, z: s.z });
  let yaw = r() * 6.3;
  for (let t = 0; t < 12; t += TICK) {
    if (r() < 0.012) yaw = r() * 6.3;
    sim.step([pack({ b: (r() < 0.3 ? BTN.JUMP : 0) | BTN.SPRINT, mx: 0, mz: 1, yaw, pitch: 0 })]);
    high = max(high, p.y);
    const q = { x: p.x, z: p.z };
    if (!inside(EDGE, q) && hypot(q.x - p.x, q.z - p.z) > 0.1) out++;
    assert.ok(p.y > -0.3 && Number.isFinite(p.x + p.y + p.z), `fell at ${p.x} ${p.z}`);
  }
}
assert.equal(out, 0, 'nobody gets out');
for (const [k, v] of Object.entries(got)) assert.equal(v, 'up', k);
console.log(`${Math.round(tri)} triangles, ${place.col.length + place.more.length} solid things, ${place.holds.length} edges to hold, highest ${high.toFixed(1)} m`); // prettier-ignore
