// The four secrets of the house, without a page: the marbles, the moon and the socks can be reached, the highest place is climbed with the real
// movement and nobody finds a higher one, and the rolling basket rewards leading the throw.   SHOW=1 prints the numbers
import assert from 'node:assert/strict';
import { Physics } from '../game/js/physics.js';
import { TICK } from '../game/js/sim/sim.js';
import { MOVE } from '../game/js/sim/state.js';
import { pack, BTN } from '../game/js/sim/input.js';
import { simOf } from '../game/js/rip/roam/sim.js';
import { fit } from '../game/js/rip/roam/near.js';
import { dice } from '../game/js/map/shape.js';
import { EDGE, F, LAND } from '../game/js/rip/home/plan.js';
import { furnish, SURF, SPAWN, PATHS } from '../game/js/rip/home/rooms.js';
import { MARBLES, HIGH, MOON, SOCK, Toss, WIN } from '../game/js/rip/home/hidden.js';
import { at } from '../game/js/rip/secrets/index.js';
const { hypot, atan2, abs, min, max } = Math,
  { col, more, rooms } = furnish(),
  place = { name: 'home', surf: SURF, col, more, dyn: [], edge: EDGE, spawn: SPAWN, low: -2 },
  phys = new Physics(place, []),
  show = (...a) => process.env.SHOW && console.log(...a);
assert.deepEqual(at('home').map((s) => s.id), ['home.sock', 'home.marbles', 'home.high', 'home.nook']); // prettier-ignore
const names = Object.values(rooms).flatMap((r) => r.live.map((l) => l.name));
for (const n of ['marble0', 'marble1', 'marble2', 'marble3', 'marble4', 'laundry', 'socks', 'cap', 'stars'])
  assert.equal(names.filter((k) => k === n).length, 1, `${n} is there once`);
const body = (who, x, y, z) => {
    const sim = simOf(place, phys, { person: who }),
      p = sim.players[0];
    Object.assign(p, { x, y, z, gy: y });
    return { sim, p };
  },
  /** walks straight there from the next point of the paths, as anybody would */
  walkTo = (who, x, y, z, r) => {
    const from = [...PATHS.points, [-1.6, 0, 16]] // (no path leads into the room with the loft)
      .filter((q) => abs(q[1] - y) < 0.3)
      .sort((a, b) => hypot(a[0] - x, a[2] - z) - hypot(b[0] - x, b[2] - z))
      .slice(0, 3);
    return from.some((q) => {
      const { sim, p } = body(who, ...q);
      for (let t = 0; t < 5; t += TICK) {
        const yaw = atan2(x - p.x, z - p.z);
        if (hypot(x - p.x, z - p.z) < r && fit({ x: p.x, y: p.y, z: p.z, yaw }, x, y, z, r) < 9) return true;
        sim.step([pack({ b: 0, mx: 0, mz: 0.8, yaw, pitch: 0 })]);
      }
      show('not from', q, 'ends', p.x.toFixed(2), p.y.toFixed(2), p.z.toFixed(2));
      return false;
    });
  };
for (const who of ['p01', 'p14', 'p09']) {
  MARBLES.forEach(({ at: [x, y, z] }, i) => {
    assert.ok(abs(phys.ground(x, y + 0.6, z, 0, 'crew') - y) < 0.03, `marble ${i} lies on the floor`);
    assert.ok(walkTo(who, x, y, z, 0.7), `${who} gets to marble ${i}`);
  });
  assert.ok(walkTo(who, MOON.touch[0], 0, MOON.touch[2], 1.1), `${who} gets to the moon`);
  assert.ok(walkTo(who, SOCK.basket[0], F, SOCK.basket[2], 1.2), `${who} gets to the basket`);
  // up on the cabinet: walk to it from the middle of the room, and jump
  const { sim, p } = body(who, 4.35, F, 8.9);
  let there = 0,
    took = 0;
  for (let t = 0; t < 12 && there < 0.5; t += TICK) {
    const [x, , z] = HIGH.at,
      way = p.z > 6.3 && p.x < 4.75 ? [4.6, 5.95] : [x, z],
      d = hypot(x - p.x, z - p.z);
    if (abs(p.y - HIGH.at[1]) < 0.06 && d < 0.4 && p.mode === MOVE.GROUND) (there += TICK), sim.step([pack({ b: 0, mx: 0, mz: 0, yaw: p.yaw, pitch: 0 })]); // prettier-ignore
    else sim.step([pack({ b: d < 1.15 && t % 0.7 < 0.1 ? BTN.JUMP : 0, mx: 0, mz: min(1, max(0.35, d)), yaw: atan2(way[0] - p.x, way[1] - p.z), pitch: 0 })]); // prettier-ignore
    took = t;
  }
  show(who, 'is up after', took.toFixed(1), 's at', p.x.toFixed(2), (p.y - F).toFixed(2), p.z.toFixed(2));
  assert.ok(there >= 0.5, `${who} stands on the cabinet, not at ${p.x.toFixed(2)} ${p.y.toFixed(2)} ${p.z.toFixed(2)}`);
  assert.ok(hypot(p.x - HIGH.at[0], p.z - HIGH.at[2]) < 0.42);
}
// ---- people who jump at everything on the upper floor and on the stairs never stand higher
let high = [0];
const starts = [[3, 8.4, F], [4.4, 9.0, F], [4.6, 6.1, F], [2.2, 6.3, F], [2.6, 13.5, F], [2.4, 15.2, F], [-6.9, 12.1, F], [-5.6, 11.4, F], [-0.2, 9.6, F], [0.4, 8.6, F], [2.2, 19.7, F], [-1, 5.6, LAND], [2.6, 12.6, F], [-8, 12, F]]; // prettier-ignore
starts.forEach(([x, z, y], n) => {
  const r = dice(n + 91),
    { sim, p } = body(n % 2 ? 'p02' : 'p14', x, y, z);
  let yaw = r() * 6.3;
  for (let t = 0; t < 22; t += TICK) {
    if (r() < 0.02) yaw = r() * 6.3;
    sim.step([pack({ b: (r() < 0.25 ? BTN.JUMP : 0) | (n % 3 ? BTN.SPRINT : 0), mx: 0, mz: 1, yaw, pitch: 0 })]);
    if (p.mode === MOVE.GROUND && p.y > high[0] && abs(p.vy) < 0.01 && abs(p.gy - p.y) < 0.02) high = [p.y, p.x, p.z];
  }
});
show('highest', high.map((v) => v.toFixed(2)).join(' '), 'the cabinet', HIGH.at[1].toFixed(2));
assert.ok(high[0] < HIGH.at[1] + 0.02, `somebody stands higher: ${high.map((v) => v.toFixed(2))}`);
// The same visible pass works at different refresh rates. No input has
// to be timed against a charge or an animation. Introduce aiming error.
for (const hz of [20, 30, 60, 144]) {
  const g = new Toss(), dt = 1 / hz;
  let cooldown = 0;
  for (let i = 0; i < hz * 14 && !g.over; i++) {
    const target = g.speed > 0 ? 0.25 : -0.25;
    g.steer(abs(target - g.side) > 0.06 ? Math.sign(target - g.side) : 0, dt);
    cooldown -= dt;
    if (cooldown <= 0 && abs(g.basket + g.speed * 0.34 - g.side) < 0.05) {
      g.press();
      cooldown = 0.5;
    }
    g.step(dt);
  }
  assert.ok(g.inside >= WIN, 'leading a pass wins at ' + hz);
  show('Laundry Day', hz, g.inside, g.best);
}
// Repeated taps from a parked aim, even at a favorable phase, rarely win.
let blind = 0, tried = 0;
for (const side of [-0.73, -0.3, 0, 0.3, 0.73]) for (let rate = 3; rate <= 85; rate++) {
  const g = new Toss();
  g.side = side;
  for (let i = 0; i < 14 * 60 && !g.over; i++) {
    if (!(i % rate)) g.press();
    g.step(1 / 60);
  }
  blind += +(g.inside >= WIN);
  tried++;
}
show('Laundry Day · fixed taps', blind, 'of', tried);
assert.ok(blind / tried < 0.04);
console.log('ok');
