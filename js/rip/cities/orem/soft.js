// Three things the mall needs more than once: a cushion, a fir in a tub, and paint on a bare wall. Pure, runs in node.
import { tone, flat, rect, disc, arc } from '../kit/draw.js';
const { PI, sin, cos } = Math;
/** something stuffed: a block without one sharp edge. [x, y, z] its middle, [w, h, d], b: how round. o: roll, pitch in radians, m */
export function pad(out, [x, y, z], [w, h, d], b, c, o = {}) {
  const [p, r] = [o.pitch || 0, o.roll || 0],
    half = [w / 2, h / 2, d / 2],
    put = ([u, v, t]) => {
      const [v1, t1] = [v * cos(p) - t * sin(p), v * sin(p) + t * cos(p)];
      return [x + u * cos(r) - v1 * sin(r), y + u * sin(r) + v1 * cos(r), z + t1];
    },
    // which way it looks is known: k has a sign for each axis it faces
    side = (pts, k) => {
      const [a, e, g] = pts,
        s = e.map((q, i) => q - a[i]),
        t = g.map((q, i) => q - a[i]),
        n = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]],
        out1 = n[0] * k[0] + n[1] * k[1] + n[2] * k[2] > 0;
      out.poly((out1 ? pts : [...pts].reverse()).map(put), { m: o.m || 'cloth', c: tone(c, k[1] * (k[0] || k[2] ? 0.1 : 0.18)), s: null }); // prettier-ignore
    };
  for (const i of [0, 1, 2])
    for (const s of [-1, 1]) {
      const [j, l] = [(i + 1) % 3, (i + 2) % 3],
        at = (a, e, f) => { const q = [0, 0, 0]; (q[i] = a), (q[j] = e), (q[l] = f); return q; }, // prettier-ignore
        [H, J, K] = [half[i], half[j], half[l]];
      side([at(s * H, b - J, b - K), at(s * H, J - b, b - K), at(s * H, J - b, K - b), at(s * H, b - J, K - b)], at(s, 0, 0)); // prettier-ignore
      for (const t of [-1, 1]) side([at(s * H, t * (J - b), b - K), at(s * H, t * (J - b), K - b), at(s * (H - b), t * J, K - b), at(s * (H - b), t * J, b - K)], at(s, t, 0)); // prettier-ignore
    }
  for (const i of [-1, 1]) for (const j of [-1, 1]) for (const l of [-1, 1]) side([[i * half[0], j * (half[1] - b), l * (half[2] - b)], [i * (half[0] - b), j * half[1], l * (half[2] - b)], [i * (half[0] - b), j * (half[1] - b), l * half[2]]], [i, j, l]); // prettier-ignore
}
/** a pillow, plump in the middle, its corners pulled out. w wide, h high, d thick. pitch: how it leans. */
export function pillow(out, [x, y, z], w, h, d, c, pitch = 0) {
  const n = 6,
    at = (i, j, s) => {
      const [u, v] = [(i / n) * 2 - 1, (j / n) * 2 - 1],
        t = (s * d * ((1 - u ** 4) * (1 - v ** 4)) ** 0.5) / 2,
        [p, q] = [u * (w / 2) * (0.9 + 0.1 * v * v), v * (h / 2) * (0.9 + 0.1 * u * u)];
      return [x + p, y + q * cos(pitch) - t * sin(pitch), z + q * sin(pitch) + t * cos(pitch)];
    };
  for (const s of [-1, 1])
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const P = [at(i, j, s), at(i + 1, j, s), at(i + 1, j + 1, s), at(i, j + 1, s)],
          k = j < 1 ? -0.16 : i > 4 ? -0.08 : i < 3 && j > 2 && j < 5 ? 0.14 : 0;
        out.poly(s > 0 ? P : P.reverse(), { m: 'cloth', c: tone(c, k), s: null });
      }
}
/** a fir hung with lights, foot of its boughs at y, h high, r wide: skirt over skirt of boughs that end in points. o: turn, cols, balls */
export function fir(out, y, h, r, o = {}) {
  const G = o.cols || ['#23574a', '#2c6a55', '#367c60', '#43906c', '#58a578'],
    B = o.balls || ['#ffd56b', '#ff8a6a', '#fff6e0'],
    m = G.length;
  for (let j = 0; j < m; j++) {
    const t = j / m,
      n = 11 - j,
      R = r * (1 - t) ** 0.85 + 0.05,
      y0 = y + h * 0.82 * t,
      top = [0, y0 + h * (0.4 - 0.18 * t), 0],
      turn = (o.turn || 0) + j * 0.7,
      at = (i, k, v) => { const a = turn + (i / n) * 2 * PI; return [cos(a) * k, y0 + v, sin(a) * k]; }; // prettier-ignore
    for (let i = 0; i < n; i++) {
      const l = R * (1 + 0.1 * sin(i * 2.7 + j)),
        tip = at(i, l, -0.07 * h * (1 - t)),
        K = { m: 'wall', s: null, two: 1, back: tone(G[0], -0.25) };
      out.poly([top, tip, at(i - 0.5, R * 0.74, 0.03)], { ...K, c: tone(G[j], -0.1) });
      out.poly([top, at(i + 0.5, R * 0.74, 0.03), tip], { ...K, c: tone(G[j], 0.08) });
      if ((i + j) % 3 === 0) out.ball([tip[0] * 0.97, tip[1] - 0.02, tip[2] * 0.97], 0.034, { m: 'glow', c: B[(i + j * 2) % 3], s: null, seg: 8, rings: 5 }); // prettier-ignore
    }
  }
  // the star looks to the front, however the tree is turned
  out.in(0, y + h * 0.99, 0, -(o.turn || 0), (q) => {
    const p = Array.from({ length: 10 }, (_, i) => { const a = PI / 2 + (i * PI) / 5, k = i % 2 ? 0.05 : 0.115; return [cos(a) * k, sin(a) * k, 0]; }); // prettier-ignore
    for (let i = 0; i < 10; i++) q.poly([[0, 0, 0], p[i], p[(i + 1) % 10]], { m: 'glow', c: i % 2 ? '#ffd56b' : '#fff0b0', s: null, two: 1 }); // prettier-ignore
  });
}
export const DUSK = ['#efae52', '#dd7a48', '#b4504a', '#7f3f56'],
  LAKE = ['#8cc0b0', '#4f9f98', '#33788a', '#36527c'];
/**
 * Paint on a bare wall, large and calm, as they loved it when the mall was new. 0, 0, 0: the middle of the wall at the floor, +z the room. w wide,
 * from the boards at the hip up to y1. what: sun   ridge   bend (stripes that come along the wall and climb it). o: cols, flip, dado: 0 it has boards already
 */
export function painted(out, w, what, o = {}) {
  const f = o.flip ? -1 : 1,
    P = o.cols || DUSK,
    a = w / 2,
    [y0, y1] = [1.06, o.top || 3.26],
    lay = (k, pts, c) => { const q = f > 0 ? pts : pts.map(([x, y]) => [-x, y]).reverse(); flat(out, q, 0.006 + k * 0.006, c, { m: 'mark' }); }; // prettier-ignore
  if (o.dado !== 0) flat(out, rect(-a, 0.2, a, 1.0), 0.006, '#7b625f', { m: 'wall' }), out.span([-a, 1.0, 0], [a, 1.06, 0.05], { m: 'wall', c: '#7a4a38', s: null, skip: 'z' }); // prettier-ignore
  if (what === 'bend') {
    const s = 0.2,
      r0 = 0.42,
      cx = a - r0 - 4 * s - 0.18,
      cy = y0 + r0 + 4 * s + 0.12;
    P.forEach((c, i) => {
      const [r, R] = [r0 + i * s, r0 + (i + 1) * s],
        [A, B] = [arc(cx, cy, r, -PI / 2, 0, 9), arc(cx, cy, R, -PI / 2, 0, 9)];
      lay(0, [[-a, cy - R], [cx, cy - R], [cx, cy - r], [-a, cy - r]], c);
      for (let k = 0; k < 9; k++) lay(0, [A[k], B[k], B[k + 1], A[k + 1]], c);
      lay(0, [[cx + r, cy], [cx + R, cy], [cx + R, y1], [cx + r, y1]], c);
    });
    return;
  }
  if (what === 'sun') {
    const R = Math.min(a - 0.12, y1 - y0 - 0.62);
    [1, 0.76, 0.52, 0.28].forEach((k, i) => lay(i, arc(0, y0 + 0.42, R * k, 0, PI, 18), [P[0], P[1], P[2], '#ffe6a8'][i]));
    [P[3], P[2], P[1]].forEach((c, i) => lay(4, rect(-a, y0 + i * 0.14, a, y0 + (i + 1) * 0.14), c));
    return;
  }
  // three ridges, the nearest the darkest, a moon over them
  const line = (k, L, c) => { for (let i = 0; i < L.length - 1; i++) lay(k, [[L[i][0] * a, y0], [L[i + 1][0] * a, y0], [L[i + 1][0] * a, L[i + 1][1]], [L[i][0] * a, L[i][1]]], c); }; // prettier-ignore
  lay(0, disc(a * 0.42, y0 + 1.5, 0.3, 20), '#fff0c0');
  line(1, [[-1, 2.2], [-0.62, 2.85], [-0.3, 2.3], [0.02, 2.62], [0.4, 2.0], [1, 2.4]], P[0]);
  line(2, [[-1, 2.0], [-0.72, 1.85], [-0.2, 2.2], [0.3, 1.72], [0.7, 2.12], [1, 1.9]], P[1]);
  line(3, [[-1, 1.5], [-0.5, 1.72], [0.1, 1.42], [0.55, 1.62], [1, 1.45]], P[2]);
}
