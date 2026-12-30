import { shell, surround, awning, stairs, bands } from '../kit/build.js';
import { beam, lit, inside, shelf, goods, counter, flat, rect, disc, holdOn } from '../kit/draw.js';
import { pot } from '../kit/things.js';
import { lights } from './garden.js';
import { sign } from './signs.js';
const { PI, sin, cos } = Math;
const pine = '#205753',
  jade = '#368d79',
  amber = '#ffbf52',
  chalk = '#fff0cc',
  wine = '#833645',
  clay = '#cb6343',
  ink = '#312942';
const paint = (c, seg = 10) => ({ m: 'wall', c, seg, s: null });
function dome(o, x, y, z, r) {
  o.lathe(
    [x, y, z],
    [
      [r, 0, ink],
      [r * 1.04, r * 0.1, amber],
      [r * 1.04, r * 0.16, pine],
      [r * 0.96, r * 0.23],
      [r, 0.38 * r],
      [r * 0.93, r * 0.6],
      [r * 0.77, r * 0.84],
      [r * 0.49, r * 1.04],
      [r * 0.14, r * 1.19],
      [0, 1.26 * r],
    ],
    paint(jade, 32),
  );
  const profile = [
    [0.957, 0.23],
    [1, 0.38],
    [0.93, 0.6],
    [0.77, 0.84],
    [0.49, 1.04],
    [0.14, 1.19],
  ];
  for (let i = 0; i < 16; i++) {
    const a = (i * PI) / 8;
    const p = ([u, v]) => [x + r * u * cos(a), y + r * v, z + r * u * sin(a)];
    for (let j = 1; j < profile.length; j++) o.rod(p(profile[j - 1]), p(profile[j]), r * 0.014, paint('#9ed09e', 5));
  }
  o.lathe(
    [x, y + r * 1.18, z],
    [
      [0.14 * r, 0],
      [0.07 * r, 0.15 * r],
      [0.1 * r, 0.22 * r],
      [0.065 * r, 0.29 * r],
      [0, 0.56 * r],
    ],
    paint(amber),
  );
}
export function house(o) {
  const holes = Array.from({ length: 7 }, (_, i) => {
    const x = (i - 3) * 3.2;
    return [x - 1.12, 0, x + 1.12, i === 3 ? 4.1 : 3.45, 1.18];
  });
  shell(o, 23, 5.8, 8, { c: '#efba7c', side: clay, top: '#995048', holes, parapet: 0, depth: 0.39, inner: wine });
  bands(o, -11.5, 11.5, [
    [4.26, 0.13, 0.12, clay],
    [4.41, 0.28, 0.09, wine],
    [4.7, 0.14, 0.19, chalk],
    [5.2, 0.32, 0.19, pine],
    [5.51, 0.21, 0.35, amber],
    [5.72, 0.17, 0.39, wine],
  ]);
  for (const h of holes) {
    const x = (h[0] + h[2]) / 2;
    surround(o, h, 0.19, chalk, { d: 0.13, key: 1 });
    flat(o, rect(x - 1.15, 0, x + 1.15, h[3]), -0.4, ink, { m: 'wall' });
    for (let j = -2; j <= 2; j++) {
      const u = x + j * 0.39;
      lit.flat(o, rect(u - 0.15, 0.45, u + 0.15, 2.1), -0.38, j % 2 ? '#eb8858' : '#ffce7c');
      lit.flat(o, rect(u - 0.15, 0.45, u + 0.15, 1.11), -0.374, '#944548');
      lit.flat(o, disc(u, h[3] - 1.27, 0.16, 10, 0.22), -0.37, '#ffbd5a');
    }
    for (const s of [-1, 1]) {
      const u = x + s * 1.41;
      o.lathe(
        [u, 0, 0.05],
        [
          [0.21, 0],
          [0.21, 0.45],
          [0.135, 0.61],
          [0.103, 2.37],
          [0.216, 2.51],
          [0.21, 2.67],
          [0, 2.67],
        ],
        paint('#fae0ac'),
      );
    }
  }
  for (let i = -14; i <= 14; i++)
    flat(
      o,
      [
        [i * 0.78, 4.88],
        [i * 0.78 + 0.26, 5.015],
        [i * 0.78, 5.16],
        [i * 0.78 - 0.26, 5.015],
      ],
      0.011,
      i % 2 ? wine : pine,
    );
  for (let s of [-1, 1]) {
    const x = s * 10.95;
    o.lathe(
      [x, 0, -0.8],
      [
        [1.24, 0, wine],
        [1.24, 0.36, chalk],
        [1.2, 0.44, chalk],
        [1.15, 0.5],
        [1.12, 4.26, clay],
        [1.18, 4.3, clay],
        [1.18, 4.41, wine],
        [1.16, 4.69, chalk],
        [1.21, 4.72, chalk],
        [1.21, 4.84, '#fae0ac'],
        [1.11, 4.88, '#fae0ac'],
        [1.11, 5.7, clay],
        [1.3, 5.91, chalk],
        [1, 6.1],
        [1, 7.1],
        [1.17, 7.28],
        [0, 7.28],
      ],
      paint('#f0b570', 12),
    );
    // two tall windows, one to the plaza and one to the walk
    for (const a of [-0.12, 1.25])
      o.in(x, 0, -0.8, s * a, (p) => {
        const arch = (w, y0, y1) => [[-w, y0], [w, y0], [w, y1], [w * 0.7, y1 + w * 0.75], [0, y1 + w], [-w * 0.7, y1 + w * 0.75], [-w, y1]]; // prettier-ignore
        flat(p, arch(0.36, 1.32, 3.1), 1.15, chalk, { m: 'wall' });
        flat(p, arch(0.27, 1.42, 3.1), 1.156, ink, { m: 'wall' });
        lit.flat(p, rect(-0.2, 1.5, 0.2, 2.2), 1.162, '#eb8858');
        lit.flat(p, rect(-0.2, 2.2, 0.2, 3.02), 1.162, '#ffce7c');
        beam(p, [-0.44, 1.2, 1.08], [0.44, 1.32, 1.24], chalk);
      });
    for (let j = -2; j <= 2; j++)
      o.in(x, 0, -0.8, j * 0.52, (p) => beam(p, [-0.12, 6.19, 0.965], [0.12, 6.91, 1], pine));
    o.hard({ t: 'cyl', c: o.P(x, 3.64, -0.8), r: 1.13, h: 3.64 }, { s: 'house' });
    dome(o, x, 7.28, -0.8, 1.23);
    dome(o, s * 6.8, 5.86, -3.4, 1.84);
  }
  dome(o, 0, 5.8, -3.8, 4.26);
  sign(o, 'hall', 0, 4.83, 0.43, 5.1, { board: ink, t: 0.11 });
}
export function shop(o) {
  shell(o, 6.4, 3.68, 4.6, { rooms: [[-2.63, 2.63, 2.59, 2.8]], parapet: 0, c: '#389582', top: pine });
  inside(o, -2.63, 2.63, 2.59, 2.8, '#9e452e');
  for (const y of [0.77, 1.3, 1.84]) {
    shelf(o, -2.59, 2.59, y, -2.76, 0.3);
    goods(o, -2.5, 2.5, y, -2.51, y < 1 ? 'jsov' : y < 1.5 ? 'btot' : 'tksb', { k: 1.37 });
  }
  counter(o, -2.63, 2.63, -0.64, 0.29, 0.87, wine, amber);
  goods(o, -2.43, 2.4, 0.875, 0.07, 'tot_bk_svv__', { k: 1.42 });
  for (let x = -2.38; x <= 2.4; x += 0.4) beam(o, [x, 0.03, 0.3], [x + 0.21, 0.8, 0.324], clay);
  bands(o, -3.2, 3.2, [
    [3.36, 0.17, 0.22, pine],
    [3.55, 0.14, 0.25, chalk],
  ]);
  awning(o, -3.18, 3.18, 3.12, 0.58, 1.16, [chalk, '#f25b42']);
  sign(o, 'shop', 0, 3.21, 1.25, 3.25, { board: ink });
  lights(o, [-2.9, 2.42, 1.05], [2.9, 2.42, 1.05], 0.18, 12);
  pot(o, -2.96, 0.68);
  pot(o, 2.96, 0.68);
}
export function gate(o) {
  for (const s of [-1, 1]) {
    const x = s * 5.2;
    o.in(x, 0, 0, 0, (p) => {
      shell(p, 5.6, 3.45, 3.8, { c: clay, top: pine, parapet: 0 });
      bands(p, -2.8, 2.8, [
        [0.24, 0.14, 0.14, chalk],
        [2.64, 0.45, 0.28, wine],
        [3.1, 0.4, 0.45, pine],
      ]);
      for (let u = -1.65; u < 2; u += 1.65) {
        flat(p, rect(u - 0.65, 0.9, u + 0.65, 2.37), 0.02, ink);
        lit.flat(p, rect(u - 0.6, 1, u + 0.6, 2.24), 0.03, '#ffb856');
        beam(p, [u - 0.77, 0.87, 0.05], [u + 0.77, 0.97, 0.31], chalk);
        for (let j = -1; j <= 1; j++)
          beam(p, [u + 0.38 * j - 0.028, 0.99, 0.04], [u + 0.38 * j + 0.028, 2.25, 0.08], wine);
      }
      awning(p, -2.8, 2.8, 2.95, 0.45, 1, [pine, jade]);
    });
  }
  for (let i = -9; i <= 9; i++)
    o.rod([i * 0.24, 0, 0.03], [i * 0.24, 2.23 - i * i * 0.006, 0.03], 0.035, paint(ink, 6));
  sign(o, 'exit', 0, 1.52, 0.16, 2.24, { board: ink, back: 1 });
  sign(o, 'gate', 0, 3.48, 0.48, 6.4, { board: wine, t: 0.22, s: 'wood', back: 1 });
}
export function station(o) {
  // A narrow-gauge viaduct crossing the entrance walk.
  for (const x of [-11.8, -5, 5, 11.8]) {
    for (const s of [-1, 1]) {
      const z = s * 0.77;
      o.box([x, 1.89, z], [0.29, 3.78, 0.29], { m: 'wall', s: 'wood', c: pine });
      // a stone foot, broad below, with a pale band
      o.lathe([x, 0, z], [[0.36, 0], [0.36, 0.13, chalk], [0.33, 0.2], [0.27, 0.62, amber], [0.27, 0.68, amber], [0.2, 0.72]], { m: 'wall', c: wine, s: null, seg: 4, flat: 1, turn: PI / 4 }); // prettier-ignore
      o.hardBox([x, 0.32, z], [0.48, 0.64, 0.48], { s: 'stone' });
      for (const a of [-1, 1]) o.rod([x, 2.5, z], [x + a * 1.24, 3.72, z], 0.114, paint(jade, 6));
    }
    beam(o, [x - 0.28, 3.65, -1.14], [x + 0.28, 3.96, 1.14], wine);
  }
  for (const s of [-1, 1]) {
    beam(o, [-32, 3.92, s * 0.82 - 0.12], [32, 4.18, s * 0.82 + 0.12], pine);
    beam(o, [-32, 4.2, s * 0.52 - 0.05], [32, 4.36, s * 0.52 + 0.05], ink);
  }
  for (let i = -65; i <= 65; i++) beam(o, [i * 0.42 - 0.095, 4.12, -1.04], [i * 0.42 + 0.095, 4.23, 1.04], '#ac6542');
  for (const s of [-1, 1])
    o.in(0, 0, 0, s === 1 ? 0 : PI, (q) => {
      sign(q, s === 1 ? 'gate' : 'ride', 0, 3.68, 1.09, s === 1 ? 6.2 : 3.7, { board: ink, t: 0.12, s: 'wood', back: 1 });
      lights(q, [-4.8, 3.5, 1.14], [4.8, 3.5, 1.14], 0.9, 17);
    });
  shed(o, -14.2, -7.4);
}
/** a wooden shed over the track where it passes the roof of the shop: nobody gets in front of the train */
function shed(o, x0, x1) {
  const n = 8, w = (x1 - x0) / n, up = 7.2, top = 8.05; // prettier-ignore
  for (const s of [-1, 1]) {
    const z = s * 1.3, wall = (y0, y1, t, c) => beam(o, [x0, y0, z - t], [x1, y1, z + t], c); // prettier-ignore
    wall(3.7, 5.05, 0.06, jade), wall(5.05, 5.17, 0.115, chalk), wall(6.56, up, 0.08, pine);
    for (let i = 0; i <= n; i++) beam(o, [x0 + i * w - 0.07, 3.715, z - 0.1], [x0 + i * w + 0.07, up, z + 0.1], pine);
    for (let i = 0; i < n; i++) for (const k of [1, 2, 3]) beam(o, [x0 + (i + k / 4) * w - 0.03, 5.17, z - 0.04], [x0 + (i + k / 4) * w + 0.03, 6.56, z + 0.04], chalk); // prettier-ignore
    o.poly([[x0 - 0.2, up - 0.16, s * 1.62], [x1 + 0.2, up - 0.16, s * 1.62], [x1 + 0.2, top, 0], [x0 - 0.2, top, 0]], { m: 'wall', c: clay, s: null, two: 1 }); // prettier-ignore
    o.hardBox([(x0 + x1) / 2, (3.7 + up) / 2, z], [x1 - x0, up - 3.7, 0.2], { s: 'wood' });
  }
  for (const x of [x0, x1]) o.poly([[x, up, -1.3], [x, up, 1.3], [x, top - 0.08, 0]], { m: 'wall', c: chalk, s: null, two: 1 }); // prettier-ignore
}
export function train(o) {
  for (let i = 0; i < 4; i++) {
    const x = -i * 3.18,
      c = [clay, amber, jade, '#e44446'][i];
    beam(o, [x - 1.58, 0.31, -0.67], [x + 1.58, 0.52, 0.67], ink);
    for (const s of [-1, 1])
      for (const k of [-1, 1]) {
        const a = x + s * 0.89;
        o.rod([a, 0.32, k * 0.61], [a, 0.32, k * 0.76], 0.32, paint(ink, 14));
        o.rod([a, 0.32, k * 0.75], [a, 0.32, k * 0.78], 0.19, paint(amber));
      }
    const u = i ? x : -0.76,
      w = i ? 1.42 : 0.61;
    beam(o, [x - 1.42, 0.48, -0.65], [x + 1.42, 0.95, 0.65], c);
    for (const s of [-1, 1])
      for (const a of [-1, 0, 1])
        beam(o, [u + w * a - 0.036, 0.89, s * 0.59 - 0.04], [u + w * a + 0.036, 1.87, s * 0.59 + 0.04], chalk);
    beam(o, [u - w - 0.12, 1.81, -0.8], [u + w + 0.12, 1.96, 0.8], i ? wine : pine);
    if (!i) {
      o.rod([-0.14, 1.01, 0], [1.37, 1.01, 0], 0.49, paint(wine, 16));
      o.rod([1.37, 1.01, 0], [1.43, 1.01, 0], 0.38, paint(amber, 16));
      o.lathe(
        [0.94, 1.36, 0],
        [
          [0.2, 0],
          [0.14, 0.34],
          [0.32, 0.76],
          [0, 0.76],
        ],
        paint(ink),
      );
    }
  }
}
/** the coat of a giraffe on a flat board: large uneven patches with narrow pale lanes between them. nx, ny: how many */
function hide(o, x0, x1, y0, y1, nx, seed, ny = 1) {
  flat(o, rect(x0, y0, x1, y1), 0.006, '#ffd489', { m: 'wall' });
  const w = (x1 - x0) / nx,
    h = (y1 - y0) / ny;
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const u = x0 + w * (i + 0.5),
        v = y0 + h * (j + 0.5),
        e = (k) => 0.4 + 0.07 * sin(seed * 5.1 + i * 3.7 + j * 2.3 + k * 2.1);
      flat(o, [[-1, -0.55], [-0.35, -1], [0.7, -1], [1, -0.2], [0.8, 0.8], [-0.1, 1], [-1, 0.6]].map(([a, b], k) => [u + a * w * e(k), v + b * h * e(k + 3)]), 0.012, (i + j) % 3 ? '#c4663a' : '#ad5031', { m: 'wall' }); // prettier-ignore
    }
}
export function deck(o) {
  o.in(0, 0, 2.8, 0, (q) => stairs(q, 3.1, 16, { rise: 0.18, go: 0.35, rail: 'l', c: '#bd7748', s: 'deck' }));
  const y = 2.88;
  o.hardBox([1.46, 3.4, -6.35], [0.15, 1.04, 7.02], { s: 'wood' });

  o.box([0, y - 0.18, -6.35], [3.1, 0.36, 7.1], { m: 'wall', s: 'deck', c: '#9f593e' });
  for (let i = 0; i < 25; i++)
    beam(o, [-1.55, y, -2.8 - (i + 1) * 0.284], [1.55, y + 0.018, -2.814 - i * 0.284], i % 2 ? '#cd8651' : '#d49461');
  for (const z of [-3.19, -6.4, -9.61])
    for (const s of [-1, 1]) {
      o.box([s * 1.32, 1.29, z], [0.28, 2.58, 0.28], { m: 'wall', s: 'wood', c: pine });
      o.rod([s * 1.32, 1.6, z], [0, 2.62, z], 0.094, paint(pine, 6));
    }
  for (let i = 0; i < 9; i++) beam(o, [1.38, y + 0.01, -3.07 - i * 0.82], [1.51, y + 1, -2.94 - i * 0.82], wine);
  for (let k of [0.47, 0.96]) beam(o, [1.35, y + k, -9.9], [1.56, y + k + 0.074, -2.83], amber);
  o.in(0, 0, -9.9, PI, (q) => holdOn(q, -1.51, 1.51, y, 0));
  // from below one sees the boards too
  for (let i = 0; i < 6; i++) {
    const [a, b] = [-1.5 + i * 0.5, -1.01 + i * 0.5];
    o.poly([[a, y - 0.366, -9.88], [b, y - 0.366, -9.88], [b, y - 0.366, -2.82], [a, y - 0.366, -2.82]], { m: 'wall', c: i % 2 ? '#e2ad68' : '#d49a58', s: null }); // prettier-ignore
  }
  // joists under the boards, and a coat like a giraffe's along both edges
  for (let i = 0; i < 6; i++) beam(o, [-1.5, y - 0.48, -3.55 - i * 1.13], [1.5, y - 0.36, -3.4 - i * 1.13], '#7d4334');
  for (const s of [-1, 1]) o.in(s * 1.55, 0, -6.35, (s * PI) / 2, (q) => hide(q, -3.55, 3.55, y - 0.36, y - 0.02, 8, s + 3));
  // two chests of leaves to climb up by
  for (let i = 0; i < 2; i++) {
    const z = -12.86 + 1.68 * i,
      h = 0.96 * (i + 1);
    o.in(0, 0, z, 0, (q) => {
      beam(q, [-0.95, 0.06, -0.8], [0.95, h - 0.08, 0.8], amber);
      beam(q, [-1, 0, -0.84], [1, 0.1, 0.84], wine);
      beam(q, [-1.01, h - 0.1, -0.85], [1.01, h, 0.85], jade);
      for (const [a, w, d] of [[0, 0.95, 0.8], [PI, 0.95, 0.8], [PI / 2, 0.8, 0.95], [-PI / 2, 0.8, 0.95]]) // prettier-ignore
        q.in(0, 0, 0, a, (p) => p.in(0, 0, d, 0, (e) => hide(e, -w, w, 0.12, h - 0.12, 3, i * 4 + w * 3 + a, i ? 3 : 1)));
    });
    o.hardBox([0, h / 2, z], [1.99, h, 1.68], { s: 'wood' });
  }
  o.in(0, 0, 2.94, 0, (q) => {
    sign(q, 'deck', 0, 3.14, 0, 2.78, { board: ink, s: 'wood', back: 1 });
    for (const x of [-1.62, 1.62]) q.box([x, 1.78, 0], [0.14, 3.56, 0.14], { m: 'wall', c: pine, s: 'wood' });
    beam(q, [-1.71, 3.57, -0.09], [1.71, 3.74, 0.12], wine);
  });
}
