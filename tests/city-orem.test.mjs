// The mall in Orem without a page: nothing broken, nobody in a wall, one can walk and climb everywhere, the battle's camera has room.
import assert from 'node:assert/strict';
import { check } from '../game/js/rip/cities/kit/check.js';
import { CITY } from '../game/js/rip/cities/orem/map.js';
import { LINES } from '../game/js/rip/cities/orem/lines.js';
import { RUN } from '../game/js/rip/cities/orem/places.js';
import { runLine } from '../game/js/rip/cities/kit/line.js';
import { simOf } from '../game/js/rip/roam/sim.js';
import { WEST } from '../game/js/rip/cities/orem/plan.js';
import { SIGNS } from '../game/js/rip/cities/orem/signs.js';
const t = Date.now(),
  { bad, got, text, outs, place, phys } = check(CITY, {
    show: process.env.SHOW,
    ways: {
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
