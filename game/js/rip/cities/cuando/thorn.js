// The fence round the camp: withies woven between stakes, as everybody makes it here. Behind it the bushes have grown through and hang over, and on top
// lie boughs with long white thorns, against the goats.
import { dice, tone } from '../kit/draw.js';
import { C } from './look.js';
const { sin, round } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  T = (c, o) => ({ m: 'thin', c, s: null, ...o }),
  WOOD = [C.bark3, '#b48a68', '#86685c', '#a88a78', '#c29a70'];
/** along x from 0 to L; its woven side looks to -z, into the camp. wide: how broad a bush is along the world's x and z, which plants keep to */
export function thorns(out, L, seed, wide) {
  const r = dice(seed),
    n = round(L / 0.62),
    at = (i) => (L * i) / n,
    Z = -0.36,
    high = (x) => 0.78 + 0.1 * sin(x * 0.9 + seed) + 0.05 * sin(x * 2.3);
  for (let i = 0; i <= n; i++) out.rod([at(i), -0.1, Z], [at(i) + r.in(-0.05, 0.05), high(at(i)) + r.in(0.04, 0.2), Z], 0.032, W(WOOD[(i * 2) % 5], { r2: 0.024, seg: 6 })); // prettier-ignore
  // the withies go in and out between the stakes, two spans at a time, thick end over thin end
  const rows = 8;
  for (let j = 0; j < rows; j++) {
    let k = WOOD[j % 5];
    for (let i = 0; i < n; i++) {
      const p = (q) => [at(q), 0.07 + (j / rows) * high(at(q)) + 0.018 * sin(q * 2.1 + j), Z + ((q + j) % 2 ? 0.05 : -0.05)];
      if ((i + j * 3) % 5 === 0) k = WOOD[(i + j) % 5];
      out.rod(p(i), p(i + 1), 0.045, (j % 3 ? T : W)(k, { r2: 0.041, seg: 4, open: 1 })); // every third throws the shadow for all
    }
  }
  // the bushes, in groups, high and low, with room between them
  for (let x = 0.7, i = 0; x < L - 0.5; i++) {
    const h = [1.45, 1.1, 1.25][i % 3] * r.in(0.92, 1.08);
    out.plant({ kind: 'bush', at: [x, -0.1, 0.16], size: [wide[0] * 0.82, h, wide[1] * 0.82], color: ['#98945a', '#878a4c', '#a89c5c'][i % 3], color2: '#d0bd70', share: 0.36, seed: seed * 40 + i, dab: 0.22 }); // prettier-ignore
    x += i % 3 === 2 ? r.in(2.6, 3.4) : r.in(1.25, 1.6);
  }
  // boughs with thorns, one over the other along the top
  const m = round(L / 1.15);
  for (let i = 0; i < m; i++) {
    const x = (L * (i + 0.5)) / m,
      s = i % 2 ? 1 : -1,
      l = r.in(0.7, 1.05),
      y = high(x),
      P = [[x - s * l, y - 0.12, Z + 0.1], [x - s * l * 0.2, y + 0.08, Z + r.in(-0.02, 0.14)], [x + s * l * 0.6, y + r.in(0.12, 0.24), Z + r.in(0, 0.2)], [x + s * l * 1.1, y + r.in(0.3, 0.46), Z + 0.14]], // prettier-ignore
      c = WOOD[(i + 2) % 5];
    for (let j = 0; j < 3; j++) {
      const [a, b] = [P[j], P[j + 1]];
      out.rod(a, b, 0.032 - j * 0.009, T(c, { r2: 0.023 - j * 0.009, seg: 5, open: 1 }));
      for (const t of [0.25, 0.7])
        for (const k of [-1, 1]) {
          const p = [0, 1, 2].map((q) => a[q] + (b[q] - a[q]) * t);
          out.poly([[p[0] - 0.014, p[1], p[2]], [p[0] + 0.014, p[1], p[2]], [p[0] + s * 0.05, p[1] + 0.09 + (k > 0 ? 0.05 : -0.02), p[2] + k * 0.07]], T(C.cream, { two: 1 })); // prettier-ignore
        }
    }
    out.rod(P[1], [P[1][0] + s * 0.16, P[1][1] + 0.3, P[1][2] - 0.05], 0.014, T(tone(c, -0.1), { r2: 0.005, seg: 4, open: 1 }));
  }
}
