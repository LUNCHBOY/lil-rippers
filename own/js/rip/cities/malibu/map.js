// Zuma Beach as plain data: all its pieces, and the numbers a place needs. Pure, runs in node: tests/city-malibu.test.mjs walks through it.
import { hollow, seat } from './rocky.js';
import { piece } from '../kit/build.js';
import { C, SKY } from './look.js';
import * as P from './plan.js';
import { bed, sandAt, SHORE, SOUTH, WEST } from './ground.js';
import * as R from './rocks.js';
import * as B from './beach.js';
import * as T from './town.js';
import * as Q from './lot.js';
import * as Y from './shack.js';
import * as H from './hut.js';
import * as X from './left.js';
import { van } from './van.js';
import * as F from './far.js';
import { car } from './cars.js';
import * as K from './camp.js';
import { dice } from '../kit/draw.js';
import * as N from './corners.js';
import { pointWalk, shallows } from './east.js';
import { FOLK } from './people.js';
const { G } = P,
  at = (id, draw, o) => piece(id, G[id].at, G[id].rot, (out) => draw(out, G[id].size), o),
  all = (id, draw, o) => piece(id, [0, 0, 0], 0, draw, o),
  // what is drawn in the numbers of the cliff, and of the car park
  west = (id, draw, o) => piece(id, [WEST, 0, 0], 0, draw, o),
  south = (id, draw, o) => piece(id, [0, 0, SOUTH], 0, draw, o);
/** long grass on the dunes, thickest on their backs */
const grass = (out) => {
  const r = dice(23);
  for (const [cx, cz, a, b, n] of [
    [18.4, -7.6, 2.4, 3.6, 18],
    [-4.8, 18.7, 2.2, 0.6, 10],
    [-21, 12.4, 1.8, 1.4, 8],
    [5.8, 18.8, 1.6, 0.5, 7],
  ])
    // prettier-ignore
    for (let i = 0; i < n; i++) {
      const t = r() * 6.28,
        q = Math.sqrt(r()),
        x = cx + Math.cos(t) * a * q,
        z = cz + Math.sin(t) * b * q;
      F.tuft(out, x, sandAt(x, z), z, r.in(0.45, 0.95), r.of([C.leaf2, C.dry, C.leaf, C.dry2]), i + cx);
    }
};
export const CITY = {
  id: 'malibu',
  sky: SKY,
  arena: 'twin',
  bowl: P.BOWL_AT,
  room: P.ROOM,
  box: P.BOX,
  // the sand is wet as far as the water runs up
  tread: (x, z, y, s) => (s !== 'sand' ? null : y < SHORE.sea - 0.02 ? 'shallow-water' : y < SHORE.sea + 0.05 ? 'sand-wet' : 'sand-dry'),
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
  low: -0.7,
  wade: (x, z, y) => (y < SHORE.sea && z < -13.4 ? Math.max(0.48, 1 + (z + 13.4) * 0.42) : shallows(x, z, y)),
  surf: {
    sand: { label: 'the sand', mat: 'pave', floor: 'carpet', call: false },
    board: { label: 'a surfboard', mat: 'wood', call: false },
    boat: { label: 'a boat', mat: 'wood', call: false },
    tower: { label: 'the tower', mat: 'wood', call: false },
    post: { label: 'a post', mat: 'metal', call: false },
    net: { label: 'the net', mat: 'cloth', call: false },
    van: { label: 'the van', mat: 'body', call: false },
    shed: { label: 'the boat shed', mat: 'planks', call: false },
  },
  items: [
    all('sand', (out) => (bed(out, -28, 52, -20, 20), out.hardBox([-23.5, -0.55, 16], [4, 1, 8], { s: 'sand' }))), // the corner behind the trail has a firm floor
    all('east point', pointWalk),
    south('road', T.road),
    at('steps', T.steps),
    south('ramp', T.ramp),
    south('rails', Q.rails),
    south('living', Q.living),
    south('lines', Q.lines),
    all('lesson', Y.lesson),
    all('stand', Y.stand),
    all('deck', B.deck),
    all('drifts', B.drifts),
    all('surf school', B.school),
    all('masts', B.masts),
    all('round', B.round),
    at('tower', B.tower),
    at('court', B.court),
    at('hut', H.hut),
    south('shade', H.shade),
    at('van', van),
    at('shed', T.shed),
    piece('rack', [13.5, 0, 6.5], -48, T.rack),
    at('bus', T.bus),
    at('kites', T.kites),
    piece('truck', [18.4, sandAt(18.4, -11.0), -11.0], 172, (out) =>
      car(out, { c: '#ffce3a', kind: 'pickup', c2: '#ffd95e', lights: 1 }),
    ),
    all('pole', (out) => B.pole(out, [-5.5, -7.6], [-11.7, -10.6, 4.0])),
    south('cars', Q.parked),
    south('cars far off', (out) => Q.others(out, 30, 999), { cell: 'far' }),
    all('palms', X.palms),
    west('cypresses', (out) => (X.cypresses(out), X.carpets(out))),
    all('things', X.things),
    south('lot', X.ground),
    south('post', X.post),
    south('mural', X.mural),
    all('back of the shed', N.shedBack),
    west('lookout', N.lookout),
    west('trailhead', N.trailhead),
    west('pools', N.pools),
    all('hollow', hollow),
    all('seat on the roof', seat),
    all('roof top', N.roofTop),
    all('nest', N.nest),
    south('bicycles', N.lot),
    south('grove', N.grove, { cell: 'far' }),
    all('logs', K.logs),
    piece('shelter', [-15.8, 0, 15.6], 150, K.shelter),
    piece('serpent', [-13.4, sandAt(-13.4, -1.0), -1.0], 24, K.serpent),
    piece('castle', [-4.7, sandAt(-4.7, -7.8), -7.8], 14, K.castle),
    piece('dory', [13.0, 0, -1.9], 63, (out) => K.dory(out)),
    all('kelp', K.kelp),
    west('headland', R.headland),
    west('ledge', R.ledge),
    west('cove', R.cove),
    west('scrub', R.scrub),
    all('grass', grass),
    all('fence', F.fence),
    west('point', (out) => (R.point(out), F.strand(out)), { cell: 'far' }),
    all('creek', F.creek),
    south('bank', (out) => (F.bank(out), F.houses(out), T.poles(out), X.palmsFar(out)), { cell: 'far' }),
    all('along', F.along, { cell: 'far' }),
    all('far away', (out) => (F.mountains(out), F.sails(out)), { cell: 'far' }),
  ],
};
