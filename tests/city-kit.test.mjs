// The kit of the cities: every piece once, in a toy square. Nothing broken in the shapes, walls are where they are drawn, one can climb.
import assert from 'node:assert/strict';
import { plan, wall, spot, paths } from '../game/js/rip/cities/kit/plan.js';
import * as D from '../game/js/rip/cities/kit/draw.js';
import * as B from '../game/js/rip/cities/kit/build.js';
import * as T from '../game/js/rip/cities/kit/things.js';
import * as F from '../game/js/rip/cities/kit/ground.js';
import { check } from '../game/js/rip/cities/kit/check.js';
const { piece } = B,
  SIGNS = { hello: { w: 2, h: 0.5, k: 200, draw() {} } },
  sign = D.signer(SIGNS),
  G = plan({ north: wall([-6, -7], [6, -7], 3.6), east: wall([7, -6], [7, 6], 3), shop: wall([-7, 6], [-7, -6], 3.2) });
// ---- the plan: right is right as you look at a front
assert.deepEqual(G.at('north', 1, 2).map(Math.round), [1, 0, -5]);
assert.deepEqual(G.at('east', 1, 2).map(Math.round), [5, 0, 1]);
assert.ok(Math.abs(G.facing('shop', 0, 1).yaw - Math.PI / 2) < 1e-9);
const hole = [-1, 1, 1, 2.6],
  arch = [2, 0, 4, 3, 0.8];
const CITY = {
  id: 'toy',
  sky: { sun: [20, 50] },
  bowl: { x: 0, z: 0, yaw: Math.PI / 2 },
  room: { min: [-4, 0, -4.6], max: [4, 4.2, 4.6] },
  box: { min: [-8, 0, -8], max: [8, 8, 8] },
  edge: [[-7.2, -7.4], [9.8, -7.4], [9.8, 7], [-7.2, 7]], // prettier-ignore
  spawn: { x: 0, y: 0, z: 5.5, yaw: Math.PI },
  doors: { leave: { x: 0, y: 0, z: 6.9, yaw: Math.PI, r: 1.3, go: ['tour', {}] } },
  stand: { x: -5, y: 0, z: 3, yaw: Math.PI / 2 },
  heroAt: { x: 0, y: 0, z: -3, yaw: 0 },
  hide: { x: 6, y: 0.8, z: -6, r: 1.2, words: 'Look' },
  seats: [G.stand('b1', 'bench', 'north', -3.5, 0.8, { h: 0.43 })],
  stands: [spot('a', 'bowl', -2, 0, 1.57), spot('b', 'bowl', 2, 0, -1.57)],
  paths: paths([[0, 5], [-3, 3], [3, 3], [-3, -3]], [[0, 1], [0, 2], [1, 3]]), // prettier-ignore
  items: [
    piece('ground', [0, 0, 0], 0, (o) => {
      F.ground(o);
      F.paving(o, -4, -4, 4, 4, { half: 1 });
      F.strip(o, [[-5, 5], [0, 5.5], [5, 5]], -0.4, 0.4, '#ffffff'); // prettier-ignore
      F.kerb(o, F.circle(5, -4, 1, 8), 0.12, 0.14, '#d8c2ae', { closed: 1 });
      D.ring(o, 0, 0, 1.4, 2, '#d8b79c', 0.01, { n: 12, gap: 0.02 });
    }),
    piece('north', G.north.at, G.north.rot, (o, it) => {
      B.shell(o, 12, 3.6, 5, { c: '#d9748a', holes: [hole, arch], rooms: [[-5.5, -2.5, 2.6, 1.2]], parapet: 0.5, l: 1, r: 1 }); // prettier-ignore
      o.in(-4, 0, 0, 0, (q) => D.inside(q, -1.5, 1.5, 2.6, 1.2, '#f7b25a'));
      D.goods(o, -5.4, -2.6, 1, -1, 'bjtovsk_');
      B.windowIn(o, hole, { shutters: '#3f6fae', curtain: '#fff1d6' });
      B.doorIn(o, arch, { glazed: 0.4 });
      B.surround(o, arch, 0.14, '#fff1d6', { key: 1 });
      B.awning(o, 1.5, 4.5, 3.3, 0.4, 1, ['#f2552c', '#fff1d6']);
      B.balcony(o, -1.2, 1.2, 2.9, { rings: 1 });
      B.bands(o, -6, 6, [[3.4, 0.2, 0.15, '#fff1d6']]);
      assert.ok(sign(o, 'hello', 0, 0.5, 0.02, 1.2, { board: '#1e1b45' }) > 0.29, it.id);
    }),
    piece('east', G.east.at, G.east.rot, (o) => B.shell(o, 12, 3, 4, { c: '#d99a3e', parapet: 0, holes: [[-1, 0, 1, 2.2]] })), // prettier-ignore
    piece('shop', G.shop.at, G.shop.rot, (o) => B.shell(o, 12, 3.2, 4, { c: '#7fb09a', parapet: 0.4 })),
    piece('stairs', [4.4, 0, -2.2], -90, (o) => B.stairs(o, 1.2, 10, { rise: 0.3, go: 0.26, rail: 'l' })),
    piece('things', [0, 0, 0], 0, (o) => {
      T.table(o, -5.5, 5.8);
      T.chair(o, -5.5, 5.1, 0);
      T.stool(o, -4.6, 5.8);
      T.parasol(o, -5.5, 5.8);
      T.bench(o, 4.8, 6.2, Math.PI);
      T.lampPost(o, 6, 5, { arms: 2 });
      T.bush(o, 5, T.pot(o, 5, -4, { r: 0.3 }), -4, 0.3, { bloom: '#e8447a' });
      T.hedge(o, [[-6.6, -6], [-6.6, -5]]); // prettier-ignore
      for (const k of ['daisy', 'ball', 'spike', 'big']) T.bunch(o, -6.4, 0, 4, '#e8447a', { kind: k });
      T.crate(o, 6.2, -4.6, 0.8, 0.8, 0.8, { fill: '#ff8f5e' });
      T.easel(o, -6, 1, 1.5, 0.6, 0.9, '#7a4a3c', (q, z) => sign(q, 'hello', 0, 0.5, z(0.5), 0.5));
      T.bulbs(o, [-6, 3, 6], [6, 3, 6], 0.4, 8);
      D.washing(o, [-6, 2.6, -6], [-2, 2.6, -6], 'tshk');
      D.lantern(o, 0, 3, 6);
      D.pool(o, 0, 0.01, 6, 1, 1);
      D.steam(o, 0, 1, 6);
      T.planter(o, -6.3, -2, 1, 'fern');
      T.bicycle(o, -6.2, -3.6, { yaw: 1.57 });
    }),
    piece('far', [0, 0, 0], 0, (o) => (F.farHouses(o, [[0, 20, 8, 6, 7, 180, '#d9a67c'], [12, 20, 8, 6, 5, 180, '#d9a67c', { roof: '#b87268' }]]), F.hills(o, [[150, 12, '#a78bb0', 2]])), { cell: 'far' }), // prettier-ignore
    T.treeAt('tree', -6, 5, 3, 7),
  ],
};
const { bad, got, text } = check(CITY, {
  ways: { 'up the stairs and onto the roof': [[4.0, -2.2], [[7.2, -2.2, 3]]] }, // prettier-ignore
  wander: 6,
});
console.log(text, got);
assert.deepEqual(bad, []);
// ---- the kit's own check complains when it should
const worse = check({ ...CITY, stands: [spot('in the wall', 'x', 0, -9)], paths: paths([[0, 5], [0, -9]], []) }, { wander: 0 }).bad; // prettier-ignore
assert.ok(worse.length >= 3, worse.join('\n'));
