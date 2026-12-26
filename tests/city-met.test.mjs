// The museum without a page: nothing broken, nobody in a wall, one can walk and climb everywhere, the battle's camera has room.
import assert from 'node:assert/strict';
import { check } from '../game/js/rip/cities/kit/check.js';
import { CITY } from '../game/js/rip/cities/met/map.js';
import { WAYS, LINES } from '../game/js/rip/cities/met/lines.js';
const t = Date.now(),
  { bad, got, text } = check(CITY, {
    show: process.env.SHOW,
    ways: WAYS,
    lines: LINES,
    wander: +(process.env.WANDER || 10),
  });
console.log(text, Date.now() - t, 'ms', got);
assert.deepEqual(bad, []);
