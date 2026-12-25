// The lie of the land: the mountain as a pile of flat beds of rock, every one 3.4 m thick (H). Pure numbers, runs in node.
//
// One field S says which bed is on top at a place: 4.5 is the middle of bed 4. Where S crosses a whole number there is a cliff. S is fixed on
// the floors and ledges below (FLOORS), and between them it is spread like a skin of rubber, so the ledges in between make themselves.
// Into that are cut (CUTS): ramps, the snowfield, the creek, the lake. A cut brings its own height, whatever the bed is.
//   level(x, z)   the bed      ground(x, z)   the height of the ground, exactly as it is drawn and felt
const { hypot, min, max, floor, sin, cos, abs, PI } = Math;
/** heights of the beds: camp 0, meadow 2, lake 4, saddle 8, ridge 9, summit 10 */
export const H = [0, 3.4, 7, 10.4, 14, 17.4, 20.8, 24.2, 27.6, 31, 34.4, 37.8, 41.2];
export const CELL = 0.8,
  X0 = -36,
  Z0 = -44,
  NX = 105,
  NZ = 96;
const X1 = X0 + (NX - 1) * CELL,
  Z1 = Z0 + (NZ - 1) * CELL;
export const LAND = { x0: X0, z0: Z0, x1: X1, z1: Z1 };
const clamp = (v, a, b) => max(a, min(b, v)),
  smooth = (t) => ((t = clamp(t, 0, 1)), t * t * (3 - 2 * t));
/** how far from a line of points [x, z, ..], and where on it: [distance, number of the piece, 0..1 along that piece] */
export function onLine(L, x, z) {
  let d = 1e9,
    at = 0,
    u = 0;
  for (let i = 0; i < L.length - 1; i++) {
    const [ax, az] = L[i],
      dx = L[i + 1][0] - ax,
      dz = L[i + 1][1] - az,
      t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1),
      e = hypot(ax + dx * t - x, az + dz * t - z);
    if (e < d) (d = e), (at = i), (u = t);
  }
  return [d, at, u];
}
/** how far outside a ring of corners, less than 0 inside */
export function fromRing(P, x, z) {
  let odd = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++)
    if (P[i][1] > z !== P[j][1] > z && x < ((P[j][0] - P[i][0]) * (z - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) odd = !odd;
  const d = onLine([...P, P[0]], x, z)[0];
  return odd ? -d : d;
}
/** a calm noise, about -1 to 1 */
export const wave = (x, z, k = 1, s = 0) =>
  (sin(x * 0.61 * k + s + 1.3 * sin(z * 0.37 * k + s)) + sin(z * 0.73 * k - s * 2 + 1.1 * sin(x * 0.43 * k - s)) + sin((x + z) * 0.31 * k + s * 3)) / 3;

// ---- floors and ledges: [bed, how wide to each side, line] or [bed, 0, ring]
export const FLOORS = [
  [0, 0, [[21.4, -16.6], [48, -16.6], [48, 19.5], [23, 19.5], [21.4, 13]]],
  [1, 1.7, [[18.4, -18.2], [11.4, -20.6]]],
  [1, 0.8, [[18.9, -12], [18.9, 11]]], // the ledge between camp and meadow. It runs on behind the waterfall
  [2, 0, [[16.6, -12], [16.6, 11.6], [13.6, 14], [7.4, 13.6], [6, 6], [6, -12.5], [8, -14.6]]],
  [3, 1.6, [[9, 20.6], [4, 21.6]]],
  [4, 0, [[1.6, -11], [1.6, 13.6], [-0.4, 20.6], [-7, 20.6], [-14.4, 14], [-15, 0], [-14.6, -13], [-9, -14.4]]],
  [5, 1.7, [[-5, -17.6], [-1, -19], [2.6, -19.8]]],
  [6, 1.5, [[-4.6, -25.6], [-6.4, -26.1]]],
  [6, 1.7, [[-4.4, -27], [-2.6, -33.8], [2.6, -39.2]]], // from the goats to the top of the letter
  [1, 2.3, [[15.4, -21.4], [18.8, -26.6]]], // and the landing at its foot
  [7, 1.5, [[-13.4, -27.2], [-15, -27.1]]],
  [8, 0, [[-21, -22.6], [-21, -27.8], [-29, -28], [-31.4, -20], [-23.2, -19.4]]],
  [8, 1.3, [[-30.4, -21], [-30.6, -6], [-31, 4], [-30.4, 21]]], // the lower path on the west side of the ridge
  [9, 1.7, [[-25.2, -12], [-25.4, -6.4]]],
  [10, 3.5, [[-26.2, 0.2], [-26, 1.6]]],
  [9, 1.8, [[-25.6, 10.8], [-25.6, 20.4]]],
]; // prettier-ignore
/** the one open slope of the mountain, brush and scree, and on it the great white letter: foot, top (x, z, y), half its width. It looks to the
 *  camp and into the morning sun. letter.js draws it */
export const SLOPE = { a: [16.5, -25.5, H[1]], b: [1.2, -36.2, H[6]], w: 5.3 };
{
  const { a, b } = SLOPE,
    l = hypot(b[0] - a[0], b[1] - a[1]);
  Object.assign(SLOPE, { l, d: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], long: hypot(l, b[2] - a[2]) });
}
/** a point on it: s metres to the right of its middle line as one looks up, t 0..1 from the foot to the top -> [x, z, y] */
export const onSlope = (s, t) => {
  const { a, b, d, l } = SLOPE;
  return [a[0] + d[0] * l * t - d[1] * s, a[1] + d[1] * l * t + d[0] * s, a[2] + (b[2] - a[2]) * t];
};
const FLANK = [0.14, 0.32, 0.5, 0.68, 0.86].flatMap((t) => [-1, 1].map((k) => { const [x, z, y] = onSlope(k * 7.0, t); return [x, z, H.findLastIndex((h) => h <= y) + 0.35]; })); // prettier-ignore
/** single posts at the rim of the land: [x, z, S] */
const POSTS = [
  [-36, -44, 5], [-36, -34, 6], [-36, -10, 4.6], [-36, 10, 4.6], [-36, 32, 5],
  [-28, -36, 9.4], [-20, -34, 10.4], [-12, -34, 9.9], [-7, -37, 8.8], [-28, -44, 7], [-14, -44, 8.4], [-3, -43.6, 7.7], [6, -44, 6.4], [14, -42, 4.6], [22, -37, 2.7], [32, -32, 2.6], [48, -32, 2.5], [40, -44, 4.2],
  // both flanks of the slope with the letter go up beside it, so that nothing stands before it
  ...FLANK,
  [-27, 29, 9.2], [-19, 28, 9.4], [-11, 28, 8.0], [-3, 28.6, 6.4], [5, 29, 5.2], [13, 28, 3.7], [21, 27, 2.4], [32, 29, 2.2], [48, 29, 2.1],
]; // prettier-ignore
// ---- what is cut into the beds
/** ramps of the trail: [half its width, [x, z, y], ..] */
export const RAMPS = {
  a: [1.25, [25.2, -14.4, H[0]], [18.6, -18.1, H[1]]],
  b: [1.25, [11.2, -20.6, H[1]], [7.4, -17.6, 5.4], [8, -13.6, H[2]]],
  c: [1.25, [12.6, 12.6, H[2]], [12, 17, 8.9], [9, 20.5, H[3]]],
  d: [1.25, [4, 21.6, H[3]], [-3, 20, H[4]]],
  e: [1.2, [-12, -13.4, H[4]], [-5, -17.6, H[5]]],
  f: [1.2, [1, -20.4, H[5]], [-4.6, -25.6, H[6]]],
  g: [1.2, [-6.4, -26.1, H[6]], [-13.4, -27.2, H[7]]],
  h: [1.2, [-15, -27.1, H[7]], [-22, -25.4, H[8]]],
  i: [1.35, [-24.6, -20.4, H[8]], [-25.2, -12, H[9]]],
  j: [1.35, [-25.4, -6.6, H[9]], [-26, -0.6, H[10]]],
  k: [1.35, [-26, 3.4, H[10]], [-25.6, 10.8, H[9]]],
};
/** the snowfield: steep at its top, so nobody walks up there, then longer and longer */
export const SNOW = [[-23.9, 17.6, 31], [-22.8, 17.6, 30.5], [-19.6, 17.5, 25.6], [-16.4, 17.4, 22.4], [-12.4, 17.2, 19.0], [-8.4, 17.0, 16.4], [-5, 16.8, 14.8], [-2, 16.4, H[4]]]; // prettier-ignore
/** old snow in the gully from the lake to the meadow, with a jump in its middle */
export const TONGUE = [[-0.8, 14.8, H[4]], [1.4, 13.6, 13.2], [4.2, 12.0, 11.4], [4.9, 11.6, 11.2], [5.2, 11.4, 9.6], [8.0, 9.8, 7.7], [10.4, 8.5, H[2]]]; // prettier-ignore
export const LAKE = { x: -9.2, z: -4.2, rx: 5.4, rz: 6.8, y: 13.74 };
/** how far outside the water of the lake */
export const shore = (x, z) => {
  const a = Math.atan2((z - LAKE.z) / LAKE.rz, (x - LAKE.x) / LAKE.rx),
    k = 1 + 0.06 * sin(3 * a + 1) + 0.05 * sin(5 * a),
    q = hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz);
  return (q - k) * 6;
};
/** the creek: out of the lake, over the edge, through the meadow, over the edge, a pool, and away under the trees */
export const CREEK = {
  top: [0.75, [-4.4, -5.4, H[4] - 0.36], [1.5, -5.0, H[4] - 0.36]],
  mid: [0.8, [5.6, -4.6, H[2] - 0.36], [9, -3.8, H[2] - 0.36], [13, -5.4, H[2] - 0.36], [16.9, -6, H[2] - 0.36]],
  pool: [2.5, [22.9, -6.2, -0.5], [23.6, -6.2, -0.5]],
  low: [1.15, [25, -6.2, -0.5], [30, -6.9, -0.5], [36, -5.4, -0.5], [42, -6.6, -0.5], [49, -6, -0.5]],
};
const line = (w, L, kind) => ({
  kind,
  at(x, z) {
    const [d, i, u] = onLine(L, x, z);
    return [d - w, L[i][2] + (L[i + 1][2] - L[i][2]) * u];
  },
});
export const CUTS = [
  ...Object.values(RAMPS).map(([w, ...L]) => line(w, L, 'ramp')),
  line(2.8, SNOW, 'snow'),
  line(1.5, TONGUE, 'snow'),
  ...Object.values(CREEK).map(([w, ...L]) => line(w, L, 'bed')),
  {
    kind: 'slope',
    at(x, z) {
      const { a, b, d, l, w } = SLOPE,
        u = (x - a[0]) * d[0] + (z - a[1]) * d[1],
        s = abs((x - a[0]) * d[1] - (z - a[1]) * d[0]);
      return [max(s - w, -u, u - l), a[2] + (b[2] - a[2]) * clamp(u / l, 0, 1)];
    },
  },
  { kind: 'bed', at: (x, z) => [shore(x, z), H[4] - 0.42] },
];
/** the nearest cut: [how far outside its edge, its height there, what it is] */
export function cutAt(x, z) {
  let b = [9, 0, null];
  for (const c of CUTS) {
    const [d, y] = c.at(x, z);
    if (d < b[0]) b = [d, y, c.kind];
  }
  return b;
}
const outside = ([, w, L], x, z) => (w ? onLine(L, x, z)[0] - w : fromRing(L, x, z));
const id = (i, j) => j * NX + i;
/** the skin of rubber, and the noise that makes its edges wander */
export const S = (() => {
  const s = new Float64Array(NX * NZ),
    fixed = new Uint8Array(NX * NZ),
    free = new Float32Array(NX * NZ).fill(9);
  for (let j = 0; j < NZ; j++)
    for (let i = 0; i < NX; i++) {
      const x = X0 + i * CELL,
        z = Z0 + j * CELL,
        k = id(i, j);
      s[k] = 5;
      for (const f of FLOORS) {
        const d = outside(f, x, z);
        free[k] = min(free[k], d);
        if (d <= 0) (s[k] = f[0] + 0.5), (fixed[k] = 1);
      }
    }
  for (const [x, z, v] of POSTS) {
    const i = clamp(Math.round((x - X0) / CELL), 0, NX - 1),
      j = clamp(Math.round((z - Z0) / CELL), 0, NZ - 1);
    for (let a = -2; a <= 2; a++)
      for (let b = -2; b <= 2; b++) {
        const k = id(clamp(i + a, 0, NX - 1), clamp(j + b, 0, NZ - 1));
        if (!fixed[k]) (s[k] = v), (fixed[k] = 1);
      }
  }
  for (let n = 0; n < 420; n++)
    for (let j = 0; j < NZ; j++)
      for (let i = 0; i < NX; i++) {
        const k = id(i, j);
        if (fixed[k]) continue;
        const a = s[id(max(0, i - 1), j)] + s[id(min(NX - 1, i + 1), j)] + s[id(i, max(0, j - 1))] + s[id(i, min(NZ - 1, j + 1))];
        s[k] += 1.8 * (a / 4 - s[k]);
      }
  for (let j = 0; j < NZ; j++)
    for (let i = 0; i < NX; i++) {
      const k = id(i, j);
      s[k] += 0.34 * smooth((free[k] - 0.2) / 2.2) * wave(X0 + i * CELL, Z0 + j * CELL, 1.9, 2);
    }
  return s;
})();
/** a field given at the corners of the grid, in between as the triangles have it (cut from corner 00 to corner 11) */
export function lerp(F, x, z) {
  const a = clamp((x - X0) / CELL, 0, NX - 1.001),
    b = clamp((z - Z0) / CELL, 0, NZ - 1.001),
    i = floor(a),
    j = floor(b),
    u = a - i,
    v = b - j,
    p = F[id(i, j)],
    q = F[id(i + 1, j + 1)];
  if (u >= v) {
    const r = F[id(i + 1, j)];
    return p + (r - p) * u + (q - r) * v;
  }
  const r = F[id(i, j + 1)];
  return p + (r - p) * v + (q - r) * u;
}
export const node = (i, j) => id(i, j);
export const EDGE_OF = (() => {
  const c = new Float64Array(NX * NZ);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) c[id(i, j)] = cutAt(X0 + i * CELL, Z0 + j * CELL)[0];
  return c;
})();
export const level = (x, z) => clamp(floor(lerp(S, x, z)), 0, H.length - 1);
export const ground = (x, z) => (lerp(EDGE_OF, x, z) < 0 ? cutAt(x, z)[1] : H[level(x, z)]);
export { smooth, clamp, abs, PI, cos };
