// THE MARBLE COURT, the room of the vases, and the store over it. Figures in long robes, busts, animals; every vase tells of tops and beasts.
// Drawn from nothing: kinds of things, no single work. World coordinates. Pure, runs in node.
import { tone, rect, flat, disc, floorOn, dice, mix, pool } from '../kit/draw.js';
import { pot, bunch } from '../kit/things.js';
import { C } from './look.js';
import { U, SLAB, STEP, COURT, ROOMS } from './plan.js';
import { onWall, face } from './shell.js';
import { chequer, under } from './light.js';
import { W, loft, mot, round, MOT } from './clay.js';
import { plinth, label, bench, niche, cased, hanging, bag, slabs } from './stuff.js';
import { catStatue } from './egypt.js';
const { PI, sin, cos, abs, max, floor, hypot } = Math,
  MARBLE = '#fff1dc',
  SHADE = '#d2b4c4',
  CLAY = '#dc7a3c', // the orange of the vases, and their black, which is a deep violet here
  BLACK = '#33203e',
  CREAM = '#ffe6bc',
  OLIVE = '#6f8f4a';
/** a motif lying on the floor, its top to the north, turned by a */
export function onFloor(out, name, x, z, s, a, cols, y = 0.01, m = 0) {
  MOT[name].forEach(([P, c], i) => {
    const L = P.map(([u, v]) => { const [p, q] = [(m ? -u : u) * s, (0.5 - v) * s]; return [x + p * cos(a) + q * sin(a), z - p * sin(a) + q * cos(a)]; }); // prettier-ignore
    floorOn(out, L, cols[c] || cols[0], y + i * 0.003);
  });
}
/** cloth in folds: rings as in loft(), every second strip in the shade */
function robe(q, R, c, n = 14) {
  const P = ([y, w, d, x = 0, z = 0], i) => { const t = (i / n) * 2 * PI, k = i % 2 ? 1 : 0.9; return [x + (sin(t) * w * k) / 2, y, z + (cos(t) * d * k) / 2]; }; // prettier-ignore
  for (let j = 0; j < R.length - 1; j++)
    for (let i = 0; i < n; i++) {
      const a = P(R[j], i), b = P(R[j], (i + 1) % n), e = P(R[j + 1], (i + 1) % n), f = P(R[j + 1], i), t = ((i + 0.5) / n) * 2 * PI; // prettier-ignore
      face(q, [a, b, e, f], [sin(t) * 9, a[1], cos(t) * 9], i % 2 ? tone(c, -0.2) : c);
    }
}
const HEAD = (o, k, x, y, z, c, hair, o2 = {}) => {
  const L = (R, col) => loft(o, R.map(([a, w, d, u = 0, v = 0]) => [y + a * k, w * k, d * k, x + u * k, z + v * k]), col, { n: 10 }); // prettier-ignore
  L([[-0.05, 0.062, 0.062], [0.03, 0.06, 0.064]], tone(c, -0.1)), L([[0.012, 0.05, 0.06, 0, 0.012], [0.035, 0.082, 0.088, 0, 0.006], [0.08, 0.096, 0.102, 0, 0.002], [0.125, 0.09, 0.09], [0.15, 0.05, 0.05]], c); // prettier-ignore
  L([[0.05, 0.09, 0.05, 0, -0.03], [0.09, 0.114, 0.09, 0, -0.018], [0.135, 0.106, 0.1, 0, -0.008], [0.16, 0.06, 0.06, 0, -0.008]], hair);
  if (o2.bun) o.ball([x, y + 0.11 * k, z - 0.075 * k], 0.036 * k, W(hair, { seg: 8, rings: 6 }));
  if (o2.beard) L([[-0.012, 0.03, 0.03, 0, 0.034], [0.02, 0.07, 0.05, 0, 0.03], [0.042, 0.084, 0.05, 0, 0.022]], hair);
  // eyes closed, a small smile
  const ink = tone(c, -0.42), f = z + 0.0545 * k; // prettier-ignore
  for (const s of [-1, 1]) flat(o, rect(x + (s * 0.02 - 0.0105) * k, y + 0.077 * k, x + (s * 0.02 + 0.0105) * k, y + 0.0805 * k), f, ink), flat(o, rect(x + (s * 0.02 - 0.013) * k, y + 0.0935 * k, x + (s * 0.02 + 0.013) * k, y + 0.0975 * k), f - 0.004 * k, hair); // prettier-ignore
  loft(o, [[y + 0.048 * k, 0.018 * k, 0.018 * k, x, z + 0.054 * k], [y + 0.088 * k, 0.009 * k, 0.008 * k, x, z + 0.05 * k]], tone(c, 0.1));
  if (!o2.beard) flat(o, [[x - 0.014 * k, y + 0.037 * k], [x, y + 0.0335 * k], [x + 0.014 * k, y + 0.037 * k], [x, y + 0.0305 * k]], z + 0.0515 * k, ink); // prettier-ignore
};
/** a cloth over one shoulder, down across the chest to the other hip. It lies on the body: BODY says how wide and deep that is at each height */
const BODY = [[0.5, 0.108, 0.085], [0.565, 0.086, 0.068], [0.68, 0.1, 0.075], [0.745, 0.1075, 0.07], [0.795, 0.085, 0.0575], [0.815, 0.046, 0.042]];
function sash(q, k, c) {
  const P = (t, s) => { // t: from the shoulder to the hip, s: across the cloth
      const y = 0.808 - 0.29 * t + s * 0.03, i = max(1, BODY.findIndex((b) => b[0] >= y)), [A, B] = i > 0 && y <= 0.815 ? [BODY[i - 1], BODY[i]] : [BODY[4], BODY[5]], u = (y - A[0]) / (B[0] - A[0]), // prettier-ignore
        a = (A[1] + (B[1] - A[1]) * u) * 1.1, b = (A[2] + (B[2] - A[2]) * u) * 1.12, x = Math.min(a * 0.96, max(-a * 0.96, 0.07 - 0.165 * t + s * (0.03 + 0.012 * t))); // prettier-ignore
      return [x * k, y * k, (0.004 + b * Math.sqrt(1 - (x / a) ** 2)) * k];
    },
    n = 7;
  for (let i = 0; i < n; i++) [[-1, 0], [0, 1]].forEach(([a, b], j) => face(q, [P(i / n, a), P(i / n, b), P((i + 1) / n, b), P((i + 1) / n, a)], [0, 0.7 * k, 9], j ? c : tone(c, -0.12))); // prettier-ignore
}
/** somebody of marble in a long robe, h high, looking along +z. arms: [side, elbow, hand] or [side, 'stump']. hold: what is in the hand */
export function figure(out, x, y, z, yaw, h, o = {}) {
  const c = o.c || MARBLE, k = h; // prettier-ignore
  out.in(x, y, z, yaw, (q) => {
    robe(q, [[0, 0.3, 0.26], [0.05, 0.27, 0.23, 0.005], [0.28, 0.23, 0.2, 0.012], [0.46, 0.225, 0.18, 0.012], [0.565, 0.17, 0.135, 0.004]].map((R) => R.map((v) => v * k)), c); // prettier-ignore
    loft(q, [[0.555, 0.18, 0.145, 0.004], [0.585, 0.175, 0.14, 0.004]].map((R) => R.map((v) => v * k)), tone(c, -0.24), { n: 14 });
    robe(q, [[0.585, 0.17, 0.135, 0.004], [0.68, 0.2, 0.15], [0.745, 0.215, 0.14], [0.795, 0.17, 0.115], [0.815, 0.09, 0.08]].map((R) => R.map((v) => v * k)), tone(c, 0.05), 12); // prettier-ignore
    if (o.sash) sash(q, k, o.sash);
    HEAD(q, k, 0, 0.845 * k, 0.004 * k, c, o.hair || tone(c, -0.16), o);
    for (const [s, e, f] of o.arms || []) {
      const S = [s * 0.098 * k, 0.765 * k, 0]; // prettier-ignore
      const go = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), arm = e === 'stump' ? [s * 0.135 * k, 0.67 * k, 0.012 * k] : e.map((v) => v * k); // prettier-ignore
      // a wide sleeve that comes out of the robe, then the arm
      q.rod([s * 0.06 * k, 0.772 * k, 0], go(S, arm, 0.12), 0.034 * k, W(c, { seg: 12, r2: 0.041 * k })), q.rod(go(S, arm, 0.12), go(S, arm, 0.6), 0.041 * k, W(tone(c, -0.08), { seg: 12, r2: 0.045 * k })); // prettier-ignore
      if (e === 'stump') { q.rod(S, arm, 0.03 * k, W(tone(c, -0.12), { seg: 12, r2: 0.027 * k })); continue; } // prettier-ignore
      const F = f.map((v) => v * k), l = hypot(...F.map((v, i) => v - arm[i])), T = F.map((v, i) => v + ((v - arm[i]) / l) * 0.045 * k); // prettier-ignore
      q.rod(S, arm, 0.031 * k, W(c, { seg: 12, r2: 0.025 * k })), q.ball(arm, 0.025 * k, W(c, { seg: 12, rings: 8 })), q.rod(arm, F, 0.025 * k, W(tone(c, 0.06), { seg: 12, r2: 0.015 * k }));
      // the hand: a palm, fingers that taper, a thumb towards the middle
      q.rod(go(arm, F, 0.96), go(F, T, 0.6), 0.015 * k, W(tone(c, 0.06), { seg: 10, r2: 0.02 * k })), q.rod(go(F, T, 0.6), go(F, T, 1.5), 0.02 * k, W(tone(c, 0.06), { seg: 10, r2: 0.009 * k })), q.rod(go(F, T, 0.2), [go(F, T, 0.8)[0] - s * 0.024 * k, ...go(F, T, 0.8).slice(1)], 0.009 * k, W(c, { seg: 7, r2: 0.006 * k })); // prettier-ignore
    }
    o.hold?.(q, k);
    q.hardBox([0, h / 2, 0], [0.24 * h, h, 0.22 * h], { s: 'stone' });
  });
}
/** head and shoulders on a foot */
export function bust(out, x, y, z, yaw, h, o = {}) {
  const c = o.c || MARBLE, k = h * 2.3; // prettier-ignore
  out.in(x, y, z, yaw, (q) => {
    loft(q, [[0, 0.1 * k, 0.1 * k], [0.03 * k, 0.1 * k, 0.1 * k], [0.045 * k, 0.06 * k, 0.06 * k], [0.09 * k, 0.07 * k, 0.07 * k]], tone(c, -0.2), { n: 12 });
    robe(q, [[0.08, 0.15, 0.1], [0.17, 0.22, 0.14], [0.215, 0.18, 0.115], [0.24, 0.08, 0.075]].map((R) => R.map((v) => v * k)), c, 12);
    HEAD(q, k, 0, 0.275 * k, 0.004 * k, c, o.hair || tone(c, -0.16), o);
    q.hardBox([0, h / 2, 0], [0.18 * k, h, 0.13 * k], { s: 'stone' });
  });
}
/** a Lil Ripper of marble or bronze on its point, r wide */
const topOf = (q, x, y, z, r, c) => q.lathe([x, y, z], [[0.02 * r, 0], [0.16 * r, 0.3 * r], [0.95 * r, 0.75 * r], [r, 0.95 * r], [0.75 * r, 1.12 * r], [0.2 * r, 1.2 * r], [0.13 * r, 1.65 * r], [0, 1.7 * r]], W(c, { seg: 14 })); // prettier-ignore
// ---------- vases. R: half the width at t 0 .. 1 of the height
const JAR = {
  tall: (t) => (t < 0.05 ? 0.17 : t < 0.09 ? 0.1 : t < 0.62 ? 0.1 + 0.2 * sin(((t - 0.09) / 0.53) * PI * 0.5) : t < 0.8 ? 0.3 - 0.2 * ((t - 0.62) / 0.18) ** 1.3 : t < 0.94 ? 0.1 : 0.15), // prettier-ignore
  wide: (t) => (t < 0.06 ? 0.22 : t < 0.14 ? 0.13 : t < 0.5 ? 0.13 + 0.25 * sin(((t - 0.14) / 0.36) * PI * 0.5) : t < 0.9 ? 0.38 - 0.03 * sin(((t - 0.5) / 0.4) * PI) : 0.44),
  jug: (t) => (t < 0.05 ? 0.2 : t < 0.42 ? 0.18 + 0.15 * sin(((t - 0.05) / 0.37) * PI * 0.5) : t < 0.72 ? 0.33 - 0.22 * ((t - 0.42) / 0.3) : t < 0.9 ? 0.11 : 0.16),
};
/** a painted vase, h high. dark: figures of clay on black, or black ones on clay. L: motifs that go round it */
export function vase(out, x, y, z, h, kind, L, o = {}) {
  const f = JAR[kind], seg = o.seg || 18, small = seg <= 10, T = small ? [0, 0.05, 0.09, 0.2, 0.23, 0.42, 0.62, 0.71, 0.8, 0.95, 1] : Array.from({ length: 21 }, (_, i) => i / 20), [A, B] = o.dark ? [BLACK, CLAY] : [CLAY, BLACK], R = (v) => f(max(0, Math.min(1, v / h))) * h; // prettier-ignore
  const col = (t) => (t < 0.09 ? BLACK : t < 0.13 ? CREAM : t < 0.2 ? A : t < 0.23 ? B : t < 0.68 ? A : t < 0.71 ? B : t < 0.74 ? CREAM : t < 0.95 ? (o.dark ? BLACK : A) : BLACK);
  out.lathe([x, y, z], T.map((t) => [f(t) * h, t * h, col(t)]).concat(small ? [[0, h * 0.97, BLACK]] : [[f(1) * h * 0.8, h, BLACK], [0, h * 0.93, BLACK]]), W(A, { seg })); // prettier-ignore
  const n = L.length, s = h * (o.s || 0.36), y0 = h * 0.27; // prettier-ignore
  L.forEach((m, i) => round(out, m, [x, y, z], R, (o.a || 0) + (i / n) * 2 * PI, y0, s * (m === 'top' ? 0.8 : m === 'hippo' || m === 'boat' || m === 'dolphin' ? 0.72 : 1), [B, mix(A, B, 0.45), o.dark ? CREAM : A], { small })); // prettier-ignore
  // two handles
  if (seg < 10) return;
  if (kind !== 'wide') for (const s1 of kind === 'jug' ? [1] : [-1, 1]) out.tube([[0.105, 0.86], [0.235, 0.9], [0.285, 0.78], [0.275, 0.6]].map(([u, v]) => { const a = (o.a || 0) + (s1 * PI) / 2; return [x + sin(a) * u * h, y + v * h, z + cos(a) * u * h]; }), 0.018 * h, W(BLACK, { seg: small ? 4 : 6 })); // prettier-ignore
  else for (const s1 of [-1, 1]) out.tube([[0.37, 0.56], [0.47, 0.62], [0.46, 0.74], [0.36, 0.72]].map(([u, v]) => { const a = (o.a || 0) + (s1 * PI) / 2; return [x + sin(a) * u * h, y + v * h, z + cos(a) * u * h]; }), 0.02 * h, W(BLACK, { seg: small ? 4 : 6 })); // prettier-ignore
  if (o.s !== null && o.hard) out.hard({ t: 'cyl', c: out.P(x, y + h / 2, z), r: 0.3 * h, h: h / 2 }, { s: 'stone' });
}
/** a small tree in a clay pot, its crown like a ball */
function bay(out, x, z, y = 0, k = 1) {
  pot(out, x, z, { r: 0.3 * k, h: 0.46 * k, c: '#c9683e', y }), out.rod([x, y + 0.4 * k, z], [x, y + 1.3 * k, z], 0.04 * k, W('#7a4a3c', { seg: 6 })); // prettier-ignore
  out.leaves([x, y + 1.76 * k, z], 0.56 * k, { c: OLIVE, top: tone(OLIVE, 0.2), s: null, seed: x + z }); // prettier-ignore
}
export function courtThings(out) {
  const r = ROOMS.greek, { c } = COURT, y = U - SLAB, D = '#6d3a44'; // prettier-ignore
  // the floor: marble in the light, dark stone in the aisles, waves along the edge, and in the middle a sea with dolphins round a top
  for (const s of [-1, 1]) {
    const [a, b] = s < 0 ? [r.z0 + 0.06, -c] : [c, r.z1 - 0.06];
    chequer(out, [r.x0 + 0.06, a, r.x1 - 0.06, b], 1.5, ['#a86a5c', '#b8786a'], ['#7d4a56', '#8b5661'], () => true, [], []);
    under(out, s < 0 ? [r.x0, r.z0, r.x1, -c] : [r.x0, c, r.x1, r.z1], y, D, '#a8696a');
    for (let i = 0; i < 40; i++) { const x = r.x0 + 1.6 + i * 0.69; if (abs(x + 34.4) > 0 && x < r.x1 - 1) floorOn(out, [[x - 0.3, s * 2.62], [x + 0.3, s * 2.62], [x + 0.22, s * 2.86], [x + 0.02, s * 2.96], [x + 0.1, s * 2.78], [x - 0.06, s * 2.74]], '#c96a4a', 0.0105); } // prettier-ignore
    floorOn(out, rect(r.x0 + 1.2, Math.min(s * 2.5, s * 2.58), r.x1 - 1, Math.max(s * 2.5, s * 2.58)), '#c96a4a', 0.0105);
  }
  slabs(out, [r.x0 + 1.2, -2.5, r.x1 - 1, 2.5], 1.25, '#ecd2c2', { checks: 1, c2: '#f7e4d2', y: 0.005 });
  const m = -26.2; // prettier-ignore
  floorOn(out, disc(m, 0, 2.3, 32), '#1f6f86', 0.012), floorOn(out, disc(m, 0, 2.16, 32), '#ffe6bc', 0.015), floorOn(out, disc(m, 0, 2.06, 32), '#3f9fae', 0.018), floorOn(out, disc(m, 0, 1.0, 28), '#ffe6bc', 0.021), floorOn(out, disc(m, 0, 0.93, 28), '#1f6f86', 0.024); // prettier-ignore
  for (let i = 0; i < 5; i++) { const a = (i / 5) * 2 * PI; onFloor(out, 'dolphin', m + sin(a) * 1.5, -cos(a) * 1.5, 0.74, -a, ['#1f4f78', '#ffe6bc', '#33203e'], 0.0215); } // prettier-ignore
  onFloor(out, 'top', m, 0, 1.3, 0, ['#e8443f', '#ffc24a', '#33203e'], 0.0275);
  // the sun through the glass of the vault, in broad bands across the court
  for (let i = 0; i < 5; i++) { const x = r.x1 - 1.7 - i * 6.67, P = [[x - 2.2, 3.0], [x - 0.2, 3.0], [x - 1.4, -2.6], [x - 3.4, -2.6]]; (out.pools ||= []).push({ P: P.map(([u, v]) => out.P(u, 0.034, v)), c: '#fff0b4', a: 0.62 }); } // prettier-ignore
  // blocks one climbs from: an altar with garlands on every side
  for (const s of [-1, 1])
    for (const x of [-22.8, -36.8]) {
      const z = s * (c - STEP.out), w = STEP.w, h = STEP.h; // prettier-ignore
      out.span([x - w / 2, 0, z - w / 2], [x + w / 2, 0.22, z + w / 2], W(SHADE, { skip: 'y' })), out.span([x - w / 2 + 0.06, 0.22, z - w / 2 + 0.06], [x + w / 2 - 0.06, h - 0.24, z + w / 2 - 0.06], W('#f3dcc4', { skip: 'yY' })), out.span([x - w / 2, h - 0.24, z - w / 2], [x + w / 2, h, z + w / 2], W(SHADE, { cap: MARBLE })); // prettier-ignore
      out.hardBox([x, h / 2, z], [w, h, w], { s: 'stone' });
      for (let i = 0; i < 4; i++) out.in(x, 0, z, (i * PI) / 2, (q) => { const f = w / 2 - 0.056; mot(q, ['horse', 'goose', 'owl', 'lion'][(i + (s > 0 ? 2 : 0)) % 4], 0, 0.42, 0.72, f, ['#c98a7a', '#b87468', '#8f5a66']); for (let k = -4; k <= 4; k++) flat(q, disc(k * 0.125, 1.62 - 0.2 * (1 - (k / 4) ** 2), 0.085, 7), f, k % 2 ? OLIVE : '#c96a4a'); }); // prettier-ignore
    }
  // figures along the way: each does something one knows
  const on = (x, z, h, w = 0.95) => plinth(out, x, 0, z, w, h, w, '#a8606a');
  figure(out, -16.9, on(-16.9, 3.2, 0.7), 3.2, PI, 2.0, { bun: 1, sash: '#e8b0a0', arms: [[1, [0.16, 0.66, 0.05], [0.09, 0.62, 0.15]], [-1, [-0.17, 0.66, 0.04], [-0.09, 0.62, 0.15]]], hold: (q, k) => topOf(q, 0, 0.61 * k, 0.17 * k, 0.09 * k, '#e0a050') }); // prettier-ignore
  figure(out, -16.9, on(-16.9, -3.2, 0.7), -3.2, 0, 2.05, { beard: 1, arms: [[1, [0.2, 0.7, 0.02], [0.24, 0.86, 0.06]], [-1, 'stump']], hold: (q, k) => topOf(q, 0.24 * k, 0.88 * k, 0.06 * k, 0.05 * k, '#e0a050') }); // prettier-ignore
  figure(out, -29.8, on(-29.8, 3.2, 0.7), 3.2, PI, 1.95, { bun: 1, arms: [[1, 'stump'], [-1, 'stump']] });
  figure(out, -29.8, on(-29.8, -3.2, 0.7), -3.2, 0, 2.0, { bun: 1, sash: '#b8c8d8', arms: [[1, [0.15, 0.64, 0.06], [0.03, 0.68, 0.13]], [-1, [-0.16, 0.64, 0.06], [-0.05, 0.6, 0.13]]], hold: (q, k) => catStatue(q, 0, 0.6 * k, 0.1 * k, 0, 0.2 * k, '#f0dccc') }); // prettier-ignore
  figure(out, -40, on(-40, 3.2, 0.7), 3.2, PI / 2 + 1, 2.0, { beard: 1, sash: '#e8b0a0', arms: [[1, 'stump'], [-1, [-0.17, 0.62, 0.05], [-0.12, 0.5, 0.13]]] }); // prettier-ignore
  figure(out, -40, on(-40, -3.2, 0.7), -3.2, PI / 2 - 1, 1.9, { bun: 1, arms: [[1, [0.17, 0.64, 0.03], [0.2, 0.5, 0.08]], [-1, [-0.15, 0.68, 0.08], [-0.1, 0.8, 0.12]]] }); // prettier-ignore
  // in the middle of the far half, larger than life: just let go
  figure(out, -34.6, plinth(out, -34.6, 0, 0, 1.7, 0.95, 1.7, '#a8606a'), 0, PI / 2, 2.9, { bun: 1, sash: '#e0a050', arms: [[1, [0.2, 0.74, 0.1], [0.16, 0.7, 0.28]], [-1, [-0.2, 0.72, -0.08], [-0.26, 0.82, -0.18]]] }); // prettier-ignore
  topOf(out, -33.95, 0.96, -0.42, 0.13, '#e8443f');
  label(out, -33.3, 0, 0.9, PI / 2);
  // benches of stone between the columns, somebody's things, stools of those who draw
  for (const [x, s] of [[-19.4, 1], [-26.2, -1], [-33.2, 1], [-38.4, -1]]) bench(out, x, s * (c + 0.35), 0, 1.9, '#c2503a');
  bag(out, -19.0, 0.47, c + 0.35, '#3f8fd0'), bag(out, -38.9, 0.47, -c - 0.35, '#ffc24a');
  for (const [x, z] of [[-15.6, 7.4], [-44.3, 7.3], [-44.3, -7.3]]) bay(out, x, z, 0, 0.72);
  // in the shade on the walls: lit pieces of floors and friezes; vases between them
  onWall(out, 'greek', 's', (q, a, b, X) => {
    [[-20.6, 'horse', '#e0a060'], [-31.6, 'dolphin', '#4fa0b0'], [-37.2, 'lion', '#e0a060']].forEach(([x, n, k]) => niche(q, X(x), 1.05, 2.6, 1.7, 0.16, k, (e, f) => { for (let i = 0; i < 13; i++) flat(e, rect(X(x) - 1.25 + i * 0.2, f + 0.04, X(x) - 1.16 + i * 0.2, f + 0.13), 0.02, i % 2 ? '#8a3f44' : '#fff1d6'); mot(e, n, X(x), f + 0.2, n === 'dolphin' ? 1.25 : 1.15, 0.02, ['#fff1d6', '#e8c8b0', '#6d3a44']); }, { frame: '#5a2f3c' })); // prettier-ignore
    [-23.6, -29.2, -34.4, -40.4].forEach((x, i) => q.in(X(x), 0, 0.5, 0, (e) => vase(e, 0, plinth(e, 0, 0, 0, 0.6, 0.62, 0.6, '#5a2f3c'), 0, 1.25, i % 2 ? 'wide' : 'tall', [['horse', 'spinner', 'horse'], ['hippo', 'top', 'goose', 'top']][i % 2], { dark: i % 2, hard: 1 }))); // prettier-ignore
  });
  onWall(out, 'greek', 'n', (q) => {
    [[-25.2, 'spinner', '#e0a060'], [-32.0, 'owl', '#4fa0b0'], [-37.4, 'horse', '#e0a060']].forEach(([x, n, k]) => niche(q, x, 1.05, 2.6, 1.7, 0.16, k, (e, f) => { for (let i = 0; i < 13; i++) flat(e, rect(x - 1.25 + i * 0.2, f + 0.04, x - 1.16 + i * 0.2, f + 0.13), 0.02, i % 2 ? '#8a3f44' : '#fff1d6'); (n === 'horse' ? [0] : [-0.8, 0, 0.8]).forEach((d, i) => mot(e, n, x + d, f + 0.2, 1.15, 0.02, i % 2 ? ['#6d3a44', '#8a4a50', '#33203e'] : ['#fff1d6', '#e8c8b0', '#6d3a44'])); }, { frame: '#5a2f3c' })); // prettier-ignore
    [-17.4, -28.4, -34.8, -40.2].forEach((x, i) => q.in(x, 0, 0.5, 0, (e) => vase(e, 0, plinth(e, 0, 0, 0, 0.6, 0.62, 0.6, '#5a2f3c'), 0, 1.25, ['tall', 'jug', 'wide', 'tall'][i], [['lion', 'spinner'], ['owl', 'flower', 'cat'], ['boat', 'fish', 'boat', 'fish'], ['goose', 'horse', 'goose']][i], { dark: i % 2 === 0, hard: 1 }))); // prettier-ignore
  });
  for (const x of [-19.4, -26.2, -33.2, -40.4]) for (const s of [-1, 1]) if (x !== -19.4 || s > 0) hanging(out, x, 3.4, y, s * 6.6, '#ffd98a', 1.1), pool(out, x, 0.02, s * 6.6, 1.2, 1.0, { c: '#ffb45e', a: 0.42 }); // prettier-ignore
  // the far end: a wall of dark red with a procession, under the bridge a warm niche
  onWall(out, 'greek', 'w', (q, a, b, X) => {
    niche(q, 0, 0.9, 4.6, 2.3, 0.3, '#e09a50', (e, f, k) => { [[-1.7, 'tall', ['spinner', 'top', 'spinner'], 1.5], [-0.6, 'wide', ['hippo', 'goose', 'hippo'], 1.0], [0.55, 'jug', ['owl', 'cat', 'owl'], 1.2], [1.6, 'tall', ['horse', 'lion'], 1.7]].forEach(([x, n, L, h], i) => vase(e, x, f, k, h, n, L, { dark: i % 2 })); }, { frame: '#5a2f3c' }); // prettier-ignore
    // all along the gallery a painted frieze, from corner to corner: riders and runners of light clay on a dark band
    flat(q, rect(-7.98, U + 1.24, 7.98, U + 2.68), 0.012, '#5a2f3c');
    for (let i = 0; i < 11; i++) mot(q, ['horse', 'spinner', 'goose'][i % 3], -6.9 + i * 1.38, U + 1.33, 1.14, 0.018, i % 2 ? ['#f0a868', '#c9744a', '#33203e'] : [MARBLE, '#e8c8b0', '#33203e']);
    q.span([-8, U + 1.2, 0], [8, U + 1.26, 0.06], W(MARBLE)), q.span([-8, U + 2.68, 0], [8, U + 2.8, 0.07], W(MARBLE));
    void X;
  });
  // upstairs: heads in a row look down into the court, runner and benches behind the low wall
  for (const s of [-1, 1]) {
    floorOn(out, rect(-42.3, s < 0 ? -7.25 : 5.75, -15.4, s < 0 ? -5.75 : 7.25), '#7d3a48', U + 0.005), floorOn(out, rect(-42.3, s < 0 ? -7.16 : 5.84, -15.4, s < 0 ? -7.1 : 5.9), '#ffd98a', U + 0.008), floorOn(out, rect(-42.3, s < 0 ? -5.9 : 7.1, -15.4, s < 0 ? -5.84 : 7.16), '#ffd98a', U + 0.008); // prettier-ignore
  }
  // on brackets high on the wall: a post in the way would stand between the eye and the player
  [[-18.6, 1], [-21.4, 1], [-31.2, 1], [-34.6, 1], [-38.2, 1], [-24.6, -1], [-30.0, -1], [-36.2, -1], [-40.0, -1]].forEach(([x, s], i) => { const v = U + 2.55; out.span([x - 0.26, v - 0.12, s > 0 ? 7.6 : -8], [x + 0.26, v, s > 0 ? 8 : -7.6], W(MARBLE)), out.span([x - 0.16, v - 0.36, s > 0 ? 7.78 : -8], [x + 0.16, v - 0.12, s > 0 ? 8 : -7.78], W(SHADE)), bust(out, x, v, s * 7.78, s > 0 ? PI : 0, 0.66, { bun: i % 2, beard: i % 3 === 0, c: ['#fff1dc', '#e8c8b8', '#8fb0a0'][i % 3] }); }); // prettier-ignore
  for (const [x, s] of [[-29, 1], [-41.2, -1]]) bench(out, x, s * 7.6, 0, 1.8, '#c2503a', { y: U });
  void bunch, floor;
}
/** THE VASES: a dark room, the pots glow in it */
export function vasesThings(out) {
  const r = ROOMS.vases, INK = '#3a2348'; // prettier-ignore
  chequer(out, [r.x0 + 0.06, r.z0 + 0.06, r.x1 - 0.06, r.z1 - 0.06], 1.3, ['#4a2d50', '#573659'], ['#4a2d50', '#573659'], () => false, [], []);
  under(out, [r.x0, r.z0, r.x1, r.z1], r.h, '#2a1838', '#46305a');
  const SET = [['tall', ['horse', 'spinner', 'horse']], ['wide', ['hippo', 'top', 'hippo', 'top']], ['jug', ['owl', 'flower', 'owl']], ['tall', ['lion', 'goose', 'lion']], ['wide', ['boat', 'dolphin', 'boat', 'dolphin']]]; // prettier-ignore
  [[-26.4, -14], [-23.4, -16.6], [-15.6, -16.8], [-15.6, -11.6], [-11.6, -17.2]].forEach(([x, z], i) => {
    cased(out, x, z, 0, [1.25, 1.25, 0.85, 2.5], (q, y) => vase(q, 0, y, 0, 1.35, ...SET[i], { dark: i % 2, a: i }), { c: INK, lit: '#ffd08a' }); // prettier-ignore
    floorOn(out, disc(x, z, 1.55, 24), '#5f3a5c', 0.0095), pool(out, x, 0.02, z, 1.75, 1.75, { c: '#ffb45e', a: 0.5 });
  });
  // the largest, nobody knows how it got through the door
  vase(out, -19.4, plinth(out, -19.4, 0, -16.4, 1.2, 0.4, 1.2, INK), -16.4, 2.5, 'tall', ['spinner', 'horse', 'spinner', 'goose'], { a: PI * 0.1, hard: 1, seg: 24 });
  pool(out, -19.4, 0.02, -16.4, 2.0, 1.9, { c: '#ffd08a', a: 0.5 });
  const row = (q, x, w, seed) => niche(q, x, 1.0, w, 1.9, 0.32, seed % 2 ? '#e0a04e' : '#c9563f', (e, f, k) => { // prettier-ignore
    const d = dice(seed), n = floor(w / 0.42); // prettier-ignore
    for (const [y, m] of [[f, 0.78], [f + 1.02, 0.6]]) { if (y > f) e.span([x - w / 2 + 0.01, y - 0.03, 0.02], [x + w / 2 - 0.01, y, 0.3], W('#5a2f3c')); for (let i = 0; i < n; i++) vase(e, x - w / 2 + ((i + 0.5) * w) / n, y, k, m * (0.62 + d() * 0.38) * ((i + seed) % 3 === 2 ? 0.68 : 1), ['tall', 'jug', 'wide'][(i + seed) % 3], [['top', 'spinner', 'goose', 'fish', 'owl', 'horse', 'cat', 'hippo'][(i * 3 + seed) % 8]], { dark: (i + seed) % 2, seg: 10, s: 0.4 }); } // prettier-ignore
  }, { frame: '#24142e' }); // prettier-ignore
  onWall(out, 'vases', 'n', (q) => { row(q, -26.4, 3.6, 1), row(q, -20.0, 4.6, 2), row(q, -12.6, 4.6, 3); });
  onWall(out, 'vases', 's', (q, a, b, X) => { row(q, X(-25.6), 4.4, 4), row(q, X(-12.66), 4.4, 5); });
  onWall(out, 'vases', 'w', (q, a, b, X) => row(q, X(-14), 5.4, 7));
  bench(out, -12.0, -12.4, 0, 2.0, '#c2503a');
  label(out, -18.2, 0, -15.7, 0.3);
}
/** THE STORE: everything that has no room below. High shelves, boxes, somebody rolled up in a carpet of paper */
export function storeThings(out) {
  const r = ROOMS.store, B = '#4f6f86', d = dice(11); // prettier-ignore
  for (let i = 0; i < 21; i++) for (let j = 0; j < 5; j++) if ((i * 3 + j) % 4 < 2) floorOn(out, rect(r.x0 + i + 0.015, r.z0 + j * 2 + (i % 2), r.x0 + i + 0.985, r.z0 + j * 2 + (i % 2) + 0.985), '#b0785a', U + 0.005); // prettier-ignore
  const rack = (q, x0, x1, seed) => {
    const n = Math.round((x1 - x0) / 1.5), w = (x1 - x0) / n; // prettier-ignore
    q.span([x0, U, 0], [x1, U + 2.62, 0.03], W('#2f4658', { skip: 'zxXy' }));
    for (let i = 0; i <= n; i++) q.span([x0 + i * w - 0.035, U, 0.02], [x0 + i * w + 0.035, U + 2.65, 0.62], W(B, { skip: 'zy' }));
    [0.12, 0.92, 1.68, 2.6].forEach((y, k) => {
      q.span([x0, U + y - 0.05, 0.02], [x1, U + y, 0.64], W(tone(B, 0.1), { cap: '#d9a878', skip: 'z' }));
      if (k < 3) for (let i = 0; i < n * 3; i++) {
        const x = x0 + ((i + 0.5) * w) / 3, v = U + y + 0.004, t = (i * 5 + k * 3 + seed) % 7, z = 0.34; // prettier-ignore
        if (t < 2) vase(q, x, v, z, 0.42 + d() * 0.2, ['tall', 'jug', 'wide'][(i + k) % 3], t ? [['top', 'goose', 'horse'][i % 3]] : [], { dark: t, seg: 9 });
        else if (t === 2) bust(q, x, v, z, 0, 0.54, { bun: i % 2, beard: i % 3 === 0, c: i % 2 ? '#e8d4c4' : MARBLE });
        else if (t === 3) catStatue(q, x, v, z, 0.3, 0.5, ['#5f4c70', '#c98a3a', '#3f7f7a'][i % 3]);
        else if (t === 4) q.span([x - 0.2, v, z - 0.22], [x + 0.2, v + 0.34, z + 0.2], W('#e0b078', { cap: '#f0c890', skip: 'y' })), flat(q, rect(x - 0.1, v + 0.12, x + 0.1, v + 0.24), z + 0.204, '#fff6e2'); // prettier-ignore
        else if (t === 5) topOf(q, x, v, z, 0.17, ['#e8443f', '#e0a050', '#3f8fb0'][i % 3]);
        else for (let j = 0; j < 4; j++) q.rod([x - 0.12 + j * 0.08, v + 0.04, z - 0.24], [x - 0.12 + j * 0.08, v + 0.04, z + 0.24], 0.037, W(['#fff1d6', '#f0dcb8'][j % 2], { seg: 7 })); // prettier-ignore
      }
    });
    q.hardBox([(x0 + x1) / 2, U + 1.3, 0.33], [x1 - x0, 2.6, 0.64], { s: 'wood' });
  };
  onWall(out, 'store', 'n', (q) => rack(q, -28.6, -8.4, 1));
  onWall(out, 'store', 's', (q, a, b, X) => { rack(q, X(-22.2), X(-28.6), 2), rack(q, X(-8.4), X(-17.6), 4); });
  onWall(out, 'store', 'w', (q, a, b, X) => rack(q, X(-11), X(-17), 5));
  // boxes on their way somewhere, a figure half unpacked, a ladder on wheels, a table with a lamp and a list
  const box = (x, z, w, h, e, y = U) => { out.span([x - w / 2, y, z - e / 2], [x + w / 2, y + h, z + e / 2], W('#d99a5c', { cap: '#f0b878', skip: 'y' })); for (const s of [-1, 1]) for (const k of [-1, 1]) out.span([x + s * (w / 2 - 0.05) - 0.06, y, z + k * (e / 2) - 0.02], [x + s * (w / 2 - 0.05) + 0.06, y + h + 0.01, z + k * (e / 2) + 0.02], W('#b5743f', { skip: 'y' })); out.hardBox([x, y + h / 2, z], [w, h, e], { s: 'wood' }); }; // prettier-ignore
  box(-25.2, -14.2, 1.5, 1.05, 1.2), box(-25.4, -14.1, 0.9, 0.6, 0.8, U + 1.05), box(-23.4, -13.6, 0.9, 0.7, 0.9);
  figure(out, -13.4, U + 0.1, -13.2, 0.4, 1.9, { bun: 1, sash: '#b8c8d8', arms: [[1, 'stump'], [-1, [-0.16, 0.64, 0.06], [-0.05, 0.6, 0.13]]] });
  out.span([-14.1, U, -13.9], [-12.7, U + 0.1, -12.5], W('#b5743f', { cap: '#d99a5c' })), [-0.62, 0.62].forEach((s) => out.span([-13.4 + s - 0.05, U + 0.1, -13.85], [-13.4 + s + 0.05, U + 2.1, -13.75], W('#d99a5c'))), out.span([-14.07, U + 2.05, -13.85], [-12.73, U + 2.15, -13.75], W('#d99a5c')); // prettier-ignore
  out.span([-20.2, U + 0.72, -15.4], [-18.2, U + 0.78, -14.4], W('#b5743f', { cap: '#e0a86c' })), [[-20.1, -15.3], [-18.3, -15.3], [-20.1, -14.5], [-18.3, -14.5]].forEach(([x, z]) => out.span([x - 0.04, U, z - 0.04], [x + 0.04, U + 0.72, z + 0.04], W('#8a5038'))), out.hardBox([-19.2, U + 0.39, -14.9], [2, 0.78, 1], { s: 'wood' }); // prettier-ignore
  out.lathe([-19.9, U + 0.78, -15.1], [[0.11, 0], [0.1, 0.03], [0.02, 0.05], [0.02, 0.36]], W('#c98a3a', { seg: 9 })), out.lathe([-19.9, U + 1.1, -15.1], [[0.2, 0], [0.08, 0.2]], { m: 'glow', c: '#ffe0a0', s: null, seg: 12 }); // prettier-ignore
  floorOn(out, rect(-19.4, -15.1, -18.9, -14.7), '#fff6e2', U + 0.786), vase(out, -18.5, U + 0.78, -14.9, 0.5, 'jug', ['cat', 'owl'], { dark: 1, seg: 12 });
  pool(out, -19.2, U + 0.02, -14.9, 1.7, 1.4, { c: '#ffc070', a: 0.42 });
}
