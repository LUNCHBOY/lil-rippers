// One wedge per bay. The three open bays face the ferry wharf.
import { cloth, dice, disc, flat, floorOn, rect, ring, signer } from '../kit/draw.js';
import { fill, word } from '../kit/signs.js';
import { piece } from '../kit/build.js';
import { region, REGIONS } from '../../tour/cities.js';
import { NEON, BOARDS, glow } from './festival.js';
import { HALL_BENCHES } from './family.js';
import { SCREEN } from './plan.js';
import { bench } from '../kit/things.js';
import { PICTURES, SAIL, SAIL2, sea, strip } from './paint.js';

export const ink = '#202555',
  blue = '#14648a',
  teal = '#16bcb5',
  gold = '#ffbb32',
  red = '#ef4752',
  white = '#fff6db',
  paint = (c, s = null) => ({ m: 'wall', c, s });
const board = (text, w, h, c, bg) => ({
  w,
  h,
  k: 125,
  draw(x, W, H) {
    fill(x, W, H, bg);
    word(x, text, W / 2, H / 2, H * 0.69, c, { max: W * 0.94, space: 0.025 });
  },
});
export const SIGNS = {
  ...BOARDS,
  ...PICTURES,
  hall: board('HALL OF RIPPERS', 9, 1.35, white, ink),
  finals: board('WORLD CHAMPIONSHIP', 7, 0.64, ink, gold),
  ferry: board('SAILPORT   •   FERRIES', 4, 0.56, white, blue),
};
export const sign = signer(SIGNS);

function entry(o) {
  for (const s of [-1, 1]) {
    const x = s * 4.5;
    o.box([x, 2.5, 16.5], [0.65, 5, 0.75], paint(ink, 'stone'));
    for (const y of [0.35, 3.92]) o.box([x, y, 16.5], [0.78, 0.18, 0.87], glow('#ffc65a'));
    for (let j = 0; j < 4; j++) o.box([x, 1 + j * 0.75, 16.9], [0.21, 0.48, 0.04], glow(NEON[(j + 3) % 6]));
    o.rod([x, 5, 16.5], [x, 8, 16.5], 0.056, paint(white));
    cloth(
      o,
      [
        [x, 8, 16.5],
        [x + 1.55, 8, 16.5],
        [x + 1.55, 7.08, 16.5],
        [x, 7.08, 16.5],
      ],
      s < 0 ? red : gold,
      { amp: 0.29 },
    );
  }
  o.box([0, 5.07, 16.5], [10.4, 1.66, 0.78], paint(ink, 'metal'));
  for (const y of [4.26, 5.91]) o.box([0, y, 16.5], [10.65, 0.14, 1], glow('#ffc65a'));
  // bulbs all along the board, as on a fairground
  for (let i = 0; i < 27; i++) for (const y of [4.42, 5.75]) o.ball([-4.94 + i * 0.38, y, 16.93], 0.055, glow(i % 2 ? '#fff0c0' : NEON[i % 6], { seg: 6, rings: 4 })); // prettier-ignore
  sign(o, 'hall', 0, 5.06, 16.92, 9.65);
  sign(o, 'finals', 0, 3.9, 16.86, 6.9, { board: gold });
  // A golden spinning top over the entrance.
  o.lathe(
    [0, 5.96, 16.5],
    [
      [0.09, 0],
      [0.34, 0.45],
      [0.88, 0.74],
      [1.04, 1],
      [1.04, 1.13],
      [0.39, 1.23],
      [0.22, 1.59],
      [0, 1.62],
    ],
    { ...paint(gold), seg: 16 },
  );
  o.lathe(
    [0, 5.96, 16.5],
    [
      [0.91, 0.76],
      [1.06, 0.98],
    ],
    glow('#ff5a6a'),
  );
}

const n = 32,
  step = 360 / n,
  width = Math.tan(Math.PI / n);
/** the bays that have a sail, and its shape: a from side to side (-1..1), t from its rim to its point. lights.js throws pictures on it */
export const SHELLS = Array.from({ length: n - 3 }, (_, j) => j + 2);
export const shell = (i) => (a, t) => {
  const z = 17.9 - 7.1 * t;
  return [a * z * width, 7.75 + 1.55 * t + (0.5 + 0.5 * a * (i % 2 ? 1 : -1)) * (2.25 + 2.9 * Math.sin(t * 2.2)), z];
};
const open = (i) => i === 8 || i === 24;
/** the bays with boards at the foot of the stands (0) or under the roof (1): show.js */
export const bays = (roof) => Array.from({ length: n - 3 }, (_, j) => j + 2).filter((i) => roof || !open(i));
/** who sits in the stands. at: their feet, yaw: towards the bowl */
export function seats() {
  const l = [];
  for (const i of bays(0)) {
    const r = dice(i * 39 + 17),
      c = region(REGIONS[Math.floor((i * REGIONS.length) / n)]).colour,
      a = (i / n) * Math.PI * 2;
    for (let j = 0; j < 5; j++)
      for (let k = -2; k <= 2; k++) {
        // broken up by stairs every fourth section
        if ((i % 4 === 0 && k === 2) || r() < 0.07) continue;
        const z = 10.5 + j * 1.28,
          x = k * z * 0.036 + (r() - 0.5) * 0.08;
        l.push({
          at: [x * Math.cos(a) + z * Math.sin(a), 1.4 + j * 1.14, -x * Math.sin(a) + z * Math.cos(a)],
          yaw: a,
          size: 1.1 + r() * 0.35,
          body: r.of([red, white, gold, teal, c, c, ...NEON]),
          stick: r() < 0.42 ? 1 : 0,
          row: j,
          r: r(),
        });
      }
  }
  return l;
}
/** the bays beside a way in, and which of their sides one walks along */
const GATES = { 2: -1, 30: 1, 7: 1, 9: -1, 23: 1, 25: -1 };
/** the wall along such a way: it follows the steps of the stands, and sails go up it with them. Solid, so that nobody walks into the terraces */
function flank(o, s) {
  const X = (z) => z * width * 1.05 + 0.075,
    Z = [9.82, 11.1, 12.38, 13.66, 14.94, 16.2, 16.98],
    Y = [1.42, 2.56, 3.7, 4.84, 5.98, 7.34],
    put = (l) => (pts, c, k) => { const p = pts.map(([z, y]) => [s * (X(z) + l * 0.012), y, z]); o.poly(s > 0 ? p.reverse() : p, { m: l ? 'mark' : 'wall', c, s: null, ...k }); }, // prettier-ignore
    wave = (a, b, ph) => (z) => a + b * Math.cos(z * 1.9 + ph);
  Y.forEach((y, j) => {
    const [a, b] = [Z[j], Z[j + 1]];
    put(0)(rect(a, 0, b, y), '#24508f');
    put(6)(rect(a, y - 0.11, b, y), white);
    if (j) put(6)(rect(a, Y[j - 1], a + 0.09, y), white);
    const p = [[s * X(a), y, a], [s * X(b), y, b], [s * (X(b) - 0.24), y, b], [s * (X(a) - 0.24), y, a]]; // prettier-ignore
    o.poly(s > 0 ? p : p.reverse(), paint(white));
  });
  const e = [[s * 1.58, 0, 16.98], [s * X(16.98), 0, 16.98], [s * X(16.98), 7.34, 16.98], [s * 1.58, 7.34, 16.98]]; // prettier-ignore
  o.poly(s > 0 ? e : e.reverse(), paint(ink));
  for (const [z, w, y, h, l] of [[14.35, 1.95, 0.8, 4.9, 1], [12.75, 1.5, 0.7, 3.2, 2], [11.2, 1.2, 0.6, 1.75, 3]]) {
    const at = (P) => P.map(([u, v]) => [z + u * w * 0.98, y + v * h * 0.92]);
    put(l)(at(SAIL), white), put(l + 0.5)(at(SAIL2), '#a9cfe6');
  }
  strip(put(4.5), Z[0], Z[6], () => 0.02, wave(1.0, 0.14, 0), '#2f7fc0', 16);
  strip(put(5.5), Z[0], Z[6], () => 0.02, wave(0.66, 0.12, 2), white, 16);
  strip(put(6.5), Z[0], Z[6], () => 0.02, wave(0.56, 0.12, 2), '#16a3a8', 16);
  o.in(s * X(13.4), 0, 13.4, s * Math.atan(width * 1.05), (q) => q.hardBox([-s * 0.06, 2.5, 0], [0.12, 5, 7.1], { s: 'stone' })); // prettier-ignore
}
/** somebody at a window of the hall, both arms up */
function fan(o, x, y, z, k, up) {
  flat(o, disc(x, y + 0.34 * k, 0.1 * k, 9, 0.12 * k), z, ink);
  flat(o, [[x - 0.17 * k, y - 0.1], [x + 0.17 * k, y - 0.1], [x + 0.15 * k, y + 0.18 * k], [x, y + 0.24 * k], [x - 0.15 * k, y + 0.18 * k]], z, ink); // prettier-ignore
  for (const s of up) {
    const p = [[0.1, 0.1], [0.16, 0.12], [0.29, 0.5], [0.22, 0.52]].map(([u, v]) => [x + s * u * k, y + v * k]);
    flat(o, s > 0 ? p : p.reverse(), z, ink);
  }
}
function bay(o, i) {
  const id = REGIONS[Math.floor((i * REGIONS.length) / n)],
    c = region(id).colour,
    box = (z, y, w, h, d, col, s) => o.box([0, y, z], [w, h, d], paint(col, s));
  // Solid terraces, gold fascia and steel ribs. Open passages on both sides.
  if (i !== 8 && i !== 24) {
    o.hardBox([0, 3.7, 13.4], [2.62, 7.4, 7.2], { s: 'stone' });
    box(16.45, 3.65, 3.22, 7.3, 0.46, blue);
    box(16.68, 3.7, 3.32, 7.4, 0.3, ink);
    for (let j = 0; j < 5; j++) {
      const z = 10.5 + j * 1.28,
        y = 1.4 + j * 1.14;
      box(z, y / 2, z * width * 2.1, y, 1.35, j % 2 ? ink : blue);
      box(z - 0.6, y - 0.032, z * width * 2, 0.08, 0.21, white);
    }
    box(9.87, 0.65, 2, 1.3, 0.15, ink);
    o.box([0, 1.26, 9.68], [1.97, 0.07, 0.18], glow('#ffc65a'));
    for (const h of [0.45, 2.9, 4.6, 6.4, 7.35]) h === 4.6 || h === 2.9 ? o.box([0, h + (i % 2) * 0.008, 16.95], [3.39, 0.18, 0.42], glow(h === 4.6 ? '#ffc65a' : NEON[(i >> 1) % 6])) : box(16.95, h, 3.39, 0.18, 0.42, white); // prettier-ignore
    for (let j = 0; j < 3; j++) o.box([j - 1, 3.77, 16.87], [0.89, 1.33, 0.08], glow(j % 2 ? '#3a5fd0' : NEON[(i + j) % 6]));
    // some of the crowd can be seen from outside
    if (i % 4 !== 3) fan(o, (i % 3) - 1.14, 3.21, 16.918, 1.15, i % 2 ? [-1, 1] : [1]), fan(o, (i % 3) - 0.8, 3.19, 16.918, 0.95, i % 2 ? [-1] : []); // prettier-ignore
    sea(o, i, 3.32, 0.54, 2.81, 16.836, c);
    if (GATES[i]) flank(o, GATES[i]);
    o.rod([-1.54, 0, 16.86], [-0.78, 7.7, 17.37], 0.18, paint(white, 'metal'));
    // the banner of its region: the top, the name, the sails by turns
    let k = 0;
    while (REGIONS[Math.floor(((i - k - 1) * REGIONS.length) / n)] === id) k++;
    cloth(o, [[-0.8, 6.76, 17.35], [0.8, 6.76, 17.35], [0.8, 2.3, 17.35], [-0.8, 2.3, 17.35]], c, { sign: 'banner ' + id + (k % 3), amp: 0.14, n: [3, 6] }); // prettier-ignore
  }
  box(15, 7.62, 3.43, 0.46, 4, ink);
  o.box([0, 7.6, 13], [2.62, 0.33, 0.18], glow('#ffc65a'));
  // Paired, fluted shells. Each sail rises to a point above the stands.
  const p = shell(i);
  for (let j = 0; j < 7; j++) {
    const a = j / 7,
      b = (j + 1) / 7;
    o.poly([p(-1, a), p(1, a), p(1, b), p(-1, b)], { ...paint(i % 2 ? white : '#badfe7'), two: 1, back: '#8ab8d1' });
    o.rod(p(1, a), p(1, b), 0.09, paint(white));
  }
  if (i % 4 === 2) {
    box(10.8, 9.12, 2.3, 0.95, 0.25, ink);
    for (let k = -2; k <= 2; k++)
      for (const y of [8.91, 9.33]) o.box([k * 0.43, y, 10.65], [0.34, 0.3, 0.12], glow('#fffbe4'));
  }
}
function floor(o) {
  floorOn(o, rect(-2.6, 0, 2.6, 34), red, 0.013);
  for (const x of [-2.45, 2.45]) floorOn(o, rect(x - 0.06, 0, x + 0.06, 34), gold, 0.018);
  for (let z = 12; z < 34; z += 3)
    for (const s of [-1, 1])
      floorOn(
        o,
        [
          [0, z - 0.6],
          [s * 1.25, z + 0.12],
          [s * 1.25, z + 0.38],
          [0, z - 0.3],
        ],
        '#ff9971',
        0.02,
      );
  for (const [a, b, c] of [
    [0, 4.5, '#2a5fd8'],
    [4.5, 4.64, gold],
    [4.64, 7, '#3a3fb8'],
    [7, 7.3, white],
    [7.3, 9.95, '#3a2f8f'],
  ])
    ring(o, 0, 0, a, b, c, 0.025, { n: 64 });
  ring(o, 0, 0, 7.7, 9.46, red, 0.03, { n: REGIONS.length, cs: (i) => region(REGIONS[i]).colour, gap: 0.16 });
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8,
      p = (t, r) => [Math.sin(t) * r, Math.cos(t) * r];
    floorOn(o, [p(a, 4.9), p(a - 0.11, 5.7), p(a, 6.7), p(a + 0.11, 5.7)], white, 0.029);
    // rays from the bowl to every one of them, long and short in turn
    const l = i % 2 ? 3.1 : 4.36;
    floorOn(o, [p(a, 0.7), p(a - 0.098, l), p(a, l + 0.1), p(a + 0.098, l)], i % 2 ? '#4a86ee' : '#1c43b0', 0.03);
  }
}
// The trophy stands beside the players' walk. The top above it spins once the title is yours.
export const prizeSpot = [5.65, 0, 17.75];
export function prizeTop(o) {
  o.lathe(
    [0, 0, 0],
    [
      [0, 0],
      [0.14, 0.18],
      [0.38, 0.26],
      [0.42, 0.34],
      [0.37, 0.39],
      [0.14, 0.46],
      [0, 0.46],
    ],
    { ...paint(teal), seg: 12 },
  );
  o.lathe(
    [0, 0, 0],
    [
      [0.43, 0.3],
      [0.44, 0.35],
      [0.41, 0.37],
    ],
    paint(gold),
  );
  o.ball([0, 0.47, 0], 0.13, paint(red));
  for (const s of [-1, 1]) o.ball([s * 0.36, 0.38, 0], 0.075, paint(white));
}
function prize(o) {
  o.lathe(
    [0, 0, 0],
    [
      [0.67, 0],
      [0.67, 0.14],
      [0.54, 0.18],
      [0.45, 0.89],
      [0.58, 0.94],
      [0.58, 1.02],
      [0, 1.02],
    ],
    { ...paint(ink), seg: 12 },
  );
  o.hardBox([0, 0.5, 0], [1, 1, 1], { s: 'stone' });
  o.lathe(
    [0, 0, 0],
    [
      [0.58, 0.9],
      [0.58, 0.96],
    ],
    paint(teal),
  );
  o.lathe(
    [0, 0, 0],
    [
      [0.38, 1],
      [0.38, 1.1],
      [0.12, 1.21],
      [0.1, 1.43],
      [0.34, 1.55],
      [0.55, 1.81],
      [0.6, 2],
      [0.61, 2.08],
      [0.56, 2.08],
      [0.5, 1.98],
      [0, 1.72],
    ],
    paint(gold),
  );
  for (const s of [-1, 1])
    o.tube(
      [
        [s * 0.54, 1.99, 0],
        [s * 0.84, 2.02, 0],
        [s * 0.87, 1.8, 0],
        [s * 0.64, 1.59, 0],
        [s * 0.36, 1.58, 0],
      ],
      0.06,
      paint(gold),
    );
  o.box([0, 0.57, 0.5], [0.47, 0.24, 0.035], paint(gold));
}
export const stadium = [
  piece('world trophy', prizeSpot, -32, prize),
  piece('champions walk', [0, 0, 0], 0, floor),
  piece('hall benches', [0, 0, 0], 0, (o) => HALL_BENCHES.forEach((b) => bench(o, b.x, b.z, b.yaw, { w: 1.8, c: gold, c2: white }))), // prettier-ignore
  piece('main gate', [0, 0, 0], 0, entry),
  ...Array.from({ length: n - 3 }, (_, j) => piece('bay ' + j, [0, 0, 0], (j + 2) * step, (o) => bay(o, j + 2))),
  piece('big screens', [0, 0, 0], 0, (o) => {
    const { x, y, w, h } = SCREEN;
    for (const s of [-1, 1]) {
      o.box([s * (x + 0.2), y, 0], [0.24, h + 0.3, w + 0.3], paint(ink, 'metal'));
      for (const k of [-1, 1]) {
        o.box([s * (x - 0.17 * (k + 1)), y + (k * (h + 0.19)) / 2, 0], [0.2, 0.14, w + 0.4], glow('#ffc65a'));
        o.rod([s * (x + 0.1), y + h / 2, k * w * 0.36], [s * (x + 2.2), 7.6, k * w * 0.36], 0.05, paint(white, 'metal'));
      }
    }
  }),
  piece('scoreboard', [0, 0, -9.35], 0, (o) => {
    o.box([0, 5, -0.35], [9.6, 2.5, 0.55], paint(ink));
    sign(o, 'hall', 0, 5.46, 0, 8.75);
    sign(o, 'finals', 0, 4.37, 0, 7.6);
    for (const x of [-4.65, 4.65]) o.box([x, 5, 0], [0.09, 2.4, 0.2], glow('#ffc65a'));
    for (const y of [3.78, 6.22]) o.box([0, y, 0], [9.4, 0.08, 0.22], glow(y > 5 ? NEON[0] : NEON[4]));
  }),
];
