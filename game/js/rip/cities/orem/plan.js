// Where everything is in the mall. Metres, x to the east, z to the south, y up. One floor. You come in from the south and look north.
// It lies as the real one does, at about a quarter of its lengths: one street from the west to the east between two big stores, with a step to
// the south in its west third; the court at the crossing, two thirds along; the north arm to the third big store, the tree house before it;
// the food court runs east off the north arm, beside the street.
//
//                                                              == third store ==
//                                                              | tree house, dig |
//                                                                 --|     |--
//                                                          library  |     taco  fry  cups  pie   skis  ||  doors,
//                                                                   |     food court                   ||  mountains
//                                                              fish |     arcade  soda pizza rice ice  ||
//  the big | ~  workshop  way  soap rain small | way letters |         books |   | tops
//  store   | ~  =============================== |            | clocks bears sweets  ----   ----  flowers hats  bread | the big
//  (west)  | ~  maps slippers stones pans  photo             | =================      O       ================       | store (east)
//            quilts                            |    doors    | clay  camp  climb    ----   ----  trains       puzzles|
//                                                                            shoes |   | violins
//                                                                            coats |   | hair
//                                                                                 doors
import { plan, wall, spot, paths } from '../kit/plan.js';
const { PI, atan2, sin, cos } = Math;
/** the halls: half as wide · the court: half as wide, height of its walls, of its ceiling, of the glass over the middle · low: height of a shop */
export const H = { w: 5, c: 10.4, wall: 7.7, ceil: 8.5, top: 10.4, low: 3.4, up: 3.7, side: 7.1 };
const { w, c } = H;
/** the rooms: x0, z0, x1, z1, h */
export const STEP = { x0: -36.4, z0: -10.4, x1: -26.4, z1: 5, h: 6.7 }; // where the street steps to the south
export const WEST = -5.4; // the middle of the street west of the step
export const TREES = { x0: -9.2, z0: -46.2, x1: 9.2, z1: -33.8, h: 7.4 };
export const FORK = { x0: -w, z0: -30.6, x1: w, z1: -16, h: 6.1 }; // where the food court leaves the north arm
export const FOODS = { x0: w, z0: -30.6, x1: 31.4, z1: -16, h: 6.1, h1: 8.1 };
export const PORCH = { x0: 20.2, z0: -7.2, x1: 26.9, z1: 7.2, h: 6.1 }; // tables before the east store
// The east anchor opens onto a fireplace and a pair of leather sofas.
export const LODGE = { half: 2.55, depth: 3.84, sofa: 1.85 };
/** the stream before the west store. It is drawn round its own middle and moved here */
export const STREAM = { x0: -21, z0: -7, x1: -14.5, z1: 7, h: 6.6, w0: -19.3, w1: -16.3, bed: -0.17, water: -0.12 };
export const BROOK = [-43.2, WEST];
const [bx, bz] = BROOK;
export const SHORE = { x0: STREAM.x0 + bx, z0: STREAM.z0 + bz, x1: STREAM.x1 + bx, z1: STREAM.z1 + bz, h: STREAM.h };
/**
 * the halls under their vaults, each drawn from its mouth away: at, rot, how long, where the vault begins (one can stand on the ledge under it)
 * and how much it rises, how high the walls are at its far end and its mouth, tip: how far its ledge reaches out of the mouth
 */
export const ARMS = {
  south: { at: [0, 0, c], rot: 180, l: 8, y: 4.8, r: 1.15, end: 5.95, bands: 4 },
  north: { at: [0, 0, -c], rot: 0, l: 5.6, y: 4.8, r: 1.15, end: FORK.h, bands: 3 },
  trees: { at: [0, 0, FORK.z0], rot: 0, l: FORK.z0 - TREES.z1, y: 4.8, r: 1.15, end: TREES.h, bands: 2, mouth: FORK.h, tip: 0 },
  west: { at: [-c, 0, 0], rot: 90, l: -c - STEP.x1, y: 5.2, r: 1.25, end: STEP.h, bands: 9, windows: 1 },
  far: { at: [STEP.x0, 0, WEST], rot: 90, l: STEP.x0 - SHORE.x1, y: 5.0, r: 1.2, end: SHORE.h, bands: 11, windows: 1, mouth: STEP.h, tip: 0 },
  east: { at: [c, 0, 0], rot: -90, l: PORCH.x0 - c, y: 4.8, r: 1.15, end: PORCH.h, bands: 5 },
}; // prettier-ignore
/** how high the roof of the food court is */
export const roofAt = (x) => FOODS.h + ((FOODS.h1 - FOODS.h) * Math.max(0, x - FOODS.x0)) / (FOODS.x1 - FOODS.x0);
export const POST = { at: 6, foot: 1.7 };
/** a front in the wall z = k that looks south (s 1) or north (-1), and one in x = k that looks east or west. a < b */
const alongX = (a, b, k, s, d) => (s > 0 ? wall([a, k], [b, k], H.low, d) : wall([b, k], [a, k], H.low, d)),
  alongZ = (a, b, k, s, d) => (s > 0 ? wall([k, b], [k, a], H.low, d) : wall([k, a], [k, b], H.low, d)),
  WN = WEST - w, // the two walls of the street in the west
  WS = WEST + w;
export const G = plan({
  // round the court
  books: alongX(-c, -w, -c, 1, 1.5),
  tops: alongX(w, c, -c, 1, 1.8),
  shoes: alongX(-c, -w, c, -1, 1.5),
  violins: alongX(w, c, c, -1, 1),
  candles: alongZ(-c, -w, -c, 1, 1),
  yarn: alongZ(w, c, -c, 1, 1),
  glasses: alongZ(-c, -w, c, -1, 1),
  records: alongZ(w, c, c, -1, 1.5),
  // the halls south and north
  coats: alongZ(10.4, 15.8, -w, 1, 1.5),
  hair: alongZ(10.4, 16.4, w, -1, 1.5),
  fish: alongZ(-16, -10.4, -w, 1, 1.5),
  arcade: alongZ(-16, -10.4, w, -1, 6),
  // the street, from the court to the west
  sweets: alongX(-15.9, -10.4, -w, 1, 4),
  climb: alongX(-15.9, -10.4, w, -1, 1),
  bears: alongX(-21.15, -15.9, -w, 1, 1.5),
  clocks: alongX(-26.4, -21.15, -w, 1, 1.5),
  camp: alongX(-21.15, -15.9, w, -1, 1.5),
  clay: alongX(-26.4, -21.15, w, -1, 1.5),
  // the step
  letters: alongX(-30.4, -26.4, STEP.z0, 1, 1.5),
  kites: alongZ(-10.4, -6.7, STEP.x1, -1, 1.5),
  photo: alongZ(1.2, 5, STEP.x0, 1, 1.5),
  // beyond it
  small: alongX(-41.1, -36.4, WN, 1, 1.5),
  rain: alongX(-45.8, -41.1, WN, 1, 1.5),
  soap: alongX(-50.5, -45.8, WN, 1, 1.5),
  workshop: alongX(-57.7, -53.3, WN, 1, 3.6),
  pans: alongX(-41.7, -36.4, WS, -1, 1.5),
  stones: alongX(-47, -41.7, WS, -1, 1.5),
  slippers: alongX(-52.3, -47, WS, -1, 1.5),
  maps: alongX(-57.7, -52.3, WS, -1, 1.5),
  quilts: alongX(SHORE.x0, SHORE.x1, SHORE.z1, -1, 1.5),
  // the street to the east
  flowers: alongX(13.4, 16.8, -w, 1, 1.5),
  hats: alongX(16.8, 20.2, -w, 1, 1.5),
  trains: alongX(13.4, 20.2, w, -1, 1.5),
  bread: alongX(20.2, 26.9, PORCH.z0, 1, 2.4),
  puzzles: alongX(20.2, 26.9, PORCH.z1, -1, 1.5),
  // north: the library where the food court leaves, the counters, the painted wall behind the tree house
  library: alongZ(-27.5, -19.1, -w, 1, 1),
  dance: alongZ(-44.4, -36.6, TREES.x1, -1, 1),
  mural: alongZ(TREES.z0, TREES.z1, TREES.x0, 1, 1),
  taco: alongX(5.8, 10, FOODS.z0, 1, 2.4),
  fry: alongX(10, 14.2, FOODS.z0, 1, 2.4),
  cups: alongX(14.2, 18.4, FOODS.z0, 1, 2.4),
  pie: alongX(18.4, 22.6, FOODS.z0, 1, 2.4),
  skis: alongX(23.4, 30.8, FOODS.z0, 1, 2.4),
  soda: alongX(11.6, 15.6, FOODS.z1, -1, 2.4),
  pizza: alongX(15.6, 20, FOODS.z1, -1, 2.4),
  rice: alongX(20, 24.2, FOODS.z1, -1, 2.4),
  ice: alongX(24.2, 28.4, FOODS.z1, -1, 2.4),
  // ways out: two small ones to the north, the doors at the step
  way1: alongX(-35.5, -32.9, STEP.z0, 1, 5),
  way2: alongX(-53.2, -50.6, WN, 1, 5),
  side: alongX(-33.6, -29.2, STEP.z1, -1, 6.5),
  // what stands about
  pretzel: { at: [8.5, 0, 6.8], rot: -90, size: [2.7, 2.7, 2.1] }, // from its roof one reaches the beams
  cocoa: { at: [-8.5, 0, -6.6], rot: 90, size: [2.3, 2.3, 1.2] },
  booth: { at: [11.9, 0, -4.35], rot: 0, size: [1.9, 2.15, 1.1] },
  // the wild ends
  tree: { at: [-5.4, 0, -40.4], rot: 0 },
  bones: { at: [5.9, 0, -40.2], rot: 0 },
  log: { at: [6.9, 0, -35.3], rot: 82 },
  ball: { at: [-0.15, 0, -37.5], rot: 0 },
  bridge: { at: [-17.8 + bx, 0, bz], rot: 0 },
  // the three big stores
  store: { at: [SHORE.x0, 0, WEST], rot: 90, size: [SHORE.z1 - SHORE.z0, SHORE.h, 4] },
  store2: { at: [PORCH.x1, 0, 0], rot: -90, size: [PORCH.z1 - PORCH.z0, PORCH.h, 4] },
  store3: { at: [0, 0, TREES.z0], rot: 0, size: [TREES.x1 - TREES.x0, TREES.h, 4] },
  footbridge: { at: [-15.06, 0, 0], rot: 0 },
  board: { at: [-4.4, 0, 11.6], rot: 65 },
  board2: { at: [-26.9, 0, -5.86], rot: -90 },
  hooks: wall([-w, 18.4], [-w, 15.8], H.low, 1),
  sledges: wall([w, 16.4], [w, 18.4], H.low, 1),
  coins: { at: [8.3, 0, FOODS.z1], rot: 180 },
  gate: { at: [0, 0, 18.4], rot: 180, size: [2 * w, 5.95, 1] },
  // carts: one in the middle of the long street, the others by the wall
  nuts: { at: [-21.15, 0, 3.45], rot: 180, size: [2.2, 2.4, 1.2] },
  caps: { at: [-49.4, 0, WEST], rot: 180, size: [2.2, 2.4, 1.2] },
  closed: { at: [11.9, 0, 4.15], rot: 180, size: [2.2, 2.4, 1.2] },
}); // prettier-ignore
export const BOWL_AT = { x: 0, y: 0, z: 0, yaw: PI / 2 };
export const ROOM = { min: [-3.6, 0, -6.4], max: [3.6, 4.5, 6.4] };
/** Sightline under the entry sign, outside the exit trigger */
export const SPAWN = { x: 0.24, y: 0, z: 15.64, yaw: PI - 0.018 };
const look = (x, z, tx = 0, tz = 0) => atan2(tx - x, tz - z);
/** leather armchairs between the posts · benches with green cushions · tubs with a fig tree */
export const CHAIRS = [[-6.5, -3.0], [-6.5, 3.0], [6.5, -3.0], [6.5, 3.0]].map(([x, z]) => ({ x, z, yaw: look(x, z) })); // prettier-ignore
export const BENCHES = [
  [-3.2, -9.6, 0], [3.2, -9.6, 0], // where the north arm leaves the court
  [-4.25, 14.6, PI / 2], [-15.65 + bx, 4.0 + bz, -PI / 2], // by the doors, by the water
  [-24.2, -4.3, 0], [-35.75, -0.6, PI / 2], [7.6, -45.4, 0], // in the west street, at the step, before the third store
].map(([x, z, yaw]) => ({ x, z, yaw })); // prettier-ignore
export const FIGS = [[-9.2, 9.2, 1.0], [-27.4, 3.9, 1.1], [-7.9, -45.0, 1.15], [25.8, -6.1, 0.9]]; // prettier-ignore
/** the machines of the arcade: x, z, yaw */
export const MACHINES = [[10.5, -12.8, -PI / 2], [10.5, -13.75, -PI / 2], [10.5, -14.7, -PI / 2], [6.15, -15.5, 0], [7.05, -15.5, 0], [7.95, -15.5, 0], [8.85, -15.5, 0]]; // prettier-ignore
/** pinches of sugar, from the pretzels to where they lead */
export const SUGAR = [[7.25, 5.9], [6.82, 4.92], [5.59, 4.62], [4.95, 2.14], [5.1, 0.9], [5, -1.4], [4.7, -4.8], [1.9, -6.4], [1.6, -8.6], [1.8, -10.6], [1.5, -12.6], [1.7, -14.5], [1.4, -16.7], [1.9, -18.9], [1.5, -22.6], [1.8, -26.3], [1.5, -28.6], [1.8, -30.8], [1.6, -32.8], [3.9, -34.4], [5, -35.3], [6, -35.4], [7, -35.3], [8, -35.2]]; // prettier-ignore
// Four long tables, one in each bay between the steels, and the garden walk between them. Every lane to a counter stays open.
export const TABLES = [
  [14.7, -21.17], [14.7, -20.23],
  [22.0, -21.17], [22.0, -20.23],
  [14.7, -26.37], [14.7, -25.43],
  [22.0, -26.37], [22.0, -25.43],
  // before the bakery and the puzzles
  [22.2, -4.4], [22.2, 4.4],
]; // prettier-ignore
// One lamp over each long table.
export const PENDANTS = [[14.7, -25.9, '#e84459'], [22.0, -25.9, '#2f9d8f'], [14.7, -20.7, '#f2b03a'], [22.0, -20.7, '#e84459']]; // prettier-ignore
/** what hangs over the counters, so that one finds them from far away */
export const HANGS = [['taco', 7.9, -28.75], ['fries', 12.1, -28.75], ['cup', 16.3, -28.75], ['pie', 20.5, -28.75], ['cup', 13.6, -17.85], ['slice', 17.8, -17.85], ['bowl', 22.1, -17.85], ['cone', 26.3, -17.85]]; // prettier-ignore
export const STEELS = [11.1, 18.35, 25.6];
export const DOORS = {
  leave: { x: 0, y: 0, z: 17.6, yaw: PI, r: 1.3, name: 'Map', go: ['tour', {}] },
  stand: { ...G.facing('tops', 0, 0.7), r: 1.1, name: 'Stand', go: ['tour', { stand: 'orem' }] },
};
const seat = (id, tag, x, z, yaw, h, y) => spot(id, tag, x, z, yaw, { h, y });
export const SEATS = [
  ...CHAIRS.map(({ x, z, yaw }, i) => seat('bowl-' + (i + 1), 'chair', x, z, yaw, 0.42)),
  ...TABLES.flatMap(([x, z], i) => [seat(`food-${i + 1}a`, 'cafe', x - 0.74, z, PI / 2, 0.45), seat(`food-${i + 1}b`, 'cafe', x + 0.74, z, -PI / 2, 0.45)]),
  ...BENCHES.flatMap(({ x, z, yaw }, i) => [-0.4, 0.4].map((t, k) => seat(`bench-${i + 1}${'ab'[k]}`, 'bench', x + t * cos(yaw), z - t * sin(yaw), yaw, 0.45))),
  ...[-1, 1].flatMap((s, i) => [-0.41, 0.41].map((d, k) =>
    G.stand('sofa-' + i + k, 'bench', 'store2', s * LODGE.sofa, -1.62 + d, { turn: -s * PI / 2, h: 0.46 }))),
  seat('ride', 'ride', 8.15, -6.65, -0.9, 1.1),
]; // prettier-ignore
const Q = (id, tag, x, z, yaw, y) => spot(id, tag, x, z, yaw, { y });
export const STANDS = [
  // who keeps a shop
  G.stand('pretzel-seller', 'keeper', 'pretzel', 0, -0.15),
  G.stand('cocoa-seller', 'keeper', 'cocoa', 0.1, -1.05),
  G.stand('fries-front', 'keeper', 'fry', 0.9, 1.1),
  G.stand('nuts-seller', 'keeper', 'nuts', 0.1, -1.05),
  G.stand('caps-seller', 'keeper', 'caps', 0.1, -1.05),
  G.stand('workshop-bench', 'keeper', 'workshop', -0.2, -1.5),
  G.stand('workshop-plank', 'keeper', 'workshop', 0.76, -2.0, { turn: PI / 2 }),
  // round the bowl: the two who battle, and who watches
  Q('bowl-a', 'bowl', -2, 0, PI / 2),
  Q('bowl-b', 'bowl', 2, 0, -PI / 2),
  Q('watch-1', 'watch', -1.45, -2.2, 0.55),
  Q('hero', 'hero', 0, -2.5, 0),
  Q('riplord', 'riplord', 0, 2.45, PI),
  Q('watch-3', 'watch', 1.45, -2.2, -0.55),
  Q('watch-4', 'watch', -1.5, 2.2, PI - 0.55),
  Q('watch-5', 'watch', 1.5, 2.2, PI + 0.55),
  // the rest of the place
  G.stand('pretzel-queue', 'queue', 'pretzel', 0.75, 1.7, { turn: PI }),
  G.stand('cocoa-queue', 'queue', 'cocoa', 0.35, 1.25, { turn: PI }),
  G.stand('tops-look', 'look', 'tops', -1.6, 1.0, { turn: PI }),
  G.stand('books-look', 'look', 'books', 0.9, 1.0, { turn: PI }),
  G.stand('violins-look', 'look', 'violins', 1.2, 1.0, { turn: PI }),
  Q('warm-up', 'practise', 1.5, -8.7, 0),
  Q('slide-foot', 'practise', 0, -34.2, PI + 0.5),
  Q('ball-look', 'look', -0.1, -36.35, PI),
  Q('bones-look', 'look', 1.2, -41.1, PI / 2),
  Q('ride-look', 'look', 7.15, -7.15, 1.0),
  Q('west-a', 'idle', -12.3, 1.1, 0.4),
  Q('west-b', 'idle', -15, -0.9, -1.4),
  G.stand('sweets-look', 'look', 'sweets', 0.7, 0.9, { turn: PI }),
  Q('bridge-look', 'look', -17.7 + bx, -0.75 + bz, PI, 0.32),
  Q('scope', 'look', 30, -19.8, PI / 2),
  Q('climb-look', 'look', -11.6, 2.3, 0),
  Q('stream-look', 'look', -15.2 + bx, -2.9 + bz, -PI / 2 - 0.4),
  Q('window-row', 'idle', 20, -29.1, 0),
  Q('coins-look', 'look', 8.3, -17.75, 0),
  Q('doors-idle', 'idle', 1.6, 14, PI),
  G.stand('bears-look', 'look', 'bears', -1.97, 1.05, { turn: PI }),
  G.stand('camp-look', 'look', 'camp', -0.8, 1.05, { turn: PI }),
  G.stand('kites-look', 'look', 'kites', 0.2, 1.1, { turn: PI }),
  G.stand('photo-look', 'look', 'photo', 0.15, 1.1, { turn: PI }),
  G.stand('board-look', 'look', 'board2', 0.2, 1.2, { turn: PI }),
  G.stand('caps-queue', 'queue', 'caps', 0.4, 1.25, { turn: PI }),
  G.stand('stones-look', 'look', 'stones', 0.5, 1.05, { turn: PI }),
  G.stand('maps-look', 'look', 'maps', -0.4, 1.05, { turn: PI }),
  G.stand('trains-look', 'look', 'trains', 0.8, 1.05, { turn: PI }),
  G.stand('bread-front', 'queue', 'bread', 0.4, 1.0, { turn: PI }),
  G.stand('library-look', 'look', 'library', -0.6, 1.1, { turn: PI }),
  G.stand('skis-look', 'look', 'skis', -1.0, 1.1, { turn: PI }),
]; // prettier-ignore
export const STAND = { ...G.facing('tops', 0, 1.4, { turn: PI }) };
/** the log at whose end the sugar stops, seen from the side of the hall · the hero comes from round the corner, by the tree · the last one at home */
export const HIDE = { x: 5.15, y: 0.75, z: -35.52, r: 1.5, words: 'Look into the log' };
export const HERO_AT = { x: -6.8, y: 0, z: -34.4, yaw: PI / 2 };
export const RIPLORD_AT = { ...G.facing('workshop', -0.2, -1.5) };
/** ways: named places, and chains of them */
const P = {
  door: [0, 15.8], in: [0, 12.6], court: [0, 8.9],
  s: [0, 4.8], se: [3.3, 3.7], e: [4.2, 0], ne: [3.3, -3.7], n: [0, -4.8], nw: [-3.3, -3.7], w: [-4.2, 0], sw: [-3.3, 3.7], // round the bowl
  nn: [0, -8.2], pre: [7, 8.85], pre2: [7, 7.7], sho: [-5.8, 8.7], co: [-5.8, -9], co2: [-7.25, -7], top: [5.8, -8.8],
  back: [9.92, 8.8], back2: [9.92, 7.25], cob: [-9.3, -8.8], cob2: [-9.75, -6.6],
  // the street to the west: north and south of the carts
  w1: [-8.4, 0], w2: [-11.1, 0], w3: [-13.8, 0], w4n: [-16.4, -1.75], w5n: [-21, -1.75], w6n: [-25.6, -1.75], w4s: [-16.4, 1.75], w5s: [-21, 1.75], w6s: [-25.6, 1.75],
  st: [-31.4, -0.8], sts: [-31.4, 3.8], std: [-31.4, 8.8], stn: [-34.4, -4.4], stb: [-30.8, -5.6], stp: [-34.7, -8.8], ste: [-28, -6.3],
  v1n: [-37.4, -7], v2n: [-42.8, -7], v3n: [-47.2, -7], v4n: [-51.8, -7], v5n: [-56.2, -7],
  v1s: [-37.4, -3.5], v2s: [-42.8, -3.5], v3s: [-47.2, -3.5], v4s: [-51.8, -3.5], v5s: [-56.2, -3.5],
  v6: [-14.9 + bx, bz], br: [-17.8 + bx, bz, 0.32], big: [-20.45 + bx, bz], brn: [-15.0 + bx, -4.6 + bz], brs: [-14.93 + bx, 5.7 + bz],
  work: [-55.4, -9.7], bench: [-55.7, -11.6],
  // east
  e1: [8.4, 0], e2: [11.9, 0], e3n: [14.7, -1.65], e4n: [18.8, -1.45], e3s: [14.7, 1.62], e4s: [18.8, 1.62], e5: [20.8, 0], e6: [23.6, 0], e7: [25.8, 0], e8: [23.4, -6.15], e9: [20.7, -5.85], hearth: [PORCH.x1 + 1.9, 0],
  // north
  n1: [0, -11], n2: [0, -14], n3: [0, -17.4], n4: [0, -23.3], n5: [0, -28.8], n6: [0, -32.2], n7: [1, -34.1],
  lib: [-2.3, -25.8], ball: [1.6, -35.8], dig: [1.05, -37.6], dig2: [1, -40.2], dig3: [0.3, -43.2], shop3: [0, -45.2], sl: [-2.2, -33.5], slb: [-4.6, -34.5], sl2: [-7.8, -35.8], sl3: [-8.35, -38.1],
  // the food court: a lane before each row of counters
  f1: [6, -27.8], f2: [11.1, -29.1], f3: [16.4, -29.1], f4: [20, -29.1], f5: [25.6, -29.1], f6: [29.8, -28.6],
  g1: [6.3, -18.8], g2: [11.1, -17.7], g3: [18.3, -17.7], g4: [25.6, -17.7], g5: [29.8, -19], g6: [30, -23.3], g0: [8.3, -17.75],
}, // prettier-ignore
  names = Object.keys(P),
  chains = [
    'door in court s se e ne n nw w sw s', 'n nn n1 n2 n3 n4 n5 n6 n7 ball dig dig2 dig3 shop3', 'n6 sl slb sl2 sl3', 'n4 lib',
    'court pre pre2', 'pre back back2', 'court sho', 'nn co co2', 'co cob cob2', 'nn top',
    'w w1 w2 w3 w4n w5n w6n st', 'w3 w4s w5s w6s st', 'w4n w4s', 'st sts std', 'st stn stp v1n v2n v3n v4n v5n v6 br big', 'st stb ste', 'stn stb', 'stn v1s v2s v3s v4s v5s v6',
    'v1n v1s', 'v6 brn', 'v6 brs', 'v5n work bench',
    'e e1 e2 e3n e4n e5 e6 e7 hearth', 'e2 e3s e4s e5', 'e5 e9 e8',
    'n5 f1 f2 f3 f4 f5 f6 g6 g5 g4 g3 g2 g0 g1 n3',
  ]; // prettier-ignore
export const PATHS = paths(
  Object.values(P),
  chains.flatMap((q) => q.split(' ').map((n) => names.indexOf(n)).flatMap((n, i, L) => (i ? [[L[i - 1], n]] : []))),
); // prettier-ignore
const e = 0.06,
  { x0: tx0, z0: tz0, x1: tx1, z1: tz1 } = TREES;
export const EDGE = [
  // from the doors round by the west
  [-w + e, 18.4 - e], [-w + e, c - e], [-c + e, c - e], [-c + e, w - e],
  [-29.2 - e, w - e], [-29.2 - e, 11.5 - e], [-33.6 + e, 11.5 - e], [-33.6 + e, w - e], [STEP.x0 + e, w - e], [STEP.x0 + e, WS - e],
  [SHORE.x1, WS - e], [SHORE.x1, SHORE.z1 - e], [SHORE.x0 + e, SHORE.z1 - e], [SHORE.x0 + e, SHORE.z0 + e], [SHORE.x1 - e, SHORE.z0 + e], [SHORE.x1 - e, WN + e],
  [-57.1 + e, WN + e], [-57.1 + e, WN - 3.6], [-53.7 - e, WN - 3.6], [-53.7 - e, WN + e], [-53.2 + e, WN + e], [-53.2 + e, WN - 5 + e], [-50.6 - e, WN - 5 + e], [-50.6 - e, WN + e],
  [-35.5 + e, WN + e], [-35.5 + e, WN - 5 + e], [-32.9 - e, WN - 5 + e], [-32.9 - e, WN + e], [STEP.x1 - e, WN + e], [STEP.x1 - e, -w + e],
  [-15.9, -w + e], [-15.9, -8.95], [-11.6, -8.95], [-11.6, -w + e], [-c + e, -w + e], [-c + e, -c + e], [-w + e, -c + e],
  // north, and round the food court
  [-w + e, tz1], [tx0 + e, tz1 - e], [tx0 + e, tz0 + e], [tx1 - e, tz0 + e], [tx1 - e, tz1 - e], [w - e, tz1], [w - e, FOODS.z0 + e], [FOODS.x1 - e, FOODS.z0 + e], [FOODS.x1 - e, FOODS.z1 - e], [w - e, FOODS.z1 - e],
  [w - e, -15.9], [10.95, -15.9], [10.95, -c + e], [c - e, -c + e], [c - e, -w + e],
  // east
  [PORCH.x0, -w + e], [PORCH.x0, PORCH.z0 + e], [PORCH.x1 - e, PORCH.z0 + e],
  [PORCH.x1 - e, -LODGE.half + e], [PORCH.x1 + LODGE.depth - 0.4, -LODGE.half + e],
  [PORCH.x1 + LODGE.depth - 0.4, LODGE.half - e], [PORCH.x1 - e, LODGE.half - e],
  [PORCH.x1 - e, PORCH.z1 - e], [PORCH.x0, PORCH.z1 - e], [PORCH.x0, w - e], [c - e, w - e], [c - e, c - e], [w - e, c - e], [w - e, 18.4 - e],
]; // prettier-ignore
export const BOX = { min: [-65.2, -0.4, -47.2], max: [32.4, 10, 18.8] };

/** the little that stands about on the floor or hangs on a wall, by the part of the mall it is in. D: doorstep.js, T: things.js */
export const about = (D, T) => {
  const WINE = ['#7a2a3f', '#e0a05a', '#2f6f78'],
    BLUE = ['#2f3f78', '#e8b060', '#a83a4a'],
    FERN = ['#3f7a58', '#5f9a5c', '#2f6250'],
    grass = (put, L) => { for (const [x, z, k] of L) put(x, z, x, (q) => T.blades(q, -0.02, 11, k, FERN, T.dice(x * 9 + z), 0.05)); }, // prettier-ignore
    part = (f) => (out) => f(out, (x, z, yaw, g) => out.in(x, 0, z, yaw, g));
  return {
    court: part((out, put) => {
      for (const s of [-1, 1]) D.rug(out, s * 6.75, 0, 0, 2.3, 7.4, s < 0 ? WINE : BLUE);
      // Marcos is minding six purchases, all beside his seat on the rug.
      for (const [i, colour] of ['#ffc24a', '#356aa9', '#e8765a', '#258073', '#ef817d', '#754c94'].entries())
        D.bag(out, 6.1 + (i % 3) * 0.37, -3.85 - Math.floor(i / 3) * 0.26, 0.1 * (i - 2), colour, 0.77 + (i % 3) * 0.11);
      put(7.95, -6.5, -0.9, D.cougar);
    }),
    step: part((out, put) => {
      D.rug(out, -35.5, -0.6, 0, 1.5, 2.6, WINE);
      put(-36.38, -0.6, PI / 2, (q) => D.quilt(q, 0, 2.2, 1.2, 0, ['#7a2a48', '#ffe0c8', '#2f5f9f', '#e8765a', '#ffc24a'])); // prettier-ignore
    }),
    brook: part((out) => {
      // along the stream, in its own numbers
      out.in(bx, 0, bz, 0, (o) => grass((x, z, yaw, g) => o.in(x, 0, z, yaw, g), [[-19.62, -5.0, 0.5], [-15.98, -4.9, 0.46], [-19.6, 4.9, 0.5], [-15.98, 6.3, 0.44]])); // prettier-ignore
    }),
    trees: part((out, put) => {
      // nineteen lost mittens on their line, none a pair
      put(-5, -32.2, PI / 2, D.mittens);
      // Pendants attach to the plaster bands between the skylights.
      for (const [x, y, z, k] of [[2.2, 5.0, -38.4, 1.1], [6.9, 4.74, -41.17, 1.16], [-7.6, 4.96, -36.65, 0.85], [-0.6, 4.61, -41.01, 1.1]]) put(x, z, x, (q) => D.acorn(q, y, k, TREES.h)); // prettier-ignore
      D.leaves(out, -5.4, -40.4, 3.4, 22);
      grass(put, [[5.4, -34.7, 0.36], [8.25, -34.55, 0.42], [-3.7, -41.9, 0.4], [-7.3, -42.1, 0.46]]);
      put(-7.4, -33.82, PI, D.pictures);
      // a string of flags over the dig, from the wall to the tree
      out.in(9.1, 0, -36.6, atan2(4.0, -12.1), (q) => D.flags(q, 0, Math.hypot(12.1, 4.0), 3.7, 0, ['#e8443f', '#fff1d6', '#2f8f88', '#ffc24a', '#e8447a'], 0.3)); // prettier-ignore
    }),
  };
}; // prettier-ignore
