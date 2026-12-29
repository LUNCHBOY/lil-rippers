// The ground plan of the alley: where every house, door, seat and path is. Plain numbers, no three.js, so node can test it.
// Metres. x to the east, z to the south, y up. yaw 0 looks along +z, yaw PI/2 along +x (an item's rot is the same thing in degrees).
//
// From above. You start at the bottom, in front of the home, and look up the lane (-z):
//
//        +------- SENTO (bath house) -------+            z -20.5
//        | W6 |                       | E5  |
//        | W5 |   the upper lane      |     |
//        | W4 |                       | HALL (cup)       z  -8.8
//   dyers’ yard, garden, wall  notice board            |
//             wall       THE YARD    tree   KURA         the public bowl at 6.8, -3.4
//        TOP SHELF       .                  |
//          (turned)  \      NOODLES | stairs, deck       z   2.2
//        W2 bicycles   \   (turned)
//        gap, crates     | E2 house
//        W1 sweets       | E1 fish cakes
//           fence        | hedge
//               HOME                                     z  20
import { dice } from '../../map/shape.js';
const PI = Math.PI,
  R = PI / 180;
/** the lane's walls, and the two houses that stand turned in the bend. at: the middle of a front, on the ground */
export const TURN = 35;
const T0 = [-2.1, 4.8], // where Top Shelf's front begins, on the left
  N0 = [2.4, 6.9], // where the noodle counter's begins, on the right
  U = [Math.cos(TURN * R), -Math.sin(TURN * R)],
  along = (p, d) => [p[0] + U[0] * d, 0, p[1] + U[1] * d];
/** at: the middle of its front. size: width, height of the walls, depth */
export const HOUSES = {
  home: { at: [0.3, 0, 20], rot: 180, size: [5, 4.5, 5] },
  sweets: { at: [-2.1, 0, 13.15], rot: 90, size: [4.5, 4.7, 4.6] },
  bikes: { at: [-2.1, 0, 7.35], rot: 90, size: [4.3, 2.9, 5] },
  shop: { at: along(T0, 2.7), rot: TURN, size: [5.4, 4.6, 5] },
  cakes: { at: [2.1, 0, 13.9], rot: -90, size: [3, 2.6, 3.2] },
  house: { at: [2.1, 0, 10.15], rot: -90, size: [4.5, 5, 4] },
  noodles: { at: along(N0, 2.2), rot: 180 + TURN, size: [4.4, 2.7, 2.6] },
  deck: { at: [9.5, 0, 2.2], rot: 180, size: [5.8, 2.9, 4.2] },
  kura: { at: [12.4, 0, -3.3], rot: -90, size: [6.4, 5, 4] },
  hall: { at: [9.2, 0, -8.8], rot: 0, size: [6.4, 3.9, 6] },
  lattice: { at: [2.2, 0, -13.4], rot: 90, size: [4.8, 4.8, 4] },
  store: { at: [2.2, 0, -17.25], rot: 90, size: [2.8, 2.7, 4] },
  shutter: { at: [5.9, 0, -16.65], rot: -90, size: [3.7, 4.6, 4] },
  sento: { at: [3.7, 0, -20.5], rot: 0, size: [8.6, 4, 6] },
};
/** a point in front of a house: right of the middle of its front as you look at it, and out into the street */
export const before = (id, right, out, y = 0) => {
  const { at, rot } = HOUSES[id],
    a = rot * R,
    c = Math.cos(a),
    s = Math.sin(a);
  return { x: at[0] + right * c + out * s, y, z: at[2] - right * s + out * c };
};
const facing = (id, right, out, o = {}) => ({
    ...before(id, right, out, o.y),
    yaw: HOUSES[id].rot * R + (o.turn || 0),
  }),
  door = (id, right, r, go) => ({ ...facing(id, right, 0.12), r, go }),
  round = (n) => +n.toFixed(3);

export const SPAWN = { x: 0, y: 0, z: 17, yaw: PI };
/** where the public bowl stands. The picture is taken from its south side, with the hall behind, or from the north */
export const BOWL_AT = { x: 6.8, y: 0, z: -3.4, yaw: PI / 2 };
export const ROOM = { min: [2.7, 0, -8.5], max: [10.9, 4.2, 1.15] };
export const DOORS = {
  shop: door('shop', 0.85, 1.3, ['shop', {}]),
  home: door('home', 0.55, 1.4, ['roam', { at: 'home', door: 'alley' }]),
  cup: door('hall', 0, 1.6, ['cup', {}]),
  online: { x: 2.9, y: 0, z: -5.1, yaw: PI / 2, r: 1.3, go: ['online', {}] },
};
const S = (id, tag, x, z, yaw, y = 0) => ({ id, tag, x, y, z, yaw }),
  F = (id, tag, house, right, out, o) => ({ id, tag, ...facing(house, right, out, o) });
/** places to sit: y is the ground (or roof) under the feet, h how high the seat is */
export const SEATS = [
  { ...F('home-bench-1', 'bench', 'home', -1.25, 0.42), h: 0.42 },
  { ...F('home-bench-2', 'bench', 'home', -1.85, 0.42), h: 0.42 },
  { ...F('sweets-bench', 'bench', 'sweets', -1.7, 0.42), h: 0.4 },
  { ...F('sweets-bench-2', 'bench', 'sweets', -1.12, 0.42), h: 0.4 },
  { ...F('noodle-1', 'noodles', 'noodles', -1.1, 0.62, { turn: PI }), h: 0.6 },
  { ...F('noodle-2', 'noodles', 'noodles', -0.3, 0.62, { turn: PI }), h: 0.6 },
  { ...F('noodle-3', 'noodles', 'noodles', 0.5, 0.62, { turn: PI }), h: 0.6 },
  { ...S('tree-1', 'tree', 10.25, -4.35, -PI / 2 - 0.55), h: 0.42 },
  { ...S('tree-2', 'tree', 10.05, -3.6, -PI / 2), h: 0.42 },
  { ...S('tree-3', 'tree', 10.25, -2.85, -PI / 2 + 0.55), h: 0.42 },
  { ...F('sento-bench-1', 'bench', 'sento', -2.6, 0.42), h: 0.42 },
  { ...F('sento-bench-2', 'bench', 'sento', -3.2, 0.42), h: 0.42 },
  { ...S('deck-bench', 'roof', 10.9, 5.5, PI, 2.9), h: 0.4 },
];
export const STANDS = [
  // who keeps a shop
  F('sweets-keeper', 'keeper', 'sweets', 0.3, 0.35),
  F('cakes-cook', 'cook', 'cakes', 0.35, -0.75),
  F('noodles-cook', 'cook', 'noodles', -0.3, -0.85),
  F('bikes-keeper', 'keeper', 'bikes', 0.9, 0.55, { turn: 0.5 }),
  S('sweeper', 'sweep', 4.9, -18.4, -PI / 2 - 0.4),
  // round the public bowl: the two who battle, and who watches
  S('bowl-a', 'bowl', 4.8, -3.4, PI / 2),
  S('bowl-b', 'bowl', 8.8, -3.4, -PI / 2),
  S('watch-1', 'watch', 5.6, -5.9, 0.45),
  S('watch-2', 'watch', 6.8, -6.2, 0),
  S('watch-3', 'watch', 8.0, -5.9, -0.45),
  S('watch-4', 'watch', 5.6, -0.9, PI - 0.45),
  S('watch-5', 'watch', 8.0, -0.9, PI + 0.45),
  // the rest of the place
  F('home-front', 'idle', 'home', 1.9, 0.9),
  F('shop-window', 'look', 'shop', -1.5, 1.0, { turn: PI }),
  F('shop-capsules', 'look', 'shop', 2.15, 1.35, { turn: PI }),
  F('sweets-look', 'look', 'sweets', -0.6, 1.0, { turn: PI }),
  F('cakes-queue', 'queue', 'cakes', 0.35, 1.0, { turn: PI }),
  F('house-door', 'idle', 'house', -1.2, 0.55),
  S('board', 'look', 3.6, -6.1, -PI / 2),
  S('wall-lean', 'lean', 2.93, -3.1, PI / 2),
  F('hall-left', 'idle', 'hall', -2.4, 0.8),
  F('hall-right', 'idle', 'hall', 2.3, 0.8),
  F('kura-lean', 'lean', 'kura', 2.6, 0.4),
  F('stairs-foot', 'idle', 'deck', -2.2, 2.0, { turn: -0.6 }),
  F('lattice-door', 'idle', 'lattice', 1.2, 0.55),
  F('sento-door', 'idle', 'sento', 1.5, 1.1),
  F('corner', 'idle', 'noodles', -2.6, 1.0, { turn: 0.5 }),
  S('deck-rail', 'roof', 8.1, 2.75, PI, 2.9),
  S('plants-1', 'plants', 5.05, -9.75, PI / 2),
  S('plants-2', 'plants', 3.4, 0.75, -PI / 2),
  F('plants-3', 'plants', 'house', 1.0, 1.05, { turn: PI }),
  S('garden', 'hidden', 0.6, -5.2, PI / 2),
  // Tomoe at her bench in the open workshop, and beside the bowl on the day she plays: nobody else stands there
  F('lantern-maker', 'keeper', 'shutter', 0, -0.36),
  S('riplord', 'riplord', 8.8, -4.55, -1.05),
];
export const RIPLORD_AT = STANDS.at(-1);
/** where people walk. Points are far enough from walls for the broadest; links are ways without anything in between */
const P = [
  [0, 17.6], // 0 home
  [-0.9, 14.6],
  [0.9, 14.6],
  [-0.9, 11.2],
  [0.9, 11.2],
  [-0.7, 8.2],
  [0.8, 8.2], // 6
  [1.0, 5.9],
  [2.9, 4.0], // 8 the bend
  [4.3, 2.4],
  [4.2, 0.2], // 10 into the yard
  [6.8, 0.1],
  [9.0, -0.5], // 12
  [9.4, -1.5],
  [3.7, -3.4], // 14 west of the bowl
  [4.0, -6.6],
  [6.8, -7.3], // 16 before the hall
  [9.6, -6.9],
  [4.0, -9.4], // 18 the upper lane
  [3.8, -12.4],
  [4.6, -12.4], // 20
  [3.4, -15.4],
  [4.6, -15.4],
  [3.9, -19.0], // 23 before the bath house
  [6.6, -19.4],
  [1.4, -19.35],
  [2.2, 2.9], // 26 before Top Shelf
  [1.1, -9.45], [-4.6, -9.45], [-9.6, -8.6], [-9.9, -3.9], // under the lanterns
  [-10, 2], [-10.4, 7.8], [-8.4, 10.25], // 33 by the bicycles
];
export const PATHS = {
  points: P.map(([x, z]) => [x, 0, z]),
  links: [
    [0, 1], [0, 2], [1, 2], [1, 3], [2, 4], [3, 4], [3, 5], [4, 6], [5, 6], [5, 7], [6, 7], [7, 8], [8, 9], [8, 26], [9, 26], [9, 10], [9, 11],
    [10, 11], [11, 12], [12, 13], [10, 14], [14, 15], [15, 16], [16, 17], [15, 18], [16, 18], [18, 19], [18, 20], [19, 20], [19, 21], [20, 22],
    [21, 22], [21, 23], [22, 23], [23, 24], [23, 25],
    [18, 27], [27, 28], [28, 29], [29, 30], [30, 31], [31, 32], [32, 33],
  ], // prettier-ignore
};
// What is hidden: the numbers that secrets.js gives to the kit, and tests/alley.test.mjs tries out (roam/secrets/check.js says what way and line are)
// Past the stone basin, up two delivery crates and across the drying lofts.
const DRYING = [[-13.5, -8.8], [[-13.5, -7.1, 0.92], [-13.5, -5.85, 1.8], [-13.5, -3.5, 2.7], [-13.5, -1.42, 2.7], [-13.5, 2, 3.35], [-13.45, 3.35, 3.35]]]; // prettier-ignore
const CRATE = [2.75, 16.0, 0.8],
  STEPS = [[11.9, 0.6], [[11.95, 1.7, 0], [8.95, 1.72, 2.7], [8.9, 3.2, 2.9], [11.5, 4.9, 2.9]]]; // prettier-ignore
export const HIDDEN = {
  // the ridge of the house on the right. From the crate over the fish cakes: one jump at its gable and you hang on the roof's edge
  'alley.roof': { at: [4.5, 6.2, 9.9], r: 1.1, way: { from: [1.6, 0, 16.9], go: [[2.2, 16.4, 0], [...CRATE, 'jump'], [2.9, 14.6, 2.95], [3.7, 13.9, 3.4, 'jump'], [3.75, 11, 5.6], [4.5, 9.9, 6.2]] } }, // prettier-ignore
  // over the fish cakes, the long house and the noodles to the deck, down through the yard, along the wall past the cat, up to the bath house
  // Chase the cats along the awnings, over the wall into their garden and
  // up the lantern maker's delivery crate. Finish across the lane on the shed.
  'alley.run': {
    from: [1.6, 0, 16.9, 2.45],
    secs: 15.5,
    gates: [
      [2.9, 2.95, 14.3, 1.2, 0.3], [2.1, 3.1, 8.9, 1.15, 0], [5.6, 2.8, 5.0, 1.2, 1.05],
      [7.45, 2.9, 3.45, 1.1, 0], [5.3, 0, -0.25, 1.3, -2.2], [2.28, 1.95, -2.6, 1.05, 0],
      [0.6, 0, -7.3, 1.05, 0], [2.28, 0, -9.42, 0.92, 1.57], [4.2, 0, -12.2, 1.2, 0],
      [5.35, 2.85, -16, 1.15, 0], [1.55, 2.94, -17.8, 1.1, 1.57],
    ],
    line: {
      by: ['MANTLE', 'ROLL', 'MANTLE'],
      go: [
        [2.2, 16.4, 0, 'jump'], [...CRATE, 'jump.15'], [2.9, 14.4, 2.95], [2.3, 12.4, 3.0],
        [2.1, 8.4, 3.1, 'hop'], [3.0, 6.6, 2.8], [5.6, 5.0, 2.8], [7.6, 3.6, 2.9],
        [6.9, 1.6, null], [5.4, -0.4, 0], [3.8, -0.65, 0, 'jump'], [2.28, -1.4, 1.95],
        [2.28, -3.65, 1.95], [0.65, -6.4, null], [0.55, -8.7, 0], [1.7, -9.5, 0], [3.5, -9.5, 0],
        [4.8, -12.45, 0, 'jump'], [5.45, -13.85, 1.12, 'jump.10'], [5.45, -15.65, 2.95],
        [5.35, -17.0, 2.95, 'jump'], [2.6, -17.8, null], [1.4, -17.8, 3.0],
      ],
    },
  },
  // Three by the street and two carried up high, on opposite sides of the lane.
  'alley.caps': { at: [[-1.72, 0, 17.9], [-13.45, 3.35, 3.35], [11.85, 0, -2.45], [11.55, 2.9, 5.05], [7.45, 0, -18.85]], r: 0.95, ways: { 1: DRYING, 3: STEPS } }, // prettier-ignore
  'alley.fish': { at: [-0.95, 0, -8.35], r: 1.2 },
  'alley.shrine': { at: [-0.28, 0, -19.55], r: 1.3 },
};
/**
 * The edge of the place, over the roofs: nobody gets past it. Corners from above. It never says no by itself: on the ground it lies a little
 * inside the walls and fences that hold people anyway, and on the roofs a step before the rails in map.js. Whoever moves one moves the other
 */
export const EDGE = [
  [-6.45, 25.07], [-6.45, 11.1], [-16.2, 11.1], [-16.2, -11.1], [-1.95, -11.1], [-1.95, -18.9], [-1.24, -18.9], [-1.24, -20.6], [-0.5, -20.6],
  [-0.5, -27.05], [7.9, -27.05], [7.9, -21.38], [14.45, -21.38], [14.45, -6.45], [16.5, -6.45], [16.5, -0.2], [12.3, -0.2], [12.3, 1.95],
  [12.03, 1.95], [12.03, 6.02], [7.4, 6.02], [7.75, 6.75], [6.35, 7.72], [6.35, 12.75], [7.6, 12.75], [7.6, 25.07],
  [3.06, 25.07], [3.06, 24.2], [-2.46, 24.2], [-2.46, 25.07],
]; // prettier-ignore
export { dice, round };
