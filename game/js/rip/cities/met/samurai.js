// The samurai gallery beyond the mounted knights. World coordinates, north is -z.
import { disc, flat, floorOn, rect, pool, tone } from '../kit/draw.js';
import { W } from './clay.js';
import { plinth, cased, hanging, slabs, bench } from './stuff.js';
import { sign } from './signs.js';
const { PI, sin, cos } = Math;
const gold = '#ffc457',
  pale = '#fff0aa',
  red = '#c52c33',
  ink = '#191931',
  plum = '#402037',
  blue = '#174981';
const centre = -66.9;
const glow = (c) => ({ m: 'glow', c, s: null });
function crest(o, style) {
  // All three crests are cut from flat brass. The crescent is a single curved strip.
  if (style === 0) {
    for (let i = 0; i < 18; i++) {
      const p = (n, r) => {
        const u = n / 9 - 1;
        return [0.49 * u, 0.44 + 0.46 * u * u + r * 0.131 * (1 - u * u), 0.303 - 0.1 * u * u];
      };
      o.poly([p(i, 0), p(i + 1, 0), p(i + 1, 1), p(i, 1)], W(i < 8 ? gold : pale, { two: 1 }));
    }
  } else if (style === 1) {
    flat(o, disc(0, 0.62, 0.224, 22), 0.31, gold);
    flat(o, disc(0, 0.62, 0.167, 22), 0.318, red);
  } else {
    for (const s of [-1, 1])
      o.prism(
        [
          [0.027 * s, 0.404],
          [0.1 * s, 0.395],
          [0.38 * s, 0.78],
          [0.415 * s, 0.977],
          [0.294 * s, 0.905],
          [0.169 * s, 0.641],
        ],
        0.262,
        0.305,
        W(gold),
      );
  }
}
// Neck guards, a ridged bowl, folded wings, crest and a dark face mask.
function helmet(o, colour, cord, style) {
  for (let i = 0; i < 4; i++) {
    const h = i * 0.06,
      r = 0.381 - i * 0.024;
    o.lathe(
      [0, h, -0.041],
      [
        [r, 0.015],
        [r, 0.038, cord],
        [r - 0.04, 0.113, colour],
      ],
      W(ink, { seg: 14 }),
    );
  }
  o.lathe(
    [0, 0.22, 0],
    [
      [0.294, 0],
      [0.27, 0.113],
      [0.205, 0.227],
      [0.132, 0.28],
      [0.056, 0.313],
      [0, 0.317],
    ],
    W(ink, { seg: 16 }),
  );
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6;
    o.tube(
      [
        [0.291, 0.23],
        [0.265, 0.343],
        [0.201, 0.45],
        [0.13, 0.502],
        [0.056, 0.538],
      ].map(([r, y]) => [r * sin(a), y, r * cos(a)]),
      0.009,
      W('#c68544', { seg: 4 }),
    );
  }
  o.lathe(
    [0, 0.512, 0],
    [
      [0.077, 0],
      [0.047, 0.058],
      [0, 0.06],
    ],
    W(gold, { seg: 10 }),
  );
  o.box([0, 0.21, 0.252], [0.425, 0.36, 0.19], W('#25182a'));
  for (const s of [-1, 1]) {
    o.in(0.254 * s, 0.287, 0.165, s * 0.42, (q) => {
      q.box([0, 0, 0], [0.157, 0.224, 0.071], W(colour, { roll: -s * 0.24 }));
      flat(q, disc(0, 0, 0.046, 9), 0.056, gold);
    });
    o.rod([s * 0.025, 0.243, 0.358], [s * 0.15, 0.27, 0.348], 0.019, W('#ffe7aa', { seg: 5 }));
    o.rod([s * 0.055, 0.115, 0.375], [s * 0.17, 0.163, 0.339], 0.03, W(colour, { seg: 5 }));
  }
  o.ball([0, 0.171, 0.356], 0.064, W('#bc4836', { seg: 7, rings: 4 }));
  o.box([0, 0.32, 0.273], [0.524, 0.033, 0.252], W(gold));
  o.box([0, 0.35, 0.27], [0.538, 0.037, 0.24], W(ink));
  crest(o, style);
}
// Plate rows, lacquer binding and contrasting pairs of laces on the face.
function lames(o, x, y, z, w, h, n, col, cord) {
  for (let j = 0; j < n; j++) {
    const v = y + (h * j) / n;
    o.box([x, v, z], [w, (0.94 * h) / n, 0.065], W(j % 2 ? tone(col, -0.14) : col));
    for (let i = -1; i <= 1; i++) {
      for (const k of [-1, 1])
        o.rod(
          [x + w * i * 0.345 + k * 0.024, v - (h / n) * 0.4, z + 0.037],
          [x + w * i * 0.345 + k * 0.011, v + (h / n) * 0.38, z + 0.04],
          0.009,
          W(cord, { seg: 4 }),
        );
    }
  }
  o.box([x, y - (0.5 * h) / n, z], [w + 0.009, 0.023, 0.08], W(gold));
}
function armour(o, colour, cord, style) {
  const silk = tone(colour, -0.42);
  for (const s of [-1, 1]) {
    // Feet, greaves and cloth sleeves.
    o.in(s * 0.21, 0, 0, s * 0.25, (q) => {
      q.box([0, 0.065, 0.07], [0.204, 0.13, 0.32], W(ink));
      q.box([0, 0.12, 0.075], [0.226, 0.025, 0.342], W(gold));
      q.lathe(
        [0, 0.12, 0],
        [
          [0.102, 0],
          [0.137, 0.4],
          [0.124, 0.55],
          [0.165, 1.04],
        ],
        W(ink, { seg: 9 }),
      );
      for (let j = 0; j < 3; j++)
        q.box([0.056 * (j - 1), 0.346, 0.114], [0.048, 0.39, 0.03], W(j === 1 ? colour : silk));
      for (const y of [0.224, 0.489]) q.box([0, y, 0.126], [0.185, 0.035, 0.04], W(cord));
    });
    o.rod([s * 0.397, 1.53, 0], [s * 0.492, 1.11, 0.044], 0.129, W(silk, { seg: 9 }));
    o.rod([s * 0.492, 1.11, 0.044], [s * 0.393, 0.936, 0.32], 0.105, W(ink, { seg: 9 }));
    o.ball([s * 0.387, 0.928, 0.329], 0.114, W(silk, { seg: 8, rings: 5 }));
    for (let j = 0; j < 3; j++) o.ball([s * (0.326 + 0.056 * j), 0.963, 0.422], 0.026, W(gold, { seg: 5, rings: 4 }));
    o.in(0.484 * s, 1.38, 0.178, s * 0.44, (q) => {
      lames(q, 0, -0.136, 0, 0.375, 0.435, 5, colour, cord);
      q.box([0, 0.275, -0.181], [0.392, 0.065, 0.436], W(ink));
      q.box([0, 0.257, 0.055], [0.389, 0.035, 0.048], W(gold));
    });
  }
  o.lathe(
    [0, 1.01, 0],
    [
      [0.315, 0],
      [0.297, 0.144],
      [0.38, 0.46],
      [0.375, 0.59],
      [0.18, 0.664],
      [0.158, 0.75],
    ],
    W(ink, { seg: 12 }),
  );
  for (const a of [0, PI])
    o.in(0, 0, 0, a, (q) => {
      lames(q, 0, 1.187, 0.319, 0.625, 0.439, 5, colour, cord);
      q.box([0, 1.62, 0.302], [0.657, 0.119, 0.116], W(ink));
      for (let j = -3; j <= 3; j++) flat(q, disc(j * 0.084, 1.62, 0.019, 8), 0.365, gold);
      flat(q, disc(0, 1.372, 0.112, 15), 0.377, gold);
      flat(q, disc(0, 1.373, 0.085, 15), 0.381, ink);
      for (let i = 0; i < 3; i++)
        flat(q, disc(sin(2.094 * i) * 0.045, 1.373 + cos(2.094 * i) * 0.045, 0.032, 8), 0.387, pale);
    });
  for (let j = 0; j < 8; j++)
    o.in(0, 0, 0, (j * PI) / 4, (q) => {
      q.box([0, 0.876, 0.362], [0.281, 0.337, 0.101], W(silk));
      lames(q, 0, 0.707, 0.411, 0.27, 0.356, 4, colour, cord);
    });
  o.lathe(
    [0, 1.017, 0],
    [
      [0.425, 0],
      [0.421, 0.082],
      [0.369, 0.114],
    ],
    W(cord, { seg: 16 }),
  );
  o.in(0, 1.64, 0, 0, (q) => helmet(q, colour, cord, style));
}
function swords(q, y) {
  for (const x of [-0.32, 0.32]) {
    q.box([x, y + 0.35, 0], [0.056, 0.71, 0.078], W(ink));
    q.box([x, y + 0.036, 0], [0.22, 0.06, 0.42], W(ink));
  }
  for (const [n, len] of [
    [0, 0.8],
    [1, 1.11],
  ]) {
    const line = (i) => [len * (i / 8 - 0.98), y + 0.341 + n * 0.325 + 0.142 * (i / 8) ** 2, 0.1];
    for (let i = 0; i < 13; i++) q.rod(line(i), line(i + 1), 0.041, W(n ? '#e1faff' : '#b7cae5', { seg: 5 }));
    q.rod(line(13), line(16), 0.027, W('#f1ffff', { seg: 4 }));
    q.rod(line(0), line(4), 0.054, W(ink, { seg: 8 }));
    for (let j = 0; j < 6; j++) q.rod(line(j * 0.6), line(j * 0.6 + 0.219), 0.056, W(red, { seg: 6 }));
    q.rod(line(3.9), line(4.16), 0.132, W(gold, { seg: 10 }));
  }
}

// Gold screen with a mountain, low mist and a pine carried over six panels.
function screen(q) {
  q.box([0, 2.35, 0], [12.7, 4.22, 0.1], W(ink));
  flat(q, rect(-6.28, 0.33, 6.28, 4.37), 0.065, '#f8bd60');
  flat(q, disc(3.8, 3.1, 0.87, 36), 0.077, '#dd5139');
  const peak = [
    [-2.7, 1.46],
    [-0.5, 3.55],
    [0.46, 3.55],
    [3.8, 1.46],
  ];
  flat(q, peak.reverse(), 0.084, '#62718a');
  flat(
    q,
    [
      [-1.52, 2.58],
      [-0.5, 3.55],
      [0.46, 3.55],
      [1.94, 2.621],
      [0.46, 2.97],
      [-0.06, 2.76],
      [-0.33, 3.01],
    ].reverse(),
    0.091,
    '#fff3ce',
  );
  for (let i = 0; i < 2; i++)
    for (let j = -3; j <= 3; j++)
      flat(
        q,
        disc(j * 1.7, 1 + i * 0.29, 1.39, 15, 0.61 + 0.29 * sin(j * 4 + i)),
        0.1 - i * 0.005,
        i ? '#527680' : '#2b4955',
      );
  for (let i = 0; i < 7; i++) {
    const x = -4.5 + 1.39 * i;
    flat(q, disc(x, 1.51 + 0.31 * cos(i * 3), 1.18, 13, 0.075), 0.106, '#ffe6a3');
  }
  const a = [
    [-5, 0.43],
    [-4.7, 1.21],
    [-5.04, 2.68],
    [-4.38, 3.24],
    [-3.43, 3.32],
    [-3.12, 3.73],
  ];
  for (let i = 0; i < a.length - 1; i++)
    q.rod([...a[i], 0.136], [...a[i + 1], 0.136], 0.105 - 0.014 * i, W(plum, { seg: 5 }));
  for (const [x, y, w] of [
    [-3.39, 3.8, 1.16],
    [-4.94, 3.22, 1.21],
    [-5.2, 2.56, 0.84],
    [-4.07, 2.8, 0.81],
  ]) {
    for (let j = -1; j <= 1; j++)
      flat(
        q,
        disc(x + j * w * 0.45, y - 0.15 * j * j, w * 0.49, 10, 0.243),
        0.255 + j * 0.005,
        j === 0 ? '#244649' : '#285752',
      );
  }
  for (let i = -3; i <= 3; i++) q.box([i * 2.08, 2.35, 0.27], [0.036, 4.05, 0.034], W('#8f4a28'));
}
export function gallery(out) {
  slabs(out, [-7.98, -73.99, 7.98, -61.01], 1.72, '#9e6448', { y: 0.006 });
  // A dark central runner inlaid with brass.
  floorOn(out, rect(-2.45, -73, 2.45, -61.02), '#352344', 0.016);
  for (const s of [-1, 1]) {
    for (const x of [2.25, 2.35]) floorOn(out, rect(s * x - 0.016, -73, s * x + 0.016, -61.02), gold, 0.023);
    for (let j = 0; j < 4; j++) hanging(out, 4.2 * s, 4.28, 5.78, -62.6 - j * 3.17, '#ffce72', 2);
    for (const z of [-63, -67, -71]) {
      out.in(s * 7.925, 0, z, (-s * PI) / 2, (q) => {
        q.box([0, 2.46, 0], [3.6, 4.1, 0.11], W('#32172b'));
        flat(q, rect(-1.67, 0.53, 1.67, 4.38), 0.068, '#e9985f');
        for (let j = -4; j <= 4; j++) q.box([j * 0.344, 2.45, 0.087], [0.03, 3.86, 0.03], W('#7f4138'));
        for (let j = 0; j < 8; j++) q.box([0, 0.67 + j * 0.5, 0.117], [3.38, 0.025, 0.024], W('#6a3938'));
      });
    }
  }
  for (let j = 0; j < 6; j++) out.box([0, 5.47, -61.5 - j * 2.36], [15.8, 0.31, 0.24], W('#462031'));
  for (let j = -3; j <= 3; j++) out.box([j * 2.1, 5.64, -67.5], [0.113, 0.18, 12.95], W('#d89455'));
  out.in(0, 0, -73.87, 0, screen);
  for (const s of [-1, 1]) {
    const x = s * 3.47,
      z = -71.66;
    const y = plinth(out, x, 0, z, 2.24, 0.5, 1.6, ink);
    out.hardBox([x, 1.45, z], [1.35, 2.6, 1.09], { s: 'metal' });
    out.in(x, y, z, -s * 0.24, (q) =>
      armour(q, s < 0 ? '#ef3940' : '#1775af', s < 0 ? '#ffd474' : '#f88950', s < 0 ? 1 : 2),
    );
    pool(out, x, 0.03, z, 1.87, 1.35, { c: '#ffb141', a: 0.38 });
    sign(out, s < 0 ? 'lacing' : 'armour', x, 0.355, z + 0.872, 1.86);
    const yaw = (-s * PI) / 2;
    cased(
      out,
      6.74 * s,
      -66.7,
      yaw,
      [4.15, 1.24, 0.76, 2.22],
      (q, h) => {
        if (s < 0) {
          for (let i = -1; i <= 1; i++)
            q.in(1.24 * i, h + 0.082, 0, -i * 0.19, (r) => helmet(r, [red, ink, blue][i + 1], gold, i + 1));
        } else swords(q, h + 0.13);
      },
      { c: plum, lit: '#ffe7a2' },
    );
    out.in(6.74 * s, 0, -66.7, yaw, (q) => sign(q, s < 0 ? 'kabuto' : 'swords', 0, 0.48, 0.65, 2.48));
    out.in(7.71 * s, 0, -66.7, yaw, (q) => sign(q, s < 0 ? 'kabuto' : 'swords', 0, 3.17, 0.046, 3.31, { board: ink }));
    // Two rest benches just inside the gallery, facing the armor.
    bench(out, 4.91 * s, -62.2, PI, 2.42, '#342636');
  }
  sign(out, 'samurai', 0, 4.98, -73.8, 4.46, { board: ink, edge: 0.08 });
  out.lathe(
    [0, 0, centre],
    [
      [1.4, 0],
      [1.4, 0.14],
      [1.29, 0.19, gold],
      [1.29, 0.38],
      [1.34, 0.4, gold],
      [1.34, 0.46],
      [0, 0.46],
    ],
    W(ink, { seg: 32 }),
  );
  out.hard({ t: 'cyl', c: out.P(0, 0.23, centre), r: 1.39, h: 0.23 }, { s: 'stone' });
  out.hard({ t: 'cyl', c: out.P(0, 1.47, centre), r: 0.81, h: 1.06 }, { s: 'metal' });
  pool(out, 0, 0.035, centre, 2.2, 2.2, { a: 0.54, c: '#ff962d' });
  for (let i = 0; i < 24; i++) {
    const a = (i * PI) / 12;
    floorOn(out, disc(1.72 * sin(a), centre + 1.72 * cos(a), 0.062, 4), i % 3 ? '#ef9e43' : '#fff3b0', 0.045);
  }
  // A single suspended ring of light over the turntable.
  for (let i = 0; i < 20; i++) {
    const p = (n, y) => [1.63 * sin((n * PI) / 10), y, centre + 1.63 * cos((n * PI) / 10)];
    out.rod(p(i, 4.4), p(i + 1, 4.4), 0.049, glow('#ffe2a2'));
    if (i % 5 === 0) out.rod(p(i, 4.43), p(i, 5.8), 0.023, W(gold));
  }
}
export function exhibit(L) {
  const suit = L.put(
    (o) => {
      o.lathe(
        [0, 0, 0],
        [
          [1.12, 0],
          [1.12, 0.086],
          [1.04, 0.132, gold],
          [0, 0.132],
        ],
        W('#792839', { seg: 32 }),
      );
      o.in(0, 0.132, 0, 0, (q) => armour(q, '#1b5673', '#ff633c', 0));
    },
    [0, 0.462, centre],
  );
  L.zones.things('samurai', suit);
  let spin = 0,
    shot;
  L.touch('armour', 'Turn the armor', [0, 1, centre], 2.84, () => {
    if (spin > 0) return;
    spin = 5.8;
    L.play('bell', [0, 1, centre], 7, 0.55);
    const me = L.me(),
      side = me.x > 0 ? -1 : 1;
    shot = L.secrets.screen?.view.rig.request({
      from: { x: side * 1.62, y: 1.8, z: centre + 3.7 },
      look: { x: side * 0.46, y: 1.83, z: centre + 0.99 },
      fov: 44,
      blend: { in: 0.42, out: 0.44 },
      priority: 2,
      maxTime: 5.86,
    });
  });
  L.each((dt) => {
    if (!spin) return;
    const me = L.me();
    if (shot?.alive && me && Math.hypot(me.vx, me.vz) > 0.5) shot.end(0.2);
    spin = Math.max(0, spin - dt);
    const k = 1 - spin / 5.8;
    suit.rotation.y = 2 * PI * (k - sin(k * 2 * PI) * 0.105);
  });
}
