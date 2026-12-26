// The gangway leaves the shore between the driftwood and the otter's kelp.
// All the boardwalk furniture is measured up from the top of the planks.
import { PIER as P, WHEEL as W, LIGHT as L, STEPS, FISH, GANG } from './pier-plan.js';
import { floorOn, rect, disc, cloth, cable } from '../kit/draw.js';
import { awning } from '../kit/build.js';
import { bench, crate, pot, bulbs } from '../kit/things.js';
import { sign } from './signs.js';
const { PI, sin, cos } = Math;
const navy = '#263954',
  pearl = '#fff3da',
  teal = '#1f716d',
  red = '#e13b43',
  gold = '#ffb936',
  cedar = '#a75f45',
  dark = '#703e41';
export const paint = (c, o) => ({ m: 'wall', s: null, c, seg: 8, ...o });
const planks = ['#bc7958', '#c08157', '#c48761', '#bb7551', '#cb8a61'];

// The top boards are drawn in strips over one solid slab.
function boards(o, x0, x1, z0, z1) {
  const n = Math.round((z1 - z0) / 0.29),
    d = (z1 - z0) / n;
  o.box([(x0 + x1) / 2, -0.175, (z0 + z1) / 2], [x1 - x0, 0.35, z1 - z0], paint(dark, { s: 'deck' }));
  for (let i = 0; i < n; i++) {
    let x = x0;
    while (x < x1 - 0.01) {
      const end = Math.min(x1, x + (x === x0 ? 4.5 + (i % 3) * 2.5 : 9.5));
      floorOn(
        o,
        rect(x + 0.01, z0 + i * d + 0.006, end - 0.01, z0 + (i + 1) * d - 0.006),
        planks[(i * 3 + Math.floor(x) + 35) % 5],
        0.009,
        { m: 'mark' },
      );
      x = end;
    }
  }
  for (let x = x0 + 0.3; x < x1; x += 5)
    for (let z = z0 + 0.3; z < z1; z += 4.5) o.rod([x, -2.2, z], [x, -0.28, z], 0.22, paint(dark, { open: 1 }));
}
function rail(o, x, z, X, Z) {
  const n = Math.ceil(Math.hypot(X - x, Z - z) / 2.5),
    a = (X - x) / n,
    b = (Z - z) / n;
  for (let i = 0; i <= n; i++) {
    const u = x + i * a,
      v = z + i * b;
    o.box([u, 0.46, v], [0.16, 1.3, 0.16], paint(teal));
    o.box([u, 1.09, v], [0.194, 0.08, 0.194], paint(gold));
  }
  const w = Math.abs(X - x),
    d = Math.abs(Z - z);
  for (const y of [0.28, 0.57, 0.98])
    o.box([(x + X) / 2, y, (z + Z) / 2], [w + 0.07, 0.08, d + 0.07], paint(y === 0.98 ? pearl : teal));
  o.hardBox([(x + X) / 2, 0.5, (z + Z) / 2], [w + 0.15, 1.06, d + 0.15], { s: 'wood' });
}
function lights(o, x, z, X, Z) {
  for (const [u, v] of [
    [x, z],
    [X, Z],
  ]) {
    o.box([u, 2.05, v], [0.16, 4.1, 0.16], paint(navy, { s: 'metal' }));
    o.lathe(
      [u, 3.98, v],
      [
        [0.08, 0],
        [0.22, 0.06],
        [0.21, 0.33],
        [0, 0.42],
      ],
      paint(gold),
    );
  }
  const at = cable(o, [x, 3.9, z], [X, 3.9, Z], 0.55);
  for (let i = 0; i < 12; i++) {
    const a = at((i + 0.12) / 12),
      b = at((i + 0.88) / 12),
      m = at((i + 0.5) / 12);
    cloth(o, [a, b, [m[0], m[1] - 0.52, m[2]], [m[0], m[1] - 0.52, m[2]]], [red, pearl, gold, '#57b6b2'][i % 4]);
  }
}
function gangway(o) {
  const west = P.x - P.width / 2,
    east = P.x + P.width / 2;
  boards(o, west, east, P.front, P.land);
  const d = (P.start - P.land) / GANG.length;
  for (const [i, y] of GANG.entries()) {
    const z = P.start - d * (i + 0.5);
    o.box([P.x, y - P.y - 0.18, z], [P.width, 0.36, d], paint(planks[i % 5], { s: 'deck' }));
    o.box([P.x, y - P.y, z + d / 2 - 0.06], [P.width, 0.02, 0.06], paint(gold));
  }
  for (const x of [west + 0.1, east - 0.1]) {
    rail(o, x, P.land, x, P.front);
    for (const [z, h] of [
      [P.start, -1.2],
      [P.land, 0],
    ])
      o.box([x, h + 0.5, z], [0.13, 1.1, 0.13], paint(teal));
    o.hardBox([x, -0.12, (P.start + P.land) / 2], [0.145, 1.04, Math.hypot(P.start - P.land, 1.2)], {
      s: 'wood',
      pitch: Math.atan2(1.2, P.start - P.land),
    });
    for (const y of [0.45, 1.0]) o.rod([x, y - 1.2, P.start], [x, y, P.land], 0.06, paint(pearl));
    o.box([x, 1.35, -24.8], [0.19, 4.45, 0.19], paint(teal, { s: 'wood' }));
    o.box([x, 3.55, -24.8], [0.32, 0.17, 0.32], paint(gold));
    o.box([x, 1.81, -36.2], [0.14, 3.62, 0.14], paint(teal, { s: 'wood' }));
    bulbs(o, [x, 3.16, -24.8], [x, 3.55, -36.2], 0.68, 11, [pearl, gold]);
  }
  o.box([P.x, 3, -24.8], [4.68, 0.93, 0.18], paint(navy));
  sign(o, 'pier', P.x, 3, -24.69, 4.18);
  lights(o, west + 0.13, -32, east - 0.13, -32);
}
// A striped tower above the fish market. The path spirals up through an opening in the gallery.
function lighthouse(o) {
  const D = L.y;
  const turn = (a, r, y) => [sin(a) * r, y, cos(a) * r];
  const point = (a, r, y) => [L.x + sin(a) * r, y, L.z + cos(a) * r];
  o.in(L.x, 0, L.z, 0, (q) => {
    for (let i = 0; i < 4; i++)
      q.lathe(
        [0, (D * i) / 4, 0],
        [
          [1.8, 0],
          [1.8, D / 4],
        ],
        paint(i % 2 ? red : pearl, { seg: 24 }),
      );
    q.hard({ t: 'cyl', c: q.P(0, D / 2, 0), r: 1.8, h: D / 2 }, { s: 'stone' });
    q.lathe(
      [0, 0, 0],
      [
        [1.88, 0],
        [1.88, 0.36],
        [1.8, 0.39],
      ],
      paint(navy, { seg: 24 }),
    );
    for (let i = 0; i < 6; i++) {
      const a = i * 2.17;
      q.in(0, 0, 0, a, (v) => {
        v.rod([0, 1.09 + i * 1.24, 1.74], [0, 1.09 + i * 1.24, 1.88], 0.28, paint(navy, { seg: 12 }));
        v.rod([0, 1.09 + i * 1.24, 1.88], [0, 1.09 + i * 1.24, 1.9], 0.2, paint('#65b0bb', { seg: 12 }));
      });
    }
    q.lathe(
      [0, D, 0],
      [
        [1.43, 0],
        [1.43, 1.01],
        [1.55, 1.1],
        [1.55, 1.25],
      ],
      paint(navy, { seg: 16 }),
    );
    q.hard({ t: 'cyl', c: q.P(0, D + 1.6, 0), r: 1.46, h: 1.6 }, { s: 'metal' });
    q.lathe(
      [0, D + 1.25, 0],
      [
        [1.33, 0],
        [1.33, 1.4],
      ],
      { m: 'glow', c: '#ffdf73', s: null, seg: 12 },
    );
    for (let j = 0; j < 12; j++) {
      const a = (j * PI) / 6;
      q.rod(turn(a, 1.35, D + 1.18), turn(a, 1.35, D + 2.68), 0.064, paint(navy));
    }
    q.lathe(
      [0, D + 2.62, 0],
      [
        [0, 0],
        [1.81, 0],
        [1.85, 0.12],
        [0.12, 1.04],
        [0, 1.06],
      ],
      paint(red, { seg: 16 }),
    );
    q.rod([0, D + 3.6, 0], [0, D + 4.51, 0], 0.05, paint(navy));
    q.ball([0, D + 4.54, 0], 0.14, paint(gold));
  });
  for (const [i, [x, z, y, a]] of STEPS.entries()) {
    o.box([x, y - P.y - 0.086, z], [0.77, 0.172, 1.46], paint(i % 3 ? cedar : dark, { s: 'deck', yaw: a }));
    o.rod(point(a, 1.77, y - P.y - 0.5), point(a, 3.1, y - P.y - 0.13), 0.054, paint(teal));
    o.rod(point(a, 3.21, y - P.y - 0.1), point(a, 3.21, y - P.y + 0.86), 0.035, paint(teal));
    if (i > 0)
      o.rod(
        point(a - PI / 12, 3.21, STEPS[i - 1][2] - P.y + 0.86),
        point(a, 3.21, y - P.y + 0.86),
        0.047,
        paint(pearl),
      );
  }
  // A wide gallery on the water side. The open sector leaves headroom for the last stairs.
  const start = STEPS.at(-1)[3] + PI / 12;
  for (let i = 0; i < 16; i++) {
    const a = start + (i * PI) / 12;
    o.box(point(a, 2.38, D - 0.11), [0.88, 0.22, 1.88], paint(teal, { yaw: a, s: 'deck' }));
    o.rod(point(a, 3.23, D - 0.18), point(a, 3.23, D + 0.92), 0.055, paint(navy));
    if (i > 0) o.rod(point(a - PI / 12, 3.23, D + 0.9), point(a, 3.23, D + 0.9), 0.054, paint(pearl));
  }
  o.in(L.x, 0, L.z - 1.51, PI, (q) => sign(q, 'light', 0, D + 0.6, 0, 1.72, { board: navy }));
}
// Silver salmon, with a bright spawning stripe.
export function salmon(o, color = red) {
  const profile = [
    [-0.42, 0.02],
    [-0.23, 0.112],
    [0.05, 0.16],
    [0.25, 0.141],
    [0.4, 0.081],
    [0.47, 0],
  ];
  for (let i = 0; i < profile.length - 1; i++)
    for (let j = 0; j < 8; j++) {
      const at = (u, v) => {
        const [x, r] = profile[u],
          a = (v * PI) / 4;
        return [x, cos(a) * r, sin(a) * r * 0.79];
      };
      const c = i > 2 ? teal : [teal, color, '#bbd9cc', pearl, pearl, '#bbd9cc', color, teal][j];
      o.poly([at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)], paint(c, { two: 1 }));
    }
  for (const s of [-1, 1]) {
    o.ball([0.35, 0.046, s * 0.109], 0.027, paint(navy, { seg: 5, rings: 3 }));
    o.poly(
      [
        [-0.35, 0, 0],
        [-0.56, s * 0.16, 0],
        [-0.526, 0, 0],
      ],
      paint(teal, { two: 1 }),
    );
  }
}
function market(o, key, color) {
  o.box([0, 1.38, -0.86], [4.72, 2.76, 1.72], paint(color, { s: 'wood' }));
  o.box([0, 1.49, 0.018], [4.27, 1.45, 0.05], paint(navy));
  o.box([0, 0.44, 0.36], [4.65, 0.88, 0.74], paint(cedar, { s: 'wood' }));
  o.box([0, 0.89, 0.37], [4.8, 0.1, 0.88], paint(pearl, { s: 'wood' }));
  for (const x of [-2.2, 2.2]) o.box([x, 1.4, 0.11], [0.12, 2.8, 0.12], paint(pearl, { s: 'wood' }));
  awning(o, -2.56, 2.56, 2.82, 0.34, 1.4, [color, pearl], { w: 0.5 });
  o.box([0, 2.85, -0.73], [5.19, 0.17, 2.17], paint(navy));
  sign(o, key, 0, 3.18, -0.29, 3.4, { board: navy });
  if (key === 'fish') {
    for (let j = 0; j < 3; j++) o.in(-1.38 + j * 1.32, 1.115, 0.38, 0.09 * (j - 1), (q) => salmon(q));
    for (let j = 0; j < 7; j++)
      o.ball([-1.84 + j * 0.615, 1.94, 0.1], 0.117, paint(j % 2 ? gold : '#ff6f4d', { seg: 7, rings: 4 }));
  } else if (key === 'flower') {
    for (let i = -2; i <= 2; i++) {
      o.lathe(
        [i * 0.81, 0.94, 0.4],
        [
          [0.151, 0],
          [0.206, 0.36],
          [0, 0.36],
        ],
        paint(i % 2 ? teal : gold, { seg: 9 }),
      );
      for (let j = 0; j < 6; j++) {
        const x = i * 0.81 + 0.2 * sin(j * 2.39),
          z = 0.4 + 0.16 * cos(j * 2.39),
          y = 1.44 + (j % 3) * 0.08;
        o.rod([i * 0.81, 1.27, 0.4], [x, y, z], 0.024, paint('#35694c', { seg: 4, open: 1 }));
        o.ball([x, y, z], 0.127, paint([red, gold, '#f780a8', pearl][(i + 2 + j) % 4], { seg: 6, rings: 4 }));
      }
    }
  } else {
    for (let i = -1; i <= 1; i++) {
      crate(o, i * 1.39, 0.4, 1.23, 0.18, 0.68, { s: 'wood', y: 0.94, c: '#cf8456' });
      for (let j = 0; j < 10; j++)
        o.ball(
          [1.39 * i - 0.49 + (j % 5) * 0.24, 1.13, 0.24 + Math.floor(j / 5) * 0.29],
          0.137,
          paint([red, gold, '#9bbe54'][i + 1], { seg: 6, rings: 4 }),
        );
    }
  }
}
function supports(o) {
  for (const d of [-1, 1])
    for (const s of [-1, 1]) {
      const x = W.x + 4.2 * s,
        z = W.z + 2.12 * d;
      o.box([x, 0.3, z], [1.2, 0.6, 1.04], paint(navy, { s: 'metal' }));
      o.hardBox([x - 0.18 * s, 1.18, z], [0.41, 1.25, 0.44], { s: 'metal' });
    }
  sign(o, 'ride', W.x, 3.14, W.z + 2.53, 4.46, { board: navy });
  for (const d of [-1, 1]) o.box([W.x + 2.21 * d, 1.68, W.z + 2.38], [0.143, 3.36, 0.14], paint(teal, { s: 'metal' }));
}
// Inlaid rose at the fork in the promenade. Its red needle faces the Sound.
function compass(o) {
  const paintAt = (p, c, y) => floorOn(o, p, c, y, { m: 'mark' });
  for (const [i, r] of [2.8, 2.65, 2.41, 2.26].entries())
    paintAt(disc(0, 0, r, 64), [navy, gold, navy, teal][i], 0.023 + 0.006 * i);
  const at = (a, r) => [r * sin(a), -r * cos(a)];
  for (let i = 0; i < 32; i++) {
    const a = (i * PI) / 16;
    paintAt(disc(...at(a, 2.526), 0.056, 5), navy, 0.052);
    if (i % 4) continue;
    const tip = at(a, i % 8 ? 1.53 : 2.18);
    paintAt([[0, 0], at(a - 0.44, 0.62), tip], i === 0 ? red : gold, 0.054);
    paintAt([[0, 0], tip, at(a + 0.44, 0.62)], pearl, 0.054);
  }
  paintAt(disc(0, 0, 0.36), navy, 0.061);
  paintAt(disc(0, 0, 0.25), gold, 0.066);
}
export function pier(out) {
  out.in(0, P.y, 0, 0, (o) => {
    boards(o, P.left, P.right, P.back, P.front);
    gangway(o);
    // Triangular knees carry the inside corners where the gangway meets the pier.
    for (const side of [-1, 1]) {
      const x = P.x + (side * P.width) / 2;
      o.box([x + side * 0.44, -0.17, P.front + 0.44], [0.88, 0.34, 0.88], paint(cedar, { s: 'deck' }));
      o.box([x + side * 0.4, 0.12, P.front + 0.42], [0.67, 1.28, 0.64], paint(teal, { s: 'wood' }));
      o.box([x + side * 0.4, 0.8, P.front + 0.42], [0.74, 0.085, 0.74], paint(gold));
    }
    rail(o, P.left + 0.1, P.back + 0.1, P.right - 0.1, P.back + 0.1);
    rail(o, P.left + 0.1, P.front - 0.1, P.x - P.width / 2 + 0.1, P.front - 0.1);
    rail(o, P.x + P.width / 2 - 0.1, P.front - 0.1, P.right - 0.1, P.front - 0.1);
    for (const x of [P.left + 0.1, P.right - 0.1]) rail(o, x, P.front - 0.1, x, P.back + 0.1);
    for (const [key, x, color] of [
      ['fish', -3.6, teal],
      ['flower', 1.8, '#d73a69'],
      ['fruit', 15.5, '#4e865d'],
    ])
      o.in(x, 0, -50.5, 0, (q) => market(q, key, color));
    sign(o, 'market', -1, 4.28, -51.4, 7.2, { board: navy });
    for (const x of [-3.77, 1.77]) o.box([x, 3.45, -51.51], [0.12, 1.3, 0.12], paint(navy));
    sign(o, 'reel', FISH.x + 1.46, 1.36, -54.8, 1.75, { board: teal });
    for (const x of [-27, -8.8, 2.4, 17, 27]) {
      bench(o, x, -41.38, PI, { c: teal, c2: navy });
      pot(o, x - 1.32, -41.4);
    }
    for (const x of [-27.5, -7.7, 4.6, 18.6]) lights(o, x, -42.07, x, -48.16);
    for (const z of [-43.1, -46.1])
      for (const [x, X] of [
        [-27.5, -7.7],
        [-7.7, 4.6],
        [4.6, 18.6],
      ])
        floorOn(o, rect(x, z - 0.04, X, z + 0.04), gold, 0.016, { m: 'mark' });
    for (const [x, z] of [
      [-5.3, -48.7],
      [2.62, -48.4],
      [16.68, -48.45],
      [-28.7, -52.3],
    ]) {
      crate(o, x, z, 0.9, 0.66, 0.73);
      crate(o, x + 0.83, z - 0.12, 0.69, 0.5, 0.58);
    }
    o.in(P.x, 0, -44.68, 0, compass);
    // Bright enamel bands lead into the same pattern as the compass.
    for (const side of [-1, 1]) {
      const x = P.x + side * 1.82;
      floorOn(o, rect(x - 0.08, P.front, x + 0.08, P.land), teal, 0.018, { m: 'mark' });
      for (let i = 0; i < 12; i++)
        floorOn(o, disc(x, P.front + 0.47 + i * 1.178, 0.052, 4), gold, 0.026, { m: 'mark' });
    }
    for (const x of [-25.22, -18.41, -0.5, 23.8]) {
      const z = -41.4;
      const r = 0.31;
      // A mooring post capped with a life ring.
      o.lathe(
        [x, 0, z],
        [
          [r, 0],
          [r, 0.19],
          [r * 0.76, 0.28],
          [r * 0.76, 0.81],
          [r, 0.89],
          [r, 1.01],
          [0, 1.01],
        ],
        paint(navy, { seg: 12 }),
      );
      o.hard({ t: 'cyl', c: o.P(x, 0.5, z), r, h: 0.5 }, { s: 'metal' });
      const edge = (i) => [x + 0.335 * cos((i * PI) / 8), 0.83, z + 0.335 * sin((i * PI) / 8)];
      for (let i = 0; i < 16; i++) o.rod(edge(i), edge(i + 1), 0.095, paint(i % 4 ? red : pearl, { seg: 6, open: 1 }));
    }
    supports(o);
    lighthouse(o);
  });
}
