// Ways over the mountain that never stop. How to read them: kit/line.js. tests/city-timp.test.mjs runs every one of them.
import { H, onSlope } from './beds.js';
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
    from: [-2.6, -34.6, Y6],
    by: ['SLIDE'],
    go: [
      [1.2, -36.0, null, 'slide'],
      [6.5, -32.4, null, 'slide'],
      [12.0, -28.6, null],
      [16.5, -25.4, null],
      [16.2, -22.0, H[1]],
    ],
  },
};
/** ways one must be able to walk and climb */
export const WAYS = {
  'up the letter': [[14.6, -19.6, H[1]], [[16.6, -23.4, H[1]], onSlope(0, 0.08), onSlope(0, 0.35), onSlope(0, 0.65), onSlope(0, 0.95), [-0.4, -35, Y6], [-3.2, -31, Y6], [-4.4, -27.1, Y6]]], // prettier-ignore
};
/** how the test gets to the secrets */
export const SECRETS = {
  'timp.slide': { line: { by: [], go: DOWN } },
  // the mountain is too large for the test that walks everywhere: it gives up before it comes to the creek
  'timp.meadow': { ways: { 0: [[40.4, 10.6, 0], [[34.6, 7.4, 0], [32.2, 0.5, 0], [33.4, -3.0, 0]]] } }, // prettier-ignore
};
