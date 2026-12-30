// The lie of the land, for the eye and the feet alike. Pure, runs in node. A forest on a bluff over the sound: a level round at the lookout (height 0),
// a creek that has cut a ravine in the east, a bluff too steep to climb, a pebble beach 14 m further down.
// high(x, z) is made of three things: the land as it would lie by itself, and the trail and the creek, which pull it to their own height close by.
import { dice } from '../../../map/shape.js';
const { hypot, max, min, sin, cos, sqrt, abs, PI } = Math;
/** how high the water of the sound stands */
export const SEA = -14.6;
const step = (a, b, v) => ((v = max(0, min(1, (v - a) / (b - a)))), v * v * (3 - 2 * v));
/** the trail, [x, z, y, half width]. A gap between two lists is spanned by wood: the bridge, the boards, the stairs */
export const TRAIL = {
  // where you arrive, down to the bridge
  start: [[27.4, 23.4, 1.2, 1.9], [24.2, 23.4, 1.1, 1.9], [20.6, 22.6, 0.75, 1.5], [17.4, 21.6, 0.35, 1.42]],
  // over the bridge: the nurse log, the big cedar, down to the lookout
  wood: [[9.4, 20.0, 0.35, 1.42], [5.4, 20.4, 0.55, 1.42], [1.2, 18.6, 0.95, 1.42], [-3.4, 18.8, 1.35, 1.42], [-7.6, 17.2, 1.8, 1.5], [-11.4, 13.6, 2.2, 1.8], [-13.8, 9.4, 2.0, 1.5], [-13.2, 5.6, 1.35, 1.42], [-9.8, 3.0, 0.6, 1.5], [-6.6, 1.6, 0.05, 1.65]],
  // along the edge under the madronas, to the head of the stairs
  edge: [[-5.6, -3.4, -0.08, 1.3], [-9.4, -5.4, -0.45, 1.23], [-13.6, -5.2, -1.0, 1.23], [-17.6, -5.8, -1.7, 1.3], [-21.4, -7.8, -2.3, 1.56]],
  // the beach
  beach: [[-19, -18, -13.6, 1.4], [-13, -19.8, -13.97, 1.5], [-5, -20.6, -14.1, 1.6], [4, -20.4, -14.1, 1.6], [12, -19.4, -13.95, 1.5], [18, -18.4, -13.8, 1.3]],
  // up beside the creek
  climb: [[25.2, -17.0, -13.3, 1.5], [27.8, -13.4, -11.9, 1.42], [29.6, -9.0, -9.9, 1.35], [29.8, -4.4, -7.9, 1.35], [28.2, 0.2, -6.0, 1.35], [28.8, 5.0, -4.1, 1.35], [30.0, 10.0, -2.1, 1.35], [29.0, 15.0, -0.3, 1.42], [27.6, 19.4, 1.05, 1.6]],
}; // prettier-ignore
/** level places: [x, z, radius, y, how far out it still pulls] */
export const PADS = [
  [0, 0, 5.4, -0.1, 1.6], // the lookout. The boards round the bowl lie 10 cm higher
  [-5.2, 5.8, 1.5, 0.05, 1.2], // the stumps
  [27.6, 23.6, 3.4, 1.2, 1.6], // where you arrive
  [-15.6, 17.2, 4.6, 2.25, 1.6], // round the big cedar
  [9.6, 3.6, 2.2, 0.15, 1.4], // the stand
  [-31.6, -12.4, 2.0, -7.2, 1.2], // the landing of the stairs
  [-20.6, -17.4, 2.0, -13.3, 1.4], // the foot of the stairs
  [21.4, 14.4, 1.7, 0.5, 1.4], // the far end of the fallen giant
];
/** the creek, from the bank in the south down to the sound: [x, z, y of its bed, half width] */
export const CREEK = [[15.8, 36, 2.4, 0.6], [14.6, 31, 0.4, 0.7], [13.4, 26, -1.4, 0.8], [13.2, 21, -2.5, 0.9], [14.4, 15, -3.6, 0.9], [16.6, 9, -4.8, 0.95], [18.6, 3, -6.1, 1.0], [20.0, -2.4, -7.3, 1.0], [20.6, -4.4, -9.6, 1.1], [21.6, -9.4, -11.6, 1.1], [22.0, -14, -13.2, 1.2], [21.4, -19, -14.2, 1.6], [20.6, -24, -14.78, 2.2]]; // prettier-ignore
/** the stairs down the bluff: from, to, half width. The land runs under them */
export const FLIGHTS = [
  { a: [-23.0, -8.7, -2.35], b: [-30.2, -10.9, -7.2], w: 1.3 },
  { a: [-30.4, -13.9, -7.2], b: [-22.0, -17.1, -13.3], w: 1.3 },
];
const cutUp = (L, d = 0.6) => {
  const out = [];
  for (let i = 0; i < L.length - 1; i++) {
    const [a, b] = [L[i], L[i + 1]],
      n = max(1, Math.ceil(hypot(b[0] - a[0], b[1] - a[1]) / d));
    for (let k = 0; k < n; k++) out.push(a.map((v, j) => v + ((b[j] - v) * k) / n));
  }
  return [...out, L.at(-1)];
};
/** every half metre of the trail and of the creek */
export const WAY = Object.values(TRAIL).flatMap((l) => cutUp(l)),
  STREAM = cutUp(CREEK, 0.5),
  RAMPS = FLIGHTS.flatMap(({ a, b, w }) => cutUp([[...a, w], [...b, w]], 0.5).map(([x, z, y, v]) => [x, z, y - 0.32, v])); // prettier-ignore
const bed = [...WAY.map((p) => [...p, 2.0]), ...RAMPS.map((p) => [...p, 0.8]), ...STREAM.map((p) => [...p, 1.3])];
/** z where the bluff breaks off */
export const lip = (x) => -7.4 + 1.1 * sin(x * 0.16 + 0.6) + 0.5 * sin(x * 0.41) - 2.6 * step(-16, -26, x) - 3.2 * step(17, 27, x) + 1.0 * step(8, 14, x) * step(24, 16, x); // prettier-ignore
/** how far outside the valley of the trail a place is: 0 inside. There the ground goes up, too steep to climb, and the forest begins */
const WALL = [[33.4, 27.6], [20, 29.6], [6, 27.2], [-6, 26.4], [-17, 26.6], [-24.6, 21], [-26.4, 11], [-25.6, 1], [-27.4, -4.4], [-35.2, -9], [-35.6, -17], [-33.4, -23], [-33.4, -60], [33.6, -60], [34.4, -20], [36.2, -9], [35.6, 2], [36.4, 12], [35, 21]]; // prettier-ignore
export function beyond(x, z) {
  let d = 1e9,
    inn = false;
  for (let i = 0, j = WALL.length - 1; i < WALL.length; j = i++) {
    const [ax, az] = WALL[j],
      [bx, bz] = WALL[i],
      ex = bx - ax,
      ez = bz - az,
      t = max(0, min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez)));
    d = min(d, hypot(x - ax - ex * t, z - az - ez * t));
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inn = !inn;
  }
  return inn ? 0 : d;
}
/** the edge people are kept in: a little way up the banks */
export const EDGE = WALL.map(([x, z]) => [x, max(z, -23.9)]).filter(
  (p, i, l) => !i || p[0] !== l[i - 1][0] || p[1] !== l[i - 1][1],
);
/** the land by itself */
function wild(x, z) {
  const hill = 0.6 + 1.0 * sin(x * 0.09 + 2.2) * cos(z * 0.08 + 0.4) + 0.4 * sin(x * 0.31 + z * 0.23) + 0.05 * max(0, z - 4) - 0.9 * step(-14, -24, x) * step(6, -6, z), // prettier-ignore
    e = lip(x) - z, // how far out over the edge
    shore = -13.25 - 0.17 * max(0, -15.5 - z) - 0.05 * max(0, -26 - z) + 0.1 * sin(x * 0.5) * step(-15, -18, z),
    k = max(0, min(1, (e + 0.2) / 8.4));
  // the bluff: one slope, too steep to stand on, a little round at its edge and at its foot
  let y = hill + (shore - hill) * (k * 0.86 + 0.14 * k * k * (3 - 2 * k));
  if (e > 8.2) y = shore;
  return max(y, -18);
}
const POW = 2.6;
export function high(x, z) {
  const b = beyond(x, z);
  let y = wild(x, z),
    W = 1,
    S = y;
  for (const [a, c, h, w, pull] of bed) {
    const dx = x - a,
      dz = z - c,
      q = dx * dx + dz * dz;
    if (q > 90) continue;
    const d = max(0, sqrt(q) - w * 0.9),
      k = 0.4 / (0.02 + (d / pull) ** 2) ** POW;
    S += h * k;
    W += k;
  }
  for (const [a, c, r, h, pull] of PADS) {
    const d = max(0, hypot(x - a, z - c) - r);
    if (d > 9) continue;
    const k = 6 / (0.02 + (d / pull) ** 2) ** POW;
    S += h * k;
    W += k;
  }
  y = S / W;
  if (b > 0) {
    const top = max(y, -12.6) + 6.5 + 1.2 * sin(x * 0.21 + z * 0.17) + 0.05 * b;
    y += (top - y) * step(0, 3.6, b);
  }
  return y;
}
/** the same, looked up: a net of K metres, flat triangles, so that whoever asks gets exactly what is drawn */
export const K = 1,
  X0 = -46,
  X1 = 46,
  Z0 = -36,
  Z1 = 40;
const NX = (X1 - X0) / K + 1,
  NZ = (Z1 - Z0) / K + 1;
let net = null;
/** what is steeper than 56 degrees slips until it is not: people slide down it and never hang on a lip. What the trail, the stairs, the places and the
 * creek lie on stays where it is */
const STEEP = 1.48;
function slip(h) {
  const L = [
      [1, 0, 1],
      [0, 1, 1],
      [1, 1, Math.SQRT2],
      [-1, 1, Math.SQRT2],
    ],
    held = new Uint8Array(NX * NZ);
  for (let j = 0; j < NZ; j++)
    for (let i = 0; i < NX; i++) {
      const x = X0 + i * K, z = Z0 + j * K; // prettier-ignore
      if (bed.some(([a, c, , w]) => hypot(x - a, z - c) < w * 0.9 + 0.35) || PADS.some(([a, c, r]) => hypot(x - a, z - c) < r + 0.35)) held[j * NX + i] = 1; // prettier-ignore
    }
  for (let n = 0; n < 60; n++) {
    let left = 0;
    for (let j = 0; j < NZ - 1; j++)
      for (let i = 0; i < NX; i++)
        for (const [a, b, l] of L) {
          if (i + a < 0 || i + a >= NX) continue;
          const p = j * NX + i,
            q = (j + b) * NX + i + a,
            d = h[p] - h[q],
            over = Math.abs(d) - STEEP * l * K;
          if (over < 0.02 || (held[p] && held[q])) continue;
          left++;
          const m = (d > 0 ? over : -over) * (held[p] || held[q] ? 1 : 0.5);
          if (!held[p]) h[p] -= m;
          if (!held[q]) h[q] += m;
        }
    if (!left) break;
  }
}
const grid = () => {
  if (net) return net;
  net = new Float32Array(NX * NZ);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) net[j * NX + i] = high(X0 + i * K, Z0 + j * K);
  slip(net);
  return net;
};
const node = (i, j) => grid()[max(0, min(NZ - 1, j)) * NX + max(0, min(NX - 1, i))];
/** how high the drawn ground is at x, z */
export function groundAt(x, z) {
  const u = (x - X0) / K,
    v = (z - Z0) / K,
    i = Math.floor(u),
    j = Math.floor(v),
    s = u - i,
    t = v - j,
    a = node(i, j),
    c = node(i + 1, j + 1);
  return s > t ? a + (node(i + 1, j) - a) * s + (c - node(i + 1, j)) * t : a + (node(i, j + 1) - a) * t + (c - node(i, j + 1)) * s; // prettier-ignore
}
/** which way it looks, softly */
export function normalAt(x, z, e = 0.8) {
  const a = groundAt(x - e, z) - groundAt(x + e, z),
    b = groundAt(x, z - e) - groundAt(x, z + e),
    l = hypot(a, 2 * e, b);
  return [a / l, (2 * e) / l, b / l];
}
/** the nearest point of a list like WAY: [distance to its edge, index] */
export const near = (L, x, z) => {
  let d = 1e9,
    k = 0;
  for (let i = 0; i < L.length; i++) {
    const q = hypot(x - L[i][0], z - L[i][1]) - (L[i][3] ?? 0);
    if (q < d) (d = q), (k = i);
  }
  return [d, k];
};
/** colours that are no colours: the shader of land.js knows by them what it has before it. [2, ..] land, [3, along, across] creek, [4, ..] the sound */
export const LAND = [2, 0, 0];
const RIVER = 3,
  SOUND = 4;
/** the land: drawn and solid from the same corners. The stones and boards on it are pieces of their own */
export function land(out) {
  const g = out.mesh({ m: 'ground' }),
    base = g.p.length / 3,
    v = [],
    ix = [];
  for (let j = 0; j < NZ; j++)
    for (let i = 0; i < NX; i++) {
      const x = X0 + i * K,
        z = Z0 + j * K,
        p = [x, node(i, j), z];
      v.push(p);
      out.vert(g, p, normalAt(x, z), LAND);
    }
  for (let j = 0; j < NZ - 1; j++)
    for (let i = 0; i < NX - 1; i++) {
      const a = j * NX + i,
        b = a + 1,
        c = a + NX + 1,
        d = a + NX;
      // deep under the sound there is nothing to see
      if (max(v[a][1], v[b][1], v[c][1], v[d][1]) < SEA - 1.6) continue;
      ix.push(a, c, b, a, d, c);
    }
  for (const i of ix) g.i.push(base + i);
  // the solid skin in squares of 8 m, so that a foot asks only a few triangles
  const cells = new Map();
  for (let k = 0; k < ix.length; k += 3) {
    const p = v[ix[k]],
      key = `${Math.floor(p[0] / 8)} ${Math.floor(p[2] / 8)}`;
    (cells.get(key) || cells.set(key, []).get(key)).push(ix[k], ix[k + 1], ix[k + 2]);
  }
  for (const L of cells.values()) {
    const at = new Map(),
      w = [];
    out.skin(w, L.map((i) => at.get(i) ?? (at.set(i, w.length), w.push(v[i]), w.length - 1)), { s: 'earth' }); // prettier-ignore
  }
}
/** the water of the sound, out to the horizon, and the creek with its two falls. Only drawn */
export function water(out) {
  const g = out.mesh({ m: 'ground' }),
    up = [0, 1, 0],
    q = (a, b, c, d) => g.i.push(a, b, c, a, c, d),
    X = [-900, -300, -120, -60, -34, -17, 0, 17, 34, 60, 120, 300, 900],
    Z = [-14.5, -20, -26, -34, -50, -80, -140, -300, -900],
    n = X.length,
    s = g.p.length / 3;
  for (const z of Z) for (const x of X) out.vert(g, [x, SEA, z], up, [SOUND, 0, 0]);
  for (let j = 0; j < Z.length - 1; j++) for (let i = 0; i < n - 1; i++) q(s + j * n + i, s + j * n + i + 1, s + (j + 1) * n + i + 1, s + (j + 1) * n + i); // prettier-ignore
  let run = 0;
  const L = STREAM.slice(4),
    e = g.p.length / 3;
  // its surface: a little over the bed, evened out, and never uphill
  const flat = L.map((_, i) => { let s = 0, n = 0; for (let k = max(0, i - 2); k <= min(L.length - 1, i + 2); k++) (s += max(L[k][2], groundAt(L[k][0], L[k][1]))), n++; return s / n + 0.14; }); // prettier-ignore
  for (let i = 1; i < flat.length; i++) flat[i] = min(flat[i], flat[i - 1]);
  L.forEach(([x, z, y, w], i) => {
    const a = L[max(0, i - 1)],
      b = L[min(L.length - 1, i + 1)],
      l = hypot(b[0] - a[0], b[1] - a[1]) || 1,
      [nx, nz] = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l],
      r = w * 1.45 + 0.3;
    if (i) run += hypot(x - L[i - 1][0], z - L[i - 1][1], y - L[i - 1][2]);
    const h = z < -17 ? min(flat[i], groundAt(x, z) + 0.12) : flat[i];
    for (const k of [-1, 0, 1]) out.vert(g, [x + nx * r * k, max(h, SEA + 0.02), z + nz * r * k], up, [RIVER, run, k]);
    if (i) for (const k of [0, 1]) q(e + (i - 1) * 3 + k, e + (i - 1) * 3 + k + 1, e + i * 3 + k + 1, e + i * 3 + k);
  });
}
export { step, dice, abs, PI };
