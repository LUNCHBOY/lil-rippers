// Ways through Leshan that never stop. How to read them: kit/line.js. tests/city-leshan.test.mjs runs every one of them.
import { Y, GALLERY as G, BRIDGE as B, OLD, bridgeY, laneY, laneZ, TURN } from './plan.js';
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
      [-13.6, 13.3, Y.f],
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
};
