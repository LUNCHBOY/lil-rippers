// Where Dale Whitlock keeps the building going: a room off the street, open all day. Keys on the wall, one hook for every door there is, a bench
// under a lamp, somebody's lamp in pieces, shelves of what might be wanted again, a chair for whoever has come to say that something drips.
// 0, 0, 0 the middle of its front on the floor, +z the hall. One can walk in: x -1.6 .. 1.8
import { HUE, tone, beam, flat, rect, disc, lit, inside, pool, steam, floorOn } from '../kit/draw.js';
import { wallWith } from '../kit/build.js';
import { H } from './plan.js';
import { sign } from './signs.js';
import { rack } from './wares.js';
import './wares2.js';
import * as D from './doorstep.js';
const { PI, cos, sin, min, max } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  L = (out, p, z, c) => lit.flat(out, p, z, c),
  WOOD = '#9a5a3c';
export function workshop(out, [w, , d]) {
  const TOP = H.low - 0.12,
    a = -1.6,
    b = 1.8,
    y1 = 2.7,
    G = '#3f6a5a';
  wallWith(out, -w / 2, 0, w / 2, TOP, [[a, 0, b, y1]], { c: G, inner: tone(G, -0.3), depth: 0.2 });
  // boards beside the opening, a lintel out of one trunk, and the name on it
  for (const [p, q] of [[-w / 2, a], [b, w / 2]]) for (let x = p + 0.04; x < q - 0.1; x += 0.19) flat(out, rect(x, 0.1, min(q - 0.03, x + 0.165), 2.62), 0.012, tone(G, ((x * 7) | 0) % 2 ? 0.12 : 0.22)); // prettier-ignore
  out.span([-w / 2 + 0.02, y1 - 0.02, -0.06], [w / 2, y1 + 0.42, 0.17], W(WOOD, { cap: tone(WOOD, 0.25) }));
  sign(out, 'workshop', 0.1, y1 + 0.2, 0.18, 2.0);
  out.span([-w / 2, y1 + 0.42, 0], [w / 2, TOP, 0.05], W(tone(G, -0.35), { skip: 'z' }));
  out.in(0, 0, -0.2, 0, (q) => inside(q, a - 0.1, b + 0.1, 2.95, d - 0.2, '#e8a868', { floor: '#8a5a48' }));
  for (let i = 0; i < 9; i++) out.poly(rect(a - 0.1 + i * 0.4, -d + 0.02, a - 0.1 + i * 0.4 + 0.385, 0).reverse().map(([x, z]) => [x, 0.012, z]), { m: 'glow', c: ['#a86a50', '#b5765a', '#9f6450'][i % 3], s: null }); // prettier-ignore
  for (const [x0, x1, z0, z1] of [[-w / 2, a - 0.1, -d, 0], [b + 0.1, w / 2, -d, 0], [-w / 2, w / 2, -d - 0.4, -d]]) out.hardBox([(x0 + x1) / 2, H.low / 2, (z0 + z1) / 2], [x1 - x0, H.low, z1 - z0], { s: 'house' }); // prettier-ignore
  out.hardBox([0, (2.95 + H.low) / 2, -d / 2], [w, H.low - 2.95, d], { s: 'house' });
  pool(out, 0.1, 0.02, 0.75, 1.8, 0.8, { c: '#ffc070', a: 0.4 });
  // ---- the back wall: a board with a hook for every key, and a plan of the pipes
  const z = -d + 0.03;
  lit.box(out, [-0.35, 1.18, z + 0.01], [2.0, 1.3, 0.04], '#6a3f34');
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 13; i++) {
      const x = -1.25 + i * 0.15,
        y = 2.36 - j * 0.24,
        c = ['#ffd56b', '#c9c3ea', '#e0a050', '#ffe9a8'][(i * 5 + j * 3) % 4],
        t = ['#e8443f', '#2f8f88', '#fff1d6', '#3f6fd8', '#ffc24a'][(i + j * 2) % 5];
      // some are out on loan
      if ((i * 7 + j * 3) % 17 === 4) {
        L(out, disc(x, y, 0.012, 6), z + 0.055, '#c9c3ea');
        continue;
      }
      L(out, disc(x, y - 0.03, 0.03, 9), z + 0.06, c), L(out, disc(x, y - 0.03, 0.014, 7), z + 0.063, '#6a3f34'), L(out, rect(x - 0.009, y - 0.17, x + 0.009, y - 0.05), z + 0.06, c), L(out, rect(x, y - 0.165, x + 0.03, y - 0.14), z + 0.06, c); // prettier-ignore
      L(out, rect(x - 0.034, y - 0.11, x - 0.012, y - 0.06), z + 0.066, t);
    }
  lit.box(out, [1.25, 1.35, z], [0.86, 1.1, 0.03], '#3f6fae');
  for (const [p, q] of [[[0.92, 1.5], [1.55, 1.5]], [[1.1, 1.5], [1.1, 2.3]], [[1.1, 1.9], [1.5, 1.9]], [[1.4, 1.9], [1.4, 2.25]], [[1.3, 1.5], [1.3, 1.7]]]) L(out, rect(min(p[0], q[0]) - 0.008, min(p[1], q[1]) - 0.008, max(p[0], q[0]) + 0.008, max(p[1], q[1]) + 0.008), z + 0.045, '#e6f2ff'); // prettier-ignore
  for (const [x, y] of [[1.1, 2.3], [1.5, 1.9], [1.4, 2.25], [1.3, 1.7], [0.92, 1.5]]) L(out, disc(x, y, 0.03, 8), z + 0.05, '#ffd56b'); // prettier-ignore
  // ---- the bench along the right side, thick and scarred, with a vice; behind it tools, each before its own painted shadow
  out.in(b, 0, -1.95, -PI / 2, (q) => {
    q.span([-1.5, 0.82, 0.02], [1.1, 0.92, 0.72], W('#b5713f', { cap: '#d99a5e', s: 'wood' }));
    for (const x of [-1.4, -0.2, 0.98]) for (const e of [0.08, 0.62]) q.span([x - 0.05, 0, e - 0.05], [x + 0.05, 0.82, e + 0.05], W('#7a4634', { skip: 'yY' })); // prettier-ignore
    q.span([-1.4, 0.2, 0.08], [1.0, 0.26, 0.62], W('#8a5238', { s: 'wood' }));
    q.hardBox([-0.2, 0.46, 0.37], [2.6, 0.92, 0.7], { s: 'wood' });
    // on its lower board: paint, a tool box, a coil of hose
    for (const [x, c] of [[-1.2, '#e8443f'], [-0.92, '#2f8f88'], [-0.64, '#ffc24a']]) q.lathe([x, 0.26, 0.4], [[0.11, 0], [0.11, 0.2], [0.12, 0.2, '#c9c3ea'], [0.12, 0.22, '#c9c3ea'], [0, 0.22, c]], W(tone(c, -0.1), { seg: 12 })); // prettier-ignore
    q.span([-0.1, 0.26, 0.24], [0.42, 0.5, 0.52], W('#c2302f')), q.rod([-0.02, 0.56, 0.38], [0.34, 0.56, 0.38], 0.02, W('#3a2f55', { seg: 6 })); // prettier-ignore
    for (let i = 0; i < 3; i++) for (let j = 0; j < 14; j++) { const u = (j / 14) * 2 * PI, v = ((j + 1) / 14) * 2 * PI, r = 0.2 - i * 0.012; q.rod([0.78 + cos(u) * r, 0.29 + i * 0.05, 0.36 + sin(u) * r], [0.78 + cos(v) * r, 0.29 + i * 0.05, 0.36 + sin(v) * r], 0.026, W(i % 2 ? '#3f7a58' : '#4f9a6a', { seg: 5, open: 1 })); } // prettier-ignore
    // the wall over it: hammer, saw, spanner, two drivers, tongs. One of the drivers is in use
    L(q, rect(-1.5, 1.12, 1.1, 2.3), 0.04, '#c9935f');
    const T = [
      [-1.3, (x, y, c, e) => (L(q, rect(x - 0.02, y - 0.5, x + 0.02, y), e, c), L(q, rect(x - 0.1, y - 0.03, x + 0.08, y + 0.05), e + 0.002, tone(c, -0.2)))],
      [-0.95, (x, y, c, e) => L(q, [[x - 0.14, y - 0.55], [x + 0.14, y - 0.55], [x + 0.03, y + 0.02], [x - 0.03, y + 0.02]], e, c)],
      [-0.55, (x, y, c, e) => (L(q, rect(x - 0.018, y - 0.5, x + 0.018, y - 0.06), e, c), L(q, disc(x, y - 0.02, 0.065, 10), e, c))],
      [-0.25, (x, y, c, e) => (L(q, rect(x - 0.012, y - 0.42, x + 0.012, y - 0.15), e, c), L(q, rect(x - 0.026, y - 0.15, x + 0.026, y + 0.03), e, c))],
      [0.0, (x, y, c, e) => (L(q, rect(x - 0.012, y - 0.34, x + 0.012, y - 0.15), e, c), L(q, rect(x - 0.026, y - 0.15, x + 0.026, y + 0.03), e, c))],
      [0.35, (x, y, c, e) => (L(q, [[x - 0.05, y - 0.45], [x - 0.02, y - 0.45], [x + 0.03, y - 0.05], [x - 0.02, y + 0.02]], e, c), L(q, [[x + 0.02, y - 0.45], [x + 0.05, y - 0.45], [x + 0.03, y + 0.02], [x - 0.03, y - 0.05]], e, c))],
    ]; // prettier-ignore
    for (const [i, [x, f]] of T.entries()) f(x + 0.025, 2.1, '#a8734a', 0.046), i !== 4 && f(x, 2.12, ['#c9c3ea', '#e8c08a', '#c9c3ea', '#e8443f', '#ffc24a', '#8fa0c8'][i], 0.06); // prettier-ignore
    q.span([0.55, 1.45, 0.02], [1.08, 1.49, 0.2], W('#8a5238')),
      q.span([0.55, 1.85, 0.02], [1.08, 1.89, 0.2], W('#8a5238'));
    for (let i = 0; i < 8; i++) { const c = ['#e8443f', '#ffc24a', '#2f8f88', '#3f6fd8'][(i * 3) % 4]; q.lathe([0.61 + (i % 4) * 0.135, i > 3 ? 1.89 : 1.49, 0.11], [[0.05, 0], [0.05, 0.12], [0.052, 0.12, c], [0.052, 0.15, c], [0, 0.15]], { m: 'glow', c: ['#e0b080', '#c9c3ea', '#d99a5e'][i % 3], s: null, seg: 8 }); } // prettier-ignore
    // a vice, a lamp of the court taken apart, a cup
    q.span([-1.42, 0.92, 0.5], [-1.16, 1.06, 0.76], W('#4f6f9f')), q.span([-1.42, 1.06, 0.62], [-1.16, 1.12, 0.78], W('#8f9abb')), q.rod([-1.29, 0.98, 0.76], [-1.29, 0.98, 0.94], 0.02, W('#c9c3ea', { seg: 6 })), q.rod([-1.4, 0.98, 0.92], [-1.18, 0.98, 0.92], 0.012, W('#c9c3ea', { seg: 5 })); // prettier-ignore
    q.lathe([-0.55, 0.92, 0.36], [[0.12, 0], [0.17, 0.05], [0.05, 0.08], [0.05, 0.16], [0, 0.17]], { m: 'metal', c: '#d9a24a', s: null, seg: 12 }), q.lathe([-0.22, 0.92, 0.42], [[0.06, 0], [0.14, 0.14], [0.1, 0.22], [0.03, 0.22]], { m: 'glow', c: '#fff0c4', s: null, seg: 10 }); // prettier-ignore
    for (const [x, e, u] of [[0.05, 0.5, 0.4], [0.15, 0.32, 1.6], [-0.75, 0.55, 2.4]]) q.rod([x, 0.935, e], [x + cos(u) * 0.16, 0.935, e + sin(u) * 0.16], 0.014, { m: 'metal', c: '#c9c3ea', s: null, seg: 5 }); // prettier-ignore
    q.lathe([0.42, 0.92, 0.5], [[0.045, 0], [0.05, 0.1], [0.04, 0.1, '#5e2f3a'], [0, 0.09]], W('#e8443f', { seg: 10 })), steam(q, 0.42, 1.06, 0.5, 0.07, 0.35); // prettier-ignore
    // the lamp that hangs low over it
    q.rod([-0.3, 2.95, 0.4], [-0.3, 1.98, 0.4], 0.01, { m: 'thin', c: HUE.plum, s: null, seg: 3, open: 1 }), q.lathe([-0.3, 1.78, 0.4], [[0.26, 0], [0.09, 0.15], [0.03, 0.2], [0, 0.2]], W('#2f7560', { seg: 14, two: 1, back: '#fff0c0' })), q.ball([-0.3, 1.8, 0.4], 0.055, { m: 'glow', c: '#fffbe0', s: null, seg: 9, rings: 6 }); // prettier-ignore
  });
  // ---- the left side: shelves with everything that has ever been taken down and might be wanted again
  out.in(a - 0.09, 0, -2.3, PI / 2, (q) => {
    rack(q, -1.15, 1.2, 0.0, [[0.5, 'boxed radio boxed clock'], [0.98, 'lamp boxed clock boxed lantern'], [1.46, 'boxed signal boxed radio boxed'], [1.94, 'clock boxed lantern boxed']], { seed: 3, wood: '#7a4634', cols: ['#c98a5a', '#e8443f', '#2f8f88', '#ffc24a', '#c9c3ea'] }); // prettier-ignore
    q.hardBox([0.02, 1.2, 0.13], [2.4, 2.4, 0.26], { s: 'wood' });
  });
  // a ladder against the wall outside, a broom, a plate of brass
  out.in(b + 0.2, 0, 0.14, 0, (q) => { for (const s of [-1, 1]) q.rod([s * 0.17, 0, 0.26], [s * 0.15, 2.5, 0.02], 0.028, W('#e0b050', { seg: 5 })); for (let i = 0; i < 8; i++) q.rod([-0.165, 0.25 + i * 0.29, 0.236 - i * 0.028], [0.165, 0.25 + i * 0.29, 0.236 - i * 0.028], 0.018, W('#f2cf7a', { seg: 5 })); q.hardBox([0, 1.2, 0.12], [0.42, 2.4, 0.24], { s: 'wood' }); }); // prettier-ignore
  out.rod([a - 0.32, 0.3, 0.28], [a - 0.36, 1.75, 0.08], 0.016, W('#c98a5a', { seg: 5 })), out.span([a - 0.46, 0, 0.18], [a - 0.18, 0.3, 0.32], W('#f2c25c')); // prettier-ignore
  sign(out, 'since', a - 0.3, 2.1, 0.02, 0.44);
  // a rug worn thin where one stands
  floorOn(out, disc(-0.2, -1.5, 0.62, 18, 0.4), '#7a3f4a', 0.022),
    floorOn(out, disc(-0.2, -1.5, 0.5, 18, 0.3), '#a85a50', 0.028);
  D.wet(out, 1.95, 0.7, -0.3);
  for (const x of [-0.75, 1.05]) out.rod([x, 2.95, -2.6], [x, 2.55, -2.6], 0.01, { m: 'thin', c: HUE.plum, s: null, seg: 3, open: 1 }), out.lathe([x, 2.4, -2.6], [[0.16, 0], [0.06, 0.12], [0.02, 0.17], [0, 0.17]], W('#e8a030', { seg: 12, two: 1, back: '#fff0c0' })), out.ball([x, 2.42, -2.6], 0.045, { m: 'glow', c: '#fffbe0', s: null, seg: 8, rings: 5 }); // prettier-ignore
  beam(out, [a - 0.1, 2.78, -1.4], [b + 0.1, 2.95, -1.24], WOOD),
    beam(out, [a - 0.1, 2.78, -2.9], [b + 0.1, 2.95, -2.74], WOOD);
}
