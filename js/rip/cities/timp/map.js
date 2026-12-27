// Mount Timpanogos as plain data: all its pieces, and the numbers a place needs. Pure, runs in node: tests/city-timp.test.mjs walks about in it.
import { piece } from '../kit/build.js';
import { H } from './beds.js';
import { SKY } from './look.js';
import * as P from './plan.js';
import { land } from './land.js';
import { cavern } from './cavern.js';
import { trees } from './nature.js';
import { water } from './water.js';
import * as camp from './camp.js';
import * as lake from './lake.js';
import * as top from './top.js';
import * as wild from './wild.js';
import { meadow, flowers } from './meadow.js';
import { letter, besides } from './letter.js';
import { massif, valley, woods } from './far.js';
import { FOLK } from './people.js';
const whole = (id, draw, o) => piece(id, [0, 0, 0], 0, draw, { surf: 'rock', ...o }),
  at = (id, draw, o) => piece(id, P.AT[id].at, P.AT[id].rot, draw, { surf: 'cloth', ...o }),
  far = (id, draw) => whole(id, draw, { cell: 'far', zone: 'far' });
/** [x, z, a aspen f fir, height, seed]. The camp stands in a clearing: thick behind it, thin to the west where the wall looks in */
const TREES = [
  // the east, where one comes in
  [44.6, 14.6, 'a', 7.4], [46.6, 14.9, 'f', 8.6], [45.8, 17.6, 'a', 8.2], [46.8, 8.6, 'a', 7.8], [45.0, 6.0, 'f', 7.2], [46.4, 3.4, 'a', 8.4], [44.2, 1.0, 'a', 7.0], [46.6, -1.6, 'f', 9.0], [44.8, -3.6, 'a', 7.6],
  [46.0, -10.0, 'a', 8.0], [43.2, -9.4, 'f', 7.6], [45.4, -13.6, 'a', 7.4],
  // the south, behind the stand and the tent
  [42.0, 18.2, 'f', 8.8], [40.0, 17.0, 'a', 7.8], [38.9, 18.8, 'a', 8.4], [33.2, 18.6, 'a', 8.2], [31.6, 19.0, 'f', 9.2], [27.0, 18.6, 'a', 7.6], [24.6, 17.2, 'f', 8.0], [34.6, 15.6, 'a', 6.6], [27.4, 15.4, 'a', 7.0],
  // the north, along the creek and beyond
  [40.8, -12.6, 'a', 8.4], [38.4, -10.6, 'a', 7.2], [36.6, -13.8, 'f', 9.0], [34.0, -12.2, 'a', 7.8], [32.8, -15.4, 'a', 8.4], [41.0, -8.8, 'a', 6.8], [35.2, -9.4, 'a', 6.4],
  // in the clearing. The white letter over the goats is only to be guessed at between them
  [42.4, -5.9, 'a', 7.0], [41.0, -2.9, 'a', 7.6], [41.4, 3.6, 'a', 7.2], [28.2, 1.6, 'a', 6.8], [22.7, 4.3, 'a', 6.6], [24.6, 6.0, 'a', 6.2], [22.6, 10.4, 'f', 6.4],
  // on the ledges and round the meadow
  [18.4, 8.8, 'f', 4.2], [18.3, 1.4, 'a', 4.4], [15.4, 13.2, 'f', 5.4], [13.4, 15.0, 'a', 4.8], [16.0, -11.2, 'f', 5.0], [7.8, 13.8, 'f', 4.8], [6.6, -13.2, 'f', 5.2], [6.9, -11.6, 'a', 4.4],
  // on the open slope with the first climb, never so that they hide the camp
  [18.0, -17.0, 'f', 4.6], [29.6, -16.4, 'a', 5.6], [30.2, -19.4, 'f', 5.4], [18.8, -25.0, 'f', 5.2], [23.6, -25.6, 'a', 5.2], [27.6, -24.6, 'f', 4.8], [13.9, -24.2, 'f', 4.0], [33.0, -18.6, 'a', 6.4], [8.4, -21.0, 'f', 3.6],
  // by the lake they are small and bent
  [-13.4, -10.4, 'f', 3.6], [-14.0, -8.8, 'f', 2.8], [-12.9, 4.6, 'f', 3.0], [-12.8, 11.4, 'f', 3.8], [-11.8, 14.0, 'f', 3.2], [-4.8, 12.9, 'f', 3.0], [1.0, -10.2, 'f', 3.4], [7.8, 22.0, 'f', 3.4], [2.6, 22.4, 'f', 2.8],
  // before the gully with the letter, so that one has to go and look
  [-1.4, -28.8, 'f', 4.6], [-9.4, -28.4, 'f', 5.0], [0.4, -30.8, 'f', 3.8], [-0.2, -26.6, 'f', 3.0],
].map(([x, z, k, h], i) => [x, z, k, h, i + 3]); // prettier-ignore
export const CITY = {
  id: 'timp',
  sky: SKY,
  arena: 'hill',
  bowl: P.BOWL_AT,
  room: P.ROOM,
  box: P.BOX,
  low: -0.6,
  edge: P.EDGE,
  spawn: P.SPAWN,
  doors: P.DOORS,
  seats: P.SEATS,
  stands: P.STANDS,
  paths: P.PATHS,
  stand: P.STAND,
  folk: FOLK,
  wade: P.wade,
  // stones on the trail, grass round the camp
  tread: (x, z, y, s) => (P.wade(x, z, y) < 1 ? 'shallow-water' : s === 'earth' ? (y < 1.5 ? 'grass' : 'gravel') : s === 'snow' ? 'sand-dry' : null),
  flow: P.flow,
  hide: P.HIDE,
  heroAt: P.HERO_AT,
  riplordAt: P.RIPLORD_AT,
  /** gold leaves in the camp, now and then */
  falls: [{ at: [34, 6.5, 5], size: [22, 7, 20], n: 60, c: ['#e6c14c', '#d9a838', '#a9b84a'] }],
  surf: {
    rock: { label: 'the rock', mat: 'stone', call: false },
    earth: { label: 'the ground', mat: 'pave', call: false },
    snow: { label: 'the snow', mat: 'snow', floor: 'carpet', call: false },
    cave: { label: 'the wall of the cave', mat: 'stone', call: false },
    log: { label: 'a log', mat: 'wood', call: false },
  },
  items: [
    whole('mountain', land, { cell: '1,1' }),
    whole('caves', cavern, { cell: '1,1' }),
    far('massif', massif),
    far('valley', valley),
    far('woods', woods),
    whole('water', water, { cell: '1,1' }),
    at('ranger', camp.ranger),
    at('tent1', (out) => camp.dome(out, 1.35, 1.5, '#f07a3a', '#fff1d6')),
    at('tent2', (out) => camp.dome(out, 1.5, 1.62, '#d9402f', '#ffd56b', { mat: '#4a63a8', lit: 1 })),
    at('fire', camp.fire),
    whole('fireside', camp.fireside, { cell: '2,2', surf: 'wood' }),
    at('box', camp.locker, { surf: 'metal' }),
    at('board', camp.board, { surf: 'wood' }),
    at('shop', camp.shop, { surf: 'wood' }),
    at('table', camp.table, { surf: 'wood' }),
    whole('trail 1', wild.first, { cell: '1,1', surf: 'log' }),
    whole('trail 2', wild.second, { cell: '1,2' }),
    whole('trail 3', wild.third, { cell: '0,1' }),
    whole('trail 4', wild.fourth, { cell: '0,0' }),
    whole('trail 5', wild.fifth, { cell: '-1,1' }),
    whole('slopes', wild.slopes, { cell: '1,1' }),
    whole('brim', wild.brim, { cell: '1,1' }),
    whole('hammock', (out) => camp.hammock(out, [41.0, 1.55, -2.9], [42.4, 1.55, -5.9]), { cell: '2,1' }),
    whole('camp things', camp.around, { cell: '2,2', surf: 'wood' }),
    whole('meadow', meadow, { cell: '1,1' }),
    whole('flowers', flowers, { cell: '1,1' }),
    at('hut', lake.hut, { surf: 'rock' }),
    whole('bowl side', lake.bowlSide, { cell: '0,2' }),
    whole('shore', lake.shoreSide, { cell: '0,1' }),
    whole('letter', letter, { cell: '0,0' }),
    whole('letter side', besides, { cell: '0,0' }),
    whole('goat side', top.goatSide, { cell: '0,0' }),
    whole('snow side', top.snowSide, { cell: '0,2' }),
    whole('ridge', top.ridge, { cell: '-1,1' }),
    whole('summit', top.summit, { cell: '-1,1' }),
    at('shelter', top.shelter, { surf: 'metal' }),
    at('lost', top.lost),
    ...trees('tree', TREES),
  ],
};
export { H };
