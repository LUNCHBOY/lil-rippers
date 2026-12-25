// Mexico City without a page: nothing broken, nobody in a wall, one can walk and climb everywhere, the battle's camera has room.
import assert from 'node:assert/strict';
import { check } from '../game/js/rip/cities/kit/check.js';
import { CITY } from '../game/js/rip/cities/mexico/map.js';
import { LINES } from '../game/js/rip/cities/mexico/lines.js';
import { SIGNS } from '../game/js/rip/cities/mexico/signs.js';
const t = Date.now(),
  { bad, got, text, outs } = check(CITY, {
    show: process.env.SHOW,
    ways: {
      'through the arch into the courtyard': [[-9, 0], [[-13, 0], [-17, 0], [-19.6, -1.6]]],
      'up the iron stair and over the arch': [[-19.8, 3.3], [[-14.6, 3.3, 3.5], [-13, 0, 3.5], [-13, -3, 3.5]]],
      'onto the flower stand': [[-4.6, -7.4], [[-6.06, -7.59, 0.75], [-7.27, -6.53, 2.3]]],
      'from the flowers to the balcony and the roofs': [[-7.27, -6.53, 2.3], [[-8.11, -5.61, 2.75], [-8.93, -6.43, 3.5], [-10.59, -4.76, 3.5], [-12.4, -3.4, 3.5]]],
    },
    lines: LINES,
    wander: +(process.env.WANDER || 10),
  }); // prettier-ignore
console.log(text, Date.now() - t, 'ms', got);
assert.deepEqual(bad, []);
const used = new Set(outs.flatMap((o) => (o.soft || []).map((q) => q.sign).filter(Boolean)));
console.log(
  'signs nobody hung up:',
  Object.keys(SIGNS).filter((k) => !used.has(k)),
);
