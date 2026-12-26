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
      'into the east fireside lounge': [[22.4, 0], [[25.2, 0], [27.4, 0]]],
      'over the bridge to the big store': [[-53.9, WEST], [[-56.8, WEST, 0.32], [-59.45, WEST]]],
      'the steps round the trunk': [[-6.95, -35.4], [[-6.8, -36.9, 0.6], [-6.0, -38.3, 1.2], [-3.4, -39.05, 2.0], [-2.45, -37.1, 2.52]]],
      'along the ledge over the shops': [[8.72, -8.0, 3.42], [[8.72, -5.0, 3.42]]],
      'over the bowl on the planks': [[4.6, 3.3, 5.92], [[4.6, 0, 5.92], [4.6, -3.3, 5.92]]],
    },
    lines: LINES,
    wander: +(process.env.WANDER || 10),
  }); // prettier-ignore
console.log(text, Date.now() - t, 'ms', got);
assert.deepEqual(bad, []);
// Two people should fit abreast through the court and the bend into the west hall.
// Leave an uninterrupted queue lane in front of each row of food counters.
for (const [x0, x1, z] of [[-8, -3.5, 0], [3.5, 8, 0], [-33, -27.5, WEST], [5, 28, -24.7], [5, 28, -16.3]]) {
  for (let x = x0; x <= x1; x += 0.25) {
    for (const dz of [-0.32, 0.32]) assert.ok(free(x, z + dz) > 0.29, `blocked aisle at ${x}, ${z + dz}`);
  }
}
// Each dining island has its own lamp. Back-to-back chairs need room for both diners.
for (const [x, z] of TABLES) {
  if (z < -14.6) assert.equal(PENDANTS.filter(([a, b]) => Math.hypot(x - a, z - b) < 0.5).length, 1);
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
