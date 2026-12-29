// The lie of the land. Pure numbers, runs in node.
//
// Underneath lies a stair of beds, 3.4 m each (H). One field S says where one is in it: 4.5 is the middle of bed 4. S is fixed on the floors one
// stands on (FLOORS), and between them it is spread like a skin of rubber. From S comes the height (rock()): where S crosses a whole number there
// CAN be a cliff. How much of the step is cliff, and how much of it is slope before and behind it, changes from place to place: two or three bands
// of rock, wide slopes of grass and scree between them, gullies that run down across them, two beds in one high face.
// Pressed into that, softly, with banks that run out: the gully with the letter, the snow, the trail with its own heights, the water.
//   ground(x, z)   the height of the ground      level(x, z)   the bed      cutAt(x, z)   the nearest water or snow
const { hypot, min, max, floor, sin, cos, abs, atan2, PI } = Math;
/** heights of the beds: camp 0, meadow 2, lake 4, saddle 8, ridge 9, summit 10 */
export const H = [0, 3.4, 7, 10.4, 14, 17.4, 20.8, 24.2, 27.6, 31, 34.4, 37.8, 41.2];
export const CELL = 0.5,
  X0 = -36,
  Z0 = -60,
  NX = 168,
  NZ = 186;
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
function fromRing(P, x, z) {
  let odd = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++)
    if (P[i][1] > z !== P[j][1] > z && x < ((P[j][0] - P[i][0]) * (z - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) odd = !odd;
  const d = onLine([...P, P[0]], x, z)[0];
  return odd ? -d : d;
}
/** a sine out of a table: it is asked a million times while the mountain is built */
const WAVY = Float64Array.from({ length: 8193 }, (_, i) => sin((i / 8192) * 2 * PI)),
  sn = (v) => {
    const t = v * 1303.7972938088067, i = floor(t), a = WAVY[i & 8191]; // prettier-ignore
    return a + (WAVY[(i & 8191) + 1] - a) * (t - i);
  };
/** a calm noise, about -1 to 1 */
export const wave = (x, z, k = 1, s = 0) =>
  (sn(x * 0.61 * k + s + 1.3 * sn(z * 0.37 * k + s)) + sn(z * 0.73 * k - s * 2 + 1.1 * sn(x * 0.43 * k - s)) + sn((x + z) * 0.31 * k + s * 3)) / 3;

/** a noise of flat pieces, about -1 to 1: three corners k metres apart, and a plane between them. Rock breaks like that */
const pin = (i, j, s) => { const v = sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453; return (v - floor(v)) * 2 - 1; }; // prettier-ignore
export const facet = (x, z, k = 1, s = 0) => {
  const v = z / k / 0.866, u = x / k - v * 0.5, i = floor(u), j = floor(v), a = u - i, b = v - j; // prettier-ignore
  return a + b < 1 ? pin(i, j, s) * (1 - a - b) + pin(i + 1, j, s) * a + pin(i, j + 1, s) * b : pin(i + 1, j + 1, s) * (a + b - 1) + pin(i, j + 1, s) * (1 - a) + pin(i + 1, j, s) * (1 - b); // prettier-ignore
};

// ---- floors and ledges: [bed, how wide to each side, line] or [bed, 0, ring]
export const FLOORS = [
  [0, 0, [[21.4, -9.6], [26, -10.8], [32, -12], [36, -16.6], [48, -16.6], [48, 19.5], [23, 19.5], [21.4, 13]]],
  [2, 0, [[16.6, -11], [16.6, 11.6], [13.6, 14], [7.4, 13.6], [6, 6], [6, -12.5], [8, -14.6], [11, -14.6]]],
  [2, 2.0, [[8.4, -14.6], [10.6, -17.6]]],
  [3, 2.7, [[9, 20.6], [4, 21.6]]],
  [4, 0, [[1.6, -11], [1.6, 13.6], [-0.4, 20.6], [-7, 20.6], [-14.4, 14], [-15, 0], [-14.6, -13], [-9, -14.4]]],
  [5, 2.4, [[-5, -17.6], [-1, -19], [2.6, -19.8]]],
  [6, 2.3, [[-4.6, -25.6], [-6.4, -26.1]]],
  [6, 1.6, [[-4.4, -27], [-3.4, -30.6], [-3.6, -32]]], // off the trail, past the goats, to the foot of the slope with the letter
  [10, 1.6, [[-7.2, -51.4], [-8.4, -52]]], // and where one stands over it
  [7, 2.4, [[-13.4, -27.2], [-15, -27.1]]],
  [8, 0, [[-21, -22.6], [-21, -27.8], [-29, -28], [-31.4, -20], [-23.2, -19.4]]],
  [8, 1.3, [[-30.4, -21], [-30.6, -6], [-31, 4], [-30.4, 21]]], // the lower path on the west side of the ridge
  [6, 1.05, [[-17.2, -11.6], [-17.7, -7.2], [-17.5, -2.6]]], // two ledges in the great wall, green, with goats on them and no way up
  [7, 0.95, [[-19.4, 1.8], [-19.0, 6.2], [-19.6, 10.4]]],
  [9, 2.5, [[-25.2, -12], [-25.4, -6.4]]],
  [10, 3.5, [[-26.2, 0.2], [-26, 1.6]]],
  [9, 2.4, [[-25.6, 10.8], [-25.6, 20.4]]],
]; // prettier-ignore
/** The slope with the white letter: a gully of scrub and loose rock behind the goats, off the trail, in a fold of the mountain. It begins gently in
 *  its own rubble, gets steep, and its sides wander. a: foot (x, z, y), d: which way it goes up, l: how far. letter.js says where the letter lies */
export const SLOPE = { a: [-3.7, -32.6, H[6]], d: [-0.2, -0.98], l: 16.6 };
{
  const { d, a, l } = SLOPE, m = hypot(...d); // prettier-ignore
  SLOPE.d = [d[0] / m, d[1] / m];
  SLOPE.b = [a[0] + SLOPE.d[0] * l, a[1] + SLOPE.d[1] * l, H[10]];
}
/** x, z as metres up the slope and metres to the right as one looks up */
export const slopeAt = (x, z) => { const { a, d } = SLOPE; return [(x - a[0]) * d[0] + (z - a[1]) * d[1], (z - a[1]) * d[0] - (x - a[0]) * d[1]]; }; // prettier-ignore
/** How high it is u metres from its foot: a gentle start, and then as steep as one can still run up */
const rise = (u) => (u < 3.2 ? 0.38 * u + 0.05 * u * u : u < 15 ? 1.728 + 0.95 * (u - 3.2) : 12.938 + 0.414 * (u - 15));
/** half its width there, to the side k */
const half = (u, k) => 5.0 + 0.8 * sin(u * 0.62 + k * 1.4) + 0.45 * sin(u * 1.7 + k * 2.6);
const slopeY = (x, z) => { const [u] = slopeAt(x, z), v = clamp(u, 0, SLOPE.l); return SLOPE.a[2] + rise(v) + 0.07 * wave(x, z, 2.1, 3) * smooth(min(v, SLOPE.l - v) / 1.2); }; // prettier-ignore
/** a point on it: s metres to the right of its middle line as one looks up, t 0..1 from the foot to the top -> [x, z, y] */
export const onSlope = (s, t) => {
  const { a, d, l } = SLOPE, x = a[0] + d[0] * l * t - d[1] * s, z = a[1] + d[1] * l * t + d[0] * s; // prettier-ignore
  return [x, z, slopeY(x, z)];
};
// its sides stand up beside it, the west one higher, so that it lies in a fold
const FLANK = [0.06, 0.24, 0.42, 0.6, 0.78, 0.95].flatMap((t) => [-1, 1].map((k) => { const [x, z] = onSlope(k * (half(t * SLOPE.l, k) + 2.0), t); return [x, z, min(10.8, 6.5 + rise(t * SLOPE.l) / 3.4 + (k < 0 ? 0.8 : 0.66))]; })); // prettier-ignore
/** single posts at the rim of the land, and on the slope the trail begins on: [x, z, S] */
const POSTS = [
  [-36, -60, 5], [-36, -44, 5.4], [-36, -34, 6], [-36, -10, 4.6], [-36, 10, 4.6], [-36, 32, 5],
  [-28, -36, 9.4], [-20, -34, 10.3], [-13.5, -33, 9.6], [-28, -46, 8], [-17, -44, 9.6], [-15, -52, 9.7], [-28, -60, 6.6], [-14, -60, 7.8], [-2, -59, 7.8], [3.4, -53, 7.6], [6, -44, 6.4], [8, -60, 4.6], [14, -46, 4.4], [15, -36, 3.9], [22, -37, 2.9], [22, -58, 2.6], [32, -32, 2.6], [48, -32, 2.5], [40, -46, 2.8], [48, -60, 2.4], [32, -60, 2.5],
  ...FLANK,
  [-27, 29, 9.2], [-19, 28, 9.4], [-11, 28, 8.0], [-3, 28.6, 6.4], [5, 29, 5.2], [13, 28, 3.7], [21, 27, 2.4], [32, 29, 2.2], [48, 29, 2.1],
  [23, -13.4, 1.0], [18, -14.6, 1.7], [24, -17.8, 1.7], [16, -19.6, 2.4], [22, -22.2, 2.15], [28.5, -20.5, 1.7], [30, -26, 2.4], [20, -27.5, 3.1], [12, -25, 3.5], [34, -21, 1.6],
]; // prettier-ignore
/** where the rock does as it is told: [x, z, radius, how much cliff 0..1, -1: the odd bed there lies low, 1: high, 0 as it comes] */
const TOLD = [
  [19, -5.6, 6.5, 1, -1], // the fall into the pool, and the jump
  [4, -4.6, 5.6, 1, -1], // the fall into the meadow
  [23, -17.6, 9.5, 0, 0], // the open slope with the first climb
  [2.6, -27, 5.5, 0.55, 0], [-4, -29, 4, 0, 0],
  [13.6, 18.6, 4.5, 0.15, 0], [-9, -17.5, 3.4, 0.3, 0],
]; // prettier-ignore

// ---- what is pressed into it
/** the trail with its heights, [x, z, y] */
const [, , M, L3, L4, L5, L6, L7, L8, L9, L10] = H;
export const TRAIL = [
  [47, 11.6, 0], [43.2, 12, 0], [40, 11, 0], [36.9, 8.5, 0], [34.6, 7.4, 0], [32.4, 5.3, 0], [31, 2.5, 0], [30.5, -1, 0], [30.2, -4, 0], [30, -10, 0],
  // two bends up the open slope, the camp below on the left
  [28.2, -12.2, 0.3], [25.4, -13.0, 1.15], [22.4, -13.4, 2.05], [20.4, -14.4, 2.75], [20.0, -16.1, 3.15], [21.6, -17.5, 3.55], [24.2, -18.1, 4.15], [26.3, -19.3, 4.65], [26.5, -21.2, 5.05], [24.4, -22.5, 5.5], [20.8, -22.1, 6.05], [17.2, -20.7, 6.5], [13.6, -19.7, 6.85], [10.7, -17.6, M],
  [8.6, -14.6, M], [8.5, -12, M], [9.4, -9, M], [11, -5.4, M], [11.9, -2.4, M], [11.1, 1.4, M], [11.7, 5, M], [12.7, 9, M],
  [12.8, 12.4, M], [13.7, 15.2, 7.95], [12.6, 17.2, 8.75], [12.5, 19.2, 9.45], [10.4, 20.8, 10.2], [8.4, 20.5, L3], [6.4, 21.4, L3], [4.0, 21.4, 10.75],
  [1.6, 20.3, 11.8], [-0.7, 21.1, 12.9], [-3, 20, L4], [-3.3, 18, L4], [-2.6, 15.8, L4], [-0.8, 13.6, L4], [0.2, 11, L4], [0.5, 7.4, L4], [0.2, 4, L4], [0.3, -1, L4], [-0.6, -6, L4], [-1.4, -9, L4], [-3.2, -11.6, L4], [-6, -11.6, L4], [-8.5, -12.3, L4], [-12.2, -12.6, L4],
  [-11.2, -14, 14.3], [-9.2, -14.5, 15.1], [-8.0, -16.5, 16.1], [-5, -17.6, 17.2], [-2, -18.5, L5], [1.7, -19.3, L5],
  [1.4, -20.6, 17.7], [-1.0, -22.0, 18.7], [-2.0, -23.9, 19.5], [-4.6, -25.6, L6], [-6.4, -26.1, L6],
  [-9.0, -25.9, 22.0], [-11.0, -27.3, 23.1], [-13.4, -27.2, L7], [-15, -27.1, L7], [-17.4, -25.9, 25.5], [-19.4, -26.5, 26.5], [-22, -25.4, L8],
  [-24.2, -23.6, L8], [-24.6, -20.4, L8], [-25.6, -17.6, 28.75], [-24.7, -14.8, 29.85], [-25.2, -12, L9], [-25.6, -9.2, L9], [-25.4, -6.6, L9], [-26.3, -3.6, 32.7], [-26, -0.6, L10],
  [-25.3, 1.4, L10], [-26, 3.4, L10], [-25.2, 6.8, 32.8], [-25.7, 10.8, L9], [-25.3, 14, L9], [-25.6, 17.4, L9],
]; // prettier-ignore
/** The snowfield: steep, then a long wave, steep again. From its lip it runs out by the bowl. Between the steep pieces it is nearly level and never
 *  something in the middle: see rise() */
export const SNOW = [[-23.9, 17.6, 31], [-22.8, 17.6, 30.5], [-19.6, 17.5, 25.6], [-16.4, 17.4, 22.4], [-13.9, 17.3, 21.5], [-11, 17.1, 18.65], [-8.4, 17.0, 17.7], [-6.4, 16.9, 15.75], [-3.5, 16.7, 14.7], [-2, 16.4, H[4]]]; // prettier-ignore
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
const along = (L, x, z) => { const [d, i, u] = onLine(L, x, z); return [d, L[i][2] + (L[i + 1][2] - L[i][2]) * u]; }; // prettier-ignore
/** the short steep way off it to the mouth of the caves, [x, z, y]: three legs over loose stones, and a level place at the top */
export const SCRAMBLE = [[12.8, -19.1, 6.9], [10.4, -20.2, 7.95], [12.9, -21.7, 9.1], [11.4, -23.0, 10.1], [10.1, -23.28, 10.45]]; // prettier-ignore
const LEGS = [TRAIL, SCRAMBLE].flatMap((L) => L.slice(1).map((b, i) => [L[i], b]));
/** how far it is to the trail, and its height there; null when it is more than 3 m away. Inside a bend its two sides melt into each other */
const NEAR = new Map();
const REACH = 3.2, Q = (x, z) => floor(x / 4) * 1000 + floor(z / 4); // prettier-ignore
for (let i = 0; i < LEGS.length; i++) {
  const [a, b] = LEGS[i];
  for (let u = floor((min(a[0], b[0]) - REACH) / 4); u <= floor((max(a[0], b[0]) + REACH) / 4); u++)
    for (let v = floor((min(a[1], b[1]) - REACH) / 4); v <= floor((max(a[1], b[1]) + REACH) / 4); v++) {
      const k = u * 1000 + v;
      NEAR.has(k) ? NEAR.get(k).push(i) : NEAR.set(k, [i]);
    }
}
export function trailAt(x, z) {
  const L = NEAR.get(Q(x, z));
  if (!L) return null;
  let d = REACH,
    y = 0,
    n = 0;
  for (const i of L) {
    const [a, b] = LEGS[i], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1), e = hypot(a[0] + dx * t - x, a[1] + dz * t - z); // prettier-ignore
    if (e >= REACH) continue;
    const w = ((REACH - e) / (e + 0.06)) ** 3;
    y += w * (a[2] + (b[2] - a[2]) * t), (n += w);
    if (e < d) d = e;
  }
  return n ? [d, y / n] : null;
}
/** the water: [how far outside its edge, the height of its bed] */
export function wet(x, z) {
  let d = 9,
    y = 0;
  const lake = x < 0 && z > -14 && z < 6 ? shore(x, z) : 9;
  if (lake < 1.5) (d = lake), (y = H[4] - 0.42);
  if (z < 1 && z > -13 && x > -7) for (const [w, ...L] of [CREEK.top, CREEK.mid, CREEK.pool, CREEK.low]) { const [e, h] = along(L, x, z); if (e - w < d) (d = e - w), (y = h); } // prettier-ignore
  return [d, y];
}
/** the snow: [how far outside its edge, its height] */
export function snowAt(x, z) {
  let a = [9, 0];
  if (x > -29 && x < 3 && z > 10 && z < 25) { const [d, y] = along(SNOW, x, z); a = [d - 2.8, y]; } // prettier-ignore
  if (x > -5 && x < 15 && z > 3 && z < 20) { const [d, y] = along(TONGUE, x, z); if (d - 1.5 < a[0]) a = [d - 1.5, y]; } // prettier-ignore
  return a;
}
const gully = (x, z) => { const [u, s] = slopeAt(x, z); return max(abs(s) - half(clamp(u, 0, SLOPE.l), s < 0 ? -1 : 1), -u, u - SLOPE.l); }; // prettier-ignore
/** the nearest of them: [how far outside its edge, its height there, what it is] */
export function cutAt(x, z) {
  const a = wet(x, z),
    b = snowAt(x, z);
  return a[0] <= b[0] ? [a[0], a[1], a[0] < 9 ? 'bed' : null] : [b[0], b[1], 'snow'];
}
const outside = ([, w, L], x, z) => (w ? onLine(L, x, z)[0] - w : fromRing(L, x, z));
const id = (i, j) => j * NX + i;
/** S at the corners of the grid, and how far they are from the next floor */
const [SKIN, FREE] = (() => {
  // the skin of rubber, stretched on a coarse grid
  const K = 2, W = floor((NX - 1) / K) + 2, D = floor((NZ - 1) / K) + 2, k = CELL * K, // prettier-ignore
    s = new Float64Array(W * D).fill(5),
    fixed = new Uint8Array(W * D);
  const box = FLOORS.map(([, w, L]) => [0, 1].flatMap((e) => [min(...L.map((p) => p[e])) - w - 6, max(...L.map((p) => p[e])) + w + 6]));
  const floorsAt = (x, z) => { let d = 6, b = -1; FLOORS.forEach((f, i) => { const B = box[i]; if (x < B[0] || x > B[1] || z < B[2] || z > B[3]) return; const e = outside(f, x, z); if (e < d) (d = e), (b = f[0]); }); return [d, b]; }; // prettier-ignore
  for (let j = 0; j < D; j++)
    for (let i = 0; i < W; i++) {
      const [d, b] = floorsAt(X0 + i * k, Z0 + j * k);
      if (d <= 0) (s[j * W + i] = b + 0.5), (fixed[j * W + i] = 1);
    }
  for (const [x, z, v] of POSTS) {
    const i = clamp(Math.round((x - X0) / k), 0, W - 1), j = clamp(Math.round((z - Z0) / k), 0, D - 1); // prettier-ignore
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1]]) { const q = clamp(j + b, 0, D - 1) * W + clamp(i + a, 0, W - 1); if (!fixed[q]) (s[q] = v), (fixed[q] = 1); } // prettier-ignore
  }
  for (let n = 0; n < 260; n++)
    for (let j = 0; j < D; j++)
      for (let i = 0; i < W; i++) {
        const q = j * W + i;
        if (fixed[q]) continue;
        const a = s[j * W + max(0, i - 1)] + s[j * W + min(W - 1, i + 1)] + s[max(0, j - 1) * W + i] + s[min(D - 1, j + 1) * W + i];
        s[q] += 1.8 * (a / 4 - s[q]);
      }
  const S = new Float64Array(NX * NZ),
    F = new Float32Array(NX * NZ);
  for (let j = 0; j < NZ; j++)
    for (let i = 0; i < NX; i++) {
      const x = X0 + i * CELL, z = Z0 + j * CELL, q = id(i, j), [d, b] = floorsAt(x, z); // prettier-ignore
      F[q] = max(0, d);
      if (d <= 0) {
        S[q] = b + 0.5;
        continue;
      }
      const a = i >> 1, c = j >> 1, u = (i & 1) / 2, v = (j & 1) / 2, e = c * W + a; // prettier-ignore
      let p = (s[e] * (1 - u) + s[e + 1] * u) * (1 - v) + (s[e + W] * (1 - u) + s[e + W + 1] * u) * v;
      // steep in the bands, gentle between them. The bands lie a little higher here and lower there
      const w = smooth(d / 3), P = 3.7; // prettier-ignore
      p += (w * 0.62 * P * sin((2 * PI * (p - 2.3 - 0.7 * wave(x, z, 0.23, 4))) / P)) / (2 * PI);
      S[q] = p + smooth((d - 0.2) / 2.2) * (0.42 * facet(x, z, 2.7, 1) + 0.16 * facet(x, z, 1.3, 2));
    }
  return [S, F];
})();
export const S = SKIN;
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
export const level = (x, z) => clamp(floor(lerp(S, x, z)), 0, H.length - 1);
/** gullies that come down from the top like the spokes of a wheel, 0..1 */
export const chute = (x, z) => {
  const r = hypot(x + 50, z), a = atan2(z, x + 50) * 11.5 + 0.8 * wave(x, z, 0.5, 3) + 0.4; // prettier-ignore
  return smooth(1.25 - (abs(sin(a / 2)) * 2 * r) / 11.5 / (1.5 + 0.5 * wave(x, z, 0.4, 8)));
};
const told = (x, z, e) => {
  let n = 0, v = 0; // prettier-ignore
  for (const t of TOLD) {
    const dx = x - t[0], dz = z - t[1], l = dx * dx + dz * dz; // prettier-ignore
    if (l >= t[2] * t[2] || (e === 4 && !t[4])) continue;
    const w = smooth((t[2] - Math.sqrt(l)) / 2.2);
    if (w > n) (n = w), (v = t[e]);
  }
  return [n, v];
};
/** the height of bed k there. The odd ones ride up or down until two steps are one high face. f: how far from the next floor */
const bedAt = (k, x, z, f) => {
  if (!(k & 1) || k < 1) return H[clamp(k, 0, H.length - 1)];
  const [n, v] = told(x, z, 4), m = clamp(1.9 * wave(x, z, 0.34, 11 + k), -0.92, 0.92) * (1 - n) + v * n; // prettier-ignore
  return H[k] + m * 3.4 * smooth((f - 0.15) / 1.1);
};
/** how much of the step up to bed k is cliff there, 0..1 */
const cliff = (k, x, z) => {
  const [n, v] = told(x, z, 3), P = 3.7, // prettier-ignore
    c = smooth((cos((2 * PI * (k - 2.3 - 0.7 * wave(x, z, 0.23, 4))) / P) + 0.12 + 0.75 * wave(x, z, 0.42, 20 + k)) / 0.5) * (1 - chute(x, z));
  return smooth((c * (1 - n) + v * n - 0.22) / 0.6); // a little of it is none: no crumbling edges all over a slope
};
/** the rock before anything was pressed into it. s: S there, k: which side of a step one means */
function bare(x, z, s, k, f) {
  const u = s - k, b = bedAt(k, x, z, f); // prettier-ignore
  if (u === 0.5) return b;
  const e = u < 0.5 ? k : k + 1, o = bedAt(u < 0.5 ? k - 1 : k + 1, x, z, f); // prettier-ignore
  if (e <= 0) return b;
  return b + ((o - b) / 2) * (1 - cliff(e, x, z)) * abs(1 - 2 * u);
}
// ---- the trail as feet have made it
/** a faint line of boots that leaves it at the goats, where the scrub is open */
export const TRACK = [[-4.6, -26.4], [-3.5, -28.6], [-3.3, -31.2], [-4.6, -33.6], [-6.4, -36.2], [-7.4, -39.0]]; // prettier-ignore
/** where it goes over bare rock and nearly gets lost: [x, z, radius] */
export const BARE = [[15.4, -20.3, 1.9], [-14.2, -27.2, 1.4], [-25.4, -9.6, 1.4]]; // prettier-ignore
/** where a wet spring has taken half of it: [x, z, radius, depth] */
export const WASHED = [[23.0, -18.35, 1.5, 0.5], [13.9, 16.6, 1.2, 0.35], [-8.9, -15.9, 1.1, 0.3]]; // prettier-ignore
/** level places, where things stand: the bowl, the hut, the summit, the small tent */
const QUIET = [[-3.5, 7.5, 5.2], [-9.4, 9.4, 3.6], [-26.6, 1.6, 4], [-28.2, -25.6, 2.2], [-25.6, 17.5, 2.4]]; // prettier-ignore
/** 0 in the camp, 1 where nobody sweeps */
export const wild = (x, z) => {
  let k = max(smooth((22.2 - x) / 2), smooth((-2.4 - z) / 2.4));
  for (const [a, b, r] of QUIET) if (abs(x - a) < r + 1.6 && abs(z - b) < r + 1.6) k = min(k, smooth((hypot(x - a, z - b) - r) / 1.6)); // prettier-ignore
  return k;
};
/** how far outside the trodden line, less than 0 on it, 3 where there is none. Never the same width for two steps; in the camp wider and flatter */
export function trodden(x, z) {
  const t = trailAt(x, z),
    c = z < -25 && z > -40 && x < -2 && x > -9;
  if (!t && !c) return 3;
  const k = wild(x, z);
  let e = t ? t[0] + 0.22 * wave(x, z, 1.7, 3) - 0.92 * (1 - k) - k * (0.46 + 0.2 * wave(x, z, 1.3, 5)) - (0.24 - 0.11 * k) * wave(x, z, 3.1, 1) - 0.13 * wave(x, z, 8.5, 2) : 3; // prettier-ignore
  for (const [a, b, r] of BARE) if (abs(x - a) < r && abs(z - b) < r) e += 0.9 * smooth((r - hypot(x - a, z - b)) / 0.8);
  if (c) e = min(e, max(onLine(TRACK, x, z)[0] - 0.2 - 0.12 * wave(x, z, 6, 4), 0.5 * wave(x, z, 3.3, 8) - 0.1));
  return min(3, e);
}
/** hummocks, the worn rut, and what the boots have pushed up beside it */
export function relief(x, z, d = trailAt(x, z)?.[0] ?? 9) {
  const k = wild(x, z);
  if (!k || x > 46 || x < -34 || z > 27 || z < -56) return 0;
  let y = 0.1 * wave(x, z, 1.4, 6) + 0.06 * wave(x, z, 3.6, 2);
  if (d < 1.5) y += 0.08 * smooth((1.5 - d) / 0.5) - 0.24 * smooth((0.95 - d) / 0.7);
  for (const [a, b, r, h] of WASHED) if (abs(x - a) < r * 1.4 && abs(z - b) < r * 1.4) y -= h * smooth((r - hypot((x - a) * 1.5, (z - b) * 0.8)) / 0.8); // prettier-ignore
  return k * y;
}
/** the height of the ground. s, k, f: S there, the side of the step, how far from the next floor, if one knows them already */
export function height(x, z, s = lerp(S, x, z), k = floor(s), f = lerp(FREE, x, z)) {
  let y = bare(x, z, s, clamp(k, 0, H.length - 1), f);
  const press = (d, h, over) => { if (d < over) y = h + (y - h) * smooth(d / over); }; // prettier-ignore
  if (z < -31 && z > -56 && x > -16 && x < 6) press(gully(x, z), slopeY(x, z), 1.7);
  const [n, m] = snowAt(x, z);
  if (n < 1.6) press(n, m, 1.6);
  const t = trailAt(x, z);
  // wide enough for two; beside the snow it stays narrow, the run down keeps its shape
  const w0 = 0.8 + 0.45 * smooth((n - 0.6) / 1.4);
  if (t && t[0] < w0 + 1.5) press(t[0] - w0, t[1], 1.5);
  // water only digs: where a face of rock falls away under the lip of a creek, nothing is filled up
  const [e, b] = wet(x, z),
    w = e < 0.24 && y > b ? smooth((e + 0.28) / 0.52) : 1;
  if (n > 0) y += relief(x, z, t ? t[0] : 9) * smooth(n) * w;
  return w < 1 ? b + (y - b) * w : y;
}
export const ground = (x, z) => height(x, z);
export { FREE, smooth, clamp, abs, PI, cos };
