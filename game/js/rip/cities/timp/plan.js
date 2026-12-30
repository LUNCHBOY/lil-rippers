// Where everything is on the mountain. Metres, x to the east, z to the south, y up. How the ground goes: beds.js.
//
// One walks from the right to the left, and up: camp - two bends up the open slope, over the trunk - meadow - round the south to the lake with the bowl -
// round the north through the goats - saddle - ridge - summit. And down in one go: snowfield, bowl, gully, meadow, a jump into the pool.
//
//   west                                                                                                            east
//   valley | ridge 31    wall in five    lake 14, hut,   | ledge | meadow 7,        | ledge  | camp 0, creek, tents,
//   -40 m  | summit 34.4 steps, goats    bowl, snow      | 10.4  | flowers, creek   | 3.4    | fire, the way you came
import { spot, paths } from '../kit/plan.js';
import { H, TRAIL, LAKE, ground, shore, cutAt } from './beds.js';
import { WALK, POOL, pool, depth, floorAt, air } from './cave.js';
export { TRAIL };
const { PI, atan2 } = Math;
const [Y0, Y1, Y2, Y3, Y4, Y5, Y6, Y7, Y8, Y9, Y10] = H;
export const Y = { camp: Y0, ledge: Y1, meadow: Y2, lake: Y4, saddle: Y8, ridge: Y9, top: Y10 };
export const BOWL_AT = { x: -3.5, y: Y4, z: 7.5, yaw: PI / 2 };
export const ROOM = { min: [-7.7, Y4, 3.3], max: [0.7, Y4 + 4.2, 11.7] };
/** what stands where: [x, y, z] of its middle on the ground, rot in degrees (0 looks south, 90 east) */
export const AT = {
  board: { at: [42.6, Y0, 8.2], rot: -60 },
  shop: { at: [36.2, Y0, 15.4], rot: 180 },
  fire: { at: [30.4, Y0, 9.6], rot: 0 },
  ranger: { at: [25.4, Y0, 13.4], rot: 78 },
  tent1: { at: [25.3, Y0, 1.8], rot: 65 },
  tent2: { at: [38.6, Y0, 0.6], rot: -28 },
  box: { at: [23.7, Y0, 7.6], rot: 90 },
  table: { at: [40.9, Y0, 15.0], rot: -28 },
  hut: { at: [-10.4, Y4, 9.2], rot: 90 },
  shelter: { at: [-28.0, Y10, 1.4], rot: 90 },
  lost: { at: [-28.4, Y8, -26.2], rot: 60 },
};
const R0 = Math.PI / 180,
  before = (k, right, out, turn = 0) => {
    const { at, rot } = AT[k],
      c = Math.cos(rot * R0),
      s = Math.sin(rot * R0);
    return { x: at[0] + right * c + out * s, y: at[1], z: at[2] - right * s + out * c, yaw: rot * R0 + turn };
  };
export { before };
/** you come out from under the trees: the fire before you, behind it the wall with the evening over it, and on its top something that glitters */
export const SPAWN = { x: 40.4, y: Y0, z: 10.6, yaw: -2.16 };
export const DOORS = {
  leave: { ...before('board', 0, 0.1), r: 1.4, name: 'Map', go: ['tour', {}] },
  stand: { ...before('shop', 0, 0.1), r: 1.3, name: 'Stand', go: ['tour', { stand: 'timp' }] },
};
export const STAND = before('shop', 0, 1.15, PI);
export const HIDE = { x: 2.7, y: Y5 + 0.4, z: -21.4, r: 1.5, words: 'Look between the rocks' };
export const HERO_AT = { x: -1.6, y: Y4, z: -9.4, yaw: -PI / 2 - 0.5 };
const S = (id, tag, x, z, yaw, y) => spot(id, tag, x, z, yaw, { y }),
  seat = (id, tag, x, z, yaw, y, h = 0.42) => spot(id, tag, x, z, yaw, { h, y }),
  B = BOWL_AT;
export const RIPLORD_AT = { x: B.x + 1.35, y: Y4, z: B.z - 2.35, yaw: -0.5 };
export const SEATS = [
  seat('fire-log', 'log', 28.3, 9.3, atan2(2.1, 0.3), Y0),
  seat('fire-log-2', 'log', 30.7, 11.75, atan2(-0.3, -2.1), Y0),
  seat('fire-log-3', 'log', 28.9, 11.2, atan2(1.5, -1.6), Y0),
];
export const STANDS = [
  S('bowl-a', 'bowl', B.x - 2, B.z, PI / 2, Y4),
  S('bowl-b', 'bowl', B.x + 2, B.z, -PI / 2, Y4),
  S('watch-1', 'watch', B.x - 1.5, B.z - 2.2, 0.6, Y4),
  S('hero', 'hero', B.x, B.z - 2.55, 0, Y4),
  { id: 'riplord', tag: 'riplord', ...RIPLORD_AT },
  S('watch-4', 'watch', B.x - 1.5, B.z + 2.2, PI - 0.6, Y4),
  S('watch-5', 'watch', B.x + 1.5, B.z + 2.2, PI + 0.6, Y4),
  // in the caves: where the great stone hangs, and before the twigs
  { ...S('cave-heart', 'work', -4.3, -47.95, -0.3, floorAt(-4.3, -47.95)) },
  { ...S('cave-twigs', 'look', 0.4, -37.6, 1.5, floorAt(0.4, -37.6)) },
  // the rest of the mountain, from the bottom to the top
  S('practise-camp', 'practise', 33.6, 8.4, -PI / 2, Y0),
  S('shop-look', 'look', 34.6, 13.6, 0.1, Y0),
  S('board-look', 'look', 41.3, 9.6, 2.2, Y0),
  S('tent-door', 'work', 27.4, 12.9, PI / 2, Y0),
  S('food-box', 'work', 24.8, 7.6, -PI / 2, Y0),
  S('creek', 'look', 33.2, -3.9, PI, Y0),
  S('falls', 'look', 26.8, -9.7, -0.8, Y0),
  S('flowers', 'work', 9.6, 2.0, -0.6, Y2),
  S('meadow-look', 'look', 14.6, -8.8, PI / 2 - 0.3, Y2),
  S('shore', 'look', -2.4, -2.4, -PI / 2, Y4),
  S('shore-2', 'work', -4.4, 2.6, -2.3, Y4),
  S('hut-door', 'work', -9.4, 7.7, PI / 2, Y4),
  S('goats', 'look', -4.4, -27.1, -0.8, Y6),
  S('hut-door-2', 'look', -9.0, 10.9, PI / 2 + 0.2, Y4),
  // here the gully opens, and one sees what is in it
  S('opens', 'look', -3.3, -28.0, PI + 0.1, Y6),
  S('saddle', 'look', -27, -24, -PI / 2, Y8),
  S('summit', 'look', -24.4, 3.0, PI / 2, Y10),
  // who came later: more.js
  S('high', 'look', -22.4, -25.0, 2.6, ground(-22.4, -25)),
  S('ledge', 'look', 8.4, 20.9, 0.6, ground(8.4, 20.9)),
  S('bend', 'look', 14.6, -19.6, 2.8, ground(14.6, -19.6)),
];
/** where the trail goes through the water on flat stones: the middle one, and which way the trail runs there */
export const STEPS = [
  { x: 30.12, z: -6.9, y: Y0 - 0.06, d: [0.03, 1] },
  { x: 11.18, z: -4.55, y: Y2, d: [0.37, 0.93] },
  { x: -0.53, z: -5.2, y: Y4, d: [0.09, 1] },
];
/** the trunk across the first climb: how high its back is over the trail, and one steps over it there */
export const TRUNK = { x: 26.75, z: -12.62, up: 0.3 };
export const walk = (x, z) => {
  if (Math.hypot(TRUNK.x - x, TRUNK.z - z) < 0.3) return ground(TRUNK.x, TRUNK.z) + TRUNK.up;
  const s = STEPS.find((q) => Math.hypot(q.x - x, q.z - z) < 1.3);
  return s ? s.y : ground(x, z);
};
/** is that in the caves, as one walks through them */
const inside = (x, z) => depth(x, floorAt(x, z) + 0.9, z)[0] > (z > -20 ? -1.7 : 0);
export const under = (x, z) => (inside(x, z) ? floorAt(x, z) : ground(x, z));
/** Nobody climbs or jumps over an edge into the mountain, behind a rock face or a wall of the caves: there is no floor in there. sim/mover.js asks with a mere spot whether one may stand
 *  there, and it is told no by being moved. Bodies themselves (they have a mode) are left alone */
export const flow = (p) => {
  if (p.mode !== undefined) return;
  const under = ground(p.x, p.z) - p.y,
    caves = p.z < -14 && p.z > -50.5 && p.x > -12 && p.x < 11 && p.y > 9 && p.y < 20;
  if (caves ? under > 0.5 && air(p.x, p.y + 0.9, p.z) > 0.05 : under > 1.3) p.x += 1;
};
/** the way folk walk: the trail in short pieces, and a step aside to where somebody has something to do */
const P = [],
  L = [],
  near = (x, z) => P.reduce((b, p, i) => (Math.hypot(p[0] - x, p[1] - z) < Math.hypot(P[b][0] - x, P[b][1] - z) ? i : b), 0);
{
  const w = TRAIL.slice(1, -1).map(([x, z]) => [x, z]),
    k = w.findIndex((p) => p[0] < TRUNK.x && p[1] < -12);
  w.splice(k, 0, [TRUNK.x, TRUNK.z]); // somebody who walks it steps on the trunk, not through it
  P.push([...w[0], ground(...w[0])]);
  for (let i = 1; i < w.length; i++) {
    const [a, b] = [w[i - 1], w[i]],
      n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.7));
    for (let k = 1; k <= n; k++) {
      const x = a[0] + ((b[0] - a[0]) * k) / n,
        z = a[1] + ((b[1] - a[1]) * k) / n;
      L.push([P.length - 1, P.length]);
      P.push([x, z, walk(x, z)]);
    }
  }
  // through the mountain, from the meadow to the lake
  let last = near(...WALK[0]);
  for (let i = 1; i < WALK.length; i++) {
    const [a, b] = [WALK[i - 1], WALK[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.7)); // prettier-ignore
    for (let k = 1; k <= n; k++) {
      const x = a[0] + ((b[0] - a[0]) * k) / n, z = a[1] + ((b[1] - a[1]) * k) / n; // prettier-ignore
      L.push([last, P.length]);
      last = P.length;
      P.push([x, z, under(x, z)]);
    }
  }
  L.push([last, near(...WALK.at(-1))]);
  for (const [x, z] of [[35.2, 11.4], [27.6, 7.6], [26.8, 10.8], [28.4, 13.6], [-0.5, 5.4], [-5.4, 4.3], [-6.7, 8.0], [-2.0, 11.0]]) {
    const i = near(x, z);
    L.push([i, P.length]);
    P.push([x, z, walk(x, z)]);
  }
}
export const PATHS = paths(P, L);
/** cold water: one gets on slowly in it */
export const wade = (x, z, y) => (z < -40 && y < POOL.y - 0.1 && pool(x, z) < 0 ? 0.66 : (shore(x, z) < -0.3 && y < LAKE.y - 0.15) || (cutAt(x, z)[0] < -0.2 && cutAt(x, z)[2] === 'bed' && y < cutAt(x, z)[1] + 0.12) ? 0.66 : 1);
/** At the top of the letter it follows the brink: a step further out and one falls behind the rock. Where the ground simply goes on, brim() in wild.js closes it with scrub and boulders */
export const EDGE = [
  [-31.9, -27], [-24, -30.5], [-11.4, -31], [-11, -40], [-13.6, -48], [-13.6, -48.7], [-12.75, -49.8], [-12.2, -50.5], [-11.75, -51.9], [-10.6, -52.6], [-9.9, -53.3], [-4, -54], [0.6, -46], [2.4, -36], [4, -30], [14, -28.6], [24, -27.4], [30.4, -24.6], [36, -20.4], [46.4, -19.4], [46.4, 20.6], [24, 21], [20, 23], [8, 25], [-8, 26], [-18, 24.5], [-27.5, 23.4], [-31.9, 22.6],
]; // prettier-ignore
export const BOX = { min: [-34, -1.2, -58], max: [48, 44, 30] };
