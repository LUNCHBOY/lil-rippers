// What makes this a beach of surfers: the shed where boards are made, the racks, boards that wait in the sand, the lesson on dry land.
import { HUE, tone, dice, flat, rect, disc, floorOn, lit, inside, shelf, goods } from '../kit/draw.js';
import { C } from './look.js';
import { sandAt } from './ground.js';
import { board, boardUp, trestles } from './beach.js';
import { lamp } from './hut.js';
const { PI, sin, cos } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  FOAM = '#fff8ea',
  SETS = [[C.butter, C.teal, C.white], [C.white, HUE.red, HUE.red], [C.mint, C.white, C.teal], ['#ffb9a0', HUE.pink, C.white], [C.blue, C.navy, C.white], [HUE.coral, C.butter, C.white]]; // prettier-ignore
/** where the board lies that Ada is shaping, in the coordinates of the shed */
export const BENCH = { x: -0.52, z: -1.5, h: 0.8 };
/** the inside of the shed, in lamplight. Front +z, the door from x0 to x1 */
export function workshop(out, x0, x1, h) {
  out.in(0, 0, -0.19, 0, (q) => {
    const d = 2.9,
      z = -d + 0.03;
    inside(q, x0, x1, h, d, '#d08a5c', { floor: '#a9786a' });
    for (let i = 1; i < 9; i++) flat(q, rect(x0 + (i * (x1 - x0)) / 9 - 0.012, 0, x0 + (i * (x1 - x0)) / 9 + 0.012, h), z, '#b06f4a', { m: 'glow' }); // prettier-ignore
    // white dust and curls of foam, most of it under the bench, footprints of clean floor in it
    const r = dice(83);
    for (const [x, w, a, b] of [[-0.45, -1.35, 0.62, 1.0], [0.35, -0.8, 0.3, 0.2], [-0.2, -2.4, 0.5, 0.22]]) floorOn(q, disc(x, w, a, 13, b), '#d9b9a4', 0.008), floorOn(q, disc(x - 0.06, w + 0.1, a * 0.72, 11, b * 0.66), '#f3e2d0', 0.012); // prettier-ignore
    for (let i = 0; i < 26; i++) q.in(-0.45 + r.in(-0.7, 0.75), 0.018, -1.3 + r.in(-1.1, 1.0), r() * 6, (o) => o.poly([[-0.05, 0, 0.02], [0.05, 0.012, 0.02], [0.03, 0.04, -0.02], [-0.04, 0.02, -0.02]], { m: 'glow', c: r() < 0.7 ? FOAM : '#f0d9c4', s: null, two: 1 })); // prettier-ignore
    // two shelves: tins of colour, resin, wax in small round cakes
    shelf(q, x0 + 0.06, x1 - 0.06, 1.98, z, 0.26), goods(q, x0 + 0.1, 0.3, 1.98, z + 0.12, 'jjvojjb', { seed: 4 });
    for (let i = 0; i < 9; i++) lit.box(q, [0.46 + (i % 5) * 0.18, 2.01 + ((i / 5) | 0) * 0.055, z + 0.14], [0.15, 0.05, 0.1], ['#ffd9e2', '#fff3c9', '#cdeee6'][i % 3]); // prettier-ignore
    // templates: half boards of thin wood, one inside the other, each on its nail
    [[1.62, '#b5713f'], [1.4, '#e2b483'], [1.16, '#c98a52']].forEach(([l, c], i) => lit.flat(q, [...Array.from({ length: 11 }, (_, j) => { const t = j / 10; return [0.12 + 0.5 * i * 0.42 + 0.235 * (1 - Math.abs(2 * t - 1) ** 2.4) ** 0.6, 0.3 + l * t]; }), [0.12 + 0.5 * i * 0.42, 0.3 + l], [0.12 + 0.5 * i * 0.42, 0.3]], z + 0.02 + i * 0.012, c)); // prettier-ignore
    // tools on their nails
    for (const [x, l, c] of [[0.86, 0.42, HUE.butter], [1.02, 0.34, HUE.red], [1.18, 0.46, C.teal]]) lit.box(q, [x, 1.36, z + 0.03], [0.045, l, 0.02], '#8a5544'), lit.box(q, [x, 1.36 + l * 0.72, z + 0.03], [0.1, 0.09, 0.03], c); // prettier-ignore
    // a drawing of the next one, pinned up
    lit.flat(q, rect(-1.2, 1.02, -0.34, 1.6), z + 0.02, '#fbeed6'), lit.flat(q, disc(-0.77, 1.31, 0.36, 18, 0.1), z + 0.026, C.blue2), lit.flat(q, rect(-1.13, 1.3, -0.41, 1.32), z + 0.03, HUE.red); // prettier-ignore
    // finished ones along the left wall, on their tails, the dew of the varnish still on them
    for (let i = 0; i < 3; i++) q.in(x0 + 0.1, 0.03, -2.35 + i * 0.52, PI / 2, (o) => glowUp(o, 1.75 + (i % 2) * 0.16, SETS[[1, 0, 3][i]])); // prettier-ignore
    // the right wall: leashes in loops, fins on a strip of wood
    for (let i = 0; i < 4; i++) q.in(x1 - 0.03, 1.62, -0.5 - i * 0.42, -PI / 2, (o) => { const c = [HUE.red, C.teal, HUE.butter, HUE.pink][i]; for (let k = 0; k < 3; k++) for (let j = 0; j < 12; j++) { const p = (a, e) => [sin(a) * (0.1 + e) * (1 + k * 0.1), -0.17 - k * 0.012 + cos(a) * (0.15 + e)], [a, b] = [(j / 12) * 2 * PI, ((j + 1) / 12) * 2 * PI]; lit.flat(o, [p(b, 0), p(b, 0.022), p(a, 0.022), p(a, 0)], 0.012 + k * 0.012, tone(c, -0.1 * k)); } lit.box(o, [0, 0.0, 0.02], [0.03, 0.03, 0.05], '#5a3a44'); }); // prettier-ignore
    q.in(x1 - 0.03, 1.02, -1.15, -PI / 2, (o) => { lit.box(o, [0, 0, 0.012], [1.5, 0.05, 0.03], '#8a5544'); for (let i = 0; i < 6; i++) { const x = -0.62 + i * 0.25; lit.flat(o, [[x - 0.09, 0.03], [x + 0.08, 0.03], [x + 0.13, 0.25], [x + 0.03, 0.2]], 0.03, [HUE.red, FOAM, HUE.butter, C.mint, '#7fd0e6', HUE.coral][i]); } }); // prettier-ignore
    lamp(q, BENCH.x, h, 1.96, BENCH.z + 0.3, HUE.butter, 1.1);
  });
  // the one that is becoming a board: still white, a line down its middle, its nose already pink
  trestles(out, BENCH.x, BENCH.z, 2.1, [FOAM, '#e9c4a8', '#ffd9c9'], { y: 0, h: BENCH.h, turn: 1, hard: 0.2, board: { marks: [[-0.05, 0.05, '#d88a7a']], w: 0.26 } }); // prettier-ignore
}
/** what is painted on the open door: one large wave that rolls over, the sun behind it. w wide, h high, its lower left corner at 0 */
export function painted(out, w, h, z) {
  const p = (pts, c, d) => flat(out, pts.map(([x, y]) => [x * w, y * h]), z + d, c), // prettier-ignore
    A = Array.from({ length: 13 }, (_, i) => i / 12);
  p(rect(0.04, 0.04, 0.96, 0.96), '#f7dfb4', 0);
  p(disc(0.72, 0.8, 0.17, 18, 0.095), HUE.coral, 0.004);
  // the back of the wave, its hollow, and the lip that comes down
  for (let i = 0; i < 12; i++) { const f = (t) => 0.2 + 0.5 * sin(t * PI * 0.62) ** 2, [s, t] = [A[i], A[i + 1]]; p([[0.04 + 0.56 * s, 0.04], [0.04 + 0.56 * t, 0.04], [0.04 + 0.56 * t, f(t)], [0.04 + 0.56 * s, f(s)]], C.teal, 0.008); } // prettier-ignore
  const c = (a, r) => [0.6 + 0.27 * r * cos(a), 0.47 + 0.2 * r * sin(a)];
  for (let i = 0; i < 12; i++) { const [s, t] = [PI * 1.02 - A[i] * 3.7, PI * 1.02 - A[i + 1] * 3.7], k = (j) => 0.62 + 0.3 * A[j]; p([c(t, k(i + 1)), c(t, 1.14), c(s, 1.14), c(s, k(i))], C.teal, 0.012), p([c(t, 1.02), c(t, 1.24), c(s, 1.24), c(s, 1.02)], '#fff6e4', 0.016); } // prettier-ignore
  for (let i = 0; i < 6; i++) p(disc(0.6 + 0.25 * cos(-0.35 - i * 0.12) + 0.03 * (i % 2), 0.42 - i * 0.045, 0.07 - i * 0.006, 10, 0.04), '#fff6e4', 0.02); // prettier-ignore
  for (const [y, col, d] of [[0.2, C.blue3, 0.024], [0.12, C.navy, 0.028]]) for (let i = 0; i < 12; i++) { const f = (t) => y + 0.02 * sin(t * 15 + y * 40), [s, t] = [A[i], A[i + 1]]; p([[0.04 + 0.92 * s, 0.04], [0.04 + 0.92 * t, 0.04], [0.04 + 0.92 * t, f(t)], [0.04 + 0.92 * s, f(s)]], col, d); } // prettier-ignore
}
/** a board on its tail against a wall, in lamplight. Its deck looks to +z */
function glowUp(out, l, cols) {
  board({ poly: (p, o) => out.poly(p, { ...o, m: 'glow' }) }, l, (u, v, w) => [v, l / 2 + u, w + 0.04 - u * 0.03], cols, { w: 0.21 }); // prettier-ignore
}
/** boards on their tails between two bars, beside the shed */
export function stand(out) {
  const x = 19.7,
    y = sandAt(x, 7.4);
  for (const z of [5.9, 9.1]) out.rod([x + 0.3, y - 0.2, z], [x + 0.3, y + 1.35, z], 0.05, { ...W(C.wood, { seg: 7 }), s: 'wood' });
  for (const h of [0.55, 1.25]) out.rod([x + 0.3, y + h, 5.75], [x + 0.3, y + h, 9.25], 0.035, W(C.wood2, { seg: 6 }));
  for (let i = 0; i < 5; i++) {
    if (i === 3) continue; // somebody has theirs out just now
    const z = 6.25 + i * 0.62, l = [2.3, 1.95, 2.45, 0, 2.1][i]; // prettier-ignore
    boardUp(out, x, sandAt(x, z), z, -PI / 2, l, SETS[(i * 2 + 1) % 6], { lean: 0.13, s: null });
  }
  out.hardBox([x + 0.12, y + 0.9, 7.5], [0.45, 1.8, 3.3], { s: 'board' });
}
/** boards that stand in the sand and wait, in twos and threes, and the lesson: three lie side by side with their noses to the sea */
export const LESSON = [7.7, 9.15, 10.6].map((x) => [x, -1.55]);
export function waiting(out) {
  for (const [i, x, z, yaw, l, lean, roll] of [
    [0, 5.4, -10.0, 0.25, 2.3, -0.07, 0.05], [3, 5.95, -10.25, 0.1, 1.95, -0.1, -0.07],
    [2, 6.7, -3.15, 0.5, 2.4, -0.08, 0.06], [5, 7.1, -2.85, 0.15, 2.05, -0.1, -0.05], [4, 6.62, -2.6, 0.9, 1.8, -0.06, 0.1],
  ]) { boardUp(out, x, sandAt(x, z), z, yaw, l, SETS[i], { lean, roll, s: null }), out.hardBox([x, sandAt(x, z) + l / 2, z], [0.42, l, 0.16], { s: 'board', yaw }); } // prettier-ignore
  LESSON.forEach(([x, z], i) => {
    const l = [1.9, 2.5, 2.4][i], a = [0.05, -0.04, 0.07][i], y = Math.max(sandAt(x, z - 0.9), sandAt(x, z + 0.9), sandAt(x, z)); // prettier-ignore
    board(out, l, (u, v, w) => [x + v * cos(a) - u * sin(a), y + 0.05 + w, z - u * cos(a) - v * sin(a)], [SETS[1], SETS[2], SETS[3]][i], { w: 0.28 }); // prettier-ignore
    // the line each has drawn round their board, and where they knelt
    floorOn(out, disc(x, z, 0.42, 18, l * 0.56), C.sand3, y + 0.004);
  });
  // a line in the sand with an arrow: that way, and when to stand up
  for (const s of [-1, 1]) floorOn(out, [[9.15, -3.75], [9.15 + s * 0.06, -3.62], [9.15 + s * 0.34, -3.3], [9.15 + s * 0.26, -3.24]], C.sand3, sandAt(9.15, -3.5) + 0.012); // prettier-ignore
}
