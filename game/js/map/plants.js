// Where the lumps and boughs of a painted plant are, so that a ball can hit them. paint/foliage.js draws the plant; this repeats its first
// few throws of the dice, in the same order. If GROW.bush changes there, change it here. Clumps and trees are laid out here for both.
const { sin, cos, min, max, sqrt, round, imul } = Math;
/** the same dice as paint/brush.js, which the tests cannot load because it needs a browser */
const dice = (seed) => {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = imul(a ^ (a >>> 15), 1 | a);
    t = (t + imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
/** does a triangle lie well inside this lump? Lumps are uneven, so its skin does not count. Such triangles are never seen */
export const inside = ([e, w], tri) => tri.every((p) => ((p[0] - e[0]) / w[0]) ** 2 + ((p[1] - e[1]) / w[1]) ** 2 + ((p[2] - e[2]) / w[2]) ** 2 < 0.66); // prettier-ignore
/** a clump of leaves of a given size: one heart and a few smaller lumps leaning out of it, so its outline is a cloud and not a ball. A tall or
 * pointed one is a few lumps on top of each other. paint/foliage.js draws exactly these. o: { at, r, flat, taper, rag, seed } */
export function clumpOf(o) {
  const q = dice(o.seed * 131 + 17),
    { r, flat = 1, taper = 0, rag = 0 } = o,
    [x, y, z] = o.at,
    slim = (v) => 1 - taper * (v * 0.5 + 0.5),
    lumps = [];
  if (taper > 0.2 || flat > 1.4) {
    const n = max(3, min(5, round(flat * 2.2)));
    for (let i = 0; i < n; i++) {
      const v = -0.62 + (1.3 * i) / (n - 1),
        w = r * slim(v) * (flat > 1.4 ? sqrt(max(0.2, 1 - v * v * 0.8)) : 1 - 0.28 * v * v) * (0.94 + q() * 0.1),
        h = ((r * flat) / n) * 1.45;
      lumps.push([[x + (q() - 0.5) * r * 0.06, y + v * r * flat, z + (q() - 0.5) * r * 0.06], [w, h, w]]);
    }
    return lumps;
  }
  const few = r < 0.15 || (flat < 0.6 && r < 0.3) || o.far,
    k = few ? 0.98 : 0.86;
  lumps.push([[x, y, z], [r * k, r * k * flat, r * k]]);
  if (few) return lumps;
  const n = r < 0.4 ? 3 : 5,
    t = q() * 6.283;
  for (let i = 0; i < n; i++) {
    const a = t + (i / n) * 6.283 + (q() - 0.5) * 0.7,
      s = r * (0.5 + q() * 0.14 + rag * 0.3),
      out = r * (0.5 + q() * 0.08 + rag * 0.5);
    lumps.push([[x + cos(a) * out, y + r * flat * ((i % 2 ? 0.34 : -0.12) + (q() - 0.5) * 0.2), z + sin(a) * out], [s, s * (0.35 + 0.6 * min(flat, 1)), s]]); // prettier-ignore
  }
  return lumps;
}
/** a tree as one sees it from below too: a ring of lumps with air between them, each on a bough of its own that leaves the trunk under the leaves,
 * and over the gap in the middle a smaller ring and a cap. low: how many are in the first ring. paint/foliage.js draws exactly these */
export function treeOf(o) {
  const r = dice(o.seed * 131 + 17),
    [w, H, d] = o.size || [3.2, 5, 3],
    [x, y, z] = o.at,
    crownH = min(H * 0.68, w * 1.15),
    top = y + H - crownH / 2,
    tilt = [(r() - 0.5) * w * 0.14, (r() - 0.5) * d * 0.14],
    t = max(0.07, H * 0.026),
    foot = [x, y - 0.1, z],
    fork = [x + tilt[0], top - crownH * 0.4, z + tilt[1]],
    n = max(4, min(10, round(w * 1.9))),
    low = n < 6 ? 3 : n < 8 ? 4 : 5,
    turn = r() * 6.283,
    lumps = [],
    limbs = [[foot, fork, t * 1.5, t]];
  for (let i = 0; i < n; i++) {
    const first = i < low,
      k = first ? low : n - low - 1, // how many share this ring
      cap = i === n - 1,
      a = turn + ((i - (first ? 0 : low - 0.5)) / max(k, 1)) * 6.283 + (r() - 0.5) * 0.5,
      q = cap ? 0.03 : first ? 0.29 + r() * 0.03 : 0.16,
      s = (cap ? 0.24 : first ? [0.25, 0.225, 0.205][low - 3] : 0.22) * (0.93 + r() * 0.14),
      v = cap ? 0.27 : (first ? -0.25 : 0.05) + (r() - 0.5) * 0.14,
      c = [x + tilt[0] + cos(a) * q * w, top + v * crownH, z + tilt[1] + sin(a) * q * d];
    lumps.push([c, [w * s, crownH * (first ? 0.2 : 0.23), d * s]]);
    if (cap) limbs.push([fork, c, t, t * 0.4]);
    if (!first) continue;
    const g = 0.84 + 0.03 * i,
      from = foot.map((e, j) => e + (fork[j] - e) * g),
      bend = from.map((e, j) => e + (c[j] - e) * (j === 1 ? 0.47 : 0.54));
    limbs.push([from, bend, t * 0.72, t * 0.44], [bend, c, t * 0.44, t * 0.2]);
  }
  return { lumps, limbs, low, mid: [x, top - crownH * 0.2, z] };
}
/** o: { kind: 'bush' | 'tree' | 'clump', at, size, seed }. Gives { lumps: [[middle, radii]], limbs: [[from, to, radius, radius]] } */
export function limbsOf(o) {
  if (o.kind === 'clump') return { lumps: clumpOf(o), limbs: [] };
  const r = dice(o.seed * 131 + 17),
    [x, y, z] = o.at,
    lumps = [],
    limbs = [];
  if (o.kind === 'bush') {
    const [w, h, d] = o.size,
      n = max(3, min(9, round((w * d) ** 0.5 * 2.6)));
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + r(),
        q = sqrt(i / n) * 0.62,
        s = 0.62 + r() * 0.3 - q * 0.2,
        hh = h * (0.5 + 0.16 * r()) * (1 - q * 0.45);
      lumps.push([
        [x + cos(a) * q * w * 0.5, y + hh * 0.86, z + sin(a) * q * d * 0.5],
        [w * 0.36 * s * 1.3, hh, d * 0.36 * s * 1.3],
      ]);
    }
  } else if (o.kind === 'tree') {
    return treeOf(o);
  } else {
    // a pine: skirts of boughs on a mast, without the few centimetres each skirt is off the middle
    const [w, H, d] = o.size,
      n = max(4, min(8, round((H / w) * 1.9)));
    limbs.push([[x, y - 0.1, z], [x, y + H * 0.8, z], H * 0.024, H * 0.006]);
    for (let i = 0; i < n; i++) {
      const v = i / n,
        k = (1 - v) ** 0.9 * (0.92 + 0.16 * ((i * 0.618) % 1)) + 0.06;
      lumps.push([
        [x, y + H * (0.16 + v * 0.8), z],
        [w * 0.5 * k, (H / n) * 0.78, d * 0.5 * k],
      ]);
    }
  }
  return { lumps, limbs };
}
/** a lump as points and corners: what a ball feels, and what the tests look at in place of the dabs of paint */
export function lumpMesh([c, q], far, others = []) {
  const [A, B] = far ? [7, 4] : [10, 6],
    v = [],
    i = [];
  for (let b = 0; b <= B; b++)
    for (let a = 0; a < A; a++) {
      const e = (b / B) * Math.PI,
        t = ((a + (b % 2) / 2) / A) * Math.PI * 2;
      v.push([c[0] + sin(e) * sin(t) * q[0] * 0.97, c[1] + cos(e) * q[1] * 0.97, c[2] + sin(e) * cos(t) * q[2] * 0.97]);
    }
  for (let b = 0; b < B; b++)
    for (let a = 0; a < A; a++) {
      const n = (a + 1) % A,
        [p, r, s, t] = [b * A + a, b * A + n, (b + 1) * A + a, (b + 1) * A + n];
      for (const f of b % 2 ? [[s, r, p], [s, t, r]] : [[s, t, p], [t, r, p]]) if (!others.some((l) => l[0] !== c && inside(l, f.map((j) => v[j])))) i.push(...f); // prettier-ignore
    }
  return { v, i };
}
