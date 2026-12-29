// What one sees through the window of the food court and through the doors: the parking lot in the snow, firs, and right behind it the long
// mountain with the afternoon on it. All of it `glow`, in the colours of that hour.
import { rect, disc, dice, mix } from '../kit/draw.js';
import { sign } from './signs.js';
import { C } from './look.js';
const { round, PI } = Math,
  G = (out, pts, c) => out.poly(pts, { m: 'glow', c, s: null, two: 1 });
/**
 * Timpanogos: a long massive ridge with several tops, close behind the town. It is one folded sheet of land: spurs come down towards you from
 * every top, gullies lie between them, belts of rock run across. The afternoon sun stands to the right: snow in five colours, by how a piece lies to it.
 * x to the right, y up, in metres: the line of the ridge
 */
const TIMP = [[-280, 26], [-196, 40], [-172, 37], [-140, 55], [-118, 50], [-92, 68], [-72, 62], [-44, 84], [-30, 78], [-12, 93], [6, 82], [24, 85], [44, 70], [66, 75], [86, 58], [112, 62], [140, 44], [172, 48], [200, 32], [280, 28]]; // prettier-ignore
const LIT = ['#8f8bcb', '#b1b1e2', '#d5cfec', '#ffe7cb', '#fffaf0'],
  ROCK = ['#7b70ac', '#9185b8', '#b295ac', '#d3a392', '#e6b99c'],
  OAK = ['#6f639f', '#85719f', '#a07c98', '#bd8b84', '#d3a088'];
const ridge = (out) => {
  const r = dice(23),
    line = (x) => {
      const k = Math.max(
          1,
          TIMP.findIndex((p) => p[0] >= x),
        ),
        [a, b] = [TIMP[k - 1], TIMP[k]];
      return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
    },
    NU = 58,
    NV = 11,
    tri = (t) => 1 - 4 * Math.abs(t - Math.floor(t) - 0.5), // -1 in a gully, 1 on a spur
    land = (u, v) => {
      const x = -260 + (520 * u) / NU,
        t = v / NV,
        // the spurs lean, and are not all as far apart
        w = (x + 9 * Math.sin(x * 0.03) + t * 22 * Math.sin(x * 0.021 + 1)) / 52,
        spur = tri(w) + 0.4 * t * tri(w * 2.3 + 0.3),
        y = line(x) * 1.2 * (1 - t) ** 1.35 + spur * 12 * Math.sin(Math.PI * Math.min(1, t * 1.05)) ** 0.8 * (0.5 + line(x) / 130) - 7 * t, // prettier-ignore
        j = v ? 1 : 0;
      return [x + (r() - 0.5) * 3.4 * j, y + (r() - 0.5) * 2.6 * j, -262 + 128 * t + (spur * 6 + (r() - 0.5) * 3) * j];
    },
    P = Array.from({ length: NV + 1 }, (_, v) => Array.from({ length: NU + 1 }, (_, u) => land(u, v))),
    sun = [0.6, 0.5, 0.62],
    paint = (a, b, c) => {
      const [p, q] = [b, c].map((k) => k.map((n, i) => n - a[i])),
        n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]],
        l = Math.hypot(...n) * (n[2] < 0 ? -1 : 1) || 1,
        s = (n[0] * sun[0] + n[1] * sun[1] + n[2] * sun[2]) / l,
        y = (a[1] + b[1] + c[1]) / 3,
        x = (a[0] + b[0] + c[0]) / 3,
        i = s < 0.34 ? 0 : s < 0.54 ? 1 : s < 0.7 ? 2 : s < 0.88 ? 3 : 4,
        // belts of rock, a little wavy, broken by the gullies; oak brush at the foot
        b0 = (y + 3 * Math.sin(x * 0.05) + 60) % 17,
        kind = y < 9 + 3 * Math.sin(x * 0.11) ? OAK : b0 < 4.6 && y < 88 && r() > 0.24 ? ROCK : LIT;
      G(out, [a, b, c], kind[i]);
    };
  for (let v = 0; v < NV; v++)
    for (let u = 0; u < NU; u++) {
      const [a, b, c, d] = [P[v][u], P[v][u + 1], P[v + 1][u + 1], P[v + 1][u]];
      if ((u + v) % 2) paint(a, b, c), paint(a, c, d);
      else paint(a, b, d), paint(b, c, d);
    }
};
const fir = (out, x, z, h, c, snow = C.snow2) => {
  for (let i = 0; i < 3; i++) {
    const y = h * (0.12 + i * 0.27),
      w = h * (0.24 - i * 0.055);
    G(out, [[x - w, y, z + i * 0.02], [x + w, y, z + i * 0.02], [x, y + h * 0.42, z + i * 0.02]], c); // prettier-ignore
    G(out, [[x - w * 0.55, y + h * 0.19, z + i * 0.02 + 0.01], [x - w * 0.02, y + h * 0.13, z + i * 0.02 + 0.01], [x, y + h * 0.42, z + i * 0.02 + 0.01]], snow); // prettier-ignore
  }
  G(out, [[x - h * 0.02, 0, z - 0.02], [x + h * 0.02, 0, z - 0.02], [x + h * 0.02, h * 0.15, z - 0.02], [x - h * 0.02, h * 0.15, z - 0.02]], '#5a3f6a'); // prettier-ignore
};
const lamp = (out, x, z, h = 5) => {
  G(out, [[x - 0.05, 0, z], [x + 0.05, 0, z], [x + 0.05, h, z], [x - 0.05, h, z]], '#4a3f78'); // prettier-ignore
  G(out, [[x - 0.6, h, z], [x + 0.6, h, z], [x + 0.6, h + 0.1, z], [x - 0.6, h + 0.1, z]], '#4a3f78'); // prettier-ignore
  for (const s of [-0.45, 0.45]) G(out, disc(x + s, h - 0.08, 0.16, 8).map(([a, b]) => [a, b, z + 0.03]), '#fff0bf'); // prettier-ignore
};
/** a car under its cap of snow, seen from the side */
const car = (out, x, z, c, k = 1) => {
  const p = (L, col, d = 0) => G(out, L.map(([a, b]) => [x + a * k, b, z + d]), col); // prettier-ignore
  p([[-2, 0.35], [2, 0.35], [2, 0.95], [1.2, 1.05], [-1.9, 1.05]], c); // prettier-ignore
  p([[-1.5, 1.05], [0.9, 1.05], [0.35, 1.55], [-1.1, 1.55]], mix(c, '#2b2458', 0.55), 0.01); // prettier-ignore
  p(
    [
      [-1.25, 1.55],
      [0.5, 1.55],
      [0.35, 1.72],
      [-1.05, 1.74],
    ],
    C.snow,
    0.02,
  );
  p(
    [
      [0.95, 1.06],
      [2, 0.96],
      [1.9, 1.08],
      [1.05, 1.16],
    ],
    C.snow,
    0.02,
  );
  for (const a of [-1.25, 1.25])
    p(disc(a, 0.36, 0.34, 10), '#2b2458', 0.02), p(disc(a, 0.36, 0.15, 8), '#a99fd0', 0.03);
};
// The Village cinema opened northeast of the mall in 2008. A peaked glass
// lobby between fieldstone towers and a line of blue awnings face the lot.
function cinema(out) {
  const block = (p, size, c) => out.box(p, size, { m: 'glow', s: null, c });
  block([0, 3.75, -5], [26, 7.5, 9.8], '#ba8472');
  block([0, 7.5, -5], [26.3, 0.26, 10], C.snow);
  for (const s of [-1, 1]) {
    const x = s * 5.91;
    block([x, 4.73, 0], [2.65, 9.46, 2.85], '#9b7880');
    block([x, 9.54, 0], [3, 0.23, 3.15], C.snow);
    for (let i = 0; i < 4; i++) {
      const a = s * (8.18 + 1.3 * i);
      block([a, 2.18, 0.07], [1.11, 4.36, 0.35], i % 2 ? '#fac091' : '#ffda9c');
      block([a, 4.62, 0.5], [1.34, 0.66, 1.42], '#356096');
    }
    for (let j = 0; j < 17; j++)
      for (let i = -1; i <= 1; i++)
        block(
          [x + i * 0.86, j * 0.53 + 0.28, 1.43],
          [0.786, 0.46, 0.069],
          ['#c09d90', '#b28c85', '#ae887d'][(j * 5 + i + 5) % 3],
        );
  }
  block([0, 4, 0.02], [9.23, 8, 0.26], '#574566');
  block([0, 5.35, 0.24], [9.08, 4.9, 0.22], '#64a1b7');
  G(
    out,
    [
      [-4.65, 7.67, 0.36],
      [4.65, 7.67, 0.36],
      [0, 10.53, 0.36],
    ],
    '#6f9ab0',
  );
  for (let i = -3; i <= 3; i++) {
    const x = i * 1.22;
    block([x, 1.46, 0.264], [1.03, 2.92, 0.28], i % 2 ? '#ffc07c' : '#ffe8a8');
    const h = 7.3 - Math.abs(x) * 0.6;
    block([x, 3 + h / 2, 0.423], [0.08, h, 0.16], '#eed5bc');
  }
  for (const s of [-1, 1]) {
    out.rod([s * 5, 7.64, 0.6], [0, 10.73, 0.6], 0.19, { m: 'glow', s: null, c: C.snow, seg: 5 });
  }
  block([0, 6.03, 0.65], [8.8, 1.99, 0.21], '#863e54');
  sign(out, 'cinema', 0, 6.03, 0.78, 7.79);
  block([0, 3.44, 1], [9.16, 0.72, 3.13], '#365989');
  for (let j = -8; j <= 8; j++) block([j * 0.53, 3.45, 2.58], [0.23, 0.24, 0.1], '#ffdc82');
}

/** through the window of the food court. 0, 0, 0 on the floor in the middle of the glass, -z away from it */
export function mountains(out) {
  ridge(out);
  out.in(-20.6, 0, -42, 0.28, cinema);
  // foothills, in the shade already
  for (const [z, c, h, s] of [[-120, '#75689f', 4, 4]])
    for (let i = -14; i < 14; i++) {
      const y = (u) => h * (0.6 + 0.26 * Math.sin(u * 0.7 + s) + 0.14 * Math.sin(u * 1.9 + s * 2));
      G(out, [[i * 10, -8, z], [i * 10 + 10, -8, z], [i * 10 + 10, y(i + 1), z], [i * 10, y(i), z]], c); // prettier-ignore
    }
  // lights of the valley
  const r = dice(9);
  for (let i = 0; i < 70; i++) {
    const x = (r() - 0.5) * 190,
      y = 0.6 + r() * 2.6,
      s = 0.2 + r() * 0.18,
      z = -118 + i * 0.03;
    G(out, [[x - s, y - s, z], [x + s, y - s, z], [x + s, y + s, z], [x - s, y + s, z]], i % 4 ? '#ffd56b' : '#fff1d6'); // prettier-ignore
  }
  // snow on the ground, a swept road, cars
  G(out, [[-130, -0.05, -117], [130, -0.05, -117], [60, -0.05, 0.1], [-60, -0.05, 0.1]], '#f6eef4'); // prettier-ignore
  G(out, [[-90, 0, -40], [90, 0, -40], [70, 0, -18], [-70, 0, -18]], '#c9bcd8'); // prettier-ignore
  for (let i = -7; i <= 7; i++) G(out, [[i * 3 - 0.07, 0.03, -24], [i * 3 + 0.07, 0.03, -24], [i * 2.8 + 0.07, 0.03, -19], [i * 2.8 - 0.07, 0.03, -19]], '#fffaf4'); // prettier-ignore
  [[-15, '#d1566a'], [-10.2, '#3f6cc8'], [-3.6, '#f0b04a'], [1.6, '#e9e2f6'], [8.2, '#3f9a8f'], [14.4, '#a04a9a']].forEach(([x, c], i) => car(out, x, -21.5 - (i % 2) * 0.3, c)); // prettier-ignore
  for (const x of [-18, -6, 6, 18]) lamp(out, x, -28);
  for (const [x, z, h] of [[-30, -48, 9], [-25, -46, 7], [-20, -50, 10], [-13, -49, 6.5], [11, -48, 7], [17, -50, 9.5], [22, -47, 7.5], [29, -49, 10], [35, -48, 8]]) fir(out, x, z, h, '#4f7a78'); // prettier-ignore
  for (const [x, z, h] of [[-8.2, -8, 4.2], [-6.3, -10, 3], [7.4, -7.5, 3.6], [9.3, -9.5, 4.8]]) fir(out, x, z, h, C.fir, C.snow); // prettier-ignore
  // a bank of snow along the glass
  for (let i = -9; i < 9; i++) {
    const y = (u) => 0.34 + 0.16 * Math.sin(u * 1.3) + 0.08 * Math.sin(u * 3.1);
    G(out, [[i, -0.1, -1.2], [i + 1, -0.1, -1.2], [i + 1, y(i + 1), -1.2], [i, y(i), -1.2]], C.snow); // prettier-ignore
  }
}
/** a wall of the mall from outside: stone below, plaster in the colour of the evening, snow on its edge. x0..x1 at z, h high */
const outer = (out, x0, x1, z, h, c) => {
  const r = dice(x0 * 3 + z + 90),
    n = Math.max(1, round((x1 - x0) / 0.9)),
    w = (x1 - x0) / n;
  G(out, [[x0, 0, z], [x1, 0, z], [x1, h, z], [x0, h, z]], c); // prettier-ignore
  for (let i = 0; i < n; i++)
    for (let j = 0; j < 2; j++) {
      const a = Math.max(x0, x0 + i * w - j * 0.2) + 0.03,
        b = x0 + (i + 1) * w - j * 0.2 - 0.03,
        y = j * 0.45 + 0.03;
      G(out, [[a, y, z - 0.02], [b, y, z - 0.02], [b, y + 0.39, z - 0.02], [a, y + 0.39, z - 0.02]], ['#b98a86', '#a87f8a', '#c79c8c', '#9a7488'][Math.floor(r() * 4)]); // prettier-ignore
    }
  G(out, [[x0, h - 0.3, z - 0.03], [x1, h - 0.3, z - 0.03], [x1, h, z - 0.03], [x0, h, z - 0.03]], '#7a4f58'); // prettier-ignore
  G(out, [[x0, h, z - 0.06], [x1, h, z - 0.06], [x1, h + 0.26, z - 0.04], [x0, h + 0.22, z - 0.04]], C.snow); // prettier-ignore
};
/**
 * before the south doors, both of them, seen from inside: a lot half full of cars under snow, tall lamps, firs, and behind the town the long ridge
 * in the light of a winter afternoon. 0, 0, 0 the middle of the doors at the crossing, +z away. The doors at the step lie at x -31.4, z -6.9
 */
export function south(out) {
  out.in(0, 0, 14, PI, (q) => ridge(q));
  for (const [z, c, h, s] of [
    [116, '#75689f', 5, 4],
    [92, '#8d7cb4', 2.6, 1],
  ])
    for (let i = -16; i < 16; i++) {
      const y = (u) => h * (0.6 + 0.26 * Math.sin(u * 0.7 + s) + 0.14 * Math.sin(u * 1.9 + s * 2));
      G(out, [[i * 9, -4, z], [i * 9 + 9, -4, z], [i * 9 + 9, y(i + 1), z], [i * 9, y(i), z]], c); // prettier-ignore
    }
  const r = dice(31);
  for (let i = 0; i < 60; i++) {
    const x = (r() - 0.5) * 200,
      y = 0.8 + r() * 2.2,
      s = 0.18 + r() * 0.16,
      z = 91 - i * 0.03;
    G(out, [[x - s, y - s, z], [x + s, y - s, z], [x + s, y + s, z], [x - s, y + s, z]], i % 4 ? '#ffd56b' : '#fff1d6'); // prettier-ignore
  }
  // houses of the town, low, with white roofs and a light on
  for (let i = -8; i < 9; i++) {
    const x = i * 9 + (r() - 0.5) * 4,
      w = 2.4 + r() * 1.6,
      h = 2 + r() * 1.1,
      z = 70 + ((i + 8) % 3) * 0.5;
    G(out, [[x - w, 0, z], [x + w, 0, z], [x + w, h, z], [x - w, h, z]], r.of(['#b98a9a', '#c99a8a', '#9a86b0', '#d0a890'])); // prettier-ignore
    G(out, [[x - w - 0.4, h, z - 0.1], [x + w + 0.4, h, z - 0.1], [x, h + 1.7, z - 0.1]], '#eee8fa'), G(out, [[x - 0.4, 0.8, z - 0.2], [x + 0.4, 0.8, z - 0.2], [x + 0.4, 1.5, z - 0.2], [x - 0.4, 1.5, z - 0.2]], '#ffd56b'); // prettier-ignore
  }
  // snow, the ways swept from the doors to the lot, its rows
  for (const [a, b, z] of [[-110, -31, -6.7], [-31, -5.4, -6.7], [-5.4, 5.4, 0.05], [5.4, 110, 0.05]]) G(out, [[a, -0.03, z], [b, -0.03, z], [b * 1.1, -0.03, 92], [a * 1.1, -0.03, 92]], '#f6eef4'); // prettier-ignore
  G(out, [[-1.8, 0, 0.42], [1.8, 0, 0.42], [2.8, 0, 9], [-2.8, 0, 9]], '#e2d6e6'), G(out, [[-33.2, 0, -6.5], [-29.6, 0, -6.5], [-28.6, 0, 9], [-34.2, 0, 9]], '#e2d6e6'); // prettier-ignore
  for (const [a, b] of [[9, 15], [24, 30], [39, 45]]) G(out, [[-80, 0.01, a], [80, 0.01, a], [84, 0.01, b], [-84, 0.01, b]], '#c9bcd8'); // prettier-ignore
  const K = ['#d1566a', '#3f9a8f', '#f0b04a', '#3f6cc8', '#e9e2f6', '#a04a9a', '#5f8f6a', '#c9703f'];
  for (const z of [18.5, 21.5, 33.5])
    for (let i = -9; i < 6; i++) {
      const x = i * 5.4 + (r() - 0.5) * 0.7;
      if (r() < 0.24) continue;
      car(out, x, z, K[Math.floor(r() * 8)]);
      G(out, [[x + 2.64, 0.02, z - 1.4], [x + 2.76, 0.02, z - 1.4], [x + 2.76, 0.02, z + 1.2], [x + 2.64, 0.02, z + 1.2]], '#fffaf4'); // prettier-ignore
    }
  for (const x of [-43, -31, -19, -7, 5, 17]) lamp(out, x + 2.7, 20, 6), lamp(out, x - 2.6, 35, 6);
  for (const x of [-3.6, 3.6, -35, -27.8]) lamp(out, x, x < -9 ? 1 : 6, 3.4);
  for (const [x, z, h] of [[-9, 11, 5], [-6.8, 10.4, 3.6], [7.6, 10.6, 4.4], [10.4, 11.4, 6], [-38, 7, 6], [-35.6, 6, 4.2], [-21.6, 6.4, 5.2], [-19, 7.4, 3.8], [-16, 26, 6], [21, 27, 6.6], [-48, 28, 7]]) fir(out, x, z, h, C.fir, C.snow); // prettier-ignore
  // banks of snow beside the ways
  for (const s of [-1, 1]) for (const [x, z, a] of [[0, 1, 1.8], [-31.4, -5.9, 1.9]]) G(out, [[x + s * a, 0, z], [x + s * (a + 4), 0, z], [x + s * (a + 4), 0.7, z], [x + s * (a + 1.2), 0.55, z], [x + s * (a + 0.2), 0.2, z]], C.snow); // prettier-ignore
}
/** the yard behind the two ways out to the north: snow, a wall, firs with the last sun behind them. The doors lie at x -k and k. +z away from them */
export function yard(out, k) {
  const e = k + 13;
  G(
    out,
    [
      [-e, -0.02, 0.2],
      [e, -0.02, 0.2],
      [e, -0.02, 12],
      [-e, -0.02, 12],
    ],
    '#f6eef4',
  );
  outer(out, -e, e, 9, 3.0, '#e6b69c');
  G(
    out,
    [
      [-e - 9, 0, 24],
      [e + 9, 0, 24],
      [e + 9, 22, 24],
      [-e - 9, 22, 24],
    ],
    '#bcd8ee',
  );
  // the hills on the other side of the valley
  const T = [[-e - 9, 9], [-20, 13.4], [-13, 10.6], [-5, 14.6], [2, 10.8], [9, 13.2], [15, 10.2], [23, 14], [e + 9, 9]]; // prettier-ignore
  G(out, [[-e - 9, 0, 23.5], [e + 9, 0, 23.5], ...T.slice().reverse().map(([x, y]) => [x, y, 23.5])], '#c9c2e6'); // prettier-ignore
  for (const [x, y] of [[-20, 13.4], [-5, 14.6], [9, 13.2], [23, 14]]) G(out, [[x, y, 23.4], [x + 3.4, y - 1.8, 23.4], [x + 1.4, y - 2.3, 23.4], [x - 0.4, y - 1.8, 23.4], [x - 2.6, y - 1.2, 23.4]], x > 0 ? '#ffe7cb' : '#fffaf0'); // prettier-ignore
  for (const x of [-k, k]) {
    G(out, [[x - 0.9, -0.01, 0.4], [x + 0.9, -0.01, 0.4], [x + 1.3, -0.01, 7], [x - 1.5, -0.01, 7]], '#ddd0e4'); // prettier-ignore
    for (const [u, z, h] of [[-3.4, 5.5, 4.6], [-2.1, 6.8, 3.2], [2.7, 6.2, 4.0], [4.3, 5, 5.2]]) fir(out, x + u, z, h, C.fir, C.snow); // prettier-ignore
    lamp(out, x + 1.7, 7.4, 3.2);
    for (const s of [-1, 1]) G(out, [[x + s * 1.0, 0, 1.2], [x + s * 3.2, 0, 1.2], [x + s * 3.2, 0.6, 1.2], [x + s * 1.8, 0.45, 1.2]], C.snow); // prettier-ignore
  }
}
export { rect, round };
