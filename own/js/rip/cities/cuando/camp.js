// The camp on the Namibian bank: tents, the kitchen under straw, the table with the maps, the stand, the shower tower, the hide, the truck. Each in the space
// of its piece: its front lies along z 0 and looks to +z. Canvas and straw are drawn in few calm planes, what is inside them is dark or in lamplight.
import { HUE, tone, mix, dice, beam, flat, rect, disc, lit, inside, shelf, counter, goods, lantern, pool, steam, cloth, cable, washing, topPic, holdOn, signer } from '../kit/draw.js'; // prettier-ignore
import { stool, crate, easel, bulbs, pot } from '../kit/things.js';
import { C } from './look.js';
import { SIGNS } from './signs.js';
export const sign = signer(SIGNS);
const { sin, cos, PI, max, min, hypot } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  T = (c, o) => ({ m: 'thin', c, s: null, ...o }),
  DARK = '#3a2a48';
export const post = (out, x, z, h, o = {}) => {
  out.rod([x, o.y ?? -0.1, z], [x + (o.lx || 0), h, z + (o.lz || 0)], o.r || 0.06, { m: 'wall', c: o.c || C.pole, s: 'wood', d: 1, r2: (o.r || 0.06) * 0.86, seg: 7 }); // prettier-ignore
};
/** a roof of straw with four slopes over a rectangle. y0: its lower edge, y1: the ridge. o: over: how far it hangs over, ridge: length of the ridge as a share */
export function straw(out, x0, x1, z0, z1, y0, y1, o = {}) {
  const v = o.over ?? 0.45,
    r = dice(o.seed || 7),
    X = [x0 - v, x1 + v],
    Z = [z0 - v, z1 + v],
    cx = (x0 + x1) / 2,
    cz = (z0 + z1) / 2,
    long = max(0.12, ((X[1] - X[0]) / 2) * (o.ridge ?? 0.42)),
    top = [[cx - long, y1, cz], [cx + long, y1, cz]], // prettier-ignore
    N = o.rows || 5,
    cols = o.cols || [C.thatch2, C.thatch, mix(C.thatch, C.thatch3, 0.5), C.thatch, C.thatch3];
  const E = [[X[0], y0, Z[1]], [X[1], y0, Z[1]], [X[1], y0, Z[0]], [X[0], y0, Z[0]]], // prettier-ignore
    U = [top[0], top[1], top[1], top[0]],
    L = (a, b, t) => a.map((k, i) => k + (b[i] - k) * t);
  for (let s = 0; s < 4; s++) {
    const [a, b, c, d] = [E[s], E[(s + 1) % 4], U[(s + 1) % 4], U[s]];
    out.skin([a, b, c, d], s % 2 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3], { s: 'straw' });
    const n0 = max(4, Math.round(hypot(b[0] - a[0], b[2] - a[2]) / 0.36));
    for (let j = 0; j < N; j++) {
      // one course over the next: each hangs a little over the one below and ends in a ragged edge
      const t0 = j / N - (j ? 0.035 : 0),
        t1 = (j + 1) / N,
        up = 0.05 + 0.02 * j,
        k = cols[j % cols.length],
        q = (u, t, h) => ((u = L(L(a, b, u), L(d, c, u), t)), [u[0], u[1] + h, u[2]]);
      for (let i = 0; i < n0; i++) {
        const u0 = i / n0,
          u1 = (i + 1) / n0,
          m = (u0 + u1) / 2,
          g = tone(k, (r() - 0.5) * 0.11),
          low = 0.03 + r() * 0.05;
        out.poly([q(u0, t0 + 0.035, up), q(m, t0 - low / N, up - 0.015), q(u1, t0 + 0.035, up), q(u1, t1, up + 0.02), q(u0, t1, up + 0.02)], W(g, j ? {} : { two: 1, back: '#6d4b4a' })); // prettier-ignore
      }
    }
    // from below it is dark
    out.poly(s % 2 ? [b, a, c] : [b, a, d, c], W('#5f4250'));
    // the fringe
    for (let i = 0; i < n0 * 2; i++) {
      const p = L(a, b, (i + 0.5) / (n0 * 2)),
        e = L(a, b, min(1, (i + 1.2) / (n0 * 2))),
        w = [(e[0] - p[0]) * 0.8, 0, (e[2] - p[2]) * 0.8],
        h = 0.1 + r() * 0.1;
      out.poly([[p[0] - w[0], y0 + 0.06, p[2] - w[2]], [p[0], y0 - h, p[2]], [p[0] + w[0], y0 + 0.06, p[2] + w[2]]], T(i % 3 ? C.thatch2 : C.thatch, { two: 1 })); // prettier-ignore
    }
  }
  // the ridge: a roll, tied
  out.rod([top[0][0] - 0.1, y1 + 0.13, cz], [top[1][0] + 0.1, y1 + 0.13, cz], 0.13, W(C.thatch2, { seg: 8 }));
  for (let x = top[0][0] + 0.05; x < top[1][0]; x += 0.45)
    out.rod([x, y1 + 0.13, cz], [x + 0.07, y1 + 0.13, cz], 0.142, W(C.pole2, { seg: 8 }));
}
/** a wall tent: straight walls, a ridge, a fly over it that comes out in front on two poles. inner(o): what stands in it */
export function tent(out, w, h, d, o = {}) {
  const c = o.c || C.canvas,
    c2 = o.c2 || C.canvas2,
    c3 = C.canvas3,
    e = 1.5,
    x = w / 2 - 0.35,
    q = (p, k, s = {}) => out.poly(p, W(k, { two: 1, back: tone(k, -0.38), ...s }));
  // a groundsheet, dark
  out.span([-x - 0.05, 0, -d + 0.03], [x + 0.05, 0.035, 0.15], W('#6b5a62', { cap: '#85707a', s: 'cloth' }));
  // sides: a band of loose earth colour below, a rolled window
  for (const s of [-1, 1]) {
    const F = (a, b) => (s > 0 ? [a, b] : [b, a]);
    const side = (y0, y1, z0, z1, k) => { const [m, n] = F(z0, z1); q([[s * x, y0, n], [s * x, y0, m], [s * x, y1, m], [s * x, y1, n]], k); }; // prettier-ignore
    side(0, 0.3, 0, -d, c3);
    side(0.3, e, 0, -d * 0.3, c2);
    side(0.3, 0.72, -d * 0.3, -d * 0.72, c2);
    side(0.72, 1.24, -d * 0.3, -d * 0.72, DARK);
    side(1.24, e, -d * 0.3, -d * 0.72, c2);
    side(0.3, e, -d * 0.72, -d, c2);
    out.rod([s * (x + 0.066), 1.27, -d * 0.28], [s * (x + 0.066), 1.27, -d * 0.74], 0.055, W(c, { seg: 7 }));
    out.hardBox([s * x, h * 0.36, -d / 2], [0.1, h * 0.72, d], { s: 'cloth' });
  }
  // the back
  q(
    [
      [x, 0, -d],
      [-x, 0, -d],
      [-x, e, -d],
      [0, h - 0.16, -d],
      [x, e, -d],
    ],
    c2,
  );
  out.hardBox([0, e / 2, -d], [x * 2, e, 0.1], { s: 'cloth' });
  // the front: two flaps, tied back, and the dark in between
  const g = x * 0.5;
  for (const s of [-1, 1]) {
    const P = [[s * x, 0, 0], [s * g, 0, 0.02], [s * g * 0.86, 1.1, 0.05], [0, h - 0.18, 0], [s * x, e, 0]]; // prettier-ignore
    q(s > 0 ? [P[1], P[0], P[4], P[3], P[2]] : P, c);
    // the flap itself, gathered
    out.rod([s * g, 0.08, 0.06], [s * g * 0.86, 1.15, 0.09], 0.085, W(tone(c, 0.12), { r2: 0.06, seg: 7 }));
    out.rod([s * g * 0.86, 1.15, 0.09], [s * 0.05, h - 0.26, 0.05], 0.06, W(tone(c, 0.05), { r2: 0.03, seg: 7 }));
    out.rod(
      [s * (g - 0.02) - 0.09, 0.82, 0.075],
      [s * (g - 0.02) + 0.09, 0.82, 0.075],
      0.095,
      W(o.loud || C.red, { seg: 7 }),
    );
    out.hardBox([(s * (x + g)) / 2, e / 2, 0], [x - g, e, 0.12], { s: 'cloth' });
  }
  // the fly: two planes with a stripe along the edge, from 1.1 m before the door to behind
  const a = o.fly ?? 1.15,
    E = w / 2 + 0.3,
    y0 = e - 0.02,
    y1 = h,
    P = (s, t, z) => [s * E * t, y1 + (y0 - y1) * t - 0.07 * sin(t * PI), z];
  for (const s of [-1, 1])
    for (const [t0, t1, k] of [
      [0, 0.45, c],
      [0.45, 0.9, mix(c, c2, 0.35)],
      [0.9, 1.02, o.loud || C.red],
    ]) {
      // prettier-ignore
      const Q = [P(s, t0, a), P(s, t1, a), P(s, t1, -d - 0.25), P(s, t0, -d - 0.25)];
      out.poly(s > 0 ? Q : [...Q].reverse(), W(s > 0 ? tone(k, -0.05) : k, { two: 1, back: tone(k, -0.42) }));
    }
  for (const s of [-1, 1]) out.skin([P(s, 0, a), P(s, 1, a), P(s, 1, -d - 0.25), P(s, 0, -d - 0.25)], s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2], { s: 'cloth' }); // prettier-ignore
  out.rod([0, y1 + 0.01, a + 0.12], [0, y1 + 0.01, -d - 0.35], 0.04, W(C.pole, { seg: 7 }));
  for (const s of [-1, 1]) {
    post(out, s * (E - 0.1), a - 0.02, y0 + 0.02, { r: 0.035 });
    // lines to pegs
    for (const [z, zz] of [
      [a, a + 0.7],
      [-d * 0.5, -d * 0.5],
      [-d - 0.2, -d - 0.6],
    ]) {
      // prettier-ignore
      const f = [s * (E + 0.75), 0.02, zz];
      out.rod([s * E, y0 - 0.02, z], f, 0.009, T(C.cream, { seg: 3, open: 1 }));
      out.rod([f[0] + s * 0.03, -0.05, f[2]], [f[0] - s * 0.05, 0.16, f[2]], 0.02, W(C.plank3, { seg: 5 }));
    }
  }
  post(out, 0, a + 0.02, y1, { r: 0.035 });
  // a woven border along both sides and the back, and a patch where a thorn went through
  const weave = (q, x0, x1, z) => {
    const n = Math.max(4, Math.round((x1 - x0) / 0.24)),
      u = (x1 - x0) / n;
    flat(q, rect(x0, 0.31, x1, 0.35), z, o.loud || C.red), flat(q, rect(x0, 0.6, x1, 0.64), z, o.loud || C.red);
    for (let i = 0; i < n; i++) flat(q, [[x0 + i * u, 0.36], [x0 + (i + 1) * u, 0.36], [x0 + (i + 0.5) * u, 0.59]], z, [C.sun, C.teal, C.coral][i % 3]); // prettier-ignore
  };
  out.in(0, 0, -d - 0.012, PI, (q) => {
    weave(q, -x + 0.05, x - 0.05, 0);
    flat(q, rect(-x * 0.62, 0.86, -x * 0.62 + 0.4, 1.2), 0.004, C.coral), flat(q, rect(-x * 0.62 + 0.05, 0.91, -x * 0.62 + 0.35, 1.15), 0.009, C.sun); // prettier-ignore
    for (const [a, b] of [[0.18, 1.2], [0.52, 1.02]]) q.rod([x * a, 1.42, 0.03], [x * a, b - 0.14, 0.05], 0.012, T(C.pole2)), q.lathe([x * a, b - 0.4, 0.1], [[0.09, 0], [0.11, 0.16], [0.06, 0.26], [0, 0.26]], W(a < 0.3 ? C.teal : C.sun, { seg: 9 })); // prettier-ignore
  });
  for (const s of [-1, 1]) out.in(s * (x + 0.012), 0, -d / 2, (s * PI) / 2, (q) => weave(q, -d / 2 + 0.06, d / 2 - 0.06, 0));
  o.inner?.(out, x, d);
}
/** a camp bed with a blanket in stripes, a net gathered over it */
export function bed(out, x, z, yaw, cols) {
  out.in(x, 0.035, z, yaw, (o) => {
    for (const a of [-0.36, 0.36])
      for (const b of [-0.85, 0.85]) o.rod([a, 0, b], [a, 0.38, b], 0.025, W(C.pole2, { seg: 5 }));
    o.box([0, 0.4, 0], [0.82, 0.07, 1.9], W(C.pole));
    o.box([0, 0.47, 0], [0.78, 0.1, 1.86], W(C.cream));
    cols.forEach((c, i) => o.box([0, 0.49, 0.8 - i * 0.24], [0.83, 0.1, 0.24], W(c)));
    o.box([0, 0.56, -0.72], [0.56, 0.12, 0.34], W('#fff6e4'));
    o.hardBox([0, 0.28, 0], [0.82, 0.56, 1.9], { s: 'cloth' });
    o.lathe([0, 1.78, -0.1], [[0.02, 0.2], [0.07, 0.02], [0.06, -0.1], [0.24, -0.5]], W('#f4e8dc', { seg: 9, two: 1 })); // prettier-ignore
  });
}
export const trunk = (out, x, z, yaw, c = C.teal, w = 0.8) =>
  out.in(x, 0, z, yaw, (o) => {
    o.box([0, 0.21, 0], [w, 0.38, 0.44], W(c, { s: 'metal' }));
    o.box([0, 0.42, 0], [w + 0.03, 0.05, 0.47], W(tone(c, 0.12)));
    for (const s of [-1, 1]) o.box([s * w * 0.3, 0.22, 0.225], [0.05, 0.38, 0.015], W(C.sun));
    o.box([0, 0.33, 0.23], [0.09, 0.1, 0.03], W(C.sun));
  });
/** a storm lamp that stands or hangs */
export function stormLamp(out, x, y, z, c = C.red, k = 1) {
  out.lathe([x, y, z], [[0.075 * k, 0], [0.08 * k, 0.03 * k], [0.055 * k, 0.07 * k]], W(c, { seg: 9 })); // prettier-ignore
  out.lathe([x, y + 0.07 * k, z], [[0.045 * k, 0], [0.066 * k, 0.06 * k], [0.045 * k, 0.13 * k]], { m: 'glow', c: '#ffdf8e', s: null, seg: 9 }); // prettier-ignore
  out.lathe([x, y + 0.2 * k, z], [[0.06 * k, 0], [0.05 * k, 0.035 * k], [0.02 * k, 0.06 * k]], W(c, { seg: 9 })); // prettier-ignore
  for (const s of [-1, 1])
    out.rod(
      [x + s * 0.075 * k, y + 0.02 * k, z],
      [x + s * 0.07 * k, y + 0.23 * k, z],
      0.007 * k,
      T(tone(c, -0.2), { seg: 4 }),
    );
  out.tube([[x - 0.07 * k, y + 0.22 * k, z], [x, y + 0.33 * k, z], [x + 0.07 * k, y + 0.22 * k, z]], 0.006 * k, T(HUE.iron)); // prettier-ignore
}
export const pan = (out, x, y, z, r, h, c, lid) => {
  out.lathe([x, y, z], [[r * 0.8, 0], [r, h * 0.25], [r, h], [r * 0.93, h, '#4a3440'], [0, h * 0.86]], W(c, { seg: 12 })); // prettier-ignore
  for (const s of [-1, 1]) out.box([x + s * (r + 0.02), y + h * 0.8, z], [0.05, 0.03, 0.08], T(tone(c, -0.25)));
  if (lid) out.lathe([x, y + h, z], [[r * 1.02, 0], [r * 0.6, h * 0.16], [0.02, h * 0.22]], W(lid, { seg: 12 })), out.ball([x, y + h * 1.28, z], 0.022, T(HUE.iron, { seg: 6, rings: 4 })); // prettier-ignore
};
const mug = (out, x, y, z, c) => {
  out.lathe([x, y, z], [[0.036, 0], [0.04, 0.075], [0.034, 0.075, '#4a3440'], [0, 0.06]], T(c, { seg: 8 })); // prettier-ignore
  out.tube(
    [
      [x + 0.036, y + 0.06, z],
      [x + 0.066, y + 0.04, z],
      [x + 0.036, y + 0.018, z],
    ],
    0.007,
    T(c),
  );
};
export const basket = (out, x, y, z, r, h, c = C.thatch3, fill, c2 = C.pole) => {
  out.lathe([x, y, z], [[r * 0.72, 0], [r * 0.98, h * 0.4], [r * 0.98, h * 0.4, c2], [r * 1.02, h * 0.6, c2], [r * 1.02, h * 0.6, c], [r, h], [r * 0.9, h, '#6d4b4a'], [0, h * 0.8]], W(c, { seg: 13 })); // prettier-ignore
  if (fill) for (let i = 0; i < 8; i++) out.ball([x + cos(i * 2.4) * r * 0.52 * (i ? 1 : 0), y + h * 0.98 + (i ? 0 : 0.05), z + sin(i * 2.4) * r * 0.52 * (i ? 1 : 0)], r * 0.3, W([fill].flat()[i % [fill].flat().length], { seg: 8, rings: 5 })); // prettier-ignore
};
/** a yellow can for water */
export const can = (out, x, y, z, yaw = 0, c = C.sun) =>
  out.in(x, y, z, yaw, (o) => {
    o.box([0, 0.19, 0], [0.3, 0.38, 0.19], W(c));
    o.box([0, 0.2, 0.097], [0.2, 0.22, 0.01], W(tone(c, -0.16)));
    o.box([-0.03, 0.43, 0], [0.17, 0.03, 0.05], W(tone(c, -0.1)));
    o.rod([0.1, 0.36, 0], [0.12, 0.45, 0], 0.03, W(C.red, { seg: 7 }));
  });
// ---------- the pieces ----------
export function sleep(out) {
  tent(out, 3.8, 2.6, 4.2, {
    inner: (o) => {
      bed(o, -0.85, -2.6, 0, [C.teal, C.sun, C.teal, C.coral]);
      bed(o, 0.85, -2.6, 0, [C.red, C.cream, C.red, C.navy]);
      trunk(o, 0, -3.75, 0, C.blue);
      stormLamp(o, 0, 0.45, -3.72, C.sun);
      pool(o, 0, 0.045, -2.2, 1.3, 1.9, { a: 0.4 });
    },
  });
  // a mat, boots, a chair of canvas with a hat of straw
  out.span([-0.72, 0.035, 0.2], [0.72, 0.05, 1.0], W(C.coral, { cap: C.coral, s: null }));
  for (let i = 0; i < 4; i++)
    beam(out, [-0.72, 0.05, 0.28 + i * 0.18], [0.72, 0.056, 0.34 + i * 0.18], i % 2 ? C.navy : C.cream);
  for (const [x, a] of [[-0.98, 0.2], [-1.16, 0.05]]) // prettier-ignore
    out.in(x, 0, 0.42, a, (o) => (o.box([0, 0.05, 0.05], [0.1, 0.1, 0.27], W('#8a5a3e')), o.rod([0, 0.08, -0.03], [0, 0.27, -0.04], 0.055, W('#9c6a48', { seg: 8 })))); // prettier-ignore
  campChair(out, 1.5, 0.75, 0.35, C.teal);
  lantern(out, 0, 2.32, 0.95, { c: C.cream, k: 0.8 });
}
export function third(out) {
  tent(out, 3.4, 2.4, 3.8, {
    c: '#dfe0b8',
    c2: '#bcbf92',
    loud: C.teal,
    inner: (o) => {
      bed(o, -0.7, -2.4, 0, [C.sun, C.pink, C.sun, C.teal]);
      crate(o, 0.75, -2.7, 0.6, 0.45, 0.45);
      stormLamp(o, 0.75, 0.46, -2.7);
      pool(o, 0.4, 0.045, -2.2, 1.0, 1.4, { a: 0.4 });
    },
  });
  campChair(out, -1.2, 0.9, -0.4, C.coral);
  // a guitar leans at the pole
  out.in(0.5, 0, 0.95, 0.5, (o) => {
    for (const [y, r] of [[0.2, 0.19], [0.46, 0.14]]) o.lathe([0, y, 0], [[r, -0.045], [r, 0.045]], W('#d98a3e', { seg: 14, tilt: [0, PI / 2, 0] })); // prettier-ignore
    o.box([0, 0.86, 0], [0.05, 0.62, 0.03], W(C.pole2, { pitch: -0.12 }));
  });
}
export function campChair(out, x, z, yaw, c) {
  out.in(x, 0, z, yaw, (o) => {
    for (const s of [-1, 1]) {
      for (const k of [-1, 1]) o.rod([s * 0.25, 0, k * 0.2], [s * 0.25, 0.44, -k * 0.2], 0.016, W(C.pole, { seg: 5 }));
      o.rod([s * 0.25, 0.4, -0.2], [s * 0.25, 0.92, -0.27], 0.016, W(C.pole, { seg: 5 }));
      o.box([s * 0.25, 0.62, -0.02], [0.06, 0.03, 0.46], W(C.plank));
    }
    o.box([0, 0.43, 0], [0.5, 0.03, 0.4], W(c));
    o.box([0, 0.78, -0.255], [0.5, 0.26, 0.025], W(tone(c, 0.08), { pitch: -0.12 }));
    o.hardBox([0, 0.23, 0], [0.54, 0.46, 0.44], { s: 'cloth' });
    o.hardBox([0, 0.72, -0.25], [0.54, 0.44, 0.07], { s: 'cloth', d: 1 });
  });
}
/** the kitchen: a roof of straw on eight poles, a hearth of clay, everything at hand height */
export function kitchen(out) {
  const w = 6.2,
    d = 3.7,
    r = dice(3);
  straw(out, -w / 2, w / 2, -d, 0, 2.2, 3.75, { seed: 3, rows: 6, over: 0.55 });
  for (const x of [-w / 2 + 0.1, -1.05, 1.05, w / 2 - 0.1]) for (const z of [-0.12, -d + 0.12]) post(out, x, z, 2.34, { r: 0.075, c: x < 0 ? C.pole : C.pole2, lx: 0.03 }); // prettier-ignore
  for (const z of [-0.12, -d + 0.12])
    out.rod([-w / 2 - 0.15, 2.3, z], [w / 2 + 0.15, 2.3, z], 0.055, W(C.pole2, { seg: 6 }));
  // back and one side: mats of reed between the poles
  mat(out, [-w / 2 + 0.1, -d + 0.1], [w / 2 - 0.1, -d + 0.1], 1.85);
  mat(out, [-w / 2 + 0.1, -0.5], [-w / 2 + 0.1, -d + 0.1], 1.25);
  // the hearth: a long block of clay, two holes with embers
  out.span([0.5, 0, -d + 0.35], [2.9, 0.72, -d + 1.15], { m: 'wall', c: C.clay, cap: tone(C.clay, 0.1), s: 'stone' });
  for (const x of [1.05, 2.05]) {
    lit.flat(out, [[x - 0.2, 0.08], [x + 0.2, 0.08], [x + 0.2, 0.36], [x + 0.1, 0.46], [x - 0.1, 0.46], [x - 0.2, 0.36]], -d + 1.156, '#6d2a34'); // prettier-ignore
    lit.flat(
      out,
      [
        [x - 0.16, 0.09],
        [x + 0.16, 0.09],
        [x + 0.08, 0.24],
        [x, 0.18],
        [x - 0.09, 0.27],
      ],
      -d + 1.16,
      '#ff8a3a',
    );
    lit.flat(
      out,
      [
        [x - 0.1, 0.09],
        [x + 0.1, 0.09],
        [x + 0.02, 0.19],
      ],
      -d + 1.164,
      '#ffd86a',
    );
    for (let i = 0; i < 3; i++)
      out.rod(
        [x - 0.1 + i * 0.09, 0.05, -d + 1.0],
        [x - 0.16 + i * 0.13, 0.06, -d + 1.62],
        0.035,
        W(i % 2 ? C.bark3 : C.bark, { seg: 6 }),
      );
    pool(out, x, 0.006, -d + 1.6, 0.6, 0.45, { c: '#ff9a4e', a: 0.4 });
  }
  pan(out, 1.05, 0.72, -d + 0.75, 0.25, 0.3, '#3b3446');
  pan(out, 2.05, 0.72, -d + 0.75, 0.21, 0.24, C.blue, C.blue);
  steam(out, 1.05, 1.1, -d + 0.75, 0.34, 1.3);
  out.rod([1.12, 0.95, -d + 0.72], [1.36, 1.42, -d + 0.86], 0.014, W(C.plank3, { seg: 5 }));
  out.lathe([2.6, 0.72, -d + 0.72], [[0.1, 0], [0.13, 0.09], [0.08, 0.2], [0.03, 0.24]], W(C.red, { seg: 11 })); // prettier-ignore
  out.tube(
    [
      [2.71, 0.78, -d + 0.72],
      [2.8, 0.86, -d + 0.74],
      [2.84, 0.93, -d + 0.74],
    ],
    0.018,
    W(C.red),
  );
  out.tube(
    [
      [2.52, 0.9, -d + 0.72],
      [2.6, 1.04, -d + 0.72],
      [2.68, 0.9, -d + 0.72],
    ],
    0.01,
    T(HUE.iron),
  );
  // the shelf behind it, full
  for (const y of [1.2, 1.56]) {
    beam(out, [-2.8, y - 0.035, -d + 0.16], [2.8, y, -d + 0.42], C.plank);
    for (let x = -2.6; x < 2.7;) {
      const k = Math.floor(r() * 5),
        q = 0.07 + r() * 0.05,
        z = -d + 0.3,
        c = r.of([C.red, C.cream, C.teal, C.sun, C.blue, C.coral, C.mint]);
      if (k === 0) (mug(out, x, y, z, c), (x += 0.13));
      else if (k === 1) (pan(out, x + q, y, z, q, 0.12, c), (x += q * 2 + 0.08));
      else if (k === 2)
        out.lathe([x + q, y, z], [[q * 0.7, 0], [q, 0.05], [q, 0.16], [q * 0.6, 0.21], [q * 0.6, 0.24]], W(c, { seg: 9 })), (x += q * 2 + 0.05); // prettier-ignore
      else if (k === 3)
        for (let i = 0; i < 4; i++) out.lathe([x + 0.11, y + i * 0.022, z], [[0.06, 0], [0.11, 0.02], [0, 0.02]], T(i % 2 ? C.cream : c, { seg: 10 })); // prettier-ignore
      else
        (out.box([x + 0.07, y + 0.1, z], [0.13, 0.2, 0.1], W(c)),
          out.box([x + 0.07, y + 0.1, z + 0.052], [0.09, 0.08, 0.006], T(C.cream)));
      x += k === 3 ? 0.27 : k === 4 ? 0.18 : 0;
    }
  }
  // the counter: boards on two trestles, what there is to eat today
  counter(out, -2.6, 1.0, -0.75, -0.1, 0.9, C.plank2, C.plank3);
  basket(out, -2.25, 0.9, -0.42, 0.2, 0.15, C.thatch3, [C.red, C.coral, '#d8452e']);
  basket(out, -1.72, 0.9, -0.5, 0.17, 0.13, C.straw, ['#7a9a4a', '#93b05a']);
  out.box([-1.1, 0.92, -0.42], [0.5, 0.03, 0.34], W(C.plank));
  for (let i = 0; i < 3; i++) fish(out, -1.25 + i * 0.15, 0.95, -0.42, 1.45, 0.3, i % 2 ? '#9fb0a8' : '#c0b28e');
  out.box([-0.62, 0.925, -0.4], [0.03, 0.02, 0.26], W('#cfd6dc'));
  pan(out, -0.25, 0.9, -0.42, 0.16, 0.13, C.cream);
  for (let i = 0; i < 4; i++)
    mug(out, 0.12 + (i % 2) * 0.12, 0.9, -0.5 + (i > 1 ? 0.14 : 0), [C.red, C.teal, C.sun, C.blue][i]);
  out.lathe([0.68, 0.9, -0.42], [[0.12, 0], [0.15, 0.1], [0.15, 0.32], [0.1, 0.38]], W(C.sun, { seg: 12 })); // prettier-ignore
  out.box([0.68, 0.98, -0.26], [0.04, 0.04, 0.05], W(C.red));
  sign(out, 'today', -0.75, 0.46, -0.092, 1.25);
  // overhead: ladles, onions, gourds, a lamp
  for (let i = 0; i < 7; i++) {
    const x = -2.5 + i * 0.27,
      z = -d + 1.3;
    out.rod([x, 2.22, z], [x, 1.86, z], 0.012, T(i % 2 ? HUE.iron : C.plank3, { seg: 4 }));
    if (i % 3)
      out.lathe([x, 1.76, z], [[0.02, 0], [0.065, 0.04], [0.07, 0.1]], T(['#8d93a8', C.red, '#b5bac6'][i % 3], { seg: 9, two: 1 })); // prettier-ignore
    else out.box([x, 1.78, z], [0.09, 0.17, 0.012], T('#aab0c0'));
  }
  out.rod([-2.7, 2.22, -d + 1.3], [-0.6, 2.22, -d + 1.3], 0.02, W(C.pole, { seg: 5 }));
  for (const [x, z, c] of [[1.5, -0.35, '#d9a05a'], [1.75, -0.35, '#e8b86a'], [2.9, -1.4, '#c98a4a']]) for (let i = 0; i < 6; i++) out.ball([x + (i % 2) * 0.07, 2.12 - i * 0.075, z + 0.02], 0.052, W(i % 3 ? c : '#b8627a', { seg: 7, rings: 5 })); // prettier-ignore
  lantern(out, -0.2, 2.35, -1.8, { c: C.sun, k: 0.9 });
  pool(out, -0.2, 0.004, -1.9, 2.4, 1.3, { a: 0.42 });
  // water, wood, sacks of meal
  for (const [x, z, a] of [[-2.75, -1.1, 0.2], [-2.75, -1.45, -0.1], [-2.72, -1.8, 0.3]]) can(out, x, 0, z, a + 1.57, x < -2.73 ? C.sun : C.blue); // prettier-ignore
  for (const [x, y, z, c] of [[-2.2, 0, -d + 0.65, C.cream], [-1.6, 0, -d + 0.62, '#f0dcb4'], [-1.92, 0.36, -d + 0.62, C.cream], [-2.68, 0, -d + 0.64, '#ecd3a6']]) sack(out, x, y, z, c); // prettier-ignore
  sign(out, 'meal', -1.95, 0.24, -d + 0.98, 0.42);
  out.hardBox([-2.11, 0.35, -d + 0.62], [1.68, 0.7, 0.62], { s: 'cloth' }); // up to the mat: a gap there held people fast
}
export const sack = (out, x, y, z, c, k = 1) => {
  out.lathe([x, y, z], [[0.22 * k, 0], [0.29 * k, 0.1 * k], [0.28 * k, 0.3 * k], [0.16 * k, 0.4 * k], [0.05 * k, 0.42 * k]], W(c, { seg: 11 })); // prettier-ignore
  out.lathe(
    [x, y + 0.4 * k, z],
    [
      [0.05 * k, 0],
      [0.1 * k, 0.09 * k],
    ],
    W(tone(c, -0.08), { seg: 9, two: 1 }),
  );
};
/** a bream from the river, lying: nose to yaw */
export const fish = (out, x, y, z, yaw, l = 0.32, c = '#a9b8ae') =>
  out.in(x, y, z, yaw, (o) => {
    const f = (P, k, h) => o.poly(P.map(([a, b]) => [a * l, h, b * l]).reverse(), T(k, { two: 1 }));
    f([[0.5, 0], [0.34, 0.15], [0.05, 0.22], [-0.26, 0.1], [-0.36, 0.04], [-0.36, -0.04], [-0.26, -0.1], [0.05, -0.2], [0.34, -0.13]], c, 0.014); // prettier-ignore
    f(
      [
        [0.46, 0],
        [0.3, 0.06],
        [0, 0.09],
        [-0.3, 0.03],
        [-0.3, -0.03],
        [0, -0.05],
      ],
      tone(c, 0.3),
      0.018,
    );
    f(
      [
        [-0.34, 0.03],
        [-0.55, 0.17],
        [-0.5, 0],
        [-0.55, -0.17],
        [-0.34, -0.03],
      ],
      C.coral,
      0.016,
    );
    f(
      [
        [0.12, -0.18],
        [-0.16, -0.27],
        [-0.22, -0.1],
      ],
      C.coral,
      0.013,
    );
    o.ball([0.38 * l, 0.022, -0.05 * l], 0.018 * (l / 0.32), T('#2b2547', { seg: 6, rings: 4 }));
  });
/** a mat of reed between two points on the ground, h high. Solid */
export function mat(out, [x0, z0], [x1, z1], h, o = {}) {
  const L = hypot(x1 - x0, z1 - z0),
    yaw = Math.atan2(-(z1 - z0), x1 - x0),
    r = dice(Math.round(L * 13 + h * 7));
  out.in(x0, 0, z0, yaw, (q) => {
    const n = Math.round(L / 0.16);
    for (let i = 0; i < n; i++) {
      const a = (L * i) / n,
        b = (L * (i + 1)) / n,
        t = h + r.in(-0.09, 0.06);
      q.span([a, 0, -0.025], [b, t, 0.025], W(r.of([C.thatch, C.thatch3, C.thatch2, C.straw2]), { skip: 'Y' }));
    }
    for (const y of [0.3, h * 0.52, h - 0.2])
      for (const s of [-1, 1]) q.rod([0, y, s * 0.035], [L, y, s * 0.035], 0.017, W(C.pole2, { seg: 4 }));
    q.hardBox([L / 2, h / 2, 0], [L, h, 0.09], { s: o.s || 'straw' });
  });
}
/** cloth stretched over a table where Nalishebo writes down who has come to drink */
export function tarp(out) {
  const [x, z] = [1.75, -2.8];
  for (const [a, b, h] of [[-x, 0, 2.15], [x, 0, 2.3], [-x, z, 2.05], [x, z, 2.2]]) post(out, a, b, h, { r: 0.04 }); // prettier-ignore
  const P = [[-x - 0.2, 2.12, 0.25], [x + 0.2, 2.27, 0.25], [x + 0.2, 2.17, z - 0.2], [-x - 0.2, 2.02, z - 0.2]], // prettier-ignore
    M = [0, 2.42, z / 2];
  for (let i = 0; i < 4; i++)
    out.poly(
      [P[i], P[(i + 1) % 4], M],
      W(['#3e8f92', '#2f7f86', '#26727b', '#358890'][i], { two: 1, back: '#1f4f5e' }),
    );
  for (const [i, dx, dz] of [
    [0, -0.9, 0.7],
    [1, 0.9, 0.7],
    [2, 0.8, -0.7],
    [3, -0.8, -0.7],
  ]) {
    // prettier-ignore
    out.rod(P[i], [P[i][0] + dx, 0.03, P[i][2] + dz], 0.009, T(C.cream, { seg: 3, open: 1 }));
    out.rod(
      [P[i][0] + dx * 1.05, -0.05, P[i][2] + dz],
      [P[i][0] + dx * 0.96, 0.17, P[i][2] + dz],
      0.02,
      W(C.plank3, { seg: 5 }),
    );
  }
  // the table, its map, stones on the corners
  out.box([0, 0.75, -0.75], [2.3, 0.05, 1.0], W(C.plank));
  out.hardBox([0, 0.4, -0.75], [2.3, 0.78, 1.0], { s: 'wood' });
  for (const s of [-1, 1])
    for (const k of [-1, 1])
      out.rod([s * 0.95, 0, -0.75 + k * 0.4], [s * 0.95, 0.73, -0.75 - k * 0.4], 0.026, W(C.pole, { seg: 5 }));
  (out.soft ||= []).push({ P: [[-0.92, 0.788, -1.16], [0.62, 0.788, -1.16], [0.62, 0.788, -0.33], [-0.92, 0.788, -0.33]].map((p) => out.P(...p)), sign: 'map', uv: [0, 1], amp: 0, ph: 0, n: [1, 1] }); // prettier-ignore
  for (const [a, b] of [[-0.86, -1.1], [0.55, -1.08], [-0.84, -0.38]]) out.ball([a, 0.81, b], 0.045, T('#a79aa8', { seg: 7, rings: 5 })); // prettier-ignore
  // binoculars, a radio, a tin of pencils, a mug, a notebook
  out.in(0.82, 0.775, -0.5, 0.5, (o) => { for (const s of [-1, 1]) o.lathe([s * 0.045, 0, 0], [[0.03, 0], [0.032, 0.04], [0.045, 0.11], [0.048, 0.15]], W('#2f3a48', { seg: 9 })), o.lathe([s * 0.045, 0.15, 0], [[0.04, 0], [0, 0.002]], T('#7fc4d8', { seg: 9 })); }); // prettier-ignore
  out.box([0.92, 0.89, -0.98], [0.3, 0.22, 0.13], W(C.red)), out.box([0.92, 0.9, -0.91], [0.24, 0.12, 0.01], T(C.cream)), out.rod([1.04, 0.98, -1.0], [1.16, 1.42, -1.04], 0.006, T('#c9ced8', { seg: 4 })); // prettier-ignore
  out.lathe(
    [0.72, 0.775, -0.88],
    [
      [0.04, 0],
      [0.045, 0.11],
      [0.04, 0.11, DARK],
    ],
    W(C.teal, { seg: 9 }),
  );
  for (let i = 0; i < 4; i++)
    out.rod(
      [0.72, 0.8, -0.88],
      [0.7 + i * 0.02, 0.97 + (i % 2) * 0.02, -0.89 + i * 0.012],
      0.006,
      T([C.red, C.sun, C.blue, C.cream][i], { seg: 4 }),
    );
  mug(out, 0.5, 0.775, -0.45, C.sun);
  out.in(-0.35, 0.79, -0.5, 0.25, (o) => (o.box([0, 0.008, 0], [0.32, 0.012, 0.22], T(C.cream)), o.box([0, 0.016, 0], [0.006, 0.004, 0.22], T(C.navy)), o.rod([0.06, 0.02, 0.04], [0.16, 0.024, -0.05], 0.006, T(C.red, { seg: 4 })))); // prettier-ignore
  // the board: who came today
  easel(out, -1.25, -2.3, 0.35, 1.05, 1.5, C.pole2, (o, z0) => sign(o, 'count', 0, 0.86, z0(0.86) + 0.012, 0.95));
  trunk(out, 1.1, -2.35, -0.2, C.teal2, 0.85);
  // a telescope on three legs that looks at the river
  out.in(1.35, 0, -0.1, -0.75, (o) => tripod(o, 0, 0, 1.22, (q) => (q.rod([0, 0, -0.2], [0, 0.06, 0.3], 0.045, W(C.cream, { seg: 9 })), q.rod([0, 0.06, 0.3], [0, 0.07, 0.4], 0.058, W(C.navy, { seg: 9 })), q.rod([0, -0.01, -0.3], [0, 0, -0.2], 0.028, W(C.navy, { seg: 8 }))))); // prettier-ignore
  lantern(out, 0, 2.3, -1.4, { c: C.coral, k: 0.7 });
  pool(out, 0, 0.004, -1.2, 1.5, 1.0, { a: 0.3 });
}
export function tripod(out, x, z, h, top) {
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.52; out.rod([x + cos(a) * 0.34, 0, z + sin(a) * 0.34], [x, h - 0.08, z], 0.018, W(C.pole2, { seg: 5 })); } // prettier-ignore
  out.lathe([x, h - 0.1, z], [[0.045, 0], [0.05, 0.05], [0.03, 0.09]], W(HUE.iron, { seg: 8 })); // prettier-ignore
  out.in(x, h, z, 0, top);
  out.hard({ t: 'cyl', c: out.P(x, h / 2, z), r: 0.2, h: h / 2 }, { s: 'wood' });
}
/** the big tent of the maps: one side open, beds of the guides, books and a globe */
export function maps(out) {
  tent(out, 4.2, 2.7, 4.6, {
    c: '#f0dcb0',
    loud: C.sun,
    fly: 1.3,
    inner: (o, x, d) => {
      // a wall of maps and drawings in lamplight
      inside(o, -x + 0.02, x - 0.02, 1.5, d - 0.1, '#c88a58', { floor: '#8a5a54' });
      lit.box(o, [0, 0.035, -d + 0.5], [2.4, 0.7, 0.5], '#b5663a');
      sign(o, 'map2', 0, 1.12, -d + 0.13, 1.3);
      goods(o, -1.15, 1.15, 0.735, -d + 0.42, 'kj_ob', { k: 0.85 });
      for (const [a, b, c] of [[-1.15, 1.2, C.teal], [1.15, 1.15, C.sun]]) lit.flat(o, rect(a - 0.24, b - 0.24, a + 0.24, b + 0.2), -d + 0.13, c), lit.flat(o, rect(a - 0.19, b - 0.19, a + 0.19, b + 0.15), -d + 0.134, C.cream); // prettier-ignore
      lit.flat(o, disc(-1.15, 1.18, 0.1, 9, 0.07), -d + 0.138, '#8a7a90');
      lit.flat(o, disc(1.15, 1.13, 0.06, 9, 0.11), -d + 0.138, '#7a9a5a');
      bed(o, -1.05, -1.7, 0, [C.blue, C.cream, C.coral]);
      stool(o, 0.9, -1.9, C.red);
      stormLamp(o, 0.9, 0.46, -1.9, C.teal);
    },
  });
  sign(out, 'welcome', 0, 2.0, 1.34, 2.0, { board: C.pole2, t: 0.04 });
  for (const s of [-1, 1]) out.rod([s * 0.8, 2.25, 1.36], [s * 0.55, 2.6, 1.3], 0.01, T(C.cream, { seg: 3 }));
  lantern(out, -1.4, 1.85, 1.0, { c: C.coral, k: 0.85 });
  // solar panel on the ground, its cable
  out.in(2.0, 0, 1.0, -0.5, (o) => {
    o.box([0, 0.32, 0], [0.9, 0.04, 0.6], W(C.cream, { pitch: 0.7 }));
    o.box([0, 0.345, 0.012], [0.84, 0.012, 0.54], W('#2a3a72', { pitch: 0.7 }));
    o.hardBox([0, 0.28, 0], [0.9, 0.56, 0.5], { s: 'metal' });
  });
}
/** the stand: a chest with shelves under a roof of straw, everything in lamplight */
export function stall(out) {
  const w = 2.7,
    d = 1.5;
  straw(out, -w / 2, w / 2, -d, 0.35, 2.2, 3.15, { seed: 12, rows: 4, over: 0.32 });
  for (const s of [-1, 1])
    for (const z of [0.2, -d + 0.06]) post(out, s * (w / 2 - 0.06), z, 2.34, { r: 0.06, c: C.pole2 });
  out.span([-w / 2 + 0.1, 0, -d], [w / 2 - 0.1, 2.2, -d + 0.09], W(C.pole2, { s: 'wood' }));
  for (const s of [-1, 1])
    out.span(
      [s * (w / 2 - 0.05) - 0.045, 0, -d + 0.05],
      [s * (w / 2 - 0.05) + 0.045, 2.2, -0.3],
      W(C.plank2, { s: 'wood' }),
    );
  // behind: planks, somebody has painted a ripper on them, water cans on a bench
  out.in(0, 0, -d - 0.004, PI, (o) => {
    for (let i = 1; i < 9; i++) flat(o, rect(-w / 2 + 0.1 + i * 0.278 - 0.012, 0.03, -w / 2 + 0.1 + i * 0.278 + 0.012, 2.17), 0.002, C.plank3);
    for (const [r, c] of [[0.62, C.navy], [0.55, C.sun], [0.44, C.coral], [0.3, C.cream], [0.13, C.teal]]) flat(o, disc(0.1, 1.36, r, 22), 0.008 + (0.62 - r) * 0.04, c); // prettier-ignore
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4,
        at = (r, t) => [0.1 + sin(a + t) * r, 1.36 + cos(a + t) * r];
      flat(o, [at(0.31, 0.22), at(0.31, -0.22), at(0.52, 0.12)], 0.034, i % 2 ? C.navy : C.cream);
    }
    o.box([-0.1, 0.4, 0.24], [1.9, 0.06, 0.36], W(C.plank, { s: 'wood' }));
    for (const x of [-0.9, 0.7]) o.box([x, 0.19, 0.24], [0.08, 0.38, 0.3], W(C.plank2));
    for (const [x, c] of [[-0.75, C.sun], [-0.3, C.teal], [0.45, C.coral]]) o.box([x, 0.59, 0.24], [0.3, 0.32, 0.2], W(c)), o.rod([x - 0.08, 0.8, 0.24], [x + 0.08, 0.8, 0.24], 0.022, W(c, { seg: 6 })), o.rod([x + 0.1, 0.74, 0.24], [x + 0.1, 0.8, 0.24], 0.03, W(C.navy, { seg: 7 })); // prettier-ignore
  });
  out.in(0, 0, -0.35, 0, (o) => {
    inside(o, -w / 2 + 0.1, w / 2 - 0.1, 2.18, d - 0.46, '#c97a42', { floor: '#7a4a48' });
    for (const [y, l] of [[1.02, 'tbt_jto'], [1.4, 'ototvt'], [1.78, 'bjtstb']]) shelf(o, -1.15, 1.15, y, -d + 0.5, 0.2), goods(o, -1.12, 1.12, y, -d + 0.62, l, { seed: y * 31 }); // prettier-ignore
  });
  counter(out, -w / 2 + 0.12, w / 2 - 0.12, -0.42, 0.02, 0.86, C.teal, C.plank3);
  for (let i = 0; i < 6; i++) flat(out, [[-1.1 + i * 0.4, 0.12], [-0.9 + i * 0.4, 0.4], [-1.1 + i * 0.4, 0.68], [-1.3 + i * 0.4, 0.4]].map(([x, y]) => [max(-1.2, min(1.2, x)), y]), 0.03, i % 2 ? C.sun : C.cream); // prettier-ignore
  sign(out, 'stand', 0, 2.02, 0.38, 1.75, { board: C.navy, t: 0.035, edge: 0.04 });
  // a tray of tops on the counter, a spring scale of leather bands
  out.box([-0.55, 0.875, -0.18], [0.8, 0.03, 0.34], W(C.pole2));
  for (let i = 0; i < 5; i++) out.lathe([-0.85 + i * 0.15, 0.89, -0.18 + (i % 2) * 0.1], [[0.012, 0], [0.062, 0.05], [0.066, 0.075], [0.02, 0.095], [0.014, 0.13]], W([C.red, C.sun, C.mint, C.pink, C.blue][i], { seg: 10 })); // prettier-ignore
  basket(out, 0.75, 0.86, -0.2, 0.17, 0.12, C.thatch3, [C.coral, C.sun, C.teal]);
  lantern(out, -0.75, 2.12, 0.1, { c: C.red, k: 0.8 });
  lantern(out, 0.75, 2.12, 0.1, { c: C.sun, k: 0.8 });
  pool(out, 0, 0.004, 0.7, 1.6, 0.9, { a: 0.4 });
}
/** four posts, a tank of blue plastic, a shower below behind mats */
export function tower(out) {
  const h = 2.5,
    q = 1.05;
  for (const a of [-1, 1])
    for (const b of [-1, 1]) post(out, a * q, -q - 0.1 + b * q, h, { r: 0.08, lx: -a * 0.12, lz: -b * 0.12 });
  out.span([-1.15, h, -2.25], [1.15, h + 0.09, 0.05], W(C.plank2, { cap: C.plank, s: 'deck' }));
  holdOn(out, -1.1, 1.1, h + 0.09, 0.07);
  for (const [z, s] of [[0, 1], [-2.2, -1]]) for (const k of [-1, 1]) out.rod([k * 0.95, 0.3, z - 0.1 * s], [-k * 0.95, 2.3, z - 0.1 * s], 0.035, W(C.pole2, { seg: 5 })); // prettier-ignore
  out.lathe([0, h + 0.09, -1.1], [[0.78, 0], [0.8, 0.1], [0.76, 0.18], [0.8, 0.26], [0.8, 0.62], [0.76, 0.7], [0.8, 0.78], [0.8, 1.05], [0.5, 1.28], [0.28, 1.33], [0.28, 1.42], [0, 1.42]], W(C.blue, { s: 'metal', seg: 16 })); // prettier-ignore
  out.tube(
    [
      [0.5, h + 0.2, -0.45],
      [0.95, h - 0.1, -0.3],
      [0.98, 1.95, -0.35],
      [0.4, 1.95, -0.9],
    ],
    0.03,
    W(C.sun),
  );
  out.lathe(
    [0.4, 1.82, -0.9],
    [
      [0.13, 0],
      [0.04, 0.1],
    ],
    W(C.sun, { seg: 10 }),
  );
  mat(out, [-1.0, -2.1], [1.0, -2.1], 1.75);
  mat(out, [-1.0, -0.1], [-1.0, -2.1], 1.75);
  mat(out, [1.0, -2.1], [1.0, -0.1], 1.75);
  // the curtain, half open, and a towel
  cloth(out, [[-0.95, 1.85, -0.04], [0.15, 1.85, -0.04], [0.05, 0.35, 0.0], [-0.92, 0.35, 0.0]], C.coral, { n: [6, 5], amp: 0.06 }); // prettier-ignore
  for (let i = 0; i < 3; i++) cloth(out, [[-0.95, 1.6 - i * 0.42, -0.02], [0.13, 1.6 - i * 0.42, -0.02], [0.12, 1.5 - i * 0.42, -0.015], [-0.95, 1.5 - i * 0.42, -0.015]], C.cream, { n: [6, 1], amp: 0.06 }); // prettier-ignore
  out.rod([-1.0, 1.87, -0.05], [1.0, 1.87, -0.05], 0.02, W(C.pole, { seg: 5 }));
  for (let i = 0; i < 6; i++) out.box([-0.75 + i * 0.3, 0.02, -1.1], [0.24, 0.04, 1.8], W(i % 2 ? C.plank : C.plank2));
  // steps up to the tank
  for (const s of [-1, 1])
    out.rod([1.3, 0, -1.1 + s * 0.24], [1.14, 2.75, -1.1 + s * 0.24], 0.035, W(C.pole, { seg: 6 }));
  for (let i = 0; i < 8; i++)
    out.rod(
      [1.29 - i * 0.018, 0.3 + i * 0.3, -1.36],
      [1.29 - i * 0.018, 0.3 + i * 0.3, -0.84],
      0.024,
      W(C.pole2, { seg: 5 }),
    );
}
/** the hide: a low hut of reed with a long gap towards the water, a camera on its legs */
export function hide(out) {
  const w = 2.8,
    d = 2.0;
  straw(out, -w / 2, w / 2, -d, 0.1, 2.05, 2.75, {
    seed: 21,
    rows: 3,
    over: 0.35,
    cols: [C.reed2, '#c9b45c', C.straw],
  });
  for (const s of [-1, 1])
    for (const z of [0, -d + 0.05]) post(out, s * (w / 2 - 0.08), z, 2.18, { r: 0.055, c: C.pole2 });
  // towards the water: a mat up to 1.05 and one above, leaves stuck in it
  mat(out, [-w / 2 + 0.1, 0], [w / 2 - 0.1, 0], 0.95);
  mat(out, [-w / 2 + 0.115, 0], [-w / 2 + 0.115, -d + 0.1], 1.8);
  mat(out, [w / 2 - 0.1, -d + 0.1], [w / 2 - 0.1, -0.05], 1.0);
  const r = dice(5);
  for (let i = 0; i < 26; i++) {
    const x = -1.35 + i * 0.108,
      h = r.in(0.75, 1.15);
    out.poly(
      [
        [x - 0.045, 0.1, 0.05 + (i % 4) * 0.012],
        [x + 0.045, 0.1, 0.05 + (i % 4) * 0.012],
        [x + r.in(-0.1, 0.1), h, 0.09 + (i % 4) * 0.012],
      ],
      T(r.of([C.reed, C.reed2, C.reed3]), { two: 1 }),
    );
  }
  // the bench inside, a shelf under the gap, a book of birds, the camera
  beam(out, [-1.1, 0.42, -1.5], [0.35, 0.48, -1.1], C.plank3, { s: 'wood' });
  for (const x of [-0.9, 0.15]) beam(out, [x - 0.05, 0, -1.42], [x + 0.05, 0.42, -1.18], C.plank2);
  beam(out, [-1.2, 0.9, -0.36], [0.2, 0.94, -0.06], C.plank);
  out.in(-0.8, 0.945, -0.2, 0.2, (o) => (o.box([0, 0.012, 0], [0.3, 0.025, 0.2], W(C.teal)), o.box([0, 0.027, 0], [0.27, 0.006, 0.18], T(C.cream)), o.box([-0.07, 0.033, 0], [0.08, 0.004, 0.08], T(C.coral)))); // prettier-ignore
  mug(out, -0.4, 0.94, -0.2, C.red);
  tripod(out, 0.7, -0.45, 1.28, (o) => {
    o.box([0, 0.08, -0.08], [0.2, 0.15, 0.11], W('#2f2f46'));
    o.lathe([0, 0.08, -0.02], [[0.05, 0], [0.055, 0.14], [0.07, 0.16], [0.07, 0.3], [0.05, 0.3, '#1e1b45'], [0, 0.29]], W('#3c3a58', { seg: 12, tilt: [0, PI / 2, 0] })); // prettier-ignore
    o.box([0, 0.18, -0.08], [0.09, 0.05, 0.08], W('#23233a'));
    o.box([0, 0.08, 0.2], [0.15, 0.03, 0.05], W(C.red));
  });
  sign(out, 'hush', -0.45, 1.35, -d + 0.02, 0.8, { board: C.pole2, t: 0.03, edge: 0.03 });
}
/** an old truck, high on its wheels, everybody's: teal, a cream roof, a rack full of things */
export function truck(out) {
  // front at z 0 looks to +z; 4.7 long, 1.9 wide
  const w = 0.93,
    c = '#2f8f8a',
    c2 = '#267a78',
    cr = '#f6e4bd';
  const slab = (x0, y0, z0, x1, y1, z1, k, o) => out.span([x0, y0, z0], [x1, y1, z1], W(k, o));
  // the frame and what is under it
  slab(-w + 0.12, 0.42, -4.5, w - 0.12, 0.62, -0.1, '#3a2f48');
  // bonnet, with a chamfer to the front
  slab(-w + 0.16, 0.62, -1.3, w - 0.16, 1.12, -0.12, c, { cap: tone(c, 0.12) });
  slab(-w + 0.24, 0.72, -0.13, w - 0.24, 1.04, -0.08, '#24304a');
  for (let i = 0; i < 7; i++) slab(-0.6 + i * 0.19, 0.74, -0.08, -0.54 + i * 0.19, 1.02, -0.06, cr);
  for (const s of [-1, 1]) {
    // wings over the front wheels
    slab(s > 0 ? w - 0.17 : -w, 0.92, -1.35, s > 0 ? w : -w + 0.17, 1.06, -0.2, c2, { cap: tone(c, 0.05) });
    slab(s > 0 ? w - 0.17 : -w, 0.62, -0.32, s > 0 ? w : -w + 0.17, 0.92, -0.16, c2);
    out.lathe([s * (w - 0.24), 0.9, -0.1], [[0.1, 0], [0.11, 0.05], [0.09, 0.06, '#fff3cf'], [0, 0.075]], W(cr, { seg: 12, tilt: [0, PI / 2, 0] })); // prettier-ignore
    slab(s * 0.62 - 0.05, 0.5, -0.1, s * 0.62 + 0.05, 0.62, 0.1, '#3a2f48');
    // doors and the side
    slab(s > 0 ? w - 0.05 : -w - 0.01, 0.6, -2.35, s > 0 ? w + 0.01 : -w + 0.05, 1.22, -1.35, c);
    slab(s > 0 ? w - 0.05 : -w, 0.92, -4.6, s > 0 ? w : -w + 0.05, 1.3, -2.35, c2);
    slab(s * w - 0.02, 0.86, -2.3, s * w + 0.02, 0.92, -1.4, cr);
    slab(s * w - 0.015, 1.05, -2.2, s * w + 0.02, 1.09, -2.02, C.sun);
    // posts of the cab
    for (const z of [-1.42, -2.33])
      slab(s * (w - 0.06) - 0.04, 1.2, z - 0.05, s * (w - 0.06) + 0.04, 1.93, z + 0.05, cr);
    out.box([s * (w + 0.12), 1.32, -1.42], [0.16, 0.2, 0.04], W('#3a2f48'));
    for (const z of [-0.78, -3.72]) {
      out.lathe([s * (w - 0.16), 0.4, z], [[0.2, s * 0.17 - 0.0], [0.4, s * 0.15], [0.42, s * 0.08], [0.42, -s * 0.06], [0.4, -s * 0.1], [0.2, -s * 0.1]], W('#34304a', { seg: 16, tilt: [0, 0, -PI / 2], two: 1 })); // prettier-ignore
      out.lathe([s * (w - 0.16), 0.4, z], [[0.21, s * 0.165], [0.07, s * 0.15], [0.07, s * 0.19], [0, s * 0.19]], W(cr, { seg: 12, tilt: [0, 0, -PI / 2], two: 1 })); // prettier-ignore
      out.hard({ t: 'box', c: out.P(s * (w - 0.16), 0.4, z), h: [0.12, 0.4, 0.4], a: out.f.a }, { s: 'metal' });
    }
  }
  // windscreen, open to the front, sky in it
  out.poly([[-w + 0.1, 1.2, -1.4], [w - 0.1, 1.2, -1.4], [w - 0.1, 1.86, -1.46], [-w + 0.1, 1.86, -1.46]], W('#7fb6bc', { two: 1, back: '#4b6a80' })); // prettier-ignore
  out.poly([[-0.6, 1.24, -1.39], [-0.25, 1.24, -1.39], [0.1, 1.82, -1.443], [-0.25, 1.82, -1.443]], { m: 'mark', c: '#d8eadc', s: null }); // prettier-ignore
  slab(-0.03, 1.2, -1.42, 0.03, 1.88, -1.38, cr);
  slab(-w + 0.02, 1.88, -2.6, w - 0.02, 1.97, -1.3, cr, { s: 'metal' });
  slab(-w + 0.1, 0.62, -2.3, w - 0.1, 1.0, -1.6, C.coral, { cap: tone(C.coral, 0.1) });
  slab(-w + 0.1, 1.0, -2.32, w - 0.1, 1.5, -2.2, C.coral);
  out.tube([[-0.4, 1.12, -1.55], [-0.62, 1.22, -1.62], [-0.4, 1.32, -1.68], [-0.18, 1.22, -1.62], [-0.4, 1.12, -1.55]], 0.016, W('#2f2f46')); // prettier-ignore
  // the bed behind: boards, sacks, a spare wheel, a tarpaulin over a bow
  slab(-w + 0.05, 0.88, -4.6, w - 0.05, 0.94, -2.4, C.plank2, { cap: C.plank });
  slab(-w + 0.01, 0.92, -4.64, w - 0.01, 1.3, -4.58, c);
  sign2(out, 'plate', 0, 0.62, -4.66, 0.5);
  sack(out, -0.45, 0.94, -3.0, C.cream);
  sack(out, 0.2, 0.94, -2.9, '#f0dcb4', 0.95);
  crate(out, 0.35, -3.7, 0.7, 0.4, 0.5, { y: 0.94, s: null, fill: ['#e8963a', '#ffb84a'] });
  basket(out, -0.42, 0.94, -3.8, 0.26, 0.34, C.thatch3);
  out.hardBox([0, 1.05, -3.5], [w * 2, 0.5, 2.3], { s: 'metal' });
  out.hardBox([0, 0.85, -0.72], [w * 2, 0.54, 1.3], { s: 'metal' });
  out.hardBox([0, 1.3, -1.95], [w * 2, 1.36, 1.2], { s: 'metal' });
  // the rack: a mattress rolled up, a spade, a can, a canoe paddle
  for (const z of [-1.5, -2.4]) slab(-w + 0.04, 1.97, z - 0.03, w - 0.04, 2.05, z + 0.03, '#3a2f48');
  out.rod([-0.6, 2.22, -1.85], [0.65, 2.22, -1.85], 0.2, W(C.pink, { seg: 11 }));
  for (const x of [-0.35, 0.35])
    out.rod([x - 0.03, 2.22, -1.85], [x + 0.03, 2.22, -1.85], 0.212, W(C.cream, { seg: 11 }));
  out.box([0.1, 2.15, -2.32], [1.0, 0.16, 0.3], W(C.sun));
  // a map lies on the bonnet: this is how one leaves
  (out.soft ||= []).push({ P: [[-0.55, 1.128, -0.92], [0.5, 1.128, -0.98], [0.54, 1.128, -0.26], [-0.5, 1.128, -0.2]].map((p) => out.P(...p)), sign: 'map', uv: [0, 1], amp: 0, ph: 0, n: [1, 1] }); // prettier-ignore
  mug(out, 0.62, 1.12, -0.5, C.red);
}
/** lettering on a front that looks to -z */
const sign2 = (out, name, x, y, z, w) => out.in(x, y, z, PI, (o) => sign(o, name, 0, 0, 0, w));
/** the ring of stones, the fire, the kettle; three logs to sit on lie round it. In the space of the fire */
export function fire(out) {
  const r = dice(2);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 2 * PI,
      k = r.in(0.1, 0.15);
    out.lathe([cos(a) * 0.62, -0.03, sin(a) * 0.62], [[k * 0.9, 0], [k * 1.15, k * 0.6], [k * 0.7, k * 1.35], [k * 0.2, k * 1.5]], W(r.of(['#8d8290', '#a1949c', '#766c80']), { seg: 6 })); // prettier-ignore
  }
  out.hard({ t: 'cyl', c: out.P(0, 0.09, 0), r: 0.74, h: 0.09 }, { s: 'stone' });
  out.lathe(
    [0, 0.0, 0],
    [
      [0.52, 0.02],
      [0.3, 0.06],
      [0, 0.08],
    ],
    W('#4b3d52', { seg: 12 }),
  );
  for (let i = 0; i < 6; i++) { const a = i * 1.05; out.rod([cos(a) * 0.55, 0.05, sin(a) * 0.55], [cos(a) * 0.06, 0.26, sin(a) * 0.06], 0.045, W(i % 2 ? '#5c4450' : C.bark, { seg: 6 })); } // prettier-ignore
  // a grate with the big kettle, everybody's
  for (const k of [-1, 1]) out.rod([k * 0.72, 0, 0.1], [k * 0.7, 0.74, 0.1], 0.022, W(HUE.iron, { seg: 5 }));
  out.rod([-0.78, 0.72, 0.1], [0.78, 0.72, 0.1], 0.018, W(HUE.iron, { seg: 5 }));
  out.rod([0.12, 0.72, 0.1], [0.12, 0.6, 0.1], 0.008, T(HUE.iron, { seg: 4 }));
  out.lathe([0.12, 0.34, 0.1], [[0.1, 0], [0.13, 0.08], [0.09, 0.19], [0.03, 0.22]], W('#4a4258', { seg: 11 })); // prettier-ignore
  out.tube(
    [
      [0.02, 0.5, 0.1],
      [0.12, 0.63, 0.1],
      [0.22, 0.5, 0.1],
    ],
    0.009,
    T(HUE.iron),
  );
  steam(out, 0.12, 0.66, 0.1, 0.22, 1.0);
  pool(out, 0, 0.006, 0, 2.6, 2.4, { c: '#ff9a4e', a: 0.4 });
}
/** the flames themselves, moved by life.js. k: which of three */
export function flame(out, k) {
  const r = dice(k * 7 + 3);
  for (let i = 0; i < 4; i++) {
    const a = i * 0.8 + k,
      h = (0.62 - k * 0.1) * r.in(0.8, 1.15),
      w = 0.2 - k * 0.04,
      x = r.in(-0.12, 0.12),
      z = r.in(-0.12, 0.12),
      q = (u, y) => [x + cos(a) * u, 0.1 + y, z + sin(a) * u],
      f = (s, c) => out.poly([q(-w * s, 0), q(w * s, 0), q(w * 0.85 * s, h * 0.35 * s), q(w * 0.2 * s, h * s), q(-w * 0.7 * s, h * 0.45 * s)], { m: 'glow', c, s: null, two: 1 }); // prettier-ignore
    f(1, ['#ff7a35', '#ff9a3e', '#ffb54e'][k]);
    f(0.6, '#ffd873');
  }
}
/** a log one sits on, a blanket over it. At its middle */
export function log(out, x, z, yaw, c, l = 1.7) {
  out.in(x, 0, z, yaw, (o) => {
    o.rod([-l / 2, 0.2, 0], [l / 2, 0.2, 0], 0.21, W(C.bark, { seg: 10 }));
    for (const s of [-1, 1]) o.lathe([s * (l / 2 + 0.004), 0.2, 0], [[0, 0], [0.2, 0.001]], W(C.plank3, { seg: 10, tilt: [0, 0, (-s * PI) / 2], two: 1 })), o.lathe([s * (l / 2 + 0.01), 0.2, 0], [[0, 0], [0.12, 0.001]], W(C.plank, { seg: 10, tilt: [0, 0, (-s * PI) / 2], two: 1 })); // prettier-ignore
    if (c) c.forEach((k, i) => o.box([-0.25 + i * 0.16, 0.32, 0], [0.16, 0.2, 0.44], W(k)));
    o.hardBox([0, 0.2, 0], [l, 0.42, 0.42], { s: 'wood' });
  });
}
/** cloth of the camp on a line between two poles: three wide ones in patterns, small things between them */
export function lines(out) {
  post(out, -2.1, 0, 2.05, { r: 0.05 });
  post(out, 2.1, 0, 2.0, { r: 0.05, c: C.pole2 });
  for (const [z, y, w] of [[0.02, 1.98, 'hkhs'], [-0.62, 1.94, 'shht']]) washing(out, [-2.1, y, z], [2.1, y - 0.03, z], w, z ? [C.sun, C.pink, C.teal, C.cream, C.coral] : [C.teal, C.cream, C.red, C.sun, C.blue]); // prettier-ignore
  for (const s of [-1, 1]) out.rod([s * 2.1, 1.95, -0.66], [s * 2.1, 1.95, 0.06], 0.03, W(C.pole, { seg: 5 }));
  basket(out, 0.95, 0, 0.75, 0.28, 0.3, C.thatch3, [C.cream, C.sun, C.pink]);
  out.lathe([0.2, 0, 0.8], [[0.3, 0], [0.38, 0.26], [0.35, 0.26, '#c8e4dc'], [0, 0.2]], W(C.blue, { seg: 14, s: 'metal' })); // prettier-ignore
}
export { rect, disc, bulbs, pot, topPic, min };
