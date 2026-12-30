// What people have brought to the trail: the board where you arrive, the stand, the bench, umbrellas, boats, a fire on the beach. Pure, runs in node.
import { HUE, tone, dice, lit, inside, shelf, goods, counter, cloth, holdOn, pool, steam, cable, floorOn, disc, rect, flat, lantern } from '../kit/draw.js'; // prettier-ignore
import { bench as seat, bulbs, crate } from '../kit/things.js';
import { awning } from '../kit/build.js';
import { groundAt as H, SEA } from './ground.js';
import { G, CEDAR, SEATS } from './plan.js';
import { C } from './look.js';
import { W, fern, mushroom, sheet, unit } from './trees.js';
import { sign } from './signs.js';
import { boardOf, fence, board, log, rock } from './wood.js';
const { sin, cos, PI, hypot, atan2, max } = Math,
  S = (c, o) => ({ m: 'thin', c, s: null, ...o });
/** a roof of cedar shingles with moss on it. x0..x1, its ridge at y over z 0, falls by drop to z +-d. o: front, back: only that side */
export function shingles(out, x0, x1, y, drop, d, seed = 1, o = {}) {
  const r = dice(seed),
    n = Math.max(2, Math.round(hypot(d, drop) / 0.24)),
    m = Math.round((x1 - x0) / 0.24);
  for (const s of o.one ? [1] : [1, -1])
    for (let j = 0; j < n; j++) {
      const at = (t, u = 0) => [y - drop * t + u, s * d * t],
        [ya, za] = at((j + 1) / n + 0.05, 0.035),
        [yb, zb] = at(j / n, 0.02);
      for (let i = 0; i < m; i++) {
        const a = x0 + ((x1 - x0) * (i + (j % 2) * 0.5 * (i > 0))) / m,
          b = i === m - 1 ? x1 : x0 + ((x1 - x0) * (i + 1 + (j % 2) * 0.5)) / m,
          k = r.in(-0.03, 0.03),
          c =
            r() < 0.2 + 0.25 * (j / n) ? (r() < 0.4 ? C.moss2 : C.moss) : r.of([C.board2, C.board4, C.cedar2, C.board]);
        const P = [[a + 0.006, ya + k * 0.3, za + s * k], [b - 0.006, ya + k * 0.3, za + s * k], [b - 0.006, yb, zb], [a + 0.006, yb, zb]]; // prettier-ignore
        out.poly(s > 0 ? P : P.reverse(), W(c));
        const F = [[a + 0.006, ya + k * 0.3 - 0.03, za + s * k], [b - 0.006, ya + k * 0.3 - 0.03, za + s * k], [b - 0.006, ya + k * 0.3, za + s * k], [a + 0.006, ya + k * 0.3, za + s * k]]; // prettier-ignore
        out.poly(s > 0 ? F : F.reverse(), W(tone(c, -0.3)));
      }
      if (j === n - 1) {
        // the boards one sees from below
        const Q = [
          [x0, y - 0.04, 0],
          [x1, y - 0.04, 0],
          [x1, y - drop - 0.05, s * d],
          [x0, y - drop - 0.05, s * d],
        ];
        out.poly(s > 0 ? Q : Q.reverse(), W(C.cedar2));
      }
    }
  out.skin([[x0, y, 0], [x1, y, 0], [x1, y - drop, d], [x0, y - drop, d], [x1, y - drop, -d], [x0, y - drop, -d]], o.one ? [0, 3, 2, 0, 2, 1] : [0, 3, 2, 0, 2, 1, 0, 1, 4, 0, 4, 5], { s: 'wood' }); // prettier-ignore
}
/** an open umbrella. at: the tip of its handle, tilt it with yaw and lean */
export function umbrella(out, [x, y, z], yaw, lean, c, c2, k = 1) {
  const n = 8,
    up = [sin(yaw) * sin(lean), cos(lean), cos(yaw) * sin(lean)],
    s = unit([up[1], -up[0], 0]),
    t = [up[1] * s[2] - up[2] * s[1], up[2] * s[0] - up[0] * s[2], up[0] * s[1] - up[1] * s[0]],
    P = (r, h, a) => [0, 1, 2].map((i) => [x, y, z][i] + up[i] * h + (s[i] * cos(a) + t[i] * sin(a)) * r);
  out.rod(P(0, 0.06, 0), P(0, 0.86 * k, 0), 0.011, S(HUE.navy, { seg: 5 }));
  out.rod(P(0, 0, 0), P(0, 0.13, 0), 0.02, W('#a5603c', { seg: 6 }));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * PI,
      b = ((i + 1) / n) * 2 * PI,
      m = (a + b) / 2,
      q = i % 2 ? c : c2;
    for (const [r0, h0, r1, h1] of [[0.0, 0.9, 0.3, 0.83], [0.3, 0.83, 0.52, 0.64]]) // prettier-ignore
      out.poly([P(r1 * k, h1 * k, b), P(r1 * k, h1 * k, a), P(r0 * k, h0 * k, a), P(r0 * k, h0 * k, b)].filter((_, j) => r0 || j !== 3), W(q, { two: 1, back: tone(q, -0.2) })); // prettier-ignore
    out.poly(
      [P(0.52 * k, 0.64 * k, b), P(0.5 * k, 0.66 * k, m), P(0.52 * k, 0.64 * k, a)],
      W(tone(q, -0.1), { two: 1 }),
    );
  }
}
/** a closed one that hangs or stands, l long, its handle up */
const shut = (out, [x, y, z], c, l = 0.72, o = {}) => {
  out.lathe(
    [x, y, z],
    [
      [0.005, 0],
      [0.016, 0.06],
      [0.045, l * 0.55],
      [0.03, l * 0.62],
      [0.012, l * 0.7],
    ],
    W(c, { seg: 7, ...o }),
  );
  out.hose([[x, y + l * 0.7, z], [x, y + l, z], [x + 0.03, y + l + 0.06, z], [x + 0.07, y + l + 0.03, z], [x + 0.075, y + l - 0.03, z]], Array(5).fill(0.011), { m: 'wall', c: '#a5603c', s: null, seg: 5 }); // prettier-ignore
};
const WET = ['#ffc83e', '#e8452c', '#2f9fa0', '#e8447a', '#4d5ae0', '#8fbf4a'];
/** the board with the map, a little roof over it */
export function trailhead(out) {
  const r = dice(4);
  for (const s of [-1, 1]) {
    out.rod(
      [s * 1.16, -0.4, -0.12],
      [s * 1.12, 2.35, -0.12],
      0.1,
      W(s > 0 ? C.cedar : C.cedar3, { seg: 8, r2: 0.085 }),
    );
    out.rod([s * 1.13, 1.75, -0.12], [s * 0.72, 2.24, -0.12], 0.05, W(C.cedar2, { seg: 6, open: 1 }));
    out.hard({ t: 'cyl', c: out.P(s * 1.14, 1.1, -0.12), r: 0.1, h: 1.2 }, { s: 'wood' });
    rock(out, s * 1.18, -0.02, 0.02, [0.24, 0.2, 0.2], { seed: s + 3, solid: 0 });
  }
  shingles(out, -1.5, 1.5, 2.86, 0.52, 0.78, 3);
  for (const s of [-1, 1]) out.poly(s > 0 ? [[1.13, 2.3, 0.5], [1.13, 2.3, -0.72], [1.13, 2.78, -0.12]] : [[-1.13, 2.3, -0.72], [-1.13, 2.3, 0.5], [-1.13, 2.78, -0.12]], W(C.cedar2)); // prettier-ignore
  out.box([0, 1.32, -0.12], [2.08, 1.36, 0.08], { ...W(C.board4), s: 'wood' });
  sign(out, 'map', 0, 1.36, -0.07, 1.86);
  out.box([0, 0.56, -0.02], [2.16, 0.07, 0.16], W(C.board3));
  out.box([0, 2.16, -0.03], [2.3, 0.4, 0.06], W('#6b3f42', { roll: 0.006 }));
  sign(out, 'title', 0, 2.16, 0.012, 2.05);
  // a box with leaflets, a lost glove on a nail, a note
  out.box([0.86, 0.68, 0.03], [0.26, 0.18, 0.12], W('#2f7d6a'));
  for (let i = 0; i < 4; i++) out.box([0.78 + i * 0.05, 0.8, 0.03 - i * 0.012], [0.11, 0.16, 0.008], W([HUE.cream, HUE.butter, '#8fc7d6', HUE.cream][i], { roll: r.in(-0.15, 0.15) })); // prettier-ignore
  flat(out, [[-0.95, 0.72], [-0.83, 0.72], [-0.82, 0.86], [-0.84, 0.95], [-0.87, 0.88], [-0.9, 0.97], [-0.93, 0.87], [-0.97, 0.9]], 0.0, HUE.red, { two: 1 }); // prettier-ignore
  // sticks to borrow
  for (let i = 0; i < 6; i++) out.rod([-1.44 - i * 0.055, 0, 0.18 + (i % 2) * 0.1], [-1.24 - i * 0.03, 1.28 + r.in(-0.1, 0.18), -0.1], 0.02, W(r.of([C.drift, C.alder, C.madrona2, C.cedar3]), { seg: 6, r2: 0.015 })); // prettier-ignore
  sign(out, 'lend', -1.36, 0.62, 0.32, 0.5, { board: C.board3, roll: -0.05, edge: 0.02, t: 0.03 });
  lantern(out, 0.92, 2.28, 0.42, { c: HUE.butter, k: 0.55 });
  steam(out, -0.4, 2.7, 0.3, 0.2, 0.9);
}
/** the stand: a hut of old cedar no bigger than a garden shed, warm inside. Everything in it is against the rain */
export function stand(out) {
  const [w, h, d] = [2.7, 2.35, 1.5],
    r = dice(8),
    x0 = -w / 2,
    x1 = w / 2;
  inside(out, x0 + 0.06, x1 - 0.06, h, d - 0.06, '#e8a566', { floor: '#a5684c' });
  // boards outside, each with its own grey
  const wallOf = (a, b, axis, at, s) => {
    const n = Math.round((b - a) / 0.2);
    for (let i = 0; i < n; i++) {
      const [p, q] = [a + ((b - a) * i) / n + 0.004, a + ((b - a) * (i + 1)) / n - 0.004],
        c = boardOf(r),
        v = (t, y) => (axis === 'x' ? [t, y, at] : [at, y, t]),
        P = [v(p, 0), v(q, 0), v(q, h), v(p, h)];
      out.poly(s > 0 ? P : P.reverse(), W(c));
      const M = [v(p, 0), v(q, 0), v(q, 0.12 + 0.16 * r()), v((p + q) / 2, 0.3 * r() + 0.15), v(p, 0.1 + 0.1 * r())].map((e) => e.map((k, j) => k + (j === (axis === 'x' ? 2 : 0) ? s * 0.004 : 0))); // prettier-ignore
      out.poly(s > 0 ? M : M.reverse(), W(i % 3 ? C.moss : C.moss3));
    }
  };
  wallOf(-d, 0, 'z', x1, -1), wallOf(-d, 0, 'z', x0, 1), wallOf(x0, x1, 'x', -d, -1);
  out.hardBox([0, h / 2, -d + 0.05], [w, h, 0.1], { s: 'wood' });
  for (const s of [-1, 1]) out.hardBox([s * (w / 2 - 0.05), h / 2, -d / 2 + 0.04], [0.14, h, d + 0.08], { s: 'wood' });
  for (const s of [-1, 1]) out.box([s * (w / 2 - 0.05), h / 2, 0.02], [0.14, h, 0.12], W(C.cedar2));
  // on the side towards the trees somebody has painted an umbrella, as high as a child
  out.in(x1, 0, -d / 2 - 0.04, PI / 2, (q) => {
    const at = (a, r = 0.56) => [r * cos(a), 1.28 + r * sin(a)];
    flat(q, rect(-0.022, 0.62, 0.022, 1.3), 0.012, '#6b3f42', { m: 'wall' });
    flat(q, [[-0.16, 0.56], [0.022, 0.56], [0.022, 0.63], [-0.16, 0.63]], 0.012, '#6b3f42', { m: 'wall' });
    flat(q, [[-0.16, 0.63], [-0.1, 0.63], [-0.1, 0.72], [-0.16, 0.72]], 0.012, '#6b3f42', { m: 'wall' });
    for (let i = 0; i < 5; i++) { const [a, b] = [(PI * i) / 5, (PI * (i + 1)) / 5], m = (a + b) / 2; flat(q, [[0, 1.3], at(a), at(m, 0.585), at(b)], 0.018, i % 2 ? '#fff1d6' : '#e8452c', { m: 'wall' }); } // prettier-ignore
    for (const [u, y] of [[-0.42, 0.9], [0.36, 1.02], [0.44, 0.7], [-0.3, 0.52]]) flat(q, [[u, y], [u + 0.045, y - 0.12], [u, y - 0.17], [u - 0.045, y - 0.12]].reverse(), 0.012, '#8fc7d6', { m: 'wall' }); // prettier-ignore
  });
  counter(out, x0 + 0.12, x1 - 0.12, -0.34, 0.06, 0.98, '#2f7d6a', C.cut);
  // the front of the counter: boards, and a painted wave of the sound with one orca
  for (let i = 0; i < 9; i++)
    flat(out, rect(x0 + 0.14 + i * 0.27, 0.04, x0 + 0.39 + i * 0.27, 0.9), 0.064, i % 2 ? '#2b7362' : '#34866f');
  flat(out, Array.from({ length: 13 }, (_, i) => [x0 + 0.14 + i * 0.2015, 0.28 + 0.05 * sin(i * 1.1)]).reverse().concat([[x0 + 0.14, 0.06], [x1 - 0.14, 0.06]]), 0.068, '#8fc7d6'); // prettier-ignore
  flat(out, [[0.62, 0.3], [0.5, 0.42], [0.2, 0.52], [0.06, 0.52], [-0.02, 0.76], [-0.16, 0.5], [-0.42, 0.4], [-0.62, 0.5], [-0.56, 0.34], [-0.66, 0.22], [-0.42, 0.3], [0, 0.26]].reverse(), 0.072, HUE.navy); // prettier-ignore
  flat(
    out,
    [
      [0.6, 0.31],
      [0.44, 0.33],
      [0.1, 0.3],
      [0.2, 0.27],
      [0.5, 0.27],
    ],
    0.075,
    HUE.cream,
  ),
    flat(out, disc(0.38, 0.43, 0.06, 9, 0.028), 0.075, HUE.cream);
  // shelves with mugs, jars, folded blankets
  shelf(out, x0 + 0.14, x1 - 0.14, 1.32, -d + 0.08, 0.26, '#b5663a'),
    shelf(out, x0 + 0.14, x1 - 0.14, 1.72, -d + 0.08, 0.26, '#b5663a');
  goods(out, x0 + 0.2, x1 - 0.2, 1.32, -d + 0.2, 'jj_sjv_j', {
    seed: 4,
    cols: ['#e8452c', '#ffd56b', '#2f9fa0', '#fff1d6', '#7a4a3c'],
  });
  for (let i = 0; i < 10; i++) {
    const x = x0 + 0.27 + i * 0.24,
      c = WET[i % 6]; // mugs in a row, no two alike
    out.rod([x, 1.72, -d + 0.22], [x, 1.88, -d + 0.22], 0.065, { m: 'glow', c, s: null, seg: 9, r2: 0.07 }), lit.flat(out, rect(x - 0.05, 1.79, x + 0.05, 1.82), -d + 0.29, HUE.cream); // prettier-ignore
  }
  // on the counter: the urn, a pie under glass, a stack of cups, a bowl with a top in it
  out.lathe([-0.86, 0.98, -0.12], [[0.13, 0], [0.13, 0.04], [0.1, 0.06], [0.13, 0.12], [0.14, 0.34], [0.1, 0.42], [0.03, 0.46], [0.02, 0.5], [0, 0.51]], { m: 'metal', c: '#d89a5c', s: null, seg: 14 }); // prettier-ignore
  out.rod([-0.86, 1.1, 0], [-0.86, 1.08, 0.08], 0.014, { m: 'metal', c: '#e8c06a', s: null, seg: 6 }),
    steam(out, -0.86, 1.52, -0.12, 0.2, 0.8);
  out.lathe([0.1, 0.98, -0.12], [[0.05, 0], [0.04, 0.09], [0.17, 0.11], [0.17, 0.125], [0.14, 0.13], [0.13, 0.19, '#d98a4a'], [0, 0.21, '#e8a35c']], W('#fff1d6', { seg: 14 })); // prettier-ignore
  for (const [i, c] of ['#fff1d6', '#8fc7d6', '#ffd56b'].entries()) out.rod([0.55, 0.98 + i * 0.07, -0.1], [0.55, 1.06 + i * 0.07, -0.1], 0.042, W(c, { seg: 9, r2: 0.05 })); // prettier-ignore
  // the roof, its tin chimney, lamps, the awning that keeps the guests dry
  out.with({}, () =>
    out.in(0, 0, -d / 2, 0, (q) => shingles(q, x0 - 0.22, x1 + 0.22, h + 0.62, 0.62, d / 2 + 0.24, 12)),
  );
  for (const s of [-1, 1]) { const x = s * (w / 2 - 0.01), P = [[x, h, 0], [x, h, -d], [x, h + 0.56, -d / 2]]; out.poly(s > 0 ? P : P.reverse(), W(C.cedar)); } // prettier-ignore
  out.rod([-0.9, h + 0.2, -d + 0.3], [-0.9, h + 0.95, -d + 0.3], 0.07, { m: 'metal', c: '#a9a3b4', s: null, seg: 9 }), out.lathe([-0.9, h + 0.98, -d + 0.3], [[0.13, 0], [0.02, 0.09], [0, 0.1]], W('#7b7690', { seg: 9 })), steam(out, -0.9, h + 1.1, -d + 0.3, 0.35, 1.6); // prettier-ignore
  awning(out, x0 - 0.05, x1 + 0.05, h - 0.02, 0.24, 1.05, ['#ffc83e', '#fff1d6'], { w: 0.3 });
  for (const s of [-1, 1])
    out.rod([s * (w / 2), h - 0.26, 1.02], [s * (w / 2), h - 0.62, 0.05], 0.018, S(C.iron, { seg: 5 }));
  sign(out, 'stand', 0, h + 0.17, 0.3, 2.3, { board: '#1d4f4c', edge: 0.04 });
  for (const x of [-0.75, 0.75]) lantern(out, x, h - 0.12, -0.3, { c: HUE.butter, k: 0.5 });
  pool(out, 0, 0.012, 0.7, 1.5, 0.75, { a: 0.35 });
  // umbrellas: a barrel of them, and three that hang under the awning
  out.lathe(
    [x1 + 0.34, 0, 0.12],
    [
      [0.2, 0],
      [0.235, 0.25],
      [0.21, 0.52],
      [0.18, 0.52],
      [0.18, 0.4],
    ],
    W(C.cedar3, { seg: 11 }),
  );
  for (const y of [0.12, 0.42])
    out.lathe(
      [x1 + 0.34, y, 0.12],
      [
        [0.232, 0],
        [0.236, 0.05],
      ],
      W(C.iron, { seg: 11, open: 1 }),
    );
  for (let i = 0; i < 6; i++)
    shut(out, [x1 + 0.34 + 0.1 * cos(i * 1.05), 0.36, 0.12 + 0.1 * sin(i * 1.05)], WET[i], 0.7);
  out.hard({ t: 'cyl', c: out.P(x1 + 0.34, 0.3, 0.12), r: 0.24, h: 0.3 }, { s: 'wood' });
  out.in(x0 - 0.42, 0, 0.34, 0.35, (q) => { q.box([0, 0.52, 0], [0.66, 0.86, 0.04], { ...W(C.cedar), pitch: -0.14 }), q.box([0, 0.5, -0.2], [0.6, 0.86, 0.04], { ...W(C.cedar2), pitch: 0.16 }); sign(q, 'menu', 0, 0.53, 0.095, 0.58); q.hardBox([0, 0.45, -0.08], [0.66, 0.9, 0.34], { s: 'wood' }); }); // prettier-ignore
  crate(out, x1 + 0.42, -0.62, 0.5, 0.34, 0.42, { fill: '#e8452c', r: 0.05, yaw: 0.1 });
}
/** the bench with the view, and what stands about at the lookout */
export function lookout(out) {
  const g = G.bench;
  out.in(g.at[0], H(g.at[0], g.at[2]), g.at[2], (g.rot * PI) / 180, (q) => {
    seat(q, 0, 0, 0, { w: 1.7, c: C.cedar3, c2: C.iron, h: 0.44 });
    sign(q, 'bench', 0, 0.79, -0.262, 0.6);
  });
  const E = -5.45,
    y = (x, z) => H(x, z);
  // the rail over the edge, open on the left where the trail goes on
  fence(
    out,
    [
      [-3.2, E - 0.05],
      [-0.4, E - 0.3],
      [2.6, E - 0.15],
      [5.7, E + 0.35],
    ],
    { seed: 5 },
  );
  // a slanted board with a drawing of what one sees
  out.in(0.9, y(0.9, E + 0.18), E + 0.16, 0.04, (q) => {
    for (const s of [-1, 1]) q.rod([s * 0.5, -0.1, 0], [s * 0.5, 0.86, 0], 0.05, W(C.cedar, { seg: 7 }));
    q.box([0, 0.94, 0.02], [1.36, 0.05, 0.52], { ...W(C.cedar2), pitch: 0.62, s: 'wood' });
    const P = [
      [-0.64, 0.23],
      [0.64, 0.23],
      [0.64, -0.23],
      [-0.64, -0.23],
    ].map(([u, v]) => q.P(u, 0.94 + v * sin(0.62) + 0.034, 0.02 - v * cos(0.62) + 0.022));
    (q.soft ||= []).push({ P, sign: 'view', uv: [0, 1], amp: 0, ph: 0, n: [1, 1] });
  });
  sign(out, 'out', 3.4, y(3.4, E) + 0.6, E + 0.14, 0.62, { board: '#2f7d6a', edge: 0.03, roll: -0.04 });
  // umbrellas that dry in the sun
  umbrella(out, [-4.15, y(-4.4, -5) + 0.3, -5.3], 2.6, 1.05, '#e8452c', '#ff8f5e', 1); // prettier-ignore
  for (const [x, c] of [
    [-2.2, 2],
    [-1.96, 4],
  ])
    shut(out, [x, y(x, E) + 0.2, E + 0.06], WET[c], 0.68);
  // two stumps and a third with a game of stones on it
  const [a, b] = SEATS,
    m = [(a.x + b.x) / 2, (a.z + b.z) / 2];
  stump(out, a.x, a.z, 0.27, a.h, 3), stump(out, b.x, b.z, 0.25, b.h, 5), stump(out, ...m, 0.4, 0.6, 7);
  const t = y(...m) + 0.6;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) out.poly([[0, 0], [0, 1], [1, 1], [1, 0]].map(([u, v]) => [m[0] - 0.22 + (i + u) * 0.11, t + 0.004, m[1] - 0.22 + (j + v) * 0.11]), { m: 'mark', c: C.board4, s: null }); // prettier-ignore
  for (const [i, j, c] of [[0, 1, C.stone2], [1, 2, C.stone2], [3, 0, C.cream], [2, 1, C.cream], [3, 2, C.cream], [0, 3, C.stone2]]) out.ball([m[0] - 0.165 + i * 0.11, t + 0.014, m[1] - 0.165 + j * 0.11], 0.034, { ...W(c), seg: 8, rings: 4, sy: 0.5 }); // prettier-ignore
  // light bulbs from the stand to the firs, for the evenings
  const s1 = G.at('stand', 1.2, 0.2, 2.9);
  bulbs(out, s1, [1.4, 5.0, 12.2], 0.5, 9),
    bulbs(out, [1.0, 5.0, 12.2], [-4.6, 4.6, 9.8], 0.4, 6),
    bulbs(out, [-5.0, 4.6, 9.4], [-9.0, 4.4, 8.6], 0.35, 4);
  mug(out, [4.0, H(4.35, -3.7) + 0.45, -3.62], '#2f9fa0', 1);
}
const mug = (out, [x, y, z], c, hot) => {
  out.rod([x, y, z], [x, y + 0.1, z], 0.042, W(c, { seg: 9 })), out.hose([[x + 0.04, y + 0.08, z], [x + 0.075, y + 0.065, z], [x + 0.07, y + 0.03, z], [x + 0.04, y + 0.02, z]], Array(4).fill(0.008), { m: 'wall', c, s: null, seg: 5 }); // prettier-ignore
  if (hot) steam(out, x, y + 0.12, z, 0.1, 0.5);
};
/** a stump: bark, moss at its foot, rings on top */
export function stump(out, x, z, r, h, seed = 1, o = {}) {
  const y = o.y ?? H(x, z),
    R = dice(seed),
    n = 9,
    P = (a, q, v) => [x + sin(a) * q, y + v, z + cos(a) * q];
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * 2 * PI, ((i + 0.78) / n) * 2 * PI],
      e = ((i + 1) / n) * 2 * PI,
      c = R.of([C.fir, C.fir3, C.cedar]),
      k = 0.1 + 0.3 * R();
    out.poly([P(a, r * 1.22, -0.08), P(b, r * 1.22, -0.08), P(b, r, h), P(a, r, h)], W(c)), out.poly([P(b, r * 1.2, -0.08), P(e, r * 1.2, -0.08), P(e, r * 0.98, h), P(b, r * 0.98, h)], W(C.crack)); // prettier-ignore
    out.poly([P(a, r * 1.25, -0.08), P(b, r * 1.25, -0.08), P(b, r * (1.24 - 0.2 * k), h * k), P((a + b) / 2, r * (1.24 - 0.2 * k), h * k * 1.3), P(a, r * (1.24 - 0.2 * k), h * k * 0.8)], W(i % 3 ? C.moss : C.moss3)); // prettier-ignore
  }
  const top = (k, v) => Array.from({ length: n * 2 }, (_, i) => P((i / n) * PI, r * k, v));
  out.poly(top(1, h), W(C.cut));
  for (const [k, c] of [[0.76, tone(C.cut, -0.14)], [0.6, C.cut], [0.4, tone(C.cut, -0.12)], [0.24, C.cut]]) out.poly(top(k, h + 0.02 * (1.1 - k)), { m: 'mark', c, s: null }); // prettier-ignore
  out.hard({ t: 'cyl', c: out.P(x, y + h / 2, z), r, h: h / 2 }, { s: 'log' });
}
/** posts with arms where the way forks: [x, z, yaw, [[sign, roll], ..]] */
export function posts(out) {
  for (const [
    x,
    z,
    a,
    L,
  ] of [[23.2, 25.0, -1.2, [['cedar', 0.04], ['lookout', -0.03], ['waterfront', 0.018]]], [-7.6, -1.5, 1.2, [['beach', -0.05], ['cedar', 0.04]]], [25.6, -15.0, -0.5, [['trailhead', 0.05]]], [-15.4, 12.4, 1.9, [['lookout', 0.03]]]]) // prettier-ignore
    out.in(x, H(x, z), z, a, (q) => {
      q.rod([0, -0.3, 0], [0.02, 1.75, 0], 0.075, W(C.cedar, { seg: 7, r2: 0.065 })),
        q.ball([0.02, 1.76, 0], 0.085, W(C.moss, { seg: 7, rings: 4 }));
      L.forEach(([n, roll], i) =>
        sign(q, n, 0.12, 1.5 - i * 0.35, 0.07 + i * 0.012, 1.0, {
          board: i ? '#6b3f42' : '#7d4a44',
          roll,
          edge: 0.035,
          t: 0.045,
        }),
      );
      q.hard({ t: 'cyl', c: q.P(0, 0.8, 0), r: 0.08, h: 0.9 }, { s: 'wood' });
      fern(q, 0.3, -0.02, 0.18, 0.5, { fine: 1, n: 7 });
    });
  for (const [x, z, a, n, w] of [[8.0, 22.0, 2.6, 'leash', 0.6], [-20.4, -5.8, 0.6, 'steep', 0.5]]) out.in(x, H(x, z), z, a, (q) => (q.rod([0, -0.3, 0], [0, 1.15, 0], 0.045, W(C.board, { seg: 6 })), sign(q, n, 0, 1.0, 0.05, w, n === 'leash' ? { board: C.board4, edge: 0.02, t: 0.03 } : {}), q.hard({ t: 'cyl', c: q.P(0, 0.6, 0), r: 0.05, h: 0.6 }, { s: 'wood' }))); // prettier-ignore
}
/** a kayak that lies on the beach, 3.6 m long */
function kayak(out, x, z, yaw, c, c2, roll = 0) {
  out.in(x, H(x, z) + 0.02, z, yaw, (o) => {
    const n = 10,
      R = (t) => 0.31 * sin(PI * t) ** 0.62 + 0.012,
      up = (t) => 0.13 * (2 * t - 1) ** 4,
      P = (t, a) => { const u = sin(a) * R(t), v = (cos(a) * (cos(a) > 0 ? 0.13 : 0.2)) * (0.35 + 0.65 * sin(PI * t)); return [u * cos(roll) - v * sin(roll), 0.21 + up(t) + v * cos(roll) + u * sin(roll), -1.85 + 3.7 * t]; }; // prettier-ignore
    for (let i = 0; i < n; i++) for (let j = 0; j < 8; j++) { const [a, b] = [(j / 8) * 2 * PI - PI / 8, ((j + 1) / 8) * 2 * PI - PI / 8], [t, u] = [i / n, (i + 1) / n]; o.poly([P(t, a), P(u, a), P(u, b), P(t, b)], W(j < 1 || j > 6 ? c2 : j === 1 || j === 6 ? HUE.cream : c)); } // prettier-ignore
    const S1 = Array.from({ length: 12 }, (_, i) => [
      sin((i / 12) * 2 * PI) * 0.19,
      0.352 + 0.012,
      0.05 + cos((i / 12) * 2 * PI) * 0.4,
    ]);
    if (!roll) o.poly(S1, W(HUE.navy));
    o.hardBox([0, 0.2, 0], [0.56, 0.36, 3.3], { s: 'wood' });
  });
}
/** the beach: what people have left there, and what they come back for */
export function beach(out) {
  const y = H;
  kayak(out, -14.2, -22.2, 0.5, '#e8452c', '#ff8f5e'), kayak(out, -15.4, -21.6, 0.62, '#ffc83e', '#ffe08a');
  out.rod(
    [-13.5, y(-13.5, -23.2) + 0.42, -23.1],
    [-15.6, y(-15.6, -21.0) + 0.46, -20.6],
    0.016,
    S(HUE.navy, { seg: 5 }),
  );
  for (const [x, z, a] of [[-13.42, -23.22, 0.8], [-15.68, -20.5, 0.8]]) out.in(x, y(x, z) + 0.43, z, a, (q) => q.poly([[-0.05, 0, -0.18], [0.07, 0.03, -0.16], [0.08, 0.03, 0.16], [-0.06, 0, 0.18]], W('#2f9fa0', { two: 1 }))); // prettier-ignore
  // the fire: stones, embers, a pot, a shelter of drift behind it that somebody makes a little better every week
  const F = [-1.6, -19.4],
    fy = y(...F);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI; rock(out, F[0] + cos(a) * 0.46, fy, F[1] + sin(a) * 0.46, [0.16, 0.12, 0.13], { seed: i, moss: 9, solid: 0, n: 5 }); } // prettier-ignore
  out.hard({ t: 'cyl', c: out.P(F[0], fy + 0.08, F[1]), r: 0.56, h: 0.1 }, { s: 'stone' });
  for (let i = 0; i < 5; i++) { const a = i * 1.26; out.rod([F[0] + cos(a) * 0.3, fy + 0.03, F[1] + sin(a) * 0.3], [F[0] - cos(a) * 0.06, fy + 0.24, F[1] - sin(a) * 0.06], 0.045, W(i % 2 ? C.drift3 : C.crack, { seg: 6 })); } // prettier-ignore
  for (let i = 0; i < 7; i++) { const a = i * 2.4, q = 0.05 + 0.1 * ((i * 0.37) % 1); out.ball([F[0] + cos(a) * q, fy + 0.05, F[1] + sin(a) * q], 0.05, { m: 'glow', c: i % 2 ? '#ff9a4c' : '#ffc24a', s: null, seg: 6, rings: 4 }); } // prettier-ignore
  steam(out, F[0], fy + 0.3, F[1], 0.35, 2.2), pool(out, F[0], fy + 0.05, F[1], 1.5, 1.3, { a: 0.3 });
  shelter(out, 3.6, -18.2);
  // stones on stones
  for (const [x, z, n] of [[5.6, -21.0, 5], [6.2, -21.5, 3]]) { let h = y(x, z); for (let i = 0; i < n; i++) { const k = 0.17 - i * 0.025; rock(out, x + 0.02 * sin(i * 2 + x), h + k * 0.2, z + 0.02 * cos(i * 3), [k * 1.25, k * 0.55, k], { seed: i + x, moss: 9, solid: 0, n: 6, c: [C.stone, '#b9b0b8', C.stone2][i % 3] }); h += k * 0.78; } } // prettier-ignore
  rowboat(out);
}
/** half a log, split: flat on top at y, its bark below. From x0 to x1 along z */
function halfLog(out, x0, x1, y, z, r) {
  const n = 6,
    at = (x, i, k = 1) => [x, y - 0.75 * r * k * sin((i / n) * PI), z + r * cos((i / n) * PI)];
  for (let i = 0; i < n; i++) out.poly([at(x0, i), at(x0, i + 1), at(x1, i + 1), at(x1, i)], W([C.drift3, C.drift2, C.drift][i % 3]));
  out.poly([[x0, y, z + r], [x1, y, z + r], [x1, y, z - r], [x0, y, z - r]], W('#dcb58c')); // prettier-ignore
  for (const [a, b] of [[0.45, 0.3], [-0.25, -0.35]]) out.poly([[x0 + 0.1, y + 0.004, z + r * a], [x1 - 0.2, y + 0.004, z + r * a], [x1 - 0.5, y + 0.004, z + r * b], [x0 + 0.35, y + 0.004, z + r * b]], { m: 'mark', c: '#c3926c', s: null }); // prettier-ignore
  for (const [x, s] of [[x0, -1], [x1, 1]]) { const P = Array.from({ length: n + 1 }, (_, i) => at(x, i)); out.poly(s > 0 ? P.reverse() : P, W(C.cut)); } // prettier-ignore
}
/** what children and storms have built on the beach: a trunk over two forked posts, split logs leaning on it, an old sail against the rain */
function shelter(out, x, z) {
  const r = dice(21);
  out.in(x, H(x, z) - 0.05, z, PI + 0.1, (q) => {
    // up the slope of the roof: t 0 on the pebbles, 1 at the ridge
    const at = (u, t, k = 0) => [u, 0.02 + 1.6 * t + 0.72 * k, -1.15 + 1.5 * t - 0.69 * k],
      wood = [C.drift, C.board3, C.drift2, '#cdb8aa'];
    for (const s of [-1, 1]) {
      q.hose([[s * 1.16, -0.1, 0.52], [s * 1.02, 0.7, 0.44], [s * 1.05, 1.36, 0.36]], [0.125, 0.1, 0.095], W(C.drift2, { seg: 8 })); // prettier-ignore
      for (const [e, l] of [[-1, 0.38], [1, s > 0 ? 0.14 : 0.36]]) q.hose([[s * 1.05, 1.3, 0.36], [s * 1.05, 1.44, 0.36 + e * 0.12], [s * 1.07, 1.44 + l, 0.36 + e * 0.2]], [0.08, 0.06, 0.008], W(C.drift2, { seg: 6 })); // prettier-ignore
      q.hard({ t: 'cyl', c: q.P(s * 1.05, 0.7, 0.42), r: 0.08, h: 0.8 }, { s: 'log' });
    }
    q.hose([[-1.78, 1.56, 0.4], [-0.9, 1.5, 0.35], [0.4, 1.53, 0.34], [1.72, 1.66, 0.38]], [0.075, 0.115, 0.11, 0.06], W(C.board3, { seg: 8 })); // prettier-ignore
    // the roof: ten split logs side by side, each as the sea has left it
    for (let i = 0; i < 10; i++) {
      const u = -1.28 + i * 0.284,
        [a, b] = [r.in(-0.05, 0.05), r.in(-0.05, 0.05)],
        w = r.in(0.13, 0.16),
        e = i < 5 ? r.in(1.12, 1.32) : 1.03;
      q.hose([at(u + a, 0, 0.02), at(u + b * 1.4, 0.5, 0.06), at(u + b, e, 0.1)], [w, w * 0.94, w * 0.62], W(wood[(i * 3 + (i >> 2)) % 4], { seg: 7 })); // prettier-ignore
      q.rod(at(u + b, e - 0.01, 0.1), at(u + b, e + 0.004, 0.1), w * 0.615, W(C.cut, { seg: 7 }));
    }
    q.skin(
      [
        [-1.4, 0, -1.15],
        [1.4, 0, -1.15],
        [1.4, 1.66, 0.45],
        [-1.4, 1.66, 0.45],
      ],
      [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2],
      { s: 'log' },
    );
    // the sail over its right half and down in front, striped, tied with rope
    const sail = (u, t) => t > 1 ? [0.02 + u * 1.42 + 0.05 * sin(t * 9), 1.86 - (t - 1) * (1.7 + 0.4 * sin(u * 3.1)), 0.66 + 0.2 * (t - 1) + 0.03 * sin(u * 11)] : at(0.02 + u * 1.42 + 0.06 * sin(t * 5), 0.16 + t * 0.9, 0.24 + 0.05 * t + 0.035 * sin(u * 9 + t * 4)); // prettier-ignore
    for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) { const P = [sail(i / 6, j / 4), sail(i / 6, (j + 1) / 4), sail((i + 1) / 6, (j + 1) / 4), sail((i + 1) / 6, j / 4)]; q.poly(P, { m: 'wall', s: null, two: 1, c: j % 2 ? '#2f7f86' : '#f6e2bd', back: j % 2 ? '#235f68' : '#d9b994' }); } // prettier-ignore
    for (let i = 0; i < 6; i++) q.poly([[0, 1.13], [0, 1.2], [1, 1.2], [1, 1.13]].map(([a, t]) => sail((i + a) / 6, t).map((v, k) => v + (k === 2 ? 0.012 : 0))), W('#2f7f86')); // prettier-ignore
    for (const [u, t, k] of [[0.02, 0.02, -0.25], [1, 0.02, 0.3], [1, 0.8, 0.42]]) q.rod(sail(u, t), at(0.02 + u * 1.42 + k, max(0.02, t * 0.9), 0.02), 0.012, S(C.rope, { seg: 4, open: 1 })); // prettier-ignore
    // floats that have come ashore, on ropes from the end of the ridge
    for (const [u, l, c, k] of [[-1.62, 0.42, '#f2622f', 1], [-1.42, 0.72, '#ffd56b', 0.8]]) { // prettier-ignore
      q.rod([u, 1.56, 0.4], [u, 1.5 - l, 0.4], 0.011, S(C.rope, { seg: 4, open: 1 }));
      q.lathe([u, 1.5 - l - 0.34 * k, 0.4], [[0, 0], [0.1 * k, 0.03 * k], [0.14 * k, 0.12 * k], [0.14 * k, 0.2 * k, C.cream], [0.1 * k, 0.3 * k, C.cream], [0.03 * k, 0.34 * k, c], [0, 0.36 * k]], W(c, { seg: 10 })); // prettier-ignore
    }
    // half a trunk to sit on, with a red blanket
    halfLog(q, -0.95, 0.95, 0.27, -0.32, 0.23);
    for (const s of [-1, 1]) rock(q, s * 0.66, 0.02, -0.32, [0.2, 0.13, 0.2], { seed: s + 9, solid: 0 });
    q.poly([[0.2, 0.285, -0.52], [0.2, 0.285, -0.08], [0.85, 0.285, -0.08], [0.85, 0.285, -0.52]], W('#e8452c')); // prettier-ignore
    q.poly([[0.32, 0.29, -0.52], [0.32, 0.29, -0.08], [0.4, 0.29, -0.08], [0.4, 0.29, -0.52]], { m: 'mark', c: C.cream, s: null }); // prettier-ignore
    cloth(q, [[0.2, 0.285, -0.08], [0.85, 0.285, -0.08], [0.86, 0.06, -0.04], [0.2, 0.05, -0.04]], '#e8452c', { amp: 0.015, n: [3, 2] }); // prettier-ignore
  });
}
/** an old rowing boat, half full of rain and ferns: nobody has the heart to take it away */
function rowboat(out) {
  const [x, z] = [21.6, -19.6];
  out.in(x, H(x, z) + 0.02, z, 2.3, (o) => {
    const n = 8,
      w = (t) => 0.66 * sin(PI * (0.12 + 0.72 * t)) ** 0.8,
      y = (t) => 0.5 + 0.22 * (1 - t) ** 3 + 0.08 * t ** 4,
      A = [0, 0.4, 0.75, 1], // from the keel to the edge
      P = (t, s, k, d = 0) => [
        s * (w(t) * k ** 0.7 - d),
        0.04 + (y(t) - 0.04) * k ** 1.5 + (k ? 0 : d),
        1.45 - 2.9 * t,
      ];
    for (let i = 0; i < n; i++)
      for (const s of [-1, 1])
        for (let j = 0; j < 3; j++) {
          const [t, u] = [i / n, (i + 1) / n],
            F = [P(t, s, A[j]), P(u, s, A[j]), P(u, s, A[j + 1]), P(t, s, A[j + 1])],
            I = [P(t, s, A[j], 0.03), P(u, s, A[j], 0.03), P(u, s, A[j + 1], 0.03), P(t, s, A[j + 1], 0.03)];
          o.poly(s > 0 ? F : F.reverse(), W(['#fff1d6', '#2f9fa0', '#2a8a8c'][j])),
            o.poly(s > 0 ? I.reverse() : I, W(tone(C.board, -0.1)));
        }
    const T = [-1, -0.75, -0.4, 0, 0.4, 0.75, 1].map((k) => P(1, Math.sign(k) || 1, Math.abs(k)));
    o.poly(T, W('#2a8a8c', { two: 1, back: C.board2 }));
    for (const t of [0.35, 0.68]) o.box([0, y(t) - 0.14, 1.45 - 2.9 * t], [w(t) * 1.8, 0.04, 0.24], W(C.board3));
    for (const [u, v, k] of [
      [0.1, 0.55, 0.5],
      [-0.16, -0.1, 0.42],
      [0.12, -0.62, 0.55],
    ])
      fern(o, u, 0.16, v, k, { fine: 1, n: 8 });
    o.in(0, 0, -1.45, PI, (q) => sign(q, 'boat', 0, 0.42, 0.012, 0.7));
    // Silt fills the bilge under the ferns. Stand on the slats across the hull.
    o.box([0,.172,0],[.83,.084,2.28], W(C.path,{s:'wood'}));
    for(const t of [.35,.68])o.hardBox([0,y(t)-.21,1.45-2.9*t],[w(t)*1.9,.19,.26],{s:'wood'});
  });
}
/** in the wood: a swing from the fir, bird houses, pots of the woman who looks after the cedar, a lamp */
export const SWING = { x: -10.9, z: 12.2, y: 6.2 };
export function wood(out) {
  for (const [x, z, a, y, c] of [[8.6, 24.0, 2.9, 3.4, '#e8452c'], [-5.4, 13.0, 0.6, 3.1, '#ffc83e'], [23.6, 19.4, 0.2, 3.6, '#2f9fa0'], [0.6, 13.2, 3.3, 3.5, '#8fbf4a']]) house(out, x, z, a, y, c); // prettier-ignore
  // at the foot of the big cedar: a rope in coils, a pack, a lantern, a note for the birds
  const { x, z } = CEDAR,
    g = (u, v) => [u, H(u, v), v],
    [rx, ry, rz] = g(x + 3.5, z - 3.1);
  for (let i = 0; i < 4; i++) out.lathe([rx, ry + i * 0.055, rz], [[0.2, 0.03], [0.26, 0], [0.31, 0.03], [0.26, 0.06], [0.2, 0.03]], W(i % 2 ? C.rope : '#e8a35c', { seg: 13, open: 1 })); // prettier-ignore
  out.in(rx - 0.75, H(rx - 0.75, rz - 0.3), rz - 0.3, 0.7, (q) => { q.box([0, 0.24, 0], [0.34, 0.48, 0.24], W('#e8452c')), q.box([0, 0.5, 0.01], [0.3, 0.1, 0.22], W('#c93a2f', { pitch: 0.1 })), q.box([0, 0.2, 0.14], [0.26, 0.2, 0.06], W('#d13a30')), q.rod([-0.2, 0.55, 0], [0.2, 0.55, 0], 0.07, W('#2f9fa0', { seg: 9 })); }); // prettier-ignore
  fence(
    out,
    [
      [-11.5, 10.8],
      [-11.5, 9.2],
      [-11.0, 7.4],
    ],
    { one: 1, h: 0.7, seed: 2 },
  );
}
/** a bird house on a trunk. r: how far out from the middle of the tree */
export function house(out, x, z, a, y, c, r = 1.05, y0 = H(x, z)) {
  out.in(x + sin(a) * r, y0 + y, z + cos(a) * r, a, (q) => {
    q.box([0, 0, 0], [0.26, 0.32, 0.24], W(c)), q.box([0, -0.02, -0.14], [0.1, 0.5, 0.05], W(C.board4));
    for (const s of [-1, 1])
      q.box([s * 0.085, 0.205, 0.02], [0.24, 0.03, 0.34], W(s > 0 ? C.moss : C.board2, { roll: -s * 0.62 }));
    q.poly(
      [
        [-0.13, 0.16, 0.121],
        [0.13, 0.16, 0.121],
        [0, 0.26, 0.121],
      ],
      W(c),
    );
    flat(q, disc(0, 0.03, 0.045, 11), 0.123, C.crack),
      q.rod([0, -0.06, 0.12], [0, -0.06, 0.2], 0.01, W(C.cut, { seg: 5 }));
  });
}
/** up on the platform: a hammock seat, a thermos, houses still to be hung, a lamp */
export function platform(out) {
  const { x, z, r, deck: D } = CEDAR,
    p = (t, l, y = 0) => [x + sin(t) * l, D + y, z + cos(t) * l];
  for (const [i, [t, l, c]] of [[-2.62, 2.5, '#8fbf4a'], [-2.42, 2.45, '#e8447a'], [-2.52, 2.9, '#4d5ae0']].entries()) out.in(...p(t, l, 0.17), t + 0.3 * i, (q) => { q.box([0, 0, 0], [0.26, 0.32, 0.24], W(c)); for (const s of [-1, 1]) q.box([s * 0.085, 0.205, 0.02], [0.24, 0.03, 0.34], W(C.cut, { roll: -s * 0.62 })); q.poly([[-0.13, 0.16, 0.121], [0.13, 0.16, 0.121], [0, 0.26, 0.121]], W(c)), flat(q, disc(0, 0.03, 0.045, 11), 0.123, C.crack); }); // prettier-ignore
  const T = p(-4.7, 2.6);
  out.box([T[0], D + 0.215, T[2]], [0.5, 0.37, 0.4], { ...W(C.cedar3), yaw: -4.7, s: 'wood', cap: C.cut });
  out.rod([T[0], D + 0.4, T[2]], [T[0], D + 0.62, T[2]], 0.05, W('#2f7d6a', { seg: 9 })), out.rod([T[0], D + 0.62, T[2]], [T[0], D + 0.68, T[2]], 0.04, W(HUE.cream, { seg: 9 })), mug(out, [T[0] + 0.14, D + 0.4, T[2] + 0.08], '#ffc83e', 1); // prettier-ignore
  lantern(out, ...p(-4.0, 2.3, 2.2), { c: HUE.butter, k: 0.6 });
  const at = cable(out, p(-3.0, 2.2, 2.4), p(-4.9, 2.2, 2.3), 0.3, { c: C.rope });
  for (let i = 0; i < 7; i++) { const e = at((i + 0.5) / 7); cloth(out, [[e[0], e[1], e[2]], [e[0] + 0.12, e[1], e[2] - 0.12], [e[0] + 0.06, e[1] - 0.2, e[2] - 0.06], [e[0] + 0.05, e[1] - 0.2, e[2] - 0.05]], WET[i % 6], { n: [1, 2], amp: 0.04 }); } // prettier-ignore
  out.hard({ t: 'cyl', c: out.P(...p(-2.5, 2.6, 0.2)), r: 0.42, h: 0.2 }, { s: 'wood' });
}
export { holdOn, floorOn, board, log, mushroom, sheet, atan2, max };
