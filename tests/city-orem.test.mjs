// The mall in Orem without a page: nothing broken, nobody in a wall, one can walk and climb everywhere, the battle's camera has room.
import assert from 'node:assert/strict';
import { check } from '../game/js/rip/cities/kit/check.js';
import { CITY } from '../game/js/rip/cities/orem/map.js';
import { LINES } from '../game/js/rip/cities/orem/lines.js';
import { RUN } from '../game/js/rip/cities/orem/places.js';
import { runLine } from '../game/js/rip/cities/kit/line.js';
import { simOf } from '../game/js/rip/roam/sim.js';
import { PENDANTS, SEATS, TABLES, WEST } from '../game/js/rip/cities/orem/plan.js';
import { SIGNS } from '../game/js/rip/cities/orem/signs.js';
const t = Date.now(),
  { bad, got, text, outs, place, phys, free } = check(CITY, {
    show: process.env.SHOW,
    ways: {
      'into the east fireside lounge': [[23.8, 0], [[26.6, 0], [28.8, 0]]],
      'over the bridge to the big store': [[-58.1, WEST], [[-61, WEST, 0.32], [-63.65, WEST]]],
      'the steps round the trunk': [[-8.35, -39.6], [[-8.2, -41.1, 0.6], [-7.4, -42.5, 1.2], [-4.8, -43.25, 2.0], [-3.85, -41.3, 2.52]]],
      'along the ledge over the shops': [[10.12, -9.4, 3.42], [[10.12, -6.4, 3.42]]],
      'over the bowl on the planks': [[6, 4.7, 5.92], [[6, 0, 5.92], [6, -4.7, 5.92]]],
    },
    lines: LINES,
    wander: +(process.env.WANDER || 10),
  }); // prettier-ignore
console.log(text, Date.now() - t, 'ms', got);
assert.deepEqual(bad, []);
// Two people should fit abreast through the court and the bend into the west hall.
// Leave an uninterrupted queue lane in front of each row of food counters.
for (const [x0, x1, z] of [[-10, -3.5, 0], [3.5, 10, 0], [-37.5, -29, WEST], [6.4, 29.4, -28.9], [6.4, 29.4, -17.7], [6.4, 10, -23.3]]) {
  for (let x = x0; x <= x1; x += 0.25) {
    for (const dz of [-0.32, 0.32]) assert.ok(free(x, z + dz) > 0.29, `blocked aisle at ${x}, ${z + dz}`);
  }
}
// Each long table has one lamp over it. Back-to-back chairs need room for both diners.
for (const [x, z] of TABLES) {
  if (z < -16) assert.equal(PENDANTS.filter(([a, b]) => Math.hypot(x - a, z - b) < 0.5).length, 1);
}
const diners = SEATS.filter((s) => s.tag === 'cafe');
for (const [i, a] of diners.entries())
  for (const b of diners.slice(i + 1))
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 0.8, `overlapping seats at ${a.id}, ${b.id}`);

// Both routes must take every flag in order with time to recover from a stumble.
for (const name of ['from one end to the other', 'from end to end by the climbing wall']) {
  const run = runLine(simOf(place, phys, { person: 'p04' }), LINES[name], { hand: 7 });
  let i = 0;
  for (const [x, y, z] of run.path) {
    const [a, b, c, r] = RUN.gates[i];
    if (Math.hypot(x - a, z - c) < r && Math.abs(y - b) < 1.7 && ++i === RUN.gates.length) break;
  }
  assert.equal(i, RUN.gates.length, name);
  assert.ok(run.t < RUN.secs - 3, name);
}
const used = new Set(outs.flatMap((o) => (o.soft || []).map((q) => q.sign).filter(Boolean)));
console.log(
  'signs nobody hung up:',
  Object.keys(SIGNS).filter((k) => !used.has(k)),
);
