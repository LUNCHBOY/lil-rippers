// The larger things on the promenade, each with a shape and a painting of its own on every side: the masts of the lights, the kitchens on wheels, the
// columns, the walls of the aquarium and of the pavilion, the otter, the feet of the wheel. In the space of the waterfront model: +x north, +z inland.
// Pure, runs in node.
import { beam, disc, flat, rect, tone } from '../kit/draw.js';
const { PI, sin, cos } = Math;
const cream = '#fff1d6',
  navy = '#263954',
  teal = '#1f716d',
  gold = '#ffb936',
  red = '#e13b43',
  paint = (c, o) => ({ m: 'wall', s: null, c, seg: 8, ...o }),
  wall = (o, p, z, c) => flat(o, p, z, c, { m: 'wall' }),
  /** a line [[x, y], ..] from left to right and everything below it down to y0 */
  under = (l, y0) => [[l[0][0], y0], [l.at(-1)[0], y0], ...[...l].reverse()],
  /** the same as strips, so that a wave may be hollow */
  swell = (o, l, y0, z, c) => l.slice(1).forEach((q, i) => wall(o, under([l[i], q], y0), z, c)),
  wave = (x0, x1, y, a, k, n = 12) => Array.from({ length: n + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / n, y + a * sin(i * 0.9 + k)]);
/** a pipe that bends softly through its points. rr: how thick it is at each of them, n: rings between two */
export function arm(o, pts, rr, c, n = 3, k = {}) {
  const at = (l, i) => l[Math.max(0, Math.min(l.length - 1, i))],
    mid = (a, b, d, e, t) => 0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t),
    P = [],
    R = [];
  for (let i = 0; i < (pts.length - 1) * n + 1; i++) {
    const j = Math.min(pts.length - 2, (i / n) | 0),
      t = i / n - j,
      q = (l, f) => mid(f(at(l, j - 1)), f(at(l, j)), f(at(l, j + 1)), f(at(l, j + 2)), t);
    P.push([0, 1, 2].map((e) => q(pts, (v) => v[e]))), R.push(Math.max(0.006, q(rr, (v) => v)));
  }
  o.hose(P, R, { ...paint(c, { seg: 12, ref: [0, 1, 0] }), ...k });
}
/** a mast for the strings of flags: a foot of iron, a painted band, a ship's lantern on top. h: where the string is tied */
export function mast(o, x, z, h = 3.98) {
  o.lathe([x, 0, z], [[0.17, 0], [0.17, 0.12], [0.11, 0.2], [0.095, 1.02], [0.1, 1.02, teal], [0.097, 1.3, teal], [0.1, 1.3, cream], [0.097, 1.38, cream], [0.09, 1.38], [0.07, h - 0.1], [0.12, h - 0.04, gold], [0.17, h, gold], [0, h, gold]], paint(navy, { seg: 9, s: 'metal' })); // prettier-ignore
  o.lathe([x, h, z], [[0.1, 0], [0.125, 0.12], [0.1, 0.25]], { m: 'glow', c: '#ffe7a6', s: null, seg: 9 });
  for (let i = 0; i < 4; i++) o.rod([x + 0.125 * cos(i * 1.571), h, z + 0.125 * sin(i * 1.571)], [x + 0.115 * cos(i * 1.571), h + 0.26, z + 0.115 * sin(i * 1.571)], 0.014, paint(navy, { seg: 4, open: 1 })); // prettier-ignore
  o.lathe([x, h + 0.25, z], [[0, 0], [0.19, 0], [0.17, 0.03], [0.06, 0.14], [0.03, 0.2], [0, 0.22]], paint(gold, { seg: 9 }));
}
const donut = (o, x, y, r, z) => {
  wall(o, disc(x, y, r, 22), z, '#e2a05c');
  wall(o, Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * 2 * PI, k = r * (0.86 + 0.055 * sin(a * 5)); return [x + cos(a) * k, y + sin(a) * k]; }), z + 0.006, '#8d4a78'); // prettier-ignore
  wall(o, disc(x, y, r * 0.34, 14), z + 0.012, '#c98144');
  wall(o, disc(x, y, r * 0.27, 14), z + 0.018, '#ffe0c4');
  for (let i = 0; i < 9; i++) { const a = i * 2.4, k = r * (0.5 + 0.13 * (i % 3)), [u, v, c, s] = [x + cos(a) * k, y + sin(a) * k, cos(a * 2), sin(a * 2)], l = r * 0.07, w = r * 0.025; wall(o, [[-l, -w], [l, -w], [l, w], [-l, w]].map(([p, q]) => [u + p * c - q * s, v + p * s + q * c]), z + 0.012, [cream, gold, '#8fd3dd'][i % 3]); } // prettier-ignore
};
const clam = (o, x, y, r, z) => {
  for (let i = 0; i < 7; i++) {
    const a = PI * (0.06 + (0.88 * i) / 7),
      b = PI * (0.06 + (0.88 * (i + 1)) / 7),
      m = (a + b) / 2;
    wall(o, [[x, y - r * 0.32], [x + cos(a) * r, y + sin(a) * r * 0.8], [x + cos(m) * r * 1.09, y + sin(m) * r * 0.88], [x + cos(b) * r, y + sin(b) * r * 0.8]], z, i % 2 ? '#ffd9b8' : cream); // prettier-ignore
  }
  wall(o, [[x - r * 0.3, y - r * 0.5], [x + r * 0.3, y - r * 0.5], [x + r * 0.17, y - r * 0.24], [x - r * 0.17, y - r * 0.24]], z + 0.006, '#f2a37c');
};
/** everything of a kitchen on wheels but its hatch: cab, wheels, and what is painted on its back and its tail. The box is 4.4 long, 2.95 high, 2.3 deep */
export function rig(o, name, c, c2) {
  const pic = name === 'donut' ? donut : clam,
    side = tone(c, -0.08);
  // the cab: a round nose, a windscreen that leans, a cream roof
  o.prism([[-2.2, 0.3], [-3.3, 0.3], [-3.42, 0.46], [-3.4, 1.0], [-3.22, 1.26], [-2.2, 1.26]].reverse(), -2.2, -0.1, paint(c2)); // prettier-ignore
  o.prism([[-2.2, 1.26], [-3.2, 1.26], [-2.78, 2.28], [-2.55, 2.42], [-2.2, 2.42]].reverse(), -2.16, -0.14, paint(c)); // prettier-ignore
  o.hardBox([-2.75, 0.95, -1.15], [1.1, 1.5, 2.1], { s: 'metal' });
  const pane = (a, b, z0, z1, k) => o.poly([[-3.2 + 0.42 * a - k, 1.26 + 1.02 * a + k * 0.4, z0], [-3.2 + 0.42 * a - k, 1.26 + 1.02 * a + k * 0.4, z1], [-3.2 + 0.42 * b - k, 1.26 + 1.02 * b + k * 0.4, z1], [-3.2 + 0.42 * b - k, 1.26 + 1.02 * b + k * 0.4, z0]], paint(z1 - z0 > 1 ? '#3f6f8c' : '#a8d3e2')); // prettier-ignore
  pane(0.1, 0.92, -2.04, -0.26, 0.012), pane(0.14, 0.88, -1.0, -0.42, 0.02), pane(0.14, 0.88, -1.72, -1.52, 0.02);
  for (const [z, f] of [[-0.14, 1], [-2.16, -1]]) { // prettier-ignore
    const g = [[-2.95, 1.4], [-2.36, 1.4], [-2.36, 2.2], [-2.62, 2.2]]; // prettier-ignore
    o.in(0, 0, z, f > 0 ? 0 : PI, (q) => {
      const P = g.map(([x, y]) => [x * f, y]);
      wall(q, f > 0 ? P : P.reverse(), 0.008, '#3f6f8c');
      const G = [[-2.8, 1.46], [-2.62, 1.46], [-2.42, 2.14], [-2.58, 2.14]].map(([x, y]) => [x * f, y]); // prettier-ignore
      wall(q, f > 0 ? G : G.reverse(), 0.014, '#a8d3e2');
    });
  }
  // lamps set into the nose, a bumper, a grille
  for (const z of [-0.5, -1.8]) {
    o.rod([-3.38, 0.84, z], [-3.45, 0.84, z], 0.17, paint(cream, { seg: 12 }));
    o.rod([-3.44, 0.84, z], [-3.47, 0.84, z], 0.12, { m: 'glow', c: '#fff3c4', s: null, seg: 12 });
  }
  for (let i = 0; i < 3; i++) o.box([-3.41, 0.62 + i * 0.12, -1.15], [0.05, 0.05, 0.78], paint(navy));
  beam(o, [-3.52, 0.28, -2.24], [-3.36, 0.42, -0.06], cream);
  for (const x of [-2.76, 1.4])
    for (const z of [-0.16, -2.24]) {
      const e = z < -1 ? -1 : 1;
      o.rod([x, 0.36, z - 0.1], [x, 0.36, z + 0.1], 0.36, paint(navy, { seg: 14 }));
      o.rod([x, 0.36, z + e * 0.1], [x, 0.36, z + e * 0.115], 0.21, paint(cream, { seg: 12 }));
      o.rod([x, 0.36, z + e * 0.115], [x, 0.36, z + e * 0.13], 0.09, paint(c2, { seg: 9 }));
    }
  // the long side at the back: a wave of the second colour, and what one gets here, larger than life
  o.in(0, 0, -2.3, PI, (q) => {
    swell(q, wave(-2.2, 2.2, 1.2, 0.2, 1), 0.36, 0.014, tone(c, 0.32));
    swell(q, wave(-2.2, 2.2, 0.98, 0.2, 1), 0.36, 0.02, c2);
    pic(q, 0.5, 1.82, 0.78, 0.026);
    beam(q, [-2.24, 2.78, 0], [2.24, 2.95, 0.05], c2), beam(q, [-2.24, 0.3, 0], [2.24, 0.42, 0.06], cream);
  });
  // the tail: a door, a step, the end of the wave
  o.in(2.2, 0, -1.15, PI / 2, (q) => {
    swell(q, wave(-1.15, 1.15, 1.02, 0.12, 3, 7), 0.36, 0.014, c2);
    wall(q, rect(-0.46, 0.44, 0.46, 2.42), 0.02, tone(side, -0.22));
    wall(q, rect(-0.41, 0.49, 0.41, 2.37), 0.026, tone(side, 0.16));
    wall(q, rect(-0.27, 1.45, 0.27, 2.1), 0.032, '#3f6f8c'), wall(q, [[-0.2, 1.5], [0, 1.5], [0.2, 2.05], [0, 2.05]], 0.038, '#a8d3e2'); // prettier-ignore
    beam(q, [0.24, 1.12, 0.03], [0.34, 1.2, 0.08], cream);
    beam(q, [-0.52, 0.24, 0], [0.52, 0.34, 0.34], navy);
    beam(q, [-1.18, 2.78, 0], [1.18, 2.95, 0.05], c2);
  });
  // a hood for the steam
  o.lathe([1.1, 2.95, -1.3], [[0.16, 0], [0.16, 0.26], [0.27, 0.3, cream], [0.1, 0.44, cream], [0, 0.46, cream]], paint('#6a7690', { seg: 12 })); // prettier-ignore
}
/** a round column from the deck to y: a foot, a belt of tiles in a wave, a head that opens under the slab */
export function column(o, x, z, y, seed = 0) {
  o.lathe([x, 0, z], [[0.44, 0], [0.44, 0.16], [0.36, 0.24], [0.345, 0.86], [0.365, 0.86, teal], [0.365, 1.62, teal], [0.345, 1.62], [0.33, y - 0.95], [0.36, y - 0.55], [0.5, y - 0.12], [0.56, y]], paint('#dccfb4', { seg: 14 })); // prettier-ignore
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * 2 * PI,
      b = ((i + 1) / 14) * 2 * PI,
      p = (t, h) => [x + 0.374 * sin(t), h, z + 0.374 * cos(t)],
      h = (k) => 1.24 + 0.17 * sin(k * 1.795 + seed);
    o.poly([p(a, 0.9), p(b, 0.9), p(b, h(i + 1)), p(a, h(i))], paint(i % 2 ? '#7cc7cf' : '#4fa6b4'));
  }
}
/** a wall of the pier shed that has no window: boards in two reds, posts at its corners, and a grey whale with her calf across it. l: how long, h: how high */
export function whaleWall(o, l, h, whale = 1) {
  const a = l / 2;
  for (let i = 0; i < 9; i += 2) wall(o, rect(-a + (l * i) / 9, 0, -a + (l * (i + 1)) / 9, h), 0.006, '#8a4640');
  if (whale) {
    swell(o, wave(-a, a, h * 0.5, 0.12, 0), 0.3, 0.012, '#f3dfc0');
    swell(o, wave(-a, a, h * 0.42, 0.14, 2), 0.3, 0.018, '#5ea7b5');
    const body = (x, y, k) => {
      const up = [[-1.55, 0.02], [-1.2, 0.24], [-0.6, 0.4], [0.1, 0.42], [0.8, 0.28], [1.45, 0.06], [1.8, 0]], lo = [[-1.55, 0.02], [-1.25, -0.16], [-0.6, -0.26], [0.1, -0.22], [0.8, -0.1], [1.45, -0.02], [1.8, 0]], P = ([u, v]) => [x + u * k, y + v * k]; // prettier-ignore
      for (let i = 0; i < 6; i++) wall(o, [P(lo[i]), P(lo[i + 1]), P(up[i + 1]), P(up[i])], 0.024, '#33506e');
      for (let i = 0; i < 4; i++) wall(o, [P(lo[i]), P(lo[i + 1]), P([lo[i + 1][0], lo[i + 1][1] + 0.13]), P([lo[i][0], lo[i][1] + (i ? 0.13 : 0.02)])], 0.03, cream);
      wall(o, [P([1.7, 0.04]), P([1.76, -0.05]), P([2.3, 0.22]), P([2.1, 0.36])], 0.024, '#33506e'), wall(o, [P([1.7, 0]), P([2.02, -0.36]), P([2.28, -0.28]), P([1.82, 0.06])], 0.024, '#33506e'); // prettier-ignore
      wall(o, [P([-0.72, -0.1]), P([-0.5, -0.56]), P([-0.3, -0.5]), P([-0.36, -0.1])], 0.036, '#22384f');
      wall(o, disc(...P([-1.08, 0.04]), 0.045 * k, 9), 0.036, cream);
    };
    body(-0.55, h * 0.55, 1.02), body(1.45, h * 0.27, 0.46);
  }
  beam(o, [0.02 - a, 0.01, -0.02], [a - 0.02, 0.34, 0.06], navy);
  for (const s of [-1, 1]) beam(o, [s * (a - 0.09) - 0.08, 0.02, -0.01], [s * (a - 0.09) + 0.08, h - 0.01, 0.07], '#c88061');
}
/** the side of the pavilion without a painting: the same ribs as on its front, and three round windows on the water in there */
export function ribWall(o, l, h) {
  const n = Math.round(l / 0.4);
  for (let i = 0; i <= n; i++) {
    const u = -l / 2 + (l * i) / n,
      t = 2.35 + sin(i * 0.33) * 0.62;
    beam(o, [u - 0.07, h - t, 0], [u + 0.07, h, 0.13], i % 3 ? '#c58655' : '#e0a777');
  }
  for (const [u, r] of [[-2.9, 0.62], [0, 0.8], [2.9, 0.62]]) { // prettier-ignore
    const y = 1.62;
    wall(o, disc(u, y, r + 0.13, 24), 0.03, '#e8b469'), wall(o, disc(u, y, r + 0.04, 24), 0.036, '#8f5a3c');
    flat(o, disc(u, y, r, 24), 0.042, '#17729c', { m: 'glow' });
    flat(o, disc(u, y - r * 0.3, r * 0.69, 20), 0.048, '#2290b0', { m: 'glow' });
    flat(o, [[u - r * 0.2, y + r * 0.92], [u - r * 0.62, y - r * 0.5], [u - r * 0.3, y - r * 0.6], [u + r * 0.1, y + r * 0.92]], 0.054, '#43b2c4', { m: 'glow' }); // prettier-ignore
    const k = r * 0.5;
    flat(o, [[u - k, y - 0.1], [u - k * 0.2, y - 0.1 - k * 0.32], [u + k * 0.62, y - 0.1], [u - k * 0.2, y - 0.1 + k * 0.32]], 0.06, r > 0.7 ? '#ff9a4d' : '#ffd56b', { m: 'glow' }); // prettier-ignore
    flat(o, [[u + k * 0.5, y - 0.1], [u + k, y - 0.1 - k * 0.3], [u + k, y - 0.1 + k * 0.3]], 0.06, r > 0.7 ? '#ff9a4d' : '#ffd56b', { m: 'glow' }); // prettier-ignore
  }
  beam(o, [-l / 2, 0, 0], [l / 2, 0.42, 0.08], teal), beam(o, [-l / 2, 0.42, 0], [l / 2, 0.5, 0.11], '#c7ede6');
}
/** an otter of bronze, upright, with a clam on its chest. It looks to +z */
export function otter(o) {
  const c = '#c98a4a',
    c2 = '#e8b878',
    W = paint(c, { seg: 14 });
  o.lathe([0, 0, 0], [[0.6, 0], [0.56, 0.24], [0.44, 0.36], [0, 0.4]], paint('#8a7d7c', { seg: 9, flat: 1, s: 'stone' }));
  o.lathe([0, 0.34, 0], [[0.2, 0], [0.29, 0.12], [0.3, 0.3], [0.24, 0.56], [0.19, 0.74], [0.17, 0.84], [0.1, 0.92], [0, 0.94]], { ...W, tilt: [0, 0.06, 0] }); // prettier-ignore
  o.lathe([0, 0.36, 0.1], [[0.05, 0], [0.19, 0.09], [0.235, 0.26], [0.2, 0.48], [0.1, 0.62], [0, 0.66]], paint(c2, { seg: 12 }));
  arm(o, [[0, 0.46, -0.2], [0.04, 0.42, -0.42], [0.2, 0.41, -0.56], [0.42, 0.42, -0.5], [0.52, 0.43, -0.34]], [0.13, 0.12, 0.1, 0.06, 0.01], c);
  for (const s of [-1, 1]) {
    o.hose([[s * 0.13, 0.42, 0.12], [s * 0.17, 0.4, 0.3], [s * 0.2, 0.41, 0.4]], [0.1, 0.08, 0.03], { ...W, ref: [0, 1, 0] });
    o.hose([[s * 0.2, 1.02, 0.02], [s * 0.27, 0.86, 0.14], [s * 0.16, 0.8, 0.3], [s * 0.05, 0.84, 0.36]], [0.075, 0.07, 0.06, 0.03], W);
    o.ball([s * 0.15, 1.43, -0.04], 0.055, paint(tone(c, -0.12), { seg: 9, rings: 6 }));
    o.ball([s * 0.08, 1.35, 0.17], 0.026, paint(navy, { seg: 8, rings: 6 }));
    o.ball([s * 0.05, 1.255, 0.175], 0.062, paint(c2, { seg: 10, rings: 7 }));
  }
  o.ball([0, 1.32, 0.02], 0.185, paint(c, { seg: 14, rings: 10 }));
  o.ball([0, 1.3, 0.225], 0.034, paint('#4a2f33', { seg: 8, rings: 6 }));
  // the clam between its paws
  o.lathe([0, 0.86, 0.36], [[0, -0.05], [0.1, -0.015], [0.115, 0.01], [0.1, 0.035, cream], [0, 0.07, cream]], paint('#f2c9a0', { seg: 11 }));
  o.hard({ t: 'cyl', c: o.P(0, 0.9, 0), r: 0.3, h: 0.5 }, { s: 'metal' });
}
/** the block a leg of the wheel stands on: two steps with cut corners, a painted belt, a plate with four bolts */
export function footing(o, x, z) {
  const eight = (a, b, k) => [[a - k, -b], [a, -b + k], [a, b - k], [a - k, b], [k - a, b], [-a, b - k], [-a, k - b], [k - a, -b]],
    step = (a, b, y0, y1, c, top) => {
      const P = eight(a, b, 0.16).reverse();
      P.forEach(([u, v], i) => { const [U, V] = P[(i + 1) % 8]; o.poly([[x + u, y0, z + v], [x + U, y0, z + V], [x + U, y1, z + V], [x + u, y1, z + v]], paint(c, { two: 1 })); }); // prettier-ignore
      o.poly(P.map(([u, v]) => [x + u, y1, z + v]), paint(top, { two: 1 })); // prettier-ignore
    };
  step(0.66, 0.58, 0, 0.3, '#d9cbb0', cream), step(0.665, 0.585, 0.1, 0.2, teal, teal), step(0.5, 0.42, 0.3, 0.56, '#3d5673', '#5b7896');
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) o.lathe([x + a * 0.38, 0.56, z + b * 0.31], [[0.05, 0], [0.05, 0.05], [0, 0.06]], paint(gold, { seg: 6 })); // prettier-ignore
  o.hardBox([x, 0.3, z], [1.2, 0.6, 1.04], { s: 'metal' });
}
/** a panel with one large painted thing on the front of a market counter: a salmon, a tulip, an apple */
/** the end of a stall, painted from edge to edge of a panel 1.26 wide: a salmon that jumps, a tulip, an apple cut in half. Middle at 0, 0 */
export function board(o, key) {
  const z = 0.018,
    f = (p, k, c) => wall(o, p, z + k * 0.006, c);
  wall(o, rect(-0.7, -0.98, 0.7, 1.08), 0.006, cream), wall(o, rect(-0.63, -0.91, 0.63, 1.01), 0.012, { fish: '#ffd69a', flower: '#ffd3cf', fruit: '#ffe3a8' }[key]);
  if (key === 'fish') {
    swell(o, wave(-0.63, 0.63, -0.42, 0.07, 1, 9), -0.91, z, '#2f8a8c'), swell(o, wave(-0.63, 0.63, -0.62, 0.05, 3, 9), -0.91, z + 0.006, '#7cc7cf');
    const at = (t, w) => { const a = 2.75 - 2.1 * t, r = 0.62 + w; return [0.12 + cos(a) * r, -0.12 + sin(a) * r]; }, // prettier-ignore
      half = [0.02, 0.1, 0.15, 0.16, 0.14, 0.1, 0.045];
    for (let i = 0; i < 6; i++) f([at(i / 6, -half[i]), at((i + 1) / 6, -half[i + 1]), at((i + 1) / 6, half[i + 1]), at(i / 6, half[i])], 0, '#f0705c'), f([at(i / 6, half[i] * 0.15), at((i + 1) / 6, half[i + 1] * 0.15), at((i + 1) / 6, half[i + 1]), at(i / 6, half[i])], 1, '#206070'); // prettier-ignore
    f([at(0.97, 0), at(1.16, -0.17), at(1.1, 0)], 0, '#206070'), f([at(0.97, 0), at(1.1, 0), at(1.16, 0.17)], 0, '#206070');
    f(disc(...at(0.11, 0.035), 0.028, 8), 2, cream);
  } else if (key === 'flower') {
    f(rect(-0.035, -0.91, 0.035, 0.2), 0, '#4f8a4a');
    f([[0, -0.75], [0.42, -0.15], [0.46, 0.12], [0.16, -0.2]], 1, '#7fb35a'), f([[0, -0.85], [-0.12, -0.35], [-0.5, -0.02], [-0.38, -0.42]], 1, '#7fb35a'); // prettier-ignore
    f([[-0.2, 0.16], [0.2, 0.16], [0.36, 0.42], [0.36, 0.82], [0.12, 0.62], [0, 0.86], [-0.12, 0.62], [-0.36, 0.82], [-0.36, 0.42]], 1, red);
    f([[0, 0.12], [0.2, 0.4], [0, 0.86], [-0.2, 0.4]], 2, tone(red, 0.3));
  } else {
    for (const s of [-1, 1]) f(disc(s * 0.19, -0.08, 0.35, 18, 0.46), s > 0 ? 0 : 0.3, red), f(disc(s * 0.17, -0.08, 0.27, 16, 0.37), s > 0 ? 1 : 1.3, cream), f(disc(s * 0.09, -0.06, 0.045, 8, 0.1), 2.3, '#6f4233'); // prettier-ignore
    f([[-0.025, 0.24], [0.025, 0.24], [0.07, 0.66], [0, 0.66]], 1, '#6f4233'), f([[0.05, 0.48], [0.26, 0.46], [0.46, 0.7], [0.2, 0.72]], 1, '#4f8a4a');
  }
}
export function motif(o, key, x, y, z) {
  if (key === 'fish') {
    wall(o, [[x - 0.8, y], [x - 0.3, y - 0.2], [x + 0.35, y - 0.17], [x + 0.72, y], [x + 0.35, y + 0.17], [x - 0.3, y + 0.2]], z, '#f0705c');
    wall(o, [[x - 0.8, y], [x - 0.3, y], [x + 0.35, y], [x + 0.72, y], [x + 0.35, y + 0.17], [x - 0.3, y + 0.2]], z + 0.005, '#2f8a8c');
    wall(o, [[x + 0.66, y], [x + 1, y - 0.22], [x + 0.88, y], [x + 1, y + 0.22]].slice(0, 3), z, '#2f8a8c'), wall(o, [[x + 0.66, y], [x + 0.88, y], [x + 1, y + 0.22]], z, '#2f8a8c'); // prettier-ignore
    wall(o, disc(x - 0.56, y + 0.045, 0.035, 8), z + 0.01, cream);
  } else if (key === 'flower') {
    for (const [u, k, c] of [[-0.5, 0.8, gold], [0, 1, red], [0.5, 0.8, '#f780a8']]) { // prettier-ignore
      wall(o, rect(x + u - 0.018, y - 0.3, x + u + 0.018, y), z, '#7fb35a');
      wall(o, [[x + u, y - 0.3], [x + u + 0.2 * k, y - 0.06], [x + u + 0.03, y - 0.16]], z, '#7fb35a');
      wall(o, [[x + u - 0.1 * k, y - 0.02], [x + u + 0.1 * k, y - 0.02], [x + u + 0.15 * k, y + 0.24 * k], [x + u - 0.15 * k, y + 0.24 * k]], z + 0.005, c);
      wall(o, [[x + u - 0.075 * k, y + 0.05], [x + u + 0.075 * k, y + 0.05], [x + u, y + 0.3 * k]], z + 0.01, tone(c, 0.3));
    }
  } else
    for (const [u, k, c] of [[-0.46, 0.85, '#9bbe54'], [0, 1, red], [0.46, 0.85, gold]]) { // prettier-ignore
      wall(o, disc(x + u, y - 0.03, 0.2 * k, 14, 0.185 * k), z, c), wall(o, disc(x + u - 0.05, y, 0.12 * k, 11), z + 0.005, tone(c, 0.16));
      wall(o, [[x + u, y + 0.14 * k], [x + u + 0.13, y + 0.17], [x + u + 0.17, y + 0.27], [x + u + 0.05, y + 0.23]], z + 0.01, '#4f8a4a');
    }
}
