// Ways through Leshan that never stop. How to read them: kit/line.js. tests/city-leshan.test.mjs runs every one of them.
import { Y, GALLERY as G, BRIDGE as B, OLD, bridgeY, laneY, laneZ, TURN } from './plan.js';
/** the climb of the great Buddha in pieces, which three ways put together. R: the leg on the right as one stands before it, L: the one on the left */
const foot = (s) => [[s * 6.05, 7.8, Y.f], [s * 6.05, 5.2, 3.1, 'jump'], [s * 6.05, 4.5, 4.6, 'jump'], [s * 6.05, 3.5, 5.5]], // prettier-ignore
  R1 = [[6.0, 1.0, 6.5, 'jump'], [7.9, 0.5, 8.75], [7.6, 0.6, 8.75, 'jump.15'], [5.6, 0.6, 10.8], [3.7, 0.2, 10.8], [2.8, -0.4, 10.8], [2.5, -0.9, 10.8, 'jump'], [2.5, -2.3, 12.6]], // prettier-ignore
  R2 = [[2.9, -2.6, 12.6], [2.1, -2.6, 12.6, 'jump'], [1.0, -2.8, 14.7], [0.3, -2.8, 14.7], [0.9, -2.8, 14.7, 'jump'], [2.6, -2.4, 16.9], [2.5, -1.6, 16.9], [2.5, -2.2, 16.9, 'jump'], [3.8, -2.3, 19.2]], // prettier-ignore
  L1 = [[-6.0, 1.0, 6.5, 'jump'], [-4.4, 0.5, 8.75], [-3.8, 0.4, 8.75], [-4.6, 0.6, 8.75, 'jump'], [-6.6, 0.6, 10.8]], // prettier-ignore
  L2 = [[-7.9, 0.5, 10.8], [-7.0, 0.6, 10.8, 'jump'], [-5.0, 0.6, 12.8], [-3.4, 0.2, 12.8], [-2.4, -1.4, 12.8], [-2.0, -2.4, 12.8, 'jump'], [0.6, -2.8, 14.7], [1.0, -2.7, 14.7, 'jump'], [2.6, -2.4, 16.9], [2.5, -1.6, 16.9], [2.5, -2.2, 16.9, 'jump'], [3.8, -2.3, 19.2]], // prettier-ignore
  L3 = [[-8.6, 0.2, 10.8], [-9.4, -1.4, 10.8, 'jump'], [-9.9, -3.6, 12.8], [-10.4, -3.5, 12.8], [-9.7, -3.2, 12.8, 'jump'], [-9.5, -2.0, 14.9], [-9.5, -1.5, 14.9], [-9.6, -2.3, 14.9, 'jump'], [-10.2, -3.6, 17.0], [-10.3, -3.3, 17.0, 'jump'], [-10.3, -4.9, 19.2]], // prettier-ignore
  /** from the lap over the hand and along the arm to the shoulder, s: which one */
  arm = (s) => [[s * 5.2, -2.2, 20.2], [s * 6.2, -1.6, 20.4], [s * 6.6, -3.6, 21.0], [s * 7.4, -6.2, 22.6, 'jump'], [s * 9.0, -6.6, 24.5], [s * 8.9, -6.6, 24.5, 'jump.15'], [s * 7.2, -7.1, 26.5], [s * 6.9, -7.1, 26.5, 'jump.15'], [s * 8.7, -7.9, 28.6], [s * 8.2, -7.8, 28.6, 'jump.1'], [s * 6.4, -7.5, 29.7], [s * 6.2, -7.5, 29.7, 'jump.1'], [s * 5.8, -9.2, 31.0]], // prettier-ignore
  /** up the great fold */
  fold = [[-4.6, -6.3, 20.6], [-2.0, -5.9, 21.8], [0.5, -5.8, 23.3, 'jump'], [3.0, -6.2, 24.9], [4.8, -6.5, 25.5], [4.7, -6.5, 25.5, 'jump.2'], [3.5, -6.3, 27.6], [3.4, -6.3, 27.6, 'jump.15'], [5.6, -7.2, 29.7], [5.5, -7.2, 29.7, 'jump.1'], [5.0, -9.0, 31.0]], // prettier-ignore
  /** from the shoulder behind the ear and over the hair */
  head = (s) => [[s * 4.2, -9.0, 31.4], [s * 3.4, -8.2, 31.6, 'jump'], [s * 2.8, -8.6, 33.4], [s * 2.6, -10.2, 33.4, 'jump'], [s * 1.0, -11.2, 35.4], [s * 0.6, -11.2, 35.4], [s * 1.3, -11.2, 35.4, 'jump'], [s * 2.8, -9.9, 37.3], [s * 3.0, -9.2, 37.3], [s * 2.6, -10.1, 37.3, 'jump'], [s * 1.0, -11.1, 38.9], [s * 0.6, -11.1, 38.9, 'jump'], [s * 0.3, -9.6, 40.2], [0, -7.4, 40.5]]; // prettier-ignore
export const LINES = {
  // the one everybody runs first: off the boat, over the bridge, along the rock, through the dark, and there it is
  'to its feet': {
    from: [53.9, 14.6, 1.15],
    by: [],
    go: [
      [53.0, 9.4, Y.q],
      [43.0, 7.4, Y.q],
      [41.9, 4.0, Y.q],
      [37.0, 2.4, Y.q],
      [31.3, B.z, bridgeY(31.3)],
      [26.4, B.z + 0.2, Y.g],
      [25.0, 5.6, Y.g],
      [22.8, 7.1, Y.g],
      [17.6, 7.2, Y.g],
      [11.0, 7.4, Y.f],
      [4.0, 10.6, Y.f],
      [-1.2, 11.4, Y.f],
    ],
  },
  // down the Nine Turns, all on one's feet
  'nine turns down': {
    from: [-21.4, -5.4, Y.t],
    by: [],
    go: [
      [-23.4, -3.6, Y.t],
      ...Array.from({ length: TURN.n }, (_, i) => {
        const k = TURN.n - 1 - i,
          e = k % 2 ? 1 : -1, // which way it goes down
          hi = k % 2 ? TURN.xa - 0.55 : TURN.xb + 0.55,
          lo = k % 2 ? TURN.xb + 0.15 : TURN.xa - 0.15;
        // at the end of a flight one lets the wall catch one, and turns
        return [[hi + e * -0.3, laneZ(k) - 0.1, laneY(k + 1)], [lo, laneZ(k) - 0.2, laneY(k)]]; // prettier-ignore
      }).flat(),
      [-15.8, 11.6, Y.f],
      [-12.2, 14, Y.f],
      [-7.6, 10, Y.f],
      [-3.8, 13.8, Y.f],
      [-1.2, 11.2, Y.f],
    ],
  },
  // the old plank road, all the way up: planks, single beams, ledges in the rock
  'the old plank road': {
    from: [25.6, 4.4, G.y],
    by: ['VAULT'],
    go: [
      [25.6, 0.9, G.y, 'jump'],
      [25.2, -0.4, 2.3],
      ...OLD.flatMap(([kind, z0, y0, z1, y1], i) => {
        const e = Math.sign(z1 - z0),
          next = OLD[i + 1],
          x = 25.4;
        if (kind === 'l') {
          const n = Math.sign(next[3] - next[1]),
            edge = n > 0 ? Math.max(z0, z1) : Math.min(z0, z1);
          return Math.abs(next[1] - edge) > 0.5 ? [[x, (z0 + z1) / 2, y0], [x, edge - n * 0.3, y0, 'jump']] : [[x, (z0 + z1) / 2, y0]]; // prettier-ignore
        }
        if (!next) return [[x, z0 + e * 0.4, y0], [x, z1 + e * 0.5, y1]]; // prettier-ignore
        const on = Math.abs(next[1] - z1) < 0.25 && Math.abs(next[2] - y1) < 0.3;
        return [[x, z0 + e * 0.3, y0], next[2] - y1 > 0.7 ? [x, z1 - e * 1.1, y1] : [x, z1 - e * 0.3, y1, ...(on ? [] : ['jump'])]]; // prettier-ignore
      }),
    ],
  },
  // the great Buddha, from the terrace to the top of the head. On the right round the knee; on the left over the gap between the knees, or by the rock outside
  'up the Buddha, right leg and sleeve': { from: [4.4, 11.0, Y.f], by: ['MANTLE'], go: [...foot(1), ...R1, ...R2, ...arm(1), ...head(1)] }, // prettier-ignore
  'up the Buddha, between the knees and the great fold': { from: [-4.4, 11.0, Y.f], by: ['MANTLE'], go: [...foot(-1), ...L1, ...L2, [1.0, -5.0, 19.2], [-5.2, -6.0, 19.9], ...fold, ...head(1)] }, // prettier-ignore
  'up the Buddha, outside by the rock': { from: [-4.4, 11.0, Y.f], by: ['MANTLE'], go: [...foot(-1), ...L1, ...L3, [-9.6, -4.5, 19.2, 'jump'], [-8.6, -2.6, 19.2], [-8.3, -1.4, 19.2, 'jump'], ...arm(-1), ...head(-1)] }, // prettier-ignore
  // and down again: over the rock behind its head to the terrace, or from a knee into the river
  'down from the head to the terrace': { from: [0, -7.4, 40.5], by: [], go: [[0, -9.8, 40.1], [0.2, -11.0, 38.9, 'jump'], [0, -14.4, 37.75], [0, -16.9, Y.t]] }, // prettier-ignore
  'from the knee into the river': { from: [6.0, -3.4, 21.0], by: [], go: [[6.0, 2.4, null, 'jump'], [6.0, 16.5, Y.bed]] }, // prettier-ignore
};
