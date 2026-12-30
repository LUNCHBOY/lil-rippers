// What one walks on under and beside the Buddha: the ground at its feet, the Nine Turns, the tunnel, the gallery over the water, and what is left of the
// old plank road.
import { paving } from '../kit/ground.js';
import { signer, cable, flat, rect, floorOn } from '../kit/draw.js';
import { fern, tuft, vines, stone, washed, LAYERS, hash, grid } from './rock.js';
import { rail, steps, boards, roof, stoneLamp, red, column, tone, mix, beam, pool, sit } from './bits.js';
import { C } from './look.js';
import { SIGNS } from './signs.js';
import { Y, FEET, TURN, laneY, laneZ, GALLERY as G, TUNNEL as T, BRIDGE, OLD, BUDDHA, WEST } from './plan.js';
const { sin, cos, abs, max, min, PI, floor, round } = Math,
  sign = signer(SIGNS);
/** a wall of rock between two lines that climb, facing south. lo(x), hi(x): its foot and its top */
function between(out, x0, x1, lo, hi, z, seed, o = {}) {
  const n = max(1, round((x1 - x0) / 1.05)),
    X = Array.from({ length: n + 1 }, (_, i) => x0 + ((x1 - x0) * (i + (i && i < n ? 0.4 * (hash(i, seed) - 0.5) : 0))) / n),
    y = (x, v) => max(lo(x), min(hi(x), v)),
    field = (i, f, g, e, c) => {
      const [a, b] = [X[i], X[i + 1]],
        p = [[a, y(a, f(a))], [b, y(b, f(b))], [b, y(b, g(b))], [a, y(a, g(a))]]; // prettier-ignore
      if (p[3][1] - p[0][1] + p[2][1] - p[1][1] > 0.03) out.poly(p.map(([x, h]) => [x, h, e]), { m: 'wall', c, s: null });
    };
  // one layer over the other, each as long as the wall and each a little further out or in, with its long washed line
  for (let i = 0; i < n; i++)
    LAYERS.forEach(([a, b, , k], j) => {
      if (b < min(lo(X[i]), lo(X[i + 1])) || a > max(hi(X[i]), hi(X[i + 1]))) return;
      const e = z - 0.02 - (k < 0 ? 0.15 : 0.12 * hash(j, 3, seed)),
        c = stone((X[i] + X[i + 1]) / 2 + seed * 3, (a + b) / 2, k, seed),
        line = (x) => a + (b - a) * washed(x, j, seed);
      if (k < 0) return field(i, () => a, () => b, e, c);
      field(i, () => a, line, e, tone(c, j % 2 ? 0.1 : -0.13));
      field(i, line, () => b, e, c);
    });
  // dark rock behind the stones: from above one looks in between them
  for (let i = 0; i < n; i++) if (hi(X[i]) - lo(X[i]) + hi(X[i + 1]) - lo(X[i + 1]) > 0.04) out.poly([[X[i], lo(X[i]) - 0.2, z - 0.21], [X[i + 1], lo(X[i + 1]) - 0.2, z - 0.21], [X[i + 1], hi(X[i + 1]), z - 0.21], [X[i], hi(X[i]), z - 0.21]], { m: 'wall', c: C.seam, s: null }); // prettier-ignore
  // solid, in pieces between the corners of its lines
  const at = [x0, ...(o.cuts || []), x1];
  for (let i = 0; i < at.length - 1; i++) {
    const [a, b] = [at[i], at[i + 1]];
    if (max(hi(a) - lo(a), hi(b) - lo(b)) > 0.05) out.skin([[a, lo(a), z], [b, lo(b), z], [b, hi(b), z], [a, hi(a), z]], [0, 1, 2, 0, 2, 3], { s: 'rock' }); // prettier-ignore
  }
}
/** a parapet of blocks along x, its foot at y(x). The stone is worn on top, where hands have been for 1200 years */
function parapet(out, x0, x1, y, z, h = 0.86) {
  const n = max(1, round(abs(x1 - x0) / 1.15)),
    t = 0.2;
  for (let i = 0; i < n; i++) {
    const a = min(x0, x1) + (abs(x1 - x0) * i) / n,
      b = min(x0, x1) + (abs(x1 - x0) * (i + 1)) / n,
      c = [C.step, C.step2, tone(C.step2, -0.1)][floor(hash(i, round(z * 9), round(x0)) * 3)],
      ya = y(a),
      yb = y(b),
      q = (x, h0, e) => [x, h0, z + e];
    out.poly([q(a + 0.02, ya - 0.05, t / 2), q(b - 0.02, yb - 0.05, t / 2), q(b - 0.02, yb + h, t / 2), q(a + 0.02, ya + h, t / 2)], { m: 'wall', c, s: null }); // prettier-ignore
    for (const e of [t / 2 - 0.015, 0.015 - t / 2]) { const p = [q(a, ya - 0.05, e), q(b, yb - 0.05, e), q(b, yb + h, e), q(a, ya + h, e)]; out.poly(e > 0 ? p : p.reverse(), { m: 'wall', c: C.joint, s: null }); } // prettier-ignore
    out.poly([q(b - 0.02, yb - 0.05, -t / 2), q(a + 0.02, ya - 0.05, -t / 2), q(a + 0.02, ya + h, -t / 2), q(b - 0.02, yb + h, -t / 2)], { m: 'wall', c: tone(c, -0.08), s: null }); // prettier-ignore
    out.poly([q(a, ya + h, t / 2 + 0.03), q(b, yb + h, t / 2 + 0.03), q(b, yb + h, -t / 2 - 0.03), q(a, ya + h, -t / 2 - 0.03)], { m: 'wall', c: tone(c, 0.22), s: null }); // prettier-ignore
    out.poly([q(a, ya + h - 0.09, t / 2 + 0.03), q(b, yb + h - 0.09, t / 2 + 0.03), q(b, yb + h, t / 2 + 0.03), q(a, ya + h, t / 2 + 0.03)], { m: 'thin', c: tone(c, 0.1), s: null }); // prettier-ignore
    out.poly([q(b, yb + h - 0.09, -t / 2 - 0.03), q(a, ya + h - 0.09, -t / 2 - 0.03), q(a, ya + h, -t / 2 - 0.03), q(b, yb + h, -t / 2 - 0.03)], { m: 'thin', c: tone(c, 0.1), s: null }); // prettier-ignore
  }
  const L = abs(x1 - x0),
    dy = y(max(x0, x1)) - y(min(x0, x1));
  out.hardBox([(x0 + x1) / 2, (y(x0) + y(x1)) / 2 + h / 2, z], [Math.hypot(L, dy), h * cos(Math.atan2(dy, L)), t], { roll: Math.atan2(dy, L), s: 'stone' }); // prettier-ignore
}
/** a small hollow somebody cut long ago, its figure washed away by rain. x, y: the middle of its foot on a wall at z */
function shrine(out, x, y, z, k = 1) {
  const P = [[-0.3, 0], [0.3, 0], [0.3, 0.5], [0.2, 0.72], [0, 0.82], [-0.2, 0.72], [-0.3, 0.5]].map(([a, b]) => [x + a * k, y + b * k]); // prettier-ignore
  flat(out, P.map(([a, b]) => [x + (a - x) * 1.25, y - 0.05 * k + (b - y) * 1.16]), z + 0.02, tone(C.rock[1], 0.18)); // prettier-ignore
  flat(out, P, z + 0.03, C.deep);
  flat(out, P.map(([a, b]) => [x + 0.05 * k + (a - x) * 0.86, y + (b - y) * 0.92]), z + 0.036, C.seam); // prettier-ignore
  // what is left of a small stupa
  flat(out, [[-0.17, 0.02], [0.17, 0.02], [0.14, 0.2], [0.09, 0.24], [0.11, 0.38], [0.04, 0.5], [0, 0.62], [-0.04, 0.5], [-0.11, 0.38], [-0.09, 0.24], [-0.14, 0.2]].map(([a, b]) => [x + a * k, y + b * k]), z + 0.042, C.rock[3]); // prettier-ignore
}
/** a face hewn smooth in the rock, standing out of it a little, and on it a picture w wide. 0, 0 is its middle */
export function hewn(out, name, w) {
  const F = [[-1.02, -0.9], [-0.2, -1.0], [0.92, -0.94], [1.08, -0.1], [1.0, 0.86], [0.1, 0.98], [-0.94, 0.92], [-1.1, 0.1]], // prettier-ignore
    face = (k, z) => F.map(([a, b]) => [a * k * w * 0.6, b * k * w * 0.6, z]),
    [a, b] = [face(1.2, -0.5), face(1, 0)]; // prettier-ignore
  for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; out.poly([a[i], a[j], b[j], b[i]], { m: 'wall', c: tone(C.rock[1], i < 3 ? -0.2 : i > 3 && i < 7 ? 0.14 : 0), s: null }); } // prettier-ignore
  out.poly(b, { m: 'wall', c: C.rock[2], s: null });
  sign(out, name, 0, 0, 0.015, w);
}
/** a high rail over the drop, from x0 to x1: two posts, a small roof of tiles, a fret under it and carved corners. One looks out over the river through it */
function lookout(out, x0, x1, y, z) {
  const T = { m: 'thin', s: null },
    x = (x0 + x1) / 2,
    w = x1 - x0,
    green = '#2f7a6c';
  for (const a of [x0, x1]) out.box([a, y + 1.64, z], [0.1, 1.6, 0.12], { ...T, c: C.post }), out.box([a, y + 0.9, z], [0.16, 0.1, 0.17], { ...T, c: C.post2 }); // prettier-ignore
  for (const [h, t] of [[2.27, 0.1], [1.93, 0.05], [1.3, 0.07]]) out.box([x, y + h, z], [w + (h > 2 ? 0.3 : 0), t, 0.09], { ...T, c: h > 2 ? C.post2 : C.post });
  // the fret fills all of it, from beam to beam: gold panels, green between them
  const n = 7;
  for (let i = 0; i < n; i++) out.box([x0 + ((i + 0.5) * w) / n, y + 2.087, z], [w / n - 0.05, 0.27, i % 2 ? 0.05 : 0.035], { ...T, c: i % 2 ? C.gold : green });
  for (const s of [-1, 1]) {
    // a corner like a cloud
    const e = s > 0 ? x0 + 0.05 : x1 - 0.05, P = [[0, 1.91], [0, 1.46], [0.07, 1.5], [0.09, 1.64], [0.2, 1.68], [0.24, 1.8], [0.4, 1.83], [0.42, 1.91]].map(([u, v]) => [e + s * u, y + v, z]); // prettier-ignore
    out.poly(P, { ...T, c: green, two: 1 });
    out.poly([[x - w / 2 - 0.24, y + 2.33, z + s * 0.2], [x + w / 2 + 0.24, y + 2.33, z + s * 0.2], [x + w / 2 + 0.24, y + 2.47, z], [x - w / 2 - 0.24, y + 2.47, z]], { ...T, c: s > 0 ? C.tile : C.tile2, two: 1 }); // prettier-ignore
  }
  out.rod([x - w / 2 - 0.27, y + 2.48, z], [x + w / 2 + 0.27, y + 2.48, z], 0.045, { ...T, c: C.ridge, seg: 5 });
}
// ---------- at the feet
export function feet(out) {
  const { x0, x1, z0, z1 } = FEET,
    y = Y.f;
  out.span([x0 - 0.6, y - 3, -15], [x1 + 0.6, y, z1], { m: 'ground', c: C.flag[1], s: null, skip: 'xXZy' });
  // solid in the niche and before the cliff, not inside the hill
  for (const [a, b, z] of [[-11.9, 11.9, -15], [x0 - 0.6, -11.9, 7.5], [11.9, x1 + 0.6, 5]]) out.hardBox([(a + b) / 2, y - 1.5, (z + z1) / 2], [b - a, 3, z1 - z], { s: 'stone' }); // prettier-ignore
  // its ends, and behind the blocks of the front the dark of the joints
  out.poly([[x0 - 0.6, y - 3, z1], [x1 + 0.6, y - 3, z1], [x1 + 0.6, y, z1], [x0 - 0.6, y, z1]], { m: 'wall', c: C.joint, s: null });
  out.poly([[x0 - 0.6, y - 3, 6], [x0 - 0.6, y - 3, z1], [x0 - 0.6, y, z1], [x0 - 0.6, y, 6]], { m: 'wall', c: C.step2, s: null });
  out.poly([[x1 + 0.6, y - 3, z1], [x1 + 0.6, y - 3, 6], [x1 + 0.6, y, 6], [x1 + 0.6, y, z1]], { m: 'wall', c: C.step2, s: null });
  // the front towards the river: big blocks, wet at the foot
  for (let i = 0; i < 26; i++)
    for (let j = 0; j < 3; j++) {
      const a = x0 + ((x1 - x0) * (i + (j % 2) * 0.5)) / 26,
        b = min(x1 + 0.3, a + (x1 - x0) / 26);
      flat(out, rect(a + 0.02, -1 + j * 0.8, b - 0.02, -0.22 + j * 0.8), z1 + 0.006 + 0.02 * hash(i, j), j === 0 ? C.moss : j === 1 ? mix(C.step2, C.wet, 0.6) : [C.step, C.step2, C.flag[1]][floor(hash(i, j, 3) * 3)]); // prettier-ignore
    }
  paving(out, x0, 5.0, x1, z1 - 0.34, { w: 1.12, l: 0.74, half: 1, joint: C.joint, gap: 0.035, y: y + 0.004, cs: [...C.flag, C.flag[0]], seed: 5, keep: (x, z) => !(abs(x) < 10 && z < 5.6) }); // prettier-ignore
  floorOn(out, rect(x0, z1 - 0.34, x1, z1), tone(C.step, 0.1), y + 0.012);
  floorOn(out, rect(-11.4, -14, 11.4, 5.0), C.wet, y + 0.004);
  // where rain has stood, moss has come: along the walls and round the lotus
  for (const [x, z, a, b] of [[-10.6, 6.4, 0.9, 1.6], [10.4, 10.6, 0.8, 1.4], [0, 5.9, 2.0, 0.6], [-14, 12.4, 1.6, 0.5], [-20, 11.0, 2.4, 0.4], [6, 5.8, 3.4, 0.35], [-6, 5.8, 3.4, 0.35]]) // prettier-ignore
    floorOn(out, Array.from({ length: 11 }, (_, i) => { const t = (i / 11) * 2 * PI, k = 0.8 + 0.3 * hash(i, x * 3); return [x + cos(t) * a * k, z + sin(t) * b * k]; }), C.moss, y + 0.018); // prettier-ignore
  // a soft worn way across it, where everybody walks
  floorOn(out, [[11.4, 6.4], [11.4, 8.6], [6, 11.6], [-4, 12.9], [-13, 14.2], [-16.2, 12.8], [-16.6, 9.6], [-15.2, 9.6], [-15.2, 12.0], [-12.6, 12.8], [-4, 11.4], [5, 10.2]], tone(C.flag[2], 0.18), y + 0.0135); // prettier-ignore
  // the rail over the river, open where steps go down to the water
  rail(out, [[x0 + 0.1, y, z1 - 0.18], [-17.6, y, z1 - 0.18]]);
  rail(out, [[-14.4, y, z1 - 0.18], [x1 - 0.2, y, z1 - 0.18]]);
  steps(out, z1 + 3.0, z1, Y.bed, y, -17.5, -14.5, 9, { z: 1 });
  for (const x of [-17.6, -14.4]) out.span([x - 0.14, -1, z1], [x + 0.14, 0.6, z1 + 2.2], { m: 'wall', c: C.step2, s: 'stone' }); // prettier-ignore
  // a kind low rail before the lotus: one stands here and looks up
  rail(out, [[-10.6, y, 3.2], [-10.7, y, 6.1], [-5, y, 6.7], [0, y, 6.9], [5, y, 6.7], [10.7, y, 6.1], [10.6, y, 3.2]], { h: 0.78, step: 2.2 });
  // incense, flowers and fruit that people have brought: on a table to the side, not before the middle
  offering(out, -8.4, y, 8.2);
  stoneLamp(out, -10.4, y, 9.2, 1.15);
  stoneLamp(out, -18.6, y, 14.4, 1);
  sit(out, Y.f, -21.6, 13.9, PI, { back: 0, w: 1.7, c: C.wood2 });
  sit(out, Y.f, 5.2, 14.4, PI, { back: 0, w: 1.7, c: C.wood2 });
  sit(out, Y.f, -5.6, 14.4, PI, { back: 0, w: 1.7, c: C.wood2 });
  board(out, 'feet', 10.5, y, 14.2, 2.75, 1.5);
  board(out, 'stairs', -12.5, y, 12.35, 0.15, 1.5);
  for (const [x, z, k] of [[-11, 5.4, 0.7], [-11.1, 8.6, 0.6], [10.9, 4.6, 0.8], [10.9, 11.4, 0.6], [-24.6, 11.4, 0.6]]) fern(out, x, y, z, k, { seed: x }); // prettier-ignore
}
/** a bronze burner on three feet with a few sticks of incense, a stand for candles, a bowl of oranges */
export function offering(out, x, y, z) {
  out.in(x, y, z, 0, (q) => {
    q.lathe([0, 0.34, 0], [[0.12, 0], [0.42, 0.08], [0.5, 0.26], [0.42, 0.42], [0.46, 0.5], [0.4, 0.5], [0.36, 0.42], [0.01, 0.4]], { m: 'metal', c: C.bronze, s: null, seg: 12 }); // prettier-ignore
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.5; q.rod([cos(a) * 0.3, 0.42, sin(a) * 0.3], [cos(a) * 0.36, 0, sin(a) * 0.36], 0.06, { m: 'metal', c: tone(C.bronze, -0.2), s: null, r2: 0.045 }); } // prettier-ignore
    for (const s of [-1, 1]) q.rod([s * 0.46, 0.8, 0], [s * 0.6, 1.02, 0], 0.035, { m: 'metal', c: C.bronze, s: null });
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.05 + (i % 3) * 0.1; q.rod([cos(a) * r, 0.72, sin(a) * r], [cos(a) * r * 1.2, 1.08 + 0.1 * hash(i), sin(a) * r * 1.2], 0.009, { m: 'thin', c: C.red2, s: null, seg: 3, open: 1 }); q.ball([cos(a) * r * 1.2, 1.09 + 0.1 * hash(i), sin(a) * r * 1.2], 0.014, { m: 'glow', c: '#ff9a4a', s: null, seg: 4 }); } // prettier-ignore
    q.hard({ t: 'cyl', c: q.P(0, 0.45, 0), r: 0.5, h: 0.45 }, { s: 'metal' });
  });
  (out.steam ||= []).push([...out.P(x, y + 1.1, z), 0.16, 1.5]);
}
/** a sign on two posts with a small roof. yaw: which way it looks */
export function board(out, name, x, y, z, yaw, w) {
  out.in(x, y, z, yaw, (q) => {
    const h = (w * SIGNS[name].h) / SIGNS[name].w;
    for (const s of [-1, 1]) q.box([s * (w / 2 + 0.1), 0.62 + h / 2, 0], [0.1, 1.24 + h, 0.1], { m: 'wall', c: C.post, s: null });
    q.box([0, 1.0 + h / 2, -0.03], [w + 0.12, h + 0.1, 0.05], { m: 'wall', c: C.beam, s: null });
    sign(q, name, 0, 1.0 + h / 2, 0.004, w);
    q.in(0, 0, 0, 0, (r) => roof(r, 1.16 + h, w + 0.7, 0.62, 0.26, w + 0.2, { gable: 1, lift: 0.08, rafters: 0, row: 0.2, nv: 2, hard: 0, ends: 0 }));
    q.hardBox([0, 0.7 + h / 2, 0], [w + 0.3, 1.4 + h, 0.12], { s: 'wood' });
  });
}
// ---------- the Nine Turns
export function turns(out) {
  const { n, xa, xb, land, rise, w } = TURN,
    A = xa - land, // the east end of every flight, and the west one
    B = xb + land,
    floorAt = (k) => {
      const y0 = laneY(k),
        up = k % 2 === 0 ? (x) => (A - x) / (A - B) : (x) => (x - B) / (A - B);
      return (x) => y0 + rise * max(0, min(1, up(x)));
    };
  // Gold and dark red stone at the turn onto each flight. Seen from the river, the pattern zigzags all the way down.
  for (let k = 0; k < n; k++) {
    const dir = k % 2 ? -1 : 1, x = dir > 0 ? B - 1.0 : A + 1.0, y = laneY(k + 1), z = laneZ(k);
    floorOn(out, rect(x - 0.72, z - 0.56, x + 0.72, z + 0.56), C.post, y + 0.019);
    for (const u of [-0.23, 0.18]) for (const v of [-1, 1])
      floorOn(out, [[u - 0.18, 0.31], [u + 0.03, 0.31], [u + 0.24, 0], [u + 0.03, 0]].map(([a, b]) => [x + dir * a, z + v * b]), C.gold2, y + 0.024);
  }
  for (let k = 0; k < n; k++) {
    const z = laneZ(k),
      f = floorAt(k),
      s0 = z - w / 2,
      s1 = z + w / 2,
      even = k % 2 === 0,
      [from, to] = even ? [A, B] : [B, A];
    steps(out, from, to, laneY(k), laneY(k + 1), s0, s1, TURN.steps);
    // the landing at its foot belongs to it and to the flight before
    const [l0, l1] = even ? [A, xa + 0.3] : [xb - 0.4, B],
      z1 = k ? s1 + w : s1 + 0.4,
      y = laneY(k);
    out.poly([[l0, y, z1], [l1, y, z1], [l1, y, s0], [l0, y, s0]], { m: 'ground', c: C.step2, s: 'rock' });
    if (k) paving(out, l0, s0, l1, z1, { w: 0.76, l: 0.7, cs: C.flag, joint: C.joint, gap: 0.03, y: y + 0.004, seed: k + 2 }); // the first one lies in the paving at the feet
    // the wall behind it, up to the flight above, and its parapet over the drop
    const g = k < n - 1 ? floorAt(k + 1) : () => Y.t;
    between(out, xb - 0.4, xa + 0.3, (x) => f(x) - 0.2, g, s0, k + 3, { cuts: [B, A] }); // its foot lies under the steps: no crack over the treads
    // under the first flight too: the hill, not a way in behind it
    if (!k) between(out, xb - 0.4, A, () => Y.f - 0.05, f, s1 - 0.02, 2, { cuts: [B] });
    // Stop the sloped collision at the last step. The old continuous slope left a gap below the flat landing cap.
    parapet(out, k ? from : from - 0.4, to, f, s1 - 0.1);
    const end = to + (even ? -land - 0.2 : land + 0.2), top = laneY(k + 1);
    parapet(out, to, end, f, s1 - 0.1);
    // A high open guard on the landing stops a sprint from auto-vaulting over the drop during a hairpin.
    const x = (to + end) / 2;
    lookout(out, min(to, end), max(to, end), top, s1 - 0.1);
    out.hardBox([x, top + 1.56, s1 - 0.1], [land + 0.2, 1.52, 0.2], { s: 'wood' });
    // under a parapet: its own side of the wall below shows as a course of dressed stone
    // ---- what somebody made here: hollows in the rock, a lamp at each turn, ferns where water drips
    const cx = even ? A - 1.6 : B + 1.6,
      room = g(cx) - f(cx);
    // a round picture where one turns: a top, a carp, a lotus, a crane
    const mx = even ? A + 0.72 : B - 0.72,
      round = { 0: 'turn top', 2: 'turn carp', 3: 'turn lotus', 5: 'turn crane', 6: 'turn top', 8: 'turn carp' }[k];
    if (round) sign(out, round, mx, y + (k === n - 1 ? 2.05 : 2.4), s0 + 0.012, 2.3);
    else {
      if (room > 1.7) shrine(out, cx, f(cx) + 0.95, s0 + 0.0, 0.8);
      for (const e of [0, 1, 2]) shrine(out, (even ? A - 0.2 : B + 0.2) + (even ? 1 : -1) * (0.3 + e * 0.42), y + 1.1 + (e % 2) * 0.24, s0, 0.46); // prettier-ignore
    }
    const lx = even ? xa - 0.25 : xb + 0.25;
    if (k) {
      red(out, lx + (even ? -0.3 : 0.3), y + 2.7, s0 + 0.42, 0.72);
      out.rod([lx + (even ? -0.3 : 0.3), y + 2.76, s0 - 0.14], [lx + (even ? -0.3 : 0.3), y + 2.76, s0 + 0.5], 0.03, { m: 'thin', c: C.iron, s: null }); // prettier-ignore
    }
    for (let i = 0; i < 4; i++) {
      const x = xb + (xa - xb) * hash(i, k, 7),
        h = g(x) - f(x);
      if (h > 1.2 && !(round && abs(x - mx) < 1.6)) hash(i, k, 8) < 0.6 ? fern(out, x, f(x) + h * (0.5 + 0.5 * hash(i, k)), s0 + 0.03, 0.4 + 0.3 * hash(k, i), { nx: 0, nz: 1, n: 5, seed: i }) : vines(out, x, g(x) - 0.05, s0 + 0.04, 0, 1, 1.1, h * 0.7, 4, i + k); // prettier-ignore
    }
    if (k > 1 && k % 2) tuft(out, B + 2 + hash(k) * 3, f(B + 2 + hash(k) * 3) + 0.1, s0 + 0.14, 0.26, { n: 2, m: 'thin', dabs: 0 });
  }
  // the last landing, level with the terrace
  const s0 = laneZ(n - 1) - w / 2;
  out.poly([[xb - 0.4, Y.t - 0.01, s0 + w], [B, Y.t - 0.01, s0 + w], [B, Y.t - 0.01, s0 - 0.1], [xb - 0.4, Y.t - 0.01, s0 - 0.1]], { m: 'ground', c: C.step2, s: 'rock' });
  paving(out, xb - 0.4, s0, B, s0 + w, { w: 0.76, l: 0.7, cs: C.flag, joint: C.joint, gap: 0.03, y: Y.t + 0.006, seed: 14 });
}
// ---------- the tunnel
export function tunnel(out) {
  const wide = T.z1 - T.z0,
    P = [[0.0, 0], [-0.12, 1.2], [0.1, 2.1], [0.62, 2.74], [1.4, 2.9], [2.05, 2.5], [2.5, 1.5], [2.5, 0]].map(([z, y]) => [(z * wide) / 2.5, y]), // z from T.z0, y over the floor
    X = [11.35, 12.7, 14.1, 15.6, 16.8, 17.65],
    floor = (x) => (x < 12.9 ? Y.f : x > 14.4 ? Y.g : Y.f + ((x - 12.9) / 1.5) * (Y.g - Y.f)),
    ring = (i) => P.map(([z, y], j) => { const mid = i > 0 && i < X.length - 1, e = mid && j && j < P.length - 1 ? 0.16 * (hash(i, j) - 0.35) : 0; return [X[i], floor(X[i]) + y * (1 + e * 0.5), T.z0 + wide / 2 + (z - wide / 2) * (1 + e)]; }), // prettier-ignore
    R = X.map((_, i) => ring(i));
  // solid: from corner to corner
  for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < P.length - 1; j++) out.skin([R[i][j], R[i][j + 1], R[i + 1][j + 1], R[i + 1][j]], [0, 1, 2, 0, 2, 3], { s: 'rock' }); // prettier-ignore
  // drawn: a round vault through the same corners, hewn stroke beside stroke. u: along it, from 0 to 5, v: over it, from 0 to 7
  const at = (u, v) => {
      const i = min(X.length - 2, Math.floor(u)),
        j = min(P.length - 2, Math.floor(v)),
        f = v - j,
        g = u - i,
        q = (r, k) => (j === 0 || j === P.length - 2 ? r[j][k] * (1 - f) + r[j + 1][k] * f : r[j][k] + 0.5 * f * (r[j + 1][k] - r[j - 1][k] + f * (2 * r[j - 1][k] - 5 * r[j][k] + 4 * r[j + 1][k] - r[j + 2][k] + f * (3 * (r[j][k] - r[j + 1][k]) + r[j + 2][k] - r[j - 1][k])))); // prettier-ignore
      return [0, 1, 2].map((k) => q(R[i], k) * (1 - g) + q(R[i + 1], k) * g);
    },
    V = [0, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 7],
    lamp = [15.3, Y.g + 1.5, T.z0 + 0.1];
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < V.length - 1; j++) {
      const q = [at(i / 2, V[j]), at(i / 2, V[j + 1]), at((i + 1) / 2, V[j + 1]), at((i + 1) / 2, V[j])],
        m = at((i + 0.5) / 2, (V[j] + V[j + 1]) / 2),
        d = Math.hypot(...m.map((e, k) => e - lamp[k])), // warm round the lamp, light at both ends
        g = max(0, 1 - d / 2.9),
        c = mix(mix('#5d2f42', C.rock[2], [0.55, 0.26, 0.08, 0, 0, 0, 0, 0.06, 0.2, 0.42][i]), '#d8754a', g * g * 1.1 + g * 0.15);
      out.poly(q.reverse(), { m: 'wall', c: tone(c, j % 2 ? 0.05 : -0.04), s: null });
    }
  // on both sides the river runs along with whoever walks through, in old blue paint
  for (const side of [0, 1]) {
    const on = (u, h, l) => { const [x, yy, z] = at(u, side ? 7 - h / 1.5 : h / 1.2); return [x, yy, z + (side ? -l : l)]; }, // prettier-ignore
      wave = (u) => 0.98 + 0.11 * sin(u * 3.1 + side * 2),
      band = (f, g, l, c) => { for (let i = 0; i < 18; i++) { const [a, b] = [(i * 5) / 18, ((i + 1) * 5) / 18], p = [on(a, f(a), l), on(b, f(b), l), on(b, g(b), l), on(a, g(a), l)]; out.poly(side ? p.reverse() : p, { m: 'mark', c, s: null }); } }; // prettier-ignore
    band((u) => 0.5 + 0.06 * sin(u * 2.3), wave, 0.012, '#2f6f7c');
    band((u) => wave(u) - 0.2, (u) => wave(u) - 0.13, 0.018, '#5fa3a0');
    band((u) => wave(u) - 0.045, (u) => wave(u) + 0.045, 0.018, '#f0d2a4');
  }
  // its mouths: rock dressed smooth round them
  for (const [i, s, top] of [[0, -1, Y.f + T.h + 1.0], [X.length - 1, 1, Y.g + T.h + 1.0]]) {
    const x = X[i] + s * 0.05,
      r = R[i],
      E = [[T.z0 - 0.5, r[0][1]], [T.z0 - 0.5, r[1][1]], [T.z0 - 0.5, r[2][1] + 0.7], [T.z0 - 0.4, top], [T.z0 + wide * 0.56, top], [T.z1 + 0.7, top], [T.z1 + 0.8, r[6][1]], [T.z1 + 0.7, r[7][1]]]; // prettier-ignore
    // wedge beside wedge, each cut to its place
    const O = (j) => { const a = min(P.length - 2, Math.floor(j)), f = j - a; return [0, 1].map((k) => E[a][k] * (1 - f) + E[a + 1][k] * f); }; // prettier-ignore
    for (let j = 0; j < V.length - 1; j++) {
      const [a, b] = [at(i, V[j]), at(i, V[j + 1])], [e, g] = [O(V[j]), O(V[j + 1])]; // prettier-ignore
      const q = [[X[i] - s * 0.03, a[1], a[2]], [x + s * 0.12, e[1], e[0]], [x + s * 0.12, g[1], g[0]], [X[i] - s * 0.03, b[1], b[2]]]; // prettier-ignore
      out.poly(s > 0 ? q : q.reverse(), { m: 'wall', c: [C.step2, tone(C.rock[3], 0.06), tone(C.step2, -0.12)][j % 3], s: 'rock' });
    }
    // and solid beside the way: nobody slips in between the rock and the tunnel
    for (const [a, b] of [[T.z0 - 0.55, T.z0 - 0.13], [T.z1 + 0.13, T.z1 + 0.6]]) out.hardBox([x, r[0][1] + 1.8, (a + b) / 2], [0.4, 3.6, b - a], { s: 'rock' });
  }
  // the floor, three broad steps in it
  out.poly([[11.3, Y.f + 0.0175, T.z1 + 0.1], [12.95, Y.f + 0.0175, T.z1 + 0.1], [12.95, Y.f + 0.0175, 5.9], [11.3, Y.f + 0.0175, 5.9]], { m: 'ground', c: C.wet, s: 'rock' });
  steps(out, 12.9, 14.4, Y.f, Y.g, 5.9, T.z1 + 0.1, 3);
  out.poly([[14.4, Y.g, T.z1 + 0.1], [17.7, Y.g, T.z1 + 0.1], [17.7, Y.g, 5.9], [14.4, Y.g, 5.9]], { m: 'ground', c: C.wet, s: 'rock' });
  // one lamp in a hollow, half way
  // the lamp: a small arch in the wall, and in it a flame on a saucer
  const niche = (k, l, c) => out.poly([[-0.2, -0.24], [0.2, -0.24], [0.2, 0.08], [0.13, 0.2], [0, 0.28], [-0.13, 0.2], [-0.2, 0.08]].map(([a, b]) => [15.3 + a * k, Y.g + 1.5 + b * k, 6.075 + l]), { m: 'glow', c, s: null }); // prettier-ignore
  niche(1.35, 0, '#6b3340'), niche(1, 0.006, '#ffb863');
  out.poly([[-0.05, -0.16], [0.05, -0.16], [0.06, -0.08], [0, 0.1], [-0.06, -0.08]].map(([a, b]) => [15.3 + a, Y.g + 1.5 + b, 6.09]), { m: 'glow', c: '#fff0c4', s: null }); // prettier-ignore
  out.poly([[-0.09, -0.24], [0.09, -0.24], [0.13, -0.16], [-0.13, -0.16]].map(([a, b]) => [15.3 + a, Y.g + 1.5 + b, 6.095]), { m: 'glow', c: '#a34a3a', s: null }); // prettier-ignore
  out.box([15.3, Y.g + 1.27, 6.06], [0.5, 0.06, 0.24], { m: 'thin', c: C.step2, s: null });
  pool(out, 15.3, Y.g + 0.02, 7.0, 1.4, 1.0, { a: 0.4 });
  fern(out, 11.2, Y.f + 3.1, 6.3, 0.6, { nx: -1, nz: 0 });
  vines(out, 11.1, Y.f + 3.6, 7.4, -1, 0, 1.6, 1.1, 6, 4);
  vines(out, 17.85, Y.g + 3.5, 7.2, 1, 0, 1.6, 0.9, 5, 6);
}
// ---------- the gallery: planks on beams that stick in the rock, over the water
export function gallery(out) {
  const y = G.y,
    z0 = 5.7,
    z1 = 9.7,
    x1 = 26.4;
  boards(out, 17.6, y, 26.4, y, z0, z1, { along: 'x', w: 0.26, rag: 0.04, low: 0.003, turn: 0.01 });
  boards(out, 5.75, y, 0.5, y, 23.8, x1, { w: 0.26, rag: 0.04, low: 0.006 });
  for (let i = 0; i < 6; i++) {
    const x = 18.3 + i * 1.42;
    beam(out, [x - 0.1, y - 0.32, 5.2], [x + 0.1, y - 0.07, z1 + 0.22], C.beam);
    out.rod([x, y - 0.2, z1 - 0.3], [x, -0.7, 5.9], 0.075, { m: 'wall', c: C.wood, s: null, seg: 5, open: 1 });
  }
  for (let i = 0; i < 4; i++) {
    const z = 5.0 - i * 1.42;
    beam(out, [23.4, y - 0.32, z - 0.1], [26.6, y - 0.07, z + 0.1], C.beam);
    out.rod([26.0, y - 0.2, z], [24.0, -0.7, z], 0.075, { m: 'wall', c: C.wood, s: null, seg: 5, open: 1 });
  }
  rail(out, [[17.8, y, z1 - 0.08], [26.3, y, z1 - 0.08], [26.3, y, BRIDGE.z + BRIDGE.w / 2 + 0.1]]);
  // a small roof over the middle of it: whoever is caught by rain waits here
  for (const x of [18.9, 21.1, 23.3]) column(out, x, y, z1 - 0.22, 2.55, 0.09);
  beam(out, [18.5, y + 2.45, z1 - 0.3], [23.7, y + 2.6, z1 - 0.14], C.post);
  out.in(21.1, 0, 7.1, 0, (q) => {
    q.poly([[-3, y + 2.5, 3.05], [3, y + 2.5, 3.05], [3, y + 3.3, -1.5], [-3, y + 3.3, -1.5]], { m: 'wall', c: C.beam, s: null, two: 1 });
    q.waves([-3, y + 3.36, -1.5], [6, 0, 0], [0, -0.8, 4.55], { pitch: 0.3, deep: 0.05, cols: [C.tile, C.tile2] });
    q.skin([[-3, y + 2.56, 3.05], [3, y + 2.56, 3.05], [3, y + 3.36, -1.5], [-3, y + 3.36, -1.5]], [0, 1, 2, 0, 2, 3], { s: 'tile' });
    for (let i = 0; i < 9; i++) q.rod([-2.8 + i * 0.7, y + 2.46, 3.0], [-2.8 + i * 0.7, y + 3.2, -1.3], 0.035, { m: 'thin', c: C.post, s: null, seg: 4, open: 1 }); // prettier-ignore
  });
  for (const x of [20, 22.2]) red(out, x, y + 2.36, z1 - 0.4, 0.86);
  sit(out, Y.g, 22.2, 6.15, 0, { back: 0, w: 1.6, c: C.wood2 });
  sign(out, 'cliff', 19.4, y + 1.55, 6.12, 0.62, { board: C.beam });
  for (const x of [19.17, 19.63]) out.box([x, y + 0.8, 6.1], [0.05, 1.62, 0.05], { m: 'wall', c: C.post, s: null, skip: 'y' });
  out.in(22.3, y + 2.06, 6.2, 0, (q) => hewn(q, 'spin', 1.72)); // one word as tall as whoever reads it
  for (const [x, k] of [[18.2, 0.5], [20.3, 0.36], [23.6, 0.5]]) fern(out, x, y + 0.02, 6.0, k, { nx: 0, nz: 1, seed: x });
  vines(out, 22.8, y + 4.6, 5.9, 0, 1, 2.2, 1.6, 6, 8);
  vines(out, 18.2, y + 5.4, 6.0, 0, 1, 1.4, 2.8, 5, 9);
  // the end of the way: a bar across, and behind it the old planks
  board(out, 'closed', 24.5, y, 0.62, 0.12, 1.1);
  out.rod([25.1, y + 0.62, 0.55], [26.3, y + 0.62, 0.55], 0.045, { m: 'wall', c: C.red, s: 'wood' });
  beam(out, [26.2, y, 0.45], [26.36, y + 0.86, 0.62], C.post);
}
// ---------- what is left of the old plank road
export function old(out) {
  const X0 = 23.6,
    X1 = 26.0;
  OLD.forEach(([k, z0, y0, z1, y1], i) => {
    const s = Math.sign(z1 - z0),
      L = abs(z1 - z0),
      at = (t) => [z0 + (z1 - z0) * t, y0 + (y1 - y0) * t];
    if (k === 'p') {
      boards(out, z0, y0, z1, y1, X0, X1, { rag: 0.22, turn: 0.12, w: 0.3, cs: [C.wood, C.wood2, tone(C.wood, -0.12), '#94655a', C.wood], gone: (j, n) => j > 1 && j < n - 2 && hash(j, i) < 0.13 }); // prettier-ignore
      const n = max(2, round(L / 1.5) + 1);
      for (let j = 0; j < n; j++) {
        const [z, y] = at((j + 0.12) / (n - 0.76));
        beam(out, [23.2, y - 0.32, z - 0.1], [X1 + 0.28, y - 0.08, z + 0.1], C.beam);
        out.rod([X1 - 0.1, y - 0.24, z], [23.9, y - 1.7, z], 0.06, { m: 'wall', c: C.wood, s: null, seg: 5, open: 1 });
      }
      // a rope instead of a rail, where there still is one
      if (i % 2 === 0) cable(out, [X1, y0 + 0.9, z0 + s * 0.3], [X1, y1 + 0.9, z1 - s * 0.3], 0.16, { r: 0.022, c: C.pale2, n: 6 });
      for (const t of [0.06, 0.94]) if (i % 2 === 0) { const [z, y] = at(t); out.rod([X1, y - 0.1, z], [X1 + 0.03, y + 0.96, z], 0.05, { m: 'wall', c: C.wood, s: null, seg: 5 }); } // prettier-ignore
    } else if (k === 'b') {
      const n = round(L / 0.86) + 1;
      for (let j = 0; j < n; j++) {
        const [z, y] = at(j / (n - 1));
        out.box([24.75, y - 0.13, z], [2.5, 0.26, 0.42], { m: 'wall', c: j % 2 ? C.wood : C.wood2, s: 'wood', yaw: 0.05 * (j % 2 ? 1 : -1) });
        out.box([26.01, y - 0.13, z], [0.03, 0.2, 0.34], { m: 'thin', c: C.pale2, s: null });
      }
    } else if (k === 'l') {
      const a = min(z0, z1),
        b = max(z0, z1);
      out.box([24.6, y0 - 0.45, (a + b) / 2], [2.8, 0.9, b - a], { m: 'wall', c: C.rock[i % 5], s: 'rock' });
      out.poly([[25.99, y0 + 0.004, a], [23.2, y0 + 0.004, a], [23.2, y0 + 0.004, b], [25.99, y0 + 0.004, b]], { m: 'ground', c: C.moss2, s: null });
      for (const z of [a, b]) out.poly([[26.0, y0 - 0.9, a], [26.0, y0 - 0.9, b], [24.2, y0 - 2.4, (a + b) / 2]], { m: 'wall', c: C.rock[(i + 2) % 5], s: null, two: 1 }); // prettier-ignore
      fern(out, 24.7, y0, (a + b) / 2 + s * 0.4, 0.5, { nx: 1, nz: 0, n: 5 });
      vines(out, 26.02, y0 - 0.05, (a + b) / 2, 1, 0, b - a, 1.8, 6, i);
    } else {
      steps(out, z0, z1, y0, y1, 23.2, 25.9, 16, { z: 1 });
      rail(out, [[25.85, y0, z0 - 0.3], [25.85, y1, z1]], { c: C.wood, c2: C.wood2 });
    }
  });
  // the hollow where one rests: a mat, a jar of water, a broom. Somebody still comes up here
  const y = 30.8;
  stoneLamp(out, 24.85, y, -13.6, 0.72);
  out.lathe([24.75, y, -15.3], [[0.14, 0], [0.24, 0.16], [0.22, 0.34], [0.12, 0.42], [0.14, 0.47], [0.1, 0.47], [0.01, 0.4]], { m: 'wall', c: C.wood, s: null, seg: 9 }); // prettier-ignore
}
export { between, parapet, shrine };
