// Where everything is at the old port. Metres, x to the east, z to the south, y up. The basin is open to the west, its head is in the east.
//
//     square tower      houses   houses  houses
//     fort   =bridge=  alley   the square   lane ___            the old quarter, 3.6 m over the quays
//     fort  | passage |  arcades  town hall |stair| arcades |stair| café
//   round   ------------------ north quay ------------------------|
//   tower    the old ship    ferry    small boats                 |  newspapers  the stand
//   boom   .                   |         raft                     |  MIRROR ROOF: the market, the bowl      bus: you arrive
//   (sea)  .  yachts           |      small boats =jetty==========|  parasols
//   boom     ------------------ south quay -----------------------|
//     fish hall     houses  gap   houses, in the shade
//                          the church on its hill, far over all of it, in the south west
import { plan, wall, spot, paths } from '../kit/plan.js';
const { PI, atan2 } = Math;
/** how high the old quarter lies, the terrace of the fort, the water and what one stands on in it: up to the chest, and out again at any edge */
export const UP = 3.6,
  FORT = 4.6,
  SEA = -0.55,
  BED = -1.5;
/** the edges of the water: north quay, south quay, the quay at the head */
export const N = -9,
  S = 13,
  E = 5;
export const ROOF = { x: 11.6, z: 2, w: 8, l: 17, h: 5.0, posts: [-6.9, -2.35, 2.35, 6.9], px: 2.95 };
export const G = plan({
  bar: wall([16.23, -15], [23, -15], 9.6, 6),
  long: wall([2, -15], [13.2, -15], 9.8, 5.7),
  hall: wall([-13, -15], [-1, -15], 8.2, 5.7),
  long2: wall([-24.2, -15], [-13.2, -15], 9.8, 5.7),
  east1: wall([23, -15], [23, -3.4], 10.4, 5),
  east2: wall([23, 6.2], [23, 16.84], 9.6, 5),
  sud1: wall([22.97, 17.0], [15.4, 17], 8.6, 5),
  sud2: wall([15.4, 17], [8.2, 17], 9.6, 5),
  sud3: wall([8.2, 17], [1.6, 17], 7.8, 5),
  sud4: wall([1.6, 17], [-5, 17], 8.8, 5),
  huiles: wall([-5, 21.6], [-12, 21.6], 3.5, 4),
  sud5: wall([-12, 17], [-20, 17], 8.0, 5),
  criee: wall([-20, 13], [-33, 13], 6.4, 12),
  // the old quarter
  n1: wall([-13.5, -34], [-8.7, -34], 6.6, 5),
  n2: wall([-8.7, -34], [-3.4, -34], 7.8, 5),
  n3: wall([-3.4, -34], [1.5, -34], 6.0, 5),
  o1: wall([1.5, -34], [1.5, -30.1], 6.9, 5),
  o2: wall([1.5, -30.1], [1.5, -26.23], 5.6, 5),
  w1: wall([-13.5, -29.9], [-13.5, -34], 7.2, 5),
  w2: wall([-13.5, -26.23], [-13.5, -29.9], 5.8, 5),
  a1: wall([-24.2, -26.2], [-18.6, -26.2], 5.4, 5),
  a2: wall([-18.6, -26.2], [-13.53, -26.2], 6.4, 4.76),
  l1: wall([1.53, -26.2], [6.2, -26.2], 5.0, 5),
  l2: wall([6.2, -26.2], [11, -26.2], 6.6, 5),
  l3: wall([11, -26.2], [16.2, -26.2], 5.6, 5),
  l4: wall([16.2, -26.2], [16.2, -20.7], 7.0, 4),
  // on the head quay
  stall: { at: [11.6, 0, -3.35], rot: 0, size: [4.6, 1, 1.2] },
  stall2: { at: [11.6, 0, 8.2], rot: 180, size: [4.2, 1, 1.1] },
  stall3: { at: [20.9, 0, 9.4], rot: -90, size: [3.2, 1, 1.0] },
  kiosk: { at: [18.6, 0, -9.7], rot: -52, size: [2.7, 2.5, 1.7] },
  papers: { at: [9.6, 0, -11.4], rot: 0, size: [2.6, 2.6, 1.6] },
  bus: { at: [24.2, 0, 1.4], rot: -90, size: [9.2, 2.8, 2.5] },
}); // prettier-ignore
for (const k of ['n1', 'n2', 'n3', 'o1', 'o2', 'w1', 'w2', 'a1', 'a2', 'l1', 'l2', 'l3', 'l4']) G[k].at[1] = UP;
/** the two stairs into the old quarter: their middle, the foot, how wide */
export const STAIR = { a: { x: 0.5, z: -15, w: 3.0 }, b: { x: 14.7, z: -15, w: 3.0 }, n: 19, rise: UP / 19, go: 0.3 };
/** the stair along the wall of the fort: from its foot in the east up to the west */
export const FSTAIR = { x: -27, z0: -11.3, z1: -9.1, n: 24, rise: FORT / 24, go: 0.28 };
/** x of the terrace's west and east side, z of its north and south side */
export const TERRACE = { x0: -36.6, x1: -27, z0: -29.5, z1: -11.3 };
export const BRIDGE = { z: -22.9, w: 2.0, x0: -27, x1: -24.2 };
export const JETTY = { x0: -5.8, x1: 5, z0: 6.6, z1: 8.0, y: -0.06 };
export const PONTOON = { x0: -19.2, x1: -17.9, z0: 2.2, z1: 13, y: -0.06 };
export const RAFT = { x: 0.4, z: -1.6, w: 3.8, d: 2.0, y: -0.2 };
/** small wooden boats: id, x, z, degrees (0: the bow looks south), colour, second colour, name */
export const BOATS = [
  ['a', 3.3, 4.15, 0, 0, 4, 'mireille'], ['b', 0.5, 4.1, 0, 3, 0, 0], ['c', -2.3, 4.2, 0, 1, 4, 'zou'], ['d', -4.9, 4.1, 0, 4, 2, 0],
  ['e', 2.6, 10.5, 180, 2, 4, 0], ['f', -0.6, 10.5, 180, 5, 4, 'esperance'], ['g', -3.8, 10.45, 180, 6, 3, 0],
  ['h', 3.7, -6.55, 180, 4, 1, 0], ['i', 0.9, -6.6, 180, 0, 3, 'bonnemere'], ['j', -1.9, -6.6, 180, 2, 3, 0], ['k', -4.7, -6.55, 180, 1, 3, 0],
]; // prettier-ignore
/** white yachts at the long pontoon: x, z, degrees (0: the bow looks east), length, mast, colour of the stripe */
export const YACHTS = [
  [-23.9, 4.2, 0, 8.6, 12.5, 0], [-23.6, 7.6, 0, 8.0, 11, 1], [-23.9, 11.0, 0, 8.6, 13.5, 2],
  [-14.6, 4.0, 180, 6.0, 9.5, 2], [-14.5, 7.5, 180, 6.2, 10.5, 0], [-14.7, 10.9, 180, 5.8, 9, 6],
]; // prettier-ignore
/** the old three-master at the north quay: the middle of its hull, how long, how wide, how high its deck */
export const SHIP = { x: -20, z: -6.7, l: 12.4, w: 3.7, y: 0.95 };
/** the ferry goes to and fro along this line. z0: it lies at the north quay, z1: at the south quay */
export const FERRY = { x: -8.5, z0: -5.55, z1: 9.55, l: 6.6, w: 2.9, y: -0.12 };
export const BOOM = [[-35.6, -9.2], [-33.2, 13]]; // prettier-ignore
export const BOWL_AT = { x: ROOF.x, y: 0, z: ROOF.z, yaw: PI / 2 };
export const ROOM = { min: [7.4, 0, -3.0], max: [15.8, 4.3, 7.0] };
export const SPAWN = { x: 18.9, y: 0, z: 2.9, yaw: -PI / 2 - 0.12 };
export const DOORS = {
  leave: { x: 22.75, y: 0, z: 3.4, yaw: -PI / 2, r: 1.4, name: 'Map', go: ['tour', {}] },
  stand: { ...G.facing('kiosk', 0, 1.0), r: 1.2, name: 'Stand', go: ['tour', { stand: 'marseille' }] },
};
export const STAND = { ...G.facing('kiosk', 0, 1.75, { turn: PI }) };
/** four plane trees round the boules */
export const PLANES = [[-11.0, -30.9], [-10.9, -25.6], [-1.4, -31.2], [-1.3, -26.2]]; // prettier-ignore
export const PITCH = { x: -6.1, z0: -32.6, z1: -22.9, w: 4.4 };
export const FOUNTAIN = { x: -12.0, z: -28.3 };
export const HIDE = { x: PLANES[0][0] + 0.45, y: UP + 1.2, z: PLANES[0][1] + 0.35, r: 1.5, words: 'Look at the bark' };
export const HERO_AT = { x: 8.6, y: 0, z: -13.3, yaw: 0.35 };
const st = (id, tag, x, z, yaw, y = 0) => spot(id, tag, x, z, yaw, { y }),
  seat = (id, tag, x, z, yaw, h, y = 0) => spot(id, tag, x, z, yaw, { h, y }),
  B = (dx, dz, d = 0) => [ROOF.x + dx, ROOF.z + dz, atan2(-dx, -dz) + d];
/** tables of the café on the corner, and the one on the square */
export const TABLES = [[18.0, -13.2], [20.4, -13.0]], // prettier-ignore
  TABLES2 = [[-0.2, -28.6]]; // prettier-ignore
export const SEATS = [
  ...TABLES.flatMap(([x, z], i) => [seat(`cafe-${i + 1}a`, 'cafe', x - 0.72, z, PI / 2, 0.45), seat(`cafe-${i + 1}b`, 'cafe', x + 0.72, z, -PI / 2, 0.45)]),
  seat('square-a', 'cafe', -0.2, -29.32, 0, 0.45, UP), seat('square-b', 'cafe', -0.2, -27.88, PI, 0.45, UP),
  seat('bench-1a', 'bench', -9.55, -28.9, PI / 2, 0.43, UP), seat('bench-1b', 'bench', -9.55, -28.1, PI / 2, 0.43, UP),
  seat('quay-a', 'bench', 6.3, -6.4, -PI / 2, 0.43), seat('quay-b', 'bench', 6.3, -5.6, -PI / 2, 0.43),
]; // prettier-ignore
export const STANDS = [
  // who has a post
  st('magali', 'keeper', 11.6, -4.55, 0),
  st('fisher', 'mend', 12.4, 9.45, PI),
  st('chandler', 'keeper', 5.0, -13.6, 0),
  st('ferry', 'idle', -6.3, -10.6, 0.5),
  st('baker', 'keeper', 8.9, -24.9, 0, UP),
  st('kid', 'shore', 5.8, -1.4, -PI / 2),
  st('painter', 'draw', 7.0, 11.3, -PI / 2 - 0.35),
  st('flowers', 'keeper', 22.2, 9.4, -PI / 2),
  // round the bowl: the two who battle, and who watches
  st('bowl-a', 'bowl', ...B(-2, 0)),
  st('bowl-b', 'bowl', ...B(2, 0)),
  st('watch-1', 'watch', ...B(-1.5, -2.1)),
  st('hero', 'hero', ...B(0, -2.45)),
  st('riplord', 'riplord', ...B(0, 2.45)),
  st('watch-3', 'watch', ...B(1.5, -2.1)),
  st('watch-4', 'watch', ...B(-1.5, 2.1)),
  st('watch-5', 'watch', ...B(1.5, 2.1)),
  // the rest of the quays
  st('fish-queue', 'queue', 10.4, -1.95, PI),
  st('flowers-look', 'look', 19.4, 9.0, PI / 2),
  st('papers-look', 'look', 10.2, -10.0, PI),
  st('town-hall', 'idle', -4.4, -12.6, 0.2),
  st('ship-look', 'look', -16.6, -10.6, 0.25),
  st('arcade', 'idle', 9.6, -13.9, 0.1),
  st('south-1', 'idle', 3.4, 14.6, PI),
  st('south-2', 'look', -8.5, 14.6, PI),
  // the old quarter
  st('boules-1', 'boules', -6.8, -23.5, PI, UP),
  st('boules-2', 'boules', -5.2, -23.4, PI + 0.1, UP),
  st('boules-look', 'look', -3.0, -28.6, -PI / 2, UP),
  st('fountain', 'look', -10.9, -28.3, -PI / 2, UP),
  st('lane', 'idle', 4.4, -23.6, -PI / 2, UP),
  st('terrace', 'look', -30.4, -12.3, 0.4, FORT),
  // who came later: more.js
  st('south-3', 'look', -5.2, 14.4, PI),
  st('south-4', 'look', -13.2, 14.4, PI),
  st('square-c', 'look', -2.4, -30.3, 2.2, UP),
  st('fort-way', 'practise', -19.6, -23.6, 1.4, UP),
]; // prettier-ignore
const P = [
  [19.6, 2.2], // 0 where you arrive
  [17.0, 2.0], // 1
  [15.6, -0.8], [11.6, -1.0], [8.0, -0.9], [7.6, 2.0], [7.9, 5.2], [11.6, 5.4], [15.4, 5.2], // 2 to 8 round the bowl
  [17.2, -5.6], [16.0, -8.6], [13.4, -8.6], // 9 to 11 to the kiosk, past the stall
  [7.9, -8.0], [7.4, -3.4], // 12, 13 along the water
  [14.6, -13.4], [10.0, -9.9], // 14 foot of the east stair, 15 before the newspapers
  [6.0, -10.4], [0.5, -12.8], [-5.0, -11.8], [-11.0, -11.8], [-16.0, -11.4], [-22.6, -11.8], [-25.6, -12.4], // 16 to 22 the north quay
  [0.5, -14.8], [0.5, -20.5, UP], // 23, 24 the west stair
  [0.3, -22.5, UP], [-3.2, -23.4, UP], [-3.2, -27.0, UP], [-3.1, -30.6, UP], // 25 to 28 the square, its east side
  [-8.9, -22.6, UP], [-10.2, -26.9, UP], [-10.2, -30.2, UP], [-10.45, -28.4, UP], // 29 to 32 its west side
  [3.4, -23.2, UP], [8.9, -23.2, UP], [14.7, -23.4, UP], [14.7, -20.5, UP], [14.7, -14.8], // 33 to 37 the lane, down the east stair
  [-13.0, -23.2, UP], [-21.4, -23.2, UP], // 38, 39 the alley
  [7.4, 10.0], [9.0, 13.2], [15.6, 12.6], [16.3, 6.6], // 40 to 43 south of the roof
  [1.0, 15.0], [-5.0, 14.9], [-8.5, 14.9], [-15.4, 14.9], // 44 to 47 the south quay
  [-9.7, -32.8, UP], [-3.9, -33.1, UP], // 48, 49 behind the pitch
  [19.6, -7.0], // 50
]; // prettier-ignore
export const PATHS = paths(P, [
  [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 1], [2, 9], [9, 10], [10, 11], [11, 15], [15, 12], [12, 13], [13, 4], [10, 14],
  [15, 16], [12, 16], [16, 17], [17, 18], [18, 19], [19, 20], [20, 21], [21, 22], [17, 23], [23, 24], [24, 25], [25, 26], [26, 27], [27, 28], [26, 29], [29, 30], [30, 32],
  [32, 31], [31, 48], [48, 49], [49, 28], [25, 33], [33, 34], [34, 35], [35, 36], [36, 37], [37, 14], [29, 38], [38, 39], [6, 40], [40, 41], [41, 42], [42, 43], [43, 8], [43, 1],
  [41, 44], [44, 45], [45, 46], [46, 47], [9, 50],
]); // prettier-ignore
/** what holds people in where no wall does: behind the boom, along the outer wall of the fort, and where a roof ends, at its back. Never in the
 *  middle of one */
export const EDGE = [
  [27.8, 16.8], [22.95, 16.8], [22.95, 21.8], [-4.95, 21.8], [-4.95, 25.4], [-12.05, 25.4], [-12.05, 21.8], [-19.9, 21.8], [-20.2, 13.4], [-33.5, 13.4], [-36.0, -9.0], [-37.15, -9.3], [-37.15, -30.1], [-27.1, -30.1], [-27.1, -29.6], [-24.15, -29.6], [-24.15, -31.05], [-18.35, -31.05],
  [-18.35, -33.9], [-13.4, -33.9], [-13.4, -38.4], [1.4, -38.4], [1.4, -33.9], [1.6, -33.9], [1.6, -31.55], [6.3, -31.55], [6.3, -31.05], [16.1, -31.05], [16.1, -26.1], [16.45, -26.1], [16.45, -20.85],
  [22.85, -20.85], [22.85, -14.95], [26.2, -14.95], [26.2, -13.2], [27.8, -13.2], [27.8, -3.5], [25.35, -3.5], [25.35, 6.3], [27.8, 6.3],
]; // prettier-ignore
export const BOX = { min: [-38, -1.6, -39], max: [28, 14, 26] };
/** is there water at x, z? */
export const wet = (x, z) => x < E && z > N && z < S && x > -36;
