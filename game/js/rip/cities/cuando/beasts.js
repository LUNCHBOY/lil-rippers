// The animals of the river, as shapes: elephant, hippo, lechwe, zebra, giraffe, crocodile, egret, fish eagle, goat. Every one is lofted from rings, and every
// corner knows which part it belongs to; the bending is done by the graphics card (herd.js writes ten numbers for each animal into a small picture).
// All animals together are ONE mesh and one draw. They stand on y 0 and look to +z, in metres.
import { THREE } from '../../../render.js';
import { paint } from '../../../paint.js';
import { lin, tone, mix, dice } from '../../../map/shape.js';
import { arrives } from './near.js';
const { sin, cos, PI, hypot, max, min, abs, sqrt } = Math,
  sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  unit = (a) => {
    const l = hypot(...a) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  },
  soft = (v) => ((v = max(0, min(1, v))), v * v * (3 - 2 * v)),
  /** 0 to n, every second one, and always the last */
  half = (n) => Array.from({ length: (n >> 1) + 1 }, (_, i) => (i === n >> 1 ? n : i * 2));
// what a corner may belong to. The numbers are those of BEND
export const BODY = 0,
  LEG = 1,
  NECK = 2,
  TRUNK = 3,
  EAR = 4,
  JAW = 5,
  TAIL = 6,
  WAVE = 7,
  WING = 8;
class Shape {
  constructor() {
    // i: its triangles. j: the same skin from afar, over every second corner, and for what is thin every second ring
    Object.assign(this, { p: [], n: [], c: [], rig: [], piv: [], st: [], i: [], j: [] });
  }
  /**
   * A skin over rings. rings: [[x, y, z], a, b, b2]: half as wide, half as high up and down. col(q) and rig(q) are asked for every corner with
   * q = { x, y, z, i: ring, k: 0..1 along, a: angle, up: -1..1 }. Points should lie roughly in a plane x = const
   */
  loft(rings, seg, col, rig = () => ({}), o = {}) {
    const m = rings.length,
      base = this.p.length / 3,
      nor = [],
      ends = [0, 0, 0];
    let along = 0;
    rings.forEach(([c, a, b, b2 = b], i) => {
      const t = unit(sub(rings[min(m - 1, i + 1)][0], rings[max(0, i - 1)][0])),
        u = o.u || unit(sub([1, 0, 0], t.map((v) => v * t[0]))), // prettier-ignore
        v = o.v || unit(cross(t, u));
      const w = o.v ? 1 : v[1] < -0.01 || (abs(v[1]) <= 0.01 && v[2] < 0) ? -1 : 1;
      if (i) along += hypot(...sub(c, rings[i - 1][0]));
      for (let j = 0; j <= seg; j++) {
        const g = (j / seg) * 2 * PI,
          s = sin(g),
          h = (s > 0 ? b : b2) * s * w,
          x = c[0] + u[0] * a * cos(g) + v[0] * h,
          y = c[1] + u[1] * a * cos(g) + v[1] * h,
          z = c[2] + u[2] * a * cos(g) + v[2] * h,
          q = { x, y, z, i, k: i / (m - 1), a: g, up: s, along },
          r = rig(q) || ends;
        this.p.push(x, y, z);
        this.c.push(...lin(col(q)));
        this.rig.push(r.part || 0, r.w ?? 0, r.off || 0, r.lim || 0);
        this.piv.push(...(r.piv || ends));
        this.st.push(r.s || 0, r.t ?? j / seg);
        nor.push([0, 0, 0]);
      }
    });
    const V = (i) => this.p.slice(i * 3, i * 3 + 3);
    for (let i = 0; i < m - 1; i++)
      for (let j = 0; j < seg; j++) {
        const a = base + i * (seg + 1) + j,
          b = a + seg + 1;
        for (let T of [
          [a, b, b + 1],
          [a, b + 1, a + 1],
        ]) {
          // prettier-ignore
          const [A, B, D] = T.map(V),
            n = cross(sub(B, A), sub(D, A));
          if (hypot(...n) < 1e-9) continue;
          const mid = A.map((v, k) => (v + B[k] + D[k]) / 3),
            c0 = rings[i][0].map((v, k) => (v + rings[i + 1][0][k]) / 2),
            f = dot(n, sub(mid, c0)) < 0 ? -1 : 1;
          if (f < 0) T = [T[0], T[2], T[1]];
          this.i.push(...T);
          for (const q of T) for (let k = 0; k < 3; k++) nor[q - base][k] += n[k] * f;
        }
      }
    const X = half(seg),
      // a large body keeps all its rings: its back is a line everybody sees
      Y = max(...rings.map((q) => q[1])) > 0.22 ? rings.map((_, i) => i) : half(m - 1);
    for (let i = 0; i < Y.length - 1; i++)
      for (let k = 0; k < X.length - 1; k++) {
        const [a, d, b, e] = [Y[i], Y[i + 1]].flatMap((q) => [base + q * (seg + 1) + X[k], base + q * (seg + 1) + X[k + 1]]),
          c0 = rings[Y[i]][0].map((v, q) => (v + rings[Y[i + 1]][0][q]) / 2);
        for (const T of [[a, b, e], [a, e, d]]) { // prettier-ignore
          const [A, B, D] = T.map(V),
            n = cross(sub(B, A), sub(D, A));
          if (hypot(...n) < 1e-9) continue;
          const mid = A.map((v, q) => (v + B[q] + D[q]) / 3);
          this.j.push(...(dot(n, sub(mid, c0)) < 0 ? [T[0], T[2], T[1]] : T));
        }
      }
    // the seam is one line
    for (let i = 0; i < m; i++) {
      const a = i * (seg + 1),
        b = a + seg,
        s = nor[a].map((v, k) => v + nor[b][k]);
      nor[a] = nor[b] = s;
    }
    for (const q of nor) this.n.push(...unit(q));
    return this;
  }
  /** a flat piece with two sides: rows of points, given as f(u, v) */
  fan(f, nu, nv, col, rig, o = {}) {
    const base = this.p.length / 3;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const u = i / nu,
          v = j / nv,
          p = f(u, v),
          d = 0.02,
          n = unit(cross(sub(f(min(1, u + d), v), f(max(0, u - d), v)), sub(f(u, min(1, v + d)), f(u, max(0, v - d))))),
          r = rig({ u, v, x: p[0], y: p[1], z: p[2] });
        this.p.push(...p);
        this.n.push(...(o.flip ? n.map((k) => -k) : n));
        this.c.push(...lin(col({ u, v })));
        this.rig.push(r.part || 0, r.w ?? 0, r.off || 0, r.lim || 0);
        this.piv.push(...(r.piv || [0, 0, 0]));
        this.st.push(0, 0);
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = base + j * (nu + 1) + i,
          b = a + nu + 1;
        for (const l of [this.i, this.j])
          l.push(...(o.flip ? [a, b + 1, a + 1, a, b, b + 1] : [a, a + 1, b + 1, a, b + 1, b]));
      }
    return this;
  }
  ball(c, r, col, rig, o = {}) {
    const n = o.rings || 5,
      [rx, ry, rz] = Array.isArray(r) ? r : [r, r, r];
    return this.loft(Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * PI, s = max(0.02, sin(a)); return [[c[0], c[1], c[2] - cos(a) * rz], rx * s, ry * s]; }), o.seg || 8, col, rig, { u: [1, 0, 0], v: [0, 1, 0] }); // prettier-ignore
  }
}
/** four legs. L: { x, z: [front, hind], hip: [y, y], knee: [y, y], r: [[y, radius], ..] from the hip to the hoof } */
function legs(S, L, col, o = {}) {
  for (const [k, z] of L.z.entries())
    for (const s of [-1, 1]) {
      const hip = L.hip[k],
        knee = L.knee[k],
        x = s * (L.xs ? L.xs[k] : L.x),
        // walks: hind left, front left, hind right, front right
        off = (s > 0 ? 0 : PI) + (k ? 0 : -PI * 0.5),
        R = (L.rh && k ? L.rh : L.r).map(([y, r, dz = 0, rz]) => [
          [x - s * (L.lean || 0) * (1 - y / hip), y, z + dz],
          r,
          rz || r,
        ]);
      S.loft(R, o.seg || 8, (q) => col(q, k, s), (q) => ({ part: LEG, w: max(0.001, soft((knee + 0.08 * hip - q.y) / (0.16 * hip))) * (k ? 1 : -1), off, lim: knee, piv: [x, hip, z + (k ? L.hock || 0 : 0)], s: q.y * (L.bands || 0), t: over(q.a) * 0.7 })); // prettier-ignore
    }
}
const eyes = (S, x, y, z, r, rig, o = {}) => {
  for (const s of [-1, 1]) {
    // a paler ring, the eye, the light in it: everybody here looks friendly
    S.ball([s * x, y, z], [r * 0.7, r * 1.35, r * 1.5], () => o.ring || '#ffffff', rig, { seg: 8, rings: 4 });
    S.ball([s * (x + r * 0.28), y, z + r * 0.12], [r * 0.66, r * 1.02, r * 1.08], () => '#2b2140', rig, {
      seg: 8,
      rings: 4,
    });
    S.ball([s * (x + r * 0.72), y + r * 0.42, z + r * 0.45], r * 0.3, () => '#ffffff', rig, { seg: 5, rings: 3 });
  }
};
const HEAD = (piv) => () => ({ part: NECK, w: 1, piv });
// ---------- each kind: { shape, neck: where the neck turns, .. } ----------
function elephant(o = {}) {
  const S = new Shape(),
    A = '#94838f',
    B = '#7a6b7d',
    D = '#ac9a9c',
    M = '#b58d78', // dust of the bank, on whatever is low
    P = [0, 1.86, 0.98];
  const skin = (q) => (q.y < 0.62 ? M : q.up > 0.72 ? D : q.up < -0.45 ? B : A);
  S.loft([[[0, 1.86, -1.62], 0.12, 0.16], [[0, 1.76, -1.52], 0.4, 0.42, 0.5], [[0, 1.66, -1.2], 0.64, 0.66, 0.74], [[0, 1.56, -0.55], 0.78, 0.8, 0.84], [[0, 1.55, 0.15], 0.77, 0.82, 0.8], [[0, 1.68, 0.72], 0.6, 0.72, 0.72], [[0, 1.84, 1.08], 0.42, 0.52, 0.56], [[0, 1.9, 1.2], 0.3, 0.4, 0.42]], 14, skin); // prettier-ignore
  // the head: two domes and a broad root of the trunk
  S.loft([[[0, 2.02, 0.92], 0.24, 0.34], [[0, 2.08, 1.06], 0.4, 0.47, 0.46], [[0, 2.13, 1.3], 0.45, 0.5, 0.52], [[0, 2.08, 1.58], 0.4, 0.42, 0.5], [[0, 1.96, 1.8], 0.28, 0.27, 0.36], [[0, 1.88, 1.96], 0.19, 0.17, 0.2], [[0, 1.86, 2.03], 0.08, 0.08]], 14, (q) => (q.up > 0.6 ? D : q.up < -0.6 ? B : A), HEAD(P)); // prettier-ignore
  // the lower lip
  S.loft([[[0, 1.66, 1.42], 0.16, 0.12], [[0, 1.56, 1.6], 0.15, 0.09], [[0, 1.5, 1.78], 0.09, 0.05], [[0, 1.5, 1.86], 0.02, 0.02]], 8, () => '#a88890', HEAD(P)); // prettier-ignore
  // the trunk hangs straight; how it bends is said by two numbers. off: its length, lim: how far this corner is to the front
  const N = 15,
    L = o.trunk || 1.78,
    base = [0, 1.9, 1.9];
  const at = S.p.length;
  S.loft(Array.from({ length: N + 1 }, (_, i) => { const t = i / N, r = 0.185 * (1 - t) ** 0.8 + 0.058 + (i === N ? 0.012 : 0); return [[0, base[1] - t * L, base[2]], r * 1.04, r]; }), 10, (q) => (q.i % 2 ? A : tone(A, -0.07)), (q) => ({ part: TRUNK, w: q.k, off: L, lim: q.z - base[2], piv: base })); // prettier-ignore
  void at;
  for (const s of [-1, 1]) {
    // ivory, short
    S.loft([[[s * 0.2, 1.78, 1.76], 0.052, 0.052], [[s * 0.235, 1.6, 1.92], 0.05, 0.05], [[s * 0.255, 1.45, 2.13], 0.04, 0.04], [[s * 0.245, 1.4, 2.34], 0.026, 0.026], [[s * 0.235, 1.41, 2.44], 0.004, 0.004]], 7, () => '#fff0d4', HEAD(P)); // prettier-ignore
    // ears as large as a door, scalloped at their edge
    const e = [s * 0.4, 2.2, 1.16];
    for (const back of [0, 1])
      S.fan(
        (u, v) => {
          const w = 0.98 * u ** 0.85 * (0.62 + 0.6 * sin(min(1, 0.16 + v * 0.95) * PI) - 0.34 * v * v),
            y = 0.34 - v * (1.16 - 0.24 * u) + 0.16 * u * (1 - v),
            r = 0.022 * sin(v * 17) * u;
          return [
            e[0] + s * (w * 0.62 + r * 0.4) + s * (back ? -0.012 : 0.012) * 1,
            e[1] + y,
            e[2] - w * 0.72 + 0.1 * sin(u * PI) - (back ? 0.02 : 0),
          ];
        },
        6,
        7,
        ({ u, v }) =>
          back ? (u > 0.8 ? tone(A, -0.12) : A) : u > 0.82 ? '#c29a9c' : u < 0.25 ? A : v > 0.8 ? '#b58f98' : '#a88893',
        ({ u }) => ({ part: EAR, w: s * soft(u * 1.3), piv: e }),
        { flip: s > 0 !== !!back },
      );
  }
  eyes(S, 0.405, 2.06, 1.6, 0.042, HEAD(P), { ring: '#c8b4b4' });
  legs(S, { x: 0.42, z: [0.72, -1.08], hip: [1.45, 1.4], knee: [0.72, 0.68], r: [[1.62, 0.2], [1.3, 0.3], [0.9, 0.245], [0.62, 0.225], [0.3, 0.205], [0.1, 0.245], [0.0, 0.25]] }, (q, k) => (q.y < 0.06 ? '#e0c8b4' : q.y < 0.55 ? M : q.i % 2 ? A : B), { seg: 10 }); // prettier-ignore
  S.loft([[[0, 1.95, -1.6], 0.035, 0.035], [[0, 1.5, -1.76], 0.028, 0.028], [[0, 1.05, -1.76], 0.02, 0.02], [[0, 0.98, -1.76], 0.05, 0.04], [[0, 0.74, -1.76], 0.012, 0.012]], 6, (q) => (q.k > 0.7 ? '#4a3c50' : B), (q) => ({ part: TAIL, w: soft((1.95 - q.y) / 0.9), piv: [0, 1.95, -1.6] })); // prettier-ignore
  return { S, neck: P, long: 3.4, tall: 2.6, r: 1.15 };
}
function hippo() {
  const S = new Shape(),
    A = '#8e6e7e',
    B = '#735868',
    D = '#a98a92',
    K = '#dba097',
    P = [0, 0.98, 0.92];
  S.loft([[[0, 0.98, -1.55], 0.12, 0.14], [[0, 0.92, -1.45], 0.42, 0.4], [[0, 0.88, -1.0], 0.62, 0.56, 0.52], [[0, 0.86, -0.3], 0.7, 0.62, 0.58], [[0, 0.88, 0.4], 0.66, 0.6, 0.55], [[0, 0.95, 0.9], 0.5, 0.5, 0.48], [[0, 0.98, 1.15], 0.38, 0.4, 0.38]], 14, (q) => (q.up > 0.6 ? D : q.up < -0.35 ? K : q.up < 0 ? A : A)); // prettier-ignore
  // head: brow, then the wide muzzle
  const H = HEAD(P);
  S.loft([[[0, 1.02, 0.85], 0.3, 0.3], [[0, 1.06, 1.15], 0.38, 0.34], [[0, 1.05, 1.42], 0.33, 0.29, 0.24], [[0, 0.99, 1.68], 0.31, 0.22, 0.17], [[0, 0.97, 1.95], 0.4, 0.23, 0.16], [[0, 0.95, 2.16], 0.38, 0.2, 0.15], [[0, 0.93, 2.28], 0.2, 0.1, 0.1]], 14, (q) => (q.i > 3 && q.up < 0.1 ? K : q.up > 0.65 ? D : A), H); // prettier-ignore
  const J = [0, 0.84, 1.18],
    jaw = () => ({ part: JAW, w: 1, piv: J });
  S.loft([[[0, 0.76, 1.1], 0.22, 0.12], [[0, 0.74, 1.45], 0.27, 0.1, 0.13], [[0, 0.73, 1.85], 0.36, 0.09, 0.15], [[0, 0.75, 2.1], 0.33, 0.08, 0.12], [[0, 0.77, 2.2], 0.16, 0.05, 0.05]], 12, (q) => (q.up > 0.3 ? '#ee8f92' : q.up < -0.5 ? K : B), jaw); // prettier-ignore
  for (const s of [-1, 1]) {
    // blunt teeth, seen when it yawns
    S.loft([[[s * 0.24, 0.78, 2.02], 0.035, 0.035], [[s * 0.25, 0.95, 2.05], 0.03, 0.03], [[s * 0.25, 1.0, 2.05], 0.01, 0.01]], 6, () => '#fff0d4', jaw); // prettier-ignore
    S.ball([s * 0.19, 1.16, 2.06], [0.07, 0.05, 0.08], () => tone(A, -0.1), H, { seg: 7, rings: 4 });
    S.ball([s * 0.2, 1.19, 2.12], [0.03, 0.025, 0.03], () => '#4a3448', H, { seg: 6, rings: 3 });
    S.ball([s * 0.24, 1.32, 1.36], [0.09, 0.09, 0.11], () => K, H, { seg: 8, rings: 5 });
    S.ball([s * 0.32, 1.35, 1.38], [0.04, 0.05, 0.05], () => '#2b2140', H, { seg: 7, rings: 4 });
    S.ball([s * 0.35, 1.38, 1.4], 0.016, () => '#ffffff', H, { seg: 5, rings: 3 });
    const e = [s * 0.27, 1.33, 1.08];
    S.loft([[[e[0], e[1], e[2]], 0.03, 0.03], [[e[0] + s * 0.06, e[1] + 0.09, e[2]], 0.075, 0.035], [[e[0] + s * 0.1, e[1] + 0.17, e[2] + 0.01], 0.055, 0.03], [[e[0] + s * 0.11, e[1] + 0.21, e[2] + 0.01], 0.01, 0.01]], 7, (q) => (q.k > 0.3 && q.up > 0 ? K : B), () => ({ part: EAR, w: s, piv: e })); // prettier-ignore
  }
  legs(S, { x: 0.4, z: [0.62, -0.98], hip: [0.72, 0.72], knee: [0.34, 0.34], r: [[0.85, 0.2], [0.6, 0.25], [0.32, 0.17], [0.1, 0.17], [0, 0.2]] }, (q) => (q.y < 0.05 ? K : B)); // prettier-ignore
  S.loft([[[0, 1.0, -1.55], 0.05, 0.05], [[0, 0.7, -1.68], 0.035, 0.06], [[0, 0.55, -1.7], 0.01, 0.03]], 6, () => B, (q) => ({ part: TAIL, w: soft((1.0 - q.y) / 0.4), piv: [0, 1.0, -1.55] })); // prettier-ignore
  return { S, neck: P, long: 3.4, tall: 1.5, r: 1.0 };
}
/** antelope and goat: the same build, other colours and horns */
function buck({
  c = '#cf8546',
  c2 = '#b56e3a',
  belly = '#fbe8cc',
  dark = '#4a3440',
  horn = 0,
  k = 1,
  ear = 1,
  beard = 0,
  spot,
} = {}) {
  const S = new Shape(),
    P = [0, 0.86, 0.36],
    H = HEAD(P);
  const skin = (q) => (q.up < -0.42 ? belly : spot && sin(q.z * 9 + q.a * 2) > 0.5 ? spot : q.up > 0.75 ? c2 : c);
  S.loft([[[0, 0.92, -0.62], 0.05, 0.06], [[0, 0.88, -0.56], 0.14, 0.14, 0.18], [[0, 0.86, -0.36], 0.185, 0.2, 0.2], [[0, 0.8, 0.0], 0.19, 0.19, 0.2], [[0, 0.82, 0.3], 0.165, 0.18, 0.2], [[0, 0.86, 0.46], 0.1, 0.13, 0.15], [[0, 0.88, 0.52], 0.04, 0.05]], 10, skin); // prettier-ignore
  const n = [[0.8, 0.36, 0.13, 0.17], [0.98, 0.46, 0.085, 0.115], [1.16, 0.55, 0.068, 0.085], [1.28, 0.6, 0.066, 0.075], [1.33, 0.62, 0.02, 0.02]]; // prettier-ignore
  S.loft(n.map(([y, z, a, b]) => [[0, y, z], a, b]), 9, (q) => (q.up < -0.3 ? (q.i > 1 ? belly : c) : c), (q) => ({ part: NECK, w: 0.25 + 0.75 * soft((q.y - 0.8) / 0.4), piv: P })); // prettier-ignore
  S.loft([[[0, 1.3, 0.52], 0.03, 0.03], [[0, 1.31, 0.57], 0.07, 0.075], [[0, 1.28, 0.68], 0.066, 0.065, 0.06], [[0, 1.23, 0.8], 0.043, 0.042], [[0, 1.2, 0.88], 0.04, 0.036], [[0, 1.19, 0.92], 0.015, 0.015]], 9, (q) => (q.i > 3 ? dark : q.up < -0.4 ? belly : c), H); // prettier-ignore
  eyes(S, 0.058, 1.315, 0.67, 0.021, H, { ring: belly });
  for (const s of [-1, 1]) {
    const e = [s * 0.055, 1.35, 0.55];
    S.loft([[e, 0.012, 0.012], [[e[0] + s * 0.07 * ear, e[1] + 0.035 * ear, e[2] - 0.02], 0.036, 0.014], [[e[0] + s * 0.15 * ear, e[1] + 0.05 * ear, e[2] - 0.05], 0.006, 0.006]], 6, (q) => (q.up > 0 ? belly : c2), () => ({ part: EAR, w: s * 0.6, piv: e }), { u: [0, 0.6, 0.8] }); // prettier-ignore
    // horns that go back, out and up like the arms of a harp
    if (horn) {
      const h = [[0, 0, 0], [0.03, 0.14, -0.08], [0.09, 0.27, -0.2], [0.12, 0.4, -0.3], [0.1, 0.54, -0.31], [0.07, 0.64, -0.26]]; // prettier-ignore
      S.loft(h.slice(0, horn > 0.7 ? 6 : 4).map(([a, b, d], i, l) => [[s * (0.03 + a * horn), 1.37 + b * horn, 0.6 + d * horn], (0.017 * (1 - i / l.length) + 0.004) * (i % 2 ? 0.86 : 1), 0.017 * (1 - i / l.length) + 0.004]), 6, () => dark, H); // prettier-ignore
    }
  }
  if (beard)
    S.loft(
      [
        [[0, 1.18, 0.82], 0.02, 0.02],
        [[0, 1.08, 0.8], 0.004, 0.004],
      ],
      5,
      () => belly,
      H,
    );
  legs(S, { xs: [0.09, 0.105], z: [0.33, -0.44], hip: [0.74, 0.78], knee: [0.38, 0.4], r: [[0.84, 0.05, 0, 0.09], [0.66, 0.055, 0, 0.08], [0.4, 0.032], [0.22, 0.023], [0.06, 0.026], [0, 0.032]], rh: [[0.94, 0.06, 0.02, 0.12], [0.7, 0.065, 0.02, 0.1], [0.42, 0.034, -0.07], [0.2, 0.024, -0.03], [0.06, 0.026, 0], [0, 0.032, 0.01]] }, (q, kk) => (q.y < 0.04 ? '#3a2a38' : q.y < 0.62 && !spot && (kk ? q.y < 0.34 : 1) && q.up > -0.1 ? dark : q.up < -0.5 ? belly : c), { seg: 6 }); // prettier-ignore
  S.loft([[[0, 0.96, -0.6], 0.02, 0.02], [[0, 0.76, -0.68], 0.024, 0.02], [[0, 0.6, -0.68], 0.022, 0.02], [[0, 0.5, -0.68], 0.004, 0.004]], 5, (q) => (q.k > 0.6 ? dark : q.up < 0 ? belly : c), (q) => ({ part: TAIL, w: soft((0.96 - q.y) / 0.3), piv: [0, 0.96, -0.6] })); // prettier-ignore
  return { S, neck: P, long: 1.5 * k, tall: 1.1 * k, r: 0.4 * k };
}
function zebra() {
  const S = new Shape(),
    P = [0, 1.12, 0.5],
    H = HEAD(P),
    W = '#fff3dc';
  // s: where a stripe runs. It goes round the body, down over the legs and up the neck without a break
  S.loft([[[0, 1.16, -0.86], 0.08, 0.1], [[0, 1.12, -0.78], 0.24, 0.24, 0.28], [[0, 1.08, -0.48], 0.3, 0.29, 0.3], [[0, 1.02, 0.02], 0.31, 0.27, 0.32], [[0, 1.05, 0.44], 0.26, 0.28, 0.3], [[0, 1.12, 0.64], 0.17, 0.2, 0.22], [[0, 1.15, 0.72], 0.06, 0.08]], 12, (q) => (q.up < -0.75 ? W : W), (q) => ({ s: q.z * 5.6 - 3 - max(0, -0.2 - q.z) * q.up * 6 })); // prettier-ignore
  const nk = [[1.06, 0.5, 0.17, 0.26], [1.3, 0.66, 0.12, 0.19], [1.5, 0.8, 0.095, 0.15], [1.64, 0.88, 0.085, 0.12], [1.7, 0.9, 0.02, 0.03]]; // prettier-ignore
  S.loft(nk.map(([y, z, a, b]) => [[0, y, z], a, b]), 10, () => W, (q) => ({ part: NECK, w: 0.25 + 0.75 * soft((q.y - 1.05) / 0.45), piv: P, s: q.along * 6.4 })); // prettier-ignore
  // the mane stands
  S.loft([[[0, 1.3, 0.42], 0.015, 0.02], [[0, 1.46, 0.53], 0.026, 0.09], [[0, 1.66, 0.7], 0.026, 0.1], [[0, 1.8, 0.86], 0.024, 0.07], [[0, 1.78, 0.98], 0.01, 0.02]], 6, () => W, (q) => ({ part: NECK, w: 0.3 + 0.7 * soft((q.y - 1.2) / 0.4), piv: P, s: q.along * 6.4 + 1.4 })); // prettier-ignore
  S.loft([[[0, 1.6, 0.8], 0.04, 0.05], [[0, 1.64, 0.9], 0.1, 0.12], [[0, 1.56, 1.08], 0.09, 0.105, 0.11], [[0, 1.44, 1.26], 0.062, 0.068], [[0, 1.37, 1.37], 0.064, 0.062], [[0, 1.33, 1.43], 0.03, 0.03]], 10, (q) => (q.i > 3 ? '#4a3a4a' : W), (q) => ({ part: NECK, w: 1, piv: P, s: q.i > 3 ? 0.5 : q.along * 9 + abs(q.up) * 0.6 })); // prettier-ignore
  eyes(S, 0.088, 1.6, 1.06, 0.026, H, { ring: W });
  for (const s of [-1, 1]) {
    const e = [s * 0.07, 1.74, 0.9];
    S.loft([[e, 0.02, 0.02], [[e[0] + s * 0.025, e[1] + 0.08, e[2]], 0.036, 0.025], [[e[0] + s * 0.035, e[1] + 0.18, e[2]], 0.008, 0.008]], 7, (q) => (q.k > 0.7 ? '#4a3a4a' : W), () => ({ part: EAR, w: s * 0.6, piv: e, s: 0 })); // prettier-ignore
  }
  legs(S, { xs: [0.14, 0.15], z: [0.42, -0.6], hip: [0.92, 0.96], knee: [0.5, 0.52], bands: 9, r: [[1.05, 0.08, 0, 0.13], [0.82, 0.085, 0, 0.12], [0.52, 0.055], [0.28, 0.038], [0.1, 0.045], [0, 0.06]], rh: [[1.14, 0.09, 0.02, 0.18], [0.86, 0.1, 0.02, 0.15], [0.54, 0.056, -0.08], [0.28, 0.04, -0.03], [0.1, 0.046], [0, 0.06]] }, (q) => (q.y < 0.06 ? '#4a3a4a' : W), { seg: 7 }); // prettier-ignore
  S.loft([[[0, 1.24, -0.84], 0.025, 0.025], [[0, 0.95, -0.94], 0.02, 0.02], [[0, 0.85, -0.94], 0.045, 0.035], [[0, 0.55, -0.92], 0.008, 0.008]], 6, (q) => (q.k > 0.4 ? '#4a3a4a' : W), (q) => ({ part: TAIL, w: soft((1.24 - q.y) / 0.5), piv: [0, 1.24, -0.84] })); // prettier-ignore
  return { S, neck: P, long: 2, tall: 1.6, r: 0.55 };
}
/** how far round from the back: the same on both sides, so that no seam runs through the pattern */
function over(a) {
  return abs(a - PI / 2 > PI ? a - 2.5 * PI : a - PI / 2);
}
function giraffe() {
  const S = new Shape(),
    P = [0, 2.75, 0.62],
    H = HEAD(P),
    W = '#ffe6b4';
  S.loft([[[0, 2.42, -0.92], 0.1, 0.12], [[0, 2.36, -0.82], 0.26, 0.26, 0.34], [[0, 2.4, -0.45], 0.33, 0.34, 0.4], [[0, 2.48, 0.05], 0.36, 0.4, 0.46], [[0, 2.6, 0.5], 0.3, 0.42, 0.5], [[0, 2.72, 0.76], 0.18, 0.28, 0.32], [[0, 2.78, 0.86], 0.06, 0.1]], 12, (q) => (q.up < -0.75 ? '#fff0cf' : W), (q) => ({ s: q.z * 3.2 + 9, t: over(q.a) * 1.7 })); // prettier-ignore
  const nk = [[2.6, 0.58, 0.22, 0.4], [3.05, 0.82, 0.155, 0.25], [3.55, 1.04, 0.125, 0.18], [4.05, 1.24, 0.105, 0.145], [4.45, 1.38, 0.095, 0.125], [4.6, 1.42, 0.03, 0.04]]; // prettier-ignore
  S.loft(nk.map(([y, z, a, b]) => [[0, y, z], a, b]), 10, (q) => (q.up > 0.93 ? '#a8683f' : W), (q) => ({ part: NECK, w: 0.12 + 0.88 * soft((q.y - 2.6) / 1.8), piv: P, s: q.along * 3.6 + 2, t: over(q.a) * 1.15 })); // prettier-ignore
  S.loft([[[0, 4.42, 1.3], 0.05, 0.05], [[0, 4.5, 1.4], 0.12, 0.13], [[0, 4.46, 1.58], 0.11, 0.11, 0.1], [[0, 4.36, 1.8], 0.07, 0.07], [[0, 4.3, 1.96], 0.075, 0.062], [[0, 4.28, 2.03], 0.03, 0.03]], 10, (q) => (q.i > 3 ? '#e8b88a' : q.up > 0.4 ? '#c98a55' : W), H); // prettier-ignore
  eyes(S, 0.108, 4.5, 1.55, 0.032, H, { ring: W });
  for (const s of [-1, 1]) {
    S.loft([[[s * 0.05, 4.58, 1.42], 0.024, 0.024], [[s * 0.06, 4.72, 1.4], 0.02, 0.02], [[s * 0.062, 4.74, 1.4], 0.036, 0.036], [[s * 0.063, 4.79, 1.4], 0.012, 0.012]], 6, (q) => (q.k > 0.5 ? '#4a3440' : '#c98a55'), H); // prettier-ignore
    const e = [s * 0.1, 4.55, 1.36];
    S.loft([[e, 0.02, 0.02], [[e[0] + s * 0.1, e[1] + 0.03, e[2] - 0.02], 0.045, 0.02], [[e[0] + s * 0.21, e[1] + 0.04, e[2] - 0.05], 0.008, 0.008]], 6, () => W, () => ({ part: EAR, w: s * 0.6, piv: e }), { u: [0, 0.8, 0.6] }); // prettier-ignore
  }
  legs(S, { xs: [0.17, 0.18], z: [0.52, -0.62], hip: [2.25, 2.1], knee: [1.12, 1.1], bands: 3.2, r: [[2.55, 0.1, 0, 0.2], [2.1, 0.115, 0, 0.17], [1.2, 0.072], [1.08, 0.075], [0.5, 0.048], [0.12, 0.06], [0, 0.085]], rh: [[2.42, 0.12, 0.02, 0.26], [1.9, 0.12, 0, 0.18], [1.16, 0.07, -0.08], [0.5, 0.05, -0.02], [0.12, 0.06], [0, 0.085]] }, (q) => (q.y < 0.1 ? '#5c4450' : q.y < 0.9 ? '#fff0cf' : W), { seg: 8 }); // prettier-ignore
  S.loft([[[0, 2.5, -0.9], 0.035, 0.035], [[0, 1.8, -1.02], 0.022, 0.022], [[0, 1.65, -1.02], 0.05, 0.04], [[0, 1.2, -1.0], 0.01, 0.01]], 6, (q) => (q.k > 0.4 ? '#4a3440' : W), (q) => ({ part: TAIL, w: soft((2.5 - q.y) / 0.9), piv: [0, 2.5, -0.9] })); // prettier-ignore
  return { S, neck: P, long: 2.6, tall: 4.7, r: 0.75 };
}
function croc() {
  const S = new Shape(),
    A = '#7b7a4e',
    B = '#5e6244',
    Y = '#ded093',
    w = (q) => ({ part: WAVE, w: q.z < -0.2 ? soft((-0.2 - q.z) / 2) * 1.0 : q.z > 0.5 ? 0.12 * (q.z - 0.5) : 0 });
  S.loft([[[0, 0.1, -2.35], 0.01, 0.02], [[0, 0.13, -1.9], 0.045, 0.1], [[0, 0.16, -1.3], 0.1, 0.12], [[0, 0.2, -0.75], 0.2, 0.15], [[0, 0.22, -0.2], 0.28, 0.17], [[0, 0.22, 0.35], 0.27, 0.17], [[0, 0.21, 0.72], 0.18, 0.14], [[0, 0.21, 0.92], 0.17, 0.12], [[0, 0.2, 1.12], 0.15, 0.1], [[0, 0.17, 1.4], 0.09, 0.055], [[0, 0.165, 1.62], 0.085, 0.055], [[0, 0.165, 1.7], 0.03, 0.03]], 12, (q) => (q.up < -0.3 ? Y : sin(q.z * 9) > 0.35 ? B : A), w); // prettier-ignore
  // its back: two rows of ridges, one on the tail
  for (let i = 0; i < 15; i++) {
    const z = 0.55 - i * 0.18,
      h = 0.2 + (i < 8 ? 0.16 : 0.13 - (i - 8) * 0.004),
      k = i < 9 ? [-1, 1] : [0];
    for (const s of k) S.loft([[[s * 0.09, h - 0.03, z + 0.07], 0.03, 0.02], [[s * 0.09, h + 0.055, z - 0.02], 0.018, 0.05], [[s * 0.09, h - 0.02, z - 0.08], 0.01, 0.01]], 5, () => B, w); // prettier-ignore
  }
  for (const s of [-1, 1]) {
    S.ball([s * 0.085, 0.31, 1.08], [0.045, 0.05, 0.06], () => A, w, { seg: 7, rings: 4 });
    S.ball([s * 0.115, 0.325, 1.1], [0.02, 0.03, 0.03], () => '#ffd257', w, { seg: 6, rings: 3 });
    S.ball([s * 0.13, 0.325, 1.11], [0.01, 0.018, 0.014], () => '#2b2140', w, { seg: 5, rings: 3 });
    S.ball([s * 0.03, 0.22, 1.63], 0.02, () => B, w, { seg: 5, rings: 3 });
    for (const z of [0.45, -0.5]) S.loft([[[s * 0.2, 0.2, z], 0.07, 0.07], [[s * 0.38, 0.17, z - 0.04], 0.05, 0.05], [[s * 0.44, 0.05, z + 0.06], 0.045, 0.045], [[s * 0.47, 0.02, z + 0.2], 0.06, 0.02], [[s * 0.47, 0.02, z + 0.25], 0.01, 0.01]], 6, () => A, w, { u: [0, 0, 1] }); // prettier-ignore
  }
  return { S, neck: [0, 0.2, 0.7], long: 4, tall: 0.4, r: 0.6 };
}
/** a wading bird or a bird of prey. Its wings lie along the body on the ground and open in the air */
function bird(o = {}) {
  const {
      body = '#fff8ea',
      wing = '#fff8ea',
      tip = wing,
      head = body,
      bill = '#ffbe3a',
      leg = '#3a3148',
      neck = 0.34,
      l = 0.42,
      span = 0.62,
      hook = 0,
      tail = wing,
    } = o,
    S = new Shape(),
    y = l,
    P = [0, y + 0.06, 0.12],
    H = HEAD(P);
  S.loft([[[0, y - 0.02, -0.3], 0.02, 0.008], [[0, y - 0.01, -0.2], 0.05, 0.025], [[0, y + 0.01, -0.06], 0.075, 0.075], [[0, y + 0.03, 0.08], 0.07, 0.075], [[0, y + 0.05, 0.16], 0.025, 0.03]], 8, (q) => (q.i < 2 ? tail : body)); // prettier-ignore
  const n = neck;
  S.loft([[[0, y + 0.03, 0.12], 0.045, 0.05], [[0, y + 0.03 + n * 0.32, 0.2], 0.028, 0.03], [[0, y + 0.03 + n * 0.68, 0.15], 0.022, 0.024], [[0, y + 0.03 + n, 0.19], 0.028, 0.03], [[0, y + 0.03 + n + 0.01, 0.26], 0.012, 0.012]].map((r) => (n < 0.15 ? [r[0], r[1] * 1.7, r[2] * 1.7] : r)), 7, () => head, (q) => ({ part: NECK, w: 0.3 + 0.7 * soft((q.y - y - 0.03) / (n * 0.6)), piv: P })); // prettier-ignore
  const h = y + 0.03 + n;
  S.loft(hook ? [[[0, h, 0.24], 0.022, 0.026], [[0, h - 0.004, 0.3], 0.014, 0.02], [[0, h - 0.03, 0.325], 0.004, 0.006]] : [[[0, h, 0.23], 0.014, 0.016], [[0, h - 0.012, 0.37], 0.004, 0.005]], 6, () => bill, H); // prettier-ignore
  for (const s of [-1, 1]) {
    S.ball([s * (n < 0.15 ? 0.042 : 0.026), h + 0.012, 0.215], 0.0085, () => '#2b2140', H, { seg: 5, rings: 3 });
    // legs of two thin sticks, a small foot
    S.loft([[[s * 0.03, y - 0.02, 0.0], 0.01, 0.01], [[s * 0.03, y * 0.5, -0.02], 0.0075, 0.0075], [[s * 0.03, 0.012, 0.01], 0.0065, 0.0065], [[s * 0.03, 0.008, 0.07], 0.012, 0.004]], 4, () => leg, (q) => ({ part: LEG, w: max(0.001, soft((y * 0.55 - q.y) / (y * 0.1))), off: s > 0 ? 0 : PI, lim: y * 0.5, piv: [s * 0.03, y, 0] })); // prettier-ignore
    for (const back of [0, 1])
      S.fan(
        (u, v) => {
          const w = span * u,
            c = (0.2 + 0.05 * sin(u * PI)) * (1 - 0.55 * u ** 2.2);
          return [s * (0.05 + w), y + 0.055 + (back ? -0.006 : 0.006), 0.1 - 0.05 * u - v * c - 0.05 * u * v];
        },
        5,
        2,
        ({ u }) => (u > 0.62 ? tip : wing),
        ({ u }) => ({ part: WING, w: s * u, lim: y + 0.055 }),
        { flip: s > 0 === !!back },
      );
  }
  return { S, neck: P, long: 0.6, tall: h, r: 0.2 };
}
/** how many are wanted -> shapes. The number of a kind is what the paint knows it by */
export const KINDS = {
  elephant: { n: 1, make: elephant },
  hippo: { n: 2, make: hippo },
  lechwe: { n: 3, make: () => buck({ horn: 0 }) },
  ram: { n: 3, make: () => buck({ horn: 1.05, c: '#c67a3c' }) },
  zebra: { n: 4, make: zebra },
  giraffe: { n: 5, make: giraffe },
  croc: { n: 6, make: croc },
  egret: { n: 7, make: () => bird() },
  eagle: { n: 8, make: () => bird({ body: '#7a4a3c', wing: '#4a3440', tip: '#33263a', head: '#fff8ea', tail: '#fff8ea', neck: 0.1, l: 0.2, span: 0.95, hook: 1, leg: '#ffbe3a' }) },
  goat: { n: 9, make: () => buck({ horn: 0.45, c: '#fff0d8', c2: '#f0d8b4', belly: '#fff8ea', dark: '#6a4a44', beard: 1, spot: '#a8683f' }) },
  kid: { n: 9, make: () => buck({ horn: 0.2, c: '#a8683f', c2: '#8a5236', belly: '#fff0d8', dark: '#5c4040', spot: '#fff0d8' }) },
}; // prettier-ignore
const BEND_PARS = /* glsl */ `
attribute vec4 rig; attribute vec3 piv; attribute vec4 who; uniform highp sampler2D uH; varying vec3 bK;
vec2 rot2(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }
void beast(inout vec3 p, inout vec3 n) {
  int w = int(who.x + .5), part = int(rig.x + .5);
  vec4 A = texelFetch(uH, ivec2(0, w), 0), B = texelFetch(uH, ivec2(1, w), 0), G = texelFetch(uH, ivec2(2, w), 0), D = texelFetch(uH, ivec2(3, w), 0), E = texelFetch(uH, ivec2(4, w), 0);
  float head = 0.;
  if (part == 1) { // a leg: the lower half folds, then all of it swings
    float k = abs(rig.y), g = G.x + rig.z, kn = G.y * max(0., -cos(g)) * k * (rig.y < 0. ? 1.7 : -.9) + B.w * k * (rig.y < 0. ? 2.3 : -2.2), hi = G.y * sin(g) - B.w * (rig.y < 0. ? 1.1 : -1.2);
    p.yz = rot2(p.yz - vec2(rig.w, piv.z), kn) + vec2(rig.w, piv.z); n.yz = rot2(n.yz, kn);
    p.yz = rot2(p.yz - piv.yz, hi) + piv.yz; n.yz = rot2(n.yz, hi);
  } else if (part == 2) head = rig.y;
  else if (part == 3) { // a trunk: a bow of even bend
    float a = D.x, k = abs(D.y) < .02 ? .02 : D.y, t = rig.y, th = a + k * t; vec2 c = vec2(-(sin(th) - sin(a)) / k, (cos(a) - cos(th)) / k) * rig.z;
    p = vec3(p.x, piv.y + c.x + rig.w * sin(th), piv.z + c.y + rig.w * cos(th)); n = vec3(n.x, n.z * sin(th), n.z * cos(th)); head = 1.;
  } else if (part == 4) { p.xz = rot2(p.xz - piv.xz, D.z * rig.y) + piv.xz; n.xz = rot2(n.xz, D.z * rig.y); head = 1.; }
  else if (part == 5) { p.yz = rot2(p.yz - piv.yz, E.w) + piv.yz; n.yz = rot2(n.yz, E.w); head = 1.; }
  else if (part == 6) { p.xy = rot2(p.xy - piv.xy, D.w * rig.y) + piv.xy; }
  else if (part == 7) p.x += sin(G.x - p.z * 1.7) * G.y * rig.y;
  else if (part == 8) { // wings: folded along the back, or open and beating
    float s = sign(rig.y), u = abs(rig.y), l = abs(p.x) - .05, a = D.x * (.6 + .32 * u); vec3 f = vec3(s * (.062 + .012 * u), rig.w - .02 - .03 * u, p.z - l * .52), o = vec3(s * (.05 + l * cos(a)), p.y + l * sin(a), p.z);
    p = mix(f, o, D.y); n = mix(vec3(s, .3, 0.), vec3(-s * sin(a) * sign(n.y), cos(a) * sign(n.y), 0.), D.y);
  }
  if (head > 0.) { p.yz = rot2(p.yz - E.yz, G.z * head) + E.yz; n.yz = rot2(n.yz, G.z * head); p.xz = rot2(p.xz - vec2(0., E.z), -G.w * head) + vec2(0., E.z); n.xz = rot2(n.xz, -G.w * head); }
  p *= B.x; p.yz = rot2(p.yz, -B.y); n.yz = rot2(n.yz, -B.y); p.xy = rot2(p.xy, B.z); n.xy = rot2(n.xy, B.z);
  p.xz = rot2(p.xz, -A.w); n.xz = rot2(n.xz, -A.w); p += A.xyz;
}
`;
/** in metres, through a lens of 55 degrees */
const FAR = 19,
  /** from here on nobody's shadow reaches the two shadow pictures round the player: 34 m wide, 9 m before the player, and the evening sun is low */
  SHADE = 55;
/** list: names of KINDS, one for each animal. Gives { mesh, rows: the numbers, kinds, look(x, z, k) }. mesh is what the eye sees, with one more below it
 *  that only throws the shadows. look: whoever is farther than FAR from x, z has the plain skin. k: see near.js */
export function herd(list) {
  const made = {},
    P = [],
    N = [],
    K = [],
    R = [],
    V = [],
    Q = [],
    own = [],
    kinds = list.map((k) => (made[k] ||= KINDS[k].make()));
  let base = 0;
  list.forEach((name, w) => {
    const { S } = kinds[w],
      n = S.p.length / 3,
      kind = KINDS[name].n;
    for (const [a, b] of [[P, S.p], [N, S.n], [K, S.c], [R, S.rig], [V, S.piv]]) for (let i = 0; i < b.length; i++) a.push(b[i]); // prettier-ignore
    // number of the animal, kind + across (0..1), along
    for (let i = 0; i < n; i++) Q.push(w, kind, S.st[i * 2], S.st[i * 2 + 1]);
    own.push([S.i, S.j].map((l) => Uint32Array.from(l, (i) => i + base)));
    base += n;
  });
  const g = new THREE.BufferGeometry(),
    F = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
  g.setAttribute('position', F(P, 3));
  g.setAttribute('normal', F(N, 3));
  g.setAttribute('color', F(K, 3));
  g.setAttribute('rig', F(R, 4));
  g.setAttribute('piv', F(V, 3));
  g.setAttribute('who', F(Q, 4));
  const size = (w) => own.reduce((n, o) => n + o[w].length, 0),
    I = new Uint32Array(size(0)),
    light = new Uint32Array(size(1)),
    plain = list.map(() => 0),
    close = list.map(() => true),
    fill = (to, w, who = own.keys(), n = 0) => {
      for (const i of who) {
        const q = own[i][w ?? plain[i]];
        to.set(q, n);
        n += q.length;
      }
      return n;
    },
    /** those close by first, and how many corners that is */
    shades = () => {
      const [a, b] = [true, false].map((v) => [...own.keys()].filter((i) => close[i] === v)),
        n = fill(light, 1, a);
      fill(light, 1, b, n);
      return n;
    };
  let want = fill(I),
    cast = shades();
  g.setIndex(new THREE.BufferAttribute(I, 1));
  arrives(g.index, () => g.setDrawRange(0, want));
  const rows = new Float32Array(list.length * 5 * 4),
    tex = new THREE.DataTexture(rows, 5, list.length, THREE.RGBAFormat, THREE.FloatType);
  tex.minFilter = tex.magFilter = THREE.NearestFilter;
  const u = { uH: { value: tex } },
    bend = (s, shadow) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\n' + BEND_PARS)
        // the shadow's program has its normals only behind an #ifdef: there the bending happens with the corner itself
        .replace(
          '#include <begin_vertex>',
          shadow
            ? '#include <begin_vertex>\n { vec3 bn = vec3(0., 1., 0.); beast(transformed, bn); bK = vec3(0.); }'
            : '#include <begin_vertex>\n transformed = beastP;',
        ) // prettier-ignore
        .replace(
          '#include <beginnormal_vertex>',
          shadow
            ? '#include <beginnormal_vertex>'
            : '#include <beginnormal_vertex>\n vec3 beastP = position; beast(beastP, objectNormal); bK = who.yzw;',
        );
    };
  const m = paint({ vertexColors: true, kind: 'cloth', drift: 0, side: THREE.FrontSide });
  m.onBeforeCompile = (s) => {
    bend(s);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 bK;').replace('#include <color_fragment>', `#include <color_fragment>
      { float e = fwidth(bK.y) * .8 + .001, k = floor(bK.x + .5);
        // stripes with soft wide swings, as if a brush had drawn them
        if (k == 4. && diffuseColor.r > .7) { float t = abs(fract(bK.y) - .5) * 2.; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.075, .05, .085), clamp((t - .54) / (e * 2.) + .5, 0., 1.) * (1. - smoothstep(.35, .8, e))); }
        // patches with pale lines between them: how much nearer the nearest middle is than the next
        if (k == 5. && diffuseColor.r > .7 && diffuseColor.b < .62) { vec2 g = vec2(bK.y, bK.z) * 1.15, i = floor(g), f = g - i; float a = 9., b = 9.;
          for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 o = vec2(float(x), float(y)), h = fract(sin(vec2(dot(i + o, vec2(127.1, 311.7)), dot(i + o, vec2(269.5, 183.3)))) * 437.5);
            float d = length(o + .2 + .6 * h - f); if (d < a) { b = a; a = d; } else b = min(b, d); }
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.40, .135, .045), clamp((b - a - .13) / max(e * 3., .02) + .5, 0., 1.)); }
      }`); // prettier-ignore
  };
  m.customProgramCacheKey = () => 'cuando herd';
  const mesh = new THREE.Mesh(g, m),
    d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  d.onBeforeCompile = (s) => bend(s, true);
  d.customProgramCacheKey = () => 'cuando herd shadow';
  mesh.customDepthMaterial = d;
  mesh.name = 'the herd';
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  // a shadow of an elephant is the same with a quarter of its corners. This one is nothing for the eye, everything for the shadow pictures
  const G = new THREE.BufferGeometry(),
    dark = new THREE.Mesh(G, m);
  for (const k of ['position', 'normal', 'rig', 'piv', 'who']) G.setAttribute(k, g.attributes[k]);
  G.setIndex(new THREE.BufferAttribute(light, 1));
  G.setDrawRange(0, -1);
  dark.onBeforeShadow = (r, o, c, cam) => G.setDrawRange(0, cam.right > 50 ? Infinity : cast);
  dark.onAfterShadow = () => G.setDrawRange(0, -1);
  dark.customDepthMaterial = d;
  dark.name = 'shadows of the herd';
  dark.frustumCulled = false;
  dark.castShadow = true;
  mesh.add(dark);
  // the neck of each stands in its row for good
  list.forEach((_, w) => rows.set([0, kinds[w].neck[1], kinds[w].neck[2], 0], w * 20 + 16));
  list.forEach((_, w) => (rows[w * 20 + 4] = 1));
  return {
    mesh,
    rows,
    tex,
    kinds,
    tris: I.length / 3,
    look(x, z, k) {
      let news = false,
        dark = false;
      for (let w = 0; w < list.length; w++) {
        const m = hypot(rows[w * 20] - x, rows[w * 20 + 2] - z),
          near = m < SHADE,
          d = m * k,
          p = d > FAR + (plain[w] ? -1.5 : 1.5) ? 1 : 0;
        if (p !== plain[w]) (plain[w] = p), (news = true);
        if (near !== close[w]) (close[w] = near), (dark = true);
      }
      if (dark) (cast = shades()), (G.index.needsUpdate = true);
      if (!news) return;
      want = fill(I);
      g.index.clearUpdateRanges();
      g.index.addUpdateRange(0, want);
      g.index.needsUpdate = true;
    },
    drop: () => (g.dispose(), G.dispose(), m.dispose(), d.dispose(), tex.dispose()),
  };
}
export { mix, dice, sqrt };
