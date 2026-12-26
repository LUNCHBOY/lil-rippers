// What is used all over Leshan: roofs with bowed corners, dark red rails, steps cut into rock, planks, stone lamps, lanterns. Pure, runs in node.
import { tone, mix, dice, beam, lantern, pool } from '../kit/draw.js';
import { grid, hash } from './rock.js';
import { bench } from '../kit/things.js';
import { C } from './look.js';
const { sin, cos, abs, max, min, hypot, atan2, round, PI, floor } = Math;
export { tone, mix, dice, beam, lantern, pool };
/**
 * A tiled roof on four slopes, its corners bowed up, its middle at 0, 0 of the piece. y: the height of its eave. w, d: the eaves, h: how high, ridge: how
 * long the ridge is (0: a tent). gable: 1 two slopes only. o: lift, c, c2 (every other row of tiles), under, hard: 0, ends: 1 a curl at the ends of the ridge
 */
export function roof(out, y, w, d, h, ridge, o = {}) {
  const lift = o.lift ?? 0.45,
    c1 = o.c || C.tile,
    c2 = o.c2 || C.tile2,
    g = o.gable,
    a = w / 2,
    b = d / 2,
    r = g ? a : ridge / 2,
    up = (u, v) => lift * abs(2 * u - 1) ** 5 * (1 - v) ** 2,
    H = (v) => h * (0.62 * v + 0.38 * v * v),
    long = (s) => (u, v) => { const x = a + (r - a) * v; return [s * (2 * u - 1) * x, y + H(v) + up(u, v), s * b * (1 - v)]; }, // prettier-ignore
    side = (s) => (u, v) => { const z = b * (1 - v); return [s * (a + (r - a) * v), y + H(v) + up(u, v), -s * (2 * u - 1) * z]; }, // prettier-ignore
    rows = o.row || 0.34,
    lay = (S, l) => {
      const n = max(4, round(l / rows) | 1);
      grid(out, S, n, o.nv || 3, { m: o.m || 'wall', c: (u) => (floor(u * n) % 2 ? c1 : c2), hard: 0 });
      // the edge: the dark ends of the tiles, and the boards under them
      grid(out, (u, v) => { const p = S(u, 0); return [p[0], p[1] - 0.13 * (1 - v), p[2]]; }, n, 1, { m: 'thin', c: (u) => (floor(u * n) % 2 ? tone(c1, 0.12) : C.ridge) }); // prettier-ignore
      grid(out, (u, v) => { const p = S(u, v * 0.7); return [p[0], p[1] - 0.13, p[2]]; }, max(4, round(l / 1.2)), 1, { m: 'wall', c: o.under || C.beam, flip: 1 }); // prettier-ignore
      const k = max(3, round(l / 0.62));
      if (o.rafters !== 0) for (let i = 1; i < k; i++) { const p = S(i / k, 0.02), q = S(i / k, 0.36); out.rod([p[0], p[1] - 0.16, p[2]], [q[0], q[1] - 0.16, q[2]], 0.035, { m: 'thin', c: C.post, s: null, seg: 4, open: 1 }); } // prettier-ignore
    },
    S = [long(1), long(-1), ...(g ? [] : [side(1), side(-1)])];
  S.forEach((q, i) => lay(q, i < 2 ? w : d));
  const cap = (p, q, t) => out.rod(p, q, t, { m: 'wall', c: C.ridge, s: null, seg: 5 });
  // hips and the ridge
  if (!g)
    for (const s of [-1, 1])
      for (const t of [-1, 1]) {
        const P = [0, 0.12, 0.3, 0.6, 1].map((v) => [s * (a + (r - a) * v), y + H(v) + up(0, v) + 0.06, t * b * (1 - v)]);
        for (let i = 0; i < 4; i++) cap(P[i], P[i + 1], 0.075);
        cap(P[0], [P[0][0] + s * 0.16, P[0][1] + 0.2, P[0][2] + t * 0.16], 0.05);
      }
  if (r > 0.1) {
    out.span([-r, y + h - 0.02, -0.07], [r, y + h + 0.2, 0.07], { m: 'wall', c: C.ridge, s: null });
    if (o.ends !== 0)
      for (const s of [-1, 1]) {
        const x = s * r;
        out.poly((s > 0 ? (p) => p : (p) => p.reverse())([[x - s * 0.3, y + h + 0.16, 0.05], [x + s * 0.12, y + h + 0.1, 0.05], [x + s * 0.2, y + h + 0.4, 0.05], [x + s * 0.02, y + h + 0.62, 0.05], [x - s * 0.1, y + h + 0.42, 0.05]]), { m: 'thin', c: C.ridge, s: null, two: 1 }); // prettier-ignore
      }
  } else out.lathe([0, y + h - 0.05, 0], [[0.14, 0], [0.2, 0.12], [0.1, 0.24], [0.17, 0.38], [0.02, 0.62]], { m: 'wall', c: C.brass, s: null, seg: 8 }); // prettier-ignore
  if (o.hard === 0) return;
  // solid as it is drawn: hollow towards the eaves, its corners raised
  const U = w > 5 ? [0, 0.06, 0.2, 0.8, 0.94, 1] : [0, 0.14, 0.86, 1],
    n = o.nv || 3,
    m = U.length;
  S.forEach((q, k) => {
    const I = [];
    for (let j = 0; j < n; j++)
      for (let i = 0; i < m - 1; i++) {
        const e = j * m + i;
        I.push(e, e + 1, e + m + 1);
        if (k < 2 || j < n - 1) I.push(e, e + m + 1, e + m);
      }
    // the short sides end in a point: one triangle each there
    out.skin(Array.from({ length: (n + 1) * m }, (_, i) => q(U[i % m], floor(i / m) / n)), I, { s: 'tile' });
  });
}
/** a rail along points [[x, y, z], ..]: dark red posts and two bars. o: h, c, step, bars, solid: 0 */
export function rail(out, pts, o = {}) {
  const h = o.h || 1.02,
    c = o.c || C.post,
    c2 = o.c2 || C.post2;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0, z0] = pts[i],
      [x1, y1, z1] = pts[i + 1],
      L = hypot(x1 - x0, z1 - z0),
      n = max(1, round(L / (o.step || 1.75))),
      at = (t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t],
      yaw = atan2(x1 - x0, z1 - z0);
    for (let j = i ? 1 : 0; j <= n; j++) {
      const [x, y, z] = at(j / n);
      out.box([x, y + h / 2 + 0.04, z], [0.12, h + 0.12, 0.12], { m: 'wall', c, s: null, yaw });
      out.box([x, y + h + 0.13, z], [0.17, 0.08, 0.17], { m: 'thin', c: c2, s: null, yaw });
    }
    for (const [k, t] of [[1, 0.055], [0.62, 0.035], [0.2, 0.035]]) out.rod([x0, y0 + h * k - 0.03, z0], [x1, y1 + h * k - 0.03, z1], t, { m: 'wall', c: k === 1 ? c2 : c, s: null, seg: 5, open: 1 }); // prettier-ignore
    const mid = max(2, round(L / 0.62));
    for (let j = 1; j < mid; j++) { const [x, y, z] = at(j / mid); out.box([x, y + h * 0.41, z], [0.05, h * 0.42, 0.05], { m: 'thin', c, s: null, yaw }); } // prettier-ignore
    if (o.solid !== 0) out.hardBox([(x0 + x1) / 2, (y0 + y1) / 2 + h / 2, (z0 + z1) / 2], [0.1, h, hypot(L, y1 - y0)], { yaw, pitch: -atan2(y1 - y0, L), s: 'wood', d: 1 }); // prettier-ignore
  }
}
/** steps cut into the rock along x (or along z with o.z): from a to b at height ya to yb, across from c0 to c1. Solid as a slope */
export function steps(out, a, b, ya, yb, c0, c1, n, o = {}) {
  const P = o.z ? (t, y, c) => [c, y, t] : (t, y, c) => [t, y, c],
    face = (q, flip, m, col) => out.poly(flip ? q.reverse() : q, { m, c: col, s: null }),
    // which way round the corners go depends on where it climbs
    s = (b > a ? 1 : -1) * (o.z ? -1 : 1);
  for (let i = 0; i < n; i++) {
    const t0 = a + ((b - a) * i) / n,
      t1 = a + ((b - a) * (i + 1)) / n,
      y0 = ya + ((yb - ya) * i) / n,
      y1 = ya + ((yb - ya) * (i + 1)) / n,
      q = hash(i, a * 7, c0 * 5),
      col = o.c || (q < 0.4 ? C.step : q < 0.8 ? C.step2 : tone(C.step, 0.12));
    face([P(t0, y1, c0), P(t0, y1, c1), P(t1, y1, c1), P(t1, y1, c0)], s < 0, 'ground', col); // prettier-ignore
    face([P(t0, y0, c0), P(t0, y0, c1), P(t0, y1, c1), P(t0, y1, c0)], s < 0, 'thin', tone(col, -0.34)); // prettier-ignore
  }
  if (o.hard !== 0) out.skin([P(a, ya + 0.03, c0), P(a, ya + 0.03, c1), P(b, yb + 0.03, c1), P(b, yb + 0.03, c0)], [0, 1, 2, 0, 2, 3], { s: o.s || 'rock' }); // prettier-ignore
}
/** boards across a way that runs along z from z0, y0 to z1, y1, x0..x1 wide. o: gone(i) leaves one out, low: drawn that much lower, c, along: 'x', thick, hard: 0 */
export function boards(out, z0, y0, z1, y1, x0, x1, o = {}) {
  const L = abs(z1 - z0),
    n = max(1, round(L / (o.w || 0.3))),
    p = atan2(y1 - y0, L),
    cs = o.cs || [C.wood2, C.wood, tone(C.wood2, 0.12), C.wood2];
  for (let i = 0; i < n; i++) {
    if (o.gone?.(i, n)) continue;
    const t = (i + 0.5) / n,
      z = z0 + (z1 - z0) * t,
      y = y0 + (y1 - y0) * t - (o.low || 0),
      q = hash(i, round(z0 * 9), round(y0 * 9)),
      a = x0 - (o.rag ?? 0.06) * q,
      b = x1 + (o.rag ?? 0.06) * hash(i, 3, round(z0 * 7)),
      col = cs[floor(q * cs.length)],
      s = [b - a, 0.06, L / n - 0.022];
    if (o.along === 'x') out.box([z, y - 0.03, (a + b) / 2], [s[2], s[1], s[0]], { m: 'wall', c: col, s: null, roll: z1 > z0 ? p : -p, yaw: (q - 0.5) * (o.turn ?? 0.03) }); // prettier-ignore
    else out.box([(a + b) / 2, y - 0.03, z], s, { m: 'wall', c: col, s: null, pitch: z1 > z0 ? -p : p, yaw: (q - 0.5) * (o.turn ?? 0.03) }); // prettier-ignore
  }
  if (o.hard === 0) return;
  const c = [(x0 + x1) / 2, (y0 + y1) / 2 - 0.05, (z0 + z1) / 2],
    l = hypot(L, y1 - y0);
  if (o.along === 'x') out.hardBox([c[2], c[1], c[0]], [l, 0.1, x1 - x0], { roll: z1 > z0 ? p : -p, s: 'wood' });
  else out.hardBox(c, [x1 - x0, 0.1, l], { pitch: z1 > z0 ? -p : p, s: 'wood' });
}
/** a bench at the height y */
export const sit = (out, y, x, z, yaw, o) => out.in(0, y, 0, 0, (q) => bench(q, x, z, yaw, o));
/** a low lamp of stone with a warm window on four sides */
export function stoneLamp(out, x, y, z, k = 1) {
  out.in(x, y, z, 0.2, (q) => {
    q.box([0, 0.07 * k, 0], [0.5 * k, 0.14 * k, 0.5 * k], { m: 'wall', c: C.flag[1], s: null });
    q.lathe([0, 0.12 * k, 0], [[0.13 * k, 0], [0.1 * k, 0.3 * k], [0.12 * k, 0.62 * k], [0.24 * k, 0.7 * k], [0.24 * k, 0.78 * k]], { m: 'wall', c: C.flag[0], s: null, seg: 6 }); // prettier-ignore
    q.box([0, 1.06 * k, 0], [0.3 * k, 0.32 * k, 0.3 * k], { m: 'glow', c: '#ffd08a', s: null });
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) q.box([a * 0.15 * k, 1.06 * k, b * 0.15 * k], [0.06 * k, 0.34 * k, 0.06 * k], { m: 'thin', c: C.flag[1], s: null }); // prettier-ignore
    q.lathe([0, 1.22 * k, 0], [[0.4 * k, 0], [0.3 * k, 0.1 * k], [0.12 * k, 0.26 * k], [0.09 * k, 0.36 * k], [0.01, 0.46 * k]], { m: 'wall', c: C.flag[3], s: null, seg: 4 }); // prettier-ignore
    q.hardBox([0, 0.8 * k, 0], [0.42 * k, 1.6 * k, 0.42 * k], { s: 'stone', d: 1 });
  });
}
/** a red lantern that hangs from a hook */
export const red = (out, x, y, z, k = 1) => lantern(out, x, y, z, { c: C.red, k, w: 1.12 });
/** a round red column with its stone foot. Solid */
export function column(out, x, y, z, h, r = 0.13, c = C.post) {
  out.rod([x, y + 0.16, z], [x, y + h, z], r, { m: 'wall', c, s: null, seg: 8, open: 1 });
  out.lathe([x, y, z], [[r * 1.7, 0], [r * 1.85, 0.07], [r * 1.5, 0.17], [r, 0.18]], { m: 'wall', c: C.flag[0], s: null, seg: 8 });
  out.hard({ t: 'cyl', c: out.P(x, y + h / 2, z), r: r + 0.02, h: h / 2 }, { s: 'wood' });
}
