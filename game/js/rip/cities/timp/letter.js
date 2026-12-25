// The great white letter on the open slope: stones laid close, whitewashed again and again, as wide as a house and three times as tall. It lies on
// the slope and one can run about on it. As in the valley where it belongs: thick strokes, slabs across its three ends, taller than wide by 2.9.
import { dice } from '../../../map/shape.js';
import { SLOPE, onSlope, H } from './beds.js';
import { rock, pebbles, drift } from './nature.js';
const { hypot, sin, max } = Math;
/** its outline as one looks up at it, from the lower left corner round to the right. x: -0.5..0.5 of its width, y: 0..1 of its height */
const RIGHT = [[0, 0], [0.31, 0], [0.31, 0.1], [0.135, 0.1], [0.135, 0.405], [0.4, 0.895], [0.5, 0.895], [0.5, 1], [0.09, 1], [0.09, 0.895], [0.15, 0.895], [0, 0.585]]; // prettier-ignore
export const LETTER = [...RIGHT.slice(1), ...RIGHT.slice(1, -1).reverse().map(([x, y]) => [-x, y])]; // prettier-ignore
/** how it lies on the slope: metres from the foot of the slope to the foot of the letter, its height and width along the slope */
export const LAY = { from: 0.7, tall: 24.2, wide: 24.2 / 2.9 };
const inside = (P, x, y) => {
  let odd = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) odd = !odd; // prettier-ignore
  return odd;
};
/** the part of a polygon on one side of a line of constant x (k 0) or y (k 1) */
const cut = (P, k, v, side) => {
  const R = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], p = (a[k] - v) * side, q = (b[k] - v) * side; // prettier-ignore
    if (p >= 0) R.push(a);
    if (p > 0 !== q > 0 && p !== q) { const t = p / (p - q); R.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } // prettier-ignore
  }
  return R;
};
/** simple convex pieces of it, so that the stones can be cut out of them: foot, stem, both arms, three slabs */
const PARTS = [
  [[-0.31, 0], [0.31, 0], [0.31, 0.1], [-0.31, 0.1]],
  [[-0.135, 0.1], [0.135, 0.1], [0.135, 0.405], [0, 0.585], [-0.135, 0.405]],
  [[0.135, 0.405], [0.4, 0.895], [0.15, 0.895], [0, 0.585]],
  [[-0.135, 0.405], [0, 0.585], [-0.15, 0.895], [-0.4, 0.895]],
  [[0.09, 0.895], [0.5, 0.895], [0.5, 1], [0.09, 1]],
  [[-0.5, 0.895], [-0.09, 0.895], [-0.09, 1], [-0.5, 1]],
]; // prettier-ignore
const UP = 0.07; // it is that thick
export function letter(out) {
  const { long, a, b, l } = SLOPE,
    { from, tall, wide } = LAY,
    n = [(-(b[2] - a[2]) / long) * SLOPE.d[0], l / long, (-(b[2] - a[2]) / long) * SLOPE.d[1]], // straight out of the slope
    at = (x, y, up) => { const [X, Z, Y] = onSlope(x, (from + y) / long); return [X + n[0] * up, Y + n[1] * up, Z + n[2] * up]; }, // prettier-ignore
    // painted by hand: its edge wanders by a hand's width
    hand = ([u, v]) => { const x = u * wide, y = v * tall; return [x + 0.09 * sin(y * 1.9 + x) + 0.05 * sin(y * 4.3), y + 0.08 * sin(x * 2.3 + y * 0.4)]; }, // prettier-ignore
    W = (c, o) => ({ m: 'ground', c, s: null, ...o });
  // its face, in fields: whitewash of many summers, some of them a little warmer
  const NX = 6, NY = 17, q = dice(6), C = ['#fbfcff', '#f3f5ff', '#ffffff', '#f6f3f4']; // prettier-ignore
  for (const P of PARTS)
    for (let i = 0; i < NX; i++)
      for (let j = 0; j < NY; j++) {
        let R = P;
        for (const [k, v, s] of [[0, i / NX - 0.5, 1], [0, (i + 1) / NX - 0.5, -1], [1, j / NY, 1], [1, (j + 1) / NY, -1]]) R = cut(R, k, v, s); // prettier-ignore
        // no corner twice and none in the middle of a side: a face that begins with those has no direction and turns black
        R = R.filter((p, k) => hypot(p[0] - R.at(k - 1)[0], p[1] - R.at(k - 1)[1]) > 1e-5);
        R = R.filter((p, k) => { const a = R.at(k - 1), b = R[(k + 1) % R.length]; return Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) > 1e-7; }); // prettier-ignore
        if (R.length < 3) continue;
        const T = R.map(hand).map(([x, y]) => at(x, y, UP));
        out.poly(T, W(C[(i * 5 + j * 3 + ((i * j) % 3)) % 4]));
        out.skin(T, T.slice(2).flatMap((_, k) => [0, k + 1, k + 2]), { s: 'rock' }); // prettier-ignore
      }
  // the rim one sees from the side, and in front of it the shadow it throws
  const L = LETTER.flatMap((p, i) => {
    const r = LETTER[(i + 1) % LETTER.length], m = max(1, Math.round(hypot((r[0] - p[0]) * wide, (r[1] - p[1]) * tall) / 1.2)); // prettier-ignore
    return Array.from({ length: m }, (_, k) => [p[0] + ((r[0] - p[0]) * k) / m, p[1] + ((r[1] - p[1]) * k) / m]);
  }).map(hand); // prettier-ignore
  L.forEach((p, i) => {
    const r = L[(i + 1) % L.length];
    out.poly([at(...p, -0.02), at(...r, -0.02), at(...r, UP), at(...p, UP)], W('#cbbfd6', { two: 1 }));
    // loose stones along it, where the paint has run
    if (i % 2) return;
    const e = [r[1] - p[1], p[0] - r[0]], m = hypot(...e) || 1, s = q.in(0.08, 0.2), g = at(p[0] + (e[0] / m) * s * 0.7, p[1] + (e[1] / m) * s * 0.7, -0.03); // prettier-ignore
    out.lathe(g, [[s, 0], [s * 0.85, s * 0.6], [0, s * 0.8]], { m: 'wall', c: i % 3 ? '#fff6e8' : '#d2b99c', s: null, seg: 6, flat: 1, turn: i }); // prettier-ignore
  });
  // courses of stone, just to be seen from near
  for (let k = 0; k < 90; k++) {
    const x = q.in(-0.48, 0.48), y = q.in(0.01, 0.99), w = q.in(0.02, 0.055); // prettier-ignore
    if (!inside(LETTER, x - w, y) || !inside(LETTER, x + w, y) || !inside(LETTER, x, y + 0.012) || !inside(LETTER, x, y - 0.012)) continue;
    const [X, Y] = [x * wide, y * tall], e = w * wide; // prettier-ignore
    out.poly([at(X - e, Y, UP + 0.004), at(X, Y - 0.035, UP + 0.004), at(X + e, Y + 0.01, UP + 0.004), at(X, Y + 0.02, UP + 0.004)], { m: 'mark', c: k % 3 ? '#e3d6d8' : '#e9d3b4', s: null, two: 1 }); // prettier-ignore
  }
}
/** brush on the slope beside it, and what stands at its foot and at its top: a bench each, for those who have run up */
export function besides(out) {
  const q = dice(31);
  for (let i = 0; i < 30; i++) {
    const t = q.in(0.05, 0.96), k = i % 2 ? 1 : -1, s = k * q.in(4.7, 5.3), [x, z, y] = onSlope(s, t), h = q.in(0.45, 0.95); // prettier-ignore
    out.plants.push({ kind: 'bush', at: out.P(x, y - 0.1, z), size: [h * 1.5, h, h * 1.4], color: ['#8a9348', '#a8923e', '#b8703a', '#6f8448'][i % 4], color2: '#d9b04a', share: 0.35, seed: i + 5, far: 1, dab: 0.16 }); // prettier-ignore
  }
  bench(out, 18.9, H[1], -23.0, 1.02 + Math.PI);
  bench(out, -1.2, H[6], -35.9, 1.02);
  rock(out, 19.6, -28.4, 1.5, 0.9, 1.2, { y: H[1], seed: 4, moss: 1 });
  rock(out, 3.7, -40.2, 1.6, 0.8, 1.2, { y: H[6], seed: 9 });
  pebbles(out, 16.6, -24.0, 1.5, 10, { y: H[1] });
  pebbles(out, -0.6, -36.6, 1.4, 9, { y: H[6] });
  drift(out, 'sunflower', 14.0, -23.0, 0.8, 0.6, 12);
  drift(out, 'paintbrush', -3.6, -31.0, 0.6, 1.0, 12);
}
/** half a log on two stones, its front to +z turned by yaw */
function bench(out, x, y, z, yaw) {
  out.in(x, y, z, yaw, (p) => {
    for (const s of [-1, 1]) p.box([s * 0.62, 0.17, 0], [0.26, 0.34, 0.34], { m: 'wall', c: '#b99a86', s: 'rock' });
    p.box([0, 0.4, 0], [1.75, 0.12, 0.42], { m: 'wall', c: '#c98f58', s: 'log' });
    p.box([0, 0.72, -0.24], [1.7, 0.2, 0.06], { m: 'wall', c: '#b9784a', s: 'log', pitch: -0.15 });
    for (const s of [-1, 1]) p.box([s * 0.6, 0.55, -0.2], [0.09, 0.5, 0.06], { m: 'wall', c: '#7a4c3a', s: null, pitch: -0.15 });
  });
}
