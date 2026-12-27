// The other bank, in Angola: a few houses of clay and straw, the canteen where everybody waits for a boat, a store for millet on legs, fish that dries,
// a goal for the boys. Painted by those who live in it.
import {
  HUE,
  tone,
  dice,
  beam,
  flat,
  floorOn,
  rect,
  disc,
  lit,
  inside,
  shelf,
  goods,
  counter,
  lantern,
  pool,
  steam,
  cloth,
} from '../kit/draw.js';
import { table, stool, crate } from '../kit/things.js';
import { C } from './look.js';
import { straw, post, sign, pan, basket, mat, sack, can, fish } from './camp.js';
import { dugout } from './yard.js';
const { sin, cos, PI, max } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  T = (c, o) => ({ m: 'thin', c, s: null, ...o });
/** walls of clay with an opening in front, thick, painted below. holes: [[x0, y0, x1, y1]] in the front wall */
function clay(out, w, h, d, holes, o = {}) {
  const c = o.c || C.lime,
    b = o.below || C.teal,
    t = 0.24,
    H = o.dado || 0.85,
    r = dice(o.seed || 4);
  const put = (x0, y0, z0, x1, y1, z1) => {
    if (y1 > H && y0 < H) return (put(x0, y0, z0, x1, H, z1), put(x0, H, z0, x1, y1, z1));
    out.span([x0, y0, z0], [x1, y1, z1], W(y0 < H ? b : c, { skip: 'yY' }));
  };
  const X = [...new Set([-w / 2, w / 2, ...holes.flatMap((q) => [q[0], q[2]])])].sort((a, e) => a - e);
  for (let i = 0; i < X.length - 1; i++) {
    const m = (X[i] + X[i + 1]) / 2,
      q = holes.find((e) => m > e[0] && m < e[2]);
    if (!q)
      (put(X[i], 0, -t, X[i + 1], h, 0), out.hardBox([m, h / 2, -t / 2], [X[i + 1] - X[i], h, t], { s: 'house' }));
    else {
      if (q[1] > 0) {
        (put(X[i], 0, -t, X[i + 1], q[1], 0),
          out.hardBox([m, q[1] / 2, -t / 2], [X[i + 1] - X[i], q[1], t], { s: 'house' }));
        beam(out, [X[i] - 0.06, q[1] - 0.02, -t - 0.02], [X[i + 1] + 0.06, q[1] + 0.05, 0.07], C.plank2);
      }
      (put(X[i], q[3], -t, X[i + 1], h, 0),
        out.hardBox([m, (h + q[3]) / 2, -t / 2], [X[i + 1] - X[i], h - q[3], t], { s: 'house' }));
      beam(out, [X[i] - 0.14, q[3] - 0.02, -t - 0.02], [X[i + 1] + 0.14, q[3] + 0.09, 0.03], C.pole2);
    }
  }
  for (const s of [-1, 1])
    (put(s > 0 ? w / 2 - t : -w / 2, 0, -d, s > 0 ? w / 2 : -w / 2 + t, h, -t),
      out.hardBox([s * (w / 2 - t / 2), h / 2, -d / 2 - t / 2], [t, h, d - t], { s: 'house' }));
  (put(-w / 2, 0, -d - 0.001, w / 2, h, -d + t), out.hardBox([0, h / 2, -d + t / 2], [w, h, t], { s: 'house' }));
  // the painted border: a band of triangles over the dark part, and patches where the clay shows
  const n = Math.round(w / 0.3);
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + ((i + 0.5) * w) / n;
    if (holes.some((q) => x > q[0] - 0.12 && x < q[2] + 0.12 && q[1] < H + 0.2)) continue;
    flat(out, [[x - 0.14, H], [x + 0.14, H], [x, H + 0.2]], 0.006, i % 2 ? o.band || C.red : b); // prettier-ignore
  }
  for (let i = 0; i < 5; i++) {
    const x = r.in(-w / 2 + 0.3, w / 2 - 0.3),
      y = r.in(0.1, 0.4);
    if (!holes.some((q) => x > q[0] - 0.4 && x < q[2] + 0.4 && q[1] < 1))
      flat(out, disc(x, y, 0.16, 8, 0.09), 0.007, C.clay);
  }
}
/** Luzia's canteen: a wide opening with a counter, a veranda of straw before it, two tables, music from a radio */
export function canteen(out) {
  const w = 5.0,
    d = 3.8;
  clay(
    out,
    w,
    2.5,
    d,
    [
      [-1.9, 0.95, 0.75, 2.1],
      [1.25, 0, 2.15, 2.05],
    ],
    { below: C.blue, band: C.sun },
  );
  straw(out, -w / 2, w / 2, -d, 0.0, 2.4, 4.1, { seed: 15, rows: 6, over: 0.4, ridge: 0.34 });
  out.in(0, 0, -0.24, 0, (o) => {
    inside(o, -w / 2 + 0.24, w / 2 - 0.24, 2.45, 2.2, '#c8744a', { floor: '#7a4a4e' });
    for (const [y, l] of [[1.12, 'vjvvjv'], [1.5, 'jvbvjo'], [1.88, 'vvjvvb']]) shelf(o, -1.9, 0.9, y, -2.1, 0.22), goods(o, -1.86, 0.86, y, -1.97, l, { seed: y * 17 + 3, k: 0.95 }); // prettier-ignore
    lit.flat(o, rect(1.35, 0.9, 1.95, 1.7), -2.17, C.teal), lit.flat(o, rect(1.4, 0.95, 1.9, 1.65), -2.166, '#ffe0a0'), lit.flat(o, disc(1.65, 1.28, 0.16, 12, 0.18), -2.162, C.coral); // prettier-ignore
  });
  // the board over the opening, the counter with what one drinks
  beam(out, [-1.98, 0.955, -0.3], [0.83, 1.008, 0.22], C.plank3, { s: 'wood' });
  for (let i = 0; i < 4; i++) out.lathe([-1.65 + i * 0.13, 1.0, 0.02 + (i % 2) * 0.08], [[0.03, 0], [0.034, 0.13], [0.013, 0.19], [0.013, 0.24]], W([C.coral, C.sun, C.mint, C.red][i], { seg: 8 })); // prettier-ignore
  out.box([-0.85, 1.12, 0.02], [0.44, 0.24, 0.14], W(C.sun)), flat(out, disc(-0.97, 1.12, 0.08), 0.094, C.navy), flat(out, disc(-0.73, 1.12, 0.08), 0.094, C.navy), out.rod([-0.68, 1.24, 0.0], [-0.5, 1.62, -0.04], 0.006, T('#d6dae4', { seg: 4 })); // prettier-ignore
  basket(out, 0.15, 1.006, 0.0, 0.17, 0.12, C.thatch3, ['#ffb03e', '#f2843a', '#d9a83e']);
  pan(out, 0.55, 1.006, 0.0, 0.13, 0.13, C.red);
  // a curtain of beads in the door
  for (let i = 0; i < 8; i++) cloth(out, [[1.29 + i * 0.105, 2.03, -0.12], [1.35 + i * 0.105, 2.03, -0.12], [1.35 + i * 0.105, 0.25, -0.12], [1.29 + i * 0.105, 0.25, -0.12]], [C.red, C.sun, C.cream, C.teal][i % 4], { n: [1, 6], amp: 0.03, ph: i * 0.4 }); // prettier-ignore
  sign(out, 'cantina', -0.58, 2.27, 0.02, 2.0, { board: C.red, t: 0.035, edge: 0.03 });
  sign(out, 'hoje', -2.18, 1.38, 0.01, 0.46);
  // the veranda: four poles, a flat roof of reed one can see the light through
  const vz = 3.1;
  for (const [x, z] of [[-2.5, vz], [-0.1, vz + 0.1], [2.45, vz]]) post(out, x, z, 2.28, { r: 0.06, c: C.pole }); // prettier-ignore
  for (const z of [0.55, 1.4, 2.25, vz])
    out.rod([-2.75, 2.31 - z * 0.012, z], [2.75, 2.31 - z * 0.012, z], 0.04, W(C.pole2, { seg: 5 }));
  for (let i = 0; i < 23; i++)
    if (i % 5 !== 3)
      beam(
        out,
        [-2.7 + i * 0.235, 2.33 - (i % 2) * 0.01, 0.42],
        [-2.7 + i * 0.235 + 0.17, 2.36 - (i % 2) * 0.01, vz + 0.25 + (i % 3) * 0.08],
        [C.thatch3, C.thatch, C.straw2][i % 3],
      );
  out.hardBox([0, 2.34, 1.85], [5.4, 0.07, 2.95], { s: 'straw' });
  lantern(out, -1.3, 2.28, 1.9, { c: C.red, k: 0.8 });
  lantern(out, 1.2, 2.28, 1.9, { c: C.sun, k: 0.8 });
  pool(out, 0, 0.004, 1.7, 2.5, 1.4, { a: 0.36 });
  // crates, a drum for water, a bicycle's place is the wall
  crate(out, -2.18, 0.42, 0.42, 0.3, 0.32, { c: C.red, fill: [C.mint, C.coral], r: 0.045 });
  crate(out, -2.16, 0.42, 0.42, 0.3, 0.32, { c: C.sun, y: 0.31 });
  out.lathe([2.35, 0, 0.42], [[0.26, 0], [0.28, 0.05], [0.26, 0.28], [0.28, 0.33], [0.26, 0.56], [0.28, 0.8], [0.25, 0.8, '#7fb6bc'], [0, 0.74]], W(C.teal, { seg: 14, s: 'metal' })); // prettier-ignore
}
/** the table under the veranda, in the space of the place: two stools stand for whoever plays the board game on it */
export function gametable(out) {
  table(out, -62.05, -5.5, { square: 1, r: 0.36, c: C.plank3, foot: C.pole2 });
  for (const z of [-6.25, -4.75]) stool(out, -62.05, z, z < -5 ? C.sun : C.red);
  // a board with two rows of hollows, seeds in them
  out.in(-62.05, 0.75, -5.5, 0, (o) => {
    o.box([0, 0.03, 0], [0.24, 0.05, 0.6], W(C.pole));
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) {
      o.lathe([s * 0.055, 0.056, -0.23 + i * 0.092], [[0.036, 0], [0, -0.004]], T(C.pole2, { seg: 8, two: 1 })); // prettier-ignore
      for (let k = 0; k < (i * 3 + (s > 0 ? 1 : 2)) % 4; k++) o.ball([s * 0.055 + (k - 1) * 0.013, 0.066, -0.23 + i * 0.092 + (k % 2) * 0.012], 0.01, T(k % 2 ? C.cream : C.sun, { seg: 5, rings: 3 }));
    } // prettier-ignore
  });
}
/** a house with a painted front: a door, a window with a shutter, a bench of clay */
export function house(out) {
  const w = 4.4,
    d = 3.6;
  clay(out, w, 2.35, d, [[-0.5, 0, 0.45, 1.95], [1.05, 0.95, 1.75, 1.65]], { c: '#f0b884', below: C.clay2, band: C.cream, dado: 0.7, seed: 8 }); // prettier-ignore
  straw(out, -w / 2, w / 2, -d, 0, 2.25, 3.9, {
    seed: 25,
    rows: 5,
    over: 0.5,
    ridge: 0.3,
    cols: [C.thatch2, C.straw2, C.thatch, C.thatch3],
  });
  // the door stands open: dark, a lamp far inside
  out.span([-0.5, 0.0, -1.4], [0.45, 1.95, -1.36], W('#3a2a48'));
  for (const s of [-1, 1])
    out.span([s > 0 ? 0.43 : -0.5, 0, -1.355], [s > 0 ? 0.45 : -0.48, 1.95, -0.24], W('#4d3550'));
  lit.flat(out, disc(0.08, 1.05, 0.07, 9, 0.09), -1.35, '#ffdf8e');
  out.hardBox([0, 1.0, -0.6], [0.95, 2.0, 0.1], { s: 'house' });
  out.in(-0.5, 0, 0, -1.9, (o) => (o.box([0.46, 0.97, 0.03], [0.92, 1.9, 0.05], W(C.teal)), [0.4, 0.95, 1.5].forEach((y) => o.box([0.46, y, 0.062], [0.88, 0.09, 0.016], W(C.teal2))))); // prettier-ignore
  out.span([1.05, 0.95, -0.9], [1.75, 1.65, -0.86], W('#3a2a48'));
  out.in(1.75, 0, 0.0, 0.5, (o) => o.box([0.35, 1.3, 0.02], [0.68, 0.68, 0.04], W(C.sun)));
  // what is painted on the wall: two cranes, a sun, a boat
  sign(out, 'cranes', -1.38, 1.45, 0.008, 1.3);
  out.span([0.75, 0, 0.0], [2.1, 0.42, 0.42], W(C.clay2, { cap: tone(C.clay2, 0.14), s: 'house' }));
  out.box([1.5, 0.45, 0.2], [0.5, 0.05, 0.36], W(C.pink));
  pan(out, 0.95, 0.42, 0.2, 0.13, 0.17, C.teal);
  mat(out, [-2.6, 0.2], [-2.6, 2.6], 1.35);
}
/** a small round house at the end */
export function round(out) {
  const R = 1.35;
  out.lathe([0, 0, 0], [[R, 0], [R, 0.62], [R, 0.62, C.cream], [R, 0.74], [R, 0.74, '#e2a070'], [R, 1.75]], { m: 'wall', c: C.clay2, s: 'house', seg: 20 }); // prettier-ignore
  out.poly(
    [
      [-0.4, 0, R + 0.012],
      [0.4, 0, R + 0.012],
      [0.4, 1.6, R + 0.012],
      [-0.4, 1.6, R + 0.012],
    ],
    W('#3a2a48'),
  );
  for (const s of [-1, 1]) beam(out, [s * 0.44 - 0.05, 0, R - 0.2], [s * 0.44 + 0.05, 1.68, R + 0.05], C.pole2);
  beam(out, [-0.52, 1.6, R - 0.2], [0.52, 1.72, R + 0.05], C.pole2);
  const N = 5, H = 1.75, r = dice(5); // prettier-ignore
  for (let j = 0; j < N; j++)
    for (let i = 0; i < 20; i++) {
      const t = j / N - (j ? 0.04 : 0), u = (j + 1) / N, a = (i / 20) * 2 * PI, b = ((i + 1) / 20) * 2 * PI, q = (g, k, v = 0) => [sin(g) * (R + 0.5) * (1 - k), 1.62 + H * k + 0.03 * j + v, cos(g) * (R + 0.5) * (1 - k)]; // prettier-ignore
      out.poly([q(a, t + 0.03), q((a + b) / 2, t - 0.015), q(b, t + 0.03), q(b, u, 0.02), q(a, u, 0.02)], W(tone([C.thatch2, C.thatch, C.thatch3, C.straw2, C.thatch][j], (r() - 0.5) * 0.1), { two: 1, back: '#5f4250' })); // prettier-ignore
    }
  out.skin([...Array.from({ length: 12 }, (_, i) => [sin((i / 12) * 2 * PI) * (R + 0.5), 1.62, cos((i / 12) * 2 * PI) * (R + 0.5)]), [0, 1.62 + H, 0]], Array.from({ length: 12 }, (_, i) => [i, (i + 1) % 12, 12]).flat(), { s: 'straw' }); // prettier-ignore
  out.lathe([0, 1.55 + H, 0], [[0.16, 0], [0.12, 0.2], [0.17, 0.28], [0.03, 0.42]], W(C.clay2, { seg: 9 })); // prettier-ignore
}
/** millet out of reach of the goats: a big basket on legs under a hat of straw */
export function granary(out) {
  for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [0.6, 0.6], [-0.6, 0.6]]) post(out, x, z, 0.85, { r: 0.075, c: C.pole2 }), out.lathe([x, 0.62, z], [[0.19, 0], [0.17, 0.05]], W(C.clay2, { seg: 9, two: 1 })); // prettier-ignore
  beam(out, [-0.85, 0.82, -0.85], [0.85, 0.92, 0.85], C.plank2);
  out.lathe([0, 0.92, 0], [[0.78, 0], [0.9, 0.35], [0.9, 0.35, C.pole], [0.92, 0.45, C.pole], [0.92, 0.45, C.thatch3], [0.86, 1.15]], W(C.thatch3, { seg: 16 })); // prettier-ignore
  const r = dice(2);
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 16; i++) {
      const t = j / 4 - (j ? 0.05 : 0), u = (j + 1) / 4, a = (i / 16) * 2 * PI, b = ((i + 1) / 16) * 2 * PI, q = (g, k, v = 0) => [sin(g) * 1.35 * (1 - k), 1.95 + 1.15 * k + 0.03 * j + v, cos(g) * 1.35 * (1 - k)]; // prettier-ignore
      out.poly([q(a, t + 0.04), q((a + b) / 2, t - 0.02), q(b, t + 0.04), q(b, u, 0.02), q(a, u, 0.02)], W(tone([C.thatch2, C.thatch, C.thatch3, C.straw2][j], (r() - 0.5) * 0.1), { two: 1, back: '#5f4250' })); // prettier-ignore
    }
  out.hard({ t: 'cyl', c: out.P(0, 1.45, 0), r: 1.0, h: 0.65 }, { s: 'straw' });
}
/** fish that dries on racks of sticks */
export function racks(out) {
  for (const z of [0, -0.95]) {
    for (const x of [-1.3, 0, 1.3])
      for (const s of [-1, 1])
        out.rod([x + s * 0.18, 0, z + s * 0.25], [x, 0.98, z], 0.028, W(x ? C.pole : C.pole2, { seg: 5 }));
    for (let i = 0; i < 6; i++)
      out.rod(
        [-1.5, 0.96 + (i % 2) * 0.01, z - 0.3 + i * 0.12],
        [1.5, 0.96 + (i % 2) * 0.01, z - 0.3 + i * 0.12],
        0.014,
        T(C.pole, { seg: 4 }),
      );
    for (let i = 0; i < 9; i++)
      fish(
        out,
        -1.3 + i * 0.32,
        0.985,
        z - 0.02 + (i % 2) * 0.06,
        0.4 + (i % 3) * 0.12,
        0.34,
        ['#c9a06a', '#b98a5a', '#d8b27a'][i % 3],
      );
    out.hardBox([0, 0.5, z], [3.0, 1.0, 0.62], { s: 'wood' });
  }
}
/** where Kapalu carves: a stump, a bench, small boats in a row */
export function carver(out) {
  out.lathe([0, 0, 0.55], [[0.3, 0], [0.25, 0.1], [0.24, 0.5], [0.24, 0.5, C.plank3], [0, 0.505]], W(C.bark, { seg: 11, s: 'wood' })); // prettier-ignore
  mat2(out, 0.1, 0.02, -0.75, 1.9, 1.0);
  const cols = [C.red, C.sun, C.teal, C.coral, C.mint];
  for (let i = 0; i < 5; i++) toyBoat(out, -0.6 + i * 0.35, 0.035, -0.7, 0.25 + i * 0.06, cols[i]);
  // animals of wood beside them
  for (let i = 0; i < 3; i++) out.in(-0.35 + i * 0.42, 0.035, -1.08, 0.4, (o) => { o.lathe([0, 0.06, 0], [[0, -0.09], [0.045, -0.06], [0.05, 0.05], [0, 0.09]], W([C.plank3, C.pole, '#8a7a90'][i], { seg: 8, tilt: [0, PI / 2, 0] })); for (const a of [-1, 1]) for (const b of [-1, 1]) o.rod([a * 0.025, 0, b * 0.05], [a * 0.025, 0.05, b * 0.045], 0.012, T(C.pole2, { seg: 4 })); }); // prettier-ignore
  for (let i = 0; i < 16; i++) { const a = i * 2.4, q = 0.35 + (i % 5) * 0.09; out.poly([[cos(a) * q, 0.03, 0.5 + sin(a) * q], [cos(a) * q + 0.07, 0.05, 0.52 + sin(a) * q], [cos(a) * q + 0.03, 0.03, 0.57 + sin(a) * q]], T(i % 2 ? '#efc68c' : '#dcae7a', { two: 1 })); } // prettier-ignore
}
const mat2 = (out, x, y, z, w, d) => {
  beam(out, [x - w / 2, 0.004, z - d / 2], [x + w / 2, y, z + d / 2], C.thatch3);
  for (let i = 0; i < 6; i++) out.poly([[x - w / 2, y + 0.006, z - d / 2 + ((i + 0.62) * d) / 6], [x + w / 2, y + 0.006, z - d / 2 + ((i + 0.62) * d) / 6], [x + w / 2, y + 0.006, z - d / 2 + ((i + 0.3) * d) / 6], [x - w / 2, y + 0.006, z - d / 2 + ((i + 0.3) * d) / 6]], { m: 'mark', c: i % 2 ? C.coral : C.teal, s: null }); // prettier-ignore
};
/** a boat as long as a hand */
export function toyBoat(out, x, y, z, a, c, k = 1) {
  out.in(x, y, z, a, (o) => {
    const q = (t, s, h) => [s * 0.05 * k * (1 - Math.abs(t) ** 2.4), h * k, t * 0.17 * k];
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) {
      const u = -1 + i / 3, v = -1 + (i + 1) / 3, r = (t) => 0.05 + 0.035 * t * t; // prettier-ignore
      o.poly([q(u, s * 0.4, 0.004), q(v, s * 0.4, 0.004), q(v, s, r(v)), q(u, s, r(u))], W(c, { two: 1, back: C.plank3 }));
      o.poly([q(u, 0, 0.014), q(v, 0, 0.014), q(v, s * 0.4, 0.014), q(u, s * 0.4, 0.014)], W(C.plank3, { two: 1 }));
    } // prettier-ignore
    o.box([0, 0.045 * k, 0], [0.085 * k, 0.008 * k, 0.03 * k], T(C.cream));
  });
}
/** A small practice pitch. Local +z points down the lane towards the ball. */
export function goal(out) {
  const net = T('#e8dcc4', { seg: 3, open: 1 });
  for (const s of [-1, 1]) {
    const x = s * 1.7;
    post(out, x, 0, 2.08, { r: 0.067, c: C.cream });
    for (let i = 0; i < 4; i++)
      out.rod([x, i * 0.5 + 0.06, 0], [x, i * 0.5 + 0.29, 0], 0.073, W(C.red, { seg: 8 }));
    out.rod([x, 2, -0.04], [x, 0, -0.87], 0.042, W(C.pole2, { seg: 6 }));
    floorOn(out, rect(x - 0.03, 0, x + 0.03, 3.2), C.cream, 0.015);
  }
  out.rod([-1.78, 2.03, 0], [1.78, 2.03, 0], 0.069, W(C.cream, { seg: 8 }));
  for (let i = 0; i <= 14; i++) {
    const x = -1.7 + i * 3.4 / 14;
    out.rod([x, 2, -0.04], [x, 0.05, -0.85], 0.01, net);
  }
  for (let i = 0; i < 8; i++) {
    const z = -0.87 + 0.104 * i;
    out.rod([-1.7, i / 4, z], [1.7, i / 4, z], 0.01, net);
  }
  for (const z of [0, 3.2]) floorOn(out, rect(-1.73, z, 1.73, z + 0.06), C.cream, 0.015);
  floorOn(out, disc(0, 4.2, 0.24), C.cream, 0.012);
  out.ball([0, 0.13, 4.2], 0.13, W(C.cream, { seg: 12, rings: 8 }));
  for (let i = 0; i < 6; i++) {
    const a = i * PI / 3;
    out.ball([0.1 * cos(a), i % 2 ? 0.19 : 0.07, 4.2 + 0.1 * sin(a)], 0.045, W(i % 2 ? C.navy : C.red, { seg: 6, rings: 4 }));
  }
}
/** boats of one trunk that lie on the beach there, for looking at */
export function beached(out) {
  out.in(-59.3, -0.02, 5.4, 1.15, (o) => (dugout(o), o.hardBox([0, 0.15, 0], [0.8, 0.4, 3.4], { s: 'wood' })));
}
/** a mortar with its pestle, a heap of gourds, sacks: the yard between the houses. In the space of the place */
export function yardthings(out) {
  out.in(-65, 0, 3.0, 0, (o) => {
    o.lathe([0, 0, 0], [[0.2, 0], [0.14, 0.18], [0.23, 0.55], [0.19, 0.55, C.pole2], [0, 0.35]], W(C.pole, { seg: 12, s: 'wood' })); // prettier-ignore
    o.rod([0.03, 0.4, 0], [0.24, 1.5, 0.1], 0.04, W(C.plank3, { seg: 7 }));
    for (const [a, b, k, c] of [[0.6, 0.2, 0.14, '#d9a05a'], [0.8, 0.42, 0.11, '#e8b86a'], [0.55, 0.5, 0.1, '#c98a4a']]) o.lathe([a, 0, b], [[k * 0.8, 0], [k, k * 0.8], [k * 0.6, k * 1.6], [k * 0.25, k * 2.1], [k * 0.2, k * 2.6]], W(c, { seg: 9 })); // prettier-ignore
  });
  (sack(out, -67.2, 0, -1.4, C.cream), sack(out, -66.75, 0, -1.2, '#f0dcb4', 0.9));
  (can(out, -64, 0, 7.9, 0.6), can(out, -63.7, 0, 8.2, 1.1, C.blue));
  steam(out, -65.6, 0.9, 8.9, 0.24, 0.9);
  pan(out, -65.6, 0.28, 8.9, 0.24, 0.26, '#4a4258', C.red);
  for (let i = 0; i < 3; i++) out.lathe([-65.6 + cos(i * 2.1) * 0.24, 0, 8.9 + sin(i * 2.1) * 0.24], [[0.12, 0], [0.13, 0.12], [0.07, 0.27]], W('#8d8290', { seg: 7 })); // prettier-ignore
  lit.flat(out, [[-65.72, 0.05], [-65.48, 0.05], [-65.6, 0.22]], 9.0, '#ff9a3e'); // prettier-ignore
  out.hard({ t: 'cyl', c: out.P(-65.6, 0.3, 8.9), r: 0.34, h: 0.3 }, { s: 'stone' });
}
export { HUE, max, counter };
