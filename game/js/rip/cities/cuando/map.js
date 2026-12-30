import { piece } from '../kit/build.js';
import { SKY } from './look.js';
import * as P from './plan.js';
import { bed, sheet, landAt, deepAt, WATER } from './ground.js';
import { FOLK } from './people.js';
import { EAGLE } from './places.js';
import * as W from './wild.js';
import * as F from './far.js';
import * as K from './camp.js';
import * as Y from './yard.js';
import * as V from './village.js';
import { C } from './look.js';
const { G } = P;
/** a piece where the plan has it */
const put = (id, key, draw, o) => piece(id, G[key].at, G[key].rot, draw, { size: G[key].size, ...o });
const all = (id, draw, o) => piece(id, [0, 0, 0], 0, draw, o);
/** the deeper, the slower: ankles, knees, hips */
const wade = (x, z, y) => {
  const d = WATER - Math.max(y ?? -9, landAt(x, z));
  return d < 0.06 ? 1 : Math.max(0.42, 1 - d * 1.15);
};
/** Only the walking sim feels the pull to shore. Wading still gets you to a beached canoe. */
function flow(p) {
  const east = P.shoreE(p.z), west = P.shoreW(p.z),
    side = p.x > (east + west) / 2 ? 1 : -1,
    out = Math.min(east - p.x, p.x - west);
  // On the jetty and while jumping from shore the current doesn't catch you until
  // you come down. Beyond it a series of jumps cannot carry you to the next bar.
  if (out < 2.2 || (out < 8 && p.y > WATER - 0.18)) return;
  // Limit position too. A sprint can regain speed on each physics tick even
  // when the current reverses velocity. Leave room for the jetty and canoes.
  if (out > 8.4) p.x = side > 0 ? east - 8.4 : west + 8.4;
  const pull = Math.min(1, (out - 2.2) / 1.6);
  p.vx += (side * 3.7 - p.vx) * pull * 0.38;
  p.vz += (-0.45 - p.vz) * pull * 0.08;
}
export const CITY = {
  id: 'cuando',
  sky: SKY,
  arena: 'twin',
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
  hide: P.HIDE,
  heroAt: P.HERO_AT,
  low: -1.3,
  folk: FOLK,
  wade,
  tread: (x, z, y, s) => (y < WATER - 0.03 ? 'shallow-water' : s === 'sand' ? (y < WATER + 0.16 ? 'sand-wet' : 'sand-dry') : s === 'reed' ? 'grass' : null),
  flow,
  water: (x, z) => deepAt(x, z) > 0.2,
  surf: {
    straw: { label: 'a roof of straw', mat: 'cloth', call: false },
    sand: { label: 'the sand', mat: 'pave', floor: 'carpet', call: false },
    reed: { label: 'papyrus', mat: 'cloth', call: false },
    tree: { label: 'the old tree', mat: 'wood', call: false },
    mound: { label: 'the termite hill', mat: 'stone', call: false },
    thorn: { label: 'thorns', mat: 'cloth', call: false },
  },
  items: [
    all('bank', (out) => (bed(out, -78, 32, -26, 27), sheet(out))),
    all('papyrus', W.thick),
    piece('old tree', [P.TREE.x, 0, P.TREE.z], 0, W.oldTree, { surf: 'wire' }),
    piece('sausage tree', [P.SAUSAGE.x, 0, P.SAUSAGE.z], 0, W.sausageTree, { surf: 'wire' }),
    piece('mango', [P.MANGO.x, 0, P.MANGO.z], 0, W.mango, { surf: 'wire' }),
    piece('termite hill', [P.MOUND.x, 0, P.MOUND.z], 0, (out) => W.hill(out, P.MOUND.r, P.MOUND.h)),
    all('fences', (out) =>
      W.fence(out, [
        [27.0, -8.2],
        [27.0, -17.0],
        [22.4, -20.2],
        [6.4, -20.7],
      ]),
    ),
    all('fence south', (out) =>
      W.fence(
        out,
        [
          [1.6, 21.4],
          [27.0, 21.4],
          [27.0, -2.6],
        ],
        'thorn',
        9,
      ),
    ),
    all('kraal', (out) =>
      W.fence(
        out,
        [
          [-72.4, -15.6],
          [-73.2, 0],
          [-71.4, 14.4],
          [-60.4, 16.8],
        ],
        'pole',
        7,
      ),
    ),
    // a dead tree in the shallows: the fish eagle's
    piece('snag', [EAGLE.x, 0, EAGLE.z], 0, W.snag),
    all(
      'palms',
      (out) => (W.palm(out, -70.4, -9.6, 7.4, 4), W.palm(out, -65.4, -17.6, 6.2, 9), W.palm(out, -69.4, 12.4, 6.8, 14)),
    ),
    // ---- the camp
    put('truck', 'truck', K.truck),
    put('map tent', 'maps', K.maps),
    put('map table', 'tarp', K.tarp),
    put('sleeping tent', 'sleep', K.sleep),
    put('green tent', 'third', K.third),
    put('kitchen', 'kitchen', K.kitchen),
    put('stand', 'stall', K.stall),
    put('shower', 'tower', K.tower),
    put('hide', 'hide', K.hide),
    piece('fire', [P.FIRE.x, 0, P.FIRE.z], 0, K.fire),
    all(
      'logs',
      (out) => (
        K.log(out, P.FIRE.x + 2.1, P.FIRE.z + 0.25, 1.57 + 0.4, [C.red, C.sun, C.red, C.navy], 2.6),
        K.log(out, P.FIRE.x - 0.3, P.FIRE.z + 2.2, 0.15, [C.teal, C.cream, C.teal], 1.8),
        K.log(out, P.FIRE.x - 2.1, P.FIRE.z - 0.3, 1.45, null, 1.7)
      ),
    ),
    piece('washing', [9.8, 0, -13.6], -20, K.lines),
    // ---- the water's edge
    put('boat yard', 'yard', Y.yard),
    all('old boat', Y.old),
    all('jetty', Y.jetty),
    piece('board', [-0.1, -0.16, -2.7], 62, (out) => Y.board(out, 'namibia', C.pole2)),
    piece('board there', [-60.0, 0, 3.6], 62, (out) => Y.board(out, 'angola', C.pole2)),
    // ---- the other bank
    put('canteen', 'canteen', V.canteen),
    put('house', 'house', V.house),
    piece('round house', [-66.4, 0, 11.4], 115, V.round),
    piece('granary', [-69.6, 0, 0.6], 20, V.granary),
    piece('fish racks', [-62.6, 0, -12.9], 150, V.racks),
    piece('nets', [-60.2, 0, -9.6], 40, Y.nets),
    piece('goal', P.GOAL, 90, V.goal),
    piece('carver', [-62.3, 0, 3.2], 50, V.carver),
    piece('carver bench', [-61.52, 0, 2.84], 68.8, V.bench),
    all('game table', V.gametable),
    all('beached boat', V.beached),
    all('between the houses', V.yardthings),
    all('horizon', F.horizon, { cell: 'far' }),
    all('far trees', F.trees, { cell: 'far' }),
  ],
};
