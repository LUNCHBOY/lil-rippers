// The camp in the aspens, where one arrives: the fire with its logs, the ranger's tent, two small ones, the stand, the locker for the food, the
// board with the map. Pure, runs in node. Every draw of a thing stands in its own space and looks to +z.
import { tone, dice } from '../../../map/shape.js';
import { beam, flat, rect, disc, cloth, lit, inside, shelf, goods, counter, pool, steam, HUE } from '../kit/draw.js';
import { bulbs } from '../kit/things.js';
import { flags } from './lake.js';
import { sign, behind } from './signs.js';
import { log, rock, grass, aside, cutout } from './nature.js';
import { AT } from './plan.js';
const { sin, cos, PI, max, hypot } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  T = (c, o) => ({ m: 'thin', c, s: null, ...o }),
  CANVAS = '#f4dfb4',
  POLE = '#a8744a',
  DARK = '#5b3548';
/** a board on a post that is not quite straight. list: names of signs from the top down, yaw of each */
export function post(out, x, z, y, h, list, o = {}) {
  [x, z] = aside(x, z, 0.1);
  out.rod([x, y - 0.1, z], [x + 0.03, y + h, z], 0.055, { m: 'wall', c: o.c || '#7a4c3a', s: 'log', seg: 7, r2: 0.045 });
  out.lathe([x + 0.03, y + h, z], [[0.05, 0], [0.06, 0.03], [0, 0.08]], W('#5f3a30', { seg: 7 })); // prettier-ignore
  list.forEach(([name, yaw, w, up], i) => out.in(x + 0.02, y + (up ?? h - 0.2 - i * 0.3), z, yaw, (q) => {
    const roll = i % 2 ? 0.03 : -0.025, v = sign(q, name, o.at ?? 0.1, 0, 0.05, w || 1.05, { board: '#6d432f', t: 0.035, edge: 0.015, roll }); // prettier-ignore
    behind(q, 'rear', o.at ?? 0.1, 0, 0.05, w || 1.05, v, { roll });
  }));
}
/** the ranger's tent: walls of canvas over a frame, its door tied back, a lamp and a table inside. Front at z 0, w 3.4, d 3.6 */
export function ranger(out) {
  const w = 1.7, d = 3.6, h = 1.35, r = 2.55, e = 0.24, // prettier-ignore
    q = (p, c, o) => out.poly(p, W(c, o));
  // walls and roof, in broad strips of canvas that have been in the sun for thirty summers
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const a = -(d * i) / 4, b = -(d * (i + 1)) / 4, c = tone(CANVAS, i % 2 ? -0.07 : 0.05); // prettier-ignore
      const roof = [[s * (w + e), h - 0.12, a], [s * (w + e), h - 0.12, b], [0, r, b], [0, r, a]], side = [[s * w, 0, a], [s * w, 0, b], [s * w, h, b], [s * w, h, a]]; // prettier-ignore
      q(s > 0 ? roof : roof.reverse(), c, { two: 1, back: tone(c, -0.25) });
      q(s > 0 ? side : side.reverse(), tone(c, -0.1));
    }
    cloth(out, [[s * (w + e), h - 0.12, 0], [s * (w + e), h - 0.12, -d], [s * (w + e), h - 0.27, -d], [s * (w + e), h - 0.27, 0]], tone(CANVAS, -0.12), { amp: 0.02, n: [6, 1] }); // prettier-ignore
    // the door, tied back with a red band
    const leaf = [[s * 0.62, 0, 0.01], [s * w, 0, 0.01], [s * w, h, 0.01], [0, r - 0.02, 0.01], [s * 0.08, 1.95, 0.01], [s * 0.5, 1.15, 0.01]]; // prettier-ignore
    q(s > 0 ? leaf : leaf.reverse(), tone(CANVAS, 0.12), { two: 1 });
    out.box([s * 0.55, 1.12, 0.04], [0.16, 0.07, 0.05], T('#d9402f', { roll: s * 0.5 }));
    // poles and lines
    out.rod([s * w, 0, 0.03], [s * w, h, 0.03], 0.03, W(POLE, { seg: 5 }));
    for (const z of [0, -d / 2, -d]) out.rod([s * (w + e), h - 0.12, z], [s * (w + 1.05), 0.02, z + 0.1], 0.008, T('#e8d3a8', { seg: 4 })), out.rod([s * (w + 1.0), 0, z + 0.1], [s * (w + 1.12), 0.16, z + 0.1], 0.018, T('#7a4c3a', { seg: 4 })); // prettier-ignore
  }
  q([[-w, 0, -d], [-w, h, -d], [0, r, -d], [w, h, -d], [w, 0, -d]], tone(CANVAS, -0.12)); // prettier-ignore
  // painted on the canvas: the wood it stands in, all the way round, so that nobody walks past it in the dusk
  const wood = (z, half, L, top) => {
    flat(z, rect(-half, 0.02, half, 0.24), 0.008, '#2f6656', { m: 'mark' });
    L.forEach(([x, k], j) => { for (let i = 0; i < 3; i++) { const y = 0.2 + k * i * 0.27, a = k * (0.4 - i * 0.09); flat(z, [[x - a, y], [x + a, y], [x, y + k * 0.42]], 0.014 + i * 0.006 + (j % 2) * 0.018, tone(j % 2 ? '#3f7a62' : '#2f6656', i * 0.09), { m: 'mark' }); } }); // prettier-ignore
    if (top) flat(z, disc(0.1, 1.72, 0.27, 16), 0.008, '#e8763a', { m: 'mark' });
  };
  for (const s of [-1, 1]) out.in(s * w, 0, -d / 2, (s * PI) / 2, (z) => wood(z, d / 2 - 0.03, [[-1.3, 0.62], [-0.62, 0.84], [0.05, 0.58], [0.6, 0.78], [1.28, 0.64]]));
  out.in(0, 0, -d, PI, (z) => wood(z, w - 0.03, [[-1.1, 0.95], [-0.35, 1.3], [0.45, 0.9], [1.15, 1.05]], 1));
  out.rod([0, r + 0.02, 0.2], [0, r + 0.02, -d - 0.15], 0.035, W(POLE, { seg: 6 }));
  out.rod([0, 0, -0.04], [0, r, -0.04], 0.03, W(POLE, { seg: 6 }));
  // inside: lamplight on canvas
  const z = -1.7, g = (p, c) => out.poly(p, { m: 'glow', c, s: null }); // prettier-ignore
  g([[-w + 0.04, 0.01, z], [w - 0.04, 0.01, z], [w - 0.04, h, z], [0, r - 0.08, z], [-w + 0.04, h, z]], '#d98f52'); // prettier-ignore
  g([[-w + 0.05, 0.03, 0], [w - 0.05, 0.03, 0], [w - 0.05, 0.03, z], [-w + 0.05, 0.03, z]], '#a8604a'); // prettier-ignore
  for (const s of [-1, 1]) g(s > 0 ? [[w - 0.05, 0, z], [w - 0.05, 0, 0], [w - 0.05, h, 0], [w - 0.05, h, z]] : [[-w + 0.05, 0, 0], [-w + 0.05, 0, z], [-w + 0.05, h, z], [-w + 0.05, h, 0]], '#b9704c'); // prettier-ignore
  lit.box(out, [-0.75, 0.62, z + 0.32], [1.1, 0.06, 0.5], '#8f5236');
  for (const x of [-1.2, -0.3]) lit.box(out, [x, 0, z + 0.32], [0.06, 0.62, 0.4], '#6b3d34');
  lit.box(out, [-0.85, 0.68, z + 0.34], [0.5, 0.03, 0.3], '#fff1d6'); // the log book
  lit.jar(out, -0.42, 0.68, z + 0.5, 0.06, 0.16, '#6fb0c8', '#ffffff');
  lit.box(out, [0.92, 0.3, z + 0.4], [1.1, 0.14, 0.7], '#3f7a72'); // her bed: a blanket with one stripe
  lit.box(out, [0.92, 0.442, z + 0.4], [0.16, 0.008, 0.7], '#ffd56b');
  lit.box(out, [1.32, 0.44, z + 0.4], [0.24, 0.1, 0.5], '#fff1d6');
  for (const [x, c] of [[-1.25, '#d9402f'], [-0.9, '#6a7f4a']]) lit.flat(out, [[x - 0.16, 1.0], [x + 0.16, 1.0], [x + 0.1, 1.55], [x - 0.1, 1.55]], z + 0.02, c); // prettier-ignore
  lit.flat(out, rect(0.3, 1.05, 1.0, 1.52), z + 0.02, '#f6e6c4');
  lit.flat(out, [[0.34, 1.15], [0.5, 1.32], [0.6, 1.26], [0.7, 1.42], [0.8, 1.28], [0.96, 1.15]], z + 0.025, '#8f86b0');
  out.ball([0.0, 1.72, z + 0.7], 0.09, { m: 'glow', c: '#fff0bf', s: null, seg: 10, rings: 7 });
  out.rod([0, 1.8, z + 0.7], [0, 2.5, z + 0.7], 0.008, T('#4a2a42', { seg: 4 }));
  pool(out, 0, 0.02, 0.7, 1.1, 0.8, { a: 0.34 });
  // solid as it is drawn: walls, and a roof with two sides
  out.hardBox([0, h / 2 - 0.05, -d / 2 - 0.05], [w * 2, h - 0.1, d], { s: 'cloth' });
  const R = [[-w - e, h - 0.12, 0], [w + e, h - 0.12, 0], [0, r, 0], [-w - e, h - 0.12, -d], [w + e, h - 0.12, -d], [0, r, -d]]; // prettier-ignore
  out.skin(R, [0, 1, 2, 4, 3, 5, 1, 4, 5, 1, 5, 2, 3, 0, 2, 3, 2, 5, 0, 3, 4, 0, 4, 1], { s: 'cloth' }); // prettier-ignore
  sign(out, 'ranger', 0, 2.14, 0.14, 0.95, { board: DARK, t: 0.03, edge: 0.02 });
  // before the door: her boots, in a row, and a mat
  for (const x of [0.95, 1.12]) out.box([x, 0.06, 0.34], [0.1, 0.12, 0.27], W('#7a4430')), out.box([x, 0.18, 0.276], [0.092, 0.16, 0.13], W('#8f5236')); // prettier-ignore
}
/** a small round tent of two colours. r: how wide, c c2: its gores, open: 1 its door is a dark arch with a mat and shoes before it */
export function dome(out, r, h, c, c2, o = {}) {
  const n = 8,
    P = [[1, 0], [0.98, 0.3], [0.8, 0.68], [0.46, 0.93], [0, 1]],
    p = (i, j) => [cos(((i - 0.5) / n) * 2 * PI + PI / 2) * r * P[j][0], P[j][1] * h, sin(((i - 0.5) / n) * 2 * PI + PI / 2) * r * P[j][0] * 0.94]; // prettier-ignore
  for (let i = 0; i < n; i++)
    for (let j = 0; j < 4; j++) {
      const k = j === 0 ? tone(i % 2 ? c : c2, -0.14) : j === 3 ? tone(i % 2 ? c : c2, 0.16) : i % 2 ? c : c2;
      out.poly(j === 3 ? [p(i + 1, 3), p(i, 3), p(i, 4)] : [p(i + 1, j), p(i, j), p(i, j + 1), p(i + 1, j + 1)], W(k));
    }
  for (let i = 0; i < n; i += 2) for (let j = 0; j < 4; j++) out.rod(p(i, j).map((v) => v * 1.01), p(i, j + 1).map((v) => v * 1.01), 0.018, T(tone(c, -0.35), { seg: 4 })); // prettier-ignore
  // the door: it lies on the gore that looks to +z, folded where that is folded
  const f = r * 0.94 * cos(PI / n),
    lean = (y) => { const k = P.findLastIndex((q, i) => i < 4 && q[1] * h <= y + 1e-6), [a, b] = [P[k], P[k + 1]]; return f * (a[0] + ((b[0] - a[0]) * (y / h - a[1])) / (b[1] - a[1])); }, // prettier-ignore
    door = (L, z, c) => {
      const fold = P[1][1] * h, half = (up) => L.flatMap((p, i) => { const q = L[(i + 1) % L.length], on = (v) => (up ? v[1] >= fold : v[1] <= fold), t = (fold - p[1]) / (q[1] - p[1]); return [...(on(p) ? [p] : []), ...(on(p) !== on(q) ? [[p[0] + (q[0] - p[0]) * t, fold]] : [])]; }); // prettier-ignore
      for (const H of [half(0), half(1)]) if (H.length > 2) out.poly(H.map(([x, y]) => [x, y, lean(y) + z]), { m: 'mark', c, s: null });
    };
  const arch = (k, y0) => [[-0.36, 0.03], [0.36, 0.03], [0.345, 0.45], [0.26, 0.68], [0.12, 0.81], [0, 0.84], [-0.12, 0.81], [-0.26, 0.68], [-0.345, 0.45]].map(([x, y]) => [x * r * 0.9 * k, y0 + y * h * 0.74 * k]); // prettier-ignore
  door(arch(1, 0), 0.012, tone(c, -0.35)), door(arch(0.88, 0.02), 0.02, o.lit ? '#ffc26a' : '#4a2a42');
  if (o.lit) door(arch(0.55, 0.03), 0.028, '#ffe2a0');
  out.poly([[-0.5 * r, 0.032, f + 0.05], [0.5 * r, 0.032, f + 0.05], [0.5 * r, 0.032, f + 0.6], [-0.5 * r, 0.032, f + 0.6]].reverse(), { m: 'ground', c: o.mat || '#3f7a72', s: null, two: 1 }); // prettier-ignore
  for (const a of [0.7, 2.4, 3.9, 5.5]) out.rod([cos(a) * r * 0.8, h * 0.62, sin(a) * r * 0.76], [cos(a) * r * 1.6, 0.02, sin(a) * r * 1.5], 0.007, T('#ffe9c0', { seg: 3 })); // prettier-ignore
  // solid, and only that: nothing of it is drawn, or it shows through the cloth
  const S = [[r * 0.96, 0], [r * 0.9, h * 0.4], [r * 0.5, h * 0.9]], k = 1 / Math.sqrt(cos(PI / 8)); // prettier-ignore
  out.skin([...S.flatMap(([q, y]) => Array.from({ length: 8 }, (_, i) => [sin((i * PI) / 4) * q * k, y, cos((i * PI) / 4) * q * k])), [0, h, 0]], Array.from({ length: 8 }, (_, i) => { const j = (i + 1) % 8; return [0, 8].flatMap((a) => [a + i, a + j, a + 8 + j, a + i, a + 8 + j, a + 8 + i]).concat(16 + i, 16 + j, 24); }).flat(), { s: 'cloth' }); // prettier-ignore
}
/** the fire: a ring of stones, three logs, and a grate with the pot that is never empty. The flame itself moves: life.js */
export function fire(out) {
  const q = dice(4);
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * 2 * PI, s = q.in(0.15, 0.2); // prettier-ignore
    rock(out, cos(a) * 0.62, sin(a) * 0.62, s * 1.9, s * 1.35, s * 1.6, { y: 0, s: null, n: 6, seed: i + 2, yaw: -a, c: ['#8f7f86', '#a8917f', '#7a6a78', '#b39c88'][i % 4] }); // prettier-ignore
  }
  out.hard({ t: 'cyl', c: out.P(0, 0.12, 0), r: 0.76, h: 0.12 }, { s: 'rock' });
  out.poly(disc(0, 0, 0.56, 12).map(([x, z]) => [x, 0.02, z]).reverse(), { m: 'ground', c: '#4a3038', s: null }); // prettier-ignore
  for (const [a, c] of [[0.3, '#5f3a34'], [1.5, '#6f4538'], [2.6, '#4f2f34']]) out.rod([cos(a) * 0.46, 0.08, sin(a) * 0.46], [-cos(a) * 0.3, 0.3, -sin(a) * 0.3], 0.06, W(c, { seg: 6 })); // prettier-ignore
  for (let i = 0; i < 9; i++) { const a = i * 2.4; out.ball([cos(a) * 0.05 * i * 0.9, 0.06, sin(a) * 0.05 * i * 0.9], 0.055, { m: 'glow', c: ['#ff7a2e', '#ffb03e', '#e8452c'][i % 3], s: null, seg: 5, rings: 3 }); } // prettier-ignore
  pool(out, 0, 0.03, 0, 2.7, 2.4, { a: 0.42, c: '#ff9a4a' });
  // The pot hangs from the post on the far side.
  out.rod([-0.8, 0, 0.45], [-0.76, 1.08, 0.42], 0.022, W('#3a3048', { seg: 5 }));
  out.rod([-0.79, 1.05, 0.44], [-0.3, 1.0, 0.14], 0.018, W('#3a3048', { seg: 5 }));
  out.rod([-0.77, 0.74, 0.43], [-0.55, 1.02, 0.295], 0.012, T('#3a3048', { seg: 4 }));
  out.rod([-0.36, 1.0, 0.18], [-0.36, 0.86, 0.18], 0.01, T('#3a3048', { seg: 4 }));
  out.lathe([-0.36, 0.56, 0.18], [[0.12, 0], [0.16, 0.08], [0.15, 0.2], [0.11, 0.26], [0.11, 0.28, '#5a6a9a'], [0, 0.31]], W('#4a63a8', { seg: 12 })); // prettier-ignore
  steam(out, -0.36, 0.92, 0.18, 0.24, 1.0);
}
const seat = (out, x, z, a, L, r = 0.23) => log(out, [x - cos(a) * L * 0.5, z + sin(a) * L * 0.5], [x + cos(a) * L * 0.5, z - sin(a) * L * 0.5], r, { y: 0, seat: 1 }); // prettier-ignore
/** what lies round the fire */
export function fireside(out) {
  const [x, , z] = AT.fire.at;
  seat(out, x - 2.1, z - 0.3, PI / 2 - 0.12, 1.7);
  seat(out, x + 0.3, z + 2.15, 0.1, 1.9);
  seat(out, x - 1.55, z + 1.6, -0.82, 1.2);
  // sticks for the marshmallows lean on a stump, and the bag is open
  out.lathe([x + 1.9, 0, z + 1.35], [[0.24, 0], [0.21, 0.08], [0.2, 0.4], [0.2, 0.42, '#e9bd85'], [0, 0.42, '#e9bd85']], { m: 'wall', c: '#8a5a42', s: 'log', seg: 9 }); // prettier-ignore
  out.lathe([x + 1.86, 0.42, z + 1.34], [[0.09, 0], [0.12, 0.05], [0.11, 0.18], [0.13, 0.24, '#e8447a'], [0.1, 0.22, '#fff8ee'], [0, 0.2, '#fff8ee']], W('#ff9ab8', { seg: 8 })); // prettier-ignore
  for (let i = 0; i < 5; i++) out.ball([x + 1.86 + cos(i * 2.4) * 0.06, 0.65 + (i % 2) * 0.03, z + 1.34 + sin(i * 2.4) * 0.06], 0.035, T('#fffaf0', { seg: 6, rings: 4 })); // prettier-ignore
  for (let i = 0; i < 4; i++) out.rod([x + 1.62 - i * 0.05, 0.0, z + 1.1 + i * 0.07], [x + 1.84 + i * 0.03, 1.15 + (i % 2) * 0.12, z + 1.3 + i * 0.03], 0.012, T('#a9764c', { seg: 4 })); // prettier-ignore
  out.in(x + 2.25, 0, z + 1.75, -2.2, (q) => { q.rod([0, 0, 0], [0, 0.72, 0], 0.03, W('#7a4c3a', { seg: 5 })); sign(q, 'marsh', 0, 0.82, 0.03, 0.62, { board: '#5f3a30', t: 0.025, edge: 0.012, roll: 0.05 }); }); // prettier-ignore
  // mugs on the logs, a guitar against one, a blanket over another
  for (const [a, b, c] of [[x - 2.12, z - 0.95, '#3f86c8'], [x + 0.95, z + 2.1, '#d9402f']]) out.lathe([a, 0.45, b], [[0.04, 0], [0.045, 0.09], [0.036, 0.09, '#5a3040'], [0, 0.075]], T(c, { seg: 8 })); // prettier-ignore
  out.poly([[x - 0.42, 0.462, z + 1.96], [x - 0.42, 0.462, z + 2.38], [x + 0.12, 0.462, z + 2.36], [x + 0.12, 0.462, z + 1.94]], T('#d9402f', { two: 1 })); // prettier-ignore
  out.poly([[x - 0.42, 0.462, z + 1.94], [x + 0.12, 0.462, z + 1.92], [x + 0.14, 0.08, z + 1.84], [x - 0.4, 0.1, z + 1.86]].reverse(), T('#d9402f', { two: 1 })); // prettier-ignore
  for (const v of [0.36, 0.24]) out.poly([[x - 0.42, v, z + 1.88], [x + 0.13, v, z + 1.86], [x + 0.13, v - 0.05, z + 1.85], [x - 0.42, v - 0.05, z + 1.87]].reverse(), T('#ffe2a0', { two: 1 })); // prettier-ignore
  out.in(x - 2.62, 0, z + 0.75, -1.2, (q) => {
    const body = [[-0.2, 0.05], [0.2, 0.05], [0.23, 0.22], [0.14, 0.36], [0.17, 0.52], [0.08, 0.6], [-0.08, 0.6], [-0.17, 0.52], [-0.14, 0.36], [-0.23, 0.22]]; // prettier-ignore
    q.prism(body, -0.05, 0.05, W('#e09a4a', { rim: '#a85f38' }));
    flat(q, disc(0, 0.38, 0.055, 10), 0.054, '#4a2a3a');
    q.box([0, 0.86, 0.02], [0.055, 0.56, 0.03], W('#6b3d34'));
    q.box([0, 1.16, 0.015], [0.09, 0.12, 0.03], W('#4a2a3a'));
    q.box([0, 0.16, 0.06], [0.14, 0.03, 0.02], T('#4a2a3a'));
  });
}
/** the locker for the food, so that the bears stay slim */
export function locker(out) {
  out.span([-0.62, 0.12, -0.72], [0.62, 1.12, 0], { m: 'wall', c: '#7a5a46', cap: '#a17c5c', s: 'metal' });
  for (const x of [-0.52, 0.52]) beam(out, [x - 0.06, 0, -0.66], [x + 0.06, 0.13, -0.06], '#3a3048');
  for (const s of [-1, 1]) {
    out.box([s * 0.305, 0.62, 0.012], [0.57, 0.88, 0.03], W(s < 0 ? '#8c684e' : '#86634b'));
    flat(out, rect(s * 0.305 - 0.24, 0.28, s * 0.305 + 0.24, 0.52), 0.03, '#75543f');
    out.box([s * 0.08, 0.7, 0.05], [0.04, 0.2, 0.05], { m: 'metal', c: '#d8c2a0', s: null });
  }
  // a bear has been here, looked at it from every side, and gone away again
  const paw = (q, x, y, k, a) => {
    const at = (u, v, a0, b0) => disc(0, 0, 1, 10).map(([p, s]) => { const X = u + p * a0, Y = v + s * b0; return [x + k * (X * cos(a) - Y * sin(a)), y + k * (X * sin(a) + Y * cos(a))]; }); // prettier-ignore
    for (const [u, v, a0, b0] of [[0, -0.08, 0.2, 0.15], [-0.23, 0.12, 0.062, 0.085], [-0.085, 0.2, 0.066, 0.095], [0.085, 0.2, 0.066, 0.095], [0.23, 0.12, 0.062, 0.085]]) flat(q, at(u, v, a0, b0), 0.008, '#d8a878', { m: 'mark' }); // prettier-ignore
  };
  for (const s of [-1, 1]) out.in(s * 0.62, 0, -0.36, (s * PI) / 2, (q) => paw(q, 0, 0.62, 1.25, s * 0.25));
  out.in(0, 0, -0.72, PI, (q) => (paw(q, -0.3, 0.5, 0.95, 0.3), paw(q, 0.25, 0.78, 0.95, 0.1)));
  beam(out, [-0.68, 1.12, -0.78], [0.68, 1.17, 0.05], '#5f4438');
  sign(out, 'food', 0, 0.92, 0.035, 0.84);
  // things that nearly made it: a cool box, a loaf, a jar with bear-proof wishful thinking
  out.box([-0.3, 1.3, -0.4], [0.5, 0.26, 0.34], W('#d9402f'));
  out.box([-0.3, 1.45, -0.4], [0.54, 0.06, 0.37], W('#fff1d6'));
  out.lathe([0.34, 1.17, -0.34], [[0.08, 0], [0.09, 0.1], [0.07, 0.15, '#fff1d6'], [0, 0.17]], W('#f2a93a', { seg: 9 }));
}
/** where every walk begins: a roof of shingles over a map one can stand before */
export function board(out) {
  for (const s of [-1, 1]) out.box([s * 1.12, 1.2, -0.12], [0.15, 2.4, 0.15], { m: 'wall', c: '#7a4c3a', s: 'log' }), rock(out, s * 1.14, -0.1, 0.46, 0.24, 0.44, { y: 0, s: null, seed: 5 + s }); // prettier-ignore
  out.box([0, 1.28, -0.14], [2.12, 1.3, 0.07], { m: 'wall', c: '#9a6a4c', s: 'log' });
  sign(out, 'map', -0.27, 1.27, -0.09, 1.42);
  sign(out, 'rules', 0.77, 1.28, -0.09, 0.5);
  behind(out, 'home', 0, 1.3, -0.176, 2.0, 1.18);
  beam(out, [-1.2, 0.58, -0.18], [1.2, 0.66, 0.02], '#7a4c3a');
  // the roof, in rows of shingles
  for (const s of [-1, 1])
    for (let i = 0; i < 3; i++) for (let j = 0; j < 8; j++) {
      const a = -1.5 + j * 0.375 + (i % 2) * 0.09, y = 2.82 - i * 0.2, z = -0.12 + s * (0.04 + i * 0.24); // prettier-ignore
      const P = [[a, y - 0.21, z + s * 0.26], [a + 0.36, y - 0.21, z + s * 0.26], [a + 0.36, y, z], [a, y, z]];
      out.poly(s > 0 ? P : P.reverse(), W(['#b0633f', '#a25839', '#bf744a', '#8f4c38'][(i * 3 + j * 5) % 4], { two: 1, back: '#5b3548' })); // prettier-ignore
    }
  beam(out, [-1.55, 2.78, -0.2], [1.55, 2.87, -0.04], '#6b3d34');
  sign(out, 'head', 0, 2.17, 0.36, 2.3, { board: '#5f3a30', t: 0.05, edge: 0.03 });
  for (const x of [-0.9, 0.9]) out.rod([x, 2.42, 0.37], [x, 2.6, 0.2], 0.012, T('#3a3048', { seg: 4 }));
  out.lathe([1.42, 0, 0.1], [[0.1, 0], [0.14, 0.4], [0.12, 0.42, '#5a3040'], [0, 0.36]], W('#8f7f86', { seg: 9 })); // walking sticks one may borrow
  for (let i = 0; i < 5; i++) out.rod([1.42 + cos(i * 1.3) * 0.05, 0.1, 0.1 + sin(i * 1.3) * 0.05], [1.42 + cos(i * 1.3) * 0.18, 1.15 + (i % 3) * 0.1, 0.1 + sin(i * 1.3) * 0.16], 0.016, T(['#c98a4c', '#a9764c', '#8a5a42'][i % 3], { seg: 5 })); // prettier-ignore
}
/** the stand: half logs, a striped awning, and in its lamplight tops, mugs and coils of rope */
export function shop(out) {
  const w = 1.7, h = 2.3, d = 1.8; // prettier-ignore
  out.in(0, 0, 0, 0, (q) => {
    inside(q, -w + 0.1, w - 0.1, h, d - 0.1, '#e0935a', { floor: '#a8604a' });
    for (const [y, what, k] of [[1.0, 'tbtjtb', 1], [1.42, 'jbvjbt', 0.95], [1.84, 'btobjb', 0.9]]) shelf(q, -w + 0.16, w - 0.16, y, -d + 0.14, 0.24, '#b5663a'), goods(q, -w + 0.24, w - 0.24, y, -d + 0.26, what, { k, seed: y * 9 }); // prettier-ignore
  });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++) out.rod([s * w, 0.14 + i * 0.29, 0.06], [s * w, 0.14 + i * 0.29, -d], 0.145, W(tone('#a86c48', i % 2 ? 0.06 : -0.06), { seg: 7 })); // prettier-ignore
    out.box([s * w, h / 2 + 0.05, 0.02], [0.2, h + 0.1, 0.2], W('#7a4c3a'));
  }
  for (let i = 0; i < 8; i++) out.rod([-w - 0.1, 0.14 + i * 0.29, -d], [w + 0.1, 0.14 + i * 0.29, -d], 0.145, W(tone('#a86c48', i % 2 ? -0.02 : 0.08), { seg: 7 })); // prettier-ignore
  out.hardBox([-w, h / 2, -d / 2], [0.26, h, d], { s: 'log' });
  out.hardBox([w, h / 2, -d / 2], [0.26, h, d], { s: 'log' });
  out.hardBox([0, h / 2, -d], [w * 2, h, 0.3], { s: 'log' });
  // on its back hangs the red canoe, on its sides a pair of paddles and a pair of snowshoes
  out.in(0, 1.28, -d - 0.146, PI, (q) => {
    // its open side looks at you: the red hull, a pale rim, ribs of wood and three seats
    const hull = (e, v) => { const L = 1.55 - e, x = (i) => L * sin(((i / 8) * 2 - 1) * PI * 0.5), y = (i) => (v - e) * cos(((i / 8) * 2 - 1) * PI * 0.5) ** 0.8; return [...Array.from({ length: 9 }, (_, i) => [x(i), -y(i)]), ...Array.from({ length: 7 }, (_, i) => [x(7 - i), y(7 - i)])]; }, // prettier-ignore
      [A, B, D, E] = [hull(0, 0.42), hull(0.1, 0.42), hull(0.135, 0.42), hull(0.4, 0.42)];
    A.forEach((p, i) => { const n = (i + 1) % 16; q.poly([[...A[n].map((v) => v * 0.84), 0.02], [...A[n], 0.17], [...p, 0.17], [...p.map((v) => v * 0.84), 0.02]].reverse(), W(p[1] > 0.02 ? '#ee6a48' : '#b8323f')); }); // prettier-ignore
    flat(q, A, 0.17, '#d9402f'), flat(q, B, 0.177, '#fff1d6'), flat(q, D, 0.184, '#a8653f'), flat(q, E, 0.191, '#c98448');
    for (const x of [-0.75, 0, 0.75]) q.box([x, 0, 0.19], [0.13, 0.66 - Math.abs(x) * 0.16, 0.03], W('#ffd56b'));
  });
  out.in(w + 0.146, 0, -d / 2, PI / 2, (q) => {
    for (const s of [-1, 1]) {
      const at = (u, v) => [s * (u * 0.86 + v * 0.5), 1.2 + v * 0.86 - u * 0.5], z = s > 0 ? 0.03 : 0.07; // prettier-ignore
      cutout(q, [[-0.022, -0.75], [0.022, -0.75], [0.022, 0.75], [-0.022, 0.75]].map(([u, v]) => at(u, v)), z - 0.015, z + 0.015, '#d99a5c'); // prettier-ignore
      cutout(q, [[-0.05, -0.4], [-0.1, -0.52], [-0.1, -0.82], [-0.05, -0.9], [0.05, -0.9], [0.1, -0.82], [0.1, -0.52], [0.05, -0.4]].map(([u, v]) => at(u, v)), z - 0.02, z + 0.022, s > 0 ? '#2f8f9a' : '#ffd56b'); // prettier-ignore
    }
  });
  out.in(-w - 0.146, 0, -d / 2, -PI / 2, (q) => {
    for (const s of [-1, 1]) {
      const at = (k) => Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * 2 * PI, y = sin(a); return [s * 0.3 + cos(a) * 0.2 * k * (1 + 0.18 * y), 1.25 + y * 0.52 * k + (y < -0.7 ? (y + 0.7) * 0.5 * k : 0)]; }), a = at(1), b = at(0.84); // prettier-ignore
      flat(q, b, 0.012, '#7a4c3a', { m: 'mark' });
      a.forEach((p, i) => { const j = (i + 1) % 14; q.poly([[...a[i], 0.04], [...a[j], 0.04], [...b[j], 0.04], [...b[i], 0.04]], W(i % 2 ? '#e3aa6c' : '#d99a5c')); }); // prettier-ignore
      for (const v of [-0.26, 0, 0.26]) flat(q, rect(s * 0.3 - 0.175, 1.25 + v - 0.02, s * 0.3 + 0.175, 1.25 + v + 0.02), 0.026, '#e9bd85');
      flat(q, rect(s * 0.3 - 0.1, 1.16, s * 0.3 + 0.1, 1.24), 0.033, '#d9402f');
    }
  });
  counter(out, -w + 0.12, w - 0.12, -0.5, -0.05, 0.96, '#8f5a40', '#e9bd85');
  for (let i = 0; i < 6; i++) flat(out, rect(-w + 0.2 + i * 0.52, 0.06, -w + 0.64 + i * 0.52, 0.86), -0.046, tone('#a86c48', i % 2 ? 0.1 : -0.04)); // prettier-ignore
  // the roof leans to the back, turf on it, and flowers in the turf
  out.poly([[-w - 0.3, h + 0.16, -d - 0.3], [w + 0.3, h + 0.16, -d - 0.3], [w + 0.3, h + 0.42, 0.2], [-w - 0.3, h + 0.42, 0.2]].reverse(), W('#8f9f4c', { two: 1, back: '#5b3548', s: 'roof' })); // prettier-ignore
  beam(out, [-w - 0.32, h + 0.2, 0.16], [w + 0.32, h + 0.44, 0.24], '#6b3d34');
  grass(out, 0, -0.9, w * 2, 1.7, 46, { y: h + 0.26, h: 0.24, c: '#8fa94a', c2: '#e6c14c' });
  for (let i = 0; i < 9; i++) {
    const a = -w - 0.05 + i * 0.3944, c = i % 2 ? '#fff1d6' : '#d9402f'; // prettier-ignore
    out.poly([[a, 1.98, 1.05], [a + 0.3944, 1.98, 1.05], [a + 0.3944, h + 0.2, 0.2], [a, h + 0.2, 0.2]], W(c, { two: 1, back: tone(c, -0.2) })); // prettier-ignore
    cloth(out, [[a, 1.98, 1.05], [a + 0.3944, 1.98, 1.05], [a + 0.3944, 1.8, 1.05], [a, 1.8, 1.05]], tone(c, -0.05), { amp: 0.03, ph: i * 0.5, n: [1, 2] }); // prettier-ignore
  }
  for (const s of [-1, 1]) out.rod([s * (w - 0.05), 0, 1.02], [s * (w - 0.05), 2.0, 1.02], 0.035, { m: 'wall', c: '#7a4c3a', s: 'log', seg: 6, d: 1 }); // prettier-ignore
  sign(out, 'stand', 0, h + 0.62, 0.3, 2.1, { board: '#5f3a30', t: 0.06, edge: 0.03 });
  // on the counter
  for (const [x, c] of [[-1.2, '#3f86c8'], [-1.02, '#fff1d6'], [-0.84, '#d9402f']]) out.lathe([x, 0.96, -0.24], [[0.045, 0], [0.05, 0.1], [0.04, 0.1, '#5a3040'], [0, 0.085]], T(c, { seg: 8 })); // prettier-ignore
  steam(out, -1.02, 1.08, -0.24, 0.16, 0.6);
  out.in(1.2, 0.96, -0.26, -0.3, (q) => { q.rod([0, 0, 0], [0, 0.18, 0], 0.014, T('#5f3a30')); sign(q, 'cocoa', 0, 0.42, 0, 0.4, { board: '#5f3a30', t: 0.02, edge: 0.01 }); }); // prettier-ignore
  pool(out, 0, 0.02, 0.55, 1.5, 0.75, { a: 0.4 });
}
/** a table with benches, supper still on it */
export function table(out) {
  for (let i = 0; i < 4; i++) out.box([0, 0.74, -0.33 + i * 0.22], [1.9, 0.05, 0.2], W(tone('#b97a50', i % 2 ? 0.08 : -0.04)));
  for (const s of [-1, 1]) {
    for (let i = 0; i < 2; i++) out.box([0, 0.44, s * (0.72 + i * 0.16)], [1.9, 0.05, 0.14], W(tone('#b97a50', i ? 0.05 : -0.06)));
    out.box([s * 0.7, 0.36, 0], [0.06, 0.08, 1.56], W('#7a4c3a'));
    for (const q of [-1, 1]) out.box([s * 0.7, 0.37, q * 0.42], [0.09, 0.86, 0.1], W('#8a5a42', { pitch: q * 0.5 }));
    out.hardBox([0, 0.23, s * 0.8], [1.9, 0.46, 0.32], { s: 'wood' });
  }
  out.hardBox([0, 0.38, 0], [1.9, 0.77, 0.9], { s: 'wood' });
  out.poly([[-0.6, 0.77, 0.44], [0.3, 0.77, 0.44], [0.3, 0.77, -0.44], [-0.6, 0.77, -0.44]], { m: 'mark', c: '#fff1d6', s: null }); // prettier-ignore
  for (let i = 0; i < 4; i++) out.poly([[-0.6 + i * 0.24, 0.772, 0.44], [-0.5 + i * 0.24, 0.772, 0.44], [-0.5 + i * 0.24, 0.772, -0.44], [-0.6 + i * 0.24, 0.772, -0.44]], { m: 'mark', c: '#d9402f', s: null }); // prettier-ignore
  for (const [x, z, c] of [[-0.35, 0.22, '#8fd0cc'], [0.05, -0.2, '#ffd56b'], [0.62, 0.1, '#8fd0cc']]) { out.lathe([x, 0.775, z], [[0.09, 0], [0.13, 0.025], [0, 0.015, tone(c, 0.3)]], T(c, { seg: 12 })); for (let i = 0; i < 3; i++) out.lathe([x, 0.79 + i * 0.022, z], [[0.075, 0], [0.08, 0.012], [0, 0.02]], T(i === 2 ? '#e8a04a' : '#d98a3c', { seg: 9 })); } // prettier-ignore
  out.lathe([0.68, 0.775, -0.24], [[0.07, 0], [0.09, 0.06], [0.05, 0.2], [0.055, 0.24]], W('#4a63a8', { seg: 10 }));
  out.box([-0.76, 0.86, -0.1], [0.12, 0.18, 0.08], T('#f2a93a'));
}
/** a hammock between two aspens: from, to are where its ropes are tied */
export function hammock(out, a, b, c = '#e8447a', c2 = '#ffd56b') {
  const L = hypot(b[0] - a[0], b[2] - a[2]),
    n = [-(b[2] - a[2]) / L, (b[0] - a[0]) / L],
    at = (t, s, d = 0) => [a[0] + (b[0] - a[0]) * t + n[0] * s, a[1] + (b[1] - a[1]) * t - 0.85 * 4 * t * (1 - t) * 0.82 + 0.16 * abs2(s) - d, a[2] + (b[2] - a[2]) * t + n[1] * s];
  for (let i = 0; i < 8; i++)
    for (const s of [-1, 0]) {
      const t0 = 0.16 + (i / 8) * 0.68, t1 = 0.16 + ((i + 1) / 8) * 0.68, k = (t) => 0.42 * Math.sqrt(max(0.06, sin(((t - 0.1) / 0.8) * PI))); // prettier-ignore
      out.poly([at(t0, s * k(t0)), at(t1, s * k(t1)), at(t1, (s + 1) * k(t1)), at(t0, (s + 1) * k(t0))], W(i % 2 ? c : c2, { two: 1, back: tone(i % 2 ? c : c2, -0.18) })); // prettier-ignore
    }
  for (const [t, e] of [[0.16, a], [0.84, b]]) for (const s of [-0.16, 0, 0.16]) out.rod(e, at(t, s), 0.008, T('#fff1d6', { seg: 3 }));
}
const abs2 = (v) => v * v * 4;
/** the small things between them */
export function around(out) {
  // wood for tonight, a stump and the axe in it
  for (let j = 0; j < 4; j++) for (let i = 0; i < 6 - j; i++) out.in(28.6 + i * 0.27 + j * 0.135, 0.13 + j * 0.23, 16.9, 0, (q) => { const c = ['#9a6a4c', '#86583f', '#ab7852'][(i + j * 2) % 3]; q.rod([0, 0, 0], [0, 0, -0.8], 0.13, W(c, { seg: 7, open: 1 })); for (const [z, a] of [[0, 0], [-0.8, 1]]) { const P = disc(0, 0, 0.13, 7).map(([x, y]) => [x, y, z]); q.poly(a ? P.reverse() : P, W(a ? '#d9a56c' : '#e9bd85')); } flat(q, disc(0.01, 0.01, 0.06, 6), 0.004, '#c98f58'); }); // prettier-ignore
  out.hardBox([29.28, 0.24, 16.5], [1.62, 0.48, 0.82], { s: 'log' });
  out.hardBox([29.28, 0.7, 16.5], [0.9, 0.48, 0.82], { s: 'log' });
  out.lathe([31.6, 0, 16.6], [[0.3, 0], [0.26, 0.1], [0.25, 0.46], [0.24, 0.48, '#e9bd85'], [0, 0.48, '#e9bd85']], { m: 'wall', c: '#8a5a42', s: 'log', seg: 10 }); // prettier-ignore
  out.rod([31.62, 0.52, 16.6], [31.98, 1.02, 16.72], 0.02, W('#c98a4c', { seg: 5 }));
  out.box([31.63, 0.55, 16.6], [0.2, 0.09, 0.03], { m: 'metal', c: '#b9b6cc', s: null, roll: 0.9 });
  // lights from tree to tree: they were on all night
  bulbs(out, [27.6, 3.3, 14.6], [34.3, 3.0, 15.5], 0.7, 11, ['#fff0bf', '#ffd27a']);
  bulbs(out, [38.2, 3.0, 15.4], [43.6, 3.2, 12.4], 0.6, 9, ['#fff0bf', '#ffd27a']);
  flags(out, [28.1, 3.3, 1.75], [24.7, 3.2, 5.85], 0.5, 9); // the only flags on the mountain
}
export { HUE };
