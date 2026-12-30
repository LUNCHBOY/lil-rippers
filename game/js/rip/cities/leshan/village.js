// The fishing village and its tea house: quay, bridge, landing stage, houses, boats. The bowl stands in the court of the tea house.
import { paving } from '../kit/ground.js';
import { signer, flat, rect, floorOn, cable, cloth, steam, blob, disc, goods, shelf } from '../kit/draw.js';
import { bench } from '../kit/things.js';
import { fern, tuft, vines, boulder, hash } from './rock.js';
import { rail, steps, boards, roof, stoneLamp, red, column, tone, mix, beam, pool, dice, sit } from './bits.js';
import { bamboo, banana, tub } from './grow.js';
import { house, lattice, armchair, teaTable, kettle, flask, cup, boat, basket, washing } from './house.js';
import { C } from './look.js';
import { SIGNS } from './signs.js';
import { Y, QUAY as Q, TEA, BOWL_AT, PIER, BRIDGE as B, STAND } from './plan.js';
const { sin, cos, abs, max, min, PI, floor, round, hypot } = Math,
  sign = signer(SIGNS),
  y = Y.q;
export function quay(out) {
  out.span([Q.x0, y - 3, -12.5], [Q.x1 + 2, y, Q.z1], { m: 'ground', c: C.flag[1], s: 'stone', skip: 'xXzZy' });
  // blocks of the quay wall, on the river and on the stream
  const wall = (a, b, z, yaw, x) => out.in(x ?? 0, 0, z, yaw, (q) => { const n = round((b - a) / 1.35); for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) { const l = (b - a) / n, u = a + (i + (j % 2) * 0.5) * l; flat(q, rect(max(a, u) + 0.02, -1 + j * 0.62, min(b, u + l) - 0.02, -0.41 + j * 0.62), 0.004 + 0.03 * hash(i, j, yaw), j < 1 ? C.moss : j === 1 ? mix(C.step2, C.wet, 0.7) : [C.step, C.step2, C.flag[3]][floor(hash(i, j, 4) * 3)]); } }); // prettier-ignore
  out.poly([[Q.x0, -1, Q.z1], [Q.x1 + 2, -1, Q.z1], [Q.x1 + 2, y, Q.z1], [Q.x0, y, Q.z1]], { m: 'wall', c: C.joint, s: null });
  out.poly([[Q.x0, -1, -12], [Q.x0, -1, Q.z1], [Q.x0, y, Q.z1], [Q.x0, y, -12]], { m: 'wall', c: C.joint, s: null });
  wall(Q.x0, Q.x1 + 1, Q.z1, 0);
  wall(-Q.z1, 9.6, 0, -PI / 2, Q.x0);
  // the ground: big old flags, and round the bowl a floor of smaller ones laid in rings
  paving(out, Q.x0, -10, Q.x1, Q.z1 - 0.36, { w: 1.16, l: 0.8, half: 1, joint: C.joint, gap: 0.035, y: y + 0.004, cs: [...C.flag, C.flag[0]], seed: 61, keep: (a, b) => hypot(a - BOWL_AT.x, b - BOWL_AT.z) > 3.3 && !(b < -4 && a > 41 && a < 52.2) }); // prettier-ignore
  floorOn(out, rect(Q.x0, Q.z1 - 0.36, Q.x1, Q.z1), tone(C.step, 0.1), y + 0.012);
  for (let r = 0; r < 4; r++) {
    const n = 12 + r * 7;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * PI,
        b = ((i + 0.94) / n) * 2 * PI,
        p = (t, k) => [BOWL_AT.x + cos(t) * k, BOWL_AT.z + sin(t) * k];
      floorOn(out, [p(a, 1.0 + r * 0.72), p(b, 1.0 + r * 0.72), p(b, 1.68 + r * 0.72), p(a, 1.68 + r * 0.72)], r % 2 ? C.flag[2] : tone(C.flag[1], -0.1 * hash(i, r)), y + 0.014); // prettier-ignore
    }
  }
  for (const [a, b, c, d] of [[38, -8.4, 1.4, 0.7], [37, 5.4, 0.7, 1.6], [53.4, 3.6, 0.6, 1.8], [62.4, 1.6, 1.8, 0.6], [44, 10.9, 2.2, 0.4], [54.4, -8.2, 1.2, 0.8]]) blob(out, a, b, c, d, C.moss, y + 0.016, a); // prettier-ignore
  for (const [a, b, c, d] of [[56, 5.4, 1.2, 0.8], [41, 10.2, 1.3, 0.6], [50.2, 10.6, 0.9, 0.5]]) blob(out, a, b, c, d, C.wet, y + 0.017, a);
  // steps down to the water, where one washes vegetables and gets into a boat
  steps(out, Q.z1 + 3.2, Q.z1, Y.bed, y, 37.4, 41.4, 10, { z: 1 });
  for (const x of [37.26, 41.54]) out.span([x - 0.14, -1, Q.z1], [x + 0.14, 0.7, Q.z1 + 2.2], { m: 'wall', c: C.step2, s: 'stone' });
  // a low wall with posts along the edge, open at the steps and at the pier
  const low = (a, b) => {
    const n = round((b - a) / 2.1);
    for (let i = 0; i < n; i++) {
      const u = a + ((b - a) * i) / n + 0.02,
        v = a + ((b - a) * (i + 1)) / n - 0.02;
      out.span([u, y, Q.z1 - 0.3], [v, y + 0.42, Q.z1 - 0.02], { m: 'wall', c: [C.step, C.step2, C.flag[2]][i % 3], s: 'stone' });
      if (i) out.lathe([a + ((b - a) * i) / n, y, Q.z1 - 0.16], [[0.17, 0], [0.17, 0.52], [0.12, 0.58], [0.15, 0.7], [0.01, 0.8]], { m: 'wall', c: C.step2, s: null, seg: 6 }); // prettier-ignore
    }
  };
  low(Q.x0 + 0.1, 37.2);
  low(41.7, 52.2);
}
/** the wooden bridge with its roof: dark red posts, a bench on both sides, water on stones under it */
export function bridge(out) {
  const { x0, x1, z, w } = B,
    top = (x) => { const t = (x - x0) / (x1 - x0); return 2.0 - 0.5 * t + 1.9 * t * (1 - t) * 0.9; }, // prettier-ignore
    n = 8,
    a = z - w / 2,
    b = z + w / 2;
  for (let i = 0; i < n; i++) {
    const u = x0 + ((x1 - x0) * i) / n,
      v = x0 + ((x1 - x0) * (i + 1)) / n;
    boards(out, u, top(u), v, top(v), a, b, { along: 'x', w: 0.24, rag: 0.0, turn: 0.01, cs: [C.wood2, tone(C.wood2, 0.1), C.wood, C.wood2] });
    for (const e of [a + 0.12, b - 0.12]) out.poly([[u, top(u) - 0.36, e + 0.16], [v, top(v) - 0.36, e + 0.16], [v, top(v) - 0.05, e + 0.16], [u, top(u) - 0.05, e + 0.16]], { m: 'wall', c: C.beam, s: null, two: 1 }); // prettier-ignore
  }
  for (const x of [29.5, 33.1]) {
    out.in(x, 0, z, 0, (q) => {
      q.prism([[-0.62, -2.3], [0, -3.0], [0.62, -2.3], [0.62, 2.0], [0, 2.7], [-0.62, 2.0]].map(([p, r]) => [p, -r]).reverse(), 0, 0.001, { m: 'wall', c: C.step2, s: null }); // prettier-ignore
      for (let j = 0; j < 4; j++) q.box([0, -0.7 + j * 0.62, 0], [1.3 - (j % 2) * 0.1, 0.6, w + 0.7 - j * 0.1], { m: 'wall', c: j ? [C.step, C.step2, C.flag[3]][j % 3] : C.moss, s: null }); // prettier-ignore
      q.hardBox([0, 0.4, 0], [1.3, 2.4, w + 0.6], { s: 'stone' });
      for (const s of [-1, 1]) q.span([s * 0.5 - 0.1, 1.72, -w / 2], [s * 0.5 + 0.1, 2.06, w / 2], { m: 'wall', c: C.beam, s: null });
    });
  }
  const X = [x0 + 0.3, 28.6, 30.6, 32.6, 34.4, x1 - 0.2];
  for (const x of X)
    for (const e of [a + 0.1, b - 0.1]) {
      out.rod([x, top(x) - 0.1, e], [x, 4.75, e], 0.1, { m: 'wall', c: C.post, s: null, seg: 7, open: 1 });
      out.hard({ t: 'cyl', c: out.P(x, 3.4, e), r: 0.11, h: 1.4 }, { s: 'wood' });
    }
  for (let i = 0; i < X.length - 1; i++) {
    const u = X[i] + 0.1,
      v = X[i + 1] - 0.1;
    for (const [e, s] of [[a + 0.1, 1], [b - 0.1, -1]]) {
      const h = (top(u) + top(v)) / 2;
      out.box([(u + v) / 2, h + 0.44, e + s * 0.18], [v - u, 0.06, 0.4], { m: 'wall', c: C.post2, s: null });
      out.box([(u + v) / 2, h + 0.92, e - s * 0.1], [v - u, 0.08, 0.08], { m: 'wall', c: C.post2, s: null });
      for (let j = 0; j <= 7; j++) { const t = u + ((v - u) * j) / 7; out.rod([t, h + 0.44, e - s * 0.02], [t, h + 0.9, e - s * 0.1], 0.02, { m: 'thin', c: C.post, s: null, seg: 4, open: 1 }); } // prettier-ignore
      for (let j = 0; j <= 4; j++) { const t = u + ((v - u) * j) / 4; out.box([t, h + 0.18, e], [0.05, 0.5, 0.05], { m: 'thin', c: C.post, s: null }); } // prettier-ignore
      out.hardBox([(u + v) / 2, h + 0.23, e + s * 0.14], [v - u + 0.2, 0.48, 0.42], { s: 'wood' });
      out.hardBox([(u + v) / 2, h + 0.7, e - s * 0.08], [v - u + 0.2, 0.52, 0.08], { s: 'wood', d: 1 });
      beam(out, [u - 0.1, 4.42, e - 0.05], [v + 0.1, 4.66, e + 0.05], C.post2);
    }
  }
  const mx = (x0 + x1) / 2;
  out.in(mx, 0, z, 0, (q) => {
    roof(q, 4.55, x1 - x0 + 1.0, w + 1.5, 1.15, 0, { gable: 1, lift: 0.12, row: 0.3 });
    // a small tower over the middle
    q.box([0, 5.75, 0], [2.5, 0.9, 1.7], { m: 'wall', c: C.post, s: 'wood', skip: 'yY' });
    for (const s of [0, PI]) q.in(0, 0, 0, s, (t) => lattice(t, 0, 5.6, 1.8, 0.4, 0.86, { sill: 0 }));
    roof(q, 6.12, 4.3, 3.3, 1.05, 1.4, { lift: 0.5, row: 0.28 });
  });
  for (const [x, s] of [[x0 - 0.12, -1], [x1 + 0.14, 1]]) out.in(x, 0, z, (s * PI) / 2, (q) => { beam(q, [-w / 2, 4.46, -0.1], [w / 2, 4.62, 0.05], C.post2), sign(q, 'bridge', 0, 4.18, 0.02, 1.5, { board: C.beam, t: 0.05 }); }); // prettier-ignore
  for (const x of [29.6, 33.5]) red(out, x, 4.3, z, 1.05);
  boulder(out, 27.6, Y.bed, 7.4, 0.9, 0.7, 0.9, 3, { moss: 1 });
  boulder(out, 31.4, Y.bed, 8.6, 1.1, 0.8, 0.75, 5, { moss: 1 });
  boulder(out, 28.4, Y.bed, -4.2, 1.2, 0.9, 1.1, 6, { moss: 1 });
  boulder(out, 32.8, Y.bed, -7.4, 1.4, 1.1, 1.2, 7, { moss: 1 });
  boulder(out, 29.6, Y.bed, -12.6, 1.6, 1.2, 1.3, 8, { moss: 1 });
  boulder(out, 34.6, Y.bed, -13.8, 1.0, 1.2, 0.9, 9, { moss: 1 });
}
// ---------- the tea house
export function tea(out) {
  const [cx, , cz] = TEA.at,
    { w, d, h } = TEA,
    a = w / 2;
  out.in(cx, y, cz, 0, (q) => {
    // the floor, one step up, and three walls. The front is open
    q.span([-a, 0, -d], [a, 0.16, 0.1], { m: 'ground', c: C.wood, s: 'wood', skip: 'yz' });
    for (let i = 0; i < 29; i++) flat3(q, -a + (w * i) / 29, -d, -a + (w * (i + 0.93)) / 29, 0.08, 0.164, [C.wood, tone(C.wood, 0.1), '#84503f', C.wood][floor(hash(i, 3) * 4)]); // prettier-ignore
    const W = { m: 'wall', c: '#e8c795', s: 'stone' };
    q.span([-a, 0.16, -d - 0.2], [a, h + 0.5, -d], W);
    for (const s of [-1, 1]) q.span([s * a - 0.1, 0.16, -d], [s * a + 0.1, h + 0.5, 0], W);
    // outside: white between a dark frame, windows on both ends
    for (const s of [-1, 1])
      q.in(0, 0, -d / 2, (s * PI) / 2, (t) => {
        flat(t, rect(-d / 2, 0, d / 2, 0.9), a + 0.106, C.wood);
        for (const x of [-d / 2 + 0.07, 0, d / 2 - 0.07]) t.box([x, h / 2 + 0.2, a + 0.1], [0.16, h + 0.4, 0.1], { m: 'wall', c: C.beam, s: null });
        for (const v of [0.93, h - 0.1]) t.box([0, v, a + 0.11], [d + 0.05, 0.12, 0.08], { m: 'wall', c: C.beam, s: null });
        for (const x of [-1.5, 1.5]) lattice(t, x, 1.35, 1.2, 1.2, a + 0.1);
      });
    for (const x of [-a + 0.1, -2.0, 2.0, a - 0.1]) column(q, x, 0, 0, h, 0.13);
    beam(q, [-a - 0.14, h - 0.32, -0.12], [a + 0.14, h, 0.12], C.post2);
    beam(q, [-a - 0.12, h - 0.62, -0.05], [a + 0.12, h - 0.46, 0.05], C.post);
    for (let i = 0; i < 22; i++) q.box([-a + 0.4 + i * 0.5, h - 0.39, 0], [0.05, 0.14, 0.05], { m: 'thin', c: C.post2, s: null });
    // beams under the ceiling, black from a hundred years of kettles
    q.poly([[-a, h - 0.02, -d], [a, h - 0.02, -d], [a, h - 0.02, 0], [-a, h - 0.02, 0]], { m: 'wall', c: '#5d3540', s: null });
    for (const x of [-3.8, -1.3, 1.3, 3.8]) beam(q, [x - 0.09, h - 0.24, -d], [x + 0.09, h - 0.03, 0], C.beam);
    roofOf(q, w, d, h);
    inside(q, a, d, h);
    sign(q, 'tea', 0, h + 0.18, 0.72, 2.6, { board: C.beam, t: 0.06, edge: 0.08 });
    for (const s of [-1, 1]) sign(q, s < 0 ? 'left' : 'right', s * 2.0, 1.75, 0.15, 0.3, { board: C.post2, t: 0.03, edge: 0.03 });
    for (const x of [-4.3, -2.9, 2.9, 4.3]) red(q, x, h - 0.42, 0.55, 1.15);
  });
  // the long flag with the one sign everybody can read
  out.rod([40.6, y + 1.6, -3.3], [40.6, y + 4.5, -2.7], 0.03, { m: 'thin', c: C.bamboo, s: null });
  out.soft.push({ P: [[40.62, y + 4.32, -2.7], [41.32, y + 4.32, -2.58], [41.32, y + 2.72, -2.6], [40.62, y + 2.72, -2.72]].map((p) => out.P(...p)), sign: 'flag', uv: [0, 1], amp: 0.08, ph: 2, n: [2, 6] }); // prettier-ignore
}
const flat3 = (o, x0, z0, x1, z1, h, c) => o.poly([[x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0]], { m: 'ground', c, s: null }); // prettier-ignore
function roofOf(q, w, d, h) {
  q.in(0, 0, -d / 2 + 0.2, 0, (t) => {
    roof(t, h + 0.02, w + 2.0, d + 2.6, 2.0, w - 3.6, { lift: 0.5, nv: 4 });
    // a second, smaller one over it, with a band of windows where the steam goes out
    t.box([0, h + 1.95, 0], [5.0, 1.0, 2.2], { m: 'wall', c: C.beam, s: 'wood', skip: 'yY' });
    for (const s of [0, PI]) t.in(0, 0, 0, s, (e) => { for (const x of [-1.6, 0, 1.6]) lattice(e, x, h + 1.78, 1.2, 0.42, 1.11, { sill: 0 }); }); // prettier-ignore
    roof(t, h + 2.36, 6.8, 3.9, 1.1, 4.0, { lift: 0.4 });
  });
}
function inside(q, a, d, h) {
  const f = 0.164,
    r = dice(19);
  // left at the back: the stove, a long bench of brick with fire in it and copper kettles on it
  q.span([-a + 0.2, f, -d + 0.02], [-1.7, 1.0, -d + 0.86], { m: 'wall', c: C.brick, s: 'stone' });
  q.span([-a + 0.16, 1.0, -d], [-1.66, 1.08, -d + 0.92], { m: 'wall', c: C.step, s: 'stone' });
  for (let j = 0; j < 5; j++) for (let i = 0; i < 8; i++) flat(q, rect(-a + 0.22 + i * 0.47 + (j % 2) * 0.2, f + 0.02 + j * 0.166, -a + 0.22 + i * 0.47 + (j % 2) * 0.2 + 0.015, f + 0.18 + j * 0.166), -d + 0.866, tone(C.brick, 0.3)); // prettier-ignore
  for (const x of [-4.8, -3.6, -2.4]) {
    q.poly([[x - 0.2, 0.3, -d + 0.875], [x + 0.2, 0.3, -d + 0.875], [x + 0.2, 0.6, -d + 0.875], [x, 0.74, -d + 0.875], [x - 0.2, 0.6, -d + 0.875]], { m: 'glow', c: '#ff8a3c', s: null }); // prettier-ignore
    q.poly([[x - 0.1, 0.3, -d + 0.88], [x + 0.1, 0.3, -d + 0.88], [x + 0.04, 0.55, -d + 0.88], [x - 0.02, 0.48, -d + 0.88]], { m: 'glow', c: '#ffd97a', s: null }); // prettier-ignore
  }
  kettle(q, -4.8, 1.08, -d + 0.5, -0.5, 1.5, 0.6);
  kettle(q, -3.75, 1.08, -d + 0.46, 0.35, 1.35, 0.55);
  kettle(q, -2.5, 1.08, -d + 0.5, -0.3, 1.6, 0.35);
  steam(q, -4.8, 1.6, -d + 0.5, 0.24, 1.4);
  steam(q, -2.5, 1.6, -d + 0.5, 0.24, 1.4);
  // over it shelves with cups, dozens of them, the lids beside
  for (let j = 0; j < 3; j++) {
    const v = 1.62 + j * 0.42;
    q.box([-3.6, v - 0.03, -d + 0.14], [3.6, 0.04, 0.28], { m: 'wall', c: C.wood2, s: null });
    for (let i = 0; i < 15; i++) if (r() < 0.86) { const c = ['#f4efe4', '#dfe9e6', '#f0e2c4'][floor(r() * 3)]; for (let k = 0; k < (j === 1 ? 1 : 2); k++) q.lathe([-5.25 + i * 0.235, v - 0.01 + k * 0.07, -d + 0.15], [[0.035, 0], [0.066, 0.07], [0.07, 0.085], [0.055, 0.085]], { m: 'thin', c, s: null, seg: 7 }); } // prettier-ignore
  }
  // right at the back: a wall of tea in tins and jars, each with its label, and the board with what there is
  q.span([1.2, f, -d + 0.02], [a - 0.3, 3.05, -d + 0.1], { m: 'wall', c: C.wood, s: null });
  const cols = [C.red2, '#2f7a6c', C.blue, C.gold, '#7a4a3c', '#b9c7b0', C.red, '#3d5f86'];
  for (let j = 0; j < 5; j++) {
    const v = 0.86 + j * 0.46;
    q.box([3.3, v - 0.03, -d + 0.2], [4.16, 0.045, 0.32], { m: 'wall', c: C.wood2, s: null });
    for (let x = 1.4; x < 5.2; x += 0.27) {
      const c = cols[floor(r() * cols.length)],
        k = 0.24 + r() * 0.1;
      if (j === 0) { if (floor(x * 3) % 2) flask(q, x, v, -d + 0.2, cols[floor(r() * 8)]); continue; } // prettier-ignore
      q.lathe([x, v - 0.006, -d + 0.22], [[0.1, 0], [0.105, 0.02], [0.105, k * 0.78], [0.06, k * 0.86], [0.06, k], [0.001, k + 0.01]], { m: 'thin', c, s: null, seg: 8 }); // prettier-ignore
      flat(q, rect(x - 0.05, v + 0.05, x + 0.05, v + 0.15), -d + 0.33, C.cream, { m: 'thin' });
    }
  }
  sign(q, 'menu', 0, 2.05, -d + 0.02, 1.7, { board: C.beam });
  // a counter with a scale, an abacus and a pot of brushes
  q.span([1.6, f, -d + 1.0], [4.6, 1.0, -d + 1.45], { m: 'wall', c: C.wood2, s: 'wood' });
  q.span([1.5, 1.0, -d + 0.94], [4.7, 1.06, -d + 1.52], { m: 'wall', c: C.post2, s: 'wood' });
  for (let i = 0; i < 4; i++) flat(q, rect(1.7 + i * 0.72, 0.3, 2.3 + i * 0.72, 0.9), -d + 1.456, tone(C.wood2, 0.16));
  q.box([2.2, 1.13, -d + 1.2], [0.5, 0.03, 0.22], { m: 'thin', c: C.beam, s: null });
  for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) q.ball([2.0 + i * 0.05, 1.16, -d + 1.13 + j * 0.06], 0.02, { m: 'thin', c: C.red2, s: null, seg: 4 }); // prettier-ignore
  flask(q, 3.0, 1.06, -d + 1.2, C.red);
  flask(q, 3.25, 1.06, -d + 1.25, '#2f7a6c');
  cup(q, 3.8, 1.06, -d + 1.25);
  cup(q, 4.1, 1.06, -d + 1.15, { lid: 1 });
  // where people sit
  for (const [x, z, t, n, S] of [[-3.7, -2.1, 0.1, 3, [0.9, 3.9, -2.2]], [0.0, -2.9, 0, 0, [1.6]], [3.7, -2.0, -0.2, 2, [0.6, 3.6]], [-1.2, -4.6, 0, 1, [2.4]]]) {
    teaTable(q, x, z, t, n, f);
    for (const s of S) armchair(q, x + sin(s) * 0.86, z + cos(s) * 0.86, s + PI, f);
  }
  // overhead: a cage with a thrush somebody brings along each morning, a slow fan, two lamps
  out2(q, 2.4, h);
  for (const [x, z] of [[-3.7, -2.2], [3.6, -2.3], [0, -3.4]]) {
    q.rod([x, h - 0.05, z], [x, 2.58, z], 0.008, { m: 'thin', c: C.iron, s: null, seg: 3, open: 1 });
    q.lathe([x, 2.42, z], [[0.26, 0], [0.2, 0.1], [0.05, 0.2], [0, 0.2]], { m: 'wall', c: '#2f7a6c', s: null, seg: 10 });
    q.ball([x, 2.49, z], 0.09, { m: 'glow', c: '#ffe2a0', s: null, seg: 7 });
    pool(q, x, f + 0.02, z, 1.7, 1.4, { a: 0.42 });
  }
  pool(q, -3.6, f + 0.02, -d + 1.6, 2.0, 0.8, { a: 0.5, c: '#ff9a4a' });
}
/** a bird cage of bamboo */
function out2(q, x, h) {
  const z = -0.9,
    v = 2.35;
  q.rod([x, h - 0.4, z], [x, v + 0.52, z], 0.01, { m: 'thin', c: C.iron, s: null, seg: 3 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 2 * PI,
      p = [x + cos(a) * 0.19, z + sin(a) * 0.19];
    q.tube([[p[0], v, p[1]], [p[0], v + 0.3, p[1]], [x + cos(a) * 0.1, v + 0.45, z + sin(a) * 0.1], [x, v + 0.5, z]], 0.007, { m: 'thin', c: C.bamboo, s: null, seg: 3 }); // prettier-ignore
  }
  for (const [r, k] of [[0.2, 0], [0.2, 0.3]]) q.lathe([x, v + k, z], [[r, -0.02], [r + 0.012, 0], [r, 0.02]], { m: 'thin', c: C.wood2, s: null, seg: 12 });
  q.lathe([x, v, z], [[0.19, 0], [0.01, 0.005]], { m: 'thin', c: C.wood2, s: null, seg: 12 });
  // the thrush on its perch
  q.rod([x, v + 0.12, z - 0.18], [x, v + 0.12, z + 0.18], 0.008, { m: 'thin', c: C.wood2, s: null, seg: 4 });
  q.ball([x, v + 0.17, z], 0.05, { m: 'thin', c: '#a86a3c', s: null, seg: 6 });
  q.ball([x + 0.045, v + 0.215, z], 0.03, { m: 'thin', c: '#a86a3c', s: null, seg: 6 });
}
/** the trunk of the old tree (map.js: 'old tree'), round the plain one it comes with: roots that grip the earth, a twist, ribs of bark, and boughs that fork low */
function oldTrunk(out) {
  const S = [[1.86, 2.1], [2.0, 1.6], [2.4, 1.18], [3.1, 1.0], [4.0, 0.92], [4.9, 0.98], [5.6, 1.16]], // height, how thick it is there
    n = 18,
    mid = (h) => { const t = (h - 1.4) / 4.32; return [40 + 0.49 * t, -1 - 0.57 * t]; }, // prettier-ignore
    at = (j, [h, k], d = 0) => {
      const a = (j / n) * 2 * PI,
        low = max(0, 2.9 - h),
        r = 0.47 * k * (1 + (0.07 + 0.24 * low) * cos(a * 6 + h * 0.9)) + d,
        [x, z] = mid(h);
      return [x + cos(a) * r, h, z + sin(a) * r];
    };
  for (let i = 0; i < S.length - 1; i++)
    for (let j = 0; j < n; j++) out.poly([at(j + 1, S[i]), at(j, S[i]), at(j, S[i + 1]), at(j + 1, S[i + 1])], { m: 'wall', c: ['#8a5a4e', '#7a4c48', '#96665a'][(j + (i > 2 ? 1 : 0)) % 3], s: null }); // prettier-ignore
  const [fx, fz] = mid(5.45);
  for (const [b, k] of [[[41.07, 6.93, -3.84], 0.3], [[37.63, 7.87, -2.64], 0.36], [[38.39, 8.8, 0.65], 0.32], [[42.23, 9.0, -0.01], 0.3]]) out.hose([[fx, 5.0, fz], [fx + (b[0] - fx) * 0.35, 5.95, fz + (b[2] - fz) * 0.3], b], [k, k * 0.8, k * 0.4], { m: 'wall', c: '#8a5a4e', s: null, seg: 8 }); // prettier-ignore
}
/** in the court, round the bowl: tables under the tree, tubs, lamps, a wall to the lane */
export function courtyard(out) {
  for (const [x, z, t, n, S] of [[42.4, 1.4, 0.3, 2, [2.6, 5.2]], [51.0, 0.8, 0.1, 2, [0.6, 4.0]]]) {
    out.in(0, y, 0, 0, (q) => { teaTable(q, x, z, t, n); for (const s of S) armchair(q, x + sin(s) * 0.86, z + cos(s) * 0.86, s + PI); }); // prettier-ignore
  }
  for (const [x, z, c] of [[52.7, -0.3, C.blue]]) tub(out, x, y, z, 1.15, c, { bloom: C.gold2 });
  stoneLamp(out, 52.6, y, 4.0, 1.1);
  // strings of lanterns from the tea house to posts at the quay
  for (const [a, b] of [[[41.6, y + 3.7, -2.5], [42.0, y + 3.7, 11.5]], [[51.6, y + 3.7, -2.5], [51.2, y + 3.7, 11.5]]]) {
    const at = cable(out, a, b, 0.5, { r: 0.012 });
    for (let i = 1; i < 6; i++) { const p = at(i / 6); red(out, p[0], p[1] - 0.03, p[2], 0.8 + 0.12 * (i % 2)); } // prettier-ignore
    out.rod([b[0], y, b[2]], [b[0], b[1] + 0.16, b[2]], 0.06, { m: 'wall', c: C.post, s: 'wood', seg: 6 });
  }
  oldTrunk(out);
  // round the trunk of the old tree
  out.lathe([40.0, y, -1.0], [[1.3, 0], [1.3, 0.4], [1.02, 0.4], [1.0, 0.32], [0.01, 0.4]], { m: 'wall', c: C.step2, s: null, seg: 12 });
  out.hard({ t: 'cyl', c: out.P(40.0, y + 0.2, -1.0), r: 1.28, h: 0.2 }, { s: 'stone' });
  for (const [a, b, k] of [[39.4, -0.4, 0.4], [40.7, -1.6, 0.4], [40.6, -0.3, 0.3]]) fern(out, a, y + 0.36, b, k, { seed: a });
  sit(out, y, 44.0, 11.2, PI, { back: 0, w: 1.7, c: C.wood2 });
  sit(out, y, 49.4, 11.2, PI, { back: 0, w: 1.7, c: C.wood2 });
}
// ---------- the lane on the left: the stand for tops, and lunch
export function lane(out) {
  const S = STAND;
  // tops: a table with a cloth roof, its front to the west
  out.in(S.x - 0.1, y, S.z, -PI / 2, (q) => {
    q.span([-1.25, 0, 0.35], [1.25, 0.86, 0.95], { m: 'wall', c: C.wood2, s: 'wood' });
    q.span([-1.35, 0.86, 0.3], [1.35, 0.92, 1.05], { m: 'wall', c: C.post2, s: 'wood' });
    cloth(q, [[-1.3, 0.9, 1.07], [1.3, 0.9, 1.07], [1.3, 0.34, 1.08], [-1.3, 0.34, 1.08]], '#2f7a6c', { amp: 0.02 });
    for (const [a, b] of [[-1.35, 1.0], [1.35, 1.0], [-1.35, -0.8], [1.35, -0.8]]) q.rod([a, 0, b], [a, 2.6, b], 0.045, { m: 'wall', c: C.bamboo, s: 'wood', seg: 6 }); // prettier-ignore
    q.poly([[-1.6, 2.4, 1.4], [1.6, 2.4, 1.4], [1.6, 2.85, 0.1], [-1.6, 2.85, 0.1]], { m: 'wall', c: C.red2, s: 'cloth', two: 1 });
    q.poly([[-1.6, 2.85, 0.1], [1.6, 2.85, 0.1], [1.6, 2.4, -1.1], [-1.6, 2.4, -1.1]], { m: 'wall', c: C.red, s: 'cloth', two: 1 });
    for (let i = 0; i < 8; i++) q.poly([[-1.6 + i * 0.4, 2.4, 1.41], [-1.2 + i * 0.4, 2.4, 1.41], [-1.4 + i * 0.4, 2.18, 1.41]].slice(0).reverse(), { m: 'wall', c: i % 2 ? C.gold : C.cream, s: null, two: 1 }); // prettier-ignore
    sign(q, 'tops', 0, 2.05, 1.06, 1.5, { board: C.beam, t: 0.04 });
    for (const x of [-0.6, 0.6]) q.rod([x, 2.28, 1.08], [x, 2.52, 1.08], 0.012, { m: 'thin', c: C.pale2, s: null, seg: 4, open: 1 });
    // tops of wood, painted, on small dishes; and a string of them overhead
    const cs = [C.red, C.gold, C.jade, C.blue, C.cream, '#e8447a', '#f0a53c'];
    for (let i = 0; i < 13; i++) { const x = -1.12 + (i % 7) * 0.37 + (i > 6 ? 0.18 : 0), z = i > 6 ? 0.52 : 0.84; q.lathe([x, 0.92, z], [[0.012, 0], [0.03, 0.03], [0.1, 0.1], [0.105, 0.125], [0.05, 0.15], [0.016, 0.16], [0.014, 0.23], [0.001, 0.235]], { m: 'wall', c: cs[i % 7], s: null, seg: 9 }); q.lathe([x, 0.92, z], [[0.108, 0.104], [0.109, 0.122]], { m: 'thin', c: cs[(i + 3) % 7], s: null, seg: 9 }); } // prettier-ignore
    for (let i = 0; i < 6; i++) { const x = -1.1 + i * 0.44; q.rod([x, 2.67, 0.6], [x, 2.05 - (i % 2) * 0.12, 0.6], 0.006, { m: 'thin', c: C.cream, s: null, seg: 3, open: 1 }); q.lathe([x, 1.8 - (i % 2) * 0.12, 0.6], [[0.01, 0], [0.09, 0.09], [0.09, 0.12], [0.015, 0.16], [0.012, 0.25]], { m: 'thin', c: cs[(i * 2 + 1) % 7], s: null, seg: 8 }); } // prettier-ignore
    red(q, -1.45, 2.2, 1.2, 0.7);
    q.hardBox([0, 1.3, -0.85], [2.6, 2.6, 0.06], { s: 'cloth', d: 1 });
    for (let i = 0; i < 7; i++) q.poly([[-1.35 + i * 0.386, 0.1, -0.82], [-1.35 + i * 0.386 + 0.37, 0.1, -0.82], [-1.35 + i * 0.386 + 0.37, 2.45, -0.82], [-1.35 + i * 0.386, 2.45, -0.82]], { m: 'wall', c: i % 2 ? C.bamboo : tone(C.bamboo, -0.14), s: null, two: 1 }); // prettier-ignore
  });
  // its back, which one sees from the quay: a big top, painted across the boards
  out.in(S.x - 0.1, y, S.z, PI / 2, (q) => {
    const z = 0.834;
    flat(q, Array.from({ length: 24 }, (_, i) => [cos((i / 24) * 2 * PI) * 1.08, 1.3 + sin((i / 24) * 2 * PI) * 1.08]), z, C.red2);
    flat(q, Array.from({ length: 24 }, (_, i) => [cos((i / 24) * 2 * PI) * 0.98, 1.3 + sin((i / 24) * 2 * PI) * 0.98]), z + 0.006, C.cream);
    flat(q, [[0, 0.42], [0.42, 0.88], [0.76, 1.38], [0.62, 1.62], [0.1, 1.74], [-0.1, 1.74], [-0.62, 1.62], [-0.76, 1.38], [-0.42, 0.88]], z + 0.012, C.red);
    flat(q, rect(-0.08, 1.7, 0.08, 2.08), z + 0.018, C.beam);
    flat(q, [[-0.65, 1.22], [0.65, 1.22], [0.76, 1.38], [0.69, 1.5], [-0.69, 1.5], [-0.76, 1.38]], z + 0.018, C.gold);
    flat(q, [[0, 0.42], [0.31, 0.76], [-0.31, 0.76]], z + 0.018, '#2f7a6c');
  });
  // lunch: cold chicken on sticks in red oil, as only this town makes it
  out.in(38.42, y, -7.6, 0.25, (q) => {
    house(q, 4.2, 2.6, 2.5, { door: null, wall: '#f8e2b8', foot: C.foot, rise: 1.0, over: 0.5 });
    flat(q, rect(-1.75, 0.95, 1.75, 2.15), 1.312, C.beam);
    // the kitchen behind: lamplight, a shelf with jars and stacked bowls, ladles on hooks
    q.poly(rect(-1.68, 1.0, 1.68, 2.1).map((p) => [...p, 1.34]), { m: 'glow', c: '#c8763e', s: null });
    q.poly([[-1.1, 1.0], [1.1, 1.0], [0.8, 1.7], [0.2, 1.98], [-0.5, 1.9], [-0.95, 1.6]].map((p) => [...p, 1.346]), { m: 'glow', c: '#dd9150', s: null }); // prettier-ignore
    shelf(q, -1.68, 1.68, 1.62, 1.36, 0.1, '#7a4030');
    goods(q, -1.6, 1.62, 1.62, 1.4, 'jjsvjjvs', { k: 1.1, cols: [C.red, '#fff1d6', C.blue, '#e8b04a', C.jade] });
    for (let i = 0; i < 4; i++) { const x = -1.35 + i * 0.9; q.poly([[x - 0.012, 1.24], [x + 0.012, 1.24], [x + 0.012, 1.56], [x - 0.012, 1.56]].map((p) => [...p, 1.374]), { m: 'glow', c: '#6a3a30', s: null }), q.poly(disc(x, 1.2, 0.07, 10, 0.055).map((p) => [...p, 1.38]), { m: 'glow', c: '#f0c98a', s: null }); } // prettier-ignore
    q.span([-1.85, 0, 1.36], [1.85, 0.92, 1.86], { m: 'wall', c: C.brick, s: 'stone' });
    q.span([-1.95, 0.92, 1.32], [1.95, 0.98, 1.94], { m: 'wall', c: C.pale2, s: 'wood' });
    for (const [x, c] of [[-1.2, '#d8442a'], [-0.3, '#c8351f'], [0.6, '#e06a34']]) {
      q.lathe([x, 0.98, 1.64], [[0.16, 0], [0.3, 0.12], [0.33, 0.24], [0.28, 0.24], [0.26, 0.2]], { m: 'wall', c: C.blue, s: null, seg: 12 });
      q.lathe([x, 0.98, 1.64], [[0.275, 0.2], [0.01, 0.2]], { m: 'wall', c, s: null, seg: 12 });
      for (let i = 0; i < 14; i++) { const t = i * 2.4, k = 0.05 + 0.18 * Math.sqrt(i / 14); q.rod([x + cos(t) * k, 1.16, 1.64 + sin(t) * k], [x + cos(t) * k * 1.7, 1.5, 1.64 + sin(t) * k * 1.4], 0.007, { m: 'thin', c: C.pale2, s: null, seg: 3, open: 1 }); } // prettier-ignore
    }
    for (let i = 0; i < 3; i++) q.lathe([1.5, 0.98 + i * 0.05, 1.62], [[0.07, 0], [0.13, 0.05], [0.12, 0.05]], { m: 'wall', c: C.cream, s: null, seg: 9 });
    sign(q, 'chicken', 0, 2.56, 1.62, 2.4, { board: C.red2, t: 0.05 });
    red(q, -2.0, 2.3, 1.7, 0.8);
    red(q, 2.0, 2.3, 1.7, 0.8);
  });
}
// ---------- the houses of the fishermen
export function houses(out) {
  out.in(58.2, y, -2.4, -PI / 2, (q) => {
    house(q, 6.0, 5.0, 3.0, { door: 0.2, wins: [[-1.95, 0.92, 1.4, 1.26], [2.05, 0.92, 1.4, 1.26]], side: 1, wall: '#fff0d2', foot: C.foot, glow: C.lamp });
    // under its eave: boots, a coat of palm fibre, a hat, corn and red peppers hung up to dry
    for (let i = 0; i < 9; i++) q.rod([-1.1 + i * 0.045, 2.35, 2.66], [-1.1 + i * 0.045 + 0.02, 1.7 - 0.1 * (i % 3), 2.68], 0.035, { m: 'thin', c: i % 4 ? C.red : C.red2, s: null, seg: 4 }); // prettier-ignore
    for (let i = 0; i < 7; i++) q.rod([0.94 + i * 0.055, 2.35, 2.64], [0.94 + i * 0.055, 1.95 - 0.06 * (i % 2), 2.68], 0.04, { m: 'thin', c: C.gold2, s: null, seg: 5, r2: 0.02 }); // prettier-ignore
    for (const [u, v] of [[-1.2, -0.6], [0.84, 1.38]]) { q.rod([u, 2.37, 2.65], [v, 2.37, 2.65], 0.022, { m: 'thin', c: C.bamboo, s: null, seg: 5 }); for (const x of [u + 0.03, v - 0.03]) q.rod([x, 2.37, 2.5], [x, 2.37, 2.68], 0.018, { m: 'thin', c: C.beam, s: null, seg: 4 }); } // prettier-ignore
    bench(q, -1.9, 2.95, 0, { back: 0, w: 1.4, c: C.wood2 });
    basket(q, 2.6, 0, 3.0, 0.3, 0.46);
  });
  out.in(60.6, y + 0.35, 10.6, PI, (q) => {
    house(q, 5.4, 4.2, 2.8, { stilts: 2.6, door: -1.2, wins: [[1.8, 1.05, 1.3, 1.0]], side: 1, wall: '#f6e0b4', tile: '#6b6f8c', foot: C.foot, glow: C.lamp });
    q.span([-3.4, -0.24, 2.1], [2.9, 0.008, 3.3], { m: 'wall', c: C.wood2, s: 'wood' });
  });
  // its porch over the water, with nets and a lamp
  steps(out, 6.95, 7.3, y, y + 0.35, 61.0, 62.6, 2, { z: 1 });
  out.span([57.0, y + 0.1, 12.6], [63.8, y + 0.34, 14.6], { m: 'wall', c: C.wood2, s: 'wood' });
  for (const x of [57.3, 59.4, 61.5, 63.5]) out.rod([x, y + 0.2, 14.3], [x, -1, 14.3], 0.1, { m: 'wall', c: C.beam, s: 'wood', seg: 6, open: 1 });
  rail(out, [[57.1, y + 0.34, 14.5], [63.7, y + 0.34, 14.5]], { h: 0.9, c: C.wood, c2: C.wood2 });
  out.in(63.4, y, -5.8, -PI / 2 + 0.1, (q) => house(q, 4.6, 4.0, 2.6, { door: 0.8, wins: [[-1.0, 0.92, 1.5, 1.1]], wall: '#fbe6bc', tile2: '#5a5674', foot: C.foot, glow: C.lamp })); // prettier-ignore
  // between them: washing, nets on poles, fish that dry in the sun, a hen coop
  washing(out, [55.2, y + 2.7, 1.22], [57.4, y + 2.86, 7.78], 'tshkts');
  net(out, 58.6, y, 1.05, 0, 2.6);
  // before the rock a white wall under its own small roof: two carp, and between them what they fight over
  out.in(65.15, y, 4.0, -PI / 2, (q) => {
    const W = { m: 'wall', s: null };
    q.span([-2.1, 0, -1.2], [2.1, 2.34, 0.13], { ...W, c: C.lime, skip: 'yYz' });
    q.hardBox([0, 1.35, -0.55], [4.3, 2.7, 1.5], { s: 'stone' });
    q.span([-2.2, 0, -1.2], [2.2, 0.4, 0.21], { ...W, c: C.step2, skip: 'yz' });
    q.span([-2.24, 0.36, -1.2], [2.24, 0.44, 0.25], { ...W, c: C.step, skip: 'z' });
    sign(q, 'carps', 0, 1.38, 0.14, 3.86);
    q.box([0, 2.36, 0.0], [4.36, 0.1, 0.42], { ...W, c: C.beam });
    for (const s of [-1, 1]) q.poly((s > 0 ? (p) => p : (p) => p.reverse())([[-2.36, 2.38, s * 0.42], [2.36, 2.38, s * 0.42], [2.36, 2.74, 0], [-2.36, 2.74, 0]]), { ...W, c: C.tile2 }); // prettier-ignore
    for (let i = 0; i < 12; i++) q.rod([-2.2 + i * 0.4, 2.42, 0.43], [-2.2 + i * 0.4, 2.77, 0], 0.055, { m: 'thin', c: C.tile, s: null, seg: 5, open: 1 });
    q.rod([-2.42, 2.78, 0], [2.42, 2.78, 0], 0.085, { ...W, c: C.ridge, seg: 6 });
    for (const s of [-1, 1]) q.poly((s > 0 ? (p) => p : (p) => p.reverse())([[s * 2.12, 2.4, 0.4], [s * 2.12, 2.4, -0.4], [s * 2.12, 2.74, 0]]), { ...W, c: C.lime }); // prettier-ignore
  });
  // light from the windows lies on the stones of the yard
  for (const [x, z, a, b] of [[54.6, -4.3, 0.9, 1.1], [54.6, -0.5, 0.9, 1.1], [58.8, 7.2, 1.2, 0.8], [60.4, -4.6, 0.9, 0.9]]) pool(out, x, y + 0.028, z, a, b, { c: '#ffb45e', a: 0.3 }); // prettier-ignore
  out.in(65.0, y, 0.2, -PI / 2, (q) => {
    for (const s of [-1, 1]) q.rod([s * 1.2, 0, 0], [s * 1.2, 1.7, 0], 0.04, { m: 'wall', c: C.bamboo, s: 'wood', seg: 5 });
    for (const h of [1.0, 1.62]) {
      q.rod([-1.35, h, 0], [1.35, h, 0], 0.025, { m: 'wall', c: C.bamboo, s: null, seg: 5 });
      for (let i = 0; i < 9; i++) { const x = -1.1 + i * 0.275; q.poly([[x, h, 0.03], [x - 0.07, h - 0.16, 0.03], [x, h - 0.36, 0.03], [x - 0.07, h - 0.46, 0.03], [x + 0.07, h - 0.46, 0.03], [x, h - 0.36, 0.03], [x + 0.07, h - 0.16, 0.03]], { m: 'thin', c: i % 3 ? '#cbb8a8' : '#b9a0a0', s: null, two: 1 }); } // prettier-ignore
    }
  });
  out.in(0, y, 0, 0, (q) => {
    // where the morning's fish is cleaned
    for (const [a, b] of [[-0.55, -0.2], [0.55, -0.2], [-0.55, 0.2], [0.55, 0.2]]) q.box([56.0 + a, 0.42, 7.64 + b], [0.07, 0.84, 0.07], { m: 'wall', c: C.wood, s: null }); // prettier-ignore
    q.box([56.0, 0.86, 7.64], [1.4, 0.07, 0.6], { m: 'wall', c: C.pale2, s: null });
    q.hardBox([56.0, 0.45, 7.64], [1.4, 0.9, 0.6], { s: 'wood' });
    for (let i = 0; i < 3; i++) q.lathe([55.55, 0.9 + i * 0.012, 7.6 + i * 0.08], [[0.16, 0], [0.17, 0.02], [0.01, 0.03]], { m: 'prop', c: C.leaf2, s: null, seg: 7 }); // prettier-ignore
    basket(q, 62.2, 0, 1.0, 0.5, 0.16, { fill: C.red, hard: 0 });
  });
  banana(out, 54.6, y, -8.6, 3.4, 2);
  banana(out, 61.0, y, -8.8, 3.0, 5);
  banana(out, 65.2, y, 6.4, 3.2, 7);
  bamboo(out, 56.4, y, -10.4, 2.4, 0.7, 20, 7.2, 11);
  bamboo(out, 44, y + 5.8, -13.4, 7, 1.6, 40, 7.0, 12);
  bamboo(out, 60, y + 5.8, -13.6, 6, 1.6, 34, 7.0, 13);
  for (const [a, b, k] of [[53.0, -9.4, 0.8], [58, -9.8, 0.7], [65.2, 8.6, 0.8], [36.6, -8.9, 0.8], [61.4, -9.4, 0.6]]) fern(out, a, y, b, k, { seed: a }); // prettier-ignore
}
/** a fishing net hung over poles to dry */
function net(out, x, h0, z, yaw, w) {
  out.in(x, h0, z, yaw, (q) => {
    for (const s of [-1, 1]) q.rod([(s * w) / 2, 0, 0], [(s * w) / 2 + s * 0.06, 2.3, 0], 0.045, { m: 'wall', c: C.bamboo, s: 'wood', seg: 5 });
    q.rod([-w / 2 - 0.2, 2.2, 0], [w / 2 + 0.2, 2.2, 0], 0.035, { m: 'wall', c: C.bamboo, s: null, seg: 5 });
    const p = (u, v) => [(u - 0.5) * w * (1 - 0.12 * v), 2.18 - v * 1.7 + 0.16 * sin(u * PI * 3) * v, 0.06 + 0.3 * v + 0.1 * sin(u * 9) * v];
    for (let i = 0; i <= 11; i++) for (let j = 0; j < 5; j++) q.rod(p(i / 11, j / 5), p((i + (j % 2 ? 0.5 : -0.5) + 0.5) / 11.5, (j + 1) / 5), 0.008, { m: 'thin', c: '#7fa8a0', s: null, seg: 3, open: 1 }); // prettier-ignore
    for (let j = 1; j <= 5; j++) for (let i = 0; i < 6; i++) q.rod(p(i / 6, j / 5), p((i + 1) / 6, j / 5), 0.008, { m: 'thin', c: '#7fa8a0', s: null, seg: 3, open: 1 }); // prettier-ignore
    for (let i = 0; i < 8; i++) q.ball(p(i / 7, 1), 0.05, { m: 'thin', c: C.red, s: null, seg: 5 });
  });
}
// ---------- where one arrives
export function pier(out) {
  const { x0, x1, z1, t } = PIER,
    h = PIER.y;
  boards(out, 11.9, y, 13.4, h, x0, x1, { w: 0.25, rag: 0.05 });
  boards(out, 13.4, h, z1, h, x0, x1, { w: 0.25, rag: 0.05, low: 0.006 });
  boards(out, t[0], h, t[1], h, t[2], t[3], { along: 'x', w: 0.25, rag: 0.05 });
  for (const [a, b] of [[x0 + 0.2, 14.4], [x1 - 0.2, 14.4], [x0 + 0.2, 17.2], [x1 - 0.2, 17.2], ...[0, 1, 2, 3, 4].flatMap((i) => [[t[0] + 0.3 + i * 3.05, t[2] + 0.3], [t[0] + 0.3 + i * 3.05, t[3] - 0.3]])]) // prettier-ignore
    out.rod([a, h - 0.05, b], [a, -1, b], 0.11, { m: 'wall', c: C.beam, s: 'wood', seg: 6, open: 1 });
  for (const [a, b] of [[t[0] + 0.15, t[3] - 0.15], [t[1] - 0.15, t[3] - 0.15], [t[0] + 0.15, t[2] + 0.2], [t[1] - 0.15, t[2] + 0.2]]) {
    out.rod([a, -1, b], [a, h + 0.75, b], 0.12, { m: 'wall', c: C.wood, s: 'wood', seg: 7 });
    out.lathe([a, h + 0.42, b], [[0.15, 0], [0.17, 0.05], [0.15, 0.12]], { m: 'thin', c: C.pale2, s: null, seg: 7 });
  }
  // a gate over the way into the village
  for (const s of [x0 + 0.05, x1 - 0.05]) column(out, s, y, 11.7, 3.3, 0.12);
  beam(out, [x0 - 0.3, y + 3.0, 11.6], [x1 + 0.3, y + 3.22, 11.8], C.post2);
  out.in((x0 + x1) / 2, 0, 11.7, 0, (q) => {
    sign(q, 'village', 0, y + 2.66, 0.1, 1.9, { board: C.beam, t: 0.05 });
    q.in(0, 0, 0, PI, (r) => sign(r, 'pier', 0, y + 2.66, 0.1, 1.9, { board: C.beam, t: 0.05 }));
    for (const s of [-1, 1]) q.box([(s * (x1 - x0 - 0.1)) / 2, y + 3.42, 0], [0.16, 0.42, 0.16], { m: 'wall', c: C.post2, s: null });
    roof(q, y + 3.24, x1 - x0 + 1.6, 1.5, 0.62, x1 - x0 + 0.2, { lift: 0.26, row: 0.24 });
  });
  for (const s of [-1, 1]) red(out, (x0 + x1) / 2 + s * 1.15, y + 2.86, 11.98, 0.95);
  // a small shelter with the times of the boat, and things that wait for it
  out.in(49.4, h, 18.2, PI, (q) => {
    for (const [a, b] of [[-1.2, -0.5], [1.2, -0.5], [-1.2, 0.5], [1.2, 0.5]]) q.rod([a, 0, b], [a, 2.52, b], 0.06, { m: 'wall', c: C.post, s: 'wood', seg: 6 });
    roof(q, 2.35, 3.4, 2.0, 0.7, 1.9, { lift: 0.24, row: 0.26 });
    q.in(0, 0, -0.5, 0, (r) => r.span([-1.2, 0.3, -0.04], [1.2, 1.9, 0.04], { m: 'wall', c: C.wood2, s: 'wood' }));
    sign(q, 'boat', 0, 1.4, -0.44, 1.5);
    bench(q, 0, -0.1, 0, { back: 0, w: 1.8, c: C.wood });
  });
  for (let i = 0; i < 7; i++) { const a = i * 0.9; out.rod([51.7 + cos(a) * 0.22, h + 0.03 + i * 0.012, 19.6 + sin(a) * 0.22], [51.7 + cos(a + 0.9) * 0.22, h + 0.04 + i * 0.012, 19.6 + sin(a + 0.9) * 0.22], 0.03, { m: 'wall', c: C.pale2, s: null, seg: 4 }); } // prettier-ignore
}
export function boats(out) {
  for (const [x, z, t, l, w, o] of [
    [45.2, 14.6, 1.45, 6.4, 1.6, { cover: 1, pole: 1 }],
    [43.2, 17.6, 1.7, 5.2, 1.4, { c: '#5f7f86', c2: C.cream }],
    [35.6, 15.6, 0.25, 5.8, 1.5, { cover: 1, c: '#7a4a3c' }],
    [55.8, 22.0, 1.5, 7.4, 1.9, { cover: 1, c: C.post, c2: C.gold }],
    [64.2, 17.6, 0.5, 5.6, 1.5, { pole: 1 }],
    [62.4, 22.6, 1.2, 5.6, 1.4, { c: '#4f7a6a', c2: C.pale2 }],
    [29.4, 13.6, 1.2, 5.2, 1.4, { pole: 1, c: '#5f7f86' }],
  ]) // prettier-ignore
    out.in(x, 0, z, t, (q) => boat(q, l, w, o));
  // the broad boat before the Buddha, from which one sees all of it at once
  out.in(-8.6, 0, 20.4, PI / 2, (q) => {
    boat(q, 10.5, 3.2, { c: C.post, c2: C.gold });
    for (const [a, b] of [[-1.2, -2.2], [1.2, -2.2], [-1.2, 2.2], [1.2, 2.2]]) q.rod([a, 0.2, b], [a, 2.6, b], 0.06, { m: 'wall', c: C.post2, s: 'wood', seg: 6 }); // prettier-ignore
    q.in(0, 0, 0, PI / 2, (r) => roof(r, 2.55, 5.6, 3.4, 0.8, 3.2, { lift: 0.3, row: 0.28 }));
    for (const b of [-2.4, 2.4]) red(q, 0, 2.5, b, 0.9);
  });
  // reeds and stones that close the village's end of the river
  for (const [x, z, a, b, h, s] of [[66.5, 21, 1.6, 1.4, 1.5, 3], [68, 26, 2.2, 1.8, 2.2, 4], [65.6, 28.6, 1.4, 1.1, 1.0, 5], [-28.6, 17.6, 1.5, 1.2, 1.4, 6], [-31, 22, 2.4, 2, 2.4, 7], [-31.6, 16.9, 1.8, 2.5, 3.6, 9], [-29, 27, 1.6, 1.3, 1.1, 8]]) boulder(out, x, Y.bed, z, a, b, h, s, { moss: s % 2 }); // prettier-ignore
}
