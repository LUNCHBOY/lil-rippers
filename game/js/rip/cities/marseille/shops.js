// What stands in the shop windows round the basin. Every trade has one large thing one knows it by from the other quay, and a few things beside it,
// painted in flat planes in the lamplight. Pure, runs in node. A window is q = [x0, y0, x1, y1]; z: its back; everything has room in 0.17 m.
import { HUE, lit, rect, disc, arc, tone } from '../kit/draw.js';
import { sign } from './signs.js';
const { PI, cos, sin } = Math,
  BRASS = '#e2a53a',
  WOOD = '#b5663a';
/** a brush for one window: l is how far in front something lies (0 to 16), x and y are metres from its lower left corner */
const brush = (out, [x0, y0], z) => {
  const f = (l, pts, c) => lit.flat(out, pts.map(([x, y]) => [x0 + x, y0 + y]), z + 0.02 + l * 0.009, c), // prettier-ignore
    // something round that stands: widths from the foot up, its shade on the right
    vase = (l, x, y, prof, c) => {
      for (let i = 0; i < prof.length - 1; i++) {
        const [[r, a], [s, b]] = [prof[i], prof[i + 1]];
        f(l, [[x - r, y + a], [x + r, y + a], [x + s, y + b], [x - s, y + b]], c); // prettier-ignore
        f(l + 0.5, [[x + r * 0.4, y + a], [x + r, y + a], [x + s, y + b], [x + s * 0.4, y + b]], tone(c, -0.2)); // prettier-ignore
      }
      const n = Math.floor(prof.length / 2), [r, a] = prof[n - 1], [s, b] = prof[n]; // prettier-ignore
      f(l + 0.6, [[x - r * 0.7, y + a + (b - a) * 0.15], [x - r * 0.45, y + a + (b - a) * 0.15], [x - s * 0.45, y + b - (b - a) * 0.15], [x - s * 0.7, y + b - (b - a) * 0.15]], tone(c, 0.45)); // prettier-ignore
    },
    ring = (l, x, y, r, t, c, k = 1, a0 = 0, a1 = 2 * PI, n = 16) => {
      for (let i = 0; i < n; i++) {
        const [a, b] = [a0 + ((a1 - a0) * i) / n, a0 + ((a1 - a0) * (i + 1)) / n],
          e = (s, u) => [x + cos(u) * s, y + sin(u) * s * k];
        f(l, [e(r - t, a), e(r, a), e(r, b), e(r - t, b)], c);
      }
    };
  return {
    f,
    vase,
    ring,
    o: (l, x, y, r, c, ry = r, n = 16) => f(l, disc(x, y, r, n, ry), c),
    // a roll of cloth that stands on its end
    roll(l, x, y, r, h, c) {
      f(l, [...arc(x, y + r * 0.3, r, PI, 2 * PI, 8, r * 0.3), [x + r, y + h], [x - r, y + h]], c);
      f(l + 0.4, rect(x + r * 0.35, y + r * 0.08, x + r, y + h), tone(c, -0.2));
      f(l + 0.7, disc(x, y + h, r, 14, r * 0.32), tone(c, 0.4)), ring(l + 1, x, y + h, r * 0.62, r * 0.14, tone(c, -0.12), 0.32), f(l + 1, disc(x, y + h, r * 0.2, 8, r * 0.07), tone(c, -0.4)); // prettier-ignore
    },
    // a board across the whole window with a dark edge
    board(l, x, y, w, c = WOOD) {
      f(l, rect(x, y - 0.07, x + w, y), c), f(l + 0.3, rect(x, y - 0.07, x + w, y - 0.045), tone(c, -0.3));
    },
    sign: (id, x, y, w, l = 1) => sign(out, id, x0 + x, y0 + y, z + 0.02 + l * 0.009, w),
  };
};
/** the sail loft: one sail over the whole window, rolls of cloth, a coil of rope */
export function sails(out, q, z) {
  const b = brush(out, q, z);
  b.f(1, [[1.12, 0.3], [2.72, 0.36], [2.42, 2.1]], '#fff6e4'), b.f(2, [[2.08, 0.335], [2.72, 0.36], [2.42, 2.1]], '#ecd9c0'); // prettier-ignore
  b.f(3, [[1.12, 0.3], [2.72, 0.36], [2.665, 0.68], [1.43, 0.73]], HUE.red), b.f(4, [[2.08, 0.335], [2.72, 0.36], [2.665, 0.68], [2.12, 0.705]], tone(HUE.red, -0.18)); // prettier-ignore
  for (const [x, x2, y] of [[1.79, 2.6, 1.05], [2.06, 2.53, 1.45]]) b.f(3, [[x, y + 0.02], [x2, y - 0.02], [x2, y + 0.005], [x, y + 0.045]], '#d9bfa4'); // prettier-ignore
  b.ring(5, 2.2, 1.27, 0.15, 0.055, '#2467c9'), b.f(5, rect(2.4, 2.08, 2.44, 2.17), '#8a5038');
  for (const [x, r, h, c, l] of [[0.32, 0.17, 1.62, '#2467c9', 1], [0.92, 0.16, 1.2, '#ffc53a', 1], [0.62, 0.19, 0.95, '#fff1d6', 4]]) b.roll(l, x, 0.12, r, h, c); // prettier-ignore
  for (let i = 0; i < 4; i++) b.o(7 + i, 1.65, 0.2 + i * 0.075, 0.33 - i * 0.012, i % 2 ? '#e6b878' : '#f3d29a', 0.13), b.o(7.5 + i, 1.65, 0.215 + i * 0.075, 0.2, '#9a5c3c', 0.07); // prettier-ignore
}
const round = (b, l, x, y, r, c, k = 0.36) => (b.o(l, x, y - r * 0.09, r, tone(c, -0.24), r * k), b.o(l + 0.5, x, y, r, c, r * k), b.o(l + 1, x - r * 0.16, y + r * 0.05, r * 0.62, tone(c, 0.22), r * k * 0.55)); // prettier-ignore
/** a paper cone full of golden slices */
const cone = (b, l, x, y, s, c) => {
  for (const [d, e, k] of [[-0.12, 0.02, -0.1], [0.12, 0.03, -0.06], [0, 0.1, 0.08]]) b.o(l + (k > 0 ? 0.6 : 0.3), x + d * s, y + (0.52 + e) * s, 0.13 * s, tone('#f0a83c', k), 0.12 * s); // prettier-ignore
  b.f(l + 1, [[x, y], [x + 0.27 * s, y + 0.52 * s], [x - 0.27 * s, y + 0.52 * s]], c), b.f(l + 1.5, [[x, y], [x + 0.27 * s, y + 0.52 * s], [x + 0.07 * s, y + 0.52 * s]], tone(c, -0.16)); // prettier-ignore
};
/** fried chickpea cakes: the copper pan, and what one walks away with */
export function panisses(out, q, z) {
  const b = brush(out, q, z);
  if (q[2] - q[0] < 2) {
    b.board(1, 0, 0.3, q[2] - q[0]);
    for (const [i, r] of [[0, 0.4], [1, 0.34], [2, 0.26], [3, 0.17]]) round(b, 3 + i * 1.6, 0.6, 0.42 + i * 0.13, r, i % 2 ? '#f6b84a' : '#eda23a'); // prettier-ignore
    return cone(b, 1, 0.6, 1.08, 0.9, HUE.red);
  }
  // the pan leans against the wall, so that one sees into it
  b.f(1, [[1.5, 0.95], [1.62, 0.85], [2.6, 1.5], [2.5, 1.63]], '#5a3a4a');
  b.o(2, 1.05, 0.88, 0.78, '#a4502f', 0.7, 24), b.o(3, 1.05, 0.92, 0.74, '#d9793f', 0.66, 24), b.o(4, 1.07, 0.9, 0.64, '#8a4436', 0.56, 22); // prettier-ignore
  for (const [x, y, k] of [[0.72, 1.1, 0], [1.08, 1.2, 0.1], [1.42, 1.05, 0], [0.7, 0.72, 0.1], [1.06, 0.82, 0.05], [1.42, 0.68, 0.12], [1.06, 0.5, 0]]) b.o(5, x + 0.015, y - 0.03, 0.175, '#c9742c', 0.165), b.o(6, x, y, 0.17, tone('#f0a83c', k), 0.155), b.o(7, x - 0.03, y + 0.03, 0.09, tone('#f0a83c', 0.36), 0.075); // prettier-ignore
  cone(b, 9, 2.1, 0.2, 1.25, '#fff1d6'), cone(b, 11, 2.6, 0.2, 1.0, HUE.red);
}
/** mint tea: an arch as over there, the silver pot, three glasses, and the mint */
export function tea(out, q, z) {
  const b = brush(out, q, z);
  b.f(0, [[0.5, 0], [2.7, 0], [2.7, 1.1], ...arc(1.6, 1.1, 1.1, 0, PI, 16, 0.92), [0.5, 1.1]], '#1f8f8a');
  b.f(1, [[0.66, 0], [2.54, 0], [2.54, 1.1], ...arc(1.6, 1.1, 0.94, 0, PI, 16, 0.78), [0.66, 1.1]], '#f3dca8');
  for (const [x, y, r] of [[1.6, 1.55, 0.17]]) b.f(2, [[x, y - r], [x + r, y], [x, y + r], [x - r, y]], '#e0644a'), b.f(2.5, rect(x - r * 0.7, y - r * 0.7, x + r * 0.7, y + r * 0.7), '#e0644a'), b.o(3, x, y, r * 0.42, '#fff1d6'); // prettier-ignore
  b.o(3, 1.6, 0.34, 1.02, '#a4602f', 0.17, 24), b.o(3.5, 1.6, 0.38, 1.0, BRASS, 0.16, 24), b.o(4, 1.55, 0.385, 0.82, '#f3c25a', 0.115, 22);
  // the pot: spout to the left, handle to the right, a hat with a knob
  b.ring(5, 1.86, 0.88, 0.27, 0.06, '#8fa3bf', 1.15, -1.4, 1.5, 9);
  b.f(5, [[1.32, 0.62], [1.36, 0.8], [0.99, 1.12], [0.9, 1.08]], '#a9bbd2');
  b.vase(6, 1.6, 0.42, [[0.2, 0], [0.33, 0.14], [0.36, 0.3], [0.25, 0.52], [0.16, 0.62]], '#cfdbe8');
  b.vase(7, 1.6, 1.04, [[0.19, 0], [0.13, 0.12], [0.04, 0.19]], '#a9bbd2'), b.o(8, 1.6, 1.27, 0.055, BRASS);
  for (const [x, c] of [[0.82, HUE.red], [2.12, '#2467c9'], [2.42, HUE.red]]) b.f(9, [[x - 0.085, 0.3], [x + 0.085, 0.3], [x + 0.12, 0.64], [x - 0.12, 0.64]], '#e8f4d0'), b.f(9.5, [[x - 0.085, 0.3], [x + 0.085, 0.3], [x + 0.11, 0.56], [x - 0.11, 0.56]], '#8fb23c'), b.f(10, [[x - 0.098, 0.4], [x + 0.098, 0.4], [x + 0.105, 0.48], [x - 0.105, 0.48]], c); // prettier-ignore
  // mint in a pot, right in front
  for (const [x, y, r, k] of [[2.72, 0.95, 0.2, -0.1], [3.02, 0.92, 0.19, 0], [2.87, 1.12, 0.21, 0.12], [2.86, 0.86, 0.19, 0.24]]) b.o(11 + k * 3, x, y, r, tone('#5f9a45', k), r * 0.86, 9); // prettier-ignore
  b.vase(13, 2.87, 0.2, [[0.15, 0], [0.2, 0.38], [0.23, 0.39], [0.23, 0.5]], '#c66a4a');
}
/** the divers: an old copper helmet, a pair of fins, a mask on its strap */
export function dive(out, q, z) {
  const b = brush(out, q, z), x = 1.62; // prettier-ignore
  b.f(0, rect(0, 0, 3.4, 0.62), '#4f9fc4'), b.f(0.5, rect(0, 0, 3.4, 0.3), '#2f7fae');
  // the helmet on its collar
  b.f(2, [[x - 0.72, 0.16], [x + 0.72, 0.16], [x + 0.5, 0.6], [x - 0.5, 0.6]], '#c9773a'), b.f(2.5, [[x + 0.2, 0.16], [x + 0.72, 0.16], [x + 0.5, 0.6], [x + 0.14, 0.6]], '#a4552f'); // prettier-ignore
  for (const d of [-0.5, -0.17, 0.17, 0.5]) b.o(3, x + d, 0.28, 0.05, '#ffd98a');
  b.o(4, x, 1.17, 0.66, '#a4552f', 0.7, 26), b.o(4.5, x - 0.05, 1.19, 0.6, '#d98a45', 0.66, 26), b.o(5, x - 0.16, 1.4, 0.36, '#f0b066', 0.34, 18); // prettier-ignore
  b.f(5.5, rect(x - 0.46, 0.55, x + 0.46, 0.66), BRASS);
  b.o(6, x, 1.17, 0.36, '#8a4a30', 0.36, 22), b.o(6.5, x, 1.17, 0.32, BRASS, 0.32, 22), b.o(7, x, 1.17, 0.25, '#24446f', 0.25, 20), b.f(7.5, [[x - 0.17, 1.08], [x - 0.09, 1.02], [x + 0.09, 1.34], [x, 1.38]], '#9cd0e6'); // prettier-ignore
  for (const s of [-1, 1]) b.o(6, x + s * 0.54, 1.2, 0.11, BRASS, 0.17), b.o(6.5, x + s * 0.545, 1.2, 0.07, '#24446f', 0.12);
  // fins stand on the left, the mask hangs on the right over a bottle of air
  for (const [d, l] of [[0.3, 2], [0.62, 4]]) b.f(l, [[d - 0.1, 0.18], [d + 0.1, 0.18], [d + 0.21, 1.42], [d - 0.17, 1.34]], '#ffc53a'), b.f(l + 0.5, [[d + 0.02, 0.18], [d + 0.1, 0.18], [d + 0.21, 1.42], [d + 0.05, 1.38]], '#e39a2a'), b.f(l + 1, [[d - 0.12, 0.16], [d + 0.12, 0.16], [d + 0.13, 0.5], [d - 0.12, 0.5]], '#24446f'); // prettier-ignore
  b.vase(2, 2.82, 0.14, [[0.2, 0], [0.21, 0.72], [0.13, 0.86], [0.06, 0.9], [0.06, 1.0]], HUE.red), b.f(3, rect(2.61, 0.42, 3.03, 0.56), '#fff6e4'); // prettier-ignore
  b.ring(2, 2.82, 1.72, 0.3, 0.05, '#24446f', 0.62), b.o(3, 2.82, 1.52, 0.31, '#24446f', 0.19, 16), b.o(3.5, 2.68, 1.53, 0.125, '#bfe6f4', 0.12, 12), b.o(3.5, 2.96, 1.53, 0.125, '#bfe6f4', 0.12, 12); // prettier-ignore
}
const pie = (b, l, x, y, r, k, D) => {
  b.o(l, x, y - r * 0.06, r, '#b5682c', r * k, 20), b.o(l + 0.5, x, y, r, '#e8a552', r * k, 20), b.o(l + 1, x, y + r * 0.02, r * 0.82, '#e0502f', r * k * 0.8, 18), b.o(l + 1.5, x - r * 0.08, y + r * 0.04, r * 0.66, '#ffd98a', r * k * 0.62, 11); // prettier-ignore
  D.forEach(([u, v, c], i) => b.o(l + 2 + (i % 2) * 0.3, x + u * r, y + v * r * k, r * 0.13, c, r * 0.13 * Math.max(k, 0.5), 9)); // prettier-ignore
};
const OLIVES = [[-0.4, 0.2, '#3a2a55'], [0.3, 0.35, '#3a2a55'], [0.05, -0.35, '#3a2a55'], [0.42, -0.2, '#5f9a45'], [-0.1, 0.1, '#5f9a45'], [-0.42, -0.3, '#5f9a45']]; // prettier-ignore
/** pizza: the mouth of the oven with its fire, one on the shovel. The small window: what is ready */
export function pizza(out, q, z) {
  const b = brush(out, q, z);
  if (q[2] - q[0] < 2.2) {
    for (const [y, r] of [[0.42, 0.74], [1.12, 0.7]]) b.board(1, 0.05, y - 0.13, q[2] - q[0] - 0.1), pie(b, 3, 0.9, y, r, 0.34, OLIVES); // prettier-ignore
    return;
  }
  b.f(0, rect(0, 0, 3.0, 1.8), '#c9654a');
  for (const [x, y, w, k] of [[0.1, 1.5, 0.42, 0.14], [2.42, 1.32, 0.46, 0.1], [0.05, 0.75, 0.4, -0.1], [2.56, 0.62, 0.4, -0.08], [1.9, 1.58, 0.4, -0.08]]) b.f(0.5, rect(x, y, x + w, y + 0.17), tone('#c9654a', k)); // prettier-ignore
  const A = arc(1.35, 0.72, 0.94, 0, PI, 9, 0.88), B = arc(1.35, 0.72, 0.7, 0, PI, 9, 0.64); // prettier-ignore
  for (let i = 0; i < 9; i++) b.f(1, [B[i], A[i], A[i + 1], B[i + 1]], i % 2 ? '#f3c79a' : '#e6ae82');
  b.f(1, [[0.65, 0.5], [2.05, 0.5], ...B], '#5a2438');
  for (const [d, h, w, c, l] of [[0, 0.62, 0.42, '#f0642c', 2], [-0.26, 0.4, 0.22, '#f0642c', 2], [0.3, 0.46, 0.22, '#f0642c', 2], [0.02, 0.42, 0.27, '#ffb03a', 3], [0.02, 0.24, 0.15, '#ffe9a0', 4]]) b.f(l, [[1.35 + d - w, 0.52], [1.35 + d + w, 0.52], [1.35 + d + w * 0.72, 0.52 + h * 0.42], [1.35 + d + w * 0.1, 0.52 + h], [1.35 + d - w * 0.62, 0.52 + h * 0.48]], c); // prettier-ignore
  b.f(5, rect(0.3, 0.36, 2.4, 0.52), '#f6dcb4'), b.f(5.5, rect(0.3, 0.36, 2.4, 0.4), '#d9a57c');
  b.f(7, [[2.05, 0.3], [2.16, 0.22], [2.98, 0.92], [2.9, 1.0]], '#b5763f'), b.o(8, 1.5, 0.3, 0.86, '#d9a05c', 0.24, 20), pie(b, 9, 1.5, 0.34, 0.72, 0.29, OLIVES); // prettier-ignore
}
/** soap of Marseille: big cubes, green from olive oil and white, built up like a wall */
export function soap(out, q, z) {
  const b = brush(out, q, z), c = ['#a9b054', '#f7e6bd']; // prettier-ignore
  const cube = (l, x, y, s, k) => (b.f(l, rect(x, y, x + s, y + s), c[k]), b.f(l, [[x, y + s], [x + s, y + s], [x + s * 0.9, y + s * 1.16], [x + s * 0.1, y + s * 1.16]], tone(c[k], 0.4)), b.f(l + 0.5, rect(x + s * 0.13, y + s * 0.13, x + s * 0.87, y + s * 0.87), tone(c[k], -0.14)), b.f(l + 1, rect(x + s * 0.18, y + s * 0.18, x + s * 0.87, y + s * 0.87), c[k]), b.f(l + 1.5, rect(x + s * 0.28, y + s * 0.42, x + s * 0.76, y + s * 0.6), tone(c[k], -0.3))); // prettier-ignore
  [[0.25, 0.12, 0], [0.88, 0.12, 1], [1.51, 0.12, 0], [0.56, 0.76, 1], [1.2, 0.76, 0], [0.88, 1.4, 0]].forEach(([x, y, k], i) => cube(1 + (i < 3 ? 0 : i < 5 ? 3 : 6), x, y, 0.58, k)); // prettier-ignore
}
/** fruit in slanting boxes, three big fields of colour, and a scale */
export function fruit(out, q, z) {
  const b = brush(out, q, z);
  [['#ffc53a', 0.1], ['#f0702c', 1.24], ['#7fa83c', 2.38]].forEach(([c, x], k) => {
    b.f(1, [[x, 0.2], [x + 1.08, 0.2], [x + 1.02, 1.12], [x + 0.06, 1.12]], '#7a3f3a');
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const u = x + 0.17 + i * 0.245 + (j % 2 ? 0.03 : -0.02), v = 1.06 - j * 0.2; b.o(2 + j * 1.5, u, v, 0.145, tone(c, (i + j * 2) % 3 ? -0.14 : -0.06), k ? 0.14 : 0.125, 12), b.o(2.6 + j * 1.5, u - 0.035, v + 0.035, 0.085, tone(c, 0.24), 0.07, 9); } // prettier-ignore
    b.f(9.5, rect(x - 0.02, 0.12, x + 1.1, 0.42), '#c98a4c'), b.f(10, rect(x - 0.02, 0.12, x + 1.1, 0.19), '#a4623f');
    b.f(10, rect(x + 0.36, 0.22, x + 0.72, 0.38), '#fff6e4');
  });
  b.board(1, 0, 1.45, 3.6);
  for (const [x, c, r] of [[0.5, '#8fb23c', 0.26], [1.1, '#f0a03c', 0.23], [2.9, '#8fb23c', 0.28]]) b.o(2, x, 1.45 + r * 0.9, r, tone(c, -0.18), r * 0.92, 18), b.o(2.5, x - r * 0.1, 1.45 + r * 0.95, r * 0.86, c, r * 0.8, 18), b.f(3, [[x - r * 0.12, 1.47], [x + r * 0.08, 1.47], [x + r * 0.05, 1.42 + r * 1.75], [x - r * 0.09, 1.42 + r * 1.75]], tone(c, 0.35)); // prettier-ignore
  b.f(2, rect(1.72, 1.45, 2.28, 1.62), HUE.red), b.o(2.5, 2, 1.8, 0.19, '#fff6e4'), b.f(3, [[1.985, 1.8], [2.015, 1.8], [2.09, 1.94]], HUE.red), b.o(3.2, 2, 1.8, 0.03, HUE.navy); // prettier-ignore
}
/** what the potters behind the hills make: yellow, green and blue, each piece one colour */
export function pots(out, q, z) {
  const b = brush(out, q, z);
  b.board(1, 0, 1.14, 3.4), b.board(1, 0, 0.12, 3.4);
  b.vase(2, 0.55, 0.12, [[0.2, 0], [0.36, 0.26], [0.34, 0.5], [0.17, 0.72], [0.2, 0.84]], '#ffc53a');
  b.vase(4, 1.32, 0.12, [[0.16, 0], [0.4, 0.34], [0.43, 0.4]], '#3f8f6a'), b.vase(2, 2.02, 0.12, [[0.15, 0], [0.2, 0.3], [0.14, 0.54], [0.17, 0.64]], '#e0644a'), b.ring(2, 2.22, 0.44, 0.15, 0.045, '#b5432f', 1.2, -1.4, 1.4, 8); // prettier-ignore
  b.vase(2, 2.8, 0.12, [[0.22, 0], [0.36, 0.34], [0.33, 0.6], [0.2, 0.78], [0.24, 0.86]], '#2f7fae');
  for (const [x, c, d] of [[0.6, '#3f8f6a', '#ffd98a'], [1.62, '#ffc53a', '#e0644a'], [2.68, '#fff1d6', '#2f7fae']]) b.o(2, x + 0.02, 1.53, 0.39, tone(c, -0.25), 0.39, 22), b.o(2.5, x, 1.55, 0.385, c, 0.385, 22), b.ring(3, x, 1.55, 0.27, 0.045, d), b.o(3, x, 1.55, 0.09, d); // prettier-ignore
}
/** olive oil: a tin as large as a child, the jar it was pressed into, bottles with the sun in them */
export function oil(out, q, z) {
  const b = brush(out, q, z);
  b.f(1, rect(0.16, 0.1, 0.78, 1.06), '#3f7f4a'), b.f(1.5, rect(0.62, 0.1, 0.78, 1.06), '#2f6340'), b.f(2, [[0.24, 1.06], [0.7, 1.06], [0.64, 1.16], [0.3, 1.16]], '#5f9a5a'), b.f(2, rect(0.4, 1.16, 0.54, 1.25), BRASS), b.f(2, rect(0.16, 0.34, 0.78, 0.8), '#ffe2a0'), b.o(3, 0.44, 0.54, 0.12, '#6f8a35', 0.15, 12), b.f(3.4, [[0.46, 0.68], [0.74, 0.76], [0.6, 0.64]], '#8fb23c'); // prettier-ignore
  b.vase(3, 1.24, 0.1, [[0.13, 0], [0.32, 0.36], [0.33, 0.62], [0.19, 0.92], [0.17, 1.04], [0.22, 1.1]], '#d98a55');
  for (const [x, h, c] of [[1.72, 0.8, '#d9b83a'], [1.98, 0.94, '#a9b03c']]) b.vase(2, x, 0.1, [[0.1, 0], [0.1, h * 0.58], [0.04, h * 0.76], [0.04, h]], c), b.f(3, rect(x - 0.1, 0.1 + h * 0.18, x + 0.1, 0.1 + h * 0.42), '#fff6e4'), b.f(3, rect(x - 0.045, 0.1 + h, x + 0.045, 0.16 + h), '#a4623f'); // prettier-ignore
}
/** the café on the square: its machine, cups, a cake under glass */
export function coffee(out, q, z) {
  const b = brush(out, q, z);
  // boards as high as one sits, and a round mirror over the cake
  b.f(0.5, rect(0, 0.5, 2.6, 0.92), '#2f7a68'), b.f(0.8, rect(0, 0.92, 2.6, 0.97), BRASS), b.f(1, disc(1.98, 1.36, 0.33, 20), BRASS), b.f(1.5, disc(1.98, 1.36, 0.28, 20), '#bfe0ea'), b.f(2, [[1.78, 1.27], [1.9, 1.2], [2.16, 1.5], [2.04, 1.57]], '#ffffff');
  b.f(1, rect(0, 0, 2.6, 0.42), '#8a4a3c'), b.f(1.5, rect(0, 0.42, 2.6, 0.5), '#fff1d6');
  b.f(2, rect(0.24, 0.5, 1.36, 1.22), HUE.red), b.f(2.5, rect(1.1, 0.5, 1.36, 1.22), tone(HUE.red, -0.2)), b.f(3, rect(0.34, 0.56, 1.26, 0.86), '#4a2a45'), b.f(3, rect(0.18, 1.22, 1.42, 1.3), BRASS), b.f(3, rect(0.3, 0.98, 1.3, 1.1), '#fff1d6'); // prettier-ignore
  for (const x of [0.56, 1.04]) b.f(3.5, rect(x - 0.09, 0.78, x + 0.09, 0.9), '#cfdbe8'), b.f(4, [[x - 0.06, 0.56], [x + 0.06, 0.56], [x + 0.085, 0.69], [x - 0.085, 0.69]], '#ffffff'); // prettier-ignore
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) b.f(3 + j, [[0.36 + i * 0.25, 1.3 + j * 0.1], [0.5 + i * 0.25, 1.3 + j * 0.1], [0.53 + i * 0.25, 1.41 + j * 0.1], [0.33 + i * 0.25, 1.41 + j * 0.1]], (i + j) % 2 ? '#ffffff' : '#bfe0ea'); // prettier-ignore
  b.f(2, rect(1.93, 0.5, 2.03, 0.72), '#fff6e4'), b.o(2.5, 1.98, 0.72, 0.38, '#e8dcd0', 0.07), b.f(3, rect(1.7, 0.74, 2.26, 0.92), '#ffd060'), b.f(3.5, rect(1.7, 0.9, 2.26, 0.97), '#fff6e4'), b.f(3.5, rect(2.08, 0.74, 2.26, 0.9), '#e0a840'); // prettier-ignore
}
