// Up where the air is thin: the small metal shelter on the summit with its book, the ropes with flags that show the way down over the snow,
// the edges of the ridge, the ledges of the goats, and the small tent out of the wind.
import { tone, dice } from '../../../map/shape.js';
import { beam, flat, rect, disc, pool } from '../kit/draw.js';
import { sign } from './signs.js';
import { rock, cairn, pebbles, drift, grass } from './nature.js';
import { post, dome } from './camp.js';
import { flags } from './lake.js';
import { AT } from './plan.js';
import { H, SNOW, TONGUE, onLine } from './beds.js';
const { sin, cos, PI, hypot } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  M = (c, o) => ({ m: 'metal', c, s: null, ...o }),
  T = (c, o) => ({ m: 'thin', c, s: null, ...o });
/** four posts of steel, plates between them, a pointed lid. The windows have been without glass for longer than anybody remembers */
export function shelter(out) {
  const w = 1.15, h = 2.15, S = ['#dfe4ee', '#cfd5e4', '#eef0f4', '#c3c9dc']; // prettier-ignore
  out.box([0, 0.06, 0], [2.7, 0.16, 2.7], { m: 'wall', c: '#c9b9ad', s: 'rock' });
  for (const x of [-1, 1]) for (const z of [-1, 1]) out.box([x * w, h / 2 + 0.1, z * w], [0.13, h, 0.13], { m: 'wall', c: '#aab2c9', s: 'metal' });
  // the sides: a plate below, one above, and between them the view. The front (+z) has a door's width open
  for (const [a, open] of [[0, 1], [PI / 2, 0], [PI, 0], [-PI / 2, 0]])
    out.in(0, 0.14, 0, a, (q) => {
      const plate = (x0, y0, x1, y1, i) => (q.box([(x0 + x1) / 2, (y0 + y1) / 2, w], [x1 - x0, y1 - y0, 0.05], W(S[i % 4], { s: 'metal' })), [[x0 + 0.06, y0 + 0.06], [x1 - 0.06, y0 + 0.06], [x0 + 0.06, y1 - 0.06], [x1 - 0.06, y1 - 0.06]].forEach(([x, y]) => flat(q, disc(x, y, 0.018, 5), w + 0.027, '#8f97b4'))); // prettier-ignore
      if (open) plate(-w, 0, -0.5, 0.86, 0), plate(0.5, 0, w, 0.86, 1);
      else plate(-w, 0, 0, 0.86, a > 0 ? 1 : 2), plate(0, 0, w, 0.86, a > 0 ? 3 : 0);
      plate(-w, 1.72, w, 2.12, a > 0 ? 2 : 1);
      beam(q, [-w, 0.86, w - 0.06], [open ? -0.5 : w, 0.92, w + 0.06], '#aab2c9');
      if (open) beam(q, [0.5, 0.86, w - 0.06], [w, 0.92, w + 0.06], '#aab2c9');
      else q.box([0, 1.3, w], [0.06, 0.84, 0.05], W('#aab2c9', { s: 'metal' }));
      if (!open) q.hardBox([0, 1.3, w], [2 * w, 0.8, 0.06], { s: 'metal' }); // one looks out, one does not climb out
      if (a === PI / 2) q.in(0.1, 0, w - 0.034, PI, (r) => sign(r, 'marks', 0, 0.44, 0, 1.7, { board: null })); // read from inside
    });
  // the lid, with the light on it that one sees from the camp
  const R = w + 0.22, tip = [0, h + 0.86, 0]; // prettier-ignore
  for (let i = 0; i < 4; i++) {
    const a = PI / 4 + (i * PI) / 2, p = (b) => [sin(b) * R * 1.414, h + 0.22, cos(b) * R * 1.414], m = [(p(a - PI / 2)[0] + p(a)[0]) / 2, h + 0.22, (p(a - PI / 2)[2] + p(a)[2]) / 2]; // prettier-ignore
    out.poly([p(a - PI / 2), m, tip], W(S[(i * 2 + 1) % 4], { two: 1, back: '#7f86a8', s: 'metal' }));
    out.poly([m, p(a), tip], W(S[(i * 2) % 4], { two: 1, back: '#8a90b0', s: 'metal' }));
    out.rod(p(a), tip, 0.03, M('#f3f4f8', { seg: 5 }));
  }
  out.ball([0, h + 0.93, 0], 0.1, M('#fff6dc', { seg: 9, rings: 6 }));
  out.rod([0, h + 0.95, 0], [0, h + 1.9, 0], 0.018, T('#aab2c9', { seg: 5 }));
  for (const [y, c] of [[1.78, '#d9402f'], [1.52, '#fff1d6']]) out.poly([[0.02, h + y, 0], [0.62, h + y - 0.06, 0.1], [0.6, h + y - 0.24, 0.12], [0.02, h + y - 0.25, 0]], T(c, { two: 1 })); // prettier-ignore
  // brass pins in the floor that point at the other mountains
  for (let i = 0; i < 7; i++) { const a = 0.5 + i * 0.86; out.rod([0, 0.15, 0], [sin(a) * 0.5, 0.16, cos(a) * 0.5], 0.012, M('#e8b84a', { seg: 4 })); } // prettier-ignore
  // the book: on a slope of wood, a pencil on a string, a stone so that the wind does not read it
  beam(out, [-0.28, 0.14, -0.86], [0.28, 0.95, -0.6], '#8a5638');
  out.box([0, 1.0, -0.7], [0.72, 0.05, 0.5], W('#b5714a', { pitch: 0.32 }));
  for (const s of [-1, 1]) out.box([s * 0.15, 1.045, -0.69], [0.29, 0.03, 0.38], W(s < 0 ? '#fff6e2' : '#fff1d6', { pitch: 0.32 }));
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) out.box([s * 0.15, 1.095 - i * 0.02, -0.8 + i * 0.056], [0.2 - (i % 2) * 0.05, 0.004, 0.012], T('#6a5f8c', { pitch: 0.32 })); // prettier-ignore
  out.lathe([0.24, 1.06, -0.76], [[0.055, 0], [0.06, 0.03], [0, 0.06]], W('#a48a86', { seg: 6, flat: 1 }));
  out.rod([-0.32, 1.02, -0.6], [-0.2, 1.08, -0.52], 0.012, T('#ffb83e', { seg: 5 }));
  out.hardBox([0, 0.6, -0.72], [0.7, 0.95, 0.42], { s: 'wood' });
  sign(out, 'book', 0, 1.97, w + 0.1, 0.95, { board: '#5f3a30', t: 0.03, edge: 0.015 });
  pool(out, 0, 0.15, -0.1, 0.9, 0.9, { a: 0.3 });
}
/** the snowfield is shown by ropes with flags on both sides: a wide door above, then always one on the left and one on the right */
export function snowSide(out) {
  const at = (k, s, w) => { const [a, b] = [SNOW[k], SNOW[k + 1] || SNOW[k]], p = SNOW[k - 1] || a, d = [b[0] - p[0], b[1] - p[1]], l = hypot(...d) || 1; return [a[0] - (d[1] / l) * s * w, a[2], a[1] + (d[0] / l) * s * w]; }; // prettier-ignore
  const pole = (p, h, c) => (out.rod([p[0], p[1] - 0.4, p[2]], [p[0], p[1] + h, p[2]], 0.035, W(c, { seg: 6 })), out.ball([p[0], p[1] + h, p[2]], 0.06, W('#ffd56b', { seg: 7, rings: 5 }))); // prettier-ignore
  // the door
  const [A, B] = [at(1, 1, 2.5), at(1, -1, 2.5)];
  pole(A, 2.7, '#d9402f'), pole(B, 2.7, '#d9402f');
  flags(out, [A[0], A[1] + 2.65, A[2]], [B[0], B[1] + 2.65, B[2]], 0.22, 9, { h: 0.34 });
  for (const s of [-1, 1]) for (const k of [2, 3, 4, 5, 6]) { const p = at(k, s, 3.15); pole([p[0], p[1], p[2]], 1.0, k % 2 ? '#d9402f' : '#fff1d6'); out.poly([[p[0], p[1] + 0.95, p[2]], [p[0] + 0.42, p[1] + 0.84, p[2] + 0.06], [p[0], p[1] + 0.68, p[2]]], T(k % 2 ? '#ffd56b' : '#d9402f', { two: 1 })); } // prettier-ignore
  // long waves that the wind has made, and the traces of those who sat down before
  const q = dice(3);
  for (let i = 0; i < 46; i++) {
    const t = i / 46, k = Math.min(SNOW.length - 2, Math.floor(1 + t * (SNOW.length - 2))), f = 1 + t * (SNOW.length - 2) - k, a = SNOW[k], b = SNOW[k + 1], x = a[0] + (b[0] - a[0]) * f, y = a[2] + (b[2] - a[2]) * f, l = hypot(b[0] - a[0], b[2] - a[2]), e = [(b[0] - a[0]) / l, (b[2] - a[2]) / l], z = 17.5 + q.in(-2.2, 2.2), w = q.in(0.3, 0.8); // prettier-ignore
    out.poly([[x, y + 0.012, z - w], [x + e[0] * 0.12, y + 0.012 + e[1] * 0.12, z], [x, y + 0.012, z + w], [x - e[0] * 0.05, y + 0.012 - e[1] * 0.05, z]], { m: 'mark', c: i % 3 ? '#c9cbee' : '#ffffff', s: null, two: 1 }); // prettier-ignore
  }
  for (const [dz, w] of [[-0.7, 0.16], [-0.35, 0.12], [1.1, 0.2]]) for (let k = 1; k < SNOW.length - 1; k++) { const [a, b] = [SNOW[k], SNOW[k + 1]], z = (p) => p[1] + dz + 0.25 * sin(p[0] * 0.5 + dz * 3); out.poly([[a[0], a[2] + 0.01, z(a) + w], [b[0], b[2] + 0.01, z(b) + w], [b[0], b[2] + 0.01, z(b) - w], [a[0], a[2] + 0.01, z(a) - w]], { m: 'mark', c: '#cfd0f2', s: null, two: 1 }); } // prettier-ignore
  // down in the gully: two flags at the jump
  for (const s of [-1, 1]) { const p = TONGUE[3], x = p[0] + s * 1.0, z = p[1] + s * 1.35; out.rod([x, p[2] - 0.6, z], [x, p[2] + 1.5, z], 0.03, W('#d9402f', { seg: 6 })); out.poly([[x, p[2] + 1.48, z], [x + 0.5, p[2] + 1.33, z + 0.05], [x, p[2] + 1.12, z]], T('#ffd56b', { two: 1 })); } // prettier-ignore
}
/** the crest: boulders and cushions of flowers along both edges, so that one feels the air behind them */
export function ridge(out) {
  const L = [
    // over the great wall, looking down on the lake
    [-23.4, -10.6, 1.3, 0.8, 1.0], [-23.3, -7.0, 1.1, 0.55, 1.0], [-22.9, -2.2, 1.6, 0.9, 1.2], [-22.6, 1.2, 1.2, 0.5, 1.0], [-22.9, 4.6, 1.5, 0.8, 1.2], [-23.4, 8.4, 1.3, 0.6, 1.1], [-23.5, 12.2, 1.6, 0.95, 1.2], [-23.6, 20.6, 1.5, 0.9, 1.2],
    // over the valley
    [-31.7, -24.6, 1.6, 1.1, 1.3], [-31.9, -20, 1.4, 0.7, 1.3], [-32.0, -15, 1.5, 0.95, 1.5], [-31.9, -9.6, 1.4, 0.6, 1.3], [-32.0, -4, 1.7, 1.05, 1.5], [-32.2, 2, 1.4, 0.6, 1.4], [-32.1, 7.4, 1.6, 1.0, 1.4], [-31.9, 13, 1.4, 0.7, 1.4], [-31.8, 18.6, 1.7, 1.1, 1.5],
    [-28.6, -8.8, 1.0, 0.55, 0.9], [-28.5, 13.4, 1.2, 0.6, 1.0], [-28.2, 19.8, 1.2, 0.8, 1.0], [-21.6, -23.4, 1.2, 0.7, 1.0], [-24.6, -28.0, 1.5, 0.9, 1.2],
  ]; // prettier-ignore
  for (const [x, z, w, h, d] of L) rock(out, x, z, w, h, d, { seed: x * 3 + z, moss: h < 0.56, snow: h > 1.02 });
  for (const [x, z, h] of [[-24.0, -13.2, 1.0], [-27.6, 5.0, 1.1], [-24.3, 21.4, 0.95], [-22.6, -21.8, 0.9]]) cairn(out, x, z, h);
  for (const [x, z, a, b, n, k] of [[-26.9, -9.4, 0.9, 0.5, 12, 'sunflower'], [-27.0, 9.4, 0.7, 0.9, 12, 'paintbrush'], [-26.9, 18.6, 0.8, 1.0, 14, 'sunflower'], [-24.4, -26.0, 1.0, 0.6, 12, 'lupine'], [-28.4, -21.4, 0.8, 0.8, 12, 'paintbrush']]) drift(out, k, x, z, a, b, n, { h: [0.16, 0.3] }); // prettier-ignore
  for (const [x, z, r, n] of [[-25.6, -5, 1.5, 9], [-26, 7, 1.3, 9], [-25.4, 15, 1.7, 10], [-25.6, -17.6, 1.4, 8]]) pebbles(out, x, z, r, n);
  post(out, -24.6, -22.0, H[8], 1.9, [['to-summit', 0.2, 1.05], ['to-lake2', 0.9, 1.05]]);
  post(out, -27.0, 14.6, H[9], 1.8, [['snow', PI / 2 + 0.25, 0.95, 1.45], ['to-top', 0.3, 1.05, 1.02]]);
}
/** where the goats live: ledges in the north, a board that says who is looking at whom */
export function goatSide(out) {
  post(out, -6.4, -24.4, H[6], 1.5, [['goats', 0.6, 0.95]]);
  for (const [x, z, w, h, d] of [[-3.0, -24.0, 1.4, 0.85, 1.1], [-8.6, -24.9, 1.1, 0.6, 0.9], [1.9, -22.5, 1.1, 0.9, 0.95], [3.6, -21.9, 1.25, 1.15, 1.0], [2.9, -22.7, 1.3, 1.5, 0.9], [-11.4, -25.2, 1.4, 0.7, 1.0], [-15.6, -25.2, 1.3, 0.8, 1.0], [4.2, 23.4, 1.6, 0.9, 1.1], [10.4, 21.9, 1.3, 0.7, 1.0], [6.7, 19.4, 1.4, 0.6, 1.0], [14.0, -18.0, 1.3, 0.7, 1.0], [16.2, -20.8, 1.5, 1.0, 1.1]]) rock(out, x, z, w, h, d, { seed: x + z * 2, moss: h < 0.75 }); // prettier-ignore
  drift(out, 'columbine', -4.2, -24.4, 0.9, 0.5, 10);
  drift(out, 'sunflower', -9.6, -25.4, 1.2, 0.4, 10);
  drift(out, 'paintbrush', 5.4, 22.9, 1.2, 0.5, 14);
  drift(out, 'columbine', -1.0, -17.6, 0.9, 0.4, 10);
  grass(out, 4.6, 21.6, 6, 1.6, 14, { y: H[3] });
  grass(out, 14.8, -19.8, 5, 2.0, 14, { y: H[1] });
  grass(out, -1.4, -18.8, 5, 1.6, 10, { y: H[5] });
}
/** somebody has camped here, and gone for a walk */
export function lost(out) {
  dome(out, 0.98, 1.12, '#2f8f9a', '#ffd56b', { mat: '#d9402f', lit: 1 });
  out.in(1.25, 0, 0.7, 0.5, (q) => {
    q.lathe([0, 0, 0], [[0.11, 0], [0.12, 0.05], [0.05, 0.07], [0.05, 0.13], [0.1, 0.14]], W('#4a63a8', { seg: 9 }));
    q.lathe([0, 0.15, 0], [[0.09, 0], [0.11, 0.1], [0.1, 0.1, '#5a3040'], [0, 0.08]], M('#d3d8e6', { seg: 10 }));
  });
  for (const [x, z, a] of [[-0.62, 1.15, 0.2], [-0.42, 1.2, -0.1]]) out.box([x, 0.07, z], [0.11, 0.13, 0.29], W('#c9603a', { yaw: a })), out.box([x, 0.17, z - 0.07], [0.11, 0.12, 0.14], W('#8a4a2c', { yaw: a })); // prettier-ignore
  out.in(-1.35, 0, 0.9, 0.35, (q) => sign(q, 'behind', 0, 0.3, 0, 0.52, { board: '#5f3a30', t: 0.02, edge: 0.01, roll: 0.06 }));
}
/** a rope with flags up on the summit, and the edge one may lean on */
export function summit(out) {
  const [x, y, z] = AT.shelter.at;
  for (const [a, b] of [[-23.6, 5.0], [-28.6, -1.6]]) out.rod([a, y, b], [a, y + 2.2, b], 0.04, W('#9a6a4c', { seg: 6 }));
  flags(out, [x, y + 3.0, z], [-23.6, y + 2.15, 5.0], 0.35, 8, { h: 0.26 });
  flags(out, [x, y + 3.0, z], [-28.6, y + 2.15, -1.6], 0.3, 7, { h: 0.26 });
  cairn(out, -28.6, 4.0, 1.25);
  post(out, -24.9, -0.9, y, 1.25, [['height', PI / 2 - 0.3, 1.25, 0.95]]);
  pebbles(out, -25, 3.6, 1.8, 14);
  pebbles(out, -27, -1.6, 1.6, 12);
}
export { rect, onLine, tone };
