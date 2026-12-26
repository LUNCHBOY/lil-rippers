// The numbers of what is hidden here, without a page: secrets.js gives them to L.find and so on, tests/city-anatolia.test.mjs climbs, runs and flies them.
import { Y, RIDGE, G, HANG, DOVES, TOP } from './plan.js';
const { PI } = Math;
/** on top of the tall rock, over the rope: the highest place one can stand */
export const PEAK = { at: TOP, r: 0.95 };
/** from the doors down to the garden, the way the horses take in the morning. [x, y, z, how near, yaw] */
export const RUN = {
  from: [-9.2, Y.c, 10.6, PI / 2],
  secs: 10.5,
  gates: [
    [-4.6, Y.c, 10.3, 1.1, PI / 2],
    [3.6, Y.c, 10.0, 1.1, PI / 2],
    [11.1, Y.d, 8.9, 1.15, 2.6],
    [11.4, Y.d, 4.5, 1.15, -2.6],
    [6.0, 0, 3.0, 1.15, -PI / 2],
    [4.35, 0, -2.6, 1.15, PI],
    [0.15, Y.g, -8.77, 1.15, -2.0],
    [-5.8, Y.g, -9.3, 1.1, -PI / 2],
    [-9.6, Y.g, -11.8, 1.1, -2.0],
    [-14.25, Y.g, -12.85, 1.15, -PI / 2],
  ],
};
/** five balls of wool that ran away from the loom, one on every terrace: garden, bowl, dyers’ ridge, breakfast, upper terrace */
export const WOOLS = [
  [5.0, Y.g, -9.9, 0.4],
  [7.6, 0, 5.2, 1.2],
  [37.5, RIDGE[3], -8.5, 2.2],
  [-8.6, Y.b, -5.9, 0.9],
  [4.7, Y.c, 11.6, 2.6],
];
/** in the basket that hangs in the air: nobody would plant a tulip there */
export const TULIP = { at: [HANG.x, HANG.y + 1.25, HANG.z + 0.1], r: 1.5 };
/** one hole of the first pigeon house, on the side one does not walk past */
export const DOVE = { at: [DOVES[0][0] - 0.87, Y.g + (DOVES[0][2] - Y.g) * 0.5, DOVES[0][1]], r: 1.4 };
/** beside the balloon on the arrival, away from the way out */
const side = G.facing('balloon', 1.45, 0);
export const BOARD = { at: [side.x, Y.d + 1.1, side.z], r: 1.3 };
export const HIDDEN = { 'anatolia.peak': PEAK, 'anatolia.run': RUN, 'anatolia.kilim': { at: WOOLS }, 'anatolia.tulip': TULIP, 'anatolia.dove': DOVE, 'anatolia.fly': { at: [side.x, Y.d, side.z], r: 1.3 } }; // prettier-ignore
