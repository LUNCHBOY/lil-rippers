// What the Riplords wear besides the wardrobe. First come clothes somebody could walk down their street in, cut large (body/fabrics.js), then
// one or two things here that only they would dare to wear. Nothing is a costume: every piece is something people really put on.
// Everything is sewn onto bones by wears.js: metres from the joint, their left is +x, ahead is +z.
//   the head: eyes 0.075, crown of the skull 0.19, face 0.1 ahead    the chest: shoulders 0.14, waist -0.17    the hips: belt 0.03
const { sin, cos, PI, abs } = Math,
  both = [-1, 1],
  mix = (a, b, t) => a + (b - a) * t,
  /** always the same dice */
  dice = (n) => abs(sin(n * 127.1 + 3.7) * 43758.5) % 1;

/** a flower as wide as r, looking along +z: rings of petals */
function bloom(b, [x, y, z], r, inks, { petals = 9, rings = 3, core = '#fff0b0' } = {}) {
  for (let k = 0; k < rings; k++) {
    const q = r * (1 - k * 0.27),
      n = petals - k * 2;
    for (let i = 0; i < n; i++) {
      const a = ((i + k * 0.5) / n) * 2 * PI;
      b.ball(q * 0.42, inks[k % inks.length], [x + cos(a) * q * 0.62, y + sin(a) * q * 0.62, z + k * r * 0.18], { n: 8, s: [1, 0.62, 0.42], rot: [0, 0, a] }); // prettier-ignore
    }
  }
  b.ball(r * 0.24, core, [x, y, z + rings * r * 0.16], { n: 9, s: [1, 1, 0.6] });
}
/** a chain round the neck, on the chest. drop: how low it hangs. r, thick: one link */
function chain(b, c, { drop = 0.1, wide = 0.092, r = 0.013, thick = 0.0046, n = 26, z = 0.128 } = {}) {
  for (let i = 0; i < n; i++) {
    const t = (i / (n - 1)) * 2 - 1,
      u = 1 - t * t;
    b.ring(r, thick, c, [sin((t * PI) / 2) * wide, 0.165 - drop * u ** 0.8, 0.02 + (z - 0.02) * u ** 0.45], { n: 10, rot: [i % 2 ? 0.5 : -0.6, i % 2 ? 1 : 0.2, -t * 1.1], s: [1.25, 1, 1] }); // prettier-ignore
  }
}
/** a climber's clip */
const clip = (b, c, at, rot = [0, 0, 0], k = 1) => b.ring(0.021 * k, 0.0055 * k, c, at, { n: 16, s: [0.78, 1.45, 1], rot });
/** sheepskin: a collar of curls that lies on the shoulders. */
function fleece(b, inks, { r = 0.118, y = 0.15, fat = 0.036, n = 17, rows = 2, open = 0.55 } = {}) {
  for (let k = 0; k < rows; k++)
    for (let i = 0; i < n; i++) {
      const a = mix(open, 2 * PI - open, i / (n - 1)),
        q = r + k * 0.03;
      b.ball(fat * (0.92 + 0.2 * dice(i + k * 31)), inks[(i + k) % inks.length], [sin(a) * q * 1.12, y - k * 0.022 - 0.03 * cos(a), cos(a) * q * 0.9 - 0.008], { n: 8, s: [1, 0.86, 1] }); // prettier-ignore
    }
}

/** Xóchitl Ibarra: her mask from last night is pushed up like a beanie, and the belt she won hangs over her trousers */
export function luchadora({ head, chest, hips }) {
  const [night, flame, sun, pink] = ['#1c1426', '#ff7a12', '#ffc21f', '#f0206c'];
  head.ball(0.122, pink, [0, 0.105, -0.014], { half: true, n: 26, s: [0.98, 0.94, 1.02], rot: [-0.2, 0, 0] });
  head.ring(0.12, 0.0085, sun, [0, 0.108, -0.014], { rot: [PI / 2 - 0.2, 0, 0], n: 34 });
  for (const s of both) {
    head.ball(0.031, sun, [s * 0.043, 0.166, 0.081], { n: 14, s: [1.15, 0.72, 0.3], rot: [-0.72, s * 0.35, s * 0.45] });
    head.ball(0.019, night, [s * 0.041, 0.168, 0.088], { n: 12, s: [1.15, 0.7, 0.3], rot: [-0.72, s * 0.35, s * 0.45] });
    // two braids, as thick as a rope of the ring
    for (let i = 0; i < 8; i++) head.ball(0.028 - i * 0.001, i % 2 ? '#2b1c30' : '#3c2838', [s * (0.108 + 0.026 * sin(i * 0.5)), 0.03 - i * 0.037, -0.012 + i * 0.013], { n: 10, s: [1, 1, 1] }); // prettier-ignore
    head.ball(0.026, flame, [s * 0.124, -0.268, 0.085], { n: 10, s: [1, 0.7, 1] });
    head.lock([[s * 0.124, -0.268, 0.085], [s * 0.13, -0.31, 0.092], [s * 0.125, -0.35, 0.09]], [0.016, 0.023, 0], '#2b1c30');
  }
  bloom(head, [0.118, 0.075, 0.03], 0.046, [flame, sun], { rings: 2 });
  chain(chest, sun, { drop: 0.075, r: 0.011 });
  // the belt, on the slant like a bag
  hips.turned([0, 0.0, 0], [0.1, 0, -0.14], () => {
    hips.ring(0.176, 0.02, night, [0, 0, -0.004], { rot: [PI / 2, 0, 0], n: 40, s: [1, 0.8, 1.25] });
    hips.cyl(0.066, 0.066, 0.024, sun, [0, 0, 0.146], { rot: [PI / 2, 0, 0], n: 8 });
    hips.cyl(0.05, 0.05, 0.03, '#ffe27a', [0, 0, 0.146], { rot: [PI / 2, 0, 0], n: 24 });
    bloom(hips, [0, 0, 0.162], 0.033, [pink, flame], { rings: 2, petals: 8 });
    for (const s of both) hips.cyl(0.036, 0.036, 0.02, sun, [s * 0.1, 0, 0.125], { rot: [PI / 2, 0, s * -0.55], n: 18 });
  });
}

/** Claude: straight out of the water. The wetsuit is only half off, its sleeves tied round his middle */
export function bigwave({ chest, hips, forearmR, toeL, toeR }) {
  const [foam, fish, blue] = ['#fff6dc', '#ff6a1a', '#1257d6'];
  // no shoes since 1989: five toes on each foot, the big one inside
  for (const [b, s] of [[toeL, 1], [toeR, -1]]) // prettier-ignore
    [[-0.027, 0.062, 0.0165], [-0.006, 0.064, 0.0125], [0.01, 0.058, 0.0115], [0.024, 0.049, 0.0105], [0.036, 0.037, 0.0095]].forEach(([x, z, r]) => {
      b.ball(r, '#ecb48c', [s * x, r - 0.024, z], { n: 10, s: [0.92, 0.9, 1.35] });
      b.ball(r * 0.6, '#ffdcc4', [s * x, r * 1.55 - 0.024, z + r * 0.72], { n: 8, s: [1, 0.45, 0.8], rot: [0.5, 0, 0] });
    });
  // a tooth of the one that wanted his board
  chest.rope([[-0.09, 0.165, 0.02], [-0.066, 0.1, 0.108], [0, 0.055, 0.132], [0.066, 0.1, 0.108], [0.09, 0.165, 0.02]], 0.0055, '#2a1c22', { n: 26 }); // prettier-ignore
  chest.spike([0, 0.06, 0.138], [0, -1, 0.1], 0.062, 0.017, foam, 4);
  for (const s of both) chest.ball(0.0095, s > 0 ? fish : '#1f8f86', [s * 0.02, 0.063, 0.136], { n: 8 });
  // the top half of the suit, inside out
  hips.ring(0.158, 0.036, '#143a8c', [0, 0.015, 0], { rot: [PI / 2, 0, 0], n: 36, s: [1.06, 0.84, 1.1] });
  hips.ball(0.038, blue, [0.03, 0.008, 0.155], { n: 12, s: [1, 0.85, 0.8] });
  for (const [s, l] of [[1, 0.3], [-1, 0.24]]) // prettier-ignore
    hips.lock([[0.03, 0.0, 0.15], [0.03 + s * 0.05, -0.06, 0.168], [0.03 + s * 0.066, -0.16, 0.166], [0.03 + s * 0.062, -l, 0.158]], [0.024, 0.036, 0.036, 0.03], blue, { flat: 0.45, face: [0, 0, 1], tip: fish, from: 0.82 }); // prettier-ignore
  forearmR.sleeve(-1, () => { for (let i = 0; i < 3; i++) forearmR.ring(0.037, 0.0065, [fish, foam, '#1f8f86'][i], [0, -0.17 - i * 0.013, 0], { rot: [PI / 2, 0, 0], n: 16 }); }); // prettier-ignore
}

/** a nazar, the blue glass eye that looks back at whoever looks at you with envy. r: how wide. It looks along +z, turned by rot */
function nazar(b, at, r, rot = [0, 0, 0]) {
  b.turned(at, rot, () => {
    b.ball(r, '#1437c4', [0, 0, 0], { n: 26, s: [1, 1, 0.34] });
    for (const [c, k, z] of [['#fffaf0', 0.72, 0.27], ['#4cc3f2', 0.49, 0.33], ['#141230', 0.26, 0.38]]) b.cyl(r * k, r * k, r * 0.1, c, [0, 0, r * z], { rot: [PI / 2, 0, 0], n: 24 }); // prettier-ignore
    // light in the glass
    b.ball(r * 0.09, '#ffffff', [-r * 0.13, r * 0.14, r * 0.43], { n: 8, s: [1, 1, 0.5] });
  });
}

/** Yaman Taşkıran: a nazar as big as a fist on his chest, like a third eye that never blinks, one in his ear, and one over his whole back */
export function shepherd({ head, chest }) {
  const [glass, sky, milk, gold] = ['#1437c4', '#4cc3f2', '#fffaf0', '#ffb92e'];
  fleece(chest, ['#f6ead2', '#fff6e4', '#ead9b8'], { r: 0.142, y: 0.165, fat: 0.043, n: 19, rows: 2, open: 0.62 });
  for (const s of both) for (let i = 0; i < 4; i++) chest.ball(0.034 - i * 0.002, i % 2 ? '#f6ead2' : '#fff6e4', [s * (0.1 + i * 0.006), 0.075 - i * 0.048, 0.128 - i * 0.002], { n: 8, s: [0.9, 1, 0.7] }); // prettier-ignore
  // glass beads round his neck, and what hangs on them
  for (let i = 0; i < 17; i++) {
    const t = (i / 16) * 2 - 1,
      u = 1 - t * t;
    chest.ball(0.0125, [glass, milk, sky, milk][i % 4], [sin((t * PI) / 2) * 0.1, 0.172 - 0.018 * u ** 0.8, 0.02 + 0.132 * u ** 0.45], { n: 9 }); // prettier-ignore
  }
  chest.ring(0.012, 0.004, gold, [0, 0.14, 0.158], { n: 14 });
  nazar(chest, [0, 0.076, 0.176], 0.06, [-0.22, 0, 0]);
  // and one in his ear
  head.ring(0.011, 0.0032, gold, [-0.099, 0.014, 0.01], { rot: [0, -0.5, 0], n: 12 });
  nazar(head, [-0.101, -0.019, 0.014], 0.023, [0, -0.5, 0]);
}

/** Ruth Haskell: dressed for four thousand metres, also when she fetches the post. Glacier goggles, and her rope always with her */
export function firstfrost({ head, chest, hips }) {
  const [snow, ice, night, hot] = ['#f6fbff', '#8fdcf5', '#1a2340', '#ff6a1f'];
  // goggles wide as a windscreen, on the hat
  head.turned([0, 0.15, -0.006], [-0.36, 0, 0], () => {
    for (const [k, inks] of [[1.2, null], [1, ['#ff4a5e', '#ff9a1a', '#fff0b8']]]) // prettier-ignore
      head.weave(6, 20, (i, j) => {
        const a = mix(-0.8, 0.8, j / 20) * (k > 1 ? 1.05 : 1),
          t = (i / 6 - 0.5) * 2,
          tall = 0.04 * k * (1 - 0.35 * abs(a / 0.8) ** 4) - (k > 1 ? 0 : 0.0),
          r = 0.128 + (k > 1 ? 0 : 0.006) + 0.007 * cos((t * PI) / 2);
        return [sin(a) * r, t * tall + (t < 0 ? 0.014 * Math.max(0, 1 - abs(a) * 4) : 0), cos(a) * r];
      }, inks ? (i, j) => (j > 3 && j < 6 && i > 0 ? inks[2] : inks[i > 2 ? 1 : 0]) : night); // prettier-ignore
  });
  // the braid, over one shoulder
  for (let i = 0; i < 11; i++) {
    const t = i / 10;
    head.ball(0.038 - 0.012 * t, i % 2 ? '#c23f1c' : '#ea6a2a', [-0.1 - 0.05 * sin(t * 2.4) + (i % 2 ? 0.007 : -0.007), 0.03 - t * 0.33, -0.03 + 0.16 * Math.min(1, t * 2.2)], { n: 11, s: [1.06, 0.8, 1] }); // prettier-ignore
  }
  head.cyl(0.02, 0.02, 0.022, ice, [-0.134, -0.32, 0.13], { n: 12 });
  head.lock([[-0.134, -0.32, 0.13], [-0.137, -0.36, 0.134], [-0.13, -0.4, 0.13]], [0.016, 0.024, 0], '#ea6a2a');
  // the rope, wound over a shoulder the way climbers carry it
  for (const [o, c] of [[0, '#ffc531'], [0.03, night], [0.06, '#ffc531']]) // prettier-ignore
    chest.rope([[0.115, 0.165, 0.02], [0.085, 0.11, 0.155], [0, 0, 0.2], [-0.1, -0.11, 0.2], [-0.215, -0.19, 0.06], [-0.17, -0.17, -0.16], [0, 0, -0.2], [0.1, 0.12, -0.12], [0.115, 0.165, 0.02]].map(([x, y, z]) => [x + o * 0.75, y - o * 0.75, z]), 0.0125, c, { n: 60 }); // prettier-ignore
  // and what one needs up there, on the belt
  for (const [x, c, y] of [[0.135, hot, -0.045], [0.165, '#ffc531', -0.05], [0.15, ice, -0.09]]) clip(hips, c, [x, y, 0.09], [0, 0.6, 0.15], 1.15); // prettier-ignore
}

/** Inonge Mubita: gold in her ears as wide as her smile, and down her back the scutes of a crocodile */
export function riverqueen({ head, chest, clavL, clavR }) {
  const [scale, gold, red] = ['#1d8a5a', '#ffbe26', '#e8361f'];
  // Her hair stands up, cut round like a stone from the river, and shaved close at the sides
  for (let k = 0; k < 6; k++)
    for (let i = 0; i < 20 - k * 2.4; i++) {
      const a = ((i + (k % 2) / 2) / Math.ceil(20 - k * 2.4)) * 2 * PI,
        r = [0.094, 0.103, 0.104, 0.095, 0.072, 0.036][k];
      head.ball(0.0275, (i + k) % 4 ? '#241a26' : '#3a2838', [sin(a) * r, 0.15 + [0, 0.028, 0.056, 0.083, 0.102, 0.11][k], cos(a) * r - 0.022 - k * 0.003], { n: 8 });
    }
  head.ball(0.1, '#241a26', [0, 0.18, -0.03], { n: 18, s: [1, 0.8, 1] });
  for (const s of both) {
    head.ring(0.05, 0.0075, gold, [s * 0.11, -0.036, 0.012], { rot: [0, s * 0.55, 0], n: 26 });
    head.ball(0.011, gold, [s * 0.108, 0.018, 0.012], { n: 8 });
  }
  for (const [d, r] of [[0.05, 0.011], [0.115, 0.017]]) chain(chest, gold, { drop: d, r, thick: r * 0.4, n: d > 0.1 ? 21 : 26, z: d > 0.1 ? 0.14 : 0.122 }); // prettier-ignore
  chest.spike([0, 0.052, 0.148], [0, -1, 0.1], 0.062, 0.016, '#fff6de', 5);
  // two rows of scutes over the shoulders, low as on the real one
  for (const [b, s] of [[clavL, 1], [clavR, -1]]) // prettier-ignore
    for (let i = 0; i < 4; i++) for (const z of both) b.spike([s * (0.052 + i * 0.036), 0.028 - i * 0.009, z * 0.024 - 0.01], [s * 0.35, 1, z * 0.3], 0.044 - i * 0.003, 0.022, i % 2 ? scale : '#0c4a40', 4); // prettier-ignore
  for (let i = 0; i < 6; i++) for (const s of both) chest.spike([s * 0.026, 0.1 - i * 0.044, -0.128 - 0.012 * sin(i * 0.6)], [s * 0.15, 0.4, -1], 0.036, 0.021, i % 3 ? scale : red, 4); // prettier-ignore
}

/** Magali Roubaud: when she calls out the price of the sea bream, ships turn round. She combs her hair with the wind */
export function admiral({ head, chest, hips }) {
  const [red, gold, hot] = ['#e3242b', '#ffbf2b', '#ff7a35'];
  // in spines to one side, like the fin of a scorpion fish. The other side is short
  for (let k = 0; k < 2; k++)
    for (let i = 0; i < 9; i++) {
      const t = i / 8,
        z = 0.085 - t * 0.165,
        l = (0.82 + 0.34 * dice(i * 3 + k * 17)) * (k ? 0.74 : 1);
      head.lock([[-0.075 + k * 0.05, 0.125 + 0.05 * sin(t * PI), z * 0.85], [-0.03 + k * 0.045, 0.21 + 0.015 * sin(t * PI) - k * 0.02, z * 0.92], [0.075 + k * 0.02, 0.222 + 0.02 * l - k * 0.035, z], [0.165 * l + k * 0.02, 0.205 + 0.05 * l * (1 - t) - k * 0.05, z - 0.012], [0.235 * l, 0.225 + 0.075 * l * (1 - t) - k * 0.085, z - 0.03]], [0.026, 0.042, 0.042, 0.026, 0.001], (i + k) % 3 === 1 ? hot : red, { flat: 0.62, tip: gold, from: 0.84, n: 20 }); // prettier-ignore
    }
  for (const [y, r] of [[0.002, 0.018], [0.03, 0.012]]) head.ring(r, 0.0045, gold, [-0.107, y, 0.008], { rot: [0, -0.5, 0], n: 16 }); // prettier-ignore
  // an anchor as heavy as she can carry, on a chain that belongs to a boat
  chain(chest, gold, { drop: 0.13, r: 0.018, thick: 0.007, n: 21, z: 0.142 });
  chest.turned([0, 0.012, 0.15], [0.05, 0, 0], () => {
    chest.cyl(0.0085, 0.0085, 0.095, gold, [0, -0.03, 0], { n: 10 });
    chest.box([0.06, 0.014, 0.014], gold, [0, 0.002, 0]);
    chest.lock([[-0.052, -0.048, 0], [-0.034, -0.078, 0], [0, -0.088, 0], [0.034, -0.078, 0], [0.052, -0.048, 0]], [0.002, 0.012, 0.013, 0.012, 0.002], gold, { n: 18 });
    chest.ring(0.012, 0.0045, gold, [0, 0.026, 0], { n: 12 });
  });
  // the gloves are for the ones with spines
  for (const s of both) hips.lock([[0.165, 0.0, 0.05 + s * 0.012], [0.186, -0.06, 0.056 + s * 0.02], [0.184, -0.13, 0.055 + s * 0.028]], [0.02, 0.028, 0.02], s > 0 ? '#ff7a35' : red, { flat: 0.5, face: [1, 0, 0] }); // prettier-ignore
}

/** Duy Tran: he looks after the giant trees from the top down, and never takes the harness off for lunch */
export function treetop({ head, clavL, hips, thighL, thighR }) {
  const [fern, slate, fire, steel] = ['#a9d43c', '#33527e', '#ff7f1f', '#d8dfec'];
  // two feathers a heron left him, in the cuff of the beanie
  for (const [h, l, c, w] of [[0.15, 0.15, '#22304f', 0.019], [0.1, 0.13, slate, 0.016]]) // prettier-ignore
    head.lock([[-0.112, 0.115, 0.04], [-0.114, 0.14 + h * 0.3, 0.036], [-0.128 - l * 0.08, 0.14 + h * 0.75, 0.015], [-0.156 - l * 0.28, 0.14 + h * 1.05, -0.02], [-0.195 - l * 0.55, 0.14 + h * 1.2, -0.07]], [0.018, w * 1.1, w * 1.35, w * 1.1, 0.001], c, { flat: 0.2, face: [0.4, 0, 1], tip: '#fff6e8', from: 0.82, n: 20 }); // prettier-ignore
  // hair out from under it
  for (let i = 0; i < 11; i++) {
    const a = mix(1.35, 2 * PI - 1.35, i / 10),
      [x, z] = [sin(a), cos(a)],
      l = 0.75 + 0.5 * dice(i + 9);
    head.lock([[x * 0.1, 0.1, z * 0.105 - 0.01], [x * 0.124, 0.04, z * 0.13 - 0.02], [x * 0.124, -0.03 * l, z * 0.145 - 0.03], [x * 0.142, -0.075 * l, z * 0.17 - 0.035]], [0.03, 0.036, 0.026, 0.001], i % 3 ? '#262030' : slate, { flat: 0.6 }); // prettier-ignore
  }
  for (const s of both) head.ring(0.0115, 0.0045, '#2a2230', [s * 0.106, 0.012, 0.008], { rot: [0, PI / 2, 0], n: 14 });
  // the fern that moved in last spring
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9,
      l = 0.6 + 0.4 * dice(i);
    clavL.lock([[0.075, 0.03, 0.0], [0.075 + cos(a) * 0.03, 0.03 + 0.06 * l, sin(a) * 0.03], [0.075 + cos(a) * 0.075 * l, 0.03 + 0.08 * l, sin(a) * 0.075 * l], [0.075 + cos(a) * 0.11 * l, 0.02 + 0.05 * l, sin(a) * 0.11 * l]], [0.003, 0.011, 0.01, 0.001], i % 2 ? fern : '#6fae3a', { flat: 0.25, face: [0, 1, 0.3] }); // prettier-ignore
  }
  // the harness: a belt, a loop round each leg, steel at the front
  hips.ring(0.158, 0.017, fire, [0, 0.008, 0], { rot: [PI / 2, 0, 0], n: 36, s: [1.04, 0.84, 1.5] });
  hips.box([0.05, 0.05, 0.016], '#22304f', [0, 0.008, 0.146]);
  hips.ring(0.018, 0.0055, steel, [0, -0.03, 0.152], { n: 16 });
  clip(hips, steel, [0, -0.075, 0.155], [0, 0, 0.1], 1.25);
  for (const [b, s] of [[thighL, 1], [thighR, -1]]) b.ring(0.077, 0.009, fire, [s * 0.004, -0.1, 0], { rot: [PI / 2, s * 0.3, 0], n: 28, s: [1, 1.02, 1.5] }); // prettier-ignore
  for (const s of both) hips.rope([[s * 0.02, -0.01, 0.15], [s * 0.05, -0.07, 0.145], [s * 0.085, -0.13, 0.115]], 0.009, fire, { n: 10 });
  // a coil of rope on one side, clips on the other
  for (let i = 0; i < 5; i++) hips.ring(0.062 + 0.004 * (i % 2), 0.0095, i === 2 ? fire : '#ffe0a8', [-0.186 - i * 0.004, -0.1, 0.035 - i * 0.016], { n: 22, rot: [0, 1.25, 0], s: [0.85, 1.25, 1] }); // prettier-ignore
  for (const [z, c] of [[0.07, fern], [0.035, steel], [0.0, fire]]) clip(hips, c, [0.176, -0.045, z], [0, 1.3, 0], 1.15); // prettier-ignore
}

/** Cornelia Vandergriff: seventy-one, front row, gold sneakers. The glasses are older than most of the paintings */
export function griffin({ head, chest, forearmL, forearmR }) {
  const [ivory, gold, ink, blue] = ['#fff5e2', '#f7b52c', '#1b1524', '#2c5fd0'];
  // glasses as round as portholes
  for (const s of both) {
    head.ring(0.049, 0.0095, ink, [s * 0.052, 0.07, 0.113], { rot: [0, s * 0.22, 0], n: 28 });
    head.ring(0.049, 0.0042, gold, [s * 0.053, 0.07, 0.1215], { rot: [0, s * 0.22, 0], n: 28 });
    head.rope([[s * 0.1, 0.075, 0.1], [s * 0.114, 0.078, 0.03], [s * 0.108, 0.072, -0.02]], 0.006, ink, { n: 8 });
  }
  head.rope([[-0.022, 0.066, 0.12], [0, 0.074, 0.126], [0.022, 0.066, 0.12]], 0.006, ink, { n: 6 });
  // one feather of the griffin, on one ear only. On the other a tile from Delft
  head.lock([[0.112, 0.012, 0.01], [0.126, -0.03, 0.014], [0.13, -0.085, 0.012], [0.12, -0.135, 0.008]], [0.004, 0.017, 0.016, 0.001], gold, { flat: 0.25, face: [0.4, 0, 1] });
  head.box([0.01, 0.036, 0.036], '#eef4ff', [-0.112, -0.014, 0.01], { rot: [PI / 4, 0, 0] });
  head.ball(0.011, blue, [-0.117, -0.014, 0.01], { n: 8, s: [0.5, 1, 1] });
  // beads, each as large as a plum
  for (let k = 0; k < 2; k++)
    for (let i = 0; i < 13; i++) {
      const t = (i / 12) * 2 - 1,
        u = 1 - t * t;
      chest.ball(0.0175 + k * 0.005, [gold, ink, gold, blue][(i + k) % 4], [sin((t * PI) / 2) * (0.088 + k * 0.012), 0.165 - (0.06 + k * 0.062) * u ** 0.8, 0.02 + (0.104 + k * 0.012) * u ** 0.45], { n: 9 }); // prettier-ignore
    }
  for (const [b, s] of [[forearmL, 1], [forearmR, -1]]) b.sleeve(s, () => { for (let i = 0; i < 3; i++) b.ring(0.041, 0.0085, [gold, ivory, blue][i], [0, -0.178 - i * 0.016, 0], { rot: [PI / 2, 0, 0], n: 18 }); }); // prettier-ignore
}

/** Calvin Brooks: eleven. His cap has ears, and the keys to the whole zoo are on his belt */
export function ringmaster({ head, chest, hips }) {
  const [tiger, sun, cream, night] = ['#ff7412', '#ffb52e', '#fff1d2', '#1d1524'];
  // short tight curls under it, cut close over the ears
  for (let k = 0; k < 5; k++)
    for (let i = 0; i < 26; i++) {
      const from = [1.15, 1.25, 1.4, 1.85, 2.1][k],
        a = mix(from, 2 * PI - from, (i + (k % 2) / 2) / 25.5),
        q = dice(i + k * 28);
      head.ball(0.0155 + q * 0.004, i % 3 ? '#211933' : '#33264a', [sin(a) * (0.1 - k * 0.002), 0.128 - k * 0.021, cos(a) * 0.105 - 0.012 + k * 0.002], { n: 7 });
    }
  for (const s of both) {
    head.ball(0.039, tiger, [s * 0.084, 0.202, -0.012], { n: 16, s: [1, 1.08, 0.42], rot: [0, 0, s * -0.4] });
    head.ball(0.024, cream, [s * 0.084, 0.2, 0.001], { n: 14, s: [1, 1.08, 0.42], rot: [0, 0, s * -0.4] });
  }
  chain(chest, sun, { drop: 0.09, r: 0.0105, n: 26, z: 0.13 });
  // the whistle that stops a carousel
  chest.cyl(0.017, 0.017, 0.022, '#d8203a', [0, 0.06, 0.14], { n: 16, rot: [0, 0, PI / 2] });
  chest.box([0.018, 0.013, 0.03], '#d8203a', [0, 0.071, 0.155]);
  // keys: tigers, giraffes, the ice cream cart
  hips.ring(0.045, 0.006, sun, [-0.176, -0.055, 0.055], { n: 24, rot: [0, 1.05, 0] });
  for (let i = 0; i < 5; i++) {
    const a = (i - 2) * 0.42;
    hips.turned([-0.178 - 0.012 * abs(a), -0.098 + 0.012 * abs(a), 0.055 + sin(a) * 0.05], [a * -0.9, 1.05, 0], () => {
      const c = [sun, '#d9d8e6', '#ffd98a', '#c9c8da', sun][i];
      hips.ring(0.013, 0.0045, c, [0, -0.012, 0], { n: 12 });
      hips.box([0.008, 0.055, 0.007], c, [0, -0.05, 0]);
      hips.box([0.02, 0.008, 0.007], c, [0.009, -0.068, 0]);
      hips.box([0.015, 0.008, 0.007], c, [0.007, -0.053, 0]);
    });
  }
  head.ball(0.012, night, [0, 0.196, -0.01], { n: 8, s: [1, 0.5, 1] });
}

/** Lord Ripper: he still wears the cap from his first cup. The crown came later, and sits on top of it, a little crooked */
export function lordripper({ head, chest, hips }) {
  const [gold, pale, red] = ['#ffb52e', '#ffe08a', '#e62039'];
  head.turned([0.012, 0.178, -0.012], [-0.1, 0, -0.2], () => {
    head.weave(2, 40, (i, j) => {
      const a = (j / 40) * 2 * PI,
        up = i === 2 ? 0.044 + 0.036 * (1 - abs((((j + 4) % 8) - 4) / 4)) : i * 0.026,
        r = 0.098 + up * 0.12;
      return [sin(a) * r, up, cos(a) * r];
    }, gold, { round: true, back: '#c97b16' }); // prettier-ignore
    head.ring(0.1, 0.0085, pale, [0, 0.004, 0], { rot: [PI / 2, 0, 0], n: 36 });
    for (let i = 0; i < 5; i++) {
      const a = (i * 2 * PI) / 5;
      head.ball(0.0115, pale, [sin(a) * 0.108, 0.084, cos(a) * 0.108], { n: 9 });
      head.ball(0.012, red, [sin(a + 0.63) * 0.103, 0.028, cos(a + 0.63) * 0.103], { n: 9, s: [1, 1.2, 1] });
    }
  });
  // the chain is his launch cord. He takes it off to play
  chain(chest, gold, { drop: 0.14, r: 0.0165, thick: 0.0066, n: 21, z: 0.156, wide: 0.074 });
  chest.cyl(0.03, 0.03, 0.016, gold, [0, -0.008, 0.156], { rot: [PI / 2, 0, 0], n: 6 });
  chest.ball(0.019, red, [0, -0.008, 0.165], { n: 14, s: [1, 1, 0.55] });
  // twelve crests, one from every Riplord, on a ring at his side
  const INK = ['#d52841', '#ff9a16', '#1c2b43', '#ff6a1a', '#0f8f98', '#8fdcf5', '#f59a24', '#1d8a5a', '#ffc31f', '#a9d43c', '#ff7412', '#fff5e2'];
  INK.forEach((c, i) => hips.cyl(0.017, 0.017, 0.007, c, [0.185 + (i % 2) * 0.006, -0.02 - i * 0.021, 0.05 + (i % 2) * 0.012], { rot: [0, 0, PI / 2], n: 14 }));
}
