// People a long way down the beach, nobody one could ever walk up to. They make the sand look as long as it is.
// They are people like everybody else here, each caught in one moment and kept as a small still shape (game/data/beach.bin, made by
// tools/scenes/bake-beach.mjs), and still.js draws them. Here is only who stands how. Where they are is written in far.js. Pure, runs in node.
import { dice } from '../kit/draw.js';
const { PI, floor } = Math;
/** pose: 'stand' 'walk' 'sit' 'reach' (both arms up, at the net) 'wade' (to the knees in water) 'float' (on a board). L: [x, z, yaw, pose].
 *  at(x, z): how high the sand is there. What comes back: [x, y, z, yaw, pose, size, a number of their own] */
export const crowd = (L, at, k = 1) =>
  L.map(([x, z, yaw, pose], i) => {
    const r = dice((i + floor(x * 3)) * 7 + 3);
    return [x, at(x, z) - (pose === 'wade' ? 0.42 : 0), z, yaw, pose === 'wade' ? 'stand' : pose, r.in(0.94, 1.05) * k, floor(r() * 997)];
  });
/** two sides at a net that runs from north to south at x, somebody waits, somebody jumps */
export const players = (x, z, seed) => [[x - 1.6, z - 1, PI / 2, seed % 2 ? 'reach' : 'stand'], [x - 3.2, z + 1.4, PI / 2, 'walk'], [x + 1.5, z - 0.4, -PI / 2, seed % 2 ? 'stand' : 'reach'], [x + 3.4, z + 1.2, -PI / 2, 'stand']]; // prettier-ignore
