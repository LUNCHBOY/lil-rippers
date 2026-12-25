// The mall in Orem without a page: nothing broken, nobody in a wall, one can walk and climb everywhere, the battle's camera has room.
import assert from 'node:assert/strict';
import { check } from '../game/js/rip/cities/kit/check.js';
import { CITY } from '../game/js/rip/cities/orem/map.js';
import { LINES } from '../game/js/rip/cities/orem/lines.js';
import { SIGNS } from '../game/js/rip/cities/orem/signs.js';
const t = Date.now(),
  { bad, got, text, outs } = check(CITY, {
    show: process.env.SHOW,
    ways: {
      'over the bridge to the big store': [[-14.9, 0], [[-17.8, 0, 0.32], [-20.45, 0]]],
      'the steps round the trunk': [[-5.95, -20.4], [[-5.8, -21.9, 0.6], [-5.0, -23.3, 1.2], [-2.4, -24.05, 2.0], [-1.45, -22.1, 2.52]]],
      'along the ledge over the shops': [[8.72, -8.0, 3.42], [[8.72, -5.0, 3.42]]],
      'over the bowl on the planks': [[4.6, 3.3, 5.92], [[4.6, 0, 5.92], [4.6, -3.3, 5.92]]],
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
