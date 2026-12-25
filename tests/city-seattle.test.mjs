// The trail over the sound: nothing to fall through, every way free, every line runs, the climb and the course can be done
import assert from 'node:assert/strict';
import { CITY } from '../game/js/rip/cities/seattle/map.js';
import { LINES } from '../game/js/rip/cities/seattle/lines.js';
import { STEPS } from '../game/js/rip/cities/seattle/wood.js';
import { HIDDEN, foot } from '../game/js/rip/cities/seattle/plan.js';
import { TRAIL, FLIGHTS } from '../game/js/rip/cities/seattle/ground.js';
import { check } from '../game/js/rip/cities/kit/check.js';
const p = (x, z) => [x, z, foot(x, z)],
  way = (l) => l.map(([x, z]) => p(x, z)),
  go = (a) => [a[0], a.slice(1)],
  round = [...way(TRAIL.start), ...way(TRAIL.wood)],
  down = [...way(TRAIL.edge), ...FLIGHTS.flatMap((f) => [f.a, f.b]), ...way(TRAIL.beach), ...way(TRAIL.climb)];
const t = Date.now(),
  { bad, got, text } = check(CITY, {
  show: process.env.SHOW,
  wander: +(process.env.WANDER || 10),
  ways: {
    'round the loop to the lookout': go(round),
    'down to the beach and back': go(down),
    'up the big cedar': [p(-13.6, 16.2), [...STEPS.map((s) => [s.x, s.z, s.y]), [HIDDEN['seattle.tree'].at[0], HIDDEN['seattle.tree'].at[2], HIDDEN['seattle.tree'].at[1]]]],
  },
  lines: LINES,
}); // prettier-ignore
console.log(text, Date.now() - t, 'ms', got);
assert.deepEqual(bad, []);
