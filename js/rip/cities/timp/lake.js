// Round the lake: the stone hut with its round tin roof, the bowl in its ring of flat stones and planks, logs to sit on, ropes with flags.
import { tone, dice } from '../../../map/shape.js';
import { beam, flat, rect, disc, cloth, lit, pool, steam, cable, floorOn, ring } from '../kit/draw.js';
import { bulbs } from '../kit/things.js';
import { sign } from './signs.js';
import { log, rock, cairn, drift, grass, cutout } from './nature.js';
import { post } from './camp.js';
import { BOWL_AT } from './plan.js';
import { H, LAKE } from './beds.js';
const { sin, cos, PI, sqrt, max, min } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  T = (c, o) => ({ m: 'thin', c, s: null, ...o }),
  Y = H[4];
export const FLAG = ['#d9402f', '#ffd56b', '#2f8f9a', '#fff1d6', '#6a4fcf', '#f07a3a'];
/** a rope with small flags between two points */
export function flags(out, a, b, sag, n, o = {}) {
  const at = cable(out, a, b, sag, { r: 0.012, c: '#f3dfb8' }),
    h = o.h || 0.3;
  for (let i = 0; i < n; i++) {
    const p = at((i + 0.15) / n), q = at((i + 0.85) / n), m = p.map((v, k) => (v + q[k]) / 2), k = (e) => [(m[0] + e[0]) / 2, m[1] - h, (m[2] + e[2]) / 2]; // prettier-ignore
    cloth(out, [p, q, k(q), k(p)], FLAG[i % FLAG.length], { amp: 0.06, ph: i * 0.9, n: [1, 2] });
  }
}
const STONE = ['#cdb196', '#b99a86', '#a48a86', '#dcc4a4', '#b88468', '#94808c'];
/** its front looks to +z. Four walls of stones from the slope, a round roof of tin that has gone the colour of tea */
export function hut(out) {
  const w = 2.05, d = 3.3, h = 1.75, rise = 1.25, q = dice(12), // prettier-ignore
    top = (x) => h + rise * sqrt(max(0, 1 - (x / w) ** 2)),
    door = [-0.5, 0.5, 1.98],
    win = [0.95, 1.55, 0.95, 1.5],
    MORTAR = '#7d6470';
  /** stones over a wall from x0 to x1, up to the height up(x). hole(x, y, half its width): nothing there */
  const stones = (z, x0, x1, high, up, hole) => {
    for (let y = 0; y < high; ) {
      const t = q.in(0.24, 0.36);
      for (let x = x0 - q() * 0.3; x < x1; ) {
        const l = q.in(0.34, 0.68), a = max(x0, x) + 0.018, b = min(x1, x + l) - 0.018, e = y + 0.018; // prettier-ignore
        x += l;
        if (b - a < 0.08 || hole?.((a + b) / 2, y + t / 2, (b - a) / 2)) continue;
        const f = min(y + t - 0.018, up(a) - 0.02), g = min(y + t - 0.018, up(b) - 0.02), c = tone(q.of(STONE), q.in(-0.08, 0.1)), o = q.in(0.02, 0.055); // prettier-ignore
        if (f - e < 0.05 || g - e < 0.05) continue;
        // each one as the slope has given it: no corner is square
        const [A, B] = [[a + q.in(0, 0.06), f - q.in(0, 0.05)], [b - q.in(0, 0.06), g - q.in(0, 0.05)]];
        z.poly([[a + q.in(0, 0.05), e + q.in(0, 0.06), o], [b - q.in(0, 0.05), e + q.in(0, 0.05), o], [...B, o], [...A, o]], W(c));
        z.poly([[...A, o], [...B, o], [B[0], B[1], 0], [A[0], A[1], 0]], W(tone(c, 0.3)));
      }
      y += t;
    }
  };
  const arch = (n = 14) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * PI; return [cos(a) * w, h + sin(a) * rise]; }), // prettier-ignore
    hole = (x, y, e) => (x + e > door[0] - 0.1 && x - e < door[1] + 0.1 && y < door[2] + 0.1) || (x + e > win[0] - 0.08 && x - e < win[1] + 0.08 && y > win[2] - 0.14 && y < win[3] + 0.16); // prettier-ignore
  // the front in three pieces round the door
  for (const P of [
    [[-w, 0], [door[0], 0], [door[0], top(door[0])], ...arch().filter(([x]) => x < door[0])],
    [[door[1], 0], [w, 0], ...arch().filter(([x, y]) => x > door[1] && y > h), [door[1], top(door[1])]],
    [[door[0], door[2]], [door[1], door[2]], [door[1], top(door[1])], [0, h + rise], [door[0], top(door[0])]],
  ]) out.poly(P.map(([x, y]) => [x, y, 0]), W(MORTAR)); // prettier-ignore
  stones(out, -w, w, h + rise, top, hole);
  for (const s of [-1, 1]) out.in(s * w, 0, -d / 2, (s * PI) / 2, (z) => (z.poly([[-d / 2, 0, 0], [d / 2, 0, 0], [d / 2, h, 0], [-d / 2, h, 0]], W(MORTAR)), stones(z, -d / 2, d / 2, h, () => h))); // prettier-ignore
  out.in(0, 0, -d, PI, (z) => (z.poly([[-w, 0, 0], [w, 0, 0], ...arch().slice(1, -1).map(([x, y]) => [x, y, 0])], W(MORTAR)), stones(z, -w, w, h + rise, top))); // prettier-ignore
  // what the winter leaves here: skis on one side, a sledge on the other. And a window on the back that is shut until spring
  out.in(w, 0, -d / 2, PI / 2, (z) => {
    for (const s of [-1, 1]) {
      const at = ([u, v]) => [s * (u * 0.93 + (v - 0.8) * 0.37), 0.86 + (v - 0.8) * 0.93 - u * 0.37], k = s > 0 ? 0.07 : 0.1, c = s > 0 ? '#d9402f' : '#ffd56b'; // prettier-ignore
      cutout(z, [[-0.055, 0], [0.055, 0], [0.06, 1.42], [0.03, 1.56], [0, 1.62], [-0.03, 1.56], [-0.06, 1.42]].map(at), k, k + 0.024, c);
      cutout(z, [[-0.05, 0.62], [0.05, 0.62], [0.05, 0.84], [-0.05, 0.84]].map(at), k + 0.024, k + 0.034, '#4a2a42');
      flat(z, [[-0.057, 1.18], [0.057, 1.18], [0.058, 1.28], [-0.058, 1.28]].map(at)[s > 0 ? 'slice' : 'reverse'](), k + 0.03, '#fff1d6');
    }
  });
  out.in(-w, 0, -d / 2, -PI / 2, (z) => {
    for (let i = 0; i < 4; i++) cutout(z, rect(-0.62 + (i % 2) * 0.03, 0.62 + i * 0.17, 0.62 - (i % 3) * 0.02, 0.76 + i * 0.17), 0.09, 0.12, i % 2 ? '#d9402f' : '#e2553c');
    for (const x of [-0.42, 0.42]) cutout(z, rect(x - 0.035, 0.56, x + 0.035, 1.32), 0.12, 0.145, '#e3aa6c');
    for (const y of [0.5, 1.33]) cutout(z, [[-0.78, y], [0.6, y], [0.78, y + 0.05], [0.8, y + 0.11], [0.74, y + 0.1], [0.58, y + 0.05], [-0.78, y + 0.05]], 0.07, 0.16, '#c98448');
  });
  out.in(0, 0, -d, PI, (z) => {
    cutout(z, [[-0.46, 0.92], [0.46, 0.92], [0.46, 1.82], [0.32, 2.03], [0, 2.12], [-0.32, 2.03], [-0.46, 1.82]], 0.05, 0.08, '#8a5638');
    for (const s of [-1, 1]) {
      cutout(z, [[s * 0.015, 1.0], [s * 0.38, 1.0], [s * 0.38, 1.8], [s * 0.27, 1.95], [s * 0.015, 2.03]], 0.08, 0.105, '#2f8f9a');
      for (const y of [1.14, 1.68]) cutout(z, rect(Math.min(s * 0.05, s * 0.35), y, Math.max(s * 0.05, s * 0.35), y + 0.08), 0.105, 0.12, '#1f6f78');
      flat(z, disc(s * 0.195, 1.47, 0.075, 4), 0.112, '#ffd56b');
    }
  });
  // the roof: eleven sheets, a rib across every so often
  const n = 11, R = w + 0.16, A = (i, k = 0) => { const a = (i / n) * (PI + 0.24) - 0.12; return [cos(a) * (R + k), h + 0.04 + sin(a) * (rise + 0.14 + k)]; }; // prettier-ignore
  for (let i = 0; i < n; i++) {
    const [a, b, c, e] = [A(i), A(i + 1), A(i + 1, 0.06), A(i, 0.06)], k = ['#a8604a', '#b8714f', '#94584e', '#c4835a'][(i * 3) % 4]; // prettier-ignore
    for (let j = 0; j < 4; j++) {
      const z0 = 0.3 - ((d + 0.6) * j) / 4, z1 = 0.3 - ((d + 0.6) * (j + 1)) / 4; // prettier-ignore
      out.poly([[...a, z0], [...a, z1], [...b, z1], [...b, z0]], W(tone(k, ((i + j * 2) % 3) * 0.06 - 0.06), { two: 1, back: '#4f3040' })); // prettier-ignore
    }
    for (const z of [0.28, -0.72, -1.7, -2.68, -d - 0.26]) out.poly([[...e, z + 0.03], [...e, z - 0.03], [...c, z - 0.03], [...c, z + 0.03]], T('#d89a68')), out.poly([[...a, z + 0.03], [...e, z + 0.03], [...c, z + 0.03], [...b, z + 0.03]], T('#7a4438', { two: 1 })); // prettier-ignore
  }
  // solid: walls beside the door, and behind it a room of one good step
  const deep = 1.5,
    S = (x0, y0, z0, x1, y1, z1) => out.hardBox([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [x1 - x0, y1 - y0, z1 - z0], { s: 'rock' }); // prettier-ignore
  S(-w, 0, -d, door[0], h, 0), S(door[1], 0, -d, w, h, 0), S(door[0], 0, -d, door[1], h, -deep), S(door[0], door[2] + 0.02, -deep, door[1], 2.6, 0); // prettier-ignore
  const V = arch(8);
  out.skin([...V.map(([x, y]) => [x * 1.07, y + 0.08, 0.25]), ...V.map(([x, y]) => [x * 1.07, y + 0.08, -d - 0.25])], V.slice(1).flatMap((_, i) => [i, i + 9, i + 10, i, i + 10, i + 1]), { s: 'metal' }); // prettier-ignore
  // the room: a bunk of old boards, a shelf, a lantern that somebody has left on
  const g = (p, c) => out.poly(p, { m: 'glow', c, s: null }), [x0, x1, y1] = door; // prettier-ignore
  g([[x0, 0.01, 0], [x1, 0.01, 0], [x1, 0.01, -deep], [x0, 0.01, -deep]], '#8a5548');
  g([[x0, 0, -deep], [x1, 0, -deep], [x1, y1, -deep], [x0, y1, -deep]], '#a5664a');
  g([[x0 + 0.006, 0, -0.03], [x0 + 0.006, 0, -deep], [x0 + 0.006, y1, -deep], [x0 + 0.006, y1, -0.03]], '#8a5240');
  g([[x1 - 0.006, 0, -deep], [x1 - 0.006, 0, -0.03], [x1 - 0.006, y1, -0.03], [x1 - 0.006, y1, -deep]], '#7a4640');
  g([[x0, y1, -deep], [x1, y1, -deep], [x1, y1, -0.03], [x0, y1, -0.03]], '#5f3640');
  for (let i = 0; i < 5; i++) lit.box(out, [-0.4 + i * 0.2, 0.42, -deep + 0.28], [0.18, 0.05, 0.5], ['#d99a5c', '#c98448', '#e3aa6c', '#b9743f', '#d28f50'][i]); // prettier-ignore
  for (const x of [-0.42, 0.42]) lit.box(out, [x, 0, -deep + 0.28], [0.09, 0.42, 0.42], '#8f5236');
  lit.box(out, [0.1, 1.2, -deep + 0.12], [0.7, 0.04, 0.2], '#c98448');
  lit.jar(out, -0.06, 1.24, -deep + 0.2, 0.06, 0.18, '#d9402f', '#ffd56b');
  lit.books(out, 0.08, 0.4, 1.24, -deep + 0.12, 0.2, 4);
  out.ball([-0.3, 1.62, -deep + 0.4], 0.085, { m: 'glow', c: '#fff0bf', s: null, seg: 9, rings: 6 });
  out.rod([-0.3, 1.7, -deep + 0.4], [-0.3, 1.98, -deep + 0.4], 0.008, T('#3a3048', { seg: 4 }));
  pool(out, 0, 0.02, 0.6, 0.8, 0.8, { a: 0.42 });
  // frames of thick boards, the door stands open
  beam(out, [x0 - 0.12, 0, -0.02], [x0, y1, 0.1], '#8a5638');
  beam(out, [x1, 0, -0.02], [x1 + 0.12, y1, 0.1], '#8a5638');
  beam(out, [x0 - 0.2, y1, -0.02], [x1 + 0.2, y1 + 0.16, 0.13], '#6b3d34');
  out.in(x0 - 0.12, 0, 0.1, -0.5, (z) => { for (let i = 0; i < 4; i++) z.box([-0.12 - i * 0.22, 1.0, 0.03], [0.21, 1.9, 0.05], W(['#c98448', '#b9743f', '#d28f50', '#b06a3c'][i])); for (const y of [0.4, 1.6]) z.box([-0.45, y, 0.07], [0.86, 0.13, 0.04], W('#8a5638')); z.hardBox([-0.45, 1.0, 0.03], [0.9, 1.9, 0.08], { s: 'wood' }); }); // prettier-ignore
  flat(out, rect(win[0], win[2], win[1], win[3]), 0.06, '#ffc870', { m: 'glow' });
  flat(out, rect(win[0], win[2], win[1], win[2] + 0.16), 0.064, '#d98a4c', { m: 'glow' });
  for (const [a, b, c, e] of [[win[0] - 0.07, win[2], win[0], win[3]], [win[1], win[2], win[1] + 0.07, win[3]], [win[0] - 0.07, win[3], win[1] + 0.07, win[3] + 0.07], [win[0] - 0.1, win[2] - 0.09, win[1] + 0.1, win[2]], [1.225, win[2], 1.275, win[3]]]) beam(out, [a, b, 0.02], [c, e, 0.12], '#8a5638'); // prettier-ignore
  sign(out, 'hut', 0, y1 + 0.38, 0.1, 1.15, { board: '#5f3a30', t: 0.03, edge: 0.015 });
  // a chimney that is a little too tall
  for (let i = 0; i < 7; i++) out.box([1.25 + (i % 2) * 0.02, 2.2 + i * 0.22, -2.4], [0.5 - i * 0.012, 0.21, 0.5 - i * 0.012], W(STONE[(i * 2) % 6], { yaw: (i % 3) * 0.06 })); // prettier-ignore
  steam(out, 1.25, 3.85, -2.4, 0.42, 2.2);
}
/** the place of the battles: a ring of flat stones with planks let into it, and seats round it */
export function bowlSide(out) {
  const { x, z } = BOWL_AT,
    q = dice(21);
  for (const [r0, r1, n, g] of [[1.28, 2.05, 13, 0.07], [2.05, 2.95, 17, 0.08]])
    ring(out, x, z, r0, r1, '#cbb196', Y + 0.03, { n, gap: g, a0: r0 * 2, a1: r0 * 2 + PI * 2, cs: (i) => tone(STONE[(i * 5 + n) % 4], (i % 3) * 0.07) }); // prettier-ignore
  // four planks on each side where the two players stand
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const a = x + s * (1.62 + i * 0.29); floorOn(out, [[a - 0.13, z - 0.78 + q() * 0.1], [a + 0.13, z - 0.8 + q() * 0.1], [a + 0.13, z + 0.76 + q() * 0.1], [a - 0.13, z + 0.8 - q() * 0.1]], ['#d99a5c', '#c98448', '#e3aa6c', '#c07a42'][i], Y + 0.05); for (const v of [-0.62, 0.62]) floorOn(out, disc(a, z + v, 0.022, 6), '#6b3d34', Y + 0.036); } // prettier-ignore
  for (const [a, L, r] of [[2.1, 2.2, 3.75], [3.75, 1.9, 3.85], [5.2, 1.7, 3.9]]) { const X = x + cos(a) * r, Z = z + sin(a) * r; log(out, [X - sin(a) * L * 0.5, Z + cos(a) * L * 0.5], [X + sin(a) * L * 0.5, Z - cos(a) * L * 0.5], 0.23, { y: Y, seat: 1 }); } // prettier-ignore
  for (const [a, r, s] of [[0.6, 4.2, 0.8], [2.9, 4.4, 0.9]]) rock(out, x + cos(a) * r, z + sin(a) * r, s, s * 0.6, s * 0.8, { y: Y, seed: a * 7, moss: s > 0.75 }); // prettier-ignore
  // two poles, and small lights between them
  const P = [[x + 4.9, z - 4.1], [x - 3.4, z + 4.3]]; // prettier-ignore
  for (const [a, b] of P) out.rod([a, Y, b], [a + 0.05, Y + 3.9, b], 0.05, { m: 'wall', c: '#9a6a4c', s: 'log', seg: 6, r2: 0.035 });
  bulbs(out, [P[1][0], Y + 3.7, P[1][1]], [x + 4.3, Y + 2.7, z + 4.6], 0.5, 9, ['#fff0bf', '#ffd27a']);
  out.rod([x + 4.3, Y, z + 4.6], [x + 4.3, Y + 2.8, z + 4.6], 0.045, { m: 'wall', c: '#9a6a4c', s: 'log', seg: 6 });
  drift(out, 'columbine', x + 3.9, z + 3.4, 0.9, 0.7, 12);
  drift(out, 'paintbrush', x - 3.9, z - 3.9, 0.8, 0.6, 14);
  drift(out, 'columbine', x - 1.2, z - 4.4, 1.2, 0.5, 12);
}
/** the rest of the shore */
export function shoreSide(out) {
  post(out, 0.9, -1.4, Y, 1.7, [['lake', PI / 2 + 0.25, 1.3], ['cold', PI / 2 + 0.05, 0.66]], { at: 0 });
  post(out, -1.3, 13.4, Y, 2.1, [['to-top2', 1.35, 1.05], ['snow', 0.5, 0.95, 1.45], ['to-camp', 0.35, 1.05, 1.02]]);
  // a rod in the ground, its line in the water, and nobody near
  const tip = [-5.7, Y + 1.55, -1.0], f = [-6.6, LAKE.y + 0.02, -2.0]; // prettier-ignore
  out.rod([-3.9, Y, 0.0], tip, 0.018, T('#7a4c3a', { seg: 5 }));
  out.rod(tip, f, 0.005, T('#fff1d6', { seg: 3 }));
  out.ball(f, 0.05, T('#d9402f', { seg: 8, rings: 6 }));
  out.lathe([-3.5, Y, 0.3], [[0.13, 0], [0.16, 0.24], [0.14, 0.24, '#5fb8b4'], [0, 0.18]], W('#8f9bb8', { seg: 10 }));
  // a red boat the length of two people, pulled up where the hut is
  out.in(-10.6, Y, 5.2, 0.35, (q) => {
    const X = [[-1.5, 0.05, 0.42], [-1.0, 0.36, 0.36], [0, 0.48, 0.34], [1.0, 0.36, 0.36], [1.5, 0.05, 0.42]];
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
      const [a, b] = [X[i], X[i + 1]], P = [[a[0], a[2], s * a[1]], [b[0], b[2], s * b[1]], [b[0] * 0.92, 0.03, s * b[1] * 0.35], [a[0] * 0.92, 0.03, s * a[1] * 0.35]]; // prettier-ignore
      q.poly(s > 0 ? P.reverse() : P, W(i % 2 ? '#d9402f' : '#e2553c', { two: 1, back: '#f3dfb8' }));
      q.rod([a[0], a[2], s * a[1]], [b[0], b[2], s * b[1]], 0.022, W('#fff1d6', { seg: 4 }));
    }
    for (const x of [-0.6, 0.5]) q.box([x, 0.28, 0], [0.2, 0.03, 0.78], W('#dba873'));
    q.rod([-1.2, 0.42, 0.15], [0.9, 0.36, -0.3], 0.02, W('#dba873', { seg: 5 }));
    q.box([0.98, 0.36, -0.32], [0.4, 0.02, 0.14], W('#ffd56b', { yaw: 0.2 }));
    q.hardBox([0, 0.2, 0], [2.6, 0.4, 0.75], { s: 'wood' });
  });
  // rocks along the edge towards the meadow, lowest where one looks down best
  for (const [x, z, w, h, d] of [[1.9, -9.6, 1.7, 0.95, 1.2], [2.1, -2.6, 1.4, 0.8, 1.1], [2.1, 3.2, 1.6, 0.9, 1.1], [2.0, 9.4, 1.7, 1.0, 1.2], [-3.2, -13.9, 1.6, 0.9, 1.2], [-14.2, -11.4, 1.5, 1.4, 1.3], [-14.4, 3.4, 1.7, 1.2, 1.4], [-13.2, 13.0, 1.8, 1.3, 1.4]]) rock(out, x, z, w, h, d, { seed: x + z, moss: h > 0.95 }); // prettier-ignore
  rock(out, -13.8, 12.9, 1.7, 1.5, 1.3, { seed: 8, moss: 1 });
  cairn(out, -13.2, -13.2, 0.8);
  drift(out, 'bluebell', -2.2, -7.6, 1.1, 0.8, 16);
  drift(out, 'paintbrush', -1.9, -3.2, 0.9, 1.0, 14);
  drift(out, 'columbine', -7.2, 13.6, 2.4, 0.8, 16);
  drift(out, 'paintbrush', -11.6, 13.2, 1.0, 1.0, 12);
  for (const [x, z, w, d, n] of [[-7.6, 13.0, 5, 1.8, 16], [-12.0, 5.6, 2.2, 1.6, 8], [-10.8, -12.2, 2.6, 1.2, 8]]) grass(out, x, z, w, d, n, { y: Y, c: '#98a552', c2: '#d3bd62' }); // prettier-ignore
}
