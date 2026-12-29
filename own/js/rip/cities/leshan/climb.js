// What one climbs by on the great Buddha: folds of the robe that stand out from it, layers of the rock that have not worn away, all with moss on top and an
// edge paled by rain. Where they are: buddha.js. The ways over them: lines.js. Pure, runs in node.
import { hash, fern, vines, tone, mix } from './rock.js';
import { C } from './look.js';
const { abs, min, max, hypot, floor, round, ceil, PI, sin } = Math;
/** solid over a skin S(u, v), at the places given: [u, ..] and [v, ..], 0..1 */
export function solid(out, S, U, V, o = {}) {
  const n = U.length,
    v = V.flatMap((b) => U.map((a) => S(a, b))),
    ix = [];
  for (let j = 0; j < V.length - 1; j++)
    for (let i = 0; i < n - 1; i++) {
      const a = j * n + i,
        b = a + n;
      ix.push(a, a + 1, b + 1, a, b + 1, b);
    }
  out.skin(v, ix, { s: 'rock', ...o });
}
/** n + 1 even steps from 0 to 1 */
export const even = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);
/** the same line, but t goes along it at an even pace. And how long it is */
const evenly = (S, m = 60) => {
  const P = Array.from({ length: m + 1 }, (_, i) => S(i / m)),
    L = [0];
  for (let i = 1; i <= m; i++) L.push(L[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][2] - P[i - 1][2]));
  return [
    (t) => {
      const l = max(0, min(1, t)) * L[m];
      let i = 1;
      while (i < m && L[i] < l) i++;
      const k = (l - L[i - 1]) / (L[i] - L[i - 1] || 1);
      return P[i].map((v, e) => P[i - 1][e] + (v - P[i - 1][e]) * k);
    },
    L[m],
  ];
};
/** how the four kinds look: top, top, edge, belly */
const KIND = {
  fold: [C.moss, C.moss2, C.pale, C.robe[1]],
  rock: [C.moss, C.moss2, C.pale, C.rock[2]],
  skin: [C.moss, C.moss2, C.skin, C.skinS],
  hair: [C.moss, C.hair2, C.hair2, C.hair],
};
/**
 * A ledge along S(t) -> [x, y, z], t 0..1, a line on a surface. from: [x, z] it stands out away from that point.
 * o: d how deep (.85) · h how thick its edge is (.42) · kind · seed · n fields drawn · N fields solid · grow: 0 no plants · hold: 0 nothing for the hands · wall: how high the wall behind it goes on (1.9), less where the statue ends sooner
 */
export function ledge(out, line, from, o = {}) {
  const { d = 0.85, h = 0.42, kind = 'fold', seed = 1 } = o,
    K = KIND[kind],
    [S, long] = evenly(line),
    n = o.n || max(3, round(long / 0.5)),
    N = o.N || max(2, ceil(long / 1.1)),
    /** a cut through it at t: the wall over it, the wall, its edge, under the edge, and where its belly meets the wall */
    cut = (t, rough) => {
      const a = S(max(0, t - 0.02)),
        b = S(min(1, t + 0.02)),
        p = S(t),
        l = hypot(b[0] - a[0], b[2] - a[2]) || 1;
      let nx = -(b[2] - a[2]) / l,
        nz = (b[0] - a[0]) / l;
      if (nx * (p[0] - from[0]) + nz * (p[2] - from[1]) < 0) (nx = -nx), (nz = -nz);
      const i = round(t * n),
        e = d * (rough ? 0.95 + 0.13 * hash(i, seed) - (i === 0 || i === n ? 0.1 : 0) : 0.97),
        q = (k, y) => [p[0] + nx * k, p[1] + y, p[2] + nz * k],
        u = rough ? 0.1 * (hash(i, seed, 2) - 0.5) : 0;
      return { nx, nz, P: [q(-0.35, 0.03), q(0.02, 0.03), q(e, 0), q(e + 0.03, -h * 0.5 + u), q(e * 0.86, -h + u), q(-0.35, -h - d * 0.75 + u)] };
    },
    Q = Array.from({ length: n + 1 }, (_, i) => cut(i / n, 1)),
    // seen from outside its corners go round to the left when S runs to the right
    a = Q[0], b = Q[n], // prettier-ignore
    r = (b.P[1][0] - a.P[1][0]) * a.nz - (b.P[1][2] - a.P[1][2]) * a.nx > 0,
    face = (p, c, m = 'wall') => out.poly(r ? p : [...p].reverse(), { m, c, s: null });
  for (let i = 0; i < n; i++) {
    const A = Q[i].P,
      B = Q[i + 1].P,
      k = hash(i, seed, 5),
      top = k < 0.6 ? K[0] : k < 0.86 ? K[1] : tone(K[0], -0.12);
    face([A[2], B[2], B[0], A[0]], top);
    face([A[3], B[3], B[2], A[2]], tone(K[2], (k - 0.5) * 0.14));
    face([A[4], B[4], B[3], A[3]], mix(K[2], K[3], 0.55));
    face([A[5], B[5], B[4], A[4]], tone(K[3], (hash(i, seed, 7) - 0.6) * 0.12));
  }
  const end = (P) => [P[0], P[5], P[4], P[3], P[2]];
  face(end(a.P), tone(K[3], 0.06));
  face(end(b.P).reverse(), tone(K[3], 0.06));
  // ---- solid: its top, its edge, its belly, both ends.
  const v = [],
    ix = [],
    E = Array.from({ length: N + 1 }, (_, i) => cut(i / N, 0));
  for (const { P } of E) v.push(P[0], P[2], P[4], P[5]);
  for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) { const p = i * 4 + k, q = p + 4; ix.push(p, p + 1, q + 1, p, q + 1, q); } // prettier-ignore
  for (const p of [0, N * 4]) ix.push(p, p + 1, p + 2, p, p + 2, p + 3);
  out.skin(v, ix, { s: 'rock' });
  // ---- a second wall a hand's breadth behind the first. The statue is hollow, and where a ledge is short the body would take it for a rail and vault over it, in through the wall
  if (o.kind !== 'rock') {
    const w = E.flatMap(({ P, nx, nz }) => [-0.6, o.wall ?? 1.9].map((y) => [P[1][0] - nx * 0.42, P[1][1] + y, P[1][2] - nz * 0.42])), q = []; // prettier-ignore
    for (let i = 0; i < N; i++) q.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2);
    out.skin(w, q, { s: 'rock' });
  }
  // ---- edges for the hands: whoever falls past it can still catch it
  if (o.hold !== 0)
    for (let i = 0; i < N; i++) {
      const A = E[i].P[2],
        B = E[i + 1].P[2],
        l = hypot(B[0] - A[0], B[2] - A[2]);
      let nx = -(B[2] - A[2]) / l,
        nz = (B[0] - A[0]) / l;
      const flip = nx * E[i].nx + nz * E[i].nz < 0;
      if (flip) (nx = -nx), (nz = -nz);
      // seen from the wall outwards a hold runs from its left to its right end
      const s = (B[0] - A[0]) * -nz + (B[2] - A[2]) * nx > 0;
      (out.holds ||= []).push([...out.P(...(s ? A : B)), ...out.P(...(s ? B : A)), nx, nz, 0]);
    }
  if (o.grow === 0) return;
  // ---- what grows on it, at the wall and hanging over the edge at one end: from below that is what one sees first
  const g = cut(0.12 + 0.76 * hash(seed, 3), 0),
    w = cut(hash(seed, 9) < 0.5 ? 0.1 : 0.9, 0);
  fern(out, g.P[1][0] + g.nx * 0.08, g.P[1][1], g.P[1][2] + g.nz * 0.08, 0.42, { nx: g.nx, nz: g.nz, seed, n: 5 });
  vines(out, w.P[3][0], w.P[2][1] - 0.02, w.P[3][2], w.nx, w.nz, 0.7, 1.3, 3, seed);
}
