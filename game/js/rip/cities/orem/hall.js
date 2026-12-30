// The building: tiled floor, four halls under painted vaults, the court with its timber, and the walls of the rooms at the ends. The roof is
// solid and has real holes: what lies on the floor is the sun. Pure, runs in node.
import { HUE, tone, mix, dice, beam, flat, rect, disc, floorOn, ring, pool, holdOn } from '../kit/draw.js';
import { C } from './look.js';
import { sign } from './signs.js';
import { stones, quilt, snowshoes } from './doorstep.js';
import { murals } from './mural.js';
import { pad, painted, pillow, LAKE } from './soft.js';
import { H, STREAM, SHORE, BROOK, TREES, FORK, FOODS, PORCH, LODGE, STEP, WEST, POST, roofAt } from './plan.js';
const { PI, cos, sin, abs, min, max, round, hypot, atan2 } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  glow = (out, pts, c, o) => out.poly(pts, { m: 'glow', c, s: null, two: 1, ...o });
/** a flat shape that shows its face to a point. So nobody has to think about which way round its corners go */
const LEDGE = 0.54; // how far the ledge over the shops stands out: one can run on it
export const face = (out, pts, eye, c, o) => {
  const [a, b, d] = pts,
    u = [0, 1, 2].map((i) => b[i] - a[i]),
    v = [0, 1, 2].map((i) => d[i] - a[i]),
    n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
    s = n[0] * (eye[0] - a[0]) + n[1] * (eye[1] - a[1]) + n[2] * (eye[2] - a[2]);
  out.poly(s < 0 ? [...pts].reverse() : pts, W(c, o));
};
/** a wall from [x, z] to [x, z], y0 to y1, seen from eye, solid behind it */
const up = (out, [x0, z0], [x1, z1], y0, y1, eye, c, o = {}) => {
  face(out, [[x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0]], eye, c); // prettier-ignore
  if (o.hard === 0) return;
  const t = 0.5,
    l = hypot(x1 - x0, z1 - z0),
    n = [(z1 - z0) / l, -(x1 - x0) / l],
    s = n[0] * (eye[0] - x0) + n[1] * (eye[2] - z0) > 0 ? -1 : 1;
  out.hardBox([(x0 + x1) / 2 + (n[0] * s * t) / 2, (y0 + y1) / 2, (z0 + z1) / 2 + (n[1] * s * t) / 2], [abs(x1 - x0) + abs(n[0]) * t, y1 - y0, abs(z1 - z0) + abs(n[1]) * t], { s: 'house' }); // prettier-ignore
};
/** a flat ceiling with holes [x0, z0, x1, z1], each with a well, bars and snow lying round the glass. y as a function of x: a sloping one */
const ceiling = (out, [x0, z0, x1, z1], y, holes, c, o = {}) => {
  const Y = typeof y === 'function' ? y : () => y,
    cut = (a, b, i) => [...new Set([a, b, ...holes.flatMap((h) => [h[i], h[i + 2]])])].filter((v) => v >= a && v <= b).sort((p, q) => p - q), // prettier-ignore
    X = cut(x0, x1, 0),
    Z = cut(z0, z1, 1),
    eye = [(x0 + x1) / 2, 0, (z0 + z1) / 2];
  for (let i = 0; i < X.length - 1; i++) {
    let run = null;
    const flush = () => run !== null && run[1] > run[0] && face(out, [[X[i], Y(X[i]), run[0]], [X[i + 1], Y(X[i + 1]), run[0]], [X[i + 1], Y(X[i + 1]), run[1]], [X[i], Y(X[i]), run[1]]], eye, c); // prettier-ignore
    for (let j = 0; j < Z.length - 1; j++) {
      const [mx, mz] = [(X[i] + X[i + 1]) / 2, (Z[j] + Z[j + 1]) / 2],
        open = holes.some((h) => mx > h[0] && mx < h[2] && mz > h[1] && mz < h[3]);
      if (open) flush(), (run = null);
      else run = run ? [run[0], Z[j + 1]] : [Z[j], Z[j + 1]];
    }
    flush();
  }
  for (const h of holes) sky(out, h, Y, h[4] ?? 0.5, o);
  // solid along the slope: nobody climbs up into the roof where it is low
  const a = atan2(Y(x1) - Y(x0), x1 - x0);
  out.hardBox([(x0 + x1) / 2 - sin(a) * 0.21, (Y(x0) + Y(x1)) / 2 + cos(a) * 0.21, (z0 + z1) / 2], [(x1 - x0) / cos(a), 0.4, z1 - z0], { s: 'house', roll: a }); // prettier-ignore
};
/** one opening in the roof: its well, the bars, and snow along its edges */
const sky = (out, [a, p, b, q], Y, up, o = {}) => {
  const e = [(a + b) / 2, 0, (p + q) / 2],
    c = o.inner || C.tile,
    T = (x) => Y(x) + up;
  for (const [u, v] of [
    [
      [a, p],
      [b, p],
    ],
    [
      [b, p],
      [b, q],
    ],
    [
      [b, q],
      [a, q],
    ],
    [
      [a, q],
      [a, p],
    ],
  ]) {
    // prettier-ignore
    face(out, [[u[0], Y(u[0]), u[1]], [v[0], Y(v[0]), v[1]], [v[0], T(v[0]), v[1]], [u[0], T(u[0]), u[1]]], [e[0], Y(e[0]) + up / 2, e[2]], c); // prettier-ignore
  }
  const n = o.bars?.[0] ?? max(1, round((b - a) / 1.1)),
    m = o.bars?.[1] ?? max(1, round((q - p) / 1.1)),
    B = (u, v) => out.rod(u, v, 0.045, { m: 'metal', c: '#f3e4da', s: null, seg: 4 });
  for (let i = 1; i < n; i++) B([a + ((b - a) * i) / n, T(a + ((b - a) * i) / n), p], [a + ((b - a) * i) / n, T(a + ((b - a) * i) / n), q]); // prettier-ignore
  for (let i = 1; i < m; i++) B([a, T(a), p + ((q - p) * i) / m], [b, T(b), p + ((q - p) * i) / m]);
  // snow has slid into the corners of the glass
  const r = dice(a * 7 + q * 3 + 50),
    k = min(b - a, q - p) * 0.16;
  for (const [x, z, sx, sz] of [
    [a, p, 1, 1],
    [b, p, -1, 1],
    [a, q, 1, -1],
    [b, q, -1, -1],
  ]) {
    // prettier-ignore
    const u = k * r.in(0.8, 2.4),
      w = k * r.in(0.8, 2.2),
      y = T(x) + 0.03;
    glow(out, [[x, y, z], [x + sx * u, y, z], [x + sx * u * 0.55, y, z + sz * w * 0.35], [x + sx * u * 0.2, y, z + sz * w * 0.7], [x, y, z + sz * w]], '#f6f2ff'); // prettier-ignore
  }
};
/** the ground under everything: many rectangles as one, without a piece lying on another. less: [x0, z0, x1, z1] that stay open */
const ground = (out, rects, less) => {
  const cuts = (i) => [...new Set([...rects, ...less].flatMap((r) => [r[i], r[i + 2]]))].sort((a, b) => a - b),
    X = cuts(0),
    Z = cuts(1),
    has = (L, x, z) => L.some((r) => x > r[0] && x < r[2] && z > r[1] && z < r[3]);
  for (let j = 0; j < Z.length - 1; j++) {
    let run = null;
    const flush = () => run && out.span([run[0], -0.5, Z[j]], [run[1], 0, Z[j + 1]], { m: 'ground', c: C.sand, s: 'ground', skip: 'XxyzZ' }); // prettier-ignore
    for (let i = 0; i < X.length - 1; i++) {
      const [x, z] = [(X[i] + X[i + 1]) / 2, (Z[j] + Z[j + 1]) / 2];
      if (has(rects, x, z) && !has(less, x, z)) run = run ? [run[0], X[i + 1]] : [X[i], X[i + 1]];
      else flush(), (run = null);
    }
    flush();
  }
};
/** every floor there is: x0, z0, x1, z1, 1: its courses run along z */
const { w: HW, c: HC } = H,
  FLOORS = [
    [-HC, -HC, HC, HC, 0],
    [-HW, HC, HW, 18.4, 1],
    [-HW, FORK.z1, HW, -HC, 1],
    [FORK.x0, FORK.z0, FORK.x1, FORK.z1, 1],
    [-HW, TREES.z1, HW, FORK.z0, 1],
    [TREES.x0, TREES.z0, TREES.x1, TREES.z1, 0],
    [STEP.x1, -HW, -HC, HW, 0],
    [STEP.x0, STEP.z0, STEP.x1, STEP.z1, 1],
    [SHORE.x1, WEST - HW, STEP.x0, WEST + HW, 0],
    [STREAM.w1 + BROOK[0], SHORE.z0, SHORE.x1, SHORE.z1, 1],
    [SHORE.x0, SHORE.z0, STREAM.w0 + BROOK[0], SHORE.z1, 1],
    [HC, -HW, PORCH.x0, HW, 0],
    [PORCH.x0, PORCH.z0, PORCH.x1, PORCH.z1, 1],
    // the ways out, and the workshop
    [-35.5, STEP.z0 - 5, -32.9, STEP.z0, 1],
    [-53.2, WEST - HW - 5, -50.6, WEST - HW, 1],
    [-33.6, STEP.z1, -29.2, STEP.z1 + 6.5, 1],
    [-57.2, WEST - HW - 3.7, -53.6, WEST - HW, 0],
  ];
/** small tiles, large tiles, tiles on their side, in sand, clay and cream: the same six over and over, and nobody notices */
export function floor(out) {
  const { w, c } = H,
    S = STREAM,
    F = FOODS,
    m = 0.4;
  ground(
    out,
    [...FLOORS, [PORCH.x1, -LODGE.half, PORCH.x1 + LODGE.depth, LODGE.half], [F.x0, F.z0, F.x1, F.z1], [4.7, -16.1, 11.4, -10.1], [-16.2, -9.4, -11, -4.7]].map(([a, b, d, f]) => [a - m, b - m, d + m, f + m]),
    [[S.w0 + BROOK[0], SHORE.z0 - 0.5, S.w1 + BROOK[0], SHORE.z1 + 0.5]],
  ); // prettier-ignore
  // flags of stone in courses along every hall, no two the same length; along the walls they lie in the shade of the ledge
  const r = dice(77);
  for (const [x0, z0, x1, z1, turn] of FLOORS) {
    const [u0, v0, u1, v1] = turn ? [z0, x0, z1, x1] : [x0, z0, x1, z1],
      n = round((v1 - v0) / 1.25);
    for (let j = 0; j < n; j++) {
      const [a, b] = [v0 + ((v1 - v0) * j) / n, v0 + ((v1 - v0) * (j + 1)) / n];
      for (let u = u0 - r() * 0.8; u < u1 - 0.05; ) {
        const l = r.in(1.2, 2.6),
          p = max(u0, u),
          q = u1 - u - l < 0.6 ? u1 : u + l,
          [mu, mv] = [(p + q) / 2, (a + b) / 2],
          [mx, mz] = turn ? [mv, mu] : [mu, mv],
          wall = min(mv - v0, v1 - mv, x0 === -c && x1 === c ? min(mu - u0, u1 - mu) + (abs(mv) < w ? 9 : 0) : 9),
          k = tone(r.of(C.flags), wall < 0.75 ? -0.15 : r() > 0.92 ? -0.07 : 0),
          g = 0.014;
        u = q === u1 ? u1 : u + l;
        if (hypot(mx, mz) < 2.6 || q - p < 0.1) continue;
        floorOn(out, turn ? rect(a + g, p + g, b - g, q - g) : rect(p + g, a + g, q - g, b - g), k, 0.004);
      }
    }
  }
  // a line of terracotta down the street, as such halls have: it leads one on
  for (const [x0, x1, z] of [[STEP.x1, -c, 0], [SHORE.x1, STEP.x0, WEST], [c, PORCH.x0, 0]]) for (const s of [-1, 1]) floorOn(out, rect(x0, z + s * 1.5 - 0.07, x1, z + s * 1.5 + 0.07), '#d8a488', 0.011); // prettier-ignore
  // round the bowl: a lily of this valley laid into stone, white petals and between them narrow green leaves
  ring(out, 0, 0, 0, 3.0, '#cbd8b8', 0.008, { n: 40 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 2 * PI,
      q = (u, v) => [cos(a) * u - sin(a) * v, sin(a) * u + cos(a) * v],
      // one side in the light, the other a little darker
      half = (k) => (i % 2 ? [[1, 0], [1.6, 0.13 * k], [2.1, 0.17 * k], [2.45, 0.11 * k], [2.72, 0]] : [[1, 0], [1.2, 0.36 * k], [1.7, 0.58 * k], [2.15, 0.6 * k], [2.55, 0.4 * k], [2.9, 0]]).map(([u, v]) => q(u, v)); // prettier-ignore
    floorOn(out, half(1), i % 2 ? '#84b081' : C.tile, 0.012), floorOn(out, half(-1), i % 2 ? '#6fa074' : '#e6dccb', 0.012);
  }
  ring(out, 0, 0, 1.2, 1.46, '#8a5fa6', 0.018, { n: 32 });
  // A step of dark timber round the foot of the bowl. Open in the middle and lower than the floor of the bowl (4 cm):
  // what stands inside the bowl covers the battle. tools/arena-view.mjs looks for it.
  out.lathe([0, 0, 0], [[1.24, 0], [1.24, 0.022], [1.21, 0.032], [0.95, 0.032]], W(C.timber2, { seg: 40 }));
  // where the street steps aside, and before the east store: a star in the floor
  for (const [x, z, k] of [
    [(STEP.x0 + STEP.x1) / 2, -2.7, 2.3],
    [23.55, 0, 2.1],
  ]) {
    ring(out, x, z, k, k * 1.12, '#5f9a6a', 0.012, { n: 28 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 2 * PI,
        q = (t, l) => [x + cos(a + t) * l * k, z + sin(a + t) * l * k],
        L = i % 2 ? 0.66 : 0.94;
      floorOn(out, [[x, z], q(0.39, 0.38), q(0, L)], i % 2 ? '#c9b6ea' : C.butter, 0.012), floorOn(out, [[x, z], q(0, L), q(-0.39, 0.38)], i % 2 ? '#a890d0' : '#f2b84a', 0.012); // prettier-ignore
    }
  }
  // the food court: dark, polished boards
  floorOn(out, rect(F.x0, F.z0, F.x1, F.z1), C.dark, 0.004);
  for (let x = F.x0; x < F.x1 - 0.5; x += 2) floorOn(out, rect(x, F.z0, min(F.x1, x + 1), F.z1), C.dark2, 0.0105);
  floorOn(out, rect(F.x0, F.z0, F.x0 + 0.24, F.z1), C.tile, 0.0165);
}
/** one hall. z 0 is its mouth, it runs to -l. ARMS in plan.js has the numbers */
export function arm(out, { l, y, r, end, bands, windows, mouth = H.wall, tip = LEDGE }) {
  const { w } = H,
    n = 10,
    P = Array.from({ length: n + 1 }, (_, i) => [-w * cos((i * PI) / n), y + r * sin((i * PI) / n)]),
    eye = [0, 2, -l / 2],
    k = l / bands;
  for (let j = 0; j < bands; j++) {
    const z0 = -j * k,
      z1 = z0 - k,
      open = j % 2 === 0,
      c = open ? C.vault : C.vault2,
      m = 0.16;
    for (let i = 0; i < n; i++) {
      const [a, b] = [P[i], P[i + 1]],
        mid = i >= n / 2 - 2 && i < n / 2 + 2,
        q = (u, v) => face(out, [[a[0], a[1], u], [b[0], b[1], u], [b[0], b[1], v], [a[0], a[1], v]], eye, i < n / 2 ? c : tone(c, -0.07)); // prettier-ignore
      if (open && mid) q(z0, z0 - m), q(z1 + m, z1);
      else q(z0, z1);
    }
    if (open) {
      const a = P[n / 2 - 2],
        t = y + r + 0.5,
        [x0, x1] = [a[0], -a[0]],
        [p, q] = [z1 + m, z0 - m];
      for (const x of [x0, x1]) face(out, [[x, a[1], p], [x, a[1], q], [x, t, q], [x, t, p]], [0, t - 0.2, (p + q) / 2], C.tile); // prettier-ignore
      for (const z of [p, q]) face(out, [...P.slice(n / 2 - 2, n / 2 + 3).map(([u, v]) => [u, v, z]), [x1, t, z], [x0, t, z]], [0, t - 0.2, (p + q) / 2], C.tile); // prettier-ignore
      sky(out, [x0, p, x1, q], () => t, 0.02, {});
    }
  }
  // the vault is solid, piece by piece along its curve: nobody climbs through it onto the backs of the shops
  for (let i = 0; i < n; i++) {
    const [a, b] = [P[i], P[i + 1]],
      d = [b[0] - a[0], b[1] - a[1]],
      m = hypot(...d),
      o = i % (n - 1) ? 0.27 : 0.33; // by the walls a little further out: there one stands on the ledge with the head just under it
    out.hardBox([(a[0] + b[0]) / 2 - (d[1] / m) * o, (a[1] + b[1]) / 2 + (d[0] / m) * o, -l / 2], [m + 0.24, 0.5, l], { s: 'house', roll: atan2(d[1], d[0]) }); // prettier-ignore
  }
  // ribs of wood across
  for (let j = 0; j <= bands; j++) {
    const z = max(-l + 0.15, min(-0.15, -j * k)),
      d = 0.15;
    for (let i = 0; i < n; i++) {
      const s = (p) => [p[0] * 0.965, y + (p[1] - y) * 0.9 - 0.02],
        [a, b, A, B] = [P[i], P[i + 1], s(P[i]), s(P[i + 1])];
      face(
        out,
        [
          [...A, z + d],
          [...B, z + d],
          [...B, z - d],
          [...A, z - d],
        ],
        eye,
        C.rib,
      );
      for (const e of [1, -1]) face(out, [[...a, z + d * e], [...b, z + d * e], [...B, z + d * e], [...A, z + d * e]], [0, y, z + 9 * e], tone(C.rib, e > 0 ? -0.12 : -0.2)); // prettier-ignore
    }
  }
  // the walls over the shops, a ledge, and in the tall hall a row of windows with lamps between them
  for (const s of [-1, 1]) {
    up(out, [s * w, 0], [s * w, -l], H.low - 0.12, y, eye, C.plaster);
    out.span([s > 0 ? w - LEDGE : -w, H.low - 0.14, -l], [s > 0 ? w : -w + LEDGE, H.low + 0.02, tip - 0.012], { m: 'wall', c: C.plaster2, s: 'stone', skip: s > 0 ? 'zX' : 'zx' }); // prettier-ignore
    { const [p, q] = [s * w, s * (w - LEDGE)]; face(out, [[p, H.low - 0.145, -l], [q, H.low - 0.145, -l], [q, H.low - 0.145, tip - 0.012], [p, H.low - 0.145, tip - 0.012]], [0, -99, 0], C.under); } // prettier-ignore
    // whoever jumps can hold on to the ledge, all along the hall
    out.in(s * w, 0, -l / 2, (-s * PI) / 2, (q) => holdOn(q, -l / 2 + 0.2, l / 2 - 0.2, H.low + 0.02, LEDGE + 0.01));
    if (windows)
      for (let i = 0, n = round((l - 1.5) / 1.35); i <= n; i++) {
        const u = (l - 1.5) / n,
          z = -0.75 - i * u;
        face(out, [[s * (w - 0.01), 3.75, z - 0.36], [s * (w - 0.01), 3.75, z + 0.36], [s * (w - 0.01), y - 0.3, z + 0.36], [s * (w - 0.01), y - 0.3, z - 0.36]], eye, '#dbe8f2', { m: 'glow' }); // prettier-ignore
        out.box([s * (w - 0.02), (3.45 + y) / 2, z], [0.03, y - 4.05, 0.05], W(C.plaster2));
        if (i < n && i % 2 === 0) bells(out, s * (w - 0.18), 4.3, z - u / 2, 1, [s * 0.18, 0]);
      }
  }
  // the walls at both ends, over the arch
  for (const [z, t, s] of [
    [0, mouth, 1],
    [-l, end, -1],
  ])
    for (let i = 0; i < n; i++) if (t > max(P[i][1], P[i + 1][1])) face(out, [[...P[i], z], [...P[i + 1], z], [P[i + 1][0], t, z], [P[i][0], t, z]], [0, 3, z + s * 9], s > 0 && mouth === H.wall ? C.sun : C.plaster); // prettier-ignore
  for (const [z, t] of [[-0.25, mouth], [-l + 0.25, end]]) if (t > y + r + 0.3) out.hardBox([0, (y + r + t + 1) / 2, z], [w * 2, t + 1 - y - r, 0.5], { s: 'house' }); // prettier-ignore
  out.hardBox([0, y + r + 0.9, -l / 2], [w * 2 + 1, 0.4, l], { s: 'house' });
}
/** glass bells with light in them, side by side. n of them. arm: from the bells to what holds them, [x, z], or how far up it is */
export const bells = (out, x, y, z, n = 1, arm = [0, -0.2], c = '#ffe9b0') => {
  for (let i = 0; i < n; i++) {
    const u = x + (i - (n - 1) / 2) * 0.26,
      T = { m: 'metal', c: C.plate, s: null, seg: 4, open: 1 };
    if (arm.length) out.rod([u, y + 0.07, z], [u, y + 0.15, z], 0.014, T), out.rod([u, y + 0.15, z], [u + arm[0], y + 0.15, z + arm[1]], 0.014, T); // prettier-ignore
    else out.rod([u, y + 0.07, z], [u, y + arm, z], 0.014, T);
    out.lathe([u, y, z], [[0.03, -0.1], [0.075, -0.06], [0.11, 0.08], [0, 0.09]], { m: 'glow', c, s: null, seg: 9 }); // prettier-ignore
    out.lathe(
      [u, y - 0.1, z],
      [
        [0.02, -0.05],
        [0.045, 0],
        [0, 0.02],
      ],
      { m: 'metal', c: C.plate, s: null, seg: 6 },
    );
  }
};
const QUILTS = [['#24407f', '#fff1d6', '#e8443f', '#ffc24a', '#2f8f88'], ['#7a2a48', '#ffe0c8', '#2f5f9f', '#e8765a', '#ffc24a'], ['#1f6350', '#fff1d6', '#e8a02f', '#c93a4a', '#3f8fe0'], ['#3f2f68', '#f7e6d0', '#e8447a', '#5fb8a8', '#ffc24a']]; // prettier-ignore
/** the court: its walls over the shops, its ceiling with five openings */
export function court(out) {
  const { w, c, wall, ceil, top } = H,
    eye = [0, 3, 0],
    f = 0.8;
  for (let i = 0; i < 4; i++)
    out.in(0, 0, 0, (i * PI) / 2, (q) => {
      for (const s of [-1, 1]) {
        up(q, [s * w, -c], [s * c, -c], H.low - 0.12, 4.5, eye, mix(C.sun, '#7a4a5f', 0.42));
        up(q, [s * w, -c], [s * c, -c], 4.5, wall, eye, C.sun);
        q.span([s > 0 ? w + 0.015 : -c, H.low - 0.14, -c], [s > 0 ? c : -w - 0.015, H.low + 0.02, -c + LEDGE], {
          m: 'wall',
          c: C.timber2,
          s: 'stone',
          skip: s > 0 ? 'zX' : 'zx',
        });
        holdOn(q, s > 0 ? w + 0.1 : -c + 0.6, s > 0 ? c - 0.6 : -w - 0.1, H.low + 0.02, -c + LEDGE + 0.01);
        beam(q, [s > 0 ? w : -c, 4.42, -c], [s > 0 ? c : -w, 4.56, -c + 0.07], C.rib, { skip: s > 0 ? 'zX' : 'zx' });
        face(q, [[s > 0 ? w : -c, H.low - 0.145, -c], [s > 0 ? c : -w, H.low - 0.145, -c], [s > 0 ? c : -w, H.low - 0.145, -c + LEDGE], [s > 0 ? w : -c, H.low - 0.145, -c + LEDGE]], [0, -99, 0], C.under); // prettier-ignore
        for (const x of [w + 0.14, c - 0.12]) beam(q, [s * x - 0.12, H.low, -c], [s * x + 0.12, wall, -c + 0.12], C.timber2, { skip: 'zyY' }); // prettier-ignore
        beam(q, [s > 0 ? w : -c, wall - 0.2, -c], [s > 0 ? c : -w, wall, -c + 0.14], C.timber2, { skip: 'z' });
        // what this valley is proud of: quilts, and things for the snow
        q.in(s * (w + c) * 0.5, 0, -c, 0, (g) => (i + (s > 0)) % 2 ? quilt(g, 0, 5.45, 1.5, (i + 2) % 2, QUILTS[(i * 2 + (s > 0)) % 4]) : snowshoes(g, 0, 5.4, 1.05)); // prettier-ignore
        bells(q, s * (w + 0.55), 4.12, -c + 0.2, 2);
      }
      face(q, [[-c, wall, -c], [c, wall, -c], [c - f, ceil, -c + f], [-c + f, ceil, -c + f]], eye, '#c3a5c9'); // prettier-ignore
      // solid like the walls: from the beams one can reach up here
      q.hardBox([0, (wall + ceil) / 2 + 0.18, -c + f / 2 - 0.18], [c * 2, 0.5, hypot(f, ceil - wall) + 0.3], { s: 'house', pitch: -PI / 4 }); // prettier-ignore
      q.hardBox([0, ceil, -c - 0.25], [c * 2, 1.6, 0.5], { s: 'house' });
    });
  const k = [4.4, 6.3, 8.9];
  ceiling(out, [-c + f, -c + f, c - f, c - f], ceil, [[-k[0], -k[0], k[0], k[0], top - ceil], [-k[2], -k[2], -k[1], -k[1]], [k[1], -k[2], k[2], -k[1]], [-k[2], k[1], -k[1], k[2]], [k[1], k[1], k[2], k[2]]], '#d3b9d6', { inner: '#fbe6bc' }); // prettier-ignore
}
/** one of the four posts: a foot of stacked stone, four timbers that lean together, plates of iron. 0, 0, 0 its foot */
export function post(out) {
  const { foot } = POST,
    { ceil } = H,
    A = 0.66, // half as wide as the foot is on the floor
    B = 0.5,
    half = (y) => A + ((B - A) * y) / foot;
  // stones laid by hand, four sides, each side its own
  for (let e = 0; e < 4; e++)
    out.in(0, 0, 0, (e * PI) / 2, (q) => {
      const P = (x, y, z) => [x * (half(y) / A), y, half(y) - 0.05 + z],
        o = { poly: (pts, k) => q.poly(pts.map((p) => P(...p)), { ...k, m: 'mark' }) }; // prettier-ignore
      stones(o, [-A, 0, A, foot], C.stones, 5 + e * 7 + (out.f.x > 0 ? 3 : 0) + (out.f.z > 0 ? 40 : 0), { rows: 7 });
    });
  // the stones throw no shadow of their own, a plain block inside them does
  out.span([-B + 0.09, 0, -B + 0.09], [B - 0.09, foot - 0.1, B - 0.09], W(C.stones[4]));
  // moss and a skirt of shade where it meets the floor
  floorOn(out, disc(0, 0, 1.0, 18), '#c4a698', 0.012);
  out.span([-B + 0.04, foot - 0.1, -B + 0.04], [B - 0.04, foot, B - 0.04], W(C.stones[4]));
  for (const [y0, y1] of [[0, 0.6], [0.6, 1.2], [1.2, foot]]) out.hardBox([0, (y0 + y1) / 2, 0], [half(y1) * 2, y1 - y0, half(y1) * 2], { s: 'stone' }); // prettier-ignore
  // the timbers
  const t = 0.17,
    top = ceil + 0.4;
  for (const [i, [sx, sz]] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].entries()) {
    // prettier-ignore
    const a = [sx * 0.27, foot, sz * 0.27],
      b = [sx * 0.19, top, sz * 0.19],
      K = (p, u, v) => [p[0] + u * t, p[1], p[2] + v * t];
    for (const [u, v, c] of [
      [0, 1, 0.06],
      [1, 0, -0.08],
      [0, -1, -0.16],
      [-1, 0, 0],
    ]) {
      // prettier-ignore
      const l = [u - v, v + u],
        m = [u + v, v - u];
      face(out, [K(a, ...l), K(a, ...m), K(b, ...m), K(b, ...l)], [a[0] + u * 9, 4, a[2] + v * 9], tone(i % 2 ? C.timber : mix(C.timber, C.timber2, 0.2), c)); // prettier-ignore
    }
  }
  out.box([0, (foot + top) / 2, 0], [0.2, top - foot, 0.2], W('#6b4a63', { skip: 'yY' }));
  out.hardBox([0, (foot + top) / 2, 0], [0.8, top - foot, 0.8], { s: 'wood' });
  for (const y of [foot + 0.12, 3.6, 5.3, 7.85]) out.box([0, y, 0], [0.9 - y * 0.03, 0.26, 0.9 - y * 0.03], W(C.plate, { skip: 'yY' })); // prettier-ignore
  for (let e = 0; e < 4; e++) out.in(0, 0, 0, (e * PI) / 2, (q) => bells(q, 0, 2.35, 0.56, 2, [0, -0.36]));
}
/** boards across a pair of beams, for whoever changes the lamps. Some are missing, one lies crooked */
const planks = (q, l, y, z) => {
  const r = dice(z * 9 + y * 100);
  for (let x = -l + 0.2; x < l - 0.2; x += 0.3)
    if (abs(abs(x) - POST.at) > 0.5 && r() > 0.12) q.box([x, y - 0.03, z], [0.2 + r() * 0.05, 0.045, 0.78], W(tone(C.timber, r.in(-0.25, 0.05)), { yaw: r.in(-0.06, 0.06) })); // prettier-ignore
  q.hardBox([0, y - 0.2, z], [l * 2, 0.4, 0.92], { s: 'wood' });
};
/** the beams that hold the four posts together, two and two, and lie on the walls */
export function beams(out) {
  const { at } = POST,
    { c } = H,
    pair = (q, l, y, z, h, k) => {
      for (const s of [-1, 1]) {
        const m = z + s * 0.36;
        q.span([-l, y - h / 2, m - 0.09], [l, y + h / 2, m + 0.09], W(k));
        face(q, [[-l, y - h / 2 - 0.004, m - 0.09], [l, y - h / 2 - 0.004, m - 0.09], [l, y - h / 2 - 0.004, m + 0.09], [-l, y - h / 2 - 0.004, m + 0.09]], [0, -99, m], C.under); // prettier-ignore
        for (const x of [-at, at]) q.box([x, y, m + s * 0.105], [0.5, h * 0.72, 0.02], W(C.plate));
      }
    };
  for (const turn of [0, 1])
    out.in(0, 0, 0, (turn * PI) / 2, (q) => {
      for (const s of [-1, 1]) {
        pair(q, c, 5.3 + turn * 0.42, s * at, 0.4, C.timber), planks(q, c, 5.5 + turn * 0.42, s * at);
        pair(q, c, 7.9 + turn * 0.3, s * at, 0.3, mix(C.timber, C.timber2, 0.35));
      }
    });
}
/** a ribbon of dark brass that winds down over the bowl, with bells of glass */
export function lamp(out) {
  const N = 60,
    B = 17,
    at = (t) => {
      const a = t * 2 * PI * 2.6,
        r = 1.95 - t * 1.25;
      return [cos(a) * r, 5.3 + t * 3.1, sin(a) * r];
    },
    m = { m: 'metal', c: '#5f4660', s: null };
  // a flat band on edge, with a bar along its foot
  for (let i = 0; i < N; i++) {
    const [a, b] = [at(i / N), at((i + 1) / N)];
    out.rod(a, b, 0.045, { ...m, seg: 5, open: 1 });
    out.poly([[a[0], a[1], a[2]], [b[0], b[1], b[2]], [b[0], b[1] + 0.16, b[2]], [a[0], a[1] + 0.16, a[2]]], W('#7a5a6c', { two: 1 })); // prettier-ignore
  }
  for (let i = 0; i < B; i++) {
    const [x, y, z] = at((i / (B - 1)) * 0.98);
    out.rod([x, y, z], [x, y - 0.16, z], 0.014, { ...m, m: 'thin', seg: 3, open: 1 });
    // a glass bell, larger than those on the posts
    out.lathe([x, y - 0.42, z], [[0.03, -0.06], [0.1, 0], [0.17, 0.2], [0.14, 0.26], [0, 0.27]], { m: 'glow', c: i % 2 ? '#fff0c4' : '#ffe6a8', s: null, seg: 10 }); // prettier-ignore
    out.lathe(
      [x, y - 0.17, z],
      [
        [0.09, 0],
        [0.05, 0.06],
        [0, 0.07],
      ],
      { ...m, seg: 8 },
    );
  }
  for (const t of [0.0, 0.13, 0.26, 0.9]) { const [x, y, z] = at(t); out.rod([x, y + 0.1, z], [x * 0.25, 10.35, z * 0.25], 0.014, { m: 'thin', c: C.plate, s: null, seg: 3, open: 1 }); } // prettier-ignore
}
/** n doors of glass side by side, t high, in frames of wood */
const leaves = (out, n, t, k = 1.15) => {
  const D = (n * k) / 2;
  for (let i = 0; i <= n; i++) out.span([-D + i * k - 0.06, 0, -0.06], [-D + i * k + 0.06, t, 0.05], W(C.timber2, { skip: 'yY' })); // prettier-ignore
  for (let i = 0; i < n; i++) {
    const x = -D + i * k;
    out.span([x, 0, -0.04], [x + k, 0.26, 0.03], W(C.timber, { skip: 'yxX' }));
    out.span([x, t - 0.14, -0.04], [x + k, t, 0.03], W(C.timber, { skip: 'YxX' }));
    out.box([x + (i % 2 ? 0.2 : k - 0.2), 1.05, 0.06], [0.04, 0.5, 0.04], { m: 'metal', c: C.butter, s: null });
    out.poly([[x + 0.06, 0.26, 0], [x + k - 0.06, 0.26, 0], [x + k - 0.06, t - 0.14, 0], [x + 0.06, t - 0.14, 0]], { m: 'pane', c: '#e6f2ff', s: null, two: 0 }); // prettier-ignore
  }
};
/** the doors one comes in by. 0, 0, 0 their middle, +z the hall */
export function gate(out, [w, h]) {
  const a = w / 2,
    n = 10,
    eye = [0, 2, 9],
    D = 2.3,
    t = 2.65;
  // round the doors: warm wood below, plaster above, and a fan of glass over it all
  for (const s of [-1, 1]) up(out, [s * D, 0], [s * a, 0], 0, t, eye, '#e8955a');
  face(
    out,
    [
      [-a, t, 0],
      [a, t, 0],
      [a, t + 0.35, 0],
      [-a, t + 0.35, 0],
    ],
    eye,
    C.timber,
  );
  const F = [];
  for (let i = 0; i <= n; i++) F.push([-2.7 * cos((i * PI) / n), t + 0.45 + 1.55 * sin((i * PI) / n)]);
  const O = Array.from({ length: n + 1 }, (_, i) => [-a * cos((i * PI) / n), i % n ? h : t + 0.35]);
  for (let i = 0; i < n; i++) face(out, [[...F[i], 0], [...F[i + 1], 0], [min(a, max(-a, O[i + 1][0])), O[i + 1][1], 0], [min(a, max(-a, O[i][0])), O[i][1], 0]], eye, C.plaster); // prettier-ignore
  for (const s of [-1, 1]) face(out, [[s * 2.7, t + 0.45, 0], [s * a, t + 0.35, 0], [s * 2.7, t + 0.35, 0]], eye, C.plaster), face(out, [[s * a, t + 0.35, 0], [s * a, h, 0], [s * a * 0.951, h, 0]], eye, C.plaster); // prettier-ignore
  for (let i = 0; i < n; i++) out.rod([...F[i], 0.03], [...F[i + 1], 0.03], 0.07, W(C.timber, { seg: 5 }));
  for (let i = 1; i < n; i += 2) out.rod([0, t + 0.45, 0], [...F[i], 0], 0.03, W(C.timber, { seg: 4 }));
  out.span([-2.75, t + 0.35, -0.04], [2.75, t + 0.48, 0.08], W(C.timber));
  leaves(out, 4, t);
  out.hardBox([0, h / 2, -0.25], [w, h, 0.4], { s: 'house' });
  // the mat, wet from all the boots
  floorOn(out, rect(-2.2, 0.15, 2.2, 1.7), '#7a5a86', 0.012);
  for (let i = 0; i < 7; i++) floorOn(out, rect(-2.1, 0.24 + i * 0.2, 2.1, 0.33 + i * 0.2), '#684a76', 0.015);
}
/**
 * the shell of a room: whatever is above the shops, and what stands between them. R: { x0, z0, x1, z1, h }. sides n s w e: [[from, to, kind], ..]
 *   f a front stands there: only the wall over it      w a plain wall      a a hall or an opening: nothing
 * o: c, posts: colour of the timber, holes in the ceiling, top: its colour, signs: [[side, along, what], ..] quilts and snowshoes high on the walls
 *   paint: [[side, middle, width, what, colours, flip], ..] pictures on the plain walls
 */
const B0 = H.low - 0.12;
/** a strip lying on something: [x0, z0, x1, z1] */
const flat3 = (out, [x0, z0, x1, z1], y, c) => out.poly([[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], W(c)); // prettier-ignore
const shell = (out, R, sides, o = {}) => {
  const { x0, z0, x1, z1, h } = R,
    eye = [(x0 + x1) / 2, 2, (z0 + z1) / 2],
    c = o.c || C.plaster,
    k = o.posts || C.timber2,
    at = { n: (u, d = 0) => [u, z0 + d], s: (u, d = 0) => [u, z1 - d], w: (u, d = 0) => [x0 + d, u], e: (u, d = 0) => [x1 - d, u] }, // prettier-ignore
    bar = (side, a, b, y, Y, d, col) => {
      const [p, q] = [at[side](a), at[side](b, d)];
      out.span([min(p[0], q[0]), y, min(p[1], q[1])], [max(p[0], q[0]), Y, max(p[1], q[1])], W(col));
    };
  for (const side in sides) {
    const L = sides[side];
    for (const [i, [a, b, kind]] of L.entries()) {
      if (kind === 'a') continue;
      if (kind === 'w') up(out, at[side](a), at[side](b), 0, B0, eye, c), bar(side, a, b, 0, 0.2, 0.04, k);
      up(out, at[side](a), at[side](b), B0, h, eye, c);
      bar(side, a, b, B0, B0 + 0.2, 0.13, k);
      // a post on every seam
      for (const [u, e, n] of [[a, 1, L[i - 1]], [b, -1, L[i + 1]]]) if (!n || e > 0 || n[2] === 'a') bar(side, u, u + e * 0.2, n && n[2] === 'f' && kind === 'f' ? B0 + 0.2 : B0 + 0.2, h - 0.24, 0.1, k); // prettier-ignore
    }
  }
  // a beam all the way round under the ceiling
  for (const side in sides) if (sides[side].length) bar(side, sides[side][0][0], sides[side].at(-1)[1], h - 0.24, h - 0.012, side === 'n' || side === 's' ? 0.17 : 0.16, k); // prettier-ignore
  for (const [side, u, what, i = 0] of o.signs || []) {
    const [x, z] = at[side](u, 0.004),
      yaw = { n: 0, s: PI, w: PI / 2, e: -PI / 2 }[side];
    out.in(x, 0, z, yaw, (g) => what === 'q' ? quilt(g, 0, (B0 + h) / 2 + 0.1, 1.35, i % 2, QUILTS[i % 4]) : what === 's' ? snowshoes(g, 0, (B0 + h) / 2 + 0.05, 0.9) : bells(g, 0, B0 + 0.75, 0.14, 2)); // prettier-ignore
  }
  for (const [side, u, w, what, cols, flip] of o.paint || []) {
    const [x, z] = at[side](u);
    out.in(x, 0, z, { n: 0, s: PI, w: PI / 2, e: -PI / 2 }[side], (g) => painted(g, w, what, { cols, flip }));
  }
  ceiling(out, [x0, z0, x1, z1], h, o.holes || [], o.top || '#cfc0e6');
};
/** all the rooms at the ends of the halls, by the part of the mall they are in: court brook step east trees food */
export function rooms(out, part) {
  const { w } = H,
    c = H.c,
    F = FOODS,
    T = TREES,
    S = SHORE,
    b = B0;
  // the first steps of the east hall have no shops: plain walls, dark boards up to the hip
  if (part === 'east')
    for (const e of [-1, 1]) {
      // prettier-ignore
      const eye = [11.9, 2, 0],
      z = e * w,
      x1 = 13.4;
      up(out, [c, z], [x1, z], 0, b, eye, C.plaster);
      out.span([c, 0, min(z, z - e * 0.05)], [x1, 1.0, max(z, z - e * 0.05)], W(C.timber2));
      for (let x = c + 0.18; x < x1 - 0.2; x += 0.44) face(out, [[x, 0.14, z - e * 0.056], [x + 0.36, 0.14, z - e * 0.056], [x + 0.36, 0.9, z - e * 0.056], [x, 0.9, z - e * 0.056]], eye, '#8d6f68'); // prettier-ignore
      out.span([c, 1.0, min(z, z - e * 0.09)], [x1, 1.06, max(z, z - e * 0.09)], W(C.frame));
      out.in((c + x1) / 2, 0, z, e > 0 ? PI : 0, (q) => painted(q, x1 - c, 'bend', { dado: 0, flip: e < 0, cols: e < 0 ? LAKE : undefined })); // prettier-ignore
    }
  // beside the south doors, where the shops end
  if (part === 'court') for (const [x, z] of [[-w, 15.8], [w, 16.4]]) up(out, [x, z], [x, 18.4], 0, b, [0, 2, 16.4], '#f0a868'), beam(out, [min(x, x * 0.985), 1.1, z], [max(x, x * 0.985), 1.2, 18.4], C.timber, { skip: 'zZ' }); // prettier-ignore
  // the short hall to the trees: boards to the hip as well, and pictures on the wall
  if (part === 'trees')
    for (const s of [-1, 1]) {
      // prettier-ignore
      const x = s * w,
      eye = [0, 2, -32.2];
      up(out, [x, T.z1], [x, FORK.z0], 0, b, eye, C.plaster);
      out.span([min(x, x - s * 0.05), 0, T.z1], [max(x, x - s * 0.05), 1.0, FORK.z0], W(C.timber2));
      out.span([min(x, x - s * 0.09), 1.0, T.z1], [max(x, x - s * 0.09), 1.06, FORK.z0], W(C.frame));
      if (s > 0) out.in(x, 0, (T.z1 + FORK.z0) / 2, -PI / 2, (q) => painted(q, FORK.z0 - T.z1, 'sun', { dado: 0 }));
    }
  if (part === 'brook') shell(out, S, { n: [[S.x0, S.x1, 'w']], s: [[S.x0, S.x1, 'f']], w: [], e: [[S.z0, WEST - w, 'w'], [WEST - w, WEST + w, 'a'], [WEST + w, S.z1, 'w']] }, { holes: [[-63.4, S.z0 + 2.8, -59.4, S.z0 + 8.2], [-63.4, S.z0 + 9.2, -59.4, S.z0 + 12.6]] }); // prettier-ignore
  if (part === 'step') shell( // prettier-ignore
    out,
    STEP,
    {
      n: [[-36.4, -35.5, 'w'], [-35.5, -32.9, 'f'], [-32.9, -30.4, 'w'], [-30.4, -26.4, 'f']],
      s: [[-36.4, -33.6, 'w'], [-33.6, -29.2, 'f'], [-29.2, -26.4, 'w']],
      w: [[-10.4, -0.4, 'a'], [-0.4, 1.2, 'w'], [1.2, 5, 'f']],
      e: [[-10.4, -6.7, 'f'], [-6.7, -5, 'w'], [-5, 5, 'a']],
    },
    { top: '#d3b9d6', c: C.sun, holes: [[-34.8, -8.8, -28, -3.6, 0.7], [-34.8, -1.8, -28, 3.4, 0.7]], signs: [['n', -28.4, 'q', 0], ['e', -8.55, 'q', 3], ['s', -31.4, 'q', 2], ['w', 3.1, 'q', 1], ['s', -35, 'b'], ['s', -27.8, 'b'], ['n', -34.2, 's']], paint: [['s', -35, 2.8, 'bend', LAKE, 1], ['s', -27.8, 2.8, 'bend', LAKE], ['n', -31.65, 2.5, 'sun']] },
  ); // prettier-ignore
  if (part === 'east') shell( // prettier-ignore
    out,
    PORCH,
    { n: [[20.2, 26.9, 'f']], s: [[20.2, 26.9, 'f']], w: [[-7.2, -5, 'w'], [-5, 5, 'a'], [5, 7.2, 'w']], e: [] },
    { top: '#e8c3b0', holes: [[21.2, -5.8, 23.4, -1], [24, -5.8, 26, -1], [21.2, 1, 23.4, 5.8], [24, 1, 26, 5.8]], signs: [['n', 21.8, 'q', 2], ['n', 25.3, 's'], ['s', 21.8, 's'], ['s', 25.3, 'q', 0]], paint: [['w', -6.1, 2.2, 'ridge', LAKE], ['w', 6.1, 2.2, 'ridge']] },
  ); // prettier-ignore
  // the trees. The wall behind the tree house is painted: fronts.js
  if (part === 'trees') shell( // prettier-ignore
    out,
    T,
    { n: [], s: [[T.x0, -w, 'w'], [-w, w, 'a'], [w, T.x1, 'w']], w: [], e: [[T.z0, -44.4, 'w'], [-44.4, -36.6, 'f'], [-36.6, T.z1, 'w']] },
    { top: '#db9bb0', holes: [[-6.8, -40.2, -0.8, -35.2], [2.8, -40.2, 7.8, -35.2], [-3, -45.2, 3, -41.6]], signs: [['e', -38.2, 'q', 0], ['e', -40.5, 's'], ['e', -42.8, 'q', 1], ['s', -7.1, 'q', 2], ['s', 7.1, 's']], paint: [['e', -35.2, 2.8, 'ridge', LAKE]] },
  ); // prettier-ignore
  if (part === 'trees') {
    // Painted cloud banks on the unglazed portions of the sunset ceiling.
    for (const [x, z, k] of [[1.0, -36.4, 0.84], [1.0, -39.2, 0.72], [6.3, -41.6, 0.95],
      [-6.2, -41.9, 0.95], [6.2, -44.6, 1.0], [-6.2, -44.9, 0.95], [-1, -34.5, 0.55]]) {
      for (const [dx, dz, r] of [[-0.96, 0, 0.71], [0.96, -0.1, 0.9], [0, 0.13, 1]]) {
        for (const t of [0, 1]) {
          const p = disc(x + dx * k, z + (dz - t * 0.14) * k, r * k, 11, r * 0.54 * k);
          glow(out, p.map(([u, v]) => [u, T.h - 0.016 - t * 0.01, v]), t ? '#ffe0bf' : '#edb185');
        }
      }
    }
  }
  if (part !== 'food') return;
  // where the food court leaves the arm
  shell(out, FORK, { n: [], s: [], e: [], w: [[FORK.z0, -27.5, 'w'], [-27.5, -19.1, 'f'], [-19.1, FORK.z1, 'w']] }, { top: '#dcd6ea', holes: [[-3.2, -29, 3.2, -24.4], [-3.2, -22.2, 3.2, -17.6]], signs: [['w', -25.5, 'q', 3], ['w', -23.3, 'b'], ['w', -21.1, 'q', 0]], paint: [['w', -29.05, 3.1, 'sun', LAKE], ['w', -17.55, 3.1, 'ridge']] }); // prettier-ignore
  out.span([F.x0 - 0.16, FORK.h - 0.42, F.z0], [F.x0 + 0.16, FORK.h - 0.012, F.z1], W(C.timber));
  for (const z of [F.z0 + 0.16, F.z1 - 0.16]) out.span([F.x0 - 0.15, 0, z - 0.15], [F.x0 + 0.15, FORK.h - 0.42, z + 0.15], W(C.timber2)), out.hardBox([F.x0, 2.8, z], [0.3, 5.6, 0.3], { s: 'wood' }); // prettier-ignore
  // the food court: its roof rises towards the mountains
  {
    const eye = [18, 2, (F.z0 + F.z1) / 2],
      WALLS = { [-1]: [[F.x0, 5.8], [22.6, 23.4], [30.8, F.x1]], 1: [[F.x0, 11.6], [28.4, F.x1]] }, // prettier-ignore
      ROWS = { [-1]: [[5.8, 22.6]], 1: [[11.6, 28.4]] };
    for (const s of [-1, 1]) {
      const z = s < 0 ? F.z0 : F.z1;
      face(out, [[F.x0, b, z], [F.x1, b, z], [F.x1, F.h1, z], [F.x0, F.h, z]], eye, C.plaster); // prettier-ignore
      out.hardBox([(F.x0 + F.x1) / 2, 5.8, z + s * 0.25], [F.x1 - F.x0, 5, 0.5], { s: 'house' });
      for (const [x0, x1] of WALLS[s]) up(out, [x0, z], [x1, z], 0, b, eye, C.plaster), out.span([x0, 0, min(z, z - s * 0.05)], [x1, 1.0, max(z, z - s * 0.05)], W(C.timber2)), out.span([x0, 1.0, min(z, z - s * 0.09)], [x1, 1.06, max(z, z - s * 0.09)], W(C.frame)); // prettier-ignore
      if (s > 0) out.in((28.4 + F.x1) / 2, 0, z, PI, (q) => painted(q, F.x1 - 28.4, 'sun', { dado: 0 }));
      // rafters of wood stick out over the counters
      for (const [x0, x1] of ROWS[s]) {
        for (let x = x0 + 0.5; x < x1; x += 1.1) out.box([x, 3.75, z - s * 0.45], [0.16, 0.2, 0.9], W(C.timber, { pitch: s * 0.22 })); // prettier-ignore
        out.box([(x0 + x1) / 2, 3.72, z - s * 0.86], [x1 - x0, 0.2, 0.16], W(C.timber2));
      }
      for (let i = 0; i < 7; i++) { const x = min(F.x1 - 0.12, F.x0 + 0.4 + i * 4.4 + (s > 0 && i === 1 ? 2.35 : 0)); out.box([x, (b + roofAt(x)) / 2, z - s * 0.06], [0.2, roofAt(x) - b - 0.03, 0.14], W(C.timber2)); } // prettier-ignore
    }
    murals(out, b + 0.02);
    const cols = Array.from({ length: 8 }, (_, i) => [6.4 + i * 3.12, 8.6 + i * 3.12]),
      strips = [[-29.4, -25.2], [-24.6, -22], [-21.4, -17.2]]; // prettier-ignore
    ceiling(out, [F.x0, F.z0, F.x1, F.z1], roofAt, cols.flatMap(([p, q]) => strips.map(([u, v]) => [p, u, q, v, 0.25])), '#dcd6ea', { inner: '#c9c3e0', bars: [1, 3] }); // prettier-ignore
    // the wall of windows, and in the middle of it the doors
    const X = F.x1,
      K = 0.5,
      m = (F.z0 + F.z1) / 2,
      D = 2.3,
      t = 2.7;
    for (const [p, q] of [
      [F.z0, m - D],
      [m + D, F.z1],
    ]) {
      up(out, [X, p], [X, q], 0, K, eye, C.timber2, { hard: 0 });
      beam(out, [X - 0.3, K - 0.04, p], [X, K + 0.04, q], C.timber, { skip: 'XzZ' });
      out.hardBox([X - 0.15, (K + 0.04) / 2, (p + q) / 2], [0.3, K + 0.04, q - p], { s: 'wood' });
      for (let i = 0, n = 3; i <= n; i++) out.box([X - 0.03, (K + F.h1) / 2, p + ((q - p) * i) / n], [0.1, F.h1 - K, i % n ? 0.06 : 0.14], W(C.steel, { skip: 'yY' })); // prettier-ignore
    }
    // a deep seat in the window on both sides of the doors, with cushions as long as a person: from here one sees the mountains
    for (const [p, q, C2] of [[F.z0 + 0.12, m - D - 0.5, ['#e8765a', '#2f8f88']], [m + D + 0.5, F.z1 - 0.12, ['#ffc24a', '#8a5fa6']]]) {
      out.span([X - 1.1, 0.06, p], [X - 0.29, 0.36, q], W(C.timber2)), out.span([X - 1.16, 0.36, p - 0.04], [X - 0.29, 0.42, q + 0.04], W(C.timber));
      out.hardBox([X - 0.72, 0.21, (p + q) / 2], [0.88, 0.42, q - p + 0.08], { s: 'wood' });
      for (const [i, c] of C2.entries()) {
        const l = (q - p - 0.24) / 2,
          a = p + 0.08 + i * (l + 0.08);
        // quilted in long fields. Two pillows lean where one would lie down: one in its colour, one in the other
        pad(out, [X - 0.72, 0.5, a + l / 2], [0.76, 0.17, l], 0.055, c);
        for (let k = 1; k < 4; k++) flat3(out, [X - 1.03, a + (l * k) / 4 - 0.012, X - 0.41, a + (l * k) / 4 + 0.012], 0.589, tone(c, -0.2)); // prettier-ignore
        const e = i ? a + l - 0.2 : a + 0.2, g = i ? -1 : 1; // prettier-ignore
        pillow(out, [X - 0.68, 0.81, e], 0.62, 0.47, 0.24, tone(c, 0.22), g * -0.3);
        pillow(out, [X - 0.84, 0.76, e + g * 0.22], 0.46, 0.37, 0.2, C2[1 - i], g * -0.45);
      }
    }
    out.hardBox([X + 0.2, 4.2, m], [0.4, 8.4, F.z1 - F.z0], { s: 'house' });
    for (const z of [m - 0.77, m + 0.77]) out.box([X - 0.03, (t + F.h1) / 2, z], [0.1, F.h1 - t, 0.06], W(C.steel, { skip: 'yY' })); // prettier-ignore
    for (const h of [2.75, 5.2]) out.box([X - 0.03, h, m], [0.09, 0.1, F.z1 - F.z0], W(C.steel, { skip: 'zZ' }));
    out.in(X - 0.01, 0, m, -PI / 2, (q) => leaves(q, 4, t));
    floorOn(out, rect(X - 1.7, m - 2.2, X - 0.1, m + 2.2), '#7a5a86', 0.022);
    for (let i = 0; i < 7; i++) floorOn(out, rect(X - 1.6 + i * 0.21, m - 2.1, X - 1.51 + i * 0.21, m + 2.1), '#684a76', 0.028); // prettier-ignore
  }
}
/** a low way out of the hall: yellow tiles to the shoulder, beams across, doors of glass at its end. 0, 0, 0 the middle of its mouth, it runs to -d */
export function way(out, [w, , d], o = {}) {
  const a = w / 2,
    y = 3.08,
    eye = [0, 1.6, -d / 2],
    TILE = ['#f7cf72', '#f2c25c', '#fbdc92', '#efb950'],
    r = dice(w * 9 + d);
  for (const s of [-1, 1]) {
    const x = s * a;
    up(out, [x, -d], [x, 0], 0, y, eye, C.plaster);
    for (let j = 0; j < 4; j++) for (let i = 0, n = round(d / 0.62); i < n; i++) { const p = -d + (i * d) / n, q = p + d / n; face(out, [[x - s * 0.007, j * 0.36 + 0.02, p + 0.015], [x - s * 0.007, j * 0.36 + 0.02, q - 0.015], [x - s * 0.007, j * 0.36 + 0.35, q - 0.015], [x - s * 0.007, j * 0.36 + 0.35, p + 0.015]], [0, 1, p], j === 3 ? '#2f7f86' : r.of(TILE)); } // prettier-ignore
    out.span([min(x, x - s * 0.06), 1.46, -d], [max(x, x - s * 0.06), 1.54, 0], W(C.timber2));
    // the mouth in timber
    out.span([min(x, x - s * 0.16), 0, -0.12], [max(x, x - s * 0.16), y - 0.2, 0.1], W(C.timber2));
  }
  out.span([-a, y - 0.2, -0.132], [a, B0, 0.112], W(C.timber));
  face(
    out,
    [
      [-a, y, -d],
      [a, y, -d],
      [a, y, -0.12],
      [-a, y, -0.12],
    ],
    eye,
    '#e9d3c0',
  );
  out.hardBox([0, y + 0.2, -d / 2], [w + 0.6, 0.4, d], { s: 'house' });
  for (let z = -1.1; z > -d + 0.5; z -= 1.25) out.span([-a, y - 0.17, z - 0.08], [a, y, z + 0.08], W(C.timber)), bells(out, 0, y - 0.32, z, 2, 0.16); // prettier-ignore
  // the doors, and glass beside and over them
  const n = max(2, round((w - 0.4) / 1.15) - (round((w - 0.4) / 1.15) % 2)),
    D = (n * 1.15) / 2,
    t = 2.45;
  out.in(0, 0, -d, 0, (q) => {
    leaves(q, n, t);
    for (const s of [-1, 1]) if (a - D > 0.02) face(q, [[s * D, 0, 0], [s * a, 0, 0], [s * a, y, 0], [s * D, y, 0]], [0, 1, 9], '#e8955a'); // prettier-ignore
    face(
      q,
      [
        [-D, t, 0],
        [D, t, 0],
        [D, y, 0],
        [-D, y, 0],
      ],
      [0, 1, 9],
      C.timber,
    );
    q.hardBox([0, y / 2, -0.25], [w, y, 0.5], { s: 'house' });
    floorOn(q, rect(-D + 0.1, 0.15, D - 0.1, 1.35), '#7a5a86', 0.012);
    for (let i = 0; i < 5; i++)
      floorOn(q, rect(-D + 0.18, 0.24 + i * 0.21, D - 0.18, 0.33 + i * 0.21), '#684a76', 0.018);
  });
}
/** steel that spreads like a tree and holds the roof of the food court up */
export function steel(out) {
  const roof = (x) => roofAt(out.f.x + x) - 0.05,
    m = { m: 'wall', s: null, seg: 6, open: 1 };
  out.lathe([0, 0, 0], [[0.42, 0], [0.38, 0.9], [0.44, 0.9, C.stones[4]], [0.44, 1.0, C.stones[4]], [0, 1.0, C.stones[4]]], W(C.stones[1], { seg: 10 })); // prettier-ignore
  out.hard({ t: 'cyl', c: out.P(0, 0.5, 0), r: 0.42, h: 0.5 }, { s: 'stone' });
  out.rod([0, 0.9, 0], [0, 3.5, 0], 0.13, { ...m, c: C.steel, s: 'metal', seg: 8 });
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * 2 * PI,
      l = i % 2 ? 2.5 : 1.7,
      x = cos(a) * l,
      z = sin(a) * l,
      mid = [x * 0.5, 3.45 + (roof(x * 0.5) - 3.45) * 0.62, z * 0.5];
    out.rod([0, 3.4, 0], mid, 0.075, { ...m, c: i % 2 ? C.steel : '#8f9abb' });
    for (const d of [-0.32, 0.32]) out.rod(mid, [cos(a + d) * l, roof(cos(a + d) * l), sin(a + d) * l], 0.05, { ...m, c: i % 2 ? '#bcc6da' : C.steel, seg: 5 }); // prettier-ignore
  }
  out.lathe([0, 3.36, 0], [[0.15, 0], [0.24, 0.06], [0.2, 0.2], [0, 0.22]], W('#8f9abb', { seg: 10 })); // prettier-ignore
}
export { up, ceiling, ring, flat, disc, HUE, pool, holdOn, sign, round };
