// The quays, and what stands on them: the market under the mirror roof, the stand with tops, newspapers, the café's tables, the bus one comes with.
// Pure, runs in node.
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
  holdOn,
  cable,
  tone,
  arc,
  pool,
  dice,
  topPic,
  blob,
  mix,
} from '../kit/draw.js';
import { table, chair, bush, pot, bunch, crate, easel, parasol, bench, lampPost, bulbs } from '../kit/things.js'; // prettier-ignore
import { paving, strip } from '../kit/ground.js';
import { boardsOn, glass } from '../kit/build.js';
import { C } from './look.js';
import { G, ROOF, BED, N, S, E, TABLES } from './plan.js';
import { nets, tub } from './boats.js';
import { sign } from './signs.js';
const { PI, cos, sin, round, abs, max } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  Q = (c, o) => ({ m: 'prop', c, s: null, ...o });
// ---------- ground ----------
/** the bottom of the basin and of the sea. It is there so that one stands on something in the water: nobody sees it */
export const bed = (out) =>
  out.span([-320, BED - 0.4, -90], [E + 0.3, BED, 110], { m: 'wall', c: '#1c6f8f', s: 'ground', skip: 'yxXzZ' });
/** a wall of big blocks down into the water, from a to b along x (rot 0) */
const face = (out, l, seed) => {
  const r = dice(seed);
  flat(out, rect(0, -1.6, l, -0.02), 0.012, C.stone2, { m: 'wall' });
  for (const [y0, y1] of [[-0.36, -0.03], [-0.72, -0.38], [-1.1, -0.74]]) // prettier-ignore
    for (let x = r.in(0, 0.6); x < l; ) {
      const w = r.in(0.9, 1.7);
      flat(
        out,
        rect(x + 0.02, y0, Math.min(l, x + w) - 0.02, y1),
        0.02,
        tone(y1 < -0.3 ? '#a8a37f' : C.stone, r.in(-0.14, 0.08)),
        { m: 'wall' },
      );
      x += w;
    }
  // the green line where the water stood in the night
  flat(out, rect(0, -0.62, l, -0.44), 0.026, '#7f9c5c', { m: 'wall' });
};
/** an iron bollard for thick ropes */
const bollard = (out, x, z, c = C.iron) => out.lathe([x, 0, z], [[0.2, 0], [0.2, 0.05], [0.13, 0.1], [0.12, 0.34], [0.2, 0.42], [0.19, 0.5], [0.08, 0.55], [0, 0.55]], { m: 'prop', c, s: 'metal', seg: 12 }); // prettier-ignore
export function quays(out) {
  const o = { m: 'wall', c: C.stone2, cap: C.joint, s: 'ground', skip: 'y' };
  out.span([E, -1.6, -40], [40, 0, 32], o); // the head quay and everything east of it
  out.span([-40, -1.6, -40], [E, 0, N], { ...o, skip: 'yX' });
  out.span([-20, -1.6, S], [E, 0, 32], { ...o, skip: 'yX' });
  out.in(-40, 0, N, 0, (q) => face(q, 45, 3)), out.in(E, 0, N, -PI / 2, (q) => face(q, 22, 5)), out.in(E, 0, S, PI, (q) => face(q, 25, 8)); // prettier-ignore
  // granite: long flags on the big quay, smaller ones along the arcades
  const g = [C.quay, C.quay3, C.quay2, C.quay, tone(C.quay, 0.12), C.quay3];
  paving(out, E + 0.42, -9.0, 23.2, 17, { w: 1.5, l: 0.9, gap: 0.03, half: 1, cs: g, joint: 0 });
  paving(out, -40, -11.4, 23.2, -9.42, {
    w: 1.3,
    l: 0.98,
    gap: 0.03,
    half: 1,
    cs: g.map((c) => tone(c, 0.05)),
    joint: 0,
  });
  paving(out, -28, -15.1, 23.2, -11.4, {
    w: 0.9,
    l: 0.62,
    gap: 0.03,
    half: 1,
    cs: ['#efcfae', '#e8c2a2', '#f3d9ba', '#e9c9ab', '#f1d3b0'],
    joint: 0,
  });
  paving(out, -20, S + 0.42, E + 0.42, 17.1, {
    w: 1.1,
    l: 0.9,
    gap: 0.03,
    half: 1,
    cs: ['#d8cbd2', '#cfc0cb', '#ded3d6'],
    joint: 0,
  });
  paving(out, -12, 17.1, -5, 21.7, {
    w: 0.7,
    l: 0.5,
    gap: 0.03,
    half: 1,
    cs: ['#e2c0a6', '#d9b49c', '#e8ccb0'],
    joint: 0,
  });
  // the edge stones, one long pale line round the water
  for (const [x0, z0, x1, z1] of [
    [-40, N - 0.42, E, N],
    [E, N - 0.42, E + 0.42, S],
    [-20, S, E, S + 0.42],
  ]) {
    // prettier-ignore
    const along = x1 - x0 > z1 - z0,
      l = along ? x1 - x0 : z1 - z0,
      n = round(l / 1.6);
    for (let i = 0; i < n; i++) {
      const a = (i * l) / n + 0.012,
        b = ((i + 1) * l) / n - 0.012;
      floorOn(
        out,
        along ? rect(x0 + a, z0, x0 + b, z1) : rect(x0, z0 + a, x1, z0 + b),
        tone('#fbf2e2', ((i * 5) % 3) * -0.04),
        0.008,
      );
    }
  }
  for (const [x, z] of [[-24, N - 0.7], [-15.6, N - 0.7], [-11.4, N - 0.7], [-3.4, N - 0.7], [2.2, N - 0.7], [E + 0.7, -4.4], [E + 0.7, 0.2], [E + 0.7, 5.2], [E + 0.7, 10.4], [2.4, S + 0.7], [-2.6, S + 0.7], [-11.4, S + 0.7], [-16.6, S + 0.7]]) bollard(out, x, z, z > 12 ? C.blue2 : C.iron); // prettier-ignore
  // iron steps down to the water, and rings
  for (const [x, z, a] of [[E, -2.9, -PI / 2], [E, 11.2, -PI / 2], [-6, S, PI], [-13.6, N, 0], [4.6, N, 0]]) // prettier-ignore
    out.in(x, 0, z, a, (q) => {
      for (const s of [-0.24, 0.24]) q.tube([[s, 0.5, -0.32], [s, 0.62, -0.1], [s, 0.42, 0.09], [s, -1.3, 0.09]], 0.026, Q('#5f7fb8')); // prettier-ignore
      for (let i = 0; i < 5; i++)
        q.rod([-0.24, -0.05 - i * 0.27, 0.09], [0.24, -0.05 - i * 0.27, 0.09], 0.02, Q('#5f7fb8', { seg: 6 }));
    });
  // wear: a rail of the old harbour train in the granite, patches, a drain, fish scales that glitter
  for (const d of [0, 0.62]) strip(out, [[6.9 + d, -9], [6.9 + d, 16.6]], -0.05, 0.05, '#a99aa8', { y: 0.012 }), strip(out, [[6.9 + d, -9], [6.9 + d, 16.6]], -0.012, 0.012, '#6f6a90', { y: 0.015 }); // prettier-ignore
  for (const [x, z, a, b, k] of [[14.6, 11, 1.5, 0.9, 0], [18.6, -3.6, 1.2, 1.7, 1], [-9.5, -12.6, 1.6, 0.7, 0], [9.2, -7.2, 1.3, 0.8, 1], [2.6, -11.7, 1.1, 0.45, 1], [16.4, 0.5, 0.95, 0.55, 1], [15.2, 3.1, 0.6, 0.34, 1], [17.0, 3.6, 0.5, 0.42, 1]]) blob(out, x, z, a * 0.8, b * 0.8, z < -9 ? '#d9c0ac' : '#c3cfe6', 0.0115, round(x * 7 + 99)), k && z > -9 && blob(out, x - a * 0.18, z + b * 0.2, a * 0.42, b * 0.16, '#e6eff8', 0.0155, round(x * 5 + 40)); // prettier-ignore
  out.in(17.3, 0, 12.6, 0, (q) => (floorOn(q, disc(0, 0, 0.36, 16), '#8b7f9c', 0.012), floorOn(q, disc(0, 0, 0.3, 16), '#6f6a90', 0.015), [-0.15, 0, 0.15].forEach((x) => floorOn(q, rect(x - 0.03, -0.22, x + 0.03, 0.22), '#a99aa8', 0.018)))); // prettier-ignore
}
// ---------- the mirror roof ----------
/** a thin sheet on eight slim posts. Its underside is a mirror: mirror.js hangs the picture there. This here is what one sees without it */
export function roof(out) {
  const { w, l, h, posts, px } = ROOF,
    [a, b] = [w / 2, l / 2];
  out.span([-a, h, -b], [a, h + 0.13, b], { m: 'wall', c: C.steel, cap: '#c9d3e2', s: 'metal', skip: 'y' });
  out.poly([[-a, h, -b], [a, h, -b], [a, h, b], [-a, h, b]], W('#a9cfe0')); // prettier-ignore
  for (const [x0, z0, x1, z1] of [[-a, b, a, b], [a, b, a, -b], [a, -b, -a, -b], [-a, -b, -a, b]]) out.rod([x0 * 1.002, h + 0.065, z0 * 1.001], [x1 * 1.002, h + 0.065, z1 * 1.001], 0.075, W('#ffffff', { seg: 8 })); // prettier-ignore
  for (const z of posts)
    for (const s of [-1, 1]) {
      out.lathe(
        [s * px, 0, z],
        [
          [0.24, 0],
          [0.24, 0.03],
          [0.07, 0.05],
          [0.065, h],
        ],
        { m: 'wall', c: '#8b9dbb', s: 'metal', seg: 12, as: 'none' },
      );
      out.hard({ t: 'cyl', c: out.P(s * px, h / 2, z), r: 0.08, h: h / 2 }, { s: 'metal' });
    }
}
// ---------- fish ----------
const KIND = {
  rascasse: ['#ee4a35', '#ffb08a', 0.46, 0.2], rouget: ['#f27a68', '#ffd0bd', 0.36, 0.13], dorade: ['#9fb4cc', '#f1f4f8', 0.42, 0.2], sardine: ['#4f86c4', '#e6eef6', 0.24, 0.07],
  loup: ['#7f97b4', '#eef3f8', 0.56, 0.14], merlan: ['#c0b9b4', '#f8f2ea', 0.42, 0.11], maquereau: ['#2f8f8f', '#e3f0ee', 0.38, 0.1],
}; // prettier-ignore
/** a fish lying on its side: x, y, z its middle, yaw where it looks */
export const fish = (out, kind, x, y, z, yaw, k = 1) =>
  out.in(x, y, z, yaw, (o) => {
    const [c, c2, l0, h0] = KIND[kind],
      l = l0 * k,
      h = h0 * k,
      n = 6,
      e = (t) => Math.sin(PI * Math.min(1, t * 0.86 + 0.1)) ** 0.8,
      P = (t, s, y) => [((s * h) / 2) * e(t), y * h * 0.5 * e(t), (0.5 - t) * l];
    for (let i = 0; i < n; i++) {
      const [u, v] = [i / n, (i + 1) / n];
      for (const [a, b, p, q, col] of [[-1, -0.25, 0, 0.42, c], [-0.25, 0.42, 0.42, 0.42, tone(c, 0.2)], [0.42, 1, 0.42, 0, c2]]) o.poly([P(u, a, p), P(v, a, p), P(v, b, q), P(u, b, q)], W(col, { two: 1 })); // prettier-ignore
    }
    o.poly([[0, 0.02, -l * 0.42], [-h * 0.5, 0.03, -l * 0.66], [0, 0.03, -l * 0.58], [h * 0.5, 0.03, -l * 0.66]], W(tone(c, -0.12), { two: 1 })); // prettier-ignore
    if (kind === 'rascasse') for (let i = 0; i < 5; i++) o.poly([[-h * 0.4, 0.02, l * (0.24 - i * 0.1)], [-h * 0.82, 0.05, l * (0.2 - i * 0.1)], [-h * 0.4, 0.02, l * (0.16 - i * 0.1)]], W('#ff8a5a', { two: 1 })); // prettier-ignore
    o.ball([-h * 0.12, h * 0.24, l * 0.34], h * 0.09, W('#ffffff', { seg: 6, rings: 4 })),
      o.ball([-h * 0.12, h * 0.29, l * 0.345], h * 0.055, W(HUE.navy, { seg: 6, rings: 4 }));
  });
/** a slanting bed of ice w wide with rows of fish on it. rows: [[kind, how many], ..] from the back to the front */
const ice = (out, w, y, z0, z1, rows, seed = 2) => {
  const rise = 0.26,
    d = z1 - z0,
    r = dice(seed),
    Y = (z) => y + rise * ((z1 - z) / d);
  out.poly(
    [
      [-w / 2, y, z1],
      [w / 2, y, z1],
      [w / 2, y + rise, z0],
      [-w / 2, y + rise, z0],
    ],
    W('#dff1f6'),
  );
  out.poly(
    [
      [-w / 2, y - 0.1, z1],
      [w / 2, y - 0.1, z1],
      [w / 2, y, z1],
      [-w / 2, y, z1],
    ],
    W('#f6fbfd'),
  );
  for (let i = 0; i < w * 26; i++) {
    const x = r.in(-w / 2 + 0.05, w / 2 - 0.05), z = r.in(z0 + 0.03, z1 - 0.03); // prettier-ignore
    out.box([x, Y(z) + 0.012, z], [0.05, 0.04, 0.05], W(r() < 0.5 ? '#ffffff' : '#bfe0ec', { yaw: r() * 3 }));
  }
  rows.forEach(([kind, n, k = 1], i) => {
    const z = z0 + (d * (i + 0.5)) / rows.length;
    for (let j = 0; j < n; j++)
      fish(
        out,
        kind,
        -w / 2 + (w * (j + 0.5)) / n,
        Y(z) + 0.035,
        z,
        r.in(-0.16, 0.16) + (kind === 'sardine' ? 0 : 0.35),
        k,
      );
  });
};
/** crushed parsley, lemons, a pan scale, paper: what lies about on such a table */
const lemons = (out, x, y, z, n = 4) => {
  for (let i = 0; i < n; i++)
    egg(
      out,
      [x + (i % 3) * 0.085 - 0.08, y + 0.04 + (i > 2 ? 0.06 : 0), z + (i % 2) * 0.06],
      [0.05, 0.04, 0.04],
      W('#ffd83e', { seg: 8, rings: 5 }),
    );
};
export function stall(out) {
  const [w, h, d] = G.stall.size;
  // the table: blue boards, a wet edge of steel, tubs under it
  out.hardBox([0, h / 2, 0], [w, h, d], { s: 'wood' });
  out.span([-w / 2, 0.1, -d / 2 + 0.01], [w / 2, h - 0.12, d / 2 - 0.04], W('#2467c9')),
    out.span([-w / 2 - 0.04, h - 0.14, -d / 2], [w / 2 + 0.04, h - 0.06, d / 2 + 0.03], W('#dfe8f2'));
  for (let i = 0; i < 15; i++)
    flat(
      out,
      rect(-w / 2 + 0.04 + i * 0.307, 0.12, -w / 2 + 0.3 + i * 0.307, h - 0.16),
      d / 2 - 0.034,
      i % 2 ? '#2f74d8' : '#2467c9',
      { m: 'wall' },
    );
  sign(out, 'nuit', -1.2, 0.5, d / 2 - 0.02, 1.35), sign(out, 'poissons', 1.0, 0.5, d / 2 - 0.02, 1.7);
  // left: what the soup is made of. middle: the good ones. right: sardines by the hundred
  out.in(-1.5, 0, 0, 0, (o) =>
    ice(
      o,
      1.45,
      h - 0.05,
      -0.5,
      0.572,
      [
        ['rascasse', 3, 1.05],
        ['rouget', 5],
      ],
      3,
    ),
  );
  out.in(0.02, 0, 0, 0, (o) =>
    ice(
      o,
      1.45,
      h - 0.05,
      -0.5,
      0.572,
      [
        ['loup', 3, 0.9],
        ['dorade', 4, 0.95],
      ],
      6,
    ),
  );
  out.in(1.54, 0, 0, 0, (o) =>
    ice(
      o,
      1.42,
      h - 0.05,
      -0.5,
      0.572,
      [
        ['sardine', 9, 1.15],
        ['sardine', 10, 1.15],
        ['sardine', 9, 1.15],
      ],
      9,
    ),
  );
  for (const x of [-2.27, -0.74, 0.78, 2.27])
    beam(out, [x - 0.025, h - 0.08, -0.52], [x + 0.025, h + 0.24, 0.58], '#2467c9');
  // on the end: a scale with a dial, paper, lemons
  out.in(-2.62, 0, -0.1, 0, (o) => (o.span([-0.3, 0, -0.4], [0.3, h - 0.1, 0.4], { m: 'wall', c: C.wood2, s: 'wood' }), o.box([0, h - 0.02, -0.1], [0.4, 0.16, 0.3], W(C.red)), o.lathe([0, h + 0.1, -0.1], [[0.05, 0], [0.24, 0.06], [0.22, 0.06], [0, 0.03]], W('#dfe8f2', { seg: 14 })), flat(o, disc(0, h - 0.02, 0.07, 12), 0.055, '#ffffff'), flat(o, [[-0.008, h - 0.02], [0.008, h - 0.02], [0.03, h + 0.035]], 0.06, C.red), lemons(o, 0.02, h - 0.1, 0.28, 4))); // prettier-ignore
  sign(out, 'prix', 2.62, 0.62, 0.36, 0.56, { board: C.wood, t: 0.04, edge: 0.03, roll: 0.05 }), beam(out, [2.5, 0, 0.2], [2.56, 0.9, 0.26], C.wood), beam(out, [2.7, 0, 0.2], [2.76, 0.9, 0.26], C.wood); // prettier-ignore
  // behind her: two posts with red cloth and her name, buckets, an apron on a nail, a heart of rope
  for (const s of [-1, 1]) out.drum([s * 2.15, 0, -1.9], 0.05, 3.1, { m: 'wall', c: C.wood2, s: 'mast', seg: 8 });
  out.rod([-2.3, 3.06, -1.9], [2.3, 3.06, -1.9], 0.045, W(C.wood2, { seg: 8 }));
  for (let i = 0; i < 9; i++) cloth(out, [[-2.1 + i * 0.467, 3.03, -1.88], [-2.1 + (i + 1) * 0.467, 3.03, -1.88], [-2.1 + (i + 1) * 0.467, 2.32, -1.86], [-2.1 + i * 0.467, 2.32, -1.86]], i % 2 ? '#fff4dd' : C.red, { amp: 0.04, n: [1, 3], ph: i * 0.5 }); // prettier-ignore
  sign(out, 'magali', 0, 3.42, -1.86, 2.5, { board: C.red, t: 0.05, edge: 0.05 });
  bulbs(out, [-2.2, 2.98, -1.8], [2.2, 2.98, -1.8], 0.16, 9, ['#fff0bf']);
  for (const [x, c] of [[-1.75, '#35a0d6'], [1.8, '#ffc53a']]) out.lathe([x, 0, -1.7], [[0.2, 0], [0.25, 0.4], [0.23, 0.4], [0.18, 0.3], [0, 0.3]], W(c, { seg: 12, d: 1, s: 'wood' })), floorOn(out, disc(x, -1.7, 0.19, 12), '#9fd8e6', 0.31); // prettier-ignore
  crate(out, -2.5, -1.2, 0.62, 0.4, 0.5, { c: '#4f9fd0' }),
    crate(out, -2.5, -1.2, 0.6, 0.36, 0.48, { y: 0.4, c: '#ffc53a' });
  // water that has run from the table
  floorOn(out, arc(0.4, 1.35, 1.7, 0, PI * 2, 18, 0.5).slice(0, -1), '#c5c6d2', 0.014);
}
/** the smaller stall in the south: a fisher sells what was in his nets. Mussels, urchins, an octopus in a bowl */
export function stall2(out) {
  const [w, h, d] = G.stall2.size;
  out.hardBox([0, h / 2, 0], [w, h, d], { s: 'wood' });
  for (const x of [-1.4, 0, 1.4])
    out.span(
      [x - 0.62, 0, -0.4],
      [x + 0.62, h - 0.12, 0.4],
      W([C.green2, C.wood2, C.green2][round(x / 1.4) + 1], { cap: C.wood }),
    );
  out.span([-w / 2, h - 0.13, -d / 2], [w / 2, h - 0.05, d / 2], W(C.wood2)), cloth(out, [[-w / 2, h - 0.06, d / 2 + 0.02], [w / 2, h - 0.06, d / 2 + 0.02], [w / 2, h - 0.5, d / 2 + 0.04], [-w / 2, h - 0.5, d / 2 + 0.04]], '#1f9a92', { amp: 0.03, n: [9, 2] }); // prettier-ignore
  out.in(-1.35, 0, 0, 0, (o) =>
    ice(
      o,
      1.35,
      h - 0.04,
      -0.46,
      0.5,
      [
        ['maquereau', 5],
        ['merlan', 5],
      ],
      5,
    ),
  );
  // urchins in a basket, mussels in another
  const r = dice(7);
  for (const [x, c, c2] of [
    [0.02, '#4a3a7a', '#7a5ab0'],
    [0.82, '#24306b', '#3f5fa8'],
  ]) {
    // prettier-ignore
    out.lathe([x, h - 0.05, 0.02], [[0.28, 0], [0.36, 0.17], [0.33, 0.17], [0.28, 0.08], [0, 0.08]], W(C.wood2, { seg: 14 }));
    for (let i = 0; i < 13; i++) { const a = i * 2.4, q = 0.075 * Math.sqrt(i); egg(out, [x + cos(a) * q, h + 0.08 + r() * 0.03, 0.02 + sin(a) * q], x > 0.5 ? [0.075, 0.035, 0.045] : [0.075, 0.075, 0.075], W(i % 3 ? c : c2, { seg: 7, rings: 5 })); } // prettier-ignore
  }
  // the octopus: it has its arms over the rim and looks about
  out.lathe(
    [1.62, h - 0.05, 0],
    [
      [0.18, 0],
      [0.34, 0.2],
      [0.31, 0.2],
      [0.17, 0.06],
      [0, 0.06],
    ],
    W('#ffffff', { seg: 14 }),
  );
  egg(out, [1.62, h + 0.22, 0], [0.16, 0.15, 0.17], W('#e8748a', { seg: 12, rings: 8 }));
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.2, q = [cos(a), sin(a)]; out.tube([[1.62 + q[0] * 0.1, h + 0.12, q[1] * 0.1], [1.62 + q[0] * 0.28, h + 0.17, q[1] * 0.28], [1.62 + q[0] * 0.38, h + 0.08, q[1] * 0.38], [1.62 + q[0] * 0.4 + 0.04, h - 0.02, q[1] * 0.4]], 0.028, W('#f08a9a')); } // prettier-ignore
  for (const s of [-1, 1]) out.ball([1.62 + s * 0.07, h + 0.29, 0.13], 0.034, W('#ffffff', { seg: 7, rings: 5 })), out.ball([1.62 + s * 0.072, h + 0.292, 0.158], 0.02, W(HUE.navy, { seg: 7, rings: 5 })); // prettier-ignore
  sign(out, 'prix2', -2.42, 0.6, 0.34, 0.52, { board: C.wood, t: 0.04, edge: 0.03, roll: -0.05 }), beam(out, [-2.52, 0, 0.2], [-2.46, 0.8, 0.26], C.wood), beam(out, [-2.36, 0, 0.2], [-2.3, 0.8, 0.26], C.wood); // prettier-ignore
  nets(out, 2.75, 0, -0.5, 0.48, '#3aa79c', 6);
}
/** flowers in the east of the roof: mimosa, anemones, sunflowers. Under a big parasol */
export function stall3(out) {
  const L = [[HUE.red, 'daisy'], ['#ffd83e', 'ball'], ['#8f6fe0', 'daisy'], ['#ffffff', 'big'], [C.bougain, 'big'], ['#ffb03e', 'big'], ['#ffd83e', 'spike'], ['#8fb0f0', 'spike'], [HUE.pink, 'spike'], ['#ffffff', 'spike']]; // prettier-ignore
  for (const [y, z, n, a] of [
    [0.14, 0.42, 5, 0],
    [0.5, 0.0, 5, 5],
  ]) {
    // prettier-ignore
    out.box([0, y / 2, z], [3.1, y, 0.42], W(C.green2, { cap: tone(C.green2, 0.25), s: 'wood' }));
    for (let i = 0; i < n; i++) bunch(out, -1.24 + i * 0.62, y, z, L[a + i][0], { kind: L[a + i][1], n: 12, h: 0.27, r: 0.15, up: 0.26, k: L[a + i][1] === 'daisy' ? 1.2 : 0.9, pot: i % 2 ? '#dfe8f2' : '#5fa8c8' }); // prettier-ignore
  }
  parasol(out, 0, -0.6, { r: 1.9, h: 2.6, cols: [C.green2, '#fff4dd'], n: 10 });
  sign(out, 'fleurs', 0, 0.98, -0.32, 1.15, { board: C.green2, t: 0.04, edge: 0.04 });
  for (const x of [-0.45, 0.45]) beam(out, [x - 0.025, 0, -0.36], [x + 0.025, 1.1, -0.322], C.green2);
}
// ---------- the stand with tops ----------
const PAINT = [[C.red, HUE.butter, C.blue2], ['#35a0d6', HUE.cream, C.red], ['#ffc53a', C.blue2, HUE.cream], ['#1f9a92', HUE.cream, '#ffc53a'], [HUE.pink, HUE.butter, C.navy]]; // prettier-ignore
export const top = (out, x, y, z, r, cs, o = {}) => out.lathe([x, y, z], [[0.02 * r, 0, '#c9cfe0'], [0.05 * r, 0.28 * r, '#c9cfe0'], [0.2 * r, 0.32 * r, cs[0]], [0.72 * r, 0.95 * r, cs[0]], [0.72 * r, 0.95 * r, cs[1]], [0.96 * r, 1.28 * r, cs[1]], [0.96 * r, 1.28 * r, cs[2]], [r, 1.5 * r, cs[2]], [0.8 * r, 1.72 * r, cs[0]], [0.3 * r, 1.8 * r, cs[1]], [0.13 * r, 1.84 * r, cs[1]], [0.12 * r, 2.1 * r, cs[1]], [0, 2.14 * r, cs[1]]], { m: 'prop', s: null, seg: 14, ...o }); // prettier-ignore
export { PAINT };
/** a fisherman's box one can step on: a lid of boards, corners of iron, a handle of rope, and one calm painted panel on every side */
const chest = (out, x, z, w, h, d, c) =>
  out.in(x, 0, z, 0, (o) => {
    o.hardBox([0, h / 2, 0], [w, h, d], { s: 'wood' });
    o.span([-w / 2 + 0.03, 0.04, -d / 2 + 0.03], [w / 2 - 0.03, h - 0.05, d / 2 - 0.03], W(tone(c, -0.28)));
    for (let i = 0; i < 4; i++) o.span([-w / 2 - 0.02, h - 0.07, -d / 2 - 0.02 + (i * (d + 0.04)) / 4], [w / 2 + 0.02, h, -d / 2 - 0.035 + ((i + 1) * (d + 0.04)) / 4], W(tone(c, i % 2 ? 0.12 : 0.24), { d: 1 })); // prettier-ignore
    for (const a of [-1, 1]) for (const b of [-1, 1]) o.box([a * (w / 2 - 0.05), h / 2 - 0.04, b * (d / 2 - 0.05)], [0.1, h - 0.08, 0.1], W(C.iron)); // prettier-ignore
    for (let k = 0; k < 4; k++) {
      const l = k % 2 ? d : w, u = l / 2 - 0.13, e = (k % 2 ? w : d) / 2 - 0.03; // prettier-ignore
      o.in(0, 0, 0, (k * PI) / 2, (q) => {
        flat(q, rect(-u, 0.1, u, h - 0.12), e + 0.008, c, { m: 'wall' }), flat(q, rect(-u, 0.1, u, 0.24), e + 0.014, tone(c, -0.14), { m: 'wall' }); // prettier-ignore
        q.tube([[-0.15, h * 0.66, e + 0.02], [-0.1, h * 0.5, e + 0.05], [0.1, h * 0.5, e + 0.05], [0.15, h * 0.66, e + 0.02]], 0.022, Q('#f3dca8')); // prettier-ignore
      });
    }
  });
export function kiosk(out) {
  const [w, h, d] = G.kiosk.size,
    c = C.blue2;
  out.box([0, 0.46, 0.45], [w, 0.92, 0.62], { m: 'wall', c, s: 'wood' }), out.box([0, 0.95, 0.47], [w + 0.1, 0.06, 0.76], { m: 'wall', c: HUE.cream, s: 'wood', d: 1 }); // prettier-ignore
  for (let i = 0; i < 9; i++)
    flat(out, rect(-w / 2 + 0.03 + i * 0.3, 0.06, -w / 2 + 0.29 + i * 0.3, 0.88), 0.765, i % 2 ? tone(c, 0.12) : c, {
      m: 'wall',
    });
  out.box([0, h / 2, -d / 2 + 0.03], [w - 0.03, h, 0.06], { m: 'wall', c: tone(c, -0.1), s: 'wood' });
  for (const s of [-1, 1]) out.box([s * (w / 2 - 0.03), h / 2, -0.14], [0.06, h, d - 0.32], { m: 'wall', c, s: 'wood' }), out.box([s * (w / 2 - 0.04), 1.71, d / 2 - 0.1], [0.07, 1.54, 0.07], W(c, { d: 1, s: 'wood' })); // prettier-ignore
  // inside, in lamplight: boards with tops, an anchor for the crown, three boules for the tip
  const z = -d / 2 + 0.066;
  lit.flat(out, rect(-w / 2 + 0.06, 0.6, w / 2 - 0.06, h - 0.04), z, '#ffcf8a');
  for (const y of [1.18, 1.6, 2.02]) lit.box(out, [0, y - 0.035, z + 0.12], [w - 0.14, 0.035, 0.22], '#b9704a');
  for (let i = 0; i < 7; i++) topPic(out, -1.1 + i * 0.36, 1.18, z + 0.13, 0.13, PAINT[i % 5][0], PAINT[i % 5][1]);
  for (let i = 0; i < 4; i++)
    topPic(out, -1.08 + i * 0.32, 1.6, z + 0.13, 0.115, PAINT[(i + 2) % 5][0], PAINT[(i + 1) % 5][1]);
  out.in(0.55, 1.62, z + 0.14, 0, (o) => {
    lit.flat(o, rect(-0.025, 0.03, 0.025, 0.3), 0, '#e2b04a'), lit.flat(o, rect(-0.1, 0.23, 0.1, 0.265), 0.002, '#e2b04a'), lit.flat(o, disc(0, 0.315, 0.04, 10), 0, '#e2b04a'), lit.flat(o, arc(0, 0.17, 0.17, PI * 1.08, PI * 1.92, 10).concat(arc(0, 0.17, 0.125, PI * 1.92, PI * 1.08, 10)), 0.003, '#e2b04a'); // prettier-ignore
  });
  for (let i = 0; i < 3; i++) lit.ball(out, 0.88 + i * 0.15, 1.675, z + 0.14, 0.07, i === 1 ? '#c3cddc' : '#dfe8f2');
  for (let i = 0; i < 6; i++)
    lit.box(
      out,
      [-0.98 + i * 0.4, 2.02, z + 0.12],
      [0.28, 0.2, 0.12],
      [C.red, '#ffc53a', '#1f9a92', '#fff1d6', '#35a0d6', HUE.pink][i],
    );
  // on the counter: a small bowl to try them in, a row of painted ones
  out.lathe([-0.75, 0.98, 0.5], [[0.2, 0], [0.34, 0.09], [0.32, 0.1], [0.16, 0.02], [0, 0.015]], Q('#35a0d6', { seg: 18 })), top(out, -0.8, 1.0, 0.46, 0.06, PAINT[0]), top(out, -0.66, 1.0, 0.55, 0.06, PAINT[2]); // prettier-ignore
  for (let i = 0; i < 5; i++) top(out, -0.1 + i * 0.27, 0.98, 0.56 - (i % 2) * 0.16, 0.085, PAINT[i]);
  sign(out, 'pieces', 0, 0.5, 0.775, 1.0);
  // the roof: boards one can stand on, a scalloped edge of blue and cream
  out.box([0, h + 0.05, 0.12], [w + 0.3, 0.1, d + 0.5], { m: 'wall', c: HUE.cream, cap: '#f0dcbc', s: 'deck' });
  const n = 9, p = (w + 0.3) / n; // prettier-ignore
  for (let i = 0; i < n; i++) cloth(out, [[-(w + 0.3) / 2 + i * p, h + 0.08, d / 2 + 0.38], [-(w + 0.3) / 2 + (i + 1) * p, h + 0.08, d / 2 + 0.38], [-(w + 0.3) / 2 + (i + 1) * p, h - 0.2, d / 2 + 0.4], [-(w + 0.3) / 2 + i * p, h - 0.2, d / 2 + 0.4]], i % 2 ? HUE.cream : '#35a0d6', { amp: 0.03, n: [1, 2], ph: i * 0.6 }); // prettier-ignore
  holdOn(out, -w / 2, w / 2, h + 0.1, d / 2 + 0.38);
  // far enough back that one can climb up in front of it
  for (const x of [-0.7, 0.7]) out.box([x, h + 0.3, 0.02], [0.07, 0.5, 0.05], W(C.blue2));
  out.hardBox([0, h + 0.48, 0.05], [2.0, 0.78, 0.06], { s: 'wood', d: 1 });
  sign(out, 'toupies', 0, h + 0.62, 0.06, 2.0, { board: C.blue2, t: 0.05, edge: 0.05 });
  // a top on each side, as large as the wall allows
  for (const s of [-1, 1])
    out.in(s * (w / 2), 0, -0.14, (s * PI) / 2, (o) => {
      const K = (pts, z, k) => flat(o, pts, z, k, { m: 'wall' }), y = 1.36; // prettier-ignore
      K(rect(-0.56, 0.2, 0.56, 2.32), 0.006, tone(c, 0.16)), K([[-0.1, y], [0, y - 0.22], [0.1, y]], 0.012, '#c9cfe0');
      K([[-0.12, y - 0.02], [0.12, y - 0.02], [0.44, y + 0.38], [-0.44, y + 0.38]], 0.018, C.red), K([[0.05, y - 0.02], [0.12, y - 0.02], [0.44, y + 0.38], [0.2, y + 0.38]], 0.024, tone(C.red, -0.2)); // prettier-ignore
      K(rect(-0.46, y + 0.38, 0.46, y + 0.54), 0.018, HUE.butter), K(rect(0.22, y + 0.38, 0.46, y + 0.54), 0.024, tone(HUE.butter, -0.2)); // prettier-ignore
      K([[-0.42, y + 0.54], [0.42, y + 0.54], [0.14, y + 0.66], [-0.14, y + 0.66]], 0.018, HUE.cream), K(rect(-0.055, y + 0.66, 0.055, y + 0.86), 0.018, HUE.cream); // prettier-ignore
    });
  chest(out, w / 2 + 0.55, -0.1, 0.75, 0.7, 0.75, C.wood2);
  pool(out, 0, 0.03, 1.2, 1.4, 0.7, { a: 0.24, c: '#ffd08a' });
}
/** newspapers, postcards. Its roof is a step up to the ledge over the arcades */
export function papers(out) {
  const [w, h, d] = G.papers.size,
    c = C.green2;
  out.hardBox([0, h / 2, 0], [w, h, d], { s: 'metal' });
  out.span([-w / 2, 0, -d / 2], [w / 2, h - 0.08, d / 2 - 0.3], W(c)),
    out.span([-w / 2, 0, d / 2 - 0.3], [w / 2, 0.8, d / 2], W(c, { cap: C.wood2 }));
  out.span([-w / 2 - 0.12, h - 0.1, -d / 2 - 0.12], [w / 2 + 0.12, h, d / 2 + 0.16], { m: 'wall', c: tone(c, 0.2), cap: tone(c, 0.35), s: 'metal', d: 1 }), holdOn(out, -w / 2, w / 2, h, d / 2 + 0.17); // prettier-ignore
  const z = d / 2 - 0.29;
  lit.flat(out, rect(-w / 2 + 0.1, 0.86, w / 2 - 0.1, h - 0.2), z, '#ffd58c');
  const r = dice(4), K = [C.red, '#35a0d6', '#ffc53a', '#ffffff', HUE.pink, '#1f9a92', '#fff1d6', C.blue2]; // prettier-ignore
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 8; i++) {
      const x = -w / 2 + 0.26 + i * 0.298, y = 0.92 + j * 0.46, k = r.of(K); // prettier-ignore
      lit.box(out, [x, y, z + 0.03], [0.23, 0.32, 0.02], k, { flat: 1 }), lit.flat(out, rect(x - 0.09, y + 0.23, x + 0.07, y + 0.28), z + 0.044, k === '#ffffff' ? C.red : '#ffffff'), lit.flat(out, disc(x + 0.02, y + 0.12, 0.06, 8), z + 0.044, r.of(K)); // prettier-ignore
    }
  for (let i = 0; i < 6; i++) out.box([-w / 2 + 0.25 + i * 0.42, 0.83, d / 2 - 0.15], [0.32, 0.06 + (i % 3) * 0.03, 0.22], W(i % 2 ? '#fffaf0' : '#e8ecf2')), floorOn(out, rect(-w / 2 + 0.14 + i * 0.42, d / 2 - 0.23, -w / 2 + 0.36 + i * 0.42, d / 2 - 0.18), i % 3 ? HUE.navy : C.red, 0.868 + (i % 3) * 0.015); // prettier-ignore
  out.hardBox([0, h + 0.24, 0.29], [1.7, 0.48, 0.06], { s: 'metal', d: 1 });
  sign(out, 'presse', 0, h + 0.27, 0.3, 1.7, { board: c, t: 0.05, edge: 0.05 });
  sign(out, 'journal', -w / 2 + 0.42, 0.42, d / 2 + 0.02, 0.5);
  // a poster on each end
  for (const s of [-1, 1]) out.in(s * (w / 2), 0, 0, (s * PI) / 2, (o) => sign(o, 'calanques', s * 0.14, 1.63, 0.0, 1.02, { board: C.wood2, t: 0.04, edge: 0.04 })); // prettier-ignore
  chest(out, w / 2 + 0.6, 0.1, 0.85, 0.72, 0.85, '#4f9fd0');
}
// ---------- the bus across the mouth of the big street ----------
export function bus(out) {
  const [l, h, w] = G.bus.size, // lies along x, z+ is its side with the doors
    a = l / 2,
    b = w / 2;
  out.hardBox([0, h / 2, 0], [l, h, w], { s: 'metal' }), out.hardBox([0, h + 0.07, 0], [l - 0.6, 0.14, w - 0.6], { s: 'metal' });
  const side = (o, doors) => {
    flat(o, rect(-a + 0.1, 0.35, a - 0.1, 0.95), 0.0, '#2467c9', { m: 'wall' }),
      flat(o, rect(-a + 0.1, 0.95, a - 0.1, h), 0.0, '#fbfdff', { m: 'wall' });
    flat(
      o,
      [
        [-a + 0.1, 0.95],
        [-a + 3.4, 0.95],
        [-a + 2.4, 1.18],
        [-a + 0.1, 1.3],
      ],
      0.012,
      '#35a0d6',
      { m: 'wall' },
    );
    flat(o, rect(-a + 0.35, 1.28, a - 0.35, 2.42), 0.014, '#2c3a70', { m: 'wall' });
    for (let i = 0; i < 6; i++) { const x = -a + 0.5 + i * 1.4; flat(o, rect(x, 1.36, x + 1.24, 2.34), 0.02, i % 2 ? '#7fa8d8' : '#94bbe2', { m: 'wall' }), flat(o, [[x + 0.2, 1.36], [x + 0.5, 1.36], [x + 1.0, 2.34], [x + 0.7, 2.34]], 0.024, '#c4def2', { m: 'wall' }); } // prettier-ignore
    if (doors)
      for (const x of [-2.3, 1.95]) {
        // prettier-ignore
        // two leaves of glass, and the lit inside behind them: a seat, the pole one holds on to
        flat(o, rect(x - 0.62, 0.32, x + 0.62, 2.42), 0.026, '#24306b', { m: 'wall' });
        for (const s of [-1, 1]) {
          const [a, e] = s < 0 ? [x - 0.57, x - 0.04] : [x + 0.04, x + 0.57];
          lit.flat(o, rect(a, 0.86, e, 2.3), 0.034, '#ffd998'), lit.flat(o, rect(a, 0.86, e, 1.2), 0.04, '#e0a878'), lit.flat(o, rect(a, 2.12, e, 2.3), 0.04, '#fff0cc'); // prettier-ignore
          if (s > 0) lit.flat(o, [[a + 0.14, 0.86], [e, 0.86], [e, 1.62], [a + 0.24, 1.62], [a + 0.18, 1.2]], 0.046, '#c8503a'), lit.flat(o, [[a + 0.24, 1.62], [e, 1.62], [e, 1.74], [a + 0.3, 1.74]], 0.046, '#f0b07a'); // prettier-ignore
          else lit.flat(o, rect(a + 0.17, 0.86, a + 0.22, 2.12), 0.046, '#ffb52e');
          flat(o, rect(a, 0.4, e, 0.78), 0.034, '#3f74c0', { m: 'wall' }), flat(o, rect(s < 0 ? e - 0.06 : a + 0.02, 1.12, s < 0 ? e - 0.02 : a + 0.06, 1.72), 0.056, '#ffc53a', { m: 'wall' }); // prettier-ignore
        }
        for (const s of [-1, 1]) beam(o, [x + s * 0.68 - 0.05, 0.3, 0.02], [x + s * 0.68 + 0.05, 2.46, 0.3], '#24306b', { s: 'metal', d: 1 });
        pool(o, x, 0.02, 0.8, 0.9, 0.6, { a: 0.22, c: '#ffd58c' });
      }
    for (const x of [-a + 1.5, a - 1.7]) flat(o, disc(x, 0.42, 0.5, 18), 0.041, '#24306b', { m: 'wall' }), flat(o, disc(x, 0.4, 0.41, 18), 0.05, '#3a3860', { m: 'wall' }), flat(o, disc(x, 0.4, 0.22, 14), 0.056, '#c9d3e2', { m: 'wall' }), flat(o, disc(x, 0.4, 0.08, 10), 0.06, '#7a86b0', { m: 'wall' }); // prettier-ignore
  };
  out.in(0, 0, b, 0, (o) => side(o, 1));
  out.span([-a, 0.3, -b], [a, h, b - 0.02], W('#fbfdff', { cap: '#dfe8f2', skip: 'Zy' })),
    out.span([-a + 0.3, h, -b + 0.3], [a - 0.3, h + 0.14, b - 0.3], W('#dfe8f2'));
  for (const s of [-1, 1]) {
    out.span([s < 0 ? -a - 0.02 : a - 0.12, 0.3, b - 0.06], [s < 0 ? -a + 0.12 : a + 0.02, h - 0.01, b + 0.02], W('#fbfdff')); // prettier-ignore
    out.in(s * a, 0, 0, (s * PI) / 2, (o) => (flat(o, rect(-b + 0.15, 1.1, b - 0.15, 2.4), 0.03, '#2c3a70', { m: 'wall' }), flat(o, rect(-b + 0.1, 0.35, b - 0.1, 1.0), 0.03, '#2467c9', { m: 'wall' }), [-0.85, 0.85].forEach((x) => flat(o, disc(x, 0.7, 0.13, 10), 0.04, '#fff0bf', { m: 'wall' })))); // prettier-ignore
  }
  lit.box(out, [0, h - 0.36, b + 0.03], [2.2, 0.3, 0.05], '#24306b'), [0, 1, 2, 3, 4, 5, 6].forEach((i) => lit.flat(out, rect(-0.9 + i * 0.27, h - 0.29, -0.74 + i * 0.27, h - 0.14), b + 0.06, i === 3 ? '#24306b' : '#ffc53a')); // prettier-ignore
  // where it is not, the street is closed: works, with a small barrier and a plant in a tub
  for (const s of [-1, 1])
    out.in(s * (a + 0.32), 0, b - 0.3, 0, (o) => o.hardBox([0, 1.2, -0.6], [0.9, 2.4, 1.6], { s: 'metal' }));
}
// ---------- the rest of what stands about ----------
export function quayThings(out) {
  // the café: tables, chairs, a board with today's dishes, a parasol
  TABLES.forEach(([x, z], i) => {
    table(out, x, z, { r: 0.36, h: 0.72, c: '#f3ede2', foot: C.iron });
    for (const s of [-1, 1])
      chair(out, x + s * 0.72, z, s < 0 ? PI / 2 : -PI / 2, { h: 0.45, c: i ? C.wine : C.green2 });
    out.lathe([x - 0.1, 0.735, z + 0.08], [[0.03, 0], [0.035, 0.11, i ? '#9fe0b8' : '#ffb0a0'], [0.03, 0.12, '#ffffff'], [0, 0.12]], W('#ffffff', { seg: 8 })), out.box([x + 0.14, 0.745, z - 0.08], [0.09, 0.02, 0.09], W('#ffffff')), out.lathe([x + 0.14, 0.755, z - 0.08], [[0.025, 0], [0.035, 0.06], [0, 0.05]], W('#ffffff', { seg: 8 })); // prettier-ignore
  });
  // where one arrives: a wind rose in the paving, as on the old charts
  for (const [n, r, w, a0] of [[4, 1.75, 0.3, PI / 4], [4, 2.6, 0.46, 0]]) for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const a = a0 + (i * PI) / 2, x = 19.2, z = 6.9, b = a + s * (PI / 4); floorOn(out, s < 0 ? [[x, z], [x + sin(a) * r, z + cos(a) * r], [x + sin(b) * w, z + cos(b) * w]].reverse() : [[x, z], [x + sin(a) * r, z + cos(a) * r], [x + sin(b) * w, z + cos(b) * w]], s < 0 ? (a0 ? '#7f9fd0' : C.blue2) : a0 ? '#b9cbe6' : '#fff4dd', a0 ? 0.016 : 0.022); } // prettier-ignore
  for (let i = 0; i < 40; i++) { const a = (i / 40) * 2 * PI, b = ((i + 0.94) / 40) * 2 * PI, e = (r, t) => [19.2 + sin(t) * r, 6.9 + cos(t) * r]; floorOn(out, [e(2.72, a), e(2.72, b), e(2.86, b), e(2.86, a)].reverse(), i % 2 ? C.blue2 : '#fff4dd', 0.016); } // prettier-ignore
  easel(out, 16.75, -14.55, 0.1, 0.62, 0.92, C.wood, (o) => sign(o, 'ardoise', 0, 0.48, 0.02, 0.56));
  // lamps, benches, plants in tubs
  for (const [x, z] of [[6.1, -7.6], [6.1, 7.6], [-7.4, -10.0], [-18.4, -10.0], [-3.4, 14.3], [-14, 14.3]]) lampPost(out, x, z, { h: 3.5, c: C.iron, arms: 2, globe: '#fff6dc' }); // prettier-ignore
  bench(out, 6.55, -6, -PI / 2, { w: 1.7, h: 0.43, back: 0, c: C.wood2, c2: C.iron });
  bench(out, 16.4, 15.9, PI, { w: 1.8, h: 0.43, c: C.wood2, c2: C.iron });
  for (const [x, z, c, c2, r] of [
    [21.9, -13.9, C.tile2, C.bougain, 0.36],
    [-4.6, 16.4, C.tile2, C.bougain, 0.32],
  ]) {
    // prettier-ignore
    const y = tub(out, x, z, r, 0.5, c);
    bush(out, x, y + r * 0.8, z, r * 1.25, { bloom: c2, c: C.leaf, tufts: 9, dabs: 8 }),
      bush(out, x + 0.1, y + r * 1.7, z - 0.05, r * 0.85, { bloom: c2, c: C.leaf2, tufts: 7, dabs: 6 });
  }
  // an anchor older than everybody
  out.in(19.6, 0, 14.6, 0.5, (o) => {
    o.box([0, 0.12, 0], [2.2, 0.24, 0.9], { m: 'wall', c: C.stone, cap: C.stone, s: 'stone' });
    o.rod([-0.9, 0.36, 0], [0.95, 0.5, 0], 0.075, { m: 'prop', c: C.iron, s: 'metal', seg: 8 }), o.rod([0.8, 0.3, -0.5], [0.8, 0.62, 0.5], 0.055, Q(C.iron)), o.tube([[-0.45, 0.9, 0], [-0.8, 0.66, 0], [-0.94, 0.38, 0], [-0.8, 0.3, 0.34], [-0.42, 0.28, 0.5]], 0.075, Q(C.iron)); // prettier-ignore
    o.tube(
      [
        [0.95, 0.5, 0],
        [1.1, 0.34, 0.1],
        [1.2, 0.27, 0.3],
        [1.0, 0.27, 0.44],
        [0.6, 0.27, 0.4],
      ],
      0.05,
      Q('#5a628f'),
    );
  });
  // the painter's easel, looking over the water
  easel(out, 6.2, 11.75, PI / 2 + 0.25, 0.62, 0.52, C.wood2, (o) => (flat(o, rect(-0.27, 0.28, 0.27, 0.68), 0.004, '#fff8ea'), flat(o, rect(-0.25, 0.3, 0.25, 0.42), 0.007, '#35a0d6'), flat(o, rect(-0.25, 0.42, 0.25, 0.66), 0.007, '#bfe6f4'), flat(o, [[-0.2, 0.42], [-0.02, 0.42], [-0.11, 0.55]], 0.01, '#e8c79a'), flat(o, rect(-0.12, 0.54, -0.1, 0.6), 0.013, '#ffc53a'), [0.06, 0.13, 0.2].forEach((x, i) => (flat(o, rect(x, 0.4, x + 0.008, 0.6 - i * 0.03), 0.013, HUE.navy), flat(o, [[x - 0.03, 0.4], [x + 0.04, 0.4], [x + 0.025, 0.37], [x - 0.02, 0.37]], 0.013, [C.red, '#ffffff', '#ffc53a'][i]))))); // prettier-ignore
  // the landing stages of the ferry: a sign, a small roof, a rope with two posts
  for (const [x, z, a] of [[-6.5, -9.8, 0], [-10.6, 13.9, PI]]) out.in(x, 0, z, a, (o) => (o.drum([0, 0, 0], 0.045, 2.5, { m: 'prop', c: C.iron, s: 'metal', seg: 8 }), sign(o, 'ligne', 0, 2.2, 0.06, 1.0, { board: C.navy, t: 0.05, edge: 0.03 }), o.in(0, 0, -0.06, PI, (q) => sign(q, 'ligne', 0, 2.2, 0.0, 1.0)))); // prettier-ignore
  for (const [x, z] of [[4.3, -9.75], [-15.0, 13.8]]) out.drum([x, 0, z], 0.035, 2.6, Q(C.iron, { seg: 7, d: 1, s: 'metal' })), out.in(x, 0, z, z < 0 ? 0 : PI, (o) => (sign(o, 'baignade', 0, 2.42, 0.05, 0.5, { board: C.navy, t: 0.03, edge: 0.02 }), o.in(0, 0, 0, PI, (q) => sign(q, 'baignade', 0, 1.62, 0.02, 0.5)))); // prettier-ignore
  // street signs on the corners, a string of small flags between the lamps in the south
  out.in(16.15, 0, -14.95, 0, (o) => sign(o, 'quaiport', 0.75, 2.75, 0.03, 0.72)),
    out.in(15.2, 0, 16.96, PI, (o) => sign(o, 'riveneuve', 0, 3.75, 0.03, 0.8));
}
export { boardsOn, glass, abs, max, mix, cable };
