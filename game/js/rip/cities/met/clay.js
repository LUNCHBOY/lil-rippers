// The sculptor's corner: carved things with flat planes, and drawn motifs for reliefs, vases, carpets and glass. Pure, runs in node.
//   loft(out, rings, c, o)      a body through rings: [y, w, d, x, z, bevel, colour] from the bottom up. For statues, animals, vases with corners
//   mot(out, name, x, y, s, z, [c0, c1, c2], o)     a motif on a front, s metres high, its foot at x, y
//   round(out, name, [x, y, z], R(v), a, s, cols)   the same on something round: a angle, R its radius at the height v
import { tone, flat, disc, arc } from '../kit/draw.js';
const { PI, sin, cos, min, max, hypot } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o });
/** a closed soft line through points */
export const curve = (P, k = 4) => {
  const n = P.length,
    out = [];
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((j) => P[(i + j + n) % n]);
    for (let j = 0; j < k; j++) {
      const t = j / k;
      out.push([0, 1].map((q) => b[q] + 0.5 * t * (c[q] - a[q] + t * (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q] + t * (3 * (b[q] - c[q]) + d[q] - a[q]))))); // prettier-ignore
    }
  }
  return out;
};
/**
 * rings: [along, w, d, x, z, bevel 0..0.5, colour of the part above it]. o.axis 'z': the body lies, along goes to +z, w is x, d is y and z means y.
 * o.cut: how a square becomes round, 8 corners. o.n: 12 or 16 corners for rounder things, then bevel is ignored
 */
export function loft(out, rings, c, o = {}) {
  const lie = o.axis === 'z',
    ring = ([a, w, d, x = 0, z = 0, b = 0.28]) => {
      const u = w / 2, v = d / 2, p = min(u, v) * 2 * b; // prettier-ignore
      const L = o.n ? Array.from({ length: o.n }, (_, i) => { const t = ((i + 0.5) / o.n) * 2 * PI; return [sin(t) * u, cos(t) * v]; }) // prettier-ignore
        : [[u - p, v], [u, v - p], [u, -v + p], [u - p, -v], [-u + p, -v], [-u, -v + p], [-u, v - p], [-u + p, v]]; // prettier-ignore
      return L.map(([e, f]) => (lie ? [x + e, z + f, a] : [x + e, a, z + f]));
    },
    R = rings.map(ring),
    n = R[0].length,
    m = { m: o.m || 'wall', c, s: null };
  for (let k = 0; k < R.length - 1; k++) {
    const col = rings[k][6] || c;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n,
        q = [R[k][i], R[k][j], R[k + 1][j], R[k + 1][i]].filter((p, h, L) => L.findIndex((e) => hypot(...e.map((v, g) => v - p[g])) < 1e-5) === h); // prettier-ignore
      if (q.length > 2) out.poly(lie ? q.reverse() : q, { ...m, c: col });
    }
  }
  const top = R.at(-1), foot = R[0]; // prettier-ignore
  if (o.top !== 0 && rings.at(-1)[1] > 0.01) out.poly(lie ? [...top].reverse() : top, { ...m, c: rings.at(-1)[6] || tone(c, 0.15) }); // prettier-ignore
  if (o.foot && rings[0][1] > 0.01) out.poly(lie ? foot : [...foot].reverse(), m);
}
// ---------- motifs: [points, which colour, 1 when the points are a soft line]. They look to the right, stand on y 0, are 1 high
const E = (x, y, a, b = a, n = 14) => disc(x, y, a, n, b),
  // a leg with a paw in front of it: x its middle at the hip, l how far it steps
  leg = (x, w = 0.05, h = 0.3, l = 0) => curve([[x - w * 1.15, h], [x - w * 0.8 + l * 0.6, h * 0.42], [x - w * 0.9 + l, 0.02], [x + l, 0], [x + w * 1.7 + l, 0.004], [x + w * 1.5 + l, h * 0.17], [x + w * 0.75 + l * 0.8, h * 0.3], [x + w * 1.15, h]], 3), // prettier-ignore
  /** a soft band along points [x, y, half its width], round at both ends: arms, tails, legs with a knee */
  limb = (P, c, k = 4) => {
    const at = (i) => P[max(0, min(P.length - 1, i))],
      L = P.slice(1).flatMap((_, i) => Array.from({ length: k }, (_, j) => [i, j / k])).concat([[P.length - 2, 1]]),
      M = L.map(([i, t]) => { const [a, b, e, d] = [-1, 0, 1, 2].map((j) => at(i + j)); return [0, 1, 2].map((q) => b[q] + 0.5 * t * (e[q] - a[q] + t * (2 * a[q] - 5 * b[q] + 4 * e[q] - d[q] + t * (3 * (b[q] - e[q]) + d[q] - a[q])))); }), // prettier-ignore
      side = (s) => M.map(([x, y, w], i) => { const [a, b] = [M[max(0, i - 1)], M[min(M.length - 1, i + 1)]], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [x - (s * w * (b[1] - a[1])) / l, y + (s * w * (b[0] - a[0])) / l]; }), // prettier-ignore
      cap = (i, j) => { const [x, y, w] = M[i], [a, b] = M[j], l = hypot(x - a, y - b) || 1; return [x + ((x - a) / l) * w * 0.9, y + ((y - b) / l) * w * 0.9]; }; // prettier-ignore
    return [[...side(1), cap(M.length - 1, M.length - 2), ...side(-1).reverse(), cap(0, 1)], c];
  },
  S = (P, c, k) => [curve(P, k), c];
export const MOT = {
  // our own: a Lil Ripper on its point
  top: [[[[-0.1, 0.22], [0, 0], [0.1, 0.22]], 2], [E(0, 0.4, 0.46, 0.2), 1], [E(0, 0.5, 0.46, 0.17), 0], [E(0, 0.53, 0.26, 0.09), 1], [[[-0.05, 0.54], [0.05, 0.54], [0.05, 0.86], [-0.05, 0.86]], 2]], // prettier-ignore
  hippo: [
    [leg(-0.42, 0.09, 0.3), 1], [leg(0.2, 0.09, 0.3), 1], [leg(-0.24, 0.09, 0.3), 0], [leg(0.4, 0.09, 0.3), 0],
    S([[-0.62, 0.4], [-0.56, 0.68], [-0.2, 0.8], [0.2, 0.74], [0.42, 0.84], [0.6, 0.78], [0.72, 0.56], [0.92, 0.44], [0.9, 0.24], [0.62, 0.2], [0.44, 0.24], [0.1, 0.16], [-0.3, 0.16], [-0.56, 0.22]], 0),
    [E(0.44, 0.88, 0.06, 0.07), 0], [E(0.56, 0.64, 0.035), 2], [E(0.82, 0.42, 0.025), 2],
  ],
  goose: [
    [leg(-0.02, 0.02, 0.24, 0.02), 2], [leg(0.12, 0.02, 0.24, 0.02), 2],
    S([[-0.62, 0.46], [-0.34, 0.58], [0.06, 0.6], [0.2, 0.74], [0.2, 0.9], [0.3, 1.0], [0.42, 0.94], [0.4, 0.84], [0.34, 0.72], [0.36, 0.48], [0.2, 0.26], [-0.1, 0.2], [-0.36, 0.3]], 0),
    S([[-0.5, 0.46], [-0.1, 0.5], [0.12, 0.42], [-0.04, 0.3], [-0.3, 0.34]], 1), [[[0.4, 0.95], [0.62, 0.86], [0.4, 0.84]], 2], [E(0.32, 0.92, 0.022), 2],
  ],
  cat: [
    S([[-0.26, 0.02], [-0.32, 0.26], [-0.2, 0.52], [-0.04, 0.66], [-0.02, 0.8], [0.02, 0.98], [0.1, 0.9], [0.2, 0.9], [0.27, 0.98], [0.31, 0.8], [0.27, 0.68], [0.18, 0.6], [0.2, 0.3], [0.26, 0.04], [0.1, 0]], 0),
    S([[-0.28, 0.08], [-0.46, 0.04], [-0.56, 0.16], [-0.48, 0.3], [-0.44, 0.22], [-0.42, 0.14], [-0.26, 0.16]], 0), [[[-0.04, 0.6], [0.2, 0.58], [0.2, 0.53], [-0.06, 0.55]], 1], [E(0.2, 0.79, 0.022), 2],
  ],
  fish: [S([[-0.5, 0.5], [-0.1, 0.72], [0.3, 0.66], [0.56, 0.5], [0.3, 0.34], [-0.1, 0.28]], 0), [[[-0.4, 0.5], [-0.72, 0.74], [-0.62, 0.5], [-0.72, 0.26]], 1], [[[-0.1, 0.7], [0.1, 0.86], [0.2, 0.68]], 1], [E(0.34, 0.54, 0.035), 2]], // prettier-ignore
  // a stalk, the green leaves that hold the head, and the head itself: a fan with a frayed edge
  papyrus: [
    limb([[0.03, 0, 0.026], [-0.012, 0.34, 0.02], [0, 0.66, 0.018]], 1),
    [[[0, 0.6], ...Array.from({ length: 19 }, (_, i) => { const t = (i / 18 - 0.5) * 1.9, r = i % 2 ? 0.4 : 0.372; return [sin(t) * r * 0.98, 0.6 + cos(t) * r]; }).reverse()], 0],
    ...[-0.62, 0.62, 0].map((k) => S([[0, 0.55], [k * 0.13 + 0.05, 0.7], [k * 0.34, 0.86 - Math.abs(k) * 0.08], [k * 0.13 - 0.05, 0.7]], k ? 1 : 2)),
  ], // prettier-ignore
  lotus: [
    limb([[0.03, 0, 0.022], [-0.015, 0.26, 0.018], [0, 0.52, 0.02]], 1),
    ...[[-0.95, 0], [0.95, 0], [-0.5, 2], [0.5, 2], [0, 0]].map(([k, c]) => { const [u, v] = [sin(k), cos(k)], P = (a, b) => [a * u + b * v, 0.46 + a * v - b * u]; return S([P(0, 0), P(0.2, 0.085), P(0.4, 0.05), P(0.54, 0), P(0.4, -0.05), P(0.2, -0.085)], c); }),
    S([[0, 0.4], [0.13, 0.47], [0.17, 0.6], [0, 0.53], [-0.17, 0.6], [-0.13, 0.47]], 1),
  ], // prettier-ignore
  boat: [S([[-0.9, 0.5], [-0.66, 0.2], [-0.3, 0.06], [0.3, 0.06], [0.66, 0.2], [0.94, 0.62], [0.6, 0.36], [0.2, 0.26], [-0.2, 0.26], [-0.6, 0.36]], 0), [[[-0.24, 0.26], [0.2, 0.26], [0.2, 0.56], [-0.24, 0.56]], 1], [[[-0.3, 0.56], [0.26, 0.56], [0.2, 0.64], [-0.24, 0.64]], 2]], // prettier-ignore
  sun: [[E(0, 0.5, 0.24), 0], ...[-1, 1].flatMap((s) => [0, 1, 2].map((i) => [[[s * 0.22, 0.56 - i * 0.09], [s * (1.7 - i * 0.34), 0.6 - i * 0.12], [s * (1.62 - i * 0.34), 0.5 - i * 0.11], [s * 0.2, 0.48 - i * 0.09]], i % 2 ? 2 : 1]))], // prettier-ignore
  star: [[Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 2 * PI + PI / 2, r = i % 2 ? 0.2 : 0.5; return [cos(a) * r, 0.5 + sin(a) * r]; }), 0]], // prettier-ignore
  eye: [S([[-0.6, 0.5], [-0.2, 0.74], [0.2, 0.7], [0.6, 0.5], [0.2, 0.34], [-0.2, 0.32]], 1), [E(0, 0.53, 0.19), 2], [[[-0.62, 0.92], [0.5, 0.84], [0.66, 0.68], [0.4, 0.78], [-0.6, 0.82]], 2]], // prettier-ignore
  scarab: [[E(0, 0.42, 0.3, 0.38), 0], [E(0, 0.82, 0.2, 0.13), 0], [[[-0.02, 0.05], [0.02, 0.05], [0.02, 0.7], [-0.02, 0.7]], 1], ...[-1, 1].flatMap((s) => [0.2, 0.45, 0.7].map((y) => [[[s * 0.18, y], [s * 0.4, y + 0.06], [s * 0.5, y + 0.19], [s * 0.44, y + 0.2], [s * 0.36, y + 0.12], [s * 0.18, y + 0.07]], 0]))], // prettier-ignore
  // somebody who has just let a top go: one arm forward, one back
  spinner: [
    limb([[-0.02, 0.44, 0.075], [-0.13, 0.26, 0.055], [-0.27, 0.06, 0.028], [-0.21, 0.022, 0.026], [-0.14, 0.02, 0.018]], 0),
    limb([[-0.1, 0.72, 0.034], [-0.25, 0.62, 0.028], [-0.36, 0.7, 0.022], [-0.45, 0.74, 0.024]], 0),
    limb([[0.03, 0.44, 0.08], [0.17, 0.28, 0.056], [0.12, 0.04, 0.03], [0.2, 0.024, 0.027], [0.28, 0.02, 0.018]], 0),
    S([[-0.07, 0.5], [-0.12, 0.66], [-0.14, 0.75], [-0.05, 0.79], [0.02, 0.85], [0.07, 0.79], [0.14, 0.74], [0.11, 0.64], [0.08, 0.5]], 0),
    S([[-0.08, 0.53], [0.09, 0.53], [0.15, 0.42], [0.23, 0.33], [0.06, 0.3], [-0.12, 0.32], [-0.13, 0.43]], 1),
    limb([[0.1, 0.72, 0.034], [0.27, 0.68, 0.027], [0.43, 0.74, 0.02], [0.53, 0.74, 0.024]], 0),
    S([[-0.03, 0.84], [-0.05, 0.92], [0.02, 1.0], [0.1, 0.97], [0.115, 0.925], [0.14, 0.9], [0.112, 0.885], [0.105, 0.85], [0.06, 0.828]], 0),
    S([[0.115, 0.95], [0.08, 1.01], [0, 1.035], [-0.08, 0.99], [-0.115, 0.89], [-0.13, 0.8], [-0.05, 0.79], [-0.01, 0.87], [0.02, 0.945]], 2), [E(0.075, 0.918, 0.013, 0.013, 8), 2],
  ],
  dolphin: [S([[-0.86, 0.24], [-0.7, 0.36], [-0.3, 0.66], [0.14, 0.72], [0.5, 0.54], [0.74, 0.34], [0.44, 0.38], [0.1, 0.42], [-0.34, 0.34], [-0.6, 0.2], [-0.72, 0.04], [-0.74, 0.2]], 0), [[[0, 0.68], [-0.12, 0.92], [0.18, 0.68]], 0], [E(0.44, 0.5, 0.025), 2]], // prettier-ignore
  horse: [
    limb([[-0.36, 0.48, 0.1], [-0.43, 0.27, 0.036], [-0.56, 0.13, 0.026], [-0.52, 0.022, 0.03]], 1), limb([[0.26, 0.48, 0.085], [0.42, 0.33, 0.04], [0.5, 0.18, 0.026], [0.42, 0.09, 0.03]], 1),
    limb([[-0.44, 0.62, 0.03], [-0.62, 0.68, 0.045], [-0.72, 0.5, 0.055], [-0.68, 0.3, 0.012]], 2),
    limb([[-0.33, 0.5, 0.115], [-0.27, 0.27, 0.042], [-0.38, 0.13, 0.028], [-0.32, 0.022, 0.034]], 0), limb([[0.24, 0.5, 0.09], [0.24, 0.26, 0.036], [0.22, 0.13, 0.026], [0.27, 0.022, 0.034]], 0),
    S([[-0.5, 0.56], [-0.42, 0.69], [-0.2, 0.66], [0.08, 0.66], [0.2, 0.78], [0.27, 0.95], [0.37, 1.02], [0.4, 1.09], [0.45, 1.01], [0.56, 0.9], [0.66, 0.79], [0.64, 0.72], [0.56, 0.72], [0.45, 0.81], [0.42, 0.68], [0.37, 0.5], [0.2, 0.39], [-0.08, 0.42], [-0.3, 0.38], [-0.46, 0.43]], 0),
    S([[0.41, 1.0], [0.3, 1.06], [0.18, 0.97], [0.12, 0.8], [0.06, 0.68], [0.17, 0.72], [0.24, 0.86], [0.31, 0.96]], 2), [E(0.465, 0.92, 0.02, 0.02, 8), 2],
  ],
  owl: [S([[0, 0], [-0.24, 0.08], [-0.32, 0.4], [-0.26, 0.76], [-0.28, 0.98], [-0.12, 0.92], [0.12, 0.92], [0.28, 0.98], [0.26, 0.76], [0.32, 0.4], [0.24, 0.08]], 0), [E(-0.12, 0.72, 0.11), 1], [E(0.12, 0.72, 0.11), 1], [E(-0.11, 0.72, 0.05), 2], [E(0.11, 0.72, 0.05), 2], [[[-0.04, 0.64], [0.04, 0.64], [0, 0.55]], 2], [E(0, 0.32, 0.17, 0.2), 1]], // prettier-ignore
  lion: [
    [leg(-0.4, 0.06, 0.34), 1], [leg(0.16, 0.06, 0.34), 1], [leg(-0.3, 0.06, 0.34), 0], [leg(0.28, 0.06, 0.34, 0.03), 0],
    S([[-0.52, 0.36], [-0.48, 0.6], [-0.1, 0.62], [0.3, 0.66], [0.36, 0.34], [0, 0.26], [-0.4, 0.26]], 0), S([[0.1, 0.62], [0.16, 0.9], [0.4, 1.02], [0.64, 0.92], [0.68, 0.66], [0.52, 0.44], [0.24, 0.42]], 2), [E(0.46, 0.72, 0.17, 0.18), 0], [E(0.5, 0.77, 0.022), 2],
    S([[-0.5, 0.56], [-0.72, 0.68], [-0.66, 0.92], [-0.74, 0.92], [-0.8, 0.66], [-0.52, 0.48]], 0),
  ],
  flower: [...[0, 1, 2, 3, 4, 5].map((i) => [E(cos((i / 6) * 2 * PI) * 0.28, 0.5 + sin((i / 6) * 2 * PI) * 0.28, 0.17, 0.17, 9), 0]), [E(0, 0.5, 0.14, 0.14, 9), 1]], // prettier-ignore
  tree: [
    limb([[0.02, 0, 0.06], [-0.01, 0.2, 0.036], [0.01, 0.52, 0.026]], 1), limb([[0, 0.3, 0.024], [-0.12, 0.44, 0.018], [-0.2, 0.56, 0.012]], 1), limb([[0, 0.36, 0.022], [0.11, 0.46, 0.016], [0.2, 0.58, 0.012]], 1),
    S([[-0.12, 0.46], [-0.3, 0.45], [-0.42, 0.58], [-0.36, 0.72], [-0.24, 0.76], [-0.2, 0.92], [-0.02, 1.0], [0.16, 0.95], [0.24, 0.8], [0.38, 0.74], [0.42, 0.58], [0.3, 0.46], [0.13, 0.48], [0, 0.52]], 0),
  ], // prettier-ignore
}; // prettier-ignore
/** a leaf painted up the side of something round at [x, y, z]. prof: its outline [r, y], a: angle, y0 to y1, half: half its width as an angle */
export function leafOn(out, [x, y, z], prof, a, y0, y1, half, c) {
  const n = 6,
    R = (v) => { const i = max(1, prof.findIndex((p) => p[1] >= v)), [[r, p], [s, q]] = [prof[i - 1], prof[i]]; return r + ((s - r) * (v - p)) / (q - p || 1) + 0.012; }, // prettier-ignore
    P = (i, s) => { const t = i / n, v = y0 + (y1 - y0) * t, b = a + s * half * sin(PI * t ** 0.8) ** 0.75; return [x + sin(b) * R(v), y + v, z + cos(b) * R(v)]; }; // prettier-ignore
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const L = [P(i, 0), P(i, s), P(i + 1, s), P(i + 1, 0)].filter((_, j) => (i || j !== 1) && (i < n - 1 || j !== 2)); out.poly(s > 0 ? L : L.reverse(), { m: 'mark', c, s: null }); } // prettier-ignore
}
/** o.flip: looks to the left. o.m: another material. o.only: indices left out */
export function mot(out, name, x, y, s, z, cols, o = {}) {
  const f = o.flip ? -1 : 1;
  MOT[name].forEach(([P, c], i) => {
    const L = P.map(([u, v]) => [x + u * s * f, y + v * s]),
      a = L.reduce((q, [u, v], k) => q + u * L[(k + 1) % L.length][1] - L[(k + 1) % L.length][0] * v, 0);
    flat(out, a < 0 ? L.reverse() : L, z + i * (o.m ? 0.004 : 0.003), cols[c] || cols[0], o.m ? { m: o.m } : undefined);
  });
}
/** on something round that stands at c. R(y): its radius at a height over c. o.small: half the points, for things nobody sees up close */
export function round(out, name, [x, y, z], R, a, y0, s, cols, o = {}) {
  const f = o.flip ? -1 : 1,
    r0 = R(y0 + s / 2);
  MOT[name].forEach(([P, c], i) => {
    let L = (o.small && P.length > 16 ? P.filter((_, j) => j % 2 === 0) : P).map(([u, v]) => [(u * s * f) / r0, y0 + v * s]);
    if (L.reduce((q, [u, v], k) => q + u * L[(k + 1) % L.length][1] - L[(k + 1) % L.length][0] * v, 0) < 0) L = L.reverse(); // prettier-ignore
    // cut into narrow strips it follows the curve; these are small enough to go as they are
    const r = (v) => R(v) + 0.006 + i * 0.002 + r0 * 0.012;
    out.poly(L.map(([t, v]) => [x + sin(a + t) * r(v), y + v, z + cos(a + t) * r(v)]), { m: 'mark', c: cols[c] || cols[0], s: null }); // prettier-ignore
  });
}
export { arc, W };
