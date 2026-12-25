// Draws the beds of rock (beds.js) and makes them solid, both from the same corners. Pure, runs in node.
//
// Every triangle of the grid is cut where S crosses a whole number (a cliff) and where a ramp, the snow or water begins (a bank). So the edges
// run through the triangles and not along them. Then the floors are cut again, only for the paint: trail, turf, scree, old snow.
import { tone, mix, lin } from '../../../map/shape.js';
import { H, CELL, X0, Z0, NX, NZ, S, EDGE_OF, node, lerp, cutAt, onLine, wave, clamp, smooth } from './beds.js';
import { TRAIL } from './plan.js';
import { C } from './look.js';
const { floor, max, min, hypot, abs, sin } = Math;
const hash = (a, b = 0) => {
  const v = sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - floor(v);
};
/** a polygon cut in two where the field k is v: [the part below, the part above, the two corners of the cut] */
function split(P, k, v) {
  const lo = [],
    hi = [],
    cut = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[i],
      b = P[(i + 1) % P.length],
      p = a[k] - v,
      q = b[k] - v;
    (p < 0 ? lo : hi).push(a);
    if (p < 0 !== q < 0) {
      const t = p / (p - q),
        m = {};
      for (const e in a) m[e] = a[e] + (b[e] - a[e]) * t;
      m[k] = v;
      lo.push(m);
      hi.push(m);
      cut.push(m);
    }
  }
  return [lo.length > 2 ? lo : null, hi.length > 2 ? hi : null, cut.length === 2 ? cut : null];
}
/** the four kinds of bed, from its foot up: [how high 0..1, how far it stands out, colour of the band that begins here] */
const BEDS = [
  [[0, 0.3, 'talus'], [0.09, 0.16, 'low'], [0.34, 0.1, 'line'], [0.38, 0.02, 'mid'], [0.62, 0.05, 'warm'], [0.7, 0.13, 'top'], [0.93, 0.1, 'line'], [0.95, 0.2, 'lip'], [0.993, 0.18, 'edge'], [0.9995, -0.02]],
  [[0, 0.24, 'talus'], [0.07, 0.12, 'mid'], [0.24, 0.16, 'line'], [0.27, 0.04, 'warm'], [0.5, 0.02, 'line'], [0.53, 0.12, 'low'], [0.86, 0.06, 'line'], [0.89, 0.2, 'lip'], [0.993, 0.2, 'edge'], [0.9995, -0.02]],
  [[0, 0.34, 'talus'], [0.12, 0.1, 'top'], [0.42, 0.06, 'warm'], [0.48, 0.0, 'line'], [0.51, 0.14, 'mid'], [0.8, 0.1, 'low'], [0.91, 0.0, 'line'], [0.94, 0.22, 'lip'], [0.993, 0.2, 'edge'], [0.9995, -0.02]],
]; // prettier-ignore
/** the same rock from far away: four lines instead of nine */
const FAR = BEDS.map((L) => [[0, 0.26, 'talus'], [0.1, 0.1, L[2][2] === 'line' ? 'warm' : 'mid'], [0.46, 0.06, 'line'], [0.51, 0.1, 'top'], [0.9, 0.2, 'lip'], [1, 0]]); // prettier-ignore
const down = (x, z, F) => {
  // which way it goes down, as a calm field: the same for every triangle that shares the corner
  const e = 0.7,
    a = lerp(F, x + e, z) - lerp(F, x - e, z),
    b = lerp(F, x, z + e) - lerp(F, x, z - e),
    l = hypot(a, b) || 1;
  return [-a / l, -b / l];
};
/** what grows or lies on a floor. Three calm tones in each zone, split by two fields */
const zone = (k, x) => (k >= 5 ? C.scree : k === 4 ? C.alp : k === 3 ? C.alp : k === 2 ? C.meadow : k === 1 ? C.turf : x > 20 ? C.forest : C.turf);
const N = NX * NZ,
  T = new Float64Array(N),
  A = new Float64Array(N),
  B = new Float64Array(N);
let ready = false;
const fields = () => {
  if (ready) return;
  ready = true;
  for (let j = 0; j < NZ; j++)
    for (let i = 0; i < NX; i++) {
      const x = X0 + i * CELL,
        z = Z0 + j * CELL,
        k = node(i, j);
      T[k] = onLine(TRAIL, x, z)[0] - 0.78 - 0.16 * wave(x, z, 3.1, 1);
      A[k] = wave(x, z, 1.5, 4) + 0.35 * wave(x, z, 3.7, 1);
      B[k] = wave(x, z, 1.1, 9) + 0.3 * wave(x, z, 3.1, 6);
    }
};
/** the squares of the map (24 x 26 m, see kit/layer.js) that have land in them: [i, j] */
export const CELLS = [-1, 0, 1, 2].flatMap((i) => [0, 1, 2, 3].map((j) => [i, j]));
const cellOf = (i, j) => [floor((X0 + (i + 0.5) * CELL + 21) / 24), floor((Z0 + (j + 0.5) * CELL + 47) / 26)];
/** the land in one of those squares */
export function land(out, ci, cj) {
  fields();
  const W = out.o({ m: 'wall', s: 'rock' }),
    Gr = out.o({ m: 'ground', s: 'earth' });
  // solid things, gathered in squares of 6 m so that whoever asks finds them quickly
  const tiles = new Map(),
    feel = (s, x, z) => {
      const k = s + floor(x / 6) + ',' + floor(z / 6);
      let t = tiles.get(k);
      if (!t) tiles.set(k, (t = { s, v: [], i: [] }));
      return t;
    },
    solid = (s, P) => {
      const t = feel(s, P[0][0], P[0][2]),
        a = t.v.length;
      t.v.push(...P);
      for (let i = 1; i < P.length - 1; i++) t.i.push(a, a + i, a + i + 1);
    };
  /** a flat or leaning piece of ground, corners any way round */
  const floorAt = (P, c, o = Gr) => {
    const u = P[1],
      a = P[0],
      w = P[2],
      n = (u[2] - a[2]) * (w[0] - a[0]) - (u[0] - a[0]) * (w[2] - a[2]);
    out.face(n < 0 ? [...P].reverse() : P, { ...o, c });
  };
  /** a face of rock over two corners p, q of a cut. lo, hi: heights at each. n: which way it looks, at each. small: a bank. low: the ground
   *  before it, to know which side that is */
  const wall = (p, q, lo, hi, np, nq, small, low) => {
    if (hi[0] - lo[0] < 0.012 && hi[1] - lo[1] < 0.012) return;
    // seen from outside, p is on the left
    const [sx, sz] = low.reduce((a, v) => [a[0] + v.x / low.length, a[1] + v.z / low.length], [0, 0]);
    if ((q.x - p.x) * (sz - p.z) - (q.z - p.z) * (sx - p.x) < 0) ([p, q] = [q, p]), (lo = [lo[1], lo[0]]), (hi = [hi[1], hi[0]]), ([np, nq] = [nq, np]);
    // where the face runs out to nothing it does not stand out either
    const k = [0, 1].map((e) => (small ? +(hi[e] - lo[e] > 0.03) : clamp((hi[e] - lo[e] - 0.6) / 1.2, 0, 1))),
      at = (e, n, y, o) => ((o *= e === p ? k[0] : k[1]), [e.x + n[0] * o, y, e.z + n[1] * o]),
      // in a tight corner what stands out crosses over itself, and one would see it from behind
      fold = (q.x + nq[0] * 0.3 - p.x - np[0] * 0.3) * (q.x - p.x) + (q.z + nq[1] * 0.3 - p.z - np[1] * 0.3) * (q.z - p.z) < 1e-4,
      ends = [p, q].map((e, i) => abs(e.E) < 1e-7 && abs([p, q][1 - i].E) > 1e-7),
      rim = [[], []],
      quad = (a, b, oa, ob, c) => {
        // a, b: [height at p, height at q] of the lower and the upper line
        const [oa0, oa1] = [oa].flat(), [ob0, ob1] = [ob].flat(), // prettier-ignore
          R = [at(p, np, a[0], oa0), at(q, nq, a[1], oa1 ?? oa0), at(q, nq, b[1], ob1 ?? ob0), at(p, np, b[0], ob0)],
          U = R.filter((v, i) => hypot(v[0] - R.at(i - 1)[0], v[1] - R.at(i - 1)[1], v[2] - R.at(i - 1)[2]) > 1e-4);
        // (a sliver that lies flat on the ground only flickers)
        const flat = max(...U.map((v) => v[1])) - min(...U.map((v) => v[1])) < 0.004;
        if (U.length > 2 && !flat) {
          out.face(U, { ...W, c });
          if (fold) out.face([...U].reverse(), { ...W, c });
        }
        for (const e of [0, 1]) if (ends[e]) rim[e].push(e ? R[1] : R[0], e ? R[2] : R[3]);
      };
    if (small) {
      const c = small === 'snow' ? C.snowCut : C.bank;
      quad(lo, hi, 0.07, -0.015, tone(c, hash(floor(p.x * 1.1), floor(p.z * 1.1)) * 0.14 - 0.1));
    } else {
      const bed = max(0, H.findLastIndex((h) => h <= min(lo[0], lo[1]) + 0.02)),
        mx = (p.x + q.x) / 2,
        mz = (p.z + q.z) / 2,
        joint = floor((mx * 0.8 + mz * 0.6 + 40) / 1.25 + bed * 0.37),
        cross = floor((mz * 0.8 - mx * 0.6 + 40) / 1.25),
        top = [0, 0];
      for (let k = bed; k < H.length - 1 && H[k] < max(hi[0], hi[1]) - 0.01; k++) {
        const L = (onLine(TRAIL, mx, mz)[0] < 7 ? BEDS : FAR)[(k * 2 + 1) % 3],
          stain = hash(joint * 3 + k, cross) < 0.14;
        for (let i = 0; i < L.length - 1; i++) {
          const y0 = H[k] + (H[k + 1] - H[k]) * L[i][0],
            y1 = H[k] + (H[k + 1] - H[k]) * L[i + 1][0],
            a = [clamp(y0, lo[0], hi[0]), clamp(y0, lo[1], hi[1])],
            b = [clamp(y1, lo[0], hi[0]), clamp(y1, lo[1], hi[1])];
          if (y1 > y0 ? b[0] - a[0] < 1e-4 && b[1] - a[1] < 1e-4 : y0 > max(hi[0], hi[1]) + 1e-4 || y0 < min(lo[0], lo[1])) continue;
          const v = hash(joint + i * 17.3, cross * 2 + k),
            kind = L[i][2];
          let c = C.rock[kind];
          if (kind !== 'edge' && kind !== 'line') {
            c = tone(c, (v - 0.5) * 0.2);
            if (v > 0.86) c = mix(c, C.rock.rust, 0.4);
            if (stain) c = mix(c, C.rock.stain, 0.42);
          }
          const off = (h) => (y1 - y0 < 1e-6 ? L[i + 1][1] : L[i][1] + (L[i + 1][1] - L[i][1]) * clamp((h - y0) / (y1 - y0), 0, 1));
          quad(a, b, a.map(off), b.map(off), c);
          for (const e of [0, 1]) if (hi[e] >= y0 - 1e-6 && hi[e] <= y1 + 1e-6) top[e] = off(hi[e]);
        }
      }
      // where a ramp cuts through the rock in the middle of a bed: from the face back to the ground
      if (max(...top) > 0.01) quad(hi.map((v) => v - 0.045), hi.map((v) => v - 0.001), top, -0.02, C.rock.edge);
    }
    // behind a joint of two kinds of face, and beside a ramp: rock, so that one never looks through
    const mid = onLine(TRAIL, (p.x + q.x) / 2, (p.z + q.z) / 2)[0];
    if (!small && (abs(p.E) < 0.02 || abs(q.E) < 0.02 || (mid > 6 && mid < 8) || max(hi[0] - lo[0], hi[1] - lo[1]) < 1.6)) quad(lo, hi, -0.05, -0.05, C.rock.mid);
    // where a cliff ends at a ramp one sees it from the side
    [p, q].forEach((e, i) => {
      if (rim[i].length < 3) return;
      const [a, b] = [rim[i][0][1], rim[i].at(-1)[1]];
      for (let j = 0; j < rim[i].length; j += 2) {
        const [u, v] = [rim[i][j], rim[i][j + 1]];
        if (v[1] - u[1] > 1e-3 && b > a) {
          const S = [[e.x, u[1], e.z], u, v, [e.x, v[1], e.z]];
          for (const Z of [S, [...S].reverse()]) out.face(Z, { ...W, c: C.rock.mid });
        }
      }
    });
    const e = small ? 0.04 : 0.13,
      y = small ? 'earth' : 'rock',
      Q = [at(p, np, lo[0], e), at(q, nq, lo[1], e), at(q, nq, hi[1], e), at(p, np, hi[0], e)].filter((v, i, R) => abs(v[1] - R.at(i - 1)[1]) + hypot(v[0] - R.at(i - 1)[0], v[2] - R.at(i - 1)[2]) > 1e-4);
    if (Q.length > 2) solid(y, Q);
    if (!small) solid(y, [at(p, np, hi[0], e), at(q, nq, hi[1], e), at(q, nq, hi[1], -0.05), at(p, np, hi[0], -0.05)]);
  };
  const paint = (P, k, y, kind) => {
    const h = kind ? (v) => cutAt(v.x, v.z)[1] : () => y,
      put = (Q, c) => Q && floorAt(Q.map((v) => [v.x, h(v), v.z]), c),
      m = P.reduce((a, v) => a + v.x / P.length, 0);
    if (kind === 'snow') {
      const [a, b] = split(P, 'A', 0.1);
      put(a, C.snow[0]);
      if (b) {
        const [c, d] = split(b, 'B', 0.25);
        put(c, C.snow[1]);
        put(d, C.snow[2]);
      }
      return;
    }
    if (kind === 'slope') {
      const [a, b] = split(P, 'A', 0.05);
      for (const [q, i] of [[a, 0], [b, 2]]) if (q) { const [c, d] = split(q, 'B', 0.12); put(c, C.brush[i]), put(d, C.brush[i + 1]); } // prettier-ignore
      return;
    }
    if (kind === 'bed') {
      const [a, b] = split(P, 'A', 0);
      put(a, C.bed[0]);
      return put(b, C.bed[1]);
    }
    const [t, r] = split(P, 'T', 0);
    if (t) {
      const [a, b] = split(t, 'T', -0.42);
      put(b, C.trail[1]);
      put(a, C.trail[0]);
    }
    if (!r) return;
    const Z = zone(k, m);
    if (r[0].T > 9) return put(r, Z.c[r[0].A > 0 ? 3 : 0]);
    const [a, b] = split(r, 'A', Z.at ?? 0);
    if (a) {
      const [c, d] = split(a, 'B', 0.3);
      put(c, Z.c[0]);
      put(d, Z.c[1]);
    }
    if (b) {
      const [c, d] = split(b, 'B', -0.1);
      put(c, Z.c[2]);
      put(d, Z.c[3]);
    }
  };
  const F = { S, E: EDGE_OF, T, A, B },
    corner = (i, j) => {
      const v = { x: X0 + i * CELL, z: Z0 + j * CELL },
        k = node(i, j);
      for (const e in F) v[e] = F[e][k];
      return v;
    };
  for (let j = 0; j < NZ - 1; j++)
    for (let i = 0; i < NX - 1; i++) {
      const [u, v] = cellOf(i, j);
      if (u !== ci || v !== cj) continue;
      const a = corner(i, j),
        b = corner(i + 1, j),
        c = corner(i + 1, j + 1),
        d = corner(i, j + 1);
      for (const tri of [[a, b, c], [a, c, d]]) {
        // prettier-ignore
        let rest = tri;
        const lo = floor(min(...tri.map((v) => v.S))),
          hi = floor(max(...tri.map((v) => v.S)));
        for (let k = lo; k <= hi && rest; k++) {
          const [p, r, e] = k < hi ? split(rest, 'S', k + 1) : [rest, null, null];
          rest = r;
          if (e) {
            // a cliff, but not where something is cut into it
            let [s, t] = e;
            if (s.E < 0 && t.E < 0) s = null;
            else if (s.E < 0 !== t.E < 0) {
              const u = s.E / (s.E - t.E),
                m = {};
              for (const f in s) m[f] = s[f] + (t[f] - s[f]) * u;
              s.E < 0 ? (s = m) : (t = m);
            }
            if (s) wall(s, t, [H[k], H[k]], [H[k + 1], H[k + 1]], down(s.x, s.z, S), down(t.x, t.z, S), null, p || rest);
          }
          if (!p) continue;
          const [inn, outer, bank] = split(p, 'E', 0);
          if (outer) {
            paint(outer, k, H[k], null);
            solid('earth', outer.map((v) => [v.x, H[k], v.z]));
          }
          if (inn) {
            const m = inn.reduce((q, v) => [q[0] + v.x / inn.length, q[1] + v.z / inn.length], [0, 0]),
              kind = cutAt(...m)[2];
            paint(inn, k, 0, kind);
            solid(kind === 'snow' ? 'snow' : 'earth', inn.map((v) => [v.x, cutAt(v.x, v.z)[1], v.z]));
            if (bank) {
              const [s, t] = bank,
                y = [cutAt(s.x, s.z)[1], cutAt(t.x, t.z)[1]],
                up = (y[0] + y[1]) / 2 > H[k],
                n = [down(s.x, s.z, EDGE_OF), down(t.x, t.z, EDGE_OF)].map((v) => (up ? [-v[0], -v[1]] : v)),
                lo = y.map((v) => min(v, H[k])),
                hi = y.map((v) => max(v, H[k]));
              wall(s, t, lo, hi, n[0], n[1], max(hi[0] - lo[0], hi[1] - lo[1]) < 0.72 ? kind : null, up ? outer || inn : inn);
            }
          }
        }
      }
    }
  for (const t of tiles.values()) out.skin(t.v, t.i, { s: t.s });
}
export { hash, smooth, lin };
