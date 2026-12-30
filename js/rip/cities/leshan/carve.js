// What people have carved and painted on the rock of Leshan: a round picture at the turns of the stairs, the word on the cliff over the gallery, and the
// carp on the wall of the fishermen. The paint is old: mineral blue, ochre, chalk, on the red of the stone. Pure, runs in node; only draw() needs a browser.
import { tone } from '../kit/draw.js';
import { fill, line, oval, poly, word } from '../kit/signs.js';
import { C } from './look.js';
const { PI, sin, cos } = Math,
  TEAL = '#3f8f92',
  DEEP = '#2b5f78',
  OCHRE = '#e3ad55',
  CHALK = '#f3dcb8',
  ROSE = '#d98a68',
  GROUND = '#7c3340';
const N = (n, f) => Array.from({ length: n }, (_, i) => f(i / (n - 1)));
/** waves as they are drawn here: crests of three rings, row over row, from y down */
function waves(x, W, H, y, r, a = TEAL, b = DEEP) {
  for (let j = 0, k = y; k < H + r; j++, k += r * 0.62)
    for (let i = -1; i * r * 1.9 < W + r * 2; i++) {
      const X = i * r * 1.9 + (j % 2) * r * 0.95;
      for (const [q, c] of [[1, CHALK], [0.86, j % 2 ? a : b], [0.56, CHALK], [0.42, j % 2 ? b : a]]) oval(x, X, k, r * q, r * q, c); // prettier-ignore
    }
}
/** a cloud with curled ends */
function cloud(x, a, b, s, c = CHALK) {
  for (const [u, v, r] of [[-0.62, 0.05, 0.24], [-0.2, -0.12, 0.34], [0.26, -0.02, 0.27], [0.62, 0.1, 0.17]]) oval(x, a + u * s, b + v * s, r * s, r * s * 0.86, c); // prettier-ignore
  poly(x, [[a - 1.1 * s, b + 0.3 * s], [a - 0.6 * s, b + 0.08 * s], [a + 0.6 * s, b + 0.1 * s], [a + 1.15 * s, b + 0.27 * s], [a + 0.4 * s, b + 0.26 * s]], c); // prettier-ignore
  line(x, N(12, (t) => [a - 0.2 * s + cos(t * 5) * 0.17 * s * (1 - t * 0.5), b - 0.1 * s + sin(t * 5) * 0.15 * s * (1 - t * 0.5)]), ROSE, s * 0.05);
}
/** a closed line without corners through these points */
const round = (P, n = 7) =>
  P.flatMap((b, i) => {
    const [a, c, d] = [P.at(i - 1), P[(i + 1) % P.length], P[(i + 2) % P.length]];
    return Array.from({ length: n }, (_, j) => { const t = j / n; return [0, 1].map((k) => b[k] + 0.5 * t * (c[k] - a[k] + t * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + t * (3 * (b[k] - c[k]) + d[k] - a[k])))); }); // prettier-ignore
  });
/** a carp that leaps, s long, its head to the right and up. It smiles */
export function carp(x, a, b, s, lean, c = '#e2553f', c2 = CHALK) {
  x.save(), x.translate(a, b), x.rotate(lean);
  const mid = (t) => [-0.5 + t, 0.15 * sin(t * PI) - 0.06],
    w = (t) => 0.025 + 0.15 * sin(Math.min(1, t * 1.02 + 0.03) * PI) ** 0.75 * (0.6 + 0.4 * t) + (t > 0.7 ? 0.03 * sin(((t - 0.7) / 0.3) * PI) : 0),
    P = (t, v) => { const [u, q] = mid(t); return [u * s, (-q + v * w(t)) * s]; }, // prettier-ignore
    [dark, fin] = [tone(c, -0.32), '#f0a64c'],
    // a fin: a soft leaf and three rays in it, from its root outwards
    leaf = (pts, rays) => { poly(x, round(pts).map(([u, v]) => [u * s, v * s]), fin); for (const r of rays) line(x, r.map(([u, v]) => [u * s, v * s]), '#d9772f', s * 0.01); }; // prettier-ignore
  leaf([[-0.44, 0.05], [-0.58, -0.05], [-0.72, -0.2], [-0.86, -0.22], [-0.79, -0.06], [-0.7, 0.05], [-0.8, 0.14], [-0.88, 0.3], [-0.72, 0.27], [-0.56, 0.15]], [[[-0.52, 0.03], [-0.66, -0.07], [-0.78, -0.16]], [[-0.52, 0.09], [-0.66, 0.15], [-0.78, 0.24]]]); // prettier-ignore
  leaf([[-0.26, -0.1], [-0.2, -0.22], [-0.04, -0.33], [0.1, -0.33], [0.12, -0.26], [0.24, -0.2], [0.1, -0.1]], [[[-0.12, -0.16], [-0.06, -0.28]], [[0.02, -0.18], [0.05, -0.28]]]); // prettier-ignore
  leaf([[-0.24, 0.04], [-0.34, 0.14], [-0.35, 0.25], [-0.22, 0.2], [-0.12, 0.08]], [[[-0.22, 0.08], [-0.29, 0.18]]]);
  poly(x, [...N(26, (t) => P(t * 0.99, -1)), ...N(26, (t) => P(0.99 - t * 0.99, 1))], c);
  poly(x, [...N(22, (t) => P(t * 0.97, 0.3 + 0.1 * sin(t * 5))), ...N(22, (t) => P(0.97 - t * 0.97, 1))], c2);
  leaf([[0.17, 0.0], [0.08, 0.1], [0.05, 0.24], [0.14, 0.24], [0.24, 0.15], [0.27, 0.05]], [[[0.18, 0.06], [0.11, 0.18]], [[0.22, 0.07], [0.17, 0.18]]]); // prettier-ignore
  for (let i = 0; i < 6; i++) for (const v of [-0.6, -0.12]) { const [u, q] = P(0.17 + i * 0.09 + (v < -0.3 ? 0.045 : 0), v); line(x, N(8, (t) => [u + cos(-1.2 + t * 2.4) * s * 0.035, q + sin(-1.2 + t * 2.4) * s * 0.045]), dark, s * 0.011); } // prettier-ignore
  line(x, N(10, (t) => P(0.76 - 0.04 * sin(t * PI), -0.8 + t * 1.5)), dark, s * 0.014);
  const [ex, ey] = P(0.86, -0.34);
  oval(x, ex, ey, s * 0.042, s * 0.042, CHALK), oval(x, ex + s * 0.006, ey, s * 0.024, s * 0.026, '#33284c'), oval(x, ex + s * 0.014, ey - s * 0.01, s * 0.008, s * 0.008, CHALK);
  line(x, N(6, (t) => P(0.985 - 0.09 * t, 0.1 + 0.42 * sin(t * PI * 0.5))), tone(c, -0.42), s * 0.014);
  line(x, N(8, (t) => [(0.44 + 0.13 * t) * s, (0.1 + 0.07 * sin(t * PI)) * s]), fin, s * 0.013);
  x.restore();
}
/** a round field in the rock with a cut edge: everything in it is painted into the circle */
const field = (draw) => ({
  w: 2.5,
  h: 2.5,
  k: 128,
  draw(x, W, H) {
    x.clearRect(0, 0, W, H);
    const m = W / 2, r = W * 0.49; // prettier-ignore
    oval(x, m, m, r, r, C.rock[3]), oval(x, m, m + W * 0.006, r * 0.93, r * 0.93, C.seam);
    x.save();
    x.beginPath(), x.arc(m, m + W * 0.012, r * 0.9, 0, 2 * PI), x.clip();
    fill(x, W, H, GROUND);
    draw(x, W, H);
    x.restore();
  },
});
/** a top that spins, its middle at a, b, s wide */
function top(x, a, b, s) {
  poly(x, [[a, b + s * 0.62], [a - s * 0.24, b + s * 0.3], [a - s * 0.5, b], [a + s * 0.5, b], [a + s * 0.24, b + s * 0.3]], '#b8402f');
  poly(x, [[a, b + s * 0.62], [a + s * 0.24, b + s * 0.3], [a + s * 0.5, b], [a + s * 0.12, b]], '#8c2d30');
  poly(x, [[a - s * 0.42, b + s * 0.1], [a + s * 0.42, b + s * 0.1], [a + s * 0.33, b + s * 0.2], [a - s * 0.33, b + s * 0.2]], OCHRE);
  oval(x, a, b, s * 0.5, s * 0.17, '#d6604a'), oval(x, a, b - s * 0.02, s * 0.33, s * 0.105, CHALK), oval(x, a, b - s * 0.03, s * 0.15, s * 0.05, TEAL); // prettier-ignore
  poly(x, [[a - s * 0.035, b - s * 0.04], [a - s * 0.03, b - s * 0.42], [a + s * 0.03, b - s * 0.42], [a + s * 0.035, b - s * 0.04]], OCHRE);
}
export const PICTURES = {
  'turn top': field((x, W, H) => {
    cloud(x, W * 0.24, H * 0.27, W * 0.13), cloud(x, W * 0.8, H * 0.36, W * 0.12);
    for (const [r, c] of [[0.41, OCHRE], [0.34, ROSE]]) line(x, N(26, (t) => [W * 0.5 + cos(2.7 + t * 3.9) * W * r, H * 0.5 + sin(2.7 + t * 3.9) * H * r * 0.32]), c, W * 0.018); // prettier-ignore
    waves(x, W, H, H * 0.86, W * 0.1);
    top(x, W * 0.5, H * 0.48, W * 0.5);
  }),
  'turn carp': field((x, W, H) => {
    oval(x, W * 0.7, H * 0.3, W * 0.17, W * 0.17, OCHRE), cloud(x, W * 0.26, H * 0.26, W * 0.13);
    waves(x, W, H, H * 0.8, W * 0.11);
    carp(x, W * 0.5, H * 0.53, W * 0.62, -0.55);
    for (const [a, b, r] of [[0.22, 0.6, 0.018], [0.28, 0.52, 0.012], [0.74, 0.66, 0.016], [0.8, 0.58, 0.011]]) oval(x, W * a, H * b, W * r, W * r, CHALK); // prettier-ignore
  }),
  'turn lotus': field((x, W, H) => {
    waves(x, W, H, H * 0.9, W * 0.09);
    poly(x, [[W * 0.485, H * 0.98], [W * 0.49, H * 0.6], [W * 0.515, H * 0.6], [W * 0.52, H * 0.98]], TEAL);
    for (const [s, y] of [[-1, 0.72], [1, 0.78]]) oval(x, W * (0.5 + s * 0.24), H * y, W * 0.2, H * 0.055, TEAL), oval(x, W * (0.5 + s * 0.24), H * (y + 0.008), W * 0.13, H * 0.03, DEEP); // prettier-ignore
    const petal = (a, l, w, c) => { const u = [sin(a), -cos(a)], n = [cos(a), sin(a)], p = (t, v) => [W * 0.5 + (u[0] * t * l + n[0] * v * w) * W, H * 0.62 + (u[1] * t * l + n[1] * v * w) * H]; poly(x, [...N(12, (t) => p(t, sin(t ** 0.8 * PI) * 0.5)), ...N(12, (t) => p(1 - t, -sin((1 - t) ** 0.8 * PI) * 0.5))], c); }; // prettier-ignore
    for (const s of [-1, 1]) petal(s * 1.28, 0.3, 0.15, ROSE), petal(s * 0.92, 0.37, 0.18, '#eab292');
    for (const s of [-1, 1]) petal(s * 0.48, 0.42, 0.19, ROSE);
    petal(0, 0.45, 0.2, CHALK);
    oval(x, W * 0.5, H * 0.61, W * 0.12, H * 0.035, OCHRE);
  }),
  'turn crane': field((x, W, H) => {
    oval(x, W * 0.46, H * 0.44, W * 0.29, W * 0.29, OCHRE);
    waves(x, W, H, H * 0.92, W * 0.09);
    cloud(x, W * 0.77, H * 0.72, W * 0.14), cloud(x, W * 0.2, H * 0.7, W * 0.11);
    const g = (P, c) => poly(x, P.map(([a, b]) => [W * a, H * b]), c); // prettier-ignore
    g([[0.12, 0.61], [0.16, 0.56], [0.38, 0.53], [0.4, 0.56]], '#40304f'); // legs
    g([[0.46, 0.5], [0.3, 0.3], [0.2, 0.09], [0.36, 0.17], [0.52, 0.3], [0.6, 0.48]], CHALK), g([[0.3, 0.3], [0.2, 0.09], [0.27, 0.12], [0.36, 0.3]], '#40304f'); // prettier-ignore
    g([[0.5, 0.5], [0.52, 0.26], [0.62, 0.1], [0.7, 0.27], [0.66, 0.48]], '#e8c9a8'), g([[0.55, 0.2], [0.62, 0.1], [0.66, 0.2], [0.6, 0.28]], '#40304f'); // prettier-ignore
    g([[0.34, 0.55], [0.46, 0.46], [0.64, 0.46], [0.7, 0.5], [0.58, 0.58], [0.42, 0.6]], CHALK);
    line(x, N(14, (t) => [W * (0.66 + 0.2 * t), H * (0.49 - 0.08 * sin(t * 3.2) - 0.05 * t)]), CHALK, W * 0.034);
    oval(x, W * 0.862, H * 0.443, W * 0.03, W * 0.025, CHALK), oval(x, W * 0.866, H * 0.426, W * 0.018, W * 0.012, '#d8412f'); // prettier-ignore
    g([[0.885, 0.438], [0.95, 0.455], [0.885, 0.455]], '#40304f'), oval(x, W * 0.87, H * 0.443, W * 0.0055, W * 0.0055, '#40304f'); // prettier-ignore
  }),
  // 旋 to spin, to whirl: what the river does below the cliff, and what everybody here does with a top
  spin: {
    w: 2.3,
    h: 2.3,
    k: 150,
    draw(x, W, H) {
      x.clearRect(0, 0, W, H);
      word(x, '旋', W * 0.512, H * 0.515, W * 0.86, '#5a2438', { face: 'KaiTi,STKaiti,"Kaiti SC","AR PL UKai CN","Noto Serif CJK SC",serif', weight: 700, fat: 0.045 }); // prettier-ignore
      word(x, '旋', W * 0.5, H * 0.5, W * 0.86, '#f2c46a', { face: 'KaiTi,STKaiti,"Kaiti SC","AR PL UKai CN","Noto Serif CJK SC",serif', weight: 700, fat: 0.03 }); // prettier-ignore
    },
  },
  carps: {
    w: 3.7,
    h: 1.75,
    k: 150,
    draw(x, W, H) {
      fill(x, W, H, '#f4e2c0');
      oval(x, W * 0.3, H * 0.5, H * 0.38, H * 0.38, '#e9b45c');
      cloud(x, W * 0.52, H * 0.24, H * 0.15, '#9cc4c0'), cloud(x, W * 0.9, H * 0.2, H * 0.12, '#9cc4c0');
      // the whirl the top throws up, and the carp that is after it
      for (const [r, c] of [[0.36, '#5fa3a0'], [0.29, '#e9b45c']]) line(x, N(26, (t) => [W * 0.735 + cos(2.7 + t * 3.9) * H * r, H * 0.5 + sin(2.7 + t * 3.9) * H * r * 0.32]), c, H * 0.022); // prettier-ignore
      top(x, W * 0.735, H * 0.45, H * 0.44);
      waves(x, W, H, H * 0.88, H * 0.14, '#2f8f97', '#2f5f94');
      carp(x, W * 0.31, H * 0.5, H * 1.0, -0.42);
      for (const [a, b, r] of [[0.1, 0.62, 0.02], [0.14, 0.52, 0.013], [0.53, 0.66, 0.018], [0.57, 0.58, 0.012], [0.9, 0.66, 0.018]]) oval(x, W * a, H * b, H * r * 1.6, H * r * 1.6, '#2f8f97'); // prettier-ignore
      x.strokeStyle = '#2f5f94';
      x.lineWidth = H * 0.025;
      x.strokeRect(H * 0.035, H * 0.035, W - H * 0.07, H * 0.93);
    },
  },
};
/** a calm golden figure in light, sitting, 2 metres high, its seat at 0, 0. put(points, layer, colour): counter-clockwise */
export function golden(put) {
  const el = (a, b, r, q, n = 18) => Array.from({ length: n }, (_, i) => [a + cos((i / n) * 2 * PI) * r, b + sin((i / n) * 2 * PI) * q]),
    both = (P, k, c) => (put(P, k, c), put(P.map(([a, b]) => [-a, b]).reverse(), k, c)),
    [gold, light, shade, line] = ['#e3a043', '#f6c869', '#b9742f', '#8d4e2b'];
  // the light behind it, like a leaf that comes to a point
  const leaf = (k) => [...N(12, (t) => [k * (0.78 + 0.22 * sin(t * PI)) * cos(t * 1.45), 0.1 + 0.05 * k + k * 2.0 * sin(t * 1.45) * (1 + 0.1 * t ** 3)]), ...N(12, (t) => { const q = 1 - t; return [-k * (0.78 + 0.22 * sin(q * PI)) * cos(q * 1.45), 0.1 + 0.05 * k + k * 2.0 * sin(q * 1.45) * (1 + 0.1 * q ** 3)]; })]; // prettier-ignore
  put(leaf(1.06), 0, '#c9622f'), put(leaf(0.96), 1, '#e08a3a'), put(leaf(0.84), 2, '#b9502f');
  put(el(0, 1.52, 0.43, 0.43, 22), 3, '#f2b653'), put(el(0, 1.52, 0.35, 0.35, 22), 4, '#d9813a');
  // a seat of petals
  for (let i = -3; i <= 3; i++) put([[i * 0.235 - 0.15, 0.17], [i * 0.235, 0.0], [i * 0.235 + 0.15, 0.17], [i * 0.235 + 0.1, 0.27], [i * 0.235 - 0.1, 0.27]], 5 + (i & 1), i % 2 ? '#d9813a' : light); // prettier-ignore
  // knees, body, sleeves
  put([[-0.8, 0.32], [-0.6, 0.22], [0.6, 0.22], [0.8, 0.32], [0.74, 0.46], [0.4, 0.6], [-0.4, 0.6], [-0.74, 0.46]], 7, gold);
  put([[-0.36, 0.45], [0.36, 0.45], [0.42, 0.95], [0.34, 1.13], [0.12, 1.22], [-0.12, 1.22], [-0.34, 1.13], [-0.42, 0.95]], 8, gold);
  both([[0.34, 1.13], [0.24, 0.98], [0.3, 0.62], [0.14, 0.52], [0.2, 0.4], [0.5, 0.48], [0.53, 0.8], [0.45, 1.05]], 9, shade); // prettier-ignore
  put([[-0.1, 1.2], [0.1, 1.2], [0.16, 1.0], [0.02, 0.78], [-0.13, 0.98]], 9, light); // the open collar
  for (const [a, b] of [[0.02, 0.78], [0.0, 0.66]]) put([[-0.24, b + 0.2], [a, b - 0.03], [0.26, b + 0.2], [0.26, b + 0.23], [a, b + 0.01], [-0.24, b + 0.23]], 10, line); // prettier-ignore
  both([[0.72, 0.33], [0.74, 0.36], [0.3, 0.4], [0.06, 0.33], [0.3, 0.375]], 9, line);
  put(el(0, 0.53, 0.17, 0.065, 14), 11, light);
  // head: long ears, dark curls, eyes that rest, a smile
  put([[-0.09, 1.15], [0.09, 1.15], [0.09, 1.32], [-0.09, 1.32]], 10, shade);
  both([[0.17, 1.34], [0.22, 1.32], [0.245, 1.5], [0.2, 1.6], [0.16, 1.55]], 10, shade);
  put(el(0, 1.8, 0.1, 0.085, 12), 11, '#4b4a6a'), put(el(0, 1.6, 0.215, 0.2, 18), 12, '#4b4a6a');
  put([[-0.2, 1.57], [-0.19, 1.42], [-0.1, 1.29], [0, 1.26], [0.1, 1.29], [0.19, 1.42], [0.2, 1.57], [0.1, 1.655], [0, 1.67], [-0.1, 1.655]], 13, light); // prettier-ignore
  const arcLine = (a, b, w, h, t) => put([...N(6, (q) => [a - w + 2 * w * q, b - h * sin(q * PI)]), ...N(6, (q) => [a + w - 2 * w * q, b - h * sin(q * PI) + t])], 14, line); // prettier-ignore
  arcLine(-0.085, 1.49, 0.05, 0.022, 0.013), arcLine(0.085, 1.49, 0.05, 0.022, 0.013), arcLine(0, 1.355, 0.05, 0.018, 0.014);
  put(el(0, 1.575, 0.013, 0.013, 8), 14, '#c9452f');
}
