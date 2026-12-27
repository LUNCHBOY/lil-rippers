// Gear from the places one can travel to: 7 crowns, 7 weights, 7 tips. The same measures as in gear.js, which takes them in.
//   mexico churro whisk · orem pretzel cart · malibu fins buoy · anatolia balloon chimney · timp boulder tentpeg · leshan lotus teacup ·
//   cuando thorn paddle · marseille anchor boule · seattle umbrella mug · met rose drum crayon
import { T, TAU, FLAG, poly, curve, smooth } from './geo.js';
import { S } from './colours.js';
const { PI, sin, cos, abs, max, min, hypot } = Math,
  P = FLAG.pattern;
/** the collar every crown has, so that every core fits */
export function hub(s, slot = S.c, edge = S.cL, r = 0.07, y = 0.106) {
  s.lathe(
    [
      [0.052, 0.066, S.cD],
      [r - 0.004, 0.066, S.cD],
      [r, 0.071, slot],
      [r, y - 0.006, edge],
      [r - 0.006, y, slot],
      [0.058, y, S.ink],
      [0.052, y - 0.012, S.ink],
      [0.052, 0.066, S.ink],
    ],
    40,
  );
}
/** where every tip goes into the weight */
export function neck(s, y = 0.03, r0 = 0.038, r = r0 * 0.88) {
  s.lathe([[r * 0.6, y, S.bD], [r - 0.003, y, S.bD], [r, y + 0.004, S.b], [r, 0.041, S.bL], [r - 0.003, 0.044, S.b], [0, 0.044, S.b]], 28); // prettier-ignore
}
const put = (s, t, f) => (s.push(t), f(), s.pop());
/** always the same luck */
const luck = (n) => {
  const v = sin(n * 12.9898 + 1.7) * 43758.5453;
  return v - Math.floor(v);
};
/** a rope whose section is a star: ridges that wind round it. line(t) -> [x, y, z], n rings, m ridges, r out and in, twist in turns */
const ridged = (s, line, n, m, out, deep, twist, slot, dip) => {
  s.g++;
  const M = m * 2,
    ring = Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n,
        p = line(t),
        a = line(max(0, t - 0.01)),
        b = line(min(1, t + 0.01)),
        l = hypot(b[0] - a[0], b[2] - a[2]) || 1,
        out2 = [(b[2] - a[2]) / l, 0, -(b[0] - a[0]) / l],
        k = min(1, 0.45 + 6 * min(t, 1 - t)); // round ends
      return Array.from({ length: M }, (_, j) => {
        const w = (j / M) * TAU + t * twist * TAU,
          r = (j & 1 ? deep : out) * k;
        return [p[0] + out2[0] * cos(w) * r, p[1] + sin(w) * r, p[2] + out2[2] * cos(w) * r];
      });
    });
  for (let i = 0; i < n; i++)
    for (let j = 0; j < M; j++) {
      const k = (j + 1) % M;
      s.quad(ring[i][k], ring[i + 1][k], ring[i + 1][j], ring[i][j], slot);
    }
  for (const [q, back, t] of [
    [ring[0], false, 0],
    [ring[n], true, 1],
  ]) {
    const c = line(t);
    for (let j = 0; j < M; j++) {
      const k = (j + 1) % M;
      if (back) s.tri(c, q[j], q[k], dip);
      else s.tri(c, q[k], q[j], dip);
    }
  }
};
export const PLACE_CROWNS = {
  // two of them bent into a ring, their ends past each other, and sugar on top
  churro(s) {
    const line = (t) => {
      const a = -0.1 + t * 3.3,
        r = 0.1268 - 0.036 * t ** 1.4;
      return [cos(a) * r, 0.089 + 0.004 * sin(t * PI), -sin(a) * r];
    };
    s.round(2, (q) => {
      ridged(s, line, 32, 6, 0.0245, 0.0145, 0.8, S.a, S.b);
      for (let i = 0; i < 17; i++) {
        const [x, , z] = line(0.05 + i * 0.054),
          w = 0.5 + luck(i + q * 31) * 2.1;
        put(s, T().move(x * (1 + cos(w) * 0.16), 0.0895 + sin(w) * 0.0225, z * (1 + cos(w) * 0.16)).turn('y', i * 2).turn('x', i), () => s.box(0.0062, 0.0062, 0.0062, 0, S.cream)); // prettier-ignore
      }
    });
    s.round(4, () => s.plate(poly([[0.05, -0.016], [0.1, -0.013], [0.1, 0.013], [0.05, 0.016]]), { y0: 0.07, y1: 0.092, b: 0.004, top: S.b, side: S.bD, edge: S.bL }), 0.6); // prettier-ignore
    hub(s);
  },
  // of a surfboard: thin, swept back, the front edge round, the tip behind
  fins(s) {
    const fin = (k, d) => poly([[0.046, -0.05 + d], [0.075, -0.044 + d, 0.03], [0.1235, -0.005, 0.07], [0.147 - d * 0.5, 0.0295 - d, 0.0015], [0.147 - d * 0.6, 0.032 - d, 0.0015], [0.115, 0.033 - d, 0.03], [0.09, 0.046 - d, 0.03], [0.046, 0.044 - d]].map(([x, y, r]) => [x, y, r && r * k]), 0.22); // prettier-ignore
    s.round(3, () => {
      const fall = (x) => -max(0, x - 0.07) * 0.1;
      s.plate(fin(1, 0), { y0: 0.074, y1: 0.09, b: 0.004, bl: 0.004, top: S.b, side: S.b, edge: S.bL, low: S.bD, lift: fall, under: fall }); // prettier-ignore
      s.plate(fin(0.8, 0.0115), { y0: 0.085, y1: 0.097, b: 0.003, top: S.a, side: S.aD, edge: S.aL, flag: P, lift: fall }); // prettier-ignore
      // the box it is screwed into
      s.plate(poly([[0.05, -0.044, 0.004], [0.075, -0.044, 0.008], [0.075, 0.038, 0.008], [0.05, 0.038, 0.004]]), { y0: 0.068, y1: 0.102, b: 0.004, bl: 0.003, top: S.c, side: S.cD, edge: S.cL }); // prettier-ignore
    });
    hub(s);
  },
  // two rows of petals that end in a point, the inner ones standing up
  lotus(s) {
    const petal = (r0, r1, w, up3) => curve([[r0, -w * 0.55], [r0 + (r1 - r0) * 0.38, -w], [r0 + (r1 - r0) * 0.72, -w * 0.72], [r1 - 0.004, -0.003], [r1, 0], [r1 - 0.004, 0.003], [r0 + (r1 - r0) * 0.72, w * 0.72], [r0 + (r1 - r0) * 0.38, w], [r0, w * 0.55]], up3); // prettier-ignore
    const cup = (k, from, q) => (x, z) => max(0, x - from) ** 1.4 * k + abs(z) * q;
    s.round(8, () => {
      const up = cup(1.1, 0.09, 0.16);
      s.plate(petal(0.05, 0.149, 0.037, 3), { y0: 0.066, y1: 0.079, b: 0.003, bl: 0.003, top: S.a, side: S.aD, edge: S.b, low: S.aD, flag: P, lift: up, under: up, cuts: [[0, 0, 1, 0]] }); // prettier-ignore
      put(s, T().turn('y', PI / 8), () => {
        const up2 = cup(2.3, 0.075, 0.24);
        s.plate(petal(0.05, 0.121, 0.027, 2), { y0: 0.079, y1: 0.092, b: 0.003, bl: 0.0025, top: S.b, side: S.b, edge: S.bL, low: S.bD, lift: up2, under: up2, cuts: [[0, 0, 1, 0]] }); // prettier-ignore
      });
    });
    hub(s, S.c, S.cL, 0.069, 0.107);
  },
  // of the acacia: they grow in pairs, long, pale and straight
  thorn(s) {
    const N = 40;
    s.tube(
      Array.from({ length: N }, (_, i) => {
        const a = (i / N) * TAU,
          r = 0.083 + 0.0035 * sin(a * 5 + 0.8);
        return [cos(a) * r, 0.0875, -sin(a) * r];
      }),
      (t) => 0.0135 + 0.0045 * max(0, cos(t * TAU * 5)) ** 3,
      S.b,
      8,
      { loop: true, up: [0, 1, 0] },
    );
    s.round(5, () => {
      for (const e of [-1, 1])
        put(
          s,
          T()
            .move(0.083, 0.0895, 0)
            .turn('y', e * 0.5),
          () => {
            s.tube([[0, 0, 0], [0.018, 0.001, 0], [0.062 + e * 0.004, -0.001, 0]], (t) => 0.0195 * (1 - t) ** 0.75 + 0.0006, (i) => (i ? S.a : S.aD), 7); // prettier-ignore
          },
        );
      // where they grow a leaf looks out
      put(s, T().move(0.094, 0.096, 0), () => s.ball(0.017, 0.0065, 0.009, S.c, 8, 5));
    });
    s.round(5, () => s.plate(poly([[0.05, -0.013], [0.085, -0.009], [0.085, 0.009], [0.05, 0.013]]), { y0: 0.072, y1: 0.094, b: 0.004, top: S.a, side: S.aD, edge: S.aL, flag: P }), PI / 5); // prettier-ignore
    hub(s, S.c, S.cL, 0.07, 0.108);
  },
  // of a fishing boat, twice, back to back
  anchor(s) {
    const q = (r, a) => [cos(a) * r, sin(a) * r],
      arm = [];
    for (let i = 0; i <= 10; i++) arm.push(q(0.148, -0.86 + i * 0.172));
    for (let i = 10; i >= 0; i--) arm.push(q(0.118 + 0.009 * (1 - abs(i - 5) / 5), -0.78 + i * 0.156));
    s.round(2, () => {
      const fall = (x, z) => -max(0, hypot(x, z) - 0.1) * 0.14;
      s.plate(poly(arm, 0.4), { y0: 0.07, y1: 0.101, b: 0.006, bl: 0.005, top: S.a, side: S.aD, edge: S.aL, low: S.aD, flag: P, lift: fall }); // prettier-ignore
      s.plate(poly([[0.05, -0.015], [0.125, -0.012], [0.125, 0.012], [0.05, 0.015]]), { y0: 0.072, y1: 0.099, b: 0.005, bl: 0.004, top: S.a, side: S.aD, edge: S.aL, low: S.aD }); // prettier-ignore
      // the flukes, each pointing back
      for (const e of [-1, 1]) {
        const [x, y] = q(0.13, e * 0.86),
          p = poly([[-0.005, -0.0195, 0.002], [0.0185, -0.004, 0.004], [0.0185, 0.004, 0.004], [-0.005, 0.0195, 0.002], [-0.041, 0, 0.002]]); // prettier-ignore
        put(s, T().move(x, 0, -y).turn('y', e * 0.62), () => s.plate(p, { y0: 0.066, y1: 0.104, b: 0.005, bl: 0.004, top: S.b, side: S.bD, edge: S.bL, low: S.bD })); // prettier-ignore
      }
      // the bar across, with a knob at each end
      put(s, T().move(0.0845, 0.098, 0).turn('x', PI / 2), () => s.lathe([[0, -0.043, S.c], [0.0085, -0.039, S.c], [0.0085, -0.031, S.cD], [0.0055, -0.028, S.c], [0.0055, 0.028, S.cD], [0.0085, 0.031, S.c], [0.0085, 0.039, S.c], [0, 0.043, S.c]], 10)); // prettier-ignore
    });
    hub(s, S.c, S.cL, 0.07, 0.108);
  },
  // open, seen from above: eight panels, tight between the ribs
  umbrella(s) {
    const n = 8,
      R = 0.1465,
      at = (r, y, i, half) => {
        const a = ((i + (half ? 0.5 : 0)) / n) * TAU;
        return [cos(a) * r, y, -sin(a) * r];
      },
      line = [[0.148, 0.068], [0.128, 0.084], [0.098, 0.097], [0.062, 0.105]], // prettier-ignore
      mid = (r) => r * (0.925 - 0.105 * max(0, (r - 0.062) / (R - 0.062)) ** 1.5);
    s.g++;
    for (let i = 0; i < n; i++) {
      const k = i & 1 ? S.b : S.a;
      for (let j = 0; j < 3; j++) {
        const [r0, y0] = line[j],
          [r1, y1] = line[j + 1],
          h = j ? 0 : 0.0035,
          a = at(r0, y0, i),
          b = at(mid(r0), y0 + h, i, true),
          c = at(r0, y0, i + 1),
          d = at(r1, y1, i),
          e = at(mid(r1), y1, i, true),
          f = at(r1, y1, i + 1),
          low = (p) => [p[0], p[1] - 0.005, p[2]];
        s.quad(a, b, e, d, k, i & 1 ? 0 : P);
        s.quad(b, c, f, e, k, i & 1 ? 0 : P);
        s.quad(low(d), low(e), low(b), low(a), S.bD);
        s.quad(low(e), low(f), low(c), low(b), S.bD);
        if (!j) s.quad(low(a), low(b), b, a, S.aL), s.quad(low(b), low(c), c, b, S.aL);
      }
    }
    // ribs, and the little balls at their ends
    s.round(n, () => {
      s.tube([[0.06, 0.1055, 0], [0.098, 0.0975, 0], [0.128, 0.0845, 0], [0.146, 0.0695, 0]], 0.0026, S.c, 5); // prettier-ignore
      put(s, T().move(0.1455, 0.069, 0), () => s.ball(0.0055, 0.0055, 0.0055, S.c, 7, 5));
    });
    hub(s, S.c, S.cL, 0.069, 0.111);
  },
  // a round window out of the dark hall: stone round the glass, and every pane another colour
  bloom(s) {
    hub(s);
    const petal=curve([[.048,0],[.09,-.043],[.125,-.041],[.15,0],[.125,.041],[.09,.043]],3);
    s.round(6,()=>{
      s.plate(petal,{y0:.068,y1:.093,b:.004,bl:.003,top:S.a,side:S.aD,edge:S.aL,low:S.aD,flag:P});
      s.tube([[.072,.095,0],[.111,.099,0],[.138,.096,0]],.004,S.b,8);
      put(s,T().move(.101,.105,0),()=>s.ball(.008,.008,.008,S.c,10,6));
    });
  },
  rose(s) {
    const n = 9,
      edge = Array.from({ length: n * 8 }, (_, i) => {
        const a = (i / (n * 8)) * TAU,
          r = 0.1325 + 0.0165 * abs(cos((a * n) / 2)) ** 0.7;
        return [cos(a) * r, sin(a) * r];
      }),
      disc = (r, m = 10) => Array.from({ length: m }, (_, i) => [cos((i / m) * TAU) * r, sin((i / m) * TAU) * r]), // prettier-ignore
      pane = (out, x, y, c, l) => put(s, T().move(x, 0, 0), () => s.plate(out, { y0: y - 0.004, y1: y, b: 0.0015, top: c, side: c, edge: l, low: c, shut: false })), // prettier-ignore
      long = curve([[-0.0205, 0], [-0.004, -0.0112], [0.0145, -0.0088], [0.019, 0], [0.0145, 0.0088], [-0.004, 0.0112]], 2); // prettier-ignore
    s.plate(edge, { y0: 0.0715, y1: 0.0885, b: 0.003, bl: 0.003, top: S.a, side: S.aD, edge: S.aL, low: S.aD, flag: P });
    s.round(n, (i) => {
      const [c, l] = i % 3 === 0 ? [S.c, S.cL] : i % 3 === 1 ? [S.b, S.bL] : [S.c, S.cL];
      pane(disc(0.0142), 0.1275, 0.0915, i % 3 === 1 ? S.c : S.b, i % 3 === 1 ? S.cL : S.bL);
      // the stone round each of them
      s.tube(disc(0.0158, 12).map(([x, z]) => [0.1275 + x, 0.0905, z]), 0.0036, S.aL, 5, { loop: true, up: [0, 1, 0] }); // prettier-ignore
      s.push(T().turn('y', PI / n));
      pane(long, 0.0945, 0.0935, c, l);
      s.pop();
    });
    s.lathe([[0.0735, 0.087, S.aD], [0.0735, 0.0935, S.aL], [0.0715, 0.0955, S.a], [0.066, 0.0955, S.a]], 36); // prettier-ignore
    hub(s, S.a, S.aL, 0.069, 0.108);
  },
};
// drawn as if the first colour came first; build.js swaps the first two for every weight
export const PLACE_WEIGHTS = {
  // fat, with its three holes, and salt
  pretzel(s) {
    const key = [[-0.044, 0.062], [-0.004, 0.02], [0.046, -0.03], [0.088, -0.054], [0.112, -0.012], [0.102, 0.05], [0.052, 0.088], [0, 0.073]], // prettier-ignore
      half = smooth(key.map(([x, z]) => [x, 0.056, z]), 4), // prettier-ignore
      line = [...half, ...[...half].reverse().slice(1).map(([x, y, z]) => [-x, y, z])]; // prettier-ignore
    // where the ends cross, one lies over the other
    const up = line.map(([x, y, z], i) => {
      const t = i / (line.length - 1),
        end = min(t, 1 - t);
      return [x, y + (end < 0.2 ? (t < 0.5 ? 0.006 : -0.002) : 0), z];
    });
    s.tube(up, (t) => 0.0165 + 0.0065 * sin(PI * t), S.a, 8);
    for (let i = 0; i < 20; i++) {
      const [x, y, z] = up[3 + Math.floor((i * (up.length - 7)) / 19)];
      put(s, T().move(x + (luck(i) - 0.5) * 0.02, y + 0.0195, z + (luck(i + 9) - 0.5) * 0.02).turn('y', i), () => s.box(0.0075, 0.007, 0.0055, 0, S.cream)); // prettier-ignore
    }
    s.lathe([[0.03, 0.036, S.bD], [0.042, 0.036, S.bD], [0.046, 0.041, S.b], [0.046, 0.058, S.bL], [0.042, 0.062, S.b], [0, 0.062, S.b]], 24); // prettier-ignore
  },
  // a life ring: four bands, and the cord in four loops round it
  buoy(s) {
    const n = 36,
      ring = [[0.082, 0.05], [0.09, 0.038], [0.105, 0.0335], [0.119, 0.039], [0.1255, 0.053], [0.119, 0.068], [0.105, 0.074], [0.09, 0.069], [0.082, 0.05]], // prettier-ignore
      at = ([r, y], i, k) => {
        const a = (i / n) * TAU;
        return [cos(a) * (0.104 + (r - 0.104) * k), 0.0535 + (y - 0.0535) * k, -sin(a) * (0.104 + (r - 0.104) * k)];
      };
    s.g++;
    for (let i = 0; i < n; i++)
      for (let j = 0; j + 1 < ring.length; j++) s.quad(at(ring[j], i, 1), at(ring[j], i + 1, 1), at(ring[j + 1], i + 1, 1), at(ring[j + 1], i, 1), S.a, j > 4 && j < 7 ? P : 0); // prettier-ignore
    s.round(4, () => {
      s.g++;
      for (let i = -2; i < 2; i++)
        for (let j = 0; j + 1 < ring.length; j++) s.quad(at(ring[j], i, 1.13), at(ring[j], i + 1, 1.13), at(ring[j + 1], i + 1, 1.13), at(ring[j + 1], i, 1.13), S.b); // prettier-ignore
      s.tube(Array.from({ length: 8 }, (_, i) => { const a = 0.18 + (i / 7) * 1.21, r = 0.1255 + 0.0115 * sin((i / 7) * PI); return [cos(a) * r, 0.0535 - 0.006 * sin((i / 7) * PI), -sin(a) * r]; }), 0.0036, S.c, 4); // prettier-ignore
      s.plate(poly([[0.03, -0.011], [0.09, -0.008], [0.09, 0.008], [0.03, 0.011]]), { y0: 0.044, y1: 0.06, b: 0.003, top: S.c, side: S.cD, edge: S.cL }); // prettier-ignore
    });
    s.lathe([[0.03, 0.038, S.cD], [0.045, 0.038, S.cD], [0.049, 0.043, S.c], [0.049, 0.062, S.cL], [0.045, 0.066, S.c], [0, 0.066, S.c]], 26); // prettier-ignore
  },
  // squashed flat by the crown on top of it: stripes, and the basket below, on its ropes
  balloon(s) {
    // it lies on its side, a little flat: the round top away from you, ropes, basket
    const n = 16,
      w = [[-0.139, 0.006], [-0.134, 0.032], [-0.118, 0.06], [-0.092, 0.081], [-0.058, 0.091], [-0.022, 0.088], [0.012, 0.074], [0.044, 0.052], [0.068, 0.036], [0.076, 0.033]], // prettier-ignore
      at = ([z, r], i) => {
        const a = (i / n) * TAU;
        return [cos(a) * r, 0.058 + sin(a) * (0.007 + r * 0.19), z];
      };
    s.g++;
    for (let i = 0; i < n; i++)
      for (let j = 0; j + 1 < w.length; j++) s.quad(at(w[j], i), at(w[j], i + 1), at(w[j + 1], i + 1), at(w[j + 1], i), [S.a, S.b, S.c, S.a, S.a, S.c, S.b, S.a][i % 8]); // prettier-ignore
    for (const [q, back] of [[w[0], 0], [w[w.length - 1], 1]]) // prettier-ignore
      for (let i = 1; i + 1 < n; i++) {
        const t = [at(q, 0), at(q, i), at(q, i + 1)];
        s.tri(...(back ? t.reverse() : t), back ? S.ink : S.a);
      }
    s.both(() => s.tube([[0.03, 0.058, 0.074], [0.021, 0.058, 0.108]], 0.0038, S.ink, 5)); // prettier-ignore
    put(s, T().move(0, 0.058, 0.121), () => s.box(0.052, 0.034, 0.032, 0.005, S.bD));
    put(s, T().move(0, 0.058, 0.108), () => s.box(0.058, 0.039, 0.009, 0.003, S.b));
  },
  // a piece of the mountain, moss on one side
  boulder(s) {
    const n = 10,
      line = [[0.05, 0.029], [0.1, 0.031], [0.131, 0.046], [0.134, 0.062], [0.115, 0.075], [0.066, 0.0798], [0, 0.0785]], // prettier-ignore
      at = (j, i) => {
        const a = ((i % n) / n) * TAU,
          k = 1 - 0.23 * luck(((i % n) + 1) * 7 + j * 3) + 0.03 * cos(2 * a),
          [r, y] = line[j];
        return [cos(a) * r * k, y + (j && j < 6 ? (luck((i % n) * 3 + j * 11) - 0.5) * 0.012 : 0), -sin(a) * r * k];
      };
    for (let j = 0; j + 1 < line.length; j++)
      for (let i = 0; i < n; i++) {
        s.g++; // every face of a stone is flat
        const [a, b, c, d] = [at(j, i), at(j, i + 1), at(j + 1, i + 1), at(j + 1, i)],
          k = j > 2 && (i + j) % n < 4 ? S.c : (i * 3 + j * 5) % 4 ? S.a : S.b;
        if (j === 5) s.tri(a, b, c, k);
        else if (i & 1) s.tri(a, b, c, k, j === 4 ? P : 0), s.tri(a, c, d, k, j === 4 ? P : 0);
        else s.tri(a, b, d, k, j === 4 ? P : 0), s.tri(b, c, d, k, j === 4 ? P : 0);
      }
    s.lathe([[0.0525, 0.034, S.aD], [0, 0.034, S.aD]].reverse(), 13); // prettier-ignore
  },
  // without a handle, on its saucer, full
  teacup(s) {
    // a saucer like a flower, and an ear that reaches out over it
    s.lathe([[0.03, 0.026, S.bD], [0.06, 0.026, S.bD], [0.068, 0.0285, S.b], [0.108, 0.036, S.bL], [0.112, 0.0395, S.b], [0.106, 0.041, S.b], [0.062, 0.0335, S.bD], [0.05, 0.034, S.bD]], 40, (a) => 1 + 0.07 * cos(a * 8)); // prettier-ignore
    s.lathe([[0.046, 0.031, S.a], [0.05, 0.039, S.a], [0.066, 0.046, S.a, P], [0.08, 0.0595, S.c], [0.084, 0.0645, S.a], [0.089, 0.0765, S.aL], [0.0895, 0.08, S.aL], [0.083, 0.08, S.aD], [0.078, 0.07, S.c], [0, 0.07, S.c]], 28); // prettier-ignore
    put(s, T().turn('y', PI / 2), () => s.tube(smooth([[0.076, 0.069, -0.016], [0.102, 0.072, -0.027], [0.128, 0.07, -0.022], [0.1345, 0.066, 0], [0.128, 0.061, 0.022], [0.102, 0.055, 0.024], [0.07, 0.05, 0.012]], 3), 0.0062, S.a, 7, { up: [0, 1, 0] })); // prettier-ignore
  },
  // enamel, with a dark rim and one handle
  mug(s) {
    // straight and thick, and an ear for a whole hand. It lies a little flat, so that one looks through it from above
    s.lathe([[0.03, 0.028, S.aD], [0.076, 0.028, S.aD], [0.082, 0.033, S.a, P], [0.082, 0.07, S.ink], [0.088, 0.073, S.b], [0.088, 0.081, S.b], [0.081, 0.083, S.b], [0.076, 0.072, S.c], [0, 0.072, S.c]], 40); // prettier-ignore
    put(s, T().turn('y', PI / 2), () => s.tube(smooth([[0.07, 0.07, -0.036], [0.1, 0.07, -0.041], [0.124, 0.068, -0.034], [0.129, 0.062, 0], [0.124, 0.054, 0.034], [0.1, 0.049, 0.041], [0.07, 0.048, 0.036]], 3), 0.0105, S.a, 7, { up: [0, 1, 0] })); // prettier-ignore
  },
  // a drum with its cords, and the stick somebody left in them
  rail(s) {
    s.lathe([[.03,.031,S.bD],[.098,.031,S.bL],[.103,.039,S.b],[.096,.042,S.aD],[.096,.06,S.b],[.103,.063,S.bL],[.098,.073,S.a,P],[0,.073,S.a]],40);
    s.round(10,()=>put(s,T().move(.097,.052,0),()=>s.ball(.006,.006,.006,S.c,8,5)));
  },
  drum(s) {
    s.lathe([[0.03, 0.028, S.aD], [0.082, 0.028, S.aD], [0.094, 0.036, S.a, P], [0.1, 0.053, S.a, P], [0.094, 0.07, S.a], [0.086, 0.076, S.c], [0, 0.076, S.c]], 40); // prettier-ignore
    for (const [y, r] of [[0.035, 0.0945], [0.0705, 0.0945]]) s.tube(Array.from({ length: 28 }, (_, i) => [cos((i / 28) * TAU) * r, y, sin((i / 28) * TAU) * r]), 0.0052, S.b, 6, { loop: true, up: [0, 1, 0] }); // prettier-ignore
    const n = 22;
    s.tube(Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return [cos(a) * 0.1012, i % 2 ? 0.066 : 0.04, sin(a) * 0.1012]; }), 0.0028, S.cream, 4, { loop: true, up: [0, 1, 0] }); // prettier-ignore
    put(s, T().turn('y', 0.5), () => {
      s.tube([[0.045, 0.079, -0.062], [0.09, 0.0775, -0.012], [0.113, 0.075, 0.014]], 0.0044, S.cream, 7);
      put(s, T().move(0.1185, 0.0742, 0.0205), () => s.ball(0.0125, 0.0112, 0.0125, S.b, 12, 8));
    });
  },
};
export const PLACE_TIPS = {
  // for cocoa: a carved head, two loose rings, turned from one piece of wood
  whisk(s) {
    neck(s, 0.035, 0.034);
    s.lathe([[0, 0, S.b], [0.007, 0.0006, S.a], [0.021, 0.005, S.aL], [0.0245, 0.0115, S.a], [0.019, 0.0165, S.aD], [0.008, 0.018, S.a]], 20, (a) => 1 - 0.14 * (0.5 + 0.5 * cos(a * 10))); // prettier-ignore
    s.lathe([[0.008, 0.017, S.a], [0.0078, 0.03, S.b], [0.014, 0.034, S.bL], [0.016, 0.037, S.b]], 12); // prettier-ignore
    for (const [y, t, k] of [[0.0215, 0.16, S.c], [0.0285, -0.2, S.b]]) put(s, T().move(0.003, y, 0).turn('z', t).turn('x', t), () => s.lathe([[0.012, -0.0022, k], [0.0205, -0.0022, k], [0.0225, 0, k], [0.0205, 0.0022, k], [0.012, 0.0022, k], [0.0105, 0, k], [0.012, -0.0022, k]], 18)); // prettier-ignore
  },
  // of a shopping cart: it trails behind its bolt and never stands quite straight
  cart(s) {
    neck(s, 0.036, 0.036);
    s.lathe([[0.012, 0.0305, S.cD], [0.021, 0.0315, S.c], [0.021, 0.037, S.cL], [0, 0.038, S.c]], 16); // prettier-ignore
    put(s, T().move(0.011, 0.0185, 0).turn('x', 0.1), () => {
      const wheel = [[0, -0.0052, S.b], [0.0085, -0.0052, S.b], [0.0105, -0.0068, S.a], [0.0163, -0.0068, S.a], [0.0184, -0.0035, S.a], [0.0184, 0.0035, S.a], [0.0163, 0.0068, S.a], [0.0105, 0.0068, S.b], [0.0085, 0.0052, S.b], [0, 0.0052, S.b]]; // prettier-ignore
      put(s, T().turn('x', PI / 2), () => s.lathe(wheel, 18));
      put(s, T().turn('x', PI / 2), () => s.lathe([[0, -0.0145, S.cream], [0.0045, -0.0145, S.cream], [0.0045, 0.0145, S.cream], [0, 0.0145, S.cream]], 8)); // prettier-ignore
      // the fork: two cheeks that lean back
      for (const e of [-1, 1]) put(s, T().move(0, 0, e * 0.0105).turn('x', PI / 2), () => s.plate(poly([[-0.0055, 0.0055, 0.005], [-0.025, -0.0155, 0.003], [-0.004, -0.0165, 0.003], [0.007, 0.0035, 0.006]]), { y0: -0.0022, y1: 0.0022, b: 0.0012, bl: 0.0012, top: S.c, side: S.cD, edge: S.cL, low: S.c })); // prettier-ignore
    });
    // the little brake nobody uses
    put(s, T().move(0.0335, 0.0245, 0).turn('z', -0.55), () => s.box(0.017, 0.0042, 0.016, 0.0014, { top: S.b, side: S.bD, edge: S.bL })); // prettier-ignore
  },
  // pale stone, a darker hat, one small door
  chimney(s) {
    neck(s, 0.036, 0.034);
    s.lathe([[0, 0, S.aD], [0.029, 0, S.aD], [0.0335, 0.0035, S.a], [0.029, 0.01, S.aL], [0.021, 0.0175, S.a], [0.0145, 0.0245, S.aD], [0.0135, 0.0275, S.aD]], 15, (a) => 1 + 0.035 * cos(a * 3) + 0.03 * cos(a * 5 + 1)); // prettier-ignore
    s.lathe([[0.012, 0.0255, S.bD], [0.0265, 0.0265, S.b], [0.028, 0.0295, S.bL], [0.02, 0.0365, S.b], [0.012, 0.0405, S.b], [0, 0.041, S.b]], 13, (a) => 1 + 0.05 * cos(a * 2 + 0.5)); // prettier-ignore
    put(s, T().turn('y', 0.2).move(0.0285, 0.0085, 0).turn('z', -PI / 2 + 0.72), () => s.plate(poly([[-0.0068, -0.0042], [0.004, -0.0042, 0.004], [0.004, 0.0042, 0.004], [-0.0068, 0.0042]].map(([x, y, r]) => [-x, y, r])), { y0: -0.002, y1: 0.0022, b: 0, top: S.ink, side: S.c })); // prettier-ignore
    put(s, T().turn('y', 2.6).move(0.0205, 0.0175, 0).turn('z', -PI / 2 + 0.75), () => s.lathe([[0.0034, -0.002, S.ink], [0.0034, 0.0016, S.ink], [0, 0.0016, S.ink]], 8)); // prettier-ignore
  },
  // a wooden one: a point, a notch, and the cord of the tent round it
  tentpeg(s) {
    neck(s, 0.037, 0.034);
    const peg = [[-0.0016, 0.0], [0.0016, 0.0], [0.0125, 0.0135, 0.004], [0.0125, 0.0245], [0.0045, 0.0225, 0.002], [0.0055, 0.0275, 0.002], [0.0275, 0.0315, 0.003], [0.0265, 0.0385, 0.002], [-0.0125, 0.0385, 0.002], [-0.0125, 0.0135, 0.004]]; // prettier-ignore
    put(s, T().turn('x', -PI / 2), () => s.plate(poly(peg.map(([x, y, r]) => [x, -y, r])), { y0: -0.0068, y1: 0.0068, b: 0.002, bl: 0.002, top: S.a, side: S.aD, edge: S.aL, low: S.a })); // prettier-ignore
    put(s, T().move(0, 0.0245, 0).turn('z', -0.22), () => {
      s.tube(Array.from({ length: 16 }, (_, i) => [cos((i / 16) * TAU) * 0.0165 - 0.003, 0, sin((i / 16) * TAU) * 0.0118]), 0.0028, S.c, 6, { loop: true, up: [0, 1, 0] }); // prettier-ignore
      s.tube([[-0.0185, 0, 0.002], [-0.03, 0.002, 0.004], [-0.0385, 0.007, 0.002]], 0.0026, S.c, 6); // prettier-ignore
    });
    put(s, T().move(0, 0.0335, 0), () => s.box(0.0275, 0.0035, 0.0155, 0.0006, { top: S.b, side: S.b, edge: S.b }));
  },
  // the blade of a canoe paddle, its shaft up into the weight
  paddle(s) {
    neck(s, 0.037, 0.032);
    const blade = poly([[-0.014, 0, 0.012], [0.014, 0, 0.012], [0.0265, 0.0145, 0.016], [0.017, 0.027, 0.012], [0.0055, 0.0315, 0.006], [0.0055, 0.0375], [-0.0055, 0.0375], [-0.0055, 0.0315, 0.006], [-0.017, 0.027, 0.012], [-0.0265, 0.0145, 0.016]].map(([x, y, r]) => [x, -y, r]), 0.25); // prettier-ignore
    put(s, T().turn('x', -PI / 2), () => {
      s.plate(blade, { y0: -0.0048, y1: 0.0048, b: 0.0026, bl: 0.0026, top: S.a, side: S.aD, edge: S.aL, low: S.a });
      // its painted end, on both sides
      const end = poly([[-0.0125, 0.0022, 0.01], [0.0125, 0.0022, 0.01], [0.0215, 0.0125, 0.003], [-0.0215, 0.0125, 0.003]].map(([x, y, r]) => [x, -y, r]), 0.4); // prettier-ignore
      s.plate(end, { y0: -0.0056, y1: 0.0056, b: 0.0006, bl: 0.0006, top: S.b, side: S.b, edge: S.b, low: S.b });
    });
    s.lathe([[0.0062, 0.0285, S.c], [0.0085, 0.0295, S.c], [0.0085, 0.0335, S.cL], [0.0062, 0.0345, S.c]], 12); // prettier-ignore
    s.lathe([[0.0058, 0.033, S.a], [0.0058, 0.0395, S.a]], 10); // prettier-ignore
  },
  // steel, with its grooves, and the little wooden one it wants to lie next to
  boule(s) {
    neck(s, 0.0315, 0.036);
    const r = 0.0222,
      at = (b, k = 1) => [cos(b) * r * k, 0.0222 + sin(b) * r * k],
      line = [[0, 0, S.a]];
    for (const b of [-1.15, -0.8]) line.push([...at(b), S.a]);
    for (const g of [-0.42, 0, 0.42]) {
      line.push([...at(g - 0.11), S.ink], [...at(g - 0.06, 0.93), S.ink], [...at(g + 0.06, 0.93), S.ink], [...at(g + 0.11), g ? S.a : S.b]); // prettier-ignore
    }
    line.push([...at(0.85), S.aL], [...at(1.2), S.a], [0, 0.0444, S.a]);
    // it lies on its side a little, so that the grooves are seen from above too
    put(s, T().move(0, 0.0222, 0).turn('z', 0.62).move(0, -0.0222, 0), () => s.lathe(line, 20));
    put(s, T().move(0.0335, 0.0085, 0.006), () => s.ball(0.0085, 0.0085, 0.0085, S.c, 10, 6));
  },
  // wax in its paper, already a little short on one side
  hoof(s) {
    neck(s, 0.027, 0.031);
    s.lathe(
      [
        [0, 0, S.c],
        [0.009, 0.001, S.c],
        [0.024, 0.014, S.aD],
        [0.024, 0.018, S.b],
        [0.022, 0.027, S.bL],
        [0, 0.028, S.b],
      ],
      22,
    );
    s.round(2, () => put(s, T().move(0.012, 0.012, 0), () => s.ball(0.014, 0.011, 0.013, S.a, 10, 7)));
  },
  crayon(s) {
    neck(s, 0.036, 0.034);
    put(s, T().turn('z', 0.05), () => {
      s.lathe([[0, 0, S.aD], [0.0055, 0.0003, S.aL], [0.009, 0.002, S.a], [0.0175, 0.0155, S.aD], [0.0235, 0.016, S.b], [0.024, 0.0178, S.b], [0.024, 0.0195, S.c], [0.024, 0.0225, S.b], [0.024, 0.0245, S.c], [0.024, 0.0262, S.b], [0.024, 0.0365, S.bL], [0.022, 0.038, S.b], [0, 0.038, S.b]], 20); // prettier-ignore
      // the end of the paper, coming off
      s.tube([[0.0235, 0.03, 0.004], [0.029, 0.0305, 0.009], [0.0315, 0.0275, 0.0155]], (t) => 0.0062 - 0.0018 * t, S.b, 6, { flat: 0.2, up: [1, 0, 0] }); // prettier-ignore
    });
  },
};
export const PLACE_TURNS = { churro: 2, fins: 3, lotus: 8, thorn: 5, anchor: 2, umbrella: 8, rose: 9, bloom: 6 };
export const PLACE_STROKES = { churro: 2, fins: 3, lotus: 4, thorn: 5, anchor: 2, umbrella: 4, rose: 3, bloom: 3 };
/** where the sticker lies, as in skin.js */
export const PLACE_STICK = {
  churro: [0.8, 0, 0.1, 0.14],
  fins: [0.66, 0.02, 0.1, 0.16],
  lotus: [0.74, 0, 0, 0.17],
  thorn: [0.52, 0, 0, 0.12],
  anchor: [0.885, 0, 0, 0.1],
  umbrella: [0.7, 0, 0, 0.18],
  bloom: [.73,.02,0,.13],
  rose: [0.87, 0, 0, 0.12],
};
