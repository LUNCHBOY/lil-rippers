// Two places one finds only by climbing. The roof of the green house, where somebody grows marigolds, tomatoes and beans; and behind the coral
// wall of the lane the yard of a potter, with a kiln in it.
import { HUE, beam, flat, rect, disc, cloth, holdOn, steam, tone, floorOn } from '../kit/draw.js';
import { bush, pot, chair, stool, table, bunch } from '../kit/things.js';
import { huacal } from './paint.js';
import { C } from './look.js';
import { G, KILN } from './plan.js';
import { crest } from './houses.js';
const { PI, sin, cos } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  CLAY = '#c4673f',
  GOLD = '#ff9f2e';
/** a fence of canes with beans on it, x from 0 to l, h high. Solid */
function trellis(out, l, h, seed) {
  const n = Math.round(l / 0.56);
  for (let i = 0; i <= n; i++) out.rod([(i / n) * l, 0, 0], [(i / n) * l, h + (i % 3) * 0.06, 0], 0.016, { m: 'thin', c: '#c9a063', s: null, seg: 4 }); // prettier-ignore
  for (const y of [0.5, 1.15, h - 0.1]) out.rod([0, y, 0.015], [l, y, 0.015], 0.014, { m: 'thin', c: '#b98d50', s: null, seg: 4 }); // prettier-ignore
  for (let i = 0; i < n; i++) for (const [j, y] of [[0, 0.42], [1, 1.2]]) if ((i * 5 + j * 3 + seed) % 5) bush(out, ((i + 0.5) / n) * l, y + ((i * 7) % 5) * 0.06, 0.02, 0.35 - j * 0.03, { c: (i + j) % 2 ? C.leaf : C.leaf2, tufts: 6, dabs: 5, seg: 6, rings: 4, ...((i + j) % 3 === 0 && { bloom: j % 2 ? '#ffffff' : HUE.pink, n: 5 }) }); // prettier-ignore
  out.hardBox([l / 2, h / 2, 0], [l, h, 0.12], { s: 'plant' });
}
/** a bed of boards full of earth */
function bed(out, x, z, w, d) {
  out.box([x, 0.17, z], [w, 0.34, d], { m: 'wall', c: '#b9703f', cap: '#5a3040', s: 'wood' });
  for (const s of [-1, 1]) beam(out, [x - w / 2 - 0.02, 0.3, z + s * (d / 2) - 0.03], [x + w / 2 + 0.02, 0.37, z + s * (d / 2) + 0.03], '#cf8a52'); // prettier-ignore
}
/** on the green house. In its own measures: x along the front, z 0 the front, back to -5. 7 m up */
export function rooftop(out, [w, h, d]) {
  out.in(0, h, 0, 0, (o) => {
    // along the front, so that one sees them from the square: marigolds, right to the edge and over it
    bed(o, -0.35, -0.4, 5.6, 0.42);
    for (let i = 0; i < 9; i++) bush(o, -2.9 + i * 0.64, 0.56 + (i % 2) * 0.05, -0.36, 0.33, { c: i % 2 ? C.leaf : C.leaf2, bloom: i % 4 === 2 ? '#ffd23e' : GOLD, n: 12, k: 0.066, tufts: 5, dabs: 5, seg: 6, rings: 4 }); // prettier-ignore
    for (const [x, k] of [[-2.3, 0.26], [-0.6, 0.22], [0.9, 0.28]]) bush(o, x, 0.62 - k, 0.1, k, { c: C.leaf2, bloom: GOLD, n: 8, k: 0.058, tufts: 5, dabs: 5, seg: 6, rings: 4 }); // prettier-ignore
    // two sides are closed by beans. The third is the one where one comes up
    o.in(-w / 2 - 1.35, 0, -d + 0.12, 0, (q) => trellis(q, w + 1.3, 1.95, 1));
    o.in(w / 2 - 0.12, 0, -0.35, PI / 2, (q) => trellis(q, d - 0.45, 1.95, 3));
    // tomatoes on their sticks
    bed(o, 1.55, -3.55, 2.4, 0.75);
    for (let i = 0; i < 4; i++) {
      const x = 0.65 + i * 0.6;
      o.rod([x, 0.3, -3.55], [x, 1.35, -3.55], 0.014, { m: 'thin', c: '#c9a063', s: null, seg: 4 });
      bush(o, x, 0.75, -3.55, 0.25, { c: C.leaf, bloom: '#e8402c', n: 7, k: 0.052, tufts: 6, dabs: 5, seg: 6, rings: 4 }); // prettier-ignore
      bush(o, x, 1.1, -3.55, 0.17, { c: C.leaf2, bloom: '#ff7a4a', n: 5, k: 0.042 });
    }
    // an old bath tub: what else would one do with it
    o.lathe([-1.95, 0.12, -3.5], [[0.34, 0], [0.5, 0.12], [0.56, 0.46], [0.62, 0.48], [0.62, 0.53], [0.52, 0.53, '#5a3040'], [0, 0.5]], W('#f4f1ee', { seg: 16 })); // prettier-ignore
    for (const [x, z] of [[-0.3, 0.28], [0.3, 0.28], [-0.3, -0.28], [0.3, -0.28]]) o.box([-1.95 + x, 0.07, -3.5 + z], [0.09, 0.14, 0.09], W('#e2b04a')); // prettier-ignore
    o.hard({ t: 'cyl', c: o.P(-1.95, 0.32, -3.5), r: 0.58, h: 0.32 }, { s: 'metal' });
    for (let i = 0; i < 6; i++) bunch(o, -1.95 + cos(i * 1.05) * 0.3, 0.5, -3.5 + sin(i * 1.05) * 0.3, i % 2 ? GOLD : '#ffd23e', { kind: 'big', n: 4, r: 0.13, h: 0.1, up: 0.3 + (i % 3) * 0.05, pot: 0, k: 1 }); // prettier-ignore
    // where one sits in the evening
    chair(o, 2.55, -1.75, -PI / 2, { c: '#e2a03e' });
    table(o, 1.85, -1.3, { r: 0.26, h: 0.5, c: '#3f6fc0' });
    o.lathe(
      [1.85, 0.5, -1.3],
      [
        [0.04, 0],
        [0.055, 0.1],
        [0, 0.1],
      ],
      W(HUE.cream, { seg: 9 }),
    );
    // a watering can
    o.lathe(
      [0.25, 0, -2.75],
      [
        [0.13, 0],
        [0.13, 0.24],
        [0.09, 0.27],
        [0, 0.27],
      ],
      W('#59bdbb', { seg: 12 }),
    );
    o.rod([0.36, 0.06, -2.75], [0.62, 0.3, -2.75], 0.02, W('#59bdbb', { seg: 6 }));
    o.ball([0.63, 0.31, -2.75], 0.045, W('#4aa8a6', { seg: 8, rings: 5 }));
    o.tube([[0.13, 0.22, -2.75], [0.02, 0.34, -2.75], [0.16, 0.42, -2.75], [0.3, 0.26, -2.75]], 0.012, W('#4aa8a6', { seg: 6 })); // prettier-ignore
    // paper flags from the fence to a pole at the front
    o.rod([-3.2, 0, -0.75], [-3.2, 2.35, -0.75], 0.03, W('#8a4f3e', { seg: 6 }));
    flags(o, [-3.2, 2.3, -0.75], [w / 2 - 0.15, 1.98, -d + 0.4], 11, 0.3);
  });
}
/** paper flags with scalloped ends on a string */
export function flags(out, a, b, n, sag, k = 1) {
  const K = [HUE.pink, GOLD, '#59bdbb', '#8f6fe0', '#ffd23e', '#f2552c'],
    L = Math.hypot(b[0] - a[0], b[2] - a[2]),
    at = (t, u = 0, v = 0) => [a[0] + (b[0] - a[0]) * (t + u / L), a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t) - v, a[2] + (b[2] - a[2]) * (t + u / L)]; // prettier-ignore
  for (let i = 0; i < 8; i++) out.rod(at(i / 8), at((i + 1) / 8), 0.006, { m: 'thin', c: '#f4ead8', s: null, seg: 3, open: 1 }); // prettier-ignore
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, e = 0.15 * k; // prettier-ignore
    cloth(out, [at(t, -e), at(t, e), at(t, e, 0.26 * k), at(t, -e, 0.26 * k)], K[i % K.length], { n: [2, 2], amp: 0.05, ph: i * 1.1 }); // prettier-ignore
  }
}
/** the corner between the roof of the juice shop and the green house, and what stands there: a gas tank on its block, just high enough */
export function step(out) {
  const y = G.jugos.size[1],
    [a, b, c, e] = [[-11.2, -4.88], [-15.2, -4.88], [-15.2, -6.98], [-11.2, -4.9]]; // prettier-ignore
  out.poly([a, e, c, b].map(([x, z]) => [x, y, z]), { m: 'ground', c: '#c98a72', s: null }); // prettier-ignore
  out.skin([a, c, b].flatMap(([x, z]) => [[x, y, z], [x, y - 0.5, z]]), [0, 2, 4, 0, 4, 2, 1, 3, 5, 1, 5, 3], { m: 'ground', s: 'roof', d: 1 }); // prettier-ignore
  out.in(-15.2, y, -4.88, -PI / 2, (o) => {
    o.box([1.085, 0.22, 0.08], [2.1, 0.45, 0.16], { m: 'wall', c: '#f6dcc0', s: 'house', d: 1 });
    o.box([1.085, 0.475, 0.08], [2.1, 0.07, 0.26], W(C.stone));
    o.in(0, 0, 0.12, 0, (q) => crest(q, 0.06, 2.1, 0.5));
  });
  // along the wall of the green house: its foot is A, t metres back, u metres out
  const L = -Math.atan2(2.41, 4.67);
  out.in(-11.2, y, -4.9, L, (o) => {
    // x runs back to front here: -t
    // so high that even a short hop is enough
    o.box([-2.95, 0.575, 0.52], [1.5, 1.15, 1.0], { m: 'wall', c: '#d98a6a', cap: '#e8a88a', s: 'stone' });
    for (let j = 1; j < 5; j++) beam(o, [-3.7, j * 0.23 - 0.012, 1.02], [-2.2, j * 0.23 + 0.012, 1.026], '#b56f58', { skip: 'zyY' }); // prettier-ignore
    for (const [x, c] of [[-3.38, HUE.red]]) bush(o, x, 0.12 + pot(o, x, 0.24, { r: 0.13, h: 0.24, y: 1.15, c: '#3f6fc0', s: null }), 0.24, 0.2, { bloom: c }); // prettier-ignore
    // the house leans over here: the wall as something solid
    o.hardBox([-2.6, 0, -0.32], [5.2, 7, 0.6], { s: 'house' });
    // the edge up there, and a rope of beans that hangs down over it: here somebody goes up and down every day
    o.in(0, 0, 0.02, 0, (q) => holdOn(q, -4.3, -1.2, 3.5, 0));
    for (const [x, l] of [[-1.7, 1.1], [-1.95, 0.7], [-4.2, 1.3]]) for (let v = 0; v < l; v += 0.24) bush(o, x + sin(v * 5) * 0.06, 3.5 - v, 0.06, 0.17, { c: v % 0.48 < 0.2 ? C.leaf : C.leaf2, ...(v > 0.2 && { bloom: HUE.pink, n: 3 }) }); // prettier-ignore
  });
}
// ---------- the potter
/** the yard behind the coral wall. In the measures of the whole place */
export function yard(out) {
  const { x0, x1, z0, z1 } = KILN.yard,
    X = (x0 + x1) / 2,
    w = x1 - x0,
    ADOBE = '#e0a878';
  floorOn(out, rect(x0, z0, x1, z1 + 0.1), '#d9a382', 0.008);
  for (const [x, z, a, b] of [[-0.4, -27.0, 1.5, 0.8], [2.6, -26.6, 0.9, 0.5], [-3.4, -26.1, 0.7, 0.4]]) floorOn(out, disc(x, z, a, 14, b), '#cf9474', 0.016); // prettier-ignore
  // walls on three sides
  const wall = (x, z, yaw, l, c) => out.in(x, 0, z, yaw, (o) => {
    o.poly([[-l / 2, 0, 0], [l / 2, 0, 0], [l / 2, 3, 0], [-l / 2, 3, 0]], W(c));
    beam(o, [-l / 2, 0, 0], [l / 2, 0.4, 0.03], tone(c, -0.2), { skip: 'zy' });
    o.box([0, 3.03, -0.1], [l + 0.1, 0.09, 0.32], W(C.stone));
    o.hardBox([0, 1.5, -0.15], [l + 0.2, 3, 0.3], { s: 'house' });
    crest(o, -l / 2, l / 2, 3.07, 1.2);
  }); // prettier-ignore
  wall(X, z0, 0, w, ADOBE);
  wall(x0, (z0 + z1) / 2, PI / 2, z1 - z0, C.mustard);
  wall(x1, (z0 + z1) / 2, -PI / 2, z1 - z0, C.aqua);
  // on the coral wall one can be between the houses only: to both sides of the yard the fence goes on
  for (const [a, b] of [[-7, x0], [x1, 7]]) out.in(0, 0, -25.2, 0, (o) => crest(o, a, b, 3.4, 1.1)); // prettier-ignore
  for (const x of [x0 + 0.04, x1 + 0.04]) out.in(x, 0, z1, -PI / 2, (o) => crest(o, 0, 0.32, 3.4, 1.1));
  // the inside of the coral wall, and its door from behind
  out.in(X, 0, z1, PI, (o) => {
    o.poly(
      [
        [-w / 2, 0, 0],
        [w / 2, 0, 0],
        [w / 2, 3.4, 0],
        [-w / 2, 3.4, 0],
      ],
      W(tone(C.coral, 0.1)),
    );
    beam(o, [-w / 2, 0, 0], [w / 2, 0.37, 0.03], tone(C.coral, -0.2), { skip: 'zy' });
    flat(o, rect(-3.4, 0, -2.3, 2.4), 0.012, '#2f5f52');
    for (const x of [-3.13, -2.85, -2.57]) flat(o, rect(x - 0.012, 0.05, x + 0.012, 2.35), 0.016, '#264d43');
    o.ball([-2.45, 1.1, 0.05], 0.045, W('#e2b04a', { seg: 8, rings: 6 }));
    // crates and a barrel: the way back over the wall
    huacal(o, -0.75, 0.62, 1.25, 0.62, 1.2, { c: '#c98a4c', mark: 'lime' });
    huacal(o, 0.62, 0.62, 1.25, 1.24, 1.2, { c: '#b9703f', brace: 1 });
    holdOn(o, -0.2, 1.5, 3.4, 0.02);
  });
  kiln(out);
  // the wheel, driven with the foot: a heavy disc below, a small one above, wet clay on it
  out.in(1.55, 0, -28.35, 0.5, (o) => {
    o.lathe(
      [0, 0.1, 0],
      [
        [0.1, 0],
        [0.44, 0],
        [0.44, 0.09],
        [0, 0.09],
      ],
      W('#9a7f8f', { seg: 18 }),
    );
    o.rod([0, 0, 0], [0, 0.72, 0], 0.035, W(C.iron, { seg: 7 }));
    for (const [x, z] of [[-0.5, -0.34], [0.5, -0.34], [-0.5, 0.34], [0.5, 0.34]]) o.box([x, 0.32, z], [0.08, 0.64, 0.08], W('#8a4f3e')); // prettier-ignore
    for (const z of [-0.34, 0.34]) o.box([0, 0.62, z], [1.1, 0.08, 0.1], W('#a8663e'));
    for (const x of [-0.5, 0.5]) o.box([x, 0.61, 0], [0.09, 0.08, 0.6], W('#a8663e'));
    o.lathe(
      [0, 0.72, 0],
      [
        [0.2, 0],
        [0.2, 0.03],
        [0, 0.03],
      ],
      W('#c9b0a8', { seg: 16 }),
    );
    vase(o, 0, 0.75, 0, 0.115, '#a85a3e', 0);
    o.hardBox([0, 0.4, 0], [1.1, 0.8, 0.8], { s: 'wood' });
    stool(o, 0, 0.85, '#8a4f3e', 0.42);
  });
  // two long boards on the wall, all of them his: raw clay below, painted and burnt above
  out.in(1.6, 0, z0, 0, (o) => {
    for (const y of [1.15, 1.85]) {
      o.box([0, y - 0.03, 0.17], [4.6, 0.05, 0.32], W('#a8663e'));
      for (const x of [-2.1, -0.7, 0.7, 2.1]) o.box([x, y - 0.12, 0.1], [0.06, 0.16, 0.18], W('#8a4f3e'));
    }
    for (let i = 0; i < 9; i++) vase(o, -2.02 + i * 0.505, 1.15, 0.18, 0.1 + (i % 3) * 0.018, i % 2 ? '#c98a72' : '#b9745a', i % 4); // prettier-ignore
    const K = ['#3f6fc0', '#2f8583', '#e2a03e', '#fff4e2', '#a83a52'];
    for (let i = 0; i < 9; i++) vase(o, -2.02 + i * 0.505, 1.85, 0.18, 0.105 + ((i + 1) % 3) * 0.02, K[i % 5], (i * 3) % 4, K[(i + 3) % 5]); // prettier-ignore
  });
  // plates that dry on a board, sacks of clay, a big jar with an orange tree
  out.in(3.75, 0, -27.55, -PI / 2, (o) => {
    for (const x of [-0.62, 0.62]) for (const s of [-1, 1]) o.box([x, 0.3, s * 0.18], [0.07, 0.6, 0.07], W('#8a4f3e'));
    o.box([0, 0.63, 0], [1.7, 0.06, 0.56], W('#c98a4c'));
    for (let i = 0; i < 6; i++) o.lathe([-0.62 + (i % 3) * 0.62 - (i > 2 ? 0.2 : 0), 0.66, i > 2 ? -0.13 : 0.14], [[0.07, 0], [0.13, 0.035], [0.1, 0.03], [0, 0.015]], W(i % 2 ? '#c98a72' : '#b9745a', { seg: 12 })); // prettier-ignore
    o.hardBox([0, 0.33, 0], [1.7, 0.66, 0.56], { s: 'wood' });
  });
  for (const [x, z, k] of [[-0.35, -29.15, 1], [-0.95, -29.2, 0.9], [-0.62, -28.75, 0.85]]) out.ball([x, 0.2 * k, z], 0.3 * k, W(k === 1 ? '#e6d3b4' : '#d9c09a', { seg: 9, rings: 6 })); // prettier-ignore
  out.hardBox([-0.65, 0.22, -29.0], [1.1, 0.44, 0.75], { s: 'cloth' });
  const top = pot(out, -3.95, -25.98, { r: 0.36, h: 0.62, c: '#3f6fc0' });
  out.rod([-3.95, top, -25.98], [-3.9, top + 0.75, -26.0], 0.035, W('#7a5a4a', { seg: 6 }));
  bush(out, -3.9, top + 1.05, -26.0, 0.5, {
    m: 'thin',
    c: '#5f8f48',
    bloom: '#ff9a2e',
    n: 9,
    k: 0.07,
    tufts: 9,
    dabs: 8,
  });
  // two trees behind the walls whose crowns one has seen from the square
  for (const [x, z] of [[-5.05, -26.2], [5.45, -27.0]]) out.rod([x, 0, z], [x + 0.1, 5.2, z], 0.16, W('#7a5a6a', { seg: 7 })); // prettier-ignore
}
/** a pot of clay. k: which shape, c2: a painted band */
export function vase(out, x, y, z, r, c, k, c2) {
  const R = [
    [[0.55, 0], [1, 0.8], [0.95, 1.4], [0.5, 1.9], [0.62, 2.2], [0.5, 2.2], [0, 1.9]],
    [[0.6, 0], [0.9, 0.5], [1, 1.1], [0.9, 1.15], [0, 0.5]],
    [[0.5, 0], [0.8, 1.2], [0.75, 1.9], [0.4, 2.4], [0.4, 2.8], [0.5, 2.95], [0, 2.7]],
    [[0.7, 0], [1.1, 0.6], [1, 1.2], [0.6, 1.5], [0.68, 1.65], [0, 1.4]],
  ][k]; // prettier-ignore
  out.lathe([x, y, z], R.map(([a, b]) => [a * r, b * r]), W(c, { seg: 10 })); // prettier-ignore
  if (c2) out.lathe([x, y, z], [[R[1][0] * r + 0.004, R[1][1] * r - 0.02], [R[1][0] * r + 0.004, R[1][1] * r + 0.02]], W(c2, { seg: 10 })); // prettier-ignore
}
/** a round oven of bricks with its chimney. Its mouth looks to +x and a little to the wall one comes over */
function kiln(out) {
  const { x, z, yaw } = KILN,
    B = '#c96a48',
    B2 = '#b85a3e';
  out.in(x, 0, z, yaw, (o) => {
    // the dome, course by course
    const ring = [];
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * 1.42;
      ring.push([1.12 * cos(a), 0.55 + 1.15 * sin(a), i % 2 ? B : B2], [1.12 * cos(a + 0.03), 0.55 + 1.15 * sin(a + 0.03), i % 2 ? B2 : B]); // prettier-ignore
    }
    o.lathe([0, 0, 0], [[1.24, 0], [1.24, 0.5], [1.12, 0.55, '#e0a07a'], ...ring], W('#d9b8a0', { seg: 22 }));
    // the chimney
    o.lathe([0, 1.6, -0.15], [[0.3, 0], [0.24, 0.35], [0.22, 2.35], [0.31, 2.37], [0.31, 2.5], [0.17, 2.5, '#4a2f3a'], [0, 2.4]], W(B2, { seg: 12 })); // prettier-ignore
    for (const y of [2.3, 3.0, 3.6])
      o.lathe(
        [0, y, -0.15],
        [
          [0.245, 0],
          [0.245, 0.05],
        ],
        W('#e0a07a', { seg: 12 }),
      );
    steam(o, 0, 4.2, -0.15, 0.3, 1.8);
    // its mouth: an arch of stone with the fire behind it
    o.in(0, 0, 1.0, 0, (q) => {
      q.box([0, 0.28, 0.16], [1.1, 0.56, 0.5], { m: 'wall', c: '#d9b8a0', s: null });
      for (const s of [-1, 1]) q.box([s * 0.46, 0.86, 0.12], [0.18, 0.6, 0.39], W('#e0a07a'));
      for (let i = 0; i < 7; i++) { const a = (i / 6) * PI; q.box([cos(a) * 0.46, 1.14 + sin(a) * 0.36, 0.12], [0.19, 0.19, 0.42], W(i % 2 ? '#e0a07a' : '#cf8a66', { roll: a })); } // prettier-ignore
      const g = [[-0.37, 0.56], [0.37, 0.56], [0.37, 1.14], ...[1, 2, 3, 4, 5].map((i) => [cos((i * PI) / 6) * 0.37, 1.14 + sin((i * PI) / 6) * 0.28]), [-0.37, 1.14]]; // prettier-ignore
      flat(q, g, 0.09, '#ff9a4a', { m: 'glow' });
      flat(
        q,
        [
          [-0.3, 0.57],
          [0.3, 0.57],
          [0.22, 0.86],
          [0, 0.98],
          [-0.22, 0.86],
        ],
        0.1,
        '#ffd27a',
        { m: 'glow' },
      );
      // what is in there right now
      for (const [px, k, r] of [[-0.17, 0, 0.075], [0.03, 2, 0.06], [0.2, 1, 0.08]]) q.lathe([px, 0.57, 0.17], [[r * 0.6, 0], [r, r * 0.9], [r * 0.7, r * (1.6 + k * 0.4)], [0, r * (1.6 + k * 0.4)]], { m: 'glow', c: k ? '#ff7a3e' : '#ffe9b0', s: null, seg: 9 }); // prettier-ignore
    });
    // round like the bricks: nobody can stand on it
    const n = 14, R = [[1.24, 0], [1.2, 0.52], [1.07, 0.9], [0.86, 1.3], [0.56, 1.57], [0.12, 1.72]]; // prettier-ignore
    const at = R.flatMap(([r, y]) => Array.from({ length: n }, (_, i) => [sin((i / n) * 2 * PI) * r, y, cos((i / n) * 2 * PI) * r])); // prettier-ignore
    const tri = [];
    for (let k = 0; k < R.length - 1; k++)
      for (let i = 0; i < n; i++) {
        const [a, b] = [k * n + i, k * n + ((i + 1) % n)];
        tri.push(a, b, b + n, a, b + n, a + n);
      }
    o.skin(at, tri, { s: 'stone' });
    o.hard({ t: 'cyl', c: o.P(0, 2.9, -0.15), r: 0.3, h: 1.2 }, { s: 'stone' });
    o.hardBox([0, 0.3, 1.2], [1.1, 0.6, 0.5], { s: 'stone' });
  });
  // wood for it
  for (let i = 0; i < 12; i++) out.rod([x - 1.55 + ((i / 4) | 0) * 0.02, 0.1 + ((i / 4) | 0) * 0.18, z + 1.35 + (i % 4) * 0.19 + (((i / 4) | 0) % 2) * 0.09], [x - 0.75, 0.1 + ((i / 4) | 0) * 0.18, z + 1.35 + (i % 4) * 0.19 + (((i / 4) | 0) % 2) * 0.09], 0.088, W(i % 2 ? '#9a5f42' : '#a8704a', { seg: 7 })); // prettier-ignore
  out.hardBox([x - 1.15, 0.28, z + 1.65], [0.85, 0.56, 0.85], { s: 'wood' });
}
