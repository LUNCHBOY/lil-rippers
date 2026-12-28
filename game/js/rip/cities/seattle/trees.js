// What grows on the bluff: firs and hemlocks with bark in plates, the big cedar, madronas that peel, yellow maples, alders, ferns, salal. Pure, runs in node.
// Leaves are single sheets: city.js lets them be seen from both sides.
import { lin, tone, mix, dice } from '../../../map/shape.js';
import { groundAt as G } from './ground.js';
import { C } from './look.js';
const { sin, cos, PI, max, min, hypot, floor, abs } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  unit = (v) => {
    const l = hypot(...v) || 1;
    return v.map((q) => q / l);
  };
/** triangles with corners, colours and normals of their own. V: [[x, y, z], ..], N, K: one for each corner, I: threes */
const sheet = (out, V, N, K, I, m = 'leaf') => {
  const g = out.mesh({ m }),
    b = g.p.length / 3;
  V.forEach((v, i) => out.vert(g, out.P(...v), out.N(...N[i]), K[i]));
  for (const i of I) g.i.push(b + i);
};
/**
 * One bough of a conifer: a spine that hangs over, fingers on both sides. at: where it leaves the trunk, a: which way, len
 * o: rise, droop (shares of len), wide, hang: how far the fingers hang, c, c2: the two halves, n: joints
 */
export function bough(out, at, a, len, o = {}) {
  const n = o.n || 5,
    [s, c] = [sin(a), cos(a)],
    rise = o.rise ?? 0.1,
    droop = o.droop ?? 0.5,
    wide = (o.wide ?? 0.34) * len,
    hang = o.hang ?? 0.16,
    r = o.r || (() => 0.5),
    V = [],
    N = [],
    K = [],
    I = [],
    k1 = lin(o.c || C.bough),
    k2 = lin(o.c2 || C.bough2),
    put = (v, m, k) => (V.push(v), N.push(m), K.push(k), V.length - 1),
    p = (t, side) => {
      const l = len * t,
        w = side * wide;
      return [
        at[0] + s * l + c * w,
        at[1] + len * (rise * t - droop * t * t) - abs(side) * hang * len,
        at[2] + c * l - s * w,
      ];
    };
  for (const e of [-1, 1]) {
    const k = e < 0 ? k1 : k2,
      m = unit([c * e * 0.45 + s * 0.2, 0.9, -s * e * 0.45 + c * 0.2]);
    let spine = put(p(0.04, 0), m, k);
    for (let i = 0; i < n; i++) {
      const t0 = 0.04 + (0.96 * i) / n,
        t1 = 0.04 + (0.96 * (i + 1)) / n,
        w = sin(PI * (0.16 + 0.8 * ((i + 0.5) / n))) * (0.86 + 0.28 * r()),
        next = put(p(t1, 0), m, k),
        tip = put(p(min(1.06, t0 + (0.62 + 0.3 * r()) * (t1 - t0) + 0.12), e * w), m, k),
        nook = put(p(t0 + (t1 - t0) * 0.9, e * w * 0.42), m, k);
      if (e > 0) I.push(spine, tip, nook, spine, nook, next);
      else I.push(spine, nook, tip, spine, next, nook);
      spine = next;
    }
  }
  sheet(out, V, N, K, I);
}
/** a trunk with bark in plates: broad light strips, narrow dark cracks between them. Gives back at(y): the middle of it at a height */
export function trunk(out, x, z, r, h, o = {}) {
  const R = dice((o.seed || 1) + x * 3.1 + z * 1.7),
    y0 = o.y ?? G(x, z) - 0.35,
    n = o.n || 9,
    lean = o.lean || [0, 0],
    flare = o.flare ?? 0.55,
    K = o.c || [C.fir, C.fir3, C.fir2],
    crack = o.crack || C.crack,
    deep = o.deep ?? 0.09,
    Y = o.Y || [0, 0.5, 1.2, 2.6, 5, 9, 15, h],
    ys = Y.filter((v) => v < h - 0.5).concat(h),
    at = (y) => [x + lean[0] * (y / h) ** 1.4, y0 + y, z + lean[1] * (y / h) ** 1.4],
    rad = (y) => r * (1 - 0.93 * (y / h) ** 1.35) * (1 + flare * Math.exp(-y * 1.5)),
    S = [],
    lobes = o.lobes || 5,
    t0 = R() * 6.28;
  // the strips round it: [from, to, dark]
  for (let i = 0; i < n; i++) {
    const a = ((i + R.in(-0.14, 0.14)) / n) * 2 * PI,
      w = ((2 * PI) / n) * R.in(0.13, 0.24);
    S.push([a - w / 2, a + w / 2]);
  }
  S.sort((a, b) => a[0] - b[0]);
  const cols = S.map(() => [R.of(K), R.of(K), R.of(K)]),
    pt = (y, a, k) => {
      const [cx, cy, cz] = at(y),
        q = rad(y) * k * (1 + 0.2 * Math.exp(-y * 1.1) * cos(lobes * (a + t0)));
      return [cx + sin(a) * q, cy, cz + cos(a) * q];
    };
  const last = o.tiers ? min(ys.length - 1, o.tiers) : ys.length - 1;
  for (let j = 0; j < ys.length - 1; j++) {
    const [ya, yb] = [ys[j], ys[j + 1]];
    for (let i = 0; i < n; i++) {
      const s = S[i],
        e = S[(i + 1) % n],
        e0 = i === n - 1 ? e[0] + 2 * PI : e[0],
        w1 = 0.05 * sin(j * 2.1 + i * 1.7),
        w2 = 0.05 * sin((j + 1) * 2.1 + i * 1.7),
        v1 = 0.05 * sin(j * 2.1 + ((i + 1) % n) * 1.7),
        v2 = 0.05 * sin((j + 1) * 2.1 + ((i + 1) % n) * 1.7);
      let c = cols[i][j % 3];
      // moss climbs up on the side the rain comes from
      const m = (s[1] + e0) / 2,
        mossy = (o.moss ?? 0.5) * (0.55 + 0.6 * cos(m - 2.4)) - yb * 0.16 + 0.16 * sin(i * 2.7 + j);
      if (mossy > 0) c = mossy > 0.22 ? C.moss : C.moss3;
      if (j < last || i % 2)
        out.poly(
          [
            pt(ya, s[1] + w1, 1 - deep * 0.2),
            pt(ya, e0 + v1, 1),
            pt(yb, e0 + v2, 1),
            pt(yb, s[1] + w2, 1 - deep * 0.2),
          ],
          W(c),
        );
      else
        out.poly(
          [
            pt(ya, s[1] + w1, 1 - deep * 0.2),
            pt(ya, e0 + v1, 1),
            pt(yb, e0 + v2, 1),
            pt(yb, s[1] + w2, 1 - deep * 0.2),
          ],
          W(K[0]),
        );
      out.poly([pt(ya, s[0] + w1, 1), pt(ya, s[1] + w1, 1 - deep * 0.2), pt(yb, s[1] + w2, 1 - deep * 0.2), pt(yb, s[0] + w2, 1)], W(yb > 1 && mossy > 0.3 ? C.moss3 : crack)); // prettier-ignore
    }
  }
  if (o.solid !== 0) {
    const [bx, , bz] = at(1.5);
    // higher than the platform of the cedar: else one jumps from there into the top of a trunk
    const up = max(4, min(8, h * 0.36));
    out.hard({ t: 'cyl', c: out.P(bx, y0 + up, bz), r: r * 1.1, h: up }, { s: 'bark' });
    // The largest hemlocks flare out at the bottom of the trunk.
    if (o.kind === 'hemlock' && r > .82)
      out.hard({ t: 'cyl', c: out.P(x, y0 + .86, z), r: r * 1.24, h: .86 }, { s: 'bark' });
  }
  return { at, rad, R, y0 };
}
/** the pointed top of a tree as one sees it from afar: tiers of boughs in two flat sheets that cross. y: from where, to h */
function crown(out, at, y0, h, w, g, R) {
  const n = 7,
    V = [],
    N = [],
    K = [],
    I = [],
    k = [lin(g[0]), lin(g[1])];
  for (const a of [0.4, 0.4 + PI / 2])
    for (let i = 0; i < n; i++) {
      const u = i / n,
        y = y0 + (h - y0) * u ** 0.9,
        up = ((h - y0) / n) * 1.7,
        [x, cy, z] = at(y);
      for (const s of [-1, 1]) {
        const l = w * (1 - u * 0.86) * R.in(0.8, 1.15) * s,
          e = ((i % 3) - 1) * 0.07, // one layer of boughs hangs before the next, never in the same plane
          p = (q, v) => [x + sin(a) * q + cos(a) * e, cy + v, z + cos(a) * q - sin(a) * e],
          b = V.length,
          m = unit([sin(a) * s * 0.5, 0.8, cos(a) * s * 0.5]);
        V.push(
          p(0, up),
          p(l * 0.45, up * 0.22),
          p(l, -up * 0.32),
          p(l * 0.55, -up * 0.16),
          p(l * 0.28, -up * 0.36),
          p(0, -up * 0.05),
        );
        for (let q = 0; q < 6; q++) N.push(m), K.push(k[(i + (s > 0)) % 2]);
        I.push(b, b + 1, b + 5, b + 1, b + 2, b + 3, b + 1, b + 3, b + 4, b + 1, b + 4, b + 5);
      }
    }
  sheet(out, V, N, K, I);
}
const GREENS = [[C.bough, C.bough2], [C.bough3, C.bough], [C.bough2, tone(C.bough2, -0.12)], [mix(C.bough3, C.bough4, 0.4), C.bough3], [mix(C.bough, '#5a8f86', 0.4), C.bough2]]; // prettier-ignore
/** a fir or a hemlock: trunk, and boughs from `from` up. o: seed, kind: 'fir' 'hemlock' 'cedar', boughs, low: it is only seen from further off */
export function conifer(out, x, z, r, h, o = {}) {
  const kind = o.kind || 'fir',
    t = trunk(out, x, z, r, h, {
      n: o.low ? 6 : max(7, min(12, Math.round(r * 9))),
      Y: o.low ? [0, 1.2, 7] : undefined,
      ...(kind === 'cedar' && { c: [C.cedar, C.cedar3, C.cedar2], crack: '#5b3440', flare: 0.8, deep: 0.16 }),
      ...(kind === 'hemlock' && { c: [mix(C.fir, '#9a8a88', 0.5), mix(C.fir3, '#b0a4a0', 0.5), C.fir2] }),
      ...o,
    }),
    { R, at, rad } = t,
    n = o.boughs ?? (o.low ? 9 : 15),
    from = o.from ?? 5.5 + 2 * R();
  for (let i = 0; i < n; i++) {
    const u = i / n,
      y = from + (h - from - 0.4) * u ** 1.05,
      a = i * 2.39996 + R() * 0.7,
      len = (o.wide || 2.4 + r * 2.4) * (1 - 0.72 * u) * R.in(0.82, 1.15),
      [cx, cy, cz] = at(y),
      q = rad(y) * 0.8,
      g = GREENS[floor(R() * GREENS.length)];
    bough(out, [cx + sin(a) * q, cy, cz + cos(a) * q], a, len, { r: R, c: g[0], c2: g[1], rise: kind === 'cedar' ? 0.02 : 0.12, droop: kind === 'cedar' ? 0.62 : 0.42, hang: kind === 'cedar' ? 0.26 : 0.15, wide: 0.42, n: o.low ? 3 : 5 }); // prettier-ignore
  }
  crown(
    out,
    at,
    from + (h - from) * (o.low ? 0.3 : 0.45),
    h + 0.8,
    (o.wide || 2.4 + r * 2.4) * 0.9,
    GREENS[floor(R() * GREENS.length)],
    R,
  );
  // dead stubs under the crown
  if (!o.low)
    for (let i = 0; i < 5; i++) {
      const y = R.in(2.8, from),
        a = R() * 6.28,
        [cx, cy, cz] = at(y),
        q = rad(y) * 0.9,
        l = R.in(0.4, 1.1);
      out.rod([cx + sin(a) * q, cy, cz + cos(a) * q], [cx + sin(a) * (q + l), cy + R.in(-0.1, 0.25), cz + cos(a) * (q + l)], 0.05, W(C.fir2, { r2: 0.015, seg: 4, open: 1 })); // prettier-ignore
    }
  return t;
}
/** a young hemlock whose top hangs over, from the ground up */
export function sapling(out, x, y, z, h, seed = 1) {
  const R = dice(seed + x * 2.3 + z),
    n = max(6, Math.round(h * 4.2)),
    g = GREENS[floor(R() * GREENS.length)];
  if (h >= 1.8) {
    const a = out.P(x, y, z),
      b = out.P(x + 0.044 * h, y + 0.79 * h, z),
      r = 0.026 * h;
    out.hard(
      { t: 'rod', a, b, r, c: a.map((v, k) => (v + b[k]) / 2), h: a.map((v, k) => Math.abs(v - b[k]) / 2 + r) },
      { s: 'bark' },
    );
  }
  out.rod([x, y - 0.05, z], [x + 0.05 * h, y + h * 0.9, z], 0.022 * h, W(C.fir2, { r2: 0.008, seg: 5, open: 1 }));
  for (let i = 0; i < n; i++) {
    const u = i / n;
    bough(out, [x + 0.05 * h * u, y + h * (0.1 + 0.86 * u), z], i * 2.39996 + R(), h * 0.4 * (1 - u * 0.82) * R.in(0.85, 1.15), { r: R, n: 3, c: i % 3 ? g[0] : mix(g[0], C.bough4, 0.45), c2: g[1], rise: 0.18, droop: 0.5, wide: 0.46 }); // prettier-ignore
  }
}
/** a sword fern: a crown of long fronds. fine: teeth on them, for ferns beside the trail */
export function fern(out, x, y, z, k = 1, o = {}) {
  const R = dice((o.seed || 1) + x * 3.7 + z * 1.3),
    n = o.n || 9,
    m = o.fine ? 5 : 3,
    V = [],
    N = [],
    K = [],
    I = [],
    put = (v, w, c) => (V.push(v), N.push(w), K.push(c), V.length - 1);
  for (let i = 0; i < n; i++) {
    const a = ((i + R.in(-0.3, 0.3)) / n) * 2 * PI,
      len = k * R.in(0.75, 1.15),
      up = R.in(0.55, 0.95),
      [s, c] = [sin(a), cos(a)],
      base = R.of([C.fern, C.fern, C.fern2, C.fern3]),
      wide = 0.115 * k * R.in(0.9, 1.15),
      P = (t, w) => [x + s * len * t * 0.92 + c * w, y + len * (up * 1.5 * t - (up * 0.95 + 0.35) * t * t) - abs(w) * 0.25, z + c * len * t * 0.92 - s * w]; // prettier-ignore
    for (const e of [-1, 1]) {
      const col = lin(e < 0 ? base : tone(base, -0.16)),
        nor = unit([c * e * 0.5 - s * 0.2, 0.95, -s * e * 0.5 - c * 0.2]);
      let sp = put(P(0, 0), nor, col);
      for (let j = 0; j < m; j++) {
        const t0 = j / m,
          t1 = (j + 1) / m,
          w = wide * sin(PI * min(1, 0.2 + 0.78 * t1)) ** 0.7,
          next = put(P(t1, 0), nor, col);
        if (o.fine) {
          const tip = put(P(t0 + 0.75 / m, e * w), nor, col),
            nook = put(P(t0 + 0.95 / m, e * w * 0.45), nor, col);
          if (e > 0) I.push(sp, tip, nook, sp, nook, next);
          else I.push(sp, nook, tip, sp, next, nook);
        } else {
          const tip = put(P(t0 + 0.55 / m, e * w), nor, col);
          if (e > 0) I.push(sp, tip, next);
          else I.push(sp, next, tip);
        }
        sp = next;
      }
    }
  }
  sheet(out, V, N, K, I);
}
/** salal and other low bushes with leaves as broad as a hand */
export function salal(out, x, y, z, k = 0.6, o = {}) {
  const R = dice((o.seed || 1) + x + z * 2.3),
    V = [],
    N = [],
    K = [],
    I = [],
    n = o.n || 22,
    cs = (o.cs || [C.salal, C.salal2, C.salal, tone(C.salal, -0.15)]).map(lin);
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996,
      v = 1 - (i + 0.5) / n,
      q = k * Math.sqrt(1 - v * v) * R.in(0.8, 1.1),
      p = [x + sin(a) * q, y + k * (o.tall || 0.9) * v * R.in(0.85, 1.1) + 0.05, z + cos(a) * q],
      m = unit([sin(a) * 0.7, 0.35 + v, cos(a) * 0.7]),
      l = (o.leaf || 0.26) * k * R.in(0.8, 1.25) + 0.05,
      b = a + R.in(-0.8, 0.8),
      f = [sin(b), 0.1 - 0.35 * (1 - v), cos(b)],
      g = [cos(b), 0, -sin(b)],
      c = R.of(cs),
      s = V.length;
    for (const [u, w] of [[-0.9, 0], [0, 0.55], [1.05, 0], [0, -0.55]]) V.push(p.map((q0, j) => q0 + f[j] * u * l + g[j] * w * l)), N.push(m), K.push(c); // prettier-ignore
    I.push(s, s + 2, s + 1, s, s + 3, s + 2);
  }
  sheet(out, V, N, K, I);
  if (o.berry) for (let i = 0; i < 9; i++) { const a = R() * 6.28, v = R(), q = k * Math.sqrt(1 - v * v) * 1.02; out.ball([x + sin(a) * q, y + k * 0.9 * v + 0.08, z + cos(a) * q], 0.022, W(o.berry, { seg: 5, rings: 3 })); } // prettier-ignore
}
/** a madrona: smooth red limbs that lean out for the light, the bark peels and is green beneath. L: limbs [[[x, y, z], ..], [r, ..]] from its foot */
export function madrona(out, x, z, o = {}) {
  const y = o.y ?? G(x, z) - 0.2,
    R = dice((o.seed || 1) + x),
    lean = o.lean || [0, -1],
    k = o.k || 1,
    [lx, lz] = unit(lean),
    P = (u, h, s = 0) => [x + (lx * u - lz * s) * k, y + h * k, z + (lz * u + lx * s) * k],
    limb = (pts, rr, solid) => {
      const n = pts.length,
        cs = pts.map((_, i) => (i < 1 ? C.fir2 : i % 3 === 2 ? C.madrona2 : C.madrona));
      out.hose(
        pts,
        rr.map((v) => v * k),
        { m: 'wall', c: C.madrona, cs, s: null, seg: 9 },
      );
      if (solid) for (let i = 0; i < min(n - 1, solid); i++) out.hard({ t: 'rod', a: out.P(...pts[i]), b: out.P(...pts[i + 1]), r: rr[i] * k, c: out.P(...pts[i].map((v, j) => (v + pts[i + 1][j]) / 2)), h: pts[i].map((v, j) => abs(v - pts[i + 1][j]) / 2 + rr[i]) }, { s: 'bark' }); // prettier-ignore
      // peeled places: green under a red edge
      for (let i = 1; i < n - 1; i++) {
        const a = pts[i], b = pts[i + 1], r = rr[i] * k * 1.02, t = R() * 6.28, m = a.map((v, j) => v + (b[j] - v) * R.in(0.2, 0.6)), d = unit(b.map((v, j) => v - a[j])), g = unit([cos(t), 0.1, sin(t)]), e = unit([d[1] * g[2] - d[2] * g[1], d[2] * g[0] - d[0] * g[2], d[0] * g[1] - d[1] * g[0]]), nn = unit([e[1] * d[2] - e[2] * d[1], e[2] * d[0] - e[0] * d[2], e[0] * d[1] - e[1] * d[0]]), l = R.in(0.25, 0.5) * k; // prettier-ignore
        const q = (u, v, s) =>
          m.map((w, j) => w + d[j] * u * l + e[j] * v * r + nn[j] * (r * Math.sqrt(max(0.05, 1 - v * v)) + s));
        out.poly([q(-1, -0.1, 0.004), q(-0.5, 0.5, 0.004), q(0.6, 0.45, 0.004), q(1.1, 0, 0.004), q(0.4, -0.5, 0.004), q(-0.5, -0.45, 0.004)], { m: 'mark', c: C.madrona3, s: null, two: 1 }); // prettier-ignore
        out.poly([q(-0.5, 0.5, 0.01), q(0.6, 0.45, 0.01), q(0.5, 0.78, 0.09 * k), q(-0.3, 0.8, 0.07 * k)], W(tone(C.madrona, -0.15), { two: 1 })); // prettier-ignore
      }
    };
  const tops = o.tops || [[2.9, 4.6, 0.3], [3.8, 3.7, 1.7], [2.5, 4.2, -1.6], [4.3, 4.7, -0.3], [1.2, 4.9, 0.9]]; // prettier-ignore
  limb(
    [P(0, 0), P(0.1, 0.6), P(0.5, 1.4, 0.1), P(1.2, 2.2, -0.1), P(1.8, 3.1, 0.1)],
    [0.34, 0.27, 0.24, 0.21, 0.17],
    4,
  );
  for (const [i, [u, h, s]] of tops.entries()) {
    const [a, b, c] = i % 2 ? [0.5, 1.4, 0.1] : [1.5, 2.7, 0];
    limb([P(a, b, c), P(a + (u - a) * 0.35, b + (h - b) * 0.28, c + (s - c) * 0.55), P(a + (u - a) * 0.7, b + (h - b) * 0.62, c + (s - c) * 0.85), P(u, h, s)], [0.17, 0.13, 0.1, 0.05]); // prettier-ignore
    const w = R.in(1.7, 2.3) * k;
    out.plant({ kind: 'bush', at: [P(u, h, s)[0], P(u, h, s)[1] - 0.75 * k, P(u, h, s)[2]], size: [w, 0.8 * k, w], color: R.of(['#7fa64a', '#6c9648', '#91b354']), color2: i % 2 ? '#d8803a' : '#c5d06a', share: 0.14, seed: floor(R() * 90) + i, dab: 0.34 }); // prettier-ignore
  }
}
/** a pale alder: thin, with dark eyes in its bark */
export function alder(out, x, z, r, h, seed = 1) {
  const R = dice(seed + x * 1.9 + z),
    y = G(x, z) - 0.2,
    a = R.in(-0.5, 0.5),
    b = R.in(-0.5, 0.5),
    top = [x + a * 2, y + h, z + b * 2],
    P = (t) => [x + a * 2 * t * t, y + h * t, z + b * 2 * t * t];
  for (let i = 0; i < 4; i++) out.rod(P(i / 4), P((i + 1) / 4), r * (1 - i * 0.18), W(i % 2 ? C.alder : tone(C.alder, 0.15), { r2: r * (0.82 - i * 0.18), seg: 7, open: 1 })); // prettier-ignore
  for (let i = 0; i < 9; i++) {
    const t = R.in(0.04, 0.6), q = P(t), e = R() * 6.28, rr = r * (1 - t * 0.7) + 0.006, w = R.in(0.35, 0.8); // prettier-ignore
    const p = (u, v) => [q[0] + sin(e + u * w) * rr, q[1] + v, q[2] + cos(e + u * w) * rr];
    out.poly([p(-1, 0), p(0, -0.05), p(1, 0), p(0, 0.05)], { m: 'mark', c: C.alder2, s: null });
  }
  if (y > -9) out.poly([-1, -0.33, 0.33, 1].map((u) => [x + sin(2.4 + u) * (r + 0.012), y + 0.1, z + cos(2.4 + u) * (r + 0.012)]).concat([0.8, 0.1, -0.7].map((u) => [x + sin(2.4 + u) * (r + 0.012), y + 0.9 + 0.4 * cos(u * 3), z + cos(2.4 + u) * (r + 0.012)])), { m: 'mark', c: C.moss, s: null, two: 1 }); // prettier-ignore
  out.hard({ t: 'cyl', c: out.P(x, y + 2, z), r: r * 1.05, h: 2 }, { s: 'bark' });
  return top;
}
/** a maple in autumn: a mossy trunk in two or three limbs, a yellow crown one can see the sun through */
export function maple(out, x, z, h, o = {}) {
  const R = dice((o.seed || 1) + x + z),
    y = G(x, z) - 0.2,
    n = o.limbs || 3,
    w = o.w || h * 0.62;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.28 + (o.turn || 0),
      p = (t) => [x + sin(a) * w * 0.42 * t ** 1.5, y + h * 0.78 * t, z + cos(a) * w * 0.42 * t ** 1.5],
      rr = 0.045 * h * 0.62;
    out.hose([p(0), p(0.12), p(0.35), p(0.65), p(1)], [rr * 1.5, rr, rr * 0.8, rr * 0.55, rr * 0.25], { m: 'wall', c: C.fir, cs: [C.moss3, C.moss, C.moss3, mix(C.fir, '#a99', 0.4), C.fir2], s: null, seg: 7 }); // prettier-ignore
    // Follow the fork in the trunk instead of blocking the air between the boughs.
    for (const [t, u] of [
      [0, 0.3],
      [0.3, 0.63],
    ]) {
      const a = p(t),
        b = p(u);
      out.hard(
        {
          t: 'rod',
          a: out.P(...a),
          b: out.P(...b),
          r: rr * (0.92 - 0.8 * t),
          c: out.P(...a.map((v, k) => (v + b[k]) / 2)),
          h: a.map((v, k) => Math.abs(v - b[k]) / 2 + rr),
        },
        { s: 'bark' },
      );
    }
    // moss hangs from the limbs
    for (let j = 0; j < 4; j++) { const q = p(0.3 + j * 0.14), l = R.in(0.18, 0.42); out.poly([[q[0] - 0.12, q[1], q[2]], [q[0], q[1] - l, q[2]], [q[0] + 0.12, q[1], q[2]]], { m: 'leaf', c: j % 2 ? C.moss2 : C.moss, s: null }); } // prettier-ignore
  }
  for (let i = 0; i < (o.tufts || 6); i++) {
    const a = i * 2.39996 + (o.turn || 0),
      q = w * (0.16 + 0.32 * ((i * 0.618) % 1)),
      s = w * R.in(0.42, 0.58);
    out.plant({ kind: 'bush', at: [x + sin(a) * q, y + h * R.in(0.58, 0.84), z + cos(a) * q], size: [s, s * 0.42, s], color: R.of([C.maple, C.maple2, '#f7b23a']), color2: R.of([C.maple3, '#c9c64e']), share: 0.26, seed: i + (o.seed || 1) * 7, dab: 0.36 }); // prettier-ignore
  }
}
/** a mushroom. k: about how high */
export function mushroom(out, x, y, z, k, c, o = {}) {
  const l = o.lean || 0;
  out.rod([x, y - 0.02, z], [x + l * k, y + k * 0.72, z], k * 0.11, W('#fff3dc', { r2: k * 0.085, seg: 7, open: 1 }));
  out.lathe([x + l * k, y + k * 0.6, z], [[k * 0.4, 0, '#f1dcc0'], [k * 0.42, k * 0.05, c], [k * 0.34, k * 0.24, c], [k * 0.17, k * 0.36, tone(c, 0.14)], [0, k * 0.4]], W(c, { seg: 11 })); // prettier-ignore
  if (o.dots) for (let i = 0; i < 6; i++) { const a = i * 2.4, r = k * (0.1 + 0.2 * ((i * 0.37) % 1)); out.ball([x + l * k + sin(a) * r, y + k * (0.98 - r * r * 1.6 / k / k), z + cos(a) * r], k * 0.045, W('#fff8ea', { seg: 5, rings: 3 })); } // prettier-ignore
}
export { sheet, unit, W };
