// The hero's way to the bowl: along the paths, round the corner, never a jump, and always there in the end.
import assert from 'node:assert/strict';
import { Stroll, way } from '../game/js/rip/tour/path.js';
import { PATHS } from '../game/js/rip/alley/plan.js';
const near = (a, b, d = 0.05) => Math.hypot(a.x - b.x, a.z - b.z) <= d;
// a corner: 0 -- 1
//                |
//                2      and 3 on its own
const L = { points: [[0, 0, 0], [6, 0, 0], [6, 0, 6], [20, 0, 20]], links: [[0, 1], [1, 2]] }; // prettier-ignore
const w = way(L, { x: -1, z: 0 }, { x: 6, z: 7 });
assert.deepEqual(w.map((p) => [p.x, p.z]), [[-1, 0], [0, 0], [6, 0], [6, 6], [6, 7]]); // prettier-ignore
assert.equal(way(null, { x: 0, z: 0 }, { x: 1, z: 1 }).length, 2, 'no paths: straight there');
assert.equal(way({ points: [[0, 0, 0], [9, 0, 9]], links: [] }, { x: 0, z: 0 }, { x: 9, z: 9 }).length, 2, 'no way through: straight there'); // prettier-ignore
/** the whole walk in steps of a sixtieth */
function run(list, speed = 1.75) {
  const s = new Stroll(list),
    end = list.at(-1);
  let t = 0,
    last = { ...s.s };
  while (!s.s.there && t < 60) {
    const q = s.step(1 / 60, speed);
    assert.ok(Math.hypot(q.x - last.x, q.z - last.z) <= speed / 60 + 0.031, 'no jump');
    assert.ok([q.x, q.z, q.yaw].every(Number.isFinite));
    last = { ...q };
    t += 1 / 60;
  }
  assert.ok(near(s.s, end), 'there');
  assert.equal(s.s.vx, 0);
  return t;
}
const t = run(w);
assert.ok(t > 6 && t < 12, `about eight seconds, not ${t.toFixed(1)}`);
assert.equal(new Stroll([{ x: 1, z: 2 }]).s.there, true, 'who is there already does not walk');
// every corner of the alley to every other
const P = PATHS.points.map(([x, , z]) => ({ x, z }));
for (const a of P) for (const b of P) if (a !== b) run(way(PATHS, a, b), 1.75 * 4);
console.log('tour-path ok');
