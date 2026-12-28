import assert from 'node:assert/strict';
import { check } from '../game/js/rip/cities/kit/check.js';
import { CITY } from '../game/js/rip/cities/sailport/map.js';
const { bad, got, text } = check(CITY, {
  ways: {
    'ferry to Hall': [
      [0, 31],
      [
        [0, 25],
        [0, 17],
        [0, 10],
        [0, 4],
        [0, 2],
      ],
    ],
    'balloon landing': [
      [21, 0],
      [
        [19, 0],
        [19, -12],
        [17, -16],
        [14.3, -17],
      ],
    ],
    'side exits': [
      [-21, 0],
      [
        [-15, 0],
        [-9, 0],
        [-4, 0],
        [0, 4],
        [4, 0],
        [9, 0],
        [15, 0],
        [21, 0],
      ],
    ],
  },
});
console.log(text, got);
assert.deepEqual(bad, []);
