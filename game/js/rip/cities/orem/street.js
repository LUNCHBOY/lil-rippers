// The shops along the street and round the food court, and the carts between them. 0, 0, 0 is the middle of a front on the floor, +z the hall.
// Each has its own trade, colour and light, one large thing of its own in the window, and something put down before the door.
import { HUE, tone, beam, flat, rect, disc, lit, pool, arc, holdOn } from '../kit/draw.js';
import { C } from './look.js';
import { H } from './plan.js';
import { sign } from './signs.js';
import { front, doll } from './shops.js';
import { face } from './hall.js';
import { WARES } from './wares2.js';
import { row, rack, ware, bar } from './wares.js';
import * as D from './doorstep.js';
const { PI, cos, sin, min, max } = Math,
  AMBER = '#f8bb6c',
  L = (out, pts, z, c) => lit.flat(out, pts, z, c),
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  box = (out, x, y, z, w, h, d, c, o) => out.span([x - w / 2, y, z - d / 2], [x + w / 2, y + h, z + d / 2], W(c, o)),
  /** a step in the window with the best things on it */
  step = (out, x0, x1, y, z, names, c, o) => (lit.box(out, [(x0 + x1) / 2, 0.42, z], [x1 - x0, y - 0.42, 0.26], c), row(out, x0 + 0.02, x1 - 0.02, y, z + 0.06, names, o)), // prettier-ignore
  wire = (out, x, y, z = -0.42) => L(out, rect(x - 0.005, y, x + 0.005, 2.62), z, HUE.plum),
  /** a lamp on a wire */
  drop = (out, x, y, c) => (wire(out, x, y + 0.14, -0.4), L(out, [[x - 0.15, y], [x + 0.15, y], [x + 0.05, y + 0.16], [x - 0.05, y + 0.16]], -0.396, c), L(out, disc(x, y - 0.01, 0.075, 9, 0.045), -0.392, '#fffbe0')), // prettier-ignore
  hang = (out, x, y, name, o) => (wire(out, x, y + (o?.up ?? 0.25)), ware(out, name, x, y, -0.4, o)),
  /** things that stand out in the hall in a wooden box */
  tray = (out, x, z, w, h, names, o = {}) => {
    box(out, x, 0, z, w, h, 0.42, o.box || '#8a4a38', { s: 'wood' }), box(out, x, h, z, w + 0.05, 0.05, 0.47, o.top || '#c98a5a', { s: 'wood' });
    row(out, x - w / 2 + 0.03, x + w / 2 - 0.03, h + 0.05, z - 0.06, names, o), row(out, x - w / 2 + 0.03, x + w / 2 - 0.03, h + 0.05, z + 0.12, names, { ...o, seed: (o.seed || 1) + 3 });
  }; // prettier-ignore
/** where glass and door are: the door in the middle, at the right, at the left */
const LAY = {
  mid: (a) => ({ win: [[-a + 0.28, -0.75], [0.75, a - 0.28]], door: [-0.55, 0.55] }),
  right: (a) => ({ win: [[-a + 0.28, a - 1.6]], door: [a - 1.36, a - 0.32] }),
  left: (a) => ({ win: [[-a + 1.6, a - 0.28]], door: [-a + 0.32, -a + 1.36] }),
}; // prettier-ignore
/**
 * a shop from a few words. lay · c c2 light floor · back: [[y, names], ..] the wall behind, wood its boards · steps: names of the steps in the windows ·
 * lamps: colours of what hangs · blade: [name, colour, how large] · own(out, a, door): what only this one has
 */
const shop =
  (id, o) =>
  (out, [w]) => {
    const a = w / 2,
      P = LAY[o.lay || 'mid'](a),
      d = o.d || 1.3,
      [p, q] = P.door;
    front(out, w, {
      c: o.c,
      c2: o.c2 || '#8a5338',
      sign: [id, o.sw],
      light: o.light || AMBER,
      floor: o.floor || '#7a4a48',
      d,
      shine: o.shine,
      alt: o.alt,
      ...P,
    });
    // boards behind each window and behind the door, never the same twice
    const parts = [...P.win.map(([u, v]) => [u - 0.12, v + 0.12]), [p - 0.05, q + 0.05]];
    parts.forEach(([u, v], i) => o.back[i % o.back.length] && rack(out, u, v, -d - 0.05, o.back[i % o.back.length], { seed: i * 3 + (o.seed || 1), wood: o.wood, sides: i === parts.length - 1 ? 0 : 1, cols: o.cols, d: 0.26 })); // prettier-ignore
    const S = P.win.flatMap(([u, v]) => (v - u > 2.2 ? [[u + 0.05, u + (v - u) * 0.31], [u + (v - u) * 0.35, u + (v - u) * 0.64], [u + (v - u) * 0.68, v - 0.05]] : [[u + 0.05, (u + v) / 2 - 0.03], [(u + v) / 2 + 0.03, v - 0.05]])); // prettier-ignore
    (o.steps || []).forEach((n, i) => n && S[i] && step(out, ...S[i], [0.6, 0.76, 0.56, 0.7][(i + (o.seed || 0)) % 4], i % 2 ? -0.62 : -0.54, n, o.wood || '#6a3830', { seed: i * 2 + 1, k: 1.12, cols: o.cols })); // prettier-ignore
    (o.lamps || []).forEach((c, i, A) => { const [u, v] = P.win[i % P.win.length], n = Math.ceil(A.length / P.win.length), j = Math.floor(i / P.win.length); drop(out, u + ((v - u) * (j + 0.5)) / n, 2.16 + ((i * 3) % 4) * 0.03, c); }); // prettier-ignore
    if (o.blade) D.blade(out, o.blade[3] ?? a - 0.02, o.blade[0], o.blade[1], { k: o.blade[2] || 1.1, ...o.bo });
    D.necks(out, -a + 0.9, a - 0.9, w > 5 ? 5 : w > 4 ? 4 : 3);
    o.own?.(out, a, P);
  };
/** a coil of cloth, wood, rope: rings lying one on the other */
const barrel = (out, x, z, h, r, c = '#a8623f') => {
  out.lathe([x, 0, z], [[r * 0.84, 0], [r, h * 0.5], [r * 0.84, h], [r * 0.7, h, '#4a2a34'], [0, h * 0.94]], W(c, { seg: 12 }));
  for (const y of [0.2, 0.74]) out.lathe([x, h * y, z], [[r * 0.95, 0], [r * 0.985, h * 0.07], [r * 0.8, h * 0.07]], W('#4a3f78', { seg: 12 }));
  out.hard({ t: 'cyl', c: out.P(x, h / 2, z), r, h: h / 2 }, { s: 'wood' });
}; // prettier-ignore
/** a clock on tall feet, taller than you */
const tall = (out, x, z, h, c, t) => {
  for (const [y, w, e] of [[0, 0.44, 0.26], [0.26, 0.32, h * 0.52], [h * 0.52 + 0.24, 0.46, 0.5]]) lit.box(out, [x, y, z], [w, e, 0.2], c);
  const y = h * 0.52 + 0.5;
  L(out, rect(x - 0.1, 0.42, x + 0.1, h * 0.52 + 0.14), z + 0.104, tone(c, -0.45)), L(out, disc(x, 0.62, 0.075, 12), z + 0.11, '#ffd56b'), L(out, rect(x - 0.008, 0.62, x + 0.008, h * 0.52 + 0.12), z + 0.108, '#d9a24a');
  L(out, disc(x, y, 0.185, 18), z + 0.104, '#d9a24a'), L(out, disc(x, y, 0.16, 18), z + 0.108, '#fff6e0');
  for (const [r, l] of [[t, 0.085], [t * 12, 0.13]]) L(out, bar([x, y], [x + sin(r) * l, y + cos(r) * l], 0.016), z + 0.113, HUE.plum);
  L(out, [[x - 0.27, h * 0.52 + 0.74], [x + 0.27, h * 0.52 + 0.74], [x, h * 0.52 + 0.98]], z + 0.1, tone(c, 0.15));
}; // prettier-ignore
/** a potter's bowl, a dish, a jar: turned, standing in the hall */
const urn = (out, x, z, h, r, c, c2) => {
  out.lathe([x, 0, z], [[r * 0.5, 0], [r * 0.95, h * 0.4], [r, h * 0.55], [r, h * 0.55, c2], [r * 0.94, h * 0.68, c2], [r * 0.94, h * 0.68], [r * 0.55, h * 0.9], [r * 0.7, h], [r * 0.55, h, '#3a2747'], [0, h * 0.9]], W(c, { seg: 14 })); // prettier-ignore
  out.hard({ t: 'cyl', c: out.P(x, h / 2, z), r, h: h / 2 }, { s: 'stone' });
};
export const STREET = {
  bears: shop('bears', {
    sw: 3.0, c: '#8f2f45', c2: '#f0c890', lay: 'mid', light: '#ffc98a', seed: 1,
    back: [[[0.92, 'bear blocks bear'], [1.38, 'bear bear sheep'], [1.86, 'bear train bear']], [[0.92, 'bear robot bear'], [1.38, 'sheep bear bear'], [1.86, 'bear bear blocks']], [[1.38, 'bear bear bear'], [1.86, 'bear bear']]],
    cols: ['#c98a5a', '#e8443f', '#a8623f', '#ffc24a', '#e0b080', '#2f8f88', '#8a5a48', '#e8447a'], lamps: ['#e8443f', '#2f8f88', '#ffc24a', '#e8443f'], blade: ['bear', '#8f2f45', 1.2], bo: { c1: '#c98a5a' },
    own(out, a) {
      // a large one in each window, a whole family on the bench outside
      ware(out, 'bear', -1.7, 0.44, -0.55, { k: 3.4, c: '#a8623f' }), ware(out, 'bear', -1.1, 0.44, -0.4, { k: 1.8, c: '#e0b080' }), ware(out, 'bear', 1.2, 0.44, -0.45, { k: 2.2, c: '#f0d8b8' }), ware(out, 'bear', 1.85, 0.44, -0.55, { k: 3.0, c: '#8a5a48' });
      box(out, -1.65, 0.3, 0.45, 1.3, 0.08, 0.38, '#c98a5a', { s: 'wood' });
      for (const x of [-2.2, -1.1]) box(out, x, 0, 0.45, 0.08, 0.3, 0.34, '#8a4a38', { s: 'wood' });
      for (const [x, k, c, s] of [[-2.05, 1, '#c98a5a', '#e8443f'], [-1.66, 0.78, '#e8c9a0', '#2f8f88'], [-1.32, 0.6, '#8a5a48', '#ffc24a']]) out.in(x, 0.38, 0.42, 0.15 * (x + 1.6), (q) => teddy(q, k, c, s));
      D.bag(out, 1.9, 0.42, 0.3, '#ffc24a', 0.9), a;
    },
  }),
  clocks: shop('clocks', {
    alt: 1,
    sw: 2.5, c: '#23405f', c2: '#d9a24a', lay: 'left', light: '#ffcf8a', seed: 2, wood: '#5a3444',
    back: [[[0.92, 'clock hourglass cuckoo clock lamp clock'], [1.38, 'cuckoo clock cuckoo clock hourglass'], [1.86, 'clock cuckoo clock cuckoo clock']], [[1.0, 'clock hourglass clock'], [1.5, 'cuckoo clock']]],
    cols: ['#c9743a', '#ffc24a', '#8a4a38', '#2f8f88', '#e8443f', '#d9a24a'], lamps: ['#d9a24a', '#d9a24a', '#d9a24a'], blade: ['clock', '#23405f', 1.25], bo: { c1: '#ffc24a' },
    own(out) {
      tall(out, 0.1, -0.7, 1.7, '#8a4a38', 0.52), tall(out, 0.85, -0.62, 1.45, '#2f5f78', 0.545), tall(out, 1.7, -0.7, 1.75, '#7a2f45', 0.5);
      // one outside, taller than you, that is always right
      box(out, 1.75, 0, 0.4, 0.5, 1.5, 0.3, '#7a3f34', { s: 'wood' }), box(out, 1.75, 1.5, 0.4, 0.62, 0.56, 0.36, '#8f4f3e', { s: 'wood' });
      face(out, [[1.42, 2.06, 0.6], [2.08, 2.06, 0.6], [1.75, 2.34, 0.6]], [1.75, 2, 9], '#a8623f', { two: 1 });
      flat(out, disc(1.75, 1.78, 0.22, 20), 0.584, '#d9a24a'), flat(out, disc(1.75, 1.78, 0.19, 20), 0.588, '#fff6e0'), flat(out, rect(1.6, 0.3, 1.9, 1.32), 0.554, '#3a2747'), flat(out, disc(1.75, 0.6, 0.1, 14), 0.56, '#ffd56b'), flat(out, rect(1.74, 0.6, 1.76, 1.3), 0.557, '#d9a24a');
      flat(out, bar([1.75, 1.78], [1.67, 1.85], 0.022), 0.593, HUE.plum), flat(out, bar([1.75, 1.78], [1.79, 1.94], 0.016), 0.596, HUE.plum);
    },
  }),
  camp: shop('camp', {
    sw: 3.2, c: '#9a4a28', c2: '#3f5a48', lay: 'right', light: '#ffc274', seed: 3, d: 1.5, wood: '#6a4430',
    back: [[[0.92, 'kettle lantern mug pack boot kettle'], [1.38, 'pack mug lantern folded pack'], [1.86, 'folded pack tent folded lantern']], [[0.92, 'boot boot'], [1.38, 'kettle lantern'], [1.86, 'folded pack']]],
    cols: ['#e8443f', '#2f8f88', '#ffc24a', '#3f6fd8', '#5f8f5a', '#e8765a'], blade: ['lantern', '#9a4a28', 0.9], bo: { dy: -0.16 },
    own(out, a) {
      // a tent in the window with a lamp in it, a fire of paper, the kettle on a hook over it
      L(out, [[-2.25, 0.44], [-0.75, 0.44], [-1.5, 1.72]], -0.95, '#d8702f'), L(out, [[-1.5, 1.72], [-0.75, 0.44], [-0.35, 0.44], [-1.25, 1.72]], -0.955, '#a84f28'), L(out, [[-1.85, 0.44], [-1.15, 0.44], [-1.5, 1.42]], -0.945, '#ffe39a'), L(out, [[-1.85, 0.44], [-1.68, 0.44], [-1.5, 1.42]], -0.94, '#f2a04a');
      for (const [x, y, k, c] of [[0, 0.44, 1, '#ff8a3a'], [0.02, 0.44, 0.66, '#ffc24a'], [0.0, 0.44, 0.34, '#fff3b0']]) L(out, [[x - 0.2 * k, y], [x + 0.2 * k, y], [x + 0.13 * k, y + 0.26 * k], [x, y + 0.52 * k], [x - 0.15 * k, y + 0.24 * k]], -0.6 + 0.1 * (1 - k), c);
      for (const s of [-1, 1]) L(out, bar([-0.28 * s, 0.44], [0.24 * s, 0.52], 0.07), -0.55 + s * 0.01, '#7a4a3a');
      L(out, bar([-0.42, 0.44], [0, 1.62], 0.03), -0.62, '#6a4430'), L(out, bar([0.42, 0.44], [0, 1.62], 0.03), -0.62, '#6a4430'), L(out, rect(-0.006, 1.28, 0.006, 1.6), -0.61, HUE.plum), ware(out, 'kettle', 0, 1.0, -0.6, { k: 1.05, c: '#3f6fd8' });
      hang(out, 0.75, 1.85, 'pack', { k: 1.15, c: '#e8443f', c2: '#ffc24a', up: 0.4 }), hang(out, -0.35, 2.05, 'boot', { k: 0.95, c: '#8a5a3a' });
      // outside: a canoe on its end, a paddle, sticks in a barrel
      out.in(-a + 0.42, 0, 0.3, 0, (q) => { const n = 9, E = (t, s) => [s * 0.27 * Math.sin(PI * (0.04 + 0.92 * t)) ** 0.6, 0.03 + t * 2.5, 0.12 - 0.02 * t]; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, K = (t) => [0, 0.03 + t * 2.5, 0.12 - 0.02 * t + 0.24 * Math.sin(PI * (0.04 + 0.92 * t)) ** 0.6]; for (const s of [-1, 1]) q.poly([E(t0, s), E(t1, s), K(t1), K(t0)], W(i % 4 === 1 ? '#fff1d6' : s > 0 ? '#c2402f' : '#e0553a', { two: 1 })); } q.hardBox([0, 1.25, 0.18], [0.5, 2.5, 0.3], { s: 'wood' }); });
      barrel(out, 0.55, 0.4, 0.55, 0.2);
      for (const [i, x] of [0.47, 0.55, 0.63].entries()) out.rod([x, 0.5, 0.4], [x + (i - 1) * 0.08, 1.28 + i * 0.05, 0.36], 0.016, W(['#ffc24a', '#e8443f', '#2f8f88'][i], { seg: 5 }));
    },
  }),
  clay: shop('clay', {
    alt: 1,
    sw: 2.6, c: '#2a4f96', c2: '#f0c890', lay: 'mid', light: '#ffd6a0', seed: 4, wood: '#b5663a',
    back: [[[0.92, 'vase bowlset teapot'], [1.38, 'teapot vase mug'], [1.86, 'mug bowlset vase']], [[0.92, 'bowlset vase mug'], [1.38, 'vase teapot'], [1.86, 'teapot bowlset mug']], [[1.38, 'mug mug vase'], [1.86, 'vase teapot']]],
    steps: ['teapot', 'vase vase', 'bowlset', 'teapot'], cols: ['#2f5fb0', '#e8765a', '#fff1d6', '#2f8f88', '#ffc24a', '#c2502f', '#8fb8e0'], lamps: ['#c9743a', '#2f8f88'], blade: ['teapot', '#2a4f96', 1.3], bo: { c1: '#ffc24a', c2: '#fff1d6', dy: -0.12 },
    own(out) {
      urn(out, -1.95, 0.42, 0.95, 0.27, '#c9653a', '#fff1d6'), urn(out, -1.42, 0.46, 0.6, 0.2, '#2f5fb0', '#8fb8e0'), urn(out, 1.6, 0.44, 0.72, 0.24, '#2f8f88', '#ffc24a');
      // Leaves grow from the lip of the tall pot and curl upwards at the tips.
      for (let i = 0; i < 5; i++) {
        const a = i * 1.26, y = 1.04 + 0.035 * i;
        out.poly(disc(0.19, 0, 0.19, 11, 0.095).map(([u, v]) =>
          [-1.95 + u * cos(a) - v * sin(a), 0.88 + (y - 0.88) * (u / 0.38), 0.42 + u * sin(a) + v * cos(a)]),
        W(['#5f9a5c', '#7fb86a'][i % 2], { two: 1 }));
      }
    },
  }),
  letters: shop('letters', {
    sw: 2.6, c: '#e0b48a', c2: '#a83a4a', lay: 'left', light: '#ffe2b8', seed: 2, wood: '#9a5a3a',
    back: [[[0.92, 'letters pens cover letters'], [1.38, 'pens letters pile'], [1.86, 'letters crane letters']], [[1.38, 'pens letters'], [1.86, 'letters pile']]],
    steps: ['letters', 'pens', 'letters'], lamps: ['#e8443f', '#2f8f88'], blade: ['letters', '#a83a4a', 1.2], bo: { c1: '#ffd56b', dy: -0.1 },
    own(out) { [[-0.15, 1.85, '#e8443f'], [0.25, 1.65, '#ffc24a'], [0.62, 1.92, '#2f8f88'], [1.0, 1.7, '#e8447a'], [1.4, 1.88, '#3f6fd8']].forEach(([x, y, c], i) => hang(out, x, y, 'crane', { k: 1.05, c, up: 0.28, turn: i % 2 ? -1 : 1 })), tray(out, 0.95, 0.4, 0.9, 0.62, 'letters pens cover', { seed: 1, box: '#a83a4a' }); },
  }),
  kites: shop('kites', {
    sw: 2.6, c: '#2f86b0', c2: '#fff1d6', lay: 'right', light: '#ffe0a8', seed: 5, wood: '#a8623f',
    back: [[[0.92, 'windmill boxed windmill'], [1.38, 'kite kite kite']], [[1.38, 'windmill windmill']]],
    cols: ['#e8443f', '#ffc24a', '#e8447a', '#8fe3cf', '#3f5fd8', '#fff1d6'], blade: ['kite', '#b03a4f', 1.05], bo: { c1: '#ffc24a', c2: '#e8443f', dy: -0.16 },
    own(out, a) {
      // the large ones: a box of air with a tail, and a bird over the door
      for (const [x, y, k, c, e] of [[-1.05, 0.7, 2.9, '#e8443f', '#ffc24a'], [-0.35, 1.15, 2.1, '#3f5fd8', '#8fe3cf'], [0.05, 0.62, 1.6, '#e8447a', '#fff1d6']]) ware(out, 'kite', x, y, -0.5 - k * 0.08, { k, c, c2: e });
      barrel(out, -a + 0.5, 0.42, 0.5, 0.2, '#c98a5a');
      for (let i = 0; i < 6; i++) { const t = i * 1.05, x = -a + 0.5 + cos(t) * 0.12, z = 0.42 + sin(t) * 0.1, X = x + cos(t) * 0.12, Y = 0.95 + (i % 3) * 0.13, c = ['#e8443f', '#ffc24a', '#3f8fe0', '#e8447a', '#8fe3cf', '#fff1d6'][i]; out.rod([x, 0.45, z], [X, Y, z], 0.009, W('#c98a5a', { seg: 4, open: 1 })); for (let j = 0; j < 4; j++) { const b = (j * PI) / 2 + i, u = (q, l) => [X + cos(b + q) * l, Y + sin(b + q) * l, z + 0.02]; out.poly([[X, Y, z + 0.02], u(0, 0.1), u(0.7, 0.13)], W(j % 2 ? c : tone(c, 0.3), { two: 1 })); } }
    },
  }),
  photo: shop('photo', {
    sw: 2.4, c: '#4a3a86', c2: '#ffc24a', lay: 'left', light: '#ffd9a0', seed: 3, wood: '#5a3a5a',
    back: [[[0.92, 'camera boxed camera frame'], [1.38, 'frame camera frame'], [1.86, 'boxed camera frame']], [[1.38, 'camera frame'], [1.86, 'boxed']]],
    steps: ['camera', 'frame', 'camera'], lamps: ['#ffc24a', '#e8443f'], blade: ['camera', '#4a3a86', 1.15], bo: { c1: '#e8443f', dy: -0.1 },
    own(out, a) {
      // a wall of strangers who all smile, and an old camera on three legs
      for (let i = 0; i < 4; i++) hang(out, -0.15 + i * 0.44, 1.62 + (i % 2) * 0.1, 'frame', { k: 0.95, seed: i * 3 + 1, c: ['#c98a5a', '#8a4a38', '#d9a24a', '#e8443f'][i], up: 0.3 });
      const x = a - 0.55, z = 0.42;
      for (const t of [0.3, 2.4, 4.4]) out.rod([x, 0.98, z], [x + cos(t) * 0.28, 0, z + sin(t) * 0.2], 0.018, W('#8a4a38', { seg: 5 }));
      box(out, x, 0.98, z, 0.34, 0.3, 0.2, '#8a4a38'), box(out, x, 0.95, z, 0.4, 0.04, 0.3, '#5a3444'), out.lathe([x, 1.13, z + 0.1], [[0.09, 0], [0.09, 0.12], [0.06, 0.12, '#2b2458'], [0, 0.1]], W('#d9a24a', { seg: 12, tilt: [0, PI / 2, 0] })), box(out, x, 1.02, z - 0.14, 0.36, 0.32, 0.08, '#3a2747');
      out.hardBox([x, 0.65, z], [0.4, 1.3, 0.36], { s: 'wood' });
    },
  }),
  small: shop('small', {
    sw: 2.8, c: '#e88aa0', c2: '#fff1d6', lay: 'mid', light: '#ffe0c4', seed: 1, wood: '#c98a6a',
    back: [[[0.92, 'folded booties duck'], [1.38, 'duck blocks booties'], [1.86, 'folded bear folded']], [[0.92, 'booties folded blocks'], [1.38, 'bear duck'], [1.86, 'folded booties']], [[1.38, 'folded duck'], [1.86, 'blocks folded']]],
    cols: ['#8fd0ee', '#ffd56b', '#ffb0c4', '#8fe3cf', '#e8443f', '#fff1d6', '#b9a5e8'], steps: ['duck', 'booties', 'duck', 'blocks'], blade: ['duck', '#d85a7a', 1.5], bo: { dy: -0.16 },
    own(out, a) {
      // small clothes on a line, with pegs
      for (const s of [-1, 1]) { const x0 = s < 0 ? -a + 0.32 : 0.78; L(out, rect(x0, 2.12, x0 + 1.3, 2.13), -0.44, '#fff6e4'); for (let i = 0; i < 4; i++) ware(out, 'romper', x0 + 0.2 + i * 0.31, 1.82 - (i % 2) * 0.03, -0.42, { k: 1.05, c: ['#8fd0ee', '#ffd56b', '#ffb0c4', '#8fe3cf'][(i + s + 4) % 4], c2: '#fff6e4' }); }
      // a cart to push, with a bear asleep in it
      out.in(1.6, 0, 0.5, -0.5, (q) => { for (const [x, z] of [[-0.18, -0.2], [0.18, -0.2], [-0.18, 0.2], [0.18, 0.2]]) q.lathe([x, 0.11, z], [[0.11, -0.02], [0.11, 0.02], [0.04, 0.03, '#fff1d6'], [0, 0.03]], W('#4a3f78', { seg: 12, tilt: [0, 0, -PI / 2] })); q.span([-0.17, 0.24, -0.32], [0.17, 0.52, 0.32], W('#2f7f9f', { cap: '#fff1d6' })); for (let i = 0; i < 5; i++) { const u = PI * 0.5 + (i / 5) * PI * 0.62, v = PI * 0.5 + ((i + 1) / 5) * PI * 0.62, p = (t, x) => [x, 0.52 + sin(t) * 0.34, 0.02 + cos(t) * 0.36]; q.poly([p(u, -0.18), p(u, 0.18), p(v, 0.18), p(v, -0.18)], W(i % 2 ? '#fff1d6' : '#2f7f9f', { two: 1 })); } q.rod([-0.16, 0.5, 0.3], [-0.16, 0.86, 0.5], 0.014, W('#4a3f78', { seg: 5 })), q.rod([0.16, 0.5, 0.3], [0.16, 0.86, 0.5], 0.014, W('#4a3f78', { seg: 5 })), q.rod([-0.18, 0.86, 0.5], [0.18, 0.86, 0.5], 0.02, W('#e8443f', { seg: 6 })); q.in(0, 0.42, 0.1, PI, (e) => teddy(e, 0.7, '#c98a5a', '#ffc24a')); q.hardBox([0, 0.3, 0], [0.42, 0.6, 0.72], { s: 'cloth' }); });
    },
  }),
  rain: shop('rain', {
    alt: 1,
    sw: 2.3, c: '#2f62a8', c2: '#ffc24a', lay: 'right', light: '#d8e6f4', shine: '#cfe4ff', seed: 2, floor: '#5a6a9a', wood: '#4a5a8a',
    back: [[[0.92, 'rain furled furled rain furled'], [1.38, 'umbrella furled umbrella'], [1.86, 'furled furled umbrella furled']], [[0.92, 'rain'], [1.38, 'furled furled'], [1.86, 'umbrella']]],
    cols: ['#ffc24a', '#e8443f', '#2f8f88', '#e8447a', '#fff1d6', '#3f5fd8'], blade: ['umbrella', '#2f62a8', 1.15], bo: { c1: '#ffc24a', c2: '#e8443f', dy: -0.18 },
    own(out, a) {
      // drops on threads, two dolls who do not mind
      for (let i = 0; i < 9; i++) { const x = -a + 0.45 + i * 0.3, y = 1.72 + ((i * 5) % 4) * 0.18; wire(out, x, y + 0.08, -0.5), L(out, [...arc(x, y, 0.045, PI, 2 * PI, 6), [x, y + 0.11]], -0.49, i % 3 ? '#5fb0e8' : '#a8dcf4'); }
      doll(out, -1.4, -0.62, '#ffc93a', '#e8443f', 1.55), doll(out, -0.75, -0.6, '#e8443f', '#fff1d6', 1.05), ware(out, 'umbrella', -1.15, 1.28, -0.5, { k: 2.4, c: '#e8443f', c2: '#fff1d6' }), ware(out, 'rain', 0.25, 0.44, -0.5, { k: 1.5, c: '#2f8f88' });
      // one that is open, put out to show, and a stand full of the others
      out.in(-1.35, 0.33, 0.56, 0.3, (q) => { for (let i = 0; i < 8; i++) { const u = (i * PI) / 4, v = ((i + 1) * PI) / 4; q.poly([[0, 0.36, 0], [cos(v) * 0.42, 0.1, sin(v) * 0.42], [cos(u) * 0.42, 0.1, sin(u) * 0.42]], W(i % 2 ? '#fff1d6' : '#e8443f', { two: 1, back: '#a83a3a' })); } q.rod([0, 0.36, 0], [0.02, -0.32, 0.03], 0.012, W('#8a4a38', { seg: 5 })); });
      out.lathe([0.35, 0, 0.4], [[0.17, 0], [0.2, 0.5], [0.16, 0.5, '#2b2458'], [0, 0.44]], W('#c98a5a', { seg: 12 }));
      for (let i = 0; i < 5; i++) { const t = i * 1.26, c = ['#e8443f', '#2f8f88', '#ffc24a', '#e8447a', '#3f5fd8'][i], X = 0.35 + cos(t) * 0.1, Z = 0.4 + sin(t) * 0.1; out.rod([X, 0.3, Z], [X + cos(t) * 0.05, 0.72, Z + sin(t) * 0.03], 0.034, W(c, { seg: 6, r2: 0.016 })), out.rod([X + cos(t) * 0.05, 0.72, Z + sin(t) * 0.03], [X + cos(t) * 0.07, 0.86, Z + sin(t) * 0.04], 0.013, W('#8a4a38', { seg: 5 })); }
      D.wet(out, -0.5, 1.3, 0.5);
    },
  }),
  soap: shop('soap', {
    sw: 2.8, c: '#4a8a72', c2: '#fff1d6', lay: 'left', light: '#ffe8c0', seed: 4, wood: '#c98a5a',
    back: [[[0.92, 'pump soapbar pump plant pump'], [1.38, 'soapbar pump soapbar pump'], [1.86, 'plant pump soapbar bottle']], [[1.38, 'soapbar pump'], [1.86, 'pump pump']]],
    cols: ['#b9a5e8', '#ffb0c4', '#8fe3cf', '#ffd56b', '#fff1d6', '#8fc06a'], steps: ['soapbar soapbar', 'pump pump', 'soapbar'], lamps: ['#fff1d6', '#b9a5e8', '#fff1d6'], blade: ['soapbar', '#4a8a72', 1.4], bo: { c1: '#b9a5e8', c2: '#ffb0c4', dy: -0.1 },
    own(out, a) {
      // a bath on four feet, full of suds, right in the way
      out.in(a - 1.0, 0, 0.5, 0, (q) => { const n = 14, E = (i, k, y) => [cos((i / n) * 2 * PI) * 0.6 * k, y, sin((i / n) * 2 * PI) * 0.3 * k]; for (let i = 0; i < n; i++) q.poly([E(i, 0.72, 0.14), E(i, 1, 0.52), E(i + 1, 1, 0.52), E(i + 1, 0.72, 0.14)], W(i % 2 ? '#fff6ea' : '#efe2dc', { two: 1 })), q.rod(E(i, 1, 0.53), E(i + 1, 1, 0.53), 0.028, W('#ffffff', { seg: 5, open: 1 })); for (const s of [-1, 1]) for (const z of [-0.14, 0.14]) q.rod([s * 0.34, 0.16, z], [s * 0.4, 0, z * 1.2], 0.035, W('#d9a24a', { seg: 5, r2: 0.05 })); for (let i = 0; i < 16; i++) { const t = i * 2.4, r = Math.sqrt(i / 16); q.ball([cos(t) * 0.46 * r, 0.52 + (1 - r) * 0.16, sin(t) * 0.2 * r], 0.1 + (i % 3) * 0.03, W(['#ffffff', '#f0e6fa', '#e2f0fa'][i % 3], { seg: 8, rings: 5 })); } q.hardBox([0, 0.28, 0], [1.2, 0.56, 0.58], { s: 'stone' }); });
      for (const [x, c] of [[-0.35, '#b9a5e8'], [-0.05, '#8fc06a'], [0.25, '#b9a5e8']]) wire(out, x, 2.2), L(out, [[x - 0.09, 1.85], [x + 0.09, 1.85], [x + 0.03, 2.2], [x - 0.03, 2.2]], -0.4, c), L(out, [[x - 0.09, 1.85], [x, 1.85], [x - 0.0, 2.2], [x - 0.03, 2.2]], -0.396, tone(c, 0.25));
    },
  }),
  pans: shop('pans', {
    sw: 3.0, c: '#a83f2f', c2: '#f0c890', lay: 'mid', light: '#ffc47a', seed: 1, d: 1.5, wood: '#6a3a34',
    back: [[[0.92, 'pots kettle pots'], [1.38, 'kettle mug pots'], [1.86, 'bowlset kettle pots']], [[0.92, 'kettle pots mug'], [1.38, 'pots bowlset'], [1.86, 'kettle pots kettle']], [[1.38, 'pots kettle'], [1.86, 'bowlset mug']]],
    cols: ['#e8765a', '#2f8f88', '#ffc24a', '#3f6fd8', '#fff1d6', '#c2502f'], steps: ['pots', 'kettle', 'pots', 'bowlset'], blade: ['kettle', '#a83f2f', 1.15], bo: { c1: '#ffc24a', dy: -0.12 },
    own(out, a) {
      // a rail with everything of copper on it
      for (const s of [-1, 1]) { const x0 = s < 0 ? -a + 0.35 : 0.8; L(out, rect(x0, 2.3, x0 + 1.5, 2.33), -0.44, '#5a3444'); ['pan', 'ladle', 'whisk', 'pan', 'ladle'].forEach((n, i) => ware(out, n, x0 + 0.17 + i * 0.3, n === 'pan' ? 1.86 : 1.9, -0.42 + i * 0.004, { k: 0.95, c: '#d9824a' })); }
      tray(out, -1.6, 0.42, 1.1, 0.55, 'mug bowlset mug', { seed: 2, box: '#6a3a34', cols: ['#e8443f', '#ffc24a', '#2f8f88', '#fff1d6'] }), D.bag(out, 1.7, 0.4, -0.3, '#ffc24a', 0.95);
    },
  }),
  stones: shop('stones', {
    alt: 1,
    sw: 3.2, c: '#a8524a', c2: '#e0a870', lay: 'right', light: '#ffcb8a', seed: 3, wood: '#8a5a48',
    back: [[[0.92, 'crystal geode beads crystal geode'], [1.38, 'geode crystal beads geode'], [1.86, 'beads crystal geode crystal beads']], [[0.92, 'geode'], [1.38, 'crystal'], [1.86, 'beads']]],
    cols: ['#8a5fc0', '#3fb8b0', '#e8765a', '#5fa8e8', '#e8447a', '#ffc24a'], steps: ['crystal crystal', '', 'geode geode'], lamps: ['#3fb8b0', '#3fb8b0', '#3fb8b0'], blade: ['crystal', '#7a3a5f', 1.35], bo: { c1: '#b58ae8', dy: -0.18 },
    own(out, a) {
      // half a stone as tall as a child, purple inside
      const Q = (out, x, y, z, k, put) => { put(disc(x, y + 0.55 * k, 0.42 * k, 14, 0.56 * k), 0, '#7a5a58'), put(disc(x, y + 0.55 * k, 0.35 * k, 13, 0.48 * k), 0.006, '#fff1e2'), put(disc(x, y + 0.55 * k, 0.29 * k, 12, 0.42 * k), 0.012, '#a87ae0'), put(disc(x, y + 0.55 * k, 0.17 * k, 9, 0.27 * k), 0.018, '#5a2f8f'); for (let i = 0; i < 12; i++) { const t = i * 0.5236, u = x + cos(t) * 0.23 * k, v = y + 0.55 * k + sin(t) * 0.34 * k; put([[u - 0.035 * k, v - 0.03 * k], [u + 0.035 * k, v - 0.03 * k], [u, v + 0.05 * k]], 0.024, i % 2 ? '#d9b8ff' : '#f6e6ff'); } };
      Q(out, -0.45, 0.44, -0.6, 1.15, (p, z, c) => L(out, p, -0.6 + z, c));
      out.lathe([-1.95, 0, 0.42], [[0.34, 0], [0.4, 0.14], [0.3, 0.3], [0, 0.3]], W('#8a6a62', { seg: 8 })), out.lathe([-1.95, 0.24, 0.4], [[0.3, 0], [0.42, 0.42], [0.3, 0.98], [0, 1.1]], W('#7a5a58', { seg: 9 })), Q(out, -1.95, 0.28, 0, 0.9, (p, z, c) => flat(out, p, 0.86 + z, c));
      out.hardBox([-1.95, 0.6, 0.42], [0.8, 1.2, 0.8], { s: 'stone' });
      tray(out, 0.2, 0.42, 1.0, 0.6, 'geode crystal beads', { seed: 4, box: '#7a3a5f', cols: ['#3fb8b0', '#8a5fc0', '#e8765a'] }), a;
    },
  }),
  slippers: shop('slippers', {
    sw: 2.7, c: '#b0683a', c2: '#fff1d6', lay: 'mid', light: '#ffcf96', seed: 5, wood: '#8a4a38',
    back: [[[0.92, 'slipper folded slipper'], [1.38, 'slipper slipper boot'], [1.86, 'folded slipper folded']], [[0.92, 'slipper boot slipper'], [1.38, 'folded slipper'], [1.86, 'slipper folded slipper']], [[1.38, 'slipper'], [1.86, 'folded slipper']]],
    cols: ['#e8443f', '#c98a5a', '#2f8f88', '#ffc24a', '#8a5fc0', '#e8765a'], steps: ['slipper', 'slipper', 'slipper', 'slipper'], lamps: ['#e8443f', '#ffc24a', '#2f8f88', '#e8443f'], blade: ['slipper', '#8f4a24', 1.3], bo: { c1: '#e8443f', dy: -0.08 },
    own(out, a) {
      // an armchair of tartan, slippers before it, and a dog of cloth who guards them
      out.in(-1.65, 0, 0.5, 0.2, (q) => { q.span([-0.33, 0.12, -0.3], [0.33, 0.42, 0.3], W('#a83a3f')), q.span([-0.33, 0.42, -0.36], [0.33, 0.98, -0.2], W('#a83a3f')); for (const s of [-1, 1]) q.span([s * 0.4 - 0.08, 0.1, -0.32], [s * 0.4 + 0.08, 0.6, 0.28], W('#8f2f3a')); for (const x of [-0.2, 0.02, 0.24]) flat(q, rect(x - 0.02, 0.44, x + 0.02, 0.97), -0.196, '#ffc24a'); for (const y of [0.55, 0.78]) flat(q, rect(-0.33, y, 0.33, y + 0.035), -0.194, '#2f5f58'); q.hardBox([0, 0.3, 0], [0.94, 0.6, 0.62], { s: 'cloth' }), q.hardBox([0, 0.75, -0.28], [0.74, 0.46, 0.16], { s: 'cloth' }); });
      D.parcels(out, 1.7, 0.4, 0.1, [[0.4, 0.16, 0.26, '#e8765a', '#fff1d6', 0.1], [0.4, 0.16, 0.26, '#2f8f88', '#ffc24a', -0.12], [0.36, 0.15, 0.24, '#ffc24a', '#e8443f', 0.3]]), a;
    },
  }),
  maps: shop('maps', {
    alt: 1,
    sw: 2.9, c: '#2a6266', c2: '#c98a4a', lay: 'left', light: '#ffcf8f', seed: 2, d: 1.5, wood: '#6a4038',
    back: [[[0.92, 'scroll globe scroll cover'], [1.38, 'cover scroll compass scroll globe'], [1.86, 'scroll sheet scroll']], [[1.38, 'compass scroll'], [1.86, 'globe cover']]],
    cols: ['#e8443f', '#2f8f88', '#ffc24a', '#3f6fd8', '#c98a5a'], steps: ['compass compass', '', 'scroll'], lamps: ['#ffc24a', '#e8443f'], blade: ['compass', '#1f4a4f', 1.4], bo: { dy: -0.13 },
    own(out, a) {
      // the whole world on a stand, and the valley on the wall
      ware(out, 'globe', 0.45, 0.44, -0.5, { k: 2.7 }), hang(out, -0.5, 1.5, 'sheet', { k: 1.8, up: 0.5 }), hang(out, 1.35, 1.62, 'sheet', { k: 1.6, up: 0.45, seed: 4 });
      const x = a - 0.6, z = 0.44;
      out.ball([x, 0.86, z], 0.31, W('#4fa0c8', { seg: 18, rings: 12 }));
      for (const [u, v, r] of [[0.3, 0.2, 0.13], [-0.5, 0.35, 0.1], [0.1, -0.35, 0.11], [-0.9, -0.1, 0.12], [0.9, 0.05, 0.1], [1.5, 0.3, 0.12]]) { const n = [sin(u) * cos(v), sin(v), cos(u) * cos(v)], e = [cos(u), 0, -sin(u)], g = [-sin(u) * sin(v), cos(v), -cos(u) * sin(v)]; out.poly(disc(0, 0, r, 8, r * 0.75).map(([p, q], i) => { const k = i % 3 ? 1 : 0.78; return [0, 1, 2].map((j) => [x, 0.86, z][j] + n[j] * 0.308 + (e[j] * p + g[j] * q) * k); }), { m: 'thin', c: ['#e8cf8f', '#a8c88a'][(u > 0) | 0], s: null, two: 1 }); }
      for (let i = 0; i < 12; i++) { const t = (i / 12) * 2 * PI, s = ((i + 1) / 12) * 2 * PI; out.rod([x + cos(t) * 0.35, 0.8, z + sin(t) * 0.35], [x + cos(s) * 0.35, 0.8, z + sin(s) * 0.35], 0.022, W('#8a4a38', { seg: 5, open: 1 })); }
      for (const t of [0.5, 2.6, 4.7]) out.rod([x + cos(t) * 0.35, 0.8, z + sin(t) * 0.35], [x + cos(t) * 0.24, 0, z + sin(t) * 0.24], 0.024, W('#8a4a38', { seg: 5 }));
      out.hard({ t: 'cyl', c: out.P(x, 0.58, z), r: 0.36, h: 0.58 }, { s: 'wood' });
    },
  }),
  flowers: shop('flowers', {
    sw: 1.6, c: '#3f7a5a', c2: '#ffd0dc', lay: 'right', light: '#fff0d0', seed: 1, floor: '#6a7a68', wood: '#5a7a58',
    back: [[[0.92, 'bloom plant bloom'], [1.38, 'bunch bunch bunch'], [1.86, 'bloom bloom plant']], [[1.38, 'bunch'], [1.86, 'bloom']]],
    cols: ['#e8447a', '#ffc24a', '#e8443f', '#b9a5e8', '#ff8a5a', '#fff1f4'], steps: ['bunch', 'bunch'], blade: ['bunch', '#a03a6a', 1.1], bo: { c1: '#ff8fb4', c2: '#ffc24a', dy: -0.18 },
    own(out, a) {
      // steps with buckets outside, as full as they will go
      const S = ['#e8447a', '#ffc24a', '#e8443f', '#b9a5e8', '#ff8a5a', '#fff1f4', '#8a5fc0'];
      for (const [y, z, d] of [[0.34, 0.24, 0.36], [0.02, 0.6, 0.02]]) y > 0.1 && box(out, -0.45, 0, z, 1.9, y, d, '#a8623f', { s: 'wood' });
      [[-1.2, 0.34, 0.26], [-0.72, 0.34, 0.24], [-0.24, 0.34, 0.26], [0.26, 0.34, 0.24], [-1.0, 0, 0.62], [-0.5, 0, 0.64], [0.0, 0, 0.62]].forEach(([x, y, z], i) => { out.lathe([x, y, z], [[0.12, 0], [0.16, 0.3], [0.13, 0.3, '#3f6a50'], [0, 0.28]], W(i % 2 ? '#8f9abb' : '#bcc6da', { seg: 10 })); for (let j = 0; j < 7; j++) { const t = j * 2.4 + i, r = 0.045 * Math.sqrt(j) * 1.35, p = [x + cos(t) * r, y + 0.52 + (j % 3) * 0.05 + 0.05 * (i % 2) - r * 0.3, z + sin(t) * r]; out.rod([x + cos(t) * r * 0.5, y + 0.28, z + sin(t) * r * 0.5], p, 0.009, W('#4f9a5c', { seg: 3, open: 1 })); out.ball(p, 0.062, W(j % 3 ? S[i] : tone(S[i], 0.3), { seg: 7, rings: 4, squash: 0.75 })); out.ball([p[0], p[1] + 0.035, p[2] + 0.02], 0.024, W(S[i] === '#ffc24a' ? '#a8623f' : '#ffd56b', { seg: 5, rings: 3 })); } });
      out.hardBox([-0.45, 0.44, 0.24], [1.79, 0.88, 0.35], { s: 'wood' });
      out.hardBox([-0.5, 0.25, 0.63], [1.28, 0.5, 0.3], { s: 'wood' });
    },
  }),
  hats: shop('hats', {
    alt: 1,
    sw: 1.5, c: '#5a3a78', c2: '#ffc24a', lay: 'left', light: '#ffd8a0', seed: 2, wood: '#7a4a58',
    back: [[[0.92, 'sunhat cap sunhat'], [1.38, 'hat sunhat hat'], [1.86, 'sunhat hat cap']], [[1.38, 'sunhat'], [1.86, 'hat']]],
    steps: ['sunhat', 'cap'], lamps: ['#ffc24a'], blade: ['sunhat', '#4a2a5f', 1.15], bo: { c1: '#ffc24a', c2: '#e8443f', dy: -0.09 },
    own(out, a) {
      // a tree of hats
      const x = a - 0.55, z = 0.44;
      out.lathe([x, 0, z], [[0.24, 0], [0.2, 0.05], [0.03, 0.08], [0.03, 1.72], [0, 1.76]], W('#8a4a38', { seg: 10 }));
      [[0.4, 0.75, '#e8443f'], [2.5, 0.95, '#ffc24a'], [4.4, 1.15, '#2f8f88'], [0.9, 1.38, '#fff1d6'], [3.2, 1.55, '#e8447a']].forEach(([t, y, c], i) => { const X = x + cos(t) * 0.19, Z = z + sin(t) * 0.19; out.rod([x, y - 0.06, z], [X, y, Z], 0.014, W('#8a4a38', { seg: 4 })); out.lathe([X, y, Z], [[0.17, 0], [0.18, 0.015], [0.1, 0.03], [0.1, 0.03, tone(c, -0.35)], [0.097, 0.065, tone(c, -0.35)], [0.097, 0.065], [0.075, 0.125], [0, 0.135]], W(c, { seg: 12, two: 1 })), i; });
      out.hard({ t: 'cyl', c: out.P(x, 0.85, z), r: 0.24, h: 0.85 }, { s: 'wood' });
    },
  }),
  trains: shop('trains', {
    sw: 3.0, c: '#2a6a50', c2: '#e8443f', lay: 'mid', light: '#ffd08a', seed: 1, d: 1.6, wood: '#6a4430',
    back: [[[0.92, 'loco boxed signal loco'], [1.38, 'boxed loco boxed train'], [1.86, 'loco signal loco']], [[0.92, 'loco signal boxed loco'], [1.38, 'train boxed loco'], [1.86, 'boxed loco signal']], [[1.38, 'loco'], [1.86, 'boxed']]],
    cols: ['#e8443f', '#2f5fb0', '#ffc24a', '#2f8f88', '#e8765a', '#fff1d6'], lamps: ['#e8443f', '#ffc24a', '#e8443f', '#ffc24a'], blade: ['loco', '#1f5f48', 0.95], bo: { c1: '#e8443f', c2: '#ffc24a', dy: -0.13 },
    own(out, a) {
      // a small country in each window: hills, a tunnel, snow, a village. The train that runs through it is in life.js
      for (const s of [-1, 1]) {
        const x0 = s < 0 ? -a + 0.32 : 0.8, w = a - 1.12, X = (u) => x0 + u * w;
        lit.box(out, [X(0.5), 0.42, -0.62], [w, 0.24, 0.7], '#8a4a38'), L(out, rect(X(0), 0.62, X(1), 0.67), -0.262, '#e9f2ea');
        L(out, [[X(0), 0.66], [X(1), 0.66], [X(1), 1.0], [X(0.86), 1.16], [X(0.66), 0.92], [X(0.46), 1.34], [X(0.3), 1.1], [X(0.14), 1.24], [X(0), 0.98]], -0.92, '#8fa8c8'), L(out, [[X(0.36), 1.19], [X(0.41), 1.17], [X(0.46), 1.22], [X(0.53), 1.17], [X(0.46), 1.34]], -0.915, '#ffffff'), L(out, [[X(0.07), 1.12], [X(0.2), 1.18], [X(0.14), 1.24]], -0.915, '#ffffff'), L(out, [[X(0.8), 1.09], [X(0.92), 1.08], [X(0.86), 1.16]], -0.915, '#ffffff');
        L(out, [[X(0), 0.66], [X(1), 0.66], [X(1), 0.8], [X(0.75), 0.86], [X(0.5), 0.78], [X(0.2), 0.9], [X(0), 0.82]], -0.88, '#6f9a72');
        for (const [u, c] of [[0.3, '#e8765a'], [0.42, '#ffc24a'], [0.56, '#8f3f4f']]) { const x = X(u); L(out, rect(x - 0.08, 0.66, x + 0.08, 0.8), -0.8, c), L(out, [[x - 0.11, 0.8], [x + 0.11, 0.8], [x, 0.9]], -0.795, '#fff6f0'), L(out, rect(x - 0.025, 0.7, x + 0.025, 0.76), -0.794, '#fff3b0'); }
        for (const u of [0.12, 0.2, 0.68, 0.78, 0.9]) for (const v of [0, 0.09]) L(out, [[X(u) - 0.075 + v * 0.3, 0.66 + v], [X(u) + 0.075 - v * 0.3, 0.66 + v], [X(u), 0.8 + v]], -0.74 + v * 0.05, v ? '#3f8266' : '#2f6a55');
        L(out, rect(X(0), 0.665, X(1), 0.685), -0.45, '#8a6a52');
        for (let i = 0; i < 16; i++) L(out, rect(X(i / 16) + 0.03, 0.662, X(i / 16) + 0.07, 0.684), -0.447, '#5a3f3f');
        for (const u of [0.02, 0.98]) { const x = X(u); L(out, [[x - 0.17, 0.64], [x + 0.17, 0.64], [x + 0.13, 0.94], [x - 0.13, 0.94]], -0.4, '#8f7a86'), L(out, disc(x, 0.68, 0.1, 12, 0.16).filter((p) => p[1] > 0.655), -0.396, '#3a2f55'); }
      }
      // outside a crossing: a post with two lamps, and an engine to sit on
      out.in(-1.85, 0, 0.5, 0, (q) => { q.span([-0.5, 0.12, -0.17], [0.42, 0.26, 0.17], W('#3a2f55')), q.rod([-0.12, 0.42, 0], [0.42, 0.42, 0], 0.16, W('#c2302f', { seg: 12 })), q.rod([0.42, 0.42, 0], [0.45, 0.42, 0], 0.17, W('#ffc24a', { seg: 12 })), q.span([-0.5, 0.26, -0.19], [-0.12, 0.5, 0.19], W('#c2302f')), q.span([-0.16, 0.5, -0.17], [-0.1, 0.78, 0.17], W('#c2302f')), q.lathe([0.3, 0.55, 0], [[0.05, 0], [0.05, 0.14], [0.08, 0.2], [0, 0.2]], W('#3a2f55', { seg: 9 })); for (const x of [-0.34, -0.02, 0.28]) for (const s of [-1, 1]) q.lathe([x, 0.13, s * 0.18], [[0.13, 0], [0.13, 0.04], [0.05, 0.05, '#ffc24a'], [0, 0.05]], W('#3a2f55', { seg: 12, tilt: [0, (s * PI) / 2, 0] })); q.hardBox([-0.03, 0.28, 0], [0.96, 0.56, 0.44], { s: 'wood' }); });
      out.rod([2.0, 0, 0.42], [2.0, 1.7, 0.42], 0.035, W('#fff1d6', { seg: 6 }));
      for (const s of [-1, 1]) out.box([2.0, 1.52, 0.46], [0.66, 0.1, 0.02], W('#fff6e4', { roll: s * 0.7 })), out.ball([2.0 + s * 0.15, 1.12, 0.46], 0.075, { m: 'glow', c: s < 0 ? '#ff5a4a' : '#ffd0a0', s: null, seg: 9, rings: 6 });
      box(out, 2.0, 1.08, 0.42, 0.44, 0.07, 0.05, '#3a2f55'), out.hard({ t: 'cyl', c: out.P(2, 0.8, 0.42), r: 0.08, h: 0.8 }, { s: 'metal' });
    },
  }),
  bread: shop('bread', {
    sw: 2.0, c: '#c9853f', c2: '#fff1d6', lay: 'mid', light: '#ffd690', seed: 2, d: 2.2, wood: '#8a4a30', floor: '#a8684a',
    back: [[[0.92, 'loaf crescent loaf loaf'], [1.38, 'crescent loaf sticksbread'], [1.86, 'loaf loaf crescent']], [[0.92, 'crescent loaf crescent'], [1.38, 'loaf sticksbread loaf'], [1.86, 'crescent loaf loaf']], [[1.38, 'loaf loaf'], [1.86, 'sticksbread loaf']]],
    steps: ['crescent', 'loaf', 'pie', 'crescent'], cols: ['#e8443f', '#ffc24a', '#c2502f'], blade: ['loaf', '#8f4a1f', 1.4], bo: { dy: -0.08 },
    own(out, a) {
      for (let i = 0; i < 6; i++) { const x = (i < 3 ? -a + 0.7 : 1.2) + (i % 3) * 0.65; drop(out, x, 2.2, i % 2 ? '#e8443f' : '#fff1d6'); }
      lit.box(out, [-1.9, 0.42, -1.15], [1.9, 0.5, 0.4], '#a84f3f'), row(out, -2.8, -1.0, 0.92, -0.98, 'loaf crescent pie loaf', { k: 1.25, seed: 1 }), lit.box(out, [1.9, 0.42, -1.15], [1.9, 0.5, 0.4], '#a84f3f'), row(out, 1.0, 2.8, 0.92, -0.98, 'pie loaf crescent sticksbread', { k: 1.25, seed: 2 });
      // a table outside with what is left of today, half price
      tray(out, -1.75, 0.5, 1.35, 0.66, 'loaf crescent', { seed: 1, k: 1.15, box: '#a8623f' }), box(out, 1.75, 0, 0.5, 0.9, 0.36, 0.42, '#a8623f', { s: 'wood' });
      for (let i = 0; i < 9; i++) { const t = i * 2.4, r = 0.13 * Math.sqrt(i / 2); out.rod([1.75 + cos(t) * r * 1.6, 0.3, 0.5 + sin(t) * r * 0.7], [1.75 + cos(t) * r * 2.1, 0.92 + (i % 3) * 0.05, 0.5 + sin(t) * r * 0.9], 0.038, W(i % 2 ? '#e0a054' : '#c98240', { seg: 6 })); }
    },
  }),
  puzzles: shop('puzzles', {
    sw: 3.3, c: '#3a42b0', c2: '#e8443f', lay: 'mid', light: '#ffd9a0', seed: 3, d: 1.5, wood: '#7a3f5a',
    back: [[[0.92, 'boardgame dice puzzle boardgame'], [1.38, 'puzzle boxed boardgame robot'], [1.86, 'boardgame puzzle dice boxed']], [[0.92, 'dice boardgame puzzle blocks'], [1.38, 'boardgame boxed puzzle'], [1.86, 'boxed boardgame dice puzzle']], [[1.38, 'puzzle dice'], [1.86, 'boardgame']]],
    steps: ['dice puzzle', 'boardgame', 'boardgame', 'puzzle dice'], lamps: ['#ffc24a', '#e8443f', '#2f8f88', '#ffc24a'], blade: ['puzzle', '#2a2f8f', 1.4], bo: { c1: '#e8443f', c2: '#3f8fe0', dy: -0.17 },
    own(out, a) {
      // a table with a picture of a thousand pieces. One is missing. There is a stool for whoever thinks they see it
      out.in(-1.85, 0, 0.62, 0, (q) => { q.span([-0.62, 0.62, -0.36], [0.62, 0.69, 0.36], W('#a8623f', { cap: '#d99a62', s: 'wood' })); for (const x of [-0.54, 0.54]) for (const z of [-0.28, 0.28]) q.span([x - 0.03, 0, z - 0.03], [x + 0.03, 0.62, z + 0.03], W('#7a3f34')); const K = ['#8fd0ee', '#5fb0e8', '#a8dcf4', '#fff6f0', '#8fc06a', '#5f9a5c', '#ffc24a', '#e8765a']; for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) { if (i === 5 && j === 2) continue; const x = -0.45 + i * 0.1, z = -0.26 + j * 0.1; q.poly([[x, 0.695, z + 0.096], [x + 0.096, 0.695, z + 0.096], [x + 0.096, 0.695, z], [x, 0.695, z]], { m: 'mark', c: K[j < 2 ? (i * 3 + j) % 4 : 4 + ((i * 5 + j) % 4)], s: null }); } q.hardBox([0, 0.35, 0], [1.24, 0.7, 0.72], { s: 'wood' }); });
      out.lathe([-0.85, 0, 0.62], [[0.15, 0], [0.12, 0.38], [0.18, 0.4], [0.18, 0.46, '#e8443f'], [0, 0.48, '#e8443f']], W('#7a3f34', { seg: 10 })), out.hard({ t: 'cyl', c: out.P(-0.85, 0.24, 0.62), r: 0.18, h: 0.24 }, { s: 'wood' });
      // a die as large as a dog
      out.box([2.15, 0.31, 0.48], [0.6, 0.6, 0.6], W('#e8443f', { yaw: 0.35 })), out.hardBox([2.15, 0.31, 0.48], [0.7, 0.62, 0.7], { s: 'wood' });
      out.in(2.15, 0, 0.48, 0.35, (q) => { for (const [x, y] of [[-0.15, 0.16], [0.15, 0.46], [0, 0.31], [-0.15, 0.46], [0.15, 0.16]]) flat(q, disc(x, y, 0.055, 10), 0.303, '#fff6e4'); for (const [x, z] of [[-0.13, -0.13], [0.13, 0.13]]) q.poly(disc(x, z, 0.055, 10).reverse().map(([u, v]) => [u, 0.613, v]), { m: 'mark', c: '#fff6e4', s: null, two: 1 }); });
      a;
    },
  }),
  skis: shop('skis', {
    sw: 3.3, c: '#2f5fb8', c2: '#ffc24a', lay: 'right', light: '#ffe4b8', seed: 2, d: 2.2, wood: '#6a4a68',
    back: [[[0.62, 'boot high boot folded boot runner'], [1.05, 'goggles hat folded mitts goggles folded'], [1.5, 'hat pack goggles folded pack'], [1.95, 'folded hat folded pack hat']], [[1.05, 'goggles'], [1.5, 'mitts'], [1.95, 'hat']]],
    cols: ['#e8443f', '#3f8fe0', '#ffc24a', '#2f8f88', '#e8447a', '#fff1d6'], lamps: ['#ffc24a', '#e8443f', '#ffc24a', '#e8443f', '#ffc24a'], blade: ['goggles', '#1f4f9f', 1.4], bo: { c1: '#e8443f', dy: -0.08 },
    own(out, a) {
      // a slope of snow in the window, two who come down it, a rack of skis outside
      L(out, [[-a + 0.3, 0.43], [a - 1.62, 0.43], [a - 1.62, 0.62], [-0.6, 0.9], [-a + 0.3, 1.5]], -1.1, '#dfe8fa'), L(out, [[-a + 0.3, 0.43], [a - 1.62, 0.43], [-0.4, 0.66], [-a + 0.3, 1.05]], -1.0, '#ffffff');
      doll(out, -2.4, -0.85, '#e8443f', '#ffc24a', 1.5), doll(out, -1.2, -0.75, '#2f8f88', '#fff1d6', 1.12), doll(out, 0.75, -0.7, '#ffc24a', '#e8447a', 1.55);
      for (const [x, c] of [[-0.35, '#e8443f'], [-0.15, '#e8443f'], [1.35, '#8fe3cf'], [1.55, '#8fe3cf']]) L(out, [[x - 0.045, 0.45], [x + 0.045, 0.45], [x + 0.045, 2.02], [x, 2.14], [x - 0.045, 2.02]], -0.55, c), L(out, rect(x - 0.045, 1.0, x + 0.045, 1.25), -0.545, '#fff1d6'), L(out, rect(x - 0.03, 1.02, x + 0.03, 1.1), -0.54, HUE.plum);
      out.in(-a + 1.25, 0, 0.42, 0, (q) => D.skis(q)), out.in(-0.15, 0, 0.42, 0, (q) => D.skis(q, ['#8fe3cf', '#e8447a', '#3f5fd8']));
      D.pack(out, 1.1, 0.42, 0.3, '#e8765a');
    },
  }),
}; // prettier-ignore
/** a bear of cloth that sits. 0, 0, 0 under it, +z where it looks */
function teddy(q, k, c, scarf) {
  const b = (x, y, z, r, o) => q.ball([x * k, y * k, z * k], r * k, W(o || c, { seg: 9, rings: 6 }));
  b(0, 0.17, 0, 0.15),
    b(0, 0.4, 0.02, 0.125),
    b(0, 0.17, 0.055, 0.11, tone(c, 0.35)),
    b(0, 0.37, 0.115, 0.055, tone(c, 0.35)),
    b(0, 0.39, 0.165, 0.02, '#4a2747');
  for (const s of [-1, 1])
    b(s * 0.09, 0.51, 0, 0.05),
      b(s * 0.12, 0.07, 0.15, 0.065, tone(c, 0.12)),
      b(s * 0.16, 0.24, 0.07, 0.055),
      b(s * 0.048, 0.43, 0.13, 0.016, '#3a2240');
  q.lathe(
    [0, 0.27 * k, 0.01 * k],
    [
      [0.1 * k, 0],
      [0.13 * k, 0.025 * k],
      [0.1 * k, 0.055 * k],
    ],
    W(scarf, { seg: 10 }),
  );
}
/**
 * a cart in the middle of the hall: a box on two wheels, posts, a striped roof one can stand on. o: sign, c, stripe, fill(out, z) what is on it
 */
const cart = (o) => (out, [w, h, d]) => {
  const b = w / 2,
    z = d / 2;
  out.span([-b, 0.3, -z], [b, 0.98, z], W(o.c, { cap: C.cream, s: 'wood' })), out.hardBox([0, 0.2, 0], [w, 0.4, d], { s: 'wood' });
  for (const q of [1, -1]) {
    out.in(0, 0, 0, q > 0 ? 0 : PI, (g) => {
      for (const s of [-1, 1]) {
        const x = s * (b - 0.38);
        g.lathe([x, 0.38, z + 0.03], [[0.36, 0], [0.36, 0.06], [0.28, 0.07], [0, 0.07]], W(o.wheel || C.honey, { seg: 16, tilt: [0, PI / 2, 0] }));
        for (let i = 0; i < 3; i++) g.box([x, 0.38, z + 0.11], [0.6, 0.035, 0.02], W(C.cream, { roll: (i * PI) / 3 }));
      }
      flat(g, rect(-0.62, 0.45, 0.62, 0.86), z + 0.006, tone(o.c, 0.3));
      for (let i = 0; i < 5; i++) flat(g, disc(-0.44 + i * 0.22, 0.655, 0.075, 4, 0.12), z + 0.01, i % 2 ? C.cream : o.stripe);
      sign(g, o.sign, 0, 2.22, z + 0.235, 1.7);
      flat(g, rect(-0.95, 2.02, 0.95, 2.42), z + 0.225, o.board || tone(o.c, -0.15));
    });
  }
  for (const x of [-b + 0.06, b - 0.06]) for (const q of [-z + 0.06, z - 0.06]) out.rod([x, 0.98, q], [x, 2.05, q], 0.028, W(C.cream, { seg: 6 }));
  const n = 9;
  for (let i = 0; i < n; i++) {
    const x0 = -b - 0.12 + ((w + 0.24) * i) / n, x1 = x0 + (w + 0.24) / n, c = i % 2 ? C.cream : o.stripe;
    for (const s of [1, -1]) {
      const p = [[x0, 2.05, s * (z + 0.2)], [x1, 2.05, s * (z + 0.2)], [x1, h, 0], [x0, h, 0]], v = [[x0, 1.93, s * (z + 0.2)], [x1, 1.93, s * (z + 0.2)], [x1, 2.05, s * (z + 0.2)], [x0, 2.05, s * (z + 0.2)]];
      out.poly(s > 0 ? p : p.reverse(), W(c, { two: 1, back: tone(c, -0.15) })), out.poly(s > 0 ? v : v.reverse(), { m: 'thin', c: tone(c, -0.08), s: null, two: 1 });
    }
  }
  // Follow the pitched canopy with a lower eave on either side of the ridge.
  const eave = 2.05 + (h - 2.05) * 0.38;
  out.hardBox([0, (2.05 + eave) / 2, 0], [w + 0.2, eave - 2.05, d + 0.2], { s: 'cloth' });
  out.hardBox([0, (eave + h) / 2, 0], [w + 0.2, h - eave, (d + 0.2) * 0.5], { s: 'cloth' });
  out.hardBox([0, 0.7, 0], [w, 0.56, d], { s: 'wood' });
  // the goods fill it up to the canopy: nobody climbs in under there, the hands go to the roof at once
  out.hardBox([0, 1.515, 0], [w, 1.07, d], { s: 'wood' });
  holdOn(out, -b, b, h, z + 0.11);
  pool(out, 0, 0.022, z + 0.45, 1.4, 0.65, { c: '#ffd890', a: 0.26 }), pool(out, 0, 0.022, -z - 0.45, 1.4, 0.65, { c: '#ffd890', a: 0.26 });
  o.fill(out, z, b);
}; // prettier-ignore
/** things that are seen from both long sides of a cart */
const both = (out, f) => { for (const s of [1, -1]) out.in(0, 0, 0, s > 0 ? 0 : PI, (q) => f(q, s)); }; // prettier-ignore
export const CARTS = {
  // nuts out of a copper drum, in paper cones
  nuts: cart({ sign: 'nuts', c: '#8f4a2a', stripe: '#c2402f', fill(out) {
    out.lathe([-0.55, 0.98, 0], [[0.3, 0], [0.38, 0.1], [0.38, 0.22], [0.33, 0.22, '#6a3424'], [0, 0.2]], W('#d9824a', { seg: 16 }));
    for (let i = 0; i < 26; i++) { const t = i * 2.4, r = 0.056 * Math.sqrt(i); out.ball([-0.55 + cos(t) * r, 1.2 + (0.3 - r) * 0.12, sin(t) * r], 0.045, W(['#a8623f', '#c98a4a', '#8a4a30'][i % 3], { seg: 6, rings: 4 })); }
    for (let i = 0; i < 9; i++) { const x = 0.1 + (i % 3) * 0.2, z = -0.3 + Math.floor(i / 3) * 0.3; out.lathe([x, 0.98, z], [[0.03, 0], [0.075, 0.2], [0, 0.2]], W(['#fff1d6', '#e8443f', '#ffc24a'][i % 3], { seg: 8 })), out.ball([x, 1.19, z], 0.06, W('#b0703f', { seg: 7, rings: 4 })); }
    out.lathe([0.88, 0.98, 0], [[0.1, 0], [0.12, 0.2], [0.05, 0.25], [0.05, 0.3, '#d9a24a'], [0, 0.31]], W('#d9824a', { seg: 10 }));
  } }),
  // caps and hats on pegs
  caps: cart({ sign: 'caps', c: '#2f5f9f', stripe: '#2f8f88', fill(out) {
    const K = ['#e8443f', '#ffc24a', '#2f8f88', '#e8447a', '#3f5fd8', '#fff1d6', '#8a5fc0', '#ff8a4a'];
    for (let i = 0; i < 10; i++) { const x = -0.88 + (i % 5) * 0.44, z = i < 5 ? 0.3 : -0.3, c = K[(i * 3) % 8], s = z > 0 ? 1 : -1, h = 0.14 + (i % 2) * 0.16; out.rod([x, 0.98, z], [x, 0.98 + h, z], 0.02, W('#8a4a38', { seg: 5 })), out.lathe([x, 0.95 + h, z], [[0.135, 0], [0.135, 0.05], [0.1, 0.13], [0, 0.17]], W(c, { seg: 10 })), i % 3 ? out.poly([[x - 0.1, 0.96 + h, z + s * 0.09], [x + 0.1, 0.96 + h, z + s * 0.09], [x + 0.08, 0.945 + h, z + s * 0.24], [x - 0.08, 0.945 + h, z + s * 0.24]], W(tone(c, -0.25), { two: 1 })) : out.ball([x, 1.14 + h, z], 0.05, W('#fff6e4', { seg: 7, rings: 5 })); }
    both(out, (q, s) => { for (let i = 0; i < 6; i++) ware(q, i % 2 ? 'hat' : 'cap', -0.85 + i * 0.34, 1.62, 0.42 + i * 0.002, { k: 0.9, c: K[(i + (s > 0 ? 0 : 3)) % 8], c2: K[(i + 4) % 8] }); });
  } }),
  // the year that is about to come, a month to a page
  days: cart({ sign: 'days', c: '#8f3f5a', stripe: '#ffc24a', board: '#fff1d6', fill(out) {
    both(out, (q, s) => { for (let i = 0; i < 8; i++) { const x = -0.8 + (i % 4) * 0.53, y = i < 4 ? 1.02 : 1.5, z = i < 4 ? 0.36 : 0.12, c = ['#8fd0ee', '#ffb0c4', '#8fc06a', '#ffc24a', '#b9a5e8', '#e8765a', '#8fe3cf', '#5fa8e8'][(i * 3 + (s > 0 ? 0 : 5)) % 8]; q.span([x - 0.2, y, z - 0.02], [x + 0.2, y + 0.42, z], W('#fff6e4')), flat(q, rect(x - 0.18, y + 0.18, x + 0.18, y + 0.4), z + 0.006, c), flat(q, i % 2 ? [[x - 0.18, y + 0.18], [x + 0.18, y + 0.18], [x + 0.05, y + 0.34], [x - 0.06, y + 0.25]] : disc(x + 0.05, y + 0.3, 0.06, 10), z + 0.01, i % 2 ? tone(c, -0.35) : '#fff6e4'); for (let j = 0; j < 12; j++) flat(q, rect(x - 0.16 + (j % 6) * 0.056, y + 0.03 + Math.floor(j / 6) * 0.06, x - 0.125 + (j % 6) * 0.056, y + 0.065 + Math.floor(j / 6) * 0.06), z + 0.006, j === i ? HUE.red : '#c9b0b8'); } });
    box(out, 0, 0.98, 0, 1.9, 0.5, 0.2, '#6a3048');
  } }),
  // somebody has gone to lunch. A cloth lies over everything; what is under it is in life.js
  closed: cart({ sign: 'back', c: '#5a4a8a', stripe: '#5a4a8a', board: '#5a4a8a', fill() {} }),
}; // prettier-ignore
export { WARES, min, max };
