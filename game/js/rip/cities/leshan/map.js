import { piece } from '../kit/build.js';
import { SKY, C } from './look.js';
import * as P from './plan.js';
import * as K from './cliff.js';
import { buddha } from './buddha.js';
import * as V from './ways.js';
import * as T from './top.js';
import * as G from './village.js';
import * as F from './far.js';
import { FOLK } from './people.js';
import { treeAt } from '../kit/things.js';
const all = (id, draw, o) => piece(id, [0, 0, 0], 0, draw, { surf: 'rock', ...o });
export const CITY = {
  id: 'leshan', sky: SKY, arena: 'round', bowl: P.BOWL_AT, room: P.ROOM, box: P.BOX, low: P.Y.bed, edge: P.EDGE, spawn: P.SPAWN, doors: P.DOORS, seats: P.SEATS, stands: P.STANDS, paths: P.PATHS, folk: FOLK, hide: P.HIDE, heroAt: P.HERO_AT, stand: P.STAND, wade: P.wade, water: P.water,
  flow: P.flow,
  surf: { river: { label: 'the river', mat: 'stone', call: false }, rock: { label: 'the rock', mat: 'stone', call: false }, earth: { label: 'the hill', mat: 'stone', call: false }, tile: { label: 'the roof', mat: 'stone', call: false } },
  items: [
    all('buddha', buddha, { cell: 'buddha' }),
    all('west cliff', K.west, { cell: 'west' }),
    all('east cliff', K.east, { cell: 'east' }),
    all('valley', K.round, { cell: 'round' }),
    all('feet', V.feet, { cell: 'feet' }), all('turns', V.turns, { cell: 'west' }), all('tunnel', V.tunnel, { cell: 'gal' }), all('gallery', V.gallery, { cell: 'gal' }), all('old road', V.old, { cell: 'gal' }),
    all('top', T.ground, { cell: 'top' }), all('west terrace', T.west, { cell: 'top' }), all('east terrace', T.eastTop, { cell: 'top' }), all('temple', T.court, { cell: 'temple' }),
    ...['quay', 'bridge', 'tea', 'courtyard', 'lane', 'houses', 'pier', 'boats'].map((k) => all(k, G[k], { cell: k === 'bridge' ? 'gal' : k === 'tea' || k === 'courtyard' ? 'tea' : 'village' })),
    treeAt('old tree', 40, -1, 10.5, 10, '#3f6f44', '#7f9c44', { y: P.Y.q, seed: 4 }),
    treeAt('ginkgo', P.TREE.x, P.TREE.z, 8.6, 10.5, C.gold, C.gold2, { y: P.Y.c, seed: 8 }),
    all('bed', F.bed, { cell: 'bed', surf: 'river' }),
    all('woods', F.woods, { cell: 'woods' }),
    all('far shore', F.shore, { cell: 'far', zone: 'far' }),
  ],
}; // prettier-ignore
