// The rocks people live in: grown together, leaning, one side washed out, doors and windows wherever somebody needed them. Pure, runs in node.
// 0, 0, 0 of each is the middle of its foot, at the height 0 of the whole place.
import { C } from './look.js';
import { tower, hat, awake, asleep, empty, door, HUE, tone, flat, rect, beam, dado } from './rock.js';
import { inside, shelf, lit } from '../kit/draw.js';
import { railing } from '../kit/build.js';
import { Y, T2, UP } from './plan.js';
const { PI, sin, cos, max, min, round, hypot } = Math,
  R = PI / 180;
/** a part of a ring, solid, its upper side at y: a ledge cut out of the rock. a0, a1 degrees */
export function ledge(out, r0, r1, a0, a1, y, t = 0.35, o = {}) {
  const n = max(1, round((a1 - a0) / 15)),
    p = (a, r, v) => [sin(a) * r, v, cos(a) * r];
  for (let i = 0; i < n; i++) {
    const a = (a0 + ((a1 - a0) * i) / n) * R,
      b = (a0 + ((a1 - a0) * (i + 1)) / n) * R,
      e = o.even ? 0 : 0.09 * sin(i * 2.1),
      f = o.even ? 0 : 0.09 * sin((i + 1) * 2.1),
      T = [p(a, r0, y), p(a, r1 + e, y), p(b, r1 + f, y), p(b, r0, y)],
      k = 2.6 + (o.even ? 0 : 1.1 * sin(i * 1.7) + 0.6);
    out.poly(T, { m: 'ground', c: o.c || C.floor, s: null });
    out.poly([p(a, r1 + e, y - t), p(b, r1 + f, y - t), p(b, r1 + f, y), p(a, r1 + e, y)], { m: 'wall', c: C.layers[1], s: null }); // prettier-ignore
    out.poly([p(a, r0, y - t * k), p(b, r0, y - t * k), p(b, r1 + f, y - t), p(a, r1 + e, y - t)], { m: 'wall', c: C.layers[2], s: null }); // prettier-ignore
    const v = [...T, p(a, r0, y - t * 2.6), p(a, r1, y - t), p(b, r1, y - t), p(b, r0, y - t * 2.6)];
    out.skin(v, [0, 1, 2, 0, 2, 3, 5, 6, 2, 5, 2, 1, 4, 7, 6, 4, 6, 5, 4, 5, 1, 4, 1, 0, 7, 3, 2, 7, 2, 6], { s: 'rock' }); // prettier-ignore
  }
  for (const [i, a] of [a0, a1].entries()) {
    const q = [p(a * R, r0, y - t * 2.6), p(a * R, r1, y - t), p(a * R, r1, y), p(a * R, r0, y)];
    out.poly(i ? q.reverse() : q, { m: 'wall', c: C.layers[1], s: null, two: 1 });
  }
}
/** a window with a lamp behind it, one without, a hole of long ago, a row of holes for pigeons with a white frame painted round them */
const win = (a, y, o = {}) => ({ a, y, w: 0.62, h: 0.95, depth: 0.32, fill: awake({ c: C.wood }), ...o }),
  hollow = (a, y, w = 0.32, h = 0.4, o = {}) => ({ a, y, w, h, depth: 0.22, rise: Math.min(w, h) * 0.5, fill: empty, ...o }), // prettier-ignore
  loft = (a, y, n, m = 1, k = 9) => Array.from({ length: n * m }, (_, i) => ({ a: a + ((i % n) - (n - 1) / 2) * k, y: y + ((i / n) | 0) * 0.46, w: 0.19, h: 0.26, depth: 0.16, paint: C.lime, t: 0.07, fill: empty })); // prettier-ignore
/** a niche at hand height, limed white inside: a jar and a small lamp stand in it */
const niche = (a, y, c = C.sea) => ({ a, y, w: 0.46, h: 0.56, depth: 0.26, rise: 0.24, paint: C.lime, t: 0.08, inner: C.layers[2],
  fill: (q, W, H) => {
    flat(q, rect(-W / 2 - 0.1, -0.1, W / 2 + 0.1, H + 0.1), 0.004, '#a8667a', { m: 'thin' });
    q.lathe([-0.09, 0, 0.12], [[0.05, 0], [0.085, 0.09], [0.075, 0.17], [0.035, 0.22], [0.05, 0.25]], { m: 'thin', c, s: null, seg: 8 });
    q.lathe([0.12, 0, 0.13], [[0.04, 0], [0.05, 0.04], [0.03, 0.05], [0, 0.05]], { m: 'thin', c: C.saffron, s: null, seg: 7 });
    q.ball([0.12, 0.09, 0.13], 0.028, { m: 'glow', c: '#ffe08a', s: null, seg: 6, rings: 5 });
  } }); // prettier-ignore
/** a room that lost its front wall long ago: one looks in, shelves and small niches still cut in its back */
const open = (a, y, w, h, o = {}) => ({ a, y, w, h, depth: 0.12, rise: h * 0.42, inner: C.layers[2], ...o,
  fill: (q, W, H) => {
    inside(q, -W / 2 - 0.4, W / 2 + 0.4, H + 0.25, o.d || 1.3, '#dfa58c', { floor: '#e8bfa4' });
    for (const x of [-1, 0, 1]) lit.flat(q, [[-0.16, 0], [0.16, 0], [0.16, 0.24], [0.09, 0.38], [-0.09, 0.38], [-0.16, 0.24]].map(([u, v]) => [u + x * W * 0.27, v + H * 0.36]), -(o.d || 1.3) + 0.03, '#a8667a'); // prettier-ignore
    if (o.shelf) shelf(q, -W * 0.4, W * 0.4, H * 0.3, -(o.d || 1.3) + 0.03, 0.2, '#c98c78');
  } }); // prettier-ignore
/** what rain makes of a rock: a tent, a finger, a loaf, a tooth. [part of the height, part of the width] */
const KIND = {
  tent: [[0.3, 0.84], [0.55, 0.66], [0.78, 0.38], [0.93, 0.16], [1, 0.03]],
  finger: [[0.28, 0.86], [0.5, 0.8], [0.7, 0.66], [0.86, 0.5], [0.95, 0.34], [1, 0.05]],
  loaf: [[0.36, 0.98], [0.62, 0.86], [0.82, 0.6], [0.95, 0.28], [1, 0.03]],
  tooth: [[0.25, 0.82], [0.5, 0.7], [0.72, 0.58], [0.87, 0.4], [0.97, 0.2], [1, 0.03]],
  neck: [[0.3, 0.9], [0.55, 0.78], [0.76, 0.56], [0.9, 0.4], [1, 0.36]],
}; // prettier-ignore
/** one rock. r: its size, y0 its foot, h: how high it ends. o: kind, cap: a hat of harder stone, and all of tower() */
export function rock(out, r, y0, h, o = {}) {
  const T = tower(out, {
    prof: [[y0, r * 1.26], [y0 + 1.1, r * 1.04], ...KIND[o.kind || 'tent'].map(([t, k]) => [y0 + (h - y0) * t, r * k])],
    folds: 7, fold: 0.15, twist: 10, seed: 1, flat: [Y.c], ...o,
  }); // prettier-ignore
  if (o.cap) hat(out, T.top[0], h - 0.3, T.top[1], r * 0.4 * o.cap, r * 0.52 * o.cap, { seed: o.seed, hard: o.hard, lean: [r * 0.12, r * 0.05], yaw: o.seed }); // prettier-ignore
  return T;
}
/** several of them grown together. parts: [[x, z, r, y0, h, o], ..] */
export const group = (parts) => (out) => parts.forEach(([x, z, ...a]) => out.in(x, 0, z, 0, (q) => rock(q, ...a)));
/** the tall one with the blue door: seen from everywhere. It has a brother and a sister. A ledge runs round it at the height of the roofs */
export function tall(out) {
  const T = tower(out, {
    prof: [[1.4, 4.3], [2.4, 3.75], [4.6, 3.35], [Y.r, 2.95], [9.2, 2.5], [10.8, 1.9], [12.2, 1.55], [12.9, 1.4], [13.0, 1.32]],
    folds: [-150, -105, -62, -20, 22, 58, 101, 146], cuts: [Y.b, Y.b + 0.62], fold: 0.15, twist: 16, lean: [1.1, -0.7], seed: 3, flat: [Y.b, Y.r, 13], hardSeg: 16, lump: 0.07, from: -62, to: 298,
    wash: [[30, 0.2, 10.6, 1.9], [130, 0.16, 5.6, 1.6]],
    holes: [
      { a: 74, y: Y.b, w: 1.1, h: 2.1, depth: 0.45, paint: C.lime, fill: door(C.blue) },
      win(40, 3.2, { paint: C.lime }), win(108, 3.5, { paint: C.lime, w: 0.5, h: 0.75 }),
      win(58, 5.3), hollow(94, 5.9, 0.42, 0.36), hollow(36, 5.7), hollow(118, 5.0, 0.26, 0.5),
      { a: 80, y: Y.r, w: 0.95, h: 1.95, depth: 0.4, paint: C.lime, fill: door(C.madder) },
      win(40, 8.4, { w: 0.5, h: 0.75 }), hollow(112, 8.0, 0.5, 0.42), hollow(57, 10.1, 0.3, 0.46), hollow(140, 10.4),
      win(36, 10.3, { w: 0.44, h: 0.62, paint: C.lime, t: 0.1 }), hollow(22, 11.6, 0.24, 0.3),
      niche(54, 3.0), niche(97, 3.0, C.saffron), ...loft(140, 4.4, 3, 2, 7),
    ],
  }); // prettier-ignore
  out.in(-1.9, 0, -3.7, 0, (q) => rock(q, 2.7, 0.6, 10.6, { from: -40, to: 225, kind: 'tooth', seed: 8, lean: [-0.4, -0.9], tilt: [0.5, 40], flat: [Y.b], folds: 6, wash: [[80, 0.25, 6.4, 1.6]], holes: [win(66, 3.4, { w: 0.5, h: 0.75 }), hollow(92, 5.4, 0.5, 0.6), hollow(58, 6.6), hollow(84, 7.8, 0.26, 0.32), ...loft(112, 4.2, 3, 2), niche(90, 3.05, C.madder)] })); // prettier-ignore
  out.in(-2.2, 0, 3.3, 0, (q) => rock(q, 2.3, 1.2, 9.2, { from: -62, to: 200, kind: 'tent', seed: 5, lean: [-0.8, 0.5], tilt: [0.4, 120], flat: [Y.b], folds: 6, holes: [win(70, 3.0, { w: 0.5, h: 0.75, paint: C.lime }), hollow(98, 5.1), hollow(60, 6.2, 0.3, 0.5), niche(104, 3.0)] })); // prettier-ignore
  // the same red foot as the wall at the breakfast, left and right of the door
  const red = (deg, y, d) => { const p = T.S(...T.put(deg, y), 1), l = hypot(p[0], p[2]) || 1; return [p[0] * (1 + d / l), y, p[2] * (1 + d / l)]; }; // prettier-ignore
  for (const [a, b] of [[6, 62], [86, 170]]) dado(out, red, a, b, Y.b, 0.62, 5.6);
  ledge(out, 2.4, 3.95, -8, 128, Y.r + 0.075);
  // somebody cut steps, higher and higher: one sees them when one stands on the ledge and looks up
  const ring = (y) => Array.from({ length: 16 }, (_, i) => T.S((i * PI) / 8, y, 1)),
    mid = (y) => ring(y).reduce(([a, b], p) => [a + p[0] / 16, b + p[2] / 16], [0, 0]);
  UP.forEach(([a0, a1, y], i) => {
    const [x, z] = mid(y),
      r = T.r(y);
    out.in(x, 0, z, 0, (q) =>
      ledge(q, r * 0.8, r * 1.1 + 0.62, a0, a1, y, 0.2, { c: i % 2 ? C.step : C.lime, even: 1 }),
    );
  });
  // and the top, worn flat by whoever sat here
  const [x, z] = mid(13);
  out.poly(ring(13), { m: 'ground', c: C.floor, s: null });
  out.hard({ t: 'cyl', c: out.P(x, 12.5, z), r: 1.34, h: 0.5 }, { s: 'rock' });
}
/** a rock with its point cut off long ago: a round roof to sit on, steps round its side, boards that stick out to the north */
export function roofed(out) {
  const y = Y.r;
  tower(out, {
    prof: [[3.6, 3.15], [4.6, 2.75], [6.2, 2.5], [y - 0.15, 2.42], [y, 2.3]], folds: 7, fold: 0.1, seed: 5, flat: [Y.c, y], hard: 0, lump: 0, bow: 0, weather: 1.7,
    holes: [{ a: 20, y: Y.c, w: 1.0, h: 1.95, depth: 0.4, paint: C.lime, fill: door(C.green) }, win(-22, 5.0, { paint: C.lime }), hollow(-52, 5.9), hollow(2, 6.7, 0.3, 0.26), hollow(-36, 4.6, 0.24, 0.3), niche(-4, 5.1, C.madder), ...loft(172, 5.6, 3, 2, 7), niche(196, 5.15), win(222, 5.1)],
  }); // prettier-ignore
  out.poly(Array.from({ length: 20 }, (_, i) => [cos(i * PI * 0.1) * T2.r, y, -sin(i * PI * 0.1) * T2.r]), { m: 'ground', c: C.floor, s: null }); // prettier-ignore
  out.hard({ t: 'cyl', c: out.P(0, (y + 3) / 2, 0), r: 2.45, h: (y - 3) / 2 }, { s: 'rock' });
  // its foot is wider
  for (let i = -1; i < 7; i++) { const a = (i * PI) / 6, b = a + PI / 6, p = (a, r, v) => [sin(a) * r, v, cos(a) * r]; out.skin([p(a, 2.85, Y.c - 0.1), p(b, 2.85, Y.c - 0.1), p(b, 2.4, 6.4), p(a, 2.4, 6.4)], [0, 1, 2, 0, 2, 3], { s: 'rock' }); } // prettier-ignore
  const n = 17;
  for (let i = 0; i < n; i++) {
    const h = Y.c + ((y - Y.c) * (i + 1)) / n,
      a = 48 + i * 5.1;
    ledge(out, 2.3, 3.6, a, a + 5.2, h, 0.16, { c: i % 2 ? C.step : C.step2, even: 1 });
    const b = (a + 2.6) * R;
    out.poly([[sin(a * R) * 3.6, Y.c, cos(a * R) * 3.6], [sin((a + 5.1) * R) * 3.6, Y.c, cos((a + 5.1) * R) * 3.6], [sin((a + 5.1) * R) * 3.6, h - 0.1, cos((a + 5.1) * R) * 3.6], [sin(a * R) * 3.6, h - 0.1, cos(a * R) * 3.6]], { m: 'wall', c: C.layers[1], s: null }); // prettier-ignore
    // laid stone along its foot, a lime line that climbs with the treads
    for (const [r, lo, hi, c] of [[3.615, Y.c, min(h - 0.1, Y.c + 0.62), C.stone], [3.63, h - 0.34, h - 0.1, C.lime]]) if (hi > lo + 0.05) out.poly([[sin(a * R) * r, max(Y.c, lo), cos(a * R) * r], [sin((a + 5.1) * R) * r, max(Y.c, lo), cos((a + 5.1) * R) * r], [sin((a + 5.1) * R) * r, hi, cos((a + 5.1) * R) * r], [sin(a * R) * r, hi, cos(a * R) * r]], { m: 'mark', c: i % 2 && c === C.stone ? tone(c, -0.1) : c, s: null }); // prettier-ignore
    out.hardBox([sin(b) * 2.95, (h + Y.c) / 2, cos(b) * 2.95], [0.34, h - Y.c, 1.35], { yaw: b, s: 'rock' });
  }
  // what is under them: a store with a blue door, a lamp in a niche, a carpet that airs
  const on = (deg, y, draw) => out.in(sin(deg * R) * 3.66, y, cos(deg * R) * 3.66, deg * R, draw),
    arch = (q, w, h, z, c) => flat(q, [[-w, 0], [w, 0], [w, h * 0.68], [w * 0.7, h * 0.89], [0, h], [-w * 0.7, h * 0.89], [-w, h * 0.68]], z, c, { m: 'mark' });
  on(120, Y.c, (q) => {
    arch(q, 0.62, 2.1, 0, C.lime), arch(q, 0.47, 1.94, 0.012, C.blue);
    for (const x of [-0.24, 0, 0.24]) flat(q, rect(x - 0.012, 0.04, x + 0.012, 1.72), 0.024, tone(C.blue, -0.25), { m: 'mark' });
    for (const y of [0.4, 1.3]) flat(q, rect(-0.45, y, 0.45, y + 0.11), 0.036, tone(C.blue, 0.2), { m: 'mark' });
  });
  on(101, Y.c + 1.02, (q) => { arch(q, 0.34, 0.72, 0, C.lime), arch(q, 0.24, 0.58, 0.012, C.dark), flat(q, [[-0.07, 0.06], [0.07, 0.06], [0.1, 0.2], [0, 0.36], [-0.1, 0.2]], 0.024, '#ffc05a', { m: 'glow' }); }); // prettier-ignore
  // the boards: from here one jumps over to the tall rock
  for (let i = 0; i < 6; i++) out.box([-0.95, y + 0.02, -2.0 - i * 0.27], [1.5 + 0.08 * sin(i * 3), 0.07, 0.25], { m: 'wall', c: i % 2 ? C.wood2 : C.pale, s: null }); // prettier-ignore
  out.hardBox([-0.95, y - 0.05, -2.6], [1.5, 0.21, 1.7], { s: 'wood' });
  for (const x of [-1.5, -0.4]) out.rod([x, y - 0.06, -3.3], [x, y - 1.5, -2.2], 0.055, { m: 'wall', c: C.wood, s: null, seg: 6 }); // prettier-ignore
}
export { win, hollow, loft, open, awake, asleep, door, empty, tone, flat, rect, beam, railing, HUE, hypot };
