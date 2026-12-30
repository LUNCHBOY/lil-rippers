// Everything of the water: Inonge's yard under the old tree, the landing stage, the boats of planks and of one trunk, what fishing needs.
import { HUE, tone, dice, beam, flat, pool, lantern, holdOn } from '../kit/draw.js';
import { stool, bulbs } from '../kit/things.js';
import { C } from './look.js';
import { JETTY } from './plan.js';
import { quilt } from './quilt.js';
import { landAt, WATER } from './ground.js';
import { sign, post, basket, stormLamp, fish } from './camp.js';
const { sin, cos, PI, max, min, abs } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  T = (c, o) => ({ m: 'thin', c, s: null, ...o });
/**
 * A boat of planks, 4.6 long, its bow to +z, its floor at y 0.02 over the water: the space of a boat that swims. c outside, c2 the upper strake, c3 the
 * rim. Long and narrow, both ends pointed and lifted: the kind that is built on this river and pushed with a pole or a paddle.
 */
export const BOAT = { L: 4.6, B: 1.12 };
export function hull(out, o = {}) {
  const c = o.c || C.teal,
    c2 = o.c2 || C.cream,
    c3 = o.c3 || C.plank2,
    n = 14,
    L = o.L || BOAT.L,
    B = o.B || BOAT.B,
    // half width and height of the rim along the boat, t -1 the stern to 1 the bow
    wide = (t) => (B / 2) * (1 - abs(t) ** 2.6) ** 0.72 + (t < 0 ? 0.05 : 0.012),
    rim = (t) => 0.27 + 0.3 * abs(t) ** 3 + (t > 0 ? 0.1 * t ** 6 : 0),
    keel = (t) => -0.15 + 0.3 * abs(t) ** 4,
    at = (t, k, s, inn = 0) => {
      // k 0 the bottom, 1 the rim
      const w = max(0, wide(t) - inn),
        u = k < 0.35 ? (k / 0.35) * 0.72 : 0.72 + ((k - 0.35) / 0.65) * 0.28;
      return [s * w * u, keel(t) + (rim(t) - keel(t)) * k ** 1.25 + (inn && k < 0.1 ? 0.05 : 0), (t * L) / 2 - (inn && abs(t) > 0.98 ? t * 0.05 : 0)];
    },
    rows = [[0, 0.2, '#5b4450'], [0.2, 0.42, tone(c, -0.18)], [0.42, 0.72, c], [0.72, 1, c2]]; // prettier-ignore
  for (let i = 0; i < n; i++) {
    const a = -1 + (2 * i) / n,
      b = -1 + (2 * (i + 1)) / n;
    for (const s of [-1, 1]) {
      for (const [k0, k1, k] of rows) {
        const Q = [at(a, k0, s), at(b, k0, s), at(b, k1, s), at(a, k1, s)];
        out.poly(s > 0 ? [Q[1], Q[0], Q[3], Q[2]] : Q, W(s > 0 ? k : tone(k, 0.04)));
      }
      // inside: warm wood, darker down there
      for (const [k0, k1, k] of [[0, 0.45, C.pole], [0.45, 1, C.plank]]) { const Q = [at(a, k0, s, 0.045), at(b, k0, s, 0.045), at(b, k1, s, 0.045), at(a, k1, s, 0.045)]; out.poly(s > 0 ? Q : [Q[1], Q[0], Q[3], Q[2]], W(k)); } // prettier-ignore
      // the rim
      const p = at(a, 1, s), q = at(b, 1, s), g = at(a, 1, s, 0.07), h = at(b, 1, s, 0.07), u = 0.035; // prettier-ignore
      const R = [[p[0], p[1] + u, p[2]], [q[0], q[1] + u, q[2]], [h[0], h[1] + u, h[2]], [g[0], g[1] + u, g[2]]]; // prettier-ignore
      out.poly(s > 0 ? [...R].reverse() : R, W(tone(c3, 0.12)));
      const F = [[p[0] + s * 0.02, p[1] - 0.03, p[2]], [q[0] + s * 0.02, q[1] - 0.03, q[2]], [q[0] + s * 0.02, q[1] + u, q[2]], [p[0] + s * 0.02, p[1] + u, p[2]]]; // prettier-ignore
      out.poly(s > 0 ? [F[1], F[0], F[3], F[2]] : F, W(c3, { two: 1 }));
    }
    // ribs
    if (i % 2 && i > 1 && i < n - 2)
      for (const s of [-1, 1]) out.rod(at(a, 0.12, s, 0.06), at(a, 0.96, s, 0.055), 0.018, W(C.pole2, { seg: 4 }));
  }
  // floor boards and three benches; the benches are where one sits
  for (let j = -2; j <= 2; j++)
    out.box([j * 0.115, 0.0, 0], [0.105, 0.025, L * 0.62 - abs(j) * 0.3], W(j % 2 ? C.plank2 : C.plank));
  for (const z of o.seats || [-1.05, 0.15, 1.2]) {
    const t = z / (L / 2);
    out.box([0, 0.265, z], [wide(t) * 1.92, 0.035, 0.24], W(C.plank3));
    out.box([0, 0.24, z + 0.1], [wide(t) * 1.8, 0.05, 0.03], W(C.pole));
  }
  // a painted eye? no: a sun on each side of the bow, as she paints them all
  for (const s of [-1, 1]) {
    const e = at(0.7, 0.55, s);
    out.ball([e[0] - s * 0.045, e[1] + 0.02, e[2]], 0.095, W(o.dot || C.sun, { seg: 10, rings: 6 }));
  }
  out.lathe([0, rim(-0.9) + 0.03, -L / 2 + 0.24], [[0.03, 0], [0.035, 0.1], [0.045, 0.12], [0.02, 0.15]], W(C.pole2, { seg: 7 })); // prettier-ignore
  if (o.name) for (const s of [-1, 1]) { const t = -0.36, e = at(t, 0.86, s), f = at(t + 0.32, 0.86, s), a = Math.atan2(f[2] - e[2], f[0] - e[0]); out.in((e[0] + f[0]) / 2 + s * 0.012, (e[1] + f[1]) / 2, (e[2] + f[2]) / 2, s > 0 ? PI / 2 - 0.02 : -PI / 2 + 0.02, (q) => (a, sign(q, o.name, 0, 0, 0, 0.74))); } // prettier-ignore
}
/** a boat of one trunk, 3.9 long: dark, narrow, older than whoever paddles it */
export function dugout(out, o = {}) {
  hull(out, {
    L: 4.0,
    B: 0.86,
    c: '#6f4f4a',
    c2: '#7f5c50',
    c3: '#5a4048',
    dot: '#8f6a58',
    seats: [-0.95, 0.75],
    ...o,
  });
}
/** the paddle that lies in a boat, its blade at the far end */
export const paddle = (out, a, b, c = C.plank3, k = 1) => {
  const d = b.map((v, i) => v - a[i]),
    l = Math.hypot(...d),
    u = d.map((v) => v / l),
    p = (t) => a.map((v, i) => v + u[i] * t);
  out.rod(a, p(l - 0.42 * k), 0.018 * k, W(c, { seg: 6 }));
  const s = Math.abs(u[1]) > 0.8 ? [1, 0, 0] : [u[2], 0, -u[0]],
    q = (t, w) => p(t).map((v, i) => v + s[i] * w);
  out.poly([q(l - 0.46 * k, 0.018), q(l - 0.3 * k, 0.085 * k), q(l - 0.06 * k, 0.07 * k), q(l, 0), q(l - 0.06 * k, -0.07 * k), q(l - 0.3 * k, -0.085 * k), q(l - 0.46 * k, -0.018)], W(c, { two: 1 })); // prettier-ignore
  out.poly([q(l - 0.2 * k, 0.08 * k), q(l - 0.06 * k, 0.07 * k), q(l, 0), q(l - 0.06 * k, -0.07 * k), q(l - 0.2 * k, -0.08 * k)].map((v) => [v[0], v[1] + 0.004, v[2]]), T(C.coral, { two: 1 })); // prettier-ignore
};
/** what Inonge builds on: two trestles, on them a boat that has ribs and half its planks. Front looks to the bowl */
export function yard(out) {
  const y = 0.72;
  for (const x of [-1.35, 1.35]) {
    for (const s of [-1, 1])
      for (const k of [-1, 1])
        out.rod([x + k * 0.12, 0, -0.75 + s * 0.52], [x, y - 0.06, -0.75 + s * 0.3], 0.04, W(C.pole2, { seg: 6 }));
    beam(out, [x - 0.06, y - 0.1, -1.35], [x + 0.06, y, -0.15], C.plank2);
  }
  out.in(0, y + 0.16, -0.75, PI / 2, (o) => {
    // the new one: planks still bare, one strake painted as a try
    hull(o, { c: C.plank3, c2: C.sun, c3: C.plank2, dot: C.plank3, seats: [0.2] });
  });
  out.hardBox([0, 0.62, -0.75], [4.3, 1.24, 0.95], { s: 'wood' });
  // clamps along its rim
  for (const x of [-1.0, 0.1, 1.2])
    for (const s of [-1, 1]) out.box([x, 1.18, -0.75 + s * 0.52], [0.07, 0.2, 0.09], W(C.red));
  // planks that dry against a rack, shavings below
  out.in(-3.0, 0, -0.9, 0.25, (o) => {
    for (const a of [-0.9, 0.9]) post(o, a, 0, 1.55, { r: 0.05, c: C.pole2 });
    o.rod([-1.05, 1.42, 0], [1.05, 1.42, 0], 0.045, W(C.pole, { seg: 6 }));
    for (let i = 0; i < 8; i++) o.box([-0.82 + i * 0.235, 1.15, 0.24], [0.2, 2.3 + (i % 3) * 0.12, 0.035], W([C.plank3, C.plank, '#dcae7a', C.plank2][i % 4], { pitch: -0.17 })); // prettier-ignore
    o.hardBox([0, 1.1, 0.2], [2.1, 2.2, 0.55], { s: 'wood' });
  });
  // the bench with the tools
  out.in(3.15, 0, -0.55, -0.5, (o) => {
    beam(o, [-0.75, 0.78, -0.32], [0.75, 0.85, 0.32], C.plank2, { s: 'wood' });
    for (const a of [-0.65, 0.65])
      for (const b of [-0.24, 0.24]) beam(o, [a - 0.05, 0, b - 0.05], [a + 0.05, 0.78, b + 0.05], C.pole2);
    o.hardBox([0, 0.42, 0], [1.5, 0.84, 0.64], { s: 'wood' });
    // a plane, a mallet, a saw, a pot of paint for each colour
    (o.box([-0.45, 0.9, 0.05], [0.3, 0.07, 0.08], W(C.plank3)),
      o.rod([-0.52, 0.93, 0.05], [-0.56, 1.01, 0.05], 0.02, W(C.red, { seg: 6 })));
    (o.rod([-0.1, 0.87, -0.12], [0.18, 0.87, 0.06], 0.017, W(C.pole, { seg: 6 })),
      o.box([0.2, 0.9, 0.075], [0.09, 0.1, 0.15], W('#a97a58', { yaw: 0.57 })));
    for (const [i, k] of [C.red, C.teal, C.sun].entries()) o.lathe([0.42 + (i % 2) * 0.17, 0.85, -0.18 + i * 0.16], [[0.07, 0], [0.075, 0.13], [0.066, 0.13, k], [0, 0.12]], W('#c9ced8', { seg: 10 })), o.box([0.42 + (i % 2) * 0.17, 0.92, -0.103 + i * 0.16], [0.07, 0.07, 0.01], T(k)); // prettier-ignore
  });
  const r = dice(6);
  for (let i = 0; i < 34; i++) {
    const x = r.in(-2.4, 2.8),
      z = r.in(-1.6, 0.7),
      a = r() * 6;
    out.poly([[x, 0.02, z], [x + cos(a) * 0.09, 0.045, z + sin(a) * 0.09], [x + cos(a + 0.5) * 0.1, 0.02, z + sin(a + 0.5) * 0.1]], T(i % 3 ? '#efc68c' : '#dcae7a', { two: 1 })); // prettier-ignore
  }
  // logs that wait, a saw in one of them
  for (const [y0, z, k] of [
    [0.2, -2.35, 1],
    [0.2, -2.78, 1],
    [0.54, -2.56, 0.9],
  ]) {
    // prettier-ignore
    out.rod([-1.4 * k, y0, z], [1.5 * k, y0, z], 0.2, W(y0 > 0.3 ? C.bark3 : C.bark, { seg: 9 }));
    for (const s of [-1, 1]) out.lathe([(s > 0 ? 1.5 : -1.4) * k + s * 0.004, y0, z], [[0, 0], [0.19, 0.001]], W(C.plank3, { seg: 9, tilt: [0, 0, (-s * PI) / 2], two: 1 })); // prettier-ignore
  }
  out.hardBox([0.05, 0.36, -2.56], [2.9, 0.74, 0.86], { s: 'wood' });
  stool(out, 0.75, 0.35, C.sun, 0.4);
  sign(out, 'yard', -3.0, 1.88, -0.62, 1.5, { board: C.navy, t: 0.04, roll: 0.03 });
}
/** an old boat upside down in the grass, ready to be mended. In the space of the place */
export function old(out) {
  out.in(7.6, 0, -11.6, 0.5, (o) => {
    // round over the keel, in bands from rim to rim: cream, a thin blue line, coral, and a patch where a hippo was in the way
    const w = (t) => 0.54 * (1 - min(1, abs(t)) ** 2.6) ** 0.72 + 0.01,
      h = (t) => 0.6 - 0.34 * abs(t) ** 3,
      f = (u, v) => {
        const t = -1 + 2 * u,
          a = PI * v;
        return [cos(a) * w(t), 0.1 + 0.02 * abs(t) + (h(t) - 0.1) * sin(a) ** 0.8, t * 2.2];
      };
    quilt(o, f, 20, 14, (i, j) => { const k = min(j, 13 - j); return k < 3 ? C.cream : k < 4 ? C.navy : i > 12 && i < 16 && j < 7 ? C.sun : k > 5 ? tone(C.coral, -0.16) : C.coral; }, { back: 0.5 }); // prettier-ignore
    for (let i = 0; i < 8; i++) o.rod([0, h(-0.8 + i * 0.2), -1.76 + i * 0.44], [0, h(-0.6 + i * 0.2), -1.32 + i * 0.44], 0.026, W(C.plank2, { seg: 6 }));
    for (const q of [-1.2, 1.2]) o.rod([-0.6, 0.06, q], [0.6, 0.06, q], 0.06, W(C.bark, { seg: 7 }));
    o.hardBox([0, 0.3, 0], [0.98, 0.6, 3.7], { s: 'wood' });
  });
}
/** the landing stage: poles, boards of every length, a rope, a lamp at its end, a net that hangs to dry. In the space of the place */
export function jetty(out) {
  const { x0, x1, z, w, y } = JETTY,
    r = dice(14),
    n = Math.round((x0 - x1 + 0.8) / 0.235);
  for (let i = 0; i < n; i++) {
    const x = x0 + 0.8 - (i + 0.5) * 0.235,
      a = r.in(-0.05, 0.09);
    out.box(
      [x, y - 0.025, z + r.in(-0.03, 0.03)],
      [0.215, 0.05, w + a],
      W(r.of([C.plank, C.plank3, C.plank2, '#c49a7a'])),
    );
  }
  for (const s of [-1, 1])
    out.box([(x0 + 0.8 + x1) / 2, y - 0.11, z + s * (w / 2 - 0.2)], [x0 - x1 + 0.8, 0.12, 0.1], W(C.pole2));
  out.hardBox([(x0 + 0.8 + x1) / 2, y - 0.08, z], [x0 - x1 + 0.8, 0.16, w], { s: 'deck' });
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {
    const x = x0 - 0.3 - i * 1.68, up = i === 4 ? 1.25 : i === 2 && s < 0 ? 1.0 : i ? 0.42 : 0.95; // prettier-ignore
    out.rod([x, landAt(x, z) - 0.2, z + s * (w / 2 + 0.05)], [x + 0.02, y + up, z + s * (w / 2 + 0.05)], 0.075, W(i % 2 ? C.pole : C.pole2, { seg: 8, s: 'wood' }));
    out.lathe([x + 0.02, y + up - 0.09, z + s * (w / 2 + 0.05)], [[0.088, 0], [0.09, 0.09], [0, 0.1]], W(C.cream, { seg: 8 })); // prettier-ignore
    if (i > 0 && i < 4) out.lathe([x + 0.01, y + 0.1, z + s * (w / 2 + 0.05)], [[0.1, 0], [0.11, 0.05], [0.1, 0.1]], W(C.straw2, { seg: 8 })); // prettier-ignore
  } // prettier-ignore
  // steps of the bank, two flat boards
  out.box([x0 + 1.05, 0.02, z], [0.5, 0.06, w * 0.9], W(C.plank2, { s: 'deck' }));
  stormLamp(out, x1 + 0.6, y + 1.3, z - w / 2 - 0.05, C.red, 1.2);
  stormLamp(out, x1 + 0.6, y + 1.3, z + w / 2 + 0.05, C.red, 1.2);
  // what stands on it: a basket of bream, a coil of rope
  basket(out, -4.4, y, z - 0.72, 0.21, 0.24, C.thatch3);
  for (let i = 0; i < 3; i++)
    fish(out, -4.4 + i * 0.03, y + 0.25 + i * 0.012, z - 0.72, i * 1.1, 0.34, i % 2 ? '#c0b28e' : '#9fb0a8');
  for (let i = 0; i < 4; i++) out.tube(Array.from({ length: 11 }, (_, j) => { const a = (j / 10) * 2 * PI; return [-2.6 + cos(a) * (0.2 - i * 0.02), y + 0.02 + i * 0.035, z + 0.72 + sin(a) * (0.2 - i * 0.02)]; }), 0.02, W(i % 2 ? C.straw : C.straw2)); // prettier-ignore
}
/** the board at the head of the landing: low, so that one looks over it at the river. Piece of its own: front to the land */
export function board(out, name, c) {
  for (const s of [-1, 1]) {
    post(out, s * 0.6, 0, 1.0, { r: 0.06, c: C.pole2 });
    out.lathe([s * 0.6, 1.0, 0], [[0.075, 0], [0.075, 0.07], [0, 0.09]], W(C.cream, { seg: 8 }));
  }
  sign(out, name, 0, 0.6, 0.05, 1.45, { board: c, t: 0.05, edge: 0.05 });
  // its back has the river on it
  out.in(0, 0, 0.046, PI, (o) => {
    for (const [y, k] of [[0.3, C.cream], [0.52, C.sun], [0.74, C.cream]]) for (let i = 0; i < 6; i++) { const x = -0.72 + i * 0.24; flat(o, [[x, y], [x + 0.12, y + 0.09], [x + 0.12, y + 0.16], [x, y + 0.07]], 0, k), flat(o, [[x + 0.12, y + 0.09], [x + 0.24, y], [x + 0.24, y + 0.07], [x + 0.12, y + 0.16]], 0, k); } // prettier-ignore
  });
  out.hardBox([0, 0.5, 0.03], [1.55, 1.05, 0.16], { s: 'wood' });
}
/** nets over three poles, floats of bark on them, a heap below */
export function nets(out) {
  const r = dice(9);
  for (const x of [-1.6, 0, 1.6]) post(out, x, 0, 1.75, { r: 0.05, c: x ? C.pole : C.pole2 });
  out.rod([-1.75, 1.68, 0], [1.75, 1.68, 0], 0.035, W(C.pole2, { seg: 6 }));
  // the net as a lattice of threads with a hem
  for (const [s, c] of [
    [1, '#4f8f8a'],
    [-1, '#c98a4a'],
  ]) {
    // prettier-ignore
    const a = s > 0 ? -1.5 : 0.15, b = s > 0 ? 0.1 : 1.5, P = (u, v) => [a + (b - a) * u, 1.7 - v * (1.35 + 0.18 * sin(u * 9)), 0.06 + 0.34 * v * v]; // prettier-ignore
    for (let i = 0; i <= 9; i++) for (let j = 0; j < 7; j++) if ((i + j) % 2 === 0) for (const d of [-1, 1]) if (i + d >= 0 && i + d <= 9) out.rod(P(i / 9, j / 7), P((i + d) / 9, (j + 1) / 7), 0.0065, T(c, { seg: 3, open: 1 })); // prettier-ignore
    for (let i = 0; i < 7; i++)
      out.ball(P((i + 0.5) / 7, 1), 0.045, W(i % 2 ? C.cream : C.coral, { seg: 7, rings: 5 }));
  }
  out.lathe([1.1, 0, 0.75], [[0.42, 0], [0.4, 0.12], [0.2, 0.26], [0.04, 0.29]], W('#4f8f8a', { seg: 10 })); // prettier-ignore
  for (let i = 0; i < 9; i++)
    out.ball(
      [1.1 + cos(i * 2.4) * 0.3, 0.12 + r() * 0.12, 0.75 + sin(i * 2.4) * 0.3],
      0.045,
      W(i % 2 ? C.cream : C.coral, { seg: 6, rings: 4 }),
    );
  out.hard({ t: 'cyl', c: out.P(1.1, 0.13, 0.75), r: 0.4, h: 0.13 }, { s: 'cloth' });
}
export { HUE, flat, pool, lantern, holdOn, bulbs, WATER, min };
