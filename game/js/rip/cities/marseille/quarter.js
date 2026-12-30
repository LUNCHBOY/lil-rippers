// The old quarter over the north quay, 3.6 m up: two stairs, the square with its plane trees where they play boules, the lane with washing, the alley
// to the bridge; the passage under it; and the fort with its terrace. Pure, runs in node. All heights are those of the world.
import { egg } from './egg.js';
import {
  HUE,
  beam,
  flat,
  floorOn,
  rect,
  disc,
  lit,
  cloth,
  washing,
  holdOn,
  cable,
  tone,
  arc,
  pool,
  dice,
  blob,
} from '../kit/draw.js';
import { table, chair, bush, bench, lampPost, flower } from '../kit/things.js';
import { paving } from '../kit/ground.js';
import { windowIn, surround, doorIn, awning, stairs, railing, boardsOn } from '../kit/build.js';
import { C } from './look.js';
import { UP, FORT, BED, STAIR, FSTAIR, TERRACE, BRIDGE, PLANES, PITCH, FOUNTAIN, TABLES2 } from './plan.js';
import { maison, tiled, shutters, door, doorAt, shopWindow, fascia, sill } from './houses.js';
import { nets, hull, tub } from './boats.js';
import { sign } from './signs.js';
import { coffee } from './shops.js';
const { PI, cos, sin, round, abs, sqrt } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  Q = (c, o) => ({ m: 'prop', c, s: null, ...o }),
  R = (x, y, w, h, r) => [x - w / 2, y, x + w / 2, y + h, ...(r ? [r] : [])];
/** a wall of rough stones, drawn on a front from x0 to x1 */
export const rubble = (out, x0, x1, y0, y1, z, c, seed = 3, o = {}) => {
  const r = dice(seed);
  if (o.back !== 0) flat(out, rect(x0, y0, x1, y1), z, tone(c, -0.12), { m: 'wall' });
  for (let y = y0, j = 0; y < y1 - 0.05; j++) {
    const h = Math.min(y1 - y, r.in(0.32, 0.5) * (o.k || 1));
    for (let x = x0 + (j % 2 ? 0 : r.in(-0.5, 0)); x < x1; ) {
      const w = r.in(0.5, 1.1) * (o.k || 1),
        a = Math.max(x0, x) + 0.02,
        b = Math.min(x1, x + w) - 0.02;
      if (b - a > 0.08 && r() > (o.gap || 0.12))
        flat(out, rect(a, y + 0.02, b, y + h - 0.02), z + 0.012, tone(c, r.in(-0.1, 0.14)), { m: 'wall' });
      x += w;
    }
    y += h;
  }
};
// ---------- the ground of the old quarter ----------
export function ground(out) {
  const o = { m: 'wall', c: C.stone3, cap: '#cda592', s: 'ground', skip: 'y' },
    { a, b, n, go } = STAIR,
    zs = -15 - n * go;
  // one plate behind the houses on the quay, with the two stairs cut out of it
  out.span([-24.2, 0, -40], [21, UP, zs], { ...o });
  // the walls beside the stairs, where one looks at them from inside
  for (const [x, s] of [[a.x - a.w / 2, 1], [a.x + a.w / 2, -1], [b.x - b.w / 2, 1], [b.x + b.w / 2, -1]]) // prettier-ignore
    out.in(x, 0, (-15 + zs) / 2, (s * PI) / 2, (q) =>
      rubble(q, -2.85, 2.85, 0, UP + 0.9, 0.012, '#eed3b6', round(x * 3 + 60)),
    );
  // cobbles: warm ones, laid in rows, a gutter of smooth stones in the middle of the lane
  const k = ['#dcb4a0', '#d3a896', '#e3c0aa', '#d8ae9c', '#e8c9b2'];
  out.in(0, UP, 0, 0, (q) => {
    paving(q, 1.5, -26.2, 16.2, zs, { w: 0.62, l: 0.46, gap: 0.03, half: 1, cs: k, joint: 0 });
    paving(q, -24.2, -26.2, -13.5, zs, { w: 0.62, l: 0.46, gap: 0.03, half: 1, cs: k, joint: 0 });
    const p = PITCH;
    paving(q, -13.5, -34, 1.5, zs, { w: 0.72, l: 0.52, gap: 0.03, half: 1, cs: k.map((c) => tone(c, 0.12)), joint: 0, keep: (x, z) => !(abs(x - p.x) < p.w / 2 + 0.1 && z > p.z0 && z < p.z1) }); // prettier-ignore
    // the sand they play on, with a low beam round it, trodden lighter in the middle
    floorOn(q, rect(p.x - p.w / 2, p.z0, p.x + p.w / 2, p.z1), C.dust, 0.0105);
    for (const [x, z, a, b, c] of [[-6.3, -30.6, 1.3, 0.9, 1], [-5.6, -27.6, 1.5, 1.4, 0], [-6.8, -24.6, 1.2, 0.8, 1], [-5.2, -31.7, 0.8, 0.5, 0], [-7.3, -28.6, 0.7, 1.2, 1]]) blob(q, x, z, a, b, c ? '#efd8b0' : '#e2c598', c ? 0.0145 : 0.0185, round(z * 5 + 200)); // prettier-ignore
    for (const s of [-1, 1])
      q.span([p.x + (s * p.w) / 2 - 0.07, 0, p.z0 + 1.6], [p.x + (s * p.w) / 2 + 0.07, 0.1, p.z1 - 0.5], {
        m: 'wall',
        c: C.wood,
        cap: C.wood2,
        s: 'wood',
      });
    q.span([p.x - p.w / 2 - 0.07, 0, p.z0 - 0.07], [p.x + p.w / 2 + 0.07, 0.1, p.z0 + 0.07], {
      m: 'wall',
      c: C.wood,
      cap: C.wood2,
      s: 'wood',
    });
    // the ring one stands in
    for (let i = 0; i < 12; i++) { const t = (i / 12) * 2 * PI, u = ((i + 0.7) / 12) * 2 * PI, e = (r, a) => [p.x + cos(a) * r, -23.75 + sin(a) * r]; floorOn(q, [e(0.25, t), e(0.29, t), e(0.29, u), e(0.25, u)], '#d3b083', 0.023); } // prettier-ignore
  });
  // rails where the ground ends over the stairs. Behind the long houses their own back wall holds
  for (const [x0, x1] of [[a.x - a.w / 2, a.x + a.w / 2], [b.x - b.w / 2, b.x + b.w / 2]]) for (const x of [x0 + 0.05, x1 - 0.05]) out.drum([x, UP, zs - 0.12], 0.1, 0.95, { m: 'wall', c: C.stone, s: 'stone', seg: 10 }), out.ball([x, UP + 1.02, zs - 0.12], 0.13, W(C.stone, { seg: 10, rings: 7 })); // prettier-ignore
}
export function stair(out, q) {
  stairs(out, q.w, STAIR.n, { rise: STAIR.rise, go: STAIR.go, c: '#e9ceb2' });
  // a rail of iron in the middle, pots on the steps beside the wall
  const L = STAIR.n * STAIR.go,
    H = UP;
  out.rod([q.w / 2 - 0.16, 1.05, -0.2], [q.w / 2 - 0.16, H + 0.95, -L + 0.1], 0.026, W(C.iron, { seg: 7 }));
  for (let i = 0; i < 7; i++) out.rod([q.w / 2 - 0.16, STAIR.rise * (1 + i * 3), -0.15 - i * 0.9], [q.w / 2 - 0.16, STAIR.rise * (1 + i * 3) + 0.94, -0.15 - i * 0.9], 0.018, W(C.iron, { seg: 5 })); // prettier-ignore
}
export const stairThings = (out) => {
  const st = (x, i, c, c2, r = 0.17) => {
    const y = STAIR.rise * (i + 1), z = -15 - STAIR.go * (i + 0.5); // prettier-ignore
    out.lathe([x, y, z], [[r * 0.7, 0], [r, 0.26], [r * 1.12, 0.27], [r * 1.12, 0.33], [r * 0.8, 0.3], [0, 0.28]], { m: 'prop', c, s: null, seg: 11 }), bush(out, x, y + 0.45, z, r * 1.5, { bloom: c2, tufts: 7, dabs: 7, c: i % 2 ? C.leaf : C.leaf2 }); // prettier-ignore
  };
  for (const [i, c, b] of [[1, C.tile2, HUE.red], [4, C.blue, C.bougain], [7, C.tile2, '#ffb03e'], [10, C.green, HUE.red], [14, C.tile2, '#ffffff'], [17, C.blue, C.bougain]]) st(-0.76, i, c, b); // prettier-ignore
  for (const [i, c, b] of [
    [2, C.blue, C.bougain],
    [6, C.tile2, HUE.red],
    [11, C.green, '#ffb03e'],
    [15, C.tile2, HUE.pink],
  ])
    st(13.44, i, c, b);
  out.in(-0.94, 0, -15.9, PI / 2, (o) => sign(o, 'accoules', 0, 2.4, 0.05, 0.85));
  // washing across both of them, high over the heads
  const K = ['#ffffff', '#8fd0ee', '#ffd56b', '#ff9f8a', '#ffffff', '#9fe0d0'];
  washing(out, [-1, 5.9, -17.0], [2, 6.1, -17.4], 'stkt', K), washing(out, [-1, 7.0, -19.0], [2, 6.8, -19.2], 'hks', K.slice().reverse()), washing(out, [13.2, 6.0, -17.2], [16.2, 6.2, -17.0], 'tskt', K.slice(2)), washing(out, [13.2, 7.1, -19.4], [16.2, 6.9, -19.0], 'sh', K); // prettier-ignore
};
// ---------- its houses ----------
const M = (o) => (out, size) => maison(out, size, { trim: C.cream, floors: [], ...o });
const plain = (o) => M({ ...o, holes: [o.door.q, ...(o.win || [])], low(out, w, h) { doorAt(out, o.door, C.cream); for (const q of o.win || []) windowIn(out, q, { stone: C.cream, t: 0.1, ny: 2, sill: 1, dark: '#46598c', curtain: HUE.cream }), shutters(out, q, o.sh || C.blue, 1, 0.1, 0.33); o.more?.(out, w, h); } }); // prettier-ignore
export const OLD = {
  n1: plain({ c: C.peach, sh: C.green2, floors: [3.4], tall: 1.6, bays: 2, seed: 4, door: door(1.3, C.blue2), win: [R(-1.0, 0.95, 0.95, 1.45)], flowers: 0.7 }),
  n2: M({ c: C.butter, sh: C.wine, floors: [3.7, 5.7], tall: 1.5, bays: 3, seed: 6, flowers: 0.5, holes: [R(-1.55, 0, 1.4, 2.5), R(0.9, 0.7, 2.6, 1.8)], low(out, w) {
    doorIn(out, R(-1.55, 0, 1.4, 2.5), { n: 2, c: C.green2, glazed: 0.6, glow: '#ffd38a', depth: 0.18 }), surround(out, R(-1.55, 0, 1.4, 2.5), 0.12, C.green2, { d: 0.08 });
    shopWindow(out, R(0.9, 0.7, 2.6, 1.8), C.green2, { show: coffee, light: '#ffcf86' });
    fascia(out, -w / 2 + 0.2, w / 2 - 0.2, 2.72, C.green2, 0.55), sign(out, 'platanes', 0, 3.0, 0.13, 2.7), awning(out, -w / 2 + 0.3, w / 2 - 0.3, 2.7, 0.35, 1.3, [C.green2, HUE.cream], { bar: 1, w: 0.42 });
  } }),
  n3: plain({ c: C.sky, sh: C.blue2, floors: [3.3], tall: 1.5, bays: 2, seed: 8, door: door(-1.2, C.wine), win: [R(1.1, 0.95, 0.95, 1.45)], flowers: 0.6 }),
  o1: plain({ c: C.rose, sh: C.blue, floors: [3.4, 5.2], tall: 1.3, bays: 2, seed: 3, door: door(0.95, C.green2), win: [R(-0.95, 0.95, 0.95, 1.4)], lamp: 1 }),
  o2: plain({ c: C.cream, sh: C.green, floors: [3.4], tall: 1.5, bays: 2, cut: { r: 4.95 }, seed: 5, door: door(-1.0, C.blue2), win: [R(0.95, 0.95, 0.95, 1.4)], lamp: 1, flowers: 0.4 }),
  // the two in the west carry the painted wall: she looks over the square
  w1: M({ c: C.cream, sh: C.blue2, floors: [5.4], tall: 1.3, bays: 2, seed: 9, how: [1, 0] }),
  w2: M({ c: C.cream, sh: C.blue2, floors: [], foot: 0.5, cut: { l: 5.4 } }),
  a1: plain({ c: C.ochre, sh: C.green2, floors: [3.2], tall: 1.4, bays: 3, seed: 2, door: door(1.7, C.wine), win: [R(-1.6, 0.95, 0.95, 1.4), R(0.05, 0.95, 0.95, 1.4)], flowers: 0.6 }),
  a2: plain({ c: C.brick, cut: { r: 5.7 }, sh: C.cream, floors: [3.5], tall: 1.6, bays: 2, seed: 7, door: door(-1.3, C.green2), win: [R(1.1, 0.95, 0.95, 1.4)], flowers: 0.5 }),
  l1: plain({ c: C.ochre, cut: { l: 9 }, sh: C.blue, floors: [3.2], tall: 1.2, bays: 2, seed: 11, door: door(1.2, C.blue2), win: [R(-1.0, 0.95, 0.95, 1.4)], flowers: 0.8 }),
  // the bakery: bread in the window, the boat-shaped biscuits on a table before it
  l2: M({ c: C.rose, sh: C.cream, floors: [3.7], tall: 1.7, bays: 3, seed: 12, flowers: 0.4, holes: [R(-0.9, 0.7, 2.5, 1.75), R(1.35, 0, 1.2, 2.45)], low(out, w) {
    shopWindow(out, R(-0.9, 0.7, 2.5, 1.75), C.wood, { what: ['', 'ooo', 'sbs'], light: '#ffcb7a', cols: ['#e2a052', '#d08a3c', '#f0b968', '#c9743a'] });
    for (let i = 0; i < 9; i++) out.in(-1.95 + i * 0.26, 0.86, -0.1, 0.4, (o) => (lit.ball(o, 0, 0, 0, 0.09, i % 2 ? '#e8ab5c' : '#d9944a'), lit.flat(o, rect(-0.05, -0.01, 0.05, 0.01), 0.09, '#fff0d0')));
    lit.flat(out, R(1.35, 0, 1.2, 2.45).length ? rect(0.75, 0, 1.95, 2.45) : [], -0.17, '#ffc878'), lit.flat(out, rect(0.75, 0, 1.95, 0.9), -0.165, '#c97f4c'), lit.box(out, [1.35, 0, -0.1], [0.92, 0.94, 0.12], '#a8643f'), lit.flat(out, rect(0.89, 0.62, 1.81, 0.72), -0.034, '#d9944a');
    for (let i = 0; i < 4; i++) out.in(1.05 + i * 0.2, 0.9, -0.1, 0, (o) => lit.box(o, [0, 0, 0], [0.07, 0.75, 0.06], ['#e2a052', '#d08a3c'][i % 2], { roll: 0.06 * (i - 1.5) }));
    surround(out, R(1.35, 0, 1.2, 2.45), 0.12, C.wood, { d: 0.08 }), fascia(out, -w / 2 + 0.2, w / 2 - 0.2, 2.72, C.wood, 0.58), sign(out, 'boulangerie', 0, 3.01, 0.13, 2.5);
    awning(out, -2.3, 0.45, 2.7, 0.36, 1.15, ['#c9743a', HUE.cream], { bar: 1, w: 0.4 }), pool(out, 1.35, 0.03, 0.8, 0.9, 0.7, { a: 0.28, c: '#ffc070' });
    // her table
    out.span([-1.6, 0, 0.62], [0.1, 0.8, 1.18], { m: 'wall', c: '#5fa8c8', cap: HUE.cream, s: 'wood' }), cloth(out, [[-1.64, 0.82, 1.2], [0.14, 0.82, 1.2], [0.14, 0.3, 1.22], [-1.64, 0.3, 1.22]], '#fff4dd', { amp: 0.03, n: [6, 2] });
    for (let i = 0; i < 14; i++) egg(out, [-1.45 + (i % 7) * 0.2, 0.84 + (i > 6 ? 0.05 : 0), 0.78 + (i > 6 ? 0.1 : 0) + (i % 2) * 0.12], [0.1, 0.045, 0.045], W(i % 3 ? '#e2a052' : '#d08a3c', { seg: 8, rings: 5, yaw: 0.3 }));
    sign(out, 'navettes', -0.75, 0.62, 1.235, 0.8);
  } }),
  l3: plain({ c: C.sky, sh: C.wine, floors: [3.3], tall: 1.4, bays: 3, seed: 14, door: door(-1.5, C.wood), win: [R(1.4, 0.95, 0.95, 1.4)], flowers: 0.5 }),
  l4: plain({ c: C.butter, sh: C.green2, floors: [3.4, 5.2], tall: 1.3, bays: 2, seed: 15, door: door(0.8, C.green2), win: [R(-0.9, 0.95, 0.85, 1.4)], lamp: 1 }),
}; // prettier-ignore
/** the painted wall in the west of the square, and the plate that tells her story */
export function mural(out) {
  out.in(-13.5, UP, -30.05, PI / 2, (o) => {
    sign(o, 'sardine', 0, 2.6, 0.05, 7.4);
    flat(o, rect(-3.8, 1.0, 3.8, 1.1), 0.05, '#1c4a94', { m: 'wall' });
    sign(o, 'recit', 3.0, 1.72, 0.07, 0.98, { board: C.wood, t: 0.04, edge: 0.03 });
    // the pots of paint are still there
    for (const [x, c] of [[-3.4, '#2467c9'], [-3.05, '#ffc53a'], [-3.22, C.red]]) o.lathe([x, 0, c === C.red ? 0.62 : 0.35], [[0.11, 0], [0.11, 0.24, '#dfe8f2'], [0.1, 0.24], [0, 0.2, c]], W('#dfe8f2', { seg: 10 })); // prettier-ignore
  });
}
/** what one sees of the backs of the houses on the quay: they stand on the south side of the lane and the alley, in the shade */
export function backs(out) {
  const z = -20.7;
  out.in(0, UP, z, PI, (o) => {
    // o.x runs to the west. The long blocks: windows, balconies with somebody's things, climbing plants
    for (const [x0, x1, a, b] of [
      [-13.2, -2, C.peach, C.sky],
      [13.2, 24.2, C.rose, C.butter],
    ]) {
      // two owners share each block, and each has painted a half. Between them the pipe from the roof
      const m = (x0 + x1) / 2;
      for (const [u, v, c] of [[x0, m, a], [m, x1, b]]) flat(o, rect(u, 0.55, v, 6.2), 0.008, c, { m: 'wall' }), flat(o, rect(u, 0, v, 0.55), 0.02, tone(c, -0.24), { m: 'wall' }); // prettier-ignore
      o.rod([m, 0.12, 0.09], [m, 6.1, 0.09], 0.055, W(C.slate, { seg: 8 }));
      for (const y of [0.5, 3.25, 5.6]) beam(o, [m - 0.1, y, 0.01], [m + 0.1, y + 0.07, 0.16], C.iron);
      const n = 4, p = (x1 - x0) / n; // prettier-ignore
      for (let i = 0; i < n; i++)
        for (const y of [1.0, 3.6]) {
          // prettier-ignore
          const q = R(x0 + p * (i + 0.5), y, 1.0, 1.5), home = (i + (y > 2 ? 1 : 0)) % 3 === 0; // prettier-ignore
          windowIn(o, q, {
            stone: C.stone,
            t: 0.1,
            ny: 2,
            depth: -0.03,
            sill: 1,
            dark: '#41508a',
            glow: home ? '#ffcf86' : 0,
            curtain: home ? 0 : HUE.cream,
          });
          shutters(o, q, [C.blue, C.green, C.wine, C.blue2][i], (i + (y > 2 ? 1 : 0)) % 2 ? 1 : 0.5);
          if ((i + y) % 2 < 1) sill(o, (q[0] + q[2]) / 2, y, 0.17, 0.86, [HUE.red, C.bougain, '#ffb03e', '#ffffff'][i]);
        }
      beam(o, [x0, 2.9, 0], [x1, 3.02, 0.07], C.stone, { skip: 'zxX' });
    }
    // the town hall: a foot of stone, corners of big blocks
    beam(o, [1.02, 0, 0], [12.98, 0.75, 0.05], C.stone3, { skip: 'z' }), beam(o, [1.02, 0.75, 0], [12.98, 0.86, 0.1], C.stone, { skip: 'z' });
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const k = i % 2 ? 0.62 : 0.42, x = 7 + s * 5.98; beam(o, [Math.min(x, x - s * k), 0.88 + i * 0.5, 0], [Math.max(x, x - s * k), 1.34 + i * 0.5, 0.045], C.stone, { skip: 'z' }); } // prettier-ignore
    // a bougainvillea has taken the corner beside the west stair
    for (let i = 0; i < 16; i++) { const t = i / 15; o.leaves([-2.35 - sin(t * 5) * 0.45, 0.5 + t * 4.4, 0.16], 0.42 - t * 0.1, { m: 'thin', c: i % 3 ? C.bougain : C.leaf, s: null, tufts: 6, seg: 7, rings: 5, seed: i }); } // prettier-ignore
  });
}
/** the sides of the houses, where one walks along under them: windows, one in light, and a fish somebody painted when the sardine sold well */
export function sides(out) {
  const K = [C.blue, C.green, C.wine, C.blue2],
    pane = (o, u, y, i, h = 1.4) => { const q = R(u, y, 0.95, h); windowIn(o, q, { stone: C.stone, t: 0.1, ny: 2, depth: -0.03, sill: 1, dark: '#41508a', glow: i % 3 ? 0 : '#ffcf86', curtain: i % 3 ? HUE.cream : 0 }), shutters(o, q, K[i % 4], 1); if (i % 2) sill(o, u, y, 0.17, 0.84, [HUE.red, C.bougain][(i >> 1) & 1]); }, // prettier-ignore
    side = (x, z, yaw, L) => out.in(x, 0, z, yaw, (o) => L.forEach(([u, y], i) => pane(o, u, y, i + round(abs(x)))));
  side(-1, -17.85, PI / 2, [[-1.5, 5.3], [1.5, 5.3]]);
  side(2, -17.85, -PI / 2, [[-1.5, 5.1], [1.5, 5.1], [-1.5, 7.5], [1.5, 7.5]]);
  side(13.2, -17.85, PI / 2, [[-1.5, 5.1], [1.5, 5.1], [-1.5, 7.5], [1.5, 7.5]]);
  side(16.23, -17.85, -PI / 2, [[-1.5, 5.6], [1.5, 5.6]]);
  side(-24.2, -17.85, -PI / 2, [[-1.5, 5.4], [1.5, 5.4], [-1.5, 7.8], [1.5, 7.8]]);
  side(-12, 19.4, PI / 2, [[-1.2, 3.6], [1.2, 3.6]]);
  // an advertisement older than the shop beside it, on the wall of the fish hall
  out.in(-20, 0, 15, PI / 2, (o) => sign(o, 'savon', 0, 3.15, 0.03, 3.3));
  out.in(-5, 0, 19.3, -PI / 2, (o) => {
    const at = (u, v) => [u * 1.7, 3.6 + v * 1.7], ring = (k) => Array.from({ length: 22 }, (_, i) => { const t = (i / 22) * 2 * PI; return at(cos(t) * k - 0.12, sin(t) * 0.42 * k); }); // prettier-ignore
    flat(o, rect(-2.1, 2.3, 2.1, 4.9), 0.03, '#f3dfc0', { m: 'wall' }), flat(o, rect(-2.0, 2.4, 2.0, 4.8), 0.036, '#4d8fc0', { m: 'wall' });
    flat(o, [at(0.6, 0), at(1.12, 0.4), at(1.0, 0), at(1.12, -0.4)], 0.042, '#f0c25a', { m: 'wall' });
    flat(o, ring(0.86), 0.048, '#f0c25a', { m: 'wall' }), flat(o, ring(0.86).filter(([, y]) => y <= 3.601), 0.054, '#f8e6bd', { m: 'wall' });
    for (let i = 0; i < 4; i++) flat(o, arc(at(-0.2 + i * 0.2, 0)[0], 3.6, 0.5 - i * 0.07, -0.9, 0.9, 8).concat(arc(at(-0.2 + i * 0.2, 0)[0], 3.6, 0.44 - i * 0.07, 0.9, -0.9, 8)), 0.06, '#d9823c', { m: 'wall' }); // prettier-ignore
    flat(o, disc(at(-0.68, 0.1)[0], at(-0.68, 0.1)[1], 0.13, 12), 0.06, '#ffffff', { m: 'wall' }), flat(o, disc(at(-0.68, 0.1)[0], at(-0.68, 0.1)[1], 0.07, 10), 0.066, C.navy, { m: 'wall' });
  });
} // prettier-ignore
// ---------- the square ----------
/** a plane tree: a thick pale trunk whose bark falls off in patches, three strong boughs. Its crown is a piece of its own */
export function planes(out) {
  PLANES.forEach(([x, z], i) =>
    out.in(x, UP, z, i * 1.9, (o) => {
      const r = 0.3 + (i % 2) * 0.03,
        lean = i % 2 ? 0.13 : -0.11,
        S = [[0, 1.5], [0.16, 1.2], [0.5, 1.03], [1.2, 0.86], [1.9, 0.82], [2.45, 0.98], [2.85, 1.22]], // how thick it is, foot to fork
        off = (y) => lean * sin(y * 1.25), // it did not grow straight
        rad = (y, a) => { const k = Math.max(1, S.findIndex((s) => y <= s[0])), [p, e] = [S[k - 1], S[k]], t = (y - p[0]) / (e[0] - p[0]); return r * (p[1] + (e[1] - p[1]) * t) * (1 + (y < 0.55 ? 0.2 * (0.55 - y) : 0.02) * 1.8 * cos(a * 5 + i)); }, // prettier-ignore
        at = (a, y, d = 0) => [off(y) + sin(a) * (rad(y, a) + d), y, cos(a) * (rad(y, a) + d)],
        n = 15;
      for (let k = 0; k < S.length - 1; k++) for (let j = 0; j < n; j++) { const a = (j / n) * 2 * PI, b = ((j + 1) / n) * 2 * PI; o.poly([at(a, S[k][0]), at(b, S[k][0]), at(b, S[k + 1][0]), at(a, S[k + 1][0])], Q(j % 5 === 2 ? '#c3b290' : '#cdbd9c')); } // prettier-ignore
      o.hard({ t: 'cyl', c: o.P(0, 1.5, 0), r: r, h: 1.5 }, { s: 'wood' });
      const q = dice(i + 3);
      // the patches lie round the trunk like the bark itself: each one in upright strips that follow its curve
      for (let k = 0; k < 11; k++) {
        const a = k * 2.4 + q() * 0.5, y = 0.75 + ((k * 0.618) % 1) * 1.6, w = 0.3 + q() * 0.26, h = 0.14 + q() * 0.2, m = 6, c = ['#e6dabb', '#a9a184', '#b9aa88', '#ded0ac'][k % 4]; // prettier-ignore
        const edge = (i, s) => { const u = (i / m) * 2 - 1, v = y + s * h * sqrt(Math.max(0.06, 1 - u * u)) * (1 + 0.18 * sin(i * 2.3 + k)) + u * h * 0.25; return at(a + u * w, v, 0.014); }; // prettier-ignore
        for (let i = 0; i < m; i++) o.poly([edge(i, -1), edge(i + 1, -1), edge(i + 1, 1), edge(i, 1)], Q(c));
      }
      // it forks early: three boughs, each with a kink and a lighter arm
      const f = off(2.7);
      for (const [a, l] of [[0.4, 1.5], [2.5, 1.6], [4.5, 1.4]]) o.hose([[f, 2.45, 0], [f + sin(a) * l * 0.3, 3.05, cos(a) * l * 0.3], [f + sin(a + 0.25) * l * 0.72, 3.7, cos(a + 0.25) * l * 0.72], [sin(a) * l, 4.7, cos(a) * l]], [r * 0.82, r * 0.62, r * 0.42, r * 0.2], Q('#cdbd9c', { seg: 9 })), o.hose([[f + sin(a) * l * 0.3, 3.0, cos(a) * l * 0.3], [sin(a - 0.6) * l * 0.8, 3.5, cos(a - 0.6) * l * 0.8], [sin(a - 0.7) * l * 1.1, 4.3, cos(a - 0.7) * l * 1.1]], [r * 0.4, r * 0.28, r * 0.13], Q('#d8caa8', { seg: 7 })); // prettier-ignore
      // a ring of earth and iron at its foot
      floorOn(o, disc(0, 0, 0.72, 18), '#a77a62', 0.02);
      for (let k = 0; k < 14; k++) { const t = (k / 14) * 2 * PI, e = (r, a) => [cos(a) * r, sin(a) * r]; floorOn(o, [e(0.7, t), e(0.8, t), e(0.8, t + 0.42), e(0.7, t + 0.42)], '#8b7f9c', 0.026); } // prettier-ignore
    }),
  );
  // sun that falls through the leaves
  const r = dice(17);
  for (let i = 0; i < 30; i++)
    pool(out, r.in(-12, 0.5), UP + 0.035, r.in(-33, -22), r.in(0.12, 0.34), r.in(0.1, 0.26), { a: 0.3, c: '#fff0b8' });
}
export const crowns = PLANES.map(([x, z], i) => ({ id: `plane ${i + 1}`, kind: 'tree', at: [x, UP + 2.4, z], size: [6.2 + (i % 2) * 0.5, 4.9, 6.0], color: ['#7fa24a', '#88a84c', '#76994a', '#84a650'][i], color2: ['#b9c95e', '#c4cc62', '#aec25a', '#bccb60'][i], share: 0.42, seed: i * 7 + 5, surf: 'wire' })); // prettier-ignore
export function square(out) {
  const f = FOUNTAIN;
  out.in(0, UP, 0, 0, (o) => {
    // a fountain against the painted wall: a bowl of old stone, a brass spout
    o.in(f.x, 0, f.z, PI / 2, (q) => {
      q.lathe([0, 0, 0], [[0.62, 0], [0.7, 0.1], [0.66, 0.46], [0.76, 0.54], [0.76, 0.62], [0.6, 0.62], [0.58, 0.42], [0, 0.42]], { m: 'wall', c: C.stone, s: 'stone', seg: 20 }); // prettier-ignore
      floorOn(q, disc(0, 0, 0.6, 20), '#6fc8d8', 0.53), floorOn(q, disc(0.1, 0.06, 0.3, 14, 0.22), '#b8eaf0', 0.536);
      q.box([0, 0.72, -0.62], [0.5, 1.44, 0.36], { m: 'wall', c: C.stone2, cap: C.stone, s: 'stone' }),
        q.ball([0, 1.5, -0.62], 0.17, W(C.stone, { seg: 12, rings: 8 }));
      q.tube(
        [
          [0, 1.12, -0.46],
          [0, 1.16, -0.2],
          [0, 1.02, -0.08],
        ],
        0.035,
        Q('#e2b04a'),
      ),
        q.rod([0, 0.99, -0.08], [0, 0.55, 0], 0.018, Q('#e4f7fa', { seg: 6 }));
      flat(q, disc(0, 1.12, 0.12, 14), -0.435, '#e2b04a');
    });
    // benches, the table with a game of cards, lamps, a board that says where the shade is
    bench(o, -9.6, -28.5, PI / 2, { w: 1.7, h: 0.43, c: C.green2, c2: C.iron });
    for (const [x, z] of TABLES2) {
      table(o, x, z, { r: 0.38, h: 0.72, c: C.red, foot: C.iron });
      for (const s of [-1, 1]) chair(o, x, z + s * 0.72, s < 0 ? 0 : PI, { h: 0.45, c: HUE.cream });
      for (let i = 0; i < 6; i++)
        o.box(
          [x + sin(i * 2.4) * 0.18, 0.735, z + cos(i * 2.4) * 0.18],
          [0.07, 0.006, 0.1],
          W(i % 2 ? '#ffffff' : '#fff4dd', { yaw: i * 1.3 }),
        );
      o.lathe(
        [x + 0.02, 0.735, z],
        [
          [0.04, 0],
          [0.05, 0.2],
          [0.025, 0.24],
          [0.025, 0.3],
          [0, 0.3],
        ],
        W('#8fd0a8', { seg: 9 }),
      );
    }
    lampPost(o, 0.85, -27.0, { h: 3.3, c: C.iron, arms: 1, globe: '#fff6dc' });
    // plants before the doors
    for (const [x, z, c, c2, r] of [
      [-13.2, -33.7, C.blue, C.bougain, 0.27],
    ]) {
      // prettier-ignore
      const y = tub(o, x, z, r, 0.46, c);
      bush(o, x, y + r * 0.8, z, r * 1.3, { bloom: c2, c: C.leaf, tufts: 9, dabs: 8 }),
        bush(o, x + 0.08, y + r * 1.8, z, r * 0.9, { bloom: c2, c: C.leaf2, tufts: 7, dabs: 6 });
    }
    out.in(1.47, 0, -26.7, -PI / 2, (q) => sign(q, 'lenche', 0, 2.75, 0.05, 0.8));
  });
  // strings of paper flags from house to house
  const K = [C.red, '#ffc53a', '#ffffff', '#35a0d6', '#1f9a92'];
  for (const [a, b] of [
    [
      [-13.3, UP + 4.7, -33.0],
      [1.3, UP + 4.9, -29.0],
    ],
    [
      [-13.3, UP + 5.0, -25.0],
      [1.3, UP + 4.5, -28.4],
    ],
  ]) {
    // prettier-ignore
    const at = cable(out, a, b, 0.7, { r: 0.008, c: '#8a7a98', n: 10 });
    for (let i = 1; i < 26; i++) { const p = at(i / 26); out.poly([[p[0] - 0.14, p[1], p[2]], [p[0], p[1] - 0.32, p[2] + 0.02], [p[0] + 0.14, p[1], p[2]]], { m: 'cloth', c: K[i % 5], s: null, two: 1 }); } // prettier-ignore
  }
}
/** washing, pots, a chair with a basket: the lane and the alley */
export function lane(out) {
  const K = ['#ffffff', '#ff9f8a', '#8fd0ee', '#ffd56b', '#ffffff', '#9fe0d0', '#f7b0c8'];
  const w = (x, y, d, l, k = 0) =>
    washing(out, [x, UP + y, -26.1], [x + d, UP + y + 0.15, -20.8], l, K.slice(k).concat(K));
  w(3.6, 3.1, 0.3, 'tsk'), w(6.0, 3.7, -0.3, 'hst', 2), w(11.6, 3.2, 0.2, 'sts', 1), w(12.6, 4.0, 0, 'th', 3), w(-16.0, 3.2, 0.2, 'stk', 4), w(-20.4, 3.6, -0.2, 'hs', 1); // prettier-ignore
  out.in(0, UP, 0, 0, (o) => {
    for (const [x, z, c, c2, r] of [
      [5.95, -25.75, C.tile2, HUE.red, 0.26],
      [15.7, -25.7, C.tile2, C.bougain, 0.3],
      [-18.6, -25.75, C.tile2, C.bougain, 0.3],
    ]) {
      // prettier-ignore
      const y = tub(o, x, z, r, 0.42, c);
      bush(o, x, y + r * 0.8, z, r * 1.3, { bloom: c2, c: C.leaf, tufts: 8, dabs: 8 }),
        bush(o, x - 0.06, y + r * 1.8, z, r * 0.85, { bloom: c2, c: C.leaf2, tufts: 6, dabs: 6 });
    }
    // five steps up to the bridge
    for (let i = 0; i < 5; i++) o.span([-24.2, 0, -23.95], [-22.5 - i * 0.34, (FORT - UP) * ((i + 1) / 5), -21.85], { m: 'wall', c: '#e3c2a8', cap: tone('#e9ceb2', i % 2 ? 0.05 : 0), s: 'stone', skip: 'y' }); // prettier-ignore
  });
  // the wall over the passage, beside the bridge
  out.span([-24.19, UP, -26.2], [-23.84, UP + 0.95, -23.95], { m: 'wall', c: C.fort, cap: C.fort3, s: 'stone', skip: 'y' });
  out.in(-22.0, UP, -26.15, 0, (o) => sign(o, 'fort', 0, 2.35, 0.05, 1.45, { board: C.navy, t: 0.03, edge: 0.03 }));
}
// ---------- the bridge, and the passage under it ----------
export function bridge(out) {
  const { z, w, x0, x1 } = BRIDGE,
    m = (x0 + x1) / 2,
    l = x1 - x0;
  out.span([x0 - 0.1, FORT - 0.32, z - w / 2], [x1 + 0.1, FORT - 0.004, z + w / 2], {
    m: 'wall',
    c: '#5a4a72',
    cap: '#c99a76',
    s: 'deck',
  });
  for (let i = 0; i < 9; i++) floorOn(out, rect(x0 + 0.02 + (i * l) / 9, z - w / 2 + 0.05, x0 + ((i + 1) * l) / 9 - 0.02, z + w / 2 - 0.05), tone('#c99a76', (i % 3) * 0.06), FORT + 0.005); // prettier-ignore
  for (const s of [-1, 1])
    out.in(m, FORT, z + s * (w / 2 - 0.05), s < 0 ? 0 : PI, (o) =>
      railing(o, -l / 2, l / 2, 0, 0, { h: 1.0, c: C.iron, solid: 1 }),
    );
}
export function passage(out) {
  const x0 = -27, x1 = -24.2, z1 = -29.5; // prettier-ignore
  // its two walls, its end with a blue gate and lamplight behind it
  out.in(x1, 0, -22.2, -PI / 2, (o) => rubble(o, -7.3, 7.2, 0, UP, 0.012, '#dcb49c', 31)); // prettier-ignore
  out.in(x0, 0, -20.4, PI / 2, (o) => {
    rubble(o, -9.08, 9.1, 0, FORT, 0.012, C.fort2, 33);
    // where one comes along the quay: a long blue cloth with an anchor, an arrow slit, an old ring, capers that grow out of the wall
    cloth(o, [[-8.0, 4.1, 0.1], [-6.7, 4.1, 0.1], [-6.72, 1.5, 0.16], [-7.98, 1.5, 0.16]], C.blue2, { amp: 0.05, n: [4, 6], ph: 2 }), beam(o, [-8.15, 4.08, 0.03], [-6.55, 4.16, 0.14], C.wood2); // prettier-ignore
    flat(o, rect(-7.38, 2.15, -7.32, 3.3), 0.24, HUE.cream, { two: 1 }), flat(o, arc(-7.35, 2.55, 0.42, PI * 1.05, PI * 1.95, 12).concat(arc(-7.35, 2.55, 0.33, PI * 1.95, PI * 1.05, 12)), 0.244, HUE.cream, { two: 1 }), flat(o, rect(-7.58, 3.02, -7.12, 3.09), 0.244, HUE.cream, { two: 1 }), flat(o, disc(-7.35, 3.4, 0.1, 12), 0.244, HUE.cream, { two: 1 }); // prettier-ignore
    flat(o, rect(-5.95, 1.7, -5.83, 2.9), 0.035, '#4a4a80'), beam(o, [-6.12, 1.56, 0], [-5.66, 1.68, 0.1], C.fort3);
    o.tube(
      Array.from({ length: 13 }, (_, k) => [
        -5.2 + cos((k / 12) * 2 * PI) * 0.15,
        0.95 + sin((k / 12) * 2 * PI) * 0.15,
        0.07,
      ]),
      0.025,
      Q(C.iron),
    );
    for (const [x, y, r] of [[-8.6, 3.0, 0.2], [-5.1, 3.7, 0.24], [-8.75, 1.35, 0.16]]) bush(o, x, y, 0.08, r, { c: C.leaf, bloom: '#ffffff', tufts: 6, dabs: 5 }); // prettier-ignore
  });
  out.span([x0 - 0.2, 0, z1 - 0.5], [x1 + 0.2, 6.4, z1], { m: 'wall', c: C.fort, cap: C.stone, s: 'stone' });
  out.in((x0 + x1) / 2, 0, z1, 0, (o) => {
    rubble(o, -1.4, 1.4, 0, 6.3, 0.01, C.fort, 35);
    const q = R(0, 0, 1.9, 2.5, 0.7);
    surround(o, q, 0.18, C.stone, { key: 1 }), lit.flat(o, rect(-0.95, 0, 0.95, 2.0).concat([[0.7, 2.5], [0, 2.7], [-0.7, 2.5]].slice(0, 0)), 0.03, '#ffcf86'), boardsOn(o, -0.95, 0, -0.35, 2.5, 0.035, C.blue2, { n: 4 }), boardsOn(o, 0.35, 0, 0.95, 2.5, 0.035, C.blue2, { n: 4 }); // prettier-ignore
    pool(o, 0, 0.03, 0.9, 1.0, 0.9, { a: 0.34, c: '#ffc070' });
  });
  paving(out, x0, z1, x1, -15.1, {
    w: 0.6,
    l: 0.44,
    gap: 0.03,
    half: 1,
    cs: ['#c9a49c', '#bf9a94', '#d2b0a6', '#c49f98'],
    joint: 0,
  });
  // here boats are mended: one lies bottom up on trestles, half of it freshly painted
  out.in(-25.05, 0, -26.4, 0.04, (o) => {
    for (const z of [-1.1, 1.1]) o.box([0, 0.24, z], [1.2, 0.48, 0.12], { m: 'wall', c: C.wood, s: 'wood' });
    o.in(0, 0, 0, 0, (p) => {
      const n = 10, m = 8, l = 3.6, w = 1.3, b = (t) => Math.max(0.03, (1 - abs(2 * t - 1) ** 2.4) ** 0.74), P = (i, k) => { const t = i / n, a = (k / m) * PI; return [-(w / 2) * b(t) * cos(a), 0.48 + 0.62 * (0.55 + 0.45 * b(t)) * sin(a) ** 0.75, (t - 0.5) * l]; }; // prettier-ignore
      for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) p.poly([P(i, k), P(i + 1, k), P(i + 1, k + 1), P(i, k + 1)], Q(k < 1 || k > 6 ? HUE.cream : i < 5 ? '#1f9a92' : '#c9a98a', { two: 1 })); // prettier-ignore
      for (const [y, a, b] of [[0.74, 1.2, 3.1], [0.95, 0.95, 2.5], [1.09, 0.6, 1.7]]) p.hardBox([0, (y + 0.48) / 2, 0], [a, y - 0.48, b], { s: 'wood' }); // prettier-ignore
    });
    o.lathe(
      [0.85, 0, 1.5],
      [
        [0.12, 0],
        [0.12, 0.25, '#dfe8f2'],
        [0, 0.22, '#1f9a92'],
      ],
      W('#dfe8f2', { seg: 10 }),
    );
  });
  // nets on nails, lanterns, floats in a string, a shelf of ropes
  out.in(x0, 0, -19.6, PI / 2, (o) => {
    for (const [x, c] of [[-2.4, '#3aa79c'], [0.2, '#e07a5a'], [3.0, '#3aa79c']]) cloth(o, [[x - 0.9, 2.5, 0.08], [x + 0.9, 2.45, 0.08], [x + 0.6, 0.7, 0.18], [x - 0.7, 0.6, 0.18]], c, { amp: 0.06, n: [5, 4], ph: x }), [-0.8, -0.3, 0.2, 0.7].forEach((d, i) => o.ball([x + d, 2.45 - (i % 2) * 0.1, 0.13], 0.075, Q('#ffc53a', { seg: 8, rings: 6 }))); // prettier-ignore
    for (const x of [-1.1, 1.6]) lit.box(o, [x, 2.55, 0.16], [0.2, 0.28, 0.2], '#ffe0a0'), beam(o, [x - 0.13, 2.83, 0.03], [x + 0.13, 2.88, 0.29], C.iron), pool(o, x, 2.3, 0.03, 0.9, 1.0, { wall: 1, a: 0.3, c: '#ffc070' }); // prettier-ignore
  });
  nets(out, -26.45, 0, -16.6, 0.5, '#e07a5a', 6, HUE.cream);
}
// ---------- the fort ----------
const merlons = (out, x0, x1, y, z, d, c, s = null) => {
  const n = round((x1 - x0) / 1.7);
  for (let i = 0; i < n; i++) {
    const a = x0 + ((x1 - x0) * (i + 0.12)) / n,
      b = x0 + ((x1 - x0) * (i + 0.74)) / n;
    out.span([a, y, z - d], [b, y + 0.75, z], W(c, { cap: C.fort3, s, d: 1 }));
  }
};
export function fort(out) {
  const { x0, x1, z0, z1 } = TERRACE,
    F = FSTAIR,
    zt = F.z0, // the wall behind the stair
    xl = F.x - F.n * F.go; // where the landing begins
  out.span([x0 - 0.8, BED, z0 - 0.8], [x1, FORT, zt], { m: 'wall', c: C.fort, cap: '#dfbf9c', s: 'stone', skip: 'y' });
  out.in(0, FORT, 0, 0, (o) =>
    paving(o, x0, z0, x1, zt, {
      w: 0.95,
      l: 0.7,
      gap: 0.03,
      half: 1,
      cs: ['#ecd0ae', '#e3c4a2', '#f2dabb', '#e8caa8'],
      joint: 0,
    }),
  );
  // the south wall in the sun, big blocks; the stair along it; the landing over the water
  out.in(0, 0, zt, 0, (o) => rubble(o, xl - 3, x1, 0, FORT, 0.012, C.fort, 41, { k: 1.25 }));
  out.in(F.x, 0, (F.z0 + F.z1) / 2, PI / 2, (o) =>
    stairs(o, F.z1 - F.z0, F.n, { rise: F.rise, go: F.go, c: '#efcfb2' }),
  );
  out.span([x0 - 0.8, BED, zt], [xl, FORT, F.z1], { m: 'wall', c: C.fort, cap: '#ecd0ae', s: 'stone', skip: 'y' });
  // the wall of the stair on the side of the water: it climbs with it
  for (let i = 0; i < 6; i++) { const a = F.x + 0.012 - (i * F.n * F.go) / 6, b = F.x + 0.012 - ((i + 1) * F.n * F.go) / 6, y = FORT * ((i + 1) / 6); out.span([b, 0, F.z1 - 0.26], [a, y + 0.62, F.z1], { m: 'wall', c: C.fort, cap: C.fort3, s: 'stone' }), out.in(0, 0, F.z1, 0, (o) => rubble(o, b, a, 0, y + 0.6, 0.012, C.fort, 50 + i)); } // prettier-ignore
  out.in(0, 0, F.z1, 0, (o) => rubble(o, x0 - 0.8, xl, -1.4, FORT + 0.9, 0.012, C.fort, 44, { k: 1.2 }));
  out.span([x0 - 0.8, FORT, F.z1 - 0.4], [xl, FORT + 0.92, F.z1], { m: 'wall', c: C.fort, cap: C.fort3, s: 'stone' });
  // breastworks: to the passage and over the stair one leans on them, towards the sea they stand high
  out.span([xl + 0.1, FORT, zt - 0.4], [x1, FORT + 0.92, zt], { m: 'wall', c: C.fort, cap: C.fort3, s: 'stone' });
  for (const [a, b] of [[zt - 0.4, BRIDGE.z + BRIDGE.w / 2], [BRIDGE.z - BRIDGE.w / 2, z0]]) out.span([x1 - 0.4, FORT, b], [x1, FORT + 0.92, a], { m: 'wall', c: C.fort, cap: C.fort3, s: 'stone' }); // prettier-ignore
  // and their blocks, on the side one leans on
  out.in(0, 0, zt - 0.4, PI, (o) => rubble(o, -x1 + 0.4, -xl - 0.1, FORT, FORT + 0.92, 0.012, C.fort2, 52, { k: 1.1 }));
  out.in(0, 0, F.z1 - 0.4, PI, (o) => rubble(o, -xl, -x0, FORT, FORT + 0.92, 0.012, C.fort2, 53, { k: 1.1 }));
  out.in(x1 - 0.4, 0, 0, -PI / 2, (o) => (rubble(o, BRIDGE.z + BRIDGE.w / 2, zt - 0.4, FORT, FORT + 0.92, 0.012, C.fort2, 54, { k: 1.1 }), rubble(o, z0, BRIDGE.z - BRIDGE.w / 2, FORT, FORT + 0.92, 0.012, C.fort2, 55, { k: 1.1 })));
  const H = FORT + 2.5;
  out.span([x0 - 0.8, FORT, z0 - 0.8], [x0, H, F.z1], { m: 'wall', c: C.fort, cap: C.fort3, s: 'stone' }), out.span([x0, FORT, z0 - 0.8], [x1, H, z0], { m: 'wall', c: C.fort, cap: C.fort3, s: 'stone' }); // prettier-ignore
  out.in(
    x0,
    0,
    (z0 + F.z1) / 2,
    PI / 2,
    (o) => (rubble(o, -10.2, 10.2, FORT, H, 0.012, C.fort2, 46), merlons(o, -10.2, 10.2, H, 0, 0.6, C.fort, 'stone')),
  );
  out.in(
    (x0 + x1) / 2,
    0,
    z0,
    0,
    (o) => (rubble(o, -4.8, 4.8, FORT, H, 0.012, C.fort2, 47), merlons(o, -4.8, 4.8, H, 0, 0.6, C.fort, 'stone')),
  );
}
export function towers(out) {
  // the square tower of the king, with a door, narrow windows, and the flag of the town
  out.in(-33.9, 0, -27.0, 0, (o) => {
    const s = 5.4, a = s / 2, h = 15.5; // prettier-ignore
    o.span([-a, FORT, -a], [a, h, a], { m: 'wall', c: C.fort, cap: C.fort3, s: 'stone', skip: 'y' });
    for (const [t, k] of [
      [0, 71],
      [PI / 2, 73],
      [-PI / 2, 75],
      [PI, 77],
    ])
      o.in(0, 0, 0, t, (q) => {
        // prettier-ignore
        rubble(q, -a, a, FORT, h, a + 0.012, C.fort, k, { k: 1.5, gap: 0.3 });
        for (const y of [8.2, 11.6]) flat(q, R(0.8 - (y > 9 ? 1.4 : 0), y, 0.34, 1.3).length ? rect(-0.17 + (y > 9 ? -0.6 : 0.8), y, 0.17 + (y > 9 ? -0.6 : 0.8), y + 1.3) : [], a + 0.04, '#4a4a80'), beam(q, [(y > 9 ? -0.6 : 0.8) - 0.32, y - 0.16, a], [(y > 9 ? -0.6 : 0.8) + 0.32, y - 0.02, a + 0.12], C.fort3); // prettier-ignore
        beam(q, [-a - 0.16, h - 0.5, a - 0.02], [a + 0.16, h - 0.2, a + 0.2], C.fort3),
          merlons(q, -a, a, h, a + 0.02, 0.45, C.fort);
      });
    o.in(
      0,
      0,
      a,
      0,
      (q) => (
        surround(q, R(-0.9, FORT, 1.1, 2.1, 0.45), 0.16, C.fort3, { key: 1, d: 0.12 }),
        boardsOn(q, -1.45, FORT, -0.35, FORT + 2.2, 0.06, C.wood, { n: 5 })
      ),
    );
    o.rod([0, h, 0], [0, h + 4.2, 0], 0.05, W('#f4f7fa', { seg: 6 }));
    cloth(
      o,
      [
        [0.05, h + 4.1, 0],
        [2.2, h + 4.1, 0],
        [2.2, h + 2.8, 0],
        [0.05, h + 2.8, 0],
      ],
      '#ffffff',
      { amp: 0.16, n: [6, 3] },
    );
    cloth(o, [[0.05, h + 3.62, 0.03], [2.2, h + 3.62, 0.03], [2.2, h + 3.28, 0.03], [0.05, h + 3.28, 0.03]], '#3f8fe0', { amp: 0.16, n: [6, 1] }), cloth(o, [[0.96, h + 4.1, 0.03], [1.3, h + 4.1, 0.03], [1.3, h + 2.8, 0.03], [0.96, h + 2.8, 0.03]], '#3f8fe0', { amp: 0.16, n: [1, 3], ph: 1.7 }); // prettier-ignore
  });
  // the round one at the mouth of the harbour: a light stood on it once
  out.in(-42.4, 0, -10.4, 0, (o) => {
    o.box([0, 0.6, 0], [8.4, 4.4, 7.6], W(C.fort2, { cap: C.fort3 }));
    o.lathe(
      [0, 2.6, 0],
      [
        [2.7, 0],
        [2.45, 0.7],
        [2.3, 11],
        [2.75, 11.6],
        [2.75, 12.8],
        [2.5, 12.8],
        [2.5, 12.1],
        [1.7, 12.1],
      ],
      W(C.fort, { seg: 24 }),
    );
    for (let i = 0; i < 20; i++) { const a = (i / 20) * 2 * PI; o.box([sin(a) * 2.62, 13.75, cos(a) * 2.62], [0.24, 0.7, 0.34], W(C.fort3, { yaw: a })); } // prettier-ignore
    o.lathe(
      [0, 14.7, 0],
      [
        [1.5, 0],
        [1.5, 1.8],
        [1.72, 1.9],
        [1.5, 2.3],
        [1.0, 3.0],
        [0.3, 3.4],
        [0.22, 4.0],
        [0, 4.3],
      ],
      W(C.fort3, { seg: 18 }),
    );
    for (const [y, a] of [[6, 0.9], [9.5, 1.7], [6.6, 2.4], [15.2, 1.2], [15.2, 2.2]]) { const r = y > 14 ? 1.52 : 2.42; o.poly([[-0.2, 0], [0.2, 0], [0.2, 0.9], [-0.2, 0.9]].map(([u, v]) => [sin(a + u / r) * r, y + v, cos(a + u / r) * r]), W('#4a4a80', { two: 1 })); } // prettier-ignore
    for (let i = 0; i < 9; i++) { const a = i * 0.7; egg(o, [sin(a) * 4.9, -0.6, cos(a) * 4.4], [1.1 + (i % 3) * 0.3, 0.7, 0.9], W(tone('#e8dcc8', (i % 3) * -0.08), { seg: 8, rings: 6 })); } // prettier-ignore
  });
}
/** a garden up there: an olive, lavender, a bench, a telescope for the view */
export function terrace(out) {
  out.in(0, FORT, 0, 0, (o) => {
    o.lathe(
      [-30.6, 0, -18.4],
      [
        [1.15, 0],
        [1.2, 0.4],
        [1.02, 0.4],
        [1.0, 0.3],
        [0, 0.32],
      ],
      { m: 'wall', c: C.fort3, s: 'stone', seg: 20 },
    );
    o.hose(
      [
        [-30.6, 0.3, -18.4],
        [-30.75, 1.0, -18.35],
        [-30.45, 1.7, -18.45],
        [-30.5, 2.5, -18.3],
      ],
      [0.24, 0.17, 0.15, 0.08],
      Q('#9a8488', { seg: 9 }),
    );
    o.hard({ t: 'cyl', c: o.P(-30.63, 1.4, -18.4), r: 0.19, h: 1.1 }, { s: 'wood', d: 1 });
    for (const [x, y, z, r] of [[-30.6, 2.7, -18.3, 0.95], [-31.3, 2.4, -18.6, 0.62], [-29.9, 2.35, -18.1, 0.66], [-30.3, 3.25, -18.7, 0.6]]) bush(o, x, y, z, r, { c: C.olive, tufts: 16, dabs: 10 }); // prettier-ignore
    for (let i = 0; i < 9; i++)
      flower(o, -30.6 + cos(i * 0.7) * 0.75, 0.34, -18.4 + sin(i * 0.7) * 0.75, 0.42, '#8f7fe0', 'spike');
    for (const [x, z, n] of [
      [-35.8, -14.6, 6],
      [-35.9, -21.4, 6],
    ]) {
      // prettier-ignore
      o.box([x, 0.16, z], [0.7, 0.32, 1.7], { m: 'wall', c: C.fort3, cap: '#a77a62', s: 'stone' });
      for (let i = 0; i < n; i++)
        bush(o, x + (i % 2 ? 0.12 : -0.12), 0.46, z - 0.65 + (i * 1.3) / (n - 1), 0.24, {
          c: '#8a9a80',
          bloom: '#9a86ea',
          tufts: 8,
          dabs: 12,
        });
    }
    bench(o, -33.2, -20.4, PI / 2, { w: 1.7, h: 0.43, c: C.wood2, c2: C.iron });
    lampPost(o, -28.0, -16.6, { h: 3.2, c: C.iron, arms: 1, globe: '#fff6dc' });
    // the telescope looks over the harbour to the church on its hill
    o.in(-31.6, 0, -12.2, 0.35, (q) => (q.drum([0, 0, 0], 0.09, 1.25, { m: 'prop', c: C.blue2, s: 'metal', seg: 10 }), q.rod([0, 1.26, -0.28], [0, 1.44, 0.34], 0.1, Q('#dfe8f2', { seg: 12 })), q.rod([0, 1.23, -0.38], [0, 1.26, -0.28], 0.06, Q(C.iron, { seg: 10 })), q.box([0, 0.02, 0], [0.46, 0.04, 0.46], Q(C.iron, { skip: 'y' })))); // prettier-ignore
    out.in(-29.2, 0, -11.75, 0, (q) => q.in(0, 0, 0, PI, (e) => sign(e, 'vue', 0, 0.55, 0.03, 0.95)));
  });
}
export { hull, sqrt, holdOn, tiled };
