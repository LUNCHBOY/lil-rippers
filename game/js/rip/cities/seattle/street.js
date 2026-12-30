// Alaskan Way behind the promenade: a street with tracks, a pavement with trees, and a row of brick fronts that look over the bay.
// In the space of the waterfront model (pier-plan.js): +x north, +z inland, y 0 is the deck. Nobody walks here, one looks at it from the rail.
import { shell, windowIn, glass, bands, awning, railing, doorIn } from '../kit/build.js';
import { beam, dice, flat, floorOn, inside, goods, shelf, rect, disc, cable, tone } from '../kit/draw.js';
import { bush, lampPost, bench, treeAt } from '../kit/things.js';
import { PIER, downtown } from './pier-plan.js';
import { sign } from './signs.js';
const { PI, floor, max } = Math;
export const FRONT = -19.4,
  TRACK = -25.2;
const cream = '#fff1d6',
  navy = '#263954',
  teal = '#1f716d',
  gold = '#ffb936',
  paint = (c, o) => ({ m: 'wall', s: null, c, seg: 8, ...o });
/** x of the middle, width, floors above the shop, colour, trim, what it is like */
const ROW = [
  [-46.6, 8.6, 2, '#b56a4e', '#f0dcb8', { win: 'arch', cols: ['#3f7fa8', cream], tank: 1 }],
  [-38, 8, 3, '#d9a878', '#8f4f3e', { win: 'flat', cols: ['#d13f3c', cream], sign: 'curios' }],
  [-29.4, 8.8, 4, '#a14f3f', '#f3ddb4', { win: 'arch', cols: [teal, cream], escape: 1, tank: 1 }],
  [-20.8, 8, 3, '#e6c79a', '#3f6f78', { win: 'bay', cols: ['#3f6f78', cream], sign: 'chowder' }],
  [-12.2, 8.8, 5, '#8f4a46', '#f0cf9c', { win: 'arch', cols: ['#d98a2f', cream], escape: 1 }],
  [-3.6, 8, 2, '#5f8a86', '#fff1d6', { win: 'flat', cols: ['#d13f3c', gold], sign: 'press' }],
  [5, 8.8, 4, '#c27a55', '#fbe6c2', { win: 'arch', cols: ['#4f7a4a', cream], tank: 1 }],
  [13.4, 7.6, 3, '#d8b48a', '#7a3f48', { win: 'bay', cols: ['#7a3f48', cream], sign: 'books' }],
  [22, 9.2, 5, '#a3553f', '#f3ddb4', { win: 'arch', cols: ['#28607f', cream], escape: 1, tank: 1 }],
  [30.8, 8, 3, '#caa07a', '#2f5f63', { win: 'flat', cols: [gold, cream], sign: 'loaf' }],
  [39.4, 8.8, 4, '#86464a', '#f0cf9c', { win: 'arch', cols: [teal, cream] }],
  [48, 8, 2, '#d99a6c', '#3f4f78', { win: 'bay', cols: ['#3f7fa8', cream], tank: 1 }],
];
function roofTank(o, x, z) {
  for (const [a, b] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) o.rod([x + a, 0, z + b], [x + a * 0.85, 1.7, z + b * 0.85], 0.07, paint('#4a3f50')); // prettier-ignore
  o.lathe([x, 1.6, z], [[1.15, 0], [1.15, 1.7], [1.24, 1.72, '#5f5468'], [0.1, 2.5, '#6f6378'], [0, 2.62]], paint('#a0663f', { seg: 14 }));
  for (const y of [1.95, 2.45, 2.95]) o.lathe([x, y, z], [[1.17, 0], [1.17, 0.06]], paint('#5f4a50', { seg: 14 }));
}
/** one house. Its front looks to +z */
function house(o, [, w, n, c, trim, k], seed) {
  const r = dice(seed + 2),
    H = 3.9 + n * 3.15 + 0.5,
    m = max(2, floor(w / 1.95)),
    holes = [],
    rise = k.win === 'arch' ? 0.42 : 0;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < m; i++) {
      const x = ((i + 0.5) / m - 0.5) * (w - 0.7),
        y = 4.75 + j * 3.15;
      holes.push([x - 0.58, y, x + 0.58, y + 1.95, rise]);
    }
  const W = w / 2 - 0.45;
  shell(o, w, H, 7, { c, side: tone(c, -0.12), top: '#6f5f6a', holes, rooms: [[-W, W, 3.05, 2.2]], parapet: 0.7, cap: trim, depth: 0.2, inner: tone(c, -0.25) }); // prettier-ignore
  // the shop: lamplight, shelves, a door in the middle, a low wall under the panes
  inside(o, -W, W, 3.05, 2.2, ['#e8a45c', '#d98f6a', '#e6b872', '#c9886a'][seed % 4], { floor: '#8a5a44' });
  for (const y of [0.8, 1.45, 2.1]) shelf(o, -W + 0.1, W - 0.1, y, -2.15, 0.26), goods(o, -W + 0.2, W - 0.2, y, -1.98, ['btjo', 'vjsb', 'kksb', 'tbbv'][(seed + floor(y)) % 4], { k: 1.3, seed: seed * 5 + y }); // prettier-ignore
  for (const s of [-1, 1]) {
    const a = s < 0 ? -W : 0.62,
      b = s < 0 ? -0.62 : W;
    beam(o, [a, 0, -0.16], [b, 0.55, 0.05], trim);
    beam(o, [a, 0.55, -0.18], [b, 0.62, 0.1], tone(trim, -0.2));
    for (let i = 0; i <= 2; i++) beam(o, [a + ((b - a) * i) / 2 - 0.045, 0.62, -0.1], [a + ((b - a) * i) / 2 + 0.045, 3.05, 0.02], k.cols[0]);
    beam(o, [a, 2.42, -0.09], [b, 2.5, 0.01], k.cols[0]);
  }
  doorIn(o, [-0.58, 0, 0.58, 2.42], { n: 1, c: k.cols[0], glazed: 0.68, glow: '#ffd694', depth: 0.1 });
  for (const s of [-1, 1]) beam(o, [s * (w / 2 - 0.2) - 0.2, 0, 0], [s * (w / 2 - 0.2) + 0.2, 3.5, 0.13], trim);
  bands(o, 0.06 - w / 2, w / 2 - 0.06, [[3.12, 0.62, 0.12, k.sign ? navy : tone(k.cols[0], -0.1)], [3.74, 0.13, 0.26, trim], [4.62 + 3.15 * n - 0.42, 0.16, 0.12, trim]]); // prettier-ignore
  if (k.sign) sign(o, k.sign, 0, 3.43, 0.15, Math.min(w - 1.4, 5.2));
  awning(o, -W, W, 3.08, 0.5, 1.15, k.cols, { w: 0.42 });
  holes.forEach((h, i) => {
    const lit = r() < 0.2;
    if (k.win === 'bay' && i % m === (m >> 1)) return;
    windowIn(o, h, { apart: 3, stone: trim, t: 0.13, d: 0.07, key: rise ? 1 : 0, depth: 0.2, nx: 2, ny: 2, c: trim, dark: i % 3 ? '#3f5878' : '#4a6a86', sky: '#8fb9cf', glow: lit ? '#ffcf78' : null, curtain: r() < 0.4 ? ['#f0d9c0', '#c98a6a', '#8fb0a8'][i % 3] : null }); // prettier-ignore
    // a box of flowers here and there
    if (r() < 0.22) {
      beam(o, [h[0], h[1] - 0.24, 0.06], [h[2], h[1] - 0.02, 0.32], '#8a4f3f');
      for (let j = 0; j < 4; j++) bush(o, h[0] + 0.15 + j * 0.28, h[1] + 0.05, 0.2, 0.17, { c: '#5f8f4a', bloom: ['#f2552c', '#ffd56b', '#e8447a'][(i + j) % 3], n: 5 }); // prettier-ignore
    }
  });
  if (k.win === 'bay') {
    // the middle windows step out of the front, one over the other
    const x = (((m >> 1) + 0.5) / m - 0.5) * (w - 0.7),
      y0 = 4.35,
      y1 = 4.35 + n * 3.15 - 0.45,
      P = [[x - 1.05, 0], [x - 0.62, 0.62], [x + 0.62, 0.62], [x + 1.05, 0]]; // prettier-ignore
    for (let i = 0; i < 3; i++) {
      const [a, b] = [P[i], P[i + 1]],
        L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      o.in((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, Math.atan2(-(b[1] - a[1]), b[0] - a[0]), (q) => {
        beam(q, [-L / 2, y0, -0.05], [L / 2, y1, 0], trim);
        for (let j = 0; j < n; j++) {
          const y = 4.8 + j * 3.15;
          glass(q, [-L / 2 + 0.1, y, L / 2 - 0.1, y + 1.85], 0.012, { apart: 3, nx: i === 1 ? 2 : 1, ny: 2, c: k.cols[0], dark: '#3f5878', sky: '#8fb9cf', glow: j === n - 1 ? '#ffcf78' : null }); // prettier-ignore
          beam(q, [-L / 2, y - 0.3, 0], [L / 2, y - 0.12, 0.05], k.cols[0]);
        }
      });
    }
    for (const [y, d] of [[y0 - 0.3, 0], [y1, 0.12]]) o.poly(P.map(([a, b]) => [a * 1 + Math.sign(a - x) * d, y + 0.3 * (d ? 1 : 1), b + d]).reverse(), paint(k.cols[0], { two: 1 })); // prettier-ignore
    o.poly([[P[0][0], y0 - 0.5, 0], [P[1][0], y0, P[1][1]], [P[2][0], y0, P[2][1]], [P[3][0], y0 - 0.5, 0]].reverse(), paint(tone(trim, -0.15), { two: 1 })); // prettier-ignore
  }
  // the cornice on its brackets
  bands(o, -w / 2, w / 2, [[H - 0.36, 0.2, 0.2, trim], [H - 0.16, 0.22, 0.46, tone(trim, 0.15)], [H + 0.06, 0.16, 0.56, trim]]); // prettier-ignore
  for (let i = 0; i <= m * 2; i++) beam(o, [-w / 2 + 0.14 + (i * (w - 0.28)) / (m * 2) - 0.07, H - 0.62, 0], [-w / 2 + 0.14 + (i * (w - 0.28)) / (m * 2) + 0.07, H - 0.16, 0.34], trim); // prettier-ignore
  if (k.escape) {
    const x = w / 2 - 2.35;
    for (let j = 0; j < n; j++) {
      const y = 4.62 + j * 3.15;
      o.span([x - 1.35, y - 0.07, 0.02], [x + 1.35, y, 1], paint(navy));
      railing(o, x - 1.35, x + 1.35, y, 0.98, { c: navy, solid: 0, pitch: 0.3, h: 0.9 });
      if (j < n - 1) {
        const d = j % 2 ? -1 : 1;
        for (const z of [0.42, 0.78]) o.rod([x - d * 1.1, y, z], [x + d * 1.1, y + 3.15, z], 0.035, paint(navy, { seg: 5 }));
        for (let i = 1; i < 11; i++) o.rod([x - d * 1.1 + (d * 2.2 * i) / 11, y + (3.15 * i) / 11, 0.42], [x - d * 1.1 + (d * 2.2 * i) / 11, y + (3.15 * i) / 11, 0.78], 0.022, paint(navy, { seg: 4 })); // prettier-ignore
      }
    }
  }
  o.in(0, H, 0, 0, (q) => {
    if (k.tank) roofTank(q, -w * 0.22, -3.4);
    q.box([w * 0.26, 0.75, -3], [1.5, 1.5, 1.7], paint(tone(c, -0.1)));
    q.box([w * 0.26, 1.54, -3], [1.75, 0.12, 1.95], paint(trim));
    for (let i = 0; i < 3; i++) q.rod([w * 0.26 - 0.4 + i * 0.4, 1.5, -3], [w * 0.26 - 0.4 + i * 0.4, 2.05, -3], 0.13, paint('#c96a4a'));
  });
}
export function street(out) {
  out.in(0, PIER.y, -160, PI, (o) => {
    // sea wall, pavement, road, tracks, pavement
    const x0 = -64,
      x1 = 64;
    o.span([x0, -5, -30.02], [x1, -0.4, -8], paint('#9b8f8c'));
    for (let x = x0 + 2; x < x1; x += 4) beam(o, [x - 0.2, -5, -30.2], [x + 0.2, -0.36, -30.02], '#8a7d7c');
    o.span([x0, -0.4, -30.02], [x1, 0.02, -8], paint('#c9b7a4', { m: 'ground' }));
    for (const [a, b, c] of [[-28.1, -22.4, '#6d6675'], [-28.32, -28.1, '#e6d8c2'], [-22.4, -22.18, '#e6d8c2']]) floorOn(o, rect(x0, a, x1, b), c, 0.035); // prettier-ignore
    for (let x = x0; x < x1; x += 1.6) for (const [a, b] of [[-30, -28.32], [-22.18, FRONT]]) floorOn(o, rect(x + 0.02, a, x + 1.58, b), floor(x / 1.6) % 2 ? '#d3c2ae' : '#c7b5a1', 0.035); // prettier-ignore
    for (const z of [TRACK - 0.62, TRACK + 0.62]) floorOn(o, rect(x0, z - 0.07, x1, z + 0.07), '#c3ccd6', 0.05);
    for (const z of [TRACK - 1.15, TRACK + 1.15]) floorOn(o, rect(x0, z - 0.03, x1, z + 0.03), gold, 0.05);
    for (const x of [-34, -6, 20]) for (let i = 0; i < 7; i++) floorOn(o, rect(x, -27.8 + i * 0.78, x + 2.6, -27.42 + i * 0.78), '#efe4d0', 0.055);
    // the wire the streetcar runs on
    for (let x = -54; x <= 54; x += 13.5) {
      lampPost(o, x, -21.6, { h: 5.6, c: navy, arms: 2, yaw: PI / 2 });
      o.rod([x, 5.3, -21.6], [x, 5.3, TRACK], 0.03, paint(navy, { seg: 4 }));
      if (x < 54) cable(o, [x, 5.25, TRACK], [x + 13.5, 5.25, TRACK], 0.12, { n: 4, r: 0.014 });
    }
    // the stop
    o.in(-9.6, 0, -29.1, 0, (q) => {
      for (const x of [-1.9, 1.9]) q.box([x, 1.25, -0.5], [0.1, 2.5, 0.1], paint(teal));
      q.box([0, 2.55, -0.1], [4.4, 0.12, 1.5], paint(teal));
      q.box([0, 1.3, -0.55], [3.8, 1.5, 0.04], { m: 'pane', c: '#dff4ff', s: null });
      bench(q, 0, -0.1, 0, { w: 2.4, c: gold, c2: navy });
      sign(q, 'tram', 0, 2.95, -0.1, 3);
    });
    ROW.forEach((h, i) => o.in(h[0], 0, FRONT, PI, (q) => house(q, h, i + 1)));
  });
}
/** along the pavement, a tree before every other house. Pieces of their own: crowns are painted */
export const streetTrees = [-50, -42.4, -33.8, -25, -16.4, 9, 17.6, 26.4, 35, 43.6].map((x, i) => {
  const [a, b] = downtown(x, -20.9);
  return treeAt('street-' + i, a, b, 3.6 + (i % 3) * 0.4, 5.4 + (i % 2) * 0.7, ['#5f9a4a', '#6fa552', '#e59a3f'][i % 3], ['#b6cf5e', '#c9d66a', '#ffd27a'][i % 3], { y: PIER.y, seed: 200 + i, cell: 'street', surf: 'wire' }); // prettier-ignore
});
/** the old waterfront streetcar, green and cream. It looks along +x */
function tram(o) {
  const L = 4.4,
    w = 1.12,
    side = (y0, y1, c, d = 0) => beam(o, [-L + d, y0, -w - 0.01 * d], [L - d, y1, w + 0.01 * d], c);
  for (const x of [-2.6, 2.6]) for (const z of [-0.62, 0.62]) for (const d of [-0.62, 0.62]) o.rod([x + d, 0.34, z - 0.06], [x + d, 0.34, z + 0.06], 0.33, paint(navy, { seg: 12 })); // prettier-ignore
  side(0.42, 0.62, navy), side(0.62, 1.5, '#2f7a52'), side(1.5, 1.6, gold);
  side(2.72, 3, cream), beam(o, [-L - 0.25, 3, -w - 0.12], [L + 0.25, 3.14, w + 0.12], '#b8473a');
  beam(o, [-L + 0.5, 3.14, -0.62], [L - 0.5, 3.46, 0.62], cream), beam(o, [-L + 0.3, 3.46, -0.78], [L - 0.3, 3.56, 0.78], '#b8473a');
  // seen through the windows: light, seats, a few heads
  beam(o, [-L + 0.12, 1.6, -0.5], [L - 0.12, 2.72, 0.5], '#ffd38a', { m: 'glow' });
  for (let i = 0; i <= 9; i++) {
    const x = -L + 0.1 + (i * (2 * L - 0.2)) / 9;
    for (const s of [-1, 1]) beam(o, [x - 0.07, 1.6, s * w - 0.05], [x + 0.07, 2.72, s * w + 0.05], '#2f7a52');
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const x = -3.4 + i * 1.32 + (s > 0 ? 0.3 : 0);
      if ((i * 3 + (s > 0 ? 1 : 0)) % 4 === 3) continue;
      o.ball([x, 2.12, s * 0.66], 0.17, paint(['#d9a07a', '#8f5a44', '#f0c8a0'][i % 3], { rings: 6 }));
      o.ball([x - 0.02, 2.2, s * 0.62], 0.18, paint(['#3b2a3a', '#a5502c', '#e8c264'][(i + 1) % 3], { rings: 6 }));
      o.lathe([x, 1.55, s * 0.66], [[0.26, 0], [0.24, 0.3], [0.08, 0.46]], paint(['#e8447a', '#3f7fc4', '#ffb936', '#2f9fa0'][i % 4]));
    }
    // both ends round off, with a lamp
    o.hose([[s * (L - 0.02), 0.9, 0], [s * (L + 0.5), 0.9, 0]], [1.05, 0.7], paint('#2f7a52', { seg: 14 }));
    for (const z of [-0.72, 0, 0.72]) o.poly([[s * (L + 0.02), 1.66, z - 0.3], [s * (L + 0.02), 1.66, z + 0.3], [s * (L + 0.02), 2.64, z + 0.3], [s * (L + 0.02), 2.64, z - 0.3]], paint('#7fb3cc', { two: 1 })); // prettier-ignore
    o.ball([s * (L + 0.5), 1.05, 0], 0.2, { m: 'glow', c: '#fff3c4', s: null, seg: 10, rings: 6 });
  }
  o.rod([0, 3.56, 0], [-1.5, 5.2, 0], 0.035, paint(navy));
  flat(o, disc(0, 1.06, 0.3, 16), w + 0.03, gold), flat(o, disc(0, 1.06, 0.22, 16), w + 0.034, '#2f7a52');
  o.in(0, 0, 0, PI, (q) => (flat(q, disc(0, 1.06, 0.3, 16), w + 0.03, gold), flat(q, disc(0, 1.06, 0.22, 16), w + 0.034, '#2f7a52')));
}
export function streetLife(L) {
  const [, z] = downtown(0, TRACK),
    g = L.put(tram, [-60, PIER.y + 0.05, z]);
  let x = -20,
    v = 0,
    wait = 0,
    dir = 1;
  // to and fro, with a halt behind the ocean pavilion
  const stop = -downtown(9.6, 0)[0];
  L.each((dt, t) => {
    const p = L.me();
    g.visible = !!p && p.z < -60;
    if (!g.visible) return;
    const to = dir > 0 ? x < stop : x > stop,
      left = Math.abs(stop - x),
      want = wait > 0 ? 0 : to && left < 9 ? Math.max(0.35, left * 0.62) : 5.6;
    v += (want - v) * (1 - Math.exp(-2.4 * dt));
    if (wait <= 0 && to && left < 0.16) (wait = 6), (v = 0), (x = stop + 0.17 * dir);
    if (wait > 0 && (wait -= dt) <= 0) L.play('bell', [x, PIER.y + 2, z], 30, 0.9);
    x += v * dt * dir;
    if (x * dir > 61) (dir = -dir), (v = 0), (wait = 3);
    g.position.x = x;
    g.position.y = PIER.y + 0.05 + 0.012 * Math.sin(t * 9) * Math.min(1, v);
  });
}
