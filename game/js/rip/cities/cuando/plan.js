// The camp is on the southern (Namibian) bank. Local +x points south, -z east, down the Kavango.
// The shoreE / shoreW names refer to the right / left of this plan, not compass directions.
//
//    ANGOLA                 papyrus, all the way across                        thorn trees
//   high grass      ~~~~ the elephant shallows ~~~~     Inonge's yard      map tent    truck: the way out
//    granary        ~                                 ~   the old tree, boats   tarp   YOU
//    canteen  nets  ~    hippos                       ~                                        fence of thorns
//   mango, carver   landing        river        landing == jetty     O the bowl     sausage tree
//    house          ~          a small bank           ~    fire                      sleeping tent
//    round house    ~                                 ~            kitchen    stand
//                   ~~ papyrus with a narrow way in ~~   hide      tent      water tower    termite hill
import { plan, spot, paths } from '../kit/plan.js';
import { landAt, shoreE, shoreW, WAY, WATER } from './ground.js';
import { PERCH } from './places.js';
const { PI } = Math;
export const G = plan({
  truck: { at: [24.0, 0, -5.6], rot: -112, size: [1.9, 1.95, 4.7] },
  maps: { at: [16.6, 0, -13.0], rot: -24, size: [4.2, 2.7, 4.6] },
  tarp: { at: [13.6, 0, -8.6], rot: -24, size: [3.6, 2.5, 3.0] },
  sleep: { at: [22.6, 0, 6.0], rot: -84, size: [3.8, 2.6, 4.2] },
  third: { at: [6.8, 0, 17.2], rot: 197, size: [3.4, 2.4, 3.8] },
  kitchen: { at: [12.8, 0, 11.6], rot: 180, size: [6.2, 2.55, 3.7] },
  stall: { at: [19.4, 0, 11.4], rot: 214, size: [2.7, 2.35, 1.5] },
  tower: { at: [16.9, 0, 18.0], rot: 184, size: [2.3, 3.3, 2.3] },
  hide: { at: [-0.6, 0, 16.2], rot: -90, size: [2.8, 2.1, 2.0] },
  yard: { at: [3.4, 0, -7.4], rot: -30, size: [5.4, 1.2, 1.6] },
  canteen: { at: [-64.4, 0, -4.4], rot: 76, size: [5.0, 2.65, 3.8] },
  house: { at: [-67, 0, 5.6], rot: 98, size: [4.4, 2.5, 3.6] },
});
/** the old tree at the water: a boat could be hidden behind it */
export const TREE = { x: 3.2, z: -12.4 };
export const SAUSAGE = { x: 18.9, z: 3.2 };
export const MANGO = { x: -63.6, z: 1.4 };
// In the open space between the fishing racks and the village fence.
export const GOAL = [-69.9, 0, -11.6], BALL = [-65.7, 0.13, GOAL[2]];
export const MOUND = { x: 24.4, z: 15.6, r: 1.75, h: 3.3 };
export const FIRE = { x: 2.7, z: 10.2 };
/** the landing stage: from the land out over the water */
export const JETTY = { z: 1.5, x0: -0.4, x1: -7.6, w: 2.0, y: 0.14 };
export const BOWL_AT = { x: 9, y: 0, z: 1.5, yaw: PI / 2 };
export const ROOM = { min: [4.8, 0, -3.5], max: [13.2, 4.3, 6.5] };
/** one arrives between fire and bowl, and looks over the landing stage: boats, water, the old elephant */
export const SPAWN = { x: 4.3, y: 0, z: 4.6, yaw: Math.atan2(-9 - 4.3, -0.4 - 4.6) };
export const HIDE = { x: -6.9, y: 0.1, z: 3.0, r: 2.1, words: 'Look under the jetty' };
export const DOORS = {
  leave: { ...G.facing('truck', 0, 0.1), r: 1.5, name: 'Map', go: ['tour', {}] },
  stand: { ...G.facing('stall', 0, 0.62), r: 1.3, name: 'Stand', go: ['tour', { stand: 'cuando' }] },
};
export const STAND = { ...G.facing('stall', 0, 1.4, { turn: PI }) };
export const HERO_AT = { x: 21.8, y: 0, z: -14.6, yaw: -0.9 };
const S = (id, tag, x, z, yaw, y = landAt(x, z)) => spot(id, tag, x, z, yaw, { y });
export const SEATS = [
  spot('log-a', 'log', FIRE.x + 1.95, FIRE.z - 0.5, -PI / 2 - 0.2, { h: 0.4 }),
  spot('log-b', 'log', FIRE.x + 1.65, FIRE.z + 1.0, -PI / 2 - 0.62, { h: 0.4 }),
  spot('table-a', 'table', -62.05, -6.25, 0.0, { h: 0.45 }),
  spot('table-b', 'table', -62.05, -4.75, PI, { h: 0.45 }),
];
export const STANDS = [
  // who has a post
  G.stand('cook', 'cook', 'kitchen', 0.9, -1.12),
  G.stand('maps', 'draw', 'tarp', 0.2, 0.75, { turn: PI }),
  S('bait', 'peer', 1.4, 5.2, -PI / 2),
  S('carver', 'mend', -61.9, 2.7, 1.2),
  G.stand('barwoman', 'cook', 'canteen', -0.6, -0.8),
  // where Inonge is while others still have something to do: at the boat she is building
  { id: 'lord-boat', tag: 'mend', ...G.facing('yard', 2.74, 0.21, { turn: PI - 0.5 }) },
  S('lord-water', 'shore', 0.8, -5.6, -PI / 2),
  // round the bowl: the two who battle, and who watches
  S('bowl-a', 'bowl', 7, 1.5, PI / 2),
  S('bowl-b', 'bowl', 11, 1.5, -PI / 2),
  S('watch-1', 'watch', 7.55, -0.7, 0.55),
  S('hero', 'hero', 9, -1.0, 0),
  S('watch-3', 'watch', 10.45, -0.7, -0.55),
  S('watch-4', 'watch', 7.5, 3.7, PI - 0.55),
  S('riplord', 'riplord', 9, 4.05, PI),
  S('watch-5', 'watch', 10.5, 3.7, PI + 0.55),
  // the rest of the camp
  S('fire', 'calm', FIRE.x - 0.4, FIRE.z - 2.0, 0.2),
  S('landing', 'shore', 0.9, 3.4, -PI / 2),
  S('landing-2', 'shore', 1.0, -1.0, -PI / 2 - 0.3),
  S('truck', 'look', 20.4, -4.3, 1.9),
  G.stand('counter', 'queue', 'kitchen', -1.0, 0.95, { turn: PI }),
  S('washing', 'tidy', 10.4, -12.2, 2.4),
  S('yard-look', 'look', 1.7, -4.7, 2.57),
  // the other bank
  S('beach', 'shore', -59.6, 1.0, PI / 2),
  S('ball-2', 'court', -67.4, -14.1, 0.9),
  S('nets', 'mend', -60.9, -8.3, -2.5),
  S('ball', 'court', -65.4, -9.5, 0.6),
  S('house', 'idle', -64.6, 5.2, 1.5),
  // who came later: more.js
  S('patrol', 'look', 21.5, 1.4, 0.9),
  S('patrol-2', 'look', 21.3, 8.9, 1.2),
  S('patrol-2b', 'look', 19.7, 7.9, 0.4),
  S('patrol-3', 'look', 21.2, -13.6, 2.4),
  S('mound', 'look', 22.1, 13.2, 0.85),
  S('log-b2', 'look', 4.9, 13.4, -2.5),
  S('racks', 'mend', -60.9, -14.9, -1.2),
  S('house-side', 'idle', -63.2, 6.8, 1.4),
];
const P = [
  [19.4, -6.6],
  [16.4, -4.2],
  [13.8, -2.6], // 0 to 2 from the truck to the bowl
  [9, -3.3],
  [4.9, -1.4],
  [4.4, 1.6],
  [5.0, 4.6],
  [9, 6.2],
  [13.3, 4.4],
  [13.7, 0.8], // 3 to 9 once round it
  [16.4, 7.0],
  [16.9, 9.2],
  [13.6, 9.4],
  [8.8, 9.6], // 10 to 13 stand, kitchen
  [6.6, 8.0],
  [6.8, 11.8],
  [2.4, 13.4],
  [0.9, 6.9], // 14 to 17 round the fire
  [1.6, 2.6],
  [3.0, -1.7],
  [4.0, -4.2],
  [8.2, -5.6], // 18 to 21 along the water, the yard
  [10.6, -7.6],
  [12.0, -10.9],
  [14.6, -6.0],
  [19.8, -9.6], // 22 to 25 tarp
  [20.4, -13.0],
  [20.2, -1.6],
  [21.0, 2.8],
  [20.4, 8.6], // 26 to 29 behind the maps, the sausage tree
  [17.2, 15.6],
  [10.6, 18.2],
  [13.7, 17.0],
  [20.4, 14.4], // 30 to 33 behind the kitchen
  // two walks on separate banks. Boats join them, never a walking path
  [0.2, -16.6],
  [-60.4, -14.6], // 34 and 35
  [-60.3, -11.4],
  [-59.9, -5.6],
  [-60.2, -1.0],
  [-62.6, 4.4],
  [-63.4, 7.6],
  [-61.8, -0.6],
  [-63.6, -9.2], // 36 to 42
  [9.4, -10.6],
  [6.4, -16.0], // 43, 44 round the old boats
  [22.8, 12.0],
  [8.8, -14.2],
  [-60.9, -9.6],
  [-62.3, 1.4], // 45 behind the stand, 46 the old boats, 47 the nets, 48 the mango
];
export const PATHS = paths(P.map(([x, z]) => [x, z, landAt(x, z)]), [
  [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 2], [8, 10], [10, 11], [11, 12], [12, 13], [13, 7], [13, 14], [14, 6], [14, 15], [15, 16],
  [14, 17], [17, 18], [18, 19], [18, 5], [19, 20], [4, 20], [20, 21], [21, 3], [21, 22], [22, 23], [22, 24], [24, 1], [24, 25], [25, 26], [25, 0], [0, 27], [27, 28], [28, 29], [29, 11],
  [11, 30], [30, 32], [31, 32], [32, 33], [33, 45], [45, 29], [22, 43], [43, 46], [46, 44], [44, 34], [35, 36], [36, 47], [47, 42], [47, 37], [37, 38], [38, 41], [41, 48], [48, 39], [39, 40],
]); // prettier-ignore
PATHS.landings = [18, 38];
export const EDGE = [[26.35, 20.75], [26.35, -16.6], [22.1, -19.5], [6.0, -20.05], [-59, -21], [-71.7, -15.8], [-72.65, 0], [-70.9, 13.9], [-60, 16.2], [-54, 20.7]]; // prettier-ignore
export const BOX = { min: [-78, -2, -26], max: [31, 14, 27] };
export { shoreE, shoreW };
/** what is hidden here, all of it but the sleeping hippo, which nobody reaches on foot. tests/city-cuando.test.mjs tries it out */
const bow = WAY.slice(1).map(([x, z], i) => {
  const [a, b] = WAY[Math.min(WAY.length - 1, i + 2)],
    [c, d] = WAY[i];
  return [x, WATER, z, 1.95, Math.atan2(a - c, b - d)];
});
const foot = (x, z, yaw) => [x, landAt(x, z) + 0.02, z, yaw];
export const HIDDEN = {
  'cuando.tree': {
    at: [PERCH.x, PERCH.y, PERCH.z],
    r: 0.85,
    way: { from: [5.3, 0, -9.0], go: [[4.55, -10.1, null, 'jump'], [3.95, -11.05, 2.35], [4.3, -11.2, 2.35], [3.4, -10.95, 2.35, 'jump'], [1.95, -12.2, 4.25], [1.9, -11.6, 4.7], [1.2, -11.3, 4.95], [0.6, -10.8, 5.2], [PERCH.x, PERCH.z, 5.42]] }, // prettier-ignore
  },
  'cuando.reeds': { from: [WAY[0][0], WATER, WAY[0][1], -1.06], r: 3.7, gates: bow, secs: 41 },
  // elephant and hippo here, lechwe, crocodile and zebra there
  'cuando.grass': {
    at: [
      foot(0.3, -14.6, -1.9),
      foot(-0.2, 8.4, -1.2),
      foot(-60, -13.2, 2.4),
      foot(-58.7, -6.6, 1.5),
      foot(-63.6, -8.0, 2.9),
    ],
    r: 1.0,
  },
  'cuando.boat': { at: [-62.75, 0.3, 2.65], r: 1.3 },
};
/** the hippo that lies on the sandbank like a stone */
export const STONE = [-15.8, landAt(-15.8, 3.3), 3.3];
/** Sunlit tip of the small bar, visible to the right of the reeds from the hide. */
export const CROC = [-20.9, -9.9];
