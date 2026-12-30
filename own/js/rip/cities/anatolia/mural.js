// What the dyers and their children have painted on the rock, in the four colours that boil in their own vats: the tree of the dovecote, a caravan, wheels
// that turn. The way such pictures are found on pigeon houses all over the valley. Pure, runs in node; only draw() needs a browser.
import { line, oval, poly, smooth } from '../kit/signs.js';
const { PI, sin, cos } = Math,
  [LIME, MADDER, OCHRE, INDIGO, SEA, INK] = ['#fbe6c4', '#b5363c', '#eaa53c', '#33468f', '#2b8b90', '#4a2a42'];
/** a patch of lime with a brushed edge: what is painted is painted on it */
const lime = (x, W, H, seed) => {
  x.clearRect(0, 0, W, H);
  const e = (i) => H * (0.028 + 0.024 * sin(i * 1.7 + seed) + 0.014 * sin(i * 4.1)), n = 26, P = []; // prettier-ignore
  for (let i = 0; i <= n; i++) P.push([(W * i) / n, e(i)]);
  for (let i = 1; i < 6; i++) P.push([W - e(i * 3 + 1), (H * i) / 6]);
  for (let i = n; i >= 0; i--) P.push([(W * i) / n, H - e(i + 7)]);
  for (let i = 5; i > 0; i--) P.push([e(i * 3 + 2), (H * i) / 6]);
  poly(x, P, LIME);
};
/** teeth along a line, y their foot */
const teeth = (x, x0, x1, y, h, n, c) => { for (let i = 0; i < n; i++) { const a = x0 + ((x1 - x0) * i) / n, w = (x1 - x0) / n; poly(x, [[a, y], [a + w / 2, y - h], [a + w, y]], c[i % c.length]); } }; // prettier-ignore
/** a dove, s long. d: 1 it looks to the right. fly: its wings are up */
function dove(x, a, b, s, d, c, fly) {
  const P = (L, k) => poly(x, smooth(L).map(([u, v]) => [a + u * s * d, b + v * s]), k); // prettier-ignore
  if (fly) P([[0.02, -0.06], [-0.16, -0.34], [-0.34, -0.52], [-0.12, -0.46], [0.12, -0.3], [0.2, -0.06]], c === INDIGO ? SEA : INDIGO);
  P([[-0.62, 0.06], [-0.34, -0.04], [-0.05, -0.13], [0.2, -0.17], [0.34, -0.27], [0.47, -0.23], [0.47, -0.08], [0.33, 0.1], [0.06, 0.2], [-0.24, 0.13], [-0.6, 0.17]], c);
  if (!fly) P([[-0.44, 0.04], [-0.14, -0.06], [0.12, -0.02], [0.02, 0.1], [-0.2, 0.09]], c === INDIGO ? SEA : INDIGO);
  poly(x, [[a + 0.47 * s * d, b - 0.2 * s], [a + 0.6 * s * d, b - 0.14 * s], [a + 0.47 * s * d, b - 0.11 * s]], OCHRE);
  oval(x, a + 0.38 * s * d, b - 0.18 * s, s * 0.03, s * 0.03, LIME);
}
/** a camel that walks to the right, h high to its ears, a carpet between its humps */
function camel(x, a, b, h, c, c2, c3, step) {
  const at = ([u, v]) => [a + u * h, b + v * h];
  const leg = (u, w, far) => poly(x, [[u - 0.055, -0.42], [u + 0.065, -0.42], [u + w + 0.03, -0.2], [u + w * 0.6 + 0.035, -0.02], [u + w * 0.6 + 0.07, 0], [u + w * 0.6 - 0.04, 0], [u + w - 0.03, -0.2]].map(at), far ? INK : c); // prettier-ignore
  leg(-0.22, -0.06 * step, 1), leg(0.26, 0.07 * step, 1), leg(-0.32, 0.07 * step), leg(0.34, -0.05 * step);
  poly(x, smooth([[-0.43, -0.46], [-0.33, -0.64], [-0.2, -0.7], [-0.13, -0.87], [-0.05, -0.8], [0.03, -0.7], [0.11, -0.8], [0.17, -0.87], [0.25, -0.7], [0.36, -0.6], [0.45, -0.64], [0.49, -0.84], [0.53, -1.0], [0.62, -1.05], [0.73, -1.0], [0.79, -0.93], [0.73, -0.88], [0.64, -0.88], [0.6, -0.78], [0.57, -0.56], [0.44, -0.38], [0.2, -0.33], [-0.1, -0.31], [-0.36, -0.34]]).map(at), c); // prettier-ignore
  line(x, [[-0.42, -0.5], [-0.5, -0.36], [-0.48, -0.26]].map(at), c, h * 0.022), oval(x, ...at([-0.48, -0.25]), h * 0.024, h * 0.035, INK); // prettier-ignore
  poly(x, [[-0.09, -0.8], [0.13, -0.8], [0.19, -0.42], [-0.16, -0.42]].map(at), c2); // its carpet
  poly(x, [[0.02, -0.72], [0.09, -0.6], [0.02, -0.48], [-0.05, -0.6]].map(at), c3), teeth(x, a - 0.16 * h, a + 0.19 * h, b - 0.42 * h, -0.05 * h, 6, [c3, LIME]); // prettier-ignore
  poly(x, [[0.555, -1.03], [0.56, -1.12], [0.61, -1.04]].map(at), c); // an ear
  oval(x, ...at([0.655, -0.975]), h * 0.016, h * 0.018, INK), line(x, [[0.775, -0.925], [0.735, -0.905], [0.7, -0.915]].map(at), INK, h * 0.012); // prettier-ignore
  line(x, [[0.61, -0.9], [0.5, -0.75], [0.43, -0.66]].map(at), c2, h * 0.018); // a rope of wool
}
/** a wheel that turns, as one sees a top from above */
function wheel(x, a, b, r, c, c2) {
  oval(x, a, b, r, r, c), oval(x, a, b, r * 0.88, r * 0.88, LIME);
  for (let i = 0; i < 8; i++) { const t = (i * PI) / 4, p = (d, k) => [a + cos(t + d) * r * k, b + sin(t + d) * r * k]; poly(x, [p(0, 0.1), ...[0, 0.25, 0.5, 0.75, 1].map((s) => p(0.75 * s ** 2, 0.1 + 0.72 * s)), ...[1, 0.6, 0.3].map((s) => p(0.75 * s - 0.5 * s, 0.1 + 0.72 * s))], i % 2 ? c2 : c); } // prettier-ignore
  oval(x, a, b, r * 0.2, r * 0.2, INK), oval(x, a, b, r * 0.12, r * 0.12, OCHRE);
}
export const PICTURES = {
  dovetree: {
    w: 7.4,
    h: 2.0,
    k: 130,
    draw(x, W, H) {
      lime(x, W, H, 1);
      teeth(x, W * 0.03, W * 0.97, H * 0.93, H * 0.11, 34, [MADDER, OCHRE]);
      // houses for them left and right, under arches
      for (const s of [-1, 1]) {
        const m = W * (0.5 + s * 0.315), arch = (k, c) => poly(x, [[m - k * H, H * 0.79], [m - k * H, H * 0.42], ...Array.from({ length: 13 }, (_, i) => [m - cos((i / 12) * PI) * k * H, H * 0.42 - sin((i / 12) * PI) * k * H * 0.56]), [m + k * H, H * 0.79]], c); // prettier-ignore
        arch(0.56, MADDER), arch(0.51, '#f6d29c');
        for (const [r, n] of [[0, 4], [1, 4], [2, 2]]) for (let i = 0; i < n; i++) { const a = m + (i - (n - 1) / 2) * H * 0.23, b = H * (0.72 - r * 0.19); poly(x, [[a - H * 0.055, b], [a - H * 0.055, b - H * 0.07], [a, b - H * 0.13], [a + H * 0.055, b - H * 0.07], [a + H * 0.055, b]], INK); } // prettier-ignore
        dove(x, m - s * H * 0.12, H * 0.665, H * 0.2, -s, INDIGO), dove(x, m + s * H * 0.33, H * 0.475, H * 0.18, -s, MADDER);
        dove(x, W * (0.5 + s * 0.17), H * 0.27, H * 0.26, -s, s < 0 ? INDIGO : MADDER, 1);
      }
      // the tree, and the fruit the house is named after
      const T = W * 0.5;
      line(x, [[T, H * 0.82], [T - H * 0.01, H * 0.5], [T, H * 0.3]], INK, H * 0.045);
      for (const [a, b] of [[-0.36, 0.42], [0.36, 0.42], [-0.24, 0.2], [0.24, 0.2], [0, 0.17]]) {
        line(x, [[T, H * (b + 0.28)], [T + a * H * 0.55, H * (b + 0.13)], [T + a * H, H * b]], INK, H * 0.026);
        for (const e of [-1, 1]) oval(x, T + a * H * 0.6 + e * H * 0.075, H * (b + 0.12 - e * 0.03), H * 0.07, H * 0.028, SEA, e * 0.7 + a);
        oval(x, T + a * H, H * b, H * 0.085, H * 0.08, MADDER), oval(x, T + a * H + H * 0.012, H * (b + 0.005), H * 0.045, H * 0.045, OCHRE);
        poly(x, [[T + a * H - H * 0.03, H * (b - 0.07)], [T + a * H - H * 0.035, H * (b - 0.115)], [T + a * H, H * (b - 0.09)], [T + a * H + H * 0.035, H * (b - 0.115)], [T + a * H + H * 0.03, H * (b - 0.07)]], MADDER); // prettier-ignore
      }
    },
  },
  caravan: {
    w: 6.2,
    h: 1.75,
    k: 130,
    draw(x, W, H) {
      lime(x, W, H, 4);
      oval(x, W * 0.86, H * 0.42, H * 0.25, H * 0.25, OCHRE);
      for (const [a, w, h, c] of [[0.09, 0.3, 0.55, '#f0bf8a'], [0.27, 0.24, 0.4, '#e6a882'], [0.5, 0.34, 0.6, '#f0bf8a'], [0.72, 0.24, 0.42, '#e6a882'], [0.93, 0.26, 0.4, '#f0bf8a']]) poly(x, smooth([[a - w * 0.32, 0.88], [a - w * 0.12, 0.88 - h * 0.6], [a, 0.88 - h], [a + w * 0.1, 0.88 - h * 0.62], [a + w * 0.32, 0.88]]).map(([u, v]) => [W * Math.max(0.02, Math.min(0.98, u)), H * Math.min(0.88, v)]), c); // prettier-ignore
      poly(x, [[W * 0.02, H * 0.86], [W * 0.98, H * 0.86], [W * 0.98, H * 0.93], [W * 0.02, H * 0.93]], MADDER);
      camel(x, W * 0.17, H * 0.86, H * 0.62, '#c9763e', INDIGO, OCHRE, 1), camel(x, W * 0.45, H * 0.86, H * 0.66, '#a95038', SEA, LIME, -1), camel(x, W * 0.74, H * 0.86, H * 0.62, '#c9763e', MADDER, OCHRE, 1); // prettier-ignore
      for (const [a, b] of [[0.295, 0.6], [0.58, 0.6]]) line(x, [[W * a, H * b], [W * (a + 0.015), H * 0.66], [W * (a + 0.03), H * 0.62]], INK, H * 0.013);
    },
  },
  wheels: {
    w: 5.0,
    h: 1.7,
    k: 120,
    draw(x, W, H) {
      lime(x, W, H, 7);
      for (const y of [0.075, 0.925]) for (let i = 0; i < 24; i++) { const a = W * (0.03 + (i / 23) * 0.94), s = H * 0.035; poly(x, [[a - s, H * y], [a, H * y - s], [a + s, H * y], [a, H * y + s]], i % 2 ? INDIGO : MADDER); } // prettier-ignore
      wheel(x, W * 0.17, H * 0.5, H * 0.33, SEA, OCHRE), wheel(x, W * 0.5, H * 0.5, H * 0.38, MADDER, OCHRE), wheel(x, W * 0.83, H * 0.5, H * 0.33, INDIGO, MADDER); // prettier-ignore
    },
  },
};
/** paints a picture on a face of rock, bent with it. face: what cliff() gives back, u0: where its left edge is along it, y0 its foot, w and h in metres */
export function mural(out, face, name, u0, y0, w, h) {
  const n = Math.ceil(w / 0.55),
    p = (i, y) => { const u = u0 + (w * i) / n, [, , nx, nz] = face.at(u), q = face.S(u, y, 1); return out.P(q[0] + nx * 0.035, y, q[2] + nz * 0.035); }; // prettier-ignore
  for (let i = 0; i < n; i++) (out.soft ||= []).push({ P: [p(i, y0 + h), p(i + 1, y0 + h), p(i + 1, y0), p(i, y0)], sign: name, uv: [i / n, (i + 1) / n], amp: 0, ph: 0, n: [1, 1] }); // prettier-ignore
}
