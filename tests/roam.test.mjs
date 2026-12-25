// Walking about, without a page: the maths of what is meant, and all fourteen in a small lane of boxes.
import assert from 'node:assert/strict';
import { Physics } from '../game/js/physics.js';
import { inside, apart, awake, fit, before, openView, whereTo } from '../game/js/rip/roam/near.js';
import { TICK } from '../game/js/sim/sim.js';
import { pack, BTN } from '../game/js/sim/input.js';
import { BALL } from '../game/js/sim/state.js';
import { CAST } from '../game/js/cast/index.js';
import * as M from '../game/js/rip/roam/sim.js';
import { EDGE, DOORS, SPAWN } from '../game/js/rip/alley/plan.js';
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);
// ---- what is meant
{
  const me = { x: 0, y: 0, z: 0, yaw: 0 };
  assert.ok(fit(me, 0, 0, 1, 1.3) < fit(me, 0.7, 0, 0.7, 1.3), 'straight ahead beats aside');
  assert.equal(fit(me, 0, 0, -1, 1.3), Infinity, 'not behind you');
  assert.equal(fit(me, 0, 0, 2, 1.3), Infinity, 'not out of reach');
  assert.equal(fit(me, 0, 3, 0.5, 1.3), Infinity, 'not on the roof above');
  // two things at the same distance: whichever is shown stays, so nothing flickers
  const a = [0.3, 0, 0.9, 1.3],
    b = [-0.32, 0, 0.9, 1.3];
  assert.ok(fit(me, ...b, true) < fit(me, ...a));
  assert.ok(fit(me, ...a, true) < fit(me, ...b));
  assert.ok(fit(me, 0, 0, 1.4, 1.3, true) < Infinity, 'a little further before it goes');
}
// ---- the edge of the place
{
  const p = { x: SPAWN.x, z: SPAWN.z };
  assert.ok(inside(EDGE, p));
  assert.deepEqual(p, { x: SPAWN.x, z: SPAWN.z }, 'inside nothing is moved');
  const o = { x: 8, z: 12 };
  assert.ok(!inside(EDGE, o));
  near(o.x, 6.7, 1e-6);
  near(o.z, 12, 1e-6);
  for (const [k, d] of Object.entries(DOORS)) {
    const s = before(d);
    assert.ok(inside(EDGE, { x: s.x, z: s.z }), `in front of ${k} is inside`);
    assert.ok(Math.hypot(s.x - d.x, s.z - d.z) > 1);
  }
}
// ---- the door you came out of keeps quiet, whatever its reach, until you turn round to it or go away
for (const r of [1.35, 1.45, 1.6]) {
  const d = { x: 1, y: 0, z: 2, yaw: 0.7, r },
    me = before(d);
  assert.ok(!awake(me, d), 'just come out');
  assert.ok(awake({ ...me, yaw: me.yaw + Math.PI }, d), 'turned round');
  assert.ok(awake(before(d, r + 0.5), d), 'gone away');
}
// ---- which place a door is in
{
  const none = { at: null, door: null };
  assert.equal(whereTo({}, none), 'home', 'the game begins at home');
  assert.equal(whereTo({ door: 'box' }, none), 'home');
  assert.equal(whereTo({ door: 'cup' }, { at: 'home', door: null }), 'alley');
  assert.equal(whereTo({ at: 'home', door: 'shop' }, none), 'home', 'who says where is right');
  assert.equal(whereTo({ door: 'shop' }, { at: 'mexico', door: 'shop' }), 'mexico', 'back to where you used it');
  assert.equal(whereTo({ door: 'box' }, { at: 'mexico', door: null }), 'mexico', 'the menu does not end a journey');
  assert.equal(whereTo({}, { at: 'mexico', door: null }), 'mexico');
}
// ---- past people
{
  const p = { x: 0.1, y: 0, z: 0, vx: -4, vz: 0 };
  let most = 0;
  for (let i = 0; i < 60; i++) {
    const x = p.x;
    apart(p, [{ x: 0, z: 0, r: 0.25 }], TICK);
    most = Math.max(most, Math.abs(p.x - x));
  }
  assert.ok(p.x > 0.5, 'out of them');
  assert.ok(most < 0.12, 'and never with a jerk');
  assert.ok(p.vx > -0.1, 'not running on into them');
  const q = { x: 0, y: 0, z: 0, vx: 0, vz: 0 };
  apart(q, [{ x: 0, z: 0, r: 0.25 }], TICK);
  assert.ok(Number.isFinite(q.x) && q.x !== 0);
}
// ---- the first picture
near(
  openView(1, () => 9),
  1,
);
assert.notEqual(
  openView(0, (a) => (Math.abs(a) < 0.3 ? 0.5 : 9)),
  0,
);
// ---- all fourteen
const box = (min, max, n = 'wall') => ({ t: 'box', c: min.map((v, i) => (v + max[i]) / 2), h: min.map((v, i) => (max[i] - v) / 2), n, mat: 'wood' }), // prettier-ignore
  place = () => ({
    surf: { wall: { mat: 'plaster' }, floor: { mat: 'wood' } },
    more: [],
    dyn: [],
    col: [
      box([-20, -0.5, -20], [20, 0, 20], 'floor'),
      box([-2, 0, -20], [-1.7, 4, 20]),
      box([1.7, 0, -20], [2, 4, 20]),
      box([-1, 0, 6], [1, 0.75, 7]),
    ],
  });
for (const who of CAST) {
  const pl = place(),
    phys = new Physics(pl, []),
    sim = M.simOf(pl, phys, { person: who.id }),
    p = sim.players[0],
    had = phys.movers.length;
  const go = (secs, i) => {
    let high = 0;
    for (let t = 0; t < secs; t += TICK) {
      sim.step([pack({ b: 0, mx: 0, mz: 0, yaw: 0, pitch: 0, ...i })]);
      high = Math.max(high, p.y);
      assert.ok(Math.abs(p.x) < 1.7 && Number.isFinite(p.x + p.y + p.z), `${who.id} stays in the lane`);
    }
    return high;
  };
  assert.equal(sim.balls[0].mode, BALL.NONE, 'no ball');
  go(0.5, { mz: 1 });
  const run = p.vz;
  assert.ok(run > 1.2, `${who.id} runs: ${run}`);
  go(0.4, { mz: 1, b: BTN.SPRINT });
  assert.ok(p.vz > run * 1.05, `${who.id} sprints: ${run} ${p.vz}`);
  go(0.8, {});
  assert.ok(Math.hypot(p.vx, p.vz) < 0.2, `${who.id} stops`);
  assert.ok(go(0.8, { b: BTN.JUMP }) > 0.2, `${who.id} jumps`);
  // over or onto the crate
  Object.assign(p, { x: 0, y: 0, z: 4.6, vx: 0, vz: 0 });
  let on = 0;
  for (let i = 0; i < 8 && on < 0.7 && p.z < 7.2; i++) on = Math.max(on, go(0.35, { mz: 1, b: i % 2 ? 0 : BTN.JUMP }));
  assert.ok(on > 0.7 || p.z > 7.2, `${who.id} gets onto a crate or over it: ${on.toFixed(2)} ${p.z.toFixed(2)}`);
  // against a wall with all their might
  go(1, { mx: 1, b: BTN.SPRINT });
  M.forget(sim);
  assert.equal(phys.movers.length, had - sim.bodies.length);
  assert.equal(phys.movers.length, 0, 'nothing of it stays in the walls');
}
console.log('ok');
