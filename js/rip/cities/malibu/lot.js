// The car park: one arrives in it. Two rows of bays with a lane between them, over the low wall the sea, in the middle the way down. In the morning it is
// the living room of everybody who surfs: open backs, a board being waxed, suits hung up to dry, a tap for sandy feet, and today's waves as a picture.
import { HUE, tone, dice, beam, rect, disc, floorOn, cloth } from '../kit/draw.js';
import { railing } from '../kit/build.js';
import { crate } from '../kit/things.js';
import { C } from './look.js';
import { TOP, WALL, IN, REAR } from './plan.js';
import { boardUp, trestles } from './beach.js';
import { car } from './cars.js';
import { POST, POST2, POST3, bar } from './hut.js';
import { sandals, suit } from './left.js';
import { sign } from './signs.js';
const { PI, sin, max, min } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o });
/** the bays: their middle lies at x = 7.6 + 2.8 k. FRONT, BACK: the middle of a car. */
export const BAY = 2.8,
  FRONT = 18.0,
  BACK = 27.2;
const bay = (k) => 7.6 + BAY * k,
  RED = [C.white, HUE.red, HUE.red],
  SUN = [C.butter, C.teal, C.white],
  MINT = [C.mint, C.white, C.teal],
  ROSE = ['#ffb9a0', C.white, HUE.coral],
  DEEP = [C.blue, C.navy, C.white];
/** noses to the sea, k: which bay */
const ROW = [
  [-9, 'wagon', '#8fb8a4', {}],
  [-7, 'pickup', '#5f8fb8', { boards: [[-0.2, 2.6, RED]] }],
  [-6, 'sedan', '#e0b04a', {}],
  [-4, 'wagon', '#e8e4da', { wood: 1, boards: [[-0.38, 2.7, MINT], [0.3, 2.4, ROSE]] }],
  [-2, 'sedan', '#3f6a8c', { boards: [[0.1, 2.5, SUN]] }],
  [-1, 'pickup', '#d8533f', { bed: 1 }],
  [3, 'wagon', '#2f9a94', { wood: 1, gate: 1, boards: [[-0.42, 2.8, SUN], [0.2, 2.5, RED]] }],
]; // prettier-ignore
/** across the lane. way 1: they have driven in, -1: they have backed in */
const REST = [
  [-8, 'sedan', '#c9ccd0', 1, {}],
  [-6, 'wagon', '#6f3f4a', -1, { boards: [[0, 2.6, MINT]] }],
  [-5, 'sedan', '#8fb8a4', 1, {}],
  [-1, 'pickup', '#e8e4da', -1, {}],
  [0, 'sedan', '#a9a4b4', 1, { boards: [[0.15, 2.4, ROSE]] }],
  [1, 'wagon', '#d8533f', -1, { wood: 1, boards: [[-0.35, 2.7, DEEP], [0.32, 2.5, SUN]] }],
  [3, 'sedan', '#e8d9a8', 1, { boards: [[-0.1, 2.6, RED]] }],
]; // prettier-ignore
export function parked(out) {
  for (const [k, kind, c, o] of ROW) out.in(bay(k), TOP, FRONT, PI / 2, (q) => car(q, { c, kind, ...o }));
  for (const [k, kind, c, way, o] of REST) out.in(bay(k), TOP, BACK, (way * PI) / 2, (q) => car(q, { c, kind, ...o }));
  // and those farther along, nobody gets there
  const r = dice(6),
    K = ['#d8533f', '#e8e4da', '#5f8fb8', '#3f4a66', '#c9ccd0', '#8fb8a4', '#e0b04a', '#a9a4b4', '#6f3f4a'],
    kinds = ['sedan', 'wagon', 'sedan', 'pickup', 'wagon'],
    one = (x, z, rot, i) => out.in(x, TOP, z, rot, (q) => car(q, { c: K[i % 9], kind: kinds[i % 5], far: 1 }));
  for (let k = -24; k < 29; k++) {
    const x = bay(k);
    if (Math.abs(x) < 21) continue;
    if (r() < 0.62) one(x, BACK, (r() < 0.5 ? 1 : -1) * (PI / 2), Math.abs(k) * 2 + 1);
    if (x > 21 && r() < 0.8) one(x, FRONT, PI / 2, Math.abs(k) * 4 + 2);
  }
  for (const [x, z, a, i] of [[-34, 32.8, PI, 0], [22, 35.9, 0, 3], [46, 32.9, PI, 7]]) one(x, z, a, i); // prettier-ignore
}
/** what is painted on the ground, half worn off */
export function lines(out) {
  // over the patches and cracks (left.js, ground), under the sand
  const y = TOP + 0.028,
    r = dice(44),
    worn = (x0, z0, x1, z1, c = '#e9dfd2') => {
      // a line that wheels have rubbed away here and there
      const n = Math.max(1, Math.round((z1 - z0 + x1 - x0) / 1.2)), along = x1 - x0 > z1 - z0; // prettier-ignore
      for (let i = 0; i < n; i++) {
        const [a, b] = [i / n + r() * 0.03, (i + 1) / n - r() * r() * 0.05];
        floorOn(out, along ? rect(x0 + (x1 - x0) * a, z0, x0 + (x1 - x0) * b, z1) : rect(x0, z0 + (z1 - z0) * a, x1, z0 + (z1 - z0) * b), r() < 0.3 ? tone(c, -0.1) : c, y); // prettier-ignore
      }
    };
  for (let k = -23; k < 28; k++) {
    const x = bay(k) + BAY / 2;
    worn(x - 0.05, WALL + 1.2, x + 0.05, FRONT + 2.5);
    if (x < IN[0] - 0.2 || x > IN[1] + 0.2) worn(x - 0.05, BACK - 2.5, x + 0.05, REAR - 0.3);
  }
  // the way down to the beach: broad stripes, right across the lane
  // a hundred thousand feet and wheels have gone over them: what is left are flakes, least of it where the cars drive
  for (let i = 0; i < 12; i++) {
    const z = WALL + 1.5 + i * 0.86, lane = z > 20.6 && z < 24.8; // prettier-ignore
    for (let j = 0; j < 9; j++) {
      if (r() < (lane ? 0.42 : 0.16)) continue;
      const u = 12.0 + j * 0.267, [a, b, c, d] = [r() * 0.1, r() * 0.1, r() * 0.13, r() * 0.13]; // prettier-ignore
      floorOn(out, [[u + a * 0.5, z + c], [u + 0.262 - b * 0.6, z + d * 0.7], [u + 0.25 - a * 0.5, z + 0.42 - c * 0.8], [u + 0.13, z + 0.42 - r() * 0.05], [u + b * 0.5, z + 0.41 - d]], tone('#cfc2bf', -0.12 * r()), y); // prettier-ignore
    }
  }
  // sand: in long tongues from the steps and under the wall, thin in the lane, a drift at every wheel
  // tongues, as the wind from the sea draws them out: a few that lie into each other, pointed at both ends
  const heap = (x, z, a, b) => {
    for (let i = 0; i < 5; i++) {
      const L = max(a, b) * (0.45 + 0.5 * r()), w = min(a, b) * (0.16 + 0.3 * r()), t = (a > b ? PI / 2 : 0) + 0.24 + (r() - 0.5) * 0.3, X = x + (r() - 0.5) * a * 1.1, Z = z + (r() - 0.5) * b * 1.1, k = r() * 6; // prettier-ignore
      const rim = Array.from({ length: 18 }, (_, n) => { const q = (n / 18) * 2 * PI, u = Math.cos(q) * L, v = sin(q) * w * (1 - 0.55 * Math.cos(q)) * (0.85 + 0.3 * sin(q * 3 + k)); return [X + u * sin(t) + v * Math.cos(t), Z + u * Math.cos(t) - v * sin(t)]; }); // prettier-ignore
      floorOn(out, rim.reverse(), '#d3c0a8', y + 0.014 + i * 0.0002);
    }
  };
  for (const [x, z, a, b] of [[12.6, 15.6, 1.7, 0.8], [13.5, 17.6, 0.5, 1.5], [12.3, 19.4, 0.4, 1.2], [13.9, 21.4, 0.35, 1.0], [9.9, 15.6, 1.4, 0.4], [16.7, 15.5, 1.6, 0.36], [2.2, 15.5, 2.3, 0.4], [-5.2, 15.5, 2.6, 0.4], [-14.5, 15.6, 3.0, 0.5], [-8.2, 21.7, 2.6, 0.4], [5.6, 24.3, 3.0, 0.36], [18.2, 23.6, 1.6, 0.4], [-16.0, 23.6, 2.4, 0.4], [19.5, 17.5, 0.5, 1.7]]) heap(x, z, a, b); // prettier-ignore
  // wet feet, from the shower round the wagon's nose to the steps, drier with every step
  const W0 = [[17.7, 15.75], [16.6, 15.32], [15.6, 15.75], [14.6, 16.1], [13.7, 15.7], [13.0, 15.0]]; // prettier-ignore
  for (let i = 0, n = 13; i < n; i++) {
    const t = (i / n) * (W0.length - 1), j = t | 0, [p, q] = [W0[j], W0[j + 1]], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz), s = i % 2 ? 0.1 : -0.1; // prettier-ignore
    const X = p[0] + dx * (t - j) - (dz / l) * s, Z = p[1] + dz * (t - j) + (dx / l) * s, c = tone('#5f5a78', 0.035 * i); // prettier-ignore
    for (const [e, a, b] of [[-0.075, 0.034, 0.045], [0.04, 0.045, 0.062]]) floorOn(out, disc(0, 0, 1, 8).map(([u, v]) => [X + (dx / l) * (e + v * b) - (dz / l) * u * a, Z + (dz / l) * (e + v * b) + (dx / l) * u * a]), c, y + 0.02); // prettier-ignore
  }
  // arrows of the lane, and of the way in
  const arrow = (x, z, dx, dz, k = 1) => {
    const p = (u, v) => [x + (dx * u + dz * v) * k, z + (dz * u - dx * v) * k];
    let P = [[-1.2, -0.12], [0.3, -0.12], [0.3, -0.42], [1.25, 0], [0.3, 0.42], [0.3, 0.12], [-1.2, 0.12]].map(([u, v]) => p(u, v)); // prettier-ignore
    floorOn(out, P, '#e9dfd2', y);
  };
  arrow(-9.5, 22.7, -1, 0), arrow(7.4, 23.6, 1, 0), arrow(-0.9, 27.6, 0, -1), arrow(2.1, 27.4, 0, 1);
  for (const x of [-30, 34, 52]) arrow(x, 22.7, x > 0 ? 1 : -1, 0);
  // the way in: the ground goes on to the highway
  floorOn(out, [[IN[0], REAR - 0.1], [IN[1], REAR - 0.1], [IN[1] + 1.4, 31.3], [IN[0] - 1.4, 31.3]], C.lot, y + 0.004); // prettier-ignore
  worn((IN[0] + IN[1]) / 2 - 0.06, REAR - 3.6, (IN[0] + IN[1]) / 2 + 0.06, REAR - 0.2, '#ffcf5a');
}
/** (Not solid: EDGE ends a body's width before all of it. Else a vault begins there and is cut off.) What keeps the road out: posts with a rope, a striped bar across the way in, and a rail at both ends */
export function rails(out) {
  const z = REAR + 0.22,
    row = (x0, x1) => {
      const n = Math.round((x1 - x0) / 2.1), d = (x1 - x0) / n; // prettier-ignore
      for (let i = 0; i <= n; i++) {
        const x = x0 + i * d;
        beam(out, [x - 0.08, TOP, z - 0.08], [x + 0.08, TOP + 0.7, z + 0.08], C.wood);
        if (i < n) out.tube([[x, TOP + 0.62, z], [x + d / 2, TOP + 0.5, z], [x + d, TOP + 0.62, z]], 0.03, W('#d9c6a8', { seg: 5 })); // prettier-ignore
      }
    };
  row(-20.9, IN[0] - 0.35), row(IN[1] + 0.35, 20.9);
  // the bar: it is down, the car park is full. Its short end is a crate of stones
  const [a, b] = [IN[0] - 0.35, IN[1] + 0.35];
  beam(out, [b - 0.2, TOP, z - 0.2], [b + 0.2, TOP + 1.05, z + 0.2], C.teal, { cap: tone(C.teal, 0.3) });
  for (let i = 0; i < 9; i++) { const l = (b - a) / 9; beam(out, [a + i * l, TOP + 0.88, z - 0.06], [a + (i + 1) * l, TOP + 1.0, z + 0.06], i % 2 ? C.white : HUE.red); } // prettier-ignore
  beam(out, [b + 0.2, TOP + 0.8, z - 0.14], [b + 0.62, TOP + 1.08, z + 0.14], POST3);
  for (const x of [-20.9, 20.9]) out.in(x, TOP, 22.3, PI / 2, (q) => railing(q, -7.5, 7.5, 0, 0, { c: C.teal, h: 1.0, pitch: 0.3, solid: 0 })); // prettier-ignore
  // far behind them something solid all the same, for whoever counts where one can go
  out.hardBox([0, TOP + 0.6, 32], [47, 1.2, 0.2], { s: 'post' });
  for (const x of [-23.4, 23.4]) out.hardBox([x, TOP + 0.6, 23.4], [0.2, 1.2, 17.4], { s: 'post' });
}
/** somebody's morning, from the van to the open wagon */
export function living(out) {
  const y = TOP;
  // the board that is being waxed, and what one needs for it
  trestles(out, 10.45, 20.75, 2.5, [C.butter, HUE.red, C.white], { y, hard: 0.36 });
  out.box([11.05, y + 0.86, 20.68], [0.13, 0.05, 0.09], W('#fbeef0', { yaw: 0.4 })); // prettier-ignore
  crate(out, 9.2, 21.45, 0.4, 0.34, 0.4, { c: '#a5705a', y });
  // ---- the open wagon: a crate of oranges, a blanket, fins, a flask, a second suit
  out.in(16.0, TOP, FRONT, PI / 2, (q) => {
    const f = 0.57;
    out.steam ||= [];
    for (const [z, c, h] of [[-0.42, '#e8a05a', 0.2], [0.4, C.teal, 0.26]]) q.box([-1.62, f + h / 2, z], [0.42, h, 0.5], W(c, { cap: tone(c, 0.25) })); // prettier-ignore
    for (let i = 0; i < 7; i++) q.ball([-1.72 + (i % 3) * 0.12, f + 0.22, -0.56 + ((i / 3) | 0) * 0.13], 0.06, W(i % 3 ? '#ff9a3c' : '#ffb04e', { seg: 8, rings: 5 })); // prettier-ignore
    cloth(q, [[-2.17, f + 0.02, 0.1], [-2.17, f + 0.02, -0.12 - 0.5], [-2.24, f - 0.32, -0.12 - 0.5], [-2.24, f - 0.32, 0.1]], HUE.butter, { amp: 0.02, n: [3, 2] }); // prettier-ignore
    q.box([-2.02, f + 0.03, -0.26], [0.36, 0.05, 0.7], W(HUE.butter));
    q.lathe([-2.02, f, 0.34], [[0.045, 0], [0.045, 0.2], [0.035, 0.23], [0.04, 0.29], [0, 0.29]], W('#c9304a', { seg: 9 }));
  });
  // suits over the wall and a rail to dry: they look like somebody very tired
  for (const [x, c, c2] of [[16.35, '#2f3558', C.teal], [17.15, '#3a2f4e', HUE.coral]]) out.in(x, TOP - 0.18, WALL + 0.32, 0, (q) => suit(q, c, c2, 0.62)); // prettier-ignore
  // ---- the shower: a post, a rose above, a tap below for feet, a grid of boards, a puddle that runs to the wall
  out.in(18.25, y, WALL + 0.36, 0, (q) => {
    q.rod([0, 0, 0], [0, 2.25, 0], 0.05, { ...W(C.blue3, { seg: 8 }), s: 'post' });
    q.rod([0, 2.22, 0], [0, 2.16, 0.36], 0.035, W(C.blue3, { seg: 7 })), q.lathe([0, 2.03, 0.38], [[0.13, 0], [0.1, 0.05], [0.03, 0.12], [0, 0.12]], W('#e9e2ea', { seg: 10 })); // prettier-ignore
    q.box([0, 1.12, 0.07], [0.17, 0.05, 0.05], W(HUE.red)), q.rod([0, 0.42, 0.02], [0, 0.4, 0.2], 0.025, W('#e9e2ea', { seg: 6 }));
    for (let i = 0; i < 6; i++) q.box([-0.42 + i * 0.168, 0.03, 0.46], [0.13, 0.05, 0.78], W(i % 2 ? C.deck : C.deck3));
    floorOn(q, disc(-0.2, 1.16, 0.56, 11, 0.24), '#7f9ab8', 0.012), floorOn(q, disc(-0.3, 1.12, 0.26, 9, 0.09), '#cfe6ee', 0.016); // prettier-ignore
  });
  sandals(out, 17.8, 16.1, 0.5, HUE.cobalt, 1.1, y), sandals(out, 18.7, 16.35, -0.3, HUE.pink, 0.75, y, 1);
  // ---- the waves of today, drawn every morning by whoever is here first
  out.in(14.72, y, 16.7, -PI / 2, (q) => {
    for (const s of [-1, 1]) bar(q, [s * 0.62, 0, 0.12], [s * 0.56, 1.95, -0.08], 0.035, POST);
    bar(q, [0, 0, -0.55], [0, 1.7, -0.08], 0.03, POST2);
    q.box([0, 1.2, 0.0], [1.3, 1.24, 0.05], { m: 'wall', c: POST, s: 'wood', pitch: -0.08 });
    sign(q, 'waves', 0, 1.2, 0.075, 1.2);
    q.span([-0.5, 0.5, 0.03], [0.5, 0.54, 0.15], W(C.wood));
    for (let i = 0; i < 4; i++) q.box([-0.3 + i * 0.13, 0.56, 0.09], [0.08, 0.03, 0.025], W([C.white, HUE.butter, '#7fd0e6', '#ff9f8a'][i]));
  });
  // boards that lean on the low wall and wait
  [[0.67, 2.2, SUN, 0.1], [1.31, 1.95, ROSE, -0.08]].forEach(([x, l, k, r]) => boardUp(out, x, TOP, WALL + 0.62, 0, l, k, { lean: 0.16, sunk: 0, roll: r, s: 'board' })); // prettier-ignore
  // ---- the quiet end: a chair that looks at the sea over the wall, an old blanket
  out.in(-17.6, y, 16.6, PI, (q) => {
    for (const s of [-0.26, 0.26]) q.rod([s, 0, 0.26], [s, 0.82, -0.3], 0.017, W(POST3, { seg: 5 })), q.rod([s, 0, -0.28], [s, 0.46, 0.26], 0.017, W(POST3, { seg: 5 })); // prettier-ignore
    const L = [[0.44, 0.26], [0.33, 0], [0.42, -0.14], [0.82, -0.3]];
    for (let i = 0; i < 3; i++) q.poly([[-0.25, ...L[i]], [0.25, ...L[i]], [0.25, ...L[i + 1]], [-0.25, ...L[i + 1]]], W(C.teal, { two: 1, back: C.teal2 })); // prettier-ignore
  });
  crate(out, -18.35, 16.5, 0.36, 0.34, 0.36, { c: '#c98a4c', y });
}
