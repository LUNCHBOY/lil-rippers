import { sign } from './signs.js';
import { floorOn, rect, ring, disc, beam, dice, tone } from '../kit/draw.js';
import { thicket } from './garden.js';
const { sin, cos, PI } = Math;
const dark = '#38223b',
  cream = '#fff1ce',
  ochre = '#ffbd52',
  spot = '#ad5031',
  pink = '#e9957a';
export const mat = (c, seg = 9) => ({ c, s: null, m: 'wall', seg, rings: 6 });
/** what swims, flies or is as small as a hand throws no shadow anybody would see: one order less for each */
export const light = (g) => (g.traverse((m) => (m.castShadow = false)), g);
export function oval(o, x, y, z, w, h, d, c, n = 12) {
  // A smooth profile with independent fore and aft girth.
  const point = (i, j) => {
    const u = PI * (j / 8 - 0.5),
      a = (i * 2 * PI) / n;
    return [x + w * cos(u) * sin(a), y + h * sin(u), z + d * cos(u) * cos(a)];
  };
  for (let i = 0; i < n; i++)
    for (let j = 0; j < 8; j++) {
      const a = point(i, j),
        b = point(i + 1, j),
        e = point(i + 1, j + 1),
        f = point(i, j + 1);
      if (j) o.poly([a, b, e], mat(c));
      if (j < 7) o.poly([a, e, f], mat(c));
    }
}
/** a patch of colour on a round body. f(v, u): a spot on its skin, v up and u along. rv, ru: half its size. way: 1, or -1 where u runs backwards */
function patch(o, f, v, u, rv, ru, seed, way, c = spot) {
  const n = 7,
    at = (i) => {
      const a = ((i % n) * 2 * PI) / n,
        k = 0.86 + 0.16 * sin(seed * 4.7 + (i % n) * 2.6);
      return f(v + rv * k * cos(a), u + ru * k * sin(a));
    };
  for (let i = 0; i < n; i++) o.poly(way > 0 ? [f(v, u), at(i + 1), at(i)] : [f(v, u), at(i), at(i + 1)], mat(c));
}
function giraffe(o) {
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) {
      const x = s * 0.31,
        z = k * 0.64;
      o.lathe(
        [x, 0, z],
        [
          [0.146, 0, dark],
          [0.146, 0.13, cream],
          [0.094, 0.21, cream],
          [0.087, 0.86],
          [0.132, 1.1, spot],
          [0.12, 1.19],
          [0.142, 1.55],
          [0.25, 2.16],
          [0, 2.34],
        ],
        mat(ochre),
      );
    }
  }
  oval(o, 0, 2.08, 0, 0.59, 0.685, 1.21, ochre, 18);
  oval(o, 0, 1.79, 0.02, 0.53, 0.39, 0.97, cream);
  for (const s of [-1, 1])
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 5; i++) {
        const z = (i - 2) * 0.389 + 0.061 * sin(8 * j + i),
          y = 0.31 * (j - 1) + 0.06 * cos(i * 3);
        patch(o, (v, u) => [s * 0.6 * Math.sqrt(Math.max(0.02, 1 - (u / 1.23) ** 2 - (v / 0.7) ** 2)), 2.08 + v, u], y, z, 0.15 + 0.02 * sin(i + j), 0.185, i + j * 5, -s); // prettier-ignore
      }
  o.rod([0, 2.39, -0.96], [0.12, 1.29, -1.35], 0.046, mat(spot));
  oval(o, 0.12, 1.26, -1.35, 0.09, 0.21, 0.1, dark);
}
function neck(o) {
  o.lathe(
    [0, 0, 0],
    [
      [0.43, -0.26],
      [0.37, 0.32],
      [0.23, 1.66],
      [0.217, 2.27],
      [0.25, 2.47],
      [0, 2.59],
    ],
    mat(ochre, 16),
  );
  for (let i = 0; i < 8; i++) {
    const y = 0.19 + i * 0.283,
      r = 0.36 - i * 0.022;
    const f = (v, a) => {
      const e = v < 0.32 ? 0.43 - (v + 0.26) * 0.104 : 0.37 - (v - 0.32) * 0.105;
      return [(e + 0.012) * sin(a), v, (e + 0.012) * cos(a)];
    };
    for (let k = 0; k < 3; k++) patch(o, f, y, PI + (k - 1) * 1.45 + (i % 2) * 0.5, 0.125, 0.135 / r, i * 3 + k, 1);
  }
}
function face(o) {
  oval(o, 0, 0.03, 0.085, 0.36, 0.395, 0.49, ochre, 16);
  oval(o, 0, -0.112, 0.446, 0.29, 0.248, 0.42, ochre);
  oval(o, 0, -0.165, 0.7, 0.325, 0.207, 0.25, '#f6c392');
  for (const s of [-1, 1]) {
    o.rod([s * 0.145, 0.265, 0], [s * 0.19, 0.606, -0.022], 0.068, mat(ochre));
    o.ball([s * 0.19, 0.602, -0.022], 0.095, mat(spot));
    oval(o, s * 0.439, 0.242, -0.072, 0.21, 0.114, 0.074, ochre);
    oval(o, s * 0.46, 0.242, -0.016, 0.133, 0.065, 0.037, pink);
    oval(o, s * 0.256, 0.05, 0.395, 0.075, 0.104, 0.078, dark);
    o.ball([s * 0.254, 0.091, 0.46], 0.028, mat(cream));
    oval(o, s * 0.128, -0.105, 0.92, 0.042, 0.032, 0.032, spot);
  }
}
const purple = '#90748f';
function hippo(o) {
  oval(o, 0, -0.07, -0.65, 1.05, 0.87, 1.56, purple, 18);
  oval(o, 0, 0.32, 0.44, 0.9, 0.675, 0.74, purple, 18);
  oval(o, 0, 0.16, 1.13, 0.96, 0.49, 0.73, '#ba8195', 18);
  for (const s of [-1, 1]) {
    oval(o, s * 0.53, 0.75, 0.78, 0.243, 0.258, 0.206, purple);
    oval(o, s * 0.53, 0.799, 0.934, 0.087, 0.105, 0.065, dark);
    o.ball([s * 0.513, 0.833, 0.99], 0.031, mat(cream));
    oval(o, s * 0.735, 0.958, 0.36, 0.142, 0.17, 0.101, purple);
    oval(o, s * 0.735, 0.966, 0.43, 0.09, 0.116, 0.061, pink);
    oval(o, s * 0.403, 0.56, 1.42, 0.145, 0.134, 0.19, '#c9869a');
    oval(o, s * 0.403, 0.608, 1.562, 0.09, 0.051, 0.051, dark);
  }
}
function redPanda(o) {
  const red = '#d7522b',
    coffee = '#502535';
  oval(o, 0, 0.24, 0, 0.43, 0.26, 0.3, red);
  for (let i = 0; i < 9; i++) {
    const a = i * 0.334;
    oval(
      o,
      0.29 + 0.39 * sin(a),
      0.21 + 0.12 * cos(a) - i * 0.033,
      -0.12 + i * 0.102,
      0.126,
      0.112,
      0.131,
      i % 2 ? '#ffa047' : '#ad3924',
    );
  }
  oval(o, -0.15, 0.41, 0.172, 0.284, 0.245, 0.221, red);
  for (const s of [-1, 1]) {
    const x = -0.15 + s * 0.13;
    o.ball([x + s * 0.067, 0.602, 0.15], 0.109, mat(cream));
    o.ball([x + s * 0.067, 0.6, 0.202], 0.073, mat(coffee));
    oval(o, x, 0.384, 0.333, 0.106, 0.124, 0.048, cream);
    oval(o, x, 0.405, 0.37, 0.043, 0.05, 0.024, coffee);
    oval(o, x + s * 0.07, 0.128, 0.23, 0.115, 0.073, 0.151, coffee);
  }
  oval(o, -0.15, 0.324, 0.38, 0.1, 0.063, 0.059, cream);
  o.ball([-0.15, 0.357, 0.431], 0.032, mat(coffee));
}
/** a block of rock with seven broken faces, each painted a little lighter or darker. ledge: the colour of the bed of paler stone that runs
 * through it, at another height and slant in each block */
export function crag(o, x, y, z, r, h, c, seed = 1, ledge = c) {
  const u = dice(seed * 3.7 + 50 + x),
    n = 7,
    turn = u() * 6.28,
    out = Array.from({ length: n }, () => 0.8 + u() * 0.32),
    e = 0.34 + u() * 0.3,
    lean = [0.05 + u() * 0.1, u() * 6.28],
    lay = [[1, 0], [0.96, e], [0.9, e + 0.09], [0.7, 0.9], [0.46, 1]], // prettier-ignore
    at = (j, i) => {
      const a = turn + (i * 2 * PI) / n,
        [k, v] = lay[j],
        // the foot and the top lie level, between them the beds slant
        w = j && v < 1 ? v + lean[0] * cos(a - lean[1]) + 0.05 * (out[(i * 3) % n] - 1) : v;
      return [x + sin(a) * r * k * out[i % n], y + h * w, z + cos(a) * r * k * out[i % n]];
    };
  for (let i = 0; i < n; i++) {
    const t = [-0.1, 0.05, -0.03, 0.09, 0, -0.07, 0.04][i];
    for (let j = 1; j < lay.length; j++)
      o.poly([at(j - 1, i), at(j - 1, i + 1), at(j, i + 1), at(j, i)], mat(tone(j === 2 ? ledge : c, j === 4 ? t + 0.08 : t)));
    o.poly([at(4, i), at(4, i + 1), [x, y + h, z]], mat(tone(c, 0.1)));
  }
}
export function habitat(o) {
  const rnd = dice(18);
  floorOn(o, rect(-23, -9.55, -13.48, 3), '#3fa9b6', 0.12);
  floorOn(o, rect(13.61, -8.05, 23, 5), '#dca355', 0.09);
  for (let i = 0; i < 19; i++) {
    const x = -14.4 - rnd() * 7,
      z = 2 - rnd() * 10.9;
    floorOn(o, disc(x, z, 0.23 + rnd() * 0.5, 9, 0.039), '#98e4db', 0.129 + i * 0.0009);
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 14; i++) {
      const x = s * (21.7 + rnd() * 1.9),
        z = -14.8 + i * 1.54,
        h = 1.5 + rnd() * 1.1;
      crag(o, x, 0, z, 1.9 + rnd() * 0.4, h, i % 2 ? '#94614b' : '#aa7b5a', i + s * 20, '#c4986c');
      thicket(o, x + s * 0.5, z, 1.75, 3.6 + rnd() * 0.5, i % 3 ? '#438550' : '#92af4c');
    }
    for (const z of [-14.6, 3.7])
      for (let i = 0; i < 6; i++) {
        const x = s * (14.9 + i * 1.35),
          d = rnd();
        // to the north the walks go through between the two
        if (z > 0 || i > 2) thicket(o, x, z + d, 1.2, 1.8 + 0.4 * d, i % 2 ? '#537837' : '#458e56');
      }
    // the rail along the plaza, and round the corner where the walk begins
    const end = s < 0 ? -9.6 : -8.1,
      half = (4.81 - end) / 2;
    o.in(s * 15.62, 0, end, 0, (q) => {
      for (let i = -1; i <= 1; i++) {
        beam(q, [i * 1.7 - 0.082, 0, -0.1], [i * 1.7 + 0.082, 1.09, 0.1], '#674038');
        beam(q, [i * 1.7 - 0.104, 1.03, -0.12], [i * 1.7 + 0.104, 1.14, 0.12], '#efad57');
      }
      for (const h of [0.26, 0.61, 0.97])
        beam(q, [-1.78, h, -0.04], [1.78, h + 0.082, 0.058], h === 0.97 ? '#b96937' : '#354859');
    });
    for (let i = 0; i < 3; i++) thicket(o, s * (18.3 + i * 1.4), end - 0.8 - rnd() * 0.5, 1.2, 1.8, i % 2 ? '#537837' : '#458e56');
    o.in(s * 13.84, 0, 4.81 - half, (-s * PI) / 2, (q) => {
      for (let i = -4; i <= 4; i++) {
        const x = (i * half) / 4;
        beam(q, [x - 0.082, 0, -0.1], [x + 0.082, 1.09, 0.1], '#674038');
        beam(q, [x - 0.104, 1.03, -0.12], [x + 0.104, 1.14, 0.12], '#efad57');
      }
      for (const h of [0.26, 0.61, 0.97])
        beam(q, [-half, h, -0.04], [half, h + 0.082, 0.058], h === 0.97 ? '#b96937' : '#354859');
      if (s < 0) sign(q, 'cove', 5.35, 1.28, 0.13, 2.78, { board: dark });
    });
  }
  for (const [x, z, r] of [
    [-16.4, -3.8, 1.64],
    [-18.4, -7.6, 1.36],
  ])
    for (let j = 0; j < 3; j++)
      ring(o, x, z, r + j * 0.27, r + 0.053 + j * 0.27, '#9cebe1', 0.157 + j * 0.006, {
        a0: j * 1.45,
        a1: j * 1.45 + 2.54,
        n: 20,
      });
}
// The feeder hangs on the upper rail. The leaves disappear into the muzzle at the bottom of the nod.
function feedingStation(L) {
  const rail = [12.91, 3.92, -6.89];
  const tray = L.put((o) => {
    o.box([0, 0.032, 0], [0.51, 0.064, 0.84], mat('#723d32'));
    for (const s of [-1, 1]) {
      o.box([s * 0.236, 0.09, 0], [0.038, 0.12, 0.84], mat(ochre));
      o.box([0, 0.09, s * 0.4], [0.434, 0.12, 0.04], mat(ochre));
      o.box([-0.208, -0.07, s * 0.3], [0.06, 0.15, 0.08], mat('#75402e'));
    }
  }, rail);
  const leaves = L.put((o) => {
    for (let i = 0; i < 7; i++) {
      const x = -0.11 + 0.065 * sin(7 * i),
        z = (i - 3) * 0.09;
      o.in(x, 0.15, z, i * 1.6, (q) => {
        oval(q, 0, 0.036, 0, 0.095, 0.155, 0.117, i % 2 ? '#87be30' : '#abdf4a', 8);
        q.rod([0, -0.053, 0.08], [0, 0.142, 0.077], 0.016, mat('#e7f5a1'));
      });
    }
  }, rail);
  light(tray), light(leaves);
  let age = 6,
    shot;
  L.touch('lettuce', 'Feed the giraffe', [12.69, 3.81, -6.89], 1.64, () => {
    if (age < 5) return;
    age = 0;
    shot = L.secrets.screen?.view.rig.request({
      from: { x: 10.39, y: 4.96, z: -4.19 },
      look: { x: 13.52, y: 4.55, z: -6.9 },
      fov: 49,
      blend: { in: 0.39, out: 0.45 },
      priority: 2,
      maxTime: 4.27,
    });
  });
  const ease = (t) => 0.5 - 0.5 * cos(Math.PI * Math.min(1, Math.max(0, t)));
  return (dt, p, n, h) => {
    if (age >= 5) return;
    if (shot?.alive && p && Math.hypot(p.vx, p.vz) > 0.55) shot.end(0.2);
    if (age < 1.13 && age + dt >= 1.13) L.play('chirp', rail, 7, 0.45);
    age += dt;
    const reach = ease(age / 1.17) - ease((age - 3.06) / 1.16),
      chew = ease((age - 1.19) / 0.94),
      nod = 0.039 * chew * sin(age * 13);
    leaves.scale.setScalar(1 - ease((age - 1) / 0.27) + ease((age - 4.34) / 0.61));
    n.rotation.x += reach * (0.583 - 0.32 * chew + nod - n.rotation.x);
    h.rotation.y *= 1 - reach;
    h.rotation.x += reach * (0.12 - 0.09 * chew - n.rotation.x + nod - h.rotation.x);
    h.rotation.z += reach * (0.1 * chew - h.rotation.z);
  };
}
export function wildlife(L) {
  const feed = feedingStation(L);
  const herd = [
    [15.35, -6.03, -1.87, 1.03],
    [18.9, -5.3, -1.94, 0.74],
    [17.8, -1.08, -1.45, 0.96],
  ];
  for (const [i, [x, z, a, size]] of herd.entries()) {
    const body = L.put(giraffe, [x, 0.09, z], a),
      n = L.put(neck, [0, 2.34, 0.67]),
      h = L.put(face, [0, 2.39, 0]);
    body.add(n);
    n.add(h);
    body.scale.setScalar(size);
    L.each((dt, t) => {
      const p = L.me(),
        near = p && Math.hypot(p.x - x, p.z - z) < 6;
      n.rotation.x = 0.18 + 0.066 * sin(0.86 * t + z) + (near ? 0.29 : 0);
      h.rotation.y = 0.46 * sin(0.65 * t + x);
      h.rotation.x = 0.15 + 0.097 * cos(2.7 * t) - n.rotation.x * 0.51;
      h.rotation.z = 0.09 * cos(0.69 * t - z);
      if (i === 0) feed(dt, p, n, h);
    });
  }
  let dive = 7;
  for (const [x, z, a, k] of [
    [-16.4, -4.35, 1.17, 1],
    [-18.4, -7.6, 1.98, 0.72],
  ]) {
    const g = light(L.put(hippo, [x, 0, z], a));
    g.scale.setScalar(k);
    L.each((dt, t) => {
      g.position.y =
        0.19 +
        0.09 * sin(t * 1.5 + z) -
        (k === 1 ? Math.max(0, sin(dive * 1.6)) * (dive < 1.97 ? 1 : 0) : 0.36 * (1 + cos(t * 0.81)));
      g.rotation.y = a + 0.13 * sin(0.92 * t + z);
    });
  }
  const panda = L.put(redPanda, [9.01, 0.84, 12.76], -2.62);
  let happy = 0;
  L.hide(() => {
    happy = 3;
    L.play('chirp', [9, 1, 12]);
  });
  L.each((dt, t) => {
    dive += dt;
    happy = Math.max(0, happy - dt);
    panda.rotation.y = -2.62 + (happy ? 0.42 : 0.081) * sin(t * (happy ? 6 : 1));
    panda.position.y = 0.84 + Math.abs(sin(t * 5)) * (happy ? 0.21 : 0.009);
  });
  return () => {
    dive = 0;
    L.play('surfacing', [-14, 0.1, -3], 13);
  };
}
