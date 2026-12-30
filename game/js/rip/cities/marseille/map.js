// The old port of Marseille as plain data: all its pieces, and the numbers a place needs. Pure, runs in node: tests/city-marseille.test.mjs walks
// through it.
import { piece } from '../kit/build.js';
import { SKY } from './look.js';
import * as P from './plan.js';
import * as H from './houses.js';
import * as Q from './quay.js';
import * as B from './boats.js';
import * as O from './quarter.js';
import * as F from './far.js';
import { FOLK } from './people.js';
const { G } = P,
  at = (id, draw, o) => piece(id, G[id].at, G[id].rot, (out) => draw(out, G[id].size), o),
  all = (id, draw, o) => piece(id, [0, 0, 0], 0, draw, o),
  far = { cell: 'far' };
/** what is drawn together: the boats, the old quarter, the south quay and the rest. Small parts cost as much as large ones, and from the lane one
 *  sees nothing of the harbour */
const SEA = new Set(['boats', 'yachts', 'ship', 'boom', 'raft']),
  UPTOWN = new Set([
    'old ground',
    'stair a',
    'stair b',
    'stair things',
    'mural',
    'planes',
    'square',
    'lane',
    ...Object.keys(O.OLD),
  ]),
  part = (i) =>
    i.cell || i.kind === 'tree'
      ? i
      : { ...i, cell: SEA.has(i.id) ? 'sea' : UPTOWN.has(i.id) ? 'old' : i.at[2] > 10 ? 'south' : 'quay' };
export const CITY = {
  id: 'marseille',
  sky: SKY,
  arena: 'gaps',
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
  folk: FOLK,
  low: P.BED,
  // up to the chest in the water nobody runs, and nobody gets off a boat into it
  wade: (x, z, y) => (y < P.SEA - 0.3 ? 0.62 : 1),
  tread: (x, z, y) => (y < P.SEA - 0.05 ? 'shallow-water' : y > P.UP - 0.2 && Math.abs(x - P.PITCH.x) < P.PITCH.w / 2 && z > P.PITCH.z0 && z < P.PITCH.z1 ? 'gravel' : null),
  water: P.wet,
  surf: {
    boat: { label: 'a boat', mat: 'wood', call: false },
    mast: { label: 'a mast', mat: 'wood', call: false },
  },
  items: [
    all('bed', Q.bed),
    all('quays', Q.quays),
    piece('roof', [P.ROOF.x, 0, P.ROOF.z], 0, Q.roof),
    at('stall', Q.stall),
    at('stall2', Q.stall2),
    at('stall3', Q.stall3),
    at('kiosk', Q.kiosk),
    at('papers', Q.papers),
    at('bus', Q.bus),
    all('quay things', Q.quayThings),
    at('bar', H.bar),
    at('hall', H.hall),
    at('long', (out, s) => H.long(out, s, 'chandler')),
    at('long2', (out, s) => H.long(out, s, 'library')),
    at('criee', H.criee),
    ...Object.entries(H.ROW).map(([id, f]) => at(id, f)),
    ...Object.entries(O.OLD).map(([id, f]) => at(id, f)),
    all('old ground', O.ground),
    piece('stair a', [P.STAIR.a.x, 0, P.STAIR.a.z], 0, (out) => O.stair(out, P.STAIR.a)),
    piece('stair b', [P.STAIR.b.x, 0, P.STAIR.b.z], 0, (out) => O.stair(out, P.STAIR.b)),
    all('stair things', O.stairThings),
    all('mural', O.mural),
    all('backs', O.backs),
    all('sides', O.sides),
    all('planes', O.planes),
    ...O.crowns,
    all('square', O.square),
    all('lane', O.lane),
    all('bridge', O.bridge),
    all('passage', O.passage),
    all('fort', O.fort),
    all('towers', O.towers),
    all('terrace', O.terrace),
    all('boats', B.boats),
    all('yachts', B.yachts),
    all('ship', B.ship),
    all('jetty', B.jetty),
    all('pontoon', B.pontoon),
    all('raft', B.raft),
    all('boom', B.boom),
    all('south', F.south, far),
    all('north', F.north, far),
    all('east', F.east, far),
    all('west', F.west, far),
  ].map(part),
};
