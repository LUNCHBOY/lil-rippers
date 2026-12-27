// THE WORKSHOP: where broken things are mended, and no crack is hidden: it is filled with gold. The big griffin on the turning stage is
// nearly whole again. Pure, runs in node.
import { tone, rect, flat, disc, floorOn, dice, pool } from '../kit/draw.js';
import { easel, stool } from '../kit/things.js';
import { C } from './look.js';
import { U, ROOMS } from './plan.js';
import { onWall } from './shell.js';
import { chequer } from './light.js';
import { W, loft, mot } from './clay.js';
import { niche, hanging, bag, cased } from './stuff.js';
const { PI, sin, cos, min, max } = Math,
  GOLD = '#ffc24a',
  MARB = '#fff0de',
  SHADE = '#d9b6b4',
  JARS = ['#e8443f', '#2f8fd8', '#ffb83a', '#34a884', '#8a5ad8', '#f2709c', '#fff1d6', '#5a3a6a'];
/** a griffin of marble that sits and looks kindly to +z, its seams of gold. h about 1.9 */
export function griffin(out, x, y, z, yaw, k = 1) {
  out.in(x, y, z, yaw, (q) => {
    const S = (v) => v * k, L = (R, c, o) => loft(q, R.map((r) => r.map((v, i) => (i < 5 ? S(v) : v))), c, { n: 11, ...o }); // prettier-ignore
    const seam = (P, t = 0.014) => q.tube(P.map((p) => p.map(S)), S(t), W(GOLD, { seg: 5 })); // prettier-ignore
    // haunches, body rising to the chest, neck
    for (const s of [-1, 1]) L([[0.0, 0.2, 0.42, s * 0.27, -0.28], [0.12, 0.27, 0.56, s * 0.27, -0.3], [0.36, 0.25, 0.46, s * 0.25, -0.34], [0.52, 0.12, 0.22, s * 0.2, -0.36]], MARB), L([[0, 0.17, 0.3, s * 0.27, 0.1], [0.1, 0.14, 0.24, s * 0.27, 0.08], [0.13, 0.05, 0.1, s * 0.27, 0.06]], SHADE); // prettier-ignore
    L([[0.02, 0.5, 0.56, 0, -0.32], [0.3, 0.56, 0.62, 0, -0.26], [0.62, 0.5, 0.52, 0, -0.12], [0.86, 0.46, 0.44, 0, 0.02], [1.06, 0.34, 0.34, 0, 0.08], [1.22, 0.26, 0.28, 0, 0.12]], MARB); // prettier-ignore
    for (const s of [-1, 1]) L([[0, 0.17, 0.26, s * 0.17, 0.36], [0.09, 0.13, 0.17, s * 0.17, 0.32], [0.5, 0.13, 0.15, s * 0.17, 0.25], [0.82, 0.18, 0.2, s * 0.16, 0.14]], tone(MARB, 0.1)); // prettier-ignore
    // feathers down the chest in three rows
    for (let j = 0; j < 3; j++) for (let i = -1; i <= 1; i++) q.poly([[i * 0.13 - 0.07, 1.08 - j * 0.15, 0.235 + (j ? 0.012 : -0.02)], [i * 0.13, 0.93 - j * 0.15, 0.265], [i * 0.13 + 0.07, 1.08 - j * 0.15, 0.235 + (j ? 0.012 : -0.02)]].map((p) => p.map(S)), W([SHADE, '#ffdcae', SHADE][j], { two: 1 })); // prettier-ignore
    // head, beak that smiles, ears, round eyes
    q.ball([0, S(1.38), S(0.16)], S(0.21), W(MARB, { seg: 12, rings: 9 }));
    q.lathe([0, S(1.35), S(0.34)], [[S(0.1), 0], [S(0.075), S(0.08)], [S(0.02), S(0.17)], [0, S(0.18)]], W('#ffb45a', { seg: 9, tilt: [PI / 2 + 0.35, 0, 0] })); // prettier-ignore
    for (const s of [-1, 1]) {
      q.rod([s * 0.12, 1.52, 0.1].map(S), [s * 0.17, 1.74, 0.05].map(S), S(0.06), W(MARB, { seg: 7, r2: S(0.012) })), q.ball([s * 0.125, 1.43, 0.315].map(S), S(0.036), W('#4a2f5a', { seg: 8, rings: 6 })), q.ball([s * 0.115, 1.442, 0.347].map(S), S(0.011), W('#ffffff', { seg: 5, rings: 4 })); // prettier-ignore
      // a wing: three rows of long feathers, folded up and back
      q.in(s * S(0.22), S(0.72), S(-0.06), s * 0.35, (w) => { for (let i = 0; i < 6; i++) { const a = 0.35 + i * 0.2, l = 1.05 - i * 0.1, P = [[0, 0], [-sin(a - 0.13) * l, cos(a - 0.13) * l], [-sin(a) * l * 1.12, cos(a) * l * 1.12], [-sin(a + 0.1) * l, cos(a + 0.1) * l]].map(([u, v]) => [s * (0.04 + i * 0.016), v, u]); w.poly(P.map((p) => p.map(S)), W(i % 2 ? '#ffe2c4' : MARB, { two: 1 })); } w.tube([[s * 0.13, 0.12, -0.06], [s * 0.14, 0.42, -0.2], [s * 0.14, 0.5, -0.44], [s * 0.14, 0.78, -0.5]].map((p) => p.map(S)), S(0.015), W(GOLD, { seg: 5 })); }); // prettier-ignore
    }
    q.tube([[0, 0.1, -0.6], [0.3, 0.08, -0.72], [0.52, 0.12, -0.42], [0.55, 0.16, -0.1]].map((p) => p.map(S)), S(0.055), W(MARB, { seg: 7 })), q.ball([0.55, 0.19, 0.0].map(S), S(0.1), W('#ffdcae', { seg: 8, rings: 6 })); // prettier-ignore
    seam([[0.24, 0.98, 0.18], [0.1, 0.8, 0.275], [0.02, 0.86, 0.29], [-0.1, 0.62, 0.21], [-0.27, 0.58, 0.05]]), seam([[-0.2, 1.42, 0.2], [-0.1, 1.52, 0.29], [0.02, 1.5, 0.335], [0.08, 1.58, 0.2]], 0.01), seam([[0.23, 0.36, 0.38], [0.12, 0.44, 0.36], [0.1, 0.33, 0.37]], 0.012), seam([[0.41, 0.42, -0.2], [0.42, 0.25, -0.05], [0.4, 0.12, -0.02]]); // prettier-ignore
  });
}
export function worksThings(out) {
  const r = ROOMS.works, w2 = W(C.wood2); // prettier-ignore
  chequer(out, [r.x0 + 0.05, r.z0 + 0.05, r.x1 - 0.05, r.z1 - 0.05], 0.72, ['#b98a72', '#c6987c'], ['#8a6276', '#94697a'], (x, z) => z < -21.9 || x > 13.3 || x < 8.7, [], [], () => false, U + 0.004); // prettier-ignore
  // ---- the stage that turns, with the griffin
  const [gx, gz] = [10.15, -18.5]; // prettier-ignore
  out.lathe([gx, U, gz], [[1.0, 0], [1.0, 0.1], [0.3, 0.12], [0.3, 0.3], [0.98, 0.34], [0.98, 0.44], [0, 0.441, '#8a6a9a']], W('#5a3f70', { seg: 24 }));
  out.hard({ t: 'cyl', c: [gx, U + 0.22, gz], r: 1.0, h: 0.22 }, { s: 'stone' }), out.hardBox([gx - 0.05, U + 1.2, gz - 0.12], [0.7, 1.6, 0.9], { s: 'stone' });
  griffin(out, gx, U + 0.44, gz, 0.55, 1.02);
  // the last pieces, laid out on a cloth beside it
  floorOn(out, rect(gx - 0.7, gz + 1.15, gx + 0.8, gz + 1.95), '#d8485a', U + 0.009), floorOn(out, rect(gx - 0.62, gz + 1.22, gx + 0.72, gz + 1.88), '#e86a6a', U + 0.012);
  [[-0.4, 1.4, 0.13], [0, 1.65, 0.16], [0.35, 1.4, 0.1], [0.45, 1.72, 0.08], [-0.35, 1.75, 0.09]].forEach(([a, b, s], i) => out.in(gx + a, U + 0.013, gz + b, i * 1.3, (q) => q.prism([[-s, 0], [s, 0.0], [s * 0.7, s * 0.8], [-s * 0.3, s]], -s * 0.6, s * 0.6, W(i % 2 ? SHADE : MARB)))); // prettier-ignore
  // ---- the long table: a vase in three pieces, gold in a small pan, brushes, a lamp on an arm
  const [tx, tz, tw, td] = [12.05, -21.2, 1.96, 0.86]; // prettier-ignore
  out.span([tx - tw / 2, U + 0.82, tz - td / 2], [tx + tw / 2, U + 0.9, tz + td / 2], W(C.wood, { cap: tone(C.wood, 0.2) }));
  for (const a of [-1, 1]) for (const b of [-1, 1]) out.span([tx + a * (tw / 2 - 0.1) - 0.05, U, tz + b * (td / 2 - 0.1) - 0.05], [tx + a * (tw / 2 - 0.1) + 0.05, U + 0.82, tz + b * (td / 2 - 0.1) + 0.05], w2); // prettier-ignore
  out.span([tx - tw / 2 + 0.1, U + 0.22, tz - 0.3], [tx + tw / 2 - 0.1, U + 0.26, tz + 0.3], w2), out.hardBox([tx, U + 0.45, tz], [tw, 0.9, td], { s: 'wood' });
  for (let i = 0; i < 4; i++) out.span([tx - 0.86 + i * 0.44, U + 0.26, tz - 0.2], [tx - 0.5 + i * 0.44, U + 0.5 + (i % 2) * 0.12, tz + 0.2], W(['#4f9f9a', '#c9743a', '#8a5a9a', '#d8a03a'][i], { skip: 'y' }));
  out.in(tx, U + 0.901, tz, 0, (q) => {
    floorOn(q, rect(-0.75, -0.36, 0.35, 0.36), '#3f6f86', 0.002);
    q.lathe([-0.35, 0.003, 0], [[0.09, 0], [0.12, 0.02], [0.2, 0.18], [0.19, 0.27]], W('#d8693f', { seg: 14 })), q.lathe([-0.35, 0.003, 0], [[0.203, 0.17], [0.206, 0.185], [0.2, 0.2]], W(GOLD, { seg: 14 }));
    q.in(0.1, 0.1, 0.08, 0.6, (e) => e.lathe([0, 0, 0], [[0.1, 0], [0.08, 0.08], [0.12, 0.13]], W('#d8693f', { seg: 12, tilt: [1.2, 0.2, 0] })));
    q.lathe([0.5, 0, 0.2], [[0.1, 0], [0.12, 0.05], [0.1, 0.05], [0, 0.03, GOLD]], W('#6a5a8a', { seg: 12 }));
    for (let i = 0; i < 5; i++) q.rod([0.52 + i * 0.07, 0.012, -0.3], [0.48 + i * 0.075, 0.012, 0.0], 0.012, W(JARS[i], { seg: 5 }));
    q.lathe([0.82, 0, 0.24], [[0.07, 0], [0.07, 0.15], [0.055, 0.15], [0.05, 0.02]], W('#fff1d6', { seg: 9 }));
    for (let i = 0; i < 5; i++) q.rod([0.82 + cos(i * 1.3) * 0.03, 0.04, 0.22 + sin(i * 1.3) * 0.03], [0.82 + cos(i * 1.3) * 0.1, 0.33 + (i % 2) * 0.05, 0.22 + sin(i * 1.3) * 0.1], 0.01, W(JARS[i + 2], { seg: 5 }));
    q.lathe([-0.84, 0, -0.27], [[0.12, 0], [0.11, 0.03], [0.02, 0.05]], W('#3f3560', { seg: 10 })), q.rod([-0.84, 0.04, -0.27], [-0.84, 0.55, -0.22], 0.016, W('#3f3560', { seg: 5 })), q.rod([-0.84, 0.55, -0.22], [-0.6, 0.68, -0.05], 0.016, W('#3f3560', { seg: 5 })), q.lathe([-0.56, 0.56, -0.03], [[0.13, 0], [0.05, 0.13], [0, 0.14]], W('#d8485a', { seg: 12 })), q.lathe([-0.56, 0.545, -0.03], [[0, 0], [0.1, 0.012]], { m: 'glow', c: '#fff0b0', s: null, seg: 10 }); // prettier-ignore
  });
  pool(out, tx - 0.4, U + 0.906, tz, 0.55, 0.42, { c: '#ffd98a', a: 0.6 });
  stool(at(out, U), 12.95, -18.7, '#d8485a', 0.5);
  // ---- a painting half washed: brown on one side, bright on the other
  easel(at(out, U), 13.0, -17.3, -PI / 2 - 0.3, 1.25, 1.95, '#8a5a3c', (o, Z) => {
    const z = 0.1, y0 = 0.72; void Z; // prettier-ignore
    o.span([-0.62, y0 - 0.06, z], [0.62, y0 + 1.06, z + 0.26], W(GOLD, { s: 'wood' }));
    flat(o, rect(-0.54, y0 + 0.02, 0.54, y0 + 0.98), z + 0.264, '#8fd0e8'), flat(o, rect(-0.54, y0 + 0.02, 0.54, y0 + 0.4), z + 0.268, '#5fb87a'), flat(o, disc(0.3, y0 + 0.78, 0.1, 12), z + 0.268, '#ffe08a'), mot(o, 'horse', 0.02, y0 + 0.2, 0.52, z + 0.272, ['#fff1d6', '#e86a5a', '#4a2f5a']); // prettier-ignore
    flat(o, [[-0.54, y0 + 0.02], [-0.12, y0 + 0.02], [0.02, y0 + 0.4], [-0.1, y0 + 0.62], [0.06, y0 + 0.98], [-0.54, y0 + 0.98]], z + 0.284, '#7a5648'), flat(o, disc(-0.34, y0 + 0.5, 0.13, 10), z + 0.288, '#8a6552'); // prettier-ignore
  });
  // ---- walls: jars of colour, tools on hooks, the plan of the griffin
  onWall(out, 'works', 'e', (q, a, b, X) => {
    q.span([min(X(-21.8), X(-19.0)), U + 0.0, 0.004], [max(X(-21.8), X(-19.0)), U + 0.85, 0.42], W(C.wood, { skip: 'y', s: 'wood' }));
    for (let i = 0; i < 6; i++) { const u = X(-21.8) + ((X(-19.0) - X(-21.8)) * (i + 0.5)) / 6; for (const v of [0.12, 0.48]) flat(q, rect(u - 0.19, U + v, u + 0.19, U + v + 0.3), 0.424, tone(C.wood, 0.16)), flat(q, disc(u, U + v + 0.15, 0.025, 8), 0.428, GOLD); } // prettier-ignore
    for (const [v, n] of [[0.86, 7], [1.42, 9], [1.9, 9]]) { if (v > 0.9) q.span([min(X(-21.8), X(-19.0)), U + v - 0.04, 0.004], [max(X(-21.8), X(-19.0)), U + v, 0.26], w2); for (let i = 0; i < n; i++) { const u = X(-21.7) + ((X(-19.1) - X(-21.7)) * (i + 0.4)) / n, h = 0.2 + ((i * 5) % 3) * 0.05, c = JARS[(i * 3 + n + Math.round(v * 5)) % 8]; q.lathe([u, U + v, 0.14], [[0.075, 0], [0.085, 0.03], [0.085, h * 0.75, c], [0.05, h * 0.85, '#fff1d6'], [0.055, h, '#fff1d6'], [0, h + 0.005]], W(c, { seg: 9 })); } } // prettier-ignore
  });
  // pictures that wait to be hung again, the largest leaning on the skirting
  onWall(out, 'works', 'e', (q, a, b, X) => {
    [[-16.6, 1.55, 1.5, 1.15, '#8fd0e8', 'boat'], [-15.0, 0.55, 1.3, 1.9, '#f6c27a', 'tree'], [-13.75, 1.35, 0.85, 1.05, '#f2a0b0', 'cat'], [-16.6, 0.45, 1.1, 0.85, '#9fd0a8', 'goose'], [-9.95, 1.3, 1.1, 1.4, '#7a9fd8', 'owl']].forEach(([z, y, w, h, c, n], i) => { const u = X(z), v = U + y; q.span([u - w / 2, v, 0.004], [u + w / 2, v + h, 0.07], W([GOLD, '#8a4a3a', '#d8485a'][i % 3])); flat(q, rect(u - w / 2 + 0.09, v + 0.09, u + w / 2 - 0.09, v + h - 0.09), 0.074, c), flat(q, rect(u - w / 2 + 0.09, v + 0.09, u + w / 2 - 0.09, v + 0.09 + h * 0.24), 0.077, tone(c, -0.25)); const s = min(w, h) * 0.6; mot(q, n, u, v + 0.09 + h * 0.13, s, 0.08, [MARB, '#e8644a', '#4a2f5a']); }); // prettier-ignore
  });
  q0(out, 'n', (q) => {
    // the plan: a griffin in pieces, numbers of nothing, a line of gold
    flat(q, rect(9.5, U + 1.15, 12.9, U + 3.0), 0.012, '#6a4a3a'), flat(q, rect(9.6, U + 1.25, 12.8, U + 2.9), 0.016, '#dff0f0');
    mot(q, 'lion', 10.75, U + 1.45, 1.05, 0.02, ['#fff6e6', '#ffd98a', '#5a7f9a']), mot(q, 'owl', 12.1, U + 1.5, 0.95, 0.02, ['#fff6e6', '#ffd98a', '#5a7f9a']);
    for (const L of [[[10.3, 1.4], [10.7, 1.95], [10.6, 2.2], [11.0, 2.7]], [[11.9, 1.45], [12.15, 1.9], [12.05, 2.5]]]) for (let i = 0; i + 1 < L.length; i++) q.rod([L[i][0], U + L[i][1], 0.045], [L[i + 1][0], U + L[i + 1][1], 0.045], 0.014, W(GOLD, { seg: 4 })); // prettier-ignore
    for (const [a, b] of [[9.75, 2.78], [12.65, 2.78], [9.75, 1.35], [12.65, 1.35]]) flat(q, disc(a, U + b, 0.035, 8), 0.05, '#e8443f');
  });
  onWall(out, 'works', 'w', (q, a, b, X) => {
    // tools, each with its own shadow painted behind it so that it finds home
    flat(q, rect(min(X(-21.6), X(-16.6)), U + 1.0, max(X(-21.6), X(-16.6)), U + 2.5), 0.012, '#8a5a3c'), flat(q, rect(min(X(-21.5), X(-16.7)), U + 1.1, max(X(-21.5), X(-16.7)), U + 2.4), 0.016, '#c98f5c');
    for (let i = 0; i < 11; i++) { const u = X(-21.2) + (X(-17.0) - X(-21.2)) * (i / 10), l = 0.42 + ((i * 7) % 4) * 0.12, c = JARS[(i * 5) % 8], k = i % 3; q.rod([u, U + 2.2, 0.05], [u, U + 2.2 - l, 0.05], 0.022, W(c, { seg: 6 })); if (k === 0) q.span([u - 0.1, U + 2.12 - l, 0.02], [u + 0.1, U + 2.22 - l, 0.09], W('#b9c4dc')); else if (k === 1) q.prism([[u - 0.05, U + 2.22 - l], [u + 0.05, U + 2.22 - l], [u, U + 2.0 - l]], 0.035, 0.065, W('#b9c4dc')); else q.lathe([u, U + 2.02 - l, 0.05], [[0.045, 0.2], [0.055, 0.12], [0, 0]].reverse(), W('#fff1d6', { seg: 8 })); } // prettier-ignore
    niche(q, X(-11.2), U + 0.9, 2.2, 1.5, 0.3, '#e0a050', (e, f, k) => { for (let i = 0; i < 4; i++) e.lathe([X(-11.2) - 0.8 + i * 0.53, f, k], [[0.12, 0], [0.1, 0.05], [0.18, 0.22 + (i % 2) * 0.1], [0.08, 0.44 + (i % 2) * 0.12], [0.1, 0.5 + (i % 2) * 0.12]], W(['#d8693f', '#3f8f9a', '#fff1d6', '#8a5a9a'][i], { seg: 11 })), e.tube([[0.19, 0.2], [0.05, 0.27], [-0.06, 0.2], [-0.17, 0.3]].map(([u, v]) => [X(-11.2) - 0.8 + i * 0.53 + u * 0.9, f + v, k + 0.165 - u * u * 2]), 0.011, W(GOLD, { seg: 4 })); }, { frame: '#5a3a4a' }); // prettier-ignore
  });
  // ---- crates with straw, a rolled carpet, somebody's bag; far from every way
  const d = dice(4);
  for (const [x, z, w, h, k] of [[8.58, -22.55, 1.1, 0.95, 0.05], [13.32, -9.46, 1.3, 0.8, 0], [13.37, -9.51, 0.8, 0.6, 1]]) { const y = U + (k === 1 ? 0.8 : 0); out.span([x - w / 2, y, z - 0.42], [x + w / 2, y + h, z + 0.42], W('#c99a62', { cap: '#e0b878' })), out.hardBox([x, y + h / 2, z], [w, h, 0.84], { s: 'wood' }); out.in(x, y, z, 0, (q) => { for (const [a, D] of [[0, 0.42], [PI, 0.42]]) q.in(0, 0, 0, a, (e) => { for (const v of [0.05, h - 0.17]) flat(e, rect(-w / 2, v, w / 2, v + 0.12), D + 0.004, '#a87848'); mot(e, ['top', 'horse', 'goose'][Math.round(d() * 2)], 0, h * 0.3, h * 0.42, D + 0.006, ['#8a5a4a', '#a87848', '#8a5a4a']); }); }); } // prettier-ignore
  for (let i = 0; i < 3; i++) out.rod([8.3 + (i === 2 ? 0.19 : i * 0.38), U + 0.17 + (i === 2 ? 0.31 : 0), -10.2 + 0.0], [8.3 + (i === 2 ? 0.19 : i * 0.38), U + 0.17 + (i === 2 ? 0.31 : 0), -9.08], 0.17, W(['#d8485a', '#3f8f9a', '#ffb83a'][i], { seg: 10 })); // prettier-ignore
  out.hardBox([8.5, U + 0.3, -9.65], [0.8, 0.6, 1.1], { s: 'cloth' });
  bag(out, 8.75, U + 0.95, -22.2, '#4fb0a0', 0.8);
  // light: two lamps over table and stage, warm spots under them
  hanging(out, tx + 0.5, U + 2.35, r.h - 0.02, tz, '#ffe0a0', 1.5), hanging(out, gx, U + 3.0, r.h - 0.02, gz, '#ffe0a0', 1.5), pool(out, gx, U + 0.02, gz, 1.9, 1.7, { c: '#ffc87a', a: 0.45 }), pool(out, 11.6, U + 0.021, -19.9, 1.6, 0.8, { c: '#ffc87a', a: 0.35 }); // prettier-ignore
  void cased, sin;
}
const q0 = (out, side, fn) => onWall(out, 'works', side, fn),
  /** things of the kit stand on the ground: this lifts them to a floor at y */
  at = (out, y) => new Proxy(out, { get: (o, k) => (k === 'in' ? (x, h, z, a, f) => o.in(x, h + y, z, a, f) : k === 'P' ? (a, b, c) => o.P(a, b + y, c) : ['drum', 'lathe'].includes(k) ? (c, ...e) => o[k]([c[0], c[1] + y, c[2]], ...e) : k === 'rod' ? (a, b, ...e) => o.rod([a[0], a[1] + y, a[2]], [b[0], b[1] + y, b[2]], ...e) : typeof o[k] === 'function' ? o[k].bind(o) : o[k]) }); // prettier-ignore
