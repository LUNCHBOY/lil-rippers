// The museum as plain data. Pure, runs in node: tests/city-met.test.mjs walks through it.
// Every piece belongs to a room, its cell: what no opening shows from where one stands is not drawn (zones.js).
import { piece } from '../kit/build.js';
import { SKY, INDOOR } from './look.js';
import * as P from './plan.js';
import * as R from './rooms.js';
import { FOLK } from './people.js';
import * as E from './egypt.js';
import * as H from './hall.js';
import { musicThings } from './music.js';
import * as G from './greek.js';
import * as K from './knights.js';
import { gallery } from './samurai.js';
import { kidsThings } from './kids.js';
import { worksThings } from './works.js';
import { THINGS as STAND, avenue, park } from './stand.js';
const THINGS = {
  ...STAND,
  egypt: (out) => (E.temple(out), E.water(out), E.boat(out), E.scaffold(out), E.hallThings(out), E.above(out)),
  small: E.small,
  hall: H.hallThings,
  stairs: H.stairThings,
  entry: H.entryThings,
  cafe: H.cafeThings,
  music: musicThings,
  greek: G.courtThings,
  vases: G.vasesThings,
  store: G.storeThings,
  knights: K.knightsThings,
  samurai: gallery,
  crypt: K.cryptThings,
  kids: kidsThings,
  works: worksThings,
};
const all = (id, draw, cell) => piece(id, [0, 0, 0], 0, draw, { cell });
export const CITY = {
  id: 'met',
  sky: SKY,
  indoor: INDOOR,
  arena: 'gaps',
  bowl: P.BOWL_AT,
  room: P.ROOM,
  box: P.BOX,
  edge: P.EDGE,
  spawn: P.SPAWN,
  doors: P.DOORWAYS,
  seats: P.SEATS,
  stands: P.STANDS,
  paths: P.PATHS,
  stand: P.STAND,
  folk: FOLK,
  heroAt: P.HERO_AT,
  riplordAt: P.RIPLORD_AT,
  items: [
    ...Object.keys(P.ROOMS).map((k) => all('room ' + k, R[k], k)),
    ...Object.keys(THINGS).map((k) => all('things ' + k, THINGS[k], k)),
    all('avenue', avenue, 'far south'),
    all('park', park, 'far east'),
  ],
};
