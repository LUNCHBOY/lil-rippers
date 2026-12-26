// The caves inside the mountain: where there is air in the rock. Pure numbers, runs in node. What hangs and stands in them: cavern.js, their light:
// cavelight.js. Way in: from the north end of the meadow. Way out: the wall at the north shore of the lake, 3.6 m higher.
//
// All of it is one field: air(x, y, z), metres into the rock, less than 0 where one can be. It is made of tubes (WAY) with a floor under them, and the
// skin of it is taken off in one piece, for the eye and for the feet: so there is no gap between a wall and a floor that one could look or fall through.
// At both mouths a lump of rock stands round the tube and reaches out of the cliff. It covers the ragged hole that land.js leaves there (gap()).
import { wave, facet, smooth, clamp, ground } from './beds.js';
const { hypot, min, max, floor, sin, abs, atan2 } = Math;
/** a mouth: x z y of its middle on the floor in the face of the cliff, out: which way one looks when one comes out, w: half its width, h */
export const MOUTHS = [
  { id: 'low', x: 9.2, z: -23.5, y: 10.4, out: [0.97, 0.243], w: 0.88, h: 2.2 },
  { id: 'high', x: -3.0, z: -15.6, y: 14, out: [0, 1], w: 0.9, h: 2.25 },
];
const [A, Z] = MOUTHS;
/** the short steep way up to it off the trail, [x, z, y]: three legs over loose stones, and a level place before the mouth. beds.js presses it into the slope */

/** The tubes, [x, z, floor, half the width, height, how square 2..5], in the order one walks them. A room is a wide piece of tube */
export const WAY = [
  [A.x + A.out[0] * 1.7, A.z + A.out[1] * 1.7, A.y, A.w, A.h, 3],
  [A.x, A.z, A.y, A.w, A.h, 3],
  [6.7, -24.9, 10.42, 0.95, 2.35, 3],
  // the curtains: narrow and tall
  [4.6, -26.6, 10.45, 1.2, 3.1, 2],
  [2.6, -28.6, 10.6, 1.5, 5.0, 2],
  [0.9, -31.0, 10.85, 1.3, 4.9, 2],
  // blasted through
  [0.1, -33.0, 11.3, 0.95, 2.25, 4],
  [-0.4, -35.0, 12.0, 1.0, 2.25, 4],
  // the twigs
  [-0.6, -37.2, 12.4, 2.1, 3.1, 2],
  [-2.2, -39.2, 12.25, 1.25, 2.9, 2],
  // down the smooth stone into the great hall
  [-3.5, -41.7, 11.0, 2.5, 4.8, 2],
  [-5.3, -44.3, 11.0, 5.3, 8.4, 2],
];
export const HIGH = [
  [-7.6, -43.4, 12.4, 2.2, 5.6, 2],
  [-9.2, -40.4, 12.45, 1.1, 2.7, 3],
  [-9.5, -36.6, 12.5, 1.0, 2.3, 4],
  [-8.6, -32.8, 12.7, 1.05, 2.4, 4],
  // the cleft
  [-7.7, -30.4, 12.9, 1.9, 4.6, 2],
  [-6.9, -27.9, 13.0, 1.7, 3.8, 2],
  [-5.9, -24.6, 13.3, 1.0, 2.3, 4],
  [-4.4, -20.6, 13.7, 1.0, 2.3, 4],
  [Z.x, Z.z - 1.2, Z.y, Z.w, Z.h, 3],
  [Z.x + Z.out[0] * 1.7, Z.z + Z.out[1] * 1.7, Z.y, Z.w, Z.h, 3],
];
const seg = (L) => L.slice(1).map((b, i) => [L[i], b]),
  SEG = [...seg(WAY), ...seg(HIGH)];
/** the still pool under the heart */
export const POOL = { x: -5.7, z: -43.85, rx: 3.1, rz: 2.8, y: 10.84 };
/** the heart: the middle of it. It is 2.5 m tall */
export const HEART = { x: -6.7, y: 13.3, z: -44.95 };
/** stones over the pool, [x, z, half as wide]. Their tops lie a hand over the water */
export const STONES = [[-3.3, -44.6, 0.42], [-4.25, -45.35, 0.4], [-5.3, -45.95, 0.42], [-6.45, -46.2, 0.4], [-7.5, -46.0, 0.42]]; // prettier-ignore
/** the cleft across the way: its middle, which way one crosses it, half as wide, how deep, and the ledge along its east side for those who carry something */
export const CLEFT = { x: -7.35, z: -29.2, d: [0.3, 0.954], r: 1.15, deep: 1.35, ledge: 0.62 };
/** how one walks through without a jump, from the trail by the meadow to the lake: round the pool, and over the cleft on the ledge at its side */
export const WALK = [
  [12.8, -19.1], [10.4, -20.2], [12.9, -21.7], [11.4, -23.0], [10.1, -23.28], [8.6, -23.65], [6.7, -24.9], [4.6, -26.6], [2.6, -28.6], [0.9, -31.0], [0.1, -33.0], [-0.4, -35.0], [-0.6, -37.2], [-2.2, -39.2], [-2.5, -40.0],
  [-2.75, -40.8], [-2.2, -42.5], [-2.1, -44.3], [-2.7, -46.3], [-4.7, -47.5], [-7.2, -47.5], [-9.0, -46.5], [-9.7, -44.6], [-9.7, -42.4], [-9.2, -40.4], [-9.5, -36.6], [-8.6, -32.8], [-6.73, -31.1], [-6.2, -29.5], [-5.8, -28.0],
  [-5.9, -24.6], [-4.4, -20.6], [-3.0, -16.8], [-3.0, -14.0], [-3.2, -11.6],
]; // prettier-ignore
/** pillars that have grown together from below and above: [x, z, how thick] */
export const PILLARS = [[-7.9, -41.2, 0.75], [-1.9, -48.0, 0.5]]; // prettier-ignore
/** how far outside the water, about in metres. It reaches out to whoever comes down, so that the heart is in it */
export const pool = (x, z) => { const a = atan2(z - POOL.z, x - POOL.x); return (hypot((x - POOL.x) / POOL.rx, (z - POOL.z) / POOL.rz) - 1 - 0.05 * sin(3 * a + 1) - 0.2 * max(0, Math.cos(a - 1.07)) ** 3) * 2.5; }; // prettier-ignore
/** the way up along the west side of the hall, [x, z, y] */
const LEDGE = [[-7.2, -47.4, 11.0], [-9.0, -46.6, 11.35], [-9.7, -44.6, 11.9], [-9.7, -42.4, 12.4], [-9.2, -40.4, 12.45]]; // prettier-ignore
/** how far from a piece a b of a tube, and how far along it */
const along = (a, b, x, z) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return [hypot(a[0] + dx * t - x, a[1] + dz * t - z), t]; }; // prettier-ignore
const mix = (a, b, t) => a + (b - a) * t;
/** the height of the floor, and of the bed under the water */
export function floorAt(x, z) {
  let y = 0, n = 0; // prettier-ignore
  for (let i = 0; i < SEG.length; i++) {
    const [a, b] = SEG[i];
    if (i === WAY.length - 1) continue; // the first piece of the way up hangs over the hall: LEDGE is its floor
    const [s, t] = along(a, b, x, z), e = max(0, s - 0.55 * mix(a[3], b[3], t)); // prettier-ignore
    if (e > 3) continue;
    const w = ((3.05 - e) / (e + 0.12)) ** 3;
    (y += w * mix(a[2], b[2], t)), (n += w);
  }
  y = n ? y / n : 11;
  if (z < -39.6 && x < 0) {
    // the hall: level, the ledge stands up out of it with a clean edge, the bed of the pool goes down gently
    const hall = smooth((-40.6 - z) / 1.4 + (x < -6.4 ? 1 : 0));
    let g = 11 - 0.52 * smooth(-pool(x, z) / 1.1 + 0.05);
    let d = 9, h = 0; // prettier-ignore
    for (let i = 0; i < LEDGE.length - 1; i++) { const [s, t] = along(LEDGE[i], LEDGE[i + 1], x, z); if (s < d) (d = s), (h = mix(LEDGE[i][2], LEDGE[i + 1][2], t)); } // prettier-ignore
    if (x < -8.4 && d < 3) g = mix(h, g, smooth((d - 0.95 - (x < -9.4 ? 2 : 0)) / 0.3));
    else if (d < 1.4) g = max(g, mix(h, g, smooth((d - 0.7) / 0.5)));
    y = mix(y, g, x < -8.4 && z > -41.4 ? 0 : hall);
  }
  // the cleft
  const u = (x - CLEFT.x) * CLEFT.d[0] + (z - CLEFT.z) * CLEFT.d[1], v = (x - CLEFT.x) * CLEFT.d[1] - (z - CLEFT.z) * CLEFT.d[0]; // prettier-ignore
  if (abs(u) < 3 && abs(v) < 4) y -= CLEFT.deep * smooth((CLEFT.r + 0.14 * wave(x, z, 2.6, 4) - abs(u)) / 0.22 + 0.5) * smooth((CLEFT.ledge - v) / 0.22 + 0.5); // prettier-ignore
  return y;
}
/** outside a tube at s metres from its middle line and v over its floor */
const tube = (s, v, w, h, q) => {
  const c = 0.42 * h, b = h - c, k = v < c ? s / w : q === 2 ? hypot(s / w, (v - c) / b) : ((s / w) ** q + ((v - c) / b) ** q) ** (1 / q); // prettier-ignore
  return (k - 1) * (v < c ? w : min(w, b));
};
/** the lump of rock round a mouth: less than 0 inside it */
const lump = (m, x, y, z) => {
  const [u, w] = m.out, a = (x - m.x) * u + (z - m.z) * w, b = (x - m.x) * w - (z - m.z) * u, c = y - m.y - 0.9; // prettier-ignore
  const n = 0.42 * facet(x + y * 0.7, z - y * 0.5, 1.5, 5) + 0.2 * facet(x - y, z + y * 0.6, 0.8, 9);
  return [(hypot(a / (a < 0 ? 3.4 : 1.35), b / 2.3, c / 2.6) - 1) * 1.7 + n + 0.24 * max(0, a - 0.5), a];
};
/** one column of the field: what counts there, worked out once for all heights over x, z */
function column(x, z) {
  const T = [];
  for (const [a, b] of SEG) {
    const [s, t] = along(a, b, x, z), w = mix(a[3], b[3], t); // prettier-ignore
    if (s < w + 2) T.push([s, mix(a[2], b[2], t), w, mix(a[4], b[4], t), t < 0.5 ? a[5] : b[5]]);
  }
  const f = floorAt(x, z),
    P = PILLARS.map(([a, b, r]) => [hypot(x - a, z - b), r]).filter(([d]) => d < 3),
    M = MOUTHS.filter((m) => hypot(x - m.x, z - m.z) < 5),
    rough = M.length ? 0.5 : 1,
    h2 = hypot(x - HEART.x, z - HEART.z);
  const at = (y) => {
    // the tubes flow into each other
    let d = 2;
    for (const [s, y0, w, h, q] of T) {
      const e = tube(s, max(0, y - y0), w, h, q), k = clamp(0.5 + (d - e) / 1.0, 0, 1); // prettier-ignore
      d = d + (e - d) * k - 0.5 * k * (1 - k);
    }
    // broken rock: large planes. Not much of it where one walks
    const v = y - f;
    if (d < 0.8 && d > -0.8) d += rough * (0.17 * wave(x + y * 0.9, z - y * 0.7, 1.9, 3) + 0.08 * wave(x - y, z + y, 4.2, 6)) * (0.35 + 0.65 * smooth((v - 1.2) / 1.2));
    if (h2 < 2.6) d = max(d, min(1, (y - 14.85 - 1.15 * h2) * 0.62)); // what the heart hangs from
    for (const [e, r] of P) d = max(d, r * (1 + 0.9 * smooth((1.1 - v) / 1.1) ** 2 + 1.5 * smooth((v - 2.4) / 4)) - e);
    d = max(d, f - y);
    at.of = 0;
    for (const m of M) {
      let [l, a] = lump(m, x, y, z), o = max(-l, -(a + 1.9)); // prettier-ignore
      // and it is nowhere thin: half a metre of rock round the tube, as far as the frame
      const was = o;
      if (a < 0.5 && o < 0.5) for (const [s, y0, w, h, q] of T) if (s < w + 1.2) o = max(o, 0.5 - tube(s, max(0, y - y0), w, h, q) - 2 * max(0, a - 0.1));
      if (o < d) (d = o), (at.of = o > was ? 0 : -l < -(a + 1.9) ? 1 : 2); // 1: there is no skin, it lies in the mountain
    }
    return d;
  };
  (at.floor = f), (at.of = 0);
  return at;
}
/** metres into the rock, less than 0 in the air of the caves. Outside before a mouth it is less than 0 too */
export const air = (x, y, z) => column(x, z)(y);
/** Is a point of the mountain's own skin in the way at a mouth? land.js leaves the triangles out that have such a corner */
export const gap = (x, y, z) => {
  for (const m of MOUTHS) {
    if (abs(x - m.x) > 3 || abs(z - m.z) > 3) continue;
    const a = (x - m.x) * m.out[0] + (z - m.z) * m.out[1], b = (x - m.x) * m.out[1] - (z - m.z) * m.out[0], v = y - m.y; // prettier-ignore
    if (a > -2.6 && a < 1.6 && v > 0.32 && v < m.h + 0.1 && tube(abs(b), v, m.w + 0.12, m.h + 0.12, 3) < 0) return true;
  }
  return false;
};
/** how far behind a mouth, in metres: less than 0 outside. Only there where the caves are. [depth, the mouth it is nearest to] */
export function depth(x, y, z) {
  if (x < -11.4 || x > 12 || z < -50 || z > -13.4 || y < 9 || y > 20) return [-9, 0];
  // over the lower mouth the field is open to the sky: whoever stands on the hill above it is outside
  const top = ground(x, z), f = floorAt(x, z); // prettier-ignore
  if (y > top + 0.2 && y > f + 2.4 && top > f + 0.7) return [-9, 0];
  let best = 99,
    k = 0;
  MOUTHS.forEach((m, i) => {
    const a = -((x - m.x) * m.out[0] + (z - m.z) * m.out[1]), d = hypot(x - m.x, y - m.y - 1, z - m.z), e = a < 0 ? a : d; // prettier-ignore
    if (d < 6 || a > 0) if (abs(e) < abs(best) || best === 99) (best = e), (k = i);
  });
  // over the caves, on the mountain, one is not in them
  const roof = column(x, z)(y);
  return [roof > 0.6 ? -9 : best, k];
}
// ---- the skin
const D = 0.4,
  LO = [-11.6, 9.4, -50.2],
  N = [62, 27, 93];
/** which part of the caves: each is drawn by itself. 0 curtains, 1 twigs, 2 hall, 3 the way up */
const PART = (x, z) => (x < -1.5 && z > -30 ? 3 : x < -5 && z > -40.2 ? 3 : z < -39.8 ? 2 : z < -34.2 ? 1 : 0);
/** The skin round everything that is less than 0 on a grid of numbers, one corner in every box it goes through. F: the numbers, [nx, ny, nz], d apart
 *  from lo on. on(x, y, z, n) may move a corner; keep(q): is the skin at that grid point wanted; put(part, a, b, c): a triangle */
export function nets(F, [nx, ny, nz], lo, d, { on, keep, put, skip }) {
  const sy = ny, sz = nx * ny, P = [], M = [], V = new Int32Array(nx * ny * nz).fill(-1), q = new Float64Array(8); // prettier-ignore
  for (let k = 0; k < nz - 1; k++)
    for (let i = 0; i < nx - 1; i++) {
      if (skip && skip[k * nx + i]) continue;
      const o = (k * nx + i) * ny;
      for (let j = 0; j < ny - 1; j++) {
        const c = o + j;
        let s = 0;
        for (let e = 0; e < 8; e++) if ((q[e] = F[c + (e & 1 ? sy : 0) + ((e >> 1) & 1) + (e & 4 ? sz : 0)]) < 0) s++;
        if (!s || s === 8) continue;
        let x = 0, y = 0, z = 0, m = 0; // prettier-ignore
        for (let a = 0; a < 8; a++)
          for (let v = 1; v < 8; v <<= 1) {
            if (a & v || q[a] < 0 === q[a | v] < 0) continue;
            const t = q[a] / (q[a] - q[a | v]);
            x += v === 1 ? t : a & 1, y += v === 2 ? t : (a >> 1) & 1, z += v === 4 ? t : a >> 2, m++; // prettier-ignore
          }
        (x /= m), (y /= m), (z /= m);
        const X = 1 - x, Y = 1 - y, Z = 1 - z, // prettier-ignore
          gx = ((q[1] - q[0]) * Y + (q[3] - q[2]) * y) * Z + ((q[5] - q[4]) * Y + (q[7] - q[6]) * y) * z,
          gy = ((q[2] - q[0]) * X + (q[3] - q[1]) * x) * Z + ((q[6] - q[4]) * X + (q[7] - q[5]) * x) * z,
          gz = ((q[4] - q[0]) * X + (q[5] - q[1]) * x) * Y + ((q[6] - q[2]) * X + (q[7] - q[3]) * x) * y,
          l = -hypot(gx, gy, gz) || 1,
          p = [lo[0] + (i + x) * d, lo[1] + (j + y) * d, lo[2] + (k + z) * d],
          n = [gx / l, gy / l, gz / l];
        on?.(p, n);
        V[c] = P.length;
        P.push(p), M.push(n);
      }
    }
  const quad = (at, air, a, b, c, e, turn) => {
    if (keep && !keep(at, air)) return;
    const A = V[a], B = V[b], C = V[c], E = V[e]; // prettier-ignore
    if (A < 0 || B < 0 || C < 0 || E < 0) return;
    turn ? (put(A, C, B, P[A], P[C]), put(A, E, C, P[A], P[C])) : (put(A, B, C, P[A], P[C]), put(A, C, E, P[A], P[C]));
  };
  for (let k = 1; k < nz - 1; k++)
    for (let i = 1; i < nx - 1; i++)
      for (let j = 1; j < ny - 1; j++) {
        const c = (k * nx + i) * ny + j, o = F[c] < 0; // prettier-ignore
        // the grid point on the side of the rock says whose skin it is
        if (o !== F[c + sy] < 0) quad(o ? c + sy : c, o ? c : c + sy, c - 1 - sz, c - sz, c, c - 1, o);
        if (o !== F[c + 1] < 0) quad(o ? c + 1 : c, o ? c : c + 1, c - sy - sz, c - sy, c, c - sz, o);
        if (o !== F[c + sz] < 0) quad(o ? c + sz : c, o ? c : c + sz, c - sy - 1, c - 1, c, c - sy, o);
      }
  return { P, M };
}
let kept = null;
/** { P, M, part, rock }: corners, normals, the triangles of every part, and those of the lumps outside at the mouths. Worked out once */
export function skin() {
  if (kept) return kept;
  const [nx, ny, nz] = N,
    F = new Float32Array(nx * ny * nz).fill(1),
    B = new Uint8Array(nx * ny * nz),
    none = new Uint8Array(nx * nz).fill(1),
    fl = new Float32Array(nx * nz),
    out = new Float32Array(nx * nz).fill(99), // metres outside the nearest tube, and the highest roof near
    top = new Float32Array(nx * nz);
  for (const [a, b] of SEG) {
    const w = max(a[3], b[3]) + 1.2, g = (e, v, n) => max(0, min(n - 1, Math.round((v - LO[e]) / D))); // prettier-ignore
    for (let k = g(2, min(a[1], b[1]) - w, nz), k1 = g(2, max(a[1], b[1]) + w, nz); k <= k1; k++)
      for (let i = g(0, min(a[0], b[0]) - w, nx), i1 = g(0, max(a[0], b[0]) + w, nx); i <= i1; i++) {
        const [s, t] = along(a, b, LO[0] + i * D, LO[2] + k * D), e = s - mix(a[3], b[3], t), q = k * nx + i; // prettier-ignore
        out[q] = min(out[q], e);
        if (e < 1.2) top[q] = max(top[q], mix(a[2] + a[4], b[2] + b[4], t));
      }
  }
  for (let k = 0; k < nz; k++)
    for (let i = 0; i < nx; i++) {
      const x = LO[0] + i * D, z = LO[2] + k * D, m = MOUTHS.some((q) => hypot(x - q.x, z - q.z) < 4.6), o = (k * nx + i) * ny; // prettier-ignore
      const d = out[k * nx + i], roof = top[k * nx + i]; // prettier-ignore
      if (d > 1.1 && !m) continue;
      const c = column(x, z), f = (fl[k * nx + i] = c.floor); // prettier-ignore
      none[k * nx + i] = 0;
      for (let j = 0; j < ny; j++) {
        const y = LO[1] + j * D;
        if (!m && (y < f - 0.9 || y > roof + 0.9)) continue;
        F[o + j] = c(y), (B[o + j] = c.of); // prettier-ignore
      }
      // the last columns round a mouth: there the lump has long ended, and what is left is the open air
      if (m && MOUTHS.every((q) => hypot(x - q.x, z - q.z) > 4.6 - 1.5 * D) && d > 0.6) for (let j = 0; j < ny; j++) if (F[o + j] < 0) (F[o + j] = 0.01), (B[o + j] = 1); // prettier-ignore
    }
  // a box needs all its four columns
  const skip = new Uint8Array(nx * nz).fill(1);
  for (let k = 0; k < nz - 1; k++) for (let i = 0; i < nx - 1; i++) { const q = k * nx + i; if (none[q] + none[q + 1] + none[q + nx] + none[q + nx + 1] < 4) skip[q] = 0; } // prettier-ignore
  const part = [[], [], [], []], rock = []; // prettier-ignore
  let of = 0;
  const { P, M } = nets(F, N, LO, D, {
    skip,
    on(p, n) {
      // a floor is a floor: what lies nearly on it, lies on it
      if (n[1] < 0.8) return;
      const a = (p[0] - LO[0]) / D, b = (p[2] - LO[2]) / D, i = floor(a), k = floor(b), u = a - i, v = b - k, q = k * nx + i; // prettier-ignore
      const f = (fl[q] * (1 - u) + fl[q + 1] * u) * (1 - v) + (fl[q + nx] * (1 - u) + fl[q + nx + 1] * u) * v;
      if (abs(p[1] - f) < 0.16) p[1] = f;
    },
    keep: (q, a) => ((of = B[a] ? 2 : 0), !of || B[q] !== 1),
    put(a, b, c, p, r) {
      (of === 2 ? rock : part[PART((p[0] + r[0]) / 2, (p[2] + r[2]) / 2)]).push(a, b, c);
    },
  });
  return (kept = { P, M, part, rock });
}
