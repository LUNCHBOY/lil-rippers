// The ground of the place and the faces of its steps: terraces, stairs cut into the stone, the room inside the rock. In the measures of the whole
// place, not of a piece. Pure, runs in node.
import { dice, floorOn, pool } from '../kit/draw.js';
import { wallWith } from '../kit/build.js';
import { C } from './look.js';
import { cliff, dado, sheet, steps, awake, empty, HUE, tone, rect, disc, arc, flat, lit } from './rock.js';
import { kilim } from './wool.js';
import { parapet, rail } from './stone.js';
import { sign } from './signs.js';
import { pottery } from './potter.js';
import { glassLamp, brassLamp, sofa } from './things.js';
import { Y, A, B, CC, CW, D, GARDEN, ROOM_IN as I, NICHE as N, POT, STAIR } from './plan.js';
const { PI, sin, cos, abs, min, max, hypot, sign: sgn } = Math;
/** solid ground from corner to corner, its upper side at y */
const block = (out, x0, z0, x1, z1, y, y0 = -4, s = 'floor') => out.hardBox([(x0 + x1) / 2, (y + y0) / 2, (z0 + z1) / 2], [x1 - x0, y - y0, z1 - z0], { s }); // prettier-ignore
const plate = (out, x0, z0, x1, z1, y, c = C.floor) => floorOn(out, rect(x0, z0, x1, z1), c, y);
/** stones somebody has laid by hand, none like the other: each is what is nearer to it than to its neighbours. keep(x, z): 0..1 how likely one lies there */
const flags = (out, x0, z0, x1, z1, y, keep, o = {}) => {
  const r = dice(o.seed || 1),
    s = o.s || 0.92,
    nx = Math.ceil((x1 - x0) / s) + 2,
    nz = Math.ceil((z1 - z0) / s) + 2,
    P = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) P.push([x0 + (i - 0.5 + (j % 2) * 0.5 + (r() - 0.5) * 0.55) * s, z0 + (j - 0.5 + (r() - 0.5) * 0.55) * s, r(), r()]); // prettier-ignore
  P.forEach(([x, z, a, b], k) => {
    if (x < x0 || x > x1 || z < z0 || z > z1 || a > keep(x, z)) return;
    let Q = [[-s, -s], [s, -s], [s, s], [-s, s]]; // prettier-ignore
    for (let j = -2; j < 3; j++)
      for (let i = -2; i < 3; i++) {
        const q = P[k + j * nx + i];
        if (!q || (!i && !j)) continue;
        const dx = q[0] - x, dz = q[1] - z, l = hypot(dx, dz); // prettier-ignore
        if (l > s * 2.2) continue;
        // cut away what is nearer to the neighbour, and a joint
        const d = l / 2 - 0.028, side = (p) => (p[0] * dx + p[1] * dz) / l - d, R = []; // prettier-ignore
        Q.forEach((p, m) => {
          const n = Q[(m + 1) % Q.length], e = side(p), f = side(n); // prettier-ignore
          if (e <= 0) R.push(p);
          if (e < 0 !== f < 0) R.push([p[0] + ((n[0] - p[0]) * e) / (e - f), p[1] + ((n[1] - p[1]) * e) / (e - f)]);
        });
        Q = R;
      }
    // no stone hangs over an edge
    for (const [ex, ez, d] of o.ends?.(x, z) || []) {
      const e = (p) => (p[0] + x) * ex + (p[1] + z) * ez - d, R = []; // prettier-ignore
      Q.forEach((p, m) => { const n = Q[(m + 1) % Q.length], a = e(p), b = e(n); if (a <= 0) R.push(p); if (a < 0 !== b < 0) R.push([p[0] + ((n[0] - p[0]) * a) / (a - b), p[1] + ((n[1] - p[1]) * a) / (a - b)]); }); // prettier-ignore
      Q = R;
    }
    if (Q.length < 3) return;
    const lay = (R, c) => R.length > 2 && floorOn(out, R.map((p) => [p[0] + x, p[1] + z]), c, y + 0.006, { m: 'mark' }); // prettier-ignore
    lay(Q, C.slab[(b * 4) | 0]);
  });
};
/** near a way through these points: 1 on it, 0 from w on */
const along = (pts, w) => (x, z) => {
  let d = 9;
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]], l = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, t = max(0, min(1, ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / l)); // prettier-ignore
    d = min(d, hypot(a[0] + (b[0] - a[0]) * t - x, a[1] + (b[1] - a[1]) * t - z));
  }
  return min(1, max(0, (w - d) * 1.6));
};
const ringOn = (out, r0, r1, c, y, n = 40) => { for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, b = ((i + 0.94) / n) * 2 * PI; floorOn(out, [[cos(a) * r0, sin(a) * r0], [cos(b) * r0, sin(b) * r0], [cos(b) * r1, sin(b) * r1], [cos(a) * r1, sin(a) * r1]], typeof c === 'function' ? c(i) : c, y, { m: 'mark' }); } }; // prettier-ignore
/** a star of eight points laid in the floor, every point folded into a light and a darker half, a turquoise line round it. r0: what stays free in its middle */
const star = (out, x, z, R, y, r0 = 0) => {
  for (const [k, h] of [[1, 0.003], [0.955, 0.0075]]) for (let i = 0; i < 16; i++) {
    const a = (i * PI) / 8, p = (j) => { const l = R * k * (j % 2 ? 0.765 : 1), t = (j * PI) / 8; return [x + cos(t) * l, z + sin(t) * l]; }; // prettier-ignore
    const P = [p(i), p(i + 1)], Q = r0 ? [[x + cos(a + PI / 8) * r0, z + sin(a + PI / 8) * r0], [x + cos(a) * r0, z + sin(a) * r0]] : [[x, z]]; // prettier-ignore
    floorOn(out, [...P, ...Q].reverse(), k === 1 ? C.sea : i % 2 ? C.slab[0] : tone(C.slab[2], 0.1), y + h, { m: 'mark' });
  }
}; // prettier-ignore
export function ground(out) {
  // the bowl's terrace, and the landing over the garden
  block(out, ...A, Y.a);
  block(out, 5.4, -8.85, 7.1, -6.8, Y.a);
  plate(out, ...A, Y.a);
  plate(out, 5.4, -8.9, 7.1, -6.8, Y.a);
  const way = along([[8, 3.1], [6, 4.6], [2, 5.6], [-3, 5.6], [-7, 4.2]], 1.2), down = along([[5.6, 1], [6.2, -2], [6.25, -8.9]], 1.0); // prettier-ignore
  flags(out, -7.3, -8.85, 8.7, 6.4, Y.a, (x, z) => (hypot(x, z) < 5.3 ? 0 : max(way(x, z), down(x, z))), {
    ends: (x, z) => { const E = [[1, 0, 8.95], [-1, 0, 7.45]]; if (z < -6.8) return [[1, 0, x > 5.4 && x < 7.1 ? 7.05 : -99], [-1, 0, -5.45], [0, -1, 8.85]]; if (x < 5.9 || x > 6.6) E.push([0, -1, 6.78]); return E; } }); // prettier-ignore
  star(out, 0, 0, 5.2, Y.a, 1.7);
  // rings round the bowl, cut into the floor and filled with coloured stone
  ringOn(out, 2.5, 2.68, (i) => (i % 2 ? C.sea : C.lime), Y.a + 0.012, 48);
  ringOn(out, 1.75, 2.42, (i) => C.slab[(i * 7) % 4], Y.a + 0.012, 20);
  // under the rock: the lamp room, the stand, the potter
  block(out, I.x0, 6.6, I.x1, I.z1, Y.a);
  block(out, I.x1, 6.6, 5.5, N.d + 6.6, Y.a);
  block(out, POT.x0, -7, POT.x1, B[1] + POT.d, Y.g);
  for (const x of [POT.x0 + 0.17, POT.x1 - 0.17])
    out.hardBox([x, Y.g + POT.h / 2, -6.88], [0.34, POT.h, 0.5], { s: 'rock' }); // the sides of its opening
  // breakfast: the stair is cut out of it, the potter's cave lies under it
  block(out, B[0] - 2.5, B[1], POT.x0, B[3], Y.b); // on under the rock: nobody drops into the crack
  block(out, POT.x1, B[1], -7.5, 2.8, Y.b);
  block(out, POT.x0, B[1] + POT.d, POT.x1, 2.8, Y.b);
  block(out, POT.x0, B[1], POT.x1, B[1] + POT.d, Y.b, Y.g + POT.h);
  block(out, POT.x0, 2.8, -10.6, 5, Y.b);
  // a floor with a corner cut out of it is laid in pieces
  plate(out, B[0] - 3, B[1], -7.5, 2.8, Y.b);
  plate(out, B[0] - 3, 2.8, -10.6, 5, Y.b);
  flags(
    out,
    -16,
    -6.6,
    -7.7,
    4.9,
    Y.b,
    along(
      [
        [-10.9, 4.4],
        [-12.2, 2],
        [-12.4, -3],
        [-14.6, -6.2],
      ],
      1.3,
    ),
    // the stair comes up through a corner of it
    { seed: 8, ends: (x, z) => (z > 2.8 ? (x > -10.6 ? [[1, 0, -99]] : [[1, 0, -10.65]]) : [[1, 0, -7.55], ...(x > -10.9 ? [[0, 1, 2.75]] : [])]) }, // prettier-ignore
  );
  // the upper terrace: over the lamp room its floor is a roof
  block(out, CW[0], CW[1], -11.7, CW[3], Y.c);
  block(out, -9.2, CW[1], -7.5, CW[3], Y.c);
  block(out, -11.7, 8.15, -9.2, CW[3], Y.c);
  block(out, -10.6, 5, -9.2, 8.15, Y.b);
  block(out, -7.5, 6.6, I.x0, CC[3], Y.c);
  block(out, I.x1, N.d + 6.6, 5.5, CC[3], Y.c);
  block(out, I.x1, 6.6, N.x - N.w / 2, N.d + 6.6, Y.c);
  block(out, N.x + N.w / 2, 6.6, 5.5, N.d + 6.6, Y.c);
  block(out, N.x - N.w / 2, 6.6, N.x + N.w / 2, N.d + 6.6, Y.c, N.h);
  block(out, I.x0, I.z1, I.x1, CC[3], Y.c);
  block(out, I.x0, 6.6, I.x1, I.z1, Y.c, I.h);
  block(out, CW[0], CW[3], 5.5, CW[3] + 0.8, Y.c); // under the wall behind it
  plate(out, -19, 5, -11.7, 8.15, Y.c);
  plate(out, -9.2, 5, -7.5, 8.15, Y.c);
  plate(out, -19, 8.15, -7.5, 14.5, Y.c);
  plate(out, -7.5, 6.6, 5.5, 14.5, Y.c);
  flags(
    out,
    -12,
    8.3,
    5.3,
    14,
    Y.c,
    along(
      [
        [-11, 9],
        [-9, 10.4],
        [0, 10.3],
        [5.4, 9.8],
      ],
      1.35,
    ),
    { seed: 11, ends: () => [[0, -1, -8.2], [1, 0, 5.45]] }, // prettier-ignore
  );
  // arrival
  block(out, ...D, Y.d);
  block(out, 5.5, 6.6, 9.4, 14.5, Y.d);
  plate(out, ...D, Y.d);
  plate(out, 5.63, 6.6, 9, 13, Y.d);
  plate(out, 5.63, 13, 9.4, 14.5, Y.d);
  block(out, 9.3, 13, 16.2, 16, Y.d); // the arches stand on it, and one can step under them
  flags(
    out,
    9.2,
    -6,
    17.4,
    12.6,
    Y.d,
    along(
      [
        [9, 3.1],
        [12, 4],
        [14.4, 7.6],
        [11, 9.8],
      ],
      1.7,
    ),
    { seed: 14, ends: () => [[-1, 0, -9.05]] },
  );
  star(out, 13.2, 4.2, 2.7, Y.d + 0.006);
  for (const x of [-4.4, 1.2]) star(out, x, 10.4, 1.75, Y.c + 0.006);
  // the garden: earth, a trodden way
  block(out, GARDEN[0], GARDEN[1] - 0.6, GARDEN[2] + 0.6, GARDEN[3], Y.g);
  out.hardBox([-18.0, 8.2, -13.75], [2.1, 21.5, 13.5], { s: 'rock' }); // beside the stair the rock begins: the edge of the place
  plate(out, ...GARDEN, Y.g, C.earth);
  // the way one treads, in one wide sweep round the pigeon houses, and a meadow where nobody walks
  const lane = (L, w, c, y) => { for (let i = 1; i < L.length; i++) { const at = (k) => { const a = L[max(0, k - 1)], b = L[min(L.length - 1, k + 1)], l = hypot(b[0] - a[0], b[1] - a[1]), e = w * (1 + 0.14 * sin(k * 2.3)); return [(-(b[1] - a[1]) / l) * e, ((b[0] - a[0]) / l) * e]; }, [a, b, m, n] = [L[i - 1], L[i], at(i - 1), at(i)]; floorOn(out, [[a[0] - m[0], a[1] - m[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]], [a[0] + m[0], a[1] + m[1]]], c, y, { m: 'mark' }); } }; // prettier-ignore
  floorOn(out, Array.from({ length: 26 }, (_, i) => { const a = -(i / 26) * 2 * PI; return [-3.6 + cos(a) * 11.6 * (1 + 0.05 * sin(a * 5)), -15.2 + sin(a) * 4.4 * (1 + 0.09 * sin(a * 4 + 1))]; }), '#a9a05c', Y.g + 0.008, { m: 'mark' }); // prettier-ignore
  floorOn(out, Array.from({ length: 22 }, (_, i) => { const a = -(i / 22) * 2 * PI; return [-2.2 + cos(a) * 9.2 * (1 + 0.06 * sin(a * 4)), -16.4 + sin(a) * 2.6 * (1 + 0.1 * sin(a * 3 + 2))]; }), '#bfb068', Y.g + 0.016, { m: 'mark' }); // prettier-ignore
  lane([[9, -8.2], [2.2, -8.7], [-1.5, -8.9], [-6, -9.1], [-9, -9.0], [-13, -9.4], [-15.2, -11.6], [-15.9, -13.4]], 1.55, '#e8c3ac', Y.g + 0.024);
  lane([[4.6, -8.9], [4.9, -11.4], [5.1, -13.8], [3.8, -15.8], [0.4, -16.6], [-3.4, -16.6], [-6.8, -15.9], [-8.9, -13.4], [-9.6, -10.0]], 0.95, '#dcb39a', Y.g + 0.032);
}
export function stairs(out) {
  for (const k in STAIR) {
    const s = STAIR[k];
    out.in(...s.at, (s.rot * PI) / 180, (o) => steps(o, s.w, s.n, { ...s, seed: s.n + s.w }));
  }
  // the long way up from the garden, and the long stair by the arrival
  const g = STAIR.gb, d = STAIR.cd; // prettier-ignore
  out.in(g.at[0] + g.w / 2, Y.g, g.at[2], PI / 2, (q) => under(q, [[-2.5, 0.42, 1.0, C.sea], [-3.95, 0.52, 1.75, '#c8724a'], [-5.5, 0.62, 2.55, 'wood']])); // prettier-ignore
  out.in(d.at[0], Y.d, d.at[2] - d.w / 2, PI, (q) => under(q, [[1.95, 0.36, 0.8, '#c8724a'], [3.2, 0.48, 1.55, 'wood']])); // prettier-ignore
  out.in(d.at[0], Y.d, d.at[2] + d.w / 2, 0, (q) => under(q, [[-2.15, 0.44, 0.95, C.saffron], [-3.5, 0.52, 1.8, C.indigo]])); // prettier-ignore
}
/** stores under a stair, seen from its side: painted arches that grow with it, a jar or cut wood in each. L: [x along the side, half its width, its height, what stands in it] */
function under(out, L) {
  const arch = (x, k, h, z, c, m) => flat(out, [[x - k, 0], [x + k, 0], ...arc(x, h - k * 0.9, k, 0, PI, 10, k * 0.9)], z, c, { m: m || 'mark' }); // prettier-ignore
  for (const [x, k, h, what] of L) {
    arch(x, k + 0.13, h + 0.14, 0.012, C.lime), arch(x, k, h, 0.018, '#5a2f4c');
    flat(out, [[x - k, 0], [x + k * 0.55, 0], ...arc(x - k * 0.22, h - k * 1.05, k * 0.78, 0, PI, 8, k * 0.8)], 0.024, '#7a4152');
    if (what === 'wood') for (let j = 0; j < 4; j++) for (let i = 0; i < 4 - (j % 2); i++) { const r = k * 0.225, a = x + (i - (3 - (j % 2)) / 2) * r * 2.05, b = r * (1 + j * 1.8); flat(out, disc(a, b, r, 9), 0.03, C.wood2), flat(out, disc(a, b, r * 0.68, 8), 0.036, C.pale); } // prettier-ignore
    else {
      const j = (P, z, c) => flat(out, [...P.map(([u, v]) => [x + u * k, v * h * 0.62]), ...[...P].reverse().map(([u, v]) => [x - u * k, v * h * 0.62])], z, c);
      j([[0.26, 0], [0.5, 0.28], [0.58, 0.55], [0.44, 0.8], [0.24, 0.9], [0.32, 1]], 0.03, what), j([[0.555, 0.45], [0.58, 0.55], [0.545, 0.64]], 0.036, C.lime); // prettier-ignore
    }
  }
}
/** the faces of the steps of the theatre */
export function faces(out) {
  // ---- the house in the rock, looking at the bowl: a lamp room behind two arches and a window, a stand, pigeon holes under the edge
  const holes = [
    ...I.doors.map((x) => ({
      at: [x, 6.6],
      w: 1.55,
      h: 2.45,
      rise: 0.75,
      depth: 0.55,
      open: 1,
      paint: C.lime,
      t: 0.16,
    })),
    { at: [I.win, 6.6], y: 0.85, w: 1.0, h: 1.3, rise: 0.5, depth: 0.55, open: 1, paint: C.lime, t: 0.12 },
    { at: [-6.6, 6.6], y: 1.3, w: 0.6, h: 0.95, depth: 0.28, fill: awake({ c: C.teal, nx: 2 }) },
    ...[-6.7, -6.35, -6.0].map((x, i) => ({
      at: [x, 6.6],
      y: 3.62 + (i % 2) * 0.1,
      w: 0.19,
      h: 0.26,
      depth: 0.16,
      fill: empty,
    })),
    ...[-3.0, -2.35, -1.7].map((x) => ({ at: [x, 6.6], y: 3.6, w: 0.22, h: 0.3, depth: 0.16, fill: empty })),
  ];
  cliff(out, [[1.75, 6.6], [-7.5, 6.6], [-7.5, 5], [-9.2, 5]], { h: Y.c, amp: 0.34, folds: 2.15, holes, seed: 4 }); // prettier-ignore
  // beside the stair up to it, and further west behind the breakfast
  cliff(out, [[-11.7, 5], [-18.5, 5]], { y0: Y.b, h: Y.c, amp: 0.2, seed: 2, holes: [{ at: 1.6, y: 2.75, w: 0.4, h: 0.55, depth: 0.2, fill: awake({ nx: 1, ny: 1 }) }] }); // prettier-ignore
  cliff(out, [[-9.2, 5], [-10.7, 5]], { h: Y.b, amp: 0.05, round: 0.1, seed: 15, hard: 0 }); // under its first tread
  cliff(out, [[-9.2, 5], [-9.2, 8.3]], { y0: Y.b, h: Y.c, amp: 0.08, round: 0.2, seed: 5, hard: 0 }); // prettier-ignore
  cliff(out, [[-11.7, 8.3], [-11.7, 5]], { y0: Y.b, h: Y.c, amp: 0.08, round: 0.2, seed: 6, hard: 0 }); // prettier-ignore
  // ---- under the breakfast
  const wall = cliff(out, [[-7.5, 2.8], [-7.5, -7], [-13, -7], [-15.3, -7]], {
    see: Y.a + 0.8, y0: Y.g, h: Y.b, amp: 0.3, folds: 2.0, seed: 7,
    holes: [
      { at: [(POT.x0 + POT.x1) / 2, -7], w: POT.x1 - POT.x0 - 0.7, h: POT.h - 0.15, rise: 1.1, depth: 0.35, open: 1, y: Y.g, fill: pottery },
      { at: [-7.5, -1.4], y: 0.62, w: 0.55, h: 0.75, depth: 0.3, paint: C.lime, t: 0.09, fill: awake({ c: C.blue }) },
      { at: [-7.5, 0.9], y: 0.62, w: 0.55, h: 0.75, depth: 0.3, paint: C.lime, t: 0.09, fill: awake({ c: C.blue }) },
    ] }); // prettier-ignore
  dado(out, (u, y, d) => { const [, , nx, nz] = wall.at(u), q = wall.S(u, y, 1); return [q[0] + nx * d, y, q[2] + nz * d]; }, 0.25, 9.0, Y.a, 0.52); // prettier-ignore
  cliff(out, [[-10.7, 2.8], [-7.5, 2.8]], { h: Y.b, amp: 0.08, round: 0.25, seed: 9, hard: 0 }); // prettier-ignore
  // ---- under the bowl's terrace, and round the arrival
  cliff(out, [[9, -6.8], [7.1, -6.8], [7.1, -8.9], [5.4, -8.9]], { y0: Y.g, h: Y.a, amp: 0.12, round: 0.25, seed: 3, folds: 1.6 }); // prettier-ignore
  cliff(out, [[5.4, -6.85], [-8.7, -6.85]], { y0: Y.g, h: Y.a, amp: 0.22, round: 0.3, seed: 12 }); // prettier-ignore
  cliff(out, [[9, -6.7], [9, 1.2]], { h: Y.d, amp: 0.16, round: 0.3, seed: 8 }); // prettier-ignore
  cliff(out, [[9, -9.4], [9, -6.6]], { y0: Y.g, h: Y.d, amp: 0.1, round: 0.3, seed: 18 }); // prettier-ignore
  cliff(out, [[9, 5], [9, 6.6], [5.4, 6.6]], { h: Y.d, amp: 0.12, round: 0.3, seed: 10, folds: 1.4 }); // prettier-ignore
  cliff(out, [[19.4, 13], [19.4, -8.6], [9, -8.6]], { y0: -9, h: Y.d, amp: 0.7, folds: 3, round: 0.6, batter: 1.6, seed: 5, hard: 0 }); // prettier-ignore
  cliff(out, [[10.8, -7], [10.8, -22.1], [-18.8, -22.1], [-19, -7]], { y0: -12, h: Y.g, amp: 0.8, folds: 3, round: 0.6, batter: 2, seed: 2, hard: 0 }); // prettier-ignore
}
/** low walls where one could fall, with gaps where one may: laid stone, and iron on the upper terrace */
export function walls(out) {
  const p = (pts, y, h = 0.5, seed = 7) => parapet(out, pts, y, h, 0.36, { seed });
  p([[-7.3, -6.62], [-3.4, -6.62]], Y.a, 0.5, 3); // prettier-ignore
  // A direct line off the bowl terrace onto the last few garden steps. Keep pots off the cut.
  p([[-2.2, -6.62], [1.18, -6.62]], Y.a, 0.42, 5); // prettier-ignore
  p([[3.72, -6.62], [5.1, -6.62]], Y.a, 0.5, 8); // prettier-ignore
  // The blue tiles run over the capstones on both sides of the gap, visible above the rugs.
  for (const x of [0.94, 3.96]) {
    const y = x < 2 ? 0.42 : 0.5;
    out.box([x, y + 0.04, -6.62], [0.42, 0.07, 0.52], { m: 'wall', c: C.teal, s: null });
    out.box([x, y + 0.09, -6.62], [0.16, 0.03, 0.16], { m: 'wall', c: C.lime, yaw: PI / 4, s: null });
  }
  // The same turquoise border marks the lip and the landing, visible from either terrace.
  for (const [x, y, z] of [[2.45, Y.a, -6.54], [1.12, Y.g, -8.23]]) {
    floorOn(out, rect(x - 0.93, z - 0.22, x + 0.93, z + 0.22), C.teal, y + 0.035, { m: 'mark' });
    for (let j = -2; j <= 2; j++) {
      const a = x + j * 0.36;
      floorOn(out, [[a, z - 0.15], [a + 0.15, z], [a, z + 0.15], [a - 0.15, z]], j % 2 ? C.lime : C.saffron, y + 0.044, { m: 'mark' });
    }
  }
  p([[7.4, -6.6], [8.85, -6.6]], Y.a, 0.5, 9); // prettier-ignore
  p([[-7.72, 2.55], [-7.72, 0.6]], Y.b, 0.5, 2); // prettier-ignore
  p([[-7.72, -1.0], [-7.72, -5.4]], Y.b, 0.5, 4); // prettier-ignore
  p([[-9.2, -6.78], [-13.5, -6.78]], Y.b, 0.5, 13); // prettier-ignore
  p([[17.65, 12.9], [17.65, 6.35]], Y.d, 0.55, 6); // prettier-ignore
  p([[17.65, 3.25], [17.65, -6.9], [9.3, -6.9]], Y.d, 0.55, 6); // prettier-ignore
  p([[9.25, -6.6], [9.25, -2.4]], Y.d, 0.5, 11); // prettier-ignore
  p([[9.25, -1.2], [9.25, 1.05]], Y.d, 0.5, 12); // prettier-ignore
  p([[8.7, -20.05], [-16.9, -20.05]], Y.g, 0.5, 14); // prettier-ignore
  p([[8.75, -9.1], [8.75, -20.18]], Y.g, 0.5, 17);
  p([[-16.85, -19.87], [-16.85, -13.7]], Y.g, 0.5, 19); // prettier-ignore
  // behind the upper terrace, between the rocks
  for (const [a, b] of [[-18, -11.4], [-9.2, -7.4], [-1.4, 0.8]]) p([[a, 14.5], [b, 14.5]], Y.c, 0.5, 18 - a); // prettier-ignore
  rail(out, [[-7.4, 6.95], [-4.7, 6.95]], Y.c); // prettier-ignore
  rail(out, [[-3.5, 6.95], [-0.6, 6.95]], Y.c); // prettier-ignore
  p([[0.5, 6.85], [1.7, 6.85]], Y.c, 0.5, 15); // prettier-ignore
}
/** boards on the rock */
export function boards(out) {
  out.in(-14.3, Y.b + 1.42, 4.85, PI, (q) => sign(q, 'kahvalti', 0, 0, 0, 0.72, { board: C.wood2, t: 0.05, edge: 0.03 }));
  out.in(-2.35, 2.39, 5.12, PI, (q) => sign(q, 'lambali', 0, 0, 0, 1.0, { board: C.wood2, t: 0.03, edge: 0.03 }));
}
/** the lamp room: a vault cut out of the rock, everything in it in lamplight */
export function room(out) {
  const { x0, x1, z0, z1, h } = I,
    a = (x1 - x0) / 2,
    b = z1 - z0,
    X = (x0 + x1) / 2,
    G = (p, c) => out.poly(p, { m: 'glow', c, s: null }),
    // half a rounded rectangle, from the front on the right round the back to the front on the left
    S = (u, v) => {
      const t = u * PI,
        q = (w) => sgn(w) * abs(w) ** 0.42,
        k = v < 1.7 ? 1 : 0.3 + 0.7 * max(0, 1 - ((v - 1.7) / (h - 1.7)) ** 2) ** 0.5;
      return [X + q(cos(t)) * a * k, v, z0 + max(0, q(sin(t))) * b * (v < 1.7 ? 1 : 0.55 + 0.45 * k)];
    },
    wall = ['#e8926c', '#f4ad7c', '#ffc890', '#f0a074', '#d98264'];
  const V = [0, 0.5, 0.62, 1.2, 1.7, 2.1, 2.5, 2.8, h - 0.02];
  sheet(out, S, Array.from({ length: 25 }, (_, i) => i / 24), V, {
    m: 'glow',
    c: (u, v) => { const s = u < 0.2 ? -0.1 : u > 0.8 ? 0.08 : 0; return tone(v < 0.5 ? wall[0] : v < 0.62 ? '#ffe0ae' : v < 1.7 ? wall[1] : v < 2.1 ? wall[2] : v < 2.5 ? wall[3] : wall[4], s); }, // prettier-ignore
    hard: { U: Array.from({ length: 13 }, (_, i) => i / 12), V: [0, 1.7], S },
  }); // prettier-ignore
  G(
    [
      [x0, h - 0.03, z1],
      [x0, h - 0.03, z0],
      [x1, h - 0.03, z0],
      [x1, h - 0.03, z1],
    ],
    '#c87058',
  );
  G(
    [
      [x0, 0.006, z1],
      [x1, 0.006, z1],
      [x1, 0.006, z0 - 0.1],
      [x0, 0.006, z0 - 0.1],
    ],
    '#d98d66',
  );
  // painted into the vault: a star over the middle, a tree on the bare side
  const mid = [X, 1.4, z0 + b * 0.5],
    // a point of the wall as it is drawn, in its flat pieces, d in front of it. On the bare side by z instead of u
    on = (u, v, d) => {
      const i = min(23, Math.floor(u * 24)), s = u * 24 - i, j = V.findLastIndex((w, k) => w <= v && k < V.length - 1), r = (v - V[j]) / (V[j + 1] - V[j]), // prettier-ignore
        [A, B, C, D] = [S(i / 24, V[j]), S((i + 1) / 24, V[j]), S(i / 24, V[j + 1]), S((i + 1) / 24, V[j + 1])],
        p = A.map((_, k) => (A[k] * (1 - s) + B[k] * s) * (1 - r) + (C[k] * (1 - s) + D[k] * s) * r),
        e = mid.map((c, k) => c - p[k]), l = hypot(...e); // prettier-ignore
      return p.map((c, k) => c + (e[k] / l) * d);
    },
    side = (z) => { let i = 0; while (i < 11 && S((i + 1) / 24, 1)[2] < z) i++; const a = S(i / 24, 1)[2]; return (i + (z - a) / (S((i + 1) / 24, 1)[2] - a)) / 24; }, // prettier-ignore
    paint = (P, d, c) => G(P.map(([z, v]) => on(side(z), v, d)), c),
    ink = '#a8483f',
    star8 = (r, k = 0.62) => Array.from({ length: 16 }, (_, i) => { const a = (i * PI) / 8, l = i % 2 ? r * k : r; return [cos(a) * l, sin(a) * l]; }); // prettier-ignore
  for (const [r, c, d] of [[1.12, '#f4ad7c', 0], [1.0, ink, 1], [0.86, '#ffe0ae', 2], [0.56, '#3f8f92', 3], [0.28, '#ffe0ae', 4], [0.16, '#ff9f3f', 5]]) G(([1, 2, 3].includes(d) ? star8(r) : disc(0, 0, r, 20)).map(([x, z]) => [X + x, h - 0.042 - d * 0.006, z0 + b * 0.47 + z]), c); // prettier-ignore
  // the tree the house is named after, under an arch, in strips so that it follows the wall
  const M = z0 + 2.75,
    field = (k, d, c) => {
      const top = (z) => 1.5 + 0.62 * k * max(0, 1 - ((z - M) / k) ** 2) ** 0.5;
      for (let i = 0; i < 12; i++) {
        const [p, q] = [M - k * cos((i * PI) / 12), M - k * cos(((i + 1) * PI) / 12)], L = [0.66, 1.2, 1.7, 2.1]; // prettier-ignore
        for (let j = 0; j < 4; j++) {
          const f = (z) => [min(top(z), L[j]), min(top(z), L[j + 1] ?? 9)], [a, b] = f(p), [e, g] = f(q); // prettier-ignore
          if (b - a > 1e-3 || g - e > 1e-3) paint([[p, a], [q, e], ...(g - e > 1e-3 ? [[q, g]] : []), ...(b - a > 1e-3 ? [[p, b]] : [])], d, c); // prettier-ignore
        }
      }
    };
  field(1.3, 0.02, '#ffe0ae'), field(1.2, 0.03, '#d97b5e');
  for (const [y, w, v] of [[0.68, 0.075, 1.2], [1.2, 0.055, 1.69]]) paint([[M - w, y], [M + w, y], [M + w - 0.02, v], [M - w + 0.02, v]], 0.04, '#7a3a44'); // prettier-ignore
  for (const [a, y] of [[-0.78, 1.3], [0.78, 1.3], [-0.46, 1.66], [0.46, 1.66], [0, 1.9]]) {
    if (a) paint(a < 0 ? [[M, y - 0.4], [M, y - 0.33], [M + a, y + 0.02], [M + a, y - 0.02]] : [[M, y - 0.4], [M + a, y - 0.02], [M + a, y + 0.02], [M, y - 0.33]], 0.04, '#7a3a44'); // prettier-ignore
    for (const e of [-1, 1]) paint(disc(M + a * 0.55 + e * (a ? 0.1 : 0.2), y - 0.19 + e * (a ? 0.07 : 0), 0.13, 8, 0.055), 0.048, '#3f8f92');
    paint(disc(M + a, y, 0.15, 12), 0.056, '#c23a40'), paint(disc(M + a, y - 0.01, 0.08, 9), 0.064, '#ffc860');
  }
  // the front from inside, with the same holes
  out.in(X, 0, z0, 0, (q) => {
    const at = (x, w, y, k, r) => [x - X - w / 2, y, x - X + w / 2, k, r],
      L = [...I.doors.map((x) => at(x, 1.5, 0, 2.42, 0.72)), at(I.win, 0.95, 0.87, 2.12, 0.46)];
    const real = q.poly;
    q.poly = (p, o) => real.call(q, p, { ...o, m: 'glow', c: '#e59468' });
    wallWith(q, -a, 0, a, h, L, { depth: 0 });
    q.poly = real;
  });
  // solid: thin walls where the rock behind is not, the sides of the arches
  const jamb = (p, q, y0 = 0, y1 = h) =>
      q > p && out.hardBox([(p + q) / 2, (y0 + y1) / 2, 6.8], [q - p, y1 - y0, 0.7], { s: 'rock' }),
    [d0, d1] = I.doors;
  jamb(x0, d1 - 0.78);
  jamb(d1 + 0.78, I.win - 0.5);
  jamb(I.win - 0.5, I.win + 0.5, 0, 0.85);
  jamb(I.win - 0.5, I.win + 0.5, 2.15);
  jamb(I.win + 0.5, d0 - 0.78);
  jamb(d0 + 0.78, x1);
  for (const d of I.doors) jamb(d - 0.78, d + 0.78, 2.42);
  // ---- low sofas along the back and one side, the rest of the room is free, wool on them
  sofa(out, X, 0, z1 - 0.62, PI, a * 2 - 2.6, 0, { d: 0.9 });
  sofa(out, x0 + 0.66, 0, z0 + 2.75, PI / 2, 2.1, 2, { d: 0.85 });
  kilim(out, X, z0 + 2.9, 3.6, 2.7, 0, 0.012, 0, { m: 'glow' });
  // three niches with a lamp in each
  for (const s of [-1, 0, 1])
    out.in(X + s * 1.65, 1.3, z1 - 0.26, PI, (q) => {
      q.prism([[-0.36, 0], [0.36, 0], [0.36, 0.45], [0.25, 0.68], [0, 0.78], [-0.25, 0.68], [-0.36, 0.45]], -0.24, 0, { m: 'glow', c: '#ffe6a8', s: null }); // prettier-ignore
      lit.flat(
        q,
        [...rect(-0.3, 0, 0.3, 0.5).slice(0, 2), [0.3, 0.42], [0.2, 0.6], [0, 0.69], [-0.2, 0.6], [-0.3, 0.42]],
        0.007,
        '#fff3cf',
      );
      const c = [C.sea, C.madder, C.indigo][s + 1];
      lit.flat(q, [[-0.07, 0.02], [0.07, 0.02], [0.13, 0.16], [0.1, 0.3], [0.045, 0.36], [0.05, 0.47], [-0.05, 0.47], [-0.045, 0.36], [-0.1, 0.3], [-0.13, 0.16]], 0.014, c); // prettier-ignore
      lit.flat(
        q,
        [
          [-0.125, 0.14],
          [0.125, 0.14],
          [0.12, 0.21],
          [-0.12, 0.21],
        ],
        0.021,
        HUE.cream,
      );
    });
  const RED = ['#ff9a4e', '#e8485a', '#ffd062'], SEA = ['#4fc0bc', '#3f78d0', '#ffe08a'], ALL = ['#e8485a', '#4fc0bc', '#ffb347', '#6f7fe0']; // prettier-ignore
  for (const [x, d, k, c, l] of [[-1.7, 2.4, 0.2, RED, 0.35], [1.6, 2.1, 0.19, SEA, 0.42], [-0.8, 1.2, 0.16, SEA, 0.25], [0.85, 3.5, 0.17, RED, 0.5], [-2.3, 3.7, 0.15, ALL, 0.55]]) glassLamp(out, X + x, h - 0.02, z0 + d, k, c, l + 0.04); // prettier-ignore
  brassLamp(out, X + 2.4, h - 0.06, z0 + 3.4, 0.17, 0.45);
  for (const x of I.doors) pool(out, x, 0.02, 5.75, 1.1, 1.0, { a: 0.35 });
}
export { block, plate, flags };
