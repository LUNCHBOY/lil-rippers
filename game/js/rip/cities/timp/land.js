// Draws the mountain (beds.js) and makes it solid, both from the same corners. Pure, runs in node.
//
// The ground is a plain net with a corner every half metre, and every metre where nobody gets to. Only where S crosses a whole number a triangle is cut in two, and when the two sides
// are not equally high there, a face of rock stands between them. What the ground looks like is not decided here: paint.js finds that out for every
// point of the picture. So the colours of this skin are none: [2, scree 0..1, 0] is ground, [3, how far up the face 0..1, its height / 8 m] is rock.
import { CELL, X0, Z0, NX, NZ, S as SKIN, FREE, node, lerp, height, chute, snowAt, facet } from './beds.js';
import { EDGE } from './plan.js';
import { gap, skin as cave } from './cave.js';
const { floor, max, min, hypot, abs, sin, PI } = Math;
/** A polygon cut in two at S = k: [the part below, the part above, the two corners of the cut]. on(e, k): the corner on the side e of a triangle */
function split(P, k, on) {
  const lo = [], hi = [], cut = []; // prettier-ignore
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], p = a.s < k, q = b.s < k; // prettier-ignore
    (p ? lo : hi).push(a);
    if (p !== q) {
      const m = on(a.e || b.e || (a.q < b.q ? [a.q, b.q] : [b.q, a.q]), k);
      lo.push(m), hi.push(m), cut.push(m);
    }
  }
  return [lo.length > 2 ? lo : null, hi.length > 2 ? hi : null, cut.length === 2 ? cut : null];
}
/** is it near enough to where one can walk that it has to be solid */
const REACH = 3;
const inside = (x, z) => {
  let odd = false, d = 1e9; // prettier-ignore
  for (let i = 0, j = EDGE.length - 1; i < EDGE.length; j = i++) {
    const [ax, az] = EDGE[j], [bx, bz] = EDGE[i], dx = bx - ax, dz = bz - az; // prettier-ignore
    if (bz > z !== az > z && x < ((ax - bx) * (z - bz)) / (az - bz) + bx) odd = !odd;
    const t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    d = min(d, hypot(ax + dx * t - x, az + dz * t - z));
  }
  return odd || d < REACH;
};
/** the rows of a face of rock: how far up */
const ROWS = [0, 0.2, 0.46, 0.74, 1];
/** squares of 8 by 8 meshes, 4 m: what is solid is kept in these, so that a foot asks only a few triangles */
const B = 8,
  BX = Math.ceil((NX - 1) / B),
  BZ = Math.ceil((NZ - 1) / B);
export function land(out) {
  const g = out.mesh({ m: 'ground' }),
    base = g.p.length / 3,
    N = NX * NZ,
    S = SKIN.slice(),
    y = new Float64Array(N),
    nn = new Float64Array(N * 3),
    cutUp = new Uint8Array(N), // meshes that a face of rock goes through
    more = [], // corners that lie on a cut: x y z, and the normal
    cuts = new Map(), // the same corners by the side they lie on: two triangles share each
    // where the caves come out the skin has holes
    hole = (...L) => {
      let x = 0, y = 0, z = 0; // prettier-ignore
      for (const p of L) { if (gap(...p)) return true; (x += p[0]), (y += p[1]), (z += p[2]); } // prettier-ignore
      return gap(x / L.length, y / L.length, z / L.length);
    },
    /** A four-cornered piece of a face, L R along its foot. Where a cave comes out only as much of it is left out as must be: it goes in sixteen, [corners, [how far up]] */
    left = (P) => {
      if (!hole(...P)) return [[P, [0, 0, 1, 1]]];
      const at = (u, v) => [0, 1, 2].map((k) => (P[0][k] * (1 - u) + P[1][k] * u) * (1 - v) + (P[3][k] * (1 - u) + P[2][k] * u) * v), T = []; // prettier-ignore
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const [u, U, v, V] = [i / 4, (i + 1) / 4, j / 4, (j + 1) / 4], Q = [at(u, v), at(U, v), at(U, V), at(u, V)]; if (!hole(...Q)) T.push([Q, [v, v, V, V]]); } // prettier-ignore
      return T;
    },
    solid = Array.from({ length: BX * BZ }, (_, v) => (inside(X0 + ((v % BX) + 0.5) * B * CELL, Z0 + (floor(v / BX) + 0.5) * B * CELL) ? { rock: [], earth: [], snow: [] } : null)); // prettier-ignore
  // Which corners there are. Along a seam between the fine and the wide net the corners in the middle lie on the line between their neighbours
  const fine = (u, v) => u >= 0 && v >= 0 && u < BX && v < BZ && solid[v * BX + u],
    used = new Uint8Array(N); // 1 a corner, 2 one on a seam
  for (let j = 0; j < NZ; j++)
    for (let i = 0; i < NX; i++) {
      const q = node(i, j), u = floor(i / B), v = floor(j / B), a = i % B ? 0 : 1, b = j % B ? 0 : 1; // prettier-ignore
      let f = 0, all = 0; // prettier-ignore
      for (let s = 0; s <= a; s++) for (let t = 0; t <= b; t++) if (u - s >= 0 && v - t >= 0 && u - s < BX && v - t < BZ) all++, (f += fine(u - s, v - t) ? 1 : 0); // prettier-ignore
      const odd = i & 1 || j & 1;
      if (odd && !f) continue;
      used[q] = odd && f < all ? 2 : 1;
      if (used[q] === 1) y[q] = height(X0 + i * CELL, Z0 + j * CELL, S[q], floor(S[q]), FREE[q]);
    }
  for (let q = 0; q < N; q++) if (used[q] === 2) { const e = (q % NX) & 1 ? 1 : NX; (y[q] = (y[q - e] + y[q + e]) / 2), (S[q] = (S[q - e] + S[q + e]) / 2); } // prettier-ignore
  const box = (i, j) => solid[floor(j / B) * BX + floor(i / B)],
    kind = (x, z) => (snowAt(x, z)[0] < 0 ? 'snow' : 'earth');
  /** a whole triangle of the net: only its three numbers. The light falls on its corners as on the slope between them */
  const whole = (a, b, c, i, j) => {
    if (hole(...[a, b, c].map((q) => [X0 + (q % NX) * CELL, y[q], Z0 + floor(q / NX) * CELL]))) return void (cutUp[node(i, j)] = 1);
    const ay = y[a], bx = ((b % NX) - (a % NX)) * CELL, bz = (floor(b / NX) - floor(a / NX)) * CELL, by = y[b] - ay, cx = ((c % NX) - (a % NX)) * CELL, cz = (floor(c / NX) - floor(a / NX)) * CELL, cy = y[c] - ay, nx = by * cz - bz * cy, ny = bz * cx - bx * cz, nz = bx * cy - by * cx; // prettier-ignore
    a *= 3, b *= 3, c *= 3; // prettier-ignore
    nn[a] += nx, nn[a + 1] += ny, nn[a + 2] += nz, nn[b] += nx, nn[b + 1] += ny, nn[b + 2] += nz, nn[c] += nx, nn[c + 1] += ny, nn[c + 2] += nz; // prettier-ignore
    g.i.push(a / 3, b / 3, c / 3);
  };
  /** a piece of ground of the bed k that a cut has left over */
  const lay = (P, k, i, j) => {
    const ids = P.map((c) => c.q ?? (c.s > k ? c.lo : c.hi)),
      w = P.map((c, e) => (c.q === undefined ? more[ids[e] - N] : [c.x, y[c.q], c.z])),
      to = box(i, j)?.[kind(P[0].x, P[0].z)];
    for (let e = 1; e < P.length - 1; e++) {
      const [a, b, c] = [w[0], w[e], w[e + 1]],
        n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])]; // prettier-ignore
      if (hypot(...n) < 1e-7 || hole(a, b, c)) continue;
      for (const q of [ids[0], ids[e], ids[e + 1]]) for (let v = 0; v < 3; v++) q < N ? (nn[q * 3 + v] += n[v]) : (more[q - N][3 + v] += n[v]); // prettier-ignore
      g.i.push(ids[0], ids[e], ids[e + 1]);
      to?.push(a, b, c);
    }
  };
  /** the points of a face from its foot to its lip over one corner of the cut. It leans back, and it is broken in large pieces */
  const column = (x, z, lo, hi) => {
    const h = hi - lo, e = 0.7; // prettier-ignore
    if (h < 0.004) return ROWS.map((t) => [x, lo + h * t, z]);
    const gx = lerp(SKIN, x - e, z) - lerp(SKIN, x + e, z),
      gz = lerp(SKIN, x, z - e) - lerp(SKIN, x, z + e),
      l = hypot(gx, gz) || 1;
    // from the top down: no plane hangs over the one below it, or somebody's head is in the rock
    let out = 0;
    return [...ROWS].reverse().map((t) => {
      const v = lo + h * t, r = min(0.85, 0.13 * h) * (1 - t) + min(0.6, 0.2 * h) * facet(x + v * 0.5, z - v * 0.6, 1.9, 7) * sin(PI * min(1, t + 0.12)); // prettier-ignore
      out = max(out, r);
      const X = x + (gx / l) * out, Z = z + (gz / l) * out; // prettier-ignore
      return [X, t ? v : max(lo - 2.6, min(lo, height(X, Z))) - 0.24, Z]; // its foot goes down into the ground where it stands
    }).reverse(); // prettier-ignore
  };
  const on = (e, k) => {
    const w = e[1] - e[0], key = (e[0] * 6 + (w === 1 ? 0 : w === NX ? 1 : w === NX + 1 ? 2 : w === 2 ? 3 : w === 2 * NX ? 4 : 5)) * 16 + k; // prettier-ignore
    let c = cuts.get(key);
    if (c) return c;
    const [a, b] = e, t = (k - S[a]) / (S[b] - S[a]), x = X0 + CELL * ((a % NX) + ((b % NX) - (a % NX)) * t), z = Z0 + CELL * (floor(a / NX) + (floor(b / NX) - floor(a / NX)) * t), f = lerp(FREE, x, z), lo = height(x, z, k, k - 1, f), hi = height(x, z, k, k, f); // prettier-ignore
    c = { e, s: k, x, z, h: hi - lo, col: column(x, z, lo, hi), lo: N + more.length, hi: N + more.length + 1 };
    more.push([x, lo, z, 0, 0, 0], [x, hi, z, 0, 0, 0]);
    cuts.set(key, c);
    return c;
  };
  const faces = [];
  for (let j = 0; j < NZ - 1; j++)
    for (let i = 0; i < NX - 1; i++) {
      let n = 1;
      if (!solid[floor(j / B) * BX + floor(i / B)]) {
        if (i & 1 || j & 1 || i + 2 >= NX || j + 2 >= NZ) continue;
        n = 2;
      }
      const id = [node(i, j), node(i, j + n), node(i + n, j + n), node(i + n, j)];
      for (const T of [[id[0], id[1], id[2]], [id[0], id[2], id[3]]]) {
        const top = max(S[T[0]], S[T[1]], S[T[2]]);
        let k = floor(min(S[T[0]], S[T[1]], S[T[2]]));
        if (k + 1 > top) {
          whole(...T, i, j);
          continue;
        }
        cutUp[id[0]] = 1;
        let P = T.map((q) => ({ q, s: S[q], x: X0 + (q % NX) * CELL, z: Z0 + floor(q / NX) * CELL }));
        for (; k + 1 <= top && P; k++) {
          const [lo, hi, cut] = split(P, k + 1, on);
          if (lo) lay(lo, k, i, j);
          if (cut) {
            const [a, b] = cut, h = max(a.h, b.h); // prettier-ignore
            if (h > 0.004) {
              // which way round: its light side looks to the piece below it
              const x = lo.reduce((n, p) => n + p.x, 0) / lo.length - a.x, z = lo.reduce((n, p) => n + p.z, 0) / lo.length - a.z; // prettier-ignore
              faces.push(z * (b.x - a.x) - x * (b.z - a.z) > 0 ? [a.col, b.col, h, i, j] : [b.col, a.col, h, i, j]);
            }
          }
          P = hi;
        }
        if (P) lay(P, k, i, j);
      }
    }
  // ---- the net
  const at0 = new Int32Array(N + more.length).fill(-1);
  let count = 0;
  for (let q = 0; q < N; q++) {
    if (!used[q]) continue;
    at0[q] = count++;
    const x = X0 + (q % NX) * CELL, z = Z0 + floor(q / NX) * CELL, l = hypot(nn[q * 3], nn[q * 3 + 1], nn[q * 3 + 2]) || 1; // prettier-ignore
    out.vert(g, [x, y[q], z], [nn[q * 3] / l, nn[q * 3 + 1] / l || 1, nn[q * 3 + 2] / l], [2, chute(x, z), 0]);
  }
  for (let q = 0; q < more.length; q++) at0[N + q] = count++;
  for (let k = 0; k < g.i.length; k++) g.i[k] = base + at0[g.i[k]];
  for (const [x, v, z, a, b, c] of more) { const l = hypot(a, b, c) || 1; out.vert(g, [x, v, z], [a / l, b / l || 1, c / l], [2, chute(x, z), 0]); } // prettier-ignore
  // what a foot feels: as large pieces as lie within 2 cm of the ground one sees
  const even = (i, j, n) => {
    for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) if (cutUp[node(i + u, j + v)]) return false;
    const [a, b, c, d] = [node(i, j), node(i, j + n), node(i + n, j + n), node(i + n, j)].map((q) => y[q]);
    for (let v = 0; v <= n; v++)
      for (let u = 0; u <= n; u++) {
        const s = u / n, t = v / n, e = s < t ? a + (b - a) * t + (c - b) * s : a + (d - a) * s + (c - d) * t; // prettier-ignore
        if (abs(y[node(i + u, j + v)] - e) > 0.02) return false;
      }
    return true;
  };
  const feel = (L, i, j, n) => {
    if (i >= NX - 1 || j >= NZ - 1) return;
    const fits = i + n < NX && j + n < NZ;
    if (n === 1 ? cutUp[node(i, j)] : !fits || !even(i, j, n)) {
      if (n > 1) for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) feel(L, i + (u * n) / 2, j + (v * n) / 2, n / 2); // prettier-ignore
      else for (const T of [[[0, 0], [0, 1], [1, 1]], [[0, 0], [1, 1], [1, 0]]]) { const q = T.map(([u, v]) => node(i + u, j + v)); if (floor(min(...q.map((e) => S[e]))) + 1 > max(...q.map((e) => S[e]))) { const w = T.map(([u, v]) => at(i + u, j + v)); if (!hole(...w)) L.earth.push(...w); } } // prettier-ignore
      return;
    }
    const [a, b, c, d] = [at(i, j), at(i, j + n), at(i + n, j + n), at(i + n, j)];
    L[kind(X0 + (i + n / 2) * CELL, Z0 + (j + n / 2) * CELL)].push(a, b, c, a, c, d);
  };
  const at = (i, j) => [X0 + i * CELL, y[node(i, j)], Z0 + j * CELL];
  solid.forEach((L, v) => L && feel(L, (v % BX) * B, floor(v / BX) * B, B));
  // ---- the rock: every plane has its own light
  for (const [L, R, h, i, j] of faces) {
    const w = h < 1.1 ? 2 : 1; // a low one is one break, a high one two
    for (let r = 0; r < 4; r += w) {
      const P = [L[r], R[r], R[r + w], L[r + w]],
        d = [0, 1, 2].map((k) => P[2][k] - P[0][k]),
        f = [0, 1, 2].map((k) => P[3][k] - P[1][k]),
        n = [d[1] * f[2] - d[2] * f[1], d[2] * f[0] - d[0] * f[2], d[0] * f[1] - d[1] * f[0]],
        l = hypot(...n);
      if (l < 1e-6) continue;
      const m = n.map((v) => v / l);
      if (w === 2 && !hole(...P)) {
        // beside a high one the corners between are not on a line: a low one takes them along, or one looks through between the two
        const bent = (K) => hypot(...[0, 1, 2].map((k) => K[r + 1][k] - K[r][k] - ((K[r + 2][k] - K[r][k]) * (ROWS[r + 1] - ROWS[r])) / (ROWS[r + 2] - ROWS[r]))) > 0.004; // prettier-ignore
        const q = [[L, r], [R, r], ...(bent(R) ? [[R, r + 1]] : []), [R, r + 2], [L, r + 2], ...(bent(L) ? [[L, r + 1]] : [])].map(([K, e]) => out.vert(g, K[e], m, [3, ROWS[e], h / 8])); // prettier-ignore
        for (let k = 1; k < q.length - 1; k++) g.i.push(q[0], q[k], q[k + 1]);
        continue;
      }
      for (const [Q, V] of left(P)) {
        const q = Q.map((p, k) => out.vert(g, p, m, [3, ROWS[r] + (ROWS[r + w] - ROWS[r]) * V[k], h / 8]));
        g.i.push(q[0], q[1], q[2], q[0], q[2], q[3]);
      }
    }
    const to = h > 0.01 && box(i, j)?.rock;
    if (to) for (let r = 0; r < 4; r += h < 0.8 ? 4 : w) { const u = r + (h < 0.8 ? 4 : w); for (const [[a, b, c, d]] of left([L[r], R[r], R[u], L[u]])) to.push(a, b, c, a, c, d); } // prettier-ignore
  }
  for (const L of solid)
    for (const s in L || {}) {
      if (!L[s].length) continue;
      const v = [], ix = [], known = new Map(); // prettier-ignore
      for (const p of L[s]) { const k = Math.round(p[0] * 500) * 1e6 + Math.round(p[2] * 500) + p[1] * 1e-3; let q = known.get(k); if (q === undefined) known.set(k, (q = v.length)), v.push(p); ix.push(q); } // prettier-ignore
      out.skin(v, ix, { s });
    }
}
