// The gangway leaves the shore between the driftwood and the otter's kelp.
// All the boardwalk furniture is measured up from the top of the planks.
import { PIER as P, WHEEL as W, WALK as V, STAIRS, FISH, GANG, INLETS, CITY_Z } from './pier-plan.js';
import { floorOn, rect, disc, cloth, cable, inside, shelf, goods, tone } from '../kit/draw.js';
import { awning } from '../kit/build.js';
import { bench, crate, bulbs } from '../kit/things.js';
import { board, column, footing, mast, motif, ribWall, whaleWall } from './pier-art.js';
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
    o.box([(x + X) / 2, y, (z + Z) / 2], [w + 0.151, 0.08, d + 0.151], paint(y === 0.98 ? pearl : teal));
  o.hardBox([(x + X) / 2, 0.5, (z + Z) / 2], [w + 0.15, 1.06, d + 0.15], { s: 'wood' });
}
function lights(o, x, z, X, Z) {
  for (const [u, v] of [
    [x, z],
    [X, Z],
  ]) {
    mast(o, u, v);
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
    o.box([x, 1.81, -30.2], [0.14, 3.62, 0.14], paint(teal, { s: 'wood' }));
    bulbs(o, [x, 3.16, -24.8], [x, 3.55, -30.2], 0.68, 11, [pearl, gold]);
  }
  o.box([P.x, 3, -24.8], [4.68, 0.93, 0.18], paint(navy));
  sign(o, 'pier', P.x, 3, -24.69, 4.18);
  lights(o, west + 0.13, -27.8, east - 0.13, -27.8);
}
// Overlook Walk joins the raised market terrace and the waterfront.
// The central opening keeps a through route from the beach to Elliott Bay.
function overlook(o) {
  const { x, y, z, left, right, scope } = V,
    width = right - left;
  o.box([(left + right) / 2, y - 0.24, z + 5], [width, 0.48, 10], paint('#e3d9bf', { s: 'stone' }));
  for (const [u, v] of [
    [7.8, -31.85],
    [7.8, -39.2],
    [13.5, -31.85],
    [13.5, -39.2],
    [18.8, -31],
    [18.8, -39.2],
  ]) {
    column(o, u, v, y - 0.24, u + v);
    o.hard({ t: 'cyl', c: o.P(u, (y - 0.24) / 2, v), r: 0.39, h: (y - 0.24) / 2 }, { s: 'stone' });
  }
  // The wood ribs and deep blue glazing of the Ocean Pavilion below its roof garden.
  o.box([0, (y - 0.24) / 2, -35], [12.4, y - 0.24, 9.6], paint('#226882'));
  o.hardBox([0.05, (y - 0.24) / 2, -35], [12.54, y - 0.24, 9.81], { s: 'stone' });
  for (let i = -23; i <= 23; i++) {
    const u = i * 0.26,
      h = 2.52 + sin(i * 0.19) * 0.78;
    for (const f of [-1, 1]) {
      o.box([u, y - 0.25 - h / 2, -35 + f * 4.88], [0.14, h, 0.18], paint(i % 3 ? '#c58655' : '#e0a777'));
    }
  }
  o.in(-6.2, 0, -35, -PI / 2, (q) => ribWall(q, 9.6, y - 0.24));
  for (let i = -9; i <= 9; i++) o.box([6.22, 2.94, -35 + i * 0.506], [0.17, 5.87, 0.091], paint('#d19765'));
  o.in(0, 0, -40.05, PI, (q) => sign(q, 'ocean', 0, 3.55, -0.09, 6.6, { board: navy }));
  sign(o, 'walk', 10.8, y - 0.37, -29.998, 6.8, { board: teal });
  o.in(x, 0, z - 0.07, PI, (q) => sign(q, 'walk', 0, y - 0.34, 0, 5.52, { board: teal }));
  // from behind, the steps are a picture: the evening sun goes down into the bay
  for (const [i, [u, v, h]] of STAIRS.entries()) {
    const t = h - P.y,
      dusk = ['#2a6a80', '#2f8a8c', '#7cc7cf', '#ffe0a3', '#ffcb7d', '#ffb068', '#f98d5c', '#e87468', '#c9647c'][Math.min(8, (i * 0.55) | 0)];
    o.box([u, t - 0.146, v], [3.6, 0.292, 0.42], paint(dusk, { s: 'stone', cap: '#d9caa8' }));
    o.poly([[u + 1.8, t - 0.292, v - 0.214], [u - 1.8, t - 0.292, v - 0.214], [u - 1.8, t, v - 0.214], [u + 1.8, t, v - 0.214]], paint('#d9caa8')); // prettier-ignore
    const g = 1.2 * Math.sqrt(Math.max(0, 1 - ((i - 5.6) / 4.6) ** 2));
    if (i > 5 && g > 0.05) o.poly([[u - g, t - 0.292, v + 0.216], [u + g, t - 0.292, v + 0.216], [u + g, t - 0.04, v + 0.216], [u - g, t - 0.04, v + 0.216]], { m: 'glow', c: '#ffeaa8', s: null }); // prettier-ignore
    o.box([u, t + 0.003, v - 0.162], [3.56, 0.008, 0.054], paint('#b28456'));
  }
  for (const side of [-1, 1]) {
    const a = x + side * 1.74;
    for (let i = 0; i < STAIRS.length; i += 3) {
      const [, v, h] = STAIRS[i];
      o.rod([a, h - P.y - 0.25, v], [a, h - P.y + 0.97, v], 0.04, paint(navy));
    }
    o.rod([a, 1.13, z - 10.5], [a, y + 1.13, z], 0.063, paint(cedar));
    const b = x + side * 1.81;
    o.poly([[b, 0, z - 10.5], [b, 0.3, z - 10.5], [b, y + 0.02, z - 0.04], [b, y - 0.5, z - 0.04]], paint('#b9795a', { two: 1 })); // prettier-ignore
  }
  // The market faces the bay. Its vendors are above the aquarium, inland of the piers.
  o.in(0, y, 0, 0, (q) => {
    rail(q, left + 0.1, z + 0.1, x - 1.75, z + 0.1);
    rail(q, x + 1.75, z + 0.1, right - 0.1, z + 0.1);
    for (const a of [left + 0.1, right - 0.1]) rail(q, a, z + 0.1, a, -30.1);
    rail(q, left + 0.1, -30.1, right - 0.1, -30.1);
    for (const [key, u, c] of [
      ['fish', 2, teal],
      ['flower', 7.44, '#d73a69'],
      ['fruit', 12.88, '#428469'],
    ])
      q.in(u, 0, -32.36, PI, (k) => market(k, key, c));
    q.in(7.44, 0, -31.8, PI, (k) => sign(k, 'market', 0, 4.57, 0, 9.8, { board: navy }));
    for (const u of [3.88, 11]) q.box([u, 3.55, -31.738], [0.12, 1.34, 0.12], paint(navy));
    for (const u of [-3]) bench(q, u, -34.2, PI, { c: cedar, c2: navy });
    for (const u of [-4.72]) {
      q.box([u, 0.23, -39.31], [2.98, 0.46, 0.72], paint('#a76d52', { s: 'wood' }));
      for (let j = -4; j <= 4; j++)
        q.leaves([u + j * 0.31, 0.5, -39.31], 0.29 + 0.06 * sin(j * u), { c: j % 3 ? '#557a4e' : '#7f9f56', top: '#93b362', bloom: [red, gold, pearl][(j + 4) % 3], dabs: 5, s: null, seed: j + u }); // prettier-ignore
    }
    q.rod([scope, 0, -39.22], [scope, 1.36, -39.22], 0.105, paint(navy));
    for (const k of [-1, 1]) {
      q.rod([scope + k * 0.126, 1.35, -38.96], [scope + k * 0.126, 1.32, -39.49], 0.103, paint(teal, { r2: 0.16 }));
      q.rod([scope + k * 0.126, 1.35, -38.92], [scope + k * 0.126, 1.35, -39.01], 0.091, paint(navy));
    }
    sign(q, 'scope', scope, 0.73, -39.118, 1.43, { board: teal });
  });
}
// Pier 59 is a timber freight shed with a steep gable and a long ridge.
function aquarium(o) {
  o.box([-0.8, 1.72, -51.58], [10.64, 3.44, 6.24], paint('#965049'));
  o.hardBox([-0.8, 1.72, -51.47], [10.64, 3.44, 6.5], { s: 'wood' });
  for (let j = -12; j <= 12; j++) o.box([-0.8 + j * 0.421, 1.72, -48.4], [0.057, 3.44, 0.06], paint('#c88061'));
  o.in(-6.12, 0, -51.58, -PI / 2, (q) => whaleWall(q, 6.24, 3.44));
  o.in(4.52, 0, -51.58, PI / 2, (q) => whaleWall(q, 6.24, 3.44));
  o.in(-0.8, 0, -54.7, PI, (q) => whaleWall(q, 10.64, 3.44, 0));
  for (const x of [-3.52, 1.92]) {
    o.poly(
      [
        [x - 2.72, 3.4, -48.32],
        [x + 2.72, 3.4, -48.32],
        [x, 5.05, -48.32],
      ],
      paint('#af594c'),
    );
    for (const d of [-1, 1]) {
      o.poly(
        [
          [x, 5.08, -47.94],
          [x + d * 2.78, 3.45, -47.94],
          [x + d * 2.78, 3.45, -54.96],
          [x, 5.08, -54.96],
        ],
        paint('#436574', { two: 1 }),
      );
      o.hardBox([x + d * 1.39, 4.19, -51.45], [7.02, 0.13, Math.hypot(2.78, 1.63)], {
        s: 'metal',
        yaw: (d * PI) / 2,
        pitch: Math.atan2(1.63, 2.78),
      });
      for (const v of [-47.94, -54.96]) o.rod([x, 5.08, v], [x + d * 2.78, 3.45, v], 0.107, paint(pearl));
    }
    o.box([x, 1.25, -48.34], [4.16, 2.5, 0.15], paint('#133e5a'));
    o.poly([[x + 2.72, 3.4, -54.71], [x - 2.72, 3.4, -54.71], [x, 5.05, -54.71]], paint('#af594c')); // prettier-ignore
  }
  sign(o, 'aquarium', -0.8, 3.26, -47.98, 8.8, { board: navy });
  sign(o, 'wharf', -3.52, 4.19, -48.23, 1.88, { board: navy });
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
  // open to the front: whoever sells stands in there under the lamps
  o.box([0, 1.38, -1.66], [4.72, 2.76, 0.12], paint(color, { s: 'wood' }));
  for (const x of [-2.3, 2.3]) o.box([x, 1.38, -0.83], [0.12, 2.76, 1.66], paint(color, { s: 'wood' }));
  // its ends: a panel with what is sold here, as large as it gets
  for (const s of [-1, 1]) o.in(s * 2.362, 1.42, -0.83, (s * PI) / 2, (q) => board(q, key));
  inside(o, -2.24, 2.24, 2.76, 1.58, '#f0b272', { floor: '#8a5a44' });
  for (const [y, what] of [[1.32, { fish: 'jtjb', flower: 'vjvb', fruit: 'jjbj' }], [1.86, { fish: 'bbtj', flower: 'jvvj', fruit: 'jbjt' }]]) // prettier-ignore
    shelf(o, -2, 2, y, -1.5, 0.26), goods(o, -1.9, 1.9, y, -1.36, what[key], { k: 1.25, seed: y * 9 + key.length });
  o.box([0, 0.44, 0.36], [4.65, 0.88, 0.74], paint(cedar, { s: 'wood' }));
  for (let i = -5; i <= 5; i++) if (i % 4) o.box([i * 0.42, 0.44, 0.735], [0.045, 0.82, 0.02], paint('#8a4f3f'));
  o.span([-1.62, 0.08, 0.73], [1.62, 0.8, 0.752], paint(pearl)), o.span([-1.56, 0.13, 0.75], [1.56, 0.75, 0.758], paint(tone(color, -0.12)));
  motif(o, key, 0, 0.43, 0.763);
  o.box([0, 0.89, 0.37], [4.8, 0.1, 0.88], paint(pearl, { s: 'wood' }));
  for (const x of [-2.2, 2.2]) o.box([x, 1.4, 0.11], [0.12, 2.8, 0.12], paint(pearl, { s: 'wood' }));
  awning(o, -2.56, 2.56, 2.82, 0.34, 1.4, [color, pearl], { w: 0.5 });
  o.box([0, 2.85, -0.73], [5.19, 0.17, 2.17], paint(navy));
  sign(o, key, 0, 3.18, -0.29, 3.4, { board: navy });
  if (key === 'fish') {
    for (let j = 0; j < 3; j++) o.in(-1.38 + j * 1.32, 1.115, 0.38, 0.09 * (j - 1), (q) => salmon(q));
    for (let j = 0; j < 7; j++)
      o.ball([-1.84 + j * 0.615, 1.94, 0.1], 0.117, paint(j % 2 ? gold : '#ff6f4d', { seg: 7, rings: 4 })), o.rod([-1.84 + j * 0.615, 2.05, 0.1], [-1.84 + j * 0.615, 2.78, 0.1], 0.008, paint(navy, { m: 'thin', seg: 3, open: 1 })); // prettier-ignore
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
      footing(o, x, z);
      // the leg leans in to the hub (sky-wheel.js): solid as far up as anybody gets
      const a = [W.x + 4.2 * s, 0.43, W.z + 2.12 * d], b = [W.x + 2.52 * s, 4.81, W.z + 1.85 * d]; // prettier-ignore
      o.hard({ t: 'rod', a: o.P(...a), b: o.P(...b), r: 0.24, c: o.P(W.x + 3.36 * s, 2.62, W.z + 1.985 * d), h: [1.1, 2.45, 0.4] }, { s: 'metal' });
    }
  sign(o, 'ride', W.x, 3.14, W.z + 2.452, 4.46, { board: navy });
  for (const d of [-1, 1]) o.box([W.x + 2.21 * d, 1.68, W.z + 2.38], [0.143, 3.36, 0.14], paint(teal, { s: 'metal' }));
}
// Inlaid rose at the fork in the promenade. Its red needle faces north.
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
    paintAt([[0, 0], at(a - 0.44, 0.62), tip], i === 8 ? red : gold, 0.055 + (i % 8 ? 0 : 0.008));
    paintAt([[0, 0], tip, at(a + 0.44, 0.62)], pearl, 0.059 + (i % 8 ? 0 : 0.008));
  }
  paintAt(disc(0, 0, 0.36), navy, 0.071);
  paintAt(disc(0, 0, 0.25), gold, 0.076);
}
// Pier 58's jellyfish play space. Climb the stepped rope net up to
// the basket, then look back through the ribs toward Elliott Bay.
function jellyfish(o) {
  const rope = '#288496',
    coral = '#e24c51';
  floorOn(o, disc(0, 0, 4.18, 36), '#248299', 0.016, { m: 'mark' });
  floorOn(o, disc(0, 0, 3.7, 36), '#61b6c2', 0.024, { m: 'mark' });
  o.lathe(
    [0, 2.57, 0],
    [
      [1.32, -0.23],
      [1.44, -0.13],
      [1.44, 0],
      [0, 0],
    ],
    paint(coral, { seg: 18 }),
  );
  o.hard({ t: 'cyl', c: o.P(0, 2.46, 0), r: 1.4, h: 0.11 }, { s: 'metal' });
  for (let i = 0; i < 18; i++) {
    const a = (i * PI) / 9,
      at = (t, r, y) => [sin(t) * r, y, cos(t) * r];
    const p = (r, y) => at(a, r, y);
    o.hose(
      [p(0.12, 5.28), p(1.1, 5.1), p(1.7, 4.65), p(1.95, 3.92)],
      [0.052, 0.052, 0.052, 0.052],
      paint(coral, { seg: 5 }),
    );
    if (i % 3 === 0)
      o.hose([p(2.88, 0), p(2, 1.2), p(1.46, 2.54), p(1.95, 3.92)], [0.07, 0.07, 0.07, 0.07], paint(navy, { seg: 6 }));
    for (const [r, y] of [
      [1.1, 5.1],
      [1.7, 4.65],
      [1.95, 3.92],
      [1.83, 3.64],
      [1.69, 3.25],
    ]) {
      o.rod(p(r, y), at(a + PI / 9, r, y), 0.032, paint(y > 3.9 ? coral : rope, { seg: 4, open: 1 }));
    }
    if (i % 3 !== 0) o.rod(p(1.44, 2.54), p(1.95, 3.92), 0.031, paint(rope, { seg: 4, open: 1 }));
  }
  for (let i = 0; i < 8; i++) {
    const y = (i + 1) * 0.295,
      z = -4.6 + i * 0.403;
    o.box([0, y - 0.063, z], [1.4, 0.126, 0.405], paint(i % 2 ? teal : rope, { s: 'wood' }));
    for (const u of [-0.68, 0.68]) o.rod([u, y, z], [u, y + 0.56, z], 0.025, paint(navy, { seg: 4, open: 1 }));
  }
  for (const u of [-0.68, 0.68]) o.rod([u, 0.8, -4.6], [u, 3, -1.64], 0.05, paint(coral));
}
export function pier(out) {
  out.in(0, P.y, 0, 0, (o) => {
    gangway(o);
    o.box([P.x, 0.75, P.front + 0.05], [3.98, 0.72, 0.15], paint(teal, { s: 'wood' }));
    sign(o, 'toSeattle', P.x, 0.75, P.front + 0.127, 3.64, { board: navy });
    for (const side of [-1, 1]) {
      const x = P.x + side * 1.82;
      floorOn(o, rect(x - 0.08, P.front, x + 0.08, P.land), teal, 0.018, { m: 'mark' });
      for (let i = 0; i < 4; i++) floorOn(o, disc(x, P.front + 0.47 + i * 1.178, 0.052, 4), gold, 0.026, { m: 'mark' });
    }
  });
  out.in(0, P.y, CITY_Z, PI, (o) => {
    // Separate the long piers with inlets of Elliott Bay.
    const face = INLETS[0][2];
    boards(o, P.left, P.right, face, P.front);
    let first = P.left;
    for (const [a, b, z] of INLETS) {
      boards(o, first, a, P.back, face);
      if (first === P.left) {
        rail(o, first + 0.1, P.back + 0.1, -29, P.back + 0.1);
        rail(o, -25, P.back + 0.1, a - 0.1, P.back + 0.1);
        for (const u of [-28.72, -25.28]) {
          o.box([u, 1.6, P.back + 0.1], [0.13, 3.2, 0.13], paint(teal, { s: 'metal' }));
        }
        sign(o, 'colman', -27, 3, P.back + 0.167, 5.3, { board: navy });
        o.in(-27, 0, P.back + 0.033, PI, (q) => sign(q, 'city', 0, 3, 0, 5.3, { board: navy }));
        o.box([-27, 0.75, P.back + 0.12], [3.66, 0.67, 0.15], paint(teal, { s: 'wood' }));
        sign(o, 'toIsland', -27, 0.75, P.back + 0.2, 3.6, { board: navy });
      } else rail(o, first + 0.1, P.back + 0.1, a - 0.1, P.back + 0.1);
      rail(o, a - 0.1, z + 0.1, b + 0.1, z + 0.1);
      for (const x of [a - 0.1, b + 0.1]) rail(o, x, P.back + 0.1, x, z + 0.1);
      first = b;
    }
    boards(o, first, P.right, P.back, face);
    rail(o, first + 0.1, P.back + 0.1, P.right - 0.1, P.back + 0.1);
    rail(o, P.left + 0.1, P.front - 0.1, P.right - 0.1, P.front - 0.1);
    for (const x of [P.left + 0.1, P.right - 0.1]) rail(o, x, P.front - 0.1, x, P.back + 0.1);
    aquarium(o);
    sign(o, 'reel', FISH.x + 1.9, 1.42, -54.8, 3.18, { board: teal });
    sign(o, 'north', 28, 2.48, -47.828, 3.34, { board: teal });
    o.in(28, 0, -47.992, PI, (q) => sign(q, 'north', 0, 2.48, 0, 3.34, { board: teal }));
    for (const u of [26.48, 29.52]) o.box([u, 1.25, -47.91], [0.13, 2.56, 0.16], paint(navy, { s: 'metal' }));
    o.in(V.x, 0, -50.417, PI, (q) => sign(q, 'toMarket', 0, 2.5, 0, 4, { board: navy }));
    sign(o, 'scope', V.x, 2.5, -50.303, 3.3, { board: teal });
    for (const u of [V.x - 1.8, V.x + 1.8]) o.box([u, 1.26, -50.36], [0.13, 2.52, 0.11], paint(teal, { s: 'metal' }));
    for (const x of [-24.6, -8.8, 2.4, 27]) {
      bench(o, x, -41.38, PI, { c: teal, c2: navy });
      o.box([x, 0.401, -41.11], [1.6, 0.055, 0.19], paint(teal));
    }
    for (const x of [-27.5, -7.7, 5.48, 21.7]) lights(o, x, -42.07, x, -48.16);
    for (const z of [-43.1, -46.1])
      for (const [x, X] of [
        [-27.5, -7.7],
        [-7.7, 4.6],
        [4.6, 18.6],
      ])
        floorOn(o, rect(x, z - 0.04, X, z + 0.04), gold, 0.016, { m: 'mark' });
    o.in(P.x, 0, -44.68, 0, compass);
    for (const x of [-18.41, 23.8]) {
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
    o.in(-12.88, 0, -35.55, 0, jellyfish);
    o.in(-12.88, 0, -35.55, PI, (q) => sign(q, 'play', 0, 2.56, 1.55, 2.42, { board: teal }));
    supports(o);
    overlook(o);
  });
}
