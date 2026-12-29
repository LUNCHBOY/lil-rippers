// The mall as plain data: all its pieces, and the numbers a place needs. Pure, runs in node: tests/city-orem.test.mjs walks through it.
// Every piece belongs to a part of the mall, its cell: what one cannot see from where one stands is not drawn (zones.js).
import { rail, start, dining } from './directions.js';
import { piece } from '../kit/build.js';
import { dice } from '../kit/draw.js';
import { SKY, INDOOR } from './look.js';
import * as P from './plan.js';
import * as A from './hall.js';
import * as N from './wild.js';
import * as T from './things.js';
import * as B from './bits.js';
import { FOLK } from './people.js';
import { SHOPS } from './shops.js';
import { COURT } from './court.js';
import { STREET, CARTS } from './street.js';
import { FRONTS } from './fronts.js';
import { workshop } from './workshop.js';
import * as D from './doorstep.js';
import { mountains, south, yard } from './beyond.js';
const { G, H, POST, STEP, FORK, TREES, FOODS, SHORE, PORCH, BROOK } = P;
/** which part of the mall a point is in */
export const part = (x, z) =>
  x > PORCH.x0 - 6.8 && z > -7 && z < 7 ? 'east'
  : (z < TREES.z1 && x < FOODS.x0 + 5) || (z < FORK.z0 && x < FOODS.x0) ? 'trees'
  : z < FORK.z1 + 0.1 ? 'food'
  : x < SHORE.x1 ? 'brook'
  : x < STEP.x0 ? 'far'
  : x < STEP.x1 ? 'step'
  : x < -14.4 ? 'west'
  : 'court'; // prettier-ignore
const cellOf = (id) => part(G[id].at[0], G[id].at[2]),
  // the few whose middle lies on a border
  OWN = { skis: 'food', library: 'food', kites: 'step', photo: 'step', letters: 'step', quilts: 'brook', store: 'brook', store2: 'east', store3: 'trees', side: 'step', way1: 'step', way2: 'far', workshop: 'far', dance: 'trees', mural: 'trees', board2: 'step', coins: 'food', arcade: 'court', fish: 'court' }, // prettier-ignore
  at = (id, draw, o) =>
    piece(id, G[id].at, G[id].rot, (out) => draw(out, G[id].size), { cell: OWN[id] || cellOf(id), ...o }),
  all = (id, draw, cell) => piece(id, [0, 0, 0], 0, draw, { cell }),
  /** one of many: its place says where it belongs */
  one = (id, x, z, rot, draw, y = 0) => piece(id, [x, y, z], rot, draw, { cell: part(x, z) }),
  each = (L) => Object.entries(L).map(([id, f]) => at(id, f)),
  ARM = { south: 'court', north: 'court', trees: 'trees', west: 'west', far: 'far', east: 'east' };
export const CITY = {
  id: 'orem',
  sky: SKY,
  indoor: INDOOR,
  arena: 'track',
  bowl: P.BOWL_AT,
  room: P.ROOM,
  box: P.BOX,
  edge: P.EDGE,
  spawn: P.SPAWN,
  doors: P.DOORS,
  seats: P.SEATS,
  stands: P.STANDS,
  paths: P.PATHS,
  stand: P.STAND,
  folk: FOLK,
  hide: P.HIDE,
  heroAt: P.HERO_AT,
  riplordAt: P.RIPLORD_AT,
  items: [
    all('floor', A.floor, 'floor'),
    all('court', A.court, 'court'),
    ...Object.entries(ARM).map(([id, cell]) => piece('hall ' + id, P.ARMS[id].at, P.ARMS[id].rot, (out) => A.arm(out, P.ARMS[id]), { cell })), // prettier-ignore
    ...['court', 'step', 'brook', 'east', 'trees', 'food'].map((k) => all('rooms ' + k, (out) => A.rooms(out, k), k)),
    ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z], i) => one('post ' + i, x * POST.at, z * POST.at, 0, A.post)), // prettier-ignore
    // Each sign faces the approach from the court. The other face points home.
    one('court entry', 0, 9.25, 0, o => rail(o, 'arrival', 'out', 5.85)),
    one('north walk', 0, -9.2, 0, o => rail(o, 'northWalk', 'atrium', 5.85)),
    one('east walk', 9.22, 0, -90, o => rail(o, 'eastWalk', 'atrium', 5.8)),
    one('west walk', -9.22, 0, 90, o => rail(o, 'westWalk', 'atrium', 6.2)),
    one('cafe entry', 4.2, -20.5, -90, o => rail(o, 'cafe', 'leftCourt', 6.2, 4.65)),
    one('west arcade', -32.6, P.WEST, 90, o => rail(o, 'toRace', 'rightCourt', 6.05)),
    all('cafe mosaic', dining, 'food'),
    all('starting line', start, 'brook'),
    all('beams', A.beams, 'court'),
    all('lamp', A.lamp, 'court'),
    at('gate', A.gate),
    ...['way1', 'way2', 'side'].map((id) => at(id, A.way)),
    ...each(SHOPS),
    ...each(COURT),
    ...each(STREET),
    ...each(CARTS),
    at('workshop', workshop),
    ...Object.entries(P.about(D, T)).map(([k, f]) => all('about ' + k, f, k)),
    // they end a little lower, where the wall begins
    ...Object.entries(FRONTS).map(([id, f]) => at(id, (out, [w]) => f(out, [w, H.low - 0.22]))),
    ...P.STEELS.map((x) => piece('steel ' + x, [x, 0, (FOODS.z0 + FOODS.z1) / 2], 0, (out) => (A.steel(out), T.blades(out, 1.0, 16, 0.5, ['#4f9a62', '#8fb864', '#3f8262'], dice(x + 9), 0.2)), { cell: 'food' })), // prettier-ignore
    piece('stream', [BROOK[0], 0, BROOK[1]], 0, N.stream, { cell: 'brook' }),
    at('bridge', N.bridge),
    all('presents', B.presents, 'west'),
    ...['store', 'store2', 'store3'].map((id) => at(id, (out, s) => N.store(out, s, id))),
    at('tree', N.tree),
    at('log', N.log),
    at('bones', N.bones),
    at('ball', N.basin),
    at('pretzel', T.pretzel),
    at('booth', T.booth),
    at('cocoa', T.cocoa),
    ...['court', 'west', 'step', 'far', 'brook', 'food', 'trees'].map((k) => all('seats ' + k, (out) => T.benches(out, (x, z) => part(x, z) === k), k)), // prettier-ignore
    ...P.FIGS.map(([x, z, k], i) => one('fig ' + i, x, z, i * 77, (out) => T.fig(out, k))),
    ...P.TUBS.map(([x, z], i) => one('tub ' + i, x, z, i * 50, (out) => T.fern(out, i))),
    ...P.TABLES.map(([x, z], i) => one('table ' + i, x, z, 0, (out) => B.meal(out, i))),
    ...P.MACHINES.map(([x, z, a], i) => piece('machine ' + i, [x, 0, z], (a * 180) / Math.PI, (out) => B.machine(out, i), { cell: 'court' })), // prettier-ignore
    ...P.LAMPS.map(([x, z], i) => one('lamp post ' + i, x, z, i * 40, B.lampPost)),
    ...['footbridge', 'board', 'hooks', 'sledges', 'coins'].map((id) => at(id, B[id])),
    at('board2', (out) => B.board(out, 'plan2')),
    all('sugar', B.sugar, 'floor'),
    ...P.PENDANTS.map(([x, z, c], i) => one('pendant ' + i, x, z, 0, (out) => B.pendant(out, c, P.roofAt(x)))),
    ...P.HANGS.map(([k, x, z]) => one('hang ' + k + x, x, z, 0, (out) => B.hang(out, k, P.roofAt(x) - 4.4), 4.35)),
    all('winter', T.winter, 'court'),
    piece('mountains', [FOODS.x1, 0, (FOODS.z0 + FOODS.z1) / 2], -90, mountains, { cell: 'far east' }),
    piece('outside', [0, 0, 17], 0, south, { cell: 'far south' }),
    piece(
      'yard',
      [(G.way1.at[0] + G.way2.at[0]) / 2, 0, G.way1.at[2] - 5],
      180,
      (out) => yard(out, (G.way1.at[0] - G.way2.at[0]) / 2),
      { cell: 'far north' },
    ),
  ],
};
