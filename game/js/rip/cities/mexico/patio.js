// Behind the arch: a courtyard one finds only by going in. Washing, pots, a lemon tree, an iron stair to the roofs, and a tiled basin with
// lilies in which something smiles. Then the roofs themselves. In the measures of the whole place, not of a piece.
import { HUE, beam, flat, floorOn, rect, disc, washing } from '../kit/draw.js';
import { shell, doorIn, surround, stairs, wallWith, glass, boardsOn } from '../kit/build.js';
import { bench, bush, pot, chair, table, planter, stool } from '../kit/things.js';
import { C } from './look.js';
import { worn } from './paint.js';
import { G, PATIO as P, BASIN as B } from './plan.js';
import { vine, crest } from './houses.js';
import { sign } from './signs.js';
import { flags, L } from './park.js';
const { PI, cos, sin } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o });
export function patio(out) {
  const X = (P.x0 + P.x1) / 2,
    w = P.x1 - P.x0;
  // the yard, and the way in under the arch
  const tiles = { w: 0.42, l: 0.42, check: 1, cs: ['#d98a6a', '#e6a486'], joint: '#b56f58', gap: 0.02 };
  flags(out, P.x0, P.z0, P.x1, P.z1, 1, tiles);
  flags(out, P.x1, -1.3, -13.4, 1.3, 1, tiles);
  flags(out, -13.4, -0.95, -11.2, 0.95, 1, tiles);
  // a rose of painted tiles in the middle of it
  for (let i = 0; i < 16; i++) {
    const a = (i * PI) / 8, D = (r, l, k) => [[r - l, 0], [r, k], [r + l, 0], [r, -k]].map(([u, v]) => [X + cos(a) * u - sin(a) * v, -1.1 + sin(a) * u + cos(a) * v]); // prettier-ignore
    floorOn(out, D(1.75, 0.42, 0.33), i % 2 ? '#3f6fc0' : HUE.cream, L(3));
    if (i % 2) floorOn(out, D(0.72, 0.6, 0.24), i % 4 === 1 ? HUE.cream : '#e2a03e', L(3));
  }
  // the walls to both sides. In the north west corner a house of the market looks round the corner
  const NW = 1.15;
  out.in(X + NW / 2, 0, P.z0, 0, (o) => {
    const w = P.x1 - P.x0 - NW;
    wallWith(o, -w / 2, 0, w / 2, 3.3, [], { c: C.rose });
    o.box([0, 3.32, -0.1], [w, 0.08, 0.3], W(C.stone));
    beam(o, [-w / 2, 0, 0], [w / 2, 0.5, 0.03], '#a8406c', { skip: 'zy' });
    o.hardBox([0, 1.65, -0.15], [w, 3.3, 0.3], { s: 'house' });
    crest(o, -w / 2, w / 2, 3.35);
    // plates of clay on the wall, blue and white
    for (const [x, y, r, k] of [[0.2, 1.75, 0.2, 0], [0.75, 2.05, 0.15, 1], [-0.35, 2.1, 0.15, 1], [0.25, 2.3, 0.13, 0]]) flat(o, disc(x, y, r, 18), 0.02, HUE.cream), flat(o, disc(x, y, r * 0.78, 16), 0.024, k ? '#3f6fc0' : '#2f8583'), flat(o, disc(x, y, r * 0.55, 14), 0.028, HUE.cream), flat(o, disc(x, y, r * 0.24, 10), 0.032, k ? '#e2a03e' : HUE.red); // prettier-ignore
  });
  out.in(X, 0, P.z1, PI, (o) => {
    wallWith(o, -w / 2, 0, w / 2, 3.3, [], { c: '#f7e2bd' });
    o.box([0, 3.32, -0.1], [w, 0.08, 0.3], W(C.stone));
    beam(o, [-w / 2, 0, 0], [w / 2, 0.5, 0.03], '#d98a6a', { skip: 'zy' });
    worn(o, 1.9, 1.9, 0.5), worn(o, -2.4, 0.95, 0.42, 1);
    o.hardBox([0, 1.65, -0.15], [w, 3.3, 0.3], { s: 'house' });
    crest(o, -w / 2, w / 2, 3.35, 1.45);
  });
  out.in(P.x1, 0, (P.z0 - 4.88) / 2, -PI / 2, (o) => {
    const w = -4.88 - P.z0;
    wallWith(o, -w / 2, 0, w / 2, 3.5, [], { c: '#f6dcc0' });
    beam(o, [-w / 2, 0, 0], [w / 2, 0.62, 0.03], '#c4604a', { skip: 'zy' }), flat(o, rect(-w / 2, 0.62, w / 2, 0.68), 0.032, HUE.cream);
    o.hardBox([0, 1.75, -0.15], [w, 3.5, 0.3], { s: 'house' });
  });
  // the backs of the two shops: a kitchen window each
  for (const [z, k] of [
    [3.1, 0],
    [-3.1, 1],
  ])
    out.in(P.x1 + 0.001, 0, z, -PI / 2, (o) => {
      beam(o, [-1.8, 0, 0], [1.8, 0.62, 0.03], '#c4604a', { skip: 'zy' }), flat(o, rect(-1.8, 0.62, 1.8, 0.68), 0.032, HUE.cream);
      // prettier-ignore
      if (k) {
      surround(o, [-0.5, 1.0, 0.5, 2.15], 0.1, C.stone, { d: 0.07 });
      glass(o, [-0.5, 1.0, 0.5, 2.15], 0.012, { nx: 2, ny: 3, c: C.teal, dark: '#5a5480', curtain: HUE.cream });
      for (const s of [-1, 1]) boardsOn(o, s < 0 ? -1.12 : 0.62, 0.98, s < 0 ? -0.62 : 1.12, 2.17, 0.05, C.teal);
      worn(o, 1.2, 2.7, 0.42);
      beam(o, [-0.55, 0.92, 0], [0.55, 1.0, 0.2], C.stone);
      for (const x of [-0.3, 0.05, 0.35]) planter(o, x, 0.1, 0.55, 'geranium', 1.0);
    }
    });
  // small pots on the walls, as many as there are nails
  for (const [x, z, yaw, L] of [[P.x1 - 0.001, 1.95, -PI / 2, [[-0.35, 1.5], [0.05, 1.95], [0.4, 1.4]]]]) // prettier-ignore
    out.in(x, 0, z, yaw, (o) => L.forEach(([a, y], i) => (pot(o, a, 0.14, { r: 0.1, h: 0.17, y, s: null, c: i % 2 ? '#3f6fc0' : '#c4673f' }), bush(o, a, y + 0.24, 0.15, 0.14, { bloom: [HUE.red, HUE.pink, '#ff9f3e', '#ffffff'][i % 4], c: i % 2 ? C.leaf : C.leaf2, tufts: 5, dabs: 3, seg: 6, rings: 4 })))); // prettier-ignore
  // up to the roofs: an iron stair along the southern wall
  out.in(-19.16, 0, 3.32, -PI / 2, (o) => stairs(o, 1.05, 14, { rise: 0.25, go: 0.28, thin: 1, c: '#3f8f8a', rail: 'l', iron: '#2f6f6c', s: 'metal' })); // prettier-ignore
  for (const [x, h] of [[-17.0, 1.75], [-15.5, 3.2]]) for (const z of [2.85, 3.8]) out.rod([x, 0, z], [x, h, z], 0.03, W('#2f6f6c', { seg: 6, s: 'metal' })); // prettier-ignore
  // the basin
  out.in(B.x, 0, B.z, 0, (o) => {
    const a = 0.95, b = 0.8, h = 0.52, T = '#3f6fc0'; // prettier-ignore
    for (const [x, z, u, v] of [
      [0, b - 0.09, a, 0.09],
      [0, -b + 0.09, a, 0.09],
      [a - 0.09, 0, 0.09, b],
      [-a + 0.09, 0, 0.09, b],
    ]) {
      // prettier-ignore
      o.box([x, h / 2, z], [u * 2, h, v * 2], { m: 'wall', c: HUE.cream, s: 'stone', d: 1 });
      o.box([x, h, z], [u * 2 + 0.05, 0.05, v * 2 + 0.05], W(C.stone));
    }
    o.poly([[-a + 0.18, 0.4, b - 0.18], [a - 0.18, 0.4, b - 0.18], [a - 0.18, 0.4, -b + 0.18], [-a + 0.18, 0.4, -b + 0.18]], { m: 'water', c: '#5fb8b4', cs: ['#7fd0c4', '#4fa9ae', '#3f8f9f', '#5fb8b4'], s: null }); // prettier-ignore
    o.hardBox([0, 0.2, 0], [a * 2 - 0.3, 0.4, b * 2 - 0.3], { s: 'stone' });
    // tiles round it, on the two sides one sees
    for (const [q, n, y] of [
      [0, 9, b],
      [PI / 2, 7, a],
    ])
      o.in(0, 0, 0, q, (s) => {
        // prettier-ignore
        for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const x = (i - (n - 1) / 2) * 0.205, e = (i + j) % 2; flat(s, rect(x - 0.095, 0.06 + j * 0.205, x + 0.095, 0.25 + j * 0.205), y + 0.003, e ? T : '#ffffff'); flat(s, disc(x, 0.155 + j * 0.205, 0.06, 8), y + 0.007, e ? HUE.butter : T); flat(s, disc(x, 0.155 + j * 0.205, 0.025, 8), y + 0.01, e ? T : HUE.butter); } // prettier-ignore
      });
    // lilies
    for (const [x, z, r, f] of [
      [-0.45, -0.3, 0.19, 1],
      [-0.15, -0.42, 0.13, 0],
      [-0.55, 0.12, 0.13, 0],
      [0.5, 0.42, 0.13, 1],
    ]) {
      // prettier-ignore
      o.poly(Array.from({ length: 12 }, (_, i) => [x + cos(0.3 + i * 0.5) * r, 0.412, z - sin(0.3 + i * 0.5) * r]), { m: 'leaf', c: '#5f9a4c', s: null, two: 1 }); // prettier-ignore
      if (f) for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 7; i++) { const t = i * 0.9 + ring * 0.45, q = 0.1 - ring * 0.03; o.poly([[x, 0.42, z], [x + cos(t - 0.3) * q * 0.7, 0.45 + ring * 0.03, z + sin(t - 0.3) * q * 0.7], [x + cos(t) * q, 0.48 + ring * 0.04, z + sin(t) * q], [x + cos(t + 0.3) * q * 0.7, 0.45 + ring * 0.03, z + sin(t + 0.3) * q * 0.7]], { m: 'leaf', c: ring ? '#ffd0e0' : '#ff9fc0', s: null, two: 1 }); } // prettier-ignore
      if (f) o.ball([x, 0.46, z], 0.025, W(HUE.butter, { seg: 7, rings: 5 }));
    }
    // reeds in the corner, and the spout: a frog of clay
    for (let i = 0; i < 9; i++) o.rod([0.6 + (i % 3) * 0.06, 0.4, -0.52 + ((i / 3) | 0) * 0.05], [0.6 + (i % 3) * 0.09 + 0.05, 0.95 + (i % 4) * 0.12, -0.5 + ((i / 3) | 0) * 0.07], 0.013, W(i % 2 ? '#6f9148' : '#8cad54', { seg: 4 })); // prettier-ignore
    o.box([-0.2, 0.62, -b + 0.09], [0.4, 0.2, 0.22], W(C.stone));
    o.lathe(
      [-0.2, 0.72, -b + 0.09],
      [
        [0.11, 0],
        [0.13, 0.06],
        [0.08, 0.14],
        [0, 0.16],
      ],
      W('#5f9a6c', { seg: 12 }),
    );
    for (const x of [-0.26, -0.14]) o.ball([x, 0.86, -b + 0.13], 0.035, W('#7fb884', { seg: 8, rings: 6 })), o.ball([x, 0.867, -b + 0.158], 0.014, W(HUE.navy, { seg: 6, rings: 4 })); // prettier-ignore
  });
  // a bougainvillea over the wall behind it
  out.in(-19.45, 0, P.z0, 0, (o) => vine(o, [[[-1.35, 0.1], [-1.3, 1.2], [-1.0, 2.3], [-0.2, 3.0], [0.9, 3.3], [2.0, 3.35], [2.9, 3.2]], [[-1.0, 2.3], [-1.2, 3.1], [-0.5, 3.6], [0.5, 3.75]], [[0.4, 3.1], [1.0, 2.7], [1.5, 2.2]]], 5, { r: 0.36 })); // prettier-ignore
  // one large pot in the corner between the basin and the house
  bush(out, -20.5, pot(out, -20.5, P.z0 + 0.5, { r: 0.34, h: 0.55, c: '#3f6fc0' }) + 0.31, P.z0 + 0.5, 0.44, { hard: 1, c: C.leaf2, bloom: '#ff9f3e' }); // prettier-ignore
  // where the washing is done: a sink of stone with its ribbed board
  out.box([-20.4, 0.42, 3.62], [1.2, 0.84, 0.66], { m: 'wall', c: '#c9b0a8', s: 'stone' });
  out.box([-20.4, 0.86, 3.62], [1.28, 0.06, 0.72], W('#dcc8bc'));
  floorOn(out, rect(-20.95, 3.36, -20.45, 3.86), '#5fb0c4', 0.895);
  for (let i = 0; i < 6; i++) beam(out, [-20.35, 0.89, 3.36 + i * 0.085], [-19.87, 0.91, 3.39 + i * 0.085], '#efe0d4');
  out.rod([-20.7, 0.9, 3.93], [-20.7, 1.3, 3.93], 0.018, { m: 'metal', c: '#e2b04a', s: null });
  out.rod([-20.7, 1.3, 3.93], [-20.7, 1.26, 3.72], 0.018, { m: 'metal', c: '#e2b04a', s: null });
  bench(out, -16.45, P.z0 + 0.36, 0, { w: 1.4, c: '#3f8f8a' });
  washing(out, [-22.2, 3.0, 1.9], [-15.2, 3.05, -0.9], 'tshktsk', [
    HUE.cream,
    '#5f86d0',
    HUE.butter,
    HUE.coral,
    '#ffffff',
    HUE.mint,
    HUE.pink,
  ]);
}
/** The back of the courtyard opens to the market through a covered passage. */
/** a wall somebody painted from end to end: a sun behind hills, agaves before them. w wide, h high */
function painted(o, w, h, k) {
  const e = w / 2, sun = [e * (k ? -0.35 : 0.3), h * 0.5], cut = (x) => Math.max(-e, Math.min(e, x)); // prettier-ignore
  flat(o, rect(-e, 0.5, e, h), 0.01, k ? '#f0b46a' : '#f3a583');
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * PI + 0.13, R = h * 0.46, q = (t, r) => [cut(sun[0] + cos(t) * r), sun[1] + sin(t) * r]; // prettier-ignore
    flat(o, [q(a - 0.075, 0.9), q(a + 0.075, 0.9), q(a, R)], 0.016, HUE.cream);
  }
  flat(o, disc(...sun, 0.8, 24), 0.016, k ? '#e2543e' : '#ffd56b');
  flat(o, disc(...sun, 0.52, 20), 0.022, k ? '#f08a4e' : '#f6b04a');
  const hill = (y, a, p, c, z) => flat(o, [[-e, 0.5], [e, 0.5], ...Array.from({ length: 13 }, (_, i) => [e - (i * w) / 12, y + sin(i * 0.52 + p) * a])], z, c); // prettier-ignore
  hill(h * 0.47, 0.28, k * 2, '#7a5aa8', 0.028);
  hill(h * 0.34, 0.2, 2 + k, C.teal, 0.034);
  for (const [x, s] of [[-e * 0.58, 1.05], [e * 0.1, 0.75], [e * 0.64, 0.95]]) for (let i = 0; i < 7; i++) {
    const a = PI * (0.1 + (i * 0.8) / 6), l = s * (0.8 + 0.2 * sin(a)), n = [-sin(a) * 0.1 * s, cos(a) * 0.1 * s], m = [x + cos(a) * l * 0.45, 0.5 + sin(a) * l * 0.45]; // prettier-ignore
    flat(o, [[x, 0.5], [m[0] - n[0], m[1] - n[1]], [cut(x + cos(a) * l), 0.5 + sin(a) * l], [m[0] + n[0], m[1] + n[1]]], 0.04 + i * 0.004, i % 2 ? '#8fc7a0' : '#b9dcae'); // prettier-ignore
  }
  o.box([0, 0.25, 0.03], [w, 0.5, 0.06], W('#33508c'));
}
/** a round arch of paint, a sun in it. r: half its width, y0 its foot, y1 where the round begins */
const niche = (o, x, r, y0, y1, k) => {
  const on = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  flat(o, [[x - r, y0], [x + r, y0], ...on(11, (i) => [x + cos((i * PI) / 10) * r, y1 + sin((i * PI) / 10) * r])], 0.008, k ? '#e8905a' : '#f3b0a0'); // prettier-ignore
  for (let i = 0; i < 8; i++) flat(o, [[-0.24, 0.33], [0, 0.74], [0.24, 0.33]].map(([t, q]) => [x + cos((i * PI) / 4 + t) * q * r, y1 - 0.16 * r + sin((i * PI) / 4 + t) * q * r]), 0.014, HUE.cream); // prettier-ignore
  flat(o, disc(x, y1 - 0.16 * r, 0.35 * r, 16), 0.02, k ? HUE.butter : C.teal);
};
export function fila(out, [w, h, d]) {
  const D = [-0.48, 0, 0.48, 2.3], wing = w / 2 - 1.45;
  for (const s of [-1, 1]) out.in(s * (w / 2 - wing / 2), 0, 0, 0, (o) => {
    shell(o, wing, h, d, { c: '#5f9fb8', holes: [D], parapet: 0.35, cap: C.stone });
    surround(o, D, 0.12, HUE.cream);
    doorIn(o, D, { n: 1, c: s > 0 ? '#b5483f' : '#e2a03e', glazed: 0.4, glow: '#ffdf9f' });
    for (const a of [-1, 1]) o.box([a * 1.24, 1.55, 0.045], [0.18, 3.1, 0.12], W(HUE.cream));
  });
  for (const s of [-1, 1]) out.in(s * (w / 2), 0, -d / 2, (s * PI) / 2, (o) => painted(o, d - 0.12, h - 0.25, s > 0 ? 1 : 0));
  // the side to the market: two large arches of paint over a dark foot
  for (const s of [-1, 1]) out.in(s * (w / 2 - wing / 2), 0, -d, PI, (o) => {
    niche(o, 0, 1.05, 0.75, 2.1, s > 0);
    o.box([0, 0.25, 0.03], [wing, 0.5, 0.06], W('#33508c'));
  });
  out.box([0, 3.62, -d / 2], [2.9, 1.46, d], { m: 'wall', c: '#5f9fb8', s: 'house' });
  out.box([0, 2.93, -d / 2], [3, 0.13, d + 0.12], W(HUE.cream));
  for (const s of [-1, 1]) out.in(s * 1.45, 0, -d / 2, -s * PI / 2, (o) => {
    for (let j = -4; j <= 4; j++) {
      const x = j * 0.44;
      flat(o, rect(x - 0.21, 0.32, x + 0.21, 0.74), 0.008, HUE.cream);
      flat(o, disc(x, 0.53, 0.18, 4), 0.012, j % 2 ? C.teal : C.coral);
      flat(o, disc(x, 0.53, 0.07, 8), 0.016, HUE.butter);
    }
    for (const x of [-0.875, 0.875]) niche(o, x, 0.62, 1.0, 1.9, x * s > 0);
    for (const x of [-1.75, 0, 1.75]) o.box([x, 1.43, 0.04], [0.12, 2.86, 0.12], W(C.cream));
  });
  out.box([0, 3.62, 0.062], [3.71, 0.69, 0.124], W(C.wood2));
  sign(out, 'mercado', 0, 3.62, 0.13, 3.75);
  sign(out, 'perro', -3.45, 1.55, 0.02, 0.42);
}
/** on the roofs: chairs, plants, the water tank and the gas every house here has up there */
export function roofs(out) {
  const y = G.papel.size[1];
  out.in(0, y, 0, 0, (o) => {
    chair(o, -13.6, 3.6, PI / 2, { c: '#e8705c' });
    table(o, -12.95, 4.25, { r: 0.28, h: 0.5, c: HUE.cream, square: 1 });
    stool(o, -13.9, 2.5, '#2f8583');
    const q = (x, z, r, h, c, k, e) => bush(o, x, pot(o, x, z, { r, h, c }) + k * 0.7, z, k, { hard: 1, ...e });
    q(-11.75, 4.5, 0.2, 0.36, '#c4673f', 0.27, { bloom: HUE.red });
    q(-13.7, -4.5, 0.2, 0.34, '#2f8583', 0.26, { bloom: HUE.pink });
    // the tank
    o.lathe([-14.35, 0.35, 1.9], [[0.42, 0], [0.45, 0.1], [0.45, 0.75], [0.3, 0.95], [0.16, 0.97], [0.16, 1.05], [0, 1.07]], { m: 'wall', c: '#6f7fa8', s: null, seg: 18 }); // prettier-ignore
    o.box([-14.35, 0.17, 1.9], [0.95, 0.34, 0.95], W('#d98a6a'));
    o.hard({ t: 'cyl', c: o.P(-14.35, 0.7, 1.9), r: 0.46, h: 0.7 }, { s: 'metal' });
  });
}
