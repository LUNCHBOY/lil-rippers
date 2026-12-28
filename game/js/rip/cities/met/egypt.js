// EGYPT: a small sandstone temple by the water, in a hall of glass. Everything carved here is our own: tops, geese, hippos, cats, reeds.
// The room itself (walls, roof, the slanting window, the galleries) is in rooms.js. World coordinates. Pure, runs in node.
import { tone, rect, flat, disc, floorOn, dice, lit, HUE, mix, pool } from '../kit/draw.js';
import { pot, crate, easel } from '../kit/things.js';
import { C } from './look.js';
import { U, SLAB, NILE, STEP, ROOMS } from './plan.js';
import { onWall, hold } from './shell.js';
import { chequer, under } from './light.js';
import { W, loft, mot, round, MOT } from './clay.js';
import { plinth, label, bench, rope, cased, niche, slabs, bag } from './stuff.js';
const { PI, sin, cos, min, max, floor, sqrt, abs } = Math,
  SAND = '#ecbd84',
  SAND2 = '#c98e62',
  DARK = '#5f4c70', // granite, nearly violet: the dark in this bright hall
  ROSE = '#c9826f',
  TEAL = '#1f5f6b',
  GOLD = '#f2b84a',
  BLUE = '#2f8fd0',
  PAINT = ['#d8563f', '#f6dca0', '#2f6f88'];
/** a block of masonry: some of its stones lighter, some darker, thin joints. sides: which faces show them */
export function masonry(out, a, b, c, o = {}) {
  out.span(a, b, W(c, { s: o.s === undefined ? 'stone' : o.s, cap: o.cap || tone(c, 0.2), skip: o.skip || 'y' }));
  const r = dice(a[0] * 3 + a[2] * 7 + b[1]),
    H = o.row || 0.62;
  for (const k of o.sides || 'xXzZ') {
    if ((o.skip || 'y').includes(k)) continue;
    const along = k === 'x' || k === 'X' ? 2 : 0,
      at = k === 'x' ? a[0] : k === 'X' ? b[0] : k === 'z' ? a[2] : b[2],
      L = b[along] - a[along],
      n = max(1, Math.round((b[1] - a[1]) / H)),
      h = (b[1] - a[1]) / n,
      turn = { Z: 0, X: PI / 2, z: PI, x: -PI / 2 }[k],
      mid = [(a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2];
    if (along) mid[0] = at;
    else mid[2] = at;
    out.in(...mid, turn, (q) => {
      for (let j = 0; j < n; j++) {
        const y = a[1] + j * h;
        if (j) flat(q, rect(-L / 2, y - 0.012, L / 2, y + 0.012), 0.0035, tone(c, -0.2));
        for (let x = -L / 2 - (j % 2 ? 0.55 : 0); x < L / 2 - 0.05; ) {
          const w = 0.85 + r() * 0.6, p = max(-L / 2, x), e = min(L / 2, x + w), t = r(); // prettier-ignore
          if (t < 0.24) flat(q, rect(p, y + 0.012, e, y + h - 0.012), 0.0015, tone(c, t < 0.12 ? 0.16 : -0.09));
          if (e < L / 2 - 0.05) flat(q, rect(e - 0.01, y, e + 0.01, y + h), 0.0035, tone(c, -0.2));
          x += w;
        }
      }
    });
  }
}
/** the hollow moulding every building of this kind wears on its head: a rectangle of w by d around x, z, from y up. Gives its top */
const crown = (out, x, z, w, d, y, c, k = 1) => {
  const at = (t, e) => [y + t * k, w + e * k, d + e * k, x, z, 0.001];
  loft(out, [at(0, 0.02), at(0.03, 0.12), at(0.12, 0.12), at(0.15, 0.02)], tone(c, -0.1), { top: 0 });
  loft(out, [at(0.15, 0.02), at(0.3, 0.06), at(0.45, 0.2), at(0.55, 0.42)], tone(c, 0.08), { top: 0 });
  loft(out, [at(0.55, 0.46), at(0.68, 0.46)], tone(c, -0.05), { top: 0 });
  // reeds, painted once, on all four sides
  for (const [L, D, a] of [[w, d / 2, 0], [d, w / 2, PI / 2], [w, d / 2, PI], [d, w / 2, -PI / 2]]) out.in(x, y, z, a, (q) => { for (let i = 0, n = Math.round(L / 0.34); i < n; i++) { const u = -L / 2 + ((i + 0.5) * L) / n, c2 = PAINT[i % 3]; q.poly([[u - 0.045, 0.2 * k, D + 0.034 * k], [u + 0.045, 0.2 * k, D + 0.034 * k], [u + 0.06, 0.52 * k, D + 0.2 * k], [u - 0.06, 0.52 * k, D + 0.2 * k]], { m: 'mark', c: mix(c, c2, 0.55), s: null }); } }); // prettier-ignore
  return y + 0.68 * k;
};
/** a column like a bunch of reeds with an open flower on it */
const reedColumn = (out, x, y, z, r, h, c) => {
  out.lathe([x, y, z], [[r * 1.5, 0], [r * 1.5, 0.14], [r * 0.95, 0.15], [r * 1.05, 0.5], [r, h * 0.62], [r * 0.94, h - 1.12]], { m: 'wall', c, s: 'stone', seg: 14 }); // prettier-ignore
  for (const [t, k] of [[1.12, PAINT[2]], [1.0, PAINT[1]], [0.88, PAINT[0]]]) out.lathe([x, y + h - t, z], [[r * 1.02, 0], [r * 1.02, 0.1]], W(mix(c, k, 0.6), { seg: 14 })); // prettier-ignore
  out.lathe([x, y + h - 0.78, z], [[r * 0.96, 0], [r * 1.2, 0.2], [r * 1.75, 0.46], [r * 1.95, 0.56], [r * 1.8, 0.6], [r * 1.1, 0.6]], W(tone(c, 0.1), { seg: 16 })); // prettier-ignore
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI, p = (t, k, q) => [x + sin(a + t) * k * r, y + h - 0.78 + q, z + cos(a + t) * k * r]; out.poly([p(0, 1.0, 0.02), p(0.17, 1.27, 0.22), p(0.12, 1.83, 0.46), p(0, 1.99, 0.55), p(-0.12, 1.83, 0.46), p(-0.17, 1.27, 0.22)], { m: 'mark', c: mix(c, i % 2 ? PAINT[2] : '#6f9f6a', 0.55), s: null }); } // prettier-ignore
  out.span([x - r * 1.2, y + h - 0.18, z - r * 1.2], [x + r * 1.2, y + h, z + r * 1.2], W(c, { skip: 'yY' }));
};
/** a friendly giant who sits. k: metres from the sole to the crown */
export function giant(out, x, y, z, yaw, k, c) {
  const d = tone(c, -0.16), l = tone(c, 0.14); // prettier-ignore
  out.in(x, y, z, yaw, (o) => {
    const B = (a, b, col, q) => o.span(a.map((v) => v * k), b.map((v) => v * k), W(col, { skip: 'y', ...q })), // prettier-ignore
      Lo = (R, col, q) => loft(o, R.map(([a, w, e, u, v, b, cc]) => [a * k, w * k, e * k, (u || 0) * k, (v || 0) * k, b ?? 0.22, cc]), col, q); // prettier-ignore
    B([-0.2, 0, -0.27], [0.2, 0.05, 0.36], d), B([-0.18, 0.05, -0.24], [0.18, 0.34, 0.1], c), B([-0.18, 0.34, -0.24], [0.18, 0.46, -0.17], c); // prettier-ignore
    mot(o, 'lotus', 0, 0.07 * k, 0.001, 0, [d]);
    for (const s of [-1, 1]) {
      Lo([[0.05, 0.1, 0.2, s * 0.085, 0.26], [0.085, 0.1, 0.17, s * 0.085, 0.24], [0.12, 0.085, 0.1, s * 0.085, 0.2], [0.26, 0.1, 0.12, s * 0.085, 0.19], [0.345, 0.11, 0.13, s * 0.085, 0.19]], c); // prettier-ignore
      Lo([[-0.1, 0.13, 0.1, s * 0.085, 0.385], [0.24, 0.115, 0.1, s * 0.085, 0.375]], l, { axis: 'z', foot: 1 });
      // the arms, the hands flat on the knees
      Lo([[0.44, 0.075, 0.085, s * 0.185, -0.06], [0.58, 0.08, 0.1, s * 0.195, -0.07], [0.66, 0.085, 0.11, s * 0.18, -0.08]], c); // prettier-ignore
      Lo([[-0.09, 0.07, 0.06, s * 0.17, 0.45], [0.1, 0.055, 0.045, s * 0.12, 0.445], [0.2, 0.065, 0.025, s * 0.095, 0.437]], c, { axis: 'z', foot: 1 }); // prettier-ignore
    }
    Lo([[0.36, 0.27, 0.19, 0, -0.08], [0.46, 0.22, 0.15, 0, -0.08], [0.58, 0.28, 0.17, 0, -0.08], [0.67, 0.33, 0.16, 0, -0.08], [0.7, 0.15, 0.11, 0, -0.08], [0.74, 0.1, 0.1, 0, -0.07]], c); // prettier-ignore
    // a broad collar, and the striped cloth over the hair with its two ends on the chest
    Lo([[0.625, 0.3, 0.18, 0, -0.078], [0.69, 0.21, 0.15, 0, -0.078]], GOLD, { top: 0 });
    Lo([[0.7, 0.3, 0.12, 0, -0.1, 0.2, d], [0.76, 0.29, 0.14, 0, -0.09, 0.25, l], [0.82, 0.25, 0.16, 0, -0.085, 0.3, d], [0.88, 0.21, 0.18, 0, -0.08, 0.32, l], [0.94, 0.17, 0.17, 0, -0.08, 0.32], [0.97, 0.1, 0.1, 0, -0.08]], d); // prettier-ignore
    for (const s of [-1, 1]) Lo([[0.6, 0.05, 0.03, s * 0.085, 0.012], [0.72, 0.06, 0.05, s * 0.1, -0.01]], l);
    // the face: calm, eyes closed in the sun, a small smile
    Lo([[0.755, 0.07, 0.07, 0, 0.0], [0.785, 0.115, 0.1, 0, -0.005], [0.85, 0.135, 0.11, 0, -0.005], [0.905, 0.125, 0.1, 0, -0.01]], l); // prettier-ignore
    const F = 0.053 * k,
      line = (P, t, e = 0) => P.slice(1).forEach(([u, v], i) => { const [a, b] = P[i], n = Math.hypot(u - a, v - b) || 1, p = ((v - b) / n) * t, q = ((u - a) / n) * t; flat(o, [[(a + p) * k, (b - q) * k], [(u + p) * k, (v - q) * k], [(u - p) * k, (v + q) * k], [(a - p) * k, (b + q) * k]], F + 0.004 + e, tone(c, -0.55)); }); // prettier-ignore
    for (const s of [-1, 1]) line([[s * 0.018, 0.853], [s * 0.032, 0.847], [s * 0.048, 0.855]].sort((a, b) => a[0] - b[0]), 0.0022), line([[s * 0.016, 0.874], [s * 0.034, 0.881], [s * 0.052, 0.874]].sort((a, b) => a[0] - b[0]), 0.0022); // prettier-ignore
    line([[-0.024, 0.806], [-0.012, 0.8], [0.012, 0.8], [0.024, 0.806]], 0.0024);
    Lo([[0.818, 0.028, 0.03, 0, 0.056], [0.858, 0.014, 0.012, 0, 0.052]], l);
    o.hardBox([0, 0.24 * k, 0.04 * k], [0.4 * k, 0.48 * k, 0.64 * k], { s: 'stone' });
    o.hardBox([0, 0.72 * k, -0.08 * k], [0.38 * k, 0.48 * k, 0.2 * k], { s: 'stone' });
  });
}
/** a lion that lies on its plinth and minds nobody. l: how long */
function lion(out, x, y, z, yaw, l, c) {
  out.in(x, y, z, yaw, (o) => {
    const k = l / 2,
      Lo = (R, col, q) => loft(o, R.map(([a, w, e, u, v, b]) => [a * k, w * k, e * k, (u || 0) * k, (v || 0) * k, b ?? 0.3]), col, q), // prettier-ignore
      d = tone(c, -0.18), e = tone(c, 0.12); // prettier-ignore
    Lo([[-0.95, 0.3, 0.3, 0, 0.24], [-0.8, 0.56, 0.52, 0, 0.29], [-0.45, 0.56, 0.54, 0, 0.29], [0.1, 0.46, 0.5, 0, 0.3], [0.45, 0.5, 0.62, 0, 0.38], [0.6, 0.4, 0.5, 0, 0.44]], c, { axis: 'z', foot: 1 }); // prettier-ignore
    for (const s of [-1, 1]) {
      Lo([[-0.8, 0.16, 0.3, s * 0.27, 0.18], [-0.45, 0.2, 0.42, s * 0.29, 0.22], [-0.2, 0.14, 0.2, s * 0.28, 0.1]], e, { axis: 'z', foot: 1 }); // prettier-ignore
      Lo([[-0.35, 0.13, 0.12, s * 0.3, 0.06], [0, 0.14, 0.12, s * 0.3, 0.06]], c, { axis: 'z', foot: 1 });
      Lo([[0.35, 0.15, 0.24, s * 0.19, 0.14], [0.6, 0.14, 0.15, s * 0.18, 0.075], [0.98, 0.17, 0.13, s * 0.18, 0.065]], e, { axis: 'z', foot: 1 }); // prettier-ignore
    }
    // mane, face, ears
    Lo([[0.3, 0.5, 0.5, 0, 0.66], [0.42, 0.62, 0.64, 0, 0.72], [0.6, 0.6, 0.6, 0, 0.74], [0.7, 0.44, 0.44, 0, 0.74]], d, { axis: 'z', foot: 1 }); // prettier-ignore
    Lo([[0.6, 0.36, 0.38, 0, 0.77], [0.8, 0.34, 0.34, 0, 0.76], [0.88, 0.25, 0.24, 0, 0.72], [0.99, 0.2, 0.16, 0, 0.69]], c, { axis: 'z' }); // prettier-ignore
    for (const s of [-1, 1]) Lo([[0.95, 0.12, 0.06, s * 0.2, 0.6], [1.06, 0.07, 0.03, s * 0.21, 0.6]], c), flat(o, disc(s * 0.1 * k, 0.82 * k, 0.026 * k, 8), 0.876 * k, HUE.navy); // prettier-ignore
    flat(o, [[-0.05 * k, 0.755 * k], [0, 0.715 * k], [0.05 * k, 0.755 * k]], 0.996 * k, HUE.navy);
    flat(o, rect(-0.07 * k, 0.66 * k, 0.07 * k, 0.672 * k), 0.996 * k, HUE.navy);
    o.hardBox([0, 0.33 * k, 0], [0.7 * k, 0.66 * k, 1.96 * k], { s: 'stone' }), o.hardBox([0, 0.8 * k, 0.6 * k], [0.56 * k, 0.5 * k, 0.5 * k], { s: 'stone' }); // prettier-ignore
  });
}
/** a cat of bronze that sits, a ring of gold in its ear */
export function catStatue(out, x, y, z, yaw, h, c = '#4b4a78') {
  out.in(x, y, z, yaw, (o) => {
    const Lo = (R, col, q) => loft(o, R.map(([a, w, e, u, v]) => [a * h, w * h, e * h, (u || 0) * h, (v || 0) * h]), col, { n: 10, ...q }); // prettier-ignore
    Lo([[0, 0.32, 0.46, 0, -0.04], [0.16, 0.34, 0.46, 0, -0.05], [0.4, 0.27, 0.32, 0, 0], [0.6, 0.19, 0.2, 0, 0.05], [0.68, 0.15, 0.16, 0, 0.06]], c); // prettier-ignore
    Lo([[0.66, 0.15, 0.17, 0, 0.08], [0.74, 0.25, 0.25, 0, 0.09], [0.84, 0.24, 0.22, 0, 0.08], [0.9, 0.13, 0.13, 0, 0.07]], tone(c, 0.12)); // prettier-ignore
    for (const s of [-1, 1]) {
      Lo([[0.84, 0.09, 0.05, s * 0.075, 0.06], [1.0, 0.01, 0.01, s * 0.095, 0.05]], c);
      Lo([[0, 0.09, 0.13, s * 0.07, 0.17], [0.06, 0.07, 0.08, s * 0.07, 0.15], [0.42, 0.07, 0.08, s * 0.065, 0.1]], tone(c, 0.12)); // prettier-ignore
      flat(o, disc(s * 0.055 * h, 0.79 * h, 0.02 * h, 8, 0.026 * h), 0.205 * h, GOLD);
    }
    Lo([[0.58, 0.215, 0.23, 0, 0.045], [0.63, 0.19, 0.2, 0, 0.055]], GOLD, { top: 0 });
    flat(o, [[-0.016 * h, 0.756 * h], [0, 0.738 * h], [0.016 * h, 0.756 * h]], 0.214 * h, '#e8a0a0');
  });
}
/** the darling of the house: small, blue, reeds and flowers painted on it. It looks to +x of its space. l: how long */
export function hippo(out, x, y, z, yaw, l, o = {}) {
  const c = o.c || '#2f9fd6', ink = '#173f7a', m = o.m || 'glow'; // prettier-ignore
  out.in(x, y, z, yaw, (q) => {
    const k = l, Lo = (R, col, a) => loft(q, R.map(([t, w, d, u, v]) => [t * k, w * k, d * k, (u || 0) * k, (v || 0) * k]), col, { n: 12, m, ...a }); // prettier-ignore
    // two values are enough when a lamp shines on it: the belly darker
    Lo([[-0.5, 0.1, 0.14, 0, 0.3], [-0.44, 0.26, 0.3, 0, 0.3], [-0.25, 0.37, 0.4, 0, 0.3], [0, 0.39, 0.41, 0, 0.3], [0.18, 0.31, 0.35, 0, 0.31], [0.28, 0.24, 0.29, 0, 0.34], [0.38, 0.24, 0.26, 0, 0.34], [0.5, 0.25, 0.2, 0, 0.3], [0.58, 0.18, 0.13, 0, 0.29]], c, { axis: 'z', foot: 1 }); // prettier-ignore
    for (const s of [-1, 1]) {
      for (const t of [-0.3, 0.12]) Lo([[0, 0.13, 0.14, s * 0.12, t], [0.03, 0.12, 0.13, s * 0.12, t], [0.18, 0.13, 0.15, s * 0.115, t]], tone(c, -0.22)); // prettier-ignore
      Lo([[0.455, 0.05, 0.035, s * 0.075, 0.28], [0.51, 0.04, 0.025, s * 0.082, 0.275]], tone(c, -0.12));
      // eye, nostril
      q.ball([s * 0.105 * k, 0.4 * k, 0.37 * k], 0.02 * k, { m, c: ink, s: null, seg: 8, rings: 6 });
      q.ball([s * 0.05 * k, 0.35 * k, 0.555 * k], 0.011 * k, { m, c: ink, s: null, seg: 6, rings: 4 });
      // a flower on its side, a reed on its shoulder
      q.in(s * 0.197 * k, 0, -0.1 * k, (s * PI) / 2, (e) => (mot(e, 'lotus', 0, 0.2 * k, 0.26 * k, 0, [ink, ink, ink], { m }), mot(e, 'papyrus', s * -0.17 * k, 0.24 * k, 0.17 * k, -0.02 * k, [ink, ink, ink], { m }))); // prettier-ignore
    }
    q.poly([[-0.07 * k, 0.275 * k, 0.592 * k], [0.07 * k, 0.275 * k, 0.592 * k], [0.05 * k, 0.262 * k, 0.592 * k], [-0.05 * k, 0.262 * k, 0.592 * k]], { m, c: ink, s: null, two: 1 }); // prettier-ignore
  });
}
/** the platform, the gate, the temple with its open front */
export function temple(out) {
  const { base: b, gate: g, temple: t } = NILE,
    y = b.y,
    P = '#c9b2ba', // the platform: pale granite
    D = tone(SAND, -0.13);
  masonry(out, [b.x0, 0, b.z0], [b.x1, y, b.z1], P, { row: 0.48, cap: '#e6d3c6' });
  slabs(out, [b.x0 + 0.1, b.z0 + 0.1, b.x1 - 0.1, b.z1 - 0.1], 1.6, '#e6d3c6', { y });
  for (let i = 0; i < 4; i++) out.span([b.x0 - 0.3 * (4 - i), (y / 5) * i, -3.2], [b.x0, (y / 5) * (i + 1), 3.2], W(i % 2 ? P : tone(P, 0.1), { cap: tone('#e6d3c6', i % 2 ? 0.1 : 0.3), s: 'stone', skip: 'yX' })); // prettier-ignore
  // the gate: two posts full of pictures, a beam, the sun with its wings
  for (const s of [-1, 1]) {
    const [z0, z1] = s < 0 ? [-g.z - g.w, -g.z] : [g.z, g.z + g.w];
    masonry(out, [g.x0, y, z0], [g.x1, y + g.h - 0.68, z1], SAND);
    for (const [x, a] of [[g.x0, -PI / 2], [g.x1, PI / 2]]) out.in(x, y, (z0 + z1) / 2, a, (q) => [['spinner', 0.12], ['goose', 1.16], ['hippo', 1.95], ['cat', 2.75]].forEach(([n, h], i) => (flat(q, rect(-0.52, h - 0.06, 0.52, h - 0.03), 0.004, tone(D, -0.12)), mot(q, n, i === 2 ? -0.06 : 0, h, i === 0 ? 0.94 : 0.62, 0.005, [tone(SAND, -0.3), tone(SAND, -0.12), tone(SAND, -0.45)], { flip: s * (a > 0 ? 1 : -1) > 0 })))); // prettier-ignore
    out.in((g.x0 + g.x1) / 2, y, s < 0 ? z0 : z1, s < 0 ? PI : 0, (q) => ['papyrus', 'lotus', 'papyrus'].forEach((n, i) => mot(q, n, (i - 1) * 0.46, 0.1, 1.5, 0.004, [tone(SAND, -0.24), tone(SAND, -0.24), tone(SAND, -0.4)]))); // prettier-ignore
  }
  const lx = (g.x0 + g.x1) / 2, ly = y + g.h - 1.25; // prettier-ignore
  masonry(out, [g.x0, ly, -g.z], [g.x1, y + g.h - 0.68, g.z], tone(SAND, 0.06), { skip: 'zZ', row: 0.57 });
  for (const [x, a] of [[g.x0, -PI / 2], [g.x1, PI / 2]]) out.in(x, 0, 0, a, (q) => mot(q, 'sun', 0, ly - 0.1, 0.74, 0.006, ['#d8563f', '#7fae9a', '#f6dca0'])); // prettier-ignore
  crown(out, lx, 0, g.x1 - g.x0, (g.z + g.w) * 2, y + g.h - 0.68, SAND);
  out.span([g.x0 - 0.22, y + g.h - 0.14, -g.z - g.w - 0.22], [g.x1 + 0.22, y + g.h, g.z + g.w + 0.22], W(tone(SAND, -0.05), { cap: tone(SAND, 0.25), s: 'stone', skip: 'xXzZy' })); // prettier-ignore
  out.hardBox([lx, y + g.h - 0.34, 0], [g.x1 - g.x0 + 0.4, 0.68, (g.z + g.w) * 2 + 0.4], { s: 'stone' });
  // the temple
  const h = y + t.h - 0.26,
    q0 = t.x0 + t.room;
  for (const s of [-1, 1]) masonry(out, [t.x0, y, s < 0 ? -t.z : t.z - 0.6], [t.x1, h, s < 0 ? -t.z + 0.6 : t.z], SAND); // prettier-ignore
  masonry(out, [t.x1 - 0.6, y, -t.z + 0.6], [t.x1, h, t.z - 0.6], SAND, { skip: 'yzZ' });
  for (const s of [-1, 1]) {
    masonry(out, [q0, y, s < 0 ? -t.z + 0.6 : 0.75], [q0 + 0.5, h, s < 0 ? -0.75 : t.z - 0.6], SAND, { skip: 'yzZ' });
    // the low walls between the columns in front, with a row of small tops along them
    out.span([t.x0 + 0.1, y, s < 0 ? -t.z + 0.6 : 1.35], [t.x0 + 0.42, y + 1.1, s < 0 ? -1.35 : t.z - 0.6], W(SAND, { cap: tone(SAND, 0.2), s: 'stone', skip: 'y' })); // prettier-ignore
    out.in(t.x0 + 0.1, y, s * 2.03, -PI / 2, (q) => { for (let i = 0; i < 4; i++) mot(q, 'top', -0.48 + i * 0.32, 0.42, 0.34, 0.004, [tone(SAND, -0.3), tone(SAND, -0.12), tone(SAND, -0.4)]); flat(q, rect(-0.67, 0.86, 0.67, 0.9), 0.004, D), flat(q, rect(-0.67, 0.3, 0.67, 0.34), 0.004, D); }); // prettier-ignore
    reedColumn(out, t.x0 + 0.42, y, s * 1.12, 0.3, t.h - 0.26, SAND);
    // the long sides: reeds along the foot, and above them everybody goes to the party
    out.in((t.x0 + t.x1) / 2, y, s * t.z, s < 0 ? PI : 0, (q) => {
      const K = [tone(SAND, -0.26), tone(SAND, -0.1), tone(SAND, -0.42)], L = t.x1 - t.x0; // prettier-ignore
      for (let i = 0; i < 14; i++) mot(q, i % 2 ? 'papyrus' : 'lotus', -L / 2 + 0.3 + (i * (L - 0.6)) / 13, 0.06, i % 2 ? 0.7 : 0.56, 0.004, K); // prettier-ignore
      flat(q, rect(-L / 2 + 0.1, 0.86, L / 2 - 0.1, 0.9), 0.004, D), flat(q, rect(-L / 2 + 0.1, 2.36, L / 2 - 0.1, 2.4), 0.004, D); // prettier-ignore
      ['spinner', 'top', 'hippo', 'spinner', 'goose', 'cat', 'spinner'].forEach((n, i) => mot(q, n, -L / 2 + 0.62 + i * 0.96, n === 'top' ? 0.98 : 0.92, { spinner: 1.36, top: 0.62, hippo: 0.6, goose: 0.86, cat: 0.98 }[n], 0.004, K, { flip: s < 0 })); // prettier-ignore
      for (let i = 0; i < 17; i++) mot(q, 'star', -L / 2 + 0.35 + (i * (L - 0.7)) / 16, 2.52, 0.24, 0.004, [i % 2 ? K[0] : mix(SAND, GOLD, 0.6)]); // prettier-ignore
    });
  }
  masonry(out, [q0, y + 2.5, -0.75], [q0 + 0.5, h, 0.75], SAND, { skip: 'zZ' });
  // inside: dim, and in the light of one small lamp the first Lil Ripper of all, of clay
  out.span([q0 + 0.5, h - 0.02, -t.z + 0.6], [t.x1 - 0.6, h, t.z - 0.6], W('#7a4f52', { skip: 'xXzZY' }));
  out.span([t.x0, h - 0.02, -t.z + 0.6], [q0, h, t.z - 0.6], W(tone(SAND, -0.3), { skip: 'xXzZY' }));
  out.in(t.x1 - 0.6, y, 0, -PI / 2, (q) => niche(q, 0, 0.9, 1.1, 0.95, 0.4, '#e08a4a', (e, f, d) => { e.lathe([0, f, d], [[0.02, 0], [0.05, 0.09], [0.24, 0.24], [0.27, 0.31], [0.2, 0.36], [0.05, 0.38], [0.035, 0.56], [0, 0.57]], { m: 'glow', c: '#b5563c', s: null, seg: 14 }); e.lathe([0, f + 0.29, d], [[0.272, 0], [0.272, 0.03]], { m: 'glow', c: '#ffe1a8', s: null, seg: 14 }); }, { frame: SAND2 })); // prettier-ignore
  crown(out, (t.x0 + t.x1) / 2, 0, t.x1 - t.x0, t.z * 2, h, SAND);
  out.span([t.x0 - 0.23, h + 0.54, -t.z - 0.23], [t.x1 + 0.23, h + 0.68, t.z + 0.23], W(tone(SAND, -0.05), { cap: tone(SAND, 0.2), s: null, skip: 'xXzZy' })); // prettier-ignore
  slabs(out, [t.x0 - 0.1, -t.z - 0.1, t.x1 + 0.1, t.z + 0.1], 1.2, tone(SAND, 0.2), { y: h + 0.68 });
  out.hardBox([(t.x0 + t.x1) / 2, h + 0.34, 0], [t.x1 - t.x0 + 0.44, 0.68, t.z * 2 + 0.44], { s: 'stone' });
}
/** the two pools: reeds, flowers and round leaves on them, light that lies on the water */
export function water(out) {
  const p = NILE.pool,
    r = dice(11);
  for (const s of [-1, 1]) {
    const [z0, z1] = s < 0 ? [p.z0, -NILE.way] : [NILE.way, p.z1];
    // a rim of pale stone
    for (const q of [[p.x0 - 0.34, z0 - 0.34, p.x1 + 0.34, z0], [p.x0 - 0.34, z1, p.x1 + 0.34, z1 + 0.34], [p.x0 - 0.34, z0, p.x0, z1], [p.x1, z0, p.x1 + 0.34, z1]]) floorOn(out, rect(...q), '#f0e4d0', 0.008); // prettier-ignore
    for (let i = 0; i < 9; i++) { const x = p.x0 + 0.5 + r() * (p.x1 - p.x0 - 1.2), z = z0 + 0.4 + (i / 9) * (z1 - z0 - 0.8), w = 0.3 + r() * 0.5; floorOn(out, [[x, z], [x + w * 0.5, z - 0.03], [x + w, z], [x + w * 0.5, z + 0.03]], i % 3 ? '#4f9fb0' : '#bfe6e2', -0.166 + 0.002 * (i % 2)); } // prettier-ignore
    for (const [u, v, n] of [[0.6, 0.86, 5], [3.1, 0.12, 4], [0.8, 0.4, 3]]) {
      const x = p.x0 + u, z = z0 + (z1 - z0) * v; // prettier-ignore
      for (let i = 0; i < n; i++) {
        const a = i * 2.4, R = 0.24 + i * 0.13, k = 0.17 + r() * 0.13, px = x + cos(a) * R, pz = z + sin(a) * R; // prettier-ignore
        floorOn(out, [[px, pz], ...Array.from({ length: 11 }, (_, j) => { const t = a + 0.25 + (j / 10) * 5.8; return [px + cos(t) * k, pz + sin(t) * k]; })], i % 2 ? '#5fae7a' : '#3f8f6f', -0.158 + i * 0.002); // prettier-ignore
      }
      for (const [dx, dz, c] of [[0.05, 0.1, '#8fa8ff'], [-0.3, 0.28, '#c8b0ff']])
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * 2 * PI, q = i % 2 ? 0.17 : 0.12, h = i % 2 ? 0.1 : 0.2, P = (t, e, y) => [x + dx + cos(a + t) * e, y - 0.15, z + dz + sin(a + t) * e]; // prettier-ignore
          out.poly([P(0, 0.02, 0), P(0.3, q * 0.6, h * 0.55), P(0, q, h), P(-0.3, q * 0.6, h * 0.55)], { m: 'thin', c: i % 2 ? c : tone(c, 0.3), s: null, two: 1 }); // prettier-ignore
        }
    }
    // reeds in the corners by the temple
    for (const v of [0.05, 0.93]) reeds(out, p.x1 - 0.4, -0.17, z0 + (z1 - z0) * v, 6, r);
  }
}
/** a clump of reeds with their round green heads */
export function reeds(out, x, y, z, n, r = dice(x + z)) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, R = 0.08 + (i % 3) * 0.09, h = 1.0 + r() * 0.8, p = [x + cos(a) * R, z + sin(a) * R], t = [p[0] + cos(a) * 0.2 * h, p[1] + sin(a) * 0.2 * h]; // prettier-ignore
    out.rod([p[0], y, p[1]], [t[0], y + h, t[1]], 0.016, { m: 'wall', c: '#4f8f5a', s: null, seg: 5, open: 1 });
    for (let j = 0; j < 9; j++) { const b = (j / 9) * 2 * PI + i, q = 0.26 + r() * 0.06; out.poly([[t[0], y + h - 0.02, t[1]], [t[0] + cos(b - 0.2) * q * 0.7, y + h + 0.12, t[1] + sin(b - 0.2) * q * 0.7], [t[0] + cos(b) * q, y + h + 0.1, t[1] + sin(b) * q], [t[0] + cos(b + 0.2) * q * 0.7, y + h + 0.12, t[1] + sin(b + 0.2) * q * 0.7]], { m: 'thin', c: j % 2 ? '#7fbf6a' : '#a4cf72', s: null, two: 1 }); } // prettier-ignore
  }
}
/** a boat of the river, as they once had them, on four cables over the water. One can walk its deck */
export function boat(out) {
  const { x0, x1, y, w } = NILE.boat,
    m = (x0 + x1) / 2,
    L = (x1 - x0) / 2 + 0.55,
    N = 14,
    at = (i) => {
      const t = -1 + (2 * i) / N, e = abs(t); // prettier-ignore
      return { x: m + t * L, w: (w + 0.12) * sqrt(max(0.0001, 1 - e ** 3.2)), top: y + 0.07 + 0.34 * max(0, e - 0.8) * 5 * 0.35 + (t < 0 ? 0 : 0), low: y - 0.72 + 0.74 * e ** 3 }; // prettier-ignore
    },
    WOOD = '#b0653c';
  for (let i = 0; i < N; i++) {
    const [a, b] = [at(i), at(i + 1)];
    for (const s of [-1, 1]) {
      const row = (p, k) => [p.x, p.low + (p.top - p.low) * k, s * p.w * [0.12, 0.62, 0.9, 1, 1.04][Math.round(k * 4)]];
      for (let k = 0; k < 4; k++) { const q = [row(a, k / 4), row(b, k / 4), row(b, (k + 1) / 4), row(a, (k + 1) / 4)]; out.poly(s > 0 ? q : q.reverse(), W([tone(WOOD, -0.25), WOOD, tone(WOOD, 0.12), '#2f7f88'][k])); } // prettier-ignore
      // the rim one sees from the deck
      const r = [[a.x, a.top, s * a.w * 1.04], [b.x, b.top, s * b.w * 1.04], [b.x, b.top, s * b.w * 0.9], [a.x, a.top, s * a.w * 0.9]]; // prettier-ignore
      out.poly(s > 0 ? r : r.reverse(), W(GOLD));
      const inn = [[a.x, y - 0.02, s * a.w * 0.9], [b.x, y - 0.02, s * b.w * 0.9], [b.x, b.top, s * b.w * 0.9], [a.x, a.top, s * a.w * 0.9]]; // prettier-ignore
      out.poly(s < 0 ? inn : inn.reverse(), W(tone(WOOD, -0.2)));
    }
    out.poly([[a.x, a.low, a.w * 0.12], [a.x, a.low, -a.w * 0.12], [b.x, b.low, -b.w * 0.12], [b.x, b.low, b.w * 0.12]], W(tone(WOOD, -0.35))); // prettier-ignore
    out.poly([[a.x, y, a.w * 0.92], [b.x, y, b.w * 0.92], [b.x, y, -b.w * 0.92], [a.x, y, -a.w * 0.92]], { m: 'ground', c: i % 2 ? '#d99a5e' : '#cc8a50', s: null }); // prettier-ignore
  }
  out.hardBox([m, y - 0.3, 0], [x1 - x0, 0.6, w * 1.8], { s: 'deck' });
  out.hardBox([m, y - 0.2, 0], [x1 - x0 + 0.7, 0.4, w * 0.9], { s: 'deck' });
  // an eye on each side, so that it finds its way
  for (const s of [-1, 1]) out.in(x0 + 0.9, 0, s * w * 1.0, s > 0 ? 0 : PI, (q) => mot(q, 'eye', 0, y - 0.36, 0.36, 0.035, [HUE.navy, '#fff6e2', HUE.navy])); // prettier-ignore
  for (const s of [-1, 1]) for (const x of [x0 + 0.8, x1 - 0.8]) out.rod([x, y + 0.05, s * w * 0.98], [x, 9.4, s * w * 1.3], 0.012, { m: 'thin', c: C.iron, s: null, seg: 4 }); // prettier-ignore
  // two oars along the outside
  for (const s of [-1, 1]) out.rod([m - 1.7, y - 0.3, s * (w + 0.2)], [m + 1.9, y + 0.12, s * (w + 0.24)], 0.03, W('#7a4338', { seg: 6 })), out.box([m - 2.1, y - 0.35, s * (w + 0.2)], [0.85, 0.2, 0.03], W('#d8563f', { roll: 0.12 })); // prettier-ignore
}
/** the restorers' scaffold at the temple's side: blue poles, boards one can climb, pots of colour, a cloth against the dust */
export function scaffold(out) {
  const s = NILE.scaffold,
    P = '#4f7fc4',
    mid = (s.x0 + s.x1) / 2,
    pole = (a, b, o) => out.rod(a, b, 0.035, W(P, { seg: 6, open: 1, ...o })),
    boards = (x0, z0, x1, z1, y, solid = 1) => {
      const n = max(2, Math.round((z1 - z0) / 0.32));
      for (let i = 0; i < n; i++) out.span([x0 + ((i * 7) % 3) * 0.04, y - 0.05, z0 + ((z1 - z0) * i) / n + 0.01], [x1 - ((i * 5) % 3) * 0.04, y, z0 + ((z1 - z0) * (i + 1)) / n - 0.01], W(['#c98a52', '#b87643', '#d69a62'][i % 3], { cap: ['#e0a86c', '#d2965a', '#ebb67c'][i % 3] })); // prettier-ignore
      if (solid) out.hardBox([(x0 + x1) / 2, y - 0.06, (z0 + z1) / 2], [x1 - x0, 0.12, z1 - z0], { s: 'deck' });
    };
  for (const x of [s.x0 + 0.06, mid, s.x1 - 0.06])
    for (const z of [-10.7, -8.2, -5.9, -3.75]) {
      const h = x === mid ? U - 0.12 : 6.3;
      pole([x, 0, z], [x, h, z]), out.hardBox([x, h / 2, z], [0.09, h, 0.09], { s: 'metal' });
      out.box([x, 0.03, z], [0.24, 0.06, 0.24], W('#c98a52'));
      for (const y of [2.2, 4.4]) out.box([x, y, z], [0.12, 0.1, 0.12], W('#e8a83a'));
    }
  for (const y of [2.2, 4.4]) for (const x of [s.x0 + 0.06, s.x1 - 0.06]) pole([x, y, s.z0], [x, y, s.z1 + 0.1]);
  for (const z of [-10.7, -5.9]) pole([s.x0, 2.2, z], [s.x1, 2.2, z]);
  for (const x of [s.x0 + 0.06, s.x1 - 0.06]) pole([x, 5.5, s.z0], [x, 5.5, -3.75]), pole([x, 0.3, -10.7], [x, 4.2, -8.2]);
  boards(s.x0, s.z0, s.x1, s.z1 + 0.1, U - 0.005);
  boards(s.x0, -5.9, s.x1 - 1.8, s.z1 + 0.1, 2.66), boards(s.x0 + 1.8, -10.7, s.x1, -8.3, 2.36);
  // on the boards, out of the way: pots, brushes, a lamp, a sponge in a bucket
  const jar = (x, y, z, c, k = 1) => (out.lathe([x, y, z], [[0.09 * k, 0], [0.1 * k, 0.2 * k], [0.085 * k, 0.2 * k, c], [0, 0.17 * k]], W('#e6dfe2', { seg: 10 }))); // prettier-ignore
  for (const [x, z, c] of [[36.0, -9.6, '#d8563f'], [35.75, -9.75, BLUE], [36.05, -9.3, GOLD]]) jar(x, U, z, c);
  jar(33.0, 2.66, -4.1, '#6fae5a'), jar(33.25, 2.66, -4.3, '#d8563f'), jar(35.9, 2.36, -10.3, '#fff1d6', 1.4);
  for (let i = 0; i < 3; i++) out.rod([35.75, U + 0.1, -9.75], [35.68 + i * 0.05, U + 0.42, -9.8 + i * 0.05], 0.008, W('#7a4338', { seg: 4 })); // prettier-ignore
  // the cloth on the north side
  const N = [];
  for (let i = 0; i < 6; i++) N.push([s.x0 + 0.06 + (i * (s.x1 - s.x0 - 0.12)) / 6]);
  for (let i = 0; i < 6; i++) { const [a, b] = [s.x0 + 0.1 + i * 0.575, s.x0 + 0.1 + (i + 1) * 0.575], q = (x, k, y) => [x, y, -10.78 - 0.05 * (k % 2)]; out.poly([q(b, i + 1, 2.5), q(a, i, 2.5), q(a, i, 4.35), q(b, i + 1, 4.35)], W(i % 2 ? '#d8e6ee' : '#bcd0e4', { two: 1 })); } // prettier-ignore
}
/** everything else on the ground floor of the big room */
export function hallThings(out) {
  const r = ROOMS.egypt,
    { gallery: g, base: b } = NILE;
  slabs(out, [r.x0, r.z0, 20.06, r.z1], 1.26, C.nile), slabs(out, [24.74, -14, b.x0 - 1.2, 14], 1.2, C.nile, { skip: (x, z) => abs(z) < 0 }); // prettier-ignore
  slabs(out, [b.x0 - 0.1, b.z1, 44.2, r.z1], 1.5, C.nile), slabs(out, [b.x0 - 0.1, r.z0, 44.2, b.z0], 1.5, C.nile), slabs(out, [b.x1, b.z0, 44.2, b.z1], 1.6, C.nile); // prettier-ignore
  // the shade of the galleries, on the floor and overhead
  const gx = r.x0 + g, y = U - SLAB; // prettier-ignore
  chequer(out, [r.x0 + 0.06, r.z0 + 0.06, gx, r.z1 - 0.06], 1.3, ['#7fa59f', '#8db3a8'], ['#4f7480', '#5c838a'], () => true, [], [], null, 0.009);
  chequer(out, [gx, r.z0 + 0.06, 39, r.z0 + g], 1.3, ['#7fa59f', '#8db3a8'], ['#4f7480', '#5c838a'], () => true, [], [], null, 0.009);
  under(out, [r.x0, r.z0, gx, r.z1], y, '#3f5a66', '#6f8a88'), under(out, [gx + 0.02, r.z0, 39, r.z0 + g], y, '#3f5a66', '#6f8a88');
  roofThings(out);
  slabs(out, [20.1, -1.6, 24.7, 1.6], 1.07, '#f0e4d0'), slabs(out, [20.1, 10.8, 24.7, 14], 1.5, C.nile), slabs(out, [20.1, -14, 24.7, -10.8], 1.5, C.nile); // prettier-ignore
  // the lions by the way, dark
  for (const s of [-1, 1]) {
    const h = plinth(out, 25.3, 0, s * 4.75, 1.3, 0.62, 2.4, '#8a6f8c');
    lion(out, 25.3, h, s * 4.75, s < 0 ? 0 : PI, 2.1, DARK);
    giant(out, 30.4, b.y + plinth(out, 30.4, b.y, s * 5.9, 1.5, 0.5, 1.5, '#8a6f8c') - b.y, s * 5.9 - s * 0.15, -PI / 2, 2.7, s < 0 ? DARK : ROSE); // prettier-ignore
    // a small shrine of rose granite: a cat of gold lives in it, and one climbs up to the gallery over its roof
    const x = r.x0 + g + STEP.out, z = s * 7.4, w = STEP.w / 2, H = STEP.h, D = tone(ROSE, -0.36); // prettier-ignore
    out.span([x - w - 0.06, 0, z - w - 0.06], [x + w + 0.06, 0.24, z + w + 0.06], W(tone(ROSE, -0.2), { cap: ROSE, skip: 'y' }));
    out.span([x - w + 0.05, 0.24, z - w + 0.05], [x + w - 0.05, H - 0.4, z + w - 0.05], W(ROSE, { skip: 'yY' }));
    out.span([x - w, H - 0.4, z - w], [x + w, H - 0.3, z + w], W(GOLD)), out.span([x - w - 0.03, H - 0.3, z - w - 0.03], [x + w + 0.03, H, z + w + 0.03], W(tone(ROSE, 0.1), { cap: tone(ROSE, 0.3) })); // prettier-ignore
    out.hardBox([x, H / 2, z], [w * 2, H, w * 2], { s: 'stone' });
    for (const [a, dx, dz] of [[PI / 2, 1, 0], [0, 0, 1], [PI, 0, -1]])
      out.in(x + dx * w, 0, z + dz * w, a, (q) => {
        // a row of reeds round the roof
        for (let i = 0; i < 11; i++) flat(q, rect(-0.6 + i * 0.112, H - 0.27, -0.52 + i * 0.112, H - 0.03), 0.034, [TEAL, '#f6dca0', BLUE][i % 3]);
        if (dx) {
          niche(q, 0, 0.42, 0.74, 1.22, 0.06, '#e8a04a', (e, f) => (mot(e, 'sun', 0, f + 0.72, 0.36, 0.014, ['#d8563f', '#fff1c0', '#fff1c0']), catStatue(e, 0, f, 0.09, 0, 0.72, '#ffd070')), { frame: D, s: null }); // prettier-ignore
          for (const u of [-1, 1]) ['lotus', 'eye', 'goose', 'top'].forEach((n, i) => mot(q, n, u * 0.51, 0.42 + i * 0.32, n === 'eye' ? 0.14 : 0.24, -0.044, [D, tone(ROSE, 0.25), D])); // prettier-ignore
        } else for (const u of [-0.3, 0.3]) mot(q, 'cat', u, 0.42, 0.92, -0.044, [D, tone(ROSE, 0.25), D], { flip: u > 0 }), mot(q, 'star', u, 1.42, 0.22, -0.044, [GOLD]); // prettier-ignore
      });
  }
  label(out, 26.0, 0, 3.7, -PI / 2), label(out, 26.0, 0, -3.7, -PI / 2);
  // a row of cats on one long plinth, all but one look ahead
  const cz = 9.6;
  plinth(out, 31.6, 0, cz, 4.6, 0.9, 0.7, '#8a6f8c');
  [0.72, 0.9, 0.62, 0.98, 0.7].forEach((h, i) => catStatue(out, 29.8 + i * 0.9, 0.9, cz, i === 2 ? 0.9 : 0, h, i % 2 ? '#3f4a78' : '#5f4c70')); // prettier-ignore
  label(out, 31.6, 0, cz + 0.72);
  // the head of a column, big enough to sit on
  out.lathe([38.0, 0, 9.75], [[0.5, 0], [0.56, 0.2], [0.8, 0.6], [1.15, 0.95], [1.1, 1.08], [0.7, 1.08]], { m: 'wall', c: SAND, s: 'stone', seg: 16 }); // prettier-ignore
  out.lathe([38.0, 1.08, 9.75], [[0.7, 0], [0, 0.001]], W(tone(SAND, 0.25), { seg: 16 }));
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI, p = (t, R, y) => [38 + sin(a + t) * R, y, 9.75 + cos(a + t) * R]; out.poly([p(0, 0.54, 0.1), p(0.2, 0.7, 0.42), p(0.14, 1.03, 0.82), p(0, 1.16, 0.94), p(-0.14, 1.03, 0.82), p(-0.2, 0.7, 0.42)], { m: 'mark', c: mix(SAND, i % 2 ? '#2f6f88' : '#d8563f', 0.5), s: null }); } // prettier-ignore
  // close to the wall: whoever drops into a slot narrower than they are is pushed out of it with a jerk
  // two glass cases with little wooden models: a bakery, a garden, a boat, cows that come home
  cased(out, 26.6, 13.46, PI, [2.4, 1.0, 0.85, 1.75], (q, y) => {
    q.span([-1.05, y, -0.4], [-0.1, y + 0.05, 0.4], W('#e0a86c')), q.span([-1.05, y + 0.05, -0.4], [-0.1, y + 0.42, -0.36], W('#f0d2a0')), q.span([-1.05, y + 0.05, -0.36], [-1.01, y + 0.42, 0.4], W('#e8c088')); // prettier-ignore
    for (let i = 0; i < 4; i++) man(q, -0.85 + i * 0.21, y + 0.05, -0.12 + (i % 2) * 0.24, 0.26, i), q.ball([-0.8 + i * 0.2, y + 0.09, 0.26], 0.045, W('#d9934a', { seg: 8, rings: 5 })); // prettier-ignore
    for (let i = 0; i < 5; i++) cow(q, 0.2 + (i % 3) * 0.33, y, -0.2 + floor(i / 3) * 0.38, 0.3, ['#f4e4cc', '#b5663a', '#5a4048'][i % 3]);
    man(q, 0.98, y, 0.2, 0.3, 2);
  }, { c: TEAL, cloth: '#f6e6c4' }); // prettier-ignore
  cased(out, 43.55, -7.4, -PI / 2, [2.6, 0.9, 0.85, 1.7], (q, y) => {
    q.poly([[-1.15, y, 0.36], [1.15, y, 0.36], [1.15, y, -0.36], [-1.15, y, -0.36]], { m: 'mark', c: '#4fa0b8', s: null });
    for (const [x, k] of [[-0.6, 1], [0.55, 0.8]]) { loft(q, [[y + 0.02, 0.5 * k, 0.12 * k, x, 0], [y + 0.1, 0.8 * k, 0.22 * k, x, 0], [y + 0.16, 1.0 * k, 0.26 * k, x, 0]], '#c9773f', { n: 12 }); for (let i = 0; i < 4; i++) man(q, x - 0.27 * k + i * 0.18 * k, y + 0.14, 0, 0.24, i + 1); q.poly([[x - 0.02, y + 0.3, 0], [x + 0.36 * k, y + 0.34, 0], [x + 0.3 * k, y + 0.72, 0], [x - 0.02, y + 0.74, 0]], W('#fff1d6', { two: 1 })); q.rod([x - 0.03, y + 0.1, 0], [x - 0.03, y + 0.78, 0], 0.012, W('#7a4338', { seg: 5 })); } // prettier-ignore
  }, { c: TEAL }); // prettier-ignore
  // benches where one sees the temple in the water, and the rope before the frieze
  bench(out, 19.0, 3.9, PI / 2, 2.0, '#2f8f8a'), bench(out, 19.0, -3.9, PI / 2, 2.0, '#2f8f8a');
  bench(out, 43.4, 5.4, PI / 2, 2.4, '#c9563f'), bench(out, 43.4, -3.2, PI / 2, 2.4, '#c9563f'), bag(out, 43.4, 0.47, -2.4, '#ffd56b'); // prettier-ignore
  rope(out, [[30.2, 12.7], [32.9, 12.7], [35.6, 12.7], [38.3, 12.7], [41, 12.7]]);
  for (const [x, z] of [[43.6, 12.8], [19.0, 12.9], [40.6, -9.4]]) palm(out, x, z);
  walls(out);
}
/** a tiny carved man in a white skirt, and a cow */
const man = (q, x, y, z, h, i) => { const c = ['#a85c3a', '#c07a4a', '#8f4f38'][i % 3]; loft(q, [[y, 0.1 * h, 0.12 * h, x, z], [y + 0.45 * h, 0.2 * h, 0.16 * h, x, z]], c, { top: 0 }), loft(q, [[y + 0.25 * h, 0.3 * h, 0.22 * h, x, z], [y + 0.5 * h, 0.2 * h, 0.16 * h, x, z]], '#fff6e6', { top: 0 }), loft(q, [[y + 0.5 * h, 0.2 * h, 0.14 * h, x, z], [y + 0.78 * h, 0.32 * h, 0.16 * h, x, z]], c), q.ball([x, y + 0.9 * h, z], 0.11 * h, W(c, { seg: 7, rings: 5 })), q.ball([x, y + 0.94 * h, z - 0.02 * h], 0.115 * h, W('#2f2440', { seg: 7, rings: 5 })), q.rod([x + 0.13 * h, y + 0.72 * h, z], [x + 0.12 * h, y + 0.5 * h, z + 0.22 * h], 0.03 * h, W(c, { seg: 4 })); }, // prettier-ignore
  cow = (q, x, y, z, l, c) => { loft(q, [[x - l * 0.4, l * 0.2, l * 0.26, 0, 0], [x + l * 0.3, l * 0.22, l * 0.3, 0, 0]].map(([a, w, d]) => [a, w, d, z, y + l * 0.42]).map((v) => v), c, { axis: 'z', foot: 1 }); }; // prettier-ignore
/** a palm in a blue tub */
export function palm(out, x, z, y = 0, k = 1) {
  const h = pot(out, x, z, { r: 0.3 * k, h: 0.46 * k, c: '#2f6f88', rim: GOLD, y }),
    top = h + 1.35 * k;
  out.hard({ t: 'cyl', c: out.P(x, h + 0.62 * k, z), r: 0.08 * k, h: 0.62 * k }, { s: 'wood' });
  for (let i = 0; i < 5; i++) out.lathe([x + 0.02 * i * k, h + i * 0.27 * k, z], [[0.07 * k, 0], [0.085 * k, 0.25 * k], [0.06 * k, 0.28 * k]], W(i % 2 ? '#a8713f' : '#8f5a3a', { seg: 7 })); // prettier-ignore
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7 + x, R = (0.85 + (i % 3) * 0.14) * k, up = (i % 3) * 0.2 * k, c = ['#4f9a62', '#3f8262', '#7fb45a'][i % 3], // prettier-ignore
      P = (t, w) => [x + 0.08 * k + cos(a) * R * t - sin(a) * w * k, top + up * t + 0.55 * k * t * (1 - t) * 2 - 0.35 * k * t * t, z + sin(a) * R * t + cos(a) * w * k]; // prettier-ignore
    for (let j = 0; j < 4; j++) { const [t, u] = [j / 4, (j + 1) / 4], w = [0.02, 0.13, 0.16, 0.11, 0.01]; out.poly([P(t, -w[j]), P(t, w[j]), P(u, w[j + 1]), P(u, -w[j + 1])], { m: 'wall', c: j % 2 ? tone(c, 0.1) : c, s: null, two: 1 }); } // prettier-ignore
  }
}
/** the walls: dark teal below, where the small things shine out of it, a long painted wall in the south, cloths over it */
function walls(out) {
  const F = 0.012;
  onWall(out, 'egypt', 's', (q, a, b, X) => {
    // the long painted wall: everybody on the way to the river, with tops, geese and flowers
    const [x0, x1] = [X(42.4), X(29)].sort((m, n) => m - n), y = 1.15, h = 2.5; // prettier-ignore
    q.span([x0 - 0.12, y - 0.12, 0], [x1 + 0.12, y + h + 0.12, 0.05], W('#a8623f', { skip: 'z' }));
    flat(q, rect(x0, y, x1, y + h), 0.055, '#fbe3b0');
    flat(q, rect(x0, y, x1, y + 0.3), 0.058, '#4fa0b8'), flat(q, rect(x0, y + h - 0.22, x1, y + h), 0.058, '#2f6f88');
    for (let i = 0; i < 18; i++) flat(q, [[x0 + i * 0.745, y + 0.1], [x0 + i * 0.745 + 0.37, y + 0.2], [x0 + i * 0.745 + 0.745, y + 0.1], [x0 + i * 0.745 + 0.37, y + 0.14]], 0.061, '#bfe6e2'), mot(q, 'star', x0 + 0.37 + i * 0.745, y + h - 0.19, 0.16, 0.061, ['#ffd98a']); // prettier-ignore
    const S = 0.062, G = ['papyrus', 'hippo', 'papyrus', 'spinner', 'top', 'goose', 'goose', 'lotus', 'spinner', 'cat', 'fish', 'papyrus', 'boat', 'lotus', 'spinner', 'top']; // prettier-ignore
    const wide = { papyrus: 0.62, hippo: 1.3, spinner: 1.0, top: 0.74, goose: 0.88, lotus: 0.7, cat: 0.8, fish: 0.86, boat: 1.75 },
      gap = (x1 - x0 - 0.5 - G.reduce((n, k) => n + wide[k], 0)) / G.length;
    let u = x0 + 0.25 + gap / 2;
    G.forEach((n, i) => {
      const s = { papyrus: 1.75, hippo: 0.8, spinner: 1.7, top: 0.7, goose: 0.95, lotus: 1.15, cat: 1.1, fish: 0.7, boat: 1.0 }[n], w = wide[n]; // prettier-ignore
      const K = { papyrus: ['#5f9f5a', '#3f7f52', '#f2b84a'], hippo: ['#2f9fd6', '#1f74a8', '#173f7a'], spinner: [['#b5633c', '#fffaf0', '#2f2440'], ['#d08a5a', '#ffd56b', '#4a2a30']][i % 2], top: ['#d8563f', '#ffd56b', '#2f6f88'], goose: ['#fffaf0', '#8a6f8c', '#e08a3a'], lotus: ['#8fa8ff', '#3f7f52', '#c8b0ff'], cat: ['#e08a3a', '#2f6f88', '#2f2440'], fish: ['#8a6fc8', '#d8563f', '#fffaf0'], boat: ['#a8623f', '#fff1d6', '#d8563f'] }[n]; // prettier-ignore
      mot(q, n, u + w / 2, n === 'fish' ? y + 0.9 : n === 'boat' ? y + 0.12 : y + 0.3, s, S, K), (u += w + gap);
    });
    // three cloths high up, one sign on each
    for (const [x, c, n, k] of [[38.6, TEAL, 'scarab', GOLD], [32.4, '#b5463c', 'sun', '#ffd98a'], [26.2, TEAL, 'eye', GOLD], [20.8, '#b5463c', 'cat', '#ffd98a']]) {
      const m = X(x), [t, f] = [8.7, 4.7]; // prettier-ignore
      q.rod([m - 1.05, t, 0.14], [m + 1.05, t, 0.14], 0.03, W('#e0a848', { seg: 6 }));
      q.span([m - 0.95, f, 0.1], [m + 0.95, t, 0.13], W(c, { skip: 'z' })), flat(q, [[m - 0.95, f], [m, f - 0.5], [m + 0.95, f]], 0.13, c, { m: 'wall' }); // prettier-ignore
      for (const e of [-0.83, 0.77]) flat(q, rect(m + e, f + 0.05, m + e + 0.06, t - 0.05), 0.133, k);
      mot(q, n, m, 6.0, n === 'sun' ? 0.42 : n === 'eye' ? 1.0 : 1.5, 0.134, [k, k, tone(c, -0.35)]), mot(q, 'top', m, 5.1, 0.6, 0.134, [k, tone(k, -0.3), k]); // prettier-ignore
    }
    // two lit boxes by the pool
    for (const [x, w] of [[23.4, 1.5], [21.2, 1.5], [17.2, 1.7]]) niche(q, X(x), 1.0, w, 1.3, 0.34, '#2a6f8a', (e, f, d) => goodsOf(e, X(x), f, d, w, x), { frame: TEAL }); // prettier-ignore
    void a, b, F;
  });
  // in the north, under the gallery: a dark wall with one long row of lit boxes
  onWall(out, 'egypt', 'n', (q) => {
    q.span([19.6, 0.2, 0], [43.2, U - SLAB - 0.02, 0.03], W(TEAL, { skip: 'zy' }));
    for (let i = 0; i < 7; i++) {
      const x = 21.2 + i * 3.3, w = 2.3; // prettier-ignore
      niche(q, x, 1.0, w, 1.35, 0.36, i % 2 ? '#e0a35a' : '#2a6f8a', (e, f, d) => goodsOf(e, x, f, d, w, i + 30), { frame: '#143f4a' }); // prettier-ignore
      mot(q, ['lotus', 'scarab', 'eye', 'goose', 'star', 'hippo', 'papyrus'][i], x, 2.86, 0.7, 0.036, [GOLD, tone(GOLD, -0.25), TEAL]);
    }
  });
  // in the west, between the doors
  onWall(out, 'egypt', 'w', (q, a, b, X) => {
    for (const [z, w] of [[-7.6, 2.4], [7.6, 2.4], [11.6, 2.4]]) q.span([X(z) - w / 2 - 0.3, 0.2, 0], [X(z) + w / 2 + 0.3, U - SLAB - 0.02, 0.03], W(TEAL, { skip: 'zy' })), niche(q, X(z), 1.0, w, 1.35, 0.36, '#e0a35a', (e, f, d) => goodsOf(e, X(z), f, d, w, z + 60), { frame: '#143f4a' }); // prettier-ignore
  });
}
/** a lit box full of small things: jars, beads, small animals, scarabs, combs, a doll, a game */
export function goodsOf(q, x, y, z, w, seed) {
  const r = dice(seed * 3.7 + 5),
    G = (c) => ({ m: 'glow', c, s: null }),
    K = ['#2f9fd6', '#f6dca0', '#d8563f', '#5fc0b0', '#f2b84a', '#fff6e2', '#8a6fc8'],
    top = y + 0.68;
  q.poly([[x - w / 2, top, z + 0.1], [x + w / 2, top, z + 0.1], [x + w / 2, top, 0.02], [x - w / 2, top, 0.02]], G('#fff1d6')), flat(q, rect(x - w / 2, top - 0.03, x + w / 2, top), z + 0.1, '#c9a37a', { m: 'glow' }); // prettier-ignore
  for (const [f, high] of [[y, 0.52], [top + 0.004, 0.44]])
    for (let u = x - w / 2 + 0.16, i = 0; u < x + w / 2 - 0.12; i++) {
      const k = floor(r() * 7), c = K[floor(r() * 7)], s = high * (0.55 + r() * 0.35); // prettier-ignore
      if (k === 0) hippo(q, u + 0.08, f, z, PI / 2, 0.3), (u += 0.2);
      else if (k === 1) q.lathe([u, f, z], [[0.03, 0], [0.09 * s * 2, s * 0.4], [0.07 * s * 2, s * 0.72], [0.03, s * 0.82], [0.06, s]], { ...G(c), seg: 9 }), q.lathe([u, f + s * 0.34, z], [[0.183 * s, 0], [0.183 * s, 0.03]], { ...G(tone(c, -0.35)), seg: 9 }); // prettier-ignore
      else if (k === 2) mot(q, 'scarab', u, f + 0.03, 0.2, z, [c, tone(c, 0.5), c], { m: 'glow' });
      else if (k === 3) for (let j = 0; j < 9; j++) { const t = PI * (0.1 + j * 0.1); q.ball([u + cos(t) * 0.12, f + 0.28 - sin(t) * 0.17, z], 0.02, { ...G(j % 3 ? c : GOLD), seg: 6, rings: 4 }); } // prettier-ignore
      else if (k === 4) mot(q, 'cat', u, f, s * 0.86, z, ['#3f4a78', GOLD, GOLD], { m: 'glow', flip: r() > 0.5 });
      else if (k === 5) lit.box(q, [u, f, z], [0.24, 0.09, 0.13], '#b5663a'), [0, 1, 2, 3].map((j) => q.lathe([u - 0.09 + j * 0.06, f + 0.09, z], [[0.018, 0], [0.008, 0.05], [0.016, 0.07], [0, 0.08]], { ...G(j % 2 ? '#fff6e2' : '#2f6f88'), seg: 6 })); // prettier-ignore
      else mot(q, r() > 0.5 ? 'goose' : 'fish', u, f + 0.02, s * 0.6, z, [c, tone(c, 0.4), HUE.navy], { m: 'glow' });
      u += 0.3 + r() * 0.12;
    }
}
/** the upper floor: jars as high as a child, a chair for the guard, plants, small cases along the wall */
/** on the roof of the temple: the restorers eat their bread here. In the corners, the way over the roof stays free */
function roofThings(out) {
  const y = 5.58,
    K = ['#4fa0b8', '#d8563f', '#e8a83a', '#5f9f5a', '#fff1d6'],
    jar = (x, z, c, k = 1) => out.lathe([x, y, z], [[0.08 * k, 0], [0.09 * k, 0.18 * k], [0.075 * k, 0.18 * k, c], [0, 0.155 * k]], W('#e6dfe2', { seg: 10 })); // prettier-ignore
  // a cloth in folds, its pots on it, a box of tools
  for (let i = 0; i < 7; i++) { const a = 36.1 + i * 0.34, h = (k) => y + (k % 2 ? 0.055 : 0.012); out.poly([[a, h(i), 3.05 - (i % 3) * 0.09], [a + 0.34, h(i + 1), 3.05 - ((i + 1) % 3) * 0.09], [a + 0.34, h(i + 1), 1.5 + (i % 2) * 0.12], [a, h(i), 1.5 + ((i + 1) % 2) * 0.12]], W(i % 2 ? '#d8e6ee' : '#aac2da', { two: 1 })); } // prettier-ignore
  K.forEach((c, i) => jar(36.5 + i * 0.27, 2.6 - (i % 2) * 0.22, c, 1.3));
  out.in(38.2, y, 2.2, -0.5, (q) => {
    q.span([-0.32, 0.02, -0.17], [0.32, 0.27, 0.17], W('#c2374a', { cap: '#7a2f48', skip: 'y' })), q.tube([[-0.24, 0.27, 0], [-0.24, 0.42, 0], [0.24, 0.42, 0], [0.24, 0.27, 0]], 0.014, { m: 'metal', c: GOLD, s: null, seg: 5 }); // prettier-ignore
    q.hardBox([0, 0.14, 0], [0.66, 0.28, 0.36], { s: 'wood' });
  });
  for (const [a, c] of [[0.3, '#a8623f'], [0.9, '#c98a52'], [1.3, '#7a4338']]) out.rod([37.35, y + 0.075, 1.95], [37.35 + cos(a) * 0.4, y + 0.075, 1.95 + sin(a) * 0.4], 0.012, W(c, { seg: 5 })); // prettier-ignore
  // where one sits with a view of the park: two cushions, bread on a cloth, a flask; a drawing of the trees half done
  for (const [x, z, c] of [[38.55, -0.75, '#e8443f'], [38.55, 0.55, '#ffc24a']]) loft(out, [[y, 0.42, 0.42, x, z], [y + 0.07, 0.5, 0.5, x, z], [y + 0.13, 0.4, 0.4, x, z]], c); // prettier-ignore
  floorOn(out, rect(38.2, -0.3, 38.9, 0.2), '#fff1d6', y + 0.012), [0, 1, 2].forEach((i) => floorOn(out, rect(38.2, -0.24 + i * 0.16, 38.9, -0.18 + i * 0.16), '#4fa0b8', y + 0.016)); // prettier-ignore
  out.ball([38.45, y + 0.05, -0.06], 0.075, W('#d9934a', { seg: 9, rings: 6 })), out.lathe([38.7, y + 0.01, 0.04], [[0.045, 0], [0.045, 0.2], [0.03, 0.23], [0.03, 0.27], [0, 0.272]], W('#2f8f6a', { seg: 9 })); // prettier-ignore
  out.in(38.4, y, -2.35, 0, (o) =>
    easel(o, 0, 0, -PI / 2 + 0.35, 0.66, 1.2, '#a8623f', (q, f) => {
      const F = (a, b, c, d, col, e) => q.poly([[a, b, f(b) + e], [c, b, f(b) + e], [c, d, f(d) + e], [a, d, f(d) + e]], W(col)); // prettier-ignore
      F(-0.3, 0.42, 0.3, 1.02, '#fff6e2', 0.006), F(-0.27, 0.45, 0.27, 0.66, '#8fbf6a', 0.012), F(-0.27, 0.66, 0.27, 0.99, '#bfe0f2', 0.012), F(-0.2, 0.6, -0.04, 0.82, '#3f8f5a', 0.018), F(0.06, 0.58, 0.18, 0.76, '#5faf6a', 0.018); // prettier-ignore
    }),
  );
  // rolls of paper and a crate the cat has chosen
  crate(out, 32.75, -2.55, 0.8, 0.36, 0.62, { y, yaw: 0.3 });
  out.in(32.75, y + 0.36, -2.55, 0.3, (q) => loft(q, [[0, 0.34, 0.26, 0, 0], [0.05, 0.36, 0.28, 0, 0], [0.09, 0.28, 0.2, 0, 0]], '#4fa0b8'));
  for (let i = 0; i < 3; i++) out.rod([33.5 + i * 0.1, y + 0.05, -2.85], [33.62 + i * 0.1, y + 0.05, -2.2], 0.045, W(['#fff1d6', '#f0dcb8', '#e6cfa6'][i], { seg: 8 })); // prettier-ignore
}
export function above(out) {
  const r = ROOMS.egypt;
  for (const [x, z, h, c] of [[15.7, -8.2, 1.15, '#c9826f'], [15.75, -9.2, 0.9, '#e0a86c'], [15.7, 8.6, 1.2, '#c9826f'], [15.72, 9.6, 0.85, '#e0a86c']]) {
    const R = (y) => { const t = y / h; return h * (t < 0.55 ? 0.12 + 0.26 * sin((t / 0.55) * PI * 0.5) : t < 0.86 ? 0.38 - 0.24 * ((t - 0.55) / 0.31) : 0.15); }; // prettier-ignore
    out.lathe([x, U, z], [0, 0.12, 0.28, 0.42, 0.55, 0.68, 0.8, 0.86, 0.96, 1].map((t) => [R(t * h) * (t > 0.95 ? 1.35 : 1), t * h]), { m: 'wall', c, s: 'stone', seg: 14 }); // prettier-ignore
    out.lathe([x, U + h * 0.3, z], [[R(h * 0.3) + 0.006, 0], [R(h * 0.34) + 0.006, h * 0.04]], W('#2f6f88', { seg: 14 })), round(out, 'hippo', [x, U, z], R, PI / 2, h * 0.4, h * 0.2, ['#2f6f88', '#2f6f88', c]); // prettier-ignore
  }
  onWall(out, 'egypt', 'n', (q) => {
    for (const x of [20.6, 25.4, 30.2]) {
      q.span([x - 1.6, U + 0.9, 0], [x + 1.6, U + 2.5, 0.06], W('#a8623f', { skip: 'z' })), flat(q, rect(x - 1.52, U + 0.98, x + 1.52, U + 2.42), 0.065, '#fbe3b0'); // prettier-ignore
      flat(q, rect(x - 1.52, U + 0.98, x + 1.52, U + 1.16), 0.068, '#4fa0b8');
      [['papyrus', 1.1, ['#5f9f5a', '#3f7f52', GOLD]], ['goose', 0.8, ['#fffaf0', '#8a6f8c', '#e08a3a']], ['hippo', 0.62, ['#2f9fd6', '#1f74a8', '#173f7a']], ['lotus', 0.8, ['#8fa8ff', '#3f7f52', '#c8b0ff']]].forEach(([n, s, K], i) => mot(q, n, x - 1.2 + ((i + x) % 4) * 0.78, U + 1.16, s, 0.07, K)); // prettier-ignore
    }
  });
  palm(out, 15.8, -13.2, U), palm(out, 15.8, 13.2, U), palm(out, 38.3, -13.4, U);
  bench(out, 15.6, 11.4, PI / 2, 1.8, '#2f8f8a', { y: U });
  hold(out, [27.7, 1.6], [29.3, 1.6], NILE.base.y + NILE.gate.h, 0);
  void r, MOT;
}
/** the small room: blue as the night, stars on its ceiling, and in the middle of it the hippo */
export function small(out) {
  const r = ROOMS.small,
    m = 9.95, // to one side: whoever comes in has it beside them, not behind their own back
    N = '#24386f';
  const top = r.h;
  floorOn(out, rect(r.x0 + 0.5, r.z0 + 0.5, r.x1 - 0.5, r.z1 - 0.5), '#2f4a86', 0.0035);
  for (let i = 0; i < 9; i++) for (let j = 0; j < 20; j++) { const x = r.x0 + 0.4 + i * 0.65, z = r.z0 + 0.4 + j * 0.69, a = (i + j) % 2 ? 0.12 : 0.09; out.poly(Array.from({ length: 10 }, (_, k) => { const t = (k / 10) * 2 * PI, q = k % 2 ? a * 0.4 : a; return [x + cos(t) * q, top - 0.006, z + sin(t) * q]; }), { m: 'mark', c: (i * 3 + j) % 5 ? '#ffd98a' : '#fff6e2', s: null }); } // prettier-ignore
  floorOn(out, disc(m, -17.0, 1.7, 28), '#ffd98a', 0.007), floorOn(out, disc(m, -17.0, 1.55, 28), '#2f5f98', 0.0105);
  // it stands free, on a round drum, larger than anybody expects, with light all round its feet
  out.lathe([m, 0, -17.0], [[0.86, 0], [0.86, 0.1], [0.78, 0.14], [0.78, 0.74], [0.86, 0.78], [0.86, 0.84], [0, 0.841]], { m: 'wall', c: '#1b2a5a', s: 'stone', seg: 24 }); // prettier-ignore
  out.lathe([m, 0.84, -17.0], [[0.8, 0], [0.8, 0.03], [0, 0.031]], { m: 'glow', c: '#ffe2a0', s: null, seg: 24 });
  hippo(out, m - 0.05, 0.87, -17.0, PI / 2 + 0.25, 1.45), out.hardBox([m, 1.25, -17.0], [1.5, 0.82, 0.6], { s: 'stone' });
  pool(out, m, 0.016, -17.0, 1.75, 1.75, { c: '#ffe2a0', a: 0.45 });
  label(out, m + 1.25, 0, -16.5, 0.5);
  for (const s of ['w', 'e'])
    onWall(out, 'small', s, (q, a, b, X) => {
      for (const z of s === 'w' ? [-21.4, -18.6] : [-21.4, -18.6, -15.8]) niche(q, X(z), 1.0, 2.0, 1.35, 0.32, z === -18.6 ? '#e0a35a' : '#2a6f8a', (e, f, d) => goodsOf(e, X(z), f, d, 2.0, z * (s === 'w' ? 1 : 2)), { frame: '#1b2a5a' }); // prettier-ignore
    });
  onWall(out, 'small', 'n', (q) => {
    // the river at night, all along the end of the room
    flat(q, rect(8.5, 0.9, 13.5, 3.5), 0.01, '#1b2a5a'), flat(q, rect(8.5, 0.9, 13.5, 1.3), 0.012, '#2f7f9a');
    flat(q, disc(12.4, 2.85, 0.32, 20), 0.013, '#fff1d6');
    mot(q, 'hippo', 11.4, 1.08, 1.05, 0.015, ['#2f9fd6', '#1f74a8', '#173f7a']), mot(q, 'hippo', 9.7, 1.06, 0.55, 0.015, ['#5fc0e8', '#2f9fd6', '#173f7a']); // prettier-ignore
    for (const [x, s] of [[8.8, 1.8], [9.15, 1.4], [12.9, 1.7], [13.2, 1.3]]) mot(q, 'papyrus', x, 1.0, s, 0.02, ['#5f9f5a', '#3f7f52', GOLD]);
    for (let i = 0; i < 14; i++) mot(q, 'star', 8.9 + ((i * 1.37) % 4.4), 2.3 + ((i * 0.61) % 1.0), 0.12, 0.014, ['#ffe9c0']);
    q.span([8.4, 0.8, 0], [13.6, 0.9, 0.06], W(GOLD, { skip: 'z' })), q.span([8.4, 3.5, 0], [13.6, 3.6, 0.06], W(GOLD, { skip: 'z' })); // prettier-ignore
  });
  void N;
}
