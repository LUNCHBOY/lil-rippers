// THE CHILDREN'S ROOM: small corners, everything at a child's height. Blocks, a tortoise to climb, a slide, a table full of water, a wall of
// lights, pipes that sound, a disc that turns, a cave with cushions. kidsThings is pure and runs in node; kidsLife(L) is what moves and answers.
import { tone, rect, flat, disc, floorOn, dice, pool } from '../kit/draw.js';
import { stool } from '../kit/things.js';
import { C } from './look.js';
import { U, DECK, ROOMS } from './plan.js';
import { onWall } from './shell.js';
import { W, loft, mot } from './clay.js';
import { bag, hanging } from './stuff.js';
const { PI, sin, cos, min, max } = Math,
  R = ROOMS.kids,
  RED = '#ee4b4b',
  YEL = '#ffd15a',
  BLU = '#2f8fd8',
  GRN = '#34a884',
  PNK = '#f2709c',
  ORA = '#ff8a3c',
  CRM = '#fff1d6',
  DEEP = '#4a2f6a',
  ALL = [RED, YEL, BLU, GRN, PNK, ORA];
/** where things are that both halves need */
export const AT = { disc: [-16.5, 20.0], water: [-10.2, 18.9], pipes: [13.2, 16.6], lights: [-19.2, -14.2], mobile: [-24.4, 5.7, 16.4] };
/** a round cushion with a dent in its middle where the button is */
const CUSHION = [[0.22, 0], [0.29, 0.025], [0.325, 0.08], [0.31, 0.14], [0.24, 0.185], [0.14, 0.205], [0.05, 0.19], [0.03, 0.175, CRM], [0, 0.18]];
/** a rug or a field of colour on the floor: a soft blob */
const blob = (out, x, z, a, b, c, y, seed = 1) => floorOn(out, Array.from({ length: 40 }, (_, i) => { const t = (i / 40) * 2 * PI, k = 1 + 0.09 * sin(t * 3 + seed) + 0.05 * sin(t * 5 + seed * 2); return [x + cos(t) * a * k, z + sin(t) * b * k]; }), c, y); // prettier-ignore
const block = (out, x, y, z, w, h, d, c, o = {}) => (out.span([x - w / 2, y, z - d / 2], [x + w / 2, y + h, z + d / 2], W(c, { cap: tone(c, 0.24), ...(y ? {} : { skip: 'y' }) })), o.free || out.hardBox([x, y + h / 2, z], [w, h, d], { s: 'wood' })); // prettier-ignore
/** a big block of foam in cloth: its edges give, and on each side a round field with a picture. A tall one is two on top of each other */
function toy(out, x, y, z, w, h, d, c, names = [], c2) {
  if (c2) {
    const m = h * 0.52;
    foam(out, x, y, z, w, m, d, c, names), foam(out, x, y + m, z, w - 0.06, h - m, d - 0.06, c2, [...names.slice(1), names[0]]);
  } else foam(out, x, y, z, w, h, d, c, names);
  out.hardBox([x, y + h / 2, z], [w, h, d], { s: 'wood' });
}
function foam(out, x, y, z, w, h, d, c, names) {
  const e = min(0.09, h * 0.16), b = (0.1 / min(w, d)) * min(1, h); // prettier-ignore
  loft(out, [[y, w - e, d - e, x, z, b, tone(c, -0.1)], [y + e * 0.7, w, d, x, z, b], [y + h - e * 0.7, w, d, x, z, b, tone(c, 0.12)], [y + h, w - e, d - e, x, z, b, tone(c, 0.24)]], c); // prettier-ignore
  [[0, d, w], [PI / 2, w, d], [PI, d, w], [-PI / 2, w, d]].forEach(([a, deep, wide], i) => out.in(x, y, z, a, (q) => { const r = min(h, wide) * 0.42, n = names[i % names.length]; flat(q, disc(0, h / 2, r, 26), deep / 2 + 0.004, tone(c, 0.22)), n && mot(q, n, 0, h / 2 - r * 0.62, r * 1.24, deep / 2 + 0.008, [CRM, tone(c, -0.3), DEEP]); })); // prettier-ignore
}
export function kidsThings(out) {
  const d = R.z0 + DECK.d, x = DECK.slide; // prettier-ignore
  // ---- the floor: islands of colour, sun from the three windows
  blob(out, -28.2, 17.2, 2.5, 3.5, '#8fd0c0', 0.004, 1), blob(out, -24.9, 18.6, 2.1, 2.2, '#f7a98a', 0.0075, 3), blob(out, -16.8, 14.2, 2.0, 1.7, '#f9c6d2', 0.004, 5), blob(out, -10.4, 18.7, 3.0, 2.7, '#8cc8ec', 0.004, 2), blob(out, AT.disc[0], AT.disc[1], 1.75, 1.6, '#ffd97a', 0.0075, 4); // prettier-ignore
  floorOn(out, rect(R.x0 + 0.1, R.z0 + 0.1, R.x1 - 0.1, d - 0.05), '#c08a6a', 0.004);
  for (const [a, b] of [[-29.4, -24.4], [-21.8, -16.2], [-13.6, -8.6]]) for (let i = 0; i < 4; i++) { const w = (b - a) / 4, u = a + i * w + 0.1; (out.pools ||= []).push({ P: [[u, 21.4], [u + w - 0.2, 21.4], [u + w - 0.9, 17.0], [u - 0.7, 17.0]].map(([p, q]) => out.P(p, 0.022, q)), c: '#fff2b8', a: 0.42 }); } // prettier-ignore
  // round stones to hop over, from the door to the water
  [[-12.9, 13.4], [-13.7, 14.2], [-13.6, 15.2], [-13.0, 16.1], [-12.9, 17.1]].forEach(([a, b], i) => (floorOn(out, disc(a, b, 0.34, 18), ALL[i], 0.011), floorOn(out, disc(a, b, 0.24, 16), tone(ALL[i], 0.35), 0.0145))); // prettier-ignore
  // ---- the slide
  out.poly([[x - 0.6, U, d], [x - 0.6, 0.25, d + 6.4], [x + 0.6, 0.25, d + 6.4], [x + 0.6, U, d]], { m: 'wall', c: BLU, s: 'metal', two: 1 }); // prettier-ignore
  for (const q of [-1, 1]) out.in(x + q * 0.66, 0, 0, -PI / 2, (o) => { o.prism([[d, U - 0.1], [d + 6.4, 0.1], [d + 6.4, 0.55], [d, U + 0.35]], -0.06, 0.06, { m: 'wall', c: RED, s: 'wood' }); }); // prettier-ignore
  for (let i = 0; i < 6; i++) { const t = (i + 0.6) / 6.2, y = U - t * (U - 0.25), z = d + t * 6.4, s = 0.16; out.poly([[x - 0.28, y + s * 0.6 + 0.012, z - s], [x, y - s * 0.6 + 0.012, z + s], [x + 0.28, y + s * 0.6 + 0.012, z - s], [x, y + s * 0.1 + 0.012, z - s * 0.1]].reverse(), { m: 'mark', c: '#bfe4ff', s: null, two: 1 }); } // prettier-ignore
  block(out, x, 0, d + 6.95, 1.7, 0.16, 0.95, PNK, { free: 1 });
  // under it a hill, closed on both sides: nobody stands behind a slide where the eye cannot follow
  for (const q of [-1, 1]) out.in(x + q * 0.56, 0, 0, -PI / 2, (o) => { const F = (P, z, c) => flat(o, q < 0 ? P : P.map(([u, v]) => [u, v]), z, c, { m: 'wall', two: 1 }); F([[d, 0.01], [d + 6.35, 0.01], [d + 6.35, 0.16], [d, U - 0.12]], 0, '#ffb84a'); const k = q > 0 ? -1 : 1; F([[d, 0.01], [d + 5.6, 0.01], [d + 4.2, 0.62], [d + 2.6, 0.9], [d + 1.2, 1.5], [d, 1.3]], k * 0.006, '#5fb89a'), F([[d, 0.01], [d + 3.4, 0.01], [d + 2.0, 0.42], [d, 0.62]], k * 0.012, '#2f8f86'), F(disc(d + 1.05, 2.55, 0.42, 16), k * 0.006, '#fff1c0'), F(disc(d + 1.05, 2.55, 0.29, 14), k * 0.012, RED); }); // prettier-ignore
  for (let i = 0; i < 6; i++) { const h = U - ((i + 1) / 6) * (U - 0.25) - 0.12; if (h > 0.1) out.hardBox([x, h / 2, d + (i + 0.5) * 1.0667], [1.2, h, 1.0667], { s: 'wood' }); } // prettier-ignore
  // ---- big soft blocks: steps up to the deck, a castle in the corner
  toy(out, -13.6, 0, d + 0.75, 1.5, 2.9, 1.3, BLU, ['goose', 'fish', 'cat'], YEL), toy(out, -13.6, 0, d + 2.15, 1.5, 1.5, 1.3, RED, ['horse', 'owl', 'star']), toy(out, -23.3, 0, d + 0.75, 1.3, 1.8, 1.3, GRN, ['hippo', 'lion', 'tree']); // prettier-ignore
  toy(out, -30.2, 0, 14.0, 1.3, 1.3, 1.3, RED, ['cat', 'owl']), toy(out, -30.25, 1.3, 14.05, 1.0, 0.9, 1.0, YEL, ['sun', 'flower']), toy(out, -30.2, 0, 17.4, 1.3, 1.3, 1.3, BLU, ['fish', 'boat']), toy(out, -30.25, 1.3, 17.35, 1.0, 0.9, 1.0, GRN, ['tree', 'goose']); // prettier-ignore
  // the gate between the two towers, an arch a child walks through
  out.in(-30.2, 0, 15.7, PI / 2, (q) => { const N = 9, L = Array.from({ length: N + 1 }, (_, i) => [cos((i / N) * PI) * 0.62, 1.0 + sin((i / N) * PI) * 0.5]); for (let i = 0; i < N; i++) { const [a, b] = [L[i], L[i + 1]]; q.prism([[a[0], a[1]], [a[0], 1.72], [b[0], 1.72], [b[0], b[1]]], -0.42, 0.42, W(ORA)); } for (const s of [-1, 1]) q.span([s > 0 ? 0.62 : -1.04, 0, -0.42], [s > 0 ? 1.04 : -0.62, 1.72, 0.42], W(ORA, { skip: 'y' })); flat(q, disc(0, 1.6, 0.08, 10), 0.424, CRM); }); // prettier-ignore
  out.hardBox([-30.2, 1.61, 15.7], [0.84, 0.22, 2.08], { s: 'wood' }), out.hardBox([-30.2, 0.8, 14.86], [0.84, 1.6, 0.42], { s: 'wood' }), out.hardBox([-30.2, 0.8, 16.54], [0.84, 1.6, 0.42], { s: 'wood' }); // prettier-ignore
  for (const [z, c] of [[14.05, RED], [17.35, YEL]]) out.lathe([-30.25, 2.2, z], [[0.62, 0], [0.6, 0.06], [0, 0.85]], W(c, { seg: 14, s: 'wood' })), out.rod([-30.25, 3.0, z], [-30.25, 3.5, z], 0.014, W(DEEP, { seg: 5 })), out.poly([[-30.25, 3.5, z], [-30.25, 3.24, z], [-30.25, 3.37, z + 0.42]], W(PNK, { two: 1 })); // prettier-ignore
  toy(out, -30.1, 0, 19.7, 1.5, 0.55, 1.2, PNK, ['star', 'flower']), toy(out, -28.5, 0, 20.0, 0.9, 0.5, 0.9, YEL, ['sun', 'fish']); // prettier-ignore
  // small ones, half a tower, lying about
  const D = dice(8);
  for (let i = 0; i < 7; i++) block(out, -27.7 + (i % 2) * 0.03, i * 0.2, 13.5, 0.24 - (i % 3) * 0.02, 0.2, 0.24, ALL[i % 6], { free: 1 });
  for (let i = 0; i < 12; i++) { const a = -29.3 + D() * 2.2, b = 14.6 + D() * 4.2; out.in(a, 0, b, D() * 3, (q) => (i % 3 ? q.span([-0.11, 0.006, -0.11], [0.11, 0.21, 0.11], W(ALL[i % 6], { cap: tone(ALL[i % 6], 0.25), skip: 'y' })) : q.prism([[-0.2, 0.006], [0.2, 0.006], [0, 0.22]], -0.09, 0.09, W(ALL[i % 6])))); } // prettier-ignore
  // ---- the tortoise everybody climbs on
  out.in(-26.0, 0, 18.5, 0.75, (q) => {
    // the shell is one smooth dome with an orange rim, and painted on it one plate in the middle and six round it
    const dome = Array.from({ length: 8 }, (_, i) => [1.1 * cos((i / 7) * PI * 0.5), 0.4 + 0.6 * sin((i / 7) * PI * 0.5)]),
      on = (a, e) => [sin(a) * cos(e) * 1.108, 0.4 + 0.607 * sin(e), cos(a) * cos(e) * 1.108], // prettier-ignore
      plate = (a, e, r, c) => { // a patch that follows the dome: the middle, a ring half way, the edge
        const P = (t, k) => { const m = 1 / (1 + 0.05 * cos(t * 6)), v = e + cos(t) * r * k * m; return on(a + (sin(t) * r * k * m) / max(0.35, cos(e)), v); }, N = 28; // prettier-ignore
        for (let i = 0; i < N; i++) { const [t, u] = [(i / N) * 2 * PI, ((i + 1) / N) * 2 * PI]; q.poly([on(a, e), P(u, 0.55), P(t, 0.55)], W(c)), q.poly([P(t, 0.55), P(u, 0.55), P(u, 1), P(t, 1)], W(c)); } // prettier-ignore
      };
    q.lathe([0, 0, 0], [[0.98, 0.17], [1.12, 0.22], [1.15, 0.3], [1.13, 0.38], [1.08, 0.42]], W('#e8a23c', { seg: 30 })), q.lathe([0, 0, 0], dome, W('#2a8f7a', { seg: 30 }));
    for (let i = 0; i < 6; i++) plate((i / 6) * 2 * PI, 0.5, 0.36, i % 2 ? '#4fb890' : '#6fcfa4');
    { const N = 28, P = (i, r) => { const t = (i / N) * 2 * PI; return on(t, PI / 2 - r); }; for (let i = 0; i < N; i++) q.poly([on(0, PI / 2), P(i, 0.2), P(i + 1, 0.2)], W('#8fdcb0')), q.poly([P(i, 0.2), P(i, 0.4), P(i + 1, 0.4), P(i + 1, 0.2)], W('#8fdcb0')); } // prettier-ignore
    for (const [a, b] of [[-0.78, 0.8], [0.78, 0.8], [-0.78, -0.8], [0.78, -0.8]]) q.lathe([a, 0, b], [[0.24, 0], [0.28, 0.04], [0.26, 0.2], [0.2, 0.32]], W('#ffd98a', { seg: 16 }));
    q.rod([0, 0.36, 1.0], [0, 0.66, 1.52], 0.24, W('#ffd98a', { seg: 16, r2: 0.2 })), q.ball([0, 0.8, 1.66], 0.33, W('#ffe2a0', { seg: 20, rings: 13 }));
    for (const s of [-1, 1]) q.ball([s * 0.17, 0.88, 1.93], 0.05, W('#3a2648', { seg: 8, rings: 6 })), q.ball([s * 0.24, 0.74, 1.88], 0.055, W('#ffb59a', { seg: 7, rings: 5 })); // prettier-ignore
    q.tube([[-0.13, 0.72, 1.955], [-0.06, 0.675, 1.98], [0.06, 0.675, 1.98], [0.13, 0.72, 1.955]], 0.013, W('#b8553f', { seg: 4 }));
    q.hard({ t: 'cyl', c: q.P(0, 0.36, 0), r: 1.12, h: 0.36 }, { s: 'wood' }), q.hard({ t: 'cyl', c: q.P(0, 0.48, 0), r: 0.62, h: 0.48 }, { s: 'wood' }), q.hard({ t: 'cyl', c: q.P(0, 0.5, 1.6), r: 0.3, h: 0.5 }, { s: 'wood' }); // prettier-ignore
  });
  // ---- under the deck: a cave with cushions and books, and the wall of lights
  out.span([-24.4, 0.006, R.z0 + 0.05], [-21.5, 0.22, 11.2], W('#7a4f9a', { cap: '#9a6ab8', skip: 'y' })), out.hardBox([-22.95, 0.11, 10.12], [2.9, 0.22, 2.15], { s: 'wood' }); // prettier-ignore
  [[-24.0, 9.6, RED], [-23.2, 9.5, YEL], [-22.3, 9.55, GRN], [-21.9, 10.4, PNK], [-23.9, 10.6, BLU]].forEach(([a, b, c], i) => out.in(a, 0.22, b, i * 0.7, (q) => q.lathe([0, 0, 0], CUSHION, W(c, { seg: 22 })))); // prettier-ignore
  [[-23.0, 10.5, 0.4], [-22.5, 10.8, -0.5]].forEach(([a, b, k], i) => out.in(a, 0.226, b, k, (q) => { for (const s of [-1, 1]) q.poly([[0, 0.005, -0.15], [0, 0.005, 0.15], [s * 0.22, 0.05, 0.15], [s * 0.22, 0.05, -0.15]], W(CRM, { two: 1 })), q.poly([[s * 0.05, 0.022, -0.09], [s * 0.05, 0.022, 0.06], [s * 0.18, 0.05, 0.06], [s * 0.18, 0.05, -0.09]], { m: 'mark', c: ALL[i + (s > 0 ? 2 : 0)], s: null, two: 1 }); })); // prettier-ignore
  hanging(out, -23.0, 2.3, U - 0.42, 10.0, '#ffd98a', 1.2), pool(out, -23.0, 0.236, 10.1, 1.1, 0.9, { c: '#ffc46a', a: 0.6 });
  onWall(out, 'kids', 'n', (q, a, b, X) => {
    // the cave's back: a shelf of books lying and standing, night with stars round it
    flat(q, rect(min(X(-24.4), X(-21.5)), 0.22, max(X(-24.4), X(-21.5)), 2.9), 0.012, '#3a2a6a');
    for (let i = 0; i < 12; i++) mot(q, 'star', X(-24.2 + ((i * 0.618) % 1) * 2.5), 1.75 + ((i * 0.37) % 1) * 0.95, 0.13 + (i % 3) * 0.05, 0.018, [YEL], { m: 'glow' });
    q.span([min(X(-24.2), X(-21.7)), 0.95, 0.01], [max(X(-24.2), X(-21.7)), 1.0, 0.26], W(YEL));
    for (let i = 0; i < 17; i++) { const u = X(-24.1) + (X(-21.8) - X(-24.1)) * (i / 16.5), h = 0.26 + ((i * 7) % 5) * 0.045; q.span([u - 0.05, 1.0, 0.04], [u + 0.05, 1.0 + h, 0.22], W(ALL[(i * 5) % 6], { skip: 'y' })); } // prettier-ignore
    // the hills of the long walls run on here, between the openings
    for (const [u, v] of [[R.x0, -28], [-14.0, -12.4], [-9.0, R.x1]]) { const [l, r] = [min(X(u), X(v)), max(X(u), X(v))], H = (y, h, p) => [[l, 0.2], [r, 0.2], ...Array.from({ length: 7 }, (_, i) => [r + ((l - r) * i) / 6, y + h * sin((r + ((l - r) * i) / 6) * 0.9 + p)])]; flat(q, H(1.35, 0.3, 1), 0.006, '#5fb89a'), flat(q, H(0.68, 0.16, 3), 0.01, '#2f8f86'); } // prettier-ignore
    // the board behind the lights
    const [l, r] = [min(X(AT.lights[0]), X(AT.lights[1])), max(X(AT.lights[0]), X(AT.lights[1]))]; // prettier-ignore
    q.span([l - 0.1, 0.4, 0.004], [r + 0.1, 2.3, 0.05], W('#2a1f4a')), flat(q, rect(l, 0.5, r, 2.2), 0.056, '#38295f');
    // Leave both arches clear, including the jump onto the high beam.
    [-29.6, -28.35, -24.6, -22.55, -20.5, -18.45, -16.4, -14.35, -12.6].forEach((u, i) =>
      paper(q, X(u), U + 1.1 + (i % 2) * 0.22, 0.95, 0.75, i));
  });
  (out.pools ||= []).push({ P: [[-19.2, 9.6], [-14.2, 9.6], [-14.6, 11.4], [-18.8, 11.4]].map(([p, q]) => out.P(p, 0.022, q)), c: '#c07ae0', a: 0.4 });
  // boots and coats by the door
  out.span([-8.9, 0.006, R.z0 + 0.05], [-7.1, 0.42, R.z0 + 0.5], W(YEL, { skip: 'y' })), out.hardBox([-8.0, 0.21, R.z0 + 0.27], [1.8, 0.42, 0.45], { s: 'wood' });
  for (let i = 0; i < 4; i++) { const u = -8.68 + i * 0.45; for (const s of [-0.07, 0.07]) out.span([u + s - 0.05, 0.006, 9.62], [u + s + 0.05, 0.09, 9.86], W(ALL[i], { skip: 'y' })), out.span([u + s - 0.05, 0.09, 9.62], [u + s + 0.05, 0.26, 9.73], W(ALL[i], { skip: 'y' })); out.span([u - 0.13, 0.8, 9.05], [u + 0.13, 1.3, 9.16], W(ALL[(i + 2) % 6])), out.ball([u, 1.36, 9.1], 0.035, W(DEEP, { seg: 6, rings: 4 })); } // prettier-ignore
  // ---- drawing: a low round table, stools, crayons
  const [tx, tz] = [-16.9, 13.9]; // prettier-ignore
  out.lathe([tx, 0, tz], [[0.42, 0], [0.38, 0.05], [0.12, 0.1], [0.12, 0.46], [0.95, 0.5], [0.95, 0.56], [0, 0.561, tone(CRM, 0.1)]], W(CRM, { seg: 22 })), out.hard({ t: 'cyl', c: [tx, 0.28, tz], r: 0.95, h: 0.28 }, { s: 'wood' }); // prettier-ignore
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257 + 0.4, u = tx + sin(a) * 1.28, v = tz + cos(a) * 1.28; // prettier-ignore
    stool(out, u, v, ALL[i], 0.32);
    out.in(tx + sin(a) * 0.62, 0.568, tz + cos(a) * 0.62, a + 0.15, (q) => { floorOn(q, rect(-0.2, -0.14, 0.2, 0.14), '#ffffff', 0.004); floorOn(q, disc(-0.05, 0, 0.075, 9), ALL[(i + 1) % 6], 0.008), floorOn(q, rect(0.04, -0.07, 0.15, -0.04), ALL[(i + 3) % 6], 0.008), floorOn(q, rect(-0.15, 0.08, 0.14, 0.1), GRN, 0.008); }); // prettier-ignore
    out.rod([tx + sin(a + 0.6) * 0.5, 0.58, tz + cos(a + 0.6) * 0.5], [tx + sin(a + 0.8) * 0.68, 0.58, tz + cos(a + 0.8) * 0.68], 0.014, W(ALL[(i + 2) % 6], { seg: 6 }));
  }
  for (let i = 0; i < 6; i++) out.rod([tx + cos(i) * 0.05, 0.57, tz + sin(i) * 0.05], [tx + cos(i) * 0.09, 0.8, tz + sin(i) * 0.09], 0.013, W(ALL[i], { seg: 5 }));
  out.lathe([tx, 0.561, tz], [[0.08, 0], [0.1, 0.14], [0.085, 0.14], [0.07, 0.02]], W(BLU, { seg: 10 }));
  // ---- the table full of water: two basins, a stream from one to the other, boats
  const [wx, wz] = AT.water; // prettier-ignore
  const basin = (x0, z0, x1, z1, h, c) => { out.span([x0, 0, z0], [x1, h - 0.14, z1], W(c, { skip: 'yY' })); const t = 0.12; for (const [a, b, e, f] of [[x0, z0, x1, z0 + t], [x0, z1 - t, x1, z1], [x0, z0 + t, x0 + t, z1 - t], [x1 - t, z0 + t, x1, z1 - t]]) out.span([a, h - 0.14, b], [e, h, f], W(tone(c, 0.12), { cap: CRM })); floorOn(out, rect(x0 + t, z0 + t, x1 - t, z1 - t), '#3fb4e0', h - 0.09); out.hardBox([(x0 + x1) / 2, h / 2, (z0 + z1) / 2], [x1 - x0, h, z1 - z0], { s: 'stone' }); }; // prettier-ignore
  basin(wx - 1.7, wz - 0.7, wx + 0.55, wz + 1.1, 0.62, PNK), basin(wx + 0.67, wz - 1.1, wx + 2.0, wz + 1.1, 0.95, YEL);
  out.poly([[wx + 0.1, 0.545, wz + 0.05], [wx + 0.1, 0.545, wz + 0.45], [wx + 0.8, 0.93, wz + 0.45], [wx + 0.8, 0.93, wz + 0.05]], W('#bfeaff', { two: 1 }));
  for (const [a, b, c, k] of [[-1.2, 0.6, RED, 0.5], [-0.5, -0.2, YEL, 2.2], [-1.3, -0.25, GRN, 1.3]]) out.in(wx + a, 0.535, wz + b, k, (q) => { q.prism([[-0.15, 0.07], [-0.1, 0], [0.1, 0], [0.18, 0.07]], -0.06, 0.06, W(c)), q.poly([[0.0, 0.09, 0], [0, 0.36, 0], [0.14, 0.12, 0]], W(CRM, { two: 1 })); }); // prettier-ignore
  for (let i = 0; i < 7; i++) floorOn(out, disc(wx - 1.35 + ((i * 0.618) % 1) * 1.6, wz - 0.4 + ((i * 0.37) % 1) * 1.2, 0.1 + (i % 3) * 0.04, 10), '#8fdcf4', 0.534 + 0.003 * i); // prettier-ignore
  // ---- a seat under the windows, all along, with cushions; bags and a bear left on it
  for (const [a, b, c] of [[-29.4, -24.4, BLU], [-21.8, -16.2, PNK], [-13.6, -8.6, GRN]]) {
    out.span([a, 0, 21.35], [b, 0.4, 21.95], W(CRM, { skip: 'yY' })), out.hardBox([(a + b) / 2, 0.24, 21.65], [b - a, 0.48, 0.6], { s: 'wood' });
    const n = 5, w = (b - a) / n; // prettier-ignore
    for (let i = 0; i < n; i++) { out.span([a + i * w + 0.02, 0.4, 21.33], [a + (i + 1) * w - 0.02, 0.49, 21.94], W(i % 2 ? tone(c, 0.3) : c, { cap: tone(c, i % 2 ? 0.5 : 0.2) })); out.in(a + (i + 0.5) * w, 0, 21.35, PI, (q) => flat(q, disc(0, 0.2, 0.11, 12), 0.005, tone(c, i % 2 ? 0 : 0.3))); } // prettier-ignore
  }
  bag(out, -27.0, 0.49, 21.6, RED, 0.8), bag(out, -9.4, 0.49, 21.6, YEL, 0.8);
  out.in(-18.4, 0.49, 21.62, PI, (q) => { const c = '#b87a4a'; q.ball([0, 0.17, 0], 0.17, W(c, { seg: 10, rings: 7 })), q.ball([0, 0.42, 0.02], 0.13, W(c, { seg: 10, rings: 7 })), q.ball([0, 0.39, 0.12], 0.06, W('#e8bf8a', { seg: 8, rings: 6 })); for (const s of [-1, 1]) q.ball([s * 0.1, 0.53, 0], 0.045, W(c, { seg: 7, rings: 5 })), q.ball([s * 0.05, 0.45, 0.135], 0.016, W('#3a2648', { seg: 6, rings: 4 })), q.rod([s * 0.12, 0.26, 0.05], [s * 0.2, 0.12, 0.14], 0.05, W(c, { seg: 7 })), q.rod([s * 0.08, 0.06, 0.08], [s * 0.12, 0.06, 0.26], 0.06, W(c, { seg: 7 })); }); // prettier-ignore
  // ---- the long walls: a landscape somebody painted with a very big brush
  for (const side of ['w', 'e'])
    onWall(out, 'kids', side, (q, a, b) => {
      const n = 26, hill = (y, h, k, p) => [[a, 0.03], [b, 0.03], ...Array.from({ length: n + 1 }, (_, i) => [b + ((a - b) * i) / n, y + h * sin((i / n) * k * PI + p)])]; // prettier-ignore
      flat(q, hill(3.3, 0.7, 2.2, 0.4), 0.006, '#ffb05a'), flat(q, hill(2.3, 0.6, 2.8, 2), 0.01, '#f08a6a'), flat(q, hill(1.35, 0.4, 2.4, 4), 0.014, '#5fb89a'), flat(q, hill(0.62, 0.2, 3.4, 1), 0.018, '#2f8f86'); // prettier-ignore
      const s = side === 'w' ? 1 : -1, m = (a + b) / 2; // prettier-ignore
      flat(q, disc(m + s * 3.5, 5.3, 1.3, 40), 0.008, '#fff1c0'), flat(q, disc(m + s * 3.5, 5.3, 0.98, 36), 0.012, ORA);
      // few and large: one animal, one tree, two geese on their way
      const L = side === 'w' ? [['horse', 0.2, 1.5, 2.7]] : [['lion', 0.4, 2.15, 2.1]];
      [...L, ['tree', -4.3, 1.9, 3.0], ['goose', -2.2, 5.4, 1.05], ['goose', -0.5, 6.0, 0.8]].forEach(([k, u, y, h]) => mot(q, k, m + s * u, y, h, 0.024, k === 'tree' ? ['#2f9d7a', '#7a4a4a'] : k === 'goose' ? [CRM, '#ffd0a0', DEEP] : k === 'lion' ? [CRM, '#ffd0a0', RED] : [CRM, '#f7b8b8', DEEP], { flip: s < 0 })); // prettier-ignore
      if (side === 'w') for (let i = 0; i < 4; i++) paper(q, m + 2.6 - i * 1.15, 0.72 + (i % 2) * 0.14, 0.8, 0.62, i + 11);
    });
  // ---- overhead: strings of drawings and flags from the deck to the windows
  for (const [z, k] of [[13.6, 0], [18.8, 3]]) {
    const F = (t) => [R.x0 + 0.1 + t * (R.x1 - R.x0 - 0.2), 6.6 - 0.9 * sin(t * PI) * (0.7 + 0.3 * cos(t * 4 * PI)), z + sin(t * 5) * 0.2], N = 26; // prettier-ignore
    out.tube(Array.from({ length: 27 }, (_, i) => F(i / 26)), 0.012, { m: 'thin', c: DEEP, s: null, seg: 4 });
    for (let i = 1; i < N; i++) { const a = F(i / N - 0.011), b = F(i / N + 0.011); out.poly(i % 3 ? [a, b, [(a[0] + b[0]) / 2, a[1] - 0.46, (a[2] + b[2]) / 2]] : [a, b, [b[0], b[1] - 0.4, b[2]], [a[0], a[1] - 0.4, a[2]]], W(i % 3 ? ALL[(i + k) % 6] : '#fffaf0', { two: 1 })); } // prettier-ignore
  }
  // ---- upstairs: a ship's wheel and a spyglass at the rail, soft seats, steps of colour from door to door
  out.lathe([-17.6, U, 11.35], [[0.28, 0], [0.24, 0.06], [0.07, 0.12], [0.06, 1.0], [0, 1.02]], W(BLU, { seg: 10 })), out.in(-17.6, U + 1.0, 11.52, 0, (q) => { for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI, b = ((i + 1) / 8) * 2 * PI; q.rod([0, 0, 0], [cos(a) * 0.46, sin(a) * 0.46, 0], 0.022, W(YEL, { seg: 5 })), q.rod([cos(a) * 0.34, sin(a) * 0.34, 0], [cos(b) * 0.34, sin(b) * 0.34, 0], 0.03, W(ORA, { seg: 6 })); } q.ball([0, 0, 0], 0.08, W(RED, { seg: 8, rings: 6 })); }), out.hard({ t: 'cyl', c: [-17.6, U + 0.6, 11.4], r: 0.3, h: 0.6 }, { s: 'wood' }); // prettier-ignore
  [[-28.4, 9.75, PNK], [-29.5, 10.2, GRN], [-30.3, 11.2, BLU], [-29.3, 11.4, YEL]].forEach(([a, b, c]) => { out.lathe([a, U, b], CUSHION.map(([r, y]) => [r * 1.55, y * 2.1]), W(c, { seg: 24 })), out.hard({ t: 'cyl', c: [a, U + 0.21, b], r: 0.46, h: 0.21 }, { s: 'cloth' }); }); // prettier-ignore
  for (let i = 0; i < 13; i++) { const u = -24.2 + i * 0.98; if (u > -13 || u < -24.4) continue; floorOn(out, disc(u, 10.72 + (i % 2 ? 0.16 : -0.16), 0.27, 14), ALL[i % 6], U + 0.005), floorOn(out, disc(u, 10.72 + (i % 2 ? 0.16 : -0.16), 0.18, 12), tone(ALL[i % 6], 0.35), U + 0.009); } // prettier-ignore
  // the pipes stand on a low red box along the east wall
  const [p0, p1] = AT.pipes; // prettier-ignore
  out.span([-7.62, 0.006, p0 - 0.15], [-7.03, 0.34, p1 + 0.15], W(RED, { skip: 'y', cap: tone(RED, 0.2) })), out.hardBox([-7.32, 0.17, (p0 + p1) / 2], [0.6, 0.34, p1 - p0 + 0.3], { s: 'wood' }); // prettier-ignore
  for (let i = 0; i < 8; i++) { const z = p0 + 0.2 + (i * (p1 - p0 - 0.4)) / 7, h = 1.9 - i * 0.14; out.lathe([-7.32, 0.34, z], [[0.14, 0], [0.14, h], [0.19, h + 0.09], [0.15, h + 0.09], [0.12, h - 0.1]], W(ALL[i % 6], { seg: 12 })); out.hardBox([-7.32, 0.385 + h / 2, z], [0.6, h + 0.09, (p1 - p0 - 0.4) / 7], { s: 'metal' }); out.in(-7.32, 0.34, z, -PI / 2, (q) => { flat(q, disc(0, 0.32, 0.07, 10), 0.142, DEEP), flat(q, [[-0.06, 0.4], [0.06, 0.4], [0, 0.5]], 0.142, CRM); }); } // prettier-ignore
  void C;
}
/** a child's drawing: a sheet with something on it that is nearly a cat */
function paper(q, x, y, w, h, i) {
  const k = ((i * 37) % 7) * 0.012 - 0.036, Q = (u, v) => [x + u * w - v * h * k, y + v * h + u * w * k], F = (P, z, c) => flat(q, P.map(([u, v]) => Q(u, v)), z, c); // prettier-ignore
  F([[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]], 0.03, ['#fffaf0', '#fff3c8', '#e2f4ff'][i % 3]), F([[-0.46, 0.05], [0.46, 0.05], [0.46, 0.24], [-0.46, 0.2]], 0.033, ['#6ac08a', '#4fb0d8', '#f0a04a'][(i * 2) % 3]); // prettier-ignore
  mot(q, ['cat', 'top', 'hippo', 'sun', 'boat', 'owl', 'flower', 'fish', 'tree'][i % 9], x, y + h * 0.18, h * 0.66, 0.036, [ALL[i % 6], ALL[(i + 2) % 6], DEEP], { flip: i % 2 });
  F([[-0.04, 0.93], [0.04, 0.93], [0.04, 1.03], [-0.04, 1.03]], 0.045, RED);
}
/** what moves here and answers a hand. L: the life of the place */
export function kidsLife(L) {
  const mine = (g) => (L.zones.things('kids', g), g);
  // the disc: a very large flat top with a rim to hold on to
  const [dx, dz] = AT.disc, turn = { v: 0.5 }; // prettier-ignore
  const plate = mine(L.put((o) => {
    o.lathe([0, 0, 0], [[0.2, 0.03], [1.0, 0.16], [1.08, 0.22], [1.0, 0.28]], W(RED, { seg: 24 }));
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI, b = ((i + 1) / 12) * 2 * PI; o.poly([[0, 0.281, 0], [sin(a), 0.281, cos(a)], [sin(b), 0.281, cos(b)]], W(i % 2 ? YEL : BLU)); } // prettier-ignore
    o.lathe([0, 0.28, 0], [[0.12, 0], [0.09, 0.4], [0.3, 0.44], [0.3, 0.49], [0, 0.5]], W(CRM, { seg: 14 }));
  }, [dx, 0, dz])); // prettier-ignore
  L.touch('kids-disc', 'Give it a spin', [dx - 0.5, 0.6, dz - 0.4], 1.7, () => ((turn.v = min(9, turn.v + 4)), L.play('whirl', [dx, 0.5, dz], 12, 1)));
  // the wheels in the water
  const [wx, wz] = AT.water, wheel = { v: 1.2 }, wheels = [[wx - 0.35, 0.86, wz + 0.8, RED], [wx + 1.35, 1.3, wz + 0.5, GRN]].map(([x, y, z, c]) => mine(L.put((o) => { for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI; o.poly([[cos(a) * 0.06, sin(a) * 0.06, -0.09], [cos(a) * 0.3, sin(a) * 0.3, -0.09], [cos(a) * 0.3, sin(a) * 0.3, 0.09], [cos(a) * 0.06, sin(a) * 0.06, 0.09]], W(i % 2 ? c : CRM, { two: 1 })); } o.prism(disc(0, 0, 0.09, 12), -0.12, 0.12, W(YEL)); }, [x, y, z]))); // prettier-ignore
  const drops = Array.from({ length: 12 }, () => { const g = mine(L.put((o) => o.ball([0, 0, 0], 0.045, W('#c8f0ff', { seg: 6, rings: 4 })), [0, -9, 0])); return { g, t: 9, x: 0, z: 0 }; }); // prettier-ignore
  L.touch('kids-water', 'Splash', [wx - 1.8, 0.7, wz], 1.5, () => { wheel.v = 7; L.play('splash', [wx, 0.7, wz], 12, 1); for (const q of drops) (q.t = 0), (q.x = (Math.random() - 0.5) * 1.6), (q.z = (Math.random() - 0.5) * 1.4), (q.v = 2.2 + Math.random() * 1.3); }); // prettier-ignore
  // the wall of lights: every hand draws the next picture on it, point by point
  const N = [20, 7], PICS = [['0110000110', '1001111001', '1000000001', '1010000101', '1000110001', '0100000010', '0011111100'], ['0000110000', '0000110000', '0011111100', '1111111111', '0111111110', '0001111000', '0000110000'], ['0011001100', '0111111110', '1111111111', '1111111111', '0111111110', '0011111100', '0000110000']]; // prettier-ignore
  const pic = PICS.map((P, n) => mine(L.put((o) => { for (let i = 0; i < N[0]; i++) for (let j = 0; j < N[1]; j++) { const on = i > 4 && i < 15 && P[j][i - 5] === '1'; flat(o, disc((i - 9.5) * 0.245, (3 - j) * 0.235, on ? 0.1 : 0.042, on ? 10 : 6), on ? 0.012 : 0.008, on ? [RED, YEL, PNK][n] : ['#7a62b8', '#4f7fb8', '#9a62b8'][(i + j * 2) % 3], { m: 'glow' }); if (on) flat(o, disc((i - 9.5) * 0.245, (3 - j) * 0.235, 0.055, 8), 0.016, '#fff1d6', { m: 'glow' }); } }, [(AT.lights[0] + AT.lights[1]) / 2, 1.35, R.z0 + 0.06]))); // prettier-ignore
  let shown = 0;
  const show = () => pic.forEach((g, i) => (g.userData.on = i === shown));
  show();
  L.touch('kids-lights', 'Change the picture', [-16.7, 1.2, R.z0 + 0.7], 1.7, () => ((shown = (shown + 1) % pic.length), show(), L.play('lamps', [-16.7, 1.3, 9.2], 12, 1)));
  L.touch('kids-pipes', 'Play the pipes', [-7.9, 1.1, (AT.pipes[0] + AT.pipes[1]) / 2], 1.7, () => L.play('pipes', [-7.4, 1.2, 15], 14, 1));
  // overhead: birds, tops and a fish on a crossed stick, turning slowly
  const [mx, my, mz] = AT.mobile, mobile = mine(L.put((o) => { o.rod([0, 0, 0], [0, 1.6, 0], 0.012, W(DEEP, { seg: 4 })); for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI, r = i % 2 ? 1.5 : 1.05, y = -0.5 - (i % 3) * 0.32; if (i < 3) o.rod([sin(a) * r, 0, cos(a) * r], [-sin(a) * (i % 2 ? 1.05 : 1.5), 0, -cos(a) * (i % 2 ? 1.05 : 1.5)], 0.022, W(DEEP, { seg: 5 })); o.rod([sin(a) * r, 0, cos(a) * r], [sin(a) * r, y + 0.4, cos(a) * r], 0.008, W(DEEP, { seg: 4 })); for (const s of [0, PI]) o.in(sin(a) * r, y - 0.35, cos(a) * r, a + PI / 2 + s, (q) => mot(q, ['goose', 'top', 'fish', 'goose', 'star', 'boat'][i], 0, 0, 0.8, 0.004, [ALL[i], tone(ALL[i], 0.4), DEEP], { flip: !!s })); } }, [mx, my, mz])); // prettier-ignore
  let t = 0;
  L.each((dt) => {
    t += dt;
    turn.v += (0.5 - turn.v) * min(1, dt * 0.5), (plate.rotation.y += turn.v * dt);
    wheel.v += (1.2 - wheel.v) * min(1, dt * 0.6);
    wheels.forEach((g, i) => (g.rotation.z += (i ? -1 : 1) * wheel.v * dt));
    mobile.rotation.y = t * 0.12;
    pic.forEach((g) => g.scale.setScalar(g.userData.on ? 1 : 0.0001));
    for (const q of drops) if (q.t < 2) { q.t += dt; const y = 0.55 + q.v * q.t - 4.9 * q.t * q.t; if (y < 0.5) (q.t = 9), q.g.position.set(0, -9, 0); else q.g.position.set(wx - 0.6 + q.x * (0.4 + q.t), y, wz + 0.2 + q.z * (0.4 + q.t)); } // prettier-ignore
  });
}
