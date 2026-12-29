// Where everything is in the museum. Metres, x to the east, z to the south, y up. You come in from the south, out of the avenue, and look north.
// One great hall with the bowl under the middle one of three domes, and a wing on every side. Everything has two floors: U is the upper one, and it
// goes all the way round, from the balcony of the hall through each of the five wings.
//
//                    | knights: tall, dim, coloured glass |
//                    |  the iron screen                   |
//                    | loggia ........................... |
//                    | crypt, and the MUSIC room over it  |
//        vases,      |        landing        |  small things,
//        store over  |  way  STAIRS  way     |  the restorers over      | N gallery, scaffold  /
//   ================ |                       | ======================== |                      / glass
//   GREEK court      ( )   GREAT HALL   O   ( )                      EGYPT  water, gate, temple |  the park
//   ================ | ===  ====  ===  ==== |                           |                       \
//        CHILDREN           | doors |  café                             ========================
//                            the avenue
//
// ROOMS and DOORS are the whole truth: walls, floors, what one sees through what, and the outline of the place all come from them.
import { plan, spot, paths } from '../kit/plan.js';
const { PI, atan2 } = Math;
/** the upper floor · half a wall: every room has its own half, 1 m from room to room · how thick a floor is */
export const U = 4.6,
  T = 0.5,
  SLAB = 0.4;
/** inner faces x0 z0 x1 z1, floor y, ceiling h (absolute) */
const R = (x0, z0, x1, z1, y, h) => ({ x0, z0, x1, z1, y, h });
export const ROOMS = {
  hall: R(-14, -8, 14, 8, 0, 8.2),
  entry: R(-5, 9, 5, 15, 0, 8.2),
  cafe: R(6, 9, 14, 17, 0, 4.6),
  stairs: R(-7, -24, 7, -9, 0, 9.6),
  greek: R(-45, -8, -15, 8, 0, 8.7),
  vases: R(-29, -19, -8, -9, 0, U - SLAB),
  store: R(-29, -19, -8, -9, U, 8.4),
  egypt: R(15, -14, 45, 14, 0, 9.5),
  small: R(8, -23, 14, -9, 0, U - SLAB),
  works: R(8, -23, 14, -9, U, 8.8),
  crypt: R(-13, -37, 13, -25, 0, U - SLAB),
  music: R(-13, -37, 13, -25, U, 9.4),
  knights: R(-11, -60, 11, -38, 0, 10.4),
  samurai: R(-8, -74, 8, -61, 0, 5.8),
  kids: R(-31, 9, -7, 22, 0, 7.6),
};
/** the arcades of the hall, west and east: three arches */
// the piers between them are 90 cm: past anything under 70 cm the camera slips to the other side
const ARCHES = [
  [-4.9, -2.1], [-1.2, 1.2], [2.1, 4.9],
];
/** openings: from, to, 'x' in a wall that runs along x or 'z', from, to along it, foot, top, how much of the top is an arch */
export const DOORS = [
  ['hall', 'entry', 'x', -4.7, 4.7, 0, 7.5, 2.2],
  ['hall', 'cafe', 'x', 8.6, 11.4, 0, 3.2, 0.5],
  ['hall', 'kids', 'x', -12, -9.4, 0, 3.2, 0.5],
  ['hall', 'kids', 'x', -11.8, -9.8, U, U + 2.5, 0.6],
  // three arches side by side, so that one sees the court from far off, and three more over them
  ...ARCHES.flatMap(([a, b]) => ['greek', 'egypt'].map((k) => ['hall', k, 'z', a, b, 0, 3.95, 1.2])),
  ...ARCHES.map(([a, b]) => ['hall', 'greek', 'z', a, b, U + 0.66, U + 3.1, 1.2]),
  ...[ARCHES[0], ARCHES[2]].map(([a, b]) => ['hall', 'egypt', 'z', a, b, U + 0.66, U + 3.1, 1.2]),
  ['hall', 'greek', 'z', -7.5, -5.9, U, U + 2.5, 0.6],
  ['hall', 'greek', 'z', 5.9, 7.5, U, U + 2.5, 0.6],
  ['hall', 'egypt', 'z', -1.35, 1.35, U, U + 3.1, 1.2],
  ['hall', 'stairs', 'x', -6.99, 6.99, 0, 7.6, 0.7],
  ['stairs', 'vases', 'z', -16.4, -13.8, 0, 3.2, 0.5],
  ['stairs', 'store', 'z', -16.1, -14.1, U, U + 2.5, 0.6],
  ['stairs', 'small', 'z', -15.4, -12.8, 0, 3.2, 0.5],
  ['stairs', 'works', 'z', -15.1, -13.1, U, U + 2.5, 0.6],
  ['stairs', 'crypt', 'x', -6.8, -4.2, 0, 3.2, 0.7],
  ['stairs', 'crypt', 'x', 4.2, 6.8, 0, 3.2, 0.7],
  ['stairs', 'music', 'x', -1.5, 1.5, U, U + 3.5, 1.2],
  ['stairs', 'music', 'x', -5.1, -2.7, U, U + 3, 0.9],
  ['stairs', 'music', 'x', 2.7, 5.1, U, U + 3, 0.9],
  ['knights', 'samurai', 'x', -2.35, 2.35, 0, 3.18, 0.45],
  ['crypt', 'knights', 'x', -2.2, 2.2, 0, 3.7, 1.6],
  ['crypt', 'knights', 'x', -9, -7, 0, 3.2, 1.0],
  ['crypt', 'knights', 'x', 7, 9, 0, 3.2, 1.0],
  ['music', 'knights', 'x', -1.4, 1.4, U, U + 3.5, 1.2],
  ['music', 'knights', 'x', -5.9, -3.7, U, U + 3, 0.9],
  ['music', 'knights', 'x', 3.7, 5.9, U, U + 3, 0.9],
  ['vases', 'greek', 'x', -21.6, -18.6, 0, 3.4, 0.6],
  ['store', 'greek', 'x', -21.1, -19.1, U, U + 2.5, 0.6],
  ['small', 'egypt', 'z', -12.8, -10.4, 0, 3.2, 0.5],
  ['works', 'egypt', 'z', -12.7, -10.7, U, U + 2.5, 0.6],
  ['greek', 'kids', 'x', -27.6, -25, 0, 3.2, 0.5],
  ['greek', 'kids', 'x', -27.3, -25.3, U, U + 2.5, 0.6],
  // to the outside: glass in them, nobody gets through
  ['entry', 'far south', 'x', -3.9, 3.9, 0, 7.4, 2.2],
  ['cafe', 'far south', 'x', 6.9, 13.1, 0.8, 3.7, 0],
  ['kids', 'far south', 'x', -29.4, -24.4, 0.7, 5.6, 0],
  ['kids', 'far south', 'x', -21.8, -16.2, 0.7, 5.6, 0],
  ['kids', 'far south', 'x', -13.6, -8.6, 0.7, 5.6, 0],
];
/** in the wall of a room: which side of it an opening is on, seen from the room k. n: z0, s: z1, w: x0, e: x1 */
export const sideOf = ([a, b, axis], k) => {
  const r = ROOMS[k],
    q = ROOMS[k === a ? b : a];
  if (axis === 'x') return q ? (q.z0 > r.z0 && q.z0 >= r.z1 ? 's' : 'n') : 's';
  return q.x0 >= r.x1 ? 'e' : 'w';
};
/** where the middle of the wall is that an opening goes through */
export const wallOf = (d) => {
  const r = ROOMS[d[0]],
    s = sideOf(d, d[0]);
  return s === 'n' ? r.z0 - T : s === 's' ? r.z1 + T : s === 'w' ? r.x0 - T : r.x1 + T;
};
// ---- the great hall: the balcony, w deep, runs along three sides and on both sides of the way to the stairs
export const BALCONY = { w: 3 };
export const DOMES = [-9.33, 0, 9.33].map((x) => ({ x, z: 0, r: 4.2, eye: 1.25, top: 11.4 }));
// ---- the stairs: two flights of n steps with a rest between them, side: how wide the galleries beside them are
export const STAIR = { w: 3.6, z: -9.8, n: 12, rise: U / 24, go: 0.36, rest: 1.6, side: 2 };
STAIR.top = STAIR.z - STAIR.go * 24 - STAIR.rest;
// ---- the greek court: columns at z +-c, over the aisles the gallery, over the middle the vault
export const COURT = { c: 4.9, step: 3.5, first: -17.6, n: 8, r: 3 };
export const COLUMNS = Array.from({ length: COURT.n }, (_, i) => COURT.first - i * COURT.step);
// ---- egypt: the galleries west and north, the pool, the platform, the gate, the temple, the foot and the head of the glass
export const NILE = {
  gallery: 3.2,
  pool: { x0: 20.4, x1: 24.4, z0: -10.4, z1: 10.4 },
  way: 1.7,
  base: { x0: 26.1, x1: 40.5, z0: -8, z1: 8, y: 0.96 },
  gate: { x0: 27.7, x1: 29.3, z: 1.15, w: 1.3, h: 4.3 },
  temple: { x0: 32.1, x1: 39.1, z: 3.3, h: 4.2, room: 2.6 },
  scaffold: { x0: 32.7, x1: 36.3, z0: -10.9, z1: -3.7 },
  /** the river boat that hangs over the water, from the gate nearly to the gallery: its deck */
  boat: { x0: 19.5, x1: 26.5, y: 5.05, w: 1.08 },
  lean: 3.5,
};
// ---- the hall of the knights: the iron screen, and the ledges along both walls that lead past it
export const IRON = { z: -48.6, h: 6.4, gate: 1.5 };
export const LEDGE = 1.8;
/** something one climbs up from to the upper floor: this high, its middle this far before the edge. Tried with three people from nine distances */
export const STEP = { h: 2.2, out: 1.05, w: 1.3 };
export const LOGGIA = 3.6;
// ---- the children's room: the deck along its north wall, and the slide down from it
export const DECK = { d: 3.2, slide: -20.5 };
export const G = plan({
  bench: { at: [11.5, U, -21.4], rot: 0, size: [4, 1, 1] }, // the restorers' table
  desk: { at: [-3.5, 0, 12.2], rot: 90, size: [2.8, 1.05, 0.9] },
  stall: { at: [13.2, 0, -6.4], rot: -90, size: [2.6, 2.4, 1] }, // the museum's little shop
});
export const BOWL_AT = { x: 0, y: 0, z: 0, yaw: PI / 2 };
export const ROOM = { min: [-3.6, 0, -6.4], max: [3.6, 4.5, 6.4] };
export const SPAWN = { x: 0.55, y: 0, z: 8.7, yaw: PI - 0.03 };
export const DOORWAYS = {
  leave: { x: 0, y: 0, z: 14.1, yaw: PI, r: 1.2, name: 'Map', go: ['tour', {}] },
  stand: { ...G.facing('stall', 0, 0.75), r: 1.1, name: 'Stand', go: ['tour', { stand: 'met' }] },
};
export const STAND = { ...G.facing('stall', 0, 1.4, { turn: PI }) };
export const HERO_AT = { x: -20, y: 0, z: 0, yaw: PI / 2 };
export const RIPLORD_AT = { ...G.facing('bench', 0, 1.0, { y: 0 }) };
const Q = (id, tag, x, z, yaw, y) => spot(id, tag, x, z, yaw, { y }),
  sit = (id, tag, x, z, yaw, h, y) => spot(id, tag, x, z, yaw, { h, y });
/** the café's tables: x, z, how they are turned. A chair on both sides */
export const TABLES = [[7.5, 14.9, 0.5], [10.6, 15.4, 0.1], [7.4, 11.5, 0.9]]; // prettier-ignore
export const SEATS = [
  sit('nile-a', 'bench', 19, 3.5, PI / 2, 0.47),
  sit('nile-b', 'bench', 19, 4.35, PI / 2, 0.47),
  sit('nile-c', 'bench', 19, -3.5, PI / 2, 0.47),
  sit('nile-d', 'bench', 19, -4.35, PI / 2, 0.47),
  sit('glass-a', 'bench', 43.4, 5.0, -PI / 2, 0.47),
  sit('glass-b', 'bench', 43.4, 5.9, -PI / 2, 0.47),
  ...TABLES.flatMap(([x, z, a], i) => [
    sit(`cafe-${i + 1}a`, 'cafe', x + 0.78 * Math.cos(a), z - 0.78 * Math.sin(a), -PI / 2 + a, 0.45),
    sit(`cafe-${i + 1}b`, 'cafe', x - 0.78 * Math.cos(a), z + 0.78 * Math.sin(a), PI / 2 + a, 0.45),
  ]),
];
export const STANDS = [
  Q('bowl-a', 'bowl', -2, 0, PI / 2),
  Q('bowl-b', 'bowl', 2, 0, -PI / 2),
  Q('hero', 'hero', 0, -2.5, 0),
  Q('riplord', 'riplord', 0, 2.45, PI),
  Q('watch-1', 'watch', -1.45, -2.2, 0.55),
  Q('watch-3', 'watch', 1.45, -2.2, -0.55),
  Q('watch-4', 'watch', -1.5, 2.2, PI - 0.55),
  Q('watch-5', 'watch', 1.5, 2.2, PI + 0.55),
  // one in every room, so that whoever tests starts everywhere
  Q('greek-mid', 'look', -30, 0, PI / 2),
  Q('kids-mid', 'look', -17, 16.5, 0),
  Q('nile-look', 'look', 18.6, 5.7, PI / 2),
  Q('glass-look', 'look', 41.8, 3, PI / 2),
  Q('small-look', 'look', 10.4, -13.6, PI),
  Q('crypt-look', 'look', 0, -31, 0),
  Q('iron-look', 'look', 1, -45, PI),
  Q('knights-end', 'look', -0.74, -57.9, 0),
  Q('landing', 'look', 0, -22, 0, U),
  Q('music-mid', 'look', 0, -30, PI, U),
  Q('store-look', 'look', -16, -14, 0, U),
  Q('works-look', 'look', 11, -14.5, 0, U),
  Q('cafe-look', 'look', 10, 12, 0),
  // Egypt
  Q('frieze-a', 'look', 33.6, 12.05, 0),
  Q('frieze-b', 'look', 34.9, 11.3, 0.1),
  Q('frieze-c', 'look', 35.9, 12.1, -0.1),
  Q('frieze-d', 'look', 37.2, 12.05, 0.1),
  Q('cats-look', 'look', 30.6, 10.7, PI),
  Q('cats-look2', 'look', 32.9, 10.7, PI),
  Q('water-look', 'look', 18.9, 9.0, PI / 2),
  Q('temple-look', 'look', 30.2, 3.4, 2.6, NILE.base.y),
  Q('temple-look2', 'look', 31.05, 4.0, 2.9, NILE.base.y),
  Q('hippo-guard', 'keeper', 12.7, -15.9, -2.3),
  Q('boards', 'keeper', 33.9, -5.4, 0.1, U),
  // the hall and the café
  Q('ask-desk', 'keeper', -4.52, 12.2, PI / 2),
  Q('shop-side', 'keeper', 12.3, -4.2, -PI / 2 - 0.4),
  Q('coats-look', 'look', -11.2, -6.4, -PI / 2),
  Q('cafe-keep', 'keeper', 13.28, 11.5, -PI / 2),
  Q('sweep-a', 'idle', -10.4, 4.6, 0.6),
  Q('sweep-b', 'idle', 5.4, -6.6, -0.6),
  Q('sweep-c', 'idle', 9.6, 2.9, -1.9),
  // the workshop, the music, the court, the knights, the children
  Q('mend-bench', 'riplord-at', 11.5, -22.3, 0, U),
  Q('mend-shelf', 'riplord-at', 12.7, -20.4, PI / 2, U),
  Q('music-keep', 'keeper', -6.4, -32.4, 0.7, U),
  Q('harps-look', 'look', 8.6, -29.6, PI, U),
  Q('court-draw', 'look', -21.4, 2.2, -2.2),
  Q('court-look', 'look', -28.6, -1.6, -1.9),
  Q('vases-look', 'look', -15.2, -13.0, -0.9),
  Q('vases-look2', 'look', -14.0, -12.2, -1.3),
  Q('blocks-floor', 'play', -26.6, 14.4, 0.6),
  Q('kids-look', 'look', -22.6, 17.8, -1.9),
  Q('splash-look', 'play', -12.6, 18.4, 0.8),
];
// ---- ways, for whoever walks: chains of named places, [x, z, y]
const s = STAIR,
  half = s.z - s.go * 12 - s.rest / 2,
  P = {
    door: [0, 13], in: [0, 9.6], h0: [0, 4.6], h1: [-3.5, 3.1], h2: [3.5, 3.1], hsw: [-5.6, 3.2], hse: [5.6, 3.2], hsw2: [-6.1, 6.6], hse2: [6.1, 6.6], h3: [-3.9, 0], h4: [3.9, 0], h5: [-3.6, -3.4], h6: [3.6, -3.4], h7: [0, -5],
    hw: [-9.6, 0], he: [9.6, 0], kd: [-10.7, 6.9], cd: [10, 6.9],
    foot: [0, s.z + s.go], r1: [0, half + s.rest / 2 + s.go, s.rise * 12], r2: [0, half - s.rest / 2 + s.go, s.rise * 12], top: [0, s.top + s.go, U], land: [0, -22.4, U], mu: [0, -26.6, U], mu2: [0, -31, U], mu3: [0, -35.4, U], lo: [0, -39.2, U],
    pw: [-5.4, -9.6], pw2: [-5.4, -15.1], pw3: [-5.5, -22], pe: [5.4, -9.6], pe2: [5.4, -14.1], pe3: [5.5, -22],
    v1: [-10, -15.1], v2: [-20.1, -14], v3: [-20.1, -10.2], es1: [34.4, -12.6, U], es2: [34.3, -8.4, U], sm3: [12.3, -19.8], sm4: [12.55, -17.4], sm1: [10.6, -14.1], sm2: [11.6, -11.6],
    cw: [-5.5, -26.4], ce: [5.5, -26.4], c0: [0, -28.4], c1: [0, -35.6], k1: [0, -41], k2: [0, -46.8], k3: [0, -50.6], k4: [0, -57],
    g0: [-16.8, 0], g1: [-24, 0], g2: [-31.6, 1.7], g2s: [-34.4, 2.0], g3: [-42, 0], gn: [-20.1, -6.4], gs: [-26.3, 6.4], gn2: [-20.1, 0], gs2: [-26.3, 0],
    ch1: [-26.3, 10.6], ch2: [-23.4, 16], ch2s: [-20.6, 20.7], ch3: [-15.7, 16.8], ch4: [-10.7, 14.6], ch5: [-10.7, 10.6],
    e0: [16.8, 0], e1: [15.95, -6], e2: [15.95, -11.6], e2b: [16.1, -13], e3: [20, -13.05], e4: [41.8, -13], e4s: [41.8, -9], e5: [41.8, 0], e6: [41.8, 11.7], e7: [18.9, 11.7], e7b: [15.95, 9.6], e8: [15.95, 6], ew: [21, 0], eb: [24.5, 0], ep: [26.25, 0, 0.96], et: [30.7, 0, 0.96], eg: [30.6, 2.6, 0.96], ask: [-4.5, 10.3],
    ca: [10, 9.8], ca2: [10, 12.4], ca3: [9.1, 14.0], ca4: [12.1, 14.2],
    // the upper floor
    uw: [-12.8, 0, U], uwn: [-12.8, -6.6, U], uws: [-12.8, 6.6, U], ue: [12.8, 0, U], uen: [12.8, -6.6, U], ues: [12.8, 6.6, U], us: [-8, 6.6, U], us2: [8, 6.6, U], unw: [-6, -6.6, U], une: [6, -6.6, U],
    sgw: [-6, -10, U], sgw2: [-6, -15.1, U], sgw3: [-6, -21.6, U], sge: [6, -10, U], sge2: [6, -14.1, U], sge3: [6, -21.6, U],
    st1: [-9.6, -15.1, U], st2: [-20.1, -13.6, U], st3: [-20.1, -10.4, U], wo1: [9.6, -14.1, U], wo2: [12.4, -11.7, U], mb1: [10.4, -22.25, U], mb2: [10.4, -20.7, U], mb3: [11.7, -20.2, U], mb4: [11.75, -17.4, U],
    gun: [-16.2, -6.5, U], gun2: [-20.1, -6.6, U], gun3: [-43.4, -6.5, U], guw: [-43.4, 0, U], gus3: [-43.4, 6.5, U], gus2: [-26.3, 6.6, U], gus: [-16.2, 6.4, U],
    armour: [0, -63.6], kabuto: [-4.3, -66.5], swords: [4.3, -66.5], screen: [0, -69.3],
    ku: [-26.3, 10.3, U], ku2: [-10.8, 10.3, U], eu: [17, 0, U], eun: [17, -11.6, U], eunn: [17.2, -12.7, U], eun2: [30, -12.8, U],
  }, // prettier-ignore
  names = Object.keys(P),
  chains = [
    'door in h0 h1 h3 h5 h7 h6 h4 h2 h0', 'h3 hw g0 g1', 'h4 he e0 ew eb ep et eg', 'in ask', 'h1 hsw hsw2 kd ch5 ch4 ch3 ch2s ch2 ch1 gs gs2', 'h2 hse hse2 cd ca ca2 ca3', 'ca2 ca4',
    'h7 foot r1 r2 top land mu mu2 mu3 lo', 'h5 pw pw2 pw3 cw c0 c1 k1 k2 k3 k4', 'h6 pe pe2 pe3 ce c0', 'pw2 v1 v2 v3 gn gn2', 'pe2 sm1 sm2 e2 e1 e0', 'sm1 sm4 sm3',
    'e2 e2b e3 e4 e4s e5 e6 e7 e7b e8 e0', 'g1 gn2 g0', 'g1 gs2 g2 g2s g3',
    'land sgw3 sgw2 sgw unw uwn uw uws us', 'land sge3 sge2 sge une uen ue ues us2', 'sgw2 st1 st2 st3 gun2', 'sge2 wo1 wo2 eun eunn eun2 es1 es2', 'mb1 mb2 mb3 mb4 wo1', 'ue eu eun',
    'k4 armour kabuto screen swords armour', 'uwn gun gun2 gun3 guw gus3 gus2 gus uws', 'gus2 ku ku2',
  ]; // prettier-ignore
export const PATHS = paths(
  Object.values(P),
  chains.flatMap((q) => q.split(' ').map((n) => names.indexOf(n)).flatMap((n, i, L) => (i ? [[L[i - 1], n]] : []))),
); // prettier-ignore
/** round all rooms and their halves of the walls: the outline of the place, one line without an end */
export const EDGE = (() => {
  const L = Object.values(ROOMS).map((r) => [r.x0 - T, r.z0 - T, r.x1 + T, r.z1 + T]),
    cuts = (i) => [...new Set(L.flatMap((r) => [r[i], r[i + 2]]))].sort((a, b) => a - b),
    X = cuts(0),
    Z = cuts(1),
    full = (i, j) => i >= 0 && j >= 0 && i < X.length - 1 && j < Z.length - 1 && L.some((r) => X[i] >= r[0] && X[i + 1] <= r[2] && Z[j] >= r[1] && Z[j + 1] <= r[3]), // prettier-ignore
    next = new Map(),
    put = (a, b, c, d) => next.set(a + ',' + b, [c, d]);
  for (let i = 0; i < X.length - 1; i++)
    for (let j = 0; j < Z.length - 1; j++) {
      if (!full(i, j)) continue;
      if (!full(i, j - 1)) put(i, j, i + 1, j);
      if (!full(i + 1, j)) put(i + 1, j, i + 1, j + 1);
      if (!full(i, j + 1)) put(i + 1, j + 1, i, j + 1);
      if (!full(i - 1, j)) put(i, j + 1, i, j);
    }
  const out = [],
    first = next.keys().next().value;
  for (let k = first, was = ''; ; ) {
    const [a, b] = k.split(',').map(Number),
      n = next.get(k),
      way = n[0] === a ? 'z' : 'x';
    if (way !== was) out.push([X[a], Z[b]]);
    was = way;
    k = n.join();
    if (k === first) return out;
  }
})();
export const BOX = { min: [-46, -0.6, -75], max: [46, 14, 23] };
export const look = (x, z, tx = 0, tz = 0) => atan2(tx - x, tz - z);
