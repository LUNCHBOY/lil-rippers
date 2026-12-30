// The tents of the camp: walls of striped canvas with a skirt on the ground, lamplight behind the windows, a fly that hangs between its poles and has a
// hem of points. On the back of each somebody has painted one big thing.
import { tone, mix, flat, rect, disc, lit } from '../kit/draw.js';
import { C } from './look.js';
import { quilt } from './quilt.js';
const { sin, cos, PI, min, abs, round } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  T = (c, o) => ({ m: 'thin', c, s: null, ...o });
export const post = (out, x, z, h, o = {}) => {
  out.rod([x, o.y ?? -0.1, z], [x + (o.lx || 0), h, z + (o.lz || 0)], o.r || 0.06, { m: 'wall', c: o.c || C.pole, s: 'wood', d: 1, r2: (o.r || 0.06) * 0.86, seg: 7 }); // prettier-ignore
};
/** a wall tent: straight walls, a ridge, a fly over it that comes out in front on two poles. c, c2: its two canvases, loud: hem and ribbons,
 *  fly: how far it comes out, art: what is painted on the back, inner(o): what stands in it */
export function tent(out, w, h, d, o = {}) {
  const c = o.c || C.canvas,
    c2 = o.c2 || C.canvas2,
    loud = o.loud || C.red,
    e = 1.5,
    x = w / 2 - 0.35,
    slope = (h - 0.16 - e) / x;
  // a groundsheet, dark
  out.span([-x - 0.05, 0, -d + 0.03], [x + 0.05, 0.035, 0.15], W('#6b5a62', { cap: '#85707a', s: 'cloth' }));
  /** a wall from x0 to x1 of a front that looks to +z, in stripes as broad as a cloth. top(x): how high it is there */
  const wall = (q, x0, x1, top, hole) => {
    const n = 2 * round((x1 - x0) / 0.92) + 1,
      at = (i) => x0 + ((x1 - x0) * i) / n;
    for (let i = 0; i < n; i++) {
      const [a, b] = [at(i), at(i + 1)],
        k = i % 2 ? mix(c, c2, 0.38) : c,
        P = (y0, y1, y2 = y1) => q.poly([[a, y0, 0], [b, y0, 0], [b, y2, 0], [a, y1, 0]], W(k, { two: 1, back: tone(k, -0.38) })); // prettier-ignore
      if (hole && a > hole[0] - 0.01 && b < hole[2] + 0.01) P(0.2, hole[1]), P(hole[3], top(a), top(b));
      else if (a < 0 && b > 0 && top(0) > top(a)) q.poly([[a, 0.2, 0], [b, 0.2, 0], [b, top(b), 0], [0, top(0), 0], [a, top(a), 0]], W(k, { two: 1, back: tone(k, -0.38) })); // prettier-ignore
      else P(0.2, top(a), top(b));
    }
    // the skirt: it lies out on the sand, in waves
    quilt(q, (u, v) => [x0 + (x1 - x0) * u, 0.22 * v + 0.01, (0.11 + 0.035 * sin(u * n * PI * 1.5)) * (1 - v) ** 2 + 0.004], n * 3, 2, (i) => tone(C.canvas3, i % 3 ? 0 : -0.12), {}); // prettier-ignore
    // a ribbon of points
    const m = round((x1 - x0) / 0.4),
      u = (x1 - x0 - 0.06) / m;
    for (const y of [0.24, 0.62]) flat(q, rect(x0 + 0.03, y, x1 - 0.03, y + 0.045), 0.006, loud);
    for (let i = 0; i < m; i++) flat(q, [[x0 + 0.05 + i * u, 0.3], [x0 + 0.01 + (i + 1) * u, 0.3], [x0 + 0.03 + (i + 0.5) * u, 0.6]], 0.006, [C.sun, C.teal, C.coral][i % 3]); // prettier-ignore
    return at;
  };
  for (const s of [-1, 1]) {
    out.in(s * x, 0, -d / 2, (s * PI) / 2, (q) => {
      const n = 2 * round(d / 0.92) + 1,
        k = (n - 1) / 2 - 1,
        a = -d / 2 + (d * k) / n,
        b = a + (3 * d) / n;
      wall(q, -d / 2, d / 2, () => e, [a, 0.8, b, 1.24]);
      // the window: a net with lamplight behind it, its blind rolled up under the eaves
      lit.flat(q, rect(a, 0.8, b, 1.24), -0.03, '#f0a04e');
      lit.flat(q, [[a, 0.8], [b, 0.8], [b, 0.92], [a + (b - a) * 0.62, 1.0], [a + (b - a) * 0.4, 0.9], [a, 0.97]], -0.026, '#c06a48'); // prettier-ignore
      for (const y of [0.8, 1.24]) q.box([(a + b) / 2, y, 0.012], [b - a + 0.06, 0.05, 0.05], W(C.pole2));
      for (let i = 0; i < 4; i++) q.box([a + ((b - a) * i) / 3, 1.02, 0.01], [i % 3 ? 0.03 : 0.05, 0.46, 0.04], W(C.pole2));
      q.rod([a - 0.05, 1.32, 0.088], [b + 0.05, 1.32, 0.088], 0.066, W(c, { seg: 9 }));
      for (const t of [0.2, 0.8]) q.rod([a + (b - a) * t - 0.03, 1.32, 0.088], [a + (b - a) * t + 0.03, 1.32, 0.088], 0.075, W(loud, { seg: 9 })); // prettier-ignore
    });
    out.hardBox([s * x, h * 0.36, -d / 2], [0.1, h * 0.72, d], { s: 'cloth' });
  }
  out.in(0, 0, -d, PI, (q) => {
    wall(q, -x, x, (p) => e + (x - abs(p)) * slope);
    o.art?.(q, x);
  });
  out.hardBox([0, e / 2, -d], [x * 2, e, 0.1], { s: 'cloth' });
  // the front: two flaps in folds, drawn aside and tied, and the dark in between
  const g = x * 0.5,
    top = h - 0.18;
  for (const s of [-1, 1]) {
    const inn = (y) => (y < 1.1 ? g * (1 - 0.3 * sin((y / 1.1) * PI * 0.62)) : g * 0.72 * (1 - (y - 1.1) / (top - 1.1))),
      far = (y) => (y < e ? x : (x * (top - y)) / (top - e));
    quilt(
      out,
      (u, v) => {
        const y = 0.01 + (top - 0.01) * v;
        return [s * (far(y) + (inn(y) - far(y)) * u), y, 0.02 + 0.05 * sin(u * 9.4) * (1 - v) + 0.05 * u * (1 - v)];
      },
      6,
      7,
      (i) => [c, tone(c, 0.12), mix(c, c2, 0.6)][i % 3],
      { back: 0.4, flip: s > 0 },
    );
    const y = 0.86;
    out.rod([s * (inn(y) - 0.03), y, 0.09], [s * (inn(y) + 0.24), y + 0.05, 0.06], 0.045, W(loud, { seg: 7 }));
    out.poly([[s * inn(y), y, 0.13], [s * (inn(y) + 0.09), y - 0.26, 0.12], [s * (inn(y) + 0.02), y - 0.3, 0.12]], T(loud, { two: 1 })); // prettier-ignore
    out.hardBox([(s * (x + g)) / 2, e / 2, 0], [x - g, e, 0.12], { s: 'cloth' });
  }
  // the fly, from 1.1 m before the door to behind: broad stripes, and between its ropes it hangs through
  const a = o.fly ?? 1.15,
    b = -d - 0.25,
    E = w / 2 + 0.3,
    y0 = e - 0.02,
    y1 = h,
    n = 2 * round((a - b) / 1.1) + 1,
    P = (s, t, z) => [s * E * t, y1 + (y0 - y1) * t - 0.07 * sin(t * PI), z],
    F = (s, t, v) => {
      const p = P(s, t, a + (b - a) * v);
      p[1] -= 0.075 * t * abs(sin(v * PI * 3)) + 0.03 * (1 - t) * sin(v * PI);
      return p;
    };
  for (const s of [-1, 1]) {
    quilt(out, (u, v) => F(s, v * 1.02, u), n * 2, 5, (i) => tone((i >> 1) % 2 ? c2 : c, 0.06), { back: 0.42, flip: s > 0 }); // prettier-ignore
    const m = n * 3;
    for (let i = 0; i < m; i++) {
      const [p, q, r] = [F(s, 1.02, i / m), F(s, 1.02, (i + 1) / m), F(s, 1.02, (i + 0.5) / m)],
        k = (i / 3) & 1 ? tone(loud, 0.35) : loud;
      out.poly([[p[0], p[1] + 0.01, p[2]], [q[0], q[1] + 0.01, q[2]], [q[0] + s * 0.01, q[1] - 0.09, q[2]], [r[0] + s * 0.02, r[1] - 0.2, r[2]], [p[0] + s * 0.01, p[1] - 0.09, p[2]]], W(k, { two: 1, back: tone(k, -0.4) })); // prettier-ignore
    }
    out.skin([P(s, 0, a), P(s, 1, a), P(s, 1, b), P(s, 0, b)], s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2], { s: 'cloth' }); // prettier-ignore
    // the hem over the door
    for (let i = 0; i < 4; i++) out.rod(F(s, i / 4, 0), F(s, (i + 1) / 4, 0), 0.03, W(loud, { seg: 6 }));
  }
  out.rod([0, y1 + 0.01, a + 0.12], [0, y1 + 0.01, b - 0.1], 0.045, W(C.pole, { seg: 8 }));
  for (const z of [a + 0.14, b - 0.12]) out.lathe([0, y1 - 0.06, z], [[0.03, 0], [0.075, 0.05], [0.05, 0.12], [0.02, 0.2]], W(loud, { seg: 9 })); // prettier-ignore
  for (const s of [-1, 1]) {
    post(out, s * (E - 0.1), a - 0.02, y0 + 0.02, { r: 0.035 });
    // lines to pegs
    for (const [z, zz] of [[a, a + 0.4], [b + 0.05, b - 0.2]]) {
      const f = [s * (E + 0.42), 0.02, zz];
      out.rod([s * E, y0 - 0.02, z], f, 0.009, T(C.canvas2, { seg: 3, open: 1 }));
      out.rod([f[0] + s * 0.03, -0.05, f[2]], [f[0] - s * 0.05, 0.16, f[2]], 0.02, W(C.plank3, { seg: 5 }));
    } // prettier-ignore
  }
  post(out, 0, a + 0.02, y1, { r: 0.035 });
  o.inner?.(out, x, d);
}
// ---------- what is painted on the backs ----------
const at = (x, y, k) => (P) => P.map(([a, b]) => [x + a * k, y + b * k]);
/** an elephant before the evening sun, its trunk up */
export const elephant = (q) => {
  const m = at(-0.12, 1.32, 1),
    c = '#5a6190',
    f = (P, z, k = c) => flat(q, m(P), z, k),
    line = (L, r, z, k = c) => L.slice(1).forEach(([x1, y1], i) => { const [x0, y0] = L[i], l = Math.hypot(x1 - x0, y1 - y0), [u, v] = [((y0 - y1) / l), ((x1 - x0) / l)], [p, s] = [r[i], r[i + 1]]; f([[x0 - u * p, y0 - v * p], [x1 - u * s, y1 - v * s], [x1 + u * s, y1 + v * s], [x0 + u * p, y0 + v * p]], z, k); }); // prettier-ignore
  flat(q, disc(0.12, 1.42, 0.66, 28), 0.008, C.coral), flat(q, disc(0.12, 1.42, 0.54, 28), 0.013, C.sun);
  for (const [x, k] of [[-0.5, -0.14], [-0.24, 0], [0.16, -0.14], [0.36, 0]]) f([[x, -0.6], [x + 0.17, -0.6], [x + 0.18, -0.1], [x - 0.02, -0.1]], k ? 0.018 : 0.023, tone(c, k)); // prettier-ignore
  f(disc(-0.06, 0, 0.56, 22, 0.32), 0.028);
  f(disc(0.5, 0.2, 0.25, 16, 0.26), 0.033);
  line([[0.66, 0.16], [0.88, 0.02], [1.02, 0.12], [1.02, 0.34], [0.94, 0.46]], [0.11, 0.085, 0.065, 0.05, 0.035], 0.038);
  line([[-0.58, 0.08], [-0.7, -0.1], [-0.72, -0.24]], [0.025, 0.018, 0.03], 0.023, tone(c, -0.14));
  f([[0.62, 0.06], [0.86, -0.08], [0.92, -0.04], [0.68, 0.12]], 0.043, C.cream);
  f([[0.34, 0.4], [0.16, 0.34], [0.12, 0.08], [0.28, -0.1], [0.42, 0.04], [0.46, 0.28]], 0.043, tone(c, 0.24));
  f(disc(0.58, 0.27, 0.026, 8), 0.043, C.navy);
};
/** a moon with its stars, for those who sleep */
export const moon = (q) => {
  const n = 12,
    [X, Y, R] = [-0.1, 1.32, 0.56],
    on = (i, inner) => {
      const a = -0.35 + (i / n) * (PI + 0.7) + PI / 2;
      return inner ? [X + 0.24 + cos(a) * R * 0.72, Y + 0.04 + sin(a) * R * 0.86] : [X + cos(a) * R, Y + sin(a) * R];
    };
  flat(q, disc(0, 1.32, 0.78, 28, 0.6), 0.008, C.navy);
  for (let i = 0; i < n; i++) flat(q, [on(i), on(i + 1), on(i + 1, 1), on(i, 1)], 0.014, i % n < 4 ? '#ffe2a0' : C.sun);
  for (const [a, b, r] of [[0.34, 1.52, 0.13], [0.5, 1.18, 0.08], [0.16, 1.22, 0.07]])
    for (const k of [0, 1]) flat(q, [[a - r * (k ? 0.24 : 1), b], [a, b - r * (k ? 1 : 0.24)], [a + r * (k ? 0.24 : 1), b], [a, b + r * (k ? 1 : 0.24)]], 0.014 + k * 0.004, C.cream); // prettier-ignore
};
/** a tiger fish that has seen a hook */
export const tigerfish = (q, x) => {
  const k = min(1, x * 0.78),
    m = at(0, 1.2, k),
    f = (P, z, c) => flat(q, m(P), z, c);
  f([[-0.55, 0], [-1.0, -0.34], [-0.86, 0], [-1.0, 0.34]].slice(0, 3), 0.01, C.coral), f([[-0.55, 0], [-0.86, 0], [-1.0, 0.34]], 0.01, C.coral); // prettier-ignore
  f([[-0.25, 0.2], [0.18, 0.26], [0.0, 0.46], [-0.3, 0.44]], 0.01, C.coral), f([[-0.05, -0.2], [-0.4, -0.16], [-0.34, -0.36]], 0.01, C.coral);
  const up = (t) => 0.3 * (1 - abs(t) ** 2.2) ** 0.75 + 0.03;
  for (let i = 0; i < 14; i++) {
    const [a, b] = [-1 + i / 7, -1 + (i + 1) / 7],
      X = (t) => t * 0.68;
    f([[X(a), -up(a)], [X(b), -up(b)], [X(b), up(b)], [X(a), up(a)]], 0.016, i < 11 ? C.teal : C.teal2);
    f([[X(a), -up(a) * 0.9], [X(b), -up(b) * 0.9], [X(b), -up(b) * 0.2], [X(a), -up(a) * 0.2]], 0.021, i < 11 ? C.mint : '#5fb09a');
  }
  for (const a of [-0.38, -0.16, 0.06]) f([[a, 0.02], [a + 0.09, 0.02], [a + 0.06, 0.26], [a - 0.02, 0.26]], 0.026, C.navy);
  f(disc(0.47, 0.1, 0.075, 12), 0.031, C.cream), f(disc(0.48, 0.1, 0.038, 10), 0.036, C.navy);
  f([[0.7, -0.05], [0.44, -0.09], [0.46, -0.13]], 0.031, C.navy);
};
