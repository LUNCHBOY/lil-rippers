// The trail over the sound: nothing to fall through, every way free, every line runs, the climb and the course can be done
import assert from 'node:assert/strict';
import { CITY } from '../game/js/rip/cities/seattle/map.js';
import { LINES, SECRETS } from '../game/js/rip/cities/seattle/lines.js';
import { checkSecrets } from '../game/js/rip/roam/secrets/check.js';
import { HIDDEN, foot } from '../game/js/rip/cities/seattle/plan.js';
import { TRAIL, FLIGHTS } from '../game/js/rip/cities/seattle/ground.js';
import { check } from '../game/js/rip/cities/kit/check.js';
import { skips, tilt, pull, NEED, cadence } from '../game/js/rip/cities/seattle/skip.js';
const p = (x, z) => [x, z, foot(x, z)],
  way = (l) => l.map(([x, z]) => p(x, z)),
  go = (a) => [a[0], a.slice(1)],
  round = [...way(TRAIL.start), ...way(TRAIL.wood)],
  down = [...way(TRAIL.edge), ...FLIGHTS.flatMap((f) => [f.a, f.b]), ...way(TRAIL.beach), ...way(TRAIL.climb)];
const t = Date.now(),
  r = check(CITY, {
  show: process.env.SHOW,
  wander: +(process.env.WANDER || 10),
  ways: {
    'round the loop to the lookout': go(round),
    'down to the beach and back': go(down),
    'up the big cedar': SECRETS['seattle.tree'].way,
  },
  lines: LINES,
}); // prettier-ignore
console.log(r.text, Date.now() - t, 'ms', r.got);
const H = Object.fromEntries(Object.entries(HIDDEN).map(([k, v]) => [k, { ...v, ...SECRETS[k] }]));
// the gates stand on the ground, as secrets.js puts them
H['seattle.run'].gates = H['seattle.run'].gates.map(([x, z, q, y]) => [x, y ?? (x < -29 ? -7.2 : foot(x, z)), z, q]);
H['seattle.run'].from = [H['seattle.run'].from[0], H['seattle.run'].from[1], H['seattle.run'].from[2]];
const c = checkSecrets(r, H);
console.log(c.got, Date.now() - t, 'ms');
assert.deepEqual([...r.bad, ...c.bad], []);
// ---- Both dimensions matter even on the very first stone.
const stone = cadence(() => 0.25)(0);
for (let t = 0; t < 6; t += 0.01) {
  assert.ok(skips(t, stone) < NEED);
  if (pull(t, stone) > 0.96) assert.ok(skips(t, stone, -tilt(t, stone)) >= NEED);
}
