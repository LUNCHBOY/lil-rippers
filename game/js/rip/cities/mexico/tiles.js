// An old picture of painted tiles in the passage under the arch: a vase of flowers, blue and ochre on white. Five of its twenty four are gone.
// The same drawing, cut along the joints, is the wall, the five pieces that lie about, and the five that are back in their place.
import { rect, disc, tone, beam } from '../kit/draw.js';
import { C } from './look.js';
const { PI, sin, cos } = Math;
export const NX = 6,
  NY = 4,
  S = 0.22;
/** which are gone: column, row from below */
export const GONE = [[1, 3], [4, 2], [2, 1], [5, 0], [3, 3]]; // prettier-ignore
const BLUE = '#2f55b0',
  SKY = '#7fa6e0',
  OCHRE = '#f0a52e',
  RED = '#d9502e',
  LEAF = '#2f8f6c',
  WHITE = '#fbf4e4';
/** the picture as polygons that are nowhere hollow, back to front, 0 0 its lower left corner */
const PIC = (() => {
  const w = NX * S, h = NY * S, L = [], add = (c, p) => L.push([c, p]); // prettier-ignore
  const petals = (x, y, r, n, c, c2, a = 0) => {
    for (let i = 0; i < n; i++) {
      const t = a + (i / n) * 2 * PI, q = [cos(t), sin(t)], k = (r * 1.9 * PI) / n / 2; // prettier-ignore
      add(i % 2 ? c : c2, [[x, y], [x + q[0] * r * 0.62 + q[1] * k, y + q[1] * r * 0.62 - q[0] * k], [x + q[0] * r, y + q[1] * r], [x + q[0] * r * 0.62 - q[1] * k, y + q[1] * r * 0.62 + q[0] * k]]); // prettier-ignore
    }
  };
  const leaf = (x, y, a, l, c) => add(c, [[0, 0], [0.45, -0.24], [1, 0], [0.45, 0.24]].map(([u, v]) => [x + (cos(a) * u - sin(a) * v) * l, y + (sin(a) * u + cos(a) * v) * l])); // prettier-ignore
  // a blue border with ochre dots
  for (const q of [rect(0, 0, w, 0.05), rect(0, h - 0.05, w, h), rect(0, 0, 0.05, h), rect(w - 0.05, 0, w, h)])
    add(BLUE, q);
  for (let i = 0; i < 12; i++) for (const y of [0.025, h - 0.025]) add(OCHRE, disc(0.055 + i * 0.1115, y, 0.013, 7));
  // stems and leaves
  const m = w / 2;
  for (const [x, y] of [[m, 0.6], [0.36, 0.58], [w - 0.36, 0.58]]) { const d = [x - m, y - 0.3], l = Math.hypot(...d), n = [(-d[1] / l) * 0.009, (d[0] / l) * 0.009]; add(LEAF, [[m - n[0], 0.3 - n[1]], [x - n[0], y - n[1]], [x + n[0], y + n[1]], [m + n[0], 0.3 + n[1]]]); } // prettier-ignore
  for (const s of [-1, 1]) for (const [x, y, a, l] of [[0.05, 0.42, 0.7, 0.17], [0.17, 0.36, 0.1, 0.22], [0.3, 0.46, 0.95, 0.16], [0.36, 0.26, -0.25, 0.18]]) leaf(m + s * x, y, s > 0 ? a : PI - a, l, x > 0.1 && x < 0.2 ? SKY : LEAF); // prettier-ignore
  // the vase
  add(BLUE, [
    [m - 0.085, 0.07],
    [m + 0.085, 0.07],
    [m + 0.16, 0.2],
    [m + 0.09, 0.31],
    [m - 0.09, 0.31],
    [m - 0.16, 0.2],
  ]);
  add(WHITE, rect(m - 0.135, 0.175, m + 0.135, 0.2));
  add(OCHRE, disc(m, 0.245, 0.03, 10));
  add(BLUE, rect(m - 0.11, 0.3, m + 0.11, 0.325));
  // three flowers, two small ones
  petals(m, 0.63, 0.17, 12, OCHRE, tone(OCHRE, 0.25));
  add(RED, disc(m, 0.63, 0.062, 14)), add(OCHRE, disc(m, 0.63, 0.026, 10));
  for (const s of [-1, 1]) petals(m + s * 0.3, 0.585, 0.12, 8, RED, tone(RED, 0.25), 0.2), add(OCHRE, disc(m + s * 0.3, 0.585, 0.04, 10)); // prettier-ignore
  for (const s of [-1, 1]) petals(m + s * 0.45, 0.3, 0.075, 6, BLUE, SKY), add(OCHRE, disc(m + s * 0.45, 0.3, 0.024, 8)); // prettier-ignore
  // corners
  for (const [x, y, a] of [[0.05, 0.05, 0], [w - 0.05, 0.05, 1], [w - 0.05, h - 0.05, 2], [0.05, h - 0.05, 3]]) for (const [r, c] of [[0.13, SKY], [0.085, WHITE], [0.055, BLUE]]) add(c, [[x, y], ...[0, 1, 2, 3, 4].map((i) => [x + cos((a + i / 4) * (PI / 2)) * r, y + sin((a + i / 4) * (PI / 2)) * r])]); // prettier-ignore
  return L;
})();
/** a polygon cut to a square */
const cut = (p, x0, y0, x1, y1) => {
  for (const [k, v, s] of [[0, x0, 1], [0, x1, -1], [1, y0, 1], [1, y1, -1]]) // prettier-ignore
    p = p.flatMap((a, i) => {
      const b = p[(i + 1) % p.length], f = (a[k] - v) * s, g = (b[k] - v) * s; // prettier-ignore
      return [...(f >= 0 ? [a] : []), ...(f * g < 0 ? [[a[0] + ((b[0] - a[0]) * f) / (f - g), a[1] + ((b[1] - a[1]) * f) / (f - g)]] : [])]; // prettier-ignore
    });
  return p;
};
const area = (p) => p.reduce((s, a, i) => s + a[0] * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * a[1], 0) / 2;
/** one tile, its middle at x, y, its face at z. m: which stuff. Each layer lies a little over the one before it */
export function tile(out, i, j, x, y, z, m = 'mark', up = 0.0026) {
  const g = 0.006,
    q = [i * S + g, j * S + g, (i + 1) * S - g, (j + 1) * S - g],
    F = (p, c, k) => out.poly(p.map(([u, v]) => [x + u - (i + 0.5) * S, y + v - (j + 0.5) * S, z + k]), { m, c, s: null }); // prettier-ignore
  F(rect(...q), (i + j) % 2 ? WHITE : tone(WHITE, -0.03), 0);
  let n = 0;
  PIC.forEach(([c, p]) => {
    const e = cut(area(p) < 0 ? [...p].reverse() : p, ...q);
    if (e.length > 2 && Math.abs(area(e)) > 2e-5) F(e, c, up * ++n);
  });
}
/** the wall: a frame of stone, nineteen tiles, five holes with old mortar in them. 0 0 the lower left corner of the picture */
export function panel(out) {
  const w = NX * S,
    h = NY * S,
    gone = (i, j) => GONE.some(([a, b]) => a === i && b === j);
  beam(out, [-0.09, -0.09, 0], [w + 0.09, 0, 0.05], C.stone, { skip: 'z' });
  beam(out, [-0.09, h, 0], [w + 0.09, h + 0.09, 0.05], C.stone, { skip: 'z' });
  for (const x of [-0.09, w]) beam(out, [x, 0, 0], [x + 0.09, h, 0.05], tone(C.stone, -0.08), { skip: 'zyY' });
  out.poly([[0, 0, 0.006], [w, 0, 0.006], [w, h, 0.006], [0, h, 0.006]], { m: 'wall', c: '#a98a86', s: null }); // prettier-ignore
  for (let i = 0; i < NX; i++)
    for (let j = 0; j < NY; j++) {
      const [x, y] = [(i + 0.5) * S, (j + 0.5) * S];
      if (!gone(i, j)) tile(out, i, j, x, y, 0.014);
      else for (const [a, b, r] of [[-0.03, 0.02, 0.06], [0.04, -0.03, 0.05]]) out.poly(disc(x + a, y + b, r, 7, r * 0.7).map(([u, v]) => [u, v, 0.01 + r * 0.02]), { m: 'mark', c: '#8f7276', s: null }); // prettier-ignore
    }
}
/** one of the five as it lies about: a square of clay with a corner off, painted on its upper side. y 0 is under it */
export function shard(out, k) {
  const [i, j] = GONE[k];
  out.in(0, 0, 0, 0, (o) => {
    o.box([0, 0.017, 0], [S - 0.01, 0.034, S - 0.01], { m: 'wall', c: '#c4673f', s: null });
    // the face looks up: z of the drawing is y here
    const flat = Object.create(o);
    flat.poly = (p, c) => o.poly(p.map(([x, y, z]) => [x, z, -y]), c); // prettier-ignore
    tile(flat, i, j, 0, 0, 0.037, 'wall', 0.0011);
  });
}
