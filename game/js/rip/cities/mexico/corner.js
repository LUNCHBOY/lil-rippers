// Where Xóchitl Ibarra has her morning: under the tree at the south end of the square, between her hand cart, her bicycle and more flowers than
// anybody could carry. She stands in the middle of them. In the measures of the whole place.
import { HUE, tone } from '../kit/draw.js';
import { bunch, bicycle, crate, bush } from '../kit/things.js';
import { FLOWERS as F } from './plan.js';
const { PI, sin, cos } = Math,
  GOLD = '#ff9a1f',
  YEL = '#ffcf2e',
  W = (c, o) => ({ m: 'wall', c, s: null, ...o });
/** a tall bucket of tin, h to its rim, full to bursting */
function bucket(out, x, z, r, h, c, kind, o = {}) {
  out.lathe([x, 0, z], [[r * 0.72, 0], [r * 0.98, h - 0.03], [r * 1.06, h - 0.03, tone(o.tin || '#8fa6b8', 0.25)], [r * 1.06, h], [r * 0.93, h, '#3a4a5e'], [0, h - 0.06]], W(o.tin || '#8fa6b8', { seg: 12 })); // prettier-ignore
  for (const y of [h * 0.35, h * 0.7]) out.lathe([x, y, z], [[r * (0.72 + 0.26 * (y / h)) + 0.012, 0], [r * (0.72 + 0.26 * (y / h)) + 0.014, 0.025]], W(tone(o.tin || '#8fa6b8', 0.2), { seg: 12 })); // prettier-ignore
  bunch(out, x, h - 0.05, z, c, { kind, n: o.n || 11, r: r * 0.95, h: 0.05, up: o.up || 0.26, pot: 0, k: o.k || 1.1, c2: o.c2, eye: o.eye, wide: 0.9 }); // prettier-ignore
  if (o.s !== null) out.hard({ t: 'cyl', c: out.P(x, h / 2, z), r: r + 0.03, h: h / 2 }, { s: 'metal' });
}
export function corner(out) {
  const { x, z, yaw } = F;
  // round her in a half ring, open to the back. The one before her has the rim where her hands are
  out.in(x, 0, z, yaw, (o) => {
    bucket(o, 0.06, 0.46, 0.19, 0.6, GOLD, 'big', { n: 15, k: 0.95, c2: YEL, eye: '#e8641a' });
    const L = [
      [-0.5, 0.62, 0.17, 0.4, '#e8447a', 'big', { n: 9, k: 0.9, tin: '#59bdbb' }],
      [0.6, 0.6, 0.17, 0.42, '#ffffff', 'spike', { n: 11, up: 0.4 }],
      [-0.98, 0.32, 0.18, 0.34, YEL, 'big', { n: 9, k: 1, c2: GOLD }],
      [1.05, 0.22, 0.18, 0.36, '#c9a0f0', 'ball', { n: 11, up: 0.32, tin: '#e8705c' }],
      [0.24, 1.02, 0.16, 0.28, HUE.red, 'daisy', { n: 11, k: 1.3 }],
      [-0.34, 1.12, 0.15, 0.26, '#ffb0c8', 'daisy', { n: 10, k: 1.3, tin: '#e2b04a' }],
    ]; // prettier-ignore
    for (const [a, b, r, h, c, k, q] of L) bucket(o, a, b, r, h, c, k, q);
  });
  cart(out);
  // the bicycle she comes with, before sunrise. The box behind the saddle is as wide as she is, and still full
  const B = F.bike;
  bicycle(out, B.x, B.z, { yaw: B.yaw, c: '#2f8f7c', lean: 0.12 });
  out.in(B.x, 0, B.z, B.yaw, (o) => {
    crate(o, -0.6, 0.0, 0.46, 0.26, 0.62, { y: 0.72, c: '#b9703f', s: null });
    for (const [a, b, c, k] of [[-0.68, -0.18, GOLD, 'big'], [-0.52, 0.0, YEL, 'big'], [-0.68, 0.17, '#e8447a', 'daisy'], [-0.52, -0.2, '#ffffff', 'spike']]) bunch(o, a, 0.94, b, c, { kind: k, n: 6, r: 0.12, h: 0.04, up: 0.24, pot: 0, k: 1.05 }); // prettier-ignore
    bunch(o, 0.64, 0.92, 0, GOLD, { kind: 'big', n: 6, r: 0.11, h: 0.03, up: 0.18, pot: 0, k: 1 });
  });
}
/** a hand cart with two wheels, heaped with marigolds. Its shafts look towards you */
function cart(out) {
  const { x, z, yaw } = F.cart,
    P = '#e8447a',
    N = '#2b2547';
  out.in(x, 0, z, yaw, (o) => {
    o.box([0, 0.56, 0], [1.24, 0.07, 0.74], W('#b9703f'));
    for (const s of [-1, 1]) {
      o.box([0, 0.72, s * 0.36], [1.26, 0.26, 0.045], W(P));
      o.box([0, 0.86, s * 0.36], [1.3, 0.045, 0.075], W(HUE.butter));
      o.box([s * 0.62, 0.72, 0], [0.045, 0.26, 0.7], W(tone(P, -0.12)));
      // small painted flowers on its side
      for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) o.poly([0, 1, 2, 3].map((q) => { const t = (j / 5) * 2 * PI, r = 0.05, e = [[0, 0], [0.6, -0.34], [1, 0], [0.6, 0.34]][q]; return [s * (-0.46 + i * 0.23 + (cos(t) * e[0] - sin(t) * e[1]) * r), 0.71 + (sin(t) * e[0] + cos(t) * e[1]) * r, s * 0.3845]; }), { m: 'mark', c: i % 2 ? HUE.butter : '#fff1d6', s: null }); // prettier-ignore
      // a wheel
      const w = s * 0.45, R = 0.36, n = 16; // prettier-ignore
      for (let i = 0; i < n; i++) { const [a, b] = [(i / n) * 2 * PI, ((i + 1) / n) * 2 * PI]; o.rod([cos(a) * R + 0.12, 0.38 + sin(a) * R, w], [cos(b) * R + 0.12, 0.38 + sin(b) * R, w], 0.026, W(N, { seg: 5, open: 1 })); } // prettier-ignore
      for (let i = 0; i < 5; i++) { const a = (i / 5) * PI; o.rod([0.12 - cos(a) * R, 0.38 - sin(a) * R, w], [0.12 + cos(a) * R, 0.38 + sin(a) * R, w], 0.011, { m: 'thin', c: '#e2b04a', s: null, seg: 4 }); } // prettier-ignore
      o.rod([0.12, 0.38, w - 0.04], [0.12, 0.38, w + 0.04], 0.055, W('#e2b04a', { seg: 9 }));
      o.rod([-0.6, 0.6, s * 0.26], [-1.12, 0.66, s * 0.24], 0.024, W('#8a4f3e', { seg: 6 }));
      o.box([-0.5, 0.27, s * 0.28], [0.06, 0.54, 0.06], W('#8a4f3e'));
    }
    o.rod([-1.12, 0.66, -0.25], [-1.12, 0.66, 0.25], 0.026, W(N, { seg: 6 }));
    // the heap: a hill of leaves, marigolds all over it, wrapped bunches lying on the edge
    for (const [a, r] of [[-0.3, 0.32], [0.3, 0.34], [0, 0.36]]) bush(o, a, 0.8, 0, r, { c: '#5f8f48', bloom: a ? GOLD : YEL, n: 24, k: 0.068, tufts: 6, dabs: 5, seg: 7, rings: 4 }); // prettier-ignore
    for (let i = 0; i < 10; i++) { const a = -0.5 + (i % 5) * 0.25, b = i < 5 ? 0.24 : -0.24; bunch(o, a, 0.86, b, [GOLD, '#e8447a', YEL, '#ffffff', GOLD][i % 5], { kind: i % 5 === 3 ? 'spike' : 'big', n: 4, r: 0.1, h: 0.03, up: 0.2 + (i % 3) * 0.04, pot: 0, k: 1 }); } // prettier-ignore
    o.hardBox([0, 0.55, 0], [1.3, 1.1, 0.95], { s: 'wood' });
    o.hardBox([-0.88, 0.6, 0], [0.5, 0.2, 0.5], { s: 'wood', d: 1 });
  });
}
