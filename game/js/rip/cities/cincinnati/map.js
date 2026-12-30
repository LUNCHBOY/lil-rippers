import { piece } from '../kit/build.js';
import { SKY } from '../mexico/look.js';
import { FOLK } from './people.js';
import * as P from './plan.js';
import { garden, hillsides, trees } from './garden.js';
import { house, station, shop, deck, gate } from './buildings.js';
import { lake } from './lake.js';
import { habitat } from './animals.js';
import { NORTH } from './north.js';
import { EDGE, SEATS } from './north-plan.js';
export const CITY = {
  id: 'cincinnati',
  arena: 'table',
  sky: { ...SKY, sun: [-33, 44], glow: '#fff0bb', lit: '#fff5df', hazeFar: '#b8dace', rich: 0.72 },
  bowl: P.BOWL,
  room: { min: [-4.4, 0, -4.4], max: [4.4, 5, 4.4] },
  box: { min: [-25, -1, -78], max: [25, 16, 20] },
  edge: EDGE,
  spawn: P.SPAWN,
  doors: P.DOORS,
  stands: P.STANDS,
  seats: SEATS,
  paths: P.PATHS,
  stand: P.STAND,
  hide: P.HIDE,
  heroAt: P.HERO,
  riplordAt: P.LORD,
  folk: FOLK,
  items: [
    piece('spring garden', [0, 0, 0], 0, garden),
    piece('Ohio hills', [0, 0, 0], 0, hillsides, { cell: 'far' }),
    piece('Elephant House', [0, 0, -15.1], 0, house),
    piece('train bridge', [0, 0, 10.85], 0, station),
    piece('ticket gate', [0, 0, 17.35], 180, gate),
    piece('Treetop Toys', [-10.75, 0, 9], 90, shop),
    piece('giraffe deck', [11.52, 0, 0], 0, deck),
    piece('Swan Lake', [0, 0, 0], 0, lake),
    piece('habitats', [0, 0, 0], 0, habitat),
    ...NORTH,
    ...trees(),
  ],
};
