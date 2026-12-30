// What nine of the Riplords wear besides the wardrobe. Each has one big shape that nobody else in the game has, seen from across the bowl:
// a crest, a cloak, wings. Three colours, one thing that is only on one side, and always something of the creature on their Lil Ripper.
// Everything is sewn onto bones by wears.js: metres from the joint, their left is +x, ahead is +z.
//   the head: eyes 0.075, crown of the skull 0.19, face 0.1 ahead    the chest: shoulders 0.14, waist -0.17, knees -0.62
const { sin, cos, PI, abs, sign, min, max, round } = Math,
  both = [-1, 1],
  mix = (a, b, t) => a + (b - a) * t,
  /** always the same dice */
  dice = (n) => abs(sin(n * 127.1 + 3.7) * 43758.5) % 1;

/** A cloak from the neck over the shoulders and down. open: half the gap in front, in radians. wide, deep: half of what it measures at the
 *  shoulders and at the hem. hem(u): how much further down there, u 0..1 from their right round the back to their left */
function cloak(b, c, { neck = 0.088, high = 0.165, top = 0.115, low = -0.6, wide = [0.23, 0.4], deep = [0.13, 0.3], back = 0, open = 0.9, folds = 7, fold = 0.02, hem = () => 0, square = 0.75, lining, rows = 16, cols = 48 }) { // prettier-ignore
  const yoke = 3,
    curve = (v) => sign(v) * abs(v) ** square;
  b.weave(rows, cols, (i, j) => {
    const u = j / cols,
      a = open + u * (2 * PI - 2 * open),
      k = i <= yoke ? 0 : (i - yoke) / (rows - yoke),
      s = sin((i / yoke) * (PI / 2)),
      out = i < yoke ? [mix(neck, wide[0], s), mix(neck, deep[0], s)] : [mix(...wide, k ** 0.85), mix(...deep, k)],
      wave = 1 + fold * 4 * k * cos(a * folds) ,
      y = i < yoke ? mix(top, high, cos((i / yoke) * (PI / 2))) : mix(top, low, k) + hem(u) * k;
    return [-curve(sin(a)) * out[0] * wave, y, curve(cos(a)) * out[1] * wave - 0.01 - back * k];
  }, (i, j) => (typeof c === 'function' ? c(i / rows, j / cols, i, j) : c), { back: lining }); // prettier-ignore
}
/** a flower as wide as r, looking along +z: rings of petals */
function bloom(b, [x, y, z], r, inks, { petals = 9, rings = 3, core = '#fff0b0', deep = 0.35 } = {}) {
  for (let k = 0; k < rings; k++) {
    const q = r * (1 - k * 0.27),
      n = petals - k * 2;
    for (let i = 0; i < n; i++) {
      const a = ((i + k * 0.5) / n) * 2 * PI;
      b.ball(q * 0.42, inks[k % inks.length], [x + cos(a) * q * 0.62, y + sin(a) * q * 0.62, z + k * r * deep * 0.5], { n: 8, s: [1, 0.62, 0.42], rot: [0, 0, a] }); // prettier-ignore
    }
  }
  b.ball(r * 0.24, core, [x, y, z + rings * r * deep * 0.45], { n: 9, s: [1, 1, 0.6] });
}

/** Xóchitl, by night in the ring: the hood of a xolo with its ears up, and a whole marigold open behind her head */
export function luchadora({ head, chest, forearmL, forearmR, shinL, shinR }) {
  const [night, flame, sun, pink] = ['#1c1426', '#ff7a12', '#ffc21f', '#f0206c'];
  // the hood: down to the brow, the dog's own face looking out over hers
  head.ball(0.123, night, [0, 0.1, -0.016], { half: true, n: 26, s: [0.98, 1, 1.02], rot: [-0.12, 0, 0] });
  head.ring(0.121, 0.011, flame, [0, 0.106, -0.016], { rot: [PI / 2 - 0.12, 0, 0], n: 34 });
  for (const s of both) {
    head.lock([[s * 0.062, 0.18, -0.01], [s * 0.1, 0.27, -0.015], [s * 0.112, 0.39, -0.035]], [0.048, 0.046, 0.026, 0], night, { flat: 0.42, face: [0, 0, 1] }); // prettier-ignore
    head.lock([[s * 0.066, 0.196, 0.012], [s * 0.099, 0.272, 0.008], [s * 0.11, 0.352, -0.014]], [0.026, 0.028, 0.012, 0], pink, { flat: 0.3, face: [0, 0, 1] }); // prettier-ignore
    // eyes of gold leaf, flames above them
    head.ball(0.026, sun, [s * 0.047, 0.142, 0.092], { n: 12, s: [1.15, 0.6, 0.34], rot: [-0.55, s * 0.42, s * 0.5] });
    head.ball(0.011, night, [s * 0.043, 0.143, 0.1], { n: 8, s: [1, 1, 0.5] });
    for (const [x, y, z, l] of [[0.078, 0.158, 0.066, 0.05], [0.098, 0.14, 0.04, 0.045]]) head.spike([s * x, y, z], [s * 0.7, 1, 0.1], l, 0.013, flame); // prettier-ignore
    // braids as thick as a rope of the ring
    for (let i = 0; i < 8; i++) head.ball(0.031 - i * 0.0012, i % 2 ? '#2b1c30' : '#3c2838', [s * (0.112 + 0.028 * sin(i * 0.5)), 0.03 - i * 0.04, -0.012 + i * 0.012], { n: 10, s: [1, 0.86, 1] }); // prettier-ignore
    head.ball(0.034, pink, [s * 0.128, -0.292, 0.082], { n: 10, s: [1, 0.7, 1] });
    head.lock([[s * 0.128, -0.29, 0.082], [s * 0.134, -0.34, 0.09], [s * 0.128, -0.39, 0.088]], [0.018, 0.026, 0], '#2b1c30');
  }
  for (let i = -1; i < 2; i++) head.spike([i * 0.02, 0.186 - abs(i) * 0.008, 0.052], [i * 0.3, 1, 0.35], i ? 0.045 : 0.075, 0.014, i ? flame : sun);
  // the marigold: three rings of petals that stand up round her
  for (const [n, long, c, z, fat] of [[17, 0.29, '#e8530c', -0.115, 0.05], [15, 0.225, flame, -0.09, 0.043], [13, 0.16, sun, -0.066, 0.034]]) // prettier-ignore
    for (let i = 0; i < n; i++) {
      const a = mix(-0.32, PI + 0.32, i / (n - 1)),
        [x, y] = [cos(a), sin(a)];
      chest.lock([[x * 0.09, 0.115 + y * 0.05, z], [x * (0.1 + long * 0.55), 0.125 + y * (0.05 + long * 0.55), z - 0.045], [x * (0.1 + long), 0.13 + y * (0.05 + long), z - 0.02]], [fat * 0.5, fat * 0.95, fat * 0.9, 0.01], c, { flat: 0.24, face: [0, 0, 1], n: 9 }); // prettier-ignore
    }
  // the cape hangs from it, petal under petal
  const ROW = [flame, '#ff9a16', '#e8530c', sun];
  cloak(chest, (v, u, i, j) => (v > 0.93 ? pink : ROW[(round(i / 2) + ((j >> 2) + (i >> 1)) % 2) % 4]), { open: 1.75, wide: [0.19, 0.36], deep: [0.13, 0.26], low: -0.62, back: 0.1, folds: 9, lining: pink, hem: (u) => -0.05 * abs(sin(u * PI * 9)) }); // prettier-ignore
  // a champion's belt, and flames that climb the cuffs and the boots
  chest.cyl(0.062, 0.062, 0.022, sun, [0, -0.19, 0.142], { rot: [PI / 2, 0, 0], n: 20 });
  bloom(chest, [0, -0.19, 0.152], 0.046, [pink, flame], { rings: 2, petals: 8 });
  for (const s of both) chest.cyl(0.036, 0.036, 0.02, '#ffd75e', [s * 0.088, -0.188, 0.122], { rot: [PI / 2, 0, s * -0.3], n: 16 });
  for (const [b, s] of [[forearmL, 1], [forearmR, -1]]) // prettier-ignore
    b.sleeve(s, () => {
      b.cyl(0.047, 0.056, 0.11, pink, [0, -0.13, 0], { n: 16 });
      for (let i = 0; i < 9; i++) b.spike([cos(i * 0.698) * 0.052, -0.08, sin(i * 0.698) * 0.052], [cos(i * 0.698) * 0.5, 1, sin(i * 0.698) * 0.5], 0.06, 0.017, i % 2 ? flame : sun); // prettier-ignore
    });
  for (const b of [shinL, shinR]) {
    b.cyl(0.062, 0.076, 0.2, flame, [0, -0.2, -0.004], { n: 18 });
    for (let i = 0; i < 9; i++) b.spike([cos(i * 0.698) * 0.07, -0.105, sin(i * 0.698) * 0.07 - 0.004], [cos(i * 0.698) * 0.25, 1, sin(i * 0.698) * 0.25], 0.085, 0.022, i % 2 ? sun : flame); // prettier-ignore
  }
}

/** Claude: thirty-six summers of salt and sun in one head of hair, and it breaks like the wave he waits for */
export function bigwave({ head, chest, forearmL, forearmR }) {
  const [gold, bleach, foam, fish, blue] = ['#d98a2e', '#ffd277', '#fff6dc', '#ff6a1a', '#1257d6'];
  // Every lock goes up, leans over to one side and comes down as spray. Those in front are the longest
  for (let k = 0; k < 5; k++)
    for (let i = 0; i < 7; i++) {
      const a = mix(-1.25, 1.35, i / 6) + k * 0.06,
        z = 0.088 - k * 0.047,
        q = dice(i + k * 11),
        h = (1.08 - k * 0.1) * (0.9 + 0.25 * q),
        [x, y] = [sin(a) * 0.098, 0.105 + cos(a) * 0.075];
      head.lock([[x, y, z * 0.95], [x * 1.05 - 0.012, y + 0.085 * h, z * 1.05 + 0.012], [x * 0.95 + 0.055, y + 0.155 * h - 0.03 * (i / 6), z + 0.012], [x * 0.9 + 0.15, y + (0.135 - 0.05 * (i / 6)) * h, z * 0.9 + 0.01], [x * 0.85 + 0.205 + 0.03 * q, y + (0.06 - 0.06 * (i / 6)) * h, z * 0.85 + 0.02]], [0.034, 0.046, 0.041, 0.026, 0.001], (i + k) % 3 === 1 ? bleach : (i + k) % 3 ? gold : '#f0ae4a', { flat: 0.62, n: 18, tip: foam, from: 0.56 }); // prettier-ignore
    }
  // the rest of it blows out behind the ears
  for (let i = 0; i < 9; i++) {
    const a = mix(-1.0, 1.0, i / 8),
      l = 0.8 + 0.4 * dice(i);
    head.lock([[sin(a) * 0.1, 0.1, -0.04 - cos(a) * 0.05], [sin(a) * 0.13 + 0.012, 0.03, -0.075 - cos(a) * 0.055], [sin(a) * 0.14 + 0.05, -0.035 * l, -0.1 - cos(a) * 0.05], [sin(a) * 0.15 + 0.12, -0.06 * l, -0.11 - cos(a) * 0.05]], [0.036, 0.042, 0.028, 0.001], i % 2 ? gold : bleach, { flat: 0.6, tip: foam, from: 0.74 }); // prettier-ignore
  }
  // teeth of the one that wanted his board
  chest.rope([[-0.095, 0.165, 0.02], [-0.075, 0.09, 0.115], [0, 0.03, 0.15], [0.075, 0.09, 0.115], [0.095, 0.165, 0.02]], 0.008, '#2a1c22', { n: 30 }); // prettier-ignore
  for (let i = -3; i < 4; i++) chest.spike([i * 0.027, 0.034 + i * i * 0.0068, 0.155 - i * i * 0.003], [i * 0.1, -1, 0.12], i ? 0.055 : 0.095, i ? 0.014 : 0.022, foam, 4); // prettier-ignore
  // The board: as long as he is, orange like the fish of the reef, and a mouthful missing
  const L = 0.98,
    half = (t) => 0.225 * sin(PI * min(1, (0.05 + t * 0.95))) ** 0.62,
    bite = (t) => max(0, 1 - ((t - 0.7) / 0.115) ** 2) ** 0.5 * 0.19 * (1 + 0.16 * abs(sin(t * 95)));
  for (const [k, c, d] of [[1, foam, 0.044], [0.86, fish, 0.054]]) {
    const right = [],
      left = [];
    for (let i = 0; i <= 60; i++) {
      const t = i / 60,
        y = (t - 0.5) * 2 * L * (k < 1 ? 0.97 : 1);
      right.push([half(t) * k, y]);
      left.unshift([-half(t) * k + bite(t) + (k < 1 && bite(t) ? 0.02 : 0), y]);
    }
    chest.cut([...right, ...left], d, c, [0.03, -0.09, -0.21], { rot: [0.05, PI, 0.24] });
  }
  chest.turned([0.03, -0.09, -0.21], [0.05, PI, 0.24], () => {
    chest.box([0.05, 1.76, 0.062], blue, [0.02, 0, 0.002]);
    chest.box([0.014, 1.8, 0.064], foam, [0.062, 0, 0.002]);
    for (const x of [-0.09, 0, 0.09]) chest.cut([[0.035, 0], [-0.05, 0], [-0.07, -0.13]], 0.012, blue, [x, -0.72, 0.06], { rot: [0, PI / 2, 0] });
  });
  // a leash round one arm, wax-white tape round the other
  forearmR.sleeve(-1, () => { for (let i = 0; i < 4; i++) forearmR.ring(0.05, 0.009, i % 2 ? blue : fish, [0, -0.09 - i * 0.022, 0], { rot: [PI / 2 + 0.1, 0, 0], n: 18 }); }); // prettier-ignore
  forearmL.sleeve(1, () => forearmL.cyl(0.047, 0.049, 0.075, foam, [0, -0.15, 0], { n: 16 }));
}

/** Yaman Taşkıran: the felt cloak of the shepherds, broad as a door, and round his neck the iron collar his dog wears against wolves */
export function shepherd({ head, chest, forearmL, forearmR }) {
  const [felt, red, blue, iron, gold] = ['#f3e6cc', '#c22b26', '#0f8f98', '#4b4a5c', '#ffb92e'];
  // the pattern of a kilim: a border at the hem and one up each edge, a row of hooks over the shoulders
  const kilim = (v, u) => {
    const e = min(u, 1 - u) * 48,
      z = round(u * 48);
    if (e < 1) return gold;
    if (e < 4) return (round(v * 32) + round(e)) % 4 < 2 ? red : blue;
    if (v > 0.95) return red;
    if (v > 0.74) return [red, blue, gold, blue][(z + round(v * 32)) % 4 === 0 ? 2 : abs((z % 8) - 4) > abs(round((v - 0.845) * 32)) ? 0 : 1];
    if (v > 0.71) return gold;
    if (v > 0.13 && v < 0.2) return z % 4 < 2 ? red : '#20304f';
    return felt;
  };
  cloak(chest, kilim, { open: 0.62, wide: [0.355, 0.45], deep: [0.175, 0.27], high: 0.19, top: 0.178, low: -0.66, folds: 3, fold: 0.006, square: 0.5, lining: '#7c2a2c', rows: 32, cols: 48 }); // prettier-ignore
  // iron, as long as a finger, all the way round
  chest.cyl(0.112, 0.106, 0.052, iron, [0, 0.196, -0.004], { n: 28 });
  for (const y of [0.17, 0.222]) chest.ring(0.111, 0.008, '#8c8ba0', [0, y, -0.004], { rot: [PI / 2, 0, 0], n: 28 });
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * 2 * PI;
    chest.spike([sin(a) * 0.106, 0.196, cos(a) * 0.106 - 0.004], [sin(a), 0.12, cos(a)], 0.092, 0.02, i % 2 ? '#d9d8e6' : '#b5b4c8', 8);
  }
  // the scarf wound round his head, and all the tassels his daughters tied into it
  for (const [y, r, c, t] of [[0.118, 0.118, red, 0.024], [0.147, 0.12, gold, 0.018], [0.172, 0.112, red, 0.025], [0.2, 0.093, blue, 0.023]]) // prettier-ignore
    head.ring(r, t, c, [0, y, -0.01], { rot: [PI / 2 - 0.1, 0.06, 0], n: 30 });
  head.ball(0.088, '#20304f', [0, 0.19, -0.012], { half: true, n: 20, s: [1, 0.62, 1] });
  for (let i = 0; i < 9; i++) {
    const a = mix(0.75, 2 * PI - 0.75, i / 8),
      [x, z] = [sin(a) * 0.135, cos(a) * 0.135 - 0.01];
    head.ball(0.013, i % 2 ? blue : gold, [x, 0.096, z], { n: 7 });
    head.lock([[x, 0.09, z], [x * 1.05, 0.055, z * 1.05], [x * 1.02, 0.015, z]], [0.006, 0.013, 0.009], i % 2 ? gold : red);
  }
  // hair to the shoulders, a lion's more than a man's
  for (let i = 0; i < 11; i++) {
    const a = mix(1.15, 2 * PI - 1.15, i / 10),
      [x, z] = [sin(a), cos(a)];
    head.lock([[x * 0.1, 0.09, z * 0.1 - 0.01], [x * 0.138, 0.01, z * 0.13 - 0.015], [x * 0.15, -0.075 - 0.04 * dice(i), z * 0.15 - 0.02]], [0.04, 0.046, 0.002], i % 3 ? '#2a1d24' : '#8d8188', { flat: 0.7 }); // prettier-ignore
  }
  // A moustache one can hang a kettle on. What lies over the mouth moves with it (body/whiskers.js), these are its two ends
  for (const s of both) head.lock([[s * 0.034, 0.014, 0.111], [s * 0.062, 0.012, 0.107], [s * 0.095, 0.03, 0.094], [s * 0.121, 0.074, 0.086], [s * 0.104, 0.104, 0.088], [s * 0.088, 0.086, 0.097]], [0.012, 0.018, 0.016, 0.012, 0.008, 0.001], '#2a1d24', { flat: 0.8, n: 26 }); // prettier-ignore
  for (const [b, s] of [[forearmL, 1], [forearmR, -1]]) // prettier-ignore
    b.sleeve(s, () => {
      b.cyl(0.056, 0.064, 0.1, iron, [0, -0.13, 0], { n: 16 });
      for (let i = 0; i < 7; i++) b.spike([cos(i * 0.9) * 0.056, -0.13, sin(i * 0.9) * 0.056], [cos(i * 0.9), 0, sin(i * 0.9)], 0.045, 0.013, '#d9d8e6');
    });
}

/** Ruth Haskell: five hundred winters' mornings, and the frost has grown antlers on her */
export function firstfrost({ head, chest, clavL, clavR, forearmL, forearmR, shinL, shinR }) {
  const [snow, ice, deep, hot] = ['#f6fbff', '#8fdcf5', '#2f7fc0', '#ff6a1f'],
    ice3 = { flat: 0.8, tip: snow, from: 0.55 };
  head.cyl(0.119, 0.116, 0.04, deep, [0, 0.128, -0.008], { n: 26 });
  for (const s of both) {
    // an elk's, of ice: one beam up and back, its tines ahead
    head.lock([[s * 0.07, 0.14, 0], [s * 0.17, 0.245, -0.03], [s * 0.255, 0.38, -0.05], [s * 0.225, 0.565, -0.02]], [0.026, 0.026, 0.022, 0.002], ice, ice3); // prettier-ignore
    for (const [a, z] of [[[[0.12, 0.19], [0.15, 0.235], [0.135, 0.315]], 0.09], [[[0.195, 0.28], [0.275, 0.3], [0.33, 0.385]], 0.02], [[[0.25, 0.375], [0.33, 0.43], [0.355, 0.52]], -0.02], [[[0.247, 0.45], [0.19, 0.49], [0.165, 0.57]], 0.0]]) // prettier-ignore
      head.lock(a.map(([x, y], i) => [s * x, y, -0.02 + (z * i) / 2]), [0.02, 0.017, 0.001], ice, ice3);
    // goggles of the glacier, pushed up: the sky in both lenses
    head.cyl(0.043, 0.043, 0.03, '#1a2340', [s * 0.047, 0.142, 0.103], { rot: [PI / 2 - 0.42, 0, s * -0.26], n: 20 });
    head.ball(0.036, hot, [s * 0.048, 0.146, 0.117], { n: 16, s: [1, 1, 0.42], rot: [-0.42, s * 0.26, 0] });
    head.ball(0.012, '#ffe2a8', [s * 0.048 - 0.012, 0.16, 0.127], { n: 8, s: [1.3, 0.7, 0.5], rot: [-0.42, 0, 0.6] });
  }
  // The braid: as thick as her arm, over one shoulder, and frozen at the end
  for (let i = 0; i < 12; i++) {
    const t = i / 11;
    head.ball(0.047 - 0.017 * t, i % 2 ? '#c23f1c' : '#ea6a2a', [-0.11 - 0.055 * sin(t * 2.4) + (i % 2 ? 0.008 : -0.008), 0.035 - t * 0.44, -0.03 + 0.15 * min(1, t * 2.2)], { n: 11, s: [1.06, 0.8, 1] }); // prettier-ignore
  }
  head.cyl(0.03, 0.03, 0.03, deep, [-0.147, -0.43, 0.12], { n: 12 });
  head.lock([[-0.147, -0.43, 0.12], [-0.15, -0.49, 0.125], [-0.143, -0.56, 0.12]], [0.022, 0.034, 0], ice, { tip: snow, from: 0.4 });
  // fur, a snowdrift of it, with icicles underneath
  for (let k = 0; k < 2; k++)
    for (let i = 0; i < 19; i++) {
      const a = (i / 19) * 2 * PI + k * 0.17,
        r = k ? 0.152 : 0.196,
        q = 0.056 + 0.016 * dice(i + k * 31);
      chest.ball(q, (i + k) % 3 ? snow : '#d6ecf8', [sin(a) * r * 1.16, (k ? 0.182 : 0.125) - 0.02 * cos(a), cos(a) * r * 0.86 - 0.012], { n: 8, s: [1, 0.82, 1] }); // prettier-ignore
    }
  for (const [b, s] of [[clavL, 1], [clavR, -1]]) // prettier-ignore
    for (const [x, z, l] of [[0.115, 0.075, 0.1], [0.15, 0.03, 0.17], [0.158, -0.02, 0.12], [0.14, -0.07, 0.15]]) b.spike([s * x, -0.02, z], [s * 0.3, -1, z * 1.5], l, 0.022, ice, 6); // prettier-ignore
  // two axes across her back
  for (const s of both)
    chest.turned([s * 0.02, -0.02, -0.2 - (s > 0 ? 0.026 : 0)], [0, 0, s * 0.62], () => {
      chest.cyl(0.013, 0.013, 0.78, hot, [0, 0, 0], { n: 10 });
      chest.lock([[0.03, 0.36, 0], [0.1, 0.4, 0], [0.19, 0.375, 0], [0.24, 0.3, 0]], [0.02, 0.024, 0.017, 0.002], '#c9d6e6', { flat: 0.4 });
      chest.cut([[0, 0.34], [-0.1, 0.33], [-0.1, 0.42], [0, 0.4]], 0.016, '#c9d6e6', [0, 0, 0]);
      chest.cyl(0.018, 0.018, 0.12, '#1a2340', [0, -0.31, 0], { n: 10 });
      chest.spike([0, -0.38, 0], [0, -1, 0], 0.06, 0.012, '#c9d6e6');
    });
  // the star of a ranger, so nobody forgets whose mountain it is
  chest.cut(Array.from({ length: 10 }, (_, i) => [sin(i * 0.628) * (i % 2 ? 0.018 : 0.042), cos(i * 0.628) * (i % 2 ? 0.018 : 0.042)]), 0.014, '#ffc531', [0.075, 0.015, 0.153], { rot: [0, 0.15, 0] }); // prettier-ignore
  for (const [b, s] of [[forearmL, 1], [forearmR, -1]]) b.sleeve(s, () => { for (let i = 0; i < 9; i++) b.ball(0.032, i % 2 ? snow : '#d6ecf8', [cos(i * 0.698) * 0.045, -0.165, sin(i * 0.698) * 0.045], { n: 8 }); }); // prettier-ignore
  for (const b of [shinL, shinR]) for (let i = 0; i < 10; i++) b.ball(0.041, i % 2 ? snow : '#d6ecf8', [cos(i * 0.628) * 0.06, -0.15, sin(i * 0.628) * 0.06 - 0.004], { n: 8 }); // prettier-ignore
}

/** Inonge Mubita: she stands in the river up to her eyes like the old ones do, and wears their back */
export function riverqueen({ head, chest, clavL, clavR, forearmL, forearmR }) {
  const [scale, dark, belly, gold, red] = ['#1d8a5a', '#0c4a40', '#f4e3a6', '#ffbe26', '#e8361f'];
  // Her hair, built up like a crown and held in gold
  head.lathe([[0.112, 0.1], [0.116, 0.14], [0.108, 0.19], [0.104, 0.26], [0.122, 0.34], [0.142, 0.4], [0.128, 0.435], [0.0001, 0.45]], '#241a26', [0, 0, -0.012], { smooth: true, n: 26, rot: [-0.3, 0, 0] }); // prettier-ignore
  for (const [y, z, r] of [[0.155, -0.02, 0.118], [0.195, -0.034, 0.111], [0.235, -0.046, 0.108], [0.275, -0.058, 0.11]]) head.ring(r, 0.0125, gold, [0, y, z], { rot: [PI / 2 - 0.3, 0, 0], n: 30 }); // prettier-ignore
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 2 * PI;
    head.ball(0.014, i % 2 ? red : gold, [sin(a) * 0.137, 0.375 + cos(a) * 0.04, -0.105 + cos(a) * 0.132], { n: 7 });
  }
  for (const s of both) {
    head.ring(0.044, 0.008, gold, [s * 0.108, -0.028, 0.012], { rot: [0, s * 0.6, 0], n: 22 });
    head.spike([s * 0.108, -0.066, 0.012], [0, -1, 0], 0.05, 0.012, belly, 5);
  }
  // a collar of gold, plate over plate, and the teeth on it
  for (let k = 0; k < 4; k++) chest.lathe([[0.083 + k * 0.034, 0.182 - k * 0.023], [0.119 + k * 0.034, 0.162 - k * 0.03]], k % 2 ? red : gold, [0, 0, -0.006], { n: 34, s: [1.12, 1, 0.92] }); // prettier-ignore
  for (let i = 0; i < 17; i++) {
    const a = mix(-1.45, 1.45, i / 16);
    chest.spike([sin(a) * 0.238, 0.075, cos(a) * 0.196 - 0.006], [sin(a) * 0.55, -1, cos(a) * 0.55], 0.075, 0.016, '#fff6de', 5);
  }
  // The back of a crocodile: scutes in rows, two crests down the middle, a tail that touches the ground
  const wide = (v) => mix(0.19, 0.055, v ** 1.5);
  chest.weave(22, 12, (i, j) => {
    const v = i / 22,
      x = (j / 12 - 0.5) * 2;
    return [x * wide(v), mix(0.12, -0.98, v) , -0.135 - 0.05 * (1 - x * x) - 0.2 * v ** 1.4];
  }, (i, j) => (j < 1 || j > 10 ? belly : (i + j) % 2 ? scale : dark), { back: red }); // prettier-ignore
  for (let i = 0; i < 14; i++) {
    const v = (i + 0.4) / 14.5;
    for (const s of both) chest.spike([s * wide(v) * 0.36, mix(0.1, -0.96, v), -0.172 - 0.2 * v ** 1.4], [s * 0.18, 0.55, -1], 0.092 - 0.05 * v, 0.036 - 0.018 * v, i % 3 ? scale : gold, 4); // prettier-ignore
  }
  // One shoulder is its head, jaws open
  clavL.turned([0.112, 0.012, -0.01], [0.1, 0.62, 0], () => {
    // the lower jaw, and what is behind the teeth
    clavL.lock([[0, 0.0, -0.08], [0, -0.022, 0.03], [0, -0.034, 0.13], [0, -0.03, 0.21]], [0.05, 0.08, 0.06, 0.02], dark, { flat: 0.4, face: [0, 1, 0] });
    clavL.lock([[0, 0.02, -0.04], [0, 0.008, 0.06], [0, 0.002, 0.17]], [0.05, 0.06, 0.02], red, { flat: 0.3, face: [0, 1, 0] });
    for (const s of both) for (let i = 0; i < 4; i++) clavL.spike([s * (0.058 - i * 0.009), -0.012, 0.075 + i * 0.036], [s * 0.2, 1, 0], 0.034, 0.01, '#fff6de', 5);
    clavL.lock([[0, 0.02, -0.13], [0, 0.055, -0.03], [0, 0.05, 0.08], [0, 0.06, 0.19], [0, 0.075, 0.25]], [0.05, 0.1, 0.085, 0.06, 0.028], scale, { flat: 0.55, face: [0, 1, 0], m: 10 }); // prettier-ignore
    for (const s of both) {
      clavL.ball(0.032, dark, [s * 0.045, 0.118, 0.01], { n: 10 });
      clavL.ball(0.022, gold, [s * 0.056, 0.124, 0.022], { n: 10 });
      clavL.ball(0.009, '#1a1420', [s * 0.063, 0.127, 0.038], { n: 6, s: [0.6, 1.5, 0.8] });
      clavL.ball(0.013, dark, [s * 0.022, 0.1, 0.222], { n: 7 });
      for (let i = 0; i < 6; i++) clavL.spike([s * (0.076 - i * 0.008), 0.018 + i * 0.004, 0.06 + i * 0.034], [s * 0.2, -1, 0], 0.042, 0.011, '#fff6de', 5);
    }
    for (let i = 0; i < 4; i++) clavL.spike([0, 0.108 - i * 0.004, -0.02 - i * 0.034], [0, 1, -0.5], 0.05, 0.022, gold, 4);
  });
  clavR.ball(0.082, gold, [-0.1, -0.005, 0], { n: 16, s: [1, 0.72, 1] });
  clavR.ball(0.052, red, [-0.112, 0.022, 0], { n: 14, s: [1, 0.8, 1] });
  for (const [b, s] of [[forearmL, 1], [forearmR, -1]]) b.sleeve(s, () => { for (let i = 0; i < 6; i++) b.ring(0.044, 0.0095, i % 3 === 1 ? red : gold, [0, -0.075 - i * 0.021, 0], { rot: [PI / 2, 0, 0], n: 16 }); }); // prettier-ignore
}

/** Magali Roubaud: when she calls out the price of the sea bream, ships turn round. The wind lives in her hair */
export function admiral({ head, chest, clavL, clavR, forearmL, forearmR }) {
  const [navy, red, gold, white, hot] = ['#16265e', '#e3242b', '#ffbf2b', '#fff3dc', '#ff7a35'];
  // All of it goes the way the mistral goes: to one side, in spines, like the fins of a scorpion fish
  for (let i = 0; i < 15; i++) {
    const t = i / 14,
      z = 0.085 - t * 0.175,
      up = 0.9 + 0.5 * dice(i + 5),
      l = 0.8 + 0.42 * dice(i * 3);
    head.lock([[-0.095, 0.1 + 0.07 * sin(t * PI), z * 0.8], [-0.05, 0.205 + 0.02 * up, z * 0.9], [0.1, 0.215 + 0.055 * up * (1 - t * 0.4), z], [0.24 * l, 0.2 + 0.1 * up * (1 - t * 0.8), z - 0.02], [0.36 * l, 0.225 + 0.12 * up * (1 - t), z - 0.05]], [0.026, 0.05, 0.052, 0.032, 0.001], i % 3 === 1 ? hot : red, { flat: 0.62, tip: gold, from: 0.8, n: 22 }); // prettier-ignore
  }
  for (let i = 0; i < 9; i++) {
    const y = 0.13 - i * 0.026,
      l = 0.85 + 0.35 * dice(i + 40);
    head.lock([[-0.085, y, -0.07], [0.02, y + 0.01, -0.125], [0.15, y - 0.01, -0.11], [0.29 * l, y + 0.03 - i * 0.012, -0.09]], [0.03, 0.05, 0.036, 0.001], i % 2 ? red : '#b5162a', { flat: 0.62, tip: gold, from: 0.84, n: 18 }); // prettier-ignore
  }
  head.ring(0.03, 0.0065, gold, [-0.106, 0.0, 0.01], { rot: [0, -0.5, 0], n: 18 });
  // The coat of an admiral. She has never put her arms in it
  const trim = (v, u) => {
    const e = min(u, 1 - u) * 48;
    return e < 2 ? gold : v > 0.95 ? gold : v > 0.86 && v < 0.91 ? white : navy;
  };
  cloak(chest, trim, { open: 1.02, wide: [0.225, 0.44], deep: [0.13, 0.33], low: -0.74, back: 0.1, folds: 6, fold: 0.022, lining: red, rows: 26 }); // prettier-ignore
  for (const s of both) {
    // lapels thrown wide open, one row of buttons each
    chest.cut([[0, 0.07], [s * 0.085, 0.045], [s * 0.115, -0.08], [s * 0.03, -0.3]], 0.016, red, [s * 0.1, 0.1, 0.125], { rot: [-0.06, s * 0.5, 0] }); // prettier-ignore
    for (let i = 0; i < 3; i++) chest.ball(0.015, gold, [s * (0.165 - i * 0.008), 0.055 - i * 0.075, 0.128 - i * 0.004], { n: 9, s: [1, 1, 0.6] });
  }
  for (const [b, s] of [[clavL, 1], [clavR, -1]]) { // prettier-ignore
    b.cyl(0.092, 0.084, 0.03, gold, [s * 0.135, 0.03, -0.008], { n: 22, rot: [0, 0, s * -0.2] });
    b.ball(0.058, '#ffe08a', [s * 0.135, 0.044, -0.008], { n: 14, s: [1, 0.4, 1], rot: [0, 0, s * -0.2] });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 2 * PI;
      b.lock([[s * 0.137 + cos(a) * 0.086, 0.022 - s * cos(a) * 0.018, sin(a) * 0.086 - 0.008], [s * 0.139 + cos(a) * 0.102, -0.03, sin(a) * 0.1 - 0.008], [s * 0.14 + cos(a) * 0.1, -0.078, sin(a) * 0.1 - 0.008]], [0.011, 0.0135, 0.011], i % 2 ? gold : '#e89a1c', { m: 5, n: 6 }); // prettier-ignore
    }
  }
  // the hook she lands tuna with, across her back
  chest.turned([0, -0.12, -0.42], [0, 0, 0.72], () => {
    chest.cyl(0.016, 0.018, 1.15, '#a8642e', [0, 0, 0], { n: 10 });
    chest.lock([[0, 0.56, 0], [0.02, 0.68, 0], [0.12, 0.73, 0], [0.18, 0.64, 0], [0.145, 0.57, 0]], [0.018, 0.021, 0.021, 0.016, 0.001], '#c6cfdf', { n: 24 });
    for (const y of [0.5, -0.5]) chest.cyl(0.022, 0.022, 0.07, red, [0, y, 0], { n: 10 });
  });
  // gloves of a fishwife, up to the elbow
  for (const [b, s] of [[forearmL, 1], [forearmR, -1]]) b.sleeve(s, () => { b.cyl(0.048, 0.062, 0.13, '#ffc31f', [0, -0.115, 0], { n: 18 }); b.ring(0.062, 0.01, '#f09a10', [0, -0.05, 0], { rot: [PI / 2, 0, 0], n: 18 }); }); // prettier-ignore
}

/** Leif Halvorsen: his great-grandfather came from Bergen to fell the big trees. He climbs them, and by now they grow on him */
export function treetop({ head, chest, clavL, clavR, shinL, shinR }) {
  const [moss, fern, slate, bark, fire] = ['#3f7d3a', '#a9d43c', '#33527e', '#5a3a2e', '#ff7f1f'];
  // The plumes of the heron, all on one side of a band of bark, as long as his arm
  head.cyl(0.119, 0.117, 0.036, bark, [0, 0.13, -0.008], { n: 26 });
  head.ball(0.026, fire, [-0.112, 0.138, 0.03], { n: 12, s: [0.5, 1, 1] });
  for (const [x, h, l, c, w] of [[0, 0.42, 0.5, '#22304f', 0.036], [0.02, 0.33, 0.44, slate, 0.032], [0.035, 0.23, 0.36, '#dfeaf2', 0.028]]) // prettier-ignore
    head.lock([[-0.108, 0.135, 0.03], [-0.135 - x, 0.135 + h * 0.55, 0.0], [-0.2 - x * 2, 0.12 + h, -0.12], [-0.31 - x * 3, 0.06 + h * 0.92, -0.12 - l * 0.4], [-0.4 - x * 3, h * 0.66, -0.12 - l * 0.55]], [0.012, w * 0.8, w, w * 0.7, 0.001], c, { flat: 0.24, face: [0.5, 0.2, 1], tip: fire, from: 0.86, n: 24 }); // prettier-ignore
  // hair and beard that have not met scissors since he got the job
  for (let i = 0; i < 15; i++) {
    const a = mix(1.0, 2 * PI - 1.0, i / 14),
      [x, z] = [sin(a), cos(a)],
      q = dice(i + 9),
      l = 0.75 + 0.5 * q;
    head.lock([[x * 0.1, 0.12, z * 0.105 - 0.01], [x * 0.143, 0.03, z * 0.135 - 0.02], [x * 0.142, -0.06 * l, z * 0.15 - 0.02], [x * 0.18, -0.14 * l, z * 0.17 - 0.015], [x * 0.17, -0.235 * l, z * 0.16 - 0.01]], [0.034, 0.041, 0.036, 0.029, 0.001], i % 2 ? '#e0a03c' : '#f7cf72', { flat: 0.6 }); // prettier-ignore
  }
  // From the chin down it is one great wedge, ringed twice in copper. The mouth has the rest of the beard to itself
  for (let i = 0; i < 9; i++) {
    const x = ((i * 4) % 9) / 4 - 1,
      l = 1 - 0.35 * abs(x);
    head.lock([[x * 0.07, -0.022 + 0.02 * abs(x), 0.075 - 0.03 * abs(x)], [x * 0.082, -0.075, 0.102 - 0.02 * abs(x)], [x * 0.06, -0.075 - 0.095 * l, 0.125], [x * 0.03, -0.075 - 0.185 * l, 0.138]], [0.02, 0.03, 0.024, 0.001], i % 2 ? '#e0a03c' : '#f7cf72', { flat: 0.7 }); // prettier-ignore
  }
  head.cyl(0.034, 0.042, 0.022, fire, [0, -0.188, 0.133], { n: 14, rot: [0.1, 0, 0] });
  // the forest itself, in four layers of fronds, darker towards the ground, heron blue underneath
  const INK = [fern, '#6fae3a', moss, '#2a5f4a', slate];
  cloak(chest, (v, u, i, j) => (v > 0.965 ? '#dfeaf2' : INK[min(4, Math.floor(v * 5.2 + 0.45 * abs(((j % 4) - 2) / 2)))]), { open: 0.72, wide: [0.225, 0.43], deep: [0.14, 0.3], low: -0.5, back: 0.05, folds: 12, fold: 0.012, lining: slate, rows: 28, cols: 48, hem: (u) => -0.09 * abs(sin(u * PI * 12)) }); // prettier-ignore
  // One shoulder is a piece of the oldest cedar. Shelf fungus and ferns were already on it
  clavL.turned([0.14, 0.055, -0.01], [0, 0, -0.5], () => {
    clavL.cyl(0.115, 0.095, 0.19, bark, [0, 0, 0], { n: 11 });
    clavL.cyl(0.085, 0.085, 0.012, '#d9a066', [0, 0.098, 0], { n: 14 });
    for (const r of [0.028, 0.055]) clavL.ring(r, 0.005, '#a8683a', [0, 0.105, 0], { rot: [PI / 2, 0, 0], n: 16 });
    for (let i = 0; i < 7; i++) clavL.lock([[cos(i * 0.9) * 0.1, -0.09, sin(i * 0.9) * 0.1], [cos(i * 0.9) * 0.112, 0, sin(i * 0.9) * 0.112], [cos(i * 0.9) * 0.098, 0.1, sin(i * 0.9) * 0.098]], [0.03, 0.022, 0.012], i % 2 ? '#74493a' : bark); // prettier-ignore
    for (const [y, a, r] of [[-0.03, 1.1, 0.055], [0.035, 1.5, 0.043], [0.0, 0.35, 0.04]]) clavL.ball(r, fire, [cos(a) * 0.112, y, sin(a) * 0.112], { n: 12, s: [1, 0.34, 1] }); // prettier-ignore
    for (let i = 0; i < 14; i++) {
      const a = i * 0.45 + 0.3,
        l = 0.7 + 0.6 * dice(i);
      clavL.lock([[cos(a) * 0.06, 0.09, sin(a) * 0.06], [cos(a) * 0.1, 0.09 + 0.12 * l, sin(a) * 0.1], [cos(a) * 0.19 * l, 0.09 + 0.16 * l, sin(a) * 0.19 * l], [cos(a) * 0.25 * l, 0.07 + 0.1 * l, sin(a) * 0.25 * l]], [0.006, 0.019, 0.017, 0.001], i % 2 ? fern : '#6fae3a', { flat: 0.25, face: [0, 1, 0.3] }); // prettier-ignore
    }
  });
  for (let i = 0; i < 7; i++) clavR.ball(0.045, i % 2 ? moss : '#6fae3a', [-0.09 - 0.05 * cos(i * 0.9), 0.02 + 0.02 * dice(i), 0.06 * sin(i * 0.9)], { n: 8, s: [1, 0.7, 1] }); // prettier-ignore
  // rope over the chest, and the irons he climbs with
  for (const o of [0, 0.024]) chest.rope([[0.13, 0.13, 0.09 + o * 0.3], [0.05, 0.03 - o, 0.158], [-0.05, -0.07 - o, 0.162], [-0.15, -0.16 - o, 0.1]], 0.013, o ? '#ffc98a' : fire, { n: 24 }); // prettier-ignore
  chest.ring(0.033, 0.009, '#d8dfec', [0.0, -0.035, 0.176], { n: 16, s: [0.8, 1.35, 1], rot: [0, 0, 0.6] });
  for (const [b, s] of [[shinL, 1], [shinR, -1]]) { // prettier-ignore
    for (const y of [-0.12, -0.19, -0.26]) b.ring(0.071, 0.011, fire, [0, y, -0.004], { rot: [PI / 2, 0, 0], n: 18 });
    b.box([0.014, 0.24, 0.03], '#c6cfdf', [s * -0.066, -0.2, 0]);
    b.spike([s * -0.066, -0.31, 0], [s * -0.6, -1, 0], 0.075, 0.015, '#c6cfdf');
  }
}

/** Cornelia Vandergriff: the first Vandergriff sold somebody the island. She lent the museum its griffin, and its wings to herself */
export function griffin({ head, chest, forearmL, forearmR }) {
  const [ivory, gold, ink, blue] = ['#fff5e2', '#f7b52c', '#1b1524', '#2c5fd0'];
  // Hair like a piece of sculpture: it goes up, thinks about it, and turns over
  head.ball(0.121, ivory, [0, 0.1, -0.018], { half: true, n: 24, s: [1, 1.02, 1.02] });
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 0.031,
      h = 1 - abs(i - 3) * 0.06;
    head.lock([[x * 1.1, 0.12, 0.085], [x * 1.25, 0.235 * h, 0.07], [x * 1.35, 0.37 * h, -0.01], [x * 1.35, 0.44 * h, -0.13], [x * 1.2, 0.36 * h, -0.225], [x, 0.285 * h, -0.17]], [0.024, 0.045, 0.05, 0.045, 0.03, 0.002], i === 4 ? ink : i % 2 ? ivory : '#e3dbe8', { n: 26 }); // prettier-ignore
  }
  // glasses as round as portholes
  for (const s of both) {
    head.ring(0.049, 0.0095, ink, [s * 0.052, 0.07, 0.113], { rot: [0, s * 0.22, 0], n: 28 });
    head.ring(0.049, 0.0042, gold, [s * 0.053, 0.07, 0.1215], { rot: [0, s * 0.22, 0], n: 28 });
    head.rope([[s * 0.1, 0.075, 0.1], [s * 0.114, 0.078, 0.03], [s * 0.108, 0.072, -0.02]], 0.006, ink, { n: 8 });
    // a tile from Delft on each ear
    head.box([0.012, 0.046, 0.046], '#eef4ff', [s * 0.112, -0.012, 0.01], { rot: [PI / 4, 0, 0] });
    head.ball(0.013, blue, [s * 0.117, -0.012, 0.01], { n: 8, s: [0.5, 1, 1] });
    head.lock([[s * 0.113, -0.04, 0.01], [s * 0.115, -0.07, 0.012], [s * 0.114, -0.1, 0.01]], [0.005, 0.013, 0.002], gold);
  }
  head.rope([[-0.022, 0.066, 0.12], [0, 0.074, 0.126], [0.022, 0.066, 0.12]], 0.006, ink, { n: 6 });
  // The wings: three rows of feathers, every edge gilded
  for (const s of both)
    for (const [n, long, c, z, y] of [[8, 0.53, ivory, -0.15, 0.0], [7, 0.36, gold, -0.13, 0.02], [6, 0.23, blue, -0.11, 0.04]]) // prettier-ignore
      for (let i = 0; i < n; i++) {
        const a = mix(1.36, -0.5, i / (n - 1)),
          l = long * (1 - 0.32 * (i / (n - 1)) ** 1.4),
          [x, q] = [cos(a), sin(a)];
        chest.lock([[s * 0.1, 0.1 + y, z], [s * (0.13 + x * l * 0.5), 0.11 + y + q * l * 0.5, z - 0.05], [s * (0.13 + x * l * 0.93), 0.11 + y + q * l * 0.93 + 0.02, z - 0.055], [s * (0.13 + x * l), 0.11 + y + q * l + 0.035, z - 0.05]], [0.016, 0.041, 0.046, 0.006], c, { flat: 0.2, face: [0, 0, 1], tip: c === ivory ? gold : ivory, from: 0.9, n: 14 }); // prettier-ignore
      }
  // a train of black, and through it the gold the broken griffin was mended with
  const crack = (v, u) => abs(((u * 5 + 0.22 * sin(v * 21) + 0.13 * sin(v * 47 + u * 9)) % 1) - 0.5) < 0.05;
  cloak(chest, (v, u) => (v > 0.96 || crack(v, u) ? gold : ink), { open: 1.72, wide: [0.17, 0.42], deep: [0.13, 0.46], low: -0.96, back: 0.16, folds: 5, fold: 0.03, lining: gold, rows: 44, cols: 90 }); // prettier-ignore
  // beads she has been given by nine presidents of the board
  for (let k = 0; k < 3; k++)
    for (let i = 0; i < 15; i++) {
      const a = mix(-1.25, 1.25, i / 14),
        r = 0.098 + k * 0.024;
      chest.ball(0.0165 + k * 0.004, [gold, blue, ivory][(i + k) % 3], [sin(a) * r, 0.155 - k * 0.036 - 0.055 * cos(a), 0.022 + cos(a) * (0.092 + k * 0.016)], { n: 8 }); // prettier-ignore
    }
  for (const [b, s] of [[forearmL, 1], [forearmR, -1]]) b.sleeve(s, () => { b.cyl(0.043, 0.058, 0.15, gold, [0, -0.13, 0], { n: 18 }); for (const y of [-0.075, -0.19]) b.ring(y > -0.1 ? 0.058 : 0.046, 0.009, ivory, [0, y, 0], { rot: [PI / 2, 0, 0], n: 18 }); }); // prettier-ignore
}

/** Otto Baumgartner: eleven, and the whole zoo is his circus. His great-grandfather kept the tigers, and he has the hat to prove it */
export function ringmaster({ head, chest, hips, clavL, clavR, forearmL, forearmR }) {
  const [tiger, sun, ink, cream, red] = ['#ff7412', '#ffb52e', '#1d1524', '#fff1d2', '#d8203a'];
  // a mane, not a haircut
  for (let k = 0; k < 2; k++)
    for (let i = 0; i < 13; i++) {
      const a = mix(k ? 0.95 : 0.62, 2 * PI - (k ? 0.95 : 0.62), i / 12),
        [x, z] = [sin(a), cos(a)],
        l = 0.85 + 0.35 * dice(i + k * 20);
      head.lock([[x * 0.095, 0.115 - k * 0.055, z * 0.1 - 0.012], [x * 0.15, 0.1 - k * 0.09, z * 0.14 - 0.02], [x * 0.215 * l, 0.12 - k * 0.15, z * 0.19 * l - 0.02]], [0.036, 0.048, 0.001], (i + k) % 2 ? tiger : sun, { flat: 0.66, tip: abs(i - 6) > 3 ? null : ink, from: 0.76 }); // prettier-ignore
    }
  // The hat, far too big, with ears. It has slipped to one side since 1911
  head.turned([0.022, 0.158, -0.01], [-0.08, 0, -0.2], () => {
    head.cyl(0.196, 0.196, 0.017, ink, [0, 0, 0], { n: 32, s: [1, 1, 0.95] });
    head.lathe([[0.116, 0.005], [0.112, 0.07], [0.122, 0.17], [0.146, 0.275], [0.143, 0.283], [0.0001, 0.284]], tiger, [0, 0, 0], { n: 30 });
    head.cyl(0.1185, 0.1165, 0.052, red, [0, 0.035, 0], { n: 30 });
    // stripes run in from both sides
    for (const s of both)
      for (let i = 0; i < 3; i++) for (const f of [1, -1]) {
        const y = 0.105 + i * 0.056,
          r = 0.119 + i * 0.0095,
          p = (a) => [s * sin(a) * r, y + (1.45 - a) * 0.022, f * cos(a) * r];
        head.lock([p(1.57), p(1.1), p(0.7), p(0.34)], [0.021, 0.018, 0.011, 0.001], ink, { flat: 1, n: 12, m: 6 });
      }
    for (const s of both) {
      head.ball(0.056, tiger, [s * 0.108, 0.292, 0], { n: 16, s: [1, 1.05, 0.45] });
      head.ball(0.034, cream, [s * 0.108, 0.292, 0.014], { n: 14, s: [1, 1.05, 0.45] });
    }
    bloom(head, [0, 0.035, 0.121], 0.034, [sun, cream], { rings: 2, petals: 8, core: red });
  });
  // Tails: of a coat, and of a tiger
  const stripes = (v, u, i, j) => (v > 0.95 ? sun : (i + 2 * abs(((j / 2) | 0) % 6 - 3)) % 7 < 2 ? ink : tiger);
  cloak(chest, stripes, { open: 1.95, neck: 0.1, high: 0.05, top: -0.02, wide: [0.155, 0.31], deep: [0.135, 0.33], low: -0.7, back: 0.05, folds: 2, fold: 0.02, lining: red, rows: 30, cols: 40, hem: (u) => 0.32 * max(0, 1 - abs(u - 0.5) * 7) }); // prettier-ignore
  const T = [[0, -0.03, -0.13], [-0.05, -0.16, -0.3], [-0.2, -0.2, -0.42], [-0.36, -0.05, -0.4], [-0.36, 0.16, -0.34], [-0.26, 0.22, -0.32]];
  hips.lock(T, [0.03, 0.036, 0.036, 0.036, 0.04, 0.012], tiger, { n: 30, tip: ink, from: 0.84 });
  for (let i = 0; i < 5; i++) {
    const p = T[i].map((v, k) => mix(v, T[i + 1][k], 0.55));
    hips.ball(0.041, ink, p, { n: 10, s: [1, 0.5, 1], rot: [0.5, 0, i > 2 ? 0 : 1] });
  }
  // gold on the shoulders, whether they can carry it or not
  for (const [b, s] of [[clavL, 1], [clavR, -1]]) { // prettier-ignore
    b.ball(0.098, sun, [s * 0.128, 0.022, -0.004], { n: 18, s: [1.05, 0.5, 1] });
    b.ball(0.06, red, [s * 0.128, 0.052, -0.004], { n: 14, s: [1, 0.5, 1] });
    for (let i = 0; i < 14; i++) b.lock([[s * 0.128 + cos(i * 0.449) * 0.094, 0.012, sin(i * 0.449) * 0.09], [s * 0.13 + cos(i * 0.449) * 0.106, -0.03, sin(i * 0.449) * 0.1], [s * 0.13 + cos(i * 0.449) * 0.1, -0.066, sin(i * 0.449) * 0.095]], [0.011, 0.014, 0.009], i % 2 ? sun : '#f09a1c', { m: 5, n: 6 }); // prettier-ignore
  }
  // a bow as wide as he is
  for (const s of both) chest.lock([[s * 0.012, 0.125, 0.128], [s * 0.075, 0.15, 0.135], [s * 0.125, 0.125, 0.11]], [0.012, 0.045, 0.034], red, { flat: 0.45 });
  chest.ball(0.026, sun, [0, 0.125, 0.14], { n: 12 });
  for (const [b, s] of [[forearmL, 1], [forearmR, -1]]) b.sleeve(s, () => { b.cyl(0.05, 0.07, 0.085, red, [0, -0.13, 0], { n: 18 }); b.ring(0.07, 0.009, sun, [0, -0.088, 0], { rot: [PI / 2, 0, 0], n: 18 }); }); // prettier-ignore
}
