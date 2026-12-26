// The red cliff of Leshan. River sandstone: it lies in level layers, some hard and standing out like a shelf, some soft and washed back, broken off in
// large plain faces between upright cracks. Pure, runs in node.
//
//   LAYERS                          the layers of the whole hill, the same at the same height wherever you look: [foot, top, how far out, colour]
//   grid(out, S, nu, nv, o)         any skin S(u, v) -> [x, y, z], u and v 0..1, softly lit, one flat colour for each field. For the Buddha
//   crag(out, pts, o)               a face along [[x, z], ..], as you look at it from left to right. Gives at(u, y) for whatever grows on it
//   fern tuft vines moss boulder    what grows there
import { tone, mix, dice } from '../kit/draw.js';
import { lin } from '../../../map/shape.js';
import { C } from './look.js';
const { sin, cos, abs, min, max, hypot, floor, round, PI } = Math;
/** a number 0..1 that belongs to a place, always the same */
export const hash = (a, b = 0, c = 0) => {
  let n = Math.imul((a * 73856093) | 0, 1) ^ Math.imul((b * 19349663) | 0, 1) ^ Math.imul((c * 83492791) | 0, 1);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
/** soft hills between 0 and 1 over a plane */
export const noise = (x, y, s = 0) => {
  const i = floor(x),
    j = floor(y),
    f = x - i,
    g = y - j,
    a = f * f * (3 - 2 * f),
    b = g * g * (3 - 2 * g),
    h = (p, q) => hash(p + 1000, q + 1000, s + 1);
  return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b;
};
export const LAYERS = (() => {
  const r = dice(17),
    L = [];
  let y = -4;
  for (let i = 0; y < 60; i++) {
    // now and then a thin soft one between two thick hard ones: that is the dark line one sees from far away
    const seam = i % 4 === 3,
      h = seam ? 0.16 + r() * 0.12 : 0.75 + r() * 1.35;
    L.push([y, y + h, seam ? -0.22 : r() * 0.34, seam ? -1 : floor(r() * C.rock.length)]);
    y += h;
  }
  return L;
})();
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  unit = (v) => {
    const l = hypot(...v) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  };
/** o: c(u, v, p, n) or a colour · m · round: u runs once round and closes · hard: [nu, nv] a coarser one to bump into · flip: it looks the other way */
export function grid(out, S, nu, nv, o = {}) {
  const P = [],
    e = 1e-3,
    U = Array.isArray(nu) ? nu : Array.from({ length: nu + 1 }, (_, i) => i / nu),
    V = Array.isArray(nv) ? nv : Array.from({ length: nv + 1 }, (_, i) => i / nv),
    k = o.flip ? -1 : 1,
    g = out.mesh(out.o({ m: 'wall', ...o, c: '#ffffff' }));
  for (const v of V)
    P.push(
      U.map((u) => {
        const p = S(u, v),
          a = S(u + e, v),
          b = S(u - e, v),
          c = S(u, min(1, v + e)),
          d = S(u, max(0, v - e));
        return [p, unit(cross([0, 1, 2].map((i) => a[i] - b[i]), [0, 1, 2].map((i) => c[i] - d[i]))).map((q) => q * k)]; // prettier-ignore
      }),
    );
  for (let j = 0; j < V.length - 1; j++)
    for (let i = 0; i < U.length - 1; i++) {
      const q = [P[j][i], P[j][i + 1], P[j + 1][i + 1], P[j + 1][i]],
        m = [0, 1, 2].map((t) => (q[0][0][t] + q[2][0][t]) / 2),
        c = typeof o.c === 'function' ? o.c((U[i] + U[i + 1]) / 2, (V[j] + V[j + 1]) / 2, m, q[0][1]) : o.c;
      if (!c) continue;
      const l = lin(c),
        w = q.map(([p, n]) => out.vert(g, out.P(...p), out.N(...n), l));
      if (k > 0) g.i.push(w[0], w[1], w[2], w[0], w[2], w[3]);
      else g.i.push(w[0], w[2], w[1], w[0], w[3], w[2]);
    }
  if (!o.hard) return;
  const [hu, hv] = o.hard,
    v = [],
    ix = [];
  for (let j = 0; j <= hv; j++) for (let i = 0; i <= hu; i++) v.push(S(i / hu, j / hv));
  for (let j = 0; j < hv; j++)
    for (let i = 0; i < hu; i++) {
      const a = j * (hu + 1) + i,
        b = a + hu + 1;
      ix.push(a, a + 1, b + 1, a, b + 1, b);
    }
  out.skin(v, ix, { s: o.s || 'rock' });
}
/** the colour of the rock at a place on a face: u metres along it, y */
export const stone = (u, y, k, seed = 1) => {
  if (k < 0) return C.seam;
  let c = C.rock[k];
  const big = noise(u * 0.13 + seed * 7, y * 0.11, 3),
    run = noise(u * 0.55 + seed * 3, y * 0.05, 5),
    q = hash(round(u * 1.7), round(y), seed);
  if (big > 0.66) c = mix(c, C.lichen[floor(q * 3)], 0.62); // where it is old and nobody has touched it
  else if (big < 0.27) c = mix(c, C.fresh, 0.6);
  if (run > 0.74) c = mix(c, C.stain, 0.6); // rain comes down here
  else if (run < 0.2) c = mix(c, C.pale, 0.45);
  return tone(c, (q - 0.5) * 0.09);
};
/**
 * o: y0, y1 · back(y): how far north the whole face has gone at that height (0): it leans · amp: how uneven (1) · w: metres between two cracks, about (1.7) · seed ·
 * top: its upper edge as it is solid
 * keep(x, y, z): false leaves a field out · moss: 0..1 · hard: 0 only drawn · s
 */
export function crag(out, pts, o = {}) {
  const { y0 = 0, y1 = 10, seed = 1, amp = 1, back = () => 0 } = o,
    len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); // prettier-ignore
  const L = len.at(-1),
    way = pts.slice(1).map((p, i) => { const l = len[i + 1] - len[i]; return [(p[0] - pts[i][0]) / l, (p[1] - pts[i][1]) / l]; }), // prettier-ignore
    at = (u) => {
      let i = 0;
      while (i < pts.length - 2 && u > len[i + 1] + 1e-9) i++;
      const s = u - len[i],
        [dx, dz] = way[i],
        // on a corner the way out is between the two faces
        n = u === len[i + 1] && way[i + 1] ? way[i + 1] : u === len[i] && i ? way[i - 1] : way[i],
        nx = -(dz + n[1]) / 2,
        nz = (dx + n[0]) / 2,
        q = nx * nx + nz * nz || 1;
      return [pts[i][0] + dx * s, pts[i][1] + dz * s, nx / q, nz / q];
    },
    // cracks: at every corner, and between them
    U = [0];
  for (let i = 1; i < len.length; i++) {
    const a = len[i - 1],
      n = max(1, round((len[i] - a) / (o.w || 1.7)));
    for (let j = 1; j < n; j++) U.push(a + ((len[i] - a) * (j + 0.34 * (hash(i, j, seed) - 0.5) * 2)) / n);
    U.push(len[i]);
  }
  const R = LAYERS.filter((l) => l[1] > y0 + 0.05 && l[0] < y1 - 0.05).map((l) => [max(y0, l[0]), min(y1, l[1]), l[2], l[3]]), // prettier-ignore
    /** how far out crack i stands in layer j: large plain faces, now and then a broken one */
    far = (i, j) => {
      const u = U[i],
        end = i === 0 || i === U.length - 1 ? (o.ends ?? 1) : 1;
      return (R[j][2] * 0.9 + (noise(u * 0.21 + seed, R[j][0] * 0.16, 9) - 0.5) * 1.3 + (hash(i, j, seed) - 0.5) * 0.22) * amp * 0.62 * end;
    },
    put = (i, y, d) => {
      const [x, z, nx, nz] = at(U[i]),
        e = back(y);
      return [x + nx * d, y, z + nz * d - e];
    },
    m = o.m || 'wall',
    top = o.moss ?? 0.45;
  for (let j = 0; j < R.length; j++) {
    const [a, b, , k] = R[j];
    for (let i = 0; i < U.length - 1; i++) {
      const u = (U[i] + U[i + 1]) / 2,
        d0 = far(i, j),
        d1 = far(i + 1, j),
        p = [put(i, a, d0), put(i + 1, a, d1), put(i + 1, b, d1), put(i, b, d0)];
      if (o.keep && !o.keep(...[0, 1, 2].map((t) => (p[0][t] + p[2][t]) / 2))) continue;
      out.poly(p, { m, c: (o.c || stone)(u, (a + b) / 2, k, seed), s: null });
      if (j === R.length - 1) continue;
      // the shelf between this layer and the next
      const g0 = far(i, j + 1),
        g1 = far(i + 1, j + 1),
        s = (d0 + d1 - g0 - g1) / 2,
        // never crossed over itself
        e0 = s > 0 ? min(d0, g0) : max(d0, g0),
        e1 = s > 0 ? min(d1, g1) : max(d1, g1),
        // all walls have their layers at the same heights: each shelf lies a finger deeper in the rock than its neighbours, or two would fight for one plane
        t = b + (s > 0 ? -1 : 1) * (0.012 + 0.004 * (i % 3) + 0.013 * (o.dip ?? (seed * 7) % 5)),
        q = [put(i, t, d0), put(i + 1, t, d1), put(i + 1, t, e1), put(i, t, e0)];
      if (s > 0) out.poly(q, { m: s > 0.12 ? m : 'thin', c: s > 0.1 && hash(i, j, seed + 4) < top ? (hash(i, j) < 0.5 ? C.moss : C.moss2) : s > 0.05 ? C.pale : C.seam, s: null, two: 1, back: C.seam }); // prettier-ignore
      else out.poly([q[3], q[2], q[1], q[0]], { m: 'thin', c: C.seam, s: null, two: 1, back: C.seam });
    }
  }
  // the dark inside of the rock: where two faces meet nobody looks through to the sky
  for (let j = 0; j < R.length; j++)
    for (let i = 0; i < len.length - 1; i++) {
      const p = [[i, R[j][0]], [i + 1, R[j][0]], [i + 1, R[j][1]], [i, R[j][1]]].map(([k, y]) => { const [x, z, nx, nz] = at(len[k]); return [x - nx * 0.5 * amp, y, z - nz * 0.5 * amp - back(y)]; }); // prettier-ignore
      if (!o.keep || o.keep(...[0, 1, 2].map((t) => (p[0][t] + p[2][t]) / 2))) out.poly(p, { m, c: C.seam, s: null });
    }
  // solid as it is drawn, from crack to crack, and at every height as far out as the rock stands thereabouts: nobody sinks into a layer, and none is a step up
  if (o.hard !== 0) {
    const m = max(1, round((y1 - y0) / 2.4)),
      h = (y1 - y0) / m,
      v = [],
      ix = [];
    for (let j = 0; j <= m; j++)
      for (let i = 0; i < U.length; i++) {
        const y = y0 + h * j;
        v.push(put(i, y, max(...R.map((l, k) => (l[1] > y - h && l[0] < y + h ? far(i, k) : -9)))));
      }
    for (let j = 0; j < m; j++)
      for (let i = 0; i < U.length - 1; i++) {
        const a = j * U.length + i,
          b = a + U.length;
        ix.push(a, a + 1, b + 1, a, b + 1, b);
      }
    out.skin(v, ix, { s: o.s || 'rock' });
  }
  return { L, top: U.map((_, i) => put(i, y1, max(...R.map((l, k) => (l[1] > y1 - 2.4 ? far(i, k) : -9))))), at: (u, y, d = 0.35) => { const [x, z, nx, nz] = at(u); return [x + nx * d * amp, y, z + nz * d * amp - back(y), nx, nz]; } }; // prettier-ignore
}
/** a fern: long fronds that bow over, the way they grow from a crack. nx, nz: which way is out */
export function fern(out, x, y, z, r, o = {}) {
  const n = o.n || 7,
    q = dice((o.seed || 1) + x * 3.1 + z * 1.7 + y),
    a0 = o.nx === undefined ? 0 : Math.atan2(o.nx, o.nz),
    all = o.nx === undefined ? PI * 2 : PI * 1.15;
  for (let i = 0; i < n; i++) {
    const t = a0 + (i / (all > 6 ? n : n - 1) - (all > 6 ? 0 : 0.5)) * all + (q() - 0.5) * 0.4,
      l = r * (0.75 + q() * 0.5),
      up = r * (0.35 + q() * 0.45),
      w = r * 0.15,
      [s, c] = [sin(t), cos(t)],
      p = (k, h, e) => [x + s * l * k + c * e, y + h, z + c * l * k - s * e],
      col = i % 3 ? C.fern : C.fern2;
    out.poly([p(0, 0, -w * 0.3), p(0, 0, w * 0.3), p(0.5, up, w), p(0.5, up, -w)], { m: 'thin', c: tone(col, 0.08), s: null, two: 1, lit: 1 }); // prettier-ignore
    out.poly([p(0.5, up, -w), p(0.5, up, w), p(1, up * 0.55 - r * 0.25, 0)], { m: 'thin', c: col, s: null, two: 1, lit: 1 }); // prettier-ignore
  }
}
/** a cushion of leaves on a ledge or an edge: two or three lumps, not a ball */
export function tuft(out, x, y, z, r, o = {}) {
  const q = dice((o.seed || 1) + x * 2.3 + z * 5.1 + y);
  for (let i = 0; i < (o.n || 2); i++) {
    const a = q() * 6.3,
      k = i ? 0.62 : 1;
    out.leaves([x + cos(a) * r * 0.8 * (i ? 1 : 0), y + r * 0.2 * k, z + sin(a) * r * 0.8 * (i ? 1 : 0)], r * k, { m: o.m || 'leaf', c: o.c || (i ? C.leaf2 : C.leaf), top: C.leaf2, low: C.dark, flat: o.flat || 0.72, seg: 7, rings: 4, tufts: 6, rag: 0.22, dabs: o.dabs ?? 4, s: null, seed: i + r * 9 }); // prettier-ignore
  }
}
/** vines that hang over an edge: from x, y, z down along the face. nx, nz: out. n strings, l metres */
export function vines(out, x, y, z, nx, nz, w, l, n = 6, seed = 1) {
  const q = dice(seed + x * 1.3 + z);
  for (let i = 0; i < n; i++) {
    const t = ((i + 0.5) / n - 0.5) * w,
      h = l * (0.45 + 0.55 * q()),
      sx = nz * t,
      sz = -nx * t,
      k = max(3, round(h / 0.45));
    for (let j = 0; j < k; j++) {
      const v = (j / k) * h,
        e = 0.12 + q() * 0.16,
        g = 0.05 + q() * 0.12,
        s = (q() - 0.5) * 0.22,
        X = x + sx + nz * s + nx * g,
        Z = z + sz - nx * s + nz * g;
      out.poly([[X - nz * e, y - v, Z + nx * e], [X + nx * 0.05, y - v - e * 1.9, Z + nz * 0.05], [X + nz * e, y - v, Z - nx * e], [X + nx * 0.04, y - v + e * 0.7, Z + nz * 0.04]], { m: 'thin', c: [C.fern, C.leaf, C.fern2, C.leaf2][floor(q() * 4)], s: null, two: 1, lit: 1 }); // prettier-ignore
    }
  }
}
/** a broken block that has come down some hundred years ago. Its top is level enough to stand on */
export function boulder(out, x, y, z, a, b, h, seed = 1, o = {}) {
  const n = 7,
    q = dice(seed * 3.7 + 1),
    turn = q() * 6.3,
    ring = (k, v) => Array.from({ length: n }, (_, i) => { const t = turn + (i / n) * PI * 2, l = (0.82 + 0.3 * hash(i, seed)) * k; return [x + cos(t) * a * l, y + v * (0.9 + 0.2 * hash(i, seed, 3)), z + sin(t) * b * l]; }), // prettier-ignore
    A = ring(1.02, 0).map((p) => [p[0], y, p[2]]),
    B = ring(1.0, h * 0.62),
    D = ring(0.72, h).map((p) => [p[0], y + h, p[2]]),
    c = o.c || C.rock[seed % 5];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    out.poly([A[j], A[i], B[i], B[j]], { m: 'wall', c: tone(c, (hash(i, seed, 1) - 0.6) * 0.2), s: null });
    out.poly([B[j], B[i], D[i], D[j]], { m: 'wall', c: o.moss && i % 3 === 0 ? C.moss : tone(c, 0.14), s: null });
  }
  out.poly([...D].reverse(), { m: 'wall', c: o.moss ? C.moss2 : C.pale, s: null });
  if (o.hard === 0) return;
  const v = [...A, ...D],
    ix = [];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; ix.push(j, i, n + i, j, n + i, n + j); } // prettier-ignore
  for (let i = 1; i < n - 1; i++) ix.push(n, n + i + 1, n + i);
  out.skin(v, ix, { s: 'rock' });
}
export { tone, mix, dice };
