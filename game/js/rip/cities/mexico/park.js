// The round square in the middle: the bowl on its stone island, water in a ring round it, then nothing but a sun of two gravels, 5 m wide all round.
// Jacarandas and the clock stand at its rim.
// 0, 0, 0 is the bowl. Pure, runs in node.
import { HUE, floorOn, blob, ring, rect, disc, tone, mix, dice } from '../kit/draw.js';
import { paving, kerb, circle, ground } from '../kit/ground.js';
import { bench } from '../kit/things.js';
import { piece } from '../kit/build.js';
import { C } from './look.js';
import { WATER as Q, TREE, BENCHES, SQUARE, LANE_Z } from './plan.js';
const { PI, sin, cos, asin } = Math,
  p = (r, a, y) => (y === undefined ? [cos(a) * r, sin(a) * r] : [cos(a) * r, y, sin(a) * r]);
/** the four stretches of water, each from a0 to a1 */
export const ARCS = [0, 1, 2, 3].map((i) => {
  const g = asin(Q.gap / 3.47);
  return [(i * PI) / 2 + g, ((i + 1) * PI) / 2 - g];
});
/** where water jumps: the middle of the channel */
export const JETS = ARCS.flatMap(([a, b]) => [0.2, 0.5, 0.8].map((t) => p(3.475, a + (b - a) * t)));
/** where the jacarandas stand: the fourth corner belongs to the clock */
const PLACES = [5, 7, 3].map((k) => p(TREE.r, (k * PI) / 4));
/** a low wall that follows a circle, r0 to r1, solid */
const curb = (out, r0, r1, a0, a1, h, c, top, n) => {
  for (let i = 0; i < n; i++) {
    const a = a0 + ((a1 - a0) * i) / n,
      b = a0 + ((a1 - a0) * (i + 1)) / n,
      m = (a + b) / 2,
      W = (k) => ({ m: 'wall', c: k, s: null });
    out.poly([p(r1, b, 0), p(r1, a, 0), p(r1, a, h - 0.07), p(r1, b, h - 0.07)], W(c));
    out.poly([p(r0, a, 0), p(r0, b, 0), p(r0, b, h - 0.07), p(r0, a, h - 0.07)], W(tone(c, -0.08)));
    // the rim lies a little over
    const [u, v] = [r0 - 0.035, r1 + 0.035];
    out.poly([p(v, b, h - 0.07), p(v, a, h - 0.07), p(v, a, h), p(v, b, h)], W(top));
    out.poly([p(u, a, h - 0.07), p(u, b, h - 0.07), p(u, b, h), p(u, a, h)], W(tone(top, -0.06)));
    out.poly([p(v, a, h), p(u, a, h), p(u, b, h), p(v, b, h)], W(i % 2 ? top : tone(top, 0.12)));
    out.hardBox([cos(m) * ((r0 + r1) / 2), h / 2, sin(m) * ((r0 + r1) / 2)], [r1 - r0 + 0.04, h, (r1 * (b - a)) + 0.03], { s: 'stone', yaw: -m }); // prettier-ignore
  }
};
/** a painted tile, blue and white, on the outer side of the basin */
const tile = (out, a, r, y, k) => {
  const t = [cos(a), sin(a)],
    q = (u, v) => [t[0] * r - t[1] * u, y + v, t[1] * r + t[0] * u],
    F = (pts, c, m = 'mark') => out.poly(pts.map(([u, v]) => q(-u, v)), { m, c, s: null }); // prettier-ignore
  F(
    [
      [-0.1, -0.1],
      [0.1, -0.1],
      [0.1, 0.1],
      [-0.1, 0.1],
    ],
    HUE.cream,
  );
  for (let i = 0; i < 4; i++) {
    const s = (i * PI) / 2 + PI / 4,
      z = [[0, 0], [cos(s - 0.45) * 0.075, sin(s - 0.45) * 0.075], [cos(s) * 0.12, sin(s) * 0.12], [cos(s + 0.45) * 0.075, sin(s + 0.45) * 0.075]]; // prettier-ignore
    out.poly(z.map(([u, v]) => q(-u, v).map((w, j) => w + (j === 1 ? 0 : 0.004 * t[j / 2]))), { m: 'mark', c: k ? '#3f6fc0' : '#e2a03e', s: null }); // prettier-ignore
  }
};
/**
 * Everything on the ground lies in layers 8 mm apart, so that no two ever flicker: 1 what covers the street, 2 what lies on that, 3 and 4 where
 * two pavements meet. Whatever is painted on top of all that: from L(4) on. Feet stand on 0
 */
export const L = (n) => n * 0.008;
/** flags with their joints, on layer n and the one over it */
export const flags = (out, x0, z0, x1, z1, n, o) => {
  floorOn(out, rect(x0, z0, x1, z1), o.joint, L(n));
  paving(out, x0, z0, x1, z1, { ...o, joint: 0, y: L(n + 1) - 0.003 });
};
/** the pavement ends at the fronts: nothing of it lies on the floor of a shop. The fronts make an eight-sided room round the square */
const FRONTS = [[1, 0, 11.2], [-1, 0, 11.2], [1, 1, 16.1], [1, -1, 16.1], [-1, 1, 16.1], [-1, -1, 16.1]]; // prettier-ignore
const upTo = (pts) => {
  for (const [a, b, d] of FRONTS) {
    const f = ([x, z]) => a * x + b * z - d;
    pts = pts.flatMap((p, i) => {
      const q = pts[(i + 1) % pts.length],
        [g, h] = [f(p), f(q)],
        t = g / (g - h);
      return [...(g <= 0 ? [p] : []), ...(g * h < 0 ? [[p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]] : [])];
    });
  }
  return pts;
};
/** a ring of pavement as ring() draws it, cut off at the fronts */
const ringTo = (out, r0, r1, c, y, { a0, a1, n, gap = 0, cs }) => {
  for (let i = 0; i < n; i++) {
    const g = gap / 2,
      a = a0 + ((a1 - a0) * i) / n,
      b = a0 + ((a1 - a0) * (i + 1)) / n,
      q = (t, r, k) => p(r, t + (k * g) / r),
      pts = upTo([q(a, r0 + g, 1), q(a, r1 - g, 1), q(b, r1 - g, -1), q(b, r0 + g, -1)]);
    if (pts.length > 2) floorOn(out, pts, cs ? cs(i) : c, y);
  }
};
export function park(out) {
  // ---- the island: a sun of two stones round the bowl
  ring(out, 0, 0, 0, 1.36, C.stone, L(2), { n: 24 });
  ring(out, 0, 0, 1.36, 2.1, 0, L(2), { n: 24, gap: 0.02, cs: (i) => (i % 2 ? C.stone : '#e3bfa4') });
  ring(out, 0, 0, 2.1, 2.9, 0, L(2), { n: 32, gap: 0.02, cs: (i) => (i % 2 ? '#e0c4ae' : C.stone) });
  ring(out, 0, 0, 0, 2.9, '#c9a794', L(1), { n: 32 });
  // ---- the water
  const N = 10;
  ARCS.forEach(([a0, a1], k) => {
    curb(out, Q.r0, Q.r0 + 0.2, a0, a1, Q.h, C.stone, C.stone, N);
    curb(out, Q.r1 - 0.22, Q.r1, a0, a1, Q.h, C.stone, C.stone, N);
    // both ends
    for (const [a, s] of [
      [a0, 1],
      [a1, -1],
    ]) {
      // prettier-ignore
      const c = cos(a), d = sin(a), r = (Q.r0 + Q.r1) / 2; // prettier-ignore
      out.in(c * r - d * 0.1 * s, 0, d * r + c * 0.1 * s, -a, (o) => {
        o.box([0, Q.h / 2, 0], [Q.r1 - Q.r0, Q.h - 0.01, 0.2], { m: 'wall', c: C.stone, s: 'stone' });
        o.box([0, Q.h - 0.03, 0], [Q.r1 - Q.r0 + 0.07, 0.075, 0.27], { m: 'wall', c: tone(C.stone, 0.1), s: null });
        // a round stone on every end, where the way goes in
        for (const x of [-0.42, 0.42])
          o.ball([x, Q.h + 0.1, 0], 0.13, { m: 'wall', c: C.stone, s: null, seg: 14, rings: 9 });
      });
    }
    // the floor of the basin, the light on it, the water
    const y = Q.h - 0.12;
    for (let i = 0; i < 16; i++) {
      const a = a0 + ((a1 - a0) * i) / 16,
        b = a0 + ((a1 - a0) * (i + 1)) / 16;
      out.poly([p(Q.r1 - 0.2, a, y), p(Q.r0 + 0.18, a, y), p(Q.r0 + 0.18, b, y), p(Q.r1 - 0.2, b, y)], { m: 'water', c: C.water, cs: ['#8fd8de', '#4fa9c4', '#4fa9c4', '#8fd8de'], s: null }); // prettier-ignore
    }
    for (let i = 0; i < 12; i++) tile(out, a0 + ((a1 - a0) * (i + 0.5)) / 12, Q.r1 + 0.006, 0.17, (i + k) % 2);
    // petals that swim
    const r = dice(k + 4);
    for (let i = 0; i < 16; i++) {
      const a = a0 + (a1 - a0) * (0.06 + 0.88 * r()), q = Q.r0 + 0.3 + r() * 0.5, t = r() * 6; // prettier-ignore
      out.poly([0, 1, 2, 3].map((j) => [cos(a) * q + cos(t - j * 1.57) * (j % 2 ? 0.03 : 0.055), y + 0.012, sin(a) * q - sin(t - j * 1.57) * (j % 2 ? 0.03 : 0.055)]).reverse(), { m: 'mark', c: i % 3 ? C.jaca2 : C.jaca, s: null, two: 1 }); // prettier-ignore
    }
  });
  // ---- the sun goes on over the whole square in red gravel, and ends in a border of painted tiles
  ring(out, 0, 0, 2.9, SQUARE, C.gravel, L(1), { n: 48 });
  for (let i = 0; i < 24; i += 2) ring(out, 0, 0, 4.2, 8.3, tone(C.gravel, 0.17), L(2), { a0: (i * PI) / 12, a1: ((i + 1) * PI) / 12, n: 2 }); // prettier-ignore
  ring(out, 0, 0, 8.3, SQUARE - 0.02, C.walk, L(3), { n: 48 });
  for (let i = 0; i < 48; i++) {
    const a = ((i + 0.5) * PI) / 24,
      D = (l, w) => [p(8.78 - l, a), p(8.78, a + w / 8.78), p(8.78 + l, a), p(8.78, a - w / 8.78)];
    floorOn(out, D(0.36, 0.42), i % 2 ? C.teal : '#e2843e', L(4));
    floorOn(out, D(0.15, 0.18), HUE.cream, L(5));
  }
  BENCHES.forEach(({ x, z, yaw }, i) => {
    const c = [C.green2, '#b5504a'][i % 2];
    bench(out, x, z, yaw, { w: 1.7, c });
    // A rounded wooden rail follows the solid back, even on the corner behind the clock.
    out.in(x, 0, z, yaw, (q) => {
      q.box([0, 0.862, -0.283], [1.76, 0.046, 0.137], { m: 'wall', c: tone(c, 0.12), s: null });
    });
  });
}
/** where a tree stands: a ring of stone, dark earth, moss. Low enough to walk over */
function well(out) {
  const R = TREE.well;
  kerb(out, circle(0, 0, R - 0.07, 12), 0.1, 0.16, C.stone, { closed: 1 });
  floorOn(out, disc(0, 0, R - 0.05, 12), '#6d4444', 0.066);
  blob(out, 0.05, 0, 0.5, 0.44, '#7f9a4c', 0.076, 2);
}
/** pavements, and the streets that lead away */
export function streets(out) {
  ground(out, { c: C.lava, x0: -130, x1: 130, z0: -130, z1: 130 });
  // cobbles, only hinted at: a darker stone here and there
  const r = dice(9),
    lie = [],
    stone = (x, z, s, c) => {
      // none on top of another one, none on the pavement round the corner house
      if (
        Math.hypot(x, z + 14.4) < 4.45 ||
        lie.some(([u, v, w]) => Math.abs(u - x) < w + s && Math.abs(v - z) < (w + s) * 0.7)
      )
        return;
      lie.push([x, z, s]);
      floorOn(out, rect(x - s, z - s * 0.7, x + s, z + s * 0.7), c, L(1));
    };
  for (let i = 0; i < 200; i++) {
    const S = i % 5 < 3, x = (r() - 0.5) * (S ? 8.6 : 2.6) + (S ? 1.3 : i % 2 ? 4.75 : -4.75), z = S ? 10.4 + r() * 12 : -11.6 - r() * 7.2, s = 0.09 + r() * 0.08; // prettier-ignore
    stone(x, z, s, i % 3 ? C.lava2 : tone(C.lava, 0.12));
  }
  // pavements round the square
  const gapW = 0.405, gapE = 0.78, gapN = 0.6; // prettier-ignore
  const walk = (a0, a1, n) => {
    ringTo(out, SQUARE + 0.1, 13.4, C.walk2, L(1), { a0, a1, n });
    ringTo(out, SQUARE + 0.16, 10.5, 0, L(2), { a0, a1, n: n * 2, gap: 0.025, cs: (i) => [C.walk, C.walk, C.stone][(i * 2) % 3] }); // prettier-ignore
    ringTo(out, 10.5, 12.2, 0, L(2), { a0, a1, n: n * 2, gap: 0.025, cs: (i) => [C.walk, tone(C.walk, 0.1), C.walk][i % 3] }); // prettier-ignore
    kerb(out, circle(0, 0, SQUARE + 0.05, n, a0, a1), 0.05, 0.14, C.stone2, { s: null });
  };
  walk(-PI / 2 + gapN, PI / 2 - gapE, 22);
  walk(PI / 2 + gapW, PI * 1.5 - gapN, 24);
  // the street to the south and both to the north
  const side = (x0, x1, z0, z1, o) => flags(out, x0, z0, x1, z1, 3, { w: 0.7, l: 0.7, joint: C.walk2, ...o });
  side(-4.7, -3.3, 9.9, 23, { cs: [C.walk, C.walk, C.stone, C.walk2], seed: 3 });
  side(5.9, 7.4, 9.9, 23, { cs: [C.walk, C.walk, C.stone, C.walk2], seed: 5 });
  for (const [x, z] of [[-3.3, 9.6], [5.9, 8.2]]) kerb(out, [[x, z], [x, 23]], 0.05, 0.14, C.stone2, { s: null }); // prettier-ignore
  for (const s of [-1, 1]) {
    const n = [s * 6.0, s * 7.0].sort((a, b) => a - b);
    side(n[0], n[1], LANE_Z + 0.1, -8.9, { w: 0.5, l: 0.6, cs: [C.walk, C.walk2, C.walk], seed: 6 + s });
    kerb(out, [[s * 5.95, LANE_Z + 0.2], [s * 5.95, -9.4]], 0.05, 0.12, C.stone2, { s: null }); // prettier-ignore
  }
  // where the round pavement meets a street it goes round the corner, and its kerb with it, without a gap
  const north = [5.95, -9.4, [[6.05, -9.4]], 10.6];
  for (const [s, g, up, x, z, more, r] of [
    [-1, gapW, 1, 3.3, 9.6, [[3.3, 9.95], [4.2, 9.95]], 10.6],
    [1, gapE, 1, 5.9, 8.2, [[5.9, 9.95], [7.35, 9.95], [7.35, 8.75]], 11.35],
    [-1, gapN, -1, ...north],
    [1, gapN, -1, ...north],
  ]) {
    // prettier-ignore
    const turn = (g, r) => [sin(g) * r, up * cos(g) * r], m = ([x, z]) => [s * x, z]; // prettier-ignore
    floorOn(out, [turn(g - 0.0004, SQUARE + 0.05), [x, z], ...more, turn(g - 0.0004, r)].map(m), up > 0 ? C.walk : C.walk2, L(1)); // prettier-ignore
    kerb(out, [turn(g, SQUARE + 0.05), [x, z]].map(m), 0.05, 0.14, C.stone2, { s: null });
  }
  // the pavement round the nose of the corner house
  const nose = (r0, r1, c, y, o) => ring(out, 0, -14.4, r0, r1, c, y, { a0: 0, a1: PI, n: 24, ...o });
  nose(0, 4.25, C.walk2, L(1));
  nose(3.05, 4.15, 0, L(2), { gap: 0.025, cs: (i) => (i % 2 ? C.walk : C.stone) });
  kerb(out, circle(0, -14.4, 4.28, 20, 0, PI), 0.05, 0.12, C.stone2, { s: null });
  // jacaranda petals under the trees, a carpet with loose ends
  const petals = (x, z, R, n, seed) => {
    const q = dice(seed);
    for (let i = 0; i < n; i++) {
      const a = q() * 6.283, l = R * Math.sqrt(q()) * (0.35 + 0.65 * q()), t = q() * 3, s = 0.055 + q() * 0.045; // prettier-ignore
      out.poly([[1, 0], [0, 0.6], [-1, 0], [0, -0.6]].map(([u, v]) => [x + cos(a) * l + (u * cos(t) - v * sin(t)) * s, L(6.1) + (i % 3) * 0.003, z + sin(a) * l + (u * sin(t) + v * cos(t)) * s]), { m: 'ground', c: [C.jaca, C.jaca2, '#b79be4'][i % 3], s: null }); // prettier-ignore
    }
  };
  // large drifts of them first, then the loose ones
  for (const [i, [x, z]] of PLACES.entries()) {
    blob(out, x * 0.92, z * 0.92, 2.3, 1.7, mix(C.gravel, C.jaca, 0.5), L(5.6), i + 1);
    petals(x, z, 4.4, 170, i + 1);
  }
}
/** a limb that bends and grows thinner: points and a radius for each */
const limb = (out, pts, rr, c, seg) => out.hose(pts, rr, { m: 'wall', c, s: null, seg });
/** n + 1 points from a to e, up first and then outwards */
const rise = (a, e, n) => {
  const m = [a[0] + (e[0] - a[0]) * 0.28, a[1] + (e[1] - a[1]) * 0.66, a[2] + (e[2] - a[2]) * 0.28];
  return Array.from({ length: n + 1 }, (_, i) => [0, 1, 2].map((k) => ((t) => a[k] * (1 - t) ** 2 + m[k] * 2 * t * (1 - t) + e[k] * t * t)(i / n))); // prettier-ignore
};
/**
 * A jacaranda in flower, before its leaves come: a crooked trunk on wide roots that forks low, and clouds of lilac with sky between them.
 * w wide, h high. Its lowest cloud hangs over 4.6 m: the camera of a battle stays under it
 */
export function jacaranda(out, w, h, seed = 1, o = {}) {
  const r = dice(seed),
    bark = o.bark || '#86606a',
    k = [(r() - 0.5) * 0.5, h * 0.25, (r() - 0.5) * 0.5],
    b = [k[2] * 0.9, 0, -k[0] * 0.9], // it bends this way before it leans that way
    n = o.n || 6;
  const T = [[0, 0, -0.1, 0.42], [0, 0, 0.14, 0.3], [0.25, 0.5, 0.45, 0.225], [0.55, 1, 0.55, 0.195], [0.8, 0.6, 0.8, 0.19], [1, 0, 1, 0.21]]; // prettier-ignore
  limb(out, T.map(([t, q, y], i) => [k[0] * t + b[0] * q, i < 2 ? y : k[1] * y, k[2] * t + b[2] * q]), T.map((q) => q[3]), bark, 9); // prettier-ignore
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257 + r() * 0.5, l = 0.52 + r() * 0.16; // prettier-ignore
    out.rod([cos(a) * l, -0.03, sin(a) * l], [cos(a) * 0.14, 0.5, sin(a) * 0.14], 0.045, { m: 'wall', c: i % 2 ? bark : tone(bark, 0.1), s: null, seg: 6, r2: 0.1, open: 1 }); // prettier-ignore
  }
  out.rod([0, -0.1, 0], k, 0.2, { m: 'wall', s: 'palm', d: 1, c: bark, seg: 3, open: 1 });
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + r() * 0.7 + seed,
      q = i === n - 1 ? 0.06 : (0.21 + 0.13 * r()) * w,
      y = i === n - 1 ? h * 0.8 : (o.low || 4.75) + (h - 1.85 - (o.low || 4.75)) * ((i * 0.37 + 0.1) % 1),
      s = w * (0.4 + 0.1 * r()),
      e = [cos(a) * q, y, sin(a) * q],
      up = [e[0], y + 0.3, e[2]],
      B = rise([k[0], k[1] - 0.12, k[2]], up, 4);
    limb(out, B, [0.13, 0.098, 0.074, 0.055, 0.03], i % 2 ? bark : tone(bark, 0.08), 6);
    // a twig on the side, into the same cloud
    const c = B[2], d = a + (i % 2 ? 1.2 : -1.2); // prettier-ignore
    limb(out, rise(c, [e[0] + cos(d) * s * 0.36, y + 0.2, e[2] + sin(d) * s * 0.36], 2), [0.058, 0.036, 0.02], bark, 5);
    out.plant({ kind: 'bush', at: e, size: [s, s * (o.fat || 0.56), s], color: o.c || C.jaca, color2: o.c2 || C.jaca2, share: 0.5, seed: seed * 7 + i, dab: o.dab || 0.46, far: o.far }); // prettier-ignore
  }
}
const jaca = (id, [x, z], w, h, seed, o) =>
    piece('jacaranda ' + id, [x, 0, z], 0, (out) => (well(out), jacaranda(out, w, h, seed, o)), { surf: 'wire' }),
  green = (id, x, z, w, h, seed) => piece('tree ' + id, [x, 0, z], 0, (out) => (well(out), jacaranda(out, w, h, seed, { c: '#7fa04e', c2: '#a6bf5e', fat: 0.7, low: 3.7, bark: '#94705f', n: 5, far: 1 })), { surf: 'wire' }); // prettier-ignore
export const TREES = [
  jaca('nw', PLACES[0], 5.8, 9.4, 3),
  jaca('ne', PLACES[1], 5.6, 9.0, 8),
  jaca('sw', PLACES[2], 5.4, 8.7, 12),
  green('1', 5.0, 15.6, 4.4, 8.0, 5),
  jaca('far', [4.9, -23.6], 5.2, 9.2, 22, { far: 1 }),
];
export const FALLS = PLACES.map(([x, z]) => ({ at: [x, 7, z], r: 2.6, n: 26, c: C.jaca, c2: C.jaca2, size: 0.05 })); // prettier-ignore
