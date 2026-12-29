// Ways through the museum. WAYS: can one get there at all, by foot and by climbing. LINES never stop: how to read them is in kit/line.js.
import { U, STAIR, STEP } from './plan.js';
export const WAYS = {
  'through the iron gate to the samurai gallery': [[0, -46], [[0, -51], [0, -63.6], [-4.3, -66.5], [0, -69.3], [4.3, -66.5], [0, -63.6]]],
  'up the stairs': [[0, -9.2], [[0, -15.4, STAIR.rise * 12], [0, STAIR.top - 0.7, U]]],
  'over the restorers boards onto the temple': [[34.5, -12.8, U], [[34.5, -5, U], [34.5, -2.6, 5.58], [32.7, 0, 5.58], [28.5, 0, 5.26]]],
  'from the temple floor up the boards': [[31.1, -5], [[33.4, -4.8, 2.66]]],
  'up the blocks to the deck': [[-13.6, 16], [[-13.6, 13.75, 1.5], [-13.6, 12.35, 2.9], [-13.6, 10.3, U]]],
}; // prettier-ignore
/** a climb from the floor by a STEP up to the upper floor: from, the top of it, and where one ends */
const climb = (from, by, to) => {
  const l = Math.hypot(by[0] - from[0], by[1] - from[1]), u = [(by[0] - from[0]) / l, (by[1] - from[1]) / l]; // prettier-ignore
  return { from: [...from, 0], by: ['MANTLE', 'MANTLE'], go: [[by[0] - u[0] * 1.7, by[1] - u[1] * 1.7, 0, 'jump'], [by[0], by[1], STEP.h, 'jump'], [...to, U]] }; // prettier-ignore
};
export const LINES = {
  // round all five wings on the upper floor, over everybody's heads: the children's deck, the court, the hall, the workshop, the water, the music, the knights
  'over all five wings': {
    from: [-10.8, 10.5, U],
    by: ['MANTLE'],
    go: [
      [-24.4, 10.6, U], [-26.2, 9.4, U], [-26.35, 7.0, U, 'jump'], [-26.35, 3.6, 6.8], [-26.4, 0.9, 6.8], [-27.6, 0, 6.8], [-32.0, 0, 6.8], [-33.3, -0.9, 6.8], [-33.35, -5.2, 6.8], [-32.4, -7.0, U],
      [-16.4, -6.5, U], [-13.4, -6.5, U], [-11.2, -6.6, U], [-7.4, -6.6, U], [-6.05, -8, U], [-6, -20.6, U], [-4.6, -22.2, U], [4.6, -22.2, U], [6, -20.6, U], [6, -15.4, U], [7.2, -14.1, U], [9.4, -13.9, U], [12, -12.1, U],
      [14.8, -11.7, U], [17.4, -12.4, U], [33.4, -12.4, U], [34.5, -10.8, U], [34.5, -4.6, U, 'jump'], [34.3, -2.4, 5.58], [32.9, -0.2, 5.58], [32.2, 0, 5.58, 'jump'], [28.4, 0, 5.26], [27.9, 0, 5.26, 'jump'], [25.4, 0, 5.05], [19.9, 0, 5.05, 'jump'], [17, 0, U],
      [14.4, 0, U], [12.7, -0.8, U], [12.6, -5.4, U], [11.2, -6.6, U], [7.4, -6.6, U], [6.05, -8, U], [6, -20.6, U], [4.4, -22.4, U], [3.9, -24.4, U], [3.4, -28, U], [4.6, -29.55, U], [5.9, -29.7, U], [2.8, -29.7, U], [0.4, -32.5, U], [0, -34.8, U], [0, -37.4, U], [1.6, -39.4, U], [9.4, -40.2, U], [10.35, -42.4, U], [10.35, -58, U],
    ],
  },
  'up to the balcony, south': climb([-7.6, 0], [-7.6, 3.95], [-7.6, 6.8]),
  'up to the balcony, north': climb([8.2, 0], [8.2, -3.95], [8.2, -6.8]),
  'up to the gallery of the court': climb([-22.8, 0], [-22.8, 3.85], [-22.8, 6.5]),
  'up to the gallery over the water': climb([19.25, 11.4], [19.25, 7.4], [17, 7.2]),
  'up to the ledge of the knights': climb([4.1, -43.6], [8.15, -43.6], [10.2, -43.6]),
  // from the gallery up under the glass, over the beams, and down on the other side
  'under the glass': {
    from: [-22, 7.5, U],
    by: ['MANTLE'],
    go: [[-25.2, 7.6, U], [-26.35, 6.8, U, 'jump'], [-26.35, 3.6, 6.8], [-26.4, 0.9, 6.8], [-27.6, 0, 6.8], [-32.0, 0, 6.8], [-33.3, -0.9, 6.8], [-33.35, -5.4, 6.8], [-33.6, -7.2, U], [-36, -7.2, U]],
  },
}; // prettier-ignore
