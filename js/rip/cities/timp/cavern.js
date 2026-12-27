// What the caves are made of: the rock as cave.js cuts it, and what hangs and stands in it. Pure, runs in node.
//   cavern(out)   the piece of the map: everything solid, and the lumps of rock and the door frame one sees from outside
//   shapes()      what is drawn inside, by its four parts. cavelight.js paints it
import { dice } from '../../../map/shape.js';
import { skin, nets, air, floorAt, HEART, POOL, STONES, MOUTHS, WALK } from './cave.js';
import { smooth, clamp } from './beds.js';
const { hypot, min, max, floor, sin, cos, abs, PI } = Math,
  TAU = PI * 2;
/** what a corner is: rock, stone that has run down, thin stone that light comes through, what gives light, wood and rope, the heart */
export const KIND = { rock: 0, flow: 1, thin: 2, glow: 3, plain: 4, heart: 5, cloth: 6 };
/** from a point on the way to the side, until the wall is near: [x, y, z] on the floor there */
const beside = (x, z, a, room = 0.34) => {
  const u = sin(a), w = cos(a), y = floorAt(x, z) + 0.3; // prettier-ignore
  let r = 0;
  while (r < 5 && air(x + u * (r + room), y, z + w * (r + room)) < 0) r += 0.1;
  return [x + u * r, floorAt(x + u * r, z + w * r), z + w * r];
};
/** The lamps: low, beside the way, in a small cage. [x, y, z, how strong]. The seventh stands behind the heart */
export const LAMPS = [
  [5.6, -25.7, 0.6, 0.9], [2.9, -28.3, -1.0, 1.0], [0.9, -31.4, 2.0, 0.9], [-0.3, -34.6, -1.5, 0.8],
  [-0.9, -37.4, 2.2, 0.75], [-1.9, -38.9, 1.7, 0.85], [-8.3, -46.9, -2.55, 1.5], [-2.0, -44.8, 1.6, 0.9],
  [-9.4, -42.9, -1.5, 0.8], [-9.5, -37.6, 1.6, 0.85], [-8.4, -31.8, -1.5, 0.95], [-6.7, -27.6, 1.7, 0.95], [-5.6, -23.4, -1.6, 0.85], [-4.0, -19.2, 1.6, 0.8],
].map(([x, z, a, s]) => [...beside(x, z, a), s]); // prettier-ignore
/** which part a thing belongs to */
const partOf = (x, z) => (x < -1.5 && z > -30 ? 3 : x < -5 && z > -40.2 ? 3 : z < -39.8 ? 2 : z < -34.2 ? 1 : 0);
/** how far from the middle of the way one walks */
const LINES = [WALK, [[-2.1, -44.2], ...STONES, [-8.6, -46.3]]];
const offWay = (x, z) => { let d = 99; for (const L of LINES) for (let i = 0; i < L.length - 1; i++) { const [a, b] = L[i], [c, e] = L[i + 1], dx = c - a, dz = e - b, t = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1), 0, 1); d = min(d, hypot(a + dx * t - x, b + dz * t - z)); } return d; }; // prettier-ignore
/** stones that grow up from the floor, [x, z, radius, height]: they are solid, so the map knows them too */
const GROWN = [[-2.5, -46.6, 0.3, 1.5], [-3.0, -47.3, 0.24, 0.9], [-4.6, -48.3, 0.3, 1.2], [-1.6, -43.6, 0.26, 1.1], [-2.0, -42.9, 0.17, 0.6], [-9.0, -47.5, 0.24, 0.7], [-6.6, -48.6, 0.34, 1.7], [-1.5, -44.6, 0.2, 0.7], [1.5, -29.6, 0.18, 0.6], [-6.0, -29.0, 0.16, 0.45], [-5.7, -27.0, 0.2, 0.8]]
  .filter(([x, z, r]) => air(x, floorAt(x, z) + 0.3, z) < 0.25 && offWay(x, z) > r + 0.7); // prettier-ignore
export function cavern(out) {
  const { P, part, rock } = skin();
  // in squares of 4 m, so that a foot asks only a few triangles
  const box = new Map();
  for (const L of [...part, rock])
    for (let i = 0; i < L.length; i += 3) {
      const p = P[L[i]], k = floor(p[0] / 4) * 100 + floor(p[2] / 4); // prettier-ignore
      let b = box.get(k);
      if (!b) box.set(k, (b = { v: [], ix: [], of: new Map() }));
      for (let e = 0; e < 3; e++) {
        const q = L[i + e];
        let n = b.of.get(q);
        if (n === undefined) b.of.set(q, (n = b.v.length)), b.v.push(P[q]);
        b.ix.push(n);
      }
    }
  for (const b of box.values()) out.skin(b.v, b.ix, { s: 'cave' });
  // the lumps round the mouths are rock like the rock of the mountain, in planes, and paint.js paints them
  const g = out.mesh({ m: 'ground' });
  for (let i = 0; i < rock.length; i += 3) {
    const t = [P[rock[i]], P[rock[i + 1]], P[rock[i + 2]]], d = [0, 1, 2].map((k) => t[1][k] - t[0][k]), e = [0, 1, 2].map((k) => t[2][k] - t[0][k]), a = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]], l = hypot(...a) || 1, m = MOUTHS[t[0][0] > 3 ? 0 : 1]; // prettier-ignore
    const q = t.map((p) => out.vert(g, p, a.map((v) => v / l), [3, a[1] / l > 0.62 ? 1 : clamp((p[1] - m.y) / 3.6, 0.1, 0.9), 0.45])); // prettier-ignore
    g.i.push(...q);
  }
  const step = (x, z, r, y0, y1, n = 7) => {
    const ring = (y, k) => Array.from({ length: n }, (_, i) => [x + sin((i / n) * TAU) * r * k, y, z + cos((i / n) * TAU) * r * k]),
      v = [...ring(y0, 1.12), ...ring(y1, 1), [x, y1, z]],
      ix = [];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; ix.push(i, j, n + j, i, n + j, n + i, n + i, n + j, 2 * n); } // prettier-ignore
    out.skin(v, ix, { s: 'cave' });
  };
  for (const [x, z, r] of STONES) step(x, z, r, POOL.y - 0.6, POOL.y + 0.13);
  for (const [x, z, r, h] of GROWN) step(x, z, r * 0.8, floorAt(x, z) - 0.1, floorAt(x, z) + h * 0.8, 5);
  // the frame somebody has put into the lower mouth: two posts, a beam, and a plank to stamp the snow off
  const m = MOUTHS[0], yaw = Math.atan2(m.out[0], m.out[1]), at = (b, a, y) => [m.x + m.out[0] * a + m.out[1] * b, m.y + y, m.z + m.out[1] * a - m.out[0] * b]; // prettier-ignore
  const W = { m: 'prop', s: 'wood', yaw };
  out.box(at(-0.84, 1.02, 0.98), [0.17, 2.1, 0.17], { ...W, c: '#8a6248', roll: 0.03 });
  out.box(at(0.84, 1.02, 0.98), [0.18, 2.1, 0.16], { ...W, c: '#7c5742', roll: -0.02 });
  out.box(at(0, 1.03, 2.08), [2.1, 0.19, 0.21], { ...W, c: '#94694e', roll: 0.02 });
  out.box(at(0, 1.0, -0.02), [1.5, 0.07, 0.26], { ...W, c: '#8a6248', s: null });
}
// ---- what is drawn
class Bag {
  constructor() {
    Object.assign(this, { p: [], n: [], a: [], b: [], i: [] });
  }
  /** c, c2: two colours it is painted with, #hex. k: KIND. e: a number of its own, 0..1 */
  put(p, n, c, c2, k, e = 0) {
    this.p.push(p[0], p[1], p[2]);
    this.n.push(n[0], n[1], n[2]);
    this.a.push(...rgb(c), k * 40);
    this.b.push(...rgb(c2), Math.round(clamp(e, 0, 1) * 255));
    return this.p.length / 3 - 1;
  }
  /** rings of corners, each { at, r, n } joined to the next: a tube that may bend. cap: closed at its end */
  tube(pts, r, sides, c, c2, k, e = () => 0) {
    const rows = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[max(0, i - 1)], b = pts[min(pts.length - 1, i + 1)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(...d) || 1; // prettier-ignore
      const t = d.map((v) => v / l), h = abs(t[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0]; // prettier-ignore
      let u = [t[1] * h[2] - t[2] * h[1], t[2] * h[0] - t[0] * h[2], t[0] * h[1] - t[1] * h[0]];
      const m = hypot(...u); u = u.map((v) => v / m); // prettier-ignore
      const w = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]], q = r(i / (pts.length - 1), i); // prettier-ignore
      rows.push(Array.from({ length: sides }, (_, j) => { const s = sin((j / sides) * TAU), o = cos((j / sides) * TAU), n = [0, 1, 2].map((v) => u[v] * o + w[v] * s), f = typeof q === 'function' ? q(j / sides) : q; return this.put([0, 1, 2].map((v) => pts[i][v] + n[v] * f), n, c, c2, k, e(i / (pts.length - 1))); })); // prettier-ignore
    }
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < sides; j++) { const e = (j + 1) % sides; this.i.push(rows[i][j], rows[i][e], rows[i + 1][e], rows[i][j], rows[i + 1][e], rows[i + 1][j]); } // prettier-ignore
  }
}
const known = new Map(),
  /** as they are on the screen, 0..255: the shader makes light of them */
  rgb = (h) => { if (typeof h !== 'string') return h; let c = known.get(h); if (!c) known.set(h, (c = [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16)))); return c; }; // prettier-ignore
/** the colours of the rock, by where one is: [x, z, radius, first, second] */
const HUES = [
  [8.0, -24.2, 3.2, '#a79c94', '#8d8086'],
  [3.4, -28.2, 3.6, '#e2b478', '#b8714a'],
  [0.9, -31.6, 2.2, '#d99a62', '#a8604a'],
  [-0.2, -34.4, 1.6, '#a3968f', '#877a84'],
  [-0.8, -37.6, 2.4, '#f6eee2', '#dccfd2'],
  [-3.2, -40.6, 1.6, '#f2ddb8', '#d8a878'],
  [-3.6, -44.0, 2.6, '#e8cfa2', '#c98a5c'],
  [-7.0, -46.0, 3.0, '#d8c79c', '#a9b58c'],
  [-9.2, -42.4, 2.2, '#a9bf98', '#c39a6c'],
  [-9.4, -37.0, 2.6, '#a59a94', '#857a86'],
  [-7.6, -29.8, 2.8, '#b4c4a0', '#7f9a86'],
  [-5.6, -23.6, 3.0, '#a79b92', '#8a7d86'],
  [-3.2, -17.4, 2.6, '#b0a8a2', '#918a90'],
];
const HUE = HUES.map(([a, b, r, c, d]) => [a, b, r, ...rgb(c), ...rgb(d)]);
const hueAt = (x, z) => {
  const c = [0, 0, 0], d = [0, 0, 0]; // prettier-ignore
  let n = 0;
  for (const h of HUE) { const w = (1 / (0.15 + hypot(x - h[0], z - h[1]) / h[2])) ** 5; n += w; for (let k = 0; k < 3; k++) (c[k] += w * h[3 + k]), (d[k] += w * h[6 + k]); } // prettier-ignore
  return [c.map((v) => Math.round(v / n)), d.map((v) => Math.round(v / n))];
};
/** the heart: some stones that have grown together. Metres from its middle: s to the right as one comes down, y up, t away */
export const heartTurn = Math.atan2(-0.6, -0.8);
const heartField = (s, y, t) => {
  const v = y / 1.22, u = s / 0.98, w = t / 0.86, q = v * v * v * (u * u + 0.1 * w * w), k = 0.06; // prettier-ignore
  let d = (u * u + v * v + 2.1 * w * w - 1 - Math.cbrt(q)) * 0.42;
  // a deep notch between its two shoulders, out of it the one stem that it hangs from, and the runs of the water down over it
  const g = 0.45 - hypot(s, (y - 1.5) * 0.85), j = clamp(0.5 + (g - d) / 0.24, 0, 1); // prettier-ignore
  d = d + (g - d) * j + 0.12 * j * (1 - j);
  const e = y > 0.7 ? hypot(s - 0.05 * sin(y * 2.4), t) - 0.15 - 0.06 * smooth((y - 1.2) / 0.8) : 9, h = clamp(0.5 + (d - e) / (2 * k), 0, 1); // prettier-ignore
  d = d + (e - d) * h - k * h * (1 - h);
  const th = Math.atan2(t, s);
  return d - 0.03 * sin(th * 9 + y * 1.4) - 0.014 * sin(th * 17 - y * 2);
};
function* heart(bag) {
  const d = 0.1, n = [27, 42, 19], lo = [-1.3, -1.45, -0.9], F = new Float32Array(n[0] * n[1] * n[2]); // prettier-ignore
  // `nets` looks from the air into the rock: here the stone is what is less than 0
  for (let k = 0; k < n[2]; k++, yield) for (let i = 0; i < n[0]; i++) for (let j = 0; j < n[1]; j++) F[(k * n[0] + i) * n[1] + j] = -heartField(lo[0] + i * d, lo[1] + j * d, lo[2] + k * d); // prettier-ignore
  const c = cos(heartTurn), s = sin(heartTurn), L = []; // prettier-ignore
  const { P, M } = nets(F, n, lo, d, { put: (a, b, e) => L.push(a, b, e) });
  const at = ([x, y, z]) => [x * c + z * s, y, -x * s + z * c],
    ids = P.map((p, i) => { const q = at(p), l = hypot(p[0], p[2]); return bag.put([HEART.x + q[0], HEART.y + q[1], HEART.z + q[2]], at(M[i]), '#ffe6b0', '#efb566', KIND.heart, clamp(0.3 + 0.5 * l - 0.2 * p[1], 0.1, 1)); }); // prettier-ignore
  for (const i of L) bag.i.push(ids[i]);
}
/** a stone that hangs or stands: from a foot in the rock to its tip */
function icicle(bag, x, y, z, len, r, up, c, c2, seed, sides = 6) {
  const n = len > 1 ? 6 : 4, b = 0.05 * len, pts = []; // prettier-ignore
  for (let i = 0; i <= n; i++) { const t = i / n; pts.push([x + b * sin(seed + t * 2.3) * t, y + up * (len * t - 0.12), z + b * cos(seed * 1.7 + t * 2) * t]); } // prettier-ignore
  bag.tube(pts, (t, i) => max(0.006, r * ((1 - t) ** 0.8 * 0.72 + 0.55 * (1 - t) ** 5 + 0.05 * sin(i * 2.6 + seed) * (1 - t))), sides, c, c2, len > 0.55 || r > 0.05 ? KIND.flow : KIND.thin, (t) => t); // prettier-ignore
}
/** Stone that has run down the walls of the first cleft for as long as there is water: it hangs there in folds like a heavy curtain, a hand before
 *  the rock, with a wavy hem that is thin enough for the light. k: which side */
function* curtain(bag, k) {
  const A = [5.0, -26.3], B = [2.7, -28.6], C = [0.7, -32.2], n = 120, m = 7, rows = []; // prettier-ignore
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t, x = u * u * A[0] + 2 * u * t * B[0] + t * t * C[0], z = u * u * A[1] + 2 * u * t * B[1] + t * t * C[1], dx = u * (B[0] - A[0]) + t * (C[0] - B[0]), dz = u * (B[1] - A[1]) + t * (C[1] - B[1]), l = hypot(dx, dz), ox = (-dz / l) * k, oz = (dx / l) * k, s = t * 7.4, f = floorAt(x, z); // prettier-ignore
    // the hem goes up and down in great bows, and the folds are never the same width
    const ends = smooth(t / 0.07) * smooth((1 - t) / 0.07), bow = 0.5 + 0.5 * sin(s * 1.5 + k * 1.2 + 0.8 * sin(s * 0.7)), hem = f + 1.15 + 1.35 * bow + 0.1 * sin(s * 11) + (1 - ends) * 1.6, top = hem + 1.5 + 0.5 * bow, ph = s * 13 + 2.2 * sin(s * 2.1 + k), fold = sin(ph) + 0.35 * sin(ph * 2.3 + 1); // prettier-ignore
    rows.push(Array.from({ length: m + 1 }, (_, j) => {
      const v = j / m, y = top + (hem - top) * v; // prettier-ignore
      let e = 0.3;
      while (e < 2.6 && air(x + ox * (e + 0.08), y, z + oz * (e + 0.08)) < 0) e += 0.08;
      const o = e + 0.1 - 0.23 * smooth(v * 1.6) - 0.055 * fold * smooth(v * 2.2) + 0.05 * smooth((v - 0.8) / 0.2), sl = cos(ph) * 0.95 * smooth(v * 2.2), q = hypot(1, sl); // prettier-ignore
      return bag.put([x + ox * o, y, z + oz * o], [(-ox + (dx / l) * sl) / q, 0.12, (-oz + (dz / l) * sl) / q], '#ffd9a0', '#cf7a42', KIND.cloth, v);
    }));
    if (i % 6 === 0) yield;
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) k > 0 ? bag.i.push(rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j], rows[i + 1][j + 1], rows[i][j + 1]) : bag.i.push(rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i][j], rows[i + 1][j + 1], rows[i + 1][j]); // prettier-ignore
}
/** Four bags { p, n, a, b, i }: curtains, twigs, hall, the way up. It takes a while, so it stops now and then: the place is built bit by bit while
 *  somebody is still down in the camp */
export function* shapes() {
  let n0 = 0;
  const { P, M, part } = skin(),
    bags = part.map(() => new Bag()),
    r = dice(11);
  for (const [k, L] of part.entries()) {
    const bag = bags[k], of = new Map(); // prettier-ignore
    for (const q of L) {
      let i = of.get(q);
      if (i === undefined) {
        const [x, y, z] = P[q], [c, c2] = hueAt(x, z); // prettier-ignore
        of.set(q, (i = bag.put(P[q], M[q], c, c2, KIND.rock, clamp((y - floorAt(x, z)) / 5, 0, 1))));
        if (++n0 % 200 === 0) yield;
      }
      bag.i.push(i);
    }
    // what has grown in the skin of it
    for (const q of of.keys()) {
      if (++n0 % 150 === 0) yield;
      const [x, y, z] = P[q], n = M[q], h = y - floorAt(x, z), blasted = k === 3 && (z > -26 || (z < -33 && z > -40)) || (k === 0 && x > 6) || (z < -32.4 && z > -35.4 && x > -2); // prettier-ignore
      if (n[1] < -0.72 && h > 2.4 && !blasted && r() < (k === 2 ? 0.3 : k === 1 ? 0.4 : 0.34)) {
        const near = hypot(x - HEART.x, z - HEART.z) < 1.9, len = min(h - 2.35, (k === 2 ? 0.35 + 2.4 * r() ** 2.4 : 0.15 + 0.9 * r() ** 2)) * (near ? 0.25 : 1), [c, c2] = hueAt(x, z); // prettier-ignore
        if (len > 0.1) icicle(bag, x + 0.2 * r(), y, z + 0.2 * r(), len + 0.12, 0.035 + 0.1 * len * (0.7 + 0.6 * r()), -1, k === 1 ? '#fbf5ea' : c, k === 1 ? '#e6d6d6' : c2, r() * 9); // prettier-ignore
      }
      // the crooked twigs: they grow as they like, up, down and round a corner
      if (k === 1 && z > -39.6 && h > 0.8 && h < 3.2 && n[1] < 0.5 && r() < 0.85) {
        for (let e = 0, m = 1 + floor(4 * r()); e < m; e++) {
          let d = [n[0] + (r() - 0.5) * 1.2, n[1] + (r() - 0.5) * 1.2, n[2] + (r() - 0.5) * 1.2], s = 0.022 + 0.034 * r(); // prettier-ignore
          const p = [[x + (r() - 0.5) * 0.3 - n[0] * 0.05, y + (r() - 0.5) * 0.3 - n[1] * 0.05, z + (r() - 0.5) * 0.3 - n[2] * 0.05]], w = 0.005 + 0.008 * r(), many = 5 + floor(5 * r()); // prettier-ignore
          for (let v = 0; v < many; v++) { const l = hypot(...d) || 1, a = p[v]; d = d.map((q) => q / l); p.push(a.map((q, g) => q + d[g] * s)); d = d.map((q) => q + (r() - 0.5) * 1.35); s *= 0.97; } // prettier-ignore
          bag.tube(p, (t) => w * (1 - 0.75 * t), 3, r() < 0.12 ? '#f3d9b4' : '#fffaf0', '#f0dfe0', KIND.thin, (t) => 0.4 + 0.6 * t);
        }
      }
    }
  }
  yield;
  for (const k of [-1, 1]) yield* curtain(bags[0], k);
  yield* heart(bags[2]);
  yield;
  for (const [x, z, q, h] of GROWN) { const [c, c2] = hueAt(x, z); icicle(bags[partOf(x, z)], x, floorAt(x, z), z, h + 0.12, q, 1, c, c2, x * 3, 8); } // prettier-ignore
  // stones over the water: worn flat, wet at their foot
  for (const [x, z, q] of STONES) {
    const n = 11, y = POOL.y + 0.13, ring = (k, h, up) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, e = q * k * (1 + 0.05 * sin(a * 3 + x * 5)); return bags[2].put([x + sin(a) * e, h, z + cos(a) * e], [sin(a) * (1 - up), up, cos(a) * (1 - up)], '#ead6b2', '#b98d6c', KIND.flow, 0.9); }), // prettier-ignore
      R = [ring(1.2, POOL.y - 0.5, 0.1), ring(1.08, POOL.y + 0.02, 0.2), ring(1.0, y - 0.03, 0.6), ring(0.9, y, 1)], m = bags[2].put([x, y, z], [0, 1, 0], '#ead6b2', '#b98d6c', KIND.flow, 0.9); // prettier-ignore
    for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) { const e = (i + 1) % n; bags[2].i.push(R[j][i], R[j][e], R[j + 1][e], R[j][i], R[j + 1][e], R[j + 1][i]); } // prettier-ignore
    for (let i = 0; i < n; i++) bags[2].i.push(R[3][i], R[3][(i + 1) % n], m);
  }
  // the lamps
  for (const [x, y, z] of LAMPS) {
    const b = bags[partOf(x, z)], ring = (h0, h1, r0, r1, c, k) => b.tube([[x, y + h0, z], [x, y + h1, z]], (t) => (t ? r1 : r0), 8, c, c, k), lid = (h, q, c, k, up) => { const m = b.put([x, y + h, z], [0, up, 0], c, c, k), L = Array.from({ length: 8 }, (_, i) => b.put([x + sin((i / 8) * TAU) * q, y + h, z + cos((i / 8) * TAU) * q], [0, up, 0], c, c, k)); L.forEach((v, i) => b.i.push(...(up > 0 ? [v, L[(i + 1) % 8], m] : [L[(i + 1) % 8], v, m]))); }; // prettier-ignore
    ring(0, 0.06, 0.12, 0.11, '#6a4a48', KIND.plain), lid(0.06, 0.11, '#6a4a48', KIND.plain, 1);
    ring(0.06, 0.25, 0.075, 0.085, '#ffd98a', KIND.glow);
    ring(0.25, 0.33, 0.13, 0.035, '#7c5650', KIND.plain), lid(0.33, 0.035, '#7c5650', KIND.plain, 1);
    for (let i = 0; i < 4; i++) { const a = (i * PI) / 2 + 0.4, X = x + sin(a) * 0.1, Z = z + cos(a) * 0.1; b.tube([[X, y + 0.05, Z], [X, y + 0.27, Z]], () => 0.008, 3, '#6a4a48', '#6a4a48', KIND.plain); } // prettier-ignore
  }
  return bags;
}
export { GROWN, offWay };
