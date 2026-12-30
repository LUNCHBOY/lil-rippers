// The night of the World Championship: everything on the quay that shines. Pure, runs in node. What moves is in lights.js.
import { arc, cable, disc, flat, lantern, lit, pool, rect, signer, steam, tone } from '../kit/draw.js';
import { fill, word } from '../kit/signs.js';
import { stemAt } from '../kit/palm.js';
import { PICTURES } from './paint.js';
import { PALMS } from './plan.js';
import { piece } from '../kit/build.js';

const { cos, sin, PI } = Math,
  ink = '#202555',
  white = '#fff6db';
/** the colours of the night, in the order they come round */
export const NEON = ['#ff4f9a', '#ff9a3c', '#ffd64a', '#3fe0b4', '#38b8ff', '#9a6bff'];
export const glow = (c, o) => ({ m: 'glow', c, s: null, ...o });
const wall = (c, s = null) => ({ m: 'wall', c, s });

/** a string of small bulbs, from a to b */
function bulbs(o, a, b, sag, n, cols) {
  const at = cable(o, a, b, sag, { r: 0.012, n: 6 });
  for (let i = 0; i < n; i++) {
    const p = at((i + 0.5) / n);
    o.ball([p[0], p[1] - 0.06, p[2]], 0.055, glow(cols[i % cols.length], { seg: 6, rings: 4 }));
  }
}
// ---------- what is for sale. x: along the counter, y, z: on it ----------
/** round things that taper: r at the foot, R at the rim, both flat to whoever stands in front */
const cup = (o, x, y, z, r, R, h, c) => lit.flat(o, [[x - r, y], [x + r, y], [x + R, y + h], [x - R, y + h]], z, c); // prettier-ignore
const WARES = {
  noodles(o, x, y, z, i) {
    const c = ['#ff4f9a', '#38b8ff', '#ffd64a'][i % 3];
    lit.flat(o, disc(x, y + 0.17, 0.17, 14, 0.05), z + 0.004, '#ffe0a0');
    for (const q of [0.03, 0.07]) lit.flat(o, [[x + q, y + 0.17], [x + q + 0.02, y + 0.17], [x + q + 0.16, y + 0.4], [x + q + 0.14, y + 0.4]], z + 0.006, '#a8603c'); // prettier-ignore
    cup(o, x, y, z + 0.012, 0.07, 0.17, 0.17, c), cup(o, x, y + 0.09, z + 0.018, 0.124, 0.147, 0.04, white);
    if (i % 2) steam(o, x, y + 0.25, z, 0.2, 0.7);
  },
  lamingtons(o, x, y, z, i) {
    cup(o, x, y, z, 0.07, 0.03, 0.08, white), lit.flat(o, rect(x - 0.21, y + 0.08, x + 0.21, y + 0.1), z + 0.004, white);
    const one = (a, b) => (lit.box(o, [a, b, z], [0.12, 0.1, 0.1], i % 2 ? '#a8603c' : '#ff9ac0', { flat: 1 }), lit.flat(o, rect(a - 0.06, b + 0.04, a + 0.06, b + 0.06), z + 0.056, '#fff1d6')); // prettier-ignore
    for (const a of [-0.13, 0, 0.13]) one(x + a, y + 0.1);
    for (const a of [-0.065, 0.065]) one(x + a, y + 0.205);
    one(x, y + 0.31);
  },
  ice(o, x, y, z, i) {
    const C = ['#ff4f9a', '#38b8ff', '#fff6db', '#3fe0b4', '#ffd64a'];
    lit.flat(o, [[x, y], [x + 0.075, y + 0.2], [x - 0.075, y + 0.2]], z, '#ffb45e'); // prettier-ignore
    lit.flat(o, [[x, y], [x + 0.075, y + 0.2], [x + 0.01, y + 0.2]], z + 0.005, '#d9823f'); // prettier-ignore
    for (const [a, b, k] of [[-0.05, 0.23, 0], [0.05, 0.23, 1], [0, 0.31, 2]]) lit.flat(o, disc(x + a, y + b, 0.065, 10), z + 0.008 + k * 0.005, C[(i + k * 2) % 5]); // prettier-ignore
  },
  tops(o, x, y, z, i) {
    const r = i % 2 ? 0.17 : 0.14, c = NEON[i % 6], e = (b, w, h, k, col) => lit.flat(o, disc(x, y + r * b, r * w, 14, r * h), z + k * 0.005, col); // prettier-ignore
    lit.flat(o, [[x, y], [x + r * 0.55, y + r * 0.42], [x + r * 0.98, y + r * 0.86], [x - r * 0.98, y + r * 0.86], [x - r * 0.55, y + r * 0.42]], z, tone(c, -0.24)); // prettier-ignore
    e(0.88, 1, 0.34, 1, c), e(0.94, 0.62, 0.2, 2, white), e(0.99, 0.3, 0.1, 3, NEON[(i + 2) % 6]);
    lit.flat(o, rect(x - r * 0.08, y + r, x + r * 0.08, y + r * 1.6), z + 0.02, ink);
  },
  lanterns(o, x, y, z, i) {
    const c = NEON[(i * 2 + 1) % 6], h = i % 2 ? 0.17 : 0.22; // prettier-ignore
    lit.flat(o, rect(x - 0.06, y, x + 0.06, y + 0.03), z, ink), lit.flat(o, rect(x - 0.06, y + h * 1.6, x + 0.06, y + h * 1.6 + 0.03), z, ink);
    lit.flat(o, disc(x, y + 0.03 + h * 0.78, 0.13, 12, h * 0.78), z + 0.004, c), lit.flat(o, disc(x, y + 0.03 + h * 0.78, 0.06, 10, h * 0.78), z + 0.009, tone(c, 0.4));
    for (const q of [0.5, 1.05]) lit.flat(o, rect(x - 0.118, y + 0.03 + h * q, x + 0.118, y + 0.042 + h * q), z + 0.014, tone(c, -0.3));
  },
  prizes(o, x, y, z, i) {
    // bears, by turns with parcels
    if (i % 3 === 1) {
      const c = NEON[i % 6];
      lit.box(o, [x, y, z], [0.24, 0.22, 0.1], c), lit.flat(o, rect(x - 0.02, y, x + 0.02, y + 0.22), z + 0.056, white);
      for (const s of [-1, 1]) lit.flat(o, disc(x + s * 0.05, y + 0.25, 0.05, 8, 0.032), z + 0.056, white);
      return;
    }
    const c = ['#c98a5c', '#ffd98a', '#9a6bff', '#ff9ac0'][i % 4], d = (a, b, r, q, k, col) => lit.flat(o, disc(x + a, y + b, r, 10, q), z + k * 0.005, col); // prettier-ignore
    d(0, 0.09, 0.1, 0.095, 0, tone(c, -0.12)), d(-0.075, 0.33, 0.036, 0.036, 1, c), d(0.075, 0.33, 0.036, 0.036, 1, c), d(0, 0.25, 0.095, 0.09, 2, c), d(0, 0.225, 0.045, 0.035, 3, white); // prettier-ignore
    for (const s of [-1, 1]) d(s * 0.035, 0.272, 0.011, 0.014, 3, ink);
    d(0, 0.24, 0.014, 0.01, 4, ink);
  },
};
/** [name on the board, colour, its wares and its picture] */
const TRADES = [
  ['NOODLES', '#ff4f9a', 'noodles'],
  ['LAMINGTONS', '#ffd64a', 'lamingtons'],
  ['FRUIT ICE', '#38b8ff', 'ice'],
  ['TOPS', '#3fe0b4', 'tops'],
  ['LANTERNS', '#ff9a3c', 'lanterns'],
  ['PRIZES', '#9a6bff', 'prizes'],
];
export const BOARDS = Object.fromEntries(
  TRADES.map(([text, c]) => [
    text,
    {
      w: 2.4,
      h: 0.46,
      k: 125,
      draw(x, W, H) {
        fill(x, W, H, ink);
        word(x, text, W / 2, H / 2, H * 0.72, c, { max: W * 0.88, space: 0.03 });
      },
    },
  ]),
);
const sign = signer({ ...BOARDS, ...PICTURES });

/** a stall: a lit counter under a striped roof. It looks along +z */
function stall(o, i) {
  const [name, c, what] = TRADES[i % TRADES.length],
    w = 2.5,
    d = 1.5;
  for (const s of [-1, 1])
    for (const z of [0, -d]) o.rod([(s * w) / 2, 0, z], [(s * w) / 2, z ? 2.75 : 2.45, z], 0.05, wall(ink, 'metal'));
  o.hardBox([0, 0.5, -0.2], [w, 1, 0.55], { s: 'wood' });
  o.hardBox([0, 1.2, -d / 2 - 0.1], [w, 2.4, d - 0.2], { s: 'wood' });
  // inside: warm light on the back wall, a lamp's glow in its middle
  const B = -d + 0.045;
  flat(o, rect(-w / 2, 0, w / 2, 2.5), B, '#8f4a86', glow('#8f4a86'));
  flat(o, disc(0, 1.75, 1.1, 20, 0.72), B + 0.006, '#b8648a', glow('#b8648a'));
  // the back and the sides are boards in the night's blue, with a skirt in the colour of the trade, and its picture large on them
  const deep = tone(c, -0.62),
    face = (q, W, H, k, y) => {
      flat(q, rect(-W / 2, 0, W / 2, H), 0, '#34459a', wall('#34459a'));
      for (let j = 1; j * 0.5 < W; j++) flat(q, rect(-W / 2 + j * 0.5 - 0.012, 0.62, -W / 2 + j * 0.5 + 0.012, H), 0.006, '#27327a');
      flat(q, rect(-W / 2, 0, W / 2, 0.5), 0.008, deep);
      const m = Math.round(W / 0.5);
      for (let j = 0; j < m; j++) flat(q, disc(-W / 2 + ((j + 0.5) * W) / m, 0.5, W / m / 2, 14, 0.13).filter(([, v]) => v > 0.4999), 0.008, deep); // prettier-ignore
      flat(q, rect(-W / 2, H - 0.09, W / 2, H), 0.01, c);
      sign(q, what, 0, y, 0.02, k);
    };
  o.in(0, 0, -d - 0.045, PI, (q) => face(q, w, 2.5, 1.35, 1.56));
  for (const s of [-1, 1]) o.in((s * w) / 2 + s * 0.035, 0, -d / 2, (s * PI) / 2, (q) => face(q, d, 1.5, 0.78, 1.02)), o.box([(s * w) / 2, 1.5, -d / 2], [0.1, 0.05, d + 0.04], wall(c)), o.poly((s > 0 ? [[-d, 0], [0.04, 0], [0.04, 1.5], [-d, 1.5]] : [[0.04, 0], [-d, 0], [-d, 1.5], [0.04, 1.5]]).map(([z, y]) => [s * (w / 2 - 0.035), y, z]), wall(ink)); // prettier-ignore
  // the counter: a scalloped cloth in two colours over a dark front
  o.box([0, 0.47, -0.2], [w - 0.08, 0.94, 0.5], wall('#3a2f7c'));
  for (let k = 0; k < 5; k++) {
    const a = -w / 2 + 0.05 + k * 0.48, col = k % 2 ? '#fff1d6' : c; // prettier-ignore
    flat(o, [...arc(a + 0.24, 0.42, 0.24, PI, 2 * PI, 9, 0.2), [a + 0.48, 0.96], [a, 0.96]], 0.062, col, glow(k % 2 ? '#e6cfe6' : c)); // prettier-ignore
  }
  lit.box(o, [0, 0.98, -0.2], [w + 0.1, 0.07, 0.62], '#ffd9a0');
  const ware = WARES[what], m = what === 'ice' ? 9 : 5; // prettier-ignore
  for (let k = 0; k < m; k++) ware(o, (k - (m - 1) / 2) * (2.1 / (m - 1)), 1.05, -0.12, k + i);
  lit.box(o, [0, 1.6, -d + 0.16], [w - 0.1, 0.05, 0.24], '#ffc98a');
  for (let k = 0; k < 5; k++) ware(o, (k - 2) * 0.48, 1.65, -d + 0.2, k + i + 3);
  // the roof hangs a little over the front, in stripes, with a scalloped edge
  for (let k = 0; k < 8; k++) {
    const a = -w / 2 - 0.12 + (k * (w + 0.24)) / 8,
      b = a + (w + 0.24) / 8,
      col = k % 2 ? white : c,
      roof = k % 2 ? '#e6cfe6' : c;
    o.poly([[a, 2.3, 0.5], [b, 2.3, 0.5], [b, 2.85, -d - 0.05], [a, 2.85, -d - 0.05]], { ...wall(roof), two: 1, back: '#c98fc4' }); // prettier-ignore
    flat(o, [[a, 2.3], ...Array.from({ length: 5 }, (_, j) => [a + ((b - a) * j) / 4, 2.13 - 0.07 * sin((j / 4) * PI)]), [b, 2.3]], 0.5, col, glow(col, { two: 1 })); // prettier-ignore
  }
  sign(o, name, 0, 2.72, 0.1, 2.2, { board: ink });
  for (const s of [-1, 1]) lantern(o, s * 0.82, 2.28, 0.18, { c, k: 0.72 });
  pool(o, 0, 0.03, 1.1, 2, 1.25, { c: '#ffb45e', a: 0.3 });
}

/** a gate of light over the red carpet: three bows, one inside the other */
function bow(o, i) {
  for (let k = 0; k < 3; k++) {
    const rx = 3.3 - k * 0.17,
      ry = 4.75 - k * 0.2,
      c = NEON[(i * 2 + k * 2) % 6];
    o.tube(
      Array.from({ length: 21 }, (_, j) => {
        const a = (j / 20) * PI;
        return [cos(a) * rx, 0.05 + ry * sin(a) ** 0.8, 0];
      }),
      0.045,
      glow(c, { seg: 5 }),
    );
  }
  for (const s of [-1, 1]) {
    o.box([s * 3.13, 0.12, 0], [0.62, 0.24, 0.42], wall(ink));
    o.hard({ t: 'cyl', c: o.P(s * 3.13, 1, 0), r: 0.2, h: 1 }, { s: 'metal' });
  }
  pool(o, 0, 0.032, 0, 3.4, 1.5, { c: NEON[(i * 2) % 6], a: 0.2 });
}

/** the masts, and what is strung between them high over everybody */
const ROWS = [19.8, 26.6, 33.4],
  MAST = 12.3,
  HIGH = 7.7;
function strings(o) {
  for (const s of [-1, 1])
    for (const z of ROWS) {
      const x = s * MAST;
      o.lathe([x, 0, z], [[0.26, 0], [0.2, 0.3], [0.09, 0.4], [0.07, HIGH], [0, HIGH]], { ...wall(ink), seg: 8 }); // prettier-ignore
      o.hard({ t: 'cyl', c: o.P(x, HIGH / 2, z), r: 0.14, h: HIGH / 2 }, { s: 'metal' });
      o.ball([x, HIGH + 0.12, z], 0.17, glow('#ffe7a8', { seg: 10, rings: 6 }));
    }
  ROWS.forEach((z, r) => {
    const at = cable(o, [-MAST, HIGH, z], [MAST, HIGH, z], 1.5, { n: 14 });
    for (let i = 0; i < 13; i++) {
      const p = at((i + 0.7) / 13.4);
      lantern(o, p[0], p[1], p[2], { c: NEON[(i + r * 2) % 6], k: i % 2 ? 1.25 : 1.6, w: i % 3 ? 1 : 1.25 });
    }
  });
  // small bulbs from corner to corner
  for (const s of [-1, 1])
    for (let r = 0; r < 2; r++) {
      bulbs(o, [s * MAST, HIGH, ROWS[r]], [s * MAST, HIGH, ROWS[r + 1]], 0.8, 12, ['#ffe7a8']);
      bulbs(o, [s * MAST, HIGH, ROWS[r]], [-s * MAST, HIGH, ROWS[r + 1]], 1.1, 34, ['#ffe7a8', '#ffd08a']);
    }
  // round the back of the hall it goes on, from post to post
  for (const s of [-1, 1])
    for (let z = -20; z < 16; z += 8) {
      const at = cable(o, [s * 21.5, 3.5, z], [s * 21.5, 3.5, z + 8], 0.5, { n: 8 });
      for (let i = 0; i < 7; i++) {
        const p = at((i + 0.5) / 7);
        lantern(o, p[0], p[1], p[2], { c: NEON[(i + z + 60) % 6], k: 0.95 });
      }
      pool(o, s * 21, 0.03, z + 4, 1.7, 3.2, { c: NEON[(z + 60) % 6], a: 0.17 });
    }
}

/** lights in the ground: along the carpet, round the bowl, at the foot of the palms */
function studs(o) {
  for (let z = 10.8; z < 34; z += 0.9)
    for (const s of [-1, 1]) o.box([s * 2.78, 0.035, z], [0.13, 0.07, 0.3], glow(NEON[Math.floor(z / 0.9) % 6]));
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * PI * 2;
    if (Math.abs(sin(a) * 9.75) < 3 && cos(a) > 0) continue;
    o.ball([sin(a) * 9.72, 0.05, cos(a) * 9.72], 0.07, glow(i % 2 ? '#ffe7a8' : NEON[(i / 2) % 6], { seg: 6, rings: 4 }));
  }
  for (const [x, z, h, lean] of PALMS) {
    // a string of bulbs wound up the trunk
    const at = stemAt(x, 0.55, z, h - 0.55, lean);
    for (let i = 0; i < 24; i++) {
      const a = i * 0.9, p = at(0.08 + i * 0.036); // prettier-ignore
      o.ball([p[0] + cos(a) * 0.2, p[1], p[2] + sin(a) * 0.2], 0.042, glow(i % 3 ? '#ffe7a8' : NEON[i % 6], { seg: 5, rings: 3 }));
    }
    pool(o, x, 0.03, z, 2.3, 1.7, { c: z > 0 ? '#3fe0b4' : '#9a6bff', a: 0.2 });
  }
  // coloured light on the paving, here and there
  for (const [x, z, i] of [[-15, 24, 0], [15, 24, 4], [-9, 31, 5], [9, 31, 0], [-18, 13, 4], [18, 13, 2]]) pool(o, x, 0.03, z, 1.9, 1.9, { c: NEON[i], a: 0.24 }); // prettier-ignore
}
/** [x, z, which way it looks, trade]. Clear of the ways to the hall, to its side doors and to the balloon */
export const STALLS = [
  [-19.1, 16.4, 90, 0], [-19.1, 30.6, 90, 1], [-19.1, 33.7, 90, 2],
  [19.1, 16.4, -90, 3], [19.1, 30.6, -90, 4], [19.1, 33.7, -90, 5],
  [-20.7, 7.6, 90, 3], [-20.7, -8.4, 90, 5], [20.7, 7.6, -90, 1],
]; // prettier-ignore
export const festival = [
  ...STALLS.map(([x, z, rot, k], i) => piece('stall ' + i, [x, 0, z], rot, (o) => stall(o, k))),
  ...[22.4, 27.5, 32.4].map((z, i) => piece('bow ' + i, [0, 0, z], 0, (o) => bow(o, i))),
  piece('lantern strings', [0, 0, 0], 0, strings),
  piece('ground lights', [0, 0, 0], 0, studs),
];
