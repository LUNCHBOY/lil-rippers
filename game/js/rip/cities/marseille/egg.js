// A ball that is wider than high, or longer than wide: [half its width, half its height, half its length]. For the eye only, nothing solid.
import { lin } from '../../../map/shape.js';
const { sin, cos, PI, hypot } = Math;
export function egg(out, [x, y, z], [a, b, d], o = {}) {
  o = out.o(o);
  const n = o.seg || 12,
    k = o.rings || 8,
    g = out.mesh(o),
    c = lin(o.c),
    V = [];
  for (let j = 0; j <= k; j++)
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * 2 * PI,
        e = (j / k) * PI,
        m = [sin(e) * sin(t), cos(e), sin(e) * cos(t)],
        q = [m[0] / a, m[1] / b, m[2] / d],
        l = hypot(...q);
      V.push(out.vert(g, out.P(x + m[0] * a, y + m[1] * b, z + m[2] * d), out.N(q[0] / l, q[1] / l, q[2] / l), c));
    }
  for (let j = 0; j < k; j++)
    for (let i = 0; i < n; i++) {
      const p = j * (n + 1) + i,
        r = p + n + 1;
      if (j < k - 1) g.i.push(V[r], V[r + 1], V[p + 1]);
      if (j) g.i.push(V[r], V[p + 1], V[p]);
    }
}
