import { dice, floorOn, rect, ring, disc, beam, cloth, cable, tone } from '../kit/draw.js';
import { treeAt, lampPost, bench, bush, pot, crate } from '../kit/things.js';
import { ground, paving, hills } from '../kit/ground.js';
import { sign } from './signs.js';
const { sin, cos, abs, PI } = Math;
export const petals = ['#ff5240', '#ffe479', '#f54882', '#ff9548', '#fff3c7'];
export const leaves = ['#337058', '#77a046', '#96b851', '#449962'];
// x, z, and how much taller than the others: the first one hangs over two footpaths
const trunks = [
  [-5.9, 5.75, 1],
  [5.9, 5.75],
  [-5.7, -5.45],
  [5.7, -5.45],
  [-10.55, -11.6],
  [8.9, 13.45],
  [-9.2, 14.4],
  [-12, 3.6],
  [13.65, 6.35],
];
/** big ones that give shade behind the Elephant House */
export const shade = [
  [-19.6, -28.6],
  [19.9, -31.4],
  [6.3, -52.6],
  [20.6, -51.4],
  [-11.2, -73.6],
  [16.8, -72.4],
  [-18.6, -18.4],
  [18.8, -19.6],
];
/** every third tree of the gardens is in blossom: rose and shell pink in turn, so its crown keeps its lumps in the shade as well */
const crownOf = (i) => (i % 3 ? ['#5f9042', '#a3bd53'] : ['#f2a5a6', '#fff0ea']),
  blossom = { tint: '#ffcabd', dab: 0.36, share: 0.45, bloom: '#fff3ec' };
/** the back row moves out by as much as the zoo has grown */
const north = (z) => (z < -10 ? z - 57 : z);
export function trees() {
  const r = dice(147);

  const trees = trunks.map(([x, z, up = 0], i) =>
    treeAt(
      'sycamore-' + i,
      x,
      z,
      5.2 + r() * 2,
      6.3 + r() * 2.9 + up,
      ...crownOf(i),
      { seed: 24 + i, cell: 'trees', surf: 'wire', ...(i % 3 ? null : blossom) },
    ),
  );
  for (let i = 0; i < 33; i++) {
    const a = (i * PI * 2) / 33,
      d = 24 + r() * 6,
      // what grew behind the Elephant House stands behind the northern gardens now
      far = north(sin(a) * d),
      // Keep the grove behind the water and out of the elevated railway.
      byLake = cos(a) * d > 14 && sin(a) * d > 5;
    trees.push(
      treeAt(
        'grove-' + i,
        byLake ? Math.max(25, cos(a) * d + 4) : cos(a) * d,
        byLake && Math.abs(sin(a) * d - 10.85) < 2 ? 14.22 : far,
        6 + r() * 5,
        6 + r() * 7,
        leaves[i % 4],
        i % 6 ? '#99b44d' : '#fed28f',
        { seed: 49 + i, surf: 'wire', cell: 'far', far: 1 },
      ),
    );
  }
  // and along both sides of them
  for (let i = 0; i < 24; i++) {
    const s = i % 2 ? 1 : -1;
    trees.push(
      treeAt('side-' + i, s * (27 + r() * 7), -13 - (i >> 1) * 5.4 - r() * 3, 6 + r() * 5, 6 + r() * 7, leaves[i % 4], i % 5 ? '#99b44d' : '#fed28f', { seed: 91 + i, surf: 'wire', cell: 'far', far: 1 }), // prettier-ignore
    );
  }
  for (const [i, [x, z]] of shade.entries())
    trees.push(treeAt('north-' + i, x, z, 5 + r() * 1.8, 6.2 + r() * 2.4, ...crownOf(i), { seed: 131 + i, cell: 'trees', surf: 'wire', ...(i % 3 ? null : blossom) })); // prettier-ignore
  return trees;
}
export function hillsides(o) {
  const all = (k) => [
    [98 + k, 21, '#8fb3bf', 2],
    [61 + k, 13, '#689797', 4],
    [40 + k, 10, '#568570', 6],
  ];
  hills(o, all(27), { z: -29 });
  for (let i = 0; i < 39; i++) {
    const a = (i * 2 * PI) / 39;
    bush(o, cos(a) * (sin(a) < -0.36 ? 37 : 28) + (i > 0 && i < 6 ? 4 : 0), 1.35, north(sin(a) * 28), 3.8, { c: leaves[i % 4] });
  }
  for (let i = 0; i < 26; i++) bush(o, (i % 2 ? 1 : -1) * 28.4, 1.2, -13 - (i >> 1) * 4.4, 3.7, { c: leaves[(i * 3) % 4] });
}
/** a tulip: three petals closed to a cup, the tips a little apart, and two broad leaves. k: how large */
export function tulip(o, x, y, z, h, c, k = 1.3) {
  const m = { m: 'thin', s: null },
    turn = x * 7 + z * 5,
    at = (a, r, v) => [x + sin(a) * r * k, y + h + v * k, z + cos(a) * r * k];
  o.rod([x, y, z], [x, y + h, z], 0.016, { ...m, c: '#45834b', open: 1, seg: 3, far: 1 });
  for (let i = 0; i < 3; i++) {
    const a = turn + i * 2.094;
    o.poly([at(a, 0.01, -0.05), at(a + 1.05, 0.088, 0.015), at(a + 0.8, 0.098, 0.1), at(a + 0.3, 0.092, 0.15), at(a - 0.25, 0.09, 0.155), at(a - 0.8, 0.098, 0.1), at(a - 1.05, 0.088, 0.015)], { ...m, c: tone(c, [0.12, 0.05, -0.03][i]), two: 1, back: tone(c, -0.3) }); // prettier-ignore
  }
  for (const s of [-1, 1]) {
    const [u, v] = [sin(turn + s * 1.4), cos(turn + s * 1.4)],
      leaf = (r, t, w) => [x + (u * r + v * w) * k, y + h * t, z + (v * r - u * w) * k];
    o.poly([leaf(0, 0, -0.015), leaf(0.1, 0.45, -0.05), leaf(0.19, 0.95, 0), leaf(0.1, 0.45, 0.05), leaf(0, 0, 0.015)], { ...m, c: s > 0 ? '#93bc48' : '#509647', two: 1 }); // prettier-ignore
  }
}
export function bed(o, x, z, a, b, seed) {
  const r = dice(seed);
  // Elliptic beds with a narrow brick coping.
  o.in(x, 0, z, 0, (q) => {
    floorOn(q, disc(0, 0, a, 28, b), '#683941', 0.171);
    for (let i = -1; i <= 1; i++)
      q.hard({ t: 'cyl', c: q.P(i * (a - b), 0.083, 0), r: b * 0.95, h: 0.083 }, { s: 'stone' });
    const pt = (i, y) => [a * cos((i * PI) / 14), y, b * sin((i * PI) / 14)];
    for (let i = 0; i < 28; i++) {
      q.poly([pt(i, 0), pt(i, 0.18), pt(i + 1, 0.18), pt(i + 1, 0)], {
        m: 'wall',
        s: null,
        c: i % 2 ? '#ad543f' : '#bc6645',
        two: 1,
      });
      q.rod(pt(i, 0.17), pt(i + 1, 0.17), 0.062, { m: 'wall', s: null, c: '#ffd59c', seg: 5, open: 1 });
    }
    for (let i = 0; i < 6; i++)
      bush(q, a * 0.48 * cos(i * 1.047), 0.21, b * 0.42 * sin(i * 1.047), 0.17 + r() * 0.046, { c: leaves[i % 4], foot: 0.165 });
    // two rings of tulips, each in one colour
    for (let i = 0; i < 30; i++) {
      const out = i < 18,
        u = out ? (i * PI) / 9 + 0.2 * r() : ((i - 18) * PI) / 6 + 0.3 * r(),
        d = out ? 0.86 + 0.08 * r() : 0.56 + 0.1 * r();
      tulip(q, d * (a - 0.12) * cos(u), 0.162, d * (b - 0.12) * sin(u), (out ? 0.2 : 0.29) + 0.08 * r(), petals[(seed + (out ? 1 : 0)) % 5]);
    }
  });
}
/** a string of small bulbs, as in the kit, but round only as far as one sees at five centimetres */
export function lights(o, a, b, sag, n, cols = ['#fff0bf']) {
  const at = cable(o, a, b, sag, { r: 0.009 });
  for (let i = 0; i < n; i++) {
    const [x, y, z] = at((i + 0.5) / n);
    o.rod([x, y, z], [x, y - 0.06, z], 0.016, { m: 'thin', c: '#3b3340', s: null, seg: 4, open: 1, far: 1 });
    o.ball([x, y - 0.1, z], 0.052, { m: 'glow', c: cols[i % cols.length], s: null, seg: 6, rings: 4, far: 1 });
  }
}
/** a bush on the far side of a rail or a hedge, where nobody walks up to it: the same shape with fewer corners. top: how high it reaches */
export const thicket = (o, x, z, r, top, c, more) =>
  o.plant({ kind: 'bush', at: [x, 0, z], size: [r * 2.2, top, r * 2.2], color: c, color2: tone(c, 0.14), share: 0.3, seed: Math.round(abs(x * 7 + z * 13)) + 1, dab: 0.3, far: 1, ...more }); // prettier-ignore
function pennants(o, from, to) {
  const at = cable(o, from, to, 0.86);
  for (let i = 1; i <= 18; i++) {
    const a = at((i - 0.39) / 19),
      b = at((i + 0.39) / 19);
    const down = (p, k) => [p[0] + (k - p[0]) * 0.53, p[1] - 0.58, p[2] + 0.02];
    cloth(
      o,
      [a, b, down(b, (a[0] + b[0]) / 2), down(a, (a[0] + b[0]) / 2)],
      ['#ef4540', '#ffce46', '#44b5aa', '#f68199'][i % 4],
    );
  }
}
export function garden(o) {
  ground(o, { c: '#80a651', z0: -115, x0: -60, x1: 60 });
  for (const [x, z] of [...trunks, ...shade]) o.hard({ t: 'cyl', c: o.P(x, 1.52, z), r: 0.24, h: 1.52 }, { s: 'palm' });
  floorOn(o, rect(-14, -15.3, 14, 17.4), '#bb8166', 0.0034);
  paving(o, -13.9, -15, 13.9, 17.3, {
    half: 1,
    w: 0.97,
    l: 0.61,
    y: 0.005,
    gap: 0.012,
    cs: ['#e8bd94', '#e5b88e', '#ecc59e', '#ebc298'],
  });
  for (const s of [-1, 1]) {
    floorOn(o, rect(s * 2.41, 17, s * 2.85, -14.78), '#bd684c', 0.012);
    for (let i = 0; i < 45; i++) floorOn(o, disc(s * 2.63, -14.1 + 0.68 * i, 0.083, 4), '#ffe1a8', 0.016);
    for (const z of [5.75, -5.45]) bed(o, s * 5.8, z, 1.57, 1.18, s * 2 + (z > 0 ? 3 : 5));
    for (const z of [5.8, -5.7]) lampPost(o, s * 4.02, z, { c: '#235550', h: 3.37 });
    bed(o, 6.45 * s, 14.73, 2.06, 1.19, s + 3);
    bed(o, s * 6.32, -13.44, 1.84, 1.1, s + 2);
  }
  // A checkered line and arrow under the bridge mark the start of the Zoo Express.
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < 2; j++) {
      const x = -3.2 + i * 0.2,
        z = 11.15 + j * 0.2;
      floorOn(o, rect(x, z, x + 0.2, z + 0.2), (i + j) % 2 ? '#fff6dd' : '#20554f', 0.025);
    }
  floorOn(
    o,
    [
      [-2.7, 10.7],
      [-2.2, 10.13],
      [-1.7, 10.7],
      [-2.2, 10.5],
    ],
    '#fff2bf',
    0.025,
  );
  // A brass step round the foot of the public bowl. Open in the middle and lower than the floor of the bowl (4 cm):
  // what stands inside the bowl covers the battle. tools/arena-view.mjs looks for it.
  o.lathe(
    [0, 0, 0],
    [
      [1.24, 0],
      [1.24, 0.026],
      [1.21, 0.034],
      [0.95, 0.034],
    ],
    { c: '#995746', m: 'wall', s: null, seg: 40 },
  );
  for (let i = 0; i < 5; i++)
    ring(
      o,
      0,
      0,
      [0, 3.47, 3.61, 4.03, 4.15][i],
      [3.47, 3.61, 4.03, 4.15, 4.25][i],
      ['#e8ae76', '#fff0bf', '#28847c', '#fff4cc', '#b75746'][i],
      0.021,
      { n: 48, gap: 0.011, cs: i === 2 ? (k) => (k % 2 ? '#217870' : '#56ad90') : null },
    );
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6;
    floorOn(o, disc(3.82 * cos(a), 3.82 * sin(a), 0.128, 4), '#ffe39b', 0.028);
    floorOn(o, disc(3.13 * cos(a), 3.13 * sin(a), 0.099, 5), '#bb6a46', 0.027);
  }
  for (const [x, z, a, b, k] of [
    [-11.5, 3.8, 2.24, 1.23, 3],
    [-10.45, -12.1, 1.55, 1.12, 9],
    [11.5, 6.68, 1.86, 1.82, 2],
    [10.3, 14.38, 2.99, 1.16, 5],
    [-10.6, 14.48, 2.52, 1.42, 7],
  ])
    bed(o, x, z, a, b, k);
  for (const s of [-1, 1]) {
    for (let i = 0; i < (s > 0 ? 2 : 15); i++) bush(o, s * 14.38, 0.49, 5.32 + i * 0.845, 0.82, { c: leaves[i % 4], foot: 0 });
    for (let i = 0; i < 7; i++) bush(o, s * (8.35 + i * 0.89), 0.65, s > 0 ? 20.6 : 18.14, 1.13, { c: leaves[i % 4], foot: 0 });
  }
  for (const z of [5.7, -5.45]) pennants(o, [-5.78, 5.15, z], [5.78, 5.15, z]);
  lights(o, [-10.9, 4.34, -11.65], [-5.75, 4.22, -5.5], 0.77, 10);
  bench(o, -9.66, -9.68, 0.7);
  bench(o, 4.3, 13.95, PI);
  bench(o, -9.61, 2.01, 1.82);
  for (const x of [-8.9, 8.9]) pot(o, x, -14.42);
  crate(o, 9.02, 12.92, 1.64, 0.84, 1.02);
  o.in(9.47, 0, 13.08, PI, (q) => sign(q, 'den', 0, 1.86, 0, 2.02, { board: '#54303e' }));
  sign(o, 'garden', -6.46, 1.01, -12.76, 2.13, { board: '#663530', back: 1 });
  for (const x of [-7.17, -5.73]) beam(o, [x - 0.04, 0, -12.86], [x + 0.04, 1.09, -12.78], '#653840');
}
