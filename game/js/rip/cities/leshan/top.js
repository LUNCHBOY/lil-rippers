// The top of the cliff: the terraces on both sides of the head, the pagoda, the way round behind it, and the temple court with its old ginkgo.
import { paving, circle } from '../kit/ground.js';
import { signer, flat, rect, floorOn, cable, disc } from '../kit/draw.js';
import { bench, table, stool } from '../kit/things.js';
import { crag, fern, tuft, vines, boulder, hash, grid, noise } from './rock.js';
import { rail, steps, roof, stoneLamp, red, column, tone, mix, beam, pool, dice, sit } from './bits.js';
import { bamboo, pad, bloom, tub } from './grow.js';
import { offering, board, parapet } from './ways.js';
import { C } from './look.js';
import { SIGNS } from './signs.js';
import { Y, WEST, TOPEAST as EASTT, COURT as Q, HALL, PAGODA, POND, TREE, HIDE, TURN, laneZ } from './plan.js';
const { sin, cos, abs, max, min, PI, floor, round } = Math,
  sign = signer(SIGNS),
  leaves = (out, x, z, a, b, y, c, n, seed) => {
    // fallen leaves: a few flat dabs, close together where the wind leaves them
    const r = dice(seed);
    for (let i = 0; i < n; i++) {
      const t = r() * 6.3,
        k = Math.sqrt(r()),
        X = x + cos(t) * a * k,
        Z = z + sin(t) * b * k,
        s = 0.1 + 0.1 * r(),
        e = r() * 6.3;
      floorOn(out, [0, 1, 2, 3].map((j) => [X + cos(e + j * 1.57) * s * (j % 2 ? 0.5 : 1), Z + sin(e + j * 1.57) * s * (j % 2 ? 0.5 : 1)]), i % 3 ? c : tone(c, 0.2), y + 0.02 + 0.0031 * (i % 9)); // prettier-ignore
    }
  };
export function ground(out) {
  const y = Y.t,
    plate = (x0, z0, x1, z1, c = C.earth, h = y) => out.poly([[x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0]], { m: 'ground', c, s: 'earth' }); // prettier-ignore
  // earth, with moss coming in from every edge
  plate(-27, -22, -11.2, -2.7, C.moss);
  // as far as the rock under it goes
  out.poly([[11.2, 1.9], [13.6, 2.1], [17.3, -0.5], [17.6, -1.4], [24.2, -1.3], [24.2, -23], [11.2, -23]].map(([a, b]) => [a, y, b]), { m: 'ground', c: C.moss, s: 'earth' }); // prettier-ignore
  plate(-11.3, -19, 11.3, -14.8, C.moss);
  // paved ways: west, behind the head, east
  paving(out, -24.6, -13.4, -14.7, -3.1, { w: 0.92, l: 0.92, a: 1, half: 1, joint: C.joint, gap: 0.03, y: y + 0.004, cs: C.flag, seed: 21 });
  paving(out, -20, -18.4, 20.2, -15.4, { w: 0.98, l: 0.76, half: 1, joint: C.joint, gap: 0.03, y: y + 0.006, cs: C.flag, seed: 22 });
  paving(out, -20, -15.4, -14.7, -13.4, { w: 0.92, l: 0.92, half: 1, joint: C.joint, gap: 0.03, y: y + 0.005, cs: C.flag, seed: 23 });
  paving(out, 14.7, -15.4, 23.3, -2.4, { w: 0.92, l: 0.92, half: 1, joint: C.joint, gap: 0.03, y: y + 0.005, cs: C.flag, seed: 24 });
  floorOn(out, [[20.2, -18.4], [24, -20.4], [24, -17], [21.5, -15.4], [20.2, -15.4]], C.step2, y + 0.007);
  // the edge of the cliff over the niche: rock, ferns, and the rail well back from it
  crag(out, [[-12, -14.9], [12, -14.9]], { y0: 0, y1: y, seed: 31, dip: 4, amp: 0.7, w: 1.9, moss: 0.8 });
  rail(out, [[-14.5, y, -2.9], [-14.5, y, -15.1], [14.5, y, -15.1], [14.5, y, -1.6], [23.7, y, -1.6], [23.7, y, -15.8]], { h: 1.12, step: 1.9 });
  rail(out, [[TURN.xb + TURN.land + 0.1, y, -2.85], [-14.5, y, -2.9]], { h: 1.12, step: 1.9 });
  const r = dice(5);
  for (let i = 0; i < 30; i++) {
    const t = i / 30,
      side = i % 3,
      [x, z] = side === 0 ? [-13 + r() * 1.1, -3 - t * 12] : side === 1 ? [13 - r() * 1.1, -2 - t * 13] : [-11 + t * 22, -14.95 - r() * 0.1]; // prettier-ignore
    if (abs(x) < 7 && side === 2) fern(out, x, y, z, 0.35, { seed: i });
    else r() < 0.55 ? fern(out, x, y, z, 0.5 + 0.3 * r(), { seed: i }) : tuft(out, x, y, z, 0.35 + 0.25 * r(), { n: 2, dabs: 0, m: 'thin', seed: i }); // prettier-ignore
  }
}
export function west(out) {
  const y = Y.t;
  // a table with a game of xiangqi that has been going on since breakfast
  out.in(-20.2, y, -7.4, 0.3, (q) => {
    q.lathe([0, 0, 0], [[0.2, 0], [0.3, 0.08], [0.2, 0.2], [0.24, 0.6], [0.62, 0.68], [0.62, 0.77], [0.01, 0.78]], { m: 'wall', c: C.flag[0], s: null, seg: 14 }); // prettier-ignore
    q.hard({ t: 'cyl', c: q.P(0, 0.39, 0), r: 0.6, h: 0.39 }, { s: 'stone' });
    q.poly([[-0.36, 0.786, 0.4], [0.36, 0.786, 0.4], [0.36, 0.786, -0.4], [-0.36, 0.786, -0.4]], { m: 'thin', c: C.pale2, s: null });
    for (let i = 0; i < 9; i++) q.poly([[-0.33 + i * 0.0825 - 0.004, 0.79, 0.36], [-0.33 + i * 0.0825 + 0.004, 0.79, 0.36], [-0.33 + i * 0.0825 + 0.004, 0.79, -0.36], [-0.33 + i * 0.0825 - 0.004, 0.79, -0.36]], { m: 'thin', c: C.wood, s: null }); // prettier-ignore
    for (let i = 0; i < 10; i++) if (i !== 5) q.poly([[-0.33, 0.79, -0.36 + i * 0.08 + 0.004], [0.33, 0.79, -0.36 + i * 0.08 + 0.004], [0.33, 0.79, -0.36 + i * 0.08 - 0.004], [-0.33, 0.79, -0.36 + i * 0.08 - 0.004]], { m: 'thin', c: C.wood, s: null }); // prettier-ignore
    const p = dice(8);
    for (let i = 0; i < 15; i++) q.lathe([-0.33 + floor(p() * 9) * 0.0825, 0.792, (i % 2 ? 1 : -1) * (0.04 + floor(p() * 5) * 0.08)], [[0.036, 0], [0.036, 0.022], [0.001, 0.024]], { m: 'thin', c: i % 2 ? '#e8c088' : C.cream, s: null, seg: 7 }); // prettier-ignore
  });
  for (const [a, b] of [[-18.95, -7.02], [-21.45, -7.78], [-20.5, -6.4], [-19.9, -8.4]]) { out.lathe([a, y, b], [[0.17, 0], [0.24, 0.12], [0.24, 0.32], [0.18, 0.44], [0.01, 0.45]], { m: 'wall', c: C.flag[2], s: null, seg: 9 }); out.hard({ t: 'cyl', c: out.P(a, y + 0.22, b), r: 0.23, h: 0.22 }, { s: 'stone' }); } // prettier-ignore
  sit(out, y, -15.3, -7.2, PI / 2, { back: 0, w: 1.8, c: C.wood2 });
  sit(out, y, -15.3, -11.4, PI / 2, { back: 0, w: 1.8, c: C.wood2 });
  stoneLamp(out, -15.2, y, -3.6, 1.1);
  stoneLamp(out, -21.6, y, -13.0, 1.1);
  board(out, 'head', -16.6, y, -14.4, 0.5, 1.6);
  tub(out, -23.6, y, -9.2, 1.1, C.blue, { bloom: C.gold2 });
  tub(out, -24.65, y, -6.4, 1.1, '#7a4a3c', { bloom: C.gold2 });
  board(out, 'stairs', -20.1, y, -3.35, PI, 1.5);
  // the bank that closes it: rock, and bamboo over it. Too high to get up from the wall of the temple
  crag(out, [[-27, -16.6], [-22.4, -19.2], [-13.3, -20.4]], { y0: y - 0.3, y1: y + 6.3, seed: 33, amp: 0.9, w: 1.4, moss: 0.8 });
  out.poly([[-30, y + 6.2, -17], [-22.4, y + 6.2, -19.4], [-13.2, y + 6.2, -20.6], [-13.2, y + 8.5, -40], [-34, y + 9.5, -40]], { m: 'ground', c: C.leaf, s: 'earth', two: 1 }); // prettier-ignore
  bamboo(out, -20, y + 6.4, -22.6, 5.6, 1.9, 34, 7.5, 3);
  bamboo(out, -24.4, y, -15.2, 1.1, 1.3, 12, 7, 4, { hard: 1 });
  for (const [x, z, k] of [[-25.2, -11.4, 0.8], [-25.4, -6.8, 0.6], [-14.4, -19.8, 0.7], [-22.8, -17.6, 0.9], [-25.0, -3.4, 0.5]]) fern(out, x, y, z, k, { seed: z }); // prettier-ignore
  leaves(out, -22.4, -14.8, 3, 1.8, y, '#c9b860', 26, 9);
}
export function eastTop(out) {
  const y = Y.t,
    { x, z, w } = PAGODA;
  pagoda(out, x, y, z, w);
  stoneLamp(out, 15.4, y, -2.4, 1.1);
  stoneLamp(out, 15.3, y, -19.3, 1.1);
  sit(out, y, 16.9, -2.4, 0, { back: 0, w: 1.8, c: C.wood2 });
  board(out, 'pagoda', 16.4, y, -4.4, -0.5, 1.3);
  tub(out, 22.9, y, -3.0, 1.1, C.blue, { bloom: C.gold2 });
  crag(out, [[13.3, -20.4], [18.6, -20.9], [22.6, -21.4], [23.2, -24]], { y0: y - 0.3, y1: y + 6.3, seed: 35, amp: 0.9, w: 1.4, moss: 0.8 });
  out.poly([[13.2, y + 6.2, -20.6], [18.6, y + 6.2, -21.1], [22.6, y + 6.2, -21.6], [23.0, y + 6.2, -25], [23, y + 8, -40], [13.2, y + 8.5, -40]], { m: 'ground', c: C.leaf, s: 'earth', two: 1 }); // prettier-ignore
  bamboo(out, 18, y + 6.4, -23.6, 4.6, 1.7, 28, 7.2, 5);
  // where the old planks come up: a gap in the rail, and a basket somebody has put down in the shade behind the tower
  board(out, 'closed', 22.6, y, -18.9, -0.9, 1.0);
  out.in(HIDE.x, y, HIDE.z, 0.4, (q) => {
    q.lathe([0, 0, 0], [[0.26, 0], [0.36, 0.2], [0.38, 0.34], [0.34, 0.34], [0.3, 0.16], [0.01, 0.1]], { m: 'wall', c: C.bamboo, s: null, seg: 11 });
    const r = dice(4);
    for (let i = 0; i < 13; i++) q.ball([(r() - 0.5) * 0.44, 0.27 + r() * 0.1, (r() - 0.5) * 0.44], 0.075, { m: 'wall', c: i % 4 ? '#f0a53c' : '#e58a34', s: null, seg: 6 }); // prettier-ignore
    for (let i = 0; i < 4; i++) q.poly([[-0.1 + i * 0.09, 0.4, 0], [0, 0.44, 0.1], [0.12 - i * 0.05, 0.4, 0.2], [0, 0.39, 0.1]], { m: 'thin', c: C.fern, s: null, two: 1 }); // prettier-ignore
  });
  boulder(out, 23.0, y, -16.7, 0.7, 0.6, 0.75, 9, { moss: 1 });
  for (const [a, b, k] of [[14.9, -17.9, 0.6], [22.2, -20.6, 0.9], [16.8, -20.2, 0.8], [23.2, -13.0, 0.5], [15.0, -5.6, 0.4]]) fern(out, a, y, b, k, { seed: a }); // prettier-ignore
}
/** a tower of brick with thirteen roofs close over each other, each a little narrower. Its corners look between the four winds: here it stands square */
function pagoda(out, x, y, z, w) {
  out.in(x, y, z, 0, (q) => {
    const R = Math.SQRT1_2;
    q.box([0, 0.25, 0], [w + 1.7, 0.5, w + 1.7], { m: 'wall', c: C.step2, s: 'stone' });
    q.box([0, 0.62, 0], [w + 0.9, 0.24, w + 0.9], { m: 'wall', c: C.step, s: 'stone' });
    const rings = [[w * 0.5, 0.74, C.brick], [w * 0.49, 3.7, C.brick]];
    let h = 3.7,
      a = w * 0.49;
    for (let i = 0; i < 13; i++) {
      const out0 = 0.42 - i * 0.012,
        st = i < 1 ? 0.62 : 0.42,
        na = w * 0.49 * (1 - 0.0028 * (i + 1) ** 2 * 1.0 - 0.012 * (i + 1));
      rings.push([a + out0 * 0.45, h + 0.1, C.brick], [a + out0, h + 0.22, C.lime], [a + out0 + 0.05, h + 0.3, C.tile2], [na, h + 0.48, C.tile], [na, h + 0.48 + st, i % 2 ? '#c46e52' : C.brick]); // prettier-ignore
      h += 0.48 + st;
      a = na;
    }
    // a lathe with four sides, turned so that its faces look north, south, east and west
    q.in(0, 0, 0, PI / 4, (t) => t.lathe([0, 0, 0], rings.map(([r, v, c]) => [r / R, v, c]), { m: 'wall', c: C.brick, s: null, seg: 4, hardSeg: 4 })); // prettier-ignore
    q.box([0, 4, 0], [w * 0.98, 8, w * 0.98], { m: 'wall', c: C.brick, s: 'stone', skip: 'xXyYzZ' });
    q.lathe([0, h, 0], [[a * 0.9, 0], [a * 0.5, 0.3], [0.5, 0.42], [0.62, 0.7], [0.3, 1.0], [0.44, 1.2], [0.2, 1.5], [0.28, 1.68], [0.1, 1.95], [0.02, 2.7]], { m: 'wall', c: C.brass, s: null, seg: 10 }); // prettier-ignore
    // on each side a low arch; on the south one can see a lamp
    for (let s = 0; s < 4; s++)
      q.in(0, 0, 0, (s * PI) / 2, (t) => {
        const z1 = w * 0.5 + 0.012,
          arch = (k, y1) => [[-k, 0.76], [k, 0.76], [k, y1], [k * 0.7, y1 + k * 0.62], [0, y1 + k * 0.9], [-k * 0.7, y1 + k * 0.62], [-k, y1]];
        flat(t, arch(0.78, 2.0), z1 - 0.004, C.lime);
        flat(t, arch(0.58, 2.0), z1 + 0.002, s ? C.deep : '#7a3a34');
        if (!s) t.poly(arch(0.46, 1.9).map(([a, b]) => [a, b + 0.02, z1 + 0.008]), { m: 'glow', c: '#d9813e', s: null }); // prettier-ignore
        for (const e of [-1, 1]) flat(t, rect(e * 1.55 - 0.2, 1.4, e * 1.55 + 0.2, 2.3), z1 - 0.003, tone(C.brick, -0.3));
        for (let i = 1; i < 11; i += 2) flat(t, rect(-0.17, 4.05 + i * 0.905, 0.17, 4.35 + i * 0.905), w * 0.49 * (1 - 0.0028 * i * i - 0.012 * i) + 0.03, C.deep); // prettier-ignore
      });
    for (const [a1, b1] of [[-1, -1], [1, -1], [1, 1], [-1, 1]])
      for (const [k, v] of [[0.95, 3.98], [0.82, 9.4]]) q.lathe([a1 * (w * 0.5 * k + 0.42), v - 0.34, b1 * (w * 0.5 * k + 0.42)], [[0.1, 0], [0.09, 0.12], [0.03, 0.22], [0.01, 0.3]], { m: 'metal', c: C.brass, s: null, seg: 6 }); // prettier-ignore
    for (const [a1, b1, r1] of [[-2.6, 2.6, 0.5], [2.7, 2.5, 0.4], [2.6, -2.6, 0.5]]) fern(q, a1, 0.02, b1, r1, { seed: a1 });
  });
}
// ---------- the temple
/** a wall of the colour temples have here, with tiles on top. a, b: [x, z] */
function ochre(out, a, b, h = 2.7, holes = []) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]),
    yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
  out.in((a[0] + b[0]) / 2, Y.c - 0.6, (a[1] + b[1]) / 2, yaw, (q) => {
    q.box([0, h / 2, 0], [L, h, 0.34], { m: 'wall', c: C.ochre, s: 'stone', skip: 'yY' });
    q.box([0, 0.45, 0], [L + 0.04, 0.9, 0.42], { m: 'wall', c: C.step2, s: null, skip: 'y' });
    for (const s of [-1, 1]) {
      q.poly((s > 0 ? (p) => p : (p) => p.reverse())([[-L / 2, h - 0.08, s * 0.46], [L / 2, h - 0.08, s * 0.46], [L / 2, h + 0.26, 0], [-L / 2, h + 0.26, 0]]), { m: 'wall', c: C.tile, s: null }); // prettier-ignore
      q.poly((s > 0 ? (p) => p : (p) => p.reverse())([[-L / 2, h - 0.2, s * 0.44], [L / 2, h - 0.2, s * 0.44], [L / 2, h - 0.08, s * 0.46], [-L / 2, h - 0.08, s * 0.46]]), { m: 'thin', c: C.ridge, s: null }); // prettier-ignore
      const n = round(L / 0.42);
      for (let i = 0; i < n; i++) { const x = -L / 2 + ((i + 0.5) * L) / n; q.rod([x, h - 0.05, s * 0.47], [x, h + 0.27, 0], 0.05, { m: 'thin', c: C.tile2, s: null, seg: 4, open: 1 }); } // prettier-ignore
      // rain and the shade of leaves have left their marks on it
      for (let i = 0; i < L / 1.6; i++) { const x = -L / 2 + 0.5 + hash(i, s + 2, L * 3) * (L - 1), k = 0.3 + 0.5 * hash(i, 3); q.poly((s > 0 ? (p) => p : (p) => p.reverse())([[x - k, 0.92, s * (0.176 + (i % 4) * 0.004)], [x + k, 0.92, s * (0.176 + (i % 4) * 0.004)], [x + k * 0.6, 1.2 + k * 0.8, s * (0.176 + (i % 4) * 0.004)], [x - k * 0.2, 1.1 + k * 1.3, s * (0.176 + (i % 4) * 0.004)]]), { m: 'mark', c: i % 2 ? '#c98a3c' : '#eab860', s: null }); } // prettier-ignore
    }
    q.rod([-L / 2, h + 0.28, 0], [L / 2, h + 0.28, 0], 0.09, { m: 'wall', c: C.ridge, s: null, seg: 6 });
  });
}
export function court(out) {
  const y = Y.c,
    { x0, x1, z0, z1 } = Q;
  out.span([x0 - 0.4, y - 1, z0 - 1], [x1 + 0.4, y, z1], { m: 'ground', c: C.flag[1], s: 'stone', skip: 'xXzy' });
  flat(out, rect(x0, Y.t, x1, y), z1 + 0.004, C.step2);
  paving(out, x0, -29.4, x1, z1 - 0.3, { w: 1.0, l: 1.0, joint: C.joint, gap: 0.03, y: y + 0.004, cs: [C.flag[0], C.flag[2], C.flag[1], C.flag[2]], seed: 41 });
  floorOn(out, rect(-1.2, -29, 1.2, z1), tone(C.step, 0.16), y + 0.012);
  // the gate: three steps, red posts, a roof with bowed corners
  steps(out, z1 + 1.0, z1, Y.t, y, -2.0, 2.0, 3, { z: 1 });
  ochre(out, [x0, z1], [-2.3, z1]);
  ochre(out, [2.3, z1], [x1, z1]);
  ochre(out, [x0, z0], [x0, z1]);
  ochre(out, [x1, z1], [x1, z0]);
  ochre(out, [x1, z0], [x0, z0], 3.4);
  for (const s of [-1, 1]) {
    column(out, s * 2.0, y, z1 + 0.32, 3.1, 0.15);
    column(out, s * 2.0, y, z1 - 0.62, 3.1, 0.15);
    red(out, s * 1.42, y + 2.55, z1 + 0.5, 1.1);
    out.box([s * 2.0, y + 1.6, z1 - 0.15], [0.12, 3.2, 0.8], { m: 'wall', c: C.post2, s: 'wood' });
    sign(out, s < 0 ? 'peace' : 'rain', s * 2.0, y + 1.72, z1 + 0.49, 0.26, { board: C.beam, t: 0.03, edge: 0.03 });
  }
  beam(out, [-2.5, y + 2.86, z1 + 0.22], [2.5, y + 3.12, z1 + 0.42], C.post2);
  beam(out, [-2.5, y + 2.86, z1 - 0.72], [2.5, y + 3.12, z1 - 0.52], C.post2);
  beam(out, [-2.0, y + 2.6, z1 + 0.26], [2.0, y + 2.74, z1 + 0.38], '#2f7a6c');
  sign(out, 'gate', 0, y + 2.86, z1 + 0.44, 1.5, { board: C.beam, t: 0.05, edge: 0.06 });
  out.in(0, 0, z1 - 0.15, 0, (q) => roof(q, y + 3.2, 5.8, 2.7, 1.2, 3.8, { lift: 0.5 }));
  // incense in the middle of the way, not before anybody's face
  offering(out, 0, y, -23.6);
  for (const s of [-1, 1]) stoneLamp(out, s * 3.2, y, -20.4, 1.2);
  // under the ginkgo: a ring of stone to sit on, prayer ribbons, and leaves everywhere
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 2 * PI, b = ((i + 1) / 10) * 2 * PI, p = (r, t, h) => [TREE.x + cos(t) * r, y + h, TREE.z + sin(t) * r]; // prettier-ignore
    out.poly([p(1.75, b, 0), p(1.75, a, 0), p(1.75, a, 0.44), p(1.75, b, 0.44)], { m: 'wall', c: i % 3 ? C.step : C.step2, s: null }); // prettier-ignore
    out.poly([p(1.82, b, 0.44), p(1.82, a, 0.44), p(1.36, a, 0.44), p(1.36, b, 0.44)], { m: 'wall', c: tone(C.step, 0.18), s: null }); // prettier-ignore
  }
  out.lathe([TREE.x, y, TREE.z], [[1.38, 0.36], [0.5, 0.5], [0.01, 0.52]], { m: 'ground', c: C.gold, s: null, seg: 12 });
  out.hard({ t: 'cyl', c: out.P(TREE.x, y + 0.22, TREE.z), r: 1.78, h: 0.22 }, { s: 'stone' });
  leaves(out, TREE.x + 0.6, TREE.z + 0.4, 5.2, 4.6, y, C.gold, 120, 12);
  leaves(out, -3, -19.6, 3, 1, y, C.gold, 14, 13);
  ribbons(out, TREE.x, y, TREE.z);
  pond(out);
  // a broom, a bucket, a stack of new tiles against the wall: somebody looks after this place every day
  out.rod([-12.4, y, -20.2], [-12.7, y + 1.5, -20.3], 0.02, { m: 'thin', c: C.bamboo, s: null });
  out.lathe([-12.38, y, -20.18], [[0.2, 0], [0.12, 0.3], [0.03, 0.5]], { m: 'thin', c: C.pale2, s: null, seg: 7 });
  out.lathe([-12.2, y, -21.2], [[0.16, 0], [0.2, 0.34], [0.17, 0.34], [0.14, 0.06]], { m: 'wall', c: C.wood2, s: null, seg: 10 });
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) out.box([12.3, y + 0.06 + j * 0.1, -20.4 - i * 0.36 + (j % 2) * 0.08], [0.42, 0.09, 0.32], { m: 'wall', c: j % 2 ? C.tile : C.tile2, s: null }); // prettier-ignore
  out.hardBox([12.3, y + 0.17, -20.9], [0.5, 0.34, 1.6], { s: 'stone' });
  tub(out, -4.9, y, -27.4, 1.25, C.blue, { bloom: C.gold2 });
  tub(out, 4.9, y, -27.4, 1.25, C.blue, { bloom: C.gold2 });
  sit(out, y, 12.1, -24.2, -PI / 2, { back: 0, w: 1.8, c: C.wood2 });
  // earth between the wall and the rock: nobody drops in behind the wall
  for (const [a, b, c, d, h] of [[-14.4, -36, -13, -18.9, 36.55], [13, -36, 14.4, -18.9, 36.55], [-14.4, -37.2, 14.4, -35.4, 37.25]]) out.poly([[a, h, d], [c, h, d], [c, h, b], [a, h, b]], { m: 'ground', c: C.moss, s: 'earth' }); // prettier-ignore
  // the court lies in a hollow of the hill: over the wall one sees rock and green, and that is where it ends
  const h = crag(out, [[-13.8, -20.3], [-13.8, -36.6], [13.8, -36.6], [13.8, -20.3]], { y0: Y.t - 0.6, y1: Y.t + 7.4, seed: 37, amp: 0.7, w: 2.1, moss: 0.9 }),
    g = dice(77);
  for (let i = 0; i < 26; i++) {
    const [X, H, Z, nx, nz] = h.at(h.L * (0.03 + (0.94 * (i + g())) / 26), Y.t + 3.6 + g() * 3.7, 0.3);
    if (i % 3) vines(out, X, H, Z, nx, nz, 1.2 + g(), 0.9 + g() * 1.4, 4, i);
    else fern(out, X, H, Z, 0.6 + 0.4 * g(), { nx, nz, seed: i, n: 5 });
  }
  bell(out, 11.0, y, -27.6);
  hall(out);
}
/** red ribbons with wishes, tied to a string round the trunk */
function ribbons(out, x, y, z) {
  const r = dice(6);
  for (let i = 0; i < 26; i++) {
    const a = r() * 6.3,
      h = 1.5 + r() * 0.9,
      d = 0.44 + 0.02 * r(),
      l = 0.3 + r() * 0.35;
    out.in(x, y, z, a, (q) => q.poly([[-0.03, h - l, d + 0.05], [0.03, h - l + 0.03, d + 0.05], [0.03, h, d], [-0.03, h, d]], { m: 'thin', c: i % 5 ? C.red : C.gold2, s: null, two: 1 })); // prettier-ignore
  }
}
function pond(out) {
  const y = Y.c,
    { x, z, a, b } = POND,
    n = 18,
    p = (k, t, h) => [x + cos(t) * a * k, y + h, z + sin(t) * b * k];
  for (let i = 0; i < n; i++) {
    const s = (i / n) * 2 * PI,
      t = ((i + 1) / n) * 2 * PI,
      c = [C.step, C.step2, C.flag[0]][i % 3];
    out.poly([p(1.12, t, 0), p(1.12, s, 0), p(1.12, s, 0.36), p(1.12, t, 0.36)], { m: 'wall', c: tone(c, -0.06), s: null });
    out.poly([p(1.14, t, 0.36), p(1.14, s, 0.36), p(0.98, s, 0.36), p(0.98, t, 0.36)], { m: 'wall', c: tone(c, 0.16), s: null });
    out.poly([p(0.98, s, 0.1), p(0.98, t, 0.1), p(0.98, t, 0.36), p(0.98, s, 0.36)], { m: 'wall', c: C.wet, s: null });
    out.skin([p(1.13, s, 0), p(1.13, t, 0), p(1.13, t, 0.36), p(1.13, s, 0.36), p(0.98, s, 0.36), p(0.98, t, 0.36), p(0.98, s, 0.02), p(0.98, t, 0.02)], [0, 1, 2, 0, 2, 3, 3, 2, 5, 3, 5, 4, 4, 5, 7, 4, 7, 6], { s: 'stone' }); // prettier-ignore
  }
  out.poly(Array.from({ length: n }, (_, i) => p(0.985, -(i / n) * 2 * PI, 0.2)), { m: 'water', c: '#3f7468', s: null });
  const r = dice(23);
  for (let i = 0; i < 15; i++) {
    const t = r() * 6.3,
      k = 0.25 + 0.62 * Math.sqrt(r()),
      up = i % 3 ? 0 : 0.35 + r() * 0.35;
    if (Math.hypot(cos(t) * k * a + 1.7, sin(t) * k * b - 0.9) < 0.6) continue;
    pad(out, x + cos(t) * a * k, y + 0.21, z + sin(t) * b * k, 0.26 + 0.2 * r(), up, r() * 6, i % 2 ? C.leaf : C.fern);
  }
  bloom(out, x + 1.1, y + 0.75, z - 0.5, 0.26, 1);
  bloom(out, x - 0.5, y + 0.62, z - 1.1, 0.22, 0.7);
  bloom(out, x + 1.9, y + 0.6, z + 0.4, 0.2, 0.25);
  out.rod([x + 1.1, y + 0.1, z - 0.5], [x + 1.1, y + 0.75, z - 0.5], 0.016, { m: 'thin', c: C.fern, s: null, seg: 3 });
  out.rod([x - 0.5, y + 0.1, z - 1.1], [x - 0.5, y + 0.62, z - 1.1], 0.016, { m: 'thin', c: C.fern, s: null, seg: 3 });
  out.rod([x + 1.9, y + 0.1, z + 0.4], [x + 1.9, y + 0.6, z + 0.4], 0.016, { m: 'thin', c: C.fern, s: null, seg: 3 });
}
/** the big bell in its frame, with the beam that strikes it */
function bell(out, x, y, z) {
  out.in(x, y, z, -PI / 2, (q) => {
    for (const s of [-1, 1]) column(q, s * 1.0, 0, 0, 2.5, 0.1);
    beam(q, [-1.35, 2.42, -0.11], [1.35, 2.64, 0.11], C.post2);
    q.lathe([0, 0.95, 0], [[0.5, 0], [0.47, 0.1], [0.42, 0.4], [0.4, 0.85], [0.28, 1.12], [0.05, 1.2], [0.05, 1.45]], { m: 'metal', c: C.bronze, s: null, seg: 14 }); // prettier-ignore
    q.lathe([0, 0.95, 0], [[0.445, 0.42], [0.445, 0.46], [0.41, 0.5]], { m: 'thin', c: tone(C.bronze, 0.25), s: null, seg: 14 });
    q.lathe([0, 0.95, 0], [[0.45, 0.02], [0.1, 0.3]], { m: 'thin', c: C.deep, s: null, seg: 10, back: C.deep });
    q.rod([0, 1.35, 0.6], [0, 1.35, 1.9], 0.075, { m: 'wall', c: C.wood2, s: null, seg: 7 });
    for (const e of [0.8, 1.7]) q.rod([0, 1.4, e], [0, 2.45, e * 0.3], 0.012, { m: 'thin', c: C.pale2, s: null, seg: 3, open: 1 });
    q.hard({ t: 'cyl', c: q.P(0, 1.5, 0), r: 0.46, h: 0.62 }, { s: 'metal' });
    roof(q, 2.72, 3.2, 1.7, 0.7, 2.2, { lift: 0.24, row: 0.26 });
  });
}
function hall(out) {
  const [x, y, z] = HALL.at,
    { w, d } = HALL;
  out.in(x, y, z, 0, (q) => {
    // on a plinth with four steps, its front open in the middle
    q.span([-w / 2 - 1.2, 0, -d], [w / 2 + 1.2, 0.56, 1.5], { m: 'wall', c: C.step2, s: 'stone', skip: 'yz' });
    paving(q, -w / 2 - 1.2, -0.3, w / 2 + 1.2, 1.46, { w: 0.9, l: 0.88, y: 0.565, joint: C.joint, cs: C.flag, seed: 44 });
    steps(q, 2.7, 1.5, 0, 0.56, -1.9, 1.9, 4, { z: 1 });
    const X = [-7.2, -4.4, -1.75, 1.75, 4.4, 7.2];
    for (const a of X) column(q, a, 0.56, 0.9, 3.9, 0.19);
    beam(q, [-7.5, 4.0, 0.74], [7.5, 4.36, 1.06], C.post2);
    beam(q, [-7.4, 3.72, 0.8], [7.4, 3.94, 1.0], '#2f7a6c');
    for (let i = 0; i < 24; i++) q.box([-6.9 + i * 0.6, 4.5, 0.98], [0.2, 0.24, 0.3], { m: 'thin', c: i % 2 ? '#3a8f7c' : C.blue, s: null });
    // the wall behind the columns: doors of lattice, warm light behind them
    q.span([-w / 2, 0.56, -d], [w / 2, 4.5, -0.6], { m: 'wall', c: C.post, s: 'wood', skip: 'zy' });
    for (let i = 0; i < 5; i++) {
      const a = X[i] + 0.2,
        b = X[i + 1] - 0.2,
        n = i === 2 ? 0 : 4;
      if (i === 2) continue;
      for (let j = 0; j < n; j++) {
        const u = a + ((b - a) * j) / n + 0.03,
          v = a + ((b - a) * (j + 1)) / n - 0.03;
        flat(q, rect(u, 0.66, v, 3.7), -0.592, C.post2);
        q.poly(rect(u + 0.07, 1.75, v - 0.07, 3.55).map((p) => [...p, -0.586]), { m: 'glow', c: '#e79a4c', s: null });
        for (let k = 1; k < 4; k++) flat(q, rect(u + 0.07 + ((v - u - 0.14) * k) / 4 - 0.014, 1.75, u + 0.07 + ((v - u - 0.14) * k) / 4 + 0.014, 3.55), -0.578, C.post); // prettier-ignore
        for (let k = 1; k < 7; k++) flat(q, rect(u + 0.07, 1.75 + k * 0.257 - 0.014, v - 0.07, 1.75 + k * 0.257 + 0.014), -0.576, C.post); // prettier-ignore
        flat(q, rect(u + 0.09, 0.86, v - 0.09, 1.55), -0.582, C.gold);
        flat(q, rect(u + 0.12, 0.89, v - 0.12, 1.52), -0.578, C.post);
      }
    }
    // the open middle: a dim warm room, a long table with lamps, flowers and fruit, and red cloth behind
    q.poly([[-1.75, 0.57, -0.58], [1.75, 0.57, -0.58], [1.75, 3.7, -0.58], [-1.75, 3.7, -0.58]], { m: 'glow', c: '#8a3b2c', s: null });
    for (let i = 0; i < 8; i++) q.poly([[-1.7 + i * 0.43, 0.9, -0.572], [-1.7 + i * 0.43 + 0.2, 0.9, -0.572], [-1.7 + i * 0.43 + 0.2, 3.7, -0.572], [-1.7 + i * 0.43, 3.7, -0.572]], { m: 'glow', c: '#a8492f', s: null }); // prettier-ignore
    q.poly([[-0.9, 1.5, -0.566], [0.9, 1.5, -0.566], [0.7, 3.1, -0.566], [0, 3.45, -0.566], [-0.7, 3.1, -0.566]], { m: 'glow', c: '#e6a04a', s: null });
    q.span([-1.5, 0.56, -0.56], [1.5, 1.42, -0.12], { m: 'wall', c: C.red2, s: 'wood' });
    flat(q, rect(-1.4, 0.7, 1.4, 1.3), -0.112, C.gold);
    flat(q, rect(-1.34, 0.76, 1.34, 1.24), -0.106, C.red2);
    for (let i = 0; i < 7; i++) {
      const a = -1.2 + i * 0.4;
      if (i % 2) q.lathe([a, 1.42, -0.32], [[0.05, 0], [0.09, 0.05], [0.02, 0.1], [0.05, 0.2], [0.001, 0.32]], { m: 'glow', c: '#ffcf7a', s: null, seg: 6 }); // prettier-ignore
      else for (const [e, f] of [[0, 0], [0.09, 0], [0.045, 0.08]]) q.ball([a + e - 0.045, 1.48 + f, -0.3], 0.055, { m: 'wall', c: '#f09a34', s: null, seg: 6 }); // prettier-ignore
    }
    sign(q, 'hall', 0, 3.98, 1.1, 2.7, { board: C.beam, t: 0.05, edge: 0.07 });
    for (const a of [-3.1, 3.1, -5.8, 5.8]) red(q, a, 3.5, 1.15, 1.25);
    q.in(0, 0, -d / 2 + 0.6, 0, (t) => {
      roof(t, 4.66, w + 3.6, d + 4.0, 2.5, 9.6, { lift: 0.7, nv: 4 });
      t.box([0, 6.3, 0], [9.2, 1.4, 3.4], { m: 'wall', c: C.post, s: null, skip: 'yY' });
      roof(t, 6.7, 11.4, 5.4, 1.7, 7.6, { lift: 0.6, nv: 3 });
    });
    for (const s of [-1, 1]) stoneLamp(q, s * 2.7, 0.56, 1.1, 0.9);
  });
}
export { leaves };
