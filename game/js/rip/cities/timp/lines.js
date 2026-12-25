// Ways over the mountain that never stop. How to read them: kit/line.js. tests/city-timp.test.mjs runs every one of them.
import { H, onSlope } from './beds.js';
import { SIT } from './hidden.js';
const [, , Y2, , , , Y6, , , Y9] = H;
/** down in one go: sit down on the snow, over the lip of the gully, through the flowers, off the edge into the pool */
const DOWN = [
  [-23.9, 17.6, null, 'slide'],
  [-19.6, 17.5, null, 'slide'],
  [-13.2, 17.3, null, 'slide'],
  [-6.8, 16.9, null],
  [-2.4, 16.3, null],
  [0.4, 14.2, null, 'slide'],
  [5.0, 11.5, null],
  [9.4, 9.0, null],
  [11.9, 4.0, Y2],
  [13.6, -1.4, Y2],
  [16.4, -5.6, null, 'jump'],
  [22.8, -6.2, -0.5],
];
export const LINES = {
  'down in one go': { from: [-25.6, 17.5, Y9], by: ['SLIDE'], go: DOWN },
  // the letter is a slope like any other, and the whitest of them
  'down the letter': {
    from: [-7.4, -51.0, H[10]],
    by: ['SLIDE'],
    go: [
      [...onSlope(0, 0.97).slice(0, 2), null, 'slide'],
      [...onSlope(0.2, 0.7).slice(0, 2), null, 'slide'],
      [...onSlope(0.2, 0.35).slice(0, 2), null],
      [...onSlope(0.4, 0.05).slice(0, 2), null],
      [-3.5, -31.4, Y6],
    ],
  },
};
const UP = [[-4.6, -26.3, Y6], [[-3.5, -28.8, Y6], [-3.4, -31.4, Y6], onSlope(0, 0.06), onSlope(-0.6, 0.3), onSlope(0.2, 0.6), onSlope(0.4, 0.92), [-7.5, -50.8, H[10]]]]; // prettier-ignore
/** ways one must be able to walk and climb */
export const WAYS = {
  'up the letter': UP, // prettier-ignore
};
/** how the test gets to the secrets */
export const SECRETS = {
  'timp.slide': { line: { by: [], go: DOWN } },
  // the mountain is too large for the test that walks everywhere: it gives up before it comes to the creek
  'timp.meadow': { ways: { 0: [[40.4, 10.6, 0], [[34.6, 7.4, 0], [32.2, 0.5, 0], [33.4, -3.0, 0]]], 3: UP } }, // prettier-ignore
  'timp.camp': { way: [[33.4, 9.9, 0], [[32.6, 9.6, 0], [SIT[0], SIT[2], 0]]] }, // prettier-ignore
  'timp.hut': { way: [[0.2, 11, H[4]], [[-2.6, 15.0, H[4]], [-6.6, 13.2, H[4]], [-8.6, 11.0, H[4]], [-9.6, 9.3, H[4]]]] }, // prettier-ignore
};
