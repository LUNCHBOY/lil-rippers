// Everything in the alley that is not a house: the ground, walls and fences, stairs, the notice board, lantern strings, what lies beyond the
// roofs. Kit pieces in the manner of game/js/map/street.js. Pure, runs in node.
import { tone, mix, dice } from '../../map/shape.js';
import { limbsOf } from '../../map/plants.js';
import { cable } from '../../map/street.js';
import { C } from './look.js';
import { holdOn, slope, ridge } from './houses.js';
import { beam, flat, rect, disc, lit, sign, lantern, pool, cloth, boards, doors, noren, shoji, frame } from './wood.js';
import { washing } from './fronts.js';
import { planter, bicycle, bottles } from './small.js';
import { BOWL_AT } from './plan.js';
const { PI, cos, sin, hypot, atan2, floor, round, max, min } = Math,
  W = (o) => ({ m: 'wall', s: null, ...o });
/** what the long side of a house behind a fence shows: one large thing each, above the fence. l: half its length, h: its eaves, f: its face, c: its wall */
const LOOKS = {
  /** a storehouse: slate tiles laid as diamonds between white joints, and small windows with thick white frames */
  slate(p, l, h, f, c) {
    const [y0, y1] = [h - 3.9, h - 1.72], k = 0.36, white = tone(C.cream, -0.04); // prettier-ignore
    flat(p, rect(-l, y0, l, y1), f + 0.01, white);
    for (let j = 0; j < 6; j++)
      for (let u = -l + (j % 2 ? k : 0); u <= l + 0.01; u += k * 2) {
        // a diamond: the topmost and those at the ends are cut in half
        const v = y1 - 0.02 - j * k, e = k * 0.84, L = u - e < -l, R = u + e > l, P = L ? [[u, v - e]] : [[u - e, v], [u, v - e]]; // prettier-ignore
        if (!R) P.push([u + e, v]);
        if (j) P.push([u, v + e]);
        if (P.length < 3) continue;
        flat(p, P, f + 0.018, (j + round(u / k)) % 5 ? '#59587c' : '#6a6890');
      }
    beam(p, [0.01 - l, y1, f], [l - 0.01, y1 + 0.14, f + 0.09], white), beam(p, [0.01 - l, h - 0.26, f], [l - 0.01, h, f + 0.12], tone(c, 0.12));
    for (const u of [-0.45, 0.45]) {
      const a = u * l, y = h - 0.98; // prettier-ignore
      for (const [s, z, k] of [[0.62, 0.02, tone(c, 0.2)], [0.5, 0.06, white], [0.38, 0.09, '#ffd58a']]) p.box([a, y, f + z / 2], [s * 1.5, s, z], { m: k[1] === 'f' && z > 0.08 ? 'glow' : 'wall', c: k, s: null, skip: 'z' }); // prettier-ignore
      for (const e of [-0.1, 0.1]) beam(p, [a + e - 0.02, y - 0.19, f + 0.09], [a + e + 0.02, y + 0.19, f + 0.11], C.beam);
    }
  },
  /** dark boards, and one long window with bars, somebody's evening behind it */
  bars(p, l, h, f) {
    boards(p, -l, h - 3.6, l, h, f + 0.012, '#6d4452', { up: 1, w: 0.62 });
    const [a, b, y0, y1] = [-l * 0.66, l * 0.66, h - 1.75, h - 0.6]; // prettier-ignore
    shoji(p, a, y0, b, y1, f + 0.045, { nx: 9, ny: 2, glow: '#ffd58a', c: C.beam, t: 0.05 });
    frame(p, a, y0, b, y1, f + 0.012, 0.12, C.wood, { d: 0.12 });
    p.poly([[a - 0.3, y1 + 0.16, f + 0.5], [b + 0.3, y1 + 0.16, f + 0.5], [b + 0.3, y1 + 0.42, f + 0.02], [a - 0.3, y1 + 0.42, f + 0.02]], W({ c: C.tile2, two: 1, back: C.beam })); // prettier-ignore
  },
  /** paper windows along the whole floor and a low balcony before them, bedding out to air */
  balcony(p, l, h, f, c) {
    const [a, b, y0, y1] = [0.33 - l, l - 0.33, h - 2.05, h - 0.42]; // prettier-ignore
    shoji(p, a, y0, b, y1, f + 0.012, { nx: 10, ny: 3, glow: '#ffd890', c: C.wood, t: 0.045 });
    frame(p, a, y0, b, y1, f, 0.12, C.wood, { d: 0.08 });
    beam(p, [0.05 - l, y0 - 0.3, f], [l - 0.05, y0 - 0.14, f + 0.34], C.wood2);
    for (const v of [y0 + 0.24, y0 + 0.62]) beam(p, [0.08 - l, v, f + 0.26], [l - 0.08, v + 0.07, f + 0.32], C.wood2);
    for (let i = 0; i <= 6; i++) { const u = 0.1 - l + ((2 * l - 0.3) * i) / 6; beam(p, [u, y0 - 0.14, f + 0.255], [u + 0.1, y0 + 0.76, f + 0.335], C.beam); } // prettier-ignore
    for (const [u, w, k, m] of [[-l * 0.42, 1.25, C.mint, C.cream], [l * 0.36, 1.05, C.cream, C.red2]]) {
      const P = (s, d) => [[u - w / 2, y0 + 0.72, f + d], [u - w / 2, y0 - 0.1, f + d], [u + w / 2, y0 - 0.1 + 0.05 * s, f + d], [u + w / 2, y0 + 0.72, f + d]]; // prettier-ignore
      p.box([u, y0 + 0.72, f + 0.295], [w, 0.07, 0.17], W({ c: tone(k, 0.1) })), p.poly(P(1, 0.396), W({ c: k })), flat(p, rect(u - w / 2, y0 + 0.12, u + w / 2, y0 + 0.36), f + 0.402, m); // prettier-ignore
    }
    flat(p, rect(-l, h - 3.6, l, y0 - 0.32), f + 0.01, tone(c, -0.14));
  },
};
/** the middle of the paved strip, from the home to the bath house */
const WAY = [[0, 21], [0, 19.4], [0, 13], [0, 7.6], [1.15, 4.7], [3.3, 2.1], [4.05, -1], [4.0, -5], [4.0, -12], [4.05, -20.4], [4.05, -22]]; // prettier-ignore
/** a point on it: s from 0 to 1 over all of its length, t metres to the right */
const way = (() => {
  const L = [],
    at = (u) => {
      const i = min(WAY.length - 4, Math.floor(u)),
        t = u - i,
        P = WAY.slice(i, i + 4);
      return [0, 1].map((k) => {
        const [a, b, c, d] = P.map((p) => p[k]);
        return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
      });
    };
  let l = 0,
    o = at(0);
  for (let i = 0; i <= 400; i++) {
    const p = at((i / 400) * (WAY.length - 3) * 0.9999);
    l += hypot(p[0] - o[0], p[1] - o[1]);
    L.push([l, ...p]);
    o = p;
  }
  return {
    long: l,
    at(s, t) {
      let i = 1;
      while (i < 400 && L[i][0] < s) i++;
      const [a, b] = [L[i - 1], L[i]],
        k = (s - a[0]) / (b[0] - a[0] || 1),
        d = [b[1] - a[1], b[2] - a[2]],
        n = hypot(...d) || 1;
      return [a[1] + d[0] * k - (d[1] / n) * t, 0, a[2] + d[1] * k + (d[0] / n) * t];
    },
  };
})();
/** a round patch, as an outline from above: [x, z], ... */
const patch = (x, z, a, b, seed = 1) =>
  Array.from({ length: 16 }, (_, i) => {
    const t = (i / 16) * 2 * PI,
      l = 1 + 0.13 * sin(2 * t + seed) + 0.08 * sin(3 * t - seed * 2);
    return [x + cos(t) * a * l, z - sin(t) * b * l];
  });
/** what is left of the outline P (no hollows, turning left seen from above) when Q is cut out of it: a list of outlines */
const without = (P, Q) => {
  const [a, b] = [P, Q].map((l) => [0, 1].map((k) => [min(...l.map((p) => p[k])), max(...l.map((p) => p[k]))]));
  if ([0, 1].some((k) => a[k][0] >= b[k][1] || b[k][0] >= a[k][1])) return [P];
  const out = [],
    // the part of L on one side (q 1: outside, -1: inside) of the line from u to v
    side = (L, u, v, q) =>
      L.flatMap((p, i) => {
        const n = L[(i + 1) % L.length],
          f = (e) => q * ((v[0] - u[0]) * (e[1] - u[1]) - (v[1] - u[1]) * (e[0] - u[0])),
          [g, h] = [f(p), f(n)],
          t = g / (g - h);
        return [...(g >= 0 ? [p] : []), ...(g * h < 0 ? [[p[0] + (n[0] - p[0]) * t, p[1] + (n[1] - p[1]) * t]] : [])];
      }),
    size = (L) => L.reduce((s, p, i) => s + p[0] * L[(i + 1) % L.length][1] - L[(i + 1) % L.length][0] * p[1], 0) / 2;
  let rest = P;
  for (let i = 0; i < Q.length && rest.length > 2; i++) {
    const [u, v] = [Q[i], Q[(i + 1) % Q.length]],
      o = side(rest, u, v, 1);
    if (o.length > 2 && size(o) < -1e-4) out.push(o);
    rest = side(rest, u, v, -1);
  }
  return rest.length > 2 && size(rest) < -1e-5 ? out : [P];
};
/** stencils on crates */
const MARKS = {
  fish(out, x, y, z, r) {
    flat(out, disc(x, y, r, 18), z, C.cream);
    flat(out, disc(x - r * 0.1, y, r * 0.5, 14, r * 0.3), z + 0.006, C.red2);
    flat(out, [[x + r * 0.3, y], [x + r * 0.7, y - r * 0.3], [x + r * 0.7, y + r * 0.3]], z + 0.006, C.red2); // prettier-ignore
    flat(out, disc(x - r * 0.35, y + r * 0.06, r * 0.06, 7), z + 0.012, C.cream);
  },
  top(out, x, y, z, r) {
    flat(out, disc(x, y, r, 18), z, C.cream);
    flat(out, [[x - r * 0.16, y - r * 0.1], [x, y - r * 0.62], [x + r * 0.16, y - r * 0.1]], z + 0.006, C.navy); // prettier-ignore
    flat(out, disc(x, y, r * 0.62, 16, r * 0.24), z + 0.012, C.red);
    flat(out, rect(x - r * 0.07, y + r * 0.2, x + r * 0.07, y + r * 0.6), z + 0.012, C.navy);
  },
  drop(out, x, y, z, r, c = C.cream, c2 = C.indigo) {
    flat(out, disc(x, y, r, 20), z, c);
    for (const a of [PI / 2, PI / 2 + (2 * PI) / 3, PI / 2 + (4 * PI) / 3]) {
      const [u, v] = [cos(a), sin(a)], q = r * 0.24, m = [x + u * r * 0.52, y + v * r * 0.52]; // prettier-ignore
      flat(out, disc(...m, q, 12), z + 0.006, c2);
      flat(out, [[m[0] - v * q * 0.94 - u * q * 0.3, m[1] + u * q * 0.94 - v * q * 0.3], [x + u * r * 0.06, y + v * r * 0.06], [m[0] + v * q * 0.94 - u * q * 0.3, m[1] - u * q * 0.94 - v * q * 0.3]], z + 0.009, c2); // prettier-ignore
    }
  },
};
export const THINGS = {
  jground: {
    label: 'The ground',
    defaults: { size: [24, 0.5, 54] },
    options: {},
    build(it, out) {
      out.with({ m: 'ground', s: 'ground' }, () => {
        out.span([-30, -0.5, -48], [38, 0, 44], { c: C.road, skip: 'XxyYzZ' });
      });
      // Three heights, 1.5 cm apart, so that nothing flickers from far away: the road; the earth and the sand, each cut out of what it lies
      // on; the stones. Feet stand on the middle one
      const LOW = -0.015,
        TOP = 0.015,
        earth = [],
        lay = (P, c) => {
          for (const Q of P.length > 8 ? P.map((p, i) => [mid(P), p, P[(i + 1) % P.length]]) : [P]) {
            const now = earth.splice(0).flatMap((e) => without(e.P, Q).map((q) => ({ P: q, c: e.c })));
            earth.push(...now, { P: Q, c });
          }
        },
        mid = (P) => [0, 1].map((k) => P.reduce((s, p) => s + p[k] / P.length, 0)),
        box = (x0, z0, x1, z1) => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]]; // prettier-ignore
      const r = dice(8),
        G = (P, c) => out.poly(P, { m: 'ground', c, s: null }),
        [bx, bz] = [BOWL_AT.x, BOWL_AT.z];
      // the yard: trodden earth, paler in the middle
      G([[-30, LOW, 44], [38, LOW, 44], [38, LOW, -48], [-30, LOW, -48]], C.road); // prettier-ignore
      lay(box(2.4, -8.8, 12.4, 2.25), '#c79a80');
      lay(patch(bx + 0.3, bz, 4.7, 4.5, 2), '#d3a88a');
      // the garden behind the wall
      lay(box(-16.55, -11.4, -7, 11.45), '#c99266');
      lay(box(-7, -11.4, -1.8, -2.35), '#bd935e');
      lay(box(-1.9, -11.2, 2.2, 2), '#b3a565');
      lay(patch(0.4, -5.6, 1.5, 3.4, 4), '#c4b173');
      // old repairs in the asphalt, each one large and flat
      for (const [x, z, a, b, k] of [[-1.3, 16.8, 0.6, 1.1, -0.1], [1.4, 11.2, 0.42, 1.5, 0.1], [-1.35, 8.2, 0.5, 0.9, 0.09], [5.2, -11.6, 0.5, 1.3, -0.08], [2.85, -14.2, 0.4, 1.4, 0.09], [6.6, -19, 1.2, 0.7, -0.08]]) lay(patch(x, z, a, b, x * 3 + z), tone(C.road, k)); // prettier-ignore
      // the paved strip: big flags, three abreast, joints a shade darker
      const w = 2.05;
      for (let i = 0; i < 90; i++) {
        const q = (k) => [way.at((way.long * k) / 90, -w / 2 - 0.03), way.at((way.long * k) / 90, w / 2 + 0.03)],
          [a, b] = q(i),
          [d, c] = q(i + 1);
        if (hypot((a[0] + c[0]) / 2 - bx, (a[2] + c[2]) / 2 - bz) < 3.35) continue;
        lay(
          [a, b, c, d].map(([x, , z]) => [x, z]),
          tone(C.stone2, -0.24),
        );
      }
      const ROUND = Array.from({ length: 26 }, (_, i) => [
        bx + cos((i / 13) * PI) * 2.98,
        bz - sin((i / 13) * PI) * 2.98,
      ]); // the rings of the bowl
      for (let j = 0; j < 3; j++) {
        let s = 0.2 + j * 0.31;
        while (s < way.long - 0.9) {
          const l = 0.62 + r() * 0.5,
            t0 = -w / 2 + (w * j) / 3 + 0.012,
            t1 = -w / 2 + (w * (j + 1)) / 3 - 0.012,
            P = [way.at(s, t0), way.at(s, t1), way.at(s + l - 0.024, t1), way.at(s + l - 0.024, t0)],
            m = [(P[0][0] + P[2][0]) / 2, (P[0][2] + P[2][2]) / 2];
          if (hypot(m[0] - bx, m[1] - bz) > 3.3) {
            const k = tone(C.stone, r.of([0, 0, 0.05, -0.05, 0.1, -0.09]));
            for (const q of without(P.map(([x, , z]) => [x, z]), ROUND)) G(q.map(([x, z]) => [x, TOP, z]), k); // prettier-ignore
          }
          s += l;
        }
      }
      // gutters under the eaves: a dark line and its covers
      for (const [x0, z0, x1, z1] of [
        [-1.93, 19.6, -1.93, 5.2],
        [1.93, 19.6, 1.93, 7.4],
        [2.42, -9.1, 2.42, -19.6],
        [5.72, -9.1, 5.72, -19.6],
      ]) {
        // prettier-ignore
        const L = hypot(x1 - x0, z1 - z0),
          n = round(L / 0.6),
          e = 0.13;
        lay(box(x0 - e, z1, x0 + e, z0), tone(C.road, -0.45));
        for (let i = 0; i < n; i++) {
          const a = z0 - (L * i) / n - 0.015,
            b = z0 - (L * (i + 1)) / n + 0.015;
          G(
            [
              [x0 - e, TOP, a],
              [x0 + e, TOP, a],
              [x0 + e, TOP, b],
              [x0 - e, TOP, b],
            ],
            tone(C.stone2, r.of([0, 0.06, -0.06, 0.1])),
          );
        }
      }
      // two rings of stone round the public bowl
      for (const [r0, r1, n, c] of [[1.75, 2.3, 20, C.stone], [2.34, 2.95, 26, '#e3c4a4']]) // prettier-ignore
        for (let i = 0; i < n; i++) {
          const a = (i / n) * 2 * PI + 0.012,
            b = ((i + 1) / n) * 2 * PI - 0.012,
            q = (t, l) => [bx + cos(t) * l, TOP, bz - sin(t) * l];
          G([q(a, r0), q(a, r1), q(b, r1), q(b, r0)], tone(c, r.of([0, 0, 0.06, -0.06])));
        }
      out.poly(
        disc(bx, 0, 1.7, 28).map(([x, z]) => [x, TOP, bz - z]),
        { m: 'ground', c: '#b98a78', s: null },
      );
      // moss where nobody walks
      for (const [x, z, a, b] of [[11.1, -3.6, 1.35, 1.5]]) lay(patch(x, z, a, b, x + z), C.moss); // prettier-ignore
      for (const e of earth) G(e.P.map(([x, z]) => [x, 0, z]), e.c); // prettier-ignore
    },
  },
  jsteps: {
    label: 'Wooden steps',
    defaults: { size: [0.95, 2.9, 3.4] },
    options: {},
    build(it, out) {
      const [w, h, d] = it.size,
        n = 14,
        c = C.wood2;
      for (let i = 0; i < n; i++) {
        const y = (h * (i + 1)) / n,
          z = (-d * (i + 0.5)) / n;
        out.box([0, y - 0.03, z], [w, 0.06, d / n + 0.05], {
          m: 'wall',
          c: i % 2 ? C.pale : tone(C.pale, -0.08),
          s: 'deck',
        });
      }
      const a = atan2(h, d),
        L = hypot(h, d);
      for (const x of [0.02 - w / 2, w / 2 - 0.02])
        out.box([x, h / 2 - 0.02, -d / 2], [0.06, 0.2, L], { m: 'wall', c, s: null, pitch: a });
      // the rail on the outer side
      for (const k of [0.02, 0.35, 0.68, 0.99])
        out.box([w / 2, h * k + 0.48, -d * k], [0.06, 1.0, 0.06], { m: 'wall', c, s: null });
      out.box([w / 2, h / 2 + 0.95, -d / 2], [0.07, 0.07, L], { m: 'wall', c: tone(c, 0.1), s: null, pitch: a });
      out.box([w / 2, h / 2 + 0.55, -d / 2], [0.04, 0.05, L], { m: 'wall', c, s: null, pitch: a });
      out.hardBox([w / 2, h / 2 + 0.55, -d / 2], [0.06, 0.9, L], { s: 'wood', pitch: a, d: 1 });
    },
  },
  /** the roof you can live on. rail: [x0, x1] pieces along the front */
  jdeck: {
    label: 'A deck on a roof',
    defaults: { size: [5.8, 0, 4.2], rail: [] },
    options: {},
    build(it, out) {
      const [w, , d] = it.size,
        c = C.wood2,
        n = 13;
      out.hardBox([0, -0.05, -d / 2], [w, 0.1, d], { s: 'deck' });
      for (let i = 0; i < n; i++) out.box([0, -0.04, (-d * (i + 0.5)) / n], [w + 0.1, 0.08, d / n - 0.02], W({ m: 'mark', c: tone(C.pale, [0, 0.07, -0.06][i % 3]), skip: 'y' })); // prettier-ignore
      out.poly(
        [
          [-w / 2, -0.05, 0],
          [w / 2, -0.05, 0],
          [w / 2, -0.05, -d],
          [-w / 2, -0.05, -d],
        ],
        W({ m: 'ground', c: C.beam }),
      );
      holdOn(out, -w / 2, w / 2, 0.02, 0.04);
      // solid: one gets to it, and over it. At the side the place ends a step before
      const rail = (x0, x1, solid = true) => {
        const k = max(1, round((x1 - x0) / 1.1));
        for (let i = 0; i <= k; i++)
          beam(out, [x0 + ((x1 - x0) * i) / k - 0.035, 0, -0.09], [x0 + ((x1 - x0) * i) / k + 0.035, 0.9, -0.02], c);
        for (const y of [0.3, 0.6]) beam(out, [x0, y, -0.075], [x1, y + 0.05, -0.035], c);
        beam(out, [x0 - 0.06, 0.88, -0.1], [x1 + 0.06, 0.94, 0.0], tone(c, 0.12));
        if (solid) out.hardBox([(x0 + x1) / 2, 0.47, -0.05], [x1 - x0, 0.94, 0.1], { s: 'wood', d: 1 });
      };
      for (const [a, b] of it.rail) rail(a, b);
      out.in(-w / 2, 0, -d / 2, -PI / 2, (o) => o === out && rail(-d / 2, d / 2, false));
      // a frame of poles: washing on one side, morning glories on the other
      const P = (x, z) => out.box([x, 1.15, z], [0.07, 2.3, 0.07], { m: 'wall', c, s: 'wood', d: 1 });
      for (const x of [-2.75, -0.35, 2.7]) P(x, -d + 0.2);
      for (const x of [-2.75, -0.35]) P(x, -d + 1.75);
      for (const z of [-d + 0.2, -d + 1.75]) beam(out, [-2.95, 2.26, z - 0.04], [-0.15, 2.36, z + 0.04], c);
      for (let i = 0; i < 6; i++)
        beam(out, [-2.75 + i * 0.48 - 0.03, 2.36, -d - 0.05], [-2.75 + i * 0.48 + 0.03, 2.42, -d + 2.0], tone(c, 0.1));
      const r = dice(5);
      for (let i = 0; i < 9; i++) out.leaves([-2.7 + (i % 5) * 0.56 + r() * 0.2, 2.42 + r() * 0.08, -d + 0.25 + (i % 3) * 0.6], 0.3 + r() * 0.08, { c: i % 2 ? '#6f8f45' : '#86a44e', bloom: ['#7f7fe0', C.pink, '#b9a5e8'][i % 3], tufts: 5, dabs: 6, d: 1, seed: i, s: null }); // prettier-ignore
      for (let i = 0; i < 5; i++) out.leaves([-2.76, 0.5 + i * 0.42, -d + 0.22], 0.2 - i * 0.01, { c: '#6f8f45', bloom: '#7f7fe0', tufts: 4, dabs: 5, d: 1, seed: i + 20, s: null }); // prettier-ignore
      out.rod([-0.35, 2.2, -d + 0.2], [2.7, 2.2, -d + 0.2], 0.016, W({ c: C.pale }));
      washing(out, -0.2, 2.6, 2.18, -d + 0.2, 'towel,sheet,shirt,towel', 3);
      // the bench under the leaves: the best seat in the alley
      out.box([-1.4, 0.375, -d + 0.9], [1.5, 0.055, 0.4], { m: 'wall', c: C.red, s: 'wood' });
      for (const x of [-2.0, -0.8]) out.box([x, 0.18, -d + 0.9], [0.07, 0.36, 0.32], { m: 'wall', c, s: 'wood', d: 1 });
      for (const [x, z, k, q] of [[2.6, -0.45, 1.0, 'geranium'], [2.62, -0.9, 0.85, 'tin'], [2.6, -1.35, 0.95, 'fern'], [-2.62, -0.5, 1.0, 'tin'], [-2.6, -1.0, 0.9, 'geranium']]) planter(out, x, z, k, q); // prettier-ignore
      lantern(out, -0.35, 2.28, -d + 1.75, { c: '#ffe7b8', k: 0.9 });
      lantern(out, -2.75, 2.28, -d + 1.75, { c: C.red, k: 0.9 });
      pool(out, -1.5, 0.012, -d + 1.5, 1.35, 0.9, { a: 0.34 });
    },
  },
  jwall: {
    label: 'A garden wall with tiles on it',
    defaults: { size: [6, 1.75, 0.24] },
    options: {},
    build(it, out) {
      const [w, h, t] = it.size,
        c = it.c || '#dda673';
      out.box([0, h / 2, 0], [w, h, t], { m: 'wall', c, s: 'house', skip: 'y' });
      // fieldstones at its foot, and the five white lines that good walls wear
      const r = dice(7), F = 0.44; // prettier-ignore
      for (const q of [0, PI])
        out.in(0, 0, 0, q, (o) => {
          const z = t / 2 + 0.03;
          beam(o, [-w / 2 - 0.02, 0, 0], [w / 2 + 0.02, F, z], '#7f6a72', { skip: 'z' });
          for (let x = -w / 2, lean = 0; x < w / 2 - 0.05; ) {
            const b = w / 2 - x < 1.1 ? w / 2 : x + r.in(0.5, 0.95), k = b > w / 2 - 0.05 ? 0 : r.in(-0.08, 0.08), g = 0.018; // prettier-ignore
            flat(o, [[x + g - lean, 0.02], [b - g - k, 0.02], [b - g + k, F - 0.07], [b - g + k * 0.6 - 0.07, F - 0.015], [x + g + lean * 0.6 + 0.06, F - 0.02], [x + g + lean, F - 0.09]], z + 0.006, tone(C.stone2, r.of([0, 0.09, -0.08, 0.04, -0.03])), { m: 'wall' }); // prettier-ignore
            (x = b), (lean = k);
          }
          for (let i = 0; i < 5; i++) flat(o, rect(-w / 2, 0.66 + i * 0.22, w / 2, 0.695 + i * 0.22), t / 2 + 0.004, C.cream);
        });
      for (const q of [0, PI]) out.in(0, 0, 0, q, (o) => slope(o, -w / 2, w / 2, h, t / 2 + 0.16, 0.16, t / 2 + 0.16, { s: null, rafters: 0, thick: 0.06, pitch: 0.24 })); // prettier-ignore
      out.box([0, h + 0.19, 0], [w, 0.1, 0.14], W({ c: tone(C.tile, 0.1) }));
      out.hardBox([0, h + 0.09, 0], [w, 0.24, t + 0.24], { s: 'roof', d: 1 });
      for (const q of [0, PI]) out.in(0, 0, 0, q, (o) => holdOn(o, -w / 2, w / 2, h + 0.2, t / 2 + 0.13));
    },
  },
  /** split bamboo between posts */
  jfence: {
    label: 'A bamboo fence',
    defaults: { size: [3, 1.6, 0.1] },
    options: {},
    build(it, out) {
      const [w, h] = it.size,
        n = round(w / 0.15),
        c = it.c || '#c9a35c',
        // some canes are greener, some greyer: they were not all cut in the same year
        K = [c, tone(c, 0.13), mix(c, '#8f9a55', 0.35), tone(c, -0.1), c, mix(c, '#a08a78', 0.4), tone(c, 0.06)];
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + ((i + 0.5) * w) / n;
        out.rod([x, 0, 0], [x, h - 0.05, 0], 0.073, W({ c: K[(i * 5) % 7], seg: 5, open: 1 }));
      }
      // canes lie across it on both sides, tied with dark cord, and half of a thick one is its hat
      const ties = max(1, round(w / 1.1));
      for (const y of it.rot ? [0.32, h * 0.6] : [0.3, h * 0.6 - 0.02]) {
        for (const q of [-1, 1]) out.rod([-w / 2, y, q * 0.075], [w / 2, y, q * 0.075], 0.028, W({ c: tone(c, -0.18), seg: 5, open: 1 }));
        for (let i = 0; i < ties; i++) out.box([-w / 2 + ((floor(((i + 0.5) * n) / ties) + 0.5) * w) / n, y, 0], [0.05, 0.1, 0.22], W({ c: C.beam, skip: 'yY' }));
      }
      out.rod([0.035 - w / 2, h - 0.05, 0], [w / 2 - 0.035, h - 0.05, 0], 0.085, W({ c: tone(c, 0.16), seg: 6 }));
      for (const x of [-w / 2, w / 2]) out.lathe([x, 0, 0], [[0.094, 0], [0.084, h + 0.07], [0.045, h + 0.1], [0, h + 0.1]], W({ c: C.beam, seg: 8 })); // prettier-ignore
      out.hardBox([0, h / 2, 0], [w, h, 0.14], { s: 'wood' });
    },
  },
  /** bamboo rails along the edges of roofs: list of corners. One does not get to them: the place ends a step before */
  jrails: {
    label: 'Bamboo rails',
    defaults: { list: [] },
    options: {},
    build(it, out) {
      const K = ['#a9a355', '#bdb868', '#b3a85c'],
        pole = (a, b, r, c) => out.rod(a, b, r, W({ c, seg: 7 }));
      it.list.forEach((P, j) => {
        for (let i = 1; i < P.length; i++) {
          const [a, b] = [P[i - 1], P[i]],
            d = b.map((v, k) => v - a[k]),
            l = hypot(...d),
            n = max(1, round(l / 1.3)),
            at = (t, y) => [a[0] + d[0] * t, a[1] + d[1] * t + y, a[2] + d[2] * t];
          for (let k = i > 1 ? 1 : 0; k <= n; k++) {
            const t = k / n;
            pole(at(t, -0.15), at(t, 1.0 + ((k * 3 + j) % 3) * 0.03), 0.038, K[(k + j) % 3]);
            // tied with dark cord
            for (const y of [0.45, 0.88]) out.box(at(t, y), [0.1, 0.07, 0.1], W({ c: C.beam, yaw: atan2(d[0], d[2]) }));
          }
          for (const [k, y] of [0.45, 0.88].entries()) pole(at(-0.12 / l, y), at(1 + 0.12 / l, y), 0.03, K[(k + i + j) % 3]);
        }
      });
    },
  },
  /** split wood for the bath house, stacked between two posts */
  jlogs: {
    label: 'Firewood',
    defaults: { size: [1.7, 1.9, 0.6] },
    options: {},
    build(it, out) {
      const [w, h, d] = it.size,
        n = round(w / 0.24),
        m = round(h / 0.22);
      out.box([0, h / 2, 0], [w - 0.04, h - 0.04, d - 0.06], { m: 'wall', c: '#7a4a3c', s: null, skip: 'y' });
      out.hardBox([0, h / 2, 0], [w, h, d], { s: 'wood' });
      for (let j = 0; j < m; j++)
        for (let i = 0; i < n; i++) {
          const x = -w / 2 + ((i + 0.5) * w) / n,
            y = ((j + 0.5) * h) / m;
          out.box([x, y, 0], [w / n - 0.02, h / m - 0.02, d], W({ c: tone('#d0935c', [0, 0.1, -0.08, 0.05][(i * 3 + j * 5) % 4]), skip: j ? 'y' : 'yY' })); // prettier-ignore
        }
    },
  },
  jcrate: {
    label: 'A crate',
    defaults: { size: [0.8, 0.8, 0.8] },
    options: {},
    build(it, out) {
      const [w, h, d] = it.size,
        c = it.c || C.wood2,
        k = max(2, round(h / 0.27)),
        e = 0.055; // how far the boards lie behind the corner posts
      out.box([0, h / 2, 0], [w - 0.14, h - 0.02, d - 0.14], { m: 'wall', c: tone(c, -0.45), s: null, skip: 'yY' });
      out.hardBox([0, h / 2, 0], [w, h, d], { s: 'wood' });
      for (const x of [-1, 1]) for (const z of [-1, 1]) out.span([x * (w / 2 - 0.1), 0, z * (d / 2 - 0.1)], [(x * w) / 2, h - 0.05, (z * d) / 2], W({ c: tone(c, 0.2), skip: 'yY' })); // prettier-ignore
      for (let i = 0; i < 4; i++)
        out.in(0, 0, 0, (i * PI) / 2, (o) => {
          const a = (i % 2 ? d : w) / 2 - 0.1,
            z = (i % 2 ? w : d) / 2 - e;
          for (let j = 0; j < k; j++) {
            const y = 0.05 + ((h - 0.1) * j) / k, g = [0.012, 0.03, 0.018][(i + j) % 3]; // prettier-ignore
            flat(o, rect(-a, y + g, a, y + (h - 0.1) / k - 0.012), z, tone(c, [0, 0.12, -0.12, 0.05][(i * 3 + j * 5) % 4]), { m: 'wall' });
          }
          // one board across from corner to corner holds the broad sides straight
          if (i % 2 === (w >= d ? 0 : 1)) {
            const l = hypot(2 * a, h - 0.16), n = [((h - 0.16) / l) * 0.055, ((2 * a) / l) * 0.055], s = i > 1 ? -1 : 1, y = [0.08, h - 0.08]; // prettier-ignore
            const P = [[-a, y[0] + n[1]], [-a, y[0]], [-a + n[0], y[0]], [a, y[1] - n[1]], [a, y[1]], [a - n[0], y[1]]].map(([u, v]) => [u * s, v]); // prettier-ignore
            flat(o, s > 0 ? P : P.reverse(), z + 0.03, tone(c, 0.16), { m: 'wall' });
          }
          // what is in it, painted on with a stencil
          if (it.mark && i % 2 === 0) MARKS[it.mark](o, 0, h * 0.52, z + 0.036, min(a, h / 2) * 0.62);
        });
      // the lid: three boards with gaps, two battens over them
      for (let i = 0; i < 3; i++) out.box([0, h - 0.03, (i - 1) * ((d + 0.07) / 3)], [w + 0.07, 0.05, (d + 0.07) / 3 - 0.02], W({ c: tone(C.pale, [0, 0.08, -0.07][i]) })); // prettier-ignore
      holdOn(out, -w / 2, w / 2, h, d / 2);
      if (it.bottles) out.in(0, h, 0, 0.2, (o) => bottles(o, 0, 0));
    },
  },
  jring: {
    label: 'A round bench',
    defaults: { size: [0.95, 0.42, 0.95] },
    options: {},
    build(it, out) {
      const [r, h] = it.size;
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * 2 * PI + 0.01,
          b = ((i + 1) / 16) * 2 * PI - 0.01,
          q = (t, l, y) => [cos(t) * l, y, -sin(t) * l];
        out.poly(
          [q(a, 0.42, h), q(a, r + 0.04, h), q(b, r + 0.04, h), q(b, 0.42, h)],
          W({ c: tone(C.pale, [0, 0.07, -0.05][i % 3]) }),
        );
        out.poly(
          [q(a, r + 0.04, h - 0.07), q(b, r + 0.04, h - 0.07), q(b, r + 0.04, h), q(a, r + 0.04, h)],
          W({ c: C.wood2 }),
        );
      }
      out.drum([0, 0, 0], r - 0.14, h - 0.03, { m: 'wall', c: C.stone2, s: null, seg: 20 });
      out.hard({ t: 'cyl', c: out.P(0, h / 2, 0), r, h: h / 2 }, { s: 'wood' });
      out.lathe(
        [0, h - 0.02, 0],
        [
          [0.42, 0],
          [0, 0.01],
        ],
        { m: 'ground', c: '#6e4a4a', s: null, seg: 16 },
      );
    },
  },
  /** the trunk of a tree of the kit, as it grows: ribs that run out into roots. of: [x, z, width, height, seed], the tree's own numbers */
  jtrunk: {
    label: 'A trunk',
    defaults: { size: [1, 4, 1] },
    options: {},
    build(it, out) {
      const [x, z, w, h, seed] = it.of,
        [[a, b, r0, r1]] = limbsOf({ kind: 'tree', at: [x, 0, z], size: [w, h, w], seed }).limbs,
        n = 20, f = it.foot || 1; // prettier-ignore
      // how far up, how much wider than the bough of the kit, how deep the ribs are
      const S = [[0, 1.9, 0.34], [0.07, 1.5, 0.27], [0.18, 1.2, 0.15], [0.42, 1.12, 0.09], [0.75, 1.14, 0.1], [1.04, 1.4, 0.2]].map(([t, k, d]) => [t, (r0 + (r1 - r0) * t) * (1 + (k - 1) * (t < 0.2 ? f : 1)), d]), // prettier-ignore
        at = (i, [t, r, d]) => {
          const e = (i / n) * 2 * PI, q = r * (1 + d * cos(e * 5) + d * 0.35 * cos(e * 2 + 1)), y = a[1] + (b[1] - a[1]) * t; // prettier-ignore
          return [a[0] + (b[0] - a[0]) * t + cos(e + y * 0.16 + seed) * q, y, a[2] + (b[2] - a[2]) * t + sin(e + y * 0.16 + seed) * q];
        },
        K = ['#805a5c', '#6c4550', '#94706a', '#6c4550'];
      for (let j = 1; j < S.length; j++) for (let i = 0; i < n; i++) out.poly([at(i + 1, S[j - 1]), at(i, S[j - 1]), at(i, S[j]), at(i + 1, S[j])], W({ c: K[i % 4] })); // prettier-ignore
      out.hard({ t: 'cyl', c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], r: r0 * 1.02, h: (b[1] - a[1]) / 2 }, { s: 'wood' });
    },
  },
  /** a board of news under a small roof, and a telephone on its shelf */
  jnews: {
    label: 'Notice board and telephone',
    defaults: { size: [2.6, 2.4, 0.3] },
    options: {},
    build(it, out) {
      const c = C.wood;
      for (const x of [-0.98, 0.98]) out.box([x, 1.15, 0], [0.09, 2.3, 0.09], { m: 'wall', c, s: 'wood', d: 1 });
      out.box([0, 1.5, 0], [1.88, 1.12, 0.06], { m: 'wall', c: '#6f8f6a', s: 'wood' });
      for (const y of [0.92, 2.04]) beam(out, [-0.98, y, -0.04], [0.98, y + 0.07, 0.07], tone(c, 0.1));
      sign(out, 'keijiban', 0, 2.25, 0.03, 1.15, { board: c, t: 0.025, edge: 0.03 });
      for (const [n, x, y, w, r] of [['poster2', -0.62, 1.52, 0.52, 0.02], ['note1', -0.1, 1.76, 0.38, -0.05], ['note2', -0.08, 1.31, 0.3, 0.04], ['poster3', 0.36, 1.56, 0.46, -0.02], ['note1', 0.72, 1.24, 0.3, 0.06], ['note2', 0.77, 1.7, 0.24, -0.06]]) sign(out, n, x, y, 0.036, w, { roll: r }); // prettier-ignore
      for (const [x, y, k] of [[-0.62, 1.84, C.red], [-0.1, 1.88, C.butter], [-0.08, 1.48, C.butter], [0.36, 1.85, C.red], [0.77, 1.84, C.indigo]]) flat(out, disc(x, y, 0.018, 7), 0.05, k); // prettier-ignore
      // broad in front and short behind: over the garden wall there is room to walk
      slope(out, -1.2, 1.2, 2.42, 0.36, 0.2, 0.36, { s: 'roof', hold: 0, rafters: 0, thick: 0.05, pitch: 0.24 });
      out.in(0, 0, 0, PI, (o) => slope(o, -1.2, 1.2, 2.553, 0.12, 0.067, 0.12, { s: 'roof', hold: 0, rafters: 0, thick: 0.05, pitch: 0.24 })); // prettier-ignore
      out.box([0, 2.64, 0], [2.44, 0.1, 0.12], W({ c: tone(C.tile, 0.1) }));
      lit.box(out, [0, 2.36, 0.12], [1.3, 0.04, 0.06], '#ffeab0');
      pool(out, 0, 1.6, 0.045, 0.9, 0.5, { wall: 1, a: 0.26 });
      pool(out, 0.2, 0.014, 0.62, 1.3, 0.5, { a: 0.36 });
      // the telephone: pink, with a cord, in a wooden box with its own little lamp
      out.in(1.45, 0, 0.04, 0, (o) => {
        o.box([0, 0.86, 0], [0.56, 0.05, 0.36], { m: 'wall', c: C.pale, s: 'wood' });
        for (const x of [-0.25, 0.25]) o.box([x, 1.0, -0.02], [0.05, 2.0, 0.28], { m: 'wall', c, s: 'wood', d: 1 });
        lit.flat(o, rect(-0.22, 0.89, 0.22, 1.82), -0.13, '#ffd68c');
        o.box([0, 2.02, 0.02], [0.68, 0.06, 0.44], W({ c: C.tile }));
        sign(o, 'denwa', 0, 1.9, 0.12, 0.44, { board: c, t: 0.02, edge: 0.02 });
        o.poly(
          [
            [-0.15, 0.89, 0.13],
            [0.15, 0.89, 0.13],
            [0.12, 1.08, 0.0],
            [-0.12, 1.08, 0.0],
          ],
          W({ c: C.pink }),
        );
        o.span([-0.13, 0.885, -0.12], [0.13, 1.08, 0.005], W({ c: tone(C.pink, -0.12) }));
        o.poly(
          [
            [-0.06, 0.93, 0.115],
            [0.06, 0.93, 0.115],
            [0.05, 1.03, 0.045],
            [-0.05, 1.03, 0.045],
          ],
          W({ c: C.cream, m: 'mark' }),
        );
        o.tube(
          [
            [-0.17, 1.13, -0.04],
            [-0.12, 1.155, -0.04],
            [0.12, 1.155, -0.04],
            [0.17, 1.13, -0.04],
          ],
          0.03,
          W({ c: tone(C.pink, 0.15) }),
        );
        o.tube(
          [
            [-0.16, 1.12, -0.02],
            [-0.22, 1.0, 0.1],
            [-0.18, 0.92, 0.12],
            [-0.13, 0.94, 0.05],
          ],
          0.009,
          W({ c: C.navy }),
        );
      });
    },
  },
  /** the body of the public bowl: life.js draws it */
  jbowl: {
    label: 'The public bowl, to walk against',
    defaults: { size: [1.22, 0.4, 1.22] },
    options: {},
    build(it, out) {
      // its wall, and inside the hollow as it is drawn: whoever climbs in stands in it, not over it
      const [r, h] = it.size,
        n = 16,
        P = [[0, 0.04], [0.5, 0.09], [0.8, 0.19], [1.0, 0.3], [r - 0.07, h - 0.01]]; // prettier-ignore
      out.hard({ t: 'cup', c: out.P(0, h / 2, 0), r: r - 0.045, h: h / 2, wall: 0.045 }, { s: 'wood' });
      const v = P.flatMap(([l, y]) => Array.from({ length: n }, (_, i) => [sin((i / n) * 2 * PI) * l, y, cos((i / n) * 2 * PI) * l])), // prettier-ignore
        c = [];
      for (let k = 0; k < P.length - 1; k++)
        for (let i = 0; i < n; i++) {
          const [a, b] = [k * n + i, k * n + ((i + 1) % n)];
          if (k) c.push(a, b, b + n);
          c.push(a, b + n, a + n);
        }
      out.skin(v, c, { s: 'wood' });
    },
  },
  /** the body of the great top on the toy shop: life.js draws it and turns it */
  jtopbody: {
    label: 'The great top, to walk against',
    defaults: { size: [0.98, 1.02, 0.98] },
    options: {},
    build(it, out) {
      const [r, h] = it.size,
        o = { s: 'wood', d: 1 };
      out.hard({ t: 'cyl', c: out.P(0, 0.3, 0), r: 0.42, h: 0.3 }, o);
      out.hard({ t: 'cyl', c: out.P(0, (h + 0.62) / 2, 0), r, h: (h - 0.62) / 2 }, o);
      out.hard({ t: 'cyl', c: out.P(0, 1.3, 0), r: 0.14, h: 0.3 }, o);
    },
  },
  jpost: {
    label: 'Post box',
    defaults: { size: [0.44, 1.35, 0.44] },
    options: {},
    build(it, out) {
      out.lathe([0, 0, 0], [[0.23, 0], [0.23, 0.12], [0.17, 0.15], [0.19, 0.2], [0.19, 1.05], [0.235, 1.07], [0.235, 1.13], [0.222, 1.18], [0.19, 1.235], [0.14, 1.28], [0.075, 1.31], [0, 1.32]], { m: 'wall', c: '#e24230', s: 'metal', seg: 20, as: 'cyl' }); // prettier-ignore
      out.box([0, 0.93, 0.185], [0.21, 0.05, 0.03], W({ c: C.navy }));
      sign(out, 'mail', 0, 0.62, 0.197, 0.15);
    },
  },
  jpole: {
    label: 'Power pole',
    defaults: { size: [1.5, 7.6, 0.3], arm: 0 },
    options: {},
    build(it, out) {
      const h = it.size[1],
        c = '#8a6262';
      out.lathe([0, 0, 0], [[0.13, 0], [0.095, h], [0, h + 0.02]], { m: 'wall', c, s: 'wood', seg: 9, as: 'cyl' }); // prettier-ignore
      for (const y of [h - 0.4, h - 0.95]) out.box([0, y, 0.09], [1.3, 0.09, 0.09], W({ c: tone(c, 0.1) }));
      for (const x of [-0.55, 0.55]) for (const y of [h - 0.4, h - 0.95]) out.lathe([x, y + 0.05, 0.09], [[0.03, 0], [0.045, 0.05], [0.02, 0.12], [0, 0.12]], W({ c: '#e6e2d8', seg: 7 })); // prettier-ignore
      if (it.can) out.lathe([0.31, h - 2.4, 0], [[0, 0], [0.2, 0], [0.22, 0.08], [0.22, 0.68], [0.16, 0.76], [0, 0.76]], W({ c: '#8a93b5', seg: 12 })); // prettier-ignore
      // its own lamp, bent over the way
      out.tube(
        [
          [0, 4.55, 0.1],
          [0, 4.85, 0.35],
          [0, 4.72, 0.78],
        ],
        0.025,
        W({ c: C.beam }),
      );
      out.lathe(
        [0, 4.62, 0.78],
        [
          [0.2, 0],
          [0.06, 0.13],
          [0.03, 0.18],
        ],
        W({ c: '#3f7f6c', seg: 12 }),
      );
      out.ball([0, 4.65, 0.78], 0.085, { m: 'glow', c: '#fff0c0', s: null, seg: 10, rings: 6 });
      flat(out, rect(-0.1, 1.45, 0.1, 1.95), 0.128, C.butter);
      flat(out, rect(-0.1, 1.45, 0.1, 1.55), 0.13, C.indigo);
    },
  },
  /** wires overhead: [[from, to, sag], ...] in the place's own space */
  jwires: {
    label: 'Wires',
    defaults: { list: [] },
    options: {},
    build(it, out) {
      for (const [a, b, s] of it.list) cable(out, a, b, s, { r: 0.013, n: 8, c: '#4a3a5e', s: null });
    },
  },
  /** paper lanterns on a string: list of [from, to, sag, how many] */
  jstrings: {
    label: 'Strings of lanterns',
    defaults: { list: [] },
    options: {},
    build(it, out) {
      const K = [C.red, '#ffe7b8', C.red, '#ffc95e'];
      it.list.forEach(([a, b, s, n], j) => {
        const at = cable(out, a, b, s, { r: 0.011, n: 10, c: '#4a3a5e', s: null });
        for (let i = 0; i < n; i++) lantern(out, ...at((i + 0.5) / n), { c: K[(i + j) % 4], k: 0.92 });
      });
    },
  },
  /** what stands in the garden nobody sees from the lane */
  // The back way between the bicycle shop and the little garden. Two raised
  // drying floors give you a jumping line above the dyers' work tables.
  jclothyard: {
    label: 'Behind the dyers',
    defaults: { size: [15, 6, 22] },
    options: {},
    build(it, out) {
      const board = (x, y, z, a, b, d, c, solid) =>
        out.box([x, y, z], [a, b, d], { m: 'wall', c, s: solid ? 'wood' : null });
      for (const [x, z, h] of [[-1.85, -8.15, 3.3], [-7.9, -10.75, 4.35], [-15.8, -10.8, 4.5], [-15.9, 8.7, 4.55]]) {
        board(x, h / 2, z, 0.12, h, 0.12, C.beam, true);
        board(x, h, z, 0.18, 0.1, 0.18, C.butter);
      }
      // A gateway with a fan of dyed strips beside the lantern.
      board(-1.85, 2.69, -9.67, 0.32, 0.2, 3.24, C.red2, true);
      board(-1.85, 2.84, -9.67, 0.42, 0.12, 3.36, C.tile2);
      lantern(out, -1.64, 2.56, -8.47, { k: 0.85, c: C.butter });
      for (let i = 0; i < 6; i++) {
        const z = -8.75 - i * 0.38;
        cloth(out, [[-1.84, 2.61, z], [-1.84, 2.61, z - 0.35], [-1.82, 2.23, z - 0.35], [-1.82, 2.23, z]], [C.red2, C.cream, C.indigo][i % 3], { ph: i, amp: 0.025 });
      }
      // A path of flat fieldstones continues around the back, none like the next.
      const stone = (x, z, i) => {
        const S = [1, 0.9, 1.05, 0.94, 1.02, 0.88, 1.04, 0.95], q = (k, y, c) => out.poly(S.map((_, j) => { const a = (j / 8) * 2 * PI + i * 0.7, l = k * S[(j + i * 3) % 8]; return [x + cos(a) * l, y, z - sin(a) * l * 0.94]; }), { m: 'ground', c, s: null }); // prettier-ignore
        q(0.5, 0.009, '#a8805a'), q(0.44, 0.02, tone(C.stone, ((i % 3) - 1) * 0.065));
      };
      for (let i = 0; i < 8; i++) stone(-2.46 - i, -9.55 + 0.026 * i, i);
      for (let i = 0; i < 19; i++) stone(-10.12 + 0.35 * sin(i * 0.6), i - 8.3, i);
      stone(-9, 10.2, 3), stone(-8, 10.2, 2), stone(-7, 10.2, 1);
      // Planked lofts with slatted walls, bolt storage below, open ends.
      for (const [z, h, c] of [[-3.15, 2.7, C.green], [3.15, 3.35, C.indigo]]) {
        const x = -13.5,
          H = h - 0.18;
        out.hardBox([x, H / 2, z], [3.72, H, 3.74], { s: 'wood' });
        out.box([x, H / 2, z], [3.72, H, 3.74], W({ c, skip: 'yYx' }));
        const low = (o, a, b) => {
          boards(o, a, 0.14, b, 0.95, 0.012, '#7d4a48', { up: 1, w: 0.4 });
          beam(o, [a, 0.95, 0], [b, 1.05, 0.08], C.wood2);
          beam(o, [a, 0, 0], [b, 0.14, 0.09], C.stone2, { m: 'ground' });
        };
        // the long side by the path: a door with warm light in it, and the sign of the house, as wide as your arms
        out.in(x + 1.86, 0, z, PI / 2, (o) => {
          const s = z < 0 ? 1 : -1, A = (a, b) => (s > 0 ? [a, b] : [-b, -a]), [p, q] = A(-1.45, 0.05); // prettier-ignore
          low(o, ...A(-1.79, -1.53)), low(o, ...A(0.13, 1.79));
          doors(o, p, q, 2.02, 0.02, { n: 2, c: C.wood, low: 0.55, nx: 2, ny: 3, glow: '#ffd890' });
          noren(o, p, q, 2.2, 0.55, 0.16, { n: 3, c: z < 0 ? C.butter : C.red2, amp: 0.04, peg: [2.22, 0.09] });
          MARKS.drop(o, s * 1.0, (1.05 + H) / 2 + 0.02, 0.012, min(0.72, (H - 1.05) / 2 - 0.12), C.cream, c);
          for (const u of A(-1.79, -1.49).concat(A(0.09, 1.79))) beam(o, [u - 0.07, 0, 0], [u + 0.07, H, 0.108], C.beam);
          beam(o, [-1.85, H - 0.16, 0], [1.85, H, 0.12], C.beam);
          pool(o, (p + q) / 2, 0.031, 0.7, 1.1, 0.6, { a: 0.36 });
        });
        for (const side of [-1, 1]) {
          out.in(x, 0, z + side * 1.87, side > 0 ? 0 : PI, (o) => {
            low(o, -1.8, 1.8);
            for (const u of [-1.78, 1.78]) beam(o, [u - 0.06, 0, 0], [u + 0.06, H, 0.1], C.beam);
            beam(o, [-1.83, H - 0.16, 0], [1.83, H, 0.11], C.beam);
            // behind the crates no window, but what the house is known for: three colours that run into one another
            if (side < 0 && z < 0) return void [[C.indigo, 0], [C.red2, 1], [C.butter, 2], [C.cream, 3]].forEach(([k, i]) => { const y = (u, e) => 1.12 + (i + e) * 0.27 + 0.2 * sin(u * 1.9 + 0.5) + 0.05 * sin(u * 4 + i); flat(o, [...Array.from({ length: 15 }, (_, j) => { const u = -1.72 + (3.44 * j) / 14; return [u, y(u, 0)]; }), ...Array.from({ length: 15 }, (_, j) => { const u = 1.72 - (3.44 * j) / 14; return [u, y(u, i === 3 ? 0.34 : 1.25)]; })], 0.012 + i * 0.006, k); }); // prettier-ignore
            shoji(o, -1.4, 1.3, 1.4, min(2.25, H - 0.35), 0.012, { nx: 8, ny: 2, glow: C.lamp, c: C.wood });
            frame(o, -1.4, 1.3, 1.4, min(2.25, H - 0.35), 0, 0.08, C.wood, { d: 0.09 });
          });
        }
        out.hardBox([x, h - 0.09, z], [4, 0.18, 4], { s: 'deck' });
        for (let i = 0; i < 16; i++) board(x, h - 0.09, z - 1.875 + i * 0.25, 4, 0.18, 0.247, tone(C.wood2, i % 3 * 0.05));
        for (const a of [-1.8, 1.8]) board(x - 1.75, h + 1.1, z + a, 0.1, 2.2, 0.1, C.beam, true);
        board(x - 1.75, h + 2.12, z, 0.12, 0.1, 4.1, C.pale);
        for (let i = 0; i < 5; i++) {
          const f = z - 1.7 + i * 0.69, y = h + 2.1, b = y - (i % 2 ? 1.75 : 1.4);
          cloth(out, [[x - 1.7, y, f + 0.62], [x - 1.7, y, f], [x - 1.63, b, f], [x - 1.63, b, f + 0.62]], [C.indigo, C.butter, C.red2, C.mint, C.lilac][i], { ph: i, amp: 0.09 });
        }
        for (const a of [-1.87, 1.87]) lantern(out, x + 2.04, h - 0.1, z + a, { k: 1, c: a > 0 ? C.red : C.cream });
        pool(out, x + 2.5, 0.031, z, 1.14, 1.65, { a: 0.3 });
      }
      // Indigo, safflower and turmeric vats. The wooden lids sit at the rim.
      for (const [x, z, c] of [[-4, -6.6, C.indigo], [-5.2, -7.1, C.red2], [-6.4, -7.3, C.butter], [-13.3, 6.85, C.indigo]]) {
        out.lathe([x, 0, z], [[0.41, 0], [0.52, 0.68], [0.44, 0.68], [0.42, 0.58]], { m: 'wall', c: C.wood2, s: 'wood', as: 'cyl', seg: 16 });
        for (const y of [0.16, 0.57]) out.lathe([x, y, z], [[0.43 + y * 0.16, 0], [0.439 + y * 0.16, 0.05]], W({ c: C.navy, seg: 16 }));
        out.poly(disc(x, z, 0.44, 16).map(([a, b]) => [a, 0.61, b]).reverse(), W({ c }));
        board(x - 0.22, 0.71, z, 0.19, 0.06, 1.05, C.pale);
      }
      for (const [x, z, kind] of [[-2.4, -10.85, 'bamboo'], [-7, -10.8, 'fern'], [-8.5, -4.2, 'geranium'], [-11.8, 7, 'fern'], [-7.7, 9, 'tin'], [-8.2, 4, 'bamboo'], [-7, 3.8, 'bamboo'], [-4.85, -3.8, 'fern']]) planter(out, x, z, 1.25, kind);
      bicycle(out, -8.2, 6.25, { yaw: PI / 2, c: C.mint, lean: 0.05 });
    },
  },
  jgarden: {
    label: 'The garden behind the wall',
    defaults: { size: [4, 1, 10] },
    options: {},
    build(it, out) {
      const S = [[0.9, -9.4], [0.5, -8.6], [0.8, -7.8], [0.4, -7.0], [0.65, -6.2], [0.55, -5.3]]; // prettier-ignore
      S.forEach(([x, z], i) => {
        const a = 0.27 + (i % 3) * 0.03;
        out.poly(patch(x, z, a + 0.05, a * 0.84 + 0.05, i).map(([u, v]) => [u, 0.015, v]), { m: 'ground', c: '#93994f', s: null }); // prettier-ignore
        out.poly(Array.from({ length: 11 }, (_, k) => [x + cos((k / 11) * 2 * PI) * a, 0.03, z - sin((k / 11) * 2 * PI) * a * 0.84]), { m: 'ground', c: tone(C.stone, (i % 3) * 0.05 - 0.05), s: null }); // prettier-ignore
      });
      // a stone basin with a bamboo pipe
      out.lathe([-0.7, 0, -5.4], [[0.3, 0], [0.38, 0.1], [0.42, 0.26], [0.41, 0.4], [0.37, 0.5], [0.3, 0.5], [0.27, 0.42]], { m: 'wall', c: '#a79aa6', s: 'stone', seg: 24, as: 'cyl' }); // prettier-ignore
      out.poly(
        disc(-0.7, 0, 0.29, 14).map(([x, z]) => [x, 0.45, -5.4 - z]),
        { m: 'mark', c: '#79b8cf', s: null },
      );
      out.poly(
        disc(-0.62, 0.05, 0.13, 10, 0.07).map(([x, z]) => [x, 0.452, -5.4 - z]),
        { m: 'mark', c: '#d8eef0', s: null },
      );
      out.rod([-1.35, 0, -5.4], [-1.35, 0.95, -5.4], 0.045, W({ c: '#a9a355', seg: 8 }));
      out.rod([-1.42, 0.88, -5.4], [-0.78, 0.74, -5.4], 0.034, W({ c: '#bdb868', seg: 8 }));
      out.rod([-0.78, 0.73, -5.4], [-0.74, 0.46, -5.4], 0.012, W({ c: '#d8eef0', m: 'thin' }));
      // a log to sit on, a ball somebody lost, ferns
      out.box([1.62, 0.36, -4.4], [0.4, 0.07, 1.3], { m: 'wall', c: C.pale, s: 'wood' });
      for (const z of [-4.85, -3.95])
        out.box([1.62, 0.17, z], [0.32, 0.34, 0.08], { m: 'wall', c: C.wood, s: 'wood', d: 1 });
      out.ball([-1.1, 0.13, -7.6], 0.13, W({ c: C.red, seg: 12, rings: 8 }));
      for (const [x, z, k, q] of [[-1.3, -6.6, 1.5, 'fern'], [-0.2, -4.6, 1.3, 'fern'], [1.9, -7.6, 1.3, 'fern'], [1.85, -2.6, 1.4, 'bamboo'], [-1.4, -10.4, 1.3, 'fern']]) planter(out, x, z, k, q, q === 'fern' ? -0.3 * k : 0); // prettier-ignore
      // the lantern hangs from a bamboo pole, out of the way of those who jump off the wall
      out.rod([1.2, 0, -1.4], [1.2, 2.5, -1.45], 0.035, { m: 'wall', c: '#a9a355', s: 'wood', seg: 8, d: 1 });
      out.rod([1.2, 2.41, -1.3], [1.2, 2.36, -2.5], 0.024, W({ c: '#bdb868', seg: 8 }));
      lantern(out, 1.2, 2.34, -2.4, { c: '#ffe7b8', k: 1 });
      pool(out, 0.7, 0.034, -4.2, 1.2, 1.1, { a: 0.3 });
    },
  },
  jchimney: {
    label: 'The chimney of the bath house',
    defaults: { size: [1.3, 13, 1.3] },
    options: {},
    build(it, out) {
      const h = it.size[1],
        r = it.size[0] / 2,
        k = (y) => r * (1 - 0.32 * (y / h));
      out.lathe([0, 0, 0], [[k(0), 0], [k(h * 0.62), h * 0.62], [k(h * 0.62), h * 0.62, C.cream], [k(h * 0.86), h * 0.86], [k(h * 0.86), h * 0.86, '#b06a60'], [k(h), h], [k(h) * 1.14, h, C.beam], [k(h) * 1.14, h + 0.2], [k(h) * 0.7, h + 0.2], [0, h - 0.2]], W({ c: '#b87468', seg: 18 })); // prettier-ignore
      out.hard({ t: 'cyl', c: out.P(0, h / 2, 0), r: r * 0.86, h: h / 2 }, { s: 'stone' });
      sign(out, 'yu2', 0, h * 0.74, k(h * 0.74) + 0.03, 1.0, { board: C.red, t: 0.03, edge: 0.05 });
      for (let i = 0; i < 9; i++) out.rod([-0.16, 0.6 + i * 1.35, k(i * 1.35 + 0.6) + 0.01], [0.16, 0.6 + i * 1.35, k(i * 1.35 + 0.6) + 0.01], 0.02, W({ c: C.beam })); // prettier-ignore
      (out.steam ||= []).push([...out.P(0, h + 0.3, 0), 0.9, 6]);
    },
  },
  /** houses beyond the alley: a body, a roof, two windows. list: [x, z, w, d, height of the walls, rise, rot, wall, tile, lit, near, look: what its long side shows] */
  jfar: {
    label: 'The houses behind',
    defaults: { list: [] },
    options: {},
    build(it, out) {
      it.list.forEach(([x, z, w, d, h, r, rot, c, t, on, near, look], i) =>
        out.in(x, 0, z, (rot * PI) / 180, (o) => {
          const e = near ? 0.2 : 0.5; // how far its roof stands out
          if (near) o.hardBox([0, h / 2, 0], [w, h, d], { s: 'house' });
          o.span([-w / 2, 0, -d / 2], [w / 2, h, d / 2], W({ c, skip: 'yY' }));
          for (const q of [-1, 1]) o.poly(q > 0 ? [[w / 2, h, d / 2], [w / 2, h, -d / 2], [w / 2, h + r, 0]] : [[-w / 2, h, -d / 2], [-w / 2, h, d / 2], [-w / 2, h + r, 0]], W({ c })); // prettier-ignore
          for (const q of [0, PI]) o.in(0, 0, 0, q, (p) => slope(p, -w / 2 - 0.3, w / 2 + 0.3, h - (r * e) / (d / 2), d / 2 + e, r * (1 + (2 * e) / d), d / 2 + e, { c: t, s: null, rafters: 0, pitch: 0.55, tin: !near })); // prettier-ignore
          ridge(o, -w / 2 - 0.3, w / 2 + 0.3, h + r + 0.06, 0, { c: t });
          for (const q of [0, 1, 2, 3])
            o.in(0, 0, 0, (q * PI) / 2, (p) => {
              const f = q % 2 ? w / 2 : d / 2,
                l = (q % 2 ? d : w) / 2,
                [ox, , oz] = o.P(0, 0, 0),
                [fx, , fz] = p.P(0, 0, f);
              // nobody sees the side that looks away from the alley
              if (((fx - ox) * ox + (fz - oz) * oz) / (f * hypot(ox, oz)) > 0.45) return;
              if (look && q % 2 === 0) return LOOKS[look](p, l, h, f, c);
              // those one can walk up to show their timbers: corner posts, a beam between the storeys, a gable that somebody built
              if (near) {
                for (const u of [0.01 - l, l - 0.16]) beam(p, [u, h - 2.3, f], [u + 0.15, h, f + 0.055], C.wood);
                beam(p, [0.01 - l, h - 2.4, f], [l - 0.01, h - 2.24, f + 0.07], C.wood);
                if (q % 2) beam(p, [0.01 - l, h - 0.1, f], [l - 0.01, h + 0.06, f + 0.07], C.wood), beam(p, [-0.09, h, f], [0.09, h + r - 0.24, f + 0.05], C.wood), beam(p, [-l * 0.5, h + r * 0.42, f], [l * 0.5, h + r * 0.42 + 0.13, f + 0.05], C.wood); // prettier-ignore
                if ((i + q) % 3 === 0) return void flat(p, disc(0, h - 1.15, 0.55, 18), f + 0.012, '#ffd58a', { m: 'glow' }), void [-0.2, 0.17].forEach((u) => (beam(p, [u, h - 1.68, f], [u + 0.035, h - 0.62, f + 0.04], C.beam), beam(p, [-0.53, h - 1.15 + u, f], [0.53, h - 1.115 + u, f + 0.04], C.beam))); // prettier-ignore
              }
              for (const u of [-0.45, 0.45]) {
                const a = u * l,
                  k = (i * 3 + q * 2 + (u > 0)) % 4 < on;
                flat(p, rect(a - 0.55, h - 1.55, a + 0.55, h - 0.65), f + 0.01, k ? '#ffd58a' : tone(c, -0.4), {
                  m: k ? 'glow' : 'wall',
                });
                beam(p, [a - 0.62, h - 1.62, f], [a + 0.62, h - 1.55, f + 0.07], C.beam);
                beam(p, [a - 0.62, h - 0.65, f], [a + 0.62, h - 0.58, f + 0.07], C.beam);
                beam(p, [a - 0.025, h - 1.55, f], [a + 0.025, h - 0.65, f + 0.04], C.beam);
              }
            });
        }),
      );
    },
  },
  /** the rest of the town as you see it from the roofs, out to the hills: the land, roofs in rings, trees between them */
  jtown: {
    label: 'The town further out',
    defaults: { inner: [36, 45] },
    options: {},
    build(it, out) {
      const r = dice(23),
        o = (c) => ({ m: 'wall', c, s: null }),
        [ix, iz] = it.inner,
        K = [C.tile, C.tile2, C.tile, C.warm],
        H = ['#e2b98a', '#d9a67c', '#efd3ab', '#cf9a78'];
      // just under the edge of the alley's own ground
      out.poly(disc(0, 0, 156, 24).map(([x, z]) => [x, -0.2, -z]), o('#a08489')); // prettier-ignore
      for (const [R, n] of [[42, 20], [54, 24], [69, 28], [88, 32], [112, 36]]) // prettier-ignore
        for (let i = 0; i < n; i++) {
          const t = ((i + r.in(-0.2, 0.2) + (R % 2) / 2) / n) * 2 * PI,
            x = cos(t) * R * r.in(0.96, 1.06),
            z = sin(t) * R * r.in(0.96, 1.06),
            far = hypot(x, z);
          if (Math.abs(x) < ix && Math.abs(z) < iz) continue;
          if (r() < 0.3) {
            const k = r.in(2.4, 3.6);
            out.leaves([x, k * 0.9, z], k, { c: r() < 0.7 ? '#6f8a45' : '#8d8a48', s: null, seed: i + R });
            continue;
          }
          const w = r.in(8, 11) / 2,
            d = r.in(7, 8.5) / 2,
            h = r.in(4.8, 6),
            e = r.in(1.9, 2.5),
            c = tone(r.of(K), -min(0.12, far / 900)),
            b = r.of(H);
          out.in(x, 0, z, (r() < 0.5 ? 0 : PI / 2) + r.in(-0.12, 0.12), (p) => {
            p.span([-w, -0.2, -d], [w, h, d], { ...o(b), skip: 'yY' });
            for (const q of [0, PI])
              p.in(0, 0, 0, q, (s) => {
                s.poly([[w, h, d], [w, h, -d], [w, h + e, 0]], o(b)); // prettier-ignore
                s.poly([[-w - 0.3, h - 0.25, d + 0.5], [w + 0.3, h - 0.25, d + 0.5], [w + 0.3, h + e, 0], [-w - 0.3, h + e, 0]], o(c)); // prettier-ignore
              });
            p.span([-w - 0.35, h + e - 0.12, -0.2], [w + 0.35, h + e + 0.2, 0.2], o(tone(c, 0.12)));
          });
        }
    },
  },
  /** two rows of hills in the evening air */
  jhills: {
    label: 'Hills',
    defaults: {},
    options: {},
    build(it, out) {
      for (const [R, h, c, s] of [
        [190, 26, '#c3a2bf', 1],
        [150, 15, '#a78bb0', 5],
      ]) {
        // prettier-ignore
        const n = 72,
          y = (a) => h * (0.55 + 0.25 * sin(a * 3 + s) + 0.14 * sin(a * 7 + s * 2) + 0.08 * sin(a * 13 + s));
        for (let i = 0; i < n; i++) {
          const a = (i / n) * 2 * PI,
            b = ((i + 1) / n) * 2 * PI,
            q = (t, v) => [cos(t) * R, v, sin(t) * R];
          out.poly([q(a, -6), q(b, -6), q(b, y(b)), q(a, y(a))], { m: 'glow', c, s: null, two: 1 });
        }
      }
    },
  },
  /** odds and ends: [what, x, z, ...] in the place's own space */
  jbits: {
    label: 'Small things',
    defaults: { list: [] },
    options: {},
    build(it, out) {
      for (const [k, x, z, a, b, c] of it.list) {
        if (k === 'plant') planter(out, x, z, a, b, c);
        else if (k === 'bike') bicycle(out, x, z, { yaw: a, c: b, lean: c });
        else if (k === 'bottles') bottles(out, x, z, a);
        else if (k === 'moss') out.leaves([x, 0.02, z], a, { c: C.moss, tufts: 4, dabs: 4, s: null, d: 1, seed: x });
      }
    },
  },
  /** things that move by themselves are pieces of their own, drawn with map.model() */
  jtop: {
    label: 'A very large top',
    defaults: { size: [1.8, 1.8, 1.8] },
    options: {},
    build(it, out) {
      const o = { m: 'wall', s: null, seg: 28 };
      out.lathe([0, 0, 0], [[0, 0], [0.1, 0.16], [0.13, 0.3], [0.13, 0.3, C.navy], [0.62, 0.56], [0.62, 0.56, '#c22f45'], [0.92, 0.66], [0.92, 0.66, C.red], [0.95, 0.74], [0.92, 0.84], [0.92, 0.84, C.red], [0.66, 0.9], [0.66, 0.9, C.butter], [0.42, 0.96], [0.42, 0.96, C.cream], [0.2, 1.0], [0.2, 1.0, C.navy], [0.12, 1.02], [0.11, 1.45], [0.13, 1.5], [0.08, 1.56], [0, 1.57]], { ...o, c: '#ffd56b' }); // prettier-ignore
      // three bright wings, so that you see it turn
      for (let i = 0; i < 3; i++)
        out.in(0, 0, 0, (i * 2 * PI) / 3, (q) => {
          q.poly([[0.68, 0.905, 0.3], [0.9, 0.86, 0.12], [0.9, 0.86, -0.18], [0.5, 0.945, -0.1], [0.5, 0.945, 0.16]], { m: 'mark', c: C.cream, s: null }); // prettier-ignore
          q.span([0.86, 0.68, -0.2], [1.02, 0.82, 0.16], { m: 'wall', c: i ? C.mint : C.butter, s: null });
        });
    },
  },
  jbell: {
    label: 'Bell',
    defaults: { size: [0.3, 0.4, 0.3] },
    options: {},
    build(it, out) {
      out.lathe([0, -0.36, 0], [[0.125, 0], [0.145, 0.0], [0.135, 0.05], [0.105, 0.15], [0.09, 0.24], [0.04, 0.3], [0, 0.31]], { m: 'wall', c: '#d99a3e', s: null, seg: 16 }); // prettier-ignore
      out.lathe(
        [0, -0.32, 0],
        [
          [0.137, 0],
          [0.128, 0.035],
        ],
        { m: 'mark', c: '#ffd98a', s: null, seg: 16 },
      );
      out.rod([0, 0, 0], [0, -0.06, 0], 0.012, W({ c: C.beam }));
      out.rod([0, -0.3, 0], [0, -0.72, 0], 0.011, W({ c: C.red }));
      out.lathe(
        [0, -0.86, 0],
        [
          [0, 0],
          [0.045, 0.01],
          [0.025, 0.13],
          [0, 0.15],
        ],
        W({ c: C.red2, seg: 8 }),
      );
    },
  },
  /** a glass wind chime with a strip of paper */
  jchime: {
    label: 'Wind chime',
    defaults: { size: [0.2, 0.5, 0.2] },
    options: {},
    build(it, out) {
      out.rod([0, 0, 0], [0, -0.12, 0], 0.005, W({ c: C.navy }));
      out.lathe([0, -0.28, 0], [[0.075, 0], [0.1, 0.05], [0.095, 0.11], [0.05, 0.16], [0, 0.17]], { m: 'wall', c: it.c || '#a9e0e6', s: null, seg: 14 }); // prettier-ignore
      out.lathe(
        [0, -0.245, 0],
        [
          [0.097, 0],
          [0.102, 0.035],
        ],
        { m: 'mark', c: C.red, s: null, seg: 14 },
      );
      out.rod([0, -0.2, 0], [0, -0.42, 0], 0.004, W({ c: C.navy }));
      out.poly(
        [
          [-0.035, -0.64, 0],
          [0.035, -0.64, 0],
          [0.035, -0.4, 0],
          [-0.035, -0.4, 0],
        ],
        W({ c: it.paper || C.pink, two: 1 }),
      );
    },
  },
  jball: {
    label: 'A capsule',
    defaults: { size: [0.12, 0.12, 0.12], c: C.pink },
    options: {},
    build(it, out) {
      out.lathe([0, 0, 0], [[0, -0.06], [0.036, -0.048], [0.056, -0.02], [0.06, 0], [0.06, 0, it.c], [0.056, 0.02], [0.036, 0.048], [0, 0.06]], { m: 'wall', c: C.cream, s: null, seg: 14 }); // prettier-ignore
    },
  },
  /** a shrine no higher than your chest, by the way: somebody is painting it anew and has got half round. The pot is secrets.js' */
  jshrine: {
    label: 'A small shrine',
    defaults: { size: [0.62, 1.25, 0.6] },
    options: {},
    build(it, out) {
      const old = '#b98a7a',
        red = '#e8452c';
      out.span([-0.34, 0, -0.32], [0.34, 0.16, 0.3], { m: 'ground', c: C.stone, s: 'stone' });
      out.span([-0.27, 0.16, -0.26], [0.27, 0.36, 0.2], { m: 'ground', c: C.stone2, s: 'stone' });
      out.hardBox([0, 0.72, -0.05], [0.5, 0.74, 0.42], { s: 'wood', d: 1 });
      beam(out, [-0.2, 0.36, -0.24], [0.2, 0.92, 0.04], '#8c4c3e');
      flat(out, rect(-0.15, 0.42, 0.15, 0.86), 0.046, '#ffd98a', { m: 'glow' });
      for (const x of [-0.05, 0.05]) beam(out, [x - 0.01, 0.42, 0.046], [x + 0.01, 0.86, 0.06], C.beam);
      // the little gate before it: the left post and the beam shine, the right one waits
      for (const [x, c] of [[-0.21, red], [0.21, old]]) out.rod([x, 0.36, 0.14], [x * 0.93, 0.95, 0.14], 0.026, W({ c, seg: 10 })); // prettier-ignore
      out.box([0, 0.83, 0.14], [0.48, 0.035, 0.035], W({ c: red }));
      out.box([-0.09, 0.965, 0.14], [0.42, 0.05, 0.055], W({ c: red }));
      out.box([0.21, 0.965, 0.14], [0.18, 0.05, 0.055], W({ c: old }));
      for (const q of [0, PI]) out.in(0, 0, -0.08, q, (o) => slope(o, -0.33, 0.33, 0.98, 0.32, 0.2, 0.32, { c: C.tile, s: null, rafters: 0, pitch: 0.2 })); // prettier-ignore
      ridge(out, -0.35, 0.35, 1.2, -0.08, { c: C.tile, k: 0.4 });
      // a rope with paper, two cups, a branch in a bottle
      out.rod([-0.2, 0.9, 0.17], [0.2, 0.9, 0.17], 0.013, W({ c: C.pale }));
      for (const x of [-0.11, 0, 0.11]) out.poly([[x - 0.02, 0.89, 0.18], [x - 0.02, 0.8, 0.18], [x + 0.025, 0.78, 0.18], [x + 0.025, 0.89, 0.18]], W({ c: '#ffffff', two: 1 })); // prettier-ignore
      for (const x of [-0.09, 0.03]) out.lathe([x, 0.16, 0.25], [[0.022, 0], [0.032, 0.04], [0.028, 0.04], [0, 0.03]], W({ c: C.cream, seg: 10 })); // prettier-ignore
      planter(out, -0.62, -0.05, 0.75, 'fern');
      pool(out, 0, 0.034, 0.6, 0.6, 0.45, { a: 0.24 });
    },
  },
  /** a pole on a ridge, and the one lantern that hangs higher than all others */
  jhigh: {
    label: 'The high lantern',
    defaults: { size: [0.1, 2, 0.1] },
    options: {},
    build(it, out) {
      const b = (c) => W({ c, seg: 8 });
      out.rod([0, 0, 0], [0, 3.05, 0], 0.035, { ...b('#a9a355'), s: 'wood', d: 1 });
      out.rod([0, 2.95, -0.12], [0, 3.02, 0.62], 0.024, b('#bdb868'));
      out.rod([0, 2.45, 0], [0, 2.98, 0.4], 0.016, b('#bdb868'));
      for (const y of [0.12, 0.2])
        out.lathe(
          [0, y, 0],
          [
            [0.05, 0],
            [0.05, 0.05],
          ],
          b(C.red),
        );
      lantern(out, 0, 2.99, 0.55, { c: '#ffb04a', k: 2 });
    },
  },
  /** edges for hands where a roof ends in a slope: list of [x, z, y, how wide, which way it looks in degrees] */
  jholds: {
    label: 'Edges to hold',
    defaults: { list: [] },
    options: {},
    build(it, out) {
      for (const [x, z, y, w, a] of it.list) out.in(x, 0, z, (a * PI) / 180, (o) => holdOn(o, -w / 2, w / 2, y, 0));
    },
  },
};
