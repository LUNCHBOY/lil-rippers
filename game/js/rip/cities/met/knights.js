// THE KNIGHTS: a tall dim hall whose windows pour colour over the floor, an iron screen, riders, armour, woven pictures. And the low hall before it,
// under the music: deep red, small golden things in the light. Kinds of things, no single work; helmets are round and friendly. Pure, runs in node.
import { tone, rect, flat, disc, floorOn, dice, mix, pool } from '../kit/draw.js';
import { C } from './look.js';
import { sign } from './signs.js';
import { U, STEP, LEDGE, LOGGIA, IRON, ROOMS } from './plan.js';
import { onWall, face } from './shell.js';
import { chequer, under } from './light.js';
import { W, loft, mot } from './clay.js';
import { plinth, label, bench, niche, cased, hanging, bag, rope } from './stuff.js';
const { PI, sin, cos, abs, hypot, sign: sgn, min, max } = Math,
  STEEL = '#b9c4dc',
  STEEL2 = '#8d93b8',
  GOLD = '#eab04c',
  RED = '#d23a48',
  IRONC = '#33274f',
  /** under glass nothing may be a mark: marks are pulled towards the eye and would cover it */
  WL = { m: 'wall' },
  GLASS = ['#e8443f', '#ffb83a', '#2f7fd6', '#2fa88a', '#e85a9a', '#8a5ad8', '#ffe08a'];
// ---------- the coloured windows. Where each one is, and where its light falls: beams.js reads this too
/** [side, middle along the wall, foot, width, height, motif, ground] */
export const WINDOWS = [
  ['n', 0, 5.9, 2.5, 6.4, 'spinner', '#2450a8'],
  ['n', -3.3, 5.7, 1.9, 4.6, 'owl', '#8a2f58'],
  ['n', 3.3, 5.7, 1.9, 4.6, 'horse', '#1f6f78'],
  ['w', -46.4, 5.7, 1.6, 3.9, 'lion', '#8a2f58'],
  ['w', -50.6, 5.7, 1.6, 3.9, 'goose', '#1f6f78'],
  ['w', -54.7, 5.7, 1.6, 3.9, 'tree', '#2450a8'],
  ['e', -46.4, 5.7, 1.6, 3.9, 'cat', '#2450a8'],
  ['e', -50.6, 5.7, 1.6, 3.9, 'flower', '#8a2f58'],
  ['e', -54.7, 5.7, 1.6, 3.9, 'fish', '#1f6f78'],
];
/** a pointed arch, w wide, h high, its foot at y; e: that much smaller all round */
const lancet = (x, y, w, h, e = 0) => {
  const a = w / 2 - e, s = y + h - w * 0.95, n = 6, L = []; // prettier-ignore
  for (let i = 0; i <= n; i++) { const t = i / n; L.push([x + a * cos((t * PI) / 2) ** 0.8, s + (w * 0.95 - e * 1.3) * sin((t * PI) / 2)]); } // prettier-ignore
  return [[x - a, y + e], [x + a, y + e], ...L, ...L.slice(0, -1).reverse().map(([u, v]) => [2 * x - u, v])]; // prettier-ignore
};
function glass(q, x, y, w, h, name, ground, seed) {
  const d = dice(seed), G = (P, z, c) => flat(q, P, z, c, { m: 'glow' }); // prettier-ignore
  flat(q, lancet(x, y - 0.12, w + 0.5, h + 0.42), 0.012, '#b39ac0', WL), flat(q, lancet(x, y - 0.05, w + 0.22, h + 0.2), 0.018, IRONC, WL);
  G(lancet(x, y, w, h, 0.05), 0.024, ground);
  // a border of small panes up both sides, rows of larger ones behind the picture
  const n = Math.round((h - w * 0.8) / 0.36), top = y + h - w * 0.95; // prettier-ignore
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) G(rect(x + s * (w / 2 - 0.17) - 0.085, y + 0.12 + i * 0.36, x + s * (w / 2 - 0.17) + 0.085, y + 0.42 + i * 0.36), 0.028, GLASS[(i * 3 + (s > 0 ? 2 : 0) + seed) % 7]); // prettier-ignore
  for (let i = 0; i < 4; i++) for (let j = 0; j * 0.62 < top - y - 0.4; j++) if (d() < 0.62) G(rect(x - w * 0.32 + i * w * 0.165, y + 0.16 + j * 0.62, x - w * 0.32 + (i + 0.86) * w * 0.165, y + 0.7 + j * 0.62), 0.028, tone(ground, d() * 0.4 - 0.1)); // prettier-ignore
  const m = y + h * 0.4, r = w * 0.36; // prettier-ignore
  G(disc(x, m, r, 20), 0.034, '#ffc24a'), G(disc(x, m, r * 0.9, 20), 0.038, '#fff1c8'), mot(q, name, x, m - r * 0.72, r * 1.42, 0.042, ['#d8343f', '#2f6fd0', '#2a1a4a'], { m: 'glow' }); // prettier-ignore
  G(disc(x, top + w * 0.36, w * 0.24, 14), 0.034, '#e85a9a'), G(disc(x, top + w * 0.36, w * 0.15, 6), 0.038, '#ffe08a'); // prettier-ignore
  for (const v of [0.18, 0.62]) for (const s of [-1, 1]) G([[x + s * 0.02, y + h * v - 0.22], [x + s * w * 0.26, y + h * v], [x + s * 0.02, y + h * v + 0.22]], 0.031, GLASS[(seed + (v > 0.5 ? 1 : 4)) % 7]); // prettier-ignore
  // the iron between the panes
  for (let v = 0.2; v < 0.76; v += 0.185) flat(q, rect(x - w / 2 + 0.05, y + h * v - 0.018, x + w / 2 - 0.05, y + h * v + 0.018), 0.046, IRONC);
  flat(q, rect(x - 0.016, y + 0.05, x + 0.016, m - r), 0.046, IRONC), flat(q, rect(x - 0.016, m + r, x + 0.016, y + h - 0.2), 0.046, IRONC);
}
/** where a window's light lies on the floor: [x, z] of its middle, the way along its width, the way along its height, half width, length */
export const cast = ([side, u, , w, h]) => (side === 'n' ? { x: u * 1.08 + 0.5, z: -52.6, a: [1, 0], b: [0.1, 1], w: w * 0.62, l: h * 0.62 } : { x: side === 'w' ? -4.6 : 5.4, z: u + 0.7, a: [0, 1], b: [side === 'w' ? 1 : -1, 0.12], w: w * 0.62, l: h * 0.62 }); // prettier-ignore
/** the light on the floor: panes, crisp, one colour each */
function patches(out, V, seed, y) {
  const { x, z, a, b, w, l } = cast(V), d = dice(seed + 40), n = 3, m = 5, P = (u, v) => [x + a[0] * u * w + b[0] * v * l, z + a[1] * u * w + b[1] * v * l]; // prettier-ignore
  for (let j = 0; j < m; j++) {
    const v0 = -0.5 + j / m, v1 = v0 + 0.86 / m, k = j === m - 1 ? 0.5 : j === m - 2 ? 0.86 : 1; // prettier-ignore
    for (let i = 0; i < n; i++) { const u0 = (-1 + (2 * i) / n) * k, u1 = (-1 + (2 * (i + 0.9)) / n) * k, c = i === 1 && j === 2 ? '#ffe6a0' : GLASS[Math.floor(d() * 7)]; floorOn(out, turned([P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)]), mix(c, '#7a5c86', 0.3), y); } // prettier-ignore
  }
}
/** corners the way floorOn() wants them */
const turned = (P) => (P.reduce((s, [x, z], i) => { const [u, v] = P[(i + 1) % 4]; return s + x * v - u * z; }, 0) < 0 ? P : [...P].reverse()); // prettier-ignore
// ---------- horses and armour
/** a horse in a cloth, looking along +z, its back 1.5 high. K: two colours of the cloth, c: the horse, tint: colours the windows throw on it */
function horse(q, c, K, tint) {
  const L = (R, col, o) => loft(q, R, col, { axis: 'z', n: 10, foot: 1, ...o });
  L([[-0.78, 0.3, 0.36, 0, 1.3], [-0.66, 0.5, 0.58, 0, 1.24], [-0.3, 0.54, 0.6, 0, 1.2], [0.2, 0.5, 0.6, 0, 1.2], [0.52, 0.42, 0.56, 0, 1.28], [0.66, 0.26, 0.36, 0, 1.36]], c); // prettier-ignore
  L([[0.36, 0.3, 0.52, 0, 1.44], [0.58, 0.26, 0.5, 0, 1.64], [0.78, 0.2, 0.4, 0, 1.9], [0.92, 0.15, 0.24, 0, 2.04]], c);
  L([[0.72, 0.17, 0.24, 0, 2.05], [0.9, 0.2, 0.28, 0, 2.02], [1.14, 0.14, 0.19, 0, 1.88], [1.28, 0.13, 0.15, 0, 1.79], [1.32, 0.09, 0.1, 0, 1.78]], tone(c, 0.06)); // prettier-ignore
  // a plate of steel over its brow, a star on it; eyes, ears, mane, tail
  L([[0.74, 0.2, 0.05, 0, 2.17], [0.92, 0.2, 0.05, 0, 2.155], [1.16, 0.12, 0.05, 0, 1.985], [1.24, 0.08, 0.05, 0, 1.92]], STEEL);
  for (const s of [-1, 1]) q.ball([s * 0.094, 2.05, 0.94], 0.026, W('#2a1a3a', { seg: 7, rings: 5 })), q.rod([s * 0.06, 2.14, 0.76], [s * 0.075, 2.3, 0.74], 0.034, W(c, { seg: 6, r2: 0.006 })); // prettier-ignore
  q.in(0, 0, 0, PI / 2, (e) => e.prism([[-0.3, 1.66], [-0.42, 1.8], [-0.6, 2.06], [-0.78, 2.24], [-0.84, 2.14], [-0.72, 1.98], [-0.52, 1.72]].map(([u, v]) => [u + 0.04, v + 0.02]), -0.03, 0.03, W('#3a2648'))); // prettier-ignore
  // the tail: hair that falls out of a knot, fuller below the middle, in two locks
  loft(q, [[0.46, 0.02, 0.03, 0.03, -1.2], [0.6, 0.13, 0.13, 0.02, -1.15], [0.84, 0.2, 0.2, 0, -1.1], [1.1, 0.18, 0.2, 0, -1.07], [1.3, 0.13, 0.17, 0, -0.98], [1.42, 0.1, 0.13, 0, -0.86], [1.47, 0.08, 0.1, 0, -0.76]], '#3a2648', { n: 8 }); // prettier-ignore
  loft(q, [[0.62, 0.02, 0.03, -0.09, -1.25], [0.76, 0.09, 0.1, -0.08, -1.2], [1.0, 0.1, 0.1, -0.05, -1.15], [1.22, 0.05, 0.06, -0.02, -1.09]], '#51386a', { n: 7 }); // prettier-ignore
  for (const [x, z, f] of [[-0.15, -0.56, 0], [0.15, -0.62, 0], [-0.14, 0.42, 0], [0.14, 0.36, 0.16]]) loft(q, [[0, 0.15, 0.17, x, z + 0.02 + f], [0.09, 0.12, 0.13, x, z + 0.01 + f], [0.42, 0.09, 0.1, x, z + f], [0.5, 0.12, 0.12, x, z + f], [1.05, 0.18, 0.22, x, z]], c, { n: 8 }), loft(q, [[0, 0.17, 0.19, x, z + 0.02 + f], [0.08, 0.14, 0.15, x, z + 0.012 + f]], '#3a2648', { n: 8 }); // prettier-ignore
  // the cloth: two rows of fields that swing out below, the light of the windows on some of them
  const n = 18, at = (i, w, l, y) => { const t = (i / n) * 2 * PI, e = 0.62; return [sgn(sin(t)) * abs(sin(t)) ** e * w, y, sgn(cos(t)) * abs(cos(t)) ** e * l - 0.06]; }; // prettier-ignore
  const R = [[0.27, 0.72, 1.44], [0.33, 0.77, 1.12], [0.37, 0.8, 0.82], [0.42, 0.83, 0.56]]; // prettier-ignore
  for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) { const a = at(i, ...R[j]), b = at(i + 1, ...R[j]), e = at(i + 1, ...R[j + 1]), f = at(i, ...R[j + 1]), k = K[(i + j) % 2], t = tint && (i * 5 + j * 3) % 4 === 0 ? mix(k, tint[(i + j) % tint.length], 0.6) : k; q.poly([a, b, e, f], W(t, { two: 1 })); } // prettier-ignore
  for (let i = 0; i < n; i++) { const a = at(i, ...R[3]), b = at(i + 1, ...R[3]); q.poly([a, b, [b[0] * 1.015, 0.5, b[2] * 1.015], [a[0] * 1.015, 0.5, a[2] * 1.015]], W(GOLD, { two: 1 })); } // prettier-ignore
}
/** a limb in plates from A to B: P are [how far along, how thick] */
const limb = (q, A, B, P, c) => { const at = (t) => A.map((v, i) => v + (B[i] - v) * t); for (let i = 0; i < P.length - 1; i++) q.rod(at(P[i][0]), at(P[i + 1][0]), P[i][1], W(c, { seg: 9, r2: P[i + 1][1] })); }; // prettier-ignore
const UPPER = [[0, 0.056], [0.5, 0.066], [1, 0.05]], CUFF = [[0, 0.046], [0.42, 0.05], [0.5, 0.082], [0.86, 0.052]]; // prettier-ignore
/** a shoulder in three plates, one over the other. y: its top */
function pauldron(q, x, y, z, c, c2) {
  const P = (R, col) => q.lathe([x, y, z], R, W(col, { seg: 12 })); // prettier-ignore
  P([[0.094, -0.23], [0.09, -0.15]], c2), P([[0.108, -0.17], [0.1, -0.09]], c), P([[0.125, -0.115], [0.116, -0.05], [0.07, -0.008], [0, 0]], c2);
}
/** a round helmet with a plume; y: the chin */
function helmet(q, x, y, z, c, plume, k = 1) {
  q.lathe([x, y, z], [[0.125, -0.02], [0.1, 0.015], [0.134, 0.04], [0.15, 0.14], [0.147, 0.21], [0.128, 0.28], [0.08, 0.33], [0, 0.35]].map((r) => [r[0] * k, r[1] * k]), W(c, { seg: 14 })); // prettier-ignore
  // the ridge over the crown
  q.in(x, y, z, PI / 2, (e) => e.prism([[-0.142, 0.23], [-0.12, 0.31], [-0.05, 0.372], [0.05, 0.372], [0.125, 0.31], [0.155, 0.2], [0.1, 0.2], [0, 0.3], [-0.1, 0.22]].map(([u, v]) => [u * k, v * k]), -0.013 * k, 0.013 * k, W(tone(c, 0.2)))); // prettier-ignore
  // the visor: a wide slot, small holes under it in a curve that smiles
  q.prism([[-0.1, 0.06], [0.1, 0.06], [0.125, 0.15], [0.12, 0.21], [-0.12, 0.21], [-0.125, 0.15]].map(([u, v]) => [x + u * k, y + v * k]), z + 0.08 * k, z + 0.158 * k, W(tone(c, 0.16))); // prettier-ignore
  flat(q, rect(x - 0.09 * k, y + 0.158 * k, x + 0.09 * k, y + 0.178 * k), z + 0.161 * k, '#2a1a3a');
  for (let i = -2; i <= 2; i++) flat(q, disc(x + i * 0.032 * k, y + (0.092 + i * i * 0.007) * k, 0.008 * k, 7), z + 0.161 * k, '#2a1a3a');
  if (plume) loft(q, [[y + 0.33 * k, 0.03 * k, 0.04 * k, x, z], [y + 0.46 * k, 0.07 * k, 0.13 * k, x, z - 0.03 * k], [y + 0.52 * k, 0.07 * k, 0.17 * k, x, z - 0.11 * k], [y + 0.44 * k, 0.05 * k, 0.12 * k, x, z - 0.23 * k]], plume, { n: 8 }); // prettier-ignore
}
const shield = (q, x, y, z, s, c, name, k) => { const P = (e) => [[-0.42, 0.5], [0.42, 0.5], [0.4, 0.05], [0.24, -0.3], [0, -0.52], [-0.24, -0.3], [-0.4, 0.05]].map(([u, v]) => [x + u * s * e, y + v * s * e]); q.prism(P(1), z, z + 0.035, W(GOLD)), flat(q, P(0.88), z + 0.038, c), mot(q, name, x, y - 0.24 * s, 0.6 * s, z + 0.042, k); }; // prettier-ignore
/** somebody's best suit of steel, standing. h about 1.85; tint: colour of the light on one shoulder */
export function armour(out, x, y, z, yaw, o = {}) {
  const c = o.c || STEEL, d = tone(c, -0.22), t = o.tint ? mix(c, o.tint, 0.55) : tone(c, 0.12); // prettier-ignore
  out.in(x, y, z, yaw, (q) => {
    const L = (R, col, a) => loft(q, R, col, { n: 10, ...a });
    for (const s of [-1, 1]) {
      L([[0, 0.12, 0.27, s * 0.12, 0.05], [0.07, 0.11, 0.2, s * 0.12, 0.03], [0.12, 0.1, 0.12, s * 0.12, 0]], d), L([[0.1, 0.11, 0.12, s * 0.12], [0.3, 0.14, 0.15, s * 0.12], [0.46, 0.11, 0.12, s * 0.12]], c), L([[0.45, 0.15, 0.16, s * 0.12], [0.52, 0.16, 0.18, s * 0.12, 0.01], [0.58, 0.14, 0.14, s * 0.12]], t), L([[0.57, 0.14, 0.15, s * 0.115], [0.88, 0.19, 0.2, s * 0.1]], c); // prettier-ignore
      const E = [s * 0.335, 1.12, 0.02], H = [s * 0.1, 1.0, 0.27]; // prettier-ignore
      limb(q, [s * 0.25, 1.4, 0], E, UPPER, c), limb(q, E, H, CUFF, c), q.ball(E, 0.068, W(t, { seg: 9, rings: 6 })), q.ball([s * 0.085, 0.99, 0.28], 0.056, W(d, { seg: 8, rings: 6 }));
      pauldron(q, s * 0.248, 1.53, 0, c, s === (o.side || 1) ? t : tone(c, 0.12));
    }
    // cloth below, hoops of steel over it, each a little wider than the one above
    L([[0.7, 0.46, 0.37], [0.86, 0.4, 0.32]], o.cloth || RED), L([[0.82, 0.45, 0.36], [0.87, 0.41, 0.325]], c), L([[0.865, 0.425, 0.34], [0.915, 0.385, 0.305]], tone(c, 0.14)), L([[0.91, 0.4, 0.315], [0.95, 0.35, 0.28]], c); // prettier-ignore
    L([[0.95, 0.32, 0.26], [1.02, 0.31, 0.25], [1.2, 0.42, 0.33, 0, 0.01], [1.36, 0.43, 0.31], [1.46, 0.32, 0.24], [1.5, 0.17, 0.17]], c); // prettier-ignore
    q.poly([[-0.012, 1.0, 0.135], [0.012, 1.0, 0.135], [0.012, 1.42, 0.165], [-0.012, 1.42, 0.165]], W(GOLD)), L([[0.93, 0.355, 0.285], [0.98, 0.35, 0.28]], GOLD);
    helmet(q, 0, 1.49, 0, c, o.plume || RED);
    if (o.shield) shield(q, 0, 0.62, 0.3, 0.8, ...o.shield);
    else q.rod([0.0, 0, 0.3], [0.0, 2.5, 0.3], 0.018, W(C.wood2, { seg: 6 })), q.poly([[0.02, 2.44, 0.3], [0.66, 2.3, 0.3], [0.02, 2.02, 0.3]], W(o.cloth || RED, { two: 1 })); // prettier-ignore
    q.hardBox([0, 0.95, 0.02], [0.62, 1.9, 0.5], { s: 'metal' });
  });
}
/** horse and rider on a low stage */
function rider(out, x, z, yaw, K, o) {
  const h = plinth(out, x, 0, z, 1.7, 0.42, 3.5, '#5a3f70');
  out.in(x, h, z, yaw, (q) => {
    horse(q, o.horse, K, o.tint);
    const L = (R, col, a) => loft(q, R, col, { n: 10, ...a }), c = STEEL; // prettier-ignore
    L([[1.46, 0.36, 0.5, 0, -0.12], [1.58, 0.3, 0.16, 0, -0.3]], RED), L([[1.5, 0.34, 0.28, 0, -0.06], [1.66, 0.31, 0.25, 0, -0.06], [1.86, 0.44, 0.33, 0, -0.05], [2.0, 0.42, 0.3, 0, -0.06], [2.09, 0.18, 0.18, 0, -0.06]], c); // prettier-ignore
    for (const s of [-1, 1]) {
      q.rod([s * 0.16, 1.56, -0.02], [s * 0.33, 1.32, 0.24], 0.085, W(tone(c, -0.1), { seg: 8 })), q.ball([s * 0.335, 1.31, 0.25], 0.09, W(mix(c, o.tint[s > 0 ? 0 : 1], 0.5), { seg: 8, rings: 6 })), limb(q, [s * 0.335, 1.3, 0.25], [s * 0.38, 0.86, 0.2], [[0, 0.07], [0.14, 0.094], [0.2, 0.066], [0.45, 0.074], [1, 0.05]], c), q.rod([s * 0.38, 0.86, 0.14], [s * 0.38, 0.83, 0.42], 0.05, W(STEEL2, { seg: 8, r2: 0.028 })); // prettier-ignore
      const E = [s * 0.36, 1.7, 0.07], H = [s * 0.26, 1.7, 0.34]; // prettier-ignore
      limb(q, [s * 0.26, 1.97, -0.05], E, UPPER, c), limb(q, E, H, CUFF, tone(c, 0.1)), q.ball(E, 0.066, W(mix(c, o.tint[s > 0 ? 1 : 2], 0.45), { seg: 9, rings: 6 })), q.ball([s * 0.25, 1.7, 0.36], 0.056, W(STEEL2, { seg: 8, rings: 6 }));
      pauldron(q, s * 0.255, 2.11, -0.05, c, mix(c, o.tint[s > 0 ? 1 : 2], 0.45));
    }
    helmet(q, 0, 2.08, -0.05, tone(c, 0.05), o.plume);
    q.rod([0.27, 0.9, 0.24], [0.27, 3.7, 0.5], 0.028, W(K[0], { seg: 7, r2: 0.016 })), q.poly([[0.27, 3.6, 0.49], [0.27, 3.2, 0.455], [0.27, 3.3, -0.5], [0.27, 3.46, -0.2], [0.27, 3.52, -0.55]], W(K[0], { two: 1 })); // prettier-ignore
    q.in(-0.42, 0, 0.12, -PI / 2, (e) => shield(e, 0, 1.7, 0, 0.66, ...o.shield));
    // the back of the horse one can stand on; higher in front, where the rider sits and the neck rises
    q.hardBox([0, 0.75, -0.62], [0.84, 1.5, 0.76], { s: 'stone' }), q.hardBox([0, 1.05, 0.37], [0.84, 2.1, 1.22], { s: 'stone' });
  });
}
/** a woven picture: red ground, a hundred small flowers, animals between trees */
function tapestry(q, x, y, w, h, c, who, seed) {
  const d = dice(seed);
  q.rod([x - w / 2 - 0.12, y + h, 0.06], [x + w / 2 + 0.12, y + h, 0.06], 0.035, W(GOLD, { seg: 7 }));
  flat(q, rect(x - w / 2, y, x + w / 2, y + h), 0.03, '#2a3a5a'), flat(q, rect(x - w / 2 + 0.12, y + 0.12, x + w / 2 - 0.12, y + h - 0.1), 0.034, c);
  for (let i = 0; i < Math.round(w / 0.24); i++) for (const v of [y + 0.06, y + h - 0.05]) flat(q, disc(x - w / 2 + 0.12 + i * 0.24, v, 0.038, 6), 0.036, i % 2 ? GOLD : '#e87a6a'); // prettier-ignore
  const k = Math.round(w * 11);
  for (let i = 0; i < k; i++) { const u = x - w / 2 + 0.25 + ((i * 0.618) % 1) * (w - 0.5), v = y + 0.25 + d() * (h - 0.6), s = ['#ffd98a', '#f6a0a8', '#9fd0c0', '#fff1d6'][i % 4]; flat(q, disc(u, v, 0.042, 6), 0.038, s), flat(q, rect(u - 0.008, v - 0.11, u + 0.008, v - 0.04), 0.037, '#5f9f6a'); } // prettier-ignore
  who.forEach(([n, u, s, K, flip]) => mot(q, n, x + u, y + 0.3, s, 0.042, K, { flip }));
}
export function knightsThings(out) {
  const r = ROOMS.knights, { z: iz, h: ih, gate } = IRON; // prettier-ignore
  chequer(out, [r.x0 + 0.05, r.z0 + 0.05, r.x1 - 0.05, r.z1 - 0.05], 1.38, ['#5d4670', '#685079'], ['#46335c', '#503b66'], (x, z) => abs(x) > r.x1 - LEDGE - 0.4 || z > r.z1 - LOGGIA || z < r.z0 + LEDGE, [-8.8, 8.8], [r.z1 - LOGGIA, r.z0 + LEDGE]); // prettier-ignore
  under(out, [r.x0, r.z1 - LOGGIA, r.x1, r.z1], U - 0.4, '#2f2148', '#6a5088');
  // colour, from nine windows
  WINDOWS.forEach((V, i) => {
    const [side, u, y, w, h, n, g] = V;
    onWall(out, 'knights', side, (q, a, b, X) => glass(q, X(u), y, w, h, n, g, i + 1));
    patches(out, V, i, 0.0085 + ((i * 2) % 5) * 0.0035);
  });
  // the screen: bars, three rails, curls between them, a row of tops over it that never fall over, two gate posts with lanterns
  const wrought = (pts, t = 0.017) => out.tube(pts, t, { m: 'wall', c: IRONC, s: null, seg: 4 }),
    curl = (x, y, R, s) => wrought(Array.from({ length: 8 }, (_, i) => { const a = i * 0.72, k = R * (1 - i * 0.105); return [x + s * (sin(a) * k), y + cos(a) * k, iz]; })); // prettier-ignore
  for (const s of [-1, 1]) {
    for (let i = 0; i < 15; i++) { const x = s * (gate + 0.36 + i * 0.5); out.span([x - 0.026, 0, iz - 0.026], [x + 0.026, ih - 0.1, iz + 0.026], W(IRONC, { skip: 'yY' })); } // prettier-ignore
    for (const [y, c, t] of [[0.24, IRONC, 0.09], [3.0, GOLD, 0.05], [3.36, IRONC, 0.06], [ih - 0.18, IRONC, 0.08], [ih, GOLD, 0.045]]) out.span([min(s * gate, s * 9.2), y - t, iz - 0.09], [max(s * gate, s * 9.2), y + t, iz + 0.09], W(c)); // prettier-ignore
    for (let i = 0; i < 7; i++) { const x = s * (gate + 0.86 + i * 1.0); for (const k of [-1, 1]) curl(x + k * 0.13, 1.2, 0.17, k), curl(x + k * 0.13, 4.5, 0.17, k), curl(x + k * 0.13, 5.45, 0.13, k); flat(out, disc(x, 3.18, 0.09, 10), iz + 0.03, GOLD); out.lathe([x, ih + 0.05, iz], [[0.015, 0], [0.03, 0.08], [0.17, 0.2], [0.18, 0.25], [0.05, 0.31], [0.025, 0.42], [0, 0.43]], W(i % 2 ? GOLD : RED, { seg: 10 })); } // prettier-ignore
    out.hardBox([s * 5.35, ih / 2, iz], [7.7, ih, 0.3], { s: 'metal' });
    out.lathe([s * gate, 0, iz], [[0.24, 0], [0.24, 0.2], [0.13, 0.3], [0.1, 1.6], [0.14, 1.66], [0.1, 1.74], [0.09, ih + 0.3], [0.2, ih + 0.4], [0.2, ih + 0.46]], { m: 'wall', c: GOLD, s: 'metal', seg: 10 }); // prettier-ignore
    out.lathe([s * gate, ih + 0.46, iz], [[0.1, 0], [0.2, 0.12], [0.2, 0.42], [0, 0.6]], { m: 'glow', c: '#ffdf90', s: null, seg: 8 });
  }
  // The four mounted figures in Arms and Armor, with an open aisle to the Japanese galleries.
  rider(out, -2, -55.4, 0.04, ['#286964', '#ebbf73'], {
    horse: '#653f36', plume: '#f4e5ce', tint: ['#459ca1', '#d2a658', '#3769a0'],
    shield: ['#28575b', 'horse', [GOLD, '#fff0bf', '#472c45']],
  });
  rider(out, 2, -55.4, -0.04, ['#78405c', '#eee4d6'], {
    horse: '#cdc6bf', plume: '#3675a2', tint: ['#cb8850', '#e59495', '#67a0cf'],
    shield: ['#853f53', 'goose', [GOLD, '#f5e6ca', '#352041']],
  });
  rider(out, -4.4, -54.6, 0.12, ['#d23a48', '#ffe6b8'], { horse: '#f0dcc8', plume: '#ffc24a', tint: ['#ffb83a', '#e85a9a', '#2f7fd6'], shield: ['#d23a48', 'lion', [GOLD, '#ffe6b8', '#7a1f38']] }); // prettier-ignore
  rider(out, 4.4, -54.6, -0.12, ['#2f6fc0', '#ffd070'], { horse: '#8a5a48', plume: '#e8443f', tint: ['#2fa88a', '#ffb83a', '#e85a9a'], shield: ['#2f6fc0', 'owl', [GOLD, '#ffe6b8', '#1f2f6a']] }); // prettier-ignore
  label(out, -3.3, 0, -52.4, 0.2), label(out, 3.3, 0, -52.4, -0.2);
  // blocks to climb from: chests as big as a cupboard, bound with iron
  for (const s of [-1, 1])
    for (const z of [-43.6, -56.6]) {
      const x = s * (r.x1 - LEDGE - STEP.out), w = STEP.w, h = STEP.h; // prettier-ignore
      out.span([x - w / 2, 0, z - w / 2], [x + w / 2, h - 0.5, z + w / 2], W('#9a5038', { skip: 'yY' })), out.span([x - w / 2 - 0.04, h - 0.5, z - w / 2 - 0.04], [x + w / 2 + 0.04, h, z + w / 2 + 0.04], W('#b8643f', { cap: '#d08a54' })); // prettier-ignore
      out.hardBox([x, h / 2, z], [w, h, w], { s: 'wood' });
      for (let i = 0; i < 4; i++) out.in(x, 0, z, (i * PI) / 2, (q) => { for (const u of [-0.42, 0.42]) flat(q, rect(u - 0.07, 0, u + 0.07, h - 0.5), w / 2 + 0.004, IRONC), flat(q, rect(u - 0.07, h - 0.5, u + 0.07, h), w / 2 + 0.046, IRONC); mot(q, ['horse', 'lion', 'owl', 'cat'][i], 0, 0.5, 0.62, w / 2 + 0.008, [GOLD, '#ffe0a0', '#5a2438']), flat(q, disc(0, h - 0.5, 0.13, 10), w / 2 + 0.05, GOLD); }); // prettier-ignore
    }
  // suits of steel along the sides, light on one shoulder
  const G = [[-6.6, -44.4, 0.5, '#e85a9a', ['#1f6b5a', 'goose', [GOLD, '#fff1d6', '#123a34']]], [6.6, -44.4, -0.5, '#ffb83a', ['#d23a48', 'cat', [GOLD, '#fff1d6', '#5a1428']]], [-9.0, -51.0, PI / 2, '#2f7fd6', 0], [9.0, -51.0, -PI / 2, '#e8443f', 0], [-9.0, -53.6, PI / 2, '#ffb83a', ['#5a3f9a', 'horse', [GOLD, '#fff1d6', '#2a1a4a']]], [9.0, -53.6, -PI / 2, '#2fa88a', ['#e0a03a', 'lion', ['#7a2438', '#a8443f', '#3a1430']]]]; // prettier-ignore
  G.forEach(([x, z, a, t, sh], i) => armour(out, x, plinth(out, x, 0, z, 0.86, 0.4, 0.86, '#5a3f70'), z, a, { tint: t, shield: sh || null, side: i % 2 ? -1 : 1, plume: ['#ffc24a', '#e8443f', '#4fa0d0'][i % 3], cloth: ['#1f6b5a', '#d23a48', '#5a3f9a'][i % 3], c: i % 3 === 2 ? '#d8b878' : STEEL })); // prettier-ignore
  // woven pictures, over the ledge at both ends of the loggia and under the ledges
  for (const s of ['w', 'e']) onWall(out, 'knights', s, (q, a, b, X) => {
    tapestry(q, X(-47.2), 0.9, 3.6, 2.9, '#a83248', [['tree', -1.2, 1.7, ['#3f8f5a', '#6a3f38', '#ffb83a']], ['horse', 0.1, 1.3, ['#fff1d6', '#e0c0b0', GOLD], s === 'e'], ['tree', 1.35, 1.5, ['#4f9f6a', '#6a3f38', '#ffb83a']]], s === 'w' ? 3 : 9); // prettier-ignore
    niche(q, X(-56.9), 1.0, 1.9, 1.8, 0.3, '#e09a48', (e, f, k) => { for (let i = 0; i < 3; i++) helmet(e, X(-56.9) - 0.6 + i * 0.6, f + (i % 2 ? 0.5 : 0.1), k, [STEEL, '#d8b878', '#9fa8d0'][i], [0, RED, 0][i], 1.15), e.span([X(-56.9) - 0.72 + i * 0.6, f, k - 0.1], [X(-56.9) - 0.48 + i * 0.6, f + (i % 2 ? 0.5 : 0.1), k + 0.1], W('#5a3f70', { skip: 'y' })); }, { frame: '#2f2148' }); // prettier-ignore
    niche(q, X(-40), 1.0, 2.4, 2.0, 0.26, '#c8503f', (e, f) => { [['lion', '#2f6fc0'], ['owl', '#1f6b5a'], ['goose', '#5a3f9a'], ['cat', '#e0a03a']].forEach(([n, c], i) => shield(e, X(-40) - 0.6 + (i % 2) * 1.2, f + 0.52 + (i > 1 ? 0.96 : 0), 0.03, 0.8, c, n, ['#ffe6b8', GOLD, '#2a1a3a'])); }, { frame: '#2f2148' }); // prettier-ignore
  });
  onWall(out, 'knights', 'n', (q) => {
    sign(q, 'samurai', 0, 3.76, 0.14, 3.35, { board: '#331d36', edge: 0.07 });
    for (const s of [-1, 1]) {
      const x = s * 3.1;
      q.box([x, 2.43, 0.11], [0.78, 2.69, 0.08], W('#962339'));
      for (const y of [1.08, 3.8]) q.box([x, y, 0.13], [0.97, 0.075, 0.15], W(GOLD));
      flat(q, disc(x, 2.65, 0.31, 24), 0.16, GOLD);
      flat(q, disc(x, 2.74, 0.26, 24), 0.17, '#962339');
    }
    for (const s of [-1, 1]) tapestry(q, s * 6.6, 0.9, 2.4, 2.8, '#a83248', [['owl', 0, 1.3, ['#ffe0a0', '#d9a050', '#4a2438']]], 14 + s);
  });
  // a wheel of lights, benches, a cup in glass, somebody's bag
  const R = Array.from({ length: 21 }, (_, i) => [sin((i / 20) * 2 * PI) * 1.5, 6.9, -52.6 + cos((i / 20) * 2 * PI) * 1.5]);
  out.tube(R, 0.06, W(IRONC, { seg: 6 }));
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI, x = sin(a) * 1.5, z = -52.6 + cos(a) * 1.5; out.rod([x, 6.95, z], [x, 7.12, z], 0.035, W('#fff1d6', { seg: 6 })), out.lathe([x, 7.12, z], [[0.02, 0], [0.04, 0.05], [0, 0.15]], { m: 'glow', c: '#ffdf80', s: null, seg: 6 }); if (i % 3 === 0) out.rod([x, 6.95, z], [0, 7.6, -52.6], 0.014, { m: 'thin', c: IRONC, s: null, seg: 4 }); } // prettier-ignore
  bench(out, -2.6, -45.0, PI / 2, 2.0, RED), bench(out, 2.6, -45.0, PI / 2, 2.0, RED), bag(out, 2.6, 0.47, -45.6, '#4fb0a0'); // prettier-ignore
  bench(out, -7.4, -58.0, 0, 1.6, GOLD);
  for (const x of [-9.4, -3.6, 3.6, 9.4]) hanging(out, x, 3.35, 4.17, -39.8, '#ffd98a', 1.1), pool(out, x, 0.02, -39.8, 1.3, 1.1, { c: '#ffb45e', a: 0.45 });
  rope(out, [[-5.9, -52.4], [-4.4, -52.2], [-3.4, -52.4]].map(([x, z]) => [x, z + 0.1])), rope(out, [[3.4, -52.3], [4.4, -52.1], [5.9, -52.3]]); // prettier-ignore
  void hypot, sgn;
}
// ---------- the low hall under the music
/** small golden things, about n of them, from x0 to x1 on a shelf at y */
function hoard(e, x0, x1, y, z, n, seed) {
  for (let i = 0; i < n; i++) {
    const x = x0 + ((i + 0.5) * (x1 - x0)) / n, t = (i * 3 + seed) % 7, g = [GOLD, '#ffd070', '#e08a4a'][i % 3], j = GLASS[(i + seed) % 7]; // prettier-ignore
    const G = (R, c = g, o) => e.lathe([x, y, z], R, W(c, { seg: 10, ...o }));
    if (t === 0) G([[0.09, 0], [0.08, 0.02], [0.02, 0.05], [0.02, 0.16], [0.1, 0.24], [0.115, 0.36], [0.1, 0.36], [0, 0.3]]), e.ball([x, y + 0.13, z], 0.032, W(j, { seg: 7, rings: 5 })); // prettier-ignore
    else if (t === 1) { G([[0.13, 0], [0.13, 0.07], [0.115, 0.07], [0.115, 0.01]]); for (let k = 0; k < 6; k++) { const a = (k / 6) * 2 * PI; e.rod([x + sin(a) * 0.123, y + 0.06, z + cos(a) * 0.123], [x + sin(a) * 0.135, y + 0.15, z + cos(a) * 0.135], 0.022, W(g, { seg: 5, r2: 0.008 })), e.ball([x + sin(a) * 0.137, y + 0.16, z + cos(a) * 0.137], 0.017, W(j, { seg: 6, rings: 4 })); } } // prettier-ignore
    else if (t === 2) e.span([x - 0.13, y, z - 0.08], [x + 0.13, y + 0.16, z + 0.08], W(g)), e.in(x, y + 0.16, z, 0, (q) => q.prism([[-0.15, 0], [0.15, 0], [0.09, 0.11], [-0.09, 0.11]], -0.09, 0.09, W(j))), [-0.08, 0, 0.08].forEach((u) => flat(e, disc(x + u, y + 0.08, 0.022, 7), z + 0.084, j)); // prettier-ignore
    else if (t === 3) flat(e, disc(x, y + 0.17, 0.125, 14), z, g), flat(e, disc(x, y + 0.17, 0.085, 12), z + 0.004, j), mot(e, ['owl', 'top', 'cat', 'fish'][i % 4], x, y + 0.115, 0.11, z + 0.008, ['#ffe6b0', GOLD, '#3a1430']); // prettier-ignore
    else if (t === 4) mot(e, ['horse', 'lion', 'goose', 'hippo'][i % 4], x, y, 0.27, z, [g, tone(g, -0.2), '#5a2438']), mot(e, ['horse', 'lion', 'goose', 'hippo'][i % 4], x, y, 0.27, z - 0.02, [tone(g, -0.35)]); // prettier-ignore
    else if (t === 5) G([[0.02, 0], [0.03, 0.05], [0.12, 0.13], [0.125, 0.17], [0.03, 0.21], [0.015, 0.29], [0, 0.3]], j), G([[0.126, 0.14], [0.13, 0.155], [0.126, 0.17]]);
    else G([[0.05, 0], [0.09, 0.06], [0.1, 0.13], [0.04, 0.2], [0.035, 0.27], [0.055, 0.29], [0, 0.29]], j), G([[0.092, 0.06], [0.106, 0.09], [0.1, 0.13]]); // prettier-ignore
  }
}
export function cryptThings(out) {
  const r = ROOMS.crypt, D = '#4a1836'; // prettier-ignore
  chequer(out, [r.x0 + 0.05, r.z0 + 0.05, r.x1 - 0.05, r.z1 - 0.05], 1.3, ['#5a2244', '#662a4c'], ['#5a2244', '#662a4c'], () => false, [], []);
  under(out, [r.x0, r.z0, r.x1, r.z1], r.h, '#32102a', '#8a4a4a');
  // stars of gold in the fields overhead
  for (let i = 0; i < 10; i++) for (let j = 0; j < 5; j++) { const x = r.x0 + 1.3 + i * 2.6, z = r.z0 + 1.2 + j * 2.4; face(out, Array.from({ length: 8 }, (_, k) => { const a = (k / 8) * 2 * PI, R = k % 2 ? 0.1 : 0.3; return [x + sin(a) * R, r.h - 0.034, z + cos(a) * R]; }), [x, 0, z], GOLD); } // prettier-ignore
  const row = (q, x, w, seed, c) => niche(q, x, 1.05, w, 1.45, 0.34, c, (e, f, k) => { hoard(e, x - w / 2 + 0.05, x + w / 2 - 0.05, f, k, Math.round(w / 0.42), seed), e.span([x - w / 2, f + 0.72, 0.02], [x + w / 2, f + 0.75, 0.28], W('#7a2f3c')), hoard(e, x - w / 2 + 0.05, x + w / 2 - 0.05, f + 0.752, k, Math.round(w / 0.42), seed + 3); }, { frame: '#2a0f28' }); // prettier-ignore
  onWall(out, 'crypt', 's', (q, a, b, X) => { row(q, X(0), 5.4, 1, '#d98a3e'), row(q, X(-10.1), 3.4, 2, '#c2503a'), row(q, X(10.1), 3.4, 5, '#c2503a'); });
  onWall(out, 'crypt', 'n', (q) => { row(q, -11.1, 2.6, 3, '#d98a3e'), row(q, 11.1, 2.6, 6, '#d98a3e'), row(q, -4.6, 3.2, 4, '#c2503a'), row(q, 4.6, 3.2, 7, '#c2503a'); }); // prettier-ignore
  // daylight at both ends: tall plain windows, their light on the floor
  for (const s of ['w', 'e'])
    onWall(out, 'crypt', s, (q, a, b, X) => {
      for (const z of [-28.4, -31, -33.6]) {
        flat(q, lancet(X(z), 0.75, 1.5, 3.0), 0.012, '#c98a6a', WL), flat(q, lancet(X(z), 0.86, 1.26, 2.78), 0.018, D, WL), flat(q, lancet(X(z), 0.9, 1.18, 2.68), 0.024, '#ffe9b8', { m: 'glow' }), flat(q, lancet(X(z), 0.9, 1.18, 2.68).map(([u, v]) => [u, min(v, 1.7)]), 0.028, '#ffd890', { m: 'glow' }); // prettier-ignore
        flat(q, rect(X(z) - 0.02, 0.9, X(z) + 0.02, 3.5), 0.034, D), [1.5, 2.2, 2.9].forEach((v) => flat(q, rect(X(z) - 0.58, v - 0.017, X(z) + 0.58, v + 0.017), 0.034, D)); // prettier-ignore
      }
    });
  for (const k of [-1, 1]) for (const z of [-28.4, -31, -33.6]) { // the panes themselves lie on the floor, warm, one by one
    const P = (u, v) => [k * (r.x1 - 0.7 - u), z + v + u * 0.24]; // prettier-ignore
    for (const [a, b] of [[0, 0.85], [1.0, 1.85], [2.0, 2.85]]) for (const v of [-0.56, 0.04]) (out.pools ||= []).push({ P: [P(a, v), P(a, v + 0.52), P(b, v + 0.52), P(b, v)].map(([m, n]) => out.P(m, 0.022, n)), c: '#ffb870', a: 0.62 }); // prettier-ignore
  }
  // and light that comes in at the doors: warm from the stairs, coloured from the knights
  for (const s of [-1, 1]) (out.pools ||= []).push({ P: [[s * 5.5 - 1.2, r.z1], [s * 5.5 + 1.2, r.z1], [s * 5.5 + 0.7, r.z1 - 3.2], [s * 5.5 - 1.7, r.z1 - 3.2]].map(([u, v]) => out.P(u, 0.022, v)), c: '#ffe6b8', a: 0.6 }); // prettier-ignore
  [['#e85a9a', -1.3], ['#ffb83a', 0], ['#4f9fe8', 1.3]].forEach(([c, x]) => (out.pools ||= []).push({ P: [[x - 0.6, r.z0], [x + 0.6, r.z0], [x + 0.75, r.z0 + 2.6], [x - 0.45, r.z0 + 2.6]].map(([u, v]) => out.P(u, 0.022, v)), c, a: 0.5 })); // prettier-ignore
  // three things alone in glass, each in its own light
  [[1.7, -30.6, 1], [-6, -31, 4], [6, -31, 6]].forEach(([x, z, k], i) => {
    cased(out, x, z, 0, [1.0, 1.0, 1.05, 2.1], (q, y) => q.in(0, y, 0, 0.4, (e) => (e.lathe([0, 0, 0], [[0.3, 0], [0.3, 0.06], [0, 0.061]], W('#7a2f3c', { seg: 18 })), big(e, i))), { c: '#2a0f28', lit: '#ffd080' }); // prettier-ignore
    floorOn(out, disc(x, z, 1.35, 24), '#7a3a4c', 0.0095), pool(out, x, 0.02, z, 1.6, 1.6, { c: '#ffb85e', a: 0.55 });
    void k;
  });
  bench(out, -1.8, -31.2, PI / 2, 1.9, GOLD);
}
/** a crown for a giant, a tower as a box, a cup with a horse on its lid */
function big(e, i) {
  const y = 0.062;
  if (i === 0) { e.lathe([0, y, 0], [[0.29, 0], [0.3, 0.13], [0.27, 0.13], [0.26, 0.02]], W(GOLD, { seg: 20 })); for (let k = 0; k < 8; k++) { const a = (k / 8) * 2 * PI, s = [sin(a), cos(a)]; e.rod([s[0] * 0.285, y + 0.1, s[1] * 0.285], [s[0] * 0.32, y + 0.34, s[1] * 0.32], 0.05, W('#ffd070', { seg: 6, r2: 0.012 })), e.ball([s[0] * 0.325, y + 0.36, s[1] * 0.325], 0.034, W(GLASS[k % 7], { seg: 8, rings: 6 })), e.ball([s[0] * 0.295, y + 0.065, s[1] * 0.295], 0.03, W(GLASS[(k + 3) % 7], { seg: 7, rings: 5 })); } } // prettier-ignore
  else if (i === 1) { e.span([-0.2, y, -0.2], [0.2, y + 0.38, 0.2], W(GOLD)); for (let k = 0; k < 4; k++) e.in(0, y, 0, (k * PI) / 2, (q) => { for (const u of [-0.1, 0.1]) flat(q, lancet(u, 0.06, 0.14, 0.27), 0.203, GLASS[(k * 2 + (u > 0 ? 1 : 0)) % 7]); q.lathe([0.2, 0, 0.2], [[0.04, 0], [0.04, 0.46], [0, 0.6]], W('#ffd070', { seg: 8 })); q.poly([[-0.22, 0.38, 0.22], [0.22, 0.38, 0.22], [0, 0.78, 0]], W(k % 2 ? '#2f7f8a' : '#3f98a0')); }); } // prettier-ignore
  else e.lathe([0, y, 0], [[0.2, 0], [0.18, 0.04], [0.04, 0.1], [0.04, 0.26], [0.19, 0.38], [0.22, 0.56], [0.235, 0.58], [0.2, 0.62], [0.06, 0.7], [0, 0.71]], W(GOLD, { seg: 16 })), e.lathe([0, y, 0], [[0.212, 0.46], [0.226, 0.5], [0.224, 0.54]], W(RED, { seg: 16 })), mot(e, 'horse', 0, y + 0.7, 0.24, 0.012, ['#ffd070', GOLD, '#8a3f38']), e.in(0, 0, 0, PI, (q) => mot(q, 'horse', 0, y + 0.7, 0.24, 0.012, ['#ffd070', GOLD, '#8a3f38'], { flip: 1 })); // prettier-ignore
}
