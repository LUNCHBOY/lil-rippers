// A soft skin in patches of flat colour: canvas over its poles, the walls of a termite hill. Smooth to the light, but every patch keeps a clean edge.
import { lin, tone } from '../../../map/shape.js';
const { hypot, min, max } = Math;
/** f(u, v) -> [x, y, z], u and v from 0 to 1. It faces the side from which u runs right and v runs up. col(i, j): the colour of a patch.
 *  o.back: how much darker its other side is, left out: it has none. o.flip: it faces the other way */
export function quilt(out, f, nu, nv, col, o = {}) {
  const g = out.mesh({ m: o.m || 'wall', s: null }),
    e = 2e-3,
    sides = o.back === undefined ? [1] : [1, -1],
    P = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const [u, v] = [i / nu, j / nv],
        d = (a, b) => a.map((q, k) => q - b[k]),
        a = d(f(min(1, u + e), v), f(max(0, u - e), v)),
        b = d(f(u, min(1, v + e)), f(u, max(0, v - e))),
        n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
        l = (hypot(...n) || 1) * (o.flip ? -1 : 1);
      P.push([f(u, v), n.map((q) => q / l)]);
    }
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const c = col(i, j),
        a = j * (nu + 1) + i,
        Q = [a, a + 1, a + nu + 2, a + nu + 1];
      for (const s of sides) {
        const k = lin(s > 0 ? c : tone(c, -o.back)),
          V = Q.map((q) => out.vert(g, out.P(...P[q][0].map((p, x) => p - (s < 0 ? P[q][1][x] * 0.006 : 0))), out.N(...P[q][1].map((x) => x * s)), k)); // prettier-ignore
        g.i.push(...(s > 0 === !o.flip ? [V[0], V[1], V[2], V[0], V[2], V[3]] : [V[0], V[2], V[1], V[0], V[3], V[2]]));
      }
    }
}
