// The lake, the creek and the two falls. What lies still is here, for the map; what falls is a sheet of its own that life.js sets going.
import { dice } from '../../../map/shape.js';
import { H, LAKE, CREEK } from './beds.js';
import { rock } from './nature.js';
import { STEPS } from './plan.js';
const { sin, cos, PI, hypot, max, min } = Math,
  TAU = PI * 2;
/** the edge of the lake at the angle a, k of the way out */
const rim = (a, k) => {
  const q = 1 + 0.06 * sin(3 * a + 1) + 0.05 * sin(5 * a);
  return [LAKE.x + cos(a) * q * k * LAKE.rx, LAKE.y, LAKE.z + sin(a) * q * k * LAKE.rz];
};
const C = ['#0f7f86', '#1f9a98', '#45b8a8', '#8adcc4'];
export function water(out) {
  const n = 40,
    K = [0, 0.42, 0.7, 0.9, 1.01],
    q = dice(8);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU,
      b = ((i + 1) / n) * TAU;
    out.poly([rim(b, K[1]), rim(a, K[1]), rim(0, 0)], { m: 'water', c: C[0], s: null });
    for (let j = 1; j < 4; j++) out.poly([rim(a, K[j]), rim(b, K[j]), rim(b, K[j + 1]), rim(a, K[j + 1])], { m: 'water', c: C[j], cs: [C[j - 1], C[j - 1], C[j], C[j]], s: null }); // prettier-ignore
  }
  // the wall looks into the lake: long quiet strokes of warm stone in the blue-green
  for (let i = 0; i < 26; i++) {
    const a = q() * TAU, k = q.in(0.1, 0.8), [x, y, z] = rim(a, k), w = q.in(0.35, 1.2), warm = x < LAKE.x + 1.2; // prettier-ignore
    out.poly([[x - 0.05, y + 0.006, z - w], [x - 0.07, y + 0.006, z + w * 0.7], [x + 0.03, y + 0.006, z + w], [x + 0.08, y + 0.006, z - w * 0.6]], { m: 'mark', c: warm ? ['#e0c09a', '#c9b59c', '#7fcfc0'][i % 3] : ['#a9ecd8', '#d8f7ea'][i % 2], s: null, two: 1 }); // prettier-ignore
  }
  // stones that look out of the water
  for (const [a, k, s] of [[0.5, 0.86, 0.5], [0.72, 0.94, 0.7], [1.9, 0.9, 0.6], [2.6, 0.95, 0.9], [4.1, 0.9, 0.55], [5.4, 0.93, 0.6], [3.4, 0.97, 1.0]]) { const [x, , z] = rim(a, k); rock(out, x, z, s, s * 0.62, s * 0.8, { y: H[4] - 0.5, seed: a * 9 }); } // prettier-ignore
  /** a run of the creek, its surface `lift` over its bed */
  const flow = (k, lift, c) => {
    const [w, ...L] = CREEK[k],
      side = (j) => { const p = L[max(0, j - 1)], r = L[min(L.length - 1, j + 1)], m = hypot(r[0] - p[0], r[1] - p[1]) || 1; return [(-(r[1] - p[1]) / m) * (w + 0.02), ((r[0] - p[0]) / m) * (w + 0.02)]; }; // prettier-ignore
    for (let i = 0; i < L.length - 1; i++) {
      const [a, b] = [L[i], L[i + 1]],
        l = hypot(b[0] - a[0], b[1] - a[1]) || 1,
        d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
        [s, t] = [side(i), side(i + 1)],
        e = i === L.length - 2 ? w * 0.9 : 0,
        f = i === 0 ? w * 0.9 : 0,
        A = [a[0] - d[0] * f, a[1] - d[1] * f],
        B = [b[0] + d[0] * e, b[1] + d[1] * e],
        y = a[2] + lift;
      for (const u of [-1, 1]) {
        const P = [[A[0], y, A[1]], [B[0], y, B[1]], [B[0] + t[0] * u, y, B[1] + t[1] * u], [A[0] + s[0] * u, y, A[1] + s[1] * u]]; // prettier-ignore
        out.poly(u > 0 ? P.reverse() : P, { m: 'water', c, cs: u > 0 ? [C[3], C[3], c, c] : [c, c, C[3], C[3]], s: null });
      }
      // white where it runs over stones
      for (let j = 0; j < l * 1.3; j++) { const v = q(), g = q.in(-0.6, 0.6) * w, x = a[0] + (b[0] - a[0]) * v - d[1] * g, z = a[1] + (b[1] - a[1]) * v + d[0] * g, m = q.in(0.14, 0.4); out.poly([[x - d[0] * m, y + 0.006, z - d[1] * m], [x - d[1] * 0.03, y + 0.006, z + d[0] * 0.03], [x + d[0] * m, y + 0.006, z + d[1] * m], [x + d[1] * 0.03, y + 0.006, z - d[0] * 0.03]], { m: 'mark', c: j % 3 ? '#eafaf2' : '#b9ecdc', s: null, two: 1 }); } // prettier-ignore
    }
  };
  flow('top', 0.12, '#45b8a8');
  flow('mid', 0.14, '#4fb4b8');
  flow('low', 0.18, '#3fa6b4');
  // the pool under the fall
  const P = CREEK.pool, m = [(P[1][0] + P[2][0]) / 2, (P[1][1] + P[2][1]) / 2], y = P[1][2] + 0.176; // prettier-ignore
  for (let i = 0; i < 24; i++) {
    const p = (j, r) => [m[0] + cos((j / 24) * TAU) * r * 1.12, y, m[1] + sin((j / 24) * TAU) * r];
    out.poly([p(i + 1, 1.3), p(i, 1.3), [m[0], y, m[1]]], { m: 'water', c: '#1f8fa0', s: null });
    out.poly([p(i, 1.3), p(i + 1, 1.3), p(i + 1, 2.56), p(i, 2.56)], { m: 'water', c: C[2], cs: ['#1f8fa0', '#1f8fa0', C[3], C[3]], s: null }); // prettier-ignore
  }
  for (const [x, z, s] of [[21.3, -8.6, 0.8], [22.8, -9.2, 0.55], [25.0, -8.4, 0.7], [21.5, -3.7, 0.9], [23.2, -3.4, 0.5], [27.4, -7.9, 0.6], [33.8, -7.2, 0.55], [38.6, -4.5, 0.6], [36.4, -7.0, 0.5], [28.2, -5.3, 0.45], [8.4, -5.1, 0.5], [14.8, -6.9, 0.55], [-0.8, -4.1, 0.5], [0.4, -6.2, 0.6]]) rock(out, x, z, s, s * 0.7, s * 0.85, { seed: x, moss: x > 20 && s > 0.6 }); // prettier-ignore
  // stepping stones where the trail goes through it
  for (const { x, z, y, d } of STEPS) for (const k of [-0.88, 0, 0.88]) rock(out, x + d[0] * k, z + d[1] * k, 1.18, 0.44, 0.98, { flatTop: 1, seed: x + k, y: y - 0.4, yaw: Math.atan2(d[0], d[1]), n: 8 }); // prettier-ignore
}
/** the two falls: where the lip is, how far the water is thrown, how deep it falls, how wide above and below */
export const FALLS = [
  { lip: [17.45, H[2] - 0.2, -6.0], out: 4.5, down: H[2] + 0.05, w0: 0.75, w1: 1.15 },
  { lip: [1.75, H[4] - 0.24, -4.95], out: 4.6, down: H[4] - H[2] + 0.05, w0: 0.62, w1: 0.85, bend: 0.45 },
];
/** such a sheet as plain corners: p its places, uv across -1..1 and along 0..1, i its triangles */
export function sheetOf(F, nu = 8, nv = 18) {
  const p = [], uv = [], i = []; // prettier-ignore
  for (let v = 0; v <= nv; v++)
    for (let u = 0; u <= nu; u++) {
      const t = v / nv, s = (u / nu) * 2 - 1, w = F.w0 + (F.w1 - F.w0) * t; // prettier-ignore
      p.push(F.lip[0] + F.out * t ** (F.bend || 0.9) + 0.22 * (1 - s * s), F.lip[1] - F.down * t ** 1.7, F.lip[2] + s * w);
      uv.push(s, t);
    }
  for (let v = 0; v < nv; v++) for (let u = 0; u < nu; u++) { const a = v * (nu + 1) + u; i.push(a, a + nu + 1, a + 1, a + 1, a + nu + 1, a + nu + 2); } // prettier-ignore
  return { p, uv, i };
}
