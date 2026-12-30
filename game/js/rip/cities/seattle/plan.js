// Bainbridge Island and Seattle in a single compressed view. X south,
// Z west. The lookout faces east across the Sound toward the city.
//
//   Space Needle      Downtown            Rainier      Port
//   Pike Place Market  Aquarium  Great Wheel  Colman Dock
//                      Elliott Bay             /
//                                    island ferry landing
//    driftwood     fire      the beach       pebble beach      creek
//    \ stairs /   bluff   bluff   bluff                    \    |  trail
//     head     madronas    LOOKOUT  the bowl  stand        ravine |  up
//    \ trail                                 fallen giant ======= |
//     the big cedar      nurse log          bridge     you arrive
// A loop of about 200 m, 15 m from its highest to its lowest place.
import { PIER, pierEdge, downtown, CROWD, CROWD_SEATS, WAYS, WAY_LINKS } from './pier-plan.js';
import { plan, spot, paths } from '../kit/plan.js';
import { groundAt, EDGE as SHORE, TRAIL, FLIGHTS } from './ground.js';
const { PI } = Math;
export const EDGE = pierEdge(SHORE);
/** the big cedar: middle, how thick, how high its platform lies */
export const CEDAR = { x: -17.2, z: 18.6, r: 2.0, deck: 9.6 };
/** logs one can run along: from, to [x, y of its middle, z], radius at both ends */
export const LOGS = {
  giant: { a: [8.6, 0.15, 9.4], b: [22.4, 0.1, 14.6], r: [0.86, 0.66] },
  nurse: { a: [-3.4, 1.35, 15.4], b: [6.9, 0.9, 17.2], r: [0.78, 0.6] },
};
/** the bridge over the creek: from, to [x, z], half its width, how high its boards lie at t 0..1 */
export const BRIDGE = { a: [17.7, 21.7], b: [9.2, 20.0], w: 1.45, up: (t) => 0.5 * Math.sin(PI * t) + 0.46 };
/** where feet are: on the ground, or on the bridge */
export const foot = (x, z) => {
  const { a, b, w, up } = BRIDGE,
    [ex, ez] = [b[0] - a[0], b[1] - a[1]],
    l = Math.hypot(ex, ez),
    t = ((x - a[0]) * ex + (z - a[1]) * ez) / (l * l),
    off = Math.abs((x - a[0]) * ez - (z - a[1]) * ex) / l;
  return t > 0 && t < 1 && off < w ? Math.max(up(t), groundAt(x, z)) : groundAt(x, z);
};
/** the boards round the bowl */
export const DECK = 3.55;
export const G = plan({
  map: { at: [30.4, 1.2, 25.4], rot: -124, size: [2.5, 2.4, 0.5] },
  stand: { at: [10.2, 0.15, 2.7], rot: -90, size: [2.7, 2.5, 1.5] },
  bench: { at: [4.35, -0.1, -3.7], rot: 180, size: [1.8, 0.9, 0.5] },
});
export const BOWL_AT = { x: 0, y: 0, z: 0, yaw: PI / 2 };
export const ROOM = { min: [-4.4, 0, -4.6], max: [4.4, 4.4, 4.6] };
export const SPAWN = { x: 28.2, y: 1.2, z: 23.4, yaw: PI + 0.56 };
const S = (id, tag, x, z, yaw, y = foot(x, z)) => spot(id, tag, x, z, yaw, { y });
export const HIDE = { x: 17.6, y: -14.5, z: -25.4, r: 2.4, words: 'Look into the kelp' };
export const DOORS = {
  leave: { ...G.facing('map', 0, 0.3), r: 1.5, name: 'Map', go: ['tour', {}] },
  stand: { ...G.facing('stand', 0, 0.12), r: 1.3, name: 'Stand', go: ['tour', { stand: 'seattle' }] },
};
export const STAND = { ...G.facing('stand', 0, 1.0, { turn: PI }) };
export const HERO_AT = { x: -13.2, y: groundAt(-13.2, 5.6), z: 5.6, yaw: 1.9 };
/** two stumps with a game between them */
export const SEATS = [spot('stump-a', 'table', -5.9, 5.3, 0.9, { h: 0.42, y: groundAt(-5.9, 5.3) }), spot('stump-b', 'table', -4.5, 6.4, -2.24, { h: 0.42, y: groundAt(-4.5, 6.4) }),
  ...CROWD_SEATS.map(([id, tag, x, z, yaw, h]) => { const [a, b] = downtown(x, z); return spot(id, tag, a, b, yaw + PI, { h, y: PIER.y }); }),
]; // prettier-ignore
const D = 0.0; // the boards
export const STANDS = [
  S('bowl-a', 'bowl', -2, 0, PI / 2, D),
  S('bowl-b', 'bowl', 2, 0, -PI / 2, D),
  S('hero', 'hero', 0.7, 2.5, PI, D),
  S('riplord', 'riplord', -0.7, 2.5, PI, D),
  S('watch-1', 'watch', -1.9, 2.1, PI - 0.7, D),
  S('watch-2', 'watch', 1.9, 2.1, PI + 0.7, D),
  S('watch-3', 'watch', -1.9, -2.1, 0.7, D),
  S('watch-4', 'watch', 1.9, -2.1, -0.7, D),
  // who has a post
  S('barista', 'cook', 10.95, 2.7, -PI / 2, 0.15),
  S('glasses', 'look', -3.9, -4.6, PI + 0.3),
  S('puddle', 'idle', 6.6, 19.2, 0.2),
  S('nurse-look', 'look', 5.0, 19.0, PI),
  S('nurse', 'draw', 2.9, 19.0, PI + 0.2),
  S('cedar-foot', 'idle', -13.7, 16.6, -1.1),
  S('creek', 'look', 13.0, 21.15, -0.2),
  S('stones', 'shore', 9.2, -21.6, PI),
  S('drift', 'idle', -9.6, -18.4, 0.6),
  S('fire', 'warm', -1.6, -17.9, PI),
  S('edge', 'look', -12.0, -5.9, PI - 0.2),
  S('order-1', 'queue', 8.6, 3.5, PI / 2),
  S('order-2', 'queue', 8.4, 1.9, PI / 2),
  S('trailhead', 'look', 26.0, 24.6, -1.9),
  S('climb', 'idle', 28.9, 6.6, PI),
  S('pier-view', 'look', 9.55, -27.56, PI, PIER.y),
  S('market', 'look', 11.88, -26.31, PI, PIER.y),
  S('wheel', 'look', 12.03, -28.4, PI, PIER.y),
  S('colman', 'look', 25.24, -107.4, 0, PIER.y),
  S('great-wheel', 'look', 15.5, -115.2, 0.5, PIER.y),
  S('aquarium', 'look', 0.6, -113.1, 0, PIER.y),
  S('public-pier', 'look', -9.4, -107.5, 0, PIER.y),
  ...CROWD.map(([id, tag, x, z, yaw, y = 0]) => S(id, tag, ...downtown(x, z), yaw + PI, PIER.y + y)),
];
const T = TRAIL,
  at = (l) => l.map(([x, z]) => [x, z]),
  top = ([x, z, y]) => [x, z, y - 0.1], // the first step lies lower than the land
  // the bridge is a bow, the stairs are two straight flights: they need points of their own
  start = [...at(T.start), [(BRIDGE.a[0] + BRIDGE.b[0]) / 2, (BRIDGE.a[1] + BRIDGE.b[1]) / 2]],
  A = [...start, ...at(T.wood), [-3.9, 0.4], ...at(T.edge), top(FLIGHTS[0].a), FLIGHTS[0].b],
  B = [top(FLIGHTS[1].a), FLIGHTS[1].b, ...at(T.beach), ...at(T.climb)],
  more = [[-3.2, 3.6], [0.2, 4.5], [3.6, 3.4], [4.6, -0.4], [2.1, -4.6], [-0.2, -4.6], [-3.6, -3.3], [7.6, 2.4], [-14.0, 14.8], [0.9, -18.6], [-3.4, 5.4]]; // prettier-ignore
/** points of the paths: [x, z] on the ground, the two landings of the stairs with their own height */
const P = [...A, [-31.4, -12.4, -7.2], ...B, ...more].map(([x, z, y]) => [x, z, y ?? foot(x, z)]),
  a = A.length,
  m = a + 1 + B.length,
  run = (i, n) => Array.from({ length: n - 1 }, (_, k) => [i + k, i + k + 1]),
  round = start.length + T.wood.length; // the point where the trail meets the lookout
const pier = P.length;
P.push(
  [PIER.x, -22.4, -14.1],
  [PIER.x, -26, -12.93],
  [PIER.x, -28.1, PIER.y],
);
const dock = P.length;
for (const [x, z, y = 0] of WAYS) P.push([...downtown(x, z), PIER.y + y]);
export const PATHS = paths(P, [
  [a + 7, pier], ...run(pier, 3), ...WAY_LINKS.map(([i, j]) => [dock + i, dock + j]),
  ...run(0, a + 1 + B.length),
  [m - 1, 0], // the loop is closed
  [round, m], [m, m + 1], [m + 1, m + 2], [m + 2, m + 7], [m + 2, m + 3], [m + 3, m + 4], [m + 4, m + 5], [m + 5, m + 6], [m + 6, round], [m + 6, round + 1],
  [start.length + 5, m + 8], [m + 8, start.length + 6], [a + 6, m + 9], [m, m + 10], [m + 10, m + 1],
].filter(([i, j]) => i !== j)); // prettier-ignore
PATHS.landings = [0, dock];
export const BOX = { min: [-40, -17, -150], max: [40, 24, 34] };
/** what is hidden here, and where: secrets.js makes it, tests/city-seattle.test.mjs goes there */
const on = (x, z, up = 0) => [x, foot(x, z) + up, z];
export const HIDDEN = {
  'seattle.tree': { at: [CEDAR.x + 2.6, CEDAR.deck, CEDAR.z - 1.9], r: 1.1 },
  'seattle.run': {
    from: [-3.4, 0, -1.2, -2.2],
    // the whole loop the way water goes: along the edge, down the stairs, over the beach, up beside the creek, over the fallen giant
    gates: [
      [-10.6, -5.6, 1.2], [-21.4, -7.8, 1.2], [-31.0, -12.0, 1.3], [-19.4, -18.0, 1.4],
      [-8.6, -22.8, 1.35, -13.5], [4.1, -22.65, 1.35, -13.5], [15.6, -19.1, 1.4], [24.8, -16.4, 1.4],
      [29.4, -5.0, 1.4], [28.8, 6.0, 1.4], [27.0, 18.6, 1.4], [15.6, 12.0, 1.3, 0.88], [5.6, 5.0, 1.5],
    ],
    secs: 29.5,
    goal: 'Beat the rain back to the lookout',
    tips: [
      'Follow the bluff trail', 'Stay left for the stairs', 'Take the first flight down',
      'Turn back down the lower stairs', 'Jump onto the driftwood', 'Hop the logs or go around',
      'Head inland past the stones', 'Cross the creek mouth', 'Climb the trail on the right',
      'Follow the bend uphill', 'Bear left at the top', 'Cross the fallen cedar',
      'Jump off the roots to the lookout',
    ],
  },
  'seattle.ferns': { at: [[22.0, 20.6], [-8.6, 19.0], [-19.8, 9.0], [4.2, 9.2], [30.4, -9.4]].map(([x, z]) => on(x, z)), r: 0.95 }, // prettier-ignore
  'seattle.ferry': { at: [G.bench.at[0], 0.45, G.bench.at[2]], r: 1.15 },
  'seattle.glass': { at: on(18.2, 4.4, 0.05), r: 1.3 },
};
