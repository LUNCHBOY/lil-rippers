// The two long walls of the food court are painted: the red desert in the south, the snow in the north. Large calm shapes in the colours of
// the plaster, so that the signs under them stay the loudest thing. Flat on the wall, layer over layer. Pure, runs in node.
import { disc, rect } from '../kit/draw.js';
import { face } from './hall.js';
import { FOODS as F, roofAt } from './plan.js';
const { min } = Math;
/** from left to right along the wall, first [x, y], then the lower edge: columns of paint */
const under = (pts, foot) => pts.slice(1).map((p, i) => [[pts[i][0], foot], pts[i], p, [p[0], foot]]);
/** a band between two lines of as many points */
const band = (a, b) => a.slice(1).map((p, i) => [a[i], p, b[i + 1], b[i]]);
const between = (a, b, k) => a.map(([x, y], i) => [x + (b[i][0] - x) * k, y + (b[i][1] - y) * k]);
/** paints a list of shapes, the k-th layer of the wall s (-1 north, 1 south) */
const painter = (out, s) => {
  const z = s < 0 ? F.z0 : F.z1,
    eye = [18, 2, (F.z0 + F.z1) / 2];
  return (k, c, shapes) => {
    for (const q of shapes) face(out, q.map(([x, y]) => [x, min(y, roofAt(x) - 0.03), z - s * (0.006 + k * 0.007)]), eye, c, { m: 'mark' });
  };
};
/** steps of rock: [from, to, height], with a little slope on each side */
const mesa = (list, foot) => list.map(([a, b, y, lean = 0.35]) => [[a, foot], [a + lean, y], [b - lean, y], [b, foot]]);
/** y: where the wall over the shops begins */
export function murals(out, y) {
  const S = painter(out, 1),
    N = painter(out, -1),
    foot = 1.07;
  // the desert: a low sun, three rows of rock, and the arch that stands on every plate in this state
  S(0, '#fbe3a4', [disc(8.3, 3.3, 2.7, 28).filter(([, v]) => v > foot)]);
  S(0, '#f9d9a0', under([[11.3, 4.5], [14, 4.7], [19, 4.5], [24, 4.9], [F.x1, 4.7]], y));
  S(1, '#ffd98a', [disc(8.3, 3.45, 1.45, 28)]);
  S(2, '#fbe9c0', [[[13.2, 5.62], [17.4, 5.7], [16.9, 5.86], [14.1, 5.8]], [[21.8, 6.2], [26.6, 6.3], [25.9, 6.52], [22.9, 6.42]], [[27.9, 6.6], [31.1, 6.66], [30.7, 6.82], [28.6, 6.78]]]); // prettier-ignore
  S(1, '#edc39c', mesa([[11.2, 13.4, 5.0], [12.9, 14.6, 4.6], [16.2, 20.4, 5.35, 0.5], [19.6, 22.6, 4.85], [25.4, 26.5, 5.9, 0.2], [26.9, 27.7, 5.6, 0.16], [28.2, F.x1, 5.1]], y)); // prettier-ignore
  S(2, '#dfa283', mesa([[13.8, 16.9, 4.75], [21.6, 25.2, 5.5, 0.6], [24.6, 27.4, 4.6], [29.2, F.x1, 5.9, 0.4]], y));
  S(3, '#f0bc93', [[[14.2, 4.75], [14.9, 4.75], [14.6, y], [13.95, y]], [[22.25, 5.5], [23.3, 5.5], [22.8, y], [21.75, y]], [[29.65, 5.9], [30.2, 5.9], [29.9, y], [29.35, y]]]); // prettier-ignore
  S(4, '#cb8474', under([[11.6, 3.7], [13, 4.0], [15.4, 3.75], [18.2, 4.15], [20.8, 3.8], [24, 4.1], [27.2, 3.8], [F.x1, 4.2]], y));
  // the arch: the sunlit side, the side in the shade, and the layers in its stone
  const O = [[5.2, foot], [5.5, 2.4], [5.35, 3.6], [5.7, 4.65], [6.7, 5.4], [8.1, 5.72], [9.45, 5.5], [10.5, 4.85], [11.05, 3.6], [10.85, 2.3], [11.35, foot]], // prettier-ignore
    I = [[6.75, foot], [6.6, 2.3], [6.72, 3.3], [7.05, 3.95], [7.6, 4.4], [8.3, 4.58], [9.05, 4.4], [9.62, 3.95], [9.95, 3.2], [10.05, 2.2], [9.8, foot]]; // prettier-ignore
  S(2, '#e2a07c', under([[F.x0 + 0.3, 1.5], [6.4, 1.75], [8.2, 1.55], [10, 1.8], [11.6, 1.5]], foot));
  S(3, '#d98a68', band(O, I));
  S(4, '#b8656a', band(between(I, O, 0.34), I).slice(3));
  S(4, '#eba983', band(O, between(O, I, 0.22)).slice(0, 5));
  S(5, '#a9596a', under([[F.x0 + 0.2, 1.2], [5.9, 1.42], [7.2, 1.24], [9.6, 1.22], [10.8, 1.44], [11.6, 1.26]], foot));
  // the snow: far ridges, two great peaks with their shadows, a dark wood along the foot
  const peak = (x, h, a, b, k) => {
    N(k, '#a99fc9', [[[x - a, y], [x, h], [x + b, y]]]);
    N(k + 1, '#fff4e2', [[[x - a * 0.52, h - (h - y) * 0.52], [x, h], [x - a * 0.04, h - (h - y) * 0.44], [x - a * 0.2, h - (h - y) * 0.34]], [[x, h], [x + b * 0.2, h - (h - y) * 0.2], [x + b * 0.03, h - (h - y) * 0.3]]]); // prettier-ignore
    N(k + 1, '#c4bbdc', [[[x - a, y], [x - a * 0.52, h - (h - y) * 0.52], [x - a * 0.2, h - (h - y) * 0.34], [x - a * 0.34, y]]]);
  };
  N(0, '#e6d3c6', under([[F.x0, 4.6], [6.6, 5.2], [8.2, 4.7], [10.6, 5.5], [12.6, 4.8], [15, 5.3], [17.4, 4.7], [20, 5.6], [22.2, 4.9], [24.6, 5.5], [27.4, 5.0], [F.x1, 5.9]], y)); // prettier-ignore
  peak(9.2, 5.9, 3.6, 3.2, 1);
  peak(18.4, 6.45, 4.4, 4.6, 1);
  peak(27.2, 7.05, 4.6, 4.2, 1);
  N(3, '#8d86ba', under([[F.x0, 3.9], [7, 4.15], [10.4, 3.75], [13.6, 4.3], [16.6, 3.8], [21, 4.2], [24.4, 3.8], [28, 4.3], [F.x1, 4.0]], y));
  const firs = [[5.6, 1.0], [6.3, 1.35], [6.95, 0.95], [12.8, 1.1], [13.5, 1.5], [14.25, 1.15], [21.2, 1.0], [21.9, 1.4], [22.7, 1.7], [23.4, 1.1], [29.4, 1.2], [30.1, 1.7], [30.8, 1.3]]; // prettier-ignore
  N(4, '#5f6399', firs.flatMap(([x, h]) => [0, 1].map((i) => [[x - 0.3 * h * (1 - i * 0.35), y + h * (0.12 + i * 0.36)], [x, y + h * (0.72 + i * 0.36)], [x + 0.3 * h * (1 - i * 0.35), y + h * (0.12 + i * 0.36)]]))); // prettier-ignore
  N(4, '#5f6399', [rect(F.x0, y, F.x1, y + 0.2)]);
}
