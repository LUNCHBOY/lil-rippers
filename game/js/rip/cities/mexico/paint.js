// What is painted by hand on the walls of the quarter, and the crates that come in every morning. Pure, runs in node.
import { HUE, flat, rect, disc, arc, tone } from '../kit/draw.js';
import { C } from './look.js';
const { PI, sin, cos, max, round } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  M = { m: 'mark' };
/** a shape turned by a round x, y */
const turned = (pts, x, y, a, k = 1) => pts.map(([u, v]) => [x + (u * cos(a) - v * sin(a)) * k, y + (u * sin(a) + v * cos(a)) * k]);
const FRUIT = {
  orange: (o, z, k) => (flat(o, disc(0, 0, 0.17 * k, 16), z, '#f08a2e', M), flat(o, disc(-0.05 * k, 0.05 * k, 0.07 * k, 10), z + 0.004, '#ffc46a', M), flat(o, turned([[0, 0], [0.09, -0.04], [0.2, 0.02], [0.1, 0.06]], 0, 0.15 * k, 0.5, k), z + 0.004, C.green2, M)), // prettier-ignore
  chile(o, z, k) {
    // a horn: thick at the stalk, bent, thin at its tip
    const at = (i, s) => { const t = i / 8, a = -2.75 + t * 2.3, r = 0.2 + s * (0.006 + 0.056 * t ** 0.6); return [cos(a) * r * 1.15 * k, (0.12 + sin(a) * r) * k]; }; // prettier-ignore
    for (let i = 0; i < 8; i++) flat(o, [at(i, 1), at(i + 1, 1), at(i + 1, -1), at(i, -1)], z, HUE.red, M);
    flat(o, turned([[-0.07, -0.01], [0.07, -0.01], [0.05, 0.04], [0.02, 0.05], [0.035, 0.13], [0.0, 0.13], [-0.02, 0.05], [-0.05, 0.04]], 0.205 * k, 0.045 * k, 0.1, k), z + 0.004, C.green2, M); // prettier-ignore
  },
  lime: (o, z, k) => (flat(o, disc(0, 0, 0.17 * k, 16), z, '#5f9a4c', M), flat(o, disc(0, 0, 0.135 * k, 14), z + 0.004, '#dcea9a', M), [0, 1, 2, 3, 4, 5].forEach((i) => flat(o, turned([[0.02, 0], [0.115, -0.045], [0.115, 0.045]], 0, 0, (i * PI) / 3, k), z + 0.008, '#86b548', M))), // prettier-ignore
};
/**
 * A crate of rough boards one can look into between them: three or four wide ones on each side, no two alike, posts in the corners. x, z its middle.
 * o: y, c, mark: what is stencilled on its front (orange, chile, lime), brace: a board across its sides, fill: colours of the fruit in it, s: null not solid
 */
export function huacal(out, x, z, w, h, d, o = {}) {
  const c = o.c || '#c98a4c',
    n = max(2, round(h / 0.27)),
    D = tone(c, -0.45);
  out.in(x, o.y || 0, z, o.yaw || 0, (q) => {
    q.box([0, h / 2, 0], [w - 0.1, h - 0.06, d - 0.1], W(D));
    for (const [a, e, l] of [[0, d / 2, w], [PI, d / 2, w], [PI / 2, w / 2, d], [-PI / 2, w / 2, d]]) // prettier-ignore
      q.in(sin(a) * e, 0, cos(a) * e, a, (s) => {
        for (let j = 0; j < n; j++) {
          const k = Math.abs(sin(j * 5.1 + a * 3 + w * 9)),
            [y0, y1] = [(h * j) / n + 0.018, (h * (j + 1)) / n - 0.018 - k * 0.014],
            t = (k - 0.5) * 0.024;
          s.poly([[-l / 2 + 0.01, y0, -0.012], [l / 2 - 0.01, y0 + t, -0.012], [l / 2 - 0.01, y1 + t, -0.012], [-l / 2 + 0.01, y1, -0.012]], W(tone(c, -0.08 + k * 0.2))); // prettier-ignore
          s.poly([[-l / 2 + 0.01, y1, -0.012], [l / 2 - 0.01, y1 + t, -0.012], [l / 2 - 0.01, y1 + t, -0.05], [-l / 2 + 0.01, y1, -0.05]], W(tone(c, 0.3))); // prettier-ignore
        }
        if (o.brace && l === d) s.poly([[-l / 2 + 0.06, 0.05, 0], [-l / 2 + 0.2, 0.05, 0], [l / 2 - 0.06, h - 0.05, 0], [l / 2 - 0.2, h - 0.05, 0]], W(tone(c, 0.12))); // prettier-ignore
        if (o.mark && (a === 0 || a === PI)) {
          const k = Math.min(1.25, h * 1.35);
          s.in(0, h * 0.5, 0, 0, (g) => (flat(g, rect(-0.36 * k, -0.24 * k, 0.36 * k, 0.24 * k), -0.004, HUE.cream, M), FRUIT[o.mark](g, 0.002, k)));
        }
      });
    for (const a of [-1, 1]) for (const b of [-1, 1]) q.box([a * (w / 2 - 0.035), h / 2 - 0.006, b * (d / 2 - 0.035)], [0.085, h - 0.012, 0.085], W(tone(c, 0.14))); // prettier-ignore
    if (o.fill) {
      const r = o.r || 0.08,
        [nx, nz] = [max(1, Math.floor((w - 0.1) / (r * 1.85))), max(1, Math.floor((d - 0.1) / (r * 1.85)))];
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) q.ball([-w / 2 + 0.05 + ((i + 0.5) * (w - 0.1)) / nx, h - r * 0.1 + ((i * 7 + j * 5) % 3) * 0.02, -d / 2 + 0.05 + ((j + 0.5) * (d - 0.1)) / nz], r, W(o.fill[(i + j * 2) % o.fill.length], { seg: 10, rings: 6 })); // prettier-ignore
    } else {
      // boards on top, one can stand on them
      const m = max(3, round(d / 0.26));
      for (let j = 0; j < m; j++) q.box([0, h - 0.012, -d / 2 + ((j + 0.5) * d) / m], [w - 0.04, 0.024, d / m - 0.03], W(tone(c, j % 2 ? 0.18 : 0.08))); // prettier-ignore
    }
    if (o.s !== null) q.hardBox([0, h / 2, 0], [w, h, d], { s: 'wood' });
  });
}
/** where the plaster has come off: a few courses of brick show. x, y its middle, k how large, i: which shape */
export function worn(o, x, y, k, i = 0) {
  const E = [[[-0.5, 0.55], [-0.95, 0.75], [-0.8, 1.05], [-0.35, 0.95], [-0.1, 0.5]], [[-0.2, 0.8], [-0.7, 0.95], [-1, 0.6], [-0.75, 0.3]]][i % 2], // prettier-ignore
    h = 0.27 * k,
    y0 = y - (E.length * h) / 2;
  E.forEach(([a, b], j) => flat(o, rect(x + a * k - 0.035, y0 + j * h - 0.03, x + b * k + 0.035, y0 + (j + 1) * h + 0.03), 0.006 + j * 0.0004, '#e2b494', M));
  E.forEach(([a, b], j) => {
    for (let u = a - (j % 2) * 0.25, n = 0; u < b - 0.08; u += 0.5, n++) {
      const [p, q] = [max(a, u), Math.min(b, u + 0.46)];
      if (q - p > 0.08) flat(o, rect(x + p * k, y0 + j * h + 0.012, x + q * k, y0 + (j + 1) * h - 0.012), 0.012, ['#b9604a', '#cc7657', '#a9523f'][(n + j * 2) % 3], M);
    }
  });
}
/** a row of ice lollies as high as a person, painted on a wall w wide between y0 and y1 */
export function paletas(o, w, y0, y1) {
  const e = w / 2 - 0.16,
    h = y1 - y0,
    K = [['#f0785a', '#ffb23e'], ['#8fc04a', '#dcea9a'], ['#e8447a', '#ffc4d0'], ['#59bdbb', '#d8f0e4'], ['#7a4a38', '#c98a5c']]; // prettier-ignore
  flat(o, rect(-e, y0, e, y1), 0.008, '#fbe3c0', M);
  // rays behind them, from below
  for (let i = 0; i < 7; i++) {
    const at = (t) => { const u = -1 + (2 * (i + t)) / 7; return [u * e, y1]; }; // prettier-ignore
    flat(o, [[-0.22 + i * 0.063, y0], [-0.17 + i * 0.063, y0], at(0.72), at(0.12)], 0.012, '#f7c98a', M);
  }
  K.forEach(([c, l], i) => {
    const x = (i - 2) * (e * 0.4),
      a = (i - 2) * -0.07,
      y = y0 + h * (i % 2 ? 0.3 : 0.36),
      r = h * 0.17,
      H = h * 0.4,
      put = (pts, k, q) => flat(o, turned(pts, x, y, a), 0.016 + k * 0.004, q, M);
    put(rect(-0.055, -h * 0.24, 0.055, 0.02), 0, '#c98a4c');
    put([[-r, 0], [r, 0], ...arc(0, H - r + 0.05, r, 0, PI, 12)], 1, c);
    put([[-r, 0], [r, 0], [r, H * 0.3], [r * 0.3, H * 0.42], [-r * 0.3, H * 0.28], [-r, H * 0.4]], 2, l);
    put([[-r * 0.62, H * 0.52], [-r * 0.36, H * 0.52], [-r * 0.36, H * 0.86], [-r * 0.62, H * 0.8]], 2, tone(c, 0.4));
  });
  for (const y of [y0, y1 - 0.09]) flat(o, rect(-e, y, e, y + 0.09), 0.034, C.teal, M);
}
/** a bicycle in one colour, as one paints it with a broad brush. x, y the middle between the wheels, on the ground */
export function bicicleta(o, x, y, k, z, c) {
  const line = (a, b, t = 0.045) => { const [p, q] = [a, b].map(([u, v]) => [x + u * k, y + v * k]), l = Math.hypot(q[0] - p[0], q[1] - p[1]), [u, v] = [(-(q[1] - p[1]) / l) * t * k, ((q[0] - p[0]) / l) * t * k]; flat(o, [[p[0] - u, p[1] - v], [q[0] - u, q[1] - v], [q[0] + u, q[1] + v], [p[0] + u, p[1] + v]], z, c, M); }, // prettier-ignore
    ring = (u, r, t) => { const [A, B] = [r, r - t].map((e) => arc(x + u * k, y + 0.42 * k, e * k, 0, 2 * PI, 22)); for (let i = 0; i < 22; i++) flat(o, [B[i], A[i], A[i + 1], B[i + 1]], z, c, M); }; // prettier-ignore
  for (const u of [-0.68, 0.68]) ring(u, 0.42, 0.07);
  flat(o, disc(x - 0.06 * k, y + 0.42 * k, 0.12 * k, 14), z, c, M);
  for (const [a, b, t] of [
    [[-0.68, 0.42], [-0.06, 0.42]], [[-0.06, 0.42], [0.46, 0.92]], [[-0.68, 0.42], [-0.26, 0.92]], [[-0.26, 0.92], [0.46, 0.92]], [[-0.06, 0.42], [-0.3, 1.04]],
    [[0.68, 0.42], [0.42, 1.12]], [[0.42, 1.12], [0.66, 1.2]], [[-0.48, 1.07], [-0.12, 1.07], 0.06],
  ]) line(a, b, t); // prettier-ignore
}
/** squares of glazed tile along the foot of a wall, from x0 to x1: blue flowers on white */
export function azulejos(o, x0, x1, y, rows = 2) {
  const n = round((x1 - x0) / 0.32),
    s = (x1 - x0) / n;
  flat(o, rect(x0, y - 0.05, x1, y + rows * s + 0.05), 0.006, '#2f57a8', M);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < rows; j++) {
      const [u, v] = [x0 + (i + 0.5) * s, y + (j + 0.5) * s],
        b = (i + j) % 2;
      flat(o, rect(u - s * 0.46, v - s * 0.46, u + s * 0.46, v + s * 0.46), 0.01, b ? HUE.cream : '#f3c25a', M);
      flat(o, disc(u, v, s * 0.36, 4), 0.014, b ? '#3f6fc0' : C.coral, M);
      flat(o, disc(u, v, s * 0.13, 8), 0.018, HUE.cream, M);
    }
}
