// The night of the World Championship: everything on the quay that shines. Pure, runs in node. What moves is in lights.js.
import { cable, flat, goods, lantern, lit, pool, rect, signer } from '../kit/draw.js';
import { fill, word } from '../kit/signs.js';
import { bulbs } from '../kit/things.js';
import { piece } from '../kit/build.js';

const { cos, sin, PI } = Math,
  ink = '#202555',
  white = '#fff6db';
/** the colours of the night, in the order they come round */
export const NEON = ['#ff4f9a', '#ff9a3c', '#ffd64a', '#3fe0b4', '#38b8ff', '#9a6bff'];
export const glow = (c, o) => ({ m: 'glow', c, s: null, ...o });
const wall = (c, s = null) => ({ m: 'wall', c, s });

/** [name on the board, colour, what lies there] */
const TRADES = [
  ['NOODLES', '#ff4f9a', 'jojbs'],
  ['LAMINGTONS', '#ffd64a', 'bbsbb'],
  ['FRUIT ICE', '#38b8ff', 'ojojo'],
  ['TOPS', '#3fe0b4', 'ttbtt'],
  ['LANTERNS', '#ff9a3c', 'ojobo'],
  ['PRIZES', '#9a6bff', 'btotb'],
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
const sign = signer(BOARDS);

/** a stall: a lit counter under a striped roof. It looks along +z */
function stall(o, i) {
  const [name, c, what] = TRADES[i % TRADES.length],
    w = 2.5,
    d = 1.5;
  for (const s of [-1, 1])
    for (const z of [0, -d]) o.rod([(s * w) / 2, 0, z], [(s * w) / 2, z ? 2.75 : 2.45, z], 0.05, wall(ink, 'metal'));
  o.box([0, 1.25, -d], [w, 2.5, 0.08], glow('#7a3f86'));
  for (const s of [-1, 1]) o.box([(s * w) / 2, 0.75, -d / 2], [0.07, 1.5, d], wall(ink));
  o.hardBox([0, 0.5, -0.2], [w, 1, 0.55], { s: 'wood' });
  o.hardBox([0, 1.2, -d / 2 - 0.1], [w, 2.4, d - 0.2], { s: 'wood' });
  o.box([0, 0.47, -0.2], [w, 0.94, 0.5], wall('#3a2f7c'));
  for (let k = 0; k < 5; k++) flat(o, rect(-w / 2 + 0.1 + k * 0.47, 0.14, -w / 2 + 0.52 + k * 0.47, 0.8), 0.062, k % 2 ? '#5b46a8' : c, glow(k % 2 ? '#5b46a8' : c)); // prettier-ignore
  lit.box(o, [0, 0.98, -0.2], [w + 0.1, 0.07, 0.62], '#ffd9a0');
  goods(o, -w / 2 + 0.15, w / 2 - 0.15, 1.02, -0.36, what, { h: 0.34 });
  lit.box(o, [0, 1.55, -d + 0.16], [w - 0.1, 0.05, 0.24], '#ffc98a');
  goods(o, -w / 2 + 0.15, w / 2 - 0.15, 1.58, -d + 0.08, what + what, { h: 0.3 });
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
  for (const s of [-1, 1])
    for (const [x, z] of [[7.7, -21], [7.7, 21], [7.7, 28], [14, 33]]) {
      // a string of bulbs wound up the trunk
      for (let i = 0; i < 26; i++) {
        const a = i * 0.9;
        o.ball([s * x + cos(a) * 0.2, 0.85 + i * 0.145, z + sin(a) * 0.2], 0.042, glow(i % 3 ? '#ffe7a8' : NEON[i % 6], { seg: 5, rings: 3 })); // prettier-ignore
      }
      pool(o, s * x, 0.03, z, 2.3, 1.7, { c: z > 0 ? '#3fe0b4' : '#9a6bff', a: 0.2 });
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
