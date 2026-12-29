// What one sees and never reaches: the church on its hill with the golden statue, the houses up to it, the town in the north and the east, the second
// fort, a forest of masts, the open sea with its islands. All of it is one draw (cell 'far'). Pure, runs in node.
import { egg } from './egg.js';
import { flat, rect, disc, arc, tone, mix, dice } from '../kit/draw.js';
import { farHouses } from '../kit/ground.js';
import { C } from './look.js';
import { SEA } from './plan.js';
const { PI, cos, sin, round, exp, hypot, max } = Math,
  AIR = '#a8c8e0',
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  K = [C.ochre, C.rose, C.butter, C.peach, C.cream, C.stone, C.brick, C.sky],
  air = (c, k) => mix(c, AIR, k);
export const CHURCH = { x: -46, z: 90, y: 33 };
/** how high the hill of the church is at a place */
const hill = (x, z) => {
  const u = (x - CHURCH.x) / 40,
    v = (z - CHURCH.z) / 34,
    r = hypot(u, v);
  return CHURCH.y * exp(-(max(0, r - 0.16) ** 2) * 2.4) * (1 + 0.05 * sin(x * 0.3) * sin(z * 0.4));
};
export function south(out) {
  // the hill itself: white rock and pines
  const n = 22,
    x = (i) => CHURCH.x - 66 + (i * 132) / n,
    z = (j) => 38 + (j * 74) / 14,
    p = (i, j) => [x(i), hill(x(i), z(j)) - 0.5, z(j)];
  for (let i = 0; i < n; i++)
    for (let j = 0; j < 14; j++) {
      const h = hill(x(i + 0.5), z(j + 0.5)),
        c = h > 20 ? ['#efe0c8', '#d9cdb4', '#a3b07e'][(i * 3 + j * 5) % 3] : h > 8 ? ['#b9b98a', '#98a874', '#d9cdb4'][(i + j * 2) % 3] : '#c9b8a0'; // prettier-ignore
      out.poly([p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j)], W(air(c, 0.2)));
    }
  // houses climb it, street over street, fewer near the top
  const r = dice(31),
    L = [];
  for (let i = 0; i < 150 && L.length < 74; i++) {
    const a = CHURCH.x + r.in(-52, 60), b = r.in(40, 86), h = hill(a, b); // prettier-ignore
    if (h > 22 || L.some((q) => hypot(q[0] - a, q[1] - b) < 6.2)) continue;
    L.push([a, b]);
    const c = K[(i * 5) % 8], k = 0.18 + (b - 40) * 0.004, w = r.in(5, 7.5), t = r.in(5, 8.5); // prettier-ignore
    out.in(a, h - 1.5, b, PI + r.in(-0.25, 0.25), (o) => {
      o.box([0, t / 2, 0], [w, t, 6], W(air(c, k), { skip: 'yz' }));
      o.poly([[-w / 2 - 0.3, t - 0.1, 3.3], [w / 2 + 0.3, t - 0.1, 3.3], [w / 2 + 0.3, t + 1.5, 0], [-w / 2 - 0.3, t + 1.5, 0]], W(air(i % 3 ? C.tile : C.tile2, 0.24))); // prettier-ignore
      for (let u = 0; u < 3; u++) for (let j = 0; j < round(t / 2.8); j++) flat(o, rect(-w / 2 + (u + 0.3) * (w / 3), 1.6 + j * 2.6, -w / 2 + (u + 0.7) * (w / 3), 3.0 + j * 2.6), 3.02, air(tone(c, -0.42), 0.25), { m: 'wall' }); // prettier-ignore
    });
  }
  for (let i = 0; i < 46; i++) {
    const a = CHURCH.x + r.in(-44, 44), b = r.in(48, 88), h = hill(a, b), s = r.in(2.4, 4.6); // prettier-ignore
    if (h > 5) out.plant({ kind: 'bush', at: [a, h - 0.6, b], size: [s * 1.5, s, s * 1.4], color: air(i % 3 ? C.pine : '#7f9c5a', 0.24), color2: air('#a3b86a', 0.24), share: 0.35, seed: i + 40, dab: 0.7, far: 1 }); // prettier-ignore
  }
  church(out);
  // the houses right behind the south quay: one sees their upper floors and roofs
  farHouses(out, [[20, 27, 8, 8, 11.5, 0], [11, 28, 9, 8, 12.5, 0], [2.5, 27.5, 7, 7, 10.5, 0], [-17, 28, 8, 8, 9.6, 0], [-1, 38, 9, 8, 12.8, 0], [9, 39, 9, 8, 13.6, 0], [-14, 39, 10, 8, 11.2, 0], [-27, 38, 9, 8, 10.4, 0], [-38, 34, 9, 9, 9.6, 12], [19, 38, 8, 8, 14.4, 0], [30, 30, 9, 9, 13, 0]].map((q, i) => [...q, air(K[(i * 3 + 1) % 8], 0.08), { roof: air(i % 2 ? C.tile : C.tile2, 0.1), trim: air(C.stone, 0.08), rise: 1.5 }])); // prettier-ignore
}
/** white stone with green stripes, a square tower, on it a drum of columns, on that the golden statue with the child on her arm */
function church(out) {
  const k = 0.14, S = air('#fff6e6', k), S2 = air('#ecdcc8', k), G = air('#6f9c90', k), GOLD = '#ffcf4a'; // prettier-ignore
  out.in(CHURCH.x, CHURCH.y - 1.4, CHURCH.z, PI, (o) => {
    // the old fort it stands on, steps up to it
    o.prism([[-13, 0], [13, 0], [11.6, 6], [-11.6, 6]], -11, 8, W(S2)), o.box([0, 6.2, -1.5], [23.4, 0.5, 19.4], W(S)); // prettier-ignore
    for (let i = 0; i < 9; i++) o.box([0, 0.35 + i * 0.68, 8 + (9 - i) * 0.55], [5 - i * 0.16, 0.7, 0.9], W(i % 2 ? S : S2));
    for (const [x, y] of [[-7, 2.2], [7, 2.2], [-9.4, 2.4], [9.4, 2.4]]) flat(o, arc(x, y + 1, 0.8, 0, PI, 8).concat([[x - 0.8, y - 1], [x + 0.8, y - 1]]), 8.02, air('#7a6a90', k), { m: 'wall' }); // prettier-ignore
    // the nave with its stripes, the dome behind
    const nave = (x0, x1, y0, y1, z0, z1) => { const n = round((y1 - y0) / 0.8); for (let i = 0; i < n; i++) o.span([x0, y0 + ((y1 - y0) * i) / n, z0], [x1, y0 + ((y1 - y0) * (i + 1)) / n, z1], W(i % 3 === 1 ? G : S, { skip: i === n - 1 ? 'y' : 'yY' })); }; // prettier-ignore
    nave(-4.6, 4.6, 6.4, 13.6, -9.4, 2.5), nave(-6.4, 6.4, 6.4, 11, -9.5, -3.5);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) o.in(s * 4.62, 0, -2.8 + i * 1.9, (s * PI) / 2, (q) => flat(q, arc(0, 10.6, 0.5, 0, PI, 8).concat([[-0.5, 8.6], [0.5, 8.6]]), 0.02, air('#5a6b9c', k), { m: 'wall' })); // prettier-ignore
    o.lathe([0, 13.4, -6.4], [[3.3, 0], [3.3, 1.8], [3.5, 1.9], [3.1, 3.2], [2.2, 4.4], [0.9, 5.1], [0.5, 5.2], [0.4, 6.2], [0, 6.6]], W(S, { seg: 18 })); // prettier-ignore
    // the tower in front
    nave(-2.5, 2.5, 6.4, 20.5, 1.2, 6.2);
    for (const a of [0, PI / 2, -PI / 2]) o.in(0, 0, 3.7, a, (q) => { flat(q, arc(0, 9.6, 1.0, 0, PI, 10).concat([[-1, 6.5], [1, 6.5]]), 2.53, air('#6a5a88', k), { m: 'wall' }); for (const x of [-1.15, 0, 1.15]) flat(q, arc(x, 17.6, 0.4, 0, PI, 8).concat([[x - 0.4, 15.4], [x + 0.4, 15.4]]), 2.53, air('#5a6b9c', k), { m: 'wall' }); }); // prettier-ignore
    o.box([0, 20.75, 3.7], [5.7, 0.5, 5.7], W(S)), o.box([0, 21.3, 3.7], [5.2, 0.7, 5.2], W(S2));
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) o.lathe([a * 2.35, 21.6, 3.7 + b * 2.35], [[0.36, 0], [0.3, 0.8], [0.12, 1.3], [0, 1.6]], W(S, { seg: 8 })); // prettier-ignore
    o.lathe([0, 21.6, 3.7], [[1.7, 0], [1.7, 0.5], [1.25, 0.5], [1.25, 3.6], [1.75, 3.7], [1.75, 4.2], [1.3, 4.3], [1.3, 4.9], [0, 4.9]], W(S, { seg: 16 })); // prettier-ignore
    for (let i = 0; i < 10; i++) { const a = (i / 10) * 2 * PI; o.drum([sin(a) * 1.55, 22.1, 3.7 + cos(a) * 1.55], 0.15, 3.1, W(S2, { seg: 6 })); } // prettier-ignore
    // she herself, all gold, larger than she is
    const g = { m: 'glow', c: GOLD, s: null, seg: 14 }, y = 26.4; // prettier-ignore
    o.lathe([0, y, 3.7], [[1.0, 0, '#e9a92e'], [1.05, 0.3, '#f2b936'], [0.78, 1.7, '#ffcf4a'], [0.72, 2.9, '#ffd861'], [0.86, 3.7, '#ffe07a'], [0.5, 4.2, '#ffe07a'], [0, 4.3]], g); // prettier-ignore
    egg(o, [0, y + 4.75, 3.75], [0.44, 0.52, 0.46], { ...g, c: '#ffe07a' }), o.lathe([0, y + 5.05, 3.75], [[0.42, 0], [0.5, 0.4], [0.3, 0.45], [0, 0.45]], g); // prettier-ignore
    egg(o, [0.62, y + 3.4, 4.3], [0.34, 0.55, 0.32], { ...g, c: '#ffd861' }), egg(o, [0.66, y + 4.1, 4.36], [0.27, 0.29, 0.27], { ...g, c: '#ffe89a' }), o.tube([[0.66, y + 3.7, 4.4], [1.15, y + 4.1, 4.6], [1.4, y + 4.5, 4.6]], 0.11, { ...g, c: '#ffd861' }); // prettier-ignore
    for (const [x, c] of [[-0.55, '#e0a02c'], [0.1, '#e0a02c'], [0.5, '#e8ab34']]) o.poly([[x - 0.05, y + 0.1, 4.78], [x + 0.05, y + 0.1, 4.78], [x + 0.02, y + 2.6, 4.46], [x - 0.02, y + 2.6, 4.46]], { m: 'glow', c, s: null, two: 1 }); // prettier-ignore
  });
}
export function north(out) {
  // the old quarter goes on behind the square, roof over roof, with a bell tower
  const L = [[-22, -34, 8, 7, 11.5, 0], [-11, -42.5, 8, 7, 12, 0], [-3, -43, 7, 7, 13.4, 0], [5.5, -34, 7, 8, 11.6, 0], [13, -34, 8, 8, 12.4, 0], [21, -30, 8, 9, 13, 0], [4.5, -44, 8, 7, 14.6, 0], [13, -45, 8, 7, 13.2, 0], [-20, -44, 9, 7, 13.8, 0], [-30, -41, 9, 7, 12.6, 0], [-38, -44, 9, 7, 11.6, 10], [22, -42, 8, 8, 15.4, 0], [-7, -55, 9, 7, 16.4, 0], [5, -56, 9, 7, 17.2, 0], [17, -56, 9, 7, 16, 0], [-19, -56, 9, 7, 16.8, 0], [-32, -55, 10, 7, 15, 0], [20, -23.6, 6.6, 5, 12.24, 0]]; // prettier-ignore
  farHouses(out, L.map((q, i) => [...q, air(K[(i * 3) % 8], q[1] < -50 ? 0.22 : 0.08), { roof: air(i % 2 ? C.tile : C.tile2, 0.1), trim: air(C.stone, 0.1), rise: 1.5 }])); // prettier-ignore
  const S = air(C.stone, 0.14);
  out.in(-13.5, 0, -49, 0, (o) => {
    o.span([-2, 0, -2], [2, 21, 2], W(S, { cap: S, skip: 'y' }));
    for (const a of [0, PI / 2, -PI / 2]) o.in(0, 0, 0, a, (q) => (flat(q, arc(0, 18.4, 0.75, 0, PI, 8).concat([[-0.75, 15.4], [0.75, 15.4]]), 2.02, air('#5f6396', 0.1), { m: 'wall' }), flat(q, disc(0, 13.4, 0.8, 16), 2.02, '#fff8e8', { m: 'wall' }), flat(q, rect(-0.06, 13.4, 0.06, 14.0), 2.04, C.navy, { m: 'wall' }), flat(q, rect(0, 13.35, 0.45, 13.47), 2.04, C.navy, { m: 'wall' }))); // prettier-ignore
    o.box([0, 21.2, 0], [4.6, 0.5, 4.6], W(tone(S, 0.1))), o.lathe([0, 21.4, 0], [[2.2, 0], [1.5, 1.2], [0.5, 5.6], [0, 7.4]], W(air(C.stone2, 0.14), { seg: 8 })); // prettier-ignore
  });
}
/** the big street runs away from the harbour between tall white houses and trees. The bus stands across its mouth */
export function east(out) {
  const L = [[33, -8.4, 9, 9, 15, -90], [43, -8.6, 9, 9, 16.4, -90], [53, -8.8, 9, 9, 17, -90], [33, 11.2, 9, 9, 14.6, 90], [43, 11.4, 9, 9, 16, 90], [53, 11.6, 9, 9, 17.4, 90], [66, 1.4, 14, 8, 19, -90], [31, 20.6, 8, 9, 13.4, 90], [31, -17.6, 8, 9, 14, 90]]; // prettier-ignore
  farHouses(out, L.map((q, i) => [...q, air([C.stone, C.cream, C.butter, C.stone, C.peach][i % 5], 0.06 + max(0, q[0] - 30) * 0.006), { trim: air('#fffaf0', 0.1), floors: 5 }])); // prettier-ignore
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) out.plant({ kind: 'tree', at: [29 + i * 5.2, 0, 1.4 + s * 3.3], size: [4.4, 7.4, 4.4], color: air('#84a64c', i * 0.05), color2: air('#b9c95e', i * 0.05), share: 0.35, seed: i * 3 + s + 6, dab: 0.6, far: 1 }); // prettier-ignore
  out.span([25.6, 0.01, -6], [62, 0.02, 9], W('#b3a8b8', { skip: 'y' }));
  for (let i = 0; i < 7; i++) out.span([27 + i * 5, 0.02, 1.3], [29.4 + i * 5, 0.03, 1.5], W('#ffffff', { skip: 'y' }));
}
/** beyond the floats: yachts by the hundred, the fort of Saint Nicolas, the mouth, the islands */
export function west(out) {
  const r = dice(9),
    boat = (x, z, k, a) =>
      out.in(x, SEA, z, a, (o) => {
        const l = r.in(6, 9.5) * k, h = r.in(9, 14) * k, c = r.of(['#ffffff', '#ffffff', '#f4f0e6', '#2f5fa8', '#ffffff']); // prettier-ignore
        o.prism([[-l / 2, 0.95 * k], [-l / 2 + 0.3, -0.2], [l / 2 - 1.2 * k, -0.2], [l / 2, 1.1 * k]], -1.05 * k, 1.05 * k, W(c)); // prettier-ignore
        o.prism([[-l * 0.2, 0.95 * k], [l * 0.22, 0.95 * k], [l * 0.14, 1.5 * k], [-l * 0.2, 1.6 * k]], -0.6 * k, 0.6 * k, W('#eef4fa')), flat(o, rect(-l * 0.16, 1.12 * k, l * 0.12, 1.36 * k), 0.62 * k, '#33457f', { m: 'wall' }); // prettier-ignore
        o.box([l * 0.12, h / 2, 0], [0.1, h, 0.1], W('#f4f8fc')), o.box([-l * 0.12, 2.1 * k, 0], [l * 0.42, 0.24, 0.24], W(r.of(['#2f5fb0', '#1f8f8a', '#ffffff', '#a8455a']))); // prettier-ignore
        for (const s of [0.45, 0.7]) o.box([l * 0.12, h * s, 0], [0.06, 0.06, 1.3 * k], W('#e4ecf4'));
      });
  // three pontoons in the south: boats side by side on both sides of each
  for (const [x, z0, z1, n] of [
    [-44.6, 6, 25, 6],
    [-52, 4, 28, 7],
    [-64, 2, 28, 8],
  ]) {
    // prettier-ignore
    out.box([x, SEA + 0.35, (z0 + z1) / 2], [1.4, 0.3, z1 - z0], W('#d9c2aa'));
    for (let i = 0; i < n; i++)
      for (const s of [-1, 1]) boat(x + s * 5.2, z0 + 1.2 + ((z1 - z0) * i) / n, 1, s > 0 ? 0 : PI);
  }
  // Fort Saint Nicolas: two rings of slanting walls, pink in the sun, a citadel on top
  out.in(-88, 0, 46, 0.3, (o) => {
    const c = air(C.fort, 0.2), c2 = air(C.fort2, 0.2), c3 = air(C.fort3, 0.2); // prettier-ignore
    const star = (r0, y0, r1, y1, k) => {
      const n = 10,
        p = (j, q, y) => [
          sin((j / n) * 2 * PI) * q * (j % 2 ? 1 : 0.8),
          y,
          cos((j / n) * 2 * PI) * q * (j % 2 ? 1 : 0.8),
        ];
      for (let i = 0; i < n; i++) o.poly([p(i, r0, y0), p(i + 1, r0, y0), p(i + 1, r1, y1), p(i, r1, y1)], W(i % 2 ? c : k)), o.poly([p(i, r1, y1), p(i + 1, r1, y1), [0, y1, 0]], W(c3)); // prettier-ignore
    };
    star(25, -2, 23, 7.5, c2), star(16, 7, 14.6, 14, c2), o.span([-5, 13, -4], [5, 20, 4], W(c, { cap: c3 })), o.span([-4, 19.5, -3], [0, 24, 2], W(c, { cap: c3 })); // prettier-ignore
    for (let i = 0; i < 4; i++) flat(o, rect(-3.6 + i * 2, 16, -2.9 + i * 2, 17.4), 4.02, '#6a6aa0', { m: 'wall' });
    for (let i = 0; i < 9; i++) o.plant({ kind: 'bush', at: [sin(i * 0.8) * 19, 6.8, cos(i * 0.8) * 19], size: [4, 2.8, 4], color: air(C.pine, 0.26), color2: air('#a3b86a', 0.26), share: 0.3, seed: i + 3, dab: 0.7, far: 1 }); // prettier-ignore
  });
  // headland behind it, then islands of white rock, a castle on the smallest
  const rock = (x, z, w, h, k, s) => {
    const n = 12,
      y = (t) => h * max(0, sin(PI * t)) ** 0.6 * (0.72 + 0.28 * sin(t * 17 + s));
    for (let i = 0; i < n; i++) {
      const u = i / n, v = (i + 1) / n; // prettier-ignore
      out.poly([[x, SEA - 0.6, z - w / 2 + u * w], [x, y(u), z - w / 2 + u * w], [x, y(v), z - w / 2 + v * w], [x, SEA - 0.6, z - w / 2 + v * w]], { m: 'glow', c: mix(i % 3 ? '#f3e2cc' : '#d8c8c4', '#a9cfe6', k), s: null, two: 1 }); // prettier-ignore
    }
  };
  rock(-128, 74, 90, 15, 0.42, 2),
    rock(-168, -8, 46, 11, 0.6, 5),
    rock(-172, 40, 60, 14, 0.64, 1),
    rock(-150, -34, 13, 4, 0.5, 3);
  for (const [z, w, h] of [[-34, 5, 8.6], [-36.6, 1.8, 11], [-31.6, 1.8, 10]]) out.span([-150.8, 2, z - w / 2], [-149.2, h, z + w / 2], { m: 'glow', c: '#dfd0c8', s: null }); // prettier-ignore
  // a light at the mouth, sails, the white ship to the islands
  out.lathe([-104, -1, 14], [[2.6, 0], [2.2, 2.4], [1.1, 2.4], [0.8, 9.5], [1.2, 9.6], [1.2, 10.2], [0.7, 10.3], [0.7, 12], [0.9, 12.1], [0, 13.2]], W(air('#ffffff', 0.1), { seg: 12 })), out.lathe([-104, 6.2, 14], [[0.98, 0], [0.9, 2]], W(air(C.red, 0.1), { seg: 12 })); // prettier-ignore
  for (const [x, z, k, c] of [
    [-118, 4, 1.2, '#ffffff'],
    [-134, 22, 1.4, '#ffffff'],
    [-126, -16, 1.1, '#ffd9b0'],
    [-142, 6, 1.5, '#ffffff'],
    [-110, -30, 1, '#ff9a6a'],
    [-146, -20, 1.4, '#ffffff'],
  ]) {
    // prettier-ignore
    out.poly([[x, 0.6, z - 2.4 * k], [x, 0.6, z + 0.1], [x, 8 * k, z]], { m: 'glow', c, s: null, two: 1 }), out.poly([[x, 0.6, z + 0.3], [x, 0.6, z + 2 * k], [x, 6.6 * k, z + 0.2]], { m: 'glow', c: tone(c, -0.1), s: null, two: 1 }), out.box([x, 0.1, z], [0.8, 0.8, 4.6 * k], W('#f4f0ea')); // prettier-ignore
  }
  out.in(-138, SEA, -52, PI / 2, (o) => (o.prism([[-14, -0.4], [12, -0.4], [15, 3.4], [-14, 3.2]], -2.4, 2.4, W(air('#2f5fb0', 0.3))), o.span([-13, 3.2, -2], [9, 6.2, 2], W('#ffffff')), o.span([-11, 6.2, -1.7], [6, 8.6, 1.7], W('#f4f8fc')), o.lathe([-4, 8.6, 0], [[1.3, 0], [1.1, 3], [0, 3]], W(air(C.red, 0.2), { seg: 10 })))); // prettier-ignore
}
