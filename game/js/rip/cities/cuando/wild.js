// What stands on the banks without anybody having built it: the thick of the papyrus, the old tree of the weavers, the sausage tree, a mango, fan palms,
// flat thorn trees, a termite hill, and the fences of thorn and poles that close the place. Pure, runs in node.
import { HUE, tone, dice, beam, holdOn, lantern } from '../kit/draw.js';
import { C } from './look.js';
import { PERCH } from './places.js';
import { quilt } from './quilt.js';
import { thorns } from './thorn.js';
import { WATER, landAt, reedAt, reedBlocks, reedCore } from './ground.js';
const { sin, cos, PI, min, max, abs, hypot, atan2 } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  T = (c, o) => ({ m: 'thin', c, s: null, ...o });
/** the dark middle of the papyrus: nobody gets through, nobody sees through. growth.js puts the plants before and over it */
export function thick(out) {
  const y = WATER - 0.5,
    r = dice(8);
  reedCore((x0, x1, z0, z1) =>
    out.span([x0, y, z0], [x1, WATER + r.in(1.05, 1.35), z1], W(C.deep, { cap: C.deep, skip: 'y' })),
  );
  // higher than anybody can pull up, from the roof of the hide too: soft stalks carry nobody
  reedBlocks((x0, x1, z0, z1) =>
    out.hardBox([(x0 + x1) / 2, y + 5, (z0 + z1) / 2], [x1 - x0, 10, z1 - z0], { s: 'reed' }),
  );
  // stalks from the water up, close together at the edge: tapered, crooked, darker the deeper they stand
  for (let x = -76; x < 5; x += 0.5)
    for (let z = -27; z < 27; z += 0.5) {
      const h = reedAt(x + 0.25, z + 0.25);
      if (!h) continue;
      const open = [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].some(([a, b]) => !reedAt(x + 0.25 + a, z + 0.25 + b)); // prettier-ignore
      if (!open && r() > 0.4) continue;
      for (let i = 0; i < (open ? 6 : 2); i++) {
        const a = r() * 3.14,
          px = x + r.in(-0.02, 0.52),
          pz = z + r.in(-0.02, 0.52),
          w = r.in(0.05, 0.1),
          g = max(WATER - 0.15, landAt(px, pz) - 0.12),
          t = g + 0.45 + min(h * 0.86, 2.1) * r.in(0.5, 1.02),
          q = [px + r.in(-0.16, 0.16), t, pz + r.in(-0.16, 0.16)];
        out.poly([[px - cos(a) * w, g, pz - sin(a) * w], [px + cos(a) * w, g, pz + sin(a) * w], q], T([C.deep, C.reed3, C.deep, C.leaf3, C.reed3, C.reed][i], { two: 1 })); // prettier-ignore
      }
    }
}
/** The crowns of all trees have `far`: lumps with fewer corners. The leaves that stand out round their rims hide it, and it is a quarter of the triangles */
/** a bough through points, thick to thin, that one can walk on when it is `solid` */
const bough = (out, pts, r0, r1, c, solid) => {
  const n = pts.length - 1;
  for (let i = 0; i < n; i++) out.rod(pts[i], pts[i + 1], r0 + ((r1 - r0) * i) / n, { m: 'wall', c, s: solid ? 'tree' : null, r2: r0 + ((r1 - r0) * (i + 1)) / n, seg: 9 }); // prettier-ignore
};
/**
 * A trunk as it grows: wide at its foot, with ribs that run out into roots, and wide again where the boughs begin. S from below: [x, y, z, how thick, how
 * deep the ribs are], each rib in its own tone. Solid as wood, not as a 'tree': those fade before the camera, and the crown would hang in the air
 */
export function stem(out, S, cs, ribs = 5, turn = 0) {
  const n = ribs * 4,
    at = (i, [x, y, z, r, k]) => {
      const a = (i / n) * 2 * PI,
        q = r * (1 + k * cos(a * ribs) + k * 0.35 * cos(a * 2 + 1));
      return [x + cos(a + turn + y * 0.16) * q, y, z + sin(a + turn + y * 0.16) * q];
    };
  S.slice(1).forEach((b, j) => {
    const a = S[j],
      h = (b[1] - a[1]) / 2;
    for (let i = 0; i < n; i++) out.poly([at(i + 1, a), at(i, a), at(i, b), at(i + 1, b)], W(cs[[0, 1, 2, 1][i % 4]]));
    out.hard({ t: 'cyl', c: out.P((a[0] + b[0]) / 2, a[1] + h, (a[2] + b[2]) / 2), r: max(0.28, (a[3] + b[3]) / 2), h }, { s: 'wood' });
  });
}
/** a nest of a weaver: a drop of straw with a door below */
export const nest = (out, x, y, z, k = 1, c = C.straw2) => {
  out.rod([x, y + 0.5 * k, z], [x, y + 0.2 * k, z], 0.008, T(C.bark2, { seg: 3 }));
  out.lathe([x, y - 0.16 * k, z], [[0.035 * k, 0], [0.12 * k, 0.05 * k], [0.15 * k, 0.16 * k], [0.12 * k, 0.28 * k], [0.03 * k, 0.4 * k]], T(c, { seg: 9 })); // prettier-ignore
  out.lathe([x + 0.07 * k, y - 0.3 * k, z], [[0.05 * k, 0], [0.055 * k, 0.16 * k]], T(tone(c, -0.18), { seg: 7 })); // prettier-ignore
};
/** boards nailed into the tree. y: their upper side. Its edge towards +z can be held */
const boards = (out, x, y, z, w, d, a) =>
  out.in(x, y, z, a, (o) => {
    const n = Math.round(w / 0.24);
    for (let i = 0; i < n; i++) o.box([-w / 2 + ((i + 0.5) * w) / n, -0.03, (i % 3) * 0.02 - 0.02], [w / n - 0.02, 0.06, d], W(i % 2 ? C.plank : C.plank2)); // prettier-ignore
    for (const q of [-d / 2 + 0.2, d / 2 - 0.22])
      beam(o, [-w / 2 + 0.05, -0.14, q - 0.05], [w / 2 - 0.05, -0.062, q + 0.05], C.pole2);
    o.hardBox([0, -0.06, 0], [w, 0.12, d], { s: 'deck' });
    holdOn(o, -w / 2 + 0.1, w / 2 - 0.1, 0, d / 2 + 0.01);
  });
/** the old tree, at 0, 0: its trunk leans to the water and forks twice */
export function oldTree(out) {
  const c = C.bark,
    r = dice(12);
  // roots that hold the bank
  for (let i = 0; i < 8; i++) {
    const a = i * 0.785 + 0.3,
      l = r.in(1.2, 2.1);
    bough(out, [[cos(a) * 0.45, 0.75, sin(a) * 0.45], [cos(a) * 0.95, 0.22, sin(a) * 0.95], [cos(a) * l, -0.08, sin(a) * l]], 0.3, 0.1, i % 2 ? C.bark2 : c, 1); // prettier-ignore
  }
  bough(
    out,
    [
      [0, -0.1, 0],
      [-0.08, 1.2, 0.05],
      [-0.25, 2.4, 0.1],
      [-0.3, 3.4, 0.15],
    ],
    0.82,
    0.62,
    c,
    1,
  );
  // folds in the bark, darker, all the way up
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7 + 0.1,
      q = (y, k) => [-0.3 * (y / 3.4) + cos(a + y * 0.12) * k, y, 0.15 * (y / 3.4) + sin(a + y * 0.12) * k];
    out.rod(q(0.7, 0.775), q(3.1, 0.645), 0.045, W(i % 2 ? C.bark2 : C.bark3, { r2: 0.02, seg: 4 }));
  }
  // to the river: the bough one walks on
  bough(
    out,
    [
      [-0.3, 3.3, 0.15],
      [-1.3, 4.35, 0.8],
      [-2.9, 4.95, 1.9],
      [-4.6, 5.12, 2.9],
      [-6.4, 5.7, 3.7],
    ],
    0.46,
    0.17,
    c,
    1,
  );
  bough(
    out,
    [
      [-0.3, 3.3, 0.15],
      [0.5, 5.0, 0.9],
      [2.0, 6.6, 2.4],
      [4.4, 7.8, 3.6],
    ],
    0.44,
    0.14,
    c,
    1,
  );
  bough(
    out,
    [
      [-0.3, 3.3, 0.15],
      [0.2, 5.4, -0.9],
      [1.0, 7.4, -2.4],
      [2.4, 8.6, -4.0],
    ],
    0.42,
    0.13,
    C.bark2,
  );
  bough(
    out,
    [
      [0.2, 5.4, -0.9],
      [-1.6, 7.0, -1.8],
      [-3.4, 8.2, -2.6],
    ],
    0.26,
    0.1,
    c,
  );
  bough(
    out,
    [
      [0.5, 5.0, 0.9],
      [-0.2, 7.2, 1.0],
      [-0.8, 9.0, 0.6],
    ],
    0.26,
    0.1,
    C.bark2,
  );
  bough(
    out,
    [
      [-2.9, 4.95, 1.9],
      [-3.2, 6.6, 1.0],
      [-3.8, 7.8, 0.6],
    ],
    0.17,
    0.07,
    c,
  );
  bough(
    out,
    [
      [2.0, 6.6, 2.4],
      [1.8, 7.8, 4.0],
      [1.2, 8.4, 5.4],
    ],
    0.16,
    0.07,
    c,
  );
  // rungs, a low deck, a second one, and from there the bough
  for (let i = 0; i < 4; i++) out.in(-0.12 - i * 0.05, 0.75 + i * 0.42, 0.08, 0.62, (o) => o.box([0, 0, 0.8 - i * 0.03], [0.62, 0.07, 0.09], W(C.plank3))); // prettier-ignore
  boards(out, 0.62, 2.35, 1.12, 1.9, 1.35, 0.55);
  boards(out, -1.0, 4.25, 0.12, 2.0, 1.3, -0.25);
  out.rod([-0.2, 2.35, 1.6], [-0.3, 4.2, 0.7], 0.05, W(C.pole2, { seg: 5 }));
  // where the bough is thick enough to sit: two boards, a rope to hold
  out.in(PERCH.x - 3.2, PERCH.y, PERCH.z + 12.4, 0.55, (o) => {
    o.box([0, -0.035, 0], [1.25, 0.07, 1.05], W(C.plank));
    o.box([0, -0.03, 0.4], [1.29, 0.075, 0.2], W(C.plank3));
    o.hardBox([0, -0.05, 0], [1.3, 0.1, 1.1], { s: 'deck' });
    for (const s of [-1, 1]) o.rod([s * 0.58, 0, -0.48], [s * 0.6, 0.95, -0.52], 0.028, W(C.pole));
    o.rod([-0.6, 0.93, -0.52], [0.6, 0.93, -0.52], 0.02, T(C.coral, { seg: 5 }));
  });
  const b = (x, y, z, s, h, col, col2, seed) => out.plant({ kind: 'bush', at: [x, y, z], size: [s, h, s], color: col, color2: col2, share: 0.35, seed, dab: 0.62, far: 1 }); // prettier-ignore
  b(-4.7, 7.6, 0.9, 3.8, 2.1, C.leaf, C.leaf2, 3); // not further out: from there its shadow falls on the bowl
  b(-2.6, 7.8, 0.4, 5.2, 3.0, C.leaf, C.leaf2, 5);
  b(-3.6, 8.4, -3.4, 4.8, 2.6, C.leaf3, C.leaf, 7);
  b(0.4, 9.2, 0.6, 5.6, 3.2, C.leaf, C.leaf2, 9);
  b(3.0, 8.8, -4.0, 5.2, 2.8, C.leaf3, C.leaf, 11);
  b(4.9, 7.9, 3.8, 5.0, 2.7, C.leaf, C.leaf2, 13);
  b(1.2, 8.5, 5.6, 4.4, 2.4, C.leaf2, C.leaf, 15);
  b(5.8, 8.6, 0.0, 4.4, 2.5, C.leaf3, C.leaf2, 17);
  // the colony, all on the side of the water
  const N = [[-6.6, 5.0, 3.4], [-6.0, 4.75, 4.3], [-5.2, 4.8, 4.6], [-6.9, 5.35, 2.5], [-5.4, 5.1, 2.0], [-4.1, 4.9, 4.4], [-7.2, 5.1, 4.0], [-3.7, 5.9, 0.9], [-4.4, 6.1, 0.1], [-2.3, 6.3, 2.5], [-3.0, 6.2, 3.4], [-1.6, 6.9, 3.0], [0.8, 7.3, 6.2], [2.0, 7.4, 6.6], [1.6, 7.2, 5.0], [4.4, 6.9, 5.0], [5.4, 6.8, 4.2], [3.6, 7.0, 4.2]]; // prettier-ignore
  N.forEach(([x, y, z], i) =>
    nest(out, x, y, z, 0.85 + (i % 4) * 0.14, [C.straw2, C.straw, C.thatch, '#b9a04e'][i % 4]),
  );
}
/** a sausage tree: heavy grey fruit on long strings, lanterns between them */
export function sausageTree(out) {
  const c = '#8a6f68';
  stem(out, [[0, -0.1, 0, 0.72, 0.34], [0.02, 0.22, 0.01, 0.52, 0.26], [0.06, 0.75, 0.03, 0.39, 0.14], [0.1, 1.5, 0.05, 0.34, 0.08], [0.03, 2.3, 0.02, 0.33, 0.1], [-0.05, 2.95, 0, 0.4, 0.2]], ['#9a7e74', c, '#77605f'], 5, 0.4); // prettier-ignore
  const E = [[-2.6, 4.6, -1.4], [-1.9, 4.9, 1.9], [2.0, 4.9, 1.7], [2.5, 4.7, -1.2], [0.1, 5.6, -0.2]]; // prettier-ignore
  E.forEach((e, i) =>
    bough(
      out,
      [
        [-0.05 + e[0] * 0.05, 2.75, e[2] * 0.05],
        [e[0] * 0.45, 3.9, e[2] * 0.45],
        [e[0], e[1] + 0.4, e[2]],
      ],
      0.19,
      0.07,
      c,
    ),
  );
  E.forEach(([x, y, z], i) => out.plant({ kind: 'bush', at: [x * 1.05, y, z * 1.05], size: [3.7, 2.1, 3.7], color: i % 2 ? C.leaf : C.leaf3, color2: C.leaf2, share: 0.3, seed: 31 + i, dab: 0.5, far: 1 })); // prettier-ignore
  [
    [-2.9, 3.35, -0.9],
    [-2.2, 2.95, -2.1],
    [-1.2, 3.3, 2.4],
    [1.4, 3.1, 2.3],
    [2.7, 3.5, 0.9],
    [3.1, 3.2, -1.3],
    [1.7, 3.55, -2.2],
    [-2.6, 3.4, 1.4],
  ].forEach(([x, y, z], i) => {
    // prettier-ignore
    out.rod([x, y + 1.6, z], [x, y + 0.24, z], 0.009, T('#6f5a4e', { seg: 3 }));
    out.lathe([x, y - 0.3, z], [[0.03, 0], [0.095, 0.07], [0.105, 0.3], [0.08, 0.48], [0.02, 0.56]], W(i % 2 ? '#a08f78' : '#8f806e', { seg: 9 })); // prettier-ignore
  });
  for (const [x, y, z, k] of [[-1.7, 4.0, -2.2, HUE.red], [-2.7, 3.95, 0.5, C.sun], [0.6, 4.1, 2.8, C.coral], [2.4, 4.0, 0.0, C.cream]]) lantern(out, x, y, z, { c: k, k: 0.8 }); // prettier-ignore
}
/** a mango: dark, round and dense, and its fruit hangs where everybody can reach it but the goat */
export function mango(out) {
  stem(out, [[0, -0.1, 0, 0.58, 0.32], [0, 0.2, 0, 0.44, 0.24], [0.03, 0.65, 0, 0.33, 0.13], [0.05, 1.2, 0, 0.29, 0.08], [0.02, 1.75, 0.03, 0.29, 0.12], [0, 2.3, 0.05, 0.36, 0.22]], ['#86626a', '#745460', C.bark2], 5, 1.0); // prettier-ignore
  [
    [-1.7, 3.4, -0.5],
    [0.2, 3.5, 1.7],
    [1.7, 3.4, -0.2],
    [0.1, 4.6, 0.0],
    [-0.2, 3.5, -1.8],
  ].forEach(([x, y, z], i) => {
    bough(
      out,
      [
        [x * 0.06, 2.1, z * 0.06],
        [x * 0.5, 2.9, z * 0.5],
        [x, y + 0.4, z],
      ],
      0.13,
      0.06,
      C.bark2,
    );
    out.plant({ kind: 'bush', at: [x, y, z], size: [3.3, 2.0, 3.3], color: i % 2 ? '#7c9446' : '#8aa04c', color2: '#b4b658', share: 0.18, seed: 51 + i, dab: 0.44, far: 1 }); // prettier-ignore
  });
  const r = dice(4);
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4,
      q = r.in(0.7, 2.7),
      x = cos(a) * q,
      z = sin(a) * q,
      y = r.in(2.75, 3.1);
    out.rod([x, y + 0.5, z], [x, y + 0.07, z], 0.006, T('#7a8a4a', { seg: 3 }));
    out.ball([x, y, z], 0.075, T(r.of(['#ffb03e', '#f2843a', '#d9a83e']), { seg: 7, rings: 5 }));
  }
}
/** a fan palm. The tall ones have the belly these palms have */
export function palm(out, x, z, h, seed, o = {}) {
  const r = dice(seed),
    a0 = r() * 6,
    lx = cos(a0) * h * 0.05,
    lz = sin(a0) * h * 0.05,
    k = o.k || 1,
    c = o.c || '#9a8272',
    R = [[0.2, 0], [0.15, 0.12], [0.13, 0.4], [0.2, 0.6], [0.12, 0.8], [0.1, 1]], // prettier-ignore
    thick = (t) => {
      const i = max(1, R.findIndex((q) => q[1] >= t));
      return R[i - 1][0] + ((R[i][0] - R[i - 1][0]) * (t - R[i - 1][1])) / (R[i][1] - R[i - 1][1]);
    },
    on = (t, q) => [[x + lx * t, t * h, z + lz * t], q * k];
  if (o.far) R.slice(1).forEach(([b, t], i) => out.rod(on(R[i][1], 0)[0], on(t, 0)[0], R[i][0] * k, W(i % 2 ? tone(c, -0.08) : c, { r2: b * k, seg: 6 })));
  else {
    // a ring for every leaf it has lost: each a cup that stands in the one below, and at its foot the old stumps
    const m = Math.round(h / 0.36);
    for (let i = 0; i < m; i++) {
      const [p, q] = [i / m, (i + 1) / m],
        foot = 1 + max(0, 0.75 - i * 0.22);
      out.rod(on(p, 0)[0], on(q, 0)[0], thick(p) * k * 0.94 * foot, W([c, tone(c, -0.09), tone(c, 0.06)][i % 3], { r2: thick(q) * k * 1.16 * max(1, foot - 0.2), seg: 9 })); // prettier-ignore
    }
    out.hard({ t: 'rod', c: out.P(x + lx / 2, h / 2, z + lz / 2), h: [0.2 + abs(lx) / 2, h / 2, 0.2 + abs(lz) / 2], a: out.P(x, 0, z), b: out.P(x + lx, h, z + lz), r: 0.18 * k }, { s: 'palm', d: 1 }); // prettier-ignore
  }
  const X = x + lx,
    Z = z + lz,
    m = o.far ? 11 : 17;
  for (let i = 0; i < m; i++) {
    const a = i * 2.4 + a0,
      up = 1.15 - (i / m) * 1.75,
      l = (0.55 + r() * 0.25) * k,
      S = (0.72 + r() * 0.2) * k,
      e = [X + cos(a) * cos(up) * l, h + sin(up) * l, Z + sin(a) * cos(up) * l],
      col = i > m * 0.72 ? r.of(['#b58f50', '#a3794a']) : r.of([C.leaf, C.leaf2, C.leaf3]),
      // the fan stands across its stalk: u to the side, v onward
      u = [-sin(a), 0, cos(a)],
      v = [cos(a) * cos(up - 0.35), sin(up - 0.35), sin(a) * cos(up - 0.35)],
      f = o.far ? 5 : 9,
      p = (t, q) => [0, 1, 2].map((j) => e[j] + (u[j] * sin(t) + v[j] * cos(t)) * q);
    if (!o.far) out.rod([X, h, Z], e, 0.022 * k, T('#8f8a4e', { seg: 3 }));
    for (let j = 0; j < f; j++) {
      const t0 = -1.75 + (3.5 * j) / f,
        t1 = -1.75 + (3.5 * (j + 1)) / f;
      out.poly([e, p(t0, S * 0.62), p((t0 + t1) / 2, S), p(t1, S * 0.62)], T(j % 2 ? col : tone(col, 0.09), { two: 1, back: tone(col, -0.12), m: o.far ? 'wall' : 'thin' })); // prettier-ignore
    }
  }
  // the fruit in bunches under the crown
  if (!o.far) for (let i = 0; i < 9; i++) out.ball([X + cos(i * 2.4) * 0.2 * k, h - 0.12 - (i % 3) * 0.1, Z + sin(i * 2.4) * 0.2 * k], 0.07 * k, T(i % 2 ? '#c98a3e' : '#a86a3a', { seg: 6, rings: 4 })); // prettier-ignore
}
/** a thorn tree: flat above, and one sees the sky through its boughs */
export function thornTree(out, x, z, h, w, seed, o = {}) {
  const r = dice(seed),
    n = o.n || 4,
    c = o.bark || '#6f5450',
    p = { ...W(c), seg: o.far ? 5 : 7 };
  out.rod([x, -0.1, z], [x + r.in(-0.2, 0.2), h * 0.42, z], 0.05 * h * 0.62, {
    ...p,
    s: o.far ? null : 'palm',
    d: 1,
    r2: 0.036 * h * 0.62,
  });
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + r(),
      q = i === n - 1 ? 0.05 : w * r.in(0.24, 0.36),
      e = [x + cos(a) * q, h * r.in(0.84, 0.94), z + sin(a) * q],
      s = w * r.in(0.5, 0.66);
    out.rod([x, h * 0.4, z], [x + cos(a) * q * 0.7, h * 0.72, z + sin(a) * q * 0.7], 0.026 * h * 0.6, {
      ...p,
      r2: 0.012 * h,
    });
    out.rod([x + cos(a) * q * 0.7, h * 0.72, z + sin(a) * q * 0.7], e, 0.013 * h * 0.8, p);
    out.plant({ kind: 'bush', at: [e[0], e[1] - 0.25, e[2]], size: [s, s * 0.24, s], color: i % 2 ? C.thorn : '#7d8248', color2: '#b0a55a', share: 0.3, seed: seed * 5 + i, dab: 0.4, far: o.far }); // prettier-ignore
  }
}
/** a dead tree in the water, white from the sun, the marks of the floods on it. Its top is EAGLE.y high */
export function snag(out) {
  const c = '#cbb6a6';
  bough(
    out,
    [
      [0, -1.4, 0],
      [0.08, 0.6, 0],
      [-0.05, 2.1, 0.06],
      [0.05, 3.1, 0],
    ],
    0.26,
    0.13,
    c,
    1,
  );
  bough(
    out,
    [
      [0.05, 3.1, 0],
      [0.02, 3.86, 0.02],
    ],
    0.12,
    0.05,
    c,
  );
  bough(
    out,
    [
      [-0.03, 2.0, 0.05],
      [0.7, 2.8, 0.35],
      [1.35, 3.1, 0.3],
    ],
    0.11,
    0.035,
    tone(c, -0.08),
  );
  bough(
    out,
    [
      [-0.02, 2.5, 0.04],
      [-0.75, 3.15, -0.25],
      [-1.0, 3.75, -0.2],
    ],
    0.1,
    0.03,
    c,
  );
  bough(
    out,
    [
      [0.05, 1.3, 0],
      [-0.55, 1.75, 0.4],
    ],
    0.08,
    0.03,
    tone(c, -0.08),
  );
  out.lathe([0, WATER - 0.2, 0], [[0.31, 0], [0.285, 0.55], [0.27, 0.62]], W('#8f7466', { seg: 9 })); // prettier-ignore
  // reeds the last flood has left in its fork
  for (let i = 0; i < 9; i++) out.poly([[0.0, 2.0 + i * 0.01, 0.12], [0.1, 1.98, 0.13], [0.25 - i * 0.07, 1.62 - (i % 3) * 0.09, 0.22]], T(i % 2 ? C.straw2 : C.reed3, { two: 1 })); // prettier-ignore
}
/** a hill of clay over f(u, v): solid with few corners, nu by nv, drawn on the same shape with many. Ribs run down it, light where they come forward,
 *  dark between them, and what was built last is pale. ribs: how many */
function mound(out, f, nu, nv, ribs, turn = 0) {
  const V = [],
    I = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i < nu; i++) V.push(f(i / nu, j / nv));
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const [a, b, c, d] = [j * nu + i, j * nu + ((i + 1) % nu), (j + 1) * nu + ((i + 1) % nu), (j + 1) * nu + i];
      I.push(a, b, c, a, c, d);
    }
  out.skin(V, I, { s: 'mound' });
  const N = nu * 3,
    M = nv * 2;
  quilt(out, f, N, M, (i, j) => {
    const a = (-(i + 0.5) / N) * 2 * PI,
      v = (j + 0.5) / M,
      k = sin(a * ribs + 1 + turn) + 0.45 * sin(a * 7 + v * 5) + 0.25 * sin(v * 9 + a * 2);
    return tone(k > 0.55 ? '#cf9a72' : k > -0.5 ? '#bd8765' : '#a06a56', v > 0.86 ? 0.16 : v < 0.1 ? -0.1 : 0);
  }); // prettier-ignore
}
/** a termite hill, taller than a man, with a step one can climb by. At 0, 0 */
export function hill(out, R = 1.75, H = 3.3) {
  const f = (u, v) => {
    const a = -u * 2 * PI,
      k = 1 + 0.16 * sin(a * 3 + 1) + 0.09 * sin(a * 7 + v * 5),
      p = v < 0.45 ? 1 - v * 0.95 : 0.57 - (v - 0.45) * 0.62,
      y = v < 0.45 ? v * 2.1 : 0.945 + (v - 0.45) * 4.28;
    return [
      cos(a) * R * p * k + 0.3 * v,
      -0.06 + min(H, y * (1 + 0.05 * sin(a * 5) * v)),
      sin(a) * R * p * k - 0.2 * v,
    ];
  };
  mound(out, f, 13, 7, 3);
  // doors of the termites, high up where the air goes out
  for (const [u, v, k] of [[0.13, 0.62, 0.11], [0.3, 0.44, 0.13], [0.66, 0.7, 0.1], [0.86, 0.5, 0.12]]) {
    const p = f(u, v), a = -u * 2 * PI, [x, z] = [cos(a), sin(a)]; // prettier-ignore
    for (const [q, c] of [[1.45, '#dba57c'], [1, '#54333f']]) out.poly(Array.from({ length: 10 }, (_, i) => { const t = (i / 10) * 2 * PI, s = cos(t) * k * q * 0.8, h = sin(t) * k * q; return [p[0] + x * (0.05 - h * 0.34 + (q > 1 ? 0 : 0.012)) + z * s, p[1] + h, p[2] + z * (0.05 - h * 0.34 + (q > 1 ? 0 : 0.012)) - x * s]; }), W(c, { m: 'mark' })); // prettier-ignore
  }
  // its flat top, where the cobra has sunned itself and now you may
  const top = Array.from({ length: 13 }, (_, i) => f(1 - i / 13, 1));
  out.poly(
    [...top].reverse().map((p) => p),
    W('#d3a47c', { s: 'mound' }),
  );
  // spires beside it
  for (const [x, z, h, r] of [
    [-1.5, 1.0, 1.5, 0.36],
    [1.7, 0.7, 1.05, 0.3],
    [-0.9, -1.5, 1.2, 0.34],
  ]) {
    // prettier-ignore
    mound(out, (u, v) => [x + cos(-u * 6.283) * r * (1 - v * 0.75) * (1 + 0.15 * sin(u * 19)), -0.05 + v * h, z + sin(-u * 6.283) * r * (1 - v * 0.75)], 8, 4, 2, 1); // prettier-ignore
    out.poly(Array.from({ length: 8 }, (_, i) => [x + cos((-i / 8) * 6.283) * r * 0.25, h - 0.05, z + sin((-i / 8) * 6.283) * r * 0.25]), W('#c9966f')); // prettier-ignore
  }
}
/** a fence along points [[x, z], ..]. kind 'thorn': a hedge of thorn bushes, higher than a goat jumps; 'pole': two rails */
export function fence(out, pts, kind = 'thorn', seed = 5) {
  const r = dice(seed);
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b] = [pts[i], pts[i + 1]],
      L = hypot(b[0] - a[0], b[1] - a[1]),
      yaw = atan2(-(b[1] - a[1]), b[0] - a[0]);
    out.in(a[0], 0, a[1], yaw, (o) => {
      const n = max(1, Math.round(L / (kind === 'pole' ? 2.1 : 4.2)));
      for (let j = i ? 1 : 0; j <= n; j++) {
        const x = (L * j) / n,
          h = r.in(1.25, 1.6);
        o.rod(
          [x, -0.1, 0],
          [x + r.in(-0.08, 0.08), h, r.in(-0.05, 0.05)],
          0.062,
          W(j % 2 ? C.pole : C.pole2, { r2: 0.05, seg: 7 }),
        );
      }
      if (kind === 'pole') {
        for (const y of [0.5, 1.02]) for (let j = 0; j < n; j++) o.rod([(L * j) / n - 0.15, y + r.in(-0.05, 0.05), 0.07 + (j % 2) * 0.06], [(L * (j + 1)) / n + 0.15, y + r.in(-0.05, 0.05), 0.07 + (j % 2) * 0.06], 0.042, W(j % 2 ? C.pole : C.plank2, { seg: 6 })); // prettier-ignore
        o.hardBox([L / 2, 0.55, 0.02], [L, 1.12, 0.16], { s: 'wood', d: 1 });
        return;
      }
      thorns(o, L, seed * 4 + i, [abs(cos(yaw)), abs(sin(yaw))].map((k) => 1.15 + 1.35 * k));
      o.hardBox([L / 2, 0.6, 0], [L, 1.24, 0.95], { s: 'thorn' });
    });
  }
}
/** a low bush of the dry season, grey green, half of it twigs. Lets people through only round it */
export function scrub(out, list) {
  list.forEach(([x, z, w, h, k = 0], i) => out.plant({ kind: 'bush', at: [x, landAt(x, z) - 0.1, z], size: [w, h, w], color: [C.thorn, '#76804a', '#a39a58', C.leaf3][k], color2: '#c0a860', share: 0.3, seed: 71 + i, dab: 0.36 })); // prettier-ignore
}
/** driftwood, leaves and a few pale stones along the water */
export function shore(out, spots) {
  const r = dice(33);
  for (const [x, z, a, l] of spots) {
    const y = landAt(x, z);
    out.rod([x, y + 0.07, z], [x + cos(a) * l, landAt(x + cos(a) * l, z + sin(a) * l) + 0.09, z + sin(a) * l], 0.085, W('#b9a090', { r2: 0.05, seg: 7, s: 'wood', d: 1 })); // prettier-ignore
    out.rod([x + cos(a) * l * 0.6, y + 0.1, z + sin(a) * l * 0.6], [x + cos(a + 0.7) * l * 0.95, y + 0.42, z + sin(a + 0.7) * l * 0.95], 0.03, W('#c9b2a0', { r2: 0.012, seg: 5 })); // prettier-ignore
  }
  return r;
}
