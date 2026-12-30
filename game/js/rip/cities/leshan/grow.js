// What grows in Leshan besides moss and ferns: bamboo in groves, lotus, broad banana leaves, osmanthus in pots. Pure, runs in node.
import { dice, tone } from '../kit/draw.js';
import { C } from './look.js';
const { sin, cos, PI, max, round } = Math;
/** a grove of bamboo: n canes in an oval a by b, about h high. They lean out, their tips bow. hard: 1 a cane is something one bumps into */
export function bamboo(out, x, y, z, a, b, n, h, seed = 1, o = {}) {
  const r = dice(seed * 3.1 + 2);
  for (let i = 0; i < n; i++) {
    const t = i * 2.4 + r(),
      k = Math.sqrt((i + 0.5) / n),
      X = x + cos(t) * a * k,
      Z = z + sin(t) * b * k,
      H = h * (0.72 + 0.4 * r()),
      l = 0.1 + 0.16 * r(),
      dx = cos(t) * k * l + (r() - 0.5) * 0.12,
      dz = sin(t) * k * l + (r() - 0.5) * 0.12,
      at = (v) => [X + dx * H * v * v, y + H * v * (1 - 0.06 * v * v), Z + dz * H * v * v],
      c = r.of([C.bamboo2, '#a9ab58', '#7c9448', C.bamboo2]),
      w = 0.035 + 0.025 * r(),
      V = [0, 0.3, 0.58, 0.82, 1];
    for (let j = 0; j < 4; j++) out.rod(at(V[j]), at(V[j + 1]), w * (1 - V[j] * 0.7), { m: 'wall', c: j % 2 ? tone(c, 0.1) : c, s: null, seg: 4, open: 1 }); // prettier-ignore
    if (o.hard && i % 3 === 0) out.hard({ t: 'cyl', c: out.P(X, y + 1.2, Z), r: 0.09, h: 1.2 }, { s: 'wood', d: 1 });
    const m = o.leaves || 9;
    for (let j = 0; j < m; j++) {
      const v = 0.36 + 0.64 * ((j + r()) / m),
        p = at(v),
        e = r() * 6.3,
        L = (0.75 + 0.7 * r()) * (h / 7),
        q = [cos(e), sin(e)],
        d = 0.35 + 0.5 * r();
      // a spray of narrow leaves that hang: two blades from one point
      for (const s of [-0.35, 0.4]) {
        const u = [cos(e + s), sin(e + s)],
          W = L * 0.13;
        out.poly([[p[0], p[1], p[2]], [p[0] + u[0] * L * 0.5 - u[1] * W, p[1] - L * d * 0.2, p[2] + u[1] * L * 0.5 + u[0] * W], [p[0] + u[0] * L, p[1] - L * d, p[2] + u[1] * L], [p[0] + u[0] * L * 0.5 + u[1] * W, p[1] - L * d * 0.2, p[2] + u[1] * L * 0.5 - u[0] * W]], { m: 'thin', c: r.of([C.fern2, C.leaf, C.leaf2, '#a8b850']), s: null, two: 1, lit: 1 }); // prettier-ignore
      }
    }
  }
}
/** a round lotus leaf on the water or over it, with its cut. r: size, up: how high it stands */
export function pad(out, x, y, z, r, up = 0, t = 0, c = C.leaf) {
  const n = 9,
    P = [];
  for (let i = 0; i <= n; i++) { const a = t + 0.25 + (i / n) * (2 * PI - 0.5), k = r * (0.93 + 0.1 * sin(i * 2.3)); P.push([x + cos(a) * k, y + up + (up ? 0.09 * r : 0) + 0.012, z + sin(a) * k]); } // prettier-ignore
  const m = [x, y + up + 0.006 - (up ? 0.12 * r : 0), z];
  for (let i = 0; i < n; i++) out.poly([m, P[i + 1], P[i]], { m: 'thin', c: i % 3 === 1 ? tone(c, 0.12) : c, s: null, two: 1, lit: 1 });
  if (up) out.rod([x, y - 0.1, z], m, 0.014, { m: 'thin', c: C.fern, s: null, seg: 3, open: 1 });
}
/** a lotus flower. open 0..1 */
export function bloom(out, x, y, z, r, open = 1, c = '#f7a8c0') {
  for (const [n, k, e] of [[8, 1, 0], [6, 0.72, 0.3]])
    for (let i = 0; i < n; i++) {
      const a = ((i + e) / n) * 2 * PI,
        f = (0.25 + 0.75 * open) * k,
        p = (d, h, s) => [x + cos(a) * d * r * f + sin(a) * s * r, y + h * r, z + sin(a) * d * r * f - cos(a) * s * r];
      out.poly([p(0.1, 0, -0.06), p(0.1, 0, 0.06), p(0.8, 0.42, 0.22), p(1.15, 1.0 - 0.25 * open * k, 0), p(0.8, 0.42, -0.22)], { m: 'thin', c: i % 2 ? c : '#ffd3dc', s: null, two: 1, lit: 1 }); // prettier-ignore
    }
  if (open > 0.5) out.lathe([x, y, z], [[0.1 * r, 0], [0.24 * r, 0.42 * r], [0.01, 0.44 * r]], { m: 'thin', c: C.gold2, s: null, seg: 6 });
}
/** a banana plant: long leaves that hang over and are torn by wind */
export function banana(out, x, y, z, h, seed = 1) {
  const r = dice(seed * 5.3);
  for (let s = 0; s < 2; s++) out.rod([x + s * 0.24, y, z + s * 0.1], [x + s * 0.32, y + h * (0.5 - s * 0.16), z], 0.09, { m: 'wall', c: '#93a052', s: null, r2: 0.06, seg: 6 }); // prettier-ignore
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4 + r(),
      L = h * (0.55 + 0.25 * r()),
      u = [cos(a), sin(a)],
      y0 = y + h * (0.4 + 0.1 * r()),
      up = h * (0.35 + 0.3 * r()),
      at = (v, s) => [x + u[0] * L * v - u[1] * s, y0 + up * sin(min1(v * 1.25) * PI * 0.62) - v * v * h * 0.32, z + u[1] * L * v + u[0] * s];
    // two halves along one rib, each torn into broad pieces that still lie close together
    const N = 6, W = (v) => h * 0.105 * sin(PI * v ** 0.75) ** 0.6; // prettier-ignore
    for (let j = 0; j < N; j++) {
      const [a, b] = [0.1 + (0.9 * j) / N, 0.1 + (0.9 * (j + 1)) / N], k = 0.62 + 0.3 * r(); // prettier-ignore
      for (const e of [-1, 1]) { const c = e > 0 ? C.leaf2 : C.fern; out.poly([at(a, 0), at(a + 0.02, e * W(a) * k), at(b + 0.015, e * W(b)), at(b, 0)], { m: 'thin', c: tone(c, j % 2 ? 0.05 : -0.05), s: null, two: 1, lit: 1 }); } // prettier-ignore
    }
  }
}
const min1 = (v) => (v > 1 ? 1 : v);
/** a glazed tub with a small tree in it: osmanthus, its flowers like grains of gold */
export function tub(out, x, y, z, k = 1, c = C.blue, o = {}) {
  out.lathe([x, y, z], [[0.2 * k, 0], [0.32 * k, 0.12 * k], [0.36 * k, 0.32 * k], [0.32 * k, 0.4 * k], [0.36 * k, 0.45 * k], [0.29 * k, 0.45 * k], [0.02, 0.4 * k]], { m: 'wall', c, s: null, seg: 10 }); // prettier-ignore
  out.lathe([x, y, z], [[0.345 * k, 0.18 * k], [0.362 * k, 0.25 * k], [0.36 * k, 0.27 * k]], { m: 'thin', c: C.cream, s: null, seg: 10 });
  out.rod([x, y + 0.36 * k, z], [x + 0.05, y + 0.95 * k, z], 0.035 * k, { m: 'wall', c: C.wood, s: null, seg: 5 });
  out.leaves([x + 0.04, y + 1.2 * k, z], 0.46 * k, { m: 'leaf', c: o.leaf || C.dark, top: C.leaf2, low: C.dark, seg: 7, rings: 5, tufts: 7, rag: 0.2, dabs: 6, s: null, seed: x + z, bloom: o.bloom }); // prettier-ignore
  out.hard({ t: 'cyl', c: out.P(x, y + 0.3 * k, z), r: 0.34 * k, h: 0.3 * k }, { s: 'stone', d: 1 });
}
