// From the three colours somebody picked to the twelve a Lil Ripper is painted with. Whatever they pick has to look chosen: black turns
// ink, white turns cream, greys lean violet, and three colours that are too alike are pulled apart. Runs in node.
import { hex, lab, unlab, toHex } from '../../paint/palette.js';
import { WORLD_COATS, WORLD_FACTORY } from './world-coats.js';
import { BOSS_COATS, BOSS_FACTORY } from './boss-coats.js';
const { hypot, max, min } = Math,
  clamp = (v, a, b) => max(a, min(b, v)),
  INK = lab(hex('#241d52')),
  CREAM = lab(hex('#fff1d6')),
  mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
/** the names of the slots a face can have. Twelve from the paint, nine that belong to the creature, four to what it has on its head */
export const S = {
  a: 0, b: 1, c: 2, aD: 3, bD: 4, cD: 5, ink: 6, cream: 7, aL: 8, bL: 9, cL: 10, gold: 11,
  fur: 12, pale: 13, mark: 14, pink: 15, white: 16, pupil: 17, x1: 18, x2: 19, x3: 20,
  t1: 21, t2: 22, t3: 23, t4: 24,
}; // prettier-ignore
export const SLOT_N = 25;
/** the nearest colour that works as flat paint in this light */
export function tame(h) {
  let q;
  try {
    q = lab(hex(/^#[0-9a-f]{6}$/i.test(h) ? h : '#f2552c'));
  } catch {
    q = lab(hex('#f2552c'));
  }
  let [L, x, y] = q;
  if (L < 0.4) {
    // never black: under it there has to be room for a shadow
    [L, x, y] = mix([L, x, y], INK, 0.6 * (1 - L / 0.4));
    L = 0.39;
  }
  const c = hypot(x, y);
  if (L > 0.93) [L, x, y] = mix([L, x, y], CREAM, 0.85 * max(0, 1 - c / 0.09));
  if (c < 0.03 && L <= 0.93) {
    x += 0.022;
    y -= 0.035;
  }
  if (c > 0.21) (x *= 0.21 / c), (y *= 0.21 / c);
  return [L, x, y];
}
/** p moves in lightness until it stands clear of each of the others. gaps: how much lighter or darker it has to be than each, when their
 *  hues are alike; colours that already differ in hue need less */
function apart(p, others, gaps) {
  const ok = (l) =>
    others.every((o, i) => {
      const hue = hypot(p[1] - o[1], p[2] - o[2]),
        dark = max(l, o[0]) < 0.52 ? 1 : 0.35; // in the dark, hue does not help
      const need = max(dark, 1 - hue / 0.2);
      // two pale colours stay pale: cream pushed down turns to mud
      return Math.abs(l - o[0]) >= gaps[i] * (min(p[0], o[0]) > 0.76 && l > 0.7 ? min(need, 0.35) : need);
    });
  let best = p[0];
  for (let d = 0; d < 0.7; d += 0.02) {
    const [up, down] = [p[0] + d, p[0] - d];
    if (up <= 0.95 && ok(up)) {
      best = up;
      break;
    }
    if (down >= 0.39 && ok(down)) {
      best = down;
      break;
    }
  }
  const k = 1 + Math.abs(best - p[0]) * 0.5; // a colour that had to move keeps its voice
  return [best, p[1] * k, p[2] * k];
}
/** a darker and a lighter step of the same paint. Darker also turns: yellow to orange, orange to magenta, blue to violet */
const deep = ([L, x, y]) => {
  const warm = y > 0 ? 1 : 0;
  return [max(0.25, L * 0.71), x * 0.95 + (warm ? 0.035 : 0.015), y * (warm ? 0.55 : 1) - 0.03];
};
// a light edge on something dark is a richer colour, not a paler one: chalk on navy looks like dust
const lift = (p) => {
  const k = clamp((p[0] - 0.3) / 0.35, 0, 1),
    c = hypot(p[1], p[2]) || 1,
    s = 1 + (1 - k) * min(1.2, 0.05 / c);
  return mix([min(0.97, p[0] + 0.09 + (1 - k) * 0.13), p[1] * s, p[2] * s], CREAM, 0.12 + 0.34 * k);
};
/** '#..' x3 -> twelve '#..' in the order of S */
export function shades({ a, b, c }) {
  const A = tame(a),
    B = apart(tame(b), [A], [0.24]),
    C = apart(tame(c), [A, B], [0.16, 0.14]);
  // the ink of this one: dark, with a memory of its main colours
  const ink = mix(INK, deep(deep(C[0] < A[0] ? C : A)), 0.25);
  ink[0] = clamp(ink[0], 0.2, 0.29);
  return [A, B, C, deep(A), deep(B), deep(C), ink, CREAM, lift(A), lift(B), lift(C), lab(hex('#ffc94d'))].map((q) => {
    // a colour no screen can show loses strength, not hue
    for (let s = 1; s > 0; s -= 0.05) {
      const r = unlab([q[0], q[1] * s, q[2] * s]);
      if (min(...r) > -0.003 && max(...r) < 1.01) return toHex(r);
    }
    return toHex(unlab([q[0], 0, 0]));
  });
}
/** what each part wears in the shop, before anybody has painted it */
export const FACTORY = {
  crown: {
    trio: { a: '#f2552c', b: '#fff1d6', c: '#3f4bd1', pattern: 'plain', sticker: 'none' },
    petal: { a: '#e8447a', b: '#ffd56b', c: '#fff1d6', pattern: 'plain', sticker: 'none' },
    ring: { a: '#3f4bd1', b: '#8fd0ee', c: '#ffd56b', pattern: 'stripes', sticker: 'none' },
    saw: { a: '#ffd56b', b: '#f2552c', c: '#1e1b45', pattern: 'rays', sticker: 'none' },
    hook: { a: '#1f9c94', b: '#fff1d6', c: '#ff7a59', pattern: 'plain', sticker: 'none' },
    hammer: { a: '#4a2747', b: '#ff7a59', c: '#ffd56b', pattern: 'halves', sticker: 'none' },
    wing: { a: '#fff1d6', b: '#8fd0ee', c: '#e8447a', pattern: 'plain', sticker: 'none' },
    bramble: { a: '#2f8a63', b: '#a8c256', c: '#e8447a', pattern: 'plain', sticker: 'none' },
  },
  weight: {
    washer: { a: '#ff7a59', b: '#ffd56b', c: '#fff1d6' },
    cog: { a: '#4a2747', b: '#ff7a59', c: '#ffd56b' },
    brick: { a: '#fff1d6', b: '#c8452f', c: '#4a2747' },
    feather: { a: '#fff1d6', b: '#8fe3cf', c: '#e8447a' },
    halo: { a: '#b9a5e8', b: '#ffd56b', c: '#fff1d6' },
    gyro: { a: '#e8447a', b: '#3f4bd1', c: '#ffd56b' },
  },
  tip: {
    marble: { a: '#8fd0ee', b: '#e8447a', c: '#fff1d6' },
    cone: { a: '#f2552c', b: '#fff1d6', c: '#1e1b45' },
    flat: { a: '#ffd56b', b: '#3f4bd1', c: '#fff1d6' },
    rubber: { a: '#e8447a', b: '#4a2747', c: '#ffd56b' },
    needle: { a: '#b9a5e8', b: '#fff1d6', c: '#4a2747' },
    spring: { a: '#8fe3cf', b: '#ff7a59', c: '#3f4bd1' },
    wheel: { a: '#3f4bd1', b: '#ffd56b', c: '#1e1b45' },
  },
  cord: {
    string: { a: '#f2552c', b: '#fff1d6', c: '#ffd56b' },
    zip: { a: '#3f4bd1', b: '#ffd56b', c: '#fff1d6' },
    chain: { a: '#ffd56b', b: '#e8447a', c: '#4a2747' },
    crank: { a: '#8fe3cf', b: '#f2552c', c: '#fff1d6' },
  },
  core: {
    cat: { a: '#3f4bd1', b: '#fff1d6', c: '#3f4bd1' },
    crab: { a: '#8fe3cf', b: '#fff1d6', c: '#8fe3cf' },
    gull: { a: '#f2552c', b: '#fff1d6', c: '#f2552c' },
    puffer: { a: '#3f4bd1', b: '#fff1d6', c: '#3f4bd1' },
    bulldog: { a: '#e8447a', b: '#fff1d6', c: '#f2552c' },
    moth: { a: '#ffd56b', b: '#fff1d6', c: '#ffd56b' },
    chili: { a: '#ffd56b', b: '#fff1d6', c: '#ffd56b' },
    octopus: { a: '#8fe3cf', b: '#fff1d6', c: '#8fe3cf' },
    axolotl: { a: '#1f9c94', b: '#fff1d6', c: '#1f9c94' },
    colibri: { a: '#e8447a', b: '#fff1d6', c: '#e8447a' },
    bee: { a: '#4a2747', b: '#fff1d6', c: '#4a2747' },
    sealion: { a: '#ffd56b', b: '#fff1d6', c: '#ffd56b' },
    pelican: { a: '#f2552c', b: '#fff1d6', c: '#6cb8ee' },
    horse: { a: '#3f4bd1', b: '#fff1d6', c: '#3f4bd1' },
    raptor: { a: '#ffd56b', b: '#fff1d6', c: '#ffd56b' },
    tortoise: { a: '#f2552c', b: '#fff1d6', c: '#f2552c' },
    frog: { a: '#e8447a', b: '#fff1d6', c: '#e8447a' },
    hedgehog: { a: '#1f9c94', b: '#fff1d6', c: '#1f9c94' },
    raccoon: { a: '#ffd56b', b: '#fff1d6', c: '#ffd56b' },
    snail: { a: '#3f4bd1', b: '#fff1d6', c: '#3f4bd1' },
    bat: { a: '#ffd56b', b: '#fff1d6', c: '#ffd56b' },
    goat: { a: '#1f9c94', b: '#fff1d6', c: '#1f9c94' },
    dumpling: { a: '#f2552c', b: '#fff1d6', c: '#f2552c' },
    dragon: { a: '#ff6a55', b: '#fff1d6', c: '#1f9c9c' },
  },
};
/** the creatures keep their own coat whatever the crown is painted: fur pale mark pink white pupil x1 x2 */
export const COATS = {
  cat: ['#f58a3c', '#fff1d6', '#c9472c', '#ff8f8a', '#fff6e0', '#2a1838', '#ffd56b', '#f2552c'],
  // a blue one with red claws: next to the cat and the chili nobody takes it for another
  crab: ['#5ccbe8', '#dcf6ea', '#2c6fb8', '#ff9a8f', '#fff6e0', '#2a1838', '#fff1d6', '#ff6a45'],
  // the bluebird: a deeper blue than the crab's, and a breast like a warm brick
  gull: ['#3d86ee', '#fff1d6', '#2850b4', '#ff9a8a', '#fffaf0', '#2a1838', '#ffc23e', '#f58a4e'],
  puffer: ['#ffc94d', '#fff1d6', '#e0803a', '#ff9a7a', '#ffffff', '#2a1838', '#ff8a5c', '#d9563f'],
  bulldog: ['#e9c39a', '#fff1d6', '#8a5148', '#f5938c', '#fff6e0', '#2a1838', '#3a2440', '#ffffff'],
  moth: ['#b9a5e8', '#fff1d6', '#6a52b0', '#ff9fb4', '#2a1f55', '#2a1f55', '#ffd56b', '#8a74d0'],
  chili: ['#e6332f', '#ff7a59', '#a51d40', '#ff9a8a', '#fff6e0', '#2a1838', '#4fa04a', '#2c6350'],
  octopus: ['#e8447a', '#ffb3b8', '#a02a78', '#ff8fa8', '#fff6e0', '#2a1838', '#ffd56b', '#c22f6e'],
  // the World Tour
  axolotl: ['#ffc4d0', '#fff1ea', '#f0486e', '#ff8fa0', '#ffffff', '#2a1838', '#ffd56b', '#ff8fa6'],
  colibri: ['#2fae74', '#a9e8c0', '#1b7a6a', '#ff9a8a', '#fff6e0', '#2a1838', '#ffc94d', '#d8327e'],
  bee: ['#ffdf4f', '#d9f0f2', '#4a2747', '#ff8fb0', '#ffffff', '#2a1838', '#ffb347', '#ff9f7a'],
  sealion: ['#7486a8', '#e3e4ea', '#3a3560', '#ff9a8a', '#fff6e0', '#2a1838', '#ffc94d', '#f2552c'],
  pelican: ['#2f7f88', '#fff1d6', '#1f5468', '#ff9a8a', '#fff6e0', '#2a1838', '#ffb84d', '#ff7f5c', '#6cb8ee'],
  horse: ['#97543a', '#f6d3ac', '#5a2c33', '#e88a7c', '#fff6e0', '#2a1838', '#ffe3a0', '#5a2c33'],
  raptor: ['#4a78e0', '#ffe9c4', '#2d3f9e', '#ff9a8a', '#fff6e0', '#2a1838', '#ff8a3c', '#ffd56b'],
  tortoise: ['#b4cc62', '#f2ecb0', '#5c3a3a', '#ff9f7a', '#fff6e0', '#2a1838', '#8a5440', '#e0a458'],
  // great deeds. The ninth: something that keeps its own colour, whatever you paint
  frog: ['#58c648', '#f6f3b4', '#2c8a4c', '#ff9a8a', '#fff6e0', '#2a1838', '#ffd873', '#ff8a4a', '#ffffff'],
  hedgehog: ['#ffdcb4', '#fff1d6', '#74476c', '#ff9a8a', '#fff6e0', '#2a1838', '#dcaab0', '#ea3a36', '#6cc04e'],
  raccoon: ['#a39894', '#fff1d6', '#4a3d58', '#ff9a8a', '#fff6e0', '#2a1838', '#dc9a55', '#ff74a4', '#6cd2e4'],
  snail: ['#9fe0c4', '#e2f8e2', '#4aa694', '#ff9f8f', '#fff6e0', '#2a1838', '#ff8260', '#ffd9a0', '#b0483e'],
  bat: ['#48527e', '#7c88b4', '#2f3560', '#ff9a8a', '#fff6e0', '#2a1838', '#f78d80', '#58b8d8', '#ffd56b'],
  goat: ['#d6daea', '#fff8ee', '#5d4a6a', '#ff9f98', '#fffdf4', '#2a1838', '#e2a53c', '#ea4338', '#2fa89c'],
  dumpling: ['#fff0d4', '#ffffff', '#e2bd90', '#ff9c88', '#ffffff', '#2a1838', '#dda659', '#a8703c', '#7fbf5a'],
  // ours: a festival dragon. Ivory, a coral mane, teal below
  dragon: ['#fff0d8', '#7fd4cb', '#ff6a55', '#ffab9c', '#fffaf0', '#2a1838', '#1f9c9c', '#ff8f2c', '#ffe98a'],
};
Object.assign(COATS, WORLD_COATS, BOSS_COATS, { schnauzer: ['#aeadbd', '#fff6e4', '#5b5672', '#ff9a8a', '#fffaf0', '#2a1838', '#2f2744', '#f2726e', '#d8c9b8'] });
/** the gear from the places */
const PLACE_FACTORY = {
  crown: {
    churro: { a: '#d98a3d', b: '#8a4a30', c: '#e8447a', pattern: 'plain', sticker: 'none' },
    fins: { a: '#4fc3c9', b: '#fff1d6', c: '#ff7a59', pattern: 'plain', sticker: 'none' },
    lotus: { a: '#f58cb0', b: '#fff1d6', c: '#ffd56b', pattern: 'plain', sticker: 'none' },
    thorn: { a: '#ffc56b', b: '#9a5c3a', c: '#7fae4a', pattern: 'plain', sticker: 'none' },
    anchor: { a: '#3a5aa8', b: '#fff1d6', c: '#f2552c', pattern: 'plain', sticker: 'none' },
    umbrella: { a: '#ffd23f', b: '#3f7fd8', c: '#fff1d6', pattern: 'plain', sticker: 'none' },
    bloom: { a:'#e8447a',b:'#ffd56b',c:'#fff1d6' },
    rose: { a: '#5a4a86', b: '#ff5f4a', c: '#4fc3e8', pattern: 'plain', sticker: 'none' },
  },
  // a weight wears its second colour first
  weight: {
    pretzel: { a: '#fff1d6', b: '#b5622c', c: '#fff1d6' },
    buoy: { a: '#fff1d6', b: '#f2552c', c: '#3f4bd1' },
    balloon: { a: '#ffd56b', b: '#f2552c', c: '#4fc3c9' },
    boulder: { a: '#7b7f9a', b: '#a9adc4', c: '#6fae58' },
    teacup: { a: '#fff6e6', b: '#8fc9b0', c: '#d9923f' },
    mug: { a: '#fff1d6', b: '#f2552c', c: '#8a4a30' },
    rail: { a:'#1e1b45',b:'#ffd56b',c:'#f2552c' },
    drum: { a: '#ffc23a', b: '#c8402f', c: '#fff1d6' },
  },
  tip: {
    whisk: { a: '#c98a50', b: '#8a4f34', c: '#f2b23c' },
    cart: { a: '#4a4a72', b: '#f2552c', c: '#c4c9dc' },
    chimney: { a: '#f0d6b0', b: '#a8684c', c: '#fff1d6' },
    tentpeg: { a: '#d9a866', b: '#f2552c', c: '#fff1d6' },
    paddle: { a: '#d9965a', b: '#f2552c', c: '#fff1d6' },
    boule: { a: '#aab4cc', b: '#dfe5f2', c: '#f29a3c' },
    hoof: { a:'#f2552c',b:'#ffd56b',c:'#1e1b45' },
    crayon: { a: '#e8447a', b: '#ffd56b', c: '#3f4bd1' },
  },
};
for (const k in PLACE_FACTORY) Object.assign(FACTORY[k], PLACE_FACTORY[k]);
Object.assign(FACTORY.core, WORLD_FACTORY, BOSS_FACTORY.core, { schnauzer: { a: '#f2552c', b: '#fff1d6', c: '#3f4bd1' } });
Object.assign(FACTORY.crown, BOSS_FACTORY.crown);
