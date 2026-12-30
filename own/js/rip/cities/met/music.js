// THE MUSIC ROOM: instruments from many parts of the world, each on its own light. Deep green, few big things, lit. Pure, runs in node.
// All of them are kinds of things, drawn from nothing: no single piece of any house is copied. Upper floor, y counts from U inside in().
import { tone, rect, flat, disc, floorOn, dice, pool, mix } from '../kit/draw.js';
import { C } from './look.js';
import { U, ROOMS } from './plan.js';
import { onWall, face } from './shell.js';
import { W, mot, curve } from './clay.js';
import { label, bench, niche, hanging, cased, plinth } from './stuff.js';
const { PI, sin, cos, sqrt, min, max } = Math,
  WOOD = '#b8683c',
  DARKW = '#6a3438',
  RED = '#c8323c',
  GOLD = '#e6ae4e',
  BRASS = W('#f0b84e'),
  WALL = '#1d5a5c',
  THIN = (c, r) => ({ m: 'thin', c, s: null, seg: 4, open: 1, ...r });
/** a low stage with a lit edge, and light on it */
function stage(out, x, z, w, d, c = '#8a4038') {
  out.span([x - w / 2, U, z - d / 2], [x + w / 2, U + 0.14, z + d / 2], W(tone(c, -0.25), { cap: c, skip: 'y' }));
  floorOn(out, rect(x - w / 2 + 0.1, z - d / 2 + 0.1, x + w / 2 - 0.1, z + d / 2 - 0.1), tone(c, 0.14), U + 0.146);
  out.hardBox([x, U + 0.07, z], [w, 0.14, d], { s: 'wood' });
  pool(out, x, U + 0.155, z, w * 0.46, d * 0.46, { c: '#ffd08a', a: 0.42 });
  return U + 0.14;
}
/** a flat shape lying down: x z corners, from y0 up to y1 */
function flatBox(q, P, y0, y1, c, cap) {
  const m = P.reduce((s, p) => [s[0] + p[0] / P.length, s[1] + p[1] / P.length], [0, 0]);
  face(q, P.map(([x, z]) => [x, y1, z]), [m[0], y1 + 9, m[1]], cap); // prettier-ignore
  P.forEach(([x, z], i) => { const [u, v] = P[(i + 1) % P.length]; face(q, [[x, y0, z], [u, y0, v], [u, y1, v], [x, y1, z]], [(x + u) / 2 + (v - z) * 9, y0, (z + v) / 2 - (u - x) * 9].map((k, j) => (j === 1 ? y0 : outward(m, x, z, u, v)[j ? 1 : 0])), c); }); // prettier-ignore
}
const outward = (m, x, z, u, v) => [(x + u) / 2 + ((x + u) / 2 - m[0]) * 20, (z + v) / 2 + ((z + v) / 2 - m[1]) * 20];
/** the harpsichord: red and gold, its lid up, a garden painted inside it. The keys are at z 0, the tail at -2.3 */
export function harpsichord(q) {
  const S = [[-0.5, 0], [-0.5, -2.3], [-0.22, -2.3], [-0.06, -1.9], [0.08, -1.35], [0.3, -0.95], [0.5, -0.75], [0.5, 0]]; // prettier-ignore
  const y0 = 0.72, y1 = 0.98; // prettier-ignore
  flatBox(q, S, y0, y1, RED, '#f0cf94');
  // a gilded line round the case, and tops that spin along it
  q.span([-0.506, y0 + 0.05, -2.29], [-0.503, y0 + 0.075, -0.01], W(GOLD, { skip: 'yYzZX' }));
  q.in(-0.505, y0, -1.15, -PI / 2, (e) => { for (let i = 0; i < 9; i++) mot(e, i % 2 ? 'lotus' : 'top', -0.98 + i * 0.245, 0.06, 0.15, 0.004, [GOLD, '#ffe0a0', GOLD]); }); // prettier-ignore
  // the strings on the sounding board, the bridge
  for (let i = 0; i < 16; i++) { const x = -0.42 + i * 0.055, far = x < -0.22 ? -2.15 : x < -0.06 ? -1.8 : x < 0.1 ? -1.25 : -0.9; q.poly([[x, y1 + 0.006, -0.42], [x + 0.008, y1 + 0.006, -0.42], [x + 0.008, y1 + 0.006, far], [x, y1 + 0.006, far]], { m: 'mark', c: '#a8683c', s: null }); } // prettier-ignore
  floorOn(q, disc(-0.12, -1.0, 0.1, 14), DARKW, y1 + 0.007), floorOn(q, disc(-0.12, -1.0, 0.075, 14), GOLD, y1 + 0.01);
  // the keys: two rows, black with white between
  for (const [y, z, d] of [[y0 + 0.1, 0.0, 0.17], [y0 + 0.17, -0.15, 0.15]]) {
    q.span([-0.46, y - 0.05, z - d], [0.46, y - 0.012, z + 0.02], W(DARKW));
    for (let i = 0; i < 22; i++) q.span([-0.45 + i * 0.041, y - 0.012, z - d], [-0.45 + i * 0.041 + 0.037, y, z + 0.015], W('#4a2a48', { cap: '#5a3654', skip: 'y' }));
    for (let i = 0; i < 21; i++) if (i % 7 !== 2 && i % 7 !== 6) q.span([-0.421 + i * 0.041, y, z - d], [-0.421 + i * 0.041 + 0.02, y + 0.014, z - 0.05], W('#fff1d6', { skip: 'y' })); // prettier-ignore
  }
  q.span([-0.5, y0, -0.36], [0.5, y1 + 0.05, -0.31], W(RED, { cap: GOLD }));
  // the lid: hinged on the long side. L(u, v): u across, v along the tail
  const a = 1.05, L = (u, v, e = 0) => [-0.5 + cos(a) * u - sin(a) * e, y1 + sin(a) * u + cos(a) * e, v]; // prettier-ignore
  const T = S.map(([x, z]) => [x + 0.5, z]); // prettier-ignore
  face(q, T.map(([u, v]) => L(u, v)), [6, 1, -1], '#f3d9a0'), face(q, T.map(([u, v]) => L(u, v, 0.03)), [-6, 6, -1], RED); // prettier-ignore
  const on = (P, c, e) => face(q, P.map(([u, v]) => L(u, v, -e)), [6, 1, -1], c); // prettier-ignore
  on([[0.06, -0.06], [0.94, -0.06], [0.94, -0.72], [0.74, -0.92], [0.5, -1.33], [0.36, -1.86], [0.24, -2.22], [0.06, -2.22]], '#a9d3dc', 0.006); // prettier-ignore
  on([[0.06, -0.06], [0.4, -0.06], [0.46, -0.5], [0.34, -0.9], [0.4, -1.3], [0.28, -1.8], [0.2, -2.2], [0.06, -2.22]], '#7fae6a', 0.011), on([[0.06, -0.06], [0.22, -0.06], [0.2, -0.6], [0.26, -1.1], [0.14, -1.6], [0.16, -2.2], [0.06, -2.22]], '#4f8a5a', 0.016); // prettier-ignore
  for (const [u, v, r, c] of [[0.52, -0.3, 0.12, '#3f7f52'], [0.44, -1.02, 0.1, '#3f7f52'], [0.33, -1.62, 0.08, '#4f8f5a']]) on(disc(0, 0, r, 9).map(([x, y]) => [u + y, v + x]), c, 0.021); // prettier-ignore
  on(disc(0, 0, 0.07, 12).map(([x, y]) => [0.78 + y, v0 + x]), '#fff1c0', 0.021);
  q.rod([0.36, y1, -0.8], [-0.5 + cos(a) * 0.82, y1 + sin(a) * 0.82, -0.8], 0.012, THIN(GOLD));
  // the desk for the notes, seven turned legs
  q.poly([[-0.3, y1 + 0.05, -0.34], [0.3, y1 + 0.05, -0.34], [0.3, y1 + 0.36, -0.44], [-0.3, y1 + 0.36, -0.44]], W(GOLD, { two: 1 })), q.poly([[-0.2, y1 + 0.07, -0.338], [0.18, y1 + 0.07, -0.338], [0.18, y1 + 0.31, -0.416], [-0.2, y1 + 0.31, -0.416]], W('#fff8e6')); // prettier-ignore
  for (const [x, z] of [[-0.42, -0.08], [0.42, -0.08], [-0.42, -0.8], [0.4, -0.72], [-0.42, -1.5], [0.0, -1.5], [-0.36, -2.18]]) q.lathe([x, 0, z], [[0.05, 0], [0.03, 0.06], [0.055, 0.2], [0.03, 0.34], [0.06, 0.52], [0.045, 0.72]], W(GOLD, { seg: 8 })); // prettier-ignore
  q.span([-0.44, 0.1, -2.2], [-0.4, 0.15, -0.08], W(RED)), q.span([-0.42, 0.1, -0.1], [0.42, 0.15, -0.06], W(RED));
  q.hardBox([0, 0.5, -0.5], [1.0, 1.0, 1.0], { s: 'wood' }), q.hardBox([-0.2, 0.5, -1.6], [0.62, 1.0, 1.4], { s: 'wood' });
}
const v0 = -0.4;
/** a harp h high: the hollow back, the curved neck, the post, its strings. Looks along x */
export function harp(q, h, c, o = {}) {
  const P = (t) => [-0.36 * h + 0.17 * h * t, 0.08 * h + 0.86 * h * t], // up the back
    N = (t) => [-0.19 * h + 0.53 * h * t, 0.94 * h - 0.17 * h * sin(t * 2.4) + 0.08 * h * t], // along the neck
    t = 0.055 * h;
  q.prism([[-0.43 * h, 0.06 * h], [-0.31 * h, 0.06 * h], [-0.17 * h, 0.93 * h], [-0.23 * h, 0.96 * h]], -t, t, W(c)); // prettier-ignore
  for (let i = 0; i < 7; i++) { const [a, b] = [N(i / 7), N((i + 1) / 7)]; q.prism([[a[0], a[1] - 0.035 * h], [b[0], b[1] - 0.035 * h], [b[0], b[1] + 0.035 * h], [a[0], a[1] + 0.035 * h]], -t * 0.6, t * 0.6, W(tone(c, i % 2 ? 0.06 : 0))); } // prettier-ignore
  if (o.post !== 0) q.tube([[-0.34 * h, 0.05 * h, 0], [0.1 * h, 0.1 * h, 0], [0.33 * h, 0.4 * h, 0], N(1).concat(0)], 0.03 * h, W(c, { seg: 7 })); // prettier-ignore
  q.span([-0.46 * h, 0, -0.13 * h], [-0.02 * h, 0.07 * h, 0.13 * h], W(tone(c, -0.25)));
  for (let i = 0; i < 13; i++) { const u = (i + 0.7) / 14, a = P(u), b = N(u); q.rod([a[0] + 0.05 * h, a[1], 0], [b[0], b[1] - 0.03 * h, 0], 0.0035 * h + 0.002, THIN(i % 7 === 0 ? RED : '#fff3d6')); } // prettier-ignore
  q.ball([0.34 * h, 1.0 * h - 0.04 * h, 0], 0.045 * h, W(GOLD, { seg: 8, rings: 6 })), flat(q, disc(-0.3 * h, 0.4 * h, 0.03 * h, 10), t + 0.004, GOLD); // prettier-ignore
  q.hardBox([-0.04 * h, h / 2, 0], [0.74 * h, h, 0.26 * h], { s: 'wood' });
}
/** strings of the world, flat on a front, foot at x y, h high: how wide the belly is at t 0 .. 1 of its length, how long the neck */
const SHAPE = {
  fiddle: { l: 0.56, w: 0.33, f: (t) => 0.92 - 0.42 * sin(PI * min(1, max(0, (t - 0.28) / 0.44))) - 0.16 * t, hole: 0 },
  lute: { l: 0.6, w: 0.4, f: (t) => (t < 0.35 ? 1 : 1 - 0.86 * ((t - 0.35) / 0.65) ** 1.4), hole: 1 },
  moon: { l: 0.44, w: 0.44, f: () => 1, hole: 1 },
  gourd: { l: 0.4, w: 0.42, f: (t) => 1 - 0.2 * t, hole: 0 },
  three: { l: 0.46, w: 0.5, f: (t) => 1.25 - 1.15 * t, hole: 1 },
  long: { l: 0.34, w: 0.22, f: (t) => 1 - 0.35 * t, hole: 0 },
};
export function strings(q, x, y, h, kind, c, o = {}) {
  const { l, w, f, hole } = SHAPE[kind], z = o.z || 0.02, d = 0.07 * h, L = l * h, half = (w * h) / 2, // prettier-ignore
    side = Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [half * f(t) * sqrt(max(0.02, 1 - (2 * t - 1) ** (kind === 'three' ? 12 : 4))), y + L * t]; }), // prettier-ignore
    B = [...side.map(([u, v]) => [x + u, v]), ...side.map(([u, v]) => [x - u, v]).reverse()];
  q.prism(B, z, z + d, W(tone(c, -0.22))), flat(q, B.map(([u, v]) => [x + (u - x) * 0.93, y + L / 2 + (v - y - L / 2) * 0.95]), z + d + 0.004, c); // prettier-ignore
  const n0 = y + L * 0.72, n1 = y + h * 0.9; // prettier-ignore
  q.span([x - 0.022 * h, n0, z + d], [x + 0.022 * h, n1, z + d + 0.02 * h], W(o.neck || DARKW));
  q.prism([[x - 0.028 * h, n1], [x + 0.028 * h, n1], [x + 0.045 * h, y + h], [x - 0.045 * h, y + h]], z + d * 0.5, z + d + 0.02 * h, W(tone(o.neck || DARKW, 0.12))); // prettier-ignore
  for (const s of [-1, 1]) for (const k of [0.3, 0.7]) q.span([x + s * 0.045 * h - 0.02 * h, n1 + h * 0.1 * k - 0.008 * h, z + d * 0.7], [x + s * 0.045 * h + 0.02 * h, n1 + h * 0.1 * k + 0.008 * h, z + d], W(GOLD)); // prettier-ignore
  if (hole) flat(q, disc(x, y + L * 0.56, 0.05 * h, 12), z + d + 0.008, DARKW), flat(q, disc(x, y + L * 0.56, 0.03 * h, 10), z + d + 0.011, tone(c, -0.3)); // prettier-ignore
  else for (const s of [-1, 1]) flat(q, rect(x + s * 0.07 * h - 0.008 * h, y + L * 0.36, x + s * 0.07 * h + 0.008 * h, y + L * 0.58), z + d + 0.008, DARKW); // prettier-ignore
  flat(q, rect(x - 0.05 * h, y + L * 0.24, x + 0.05 * h, y + L * 0.29), z + d + 0.01, DARKW);
  for (const u of [-0.012, 0, 0.012]) q.poly([[x + u * h - 0.002, y + L * 0.27, z + d + 0.024 * h], [x + u * h + 0.002, y + L * 0.27, z + d + 0.024 * h], [x + u * h + 0.002, n1, z + d + 0.024 * h], [x + u * h - 0.002, n1, z + d + 0.024 * h]], { m: 'mark', c: '#fff3d6', s: null }); // prettier-ignore
}
/** a drum on the floor: r at top and foot, h high, cords and a skin */
function drum(q, x, z, r, h, c, o = {}) {
  const w = o.waist ?? 1.12, y = o.y || 0, R = [[r * (o.foot ?? 0.9), 0], [r * w, h * 0.45], [r, h]]; // prettier-ignore
  q.lathe([x, y, z], [...R, [r * 0.98, h + 0.012, '#fff0d0'], [0, h + 0.014]], W(c, { seg: 16 }));
  q.lathe([x, y, z], [[r * 1.02, h - 0.09], [r * 1.05, h - 0.06], [r * 1.02, h - 0.02]], W(o.c2 || GOLD, { seg: 16 }));
  const n = o.cords || 10;
  for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, b = ((i + 0.5) / n) * 2 * PI, k = w * r * 1.015, p = (t, e, v) => [x + sin(t) * e, y + v, z + cos(t) * e]; for (const t of [a, a + (2 * PI) / n]) q.rod(p(t, r * 1.03, h - 0.08), p(b, k, h * 0.45), 0.007, THIN('#fff1d6')); } // prettier-ignore
  q.hard({ t: 'cyl', c: q.P(x, y + h / 2, z), r: r * 1.05, h: h / 2 }, { s: 'wood' });
}
/** a big round plate of bronze that hangs in a frame. Looks along z */
export function gong(q, x, y, r, z = 0) {
  q.prism(disc(x, y, r, 24), z - 0.05, z + 0.05, { m: 'metal', c: '#c9853a', s: null });
  for (const s of [-1, 1]) q.in(x, y, z, s < 0 ? PI : 0, (e) => { [[0.9, '#e0a248'], [0.62, '#b8702f'], [0.56, '#d9963f'], [0.22, '#ffd27a']].forEach(([k, c], i) => flat(e, disc(0, 0, r * k, 24), 0.054 + i * 0.004, c)); }); // prettier-ignore
}
/** a horn along points, wide at its end */
const horn = (q, P, r0, r1, k = 1, c = BRASS) => { P.slice(1).forEach((p, i) => q.rod(P[i], p, r0 * k, { ...c, seg: 7, open: 1 })); const a = P.at(-1), b = P.at(-2), l = Math.hypot(...a.map((v, i) => v - b[i])), u = a.map((v, i) => (v - b[i]) / l); q.rod(a, a.map((v, i) => v + u[i] * r1 * 1.3), r0 * k, { ...c, r2: r1, seg: 12 }); }; // prettier-ignore
const ringOf = (x, y, z, R, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [x + cos(a) * R, y + sin(a) * R, z]; }); // prettier-ignore
export function musicThings(out) {
  const r = ROOMS.music, d = dice(5); // prettier-ignore
  // boards of dark wood, laid like a woven mat; a long carpet through the middle
  floorOn(out, rect(r.x0, r.z0, r.x1, r.z1), '#5f3340', U + 0.003);
  for (let i = 0; i < 26; i++) for (let j = 0; j < 12; j++) { const x = r.x0 + i, z = r.z0 + j; for (let k = 0; k < 3; k++) if ((i * 5 + j * 3 + k) % 4 < 2) floorOn(out, (i + j) % 2 ? rect(x + 0.02, z + k / 3 + 0.015, x + 0.98, z + (k + 1) / 3 - 0.015) : rect(x + k / 3 + 0.015, z + 0.02, x + (k + 1) / 3 - 0.015, z + 0.98), ['#6f3d42', '#7d4844'][(i + k) % 2], U + 0.007); } // prettier-ignore
  floorOn(out, rect(-1.3, r.z0, 1.3, r.z1), '#1f7a74', U + 0.012), [-1.2, 1.12].forEach((x) => floorOn(out, rect(x, r.z0, x + 0.08, r.z1), GOLD, U + 0.016)); // prettier-ignore
  for (let i = 0; i < 9; i++) { const z = r.z1 - 0.9 - i * 1.27; floorOn(out, disc(0, z, 0.36, 16), i % 2 ? RED : GOLD, U + 0.016), floorOn(out, disc(0, z, 0.2, 14), '#1f7a74', U + 0.02), floorOn(out, disc(0, z, 0.09, 10), '#fff1d6', U + 0.024); } // prettier-ignore
  // 1. west: the harpsichord, a stool before it
  let y = stage(out, -8.7, -30.5, 3.2, 3.9);
  out.in(-8.9, y, -29.5, 0.16, harpsichord);
  out.in(-8.75, y, -28.95, 0.16, (q) => { q.span([-0.32, 0.42, -0.16], [0.32, 0.5, 0.16], W(RED, { cap: tone(RED, 0.15) })); for (const a of [-0.27, 0.27]) for (const b of [-0.12, 0.12]) q.rod([a, 0, b], [a, 0.42, b], 0.022, W(GOLD, { seg: 6 })); q.hardBox([0, 0.25, 0], [0.66, 0.5, 0.34], { s: 'wood' }); }); // prettier-ignore
  label(out, -6.85, U, -30.6, PI / 2);
  // 2. east: three harps
  y = stage(out, 8.7, -31.2, 3.6, 1.9, '#2a6f78');
  out.in(7.6, y, -31.35, 0.35, (q) => harp(q, 1.9, GOLD)), out.in(9.1, y, -31.5, -0.2, (q) => harp(q, 1.35, '#c2503a')), out.in(9.95, y, -30.8, 0.2, (q) => harp(q, 0.85, '#e8c078')); // prettier-ignore
  label(out, 8.6, U, -29.95);
  // 3. the far corners: gongs in the west, drums in the east
  y = stage(out, -11.6, -34.9, 2.4, 3.6, '#7a3a5a');
  out.in(-11.9, y, -34.4, PI / 2, (q) => {
    for (const s of [-1, 1]) q.span([s * 0.98 - 0.06, 0, -0.07], [s * 0.98 + 0.06, 2.25, 0.07], W(RED, { skip: 'y' })), q.span([s * 0.98 - 0.12, 0, -0.42], [s * 0.98 + 0.12, 0.1, 0.42], W(tone(RED, -0.25), { skip: 'y' })); // prettier-ignore
    q.span([-1.25, 2.2, -0.08], [1.25, 2.34, 0.08], W(RED, { cap: tone(RED, 0.2) })), q.span([-1.35, 2.34, -0.12], [1.35, 2.4, 0.12], W(GOLD));
    q.hardBox([0, 1.2, 0], [2.2, 2.4, 0.3], { s: 'wood' });
  }); // prettier-ignore
  out.in(-11.3, y, -36.35, 0.5, (q) => { q.span([-0.75, 0.32, -0.2], [0.75, 0.46, 0.2], W(DARKW, { cap: WOOD })); for (const s of [-1, 1]) q.span([s * 0.65 - 0.05, 0, -0.18], [s * 0.65 + 0.05, 0.32, 0.18], W(DARKW)); for (let i = 0; i < 5; i++) q.lathe([-0.56 + i * 0.28, 0.46, 0], [[0.12 - i * 0.008, 0], [0.13 - i * 0.008, 0.07], [0.05, 0.11], [0.045, 0.14], [0, 0.145]], { ...BRASS, seg: 12 }); q.hardBox([0, 0.3, 0], [1.5, 0.6, 0.4], { s: 'wood' }); }); // prettier-ignore
  y = stage(out, 11.6, -34.8, 2.4, 3.8, '#a85a34');
  out.in(11.7, y, -34.8, -PI / 2, (q) => {
    // a barrel as big as a table, lying in its cradle, its skin towards you
    q.in(-0.2, 0, -0.25, 0, (e) => {
      const L = [[0.6, -0.55], [0.72, 0], [0.6, 0.55]]; // prettier-ignore
      for (let i = 0; i < 2; i++) for (let k = 0; k < 18; k++) { const a = (k / 18) * 2 * PI, b = ((k + 1) / 18) * 2 * PI, p = (t, [R, z]) => [cos(t) * R, 1.0 + sin(t) * R, z]; face(e, [p(a, L[i]), p(b, L[i]), p(b, L[i + 1]), p(a, L[i + 1])], [cos((a + b) / 2) * 9, 1 + sin((a + b) / 2) * 9, 0], k % 2 ? RED : tone(RED, -0.12)); } // prettier-ignore
      flat(e, disc(0, 1.0, 0.6, 24), 0.552, '#c98a3a'), flat(e, disc(0, 1.0, 0.54, 24), 0.558, '#fff0d0'), [0, 1, 2].forEach((i) => flat(e, disc(cos(i * 2.094 + PI / 2) * 0.17, 1.0 + sin(i * 2.094 + PI / 2) * 0.17, 0.13, 14), 0.563, ['#2f6f88', RED, GOLD][i])); // prettier-ignore
      for (let k = 0; k < 18; k++) { const a = (k / 18) * 2 * PI; e.ball([cos(a) * 0.585, 1 + sin(a) * 0.585, 0.56], 0.02, W(GOLD, { seg: 6, rings: 4 })); } // prettier-ignore
      for (const s of [-0.36, 0.36]) e.prism([[-0.62, 0], [0.62, 0], [0.5, 0.52], [0.34, 0.4], [-0.34, 0.4], [-0.5, 0.52]], s - 0.05, s + 0.05, W(DARKW)); // prettier-ignore
      e.hardBox([0, 0.85, -0.22], [1.3, 1.7, 1.54], { s: 'wood' }); // as far as the wall
    });
    drum(q, 1.15, 0.2, 0.24, 0.72, '#b5663a', { waist: 0.62, foot: 0.7, c2: '#2f6f88' }), drum(q, 1.5, -0.5, 0.2, 0.56, '#7a4a8a', { waist: 0.68, foot: 0.75 }); // prettier-ignore
    drum(q, -1.35, 0.25, 0.32, 0.36, '#c9853a', { waist: 1.0, foot: 0.4, c2: RED }), drum(q, -1.5, -0.55, 0.24, 0.3, '#c9853a', { waist: 1.0, foot: 0.4, c2: RED }); // prettier-ignore
  });
  // Inlaid keys lead from the runner to the playable instrument. On the
  // five-wing course this is where the line turns back toward the carpet.
  for (const [i, c] of ['#9a62c8', '#3f8fd8', '#3fae7a', '#ffd34f', '#ff9a3c', '#e8443f'].entries()) {
    const x = 1.72 + i * 0.54, z = -29.65 + i * 0.09, h = 0.24 + i * 0.035;
    floorOn(out, rect(x - 0.2, z - h, x + 0.2, z + h), GOLD, U + 0.012);
    floorOn(out, rect(x - 0.16, z - h + 0.04, x + 0.16, z + h - 0.04), c, U + 0.016);
  }
  // 4. in the open: bars of wood over gourds, and a seat to listen from
  y = stage(out, 5.6, -27.6, 2.6, 1.5, '#8a4038');
  out.in(5.6, y, -27.6, PI, (q) => {
    for (const z of [-0.2, 0.2]) q.span([-1.0, 0.62, z - 0.03], [1.0, 0.68, z + 0.03], W(DARKW));
    for (const s of [-1, 1]) for (const z of [-0.2, 0.2]) q.rod([s * 0.92, 0, z * 1.4], [s * 0.88, 0.62, z], 0.025, W(DARKW, { seg: 6 }));
    // The bars move when tapped. Under each hangs a gourd, the lower the note the bigger
    for (let i = 0; i < 6; i++) q.lathe([-0.825 + i * 0.33, 0.62 - 0.3 + i * 0.01, 0], [[0.02, 0], [0.12 - i * 0.008, 0.1], [0.1 - i * 0.006, 0.22], [0.06, 0.29 - i * 0.01]], W(i % 2 ? '#d9a050' : '#c98a44', { seg: 9 }));
    q.hardBox([0, 0.38, 0], [2.0, 0.76, 0.72], { s: 'wood' });
  });
  bench(out, -4.4, -28.0, PI / 2 + 0.0, 2.0, RED, { y: U }), bench(out, 4.6, -34.2, PI / 2, 2.0, GOLD, { y: U });
  // the sun through the roof, on the boards
  for (const x of [-7.3, 0.7, 7.3]) for (const k of [0, 1]) { const a = x - 1.5 + k * 1.6, P = [[a, -31.6], [a + 1.4, -31.6], [a + 1.9, -29.2], [a + 0.5, -29.2]]; (out.pools ||= []).push({ P: P.map(([u, v]) => out.P(u, U + 0.03, v)), c: '#ffe2a8', a: 0.3 }); } // prettier-ignore
  // small things in glass: whistles that are animals, bells, a box that plays by itself
  cased(out, -4.1, -32.0, PI / 2, [1.7, 0.85, 0.95, 1.7], (q, v) => {
    [['goose', '#e0a050'], ['fish', '#4fa0b8'], ['owl', '#c2503a'], ['cat', '#8a6fa8']].forEach(([n, c], i) => { const x = -0.6 + i * 0.4; q.span([x - 0.13, v, -0.1], [x + 0.13, v + 0.05, 0.1], W(DARKW, { cap: '#8a4a48' })), q.in(x, v + 0.05, 0, 0, (e) => { for (const t of [0, PI]) e.in(0, 0, 0, t, (g) => mot(g, n, 0, 0, 0.32, 0.03, [c, tone(c, 0.3), tone(c, -0.35)], { flip: t > 0 })); }); }); // prettier-ignore
    for (let i = 0; i < 6; i++) q.lathe([-0.62 + i * 0.2, v, 0.28], [[0.07 - i * 0.006, 0], [0.05 - i * 0.004, 0.09], [0.02, 0.13], [0, 0.135]], { ...BRASS, seg: 10 });
  }, { y: U, c: '#143f44', cloth: '#f6d9a8' }); // prettier-ignore
  cased(out, 4.4, -31.4, PI / 2, [1.5, 0.85, 0.95, 1.65], (q, v) => {
    q.span([-0.6, v, -0.22], [-0.05, v + 0.2, 0.2], W(RED, { cap: DARKW })), q.poly([[-0.6, v + 0.2, -0.22], [-0.05, v + 0.2, -0.22], [-0.05, v + 0.5, -0.34], [-0.6, v + 0.5, -0.34]], W('#f0cf94', { two: 1 })), q.rod([-0.52, v + 0.24, -0.02], [-0.13, v + 0.24, -0.02], 0.05, { ...BRASS, seg: 10 }); // prettier-ignore
    q.lathe([-0.32, v + 0.3, -0.02], [[0.015, 0], [0.07, 0.06], [0.08, 0.09], [0.02, 0.12], [0.01, 0.17], [0, 0.18]], W('#3fa0c0', { seg: 10 }));
    for (let i = 0; i < 3; i++) { const x = 0.18 + i * 0.22; q.span([x - 0.08, v, -0.12], [x + 0.08, v + 0.07, 0.14], W(['#c98a4a', '#7a4a8a', '#5f8f5a'][i])); for (let j = 0; j < 5; j++) q.span([x - 0.066 + j * 0.029, v + 0.074, -0.06], [x - 0.046 + j * 0.029, v + 0.082, 0.1 - Math.abs(j - 2) * 0.02], BRASS); } // prettier-ignore
  }, { y: U, c: '#143f44', cloth: '#f6d9a8' }); // prettier-ignore
  // the deepest voice of all, taller than a grown-up, leaning in its stand
  y = stage(out, -6.0, -35.6, 1.5, 1.3, '#2a6f78');
  out.in(-6.0, y, -35.75, 0.25, (q) => (strings(q, 0, 0.1, 2.15, 'fiddle', '#c2602f', { z: -0.08 }), strings(q, 0, 0.1, 2.15, 'fiddle', '#a8482f', { z: -0.24 }), q.hardBox([0, 1.0, 0], [0.75, 2.0, 0.45], { s: 'wood' }))); // prettier-ignore
  y = plinth(out, 6.3, U, -35.8, 1.0, 0.6, 0.9, '#143f44');
  out.in(6.3, y, -35.8, -0.3, (q) => drum(q, 0, 0, 0.3, 0.55, '#c2503a', { waist: 1.05, c2: GOLD, cords: 9 }));
  // the walls: cases with light in them. A family in each: bowed, plucked, blown
  const row = (q, x, w, L, c) => niche(q, x, U + 0.85, w, 1.75, 0.3, c, (e, f) => L.forEach(([k, h, col, o], i) => strings(e, x - w / 2 + ((i + 0.5) * w) / L.length, f + 0.14, h, k, col, o)), { frame: '#143f44' }); // prettier-ignore
  for (const s of [-1, 1])
    onWall(out, 'music', 's', (q, a, b, X) => {
      if (s < 0) row(q, X(-9.2), 5.4, [['fiddle', 1.05, '#c9683a'], ['fiddle', 0.8, '#d98a4a'], ['long', 1.35, '#e0b070'], ['fiddle', 1.4, '#a8482f'], ['long', 1.1, '#8a5a8a'], ['fiddle', 0.62, '#e8a85a'], ['fiddle', 1.2, '#7a3a48'], ['long', 0.9, '#d9784a']], '#d98a44'); // prettier-ignore
      else row(q, X(9.4), 5.0, [['lute', 1.1, '#e8b468'], ['moon', 1.05, '#d8704a'], ['gourd', 1.4, '#e0a050'], ['three', 1.1, '#c2503a'], ['lute', 1.35, '#c98a4a'], ['moon', 0.8, '#fff0d0'], ['long', 1.45, '#8a4a6a']], '#2f8a8a'); // prettier-ignore
    });
  onWall(out, 'music', 'n', (q) => {
    // blown: brass on the left, reeds, shells and pipes on the right
    niche(q, -8.4, U + 0.85, 4.0, 1.75, 0.32, '#b5402f', (e, f, k) => {
      horn(e, [...ringOf(-9.5, f + 0.85, k, 0.3, -PI / 2, PI * 1.5, 16), [-9.1, f + 0.55, k]], 0.022, 0.2);
      horn(e, [[-8.7, f + 1.3, k], [-8.7, f + 0.4, k], ...ringOf(-8.5, f + 0.4, k, 0.2, PI, 2 * PI, 6), [-8.3, f + 0.9, k]], 0.026, 0.17);
      horn(e, [[-7.9, f + 0.3, k], [-7.55, f + 0.62, k], [-7.35, f + 1.0, k]], 0.03, 0.13, 1, W('#f0dcb8')); // prettier-ignore
      horn(e, [[-7.0, f + 0.2, k], [-7.0, f + 1.1, k]], 0.02, 0.12);
    }, { frame: '#143f44' }); // prettier-ignore
    niche(q, 8.4, U + 0.85, 4.0, 1.75, 0.32, '#e0a848', (e, f, k) => {
      for (let i = 0; i < 9; i++) e.rod([6.75 + i * 0.075, f + 1.25 - i * 0.055, k], [6.75 + i * 0.075, f + 1.4, k], 0.032, W(i % 2 ? '#c98a4a' : '#b5703a', { seg: 7 })); // prettier-ignore
      e.span([6.7, f + 1.26, k + 0.03], [7.4, f + 1.31, k + 0.045], W(RED));
      [[7.75, 1.2, '#7a3a3a'], [7.98, 0.95, '#2f6f5a'], [8.2, 1.35, '#4a2a48']].forEach(([x, h, c]) => { e.rod([x, f + 0.02, k], [x, f + h, k], 0.026, W(c, { seg: 8, r2: 0.018 })); for (let i = 0; i < 6; i++) flat(e, disc(x, f + 0.25 + i * h * 0.1, 0.011, 7), k + 0.028, '#ffe0a0'); }); // prettier-ignore
      e.lathe([8.75, f, k], [[0.05, 0], [0.16, 0.1], [0.19, 0.22], [0.12, 0.36], [0.05, 0.5], [0, 0.56]], W('#fff0dc', { seg: 9 })), e.ball([9.25, f + 0.14, k], 0.14, W('#c2503a', { seg: 10, rings: 7 })), e.rod([9.25, f + 0.2, k], [9.42, f + 0.36, k], 0.03, W('#c2503a', { seg: 7 })); // prettier-ignore
      e.span([9.62, f, k - 0.1], [10.2, f + 0.12, k + 0.1], W(DARKW, { cap: WOOD }));
      for (let i = 0; i < 7; i++) e.span([9.67 + i * 0.072, f + 0.125, k - 0.02], [9.72 + i * 0.072, f + 0.135, k + 0.09 - Math.abs(i - 3) * 0.012], { ...BRASS });
    }, { frame: '#143f44' }); // prettier-ignore
  });
  for (const s of ['w', 'e'])
    onWall(out, 'music', s, (q, a, b, X) => {
      // notes like birds on wires, all along the wall over the cases
      for (let i = 0; i < 5; i++) flat(q, rect(a + 0.4, U + 3.0 + i * 0.16, b - 0.4, U + 3.014 + i * 0.16), 0.02, '#3f8a84');
      for (let i = 0; i < 15; i++) { const x = a + 1 + i * 0.72, u = U + 2.96 + ((i * 7) % 9) * 0.08, c = i % 4 ? '#ffd98a' : '#ff7a59'; flat(q, disc(x, u + 0.04, 0.075, 10, 0.058), 0.026, c), flat(q, rect(x + 0.055, u + 0.04, x + 0.077, u + 0.46), 0.026, c); if (i % 3 === 0) flat(q, [[x + 0.077, u + 0.46], [x + 0.077, u + 0.34], [x + 0.22, u + 0.24], [x + 0.2, u + 0.34]], 0.026, c); } // prettier-ignore
      if (s === 'w') row(q, X(-29.3), 4.2, [['gourd', 1.35, '#d9a050'], ['three', 0.95, '#e8b468'], ['long', 1.45, '#c2503a'], ['moon', 0.85, '#fff0d0'], ['lute', 1.2, '#e08a4a'], ['three', 1.25, '#5f8f8a']], '#b5563c'); // prettier-ignore
      else niche(q, X(-29.6), U + 0.85, 4.0, 1.75, 0.3, '#d9784a', (e, f, k) => { [[0, 0.42, '#fff0d0', '#c2503a'], [0.95, 0.3, '#f6dcb0', '#2f6f88'], [1.75, 0.4, '#ffe8c4', '#5f8f5a'], [2.6, 0.26, '#fff0d0', GOLD]].forEach(([u, R, c, c2], i) => { const x = X(-29.6) - 1.4 + u, h = f + 0.55 + (i % 2) * 0.35; e.prism(disc(x, h, R, 20), 0.05, 0.13, W(c2)), flat(e, disc(x, h, R * 0.92, 20), 0.134, c), mot(e, ['spinner', 'fish', 'goose', 'sun'][i], x, h - R * 0.5, R * 1.0, 0.139, [c2, tone(c2, 0.3), tone(c2, -0.3)]); for (let j = 0; j < 6; j++) e.prism(disc(x + cos(j * 1.047) * R, h + sin(j * 1.047) * R, 0.035, 8), 0.13, 0.145, { ...BRASS }); }); void k; }, { frame: '#143f44' }); // prettier-ignore
    });
  // overhead: a horn as long as a boat, and lamps
  out.in(0, 0, -36.0, 0, (q) => { const Y = U + 4.0; horn(q, [[-2.6, Y + 0.1, 0], [-1.2, Y, 0], [0.4, Y - 0.04, 0], [1.6, Y + 0.02, 0], [2.2, Y + 0.12, 0]], 0.05, 0.24, 1, W('#d9a050')); for (const x of [-1.9, 1.5]) q.rod([x, Y, 0], [x, 9.4, 0], 0.008, THIN(C.iron)); for (const x of [-2.2, -0.8, 0.6]) q.rod([x, Y + 0.05, 0], [x + 0.16, Y + 0.04, 0], 0.062, W(RED, { seg: 8 })); }); // prettier-ignore
  for (const [x, z] of [[-8.7, -30.3], [8.7, -30.6], [-11.4, -34.6], [11.4, -34.6], [5.6, -27.2]]) hanging(out, x, U + 3.0, 9.4, z, '#ffdf9a', 1.4);
  void d, curve, min;
}
