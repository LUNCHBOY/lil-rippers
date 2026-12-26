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
export const H = { w: 3.6, c: 9, wall: 7.7, ceil: 8.5, top: 10.4, low: 3.4, up: 3.7, side: 7.1 };
const { w, c } = H;
/** the rooms: x0, z0, x1, z1, h */
export const STEP = { x0: -32.2, z0: -9, x1: -25, z1: 3.6, h: 6.7 }; // where the street steps to the south
export const WEST = -5.4; // the middle of the street west of the step
export const TREES = { x0: -7.8, z0: -42, x1: 7.8, z1: -29.6, h: 7.4 };
export const FORK = { x0: -w, z0: -26.4, x1: w, z1: -14.6, h: 6.1 }; // where the food court leaves the north arm
export const FOODS = { x0: w, z0: -26.4, x1: 30, z1: -14.6, h: 6.1, h1: 8.1 };
export const PORCH = { x0: 18.8, z0: -5.8, x1: 25.5, z1: 5.8, h: 6.1 }; // tables before the east store
/** the stream before the west store. It is drawn round its own middle and moved here */
export const STREAM = { x0: -21, z0: -5.6, x1: -14.5, z1: 5.6, h: 6.6, w0: -19.3, w1: -16.3, bed: -0.17, water: -0.12 };
export const BROOK = [-39, WEST];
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
export const POST = { at: 4.6, foot: 1.7 };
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
  coats: alongZ(9, 14.4, -w, 1, 1.5),
  hair: alongZ(9, 15, w, -1, 1.5),
  fish: alongZ(-14.6, -9, -w, 1, 1.5),
  arcade: alongZ(-14.6, -9, w, -1, 6),
  // the street, from the court to the west
  sweets: alongX(-14.5, -9, -w, 1, 4),
  climb: alongX(-14.5, -9, w, -1, 1),
  bears: alongX(-19.75, -14.5, -w, 1, 1.5),
  clocks: alongX(-25, -19.75, -w, 1, 1.5),
  camp: alongX(-19.75, -14.5, w, -1, 1.5),
  clay: alongX(-25, -19.75, w, -1, 1.5),
  // the step
  letters: alongX(-29, -25, STEP.z0, 1, 1.5),
  kites: alongZ(-9, -5.3, STEP.x1, -1, 1.5),
  photo: alongZ(-0.2, 3.6, STEP.x0, 1, 1.5),
  // beyond it
  small: alongX(-36.9, -32.2, WN, 1, 1.5),
  rain: alongX(-41.6, -36.9, WN, 1, 1.5),
  soap: alongX(-46.3, -41.6, WN, 1, 1.5),
  workshop: alongX(-53.5, -49.1, WN, 1, 3.6),
  pans: alongX(-37.5, -32.2, WS, -1, 1.5),
  stones: alongX(-42.8, -37.5, WS, -1, 1.5),
  slippers: alongX(-48.1, -42.8, WS, -1, 1.5),
  maps: alongX(-53.5, -48.1, WS, -1, 1.5),
  quilts: alongX(SHORE.x0, SHORE.x1, SHORE.z1, -1, 1.5),
  // the street to the east
  flowers: alongX(12, 15.4, -w, 1, 1.5),
  hats: alongX(15.4, 18.8, -w, 1, 1.5),
  trains: alongX(12, 18.8, w, -1, 1.5),
  bread: alongX(18.8, 25.5, PORCH.z0, 1, 2.4),
  puzzles: alongX(18.8, 25.5, PORCH.z1, -1, 1.5),
  // north: the library where the food court leaves, the counters, the painted wall behind the tree house
  library: alongZ(-25.6, -17.2, -w, 1, 1),
  dance: alongZ(-40.2, -32.4, TREES.x1, -1, 1),
  mural: alongZ(TREES.z0, TREES.z1, TREES.x0, 1, 1),
  taco: alongX(4.4, 8.6, FOODS.z0, 1, 2.4),
  fry: alongX(8.6, 12.8, FOODS.z0, 1, 2.4),
  cups: alongX(12.8, 17, FOODS.z0, 1, 2.4),
  pie: alongX(17, 21.2, FOODS.z0, 1, 2.4),
  skis: alongX(22, 29.4, FOODS.z0, 1, 2.4),
  soda: alongX(10.2, 14.2, FOODS.z1, -1, 2.4),
  pizza: alongX(14.2, 18.6, FOODS.z1, -1, 2.4),
  rice: alongX(18.6, 22.8, FOODS.z1, -1, 2.4),
  ice: alongX(22.8, 27, FOODS.z1, -1, 2.4),
  // ways out: two small ones to the north, the doors at the step
  way1: alongX(-31.8, -29.2, STEP.z0, 1, 5),
  way2: alongX(-49, -46.4, WN, 1, 5),
  side: alongX(-30.8, -26.4, STEP.z1, -1, 6.5),
  // what stands about
  pretzel: { at: [7.1, 0, 5.4], rot: -90, size: [2.7, 2.4, 2.1] },
  cocoa: { at: [-7.1, 0, -5.2], rot: 90, size: [2.3, 2.3, 1.2] },
  booth: { at: [10.5, 0, -2.95], rot: 0, size: [1.9, 2.15, 1.1] },
  // the wild ends
  tree: { at: [-4.0, 0, -36.2], rot: 0 },
  bones: { at: [4.5, 0, -36.0], rot: 0 },
  log: { at: [5.5, 0, -31.1], rot: 82 },
  ball: { at: [-0.15, 0, -33.3], rot: 0 },
  bridge: { at: [-17.8 + bx, 0, bz], rot: 0 },
  // the three big stores
  store: { at: [SHORE.x0, 0, WEST], rot: 90, size: [11.2, SHORE.h, 4] },
  store2: { at: [PORCH.x1, 0, 0], rot: -90, size: [11.6, PORCH.h, 4] },
  store3: { at: [0, 0, TREES.z0], rot: 0, size: [15.6, TREES.h, 4] },
  footbridge: { at: [-13.66, 0, 0], rot: 0 },
  board: { at: [-2.75, 0, 8.3], rot: 25 },
  board2: { at: [-28.6, 0, -5.9], rot: 0 },
  hooks: wall([-w, 17], [-w, 14.4], H.low, 1),
  sledges: wall([w, 15], [w, 17], H.low, 1),
  coins: { at: [6.9, 0, FOODS.z1], rot: 180 },
  gate: { at: [0, 0, 17], rot: 180, size: [7.2, 5.95, 1] },
  // carts in the middle of the halls
  nuts: { at: [-17.6, 0, 0], rot: 0, size: [2.2, 2.4, 1.2] },
  caps: { at: [-36.2, 0, WEST], rot: 0, size: [2.2, 2.4, 1.2] },
  days: { at: [-45.2, 0, WEST], rot: 180, size: [2.2, 2.4, 1.2] },
  closed: { at: [15.4, 0, 0], rot: 0, size: [2.2, 2.4, 1.2] },
}); // prettier-ignore
export const BOWL_AT = { x: 0, y: 0, z: 0, yaw: PI / 2 };
export const ROOM = { min: [-3.6, 0, -6.4], max: [3.6, 4.5, 6.4] };
/** a little to the right, so that nobody stands before the bowl */
export const SPAWN = { x: 1.1, y: 0, z: 11.4, yaw: PI - 0.16 };
const look = (x, z, tx = 0, tz = 0) => atan2(tx - x, tz - z);
/** leather armchairs between the posts, in pairs · benches with green cushions · tubs with a fig tree · low ones */
export const CHAIRS = [[-5.0, -1.05], [-5.0, 1.05], [5.0, -1.05], [5.0, 1.05]].map(([x, z]) => ({ x, z, yaw: look(x, z) })); // prettier-ignore
export const BENCHES = [
  [-2.9, -5.3, 0], [2.9, -5.3, 0], [-2.7, 11.2, PI / 2], [-11.7, 2.5, PI], [-15.65 + bx, 2.6 + bz, -PI / 2], // as before: 1 to 5
  [-22.4, -0.36, PI], [-22.4, 0.36, 0], // back to back in the middle of the street
  [-40.6, WEST - 0.36, PI], [-40.6, WEST + 0.36, 0], [-31.55, -4.6, PI / 2], // 8 to 10
  [-2.95, -27.9, PI / 2], [6.0, -41.3, 0], // 11, 12 the north arm, before the third store
].map(([x, z, yaw]) => ({ x, z, yaw })); // prettier-ignore
export const FIGS = [
  [-7.9, 7.8, 1.2], [7.9, -7.9, 1.2], [-8.0, 3.4, 1.0], [-13.5, -2.75, 0.9], [-2.85, -13.7, 0.85], [-2.9, 13.35, 0.9],
  [-24.1, 0, 1.0], [-20.7, 0, 0.9], [-42.3, WEST, 1.0], [-38.9, WEST, 0.9], [-25.9, 2.7, 1.1], [-31.3, 0, 1.0], [2.7, -28.1, 0.95], [-6.4, -41.2, 1.15], [19.7, 4.9, 1.0], [24.6, -4.9, 1.1],
]; // prettier-ignore
export const TUBS = [[-3.45, 5.5], [3.45, 5.5], [-4.6, 6.1], [6.1, 3.2], [-6.3, -2.9], [2.75, 9.9], [4.5, -15.5], [11.6, -2.9], [-48.3, -2.6], [-33.0, -8.3 + 5.8], [5.0, -20.5], [28.9, -15.6], [-46.8 + 2.6, -8.2]]; // prettier-ignore
/** the machines of the arcade: x, z, yaw */
export const MACHINES = [[9.1, -11.4, -PI / 2], [9.1, -12.35, -PI / 2], [9.1, -13.3, -PI / 2], [4.75, -14.1, 0], [5.65, -14.1, 0], [6.55, -14.1, 0], [7.45, -14.1, 0]]; // prettier-ignore
/** posts with lamps · pinches of sugar, from the pretzels to where they lead */
export const LAMPS = [[-9.7, -2.95], [2.75, -11.2], [2.75, 14.2], [-15.6, 0], [-26.2, -7.6], [-33.9, WEST], [-47.7, WEST], [12.6, 0.4], [-2.9, -15.6], [18.3, -2.6]]; // prettier-ignore
export const SUGAR = [[5.85, 4.5], [5.5, 3.1], [4.5, 2.4], [3.7, 0.9], [3.6, -1.4], [3.3, -3.4], [1.9, -5.0], [1.6, -7.2], [1.8, -9.2], [1.5, -11.2], [1.7, -13.1], [1.4, -15.3], [1.9, -17.5], [1.5, -19.8], [1.8, -22.1], [1.5, -24.4], [1.8, -26.6], [1.6, -28.6], [2.5, -30.2], [3.6, -31.1], [4.6, -31.2], [5.6, -31.1], [6.6, -31.0]]; // prettier-ignore
/** tables, two pushed together or one alone: x, z, and whether somebody has pulled up a third chair, on which side */
export const TABLES = [
  [7.4, -23.0], [7.4, -18.9, 1], [7.4, -17.96], [12.0, -23.0], [12.0, -22.06, 1], [12.0, -18.5], [14.4, -19.4, 1], [14.4, -21.6],
  [19.3, -23.0, 1], [19.3, -19.0], [19.3, -18.06, 1], [21.8, -21.4], [21.8, -17.6], [26.5, -23.0], [26.5, -22.06, 1], [26.5, -18.4],
  [20.8, -3.4], [23.1, -3.4, 1], [21.2, 3.0], [23.5, 3.0],
]; // prettier-ignore
/** lamps of enamel over them */
export const PENDANTS = [[7.4, -18.4, '#e8447a'], [12.0, -22.5, '#2f9d8f'], [14.4, -20.4, '#f2b03a'], [19.3, -18.5, '#e8447a'], [21.8, -21.4, '#2f9d8f'], [26.5, -22.5, '#f2b03a']]; // prettier-ignore
/** what hangs over the counters, so that one finds them from far away */
export const HANGS = [['taco', 6.5, -24.55], ['fries', 10.7, -24.55], ['cup', 14.9, -24.55], ['pie', 19.1, -24.55], ['cup', 12.2, -16.45], ['slice', 16.4, -16.45], ['bowl', 20.7, -16.45], ['cone', 24.9, -16.45]]; // prettier-ignore
export const STEELS = [9.7, 16.9, 24.2];
export const DOORS = {
  leave: { x: 0, y: 0, z: 16.2, yaw: PI, r: 1.3, name: 'Map', go: ['tour', {}] },
  stand: { ...G.facing('tops', 0, 0.7), r: 1.1, name: 'Stand', go: ['tour', { stand: 'orem' }] },
};
const seat = (id, tag, x, z, yaw, h, y) => spot(id, tag, x, z, yaw, { h, y });
export const SEATS = [
  ...CHAIRS.map(({ x, z, yaw }, i) => seat('bowl-' + (i + 1), 'chair', x, z, yaw, 0.42)),
  ...TABLES.flatMap(([x, z], i) => [seat(`food-${i + 1}a`, 'cafe', x - 0.72, z, PI / 2, 0.45), seat(`food-${i + 1}b`, 'cafe', x + 0.72, z, -PI / 2, 0.45)]),
  ...BENCHES.flatMap(({ x, z, yaw }, i) => [-0.4, 0.4].map((t, k) => seat(`bench-${i + 1}${'ab'[k]}`, 'bench', x + t * cos(yaw), z - t * sin(yaw), yaw, 0.45))),
  seat('ride', 'ride', 6.75, -5.25, -0.9, 1.1),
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
  Q('warm-up', 'practise', 1.5, -7.3, 0),
  Q('slide-foot', 'practise', 0.0, -30.0, PI + 0.5),
  Q('ball-look', 'look', -0.1, -32.15, PI),
  Q('bones-look', 'look', 1.2, -36.9, PI / 2),
  Q('ride-look', 'look', 5.75, -5.75, 1.0),
  Q('west-a', 'idle', -10.9, 1.1, 0.4),
  Q('west-b', 'idle', -13.6, -0.9, -1.4),
  G.stand('sweets-look', 'look', 'sweets', 0.7, 0.9, { turn: PI }),
  Q('bridge-look', 'look', -17.7 + bx, -0.75 + bz, PI, 0.32),
  Q('scope', 'look', 28.6, -18.4, PI / 2),
  Q('climb-look', 'look', -10.2, 2.3, 0),
  Q('stream-look', 'look', -15.2 + bx, -2.9 + bz, -PI / 2 - 0.4),
  Q('window-row', 'idle', 18.6, -24.9, 0),
  Q('coins-look', 'look', 6.9, -16.35, 0),
  Q('doors-idle', 'idle', 1.6, 12.6, PI),
  G.stand('bears-look', 'look', 'bears', -1.97, 1.05, { turn: PI }),
  G.stand('camp-look', 'look', 'camp', -0.8, 1.05, { turn: PI }),
  G.stand('kites-look', 'look', 'kites', 0.2, 1.1, { turn: PI }),
  G.stand('photo-look', 'look', 'photo', -0.3, 1.1, { turn: PI }),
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
export const HIDE = { x: 3.75, y: 0.75, z: -31.32, r: 1.5, words: 'Look into the log' };
export const HERO_AT = { x: -5.4, y: 0, z: -30.2, yaw: PI / 2 };
export const RIPLORD_AT = { ...G.facing('workshop', -0.2, -1.5) };
/** ways: named places, and chains of them */
const P = {
  door: [0, 14.4], in: [0, 11.2], court: [0, 7.5],
  s: [0, 4.2], se: [2.7, 3.1], e: [3.4, 0], ne: [2.7, -3.1], n: [0, -4.0], nw: [-2.7, -3.1], w: [-3.4, 0], sw: [-2.7, 3.1], // round the bowl
  nn: [0, -6.8], pre: [5.6, 7.45], pre2: [5.6, 6.3], sho: [-4.4, 7.3], co: [-4.4, -7.6], co2: [-5.85, -5.6], top: [4.4, -7.4],
  back: [8.52, 7.4], back2: [8.52, 5.85], cob: [-7.9, -7.4], cob2: [-8.35, -5.2],
  // the street to the west: north and south of the carts
  w1: [-7.0, 0], w2: [-9.7, 0], w3: [-12.4, 0], w4n: [-15.0, -1.75], w5n: [-19.6, -1.75], w6n: [-24.2, -1.75], w4s: [-15.0, 1.75], w5s: [-19.6, 1.75], w6s: [-24.2, 1.75],
  st: [-28.6, -0.8], sts: [-28.6, 2.4], std: [-28.6, 7.4], stn: [-30.2, -3.0], stb: [-28.0, -4.2], stp: [-30.5, -7.4], ste: [-26.6, -4.9],
  v1n: [-33.2, -7.0], v2n: [-38.6, -7.0], v3n: [-43.0, -7.0], v4n: [-47.6, -7.0], v5n: [-52.0, -7.0],
  v1s: [-33.2, -3.5], v2s: [-38.6, -3.5], v3s: [-43.0, -3.5], v4s: [-47.6, -3.5], v5s: [-52.0, -3.5],
  v6: [-14.9 + bx, bz], br: [-17.8 + bx, bz, 0.32], big: [-20.45 + bx, bz], brn: [-15.0 + bx, -3.2 + bz], brs: [-14.93 + bx, 4.3 + bz],
  work: [-51.2, -8.3], bench: [-51.5, -10.2],
  // east
  e1: [7.0, 0], e2: [10.5, 0], e3n: [13.3, -1.65], e4n: [17.4, -1.45], e3s: [13.3, 1.62], e4s: [17.4, 1.62], e5: [19.4, 0], e6: [22.2, 0], e7: [24.4, 0], e8: [22.0, -4.75], e9: [19.3, -4.45],
  // north
  n1: [0, -9.6], n2: [0, -12.6], n3: [0, -16.0], n4: [0, -20.5], n5: [0, -24.6], n6: [0, -28.0], n7: [1.0, -29.9],
  lib: [-2.3, -21.6], ball: [1.6, -31.6], dig: [1.05, -33.4], dig2: [1.0, -36.0], dig3: [0.3, -39.0], shop3: [0, -41.0], sl: [-2.2, -29.3], slb: [-3.2, -30.3], sl2: [-6.4, -31.6], sl3: [-6.95, -33.9],
  // the food court: a lane before each row of counters
  f1: [4.6, -23.6], f2: [9.7, -24.9], f3: [15.0, -24.9], f4: [18.6, -24.9], f5: [24.2, -24.9], f6: [28.4, -24.4],
  g1: [4.9, -17.4], g2: [9.7, -16.3], g3: [16.9, -16.3], g4: [24.2, -16.3], g5: [28.4, -17.6], g6: [28.6, -20.5], g0: [6.9, -16.35],
}, // prettier-ignore
  names = Object.keys(P),
  chains = [
    'door in court s se e ne n nw w sw s', 'n nn n1 n2 n3 n4 n5 n6 n7 ball dig dig2 dig3 shop3', 'n6 sl slb sl2 sl3', 'n4 lib',
    'court pre pre2', 'pre back back2', 'court sho', 'nn co co2', 'co cob cob2', 'nn top',
    'w w1 w2 w3 w4n w5n w6n st', 'w3 w4s w5s w6s st', 'w4n w4s', 'st sts std', 'st stn stp v1n v2n v3n v4n v5n v6 br big', 'st stb ste', 'stn stb', 'stn v1s v2s v3s v4s v5s v6',
    'v1n v1s', 'v6 brn', 'v6 brs', 'v5n work bench',
    'e e1 e2 e3n e4n e5 e6 e7', 'e2 e3s e4s e5', 'e5 e9 e8',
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
  [-w + e, 17 - e], [-w + e, c - e], [-c + e, c - e], [-c + e, w - e],
  [-26.4 - e, w - e], [-26.4 - e, 10.1 - e], [-30.8 + e, 10.1 - e], [-30.8 + e, w - e], [STEP.x0 + e, w - e], [STEP.x0 + e, WS - e],
  [SHORE.x1, WS - e], [SHORE.x1, SHORE.z1 - e], [SHORE.x0 + e, SHORE.z1 - e], [SHORE.x0 + e, SHORE.z0 + e], [SHORE.x1 - e, SHORE.z0 + e], [SHORE.x1 - e, WN + e],
  [-52.9 + e, WN + e], [-52.9 + e, WN - 3.6], [-49.5 - e, WN - 3.6], [-49.5 - e, WN + e], [-49 + e, WN + e], [-49 + e, WN - 5 + e], [-46.4 - e, WN - 5 + e], [-46.4 - e, WN + e],
  [-31.8 + e, WN + e], [-31.8 + e, WN - 5 + e], [-29.2 - e, WN - 5 + e], [-29.2 - e, WN + e], [STEP.x1 - e, WN + e], [STEP.x1 - e, -w + e],
  [-14.5, -w + e], [-14.5, -7.55], [-10.2, -7.55], [-10.2, -w + e], [-c + e, -w + e], [-c + e, -c + e], [-w + e, -c + e],
  // north, and round the food court
  [-w + e, tz1], [tx0 + e, tz1 - e], [tx0 + e, tz0 + e], [tx1 - e, tz0 + e], [tx1 - e, tz1 - e], [w - e, tz1], [w - e, FOODS.z0 + e], [FOODS.x1 - e, FOODS.z0 + e], [FOODS.x1 - e, FOODS.z1 - e], [w - e, FOODS.z1 - e],
  [w - e, -14.5], [9.55, -14.5], [9.55, -c + e], [c - e, -c + e], [c - e, -w + e],
  // east
  [PORCH.x0, -w + e], [PORCH.x0, PORCH.z0 + e], [PORCH.x1 - e, PORCH.z0 + e], [PORCH.x1 - e, PORCH.z1 - e], [PORCH.x0, PORCH.z1 - e], [PORCH.x0, w - e], [c - e, w - e], [c - e, c - e], [w - e, c - e], [w - e, 17 - e],
]; // prettier-ignore
export const BOX = { min: [-61, -0.4, -43], max: [31, 10, 17.4] };

/** what stands about on the floor, by the part of the mall it is in. D: doorstep.js, T: things.js */
export const about = (D, T) => {
  const WINE = ['#7a2a3f', '#e0a05a', '#2f6f78'],
    BLUE = ['#2f3f78', '#e8b060', '#a83a4a'],
    FERN = ['#3f7a58', '#5f9a5c', '#2f6250'],
    grass = (put, L) => { for (const [x, z, k] of L) put(x, z, x, (q) => T.blades(q, -0.02, 11, k, FERN, T.dice(x * 9 + z), 0.05)); }, // prettier-ignore
    part = (f) => (out) => f(out, (x, z, yaw, g) => out.in(x, 0, z, yaw, g));
  return {
    court: part((out, put) => {
      // the armchairs: a carpet and a lamp to each pair
      for (const s of [-1, 1]) D.rug(out, s * 5.15, 0, 0, 2.0, 4.8, s < 0 ? WINE : BLUE), put(s * 5.3, s * 1.98, s * 0.8, D.sidetable);
      D.bag(out, -5.2, 1.95, 0.6, '#e8765a', 1), D.bag(out, 5.0, -1.95, -2.2, '#ffc24a', 0.85), D.bag(out, 5.4, -2.0, -1.8, '#2f8f73', 0.75);
      // the corners of the court
      put(-8.35, 5.4, PI / 2, D.gumballs), put(6.55, -5.1, -0.9, D.bison), put(-8.45, 8.4, 2.3, (q) => D.parcels(q, 0, 0, 0, [[0.5, 0.34, 0.4, '#2f5f9f', '#ffc24a', 0.1], [0.38, 0.26, 0.32, '#e8443f', '#fff1d6', -0.25], [0.26, 0.18, 0.24, '#2f8f73', '#ffc24a', 0.4]]));
      D.sacks(out, 7.55, 3.72, PI);
      D.wet(out, -1.45, 9.7, 0.4), D.umbrellas(out, -3.2, 14.05);
      D.bag(out, -2.95, -10.0, 1.2, '#3f8fe0', 0.9), D.wet(out, -2.2, -8.6, 0.7);
    }),
    west: part((out) => {
      D.bag(out, -12.45, 2.86, 0.3, '#3f6fd8', 0.9), D.wet(out, -12.2, -1.9, 0.9);
      D.bag(out, -21.5, 0.62, 0.3, '#e8443f', 0.95), D.pack(out, -23.3, -0.6, 2.6, '#2f8f88');
    }),
    step: part((out, put) => {
      D.rug(out, -30.9, -4.6, 0, 1.5, 2.6, WINE), D.bag(out, -31.6, -3.45, 0.7, '#ffc24a', 0.9);
      D.wet(out, -27.6, 1.6, -0.4), D.umbrellas(out, -30.45, 4.15);
      put(-25.02, -4.45, -PI / 2, (q) => D.quilt(q, 0, 2.2, 1.25, 1, ['#24407f', '#fff1d6', '#e8443f', '#ffc24a', '#2f8f88'])), put(-32.18, -1.0, PI / 2, (q) => D.quilt(q, 0, 2.2, 1.2, 0, ['#7a2a48', '#ffe0c8', '#2f5f9f', '#e8765a', '#ffc24a'])); // prettier-ignore
    }),
    far: part((out) => {
      D.bag(out, -41.5, WEST + 0.62, 0.4, '#8a5fc0', 0.9), D.parcels(out, -39.6, WEST - 0.6, 0.3, [[0.4, 0.28, 0.32, '#e8443f', '#ffc24a', 0.1], [0.28, 0.2, 0.24, '#2f8f73', '#fff1d6', -0.3]]);
      D.wet(out, -50.4, WEST + 1.2, 0.5);
    }),
    brook: part((out, put) => {
      // along the stream, in its own numbers
      out.in(bx, 0, bz, 0, (o) => {
        const own = (x, z, yaw, g) => o.in(x, 0, z, yaw, g);
        D.pack(o, -16.0, 1.85, -1.2, '#e8765a'), own(-20.82, 4.35, PI / 2, D.skis);
        grass(own, [[-19.62, -3.7, 0.5], [-15.98, -3.6, 0.46], [-19.6, 3.6, 0.5], [-15.98, 4.9, 0.44], [-19.62, -2.2, 0.34], [-16.02, 1.75, 0.32]]);
      });
    }),
    east: part((out, put) => {
      // nineteen lost mittens on their line, none a pair. Behind the booth a quilt
      put(10.5, 3.6, PI, D.mittens), put(10.5, -3.6, 0, (q) => D.quilt(q, 0, 2.55, 1.1, 1, ['#1f6350', '#fff1d6', '#e8a02f', '#c93a4a', '#3f8fe0'])); // prettier-ignore
      D.bag(out, 20.0, -2.4, 0.5, '#e8443f', 0.95), D.pack(out, 22.3, 3.7, 0.7, '#3f6fd8'), D.bag(out, 24.35, 2.4, 0.2, '#8fe3cf', 0.85);
      D.wet(out, 17.0, 2.3, 0.3);
    }),
    food: part((out, put) => {
      // what people have put down beside their chairs
      D.bag(out, 6.6, -21.9, 0.5, '#e8443f', 1), D.bag(out, 8.3, -19.7, -0.3, '#8fe3cf', 0.8), D.pack(out, 13.3, -22.9, 0.7, '#3f6fd8'), D.pack(out, 15.4, -18.6, -1.2, '#ffc24a'); // prettier-ignore
      D.bag(out, 20.3, -19.8, 0.2, '#8a5fc0', 0.95), D.bag(out, 25.7, -20.9, 1.0, '#2f8f73', 0.9), D.bag(out, 27.4, -19.3, -0.6, '#ffc24a', 0.9);
      put(9.6, -14.6, PI, (q) => D.quilt(q, 0, 4.7, 1.4, 1, ['#24407f', '#fff1d6', '#e8443f', '#ffc24a', '#2f8f88'])), put(4.5, -14.6, PI, (q) => D.quilt(q, 0, 2.75, 1.3, 0, ['#7a2a48', '#ffe0c8', '#2f5f9f', '#e8765a', '#ffc24a'])); // prettier-ignore
      put(9.55, -15.0, PI, D.trays), put(29.55, -24.0, -PI / 2, D.sledge);
    }),
    trees: part((out, put) => {
      // balloons under the roof, blocks and leaves on the floor, tools at the dig
      for (const [x, y, z, k, a, b] of [[1.3, 5.3, -32.0, 1, '#e8443f', '#ffd56b'], [6.0, 4.9, -33.6, 0.8, '#3f8fe0', '#fff1d6'], [-6.2, 5.4, -32.2, 0.85, '#8a5fc0', '#ffc24a'], [1.2, 5.9, -38.4, 0.9, '#2f8f73', '#ffb0a0']]) put(x, z, x, (q) => D.balloon(q, y, k, a, b)); // prettier-ignore
      put(-1.9, -30.2, 0.4, D.blocks), put(6.9, -33.0, -0.5, D.digging);
      D.leaves(out, -4.0, -36.2, 3.4, 46), D.leaves(out, 5.4, -31.2, 1.9, 16);
      D.pack(out, 2.25, -37.9, 0.9, '#e8765a'), D.bag(out, -7.15, -31.0, 0.9, '#ffc24a', 0.9);
      grass(put, [[4.0, -30.5, 0.36], [6.85, -30.35, 0.42], [6.95, -31.85, 0.34], [-2.3, -37.7, 0.4], [-5.9, -37.9, 0.46], [-2.0, -35.3, 0.3], [-7.2, -40.2, 0.4]]);
      put(-6.2, -29.62, PI, D.pictures);
      // strings of flags over the dig, from the wall to the tree, and one across
      for (const [x0, z0, x1, z1, y] of [[7.7, -32.4, -1.6, -36.4, 3.7], [7.7, -38.6, -1.9, -35.4, 3.5]]) out.in(x0, 0, z0, atan2(-(z1 - z0), x1 - x0), (q) => D.flags(q, 0, Math.hypot(x1 - x0, z1 - z0), y, 0, ['#e8443f', '#fff1d6', '#2f8f88', '#ffc24a', '#e8447a'], 0.3)); // prettier-ignore
      put(-7.25, -39.4, PI / 2 + 0.12, D.painter);
      D.wet(out, 2.0, -40.4, 0.4);
    }),
  };
}; // prettier-ignore
