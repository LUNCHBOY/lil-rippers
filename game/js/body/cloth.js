// Patterns for cloth, in any two colours: on a whole garment (fabrics.js, look.top.fabric 'cloth:check:#ffffff:#2450d8') and on the shirt
// under an open jacket (prints.js, print 'bands' and so on, inks: [pattern, ground]). Plain data, large enough to read from across a street.
//   weave(kind, pen, ground, ink, [x0, x1, y0, y1])     pen: poly(colour, [[x, y]...]), disc(colour, x, y, rx, ry, turn). Metres
export const CLOTHS = { bands: 'Stripes', pins: 'Pinstripes', check: 'Check', plaid: 'Plaid', dots: 'Dots', flowers: 'Flowers' };
/** and what else a shirt under a jacket can have */
export const UNDER = { ...CLOTHS, tie: 'Tie' };
const num = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)),
  half = (a, b, k = 0.5) => '#' + num(a).map((v, i) => Math.round(v + (num(b)[i] - v) * k).toString(16).padStart(2, '0')).join(''); // prettier-ignore
/** every so far from the middle, so that a front is the same left and right */
const steps = (a, b, d, from = 0) => {
  const l = [];
  for (let v = from + Math.ceil((a - d - from) / d) * d; v < b + d; v += d) l.push(v);
  return l;
};
export function weave(kind, p, ground, ink, [x0, x1, y0, y1]) {
  const box = (c, a, b, d, e) => p.poly(c, [[a, d], [b, d], [b, e], [a, e]]), // prettier-ignore
    across = (c, y, h) => box(c, x0, x1, y - h / 2, y + h / 2),
    down = (c, x, w) => box(c, x - w / 2, x + w / 2, y0, y1);
  box(ground, x0, x1, y0, y1);
  if (kind === 'bands') for (const y of steps(y0, y1, 0.062)) across(ink, y, 0.027);
  if (kind === 'pins') for (const x of steps(x0, x1, 0.03, 0.015)) down(ink, x, 0.007);
  if (kind === 'check' || kind === 'plaid') {
    const d = kind === 'check' ? 0.036 : 0.092,
      w = kind === 'check' ? 0.018 : 0.044,
      soft = half(ground, ink, 0.52),
      X = steps(x0, x1, d),
      Y = steps(y0, y1, d);
    for (const x of X) down(soft, x, w);
    for (const y of Y) across(soft, y, w);
    for (const x of X) for (const y of Y) box(ink, x - w / 2, x + w / 2, y - w / 2, y + w / 2);
    if (kind === 'plaid') {
      const thin = half(ink, '#fff6ea', 0.62);
      for (const x of X) down(thin, x + d / 2, 0.005);
      for (const y of Y) across(thin, y + d / 2, 0.005);
    }
  }
  if (kind === 'tie') {
    const dark = half(ink, '#0a0814', 0.3),
      fold = half(ground, '#8a86a8', 0.42);
    // the collar, the blade, the knot
    for (const s of [-1, 1]) p.poly(fold, [[s * 0.012, 1.232], [s * 0.052, 1.19], [s * 0.074, 1.262], [s * 0.066, 1.262], [s * 0.05, 1.204]]); // prettier-ignore
    p.poly(ink, [[-0.013, 1.215], [0.013, 1.215], [0.034, 0.94], [0, 0.9], [-0.034, 0.94]]); // prettier-ignore
    p.poly(dark, [[-0.013, 1.215], [0.013, 1.215], [0.016, 1.2], [-0.016, 1.197]]); // prettier-ignore
    p.poly(ink, [[-0.023, 1.25], [0.023, 1.25], [0.014, 1.212], [-0.014, 1.212]]); // prettier-ignore
  }
  if (kind === 'dots') steps(y0, y1, 0.034).forEach((y, j) => steps(x0, x1, 0.046, j % 2 ? 0.023 : 0).forEach((x) => p.disc(ink, x, y, 0.0085)));
  if (kind === 'flowers')
    steps(y0, y1, 0.056).forEach((y, j) =>
      steps(x0, x1, 0.074, j % 2 ? 0.037 : 0).forEach((x, i) => {
        const turn = (i * 7 + j * 3) % 5;
        for (let k = 0; k < 5; k++) {
          const a = turn + (k * Math.PI * 2) / 5;
          p.disc(ink, x + 0.0105 * Math.cos(a), y + 0.0105 * Math.sin(a), 0.0105, 0.0072, a);
        }
        p.disc(half(ink, '#ffd56b', 0.8), x, y, 0.0058);
      }),
    );
}
