// The meadow over the camp: five kinds of flowers in fields of colour, the creek in the middle, big blocks at the foot of the cliffs for those who
// would rather climb, and a place to jump from.
import { rock, drift, grass, log, pebbles, cairn } from './nature.js';
import { post } from './camp.js';
import { sign } from './signs.js';
import { H, TONGUE, onLine, level, cutAt } from './beds.js';
import { TRAIL } from './plan.js';
const { PI } = Math;
/** no flower on the trail, in the snow, in the water, over an edge */
const keep = (bed) => (x, z) => onLine(TRAIL, x, z)[0] > 1.0 && cutAt(x, z)[0] > 0.12 && level(x, z) === bed;
export function flowers(out) {
  const k = keep(2),
    F = (kind, x, z, a, b, n) => drift(out, kind, x, z, a, b, n, { keep: k, k: 1.35 });
  // fields, each with its own colour, that run into each other
  F('lupine', 14.6, 0.2, 1.9, 3.6, 95);
  F('paintbrush', 8.6, 3.6, 1.9, 3.0, 100);
  F('sunflower', 14.4, 7.8, 1.9, 2.6, 80);
  F('bluebell', 9.0, -1.6, 1.8, 1.4, 55);
  F('columbine', 7.6, -7.6, 1.4, 1.8, 42);
  F('paintbrush', 14.6, -8.8, 1.7, 1.9, 60);
  F('sunflower', 11.6, -11.0, 2.0, 1.4, 45);
  F('lupine', 7.2, 8.0, 1.0, 1.6, 34);
  F('bluebell', 13.0, -3.0, 1.5, 0.6, 26);
  F('columbine', 15.0, 11.4, 1.2, 1.2, 26);
  for (const [x, z, w, d, n, c, c2] of [[14.4, 0.8, 4.0, 7, 60, '#7f9f45', '#a9b858'], [8.2, 3.2, 4, 7, 50, '#8fa94a', '#c8bd5e'], [14, 8.6, 4.4, 5, 44, '#98a94c', '#d8c462'], [8.8, -8.4, 4, 5, 34, '#7f9f45', '#b5b858'], [14.6, -9.2, 4, 4.5, 34, '#8fa94a', '#c8bd5e']]) grass(out, x, z, w, d, n, { y: H[2], h: 0.42, c, c2 }); // prettier-ignore
}
export function meadow(out) {
  // the board with the five kinds
  out.in(13.3, H[2], 2.6, -PI / 2 - 0.15, (q) => {
    for (const x of [-0.42, 0.42]) q.rod([x, -0.1, 0], [x, 1.02, 0], 0.035, { m: 'wall', c: '#7a4c3a', s: 'log', seg: 6 });
    sign(q, 'kinds', 0, 1.12, 0.06, 1.05, { board: '#5f3a30', t: 0.04, edge: 0.025 });
  });
  post(out, 13.4, 11.4, H[2], 1.9, [['to-lake', PI + 0.4, 1.05], ['to-camp', -0.35, 1.05]]);
  // a place to jump from: it says so
  post(out, 16.2, -8.0, H[2], 1.3, [['jump', PI / 2 + 0.2, 0.86]]);
  // what one can climb: blocks against the foot of each cliff, one higher than the other
  for (const [x, z, w, h, d, y] of [
    // camp to the first ledge
    [21.6, 3.6, 1.9, 1.35, 1.6, 0], [21.5, -11.0, 1.8, 1.3, 1.6, 0],
    // the ledge to the meadow
    [17.8, 4.6, 1.6, 1.45, 1.4, H[1]], [17.9, -9.4, 1.5, 1.4, 1.4, H[1]],
    // the meadow to the lake, in two steps
    [5.9, 1.8, 2.0, 1.4, 1.8, H[2]], [5.6, -9.4, 1.9, 1.35, 1.7, H[2]],
  ]) rock(out, x, z, w, h, d, { flatTop: 1, seed: x * 2 + z, y, moss: 1 }); // prettier-ignore
  for (const [x, z, w, h, d] of [[15.9, 3.0, 1.2, 0.6, 1.0], [16.2, 12.6, 1.6, 0.9, 1.3], [6.6, 11.8, 1.4, 0.8, 1.2], [9.4, -13.0, 1.4, 0.7, 1.1], [15.6, -13.0, 1.7, 1.0, 1.4], [6.7, -2.4, 1.1, 0.55, 0.9]]) rock(out, x, z, w, h, d, { seed: x - z, moss: h > 0.85 }); // prettier-ignore
  log(out, [8.6, 6.4], [6.8, 5.0], 0.24, { seat: 1 });
  cairn(out, 9.3, -11.4, 0.85);
  pebbles(out, 9.4, -4.9, 1.2, 10);
  pebbles(out, 13.4, -4.4, 1.2, 8);
  pebbles(out, TONGUE[6][0], TONGUE[6][1], 1.3, 9);
}
