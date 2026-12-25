// How high the land lies, for the eye, the feet and the boats alike, and where reeds stand. Pure, runs in node. Both banks are level; between them the bed
// of the river, hip deep, with sandbanks in it.
import { dice } from '../kit/draw.js';
const { sin, max, min, hypot, floor } = Math,
  soft = (v) => ((v = max(0, min(1, v))), v * v * (3 - 2 * v));
/** how high the water stands, and how deep the bed lies under it at its deepest */
export const WATER = -0.45,
  DEPTH = 0.72;
/** where the banks meet the water, x at z: Zambia's in the east, Angola's in the west */
export const shoreE = (z) => -1.5 + 0.9 * sin(z * 0.21 + 0.6) + 0.45 * sin(z * 0.47),
  shoreW = (z) => -25 + sin(z * 0.17 + 2) + 0.5 * sin(z * 0.41 + 1);
/** sandbanks: [x, z, half length, half width, how high its back is] */
export const BARS = [
  [-12.4, -16.6, 9.6, 3.3, -0.22],
  [-14.6, 5.0, 3.1, 1.7, -0.27],
  [-21.6, -9.4, 1.9, 1.3, -0.33],
];
export function landAt(x, z) {
  const e = shoreE(z),
    w = shoreW(z),
    into = min(e - x, x - w);
  if (into <= 0) return WATER * (1 - soft(-into / 3.1)); // the bank comes up from the water's edge
  let y = WATER - DEPTH * soft((into + 0.6) / 5.4) + DEPTH * soft(0.6 / 5.4) * (1 - soft(into / 1.5));
  for (const [a, b, l, r, h] of BARS) {
    const q = hypot((x - a) / l, (z - b) / r);
    if (q < 1.35) y += (h - y) * soft((1.35 - q) / 0.72);
  }
  return y;
}
/** how much water stands there, 0 on land */
export const deepAt = (x, z) => max(0, WATER - landAt(x, z));
// ---- reeds: a grid of half metres. 0 open, else how tall they stand
const K = 0.5,
  X0 = -44,
  Z0 = -27,
  NX = 98,
  NZ = 110;
/** the narrow way through the papyrus in the south, and how wide it is */
export const WAY = [[-6.4, 9.6], [-6.2, 13.2], [-7.6, 16.4], [-10.6, 18.4], [-14.0, 17.4], [-15.4, 14.6], [-17.6, 13.4], [-20.0, 14.6], [-21.0, 12.4], [-19.8, 9.6]]; // prettier-ignore
const WIDE = 1.55,
  toWay = (x, z) => {
    let d = 99;
    for (let i = 0; i < WAY.length - 1; i++) {
      const [a, b] = WAY[i],
        [c, e] = WAY[i + 1],
        t = max(0, min(1, ((x - a) * (c - a) + (z - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2)));
      d = min(d, hypot(x - a - (c - a) * t, z - b - (e - b) * t));
    }
    return d;
  };
/** single stands of them along the banks: x, z, half sizes, height */
const TUFTS = [
  [-3.4, -3.3, 0.9, 1.0, 1.8],
  [-2.6, 6.9, 0.8, 0.9, 1.5],
  [-3.2, -8.9, 0.8, 0.9, 1.7],
  [-24.2, -7.0, 1.0, 1.9, 1.8],
  [-24.0, 7.8, 1.2, 2.3, 2.1],
  [-24.6, -12.6, 0.8, 0.8, 1.5],
  [-11.7, 5.4, 0.7, 0.9, 1.6],
  [-0.3, 12.3, 0.7, 0.8, 1.6],
  [-0.9, 19.6, 1.8, 1.4, 1.9],
  // the tall grass in both corners of the north: elephants come out of it
  [3.0, -21.9, 4.2, 1.3, 2.5],
  [-33.0, -20.3, 8.2, 1.9, 2.4],
];
let grid;
function sow() {
  const r = dice(41),
    g = new Float32Array(NX * NZ);
  for (let j = 0; j < NZ; j++)
    for (let i = 0; i < NX; i++) {
      const x = X0 + (i + 0.5) * K,
        z = Z0 + (j + 0.5) * K,
        n = 0.5 * sin(x * 0.9 + z * 0.4) + 0.5 * sin(z * 1.3 - x * 0.5),
        e = shoreE(z),
        w = shoreW(z);
      let h = 0;
      if (x < e + 0.9 && x > w - 0.9) {
        // the south: closed but for the narrow way. The north: closed behind the ford
        if (z > 11.7 + 0.5 * n && toWay(x, z) > WIDE + 0.25 * n) h = 2.35 + 0.35 * n;
        if (z < -20.6 + 0.35 * n) h = 2.5 + 0.35 * n;
      }
      // before the hide it is open: one looks from there over the whole river
      if (x < -0.9 && x > -11.8 && z < 17.6 + 0.5 * (x + 0.9)) h = 0;
      for (const [a, b, l, m, t] of TUFTS) if (hypot((x - a) / l, (z - b) / m) < 1 + 0.12 * n) h = max(h, t + 0.2 * n);
      g[j * NX + i] = h && h + (r() - 0.5) * 0.12;
    }
  return g;
}
/** how tall the reeds stand there, 0: none */
export function reedAt(x, z) {
  grid ||= sow();
  const i = floor((x - X0) / K),
    j = floor((z - Z0) / K);
  return i < 0 || j < 0 || i >= NX || j >= NZ ? 0 : grid[j * NX + i];
}
/** f(x0, x1, z0, z1) for blocks that cover all reeds without overlapping */
export function reedBlocks(f) {
  grid ||= sow();
  const open = new Map();
  for (let j = 0; j <= NZ; j++) {
    const runs = new Map();
    if (j < NZ)
      for (let i = 0; i < NX;) {
        if (!grid[j * NX + i]) {
          i++;
          continue;
        }
        const a = i;
        while (i < NX && grid[j * NX + i]) i++;
        runs.set(a + ' ' + i, [a, i]);
      }
    for (const [k, b] of open) if (!runs.has(k)) f(X0 + b[0] * K, X0 + b[1] * K, Z0 + b[2] * K, Z0 + j * K), open.delete(k); // prettier-ignore
    for (const [k, [a, b]] of runs) if (!open.has(k)) open.set(k, [a, b, j]);
  }
}
/** the inside of them, half a metre behind their edge: runs along x. What stands before it is drawn as stalks */
export function reedCore(f) {
  grid ||= sow();
  const at = (i, j) => i >= 0 && j >= 0 && i < NX && j < NZ && grid[j * NX + i] > 0,
    core = (i, j) => [-1, 0, 1].every((a) => [-1, 0, 1].every((b) => at(i + a, j + b)));
  for (let j = 0; j < NZ; j++)
    for (let i = 0; i < NX; i++) {
      if (!core(i, j)) continue;
      const a = i;
      while (core(i, j)) i++;
      f(X0 + a * K, X0 + i * K, Z0 + j * K, Z0 + (j + 1) * K);
    }
}
/** the solid skin of land and river bed: a net where it is not level, plates elsewhere */
export function bed(out, x0, x1, z0, z1) {
  const k = 1,
    level = (x, z) => [0, 0.5, 1].every((u) => [0, 0.5, 1].every((v) => landAt(x + u * k, z + v * k) > -1e-3)),
    v = [],
    ix = [];
  for (let z = z0; z < z1; z += k) {
    let run = null;
    const end = (x) => run !== null && (out.hardBox([(run + x) / 2, -0.25, z + k / 2], [x - run, 0.5, k], { s: 'sand' }), (run = null)); // prettier-ignore
    for (let x = x0; x < x1; x += k) {
      if (level(x, z)) {
        run ??= x;
        continue;
      }
      end(x);
      const n = v.length;
      for (const [a, b] of [[x, z], [x + k, z], [x + k, z + k], [x, z + k]]) v.push([a, landAt(a, b), b]); // prettier-ignore
      ix.push(n, n + 2, n + 1, n, n + 3, n + 2);
    }
    end(x1);
  }
  out.skin(v, ix, { s: 'sand' });
}
/** what one sees of it, out to the horizon: painted by land.js, which takes the place of the material called 'land' */
export function sheet(out) {
  const far = [36, 44, 58, 80, 115, 170, 260, 420, 700],
    X = far.map((v) => -v - 16).reverse(),
    Z = far.map((v) => -v + 8).reverse(),
    g = out.mesh({ m: 'land' });
  for (let x = -46; x <= -27.9; x += 3) X.push(x);
  for (let x = -27.4; x <= -18; x += 0.55) X.push(x);
  for (let x = -17.2; x <= -8; x += 0.9) X.push(x);
  for (let x = -7.2; x <= 3; x += 0.55) X.push(x);
  for (let x = 4; x <= 31; x += 3) X.push(x);
  X.push(...far);
  for (let z = -26; z <= 26.1; z += 0.65) Z.push(z);
  Z.push(...far.map((v) => v - 6));
  const n = X.length;
  for (const z of Z)
    for (const x of X) {
      const a = landAt(x + 0.15, z) - landAt(x - 0.15, z),
        b = landAt(x, z + 0.15) - landAt(x, z - 0.15),
        l = hypot(a, 0.3, b);
      out.vert(g, [x, landAt(x, z), z], [-a / l, 0.3 / l, -b / l], [0.72, 0.5, 0.26]);
    }
  for (let j = 0; j < Z.length - 1; j++)
    for (let i = 0; i < n - 1; i++) {
      const a = j * n + i;
      g.i.push(a, a + n + 1, a + 1, a, a + n, a + n + 1);
    }
}
