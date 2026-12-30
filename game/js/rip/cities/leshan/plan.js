// Where everything in Leshan is, as numbers. x to the east, z to the south, y up. Metres. Pure, runs in node.
//
//        hill                TEMPLE COURT 34.6                 hill
//                 ginkgo   incense   pond
//      WEST TERRACE 34 ....... wall ....... PAGODA TERRACE 34 |
//      Nine Turns       .   the Buddha  .                     | old plank road    TEA HOUSE    fishermen
//      down to 1.4      .   in the cliff.  the nose  gallery  | stream  BRIDGE    court, bowl  houses
//      ------------- the feet, 1.4 ----- tunnel ------ 2.0 ---+           QUAY 1.5 -------------------
//                                the river, 0                                 landing stage
//
// One arrives by boat on the right, sees the pagoda, and over a nose of rock one hand of the Buddha on its knee, no more. Over the bridge, along the gallery, through
// the dark of the tunnel, and out at its feet.
import { spot, paths } from '../kit/plan.js';
const { PI } = Math;
/** heights: river, its floor, quay, gallery, the feet, top of the cliff, temple court */
export const Y = { w: 0, bed: -0.5, q: 1.5, g: 2.0, f: 1.4, t: 34, c: 34.6 };
/** the Buddha: how high, where the middle of its seat is, the front of its pedestal, how high that is, and half the width of the niche */
export const BUDDHA = { h: 40, z: 4.6, base: 3.2, half: 11.4, back: -14 };
export const FEET = { x0: -25.2, x1: 11.4, z0: 4.2, z1: 15.6 };
/** the Nine Turns: n flights between xa (east) and xb (west), each lane a little further back and higher */
export const TURN = { n: 9, xa: -14, xb: -25, land: 2.6, z: 9.36, lane: 2, w: 2, steps: 18 };
TURN.rise = (Y.t - Y.f) / TURN.n;
/** the middle of lane k, and the height of its lower end */
export const laneZ = (k) => TURN.z - k * TURN.lane;
export const laneY = (k) => Y.f + k * TURN.rise;
/** the rock on the right of the Buddha: x0 to x1, its front at the bottom and at the top, and the nose that hides everything */
export const EAST = { x0: 12.5, x1: 24, z0: 6, z1: -1, nose: { x0: 12.6, x1: 17.6, z: 13.6, h: 15 } };
export const GALLERY = { y: Y.g, w: 3.6, z: 7.6, x0: 17.6, x1: 25.35, north: 2.2 };
export const TUNNEL = { z0: 6.0, z1: 9.2, h: 2.9 };
export const BRIDGE = { x0: 26.4, x1: 36.2, z: 2.65, w: 4.1, h: 2.75, top: 2.75 };
export const QUAY = { x0: 36, x1: 66, z0: -9, z1: 12 };
export const TEA = { at: [46.6, Y.q, -3.6], w: 11.4, h: 3.5, d: 6 };
export const BOWL_AT = { x: 46.6, y: Y.q, z: 3.9, yaw: 0 };
export const ROOM = { min: [42.2, Y.q, -0.6], max: [51.2, Y.q + 4.6, 9.4] };
export const PIER = { y: 1.15, x0: 52.4, x1: 55.4, z1: 17.6, t: [47.6, 60.4, 17.6, 20.2] };
export const PAGODA = { x: 19.6, z: -10.4, w: 4.4, h: 16 };
export const HALL = { at: [0, Y.c, -29.6], w: 14.4, d: 6 };
export const COURT = { x0: -13, x1: 13, z0: -35.4, z1: -19.8 };
export const WEST = { x0: -26.6, x1: -11.4, z0: -18.4, z1: -7.65 };
export const TOPEAST = { x0: 11.4, x1: 24, z0: -20.6, z1: -1.4 };
/** what is left of the old plank road, up the side over the stream. [kind, z0, y0, z1, y1]: p planks, b single beams, l a ledge in the rock, s steps cut into it. After a ledge the way goes on a leap further: nothing hangs over the place where one jumps up to it */
export const OLD = [
  ['p', 0.5, 2.0, -4, 3.3], ['p', -5.8, 3.4, -9, 4.5], ['p', -11.2, 4.6, -15.3, 5.8], ['l', -15.5, 7.6, -17.4, 7.6],
  ['b', -14.2, 7.9, -6.6, 10], ['p', -5.4, 10.2, 0.2, 11.6], ['l', 0.4, 13.4, 2.2, 13.4],
  ['p', -0.9, 13.6, -3, 14.6], ['p', -6, 14.8, -9, 15.7], ['p', -11.4, 15.6, -16, 17.4], ['l', -16.2, 19.2, -18, 19.2],
  ['p', -14.9, 19.4, -12, 20.6], ['b', -10.8, 20.9, -6.2, 22.4], ['p', -5.0, 22.4, -1.6, 23.8], ['l', -1.4, 25.6, 0.0, 25.6],
  ['p', -2.7, 25.8, -6, 27.2], ['p', -8.8, 27.3, -13, 29], ['l', -13.2, 30.8, -16, 30.8], ['s', -16, 30.8, -20, 34],
]; // prettier-ignore
export const OLD_TOP = [25.4, 30.8, -14.6];
export const POND = { x: 7.6, z: -24.2, a: 3.1, b: 2.1 };
export const TREE = { x: -7.6, z: -24.6 };
export const BOX = { min: [-36, -2, -42], max: [67, 52, 34] };
/** holds people in where there is nothing left to walk into: far out in the river, and along the foot of the banks and cliffs all round, just behind the rock one sees */
export const EDGE = [
  [-30.4, 13],
  [-27.4, 12.6],
  [-27.4, -16.8],
  [-22.4, -19.4],
  [-14.3, -20.7],
  [-14.3, -37],
  [14.3, -37],
  [14.3, -20.7],
  [18.6, -21.2],
  [22.7, -21.8],
  [23.6, -24.6],
  [27, -25.6],
  [33, -25.8],
  [37, -24.6],
  [37.2, -17],
  [36.8, -11.6],
  [42, -11.9],
  [66.6, -12.4],
  [66.4, -2],
  [67.2, 8],
  [66.6, 15],
  [70.4, 24],
  [71.4, 31],
  [-30.4, 31],
]; // prettier-ignore
/**
 * The river takes back whoever wades out too far: past z 21 it runs towards the shore, faster than anybody can run. p: a body. Only its speed changes.
 * Called in every step of the movement
 */
export const flow = (p) => {
  if (p.y > -0.2 || p.z < 20.5) return;
  const k = Math.min(1, (p.z - 20.5) / 4),
    v = -5.5 * k;
  if (p.vz > v) p.vz += (v - p.vz) * 0.25;
};
/** through water one gets on at half the pace */
export const wade = (x, z, y) => (y < -0.15 ? 0.55 : 1);
/** nobody gets off a boat out here */
export const water = (x, z) => z > 15.6 && !(z < 20.2 && x > 47.6 && x < 60.4);
/** on the landing stage: the gate of the village on the right, and over the rock on the left a hand on a knee */
export const SPAWN = { x: 54.4, y: PIER.y, z: 16.6, yaw: -2.42 };
export const DOORS = {
  leave: { x: 57.6, y: PIER.y, z: 19.7, yaw: PI, r: 1.4, name: 'Map', go: ['tour', {}] },
  stand: { x: 38.6, y: Y.q, z: 7.5, yaw: PI / 2, r: 1.3, name: 'Stand', go: ['tour', { stand: 'leshan' }] },
};
export const STAND = { x: 40.1, y: Y.q, z: 7.5, yaw: -PI / 2 };
export const HIDE = { x: 22.7, y: Y.t + 0.75, z: -15.7, r: 1.7, words: 'Look' };
export const HERO_AT = { x: 57.2, y: Y.q, z: -7.4, yaw: 0 };
/** beside a table in the tea house: the cup is a spout's length in front of them */
export const RIPLORD_AT = { x: 49.22, y: Y.q, z: -5.6, yaw: PI / 2 };
// ---------- where people sit, stand and walk
const S = (id, tag, x, z, yaw, y = Y.q) => spot(id, tag, x, z, yaw, { y }),
  seat = (id, tag, x, z, yaw, y = Y.q, h = 0.44) => spot(id, tag, x, z, yaw, { h, y }),
  F = Y.q + 0.164, // the floor of the tea house
  /** a chair at a table that stands at cx, cz: a is where it stands round it */
  chair = (id, cx, cz, a, y) => seat(id, 'sofa', cx + 0.86 * Math.sin(a), cz + 0.86 * Math.cos(a), a + PI, y),
  B = BOWL_AT,
  [tx, tz] = [TEA.at[0], TEA.at[2]];
/** how high the bridge is at x */
export const bridgeY = (x) => {
  const t = (x - BRIDGE.x0) / (BRIDGE.x1 - BRIDGE.x0);
  return 2.0 - 0.5 * t + 1.9 * t * (1 - t) * 0.9;
};
export const SEATS = [
  chair('tea-1', tx - 3.7, tz - 2.1, 0.9, F),
  chair('tea-2', tx - 3.7, tz - 2.1, 3.9, F),
  chair('tea-3', tx - 3.7, tz - 2.1, -2.2, F),
  chair('tea-4', tx, tz - 2.9, 1.6, F),
  chair('tea-5', tx + 3.7, tz - 2.0, 0.6, F),
  chair('court-1', 42.4, 1.4, 2.6, Y.q),
  chair('court-2', 42.4, 1.4, 5.2, Y.q),
  chair('court-3', 51.0, 0.8, 0.6, Y.q),
  chair('court-4', 51.0, 0.8, 4.0, Y.q),
  seat('quay-1', 'bench', 44.0, 11.2, PI, Y.q, 0.43),
  seat('quay-2', 'bench', 49.4, 11.2, PI, Y.q, 0.43),
  seat('boat-bench', 'bench', 49.4, 18.3, PI, PIER.y, 0.43),
  seat('bridge-bench', 'bench', 31.6, BRIDGE.z - BRIDGE.w / 2 + 0.28, 0, bridgeY(31.6), 0.47),
  seat('look-1', 'bench', 5.2, 14.4, PI, Y.f, 0.43),
  seat('look-2', 'bench', -5.6, 14.4, PI, Y.f, 0.43),
  seat('xiangqi-1', 'stool', -20.45, -13.02, Math.atan2(-1, -0.3), Y.t, 0.45),
  seat('xiangqi-2', 'stool', -22.95, -13.78, Math.atan2(1, 0.3), Y.t, 0.45),
  seat('ginkgo', 'bench', TREE.x + 1.13, TREE.z + 1.13, PI / 4, Y.c, 0.44),
];
export const STANDS = [
  S('bowl-a', 'bowl', B.x - 2, B.z, PI / 2),
  S('bowl-b', 'bowl', B.x + 2, B.z, -PI / 2),
  S('riplord', 'riplord', B.x, B.z - 2.35, 0),
  S('hero', 'hero', B.x + 1.5, B.z - 1.95, Math.atan2(-1.5, 1.95)),
  S('watch-1', 'watch', B.x - 1.45, B.z - 2.05, 0.6),
  S('watch-3', 'watch', B.x + 3.0, B.z - 1.4, -1.13),
  S('watch-4', 'watch', B.x - 1.5, B.z + 2.2, PI - 0.55),
  S('watch-5', 'watch', B.x + 1.5, B.z + 2.2, PI + 0.55),
  S('tea-pour', 'work', RIPLORD_AT.x, RIPLORD_AT.z, RIPLORD_AT.yaw, F),
  S('practise-corner', 'practise', 44.2, 8.3, 2.63),
  S('chicken', 'work', 40.3, -5.62, PI + 0.25),
  S('chicken-table', 'look', 38.6, -4.4, -PI / 2),
  S('stand-look', 'look', 38.4, 8.2, 2.0),
  S('boat-work', 'work', 52.5, 19.5, -PI / 2, PIER.y), // at the coil of rope, never before the eyes of those who arrive
  S('boat-look', 'look', 51.0, 19.4, 0.4, PIER.y),
  S('fish', 'work', 56.0, 8.24, PI),
  S('nets', 'work', 58.4, 2.0, PI),
  S('stone-a', 'work', 3.4, 8.1, PI, Y.f),
  S('stone-b', 'work', -9.2, 11.6, 2.6, Y.f),
  S('look-up', 'look', -1.4, 9.0, PI, Y.f),
  S('incense-feet', 'pray', -8.4, 9.15, PI, Y.f),
  S('incense', 'pray', 0, -22.6, PI, Y.c),
  S('sweep-1', 'work', -4.0, -21.6, -0.8, Y.c),
  S('sweep-2', 'work', -3.4, -26.0, -1.9, Y.c),
  S('pond-look', 'look', 7.2, -21.3, PI, Y.c),
  S('gallery-draw', 'look', 22.4, 7.75, 0.2, Y.g),
  S('head-look', 'look', -13.7, -11.6, PI / 2, Y.t),
  // who came later: more.js
  S('lane-look', 'look', 37.2, 9.9, 1.9),
  S('yard-look', 'look', 57.2, -6.7, 2.2),
  S('feet-west', 'look', -13.4, 13.7, 2.4, Y.f),
  S('feet-look', 'look', -9.4, 13.2, 2.8, Y.f),
];
/** the two ends of every lane of the Nine Turns: [x, z, y] */
const LOW = (k) => [k % 2 ? TURN.xb + TURN.land / 2 : TURN.xa - TURN.land / 2, laneZ(k), laneY(k)],
  HIGH = (k) => [k % 2 ? TURN.xa - TURN.land / 2 : TURN.xb + TURN.land / 2, laneZ(k), laneY(k + 1)];
const P = [
  [53.9, 16.4, PIER.y], [53.9, 10.6, Y.q], [51.4, 18.7, PIER.y], [55.2, 18.7, PIER.y], // 0 to 3 the landing stage
  [50.0, 7.4, Y.q], [43.5, 7.0, Y.q], [44.5, 0.7, Y.q], [48.9, 0.7, Y.q], // 4 to 7 round the bowl
  [46.6, -2.6, F], [44.8, -4.4, F], [48.3, -4.4, F], // 8 to 10 in the tea house
  [41.9, 3.6, Y.q], [38.2, 3.6, Y.q], [38.0, 7.4, Y.q], [38.1, 10.3, Y.q], [44.4, 9.6, Y.q], // 11 to 15 the lane, round the stand
  [37.6, 2.4, Y.q], [37.6, -1.4, Y.q], [39.5, -3.6, Y.q], // 16 to 18
  [53.8, 6.2, Y.q], [53.9, 0.2, Y.q], [54.1, -6.8, Y.q], [56.8, -7.2, Y.q], // 19 to 22 behind the first house
  [54.6, 8.6, Y.q], [60.4, 6.6, Y.q], [61.2, 2.2, Y.q], // 23 to 25 the yard of the fishermen
  [36.1, 2.6, Y.q], [31.3, 2.6, bridgeY(31.3)], [26.1, 2.6, 2.0], [25.0, 4.8, Y.g], [24.6, 7.5, Y.g], [18.2, 7.6, Y.g], [10.7, 7.9, Y.f], // 26 to 32 over the water, through the dark
  [5.0, 11.2, Y.f], [-4.0, 11.8, Y.f], [-14.6, 13.4, Y.f], // 33 to 35 at its feet
]; // prettier-ignore
const LINKS = [
  [0, 1], [0, 2], [0, 3], [2, 3], [1, 4], [1, 23], [4, 15], [4, 5], [5, 6], [6, 7], [7, 4], [6, 8], [7, 8], [8, 9], [8, 10], [9, 10], [6, 11], [5, 11], [11, 12], [12, 13], [13, 14], [14, 15], [15, 5],
  [12, 16], [16, 17], [17, 18], [4, 19], [19, 20], [20, 21], [21, 22], [19, 23], [19, 24], [24, 25], [16, 26], [26, 27], [27, 28], [28, 29], [29, 30], [30, 31], [32, 33], [33, 34], [34, 35],
]; // prettier-ignore
/** adds a way that hangs on to point `from` */
const add = (from, list) => list.reduce((a, p) => (P.push(p), LINKS.push([a, P.length - 1]), P.length - 1), from);
{
  const top = add(add(35, [[-15.3, 11.8, Y.f]]), Array.from({ length: TURN.n }, (_, k) => { const e = k % 2 ? 1 : -1, [a, z, y] = LOW(k), [b, , h] = HIGH(k); return [[a, z, y], [a + e * (TURN.land / 2 - 0.03), z, y], [b - e * (TURN.land / 2 - 0.01), z, h], [b, z, h]]; }).flat()),
    gate = add(top, [[-23.6, -9.6, Y.t], [-18.2, -10.0, Y.t], [-17.2, -16.6, Y.t], [0, -17.4, Y.t]]); // prettier-ignore
  add(gate, [[0, -18.75, Y.t], [0, -19.9, Y.c], [0, -20.6, Y.c], [-2.4, -21.9, Y.c], [-2.4, -26.2, Y.c], [2.4, -26.2, Y.c], [2.4, -21.9, Y.c], [6.6, -21.0, Y.c]]); // prettier-ignore
  add(gate, [[14.6, -17.0, Y.t], [14.6, -6.0, Y.t], [18.2, -5.0, Y.t]]);
}
LINKS.push([add(31, [[14.5, 7.6, Y.g], [12.8, 7.6, Y.f]]), 32]);
export const PATHS = paths(P, LINKS);
// ---------- what is hidden here. life.js gives these to L.find and so on, tests/city-leshan.test.mjs climbs and runs them
/** the last ledge of the old plank road */
export const CLIMB = { at: OLD_TOP, r: 1.0 };
/** down the Nine Turns: a gate on every landing, and the last one where one looks up */
export const RUN = {
  from: [TURN.xb + TURN.land / 2, Y.t, -9.7, PI],
  secs: 22.1,
  gates: [
    [TURN.xb + TURN.land / 2, Y.t, laneZ(TURN.n - 1) - 0.32, 0.85, 0],
    ...Array.from({ length: TURN.n - 1 }, (_, i) => {
      const k = TURN.n - 1 - i,
        x = k % 2 ? TURN.xb + TURN.land / 2 : TURN.xa - TURN.land / 2;
      return [x, laneY(k), laneZ(k - 1) - 0.10, 0.90, 0];
    }),
    [-14.65, Y.f, 11.7, 1.0, 0],
    [-12.2, Y.f, 14.0, 0.94, PI / 2],
    [-7.6, Y.f, 10.0, 0.92, PI / 2],
    [-3.8, Y.f, 13.8, 0.96, PI / 2],
    [-1.2, Y.f, 11.2, 1.2, PI / 2],
  ],
};
/** five wind bells, each a little larger than the one before: [x, y, z, yaw], y about where a hand is. They hang UP over that */
export const BELLS = [
  [31.3, bridgeY(31.3) + 1.3, BRIDGE.z + 1.1, 0],
  [19.4, Y.g + 1.2, 8.7, 0.4],
  [-14.4, Y.t + 1.2, -14.0, 1.1],
  [21.6, Y.t + 1.2, -4.4, 0.3],
  [-10.8, Y.c + 1.2, -21.4, 0.8],
];

export const LOTUS = { at: [POND.x - 1.7, Y.c + 0.24, POND.z + 0.9], r: 2.3, still: 4 };
export const JADE = { at: [39.9, Y.bed, 16.6], r: 1.15 };
