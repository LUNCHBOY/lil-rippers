// The camera inside a house: a small one of boxes with a room, a narrow hall, doors of 1.3 m, a stair and an attic with a sloping ceiling.
// Three of the cast run through all of it and back. The camera never is in a wall, sees them, and does not jump.  SHOW=1 prints the numbers
import assert from 'node:assert/strict';
import { Physics } from '../game/js/physics.js';
import { Rig, lookPast } from '../game/js/camrig.js';
import { T } from '../game/js/tuning.js';
import { TICK } from '../game/js/sim/sim.js';
import { pack } from '../game/js/sim/input.js';
import { angleDiff, clamp, damp } from '../game/js/util.js';
import * as M from '../game/js/rip/roam/sim.js';
import { floorAt } from '../game/js/rip/roam/floors.js';
import { headroom, lend, stoop, under } from '../game/js/rip/roam/indoor.js';
const col = [],
  box = (x0, y0, z0, x1, y1, z1, s = 'wall', r) => col.push({ t: 'box', s, c: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], h: [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], ...(r ? { r } : {}) }), // prettier-ignore
  /** a wall along x or z with a door of 1.3 m in it, 2.2 high */
  wallX = (z, x0, x1, y, h, door) => {
    if (door === undefined) return box(x0, y, z - 0.08, x1, y + h, z + 0.08);
    box(x0, y, z - 0.08, door - 0.65, y + h, z + 0.08);
    box(door + 0.65, y, z - 0.08, x1, y + h, z + 0.08);
    box(door - 0.65, y + 2.2, z - 0.08, door + 0.65, y + h, z + 0.08);
  },
  wallZ = (x, z0, z1, y, h, door) => {
    if (door === undefined) return box(x - 0.08, y, z0, x + 0.08, y + h, z1);
    box(x - 0.08, y, z0, x + 0.08, y + h, door - 0.65);
    box(x - 0.08, y, door + 0.65, x + 0.08, y + h, z1);
    box(x - 0.08, y + 2.2, door - 0.65, x + 0.08, y + h, door + 0.65);
  };
box(-5, -0.3, -5, 9, 0, 20, 'floor');
// a room of 8 by 8, then a hall 1.6 wide with a door at its end to the side
wallX(-4, -4, 4, 0, 3);
wallX(4, -4, 4, 0, 3, 0);
wallZ(-4, -4, 4, 0, 3);
wallZ(4, -4, 4, 0, 3);
wallZ(-0.8, 4, 12, 0, 3);
wallZ(0.8, 4, 12, 0, 3, 11);
wallX(12, -0.8, 8, 0, 6);
box(-4, 3, -4, 4, 3.2, 4, 'ceiling');
box(-0.8, 3, 4, 0.8, 3.2, 12, 'ceiling');
// up: 17 steps between two walls, 1.5 wide, to a landing, and there a door to the attic
wallX(10.2, 0.88, 6, 0, 6);
for (let i = 0; i < 17; i++) box(1.4 + i * 0.28, 0, 10.2, 1.68 + i * 0.28, (i + 1) * 0.176, 12, 'floor');
box(6.16, 2.7, 4, 8, 2.992, 12, 'floor');
wallZ(8, 3.9, 12, 3, 3);
wallZ(6.1, 3.9, 10.2, 3, 3);
box(0.8, 6, 3.9, 8.1, 6.2, 12.1, 'ceiling');
wallX(9, 6, 8, 3, 3, 7.05);
// the attic: 1.2 m high on one side, 3 on the other
box(6.0, 5.05, 3.5, 8.8, 5.15, 9, 'ceiling', [0, 0, 0.62]);
const place = { surf: { wall: { mat: 'plaster' }, ceiling: { mat: 'plaster' }, floor: { mat: 'wood' } }, more: [], dyn: [], col }; // prettier-ignore
const WAY = [[0, -3], [2.5, 0], [0, 3], [0, 6], [0, 11], [3, 11.1], [6.9, 11.1], [7.05, 9.6], [7.0, 5.2]]; // prettier-ignore
function walk(who, k, place, WAY) {
  const phys = new Physics(place, []);
  lookPast(phys);
  const sim = M.simOf(place, phys, { person: who }),
    p = sim.players[0],
    near = (x, y, z) => phys.near(x, y, z, 0, 'view', true),
    rig = new Rig(near, (x, y, z) =>
      k ? under(phys.near(x, y, z, 0, 'sight', true)) : phys.near(x, y, z, 0, 'sight', true),
    ),
    s = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: -0.02, aim: false, power: 0, speed: 0, air: false, top: null, hand: 1, low: 0, tall: p.tall, arm: 1, wall: null, up: null, ball: null }, // prettier-ignore
    out = { wall: 9, hid: 0, close: 0, jump: 0, n: 0, far: 0 },
    trip = [...WAY, ...WAY.slice(0, -1).reverse()];
  rig.rooted = true; // as in the game (view.js)
  Object.assign(p, { x: WAY[0][0], y: 0, z: WAY[0][1] });
  s.run = T.move.run;
  s.sprint = T.move.sprint;
  let i = 0,
    yaw = Math.PI / 2,
    last = null;
  for (let t = 0; t < 90 && i < trip.length; t += TICK) {
    const [x, z] = trip[i],
      d = Math.hypot(x - p.x, z - p.z);
    if (d < 0.35) {
      i++;
      continue;
    }
    const off = angleDiff(yaw, Math.atan2(x - p.x, z - p.z));
    yaw += clamp(off, -3.4 * TICK, 3.4 * TICK);
    sim.step([pack({ b: 0, mx: 0, mz: Math.abs(off) < 0.6 ? 0.8 : 0, yaw, pitch: 0 })]);
    Object.assign(s, {
      x: p.x,
      y: p.y,
      z: p.z,
      vx: p.vx + p.mvx,
      vz: p.vz + p.mvz,
      yaw,
      speed: Math.hypot(p.vx, p.vz),
    });
    s.vy = p.mode === 0 ? p.slope * s.speed : p.vy;
    const up = headroom(phys, p, yaw);
    s.low = k ? damp(s.low, stoop(up, p.tall, k), 9, TICK) : 0;
    const o = lend(k, () => rig.update(TICK, s)),
      head = p.y + p.tall * 0.8,
      dx = p.x - o.x,
      dy = head - o.y,
      dz = p.z - o.z,
      l = Math.hypot(dx, dy, dz);
    out.n++;
    out.far += l;
    out.wall = Math.min(out.wall, near(o.x, o.y, o.z).d);
    if (l > 0.3 && phys.ray(o.x, o.y, o.z, dx / l, dy / l, dz / l, l - 0.1, 0, 0.01, 'view') < l - 0.15) out.hid++;
    if (l < 0.75) out.close++;
    // how far the camera goes on its own in one picture, seen from the body
    if (last) out.jump = Math.max(out.jump, Math.hypot(o.x - last[0] - (p.x - last[3]), o.y - last[1] - (p.y - last[4]), o.z - last[2] - (p.z - last[5]))); // prettier-ignore
    last = [o.x, o.y, o.z, p.x, p.y, p.z];
  }
  M.forget(sim);
  return { i, of: trip.length, at: [p.x, p.y, p.z].map((v) => +v.toFixed(2)), wall: +out.wall.toFixed(3), hid: +(out.hid / out.n).toFixed(4), close: +(out.close / out.n).toFixed(4), jump: +out.jump.toFixed(3), far: +(out.far / out.n).toFixed(2) }; // prettier-ignore
}
const was = JSON.stringify(T.camera);
for (const who of ['p14', 'p04', 'p09']) {
  const r = walk(who, 1, place, WAY);
  if (process.env.SHOW)
    console.log(who, 'outside', JSON.stringify(walk(who, 0, place, WAY)), '\n    inside ', JSON.stringify(r));
  assert.equal(r.i, r.of, `${who} gets through the house and back: ${JSON.stringify(r)}`);
  assert.ok(r.wall > 0.05, `${who}: never in a wall: ${r.wall}`);
  assert.ok(r.hid < 0.02, `${who}: is seen: ${r.hid}`);
  assert.ok(r.close < 0.06, `${who}: not in their neck: ${r.close}`);
  // straight behind the body it meets one corner of the narrow hall head on: 0.48 there, under 0.33 everywhere else
  assert.ok(r.jump < 0.5, `${who}: without a jump: ${r.jump}`);
}
assert.equal(JSON.stringify(T.camera), was, 'the numbers for outside are what they were');
// ---- what is under the feet
{
  const surf = { a: { mat: 'cloth' }, b: { mat: 'stone', floor: 'slate' }, c: { mat: 'planks' }, d: { mat: 'tiles' }, e: { mat: 'pave' } }, // prettier-ignore
    q = new Physics({ surf, more: [], dyn: [], col: Object.keys(surf).map((s, i) => ({ t: 'box', s, c: [i * 2, -0.1, 0], h: [1, 0.1, 1] })) }, []); // prettier-ignore
  assert.deepEqual([0, 1, 2, 3, 4].map((i) => floorAt(q, i * 2, 0, 0)), ['carpet', 'slate', 'wood', 'tile', 'stone']); // prettier-ignore
}
if (process.env.HOME_TOO) {
  // the house as it is, for tuning: not a test, so that work on the house does not break this one
  const { furnish, SURF } = await import('../game/js/rip/home/rooms.js'),
    { EDGE, ROOMS, DOORWAYS } = await import('../game/js/rip/home/plan.js'),
    { col, more } = furnish(),
    home = { name: 'home', surf: SURF, col, more, dyn: [], edge: EDGE, low: -2 },
    // rooms and doors as the plan has them now: the house is still being moved about
    mid = (r) => [(ROOMS[r].x[0] + ROOMS[r].x[1]) / 2, (ROOMS[r].z[0] + ROOMS[r].z[1]) / 2],
    door = (id) => {
      const d = DOORWAYS.find((q) => q.id === id),
        v = ROOMS[d.a][d.side[0]][+d.side[1]];
      return d.side[0] === 'x' ? [v, d.at] : [d.at, v];
    },
    up = [[-0.5, 11.5], [-1.2, 9.3], [-1.18, 6.4], [-1, 5.6], [0.4, 5.6], [0.4, 8.7], [-0.4, 10.2]]; // prettier-ignore
  const WAYS = {
    'in, music, fire': [[-3.4, 11.8], [-4.3, 10.4], [-3.4, 8.2], [-2.9, 4.8], [-2.6, 3], [0, 3.1], [2.85, 4.8], [2.85, 5.6], [2, 9.4], [2.1, 10.65], [0.5, 10.65], [-0.5, 11.5]],
    'den, bench': [...up, [-0.6, door('den')[1]], door('den'), mid('den'), door('den'), [-0.6, door('den')[1]], [-0.4, 10.2], [0.4, door('craft')[1]], door('craft'), mid('craft')],
    'bedroom, bath': [...up, [-0.5, door('sleep')[1]], door('sleep'), [door('dress')[0], door('sleep')[1]], door('dress'), door('bath'), [door('bath')[0], mid('bath')[1]]],
    'mud, loft': [[2.2, 10.7], door('side'), [door('side')[0], door('wash')[1]], door('wash'), mid('wash'), door('wash'), [2.1, door('loft')[1]], door('loft'), mid('loft')],
  }; // prettier-ignore
  for (const [k, way] of Object.entries(WAYS))
    for (const who of ['p14', 'p04', 'p09'])
      console.log(k, who, 'outside', JSON.stringify(walk(who, 0, home, way)), '\n    inside ', JSON.stringify(walk(who, 1, home, way))); // prettier-ignore
}
console.log('ok');
