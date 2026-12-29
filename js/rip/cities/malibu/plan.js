// Where everything is on the beach. Metres, x to the east, z to the south, y up. You arrive in the car park in the south.
//
//      sea   buoys    sea            sea
//   cove =arch=   .  the water's edge  .        truck        pools      shell
//   ledge       tower \\      court (net)     low dunes   footbridge  high arch
//   cliff                O the bowl         boat house
//   trail     kites          \\  boards       racks
//          driftwood    snack hut    \\ steps   ramp
//   --- low wall ------------------------------------------
//   cars   cars   cars   van  wax |  | wagon                the car park, 1.75 m over the sand: lot.js
//          the lane              you
//   cars   cars  way in  cars  cars |  | car  bus stop
//                 the coast highway, poles, bare hills
// You arrive in the lane between the cars and look north: over the low wall to the sea and whoever is out there, the way down before you.
import { plan, spot, paths } from '../kit/plan.js';
import { sandAt, SOUTH, WEST } from './ground.js';
const { PI } = Math;
/** how high the car park lies over the sand: high enough that you look over everything on the beach at the sea. Where the wall between them stands, in the
 * numbers of the car park, see SOUTH */
export const TOP = 1.75,
  WALL = 14.5,
  /** the way in from the highway, from x to x, and where the ground of the car park ends */
  IN = [-2.2, 3.4],
  REAR = 29.9;
export const G = plan({
  tower: { at: [-10.2, 0, -8.8], rot: 118, size: [3.7, 1.9, 4.1] },
  court: { at: [8.2, 0, -7.2], rot: 0, size: [9, 2.25, 4.8] },
  hut: { at: [1.4, 0, 16.3], rot: 180, size: [6, 2.75, 3.1] },
  shed: { at: [17.2, 0, 5.2], rot: 0, size: [4.2, 3.0, 7.6] },
  kites: { at: [-7.2, 0, 16.0], rot: 142, size: [2.6, 2.4, 1.7] },
  van: { at: [4.8, TOP, 22.5], rot: 90, size: [4.9, 2.0, 1.9] },
  bus: { at: [18.75, TOP, 33.7], rot: 180, size: [3.4, 2.5, 1.3] },
  steps: { at: [12.9, 0, 16.48], rot: 180, size: [3.4, TOP, 2.32] },
});
/** the ledge of the headland: how high it is */
export const LEDGE = 3.2;
export const BOWL_AT = { x: 0, y: 0, z: 0, yaw: PI / 2 };
export const ROOM = { min: [-4.2, 0, -5.0], max: [4.2, 4.2, 5.0] };
// between two cars with boards on their roofs, the steps straight ahead, a little to the left the tower and the point
export const SPAWN = { x: 13.2, y: TOP, z: 27.4, yaw: PI + 0.16 };
export const HIDE = { x: -21.6, y: 0.9, z: -14.6, r: 1.6, words: 'Look into the pool' };
export const DOORS = {
  leave: { ...G.facing('bus', 0, 0.1), r: 1.4, name: 'Map', go: ['tour', {}] },
  stand: { ...G.facing('kites', 0, 0.62), r: 1.2, name: 'Stand', go: ['tour', { stand: 'malibu' }] },
};
export const STAND = { ...G.facing('kites', 0, 1.35, { turn: PI }) };
export const HERO_AT = { x: -20.6, y: 0, z: -10.6, yaw: 1.4 };
const S = (id, tag, x, z, yaw, y = sandAt(x, z)) => spot(id, tag, x, z, yaw, { y });
/** two crates at the small table under the shade, a game between them, and the open back of the wagon */
export const SEATS = [spot('table-a', 'table', 2.23, 11.15, 0.76, { h: 0.42 }), spot('table-b', 'table', 3.37, 12.15, -2.2, { h: 0.42 }), spot('tailgate', 'tailgate', 16.42, 25.16, 0, { h: 0.57, y: TOP })]; // prettier-ignore
export const STANDS = [
  // who has a post
  G.stand('hut-cook', 'cook', 'hut', -0.55, -0.78),
  G.stand('boats', 'mend', 'shed', -0.17, -1.62, { turn: -PI / 2 }), // at the bench where the board is being shaped, see shack.js
  S('tower-foot', 'idle', -7.4, -6.3, 0.5),
  S('pools', 'draw', -14.0, -10.4, -1.9),
  // round the bowl: the two who battle, and who watches
  S('bowl-a', 'bowl', -2, 0, PI / 2),
  S('bowl-b', 'bowl', 2, 0, -PI / 2),
  S('watch-1', 'watch', -1.45, -2.2, 0.55),
  S('hero', 'hero', 0, -2.5, 0),
  S('watch-3', 'watch', 1.45, -2.2, -0.55),
  S('watch-4', 'watch', -1.5, 2.2, PI - 0.55),
  S('watch-5', 'watch', 1.5, 2.2, PI + 0.55),
  // at the water
  S('castle', 'dig', -6.3, -7.3, 2.0),
  S('castle-2', 'dig', -3.35, -6.25, -2.7),
  S('water-1', 'dig', -2.1, -8.9, -2.5),
  S('shore', 'shore', 2.6, -8.4, PI),
  S('board', 'shore', 6.6, -10.1, 2.7),
  S('court', 'court', 6.1, -6.4, 1.2),
  // the hut and the rest
  G.stand('counter-1', 'queue', 'hut', -1.15, 1.08, { turn: PI }),
  G.stand('counter-2', 'queue', 'hut', 0.5, 0.95, { turn: PI }),
  G.stand('kites-look', 'look', 'kites', -0.7, 1.2, { turn: PI }),
  S('news', 'look', 15.3, 15.5, 0.45),
  // the lesson on dry land: who teaches, who learns
  S('lesson-0', 'teach', 9.9, -3.05, -0.35),
  S('lesson-1', 'learn', 7.7, -1.55, PI),
  S('lesson-2', 'learn', 9.15, -1.55, PI),
  // up in the car park: the board on its trestles, the picture of the waves
  S('wax', 'wax', 7.5, 25.34, 0, TOP),
  S('waves', 'look', 13.72, 21.6, PI / 2, TOP), // before the board with the waves, which stands along the crossing
  S('van', 'van', 8.35, 23.4, PI * 0.36, TOP), // at the van's open side, in the shade of its awning
  S('dog', 'dog', 3.45, 25.75, -PI * 0.7, TOP), // behind the pickup the dog lies on
  S('rinse', 'rinse', 18.25, 20.95, PI, TOP), // sandy feet under the shower
  // Claude on the deck of the tower, his eyes on the water. When everything else is done he waits at the bowl
  G.stand('lord-tower', 'post', 'tower', 0.15, 1.4, { y: G.tower.size[1], turn: PI - (G.tower.rot * PI) / 180 }),
  S('riplord', 'riplord', 0.86, -2.27, -0.36),
];
const P = [
  [12.9, 20.9, TOP], // 0 the way down
  [12.9, 18.55, TOP],
  [12.9, 16.0], // 2 the foot of the steps, then the boards
  [11.8, 12.4],
  [9.5, 7.9], // 4
  [6.3, 4.3], // 5 the corner of the deck
  [2.6, 3.4],
  [-0.6, 4.4],
  [-3.6, 3.2], // 6 to 8 round the bowl: south
  [-4.2, 0.4], // 9 west
  [-3.3, -3.6],
  [0, -4.1],
  [3.3, -3.6], // 10 to 12 north
  [4.4, 0], // 13 east
  [-0.8, 5.2],
  [-0.8, 9.0],
  [-0.8, 14.6], // 14 to 16 between the tables
  [1.7, 14.7],
  [5.2, 14.8],
  [5.0, 9.4], // 17 to 19 along the porch
  [-4.6, 5.4],
  [-6.0, 11.6], // 20, 21 to the kites
  [-9.4, 6.4],
  [-16.0, 10.4],
  [-19.6, 10.9], // 22 to 24 the fire, the foot of the trail
  [-2.4, -5.4],
  [0.9, -6.4],
  [2.4, -7.0],
  [5.6, -5.4], // 25 to 28 the open sand
  [6.2, -9.0], // 29
  [-8.6, -4.6],
  [-12.6, -5.4],
  [-13.4, -9.2],
  [-15.4, -11.0],
  [-19.2, -11.0], // 30 to 34 past the tower, through the arch
  [7.4, 1.6],
  [9.8, 0.4],
  [13.0, 0.8], // 35 to 37 towards the boats
  [14.0, 15.0],
  [16.8, 11.2], // 38, 39
  [4.3, 2.2],
  [-9.6, 10.9], // 40, 41 past the planter, round the fire
  [-2.4, -11.7],
  [-7.9, -8.78, 1.9], // 42, 43 up the ramp of the tower
  [12.9, 24.3, TOP],
  [15.2, 26.6, TOP], // 44, 45 the car park
  [17.75, 6.6],
  [17.6, 4.2], // 46, 47 into the shed
  [17.42, 26.3, TOP],
  [17.42, 21.1, TOP], // 48, 49 between two cars to the shower
];
export const PATHS = paths(P.map(([x, z, y]) => [x, z, y ?? sandAt(x, z)]), [
  [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12], [12, 13], [13, 40], [40, 5], [7, 14], [14, 15],
  [15, 16], [16, 17], [17, 18], [18, 19], [19, 5], [8, 20], [20, 21], [21, 22], [22, 41], [41, 23], [23, 24], [10, 25], [11, 25], [25, 26], [26, 27], [27, 28],
  [28, 12], [28, 29], [25, 30], [30, 31], [31, 32], [32, 33], [33, 34], [5, 35], [35, 36], [36, 37], [2, 38], [38, 39], [25, 42], [42, 43],
  [0, 44], [44, 45], [39, 46], [46, 47], [45, 48], [48, 49],
]); // prettier-ignore
// The dunes and the two paths across the creek lead to the eastern bluff.
// Above the retaining wall the parking lot still ends at its original rail.
// Walkers stay in the shallows. The west cove keeps its tide pools and the
// boards travel over the deeper water independently of the walking boundary.
export const EDGE = [[-20.55, 34.75], [-20.55, 19.3], [-23.55, 19.3], [-23.55, -16.6], [-15, -16.6], [-11, -14.45], [45.5, -14.45], [48.5, -10.6], [48.5, 18.95], [20.5, 18.95], [20.5, 34.75]]; // prettier-ignore
export const BOX = { min: [-24 + WEST, -1, -41], max: [52, 12, 32 + SOUTH] };
