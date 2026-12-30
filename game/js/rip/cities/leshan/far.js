// What one sees and never gets to: the hill over the village, trees on every edge, the other shore with its town, hills behind hills.
import { hills } from '../kit/ground.js';
import { dice, tone } from '../kit/draw.js';
import { grid, hash, noise, boulder } from './rock.js';
import { bamboo } from './grow.js';
import { C } from './look.js';
import { Y } from './plan.js';
const { sin, cos, PI, max, min, abs } = Math;
/** the crown of a wood seen from far away: lumps of leaves close together. list: [x, y, z, r] */
function wood(out, list, seed, o = {}) {
  const r = dice(seed);
  for (const [x, y, z, k] of list) {
    const c = r.of(o.cs || [C.leaf, C.dark, '#5d8a42', '#6f9444', C.dark]);
    out.leaves([x, y, z], k, { m: 'leaf', c, top: tone(c, 0.22), low: C.dark, flat: 0.8 + 0.3 * r(), seg: 8, rings: 5, tufts: 8, rag: 0.24, dabs: o.dabs ?? 5, s: null, seed: r() * 90 }); // prettier-ignore
  }
}
/** the ground a wood stands on, a slope from a line of points up to the line behind. A, B: [[x, y, z], ..] of the same length */
const slope = (out, A, B, c = C.leaf, m = 4) => {
  const n = A.length - 1,
    at = (P, u) => { const i = max(0, min(n - 1, Math.floor(u * n))), f = u * n - i; return P[i].map((v, k) => v + (P[i + 1][k] - v) * f); }; // prettier-ignore
  grid(out, (u, v) => { const a = at(A, u), b = at(B, u), s = sin(max(0, min(1, v)) * PI * 0.5); return [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * v]; }, n * 3, m, { m: 'ground', c: (u, v, p) => (noise(p[0] * 0.2, p[2] * 0.2, 5) > 0.5 ? c : tone(c, 0.12)), flip: 0 }); // prettier-ignore
};
export function woods(out) {
  const r = dice(71),
    up = (x0, x1, y, z, n, k, dy = 0, dz = 0) => Array.from({ length: n }, (_, i) => { const t = (i + 0.5 + 0.5 * (r() - 0.5)) / n; return [x0 + (x1 - x0) * t, y + dy * r() + k * 0.4, z + dz * r(), k * (0.75 + 0.5 * r())]; }); // prettier-ignore
  // over the village
  slope(out, [[36, 12.6, -11], [45, 7.8, -13], [55, 7.8, -13.4], [67, 7.8, -13.4], [74, 14.6, -8]], [[34, 26, -32], [46, 25, -36], [58, 23, -38], [72, 22, -36], [92, 21, -20]]); // prettier-ignore
  slope(out, [[66.4, 14.6, -12], [66.4, 14.6, 0], [67.2, 14.6, 9], [67, 14.6, 16], [71, 14.6, 25], [73, 14.6, 37]].reverse(), [[88, 25, -20], [90, 24, -2], [92, 23, 10], [92, 22, 22], [94, 19, 32], [96, 15, 44]].reverse()); // prettier-ignore
  wood(out, [...up(40, 66, 11, -17, 9, 2.4, 2, -2), ...up(38, 72, 17, -24, 9, 3.2, 3, -4), ...up(40, 80, 22, -33, 8, 4.0, 3, -3), ...up(69, 74, 17, -8, 3, 2.6, 2, 6)], 3); // prettier-ignore
  wood(out, [[70, 17, 4, 2.6], [71, 18, 10, 2.8], [72, 17, 17, 2.6], [76, 18, 23, 3.0], [78, 17, 31, 3.0], [78, 22, 4, 3.6], [82, 22, 14, 3.8], [84, 20, 26, 3.6]], 4);
  // on the great hill: along its edge as one sees it from below, and behind the temple
  wood(out, [...up(-40, -27, 43.5, -11.5, 5, 2.6, 1.5, -3), ...up(-38, -14, 39.6, -27, 7, 3.0, 2.4, -3), ...up(14, 23, 39.6, -28, 4, 2.6, 2, -3), ...up(-34, 24, 43.5, -42, 12, 4.2, 3, -3)], 5); // prettier-ignore
  wood(out, [[-32, 43, -7, 2.2], [-37, 44, -6.5, 2.8], [26, 29.5, -30, 2.6], [31, 29, -31, 2.8], [36, 26, -28, 2.6]], 6);
}
export function shore(out) {
  hills(out, [[210, 34, '#c3cfc8', 3], [170, 24, '#adc0b6', 7], [138, 15, '#93ae9f', 11]], { x: 0, z: 20 });
  // flat country between the hills, as far as one sees from the cliff
  for (const [a, b, c, d] of [[-900, 900, 130, 900], [-900, 900, -900, -120], [-900, -130, -120, 130], [130, 900, -120, 130]]) out.poly([[a, -0.7, d], [b, -0.7, d], [b, -0.7, c], [a, -0.7, c]], { m: 'ground', c: '#b9c8bf', s: null }); // prettier-ignore
  // the other shore: a long bar of sand, reeds, willows, and the town behind them, with its lights still on in the haze
  const r = dice(33);
  out.poly([[-150, 0.35, 96], [-40, 0.6, 88], [40, 0.6, 92], [150, 0.35, 98], [170, 1.2, 130], [-170, 1.2, 130]].reverse().map((p) => p), { m: 'ground', c: '#cdbf98', s: null, two: 1 }); // prettier-ignore
  for (let i = 0; i < 26; i++) {
    const x = -140 + i * 11 + r() * 6,
      z = 99 + r() * 12,
      k = 3 + r() * 2.6;
    out.leaves([x, 1 + k * 0.5, z], k, { m: 'leaf', c: i % 3 ? '#8aa886' : '#9ab38a', top: '#b3c49a', low: '#7c9a86', flat: 0.8, seg: 7, rings: 4, tufts: 5, rag: 0.24, dabs: 0, s: null, seed: i }); // prettier-ignore
  }
  for (let i = 0; i < 22; i++) {
    const x = -96 + i * 9.4 + r() * 5,
      h = 7 + r() * 17 * (1 - abs(i - 11) / 16),
      w = 4.5 + r() * 4,
      z = 122 + r() * 12,
      c = r.of(['#d3cfc8', '#c4ccc9', '#d8cbb9', '#bcc6c8']);
    out.box([x, h / 2, z], [w, h, 5], { m: 'wall', c, s: null, skip: 'yzxX' });
    for (let j = 0; j < h / 2.2 - 1; j++) out.poly([[x - w * 0.4, 1.8 + j * 2.2, z - 2.52], [x + w * 0.4, 1.8 + j * 2.2, z - 2.52], [x + w * 0.4, 2.8 + j * 2.2, z - 2.52], [x - w * 0.4, 2.8 + j * 2.2, z - 2.52]].reverse(), { m: 'wall', c: j % 3 === i % 3 ? '#ecd9b0' : '#a9b8bd', s: null }); // prettier-ignore
  }
}
/** the river's floor: solid, one can wade on it. Darker where it is deep */
export function bed(out) {
  const y = Y.bed;
  out.poly([[-60, y, 60], [80, y, 60], [80, y, -30], [-60, y, -30]], { m: 'ground', c: C.bed, s: null });
  // solid where there is water over it: inside the hill there is no floor
  for (const [a, b, z] of [[-60, -25, 11.5], [-25, 12, 15], [12, 16.6, 11.5], [16.6, 23.2, 4.9], [23.2, 38.4, -26.5], [38.4, 80, 10.5]]) out.skin([[a, y, 60], [b, y, 60], [b, y, z], [a, y, z]], [0, 1, 2, 0, 2, 3], { s: 'river' }); // prettier-ignore
  // further out nobody comes, but from the cliff one looks down there: as far as the water goes (river.js)
  for (const [a, b, c, d] of [[-230, -60, 14, 150], [80, 280, 14, 150], [-60, 80, 60, 150], [-60, 80, -96, -30]]) out.poly([[a, y, d], [b, y, d], [b, y, c], [a, y, c]], { m: 'ground', c: C.bed, s: null }); // prettier-ignore
}
