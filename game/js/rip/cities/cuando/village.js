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
import { table, stool } from '../kit/things.js';
import { C } from './look.js';
import { straw, post, sign, pan, basket, mat, fish } from './camp.js';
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
  // corners a hand has rounded
  for (const s of [-1, 1]) for (const z of [-0.07, -d + 0.07]) out.rod([s * (w / 2 - 0.07), 0, z], [s * (w / 2 - 0.07), H, z], 0.115, W(b, { seg: 10 })), out.rod([s * (w / 2 - 0.07), H, z], [s * (w / 2 - 0.07), h, z], 0.115, W(c, { seg: 10, r2: 0.105 })); // prettier-ignore
  // sides and back are pictures: one big thing on each
  for (const [x, z, a, L, f] of [[w / 2, -d / 2, PI / 2, d, o.side], [-w / 2, -d / 2, -PI / 2, d, o.side], [0, -d - 0.001, PI, w, o.back]]) out.in(x, 0, z, a, (q) => f?.(q, L, H)); // prettier-ignore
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
/** a row of points along the top of the dark part */
const points = (q, L, H, c, h = 0.3) => {
  const n = Math.round(L / 0.55);
  for (let i = 0; i < n; i++) flat(q, [[-L / 2 + ((i + 0.06) * L) / n, H], [-L / 2 + ((i + 0.94) * L) / n, H], [-L / 2 + ((i + 0.5) * L) / n, H + h]], 0.005, c); // prettier-ignore
};
/** a bream as long as the wall allows, its nose to the right */
const bream = (q, L, H) => {
  const k = L * 0.4,
    y = H + 0.76,
    at = (P) => P.map(([a, b]) => [a * k, y + b * k]);
  points(q, L, H, C.sun, 0.2);
  flat(q, at([[-0.62, 0], [-0.98, -0.3], [-0.88, 0], [-0.98, 0.3]]), 0.008, C.coral);
  flat(q, at([[-0.3, 0.24], [0.2, 0.3], [-0.05, 0.46], [-0.42, 0.42]]), 0.008, C.coral);
  flat(q, at([[-0.72, 0], [-0.6, -0.1], [-0.4, -0.2], [-0.2, -0.27], [0, -0.3], [0.2, -0.29], [0.4, -0.235], [0.56, -0.155], [0.68, -0.07], [0.73, 0], [0.68, 0.07], [0.56, 0.155], [0.4, 0.24], [0.2, 0.3], [0, 0.32], [-0.2, 0.29], [-0.4, 0.22], [-0.6, 0.1]]), 0.014, C.teal);
  for (const [a, h] of [[-0.42, 0.15], [-0.18, 0.22], [0.06, 0.24]]) flat(q, at([[a, -h], [a + 0.1, 0], [a, h], [a - 0.04, 0]]), 0.02, C.sun); // prettier-ignore
  flat(q, disc(0.46 * k, y + 0.07 * k, 0.065 * k), 0.02, C.cream), flat(q, disc(0.48 * k, y + 0.07 * k, 0.034 * k), 0.026, C.navy);
};
/** the sun goes down behind the dark part, and it is a record */
const sundown = (q, L, H) => {
  const R = 1.18,
    half = (r) => Array.from({ length: 17 }, (_, i) => [cos((i / 16) * PI) * r, H + sin((i / 16) * PI) * r]);
  points(q, L, H, C.teal, 0.22);
  for (let i = 0; i < 9; i++) {
    const a = ((i + 0.5) / 9) * PI, p = (t, r) => [cos(a + t) * r, H + sin(a + t) * r]; // prettier-ignore
    flat(q, [p(-0.1, R + 0.06), p(0, R + 0.32), p(0.1, R + 0.06)], 0.01, i % 2 ? C.sun : C.coral);
  }
  for (const [r, c] of [[1, C.red], [0.8, C.coral], [0.64, C.sun], [0.34, C.navy], [0.1, C.cream]]) flat(q, half(R * r), 0.014 + (1 - r) * 0.03, c); // prettier-ignore
};
/** three big diamonds, one inside the other */
const diamonds = (q, L, H) => {
  const m = Math.round(L / 1.2),
    u = L / m,
    y = H + 0.78;
  for (let i = 0; i < m; i++) for (const [k, c] of [[1, C.clay2], [0.68, C.cream], [0.36, C.red]]) { const x = -L / 2 + (i + 0.5) * u; flat(q, [[x, y - 0.62 * k], [x + u * 0.46 * k, y], [x, y + 0.62 * k], [x - u * 0.46 * k, y]], 0.006 + (1 - k) * 0.02, c); } // prettier-ignore
};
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
    { below: C.blue, band: C.sun, side: bream, back: sundown },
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
  // the veranda: two poles, a flat roof of reed one can see the light through
  const vz = 3.1;
  for (const x of [-2.5, 2.45]) post(out, x, vz, 2.28, { r: 0.075, c: C.pole });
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
  // a drum for water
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
  clay(out, w, 2.35, d, [[-0.5, 0, 0.45, 1.95], [1.05, 0.95, 1.75, 1.65]], { c: '#f0b884', below: C.clay2, band: C.cream, dado: 0.7, seed: 8, side: diamonds, back: diamonds }); // prettier-ignore
  straw(out, -w / 2, w / 2, -d, 0, 2.25, 3.9, {
    seed: 25,
    rows: 5,
    over: 0.5,
    ridge: 0.3,
    cols: [C.thatch2, C.straw2, C.thatch, C.thatch3],
  });
  // the door stands open: a dim room, a lamp on a cord, its light on the back wall and on a shelf
  out.span([-0.5, 0.0, -1.4], [0.45, 1.95, -1.36], W('#4a3050'));
  for (const s of [-1, 1])
    out.span([s > 0 ? 0.43 : -0.5, 0, -1.355], [s > 0 ? 0.45 : -0.48, 1.95, -0.24], W('#4d3550'));
  for (const [k, c] of [[0.44, '#5c3853'], [0.25, '#7d4a52']]) lit.flat(out, disc(0.02, 1.34, k, 14, k * 1.15), -1.355 + (0.44 - k) * 0.01, c); // prettier-ignore
  lit.flat(out, [[0.01, 1.44], [0.03, 1.44], [0.03, 1.95], [0.01, 1.95]], -1.348, '#2a1c38'), lit.flat(out, disc(0.02, 1.38, 0.065, 10, 0.08), -1.346, '#ffe6a0'); // prettier-ignore
  lit.flat(out, [[-0.46, 0.8], [0.41, 0.8], [0.41, 0.84], [-0.46, 0.84]], -1.346, '#7a4a44');
  for (const [x, w, h, c] of [[-0.32, 0.05, 0.15, '#d9784a'], [-0.17, 0.07, 0.1, '#3f8f8c'], [0.28, 0.06, 0.18, '#c9a04c']]) lit.flat(out, [[x - w, 0.84], [x + w, 0.84], [x + w * 0.6, 0.84 + h], [x - w * 0.6, 0.84 + h]], -1.344, c); // prettier-ignore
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
  // the wall is one row of big points between two lines; the door follows the round, a cloth hangs in half of it
  const on = (a, y, d) => [sin(a) * (R + d), y, cos(a) * (R + d)],
    strip = (a0, a1, y0, y1, d, c) => { const n = max(1, Math.round((a1 - a0) / 0.16)); for (let i = 0; i < n; i++) { const [a, b] = [a0 + ((a1 - a0) * i) / n, a0 + ((a1 - a0) * (i + 1)) / n]; out.poly([on(a, y0, d), on(b, y0, d), on(b, y1, d), on(a, y1, d)], W(c)); } }; // prettier-ignore
  for (let i = 0; i < 9; i++) {
    const u = (2 * PI - 0.9) / 9, a = 0.45 + i * u; // prettier-ignore
    for (const [k, c, d] of [[1, C.cream, 0.012], [0.6, i % 2 ? C.teal : C.red, 0.02]]) out.poly([on(a + u * (0.5 - 0.46 * k), 0.8, d - 0.03 * k), on(a + u * 0.5, 0.8, d + 0.03), on(a + u * 0.5, 0.8 + 0.72 * k, d + 0.03)], W(c)), out.poly([on(a + u * 0.5, 0.8, d + 0.03), on(a + u * (0.5 + 0.46 * k), 0.8, d - 0.03 * k), on(a + u * 0.5, 0.8 + 0.72 * k, d + 0.03)], W(c)); // prettier-ignore
  }
  strip(-0.31, 0.31, 0, 1.6, 0.012, '#3a2a48');
  strip(-0.31, 0.02, 0.14, 1.6, 0.03, C.coral);
  for (const y of [0.4, 0.85, 1.3]) strip(-0.31, 0.02, y, y + 0.12, 0.036, C.cream);
  for (const s of [-1, 1]) out.rod(on(s * 0.34, 0, 0), on(s * 0.34, 1.68, 0), 0.055, W(C.pole2, { seg: 7 }));
  strip(-0.42, 0.42, 1.58, 1.7, 0.05, C.pole2);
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
/** fish that dries on a rack of sticks */
export function racks(out) {
  for (const x of [-1.3, 0, 1.3])
    for (const s of [-1, 1]) out.rod([x + s * 0.18, 0, s * 0.25], [x, 0.98, 0], 0.028, W(x ? C.pole : C.pole2, { seg: 5 }));
  for (let i = 0; i < 6; i++) out.rod([-1.5, 0.96 + (i % 2) * 0.01, i * 0.12 - 0.3], [1.5, 0.96 + (i % 2) * 0.01, i * 0.12 - 0.3], 0.014, T(C.pole, { seg: 4 }));
  for (let i = 0; i < 9; i++) fish(out, -1.3 + i * 0.32, 0.985, (i % 2) * 0.06 - 0.02, 0.4 + (i % 3) * 0.12, 0.34, ['#c9a06a', '#b98a5a', '#d8b27a'][i % 3]);
  out.hardBox([0, 0.5, 0], [3.0, 1.0, 0.62], { s: 'wood' });
}
/** what Kapalu has carved: small boats in a row on a mat, animals of wood */
export function carver(out) {
  mat2(out, 0.1, 0.02, -0.75, 1.9, 1.0);
  const cols = [C.red, C.sun, C.teal, C.coral, C.mint];
  for (let i = 0; i < 5; i++) toyBoat(out, -0.6 + i * 0.35, 0.035, -0.7, 0.25 + i * 0.06, cols[i]);
  // animals of wood beside them
  for (let i = 0; i < 3; i++) out.in(-0.35 + i * 0.42, 0.035, -1.08, 0.4, (o) => { o.lathe([0, 0.06, 0], [[0, -0.09], [0.045, -0.06], [0.05, 0.05], [0, 0.09]], W([C.plank3, C.pole, '#8a7a90'][i], { seg: 8, tilt: [0, PI / 2, 0] })); for (const a of [-1, 1]) for (const b of [-1, 1]) o.rod([a * 0.025, 0, b * 0.05], [a * 0.025, 0.05, b * 0.045], 0.012, T(C.pole2, { seg: 4 })); }); // prettier-ignore
}
/** his bench: a board on two legs of trunk, on it the next boat, half out of the wood. He stands behind it, at -z */
export function bench(out) {
  for (const s of [-1, 1]) out.lathe([s * 0.5, 0, 0], [[0.17, 0], [0.13, 0.12], [0.12, 0.6], [0.16, 0.72]], W(C.bark, { seg: 9 }));
  beam(out, [-0.8, 0.71, -0.2], [0.8, 0.79, 0.2], C.plank);
  toyBoat(out, 0.42, 0.795, 0.02, 1.4, C.plank3, 1.9);
  out.hardBox([0, 0.4, 0], [1.6, 0.8, 0.4], { s: 'wood' });
  for (let i = 0; i < 12; i++) { const a = i * 2.4, q = 0.3 + (i % 4) * 0.12, x = cos(a) * q * 1.6, z = sin(a) * q; out.poly([[x, 0.03, z], [x + 0.07, 0.05, z + 0.02], [x + 0.03, 0.03, z + 0.07]], T(i % 2 ? '#efc68c' : '#dcae7a', { two: 1 })); } // prettier-ignore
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
/** a mortar with its pestle, a heap of gourds, a pot on its fire: the yard between the houses. In the space of the place */
export function yardthings(out) {
  out.in(-65, 0, 3.0, 0, (o) => {
    o.lathe([0, 0, 0], [[0.2, 0], [0.14, 0.18], [0.23, 0.55], [0.19, 0.55, C.pole2], [0, 0.35]], W(C.pole, { seg: 12, s: 'wood' })); // prettier-ignore
    o.rod([0.03, 0.4, 0], [0.24, 1.5, 0.1], 0.04, W(C.plank3, { seg: 7 }));
    for (const [a, b, k, c] of [[0.6, 0.2, 0.14, '#d9a05a'], [0.8, 0.42, 0.11, '#e8b86a'], [0.55, 0.5, 0.1, '#c98a4a']]) o.lathe([a, 0, b], [[k * 0.8, 0], [k, k * 0.8], [k * 0.6, k * 1.6], [k * 0.25, k * 2.1], [k * 0.2, k * 2.6]], W(c, { seg: 9 })); // prettier-ignore
  });
  steam(out, -65.6, 0.9, 8.9, 0.24, 0.9);
  pan(out, -65.6, 0.28, 8.9, 0.24, 0.26, '#4a4258', C.red);
  for (let i = 0; i < 3; i++) out.lathe([-65.6 + cos(i * 2.1) * 0.24, 0, 8.9 + sin(i * 2.1) * 0.24], [[0.12, 0], [0.13, 0.12], [0.07, 0.27]], W('#8d8290', { seg: 7 })); // prettier-ignore
  lit.flat(out, [[-65.72, 0.05], [-65.48, 0.05], [-65.6, 0.22]], 9.0, '#ff9a3e'); // prettier-ignore
  out.hard({ t: 'cyl', c: out.P(-65.6, 0.3, 8.9), r: 0.34, h: 0.3 }, { s: 'stone' });
}
export { HUE, max, counter };
