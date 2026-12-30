// A short reach of Swan Lake visible between the foreground gardens and the
// far grove. Walkers stay on the brick path along the near bank.
import { beam, dice, disc, floorOn } from '../kit/draw.js';
import { light } from './animals.js';
import { thicket } from './garden.js';
import { sign } from './signs.js';
const { sin, cos, PI, atan2 } = Math;
const mat = (c, seg = 8) => ({ m: 'wall', s: null, c, seg, rings: 5 });
const water = 0.097,
  pine = '#20564a',
  cream = '#fff8e8',
  brass = '#efb85f';
export function lake(o) {
  const rnd = dice(117);
  // Curving bands of reflected green, then deeper blue under the trestle.
  const shore = [
    [14, 7.2],
    [14.96, 5.79],
    [18, 5.4],
    [20.6, 5.83],
    [22.08, 7.33],
    [22.74, 10.4],
    [23.17, 13.32],
    [22.67, 15.7],
    [20.52, 18.44],
    [17.16, 19.04],
    [15.13, 18.5],
    [14.06, 16.89],
  ];
  for (const [scale, y, c] of [
    [1.03, 0.039, '#b69c6e'],
    [1, 0.067, '#8ac5a2'],
    [0.94, 0.08, '#48acaa'],
    [0.81, 0.09, '#2b99a8'],
    [0.59, water, '#2c8296'],
  ]) {
    floorOn(
      o,
      shore.map(([x, z]) => [18 + (x - 18) * scale, 12 + (z - 12) * scale]),
      c,
      y,
    );
  }
  for (let i = 0; i < 64; i++) {
    const x = 14.85 + (i % 8) * 0.84 + 0.49 * rnd(),
      z = 7.55 + Math.floor(i / 8) * 1.26 + 0.29 * rnd();
    floorOn(o, disc(x, z, 0.045, 6, 0.1 + 0.35 * rnd()), i % 4 ? '#78d0c5' : '#d8f0dc', water + 0.009);
  }
  for (let i = 0; i < 9; i++) {
    const x = 15.1 + 0.95 * i,
      z = 18.35 - (x - 17.6) ** 2 * 0.095;
    thicket(o, x, z, 0.85 + 0.4 * rnd(), 1.1 + 0.5 * rnd(), i % 2 ? '#2d7952' : '#5d964d', i % 3 ? null : { bloom: '#ff8092' });
  }
  // Clumps of flags and water lilies at the quieter edges.
  for (const [x, z] of [
    [14.38, 8.22],
    [14.7, 7.33],
    [15.64, 6.52],
    [14.51, 16.48],
    [15.38, 17.42],
    [17.08, 18.05],
    [21.94, 12.62],
    [21.29, 15.75],
    [20.3, 7.05],
  ]) {
    for (let i = 0; i < 13; i++) {
      const u = x + rnd() * 0.62 - 0.31,
        v = z + rnd() * 0.64 - 0.32,
        h = 0.34 + 0.82 * rnd();
      o.poly(
        [
          [u - 0.06, 0.04, v],
          [u + 0.06, 0.04, v],
          [u + 0.19, h, v + rnd() * 0.42 - 0.26],
        ],
        { ...mat(i % 2 ? '#81a846' : '#3e8040'), two: 1 },
      );
      if (i % 5 === 0) {
        o.rod([u, 0.04, v], [u, h, v], 0.014, mat(pine, 4));
        o.rod([u, h - 0.06, v], [u, h + 0.11, v], 0.037, mat('#a25935', 5));
      }
    }
    for (let j = 0; j < 6; j++) {
      const u = x + (18 - x) * 0.23 + 0.8 * (rnd() - 0.5),
        v = z + (12 - z) * 0.12 + 0.8 * (rnd() - 0.5);
      const y = 0.122 + j * 0.003;
      floorOn(o, disc(u, v, 0.11 + 0.12 * rnd(), 9, 0.139), j % 2 ? '#90ba57' : '#458e53', y);
      if (!j) {
        for (let k = 0; k < 5; k++)
          o.ball([u + 0.071 * sin(k * 1.257), y + 0.036, v + 0.071 * cos(k * 1.257)], 0.056, mat('#ffc6dc', 5));
        o.ball([u, y + 0.072, v], 0.054, mat(brass, 5));
      }
    }
  }
  // A low viewing rail, just beyond the walking limit.
  o.in(13.86, 0, 11.55, -PI / 2, (q) => {
    for (let i = -3; i <= 3; i++) {
      const x = i * 1.91;
      beam(q, [x - 0.073, 0, -0.076], [x + 0.073, 0.96, 0.076], pine);
      beam(q, [x - 0.089, 0.96, -0.09], [x + 0.089, 1.04, 0.09], brass);
    }
    for (const y of [0.26, 0.57, 0.85])
      beam(q, [-5.8, y, -0.04], [5.8, y + 0.068, 0.04], y === 0.85 ? '#b87042' : pine);
    sign(q, 'lake', 1.96, 1.02, 0.094, 2.32, { board: '#563841' });
  });
  // Carry the rails across the open water. Paired piers leave the swans room.
  for (const x of [19.85, 26.72]) {
    for (const z of [10.08, 11.62]) {
      beam(o, [x - 0.22, 0.02, z - 0.22], [x + 0.22, 0.68, z + 0.22], '#9c5145');
      beam(o, [x - 0.121, 0.5, z - 0.121], [x + 0.121, 3.96, z + 0.121], pine);
      for (const s of [-1, 1]) o.rod([x, 2.32, z], [x + s * 1.57, 3.94, z], 0.103, mat('#478973', 6));
    }
    beam(o, [x - 0.28, 3.65, 9.73], [x + 0.28, 3.93, 11.97], '#9c5145');
  }
}

function trumpeter(o) {
  // Head and bill face local +z. The black bill distinguishes a trumpeter.
  const egg = (x, y, z, w, h, l, c) => {
    const p = (i, j) => {
      const a = (PI * i) / 6,
        b = PI * (j / 6 - 0.5);
      return [x + w * cos(a) * cos(b), y + h * sin(b), z + l * sin(a) * cos(b)];
    };
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 6; j++) {
        const a = p(i, j),
          b = p(i + 1, j),
          c1 = p(i + 1, j + 1),
          d = p(i, j + 1);
        if (j) o.poly([a, c1, b], mat(c));
        if (j < 5) o.poly([a, d, c1], mat(c));
      }
  };
  egg(0, 0.146, 0, 0.338, 0.23, 0.582, cream);
  for (const s of [-1, 1]) {
    egg(s * 0.188, 0.246, -0.087, 0.141, 0.181, 0.403, '#e5e6e5');
    egg(s * 0.219, 0.303, -0.145, 0.108, 0.13, 0.326, cream);
    egg(s * 0.276, 0.275, -0.243, 0.065, 0.09, 0.243, '#fffdf4');
  }
  o.hose(
    [
      [0, 0.18, 0.27],
      [0, 0.341, 0.407],
      [0, 0.53, 0.423],
      [0, 0.71, 0.366],
      [0, 0.89, 0.385],
      [0, 1.004, 0.492],
      [0, 1.012, 0.56],
    ],
    [0.18, 0.124, 0.088, 0.072, 0.074, 0.086, 0.094],
    { ...mat(cream, 10), ref: [1, 0, 0] },
  );
  egg(0, 1.017, 0.552, 0.103, 0.105, 0.144, cream);
  egg(0, 0.986, 0.705, 0.077, 0.049, 0.142, '#252537');
  for (const s of [-1, 1]) o.ball([s * 0.078, 1.033, 0.621], 0.026, mat('#20182d'));
  floorOn(o, disc(0, 0, 0.341, 17, 0.604), '#217681', 0.008);
  for (const s of [-1, 1])
    for (let j = 0; j < 2; j++) {
      const l = 0.299 + j * 0.117;
      o.poly(
        [
          [0.238 * s, 0.018, 0.36],
          [l * s, 0.018, -0.076],
          [s * (l + 0.29), 0.018, -0.883],
          [s * (l - 0.042), 0.018, -0.08],
        ],
        { ...mat(j ? '#8eccc3' : '#fcf6df'), two: 1 },
      );
    }
}

export function swans(L) {
  const birds = [0, 1].map(() => light(L.put(trumpeter)));
  let shot;
  L.touch('swanlake', 'Watch the swans', [13.27, 1, 13.47], 1.91, () => {
    if (shot?.alive) return;
    shot = L.secrets.screen?.view.rig.request({
      from: { x: 14.13, y: 1.72, z: 14.67 },
      look: { x: 17.54, y: 0.66, z: 12 },
      fov: 52,
      blend: { in: 0.4, out: 0.44 },
      priority: 2,
      maxTime: 4.48,
    });
  });
  L.each((dt, t) => {
    const p = L.me();
    if (shot?.alive && p && Math.hypot(p.vx, p.vz) > 0.7) shot.end(0.2);
    for (let i = 0; i < 2; i++) {
      const a = t * 0.18 + i * 2.51 + 0.64;
      const bird = birds[i];
      bird.position.set(17.28 + 1.28 * sin(a), 0.115 + 0.008 * sin(2.8 * t + i), 12.02 + 2.68 * cos(a));
      bird.rotation.y = atan2(1.28 * cos(a), -2.68 * sin(a));
      bird.rotation.z = 0.024 * cos(t * 2 + i);
    }
  });
}
