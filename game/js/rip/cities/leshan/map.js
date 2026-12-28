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
/** corners that fell together leave a face without a direction, and it would be black: they get that of their triangles */
const lit = (draw) => (out, ...q) => {
    draw(out, ...q);
    for (const { p, n, i } of Object.values(out.geo))
      for (let t = 0; t < i.length; t += 3) {
        const [a, b, c] = [i[t] * 3, i[t + 1] * 3, i[t + 2] * 3];
        if ([a, b, c].every((k) => n[k] || n[k + 1] || n[k + 2])) continue;
        const [ux, uy, uz, vx, vy, vz] = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2], p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]],
          m = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx],
          l = Math.hypot(...m);
        if (l > 1e-9) for (const k of [a, b, c]) if (!(n[k] || n[k + 1] || n[k + 2])) for (let e = 0; e < 3; e++) n[k + e] = m[e] / l;
      }
  }, // prettier-ignore
  all = (id, draw, o) => piece(id, [0, 0, 0], 0, lit(draw), { surf: 'rock', ...o });
export const CITY = {
  id: 'leshan', sky: SKY, arena: 'round', bowl: P.BOWL_AT, room: P.ROOM, box: P.BOX, low: P.Y.bed, edge: P.EDGE, spawn: P.SPAWN, doors: P.DOORS, seats: P.SEATS, stands: P.STANDS, paths: P.PATHS, folk: FOLK, hide: P.HIDE, heroAt: P.HERO_AT, stand: P.STAND, wade: P.wade, water: P.water,
  flow: P.flow,
  tread: (x, z, y) => (y < -0.12 && z > 0 ? 'shallow-water' : null),
  surf: { river: { label: 'the river', mat: 'stone', call: false }, rock: { label: 'the rock', mat: 'stone', call: false }, earth: { label: 'the hill', mat: 'stone', call: false }, tile: { label: 'the roof', mat: 'stone', call: false } },
  items: [
    all('buddha', buddha, { cell: 'buddha' }),
    all('west cliff', K.west, { cell: 'west' }),
    all('east cliff', K.east, { cell: 'east' }),
    all('valley', K.round, { cell: 'round' }),
    all('feet', V.feet, { cell: 'feet' }), all('turns', V.turns, { cell: 'west' }), all('tunnel', V.tunnel, { cell: 'gal' }), all('gallery', V.gallery, { cell: 'gal' }), all('old road', V.old, { cell: 'gal' }),
    all('top', T.ground, { cell: 'top' }), all('west terrace', T.west, { cell: 'top' }), all('east terrace', T.eastTop, { cell: 'top' }), all('temple', T.court, { cell: 'temple' }),
    ...['quay', 'bridge', 'tea', 'courtyard', 'lane', 'houses', 'pier', 'boats'].map((k) => all(k, G[k], { cell: k === 'bridge' ? 'gal' : k === 'tea' || k === 'courtyard' ? 'tea' : 'village' })),
    treeAt('old tree', 40, -1, 10.5, 10, '#3f6f44', '#7f9c44', { y: P.Y.q, seed: 11 }),
    treeAt('ginkgo', P.TREE.x, P.TREE.z, 8.6, 10.5, C.gold, C.gold2, { y: P.Y.c, seed: 8 }),
    all('bed', F.bed, { cell: 'bed', surf: 'river' }),
    all('woods', F.woods, { cell: 'woods' }),
    all('far shore', F.shore, { cell: 'far', zone: 'far' }),
  ],
}; // prettier-ignore
