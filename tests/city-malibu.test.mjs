// Zuma Beach without a page: nothing broken, nobody in a wall, one can walk and climb everywhere, the battle's camera has room.
import assert from 'node:assert/strict';
import { check } from '../game/js/rip/cities/kit/check.js';
import { CITY } from '../game/js/rip/cities/malibu/map.js';
import { LINES } from '../game/js/rip/cities/malibu/lines.js';
import { SIGNS } from '../game/js/rip/cities/malibu/signs.js';
const t = Date.now(),
  { bad, got, text, outs } = check(CITY, {
    show: process.env.SHOW,
    ways: {
      'up the trail': [[-18.1, 10.6], [[-18.1, 6, 1.8], [-18.1, 3.2, 3.2]]],
      'over the arch': [[-16.4, -6.6, 3.2], [[-14.4, -8.6, 3.2], [-13.8, -14, 3.9]]],
      'through the arch to the pools': [[-10.6, -11], [[-14.2, -11.1], [-16.4, -11.2]]],
      'up the ramp of the tower': [[0.6, -12.2], [[-3.0, -10.0, 1.0], [-5.6, -8.7, 1.9]]],
      'up the steps to the car park': [[12.9, 9.9], [[12.9, 15.6, 1.75]]],
      'up the ramp to the car park': [[14.0, 12.3], [[15.2, 13.7], [19.9, 13.7, 1.75], [20, 16, 1.75]]],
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
