// The trail over the sound as plain data: all its pieces, and the numbers a place needs. Pure, runs in node: tests/city-seattle.test.mjs walks along it.
import { piece } from '../kit/build.js';
import { pier } from './pier.js';
import { street, streetTrees } from './street.js';
import { park, deckTrees } from './park.js';
import { onShore } from './pier-plan.js';
import { SKY } from './look.js';
import * as P from './plan.js';
import { FOLK } from './people.js';
import { land, water, SEA } from './ground.js';
import * as F from './forest.js';
import * as W from './wood.js';
import * as A from './far.js';
import * as T from './things.js';
const BEACH = new Set(['drift', 'boom', 'on the beach', 'stairs']);
/** what is drawn together: the beach, the wood in the west, the wood in the east. Few large parts: from the trail one sees through all of it anyhow */
const part = (i) =>
  i.cell === 'far'
    ? i
    : { ...i, cell: BEACH.has(i.id) ? 'beach' : parseInt(i.cell ?? '0') >= 1 || i.at[0] > 20 ? 'east' : 'west' };
const all = (id, draw, o) => piece(id, [0, 0, 0], 0, draw, o),
  /** something that grows: the square of the ground it stands on decides when it is drawn */
  grown = ({ id, at: [x, z], draw }) => ({ ...all(id, draw, { surf: 'wire' }), cell: Math.floor((x + 21) / 24) + ',' + Math.floor((z + 47) / 26) }); // prettier-ignore
export const CITY = {
  id: 'seattle',
  sky: SKY,
  arena: 'track',
  bowl: P.BOWL_AT,
  room: P.ROOM,
  box: P.BOX,
  // needles and earth in the wood, pebbles on the shore
  tread: (x, z, y, s) => (y < SEA - 0.03 ? 'shallow-water' : s !== 'earth' ? null : y < SEA + 1.4 ? 'gravel' : 'grass'),
  edge: P.EDGE,
  flow: onShore,
  spawn: P.SPAWN,
  doors: P.DOORS,
  seats: P.SEATS,
  stands: P.STANDS,
  paths: P.PATHS,
  stand: P.STAND,
  hide: P.HIDE,
  heroAt: P.HERO_AT,
  folk: FOLK,
  low: -17,
  surf: {
    earth: { label: 'the trail', mat: 'pave', floor: 'carpet', call: false },
    bark: { label: 'a tree', mat: 'wood', call: false },
    log: { label: 'a log', mat: 'wood', call: false },
  },
  items: [
    ...[
      all('land', land),
      all('water', water),
      all('boards', W.deck),
      all('bridge', W.bridge),
      all('stairs', W.flights),
      all('giants', W.giants),
      all('drift', W.drift),
      all('boom', W.boom),
      all('cedar steps', W.climb),
      all('platform', T.platform),
      piece('trailhead', P.G.map.at, P.G.map.rot, T.trailhead),
      piece('stand', P.G.stand.at, P.G.stand.rot, T.stand),
      all('lookout', T.lookout),
      all('sign posts', T.posts),
      all('on the beach', T.beach),
      all('in the wood', T.wood),
      grown({ id: 'big cedar', at: [P.CEDAR.x, P.CEDAR.z], draw: F.cedar }),
      ...F.giants.map(grown),
      all('madronas', F.madronas, { surf: 'wire' }),
      all('maples', F.maples, { surf: 'wire' }),
      ...F.strewn,
      all('stones', F.stones),
    ].map(part),
    all('Seattle waterfront', pier, { cell: 'pier' }),
    all('on the promenade', park, { cell: 'pier' }),
    all('Alaskan Way', street, { cell: 'street' }),
    ...deckTrees,
    ...streetTrees,
    all('ranks', F.ranks, { cell: 'far', surf: 'wire' }),
    all('beyond', A.beyondBanks, { cell: 'far' }),
    all('far away', (out) => (A.islands(out), A.mountain(out), A.city(out), A.mist(out)), { cell: 'far' }),
  ],
};
