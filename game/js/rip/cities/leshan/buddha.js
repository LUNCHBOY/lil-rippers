// The great Buddha. It sits as Maitreya sits: upright, both feet on the ground, both hands on the knees. The measures are those of the real one at .563:
// head 14.7 m high and 10 wide, ears 7, nose 5.6, eyes and mouth 3.3, shoulders 24, fingers 8.3, feet 9 wide and 11 long, 18 rows of knots in the hair.
// The robe is the rock it was cut from, layers and all; the face, the neck and the open chest wear a pale old plaster.
// One may climb it, from the lotus to the top of the head: over folds of its robe and layers of the rock (climb.js), always on what is really there. How it goes
// on is in WAY OF THE CLIMB below, the lines over it in lines.js. What is solid follows what is drawn. Nothing is hidden here.
import { crag, grid, noise, hash, fern, tuft, vines, LAYERS, tone, mix } from './rock.js';
import { ledge, solid, even } from './climb.js';
import { C } from './look.js';
import { Y, BUDDHA } from './plan.js';
const { sin, cos, abs, min, max, sqrt, sign, exp, PI, floor, atan2 } = Math,
  F = Y.f,
  B = BUDDHA.base,
  step = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, // prettier-ignore
  /** through points [[x, y], ..], softly */
  line = (P) => (x) => {
    if (x <= P[0][0]) return P[0][1];
    for (let i = 1; i < P.length; i++) if (x <= P[i][0]) return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * step(P[i - 1][0], P[i][0], x);
    return P.at(-1)[1];
  }, // prettier-ignore
  /** round with corners: a point of a superellipse, a from the front (+z) towards +x */
  se = (a, w, d, n = 3) => {
    const s = sin(a),
      c = cos(a);
    return [sign(s) * abs(s) ** (2 / n) * w, sign(c) * abs(c) ** (2 / n) * d];
  };
/** the robe: the layers of the hill run through it, rain and moss have done the rest */
const robe = (seed) => (u, v, p, n) => {
  const [x, y, z] = p,
    l = LAYERS.find((q) => y < q[1]) || LAYERS[0],
    run = noise(x * 0.9 + seed * 5, y * 0.045 + z * 0.02, 7),
    big = noise(x * 0.2 + seed, y * 0.17, 8),
    q = hash(floor(x * 1.3), floor(y * 0.8), seed);
  if (n[1] > 0.5) return q < 0.72 ? (q < 0.4 ? C.moss : C.moss2) : C.robe2;
  let c = l[3] < 0 ? tone(C.robe[3], -0.12) : C.robe[l[3] % 4];
  if (run > 0.72) c = mix(c, C.stain, 0.55);
  else if (run < 0.24) c = mix(c, C.pale, 0.5);
  if (big > 0.68) c = mix(c, C.lichen[floor(q * 3)], 0.45);
  return tone(c, (q - 0.5) * 0.08);
};
const plaster = (u, v, p, n) => {
  const run = noise(p[0] * 1.1 + 3, p[1] * 0.06, 11);
  return run > 0.78 ? C.skin2 : run < 0.2 ? tone(C.skin, 0.12) : C.skin;
};
// ---------- the head. Its middle, half its width and depth
const HEAD = { z: -7.7, chin: F + 31.7, brow: F + 36.75, top: F + 39.2, w: 2.78, d: 3.0 },
  wide = line([[HEAD.chin - 0.25, 1.25], [HEAD.chin + 0.35, 2.1], [HEAD.chin + 1.5, 2.62], [HEAD.chin + 3.4, 2.78], [HEAD.brow + 0.6, 2.74], [HEAD.brow + 2.0, 2.45], [HEAD.top - 0.25, 1.35], [HEAD.top, 0.02]]), // prettier-ignore
  deep = line([[HEAD.chin - 0.25, 1.5], [HEAD.chin + 0.35, 2.65], [HEAD.chin + 1.5, 2.95], [HEAD.brow, 3.02], [HEAD.brow + 1.2, 2.95], [HEAD.brow + 2.0, 2.55], [HEAD.top - 0.25, 1.4], [HEAD.top, 0.02]]), // prettier-ignore
  bell = (x, s) => exp(-((x / s) ** 2));
/** the face: how far it stands out at x (from the middle) and height y */
function relief(x, y) {
  const e = y - HEAD.chin, // chin 0, mouth 1.55, foot of the nose 2.45, eyes 3.85, brows 4.75
    X = abs(x);
  let d = 0;
  d += 0.95 * bell(x, 0.34 + 0.22 * step(4.4, 2.6, e)) * step(5.0, 2.9, e) * step(2.28, 2.62, e); // the nose, straight from the brow
  d += 0.34 * bell(X - 0.42, 0.24) * step(2.3, 2.55, e) * step(3.05, 2.6, e); // its wings
  d -= 0.42 * bell(X - 1.18, 0.62) * bell(e - 4.2, 0.42); // under the brow
  d += 0.3 * bell(X - 1.2, 0.62) * bell(e - 3.72, 0.34); // the lid: long, half closed
  d += 0.2 * bell(X - 1.45, 0.8) * bell(e - 2.6, 0.9); // cheeks
  d += 0.24 * bell(x, 0.95) * bell(e - 1.72, 0.2) + 0.27 * bell(x, 0.78) * bell(e - 1.36, 0.2); // lips
  d -= 0.13 * bell(X - 1.12, 0.26) * bell(e - 1.62, 0.3); // where the smile ends
  d -= 0.13 * bell(x, 0.8) * bell(e - 0.98, 0.2);
  d += 0.24 * bell(x, 0.85) * bell(e - 0.42, 0.38); // chin
  return d;
}
const headAt = (a, y, off = 0) => {
  const [x, z] = se(a, wide(y), deep(y), 2.75),
    front = max(0, cos(a));
  return [x * (1 + off / 3), y, HEAD.z + z * (1 + off / 3) + (front > 0.2 ? relief(x, y) * step(0.2, 0.55, front) : 0)];
};
/** a point on the face over x, y: for what lies on it */
const face = (x, y, off = 0.02) => {
  const w = wide(y),
    t = min(0.999, abs(x) / w),
    z = deep(y) * (1 - t ** 2.75) ** (1 / 2.75);
  return [x, y, HEAD.z + z + relief(x, y) + off];
};
/** a flat shape on the face between two lines: lo(t), hi(t) -> [x, y], t 0..1 */
const patch = (out, lo, hi, n, c, off, o = {}) => {
  for (let i = 0; i < n; i++) {
    const a = i / n,
      b = (i + 1) / n,
      P = [lo(a), lo(b), hi(b), hi(a)];
    if (o.left) P.reverse();
    out.poly(P.map(([x, y]) => face(x, y, off)), { m: 'mark', c, s: null, ...o.o }); // prettier-ignore
  }
};
function head(out) {
  const y0 = HEAD.chin - 0.25,
    H = HEAD.top - y0,
    hairline = (a) => HEAD.brow + 0.95 + 0.28 * cos(a * 2) - (abs(a) > 1.25 ? step(1.25, 1.75, abs(a)) * 2.2 : 0),
    // close together over the face, coarse behind
    U = [];
  for (let i = -26; i <= 26; i++) U.push(0.5 + (sign(i) * (abs(i) / 26) ** 1.25) / 2);
  const V = [];
  for (let i = 0; i <= 44; i++) V.push(i / 44);
  // one row of the skin follows the hairline, so that hair and forehead meet in a clean bow
  const VH = V[27],
    S = (u, v) => { const a = (u - 0.5) * 2 * PI, h = hairline(a), v1 = min(1, max(0, v)); return headAt(a, v1 < VH ? y0 + (v1 / VH) * (h - y0) : h + ((v1 - VH) / (1 - VH)) * (y0 + H - h)); }; // prettier-ignore
  grid(out, S, U, V, {
    c: (u, v, p, n) => (v > VH ? C.hair : plaster(u, v, p, n)),
  });
  solid(out, S, even(20), [0, 0.12, 0.3, 0.5, 0.7, 0.86, 0.935, 0.96, 1]);
  // ---- the eyes: a long calm line, the lid over it, a little of the eye under it. They look down at whoever stands at the feet
  for (const s of [-1, 1]) {
    const L = (t) => s * (0.42 + t * 1.72),
      yl = (t) => HEAD.chin + 3.62 + 0.16 * sin(t * PI) ** 0.8 * (1 - t * 0.4) - 0.02 + t * 0.12,
      o = { left: s < 0 };
    patch(out, (t) => [L(t), yl(t) - 0.17 * sin(t * PI) ** 0.7], (t) => [L(t), yl(t)], 12, '#4a3040', 0.03, o);
    patch(out, (t) => [L(t), yl(t) - 0.015], (t) => [L(t), yl(t) + 0.075 * sin(t * PI) ** 0.6 + 0.02], 12, '#3a2438', 0.045, o); // prettier-ignore
    patch(out, (t) => [L(t * 0.96 + 0.02), yl(t) + 0.43 * sin(t * PI) ** 0.7 + 0.03], (t) => [L(t * 0.96 + 0.02), yl(t) + 0.49 * sin(t * PI) ** 0.7 + 0.03], 12, C.skinS, 0.03, o); // prettier-ignore
    // the brow: one long bow from the nose
    patch(out, (t) => [s * (0.32 + t * 1.98), HEAD.chin + 4.42 + 0.62 * sin((0.12 + t * 0.72) * PI) - t * 0.12], (t) => [s * (0.32 + t * 1.98), HEAD.chin + 4.42 + (0.62 + 0.17 * sin(t * PI) ** 0.6) * sin((0.12 + t * 0.72) * PI) - t * 0.12 + 0.02], 14, C.hair, 0.05, o); // prettier-ignore
    // nostril and the shade beside the nose
    patch(out, (t) => [s * (0.16 + t * 0.34), HEAD.chin + 2.37 + 0.03 * sin(t * PI)], (t) => [s * (0.16 + t * 0.34), HEAD.chin + 2.4 + 0.1 * sin(t * PI)], 5, C.skinS, 0.06, o); // prettier-ignore
  }
  // ---- the mouth: closed, and the corners a little up
  const smile = (x) => HEAD.chin + 1.55 + 0.17 * (abs(x) / 1.02) ** 2.2,
    X = (t) => -1.02 + t * 2.04;
  patch(out, (t) => [X(t), smile(X(t)) - 0.02], (t) => [X(t), smile(X(t)) + 0.26 * sin(t * PI) ** 0.7 - 0.07 * bell(X(t), 0.16)], 14, '#c97f74', 0.035); // prettier-ignore
  patch(out, (t) => [X(t * 0.9 + 0.05), smile(X(t * 0.9 + 0.05)) - 0.33 * sin(t * PI) ** 0.8], (t) => [X(t * 0.9 + 0.05), smile(X(t * 0.9 + 0.05))], 14, '#d08e80', 0.035); // prettier-ignore
  patch(out, (t) => [X(t * 1.08 - 0.04), smile(X(t * 1.08 - 0.04)) - 0.04], (t) => [X(t * 1.08 - 0.04), smile(X(t * 1.08 - 0.04)) + 0.025], 14, '#7a3f4a', 0.055); // prettier-ignore
  // the mark between the brows
  patch(out, (t) => [-0.16 + t * 0.32, HEAD.chin + 5.12 - 0.16 * sin(t * PI)], (t) => [-0.16 + t * 0.32, HEAD.chin + 5.12 + 0.16 * sin(t * PI)], 6, C.robe[0], 0.05); // prettier-ignore
  // ---- the ears: as long as from the brow to the chin, the lobe hangs free
  for (const s of [-1, 1]) {
    const ear = line([[0, 0.12], [0.12, 0.34], [0.35, 0.4], [0.6, 0.62], [0.84, 0.86], [0.96, 0.6], [1, 0.08]]),
      top = HEAD.brow + 0.25,
      long = 3.95,
      at = (u, v) => {
        const a = (u - 0.5) * 2 * PI,
          r = ear(v),
          y = top - long + v * long,
          x = wide(max(HEAD.chin + 1.2, y)) + 0.12 + 0.16 * step(0.3, 0, v);
        return [s * (x + 0.3 * cos(a) * min(1, r * 3) - 0.05), y, HEAD.z - 0.35 - 0.25 * v + s * sin(a) * r * s];
      };
    grid(out, at, 12, 14, { c: (u, v) => (v < 0.3 && abs(u - 0.5) < 0.05 ? C.skinS : C.skin2), flip: s < 0 });
    solid(out, at, even(6), even(4));
    // the bowl of the ear
    const q = (u, v) => { const p = at(0.5 + (u - 0.5) * 0.36, 0.5 + (v - 0.5) * 0.62); return [p[0] + s * 0.03, p[1] + 0.3, p[2]]; }; // prettier-ignore
    grid(out, q, 4, 7, { c: C.skinS, m: 'mark', flip: s < 0 });
  }
  // ---- the hair: knots like small snail shells, in rows
  for (let r = 0; r < 15; r++) {
    const y = HEAD.brow - 1.35 + r * 0.265,
      w = wide(y),
      n = max(1, floor((PI * (w + deep(y))) / 0.42));
    if (y > HEAD.top - 0.05) break;
    for (let i = 0; i < n; i++) {
      const a = ((i + (r % 2) / 2) / n - 0.5) * 2 * PI;
      if (y < hairline(a) + 0.06 || onBack(a, y)) continue;
      knot(out, headAt(a, y), [sin(a) * min(1, w / 2), step(HEAD.brow + 0.8, HEAD.top, y) * 1.6, cos(a) * min(1, w / 2)], (r + i) % 3 ? C.hair2 : tone(C.hair2, 0.1)); // prettier-ignore
    }
  }
  // on the crown they are low and worn by the rain: there one stands
  for (const [k, q] of [0.92, 1.32, 1.72].entries()) {
    let lo = HEAD.brow + 1.2, hi = HEAD.top; // prettier-ignore
    for (let i = 0; i < 24; i++) { const y = (lo + hi) / 2; if (wide(y) > q) lo = y; else hi = y; } // prettier-ignore
    const n = floor((2 * PI * q) / 0.42);
    for (let i = 0; i < n; i++) { const a = ((i + (k % 2) / 2) / n) * 2 * PI; knot(out, headAt(a, lo), [sin(a) * 0.12, 1, cos(a) * 0.12], i % 3 ? C.hair2 : tone(C.hair2, 0.1), 0.2, 0.4); } // prettier-ignore
  }
  knot(out, [0, HEAD.top - 0.05, HEAD.z], [0, 1, 0.01], C.hair2, 0.2, 0.4);
}
/** one knot of hair: a small shell that ends in a point. p on the head, n outwards */
export function knot(out, p, n, c, r = 0.2, high = 1) {
  const l = sqrt(n[0] ** 2 + n[1] ** 2 + n[2] ** 2) || 1,
    N = n.map((v) => v / l),
    a = abs(N[1]) < 0.9 ? [N[2], 0, -N[0]] : [1, 0, 0],
    k = sqrt(a[0] ** 2 + a[1] ** 2 + a[2] ** 2),
    A = a.map((v) => v / k),
    D = [N[1] * A[2] - N[2] * A[1], N[2] * A[0] - N[0] * A[2], N[0] * A[1] - N[1] * A[0]],
    ring = (q, h) => Array.from({ length: 5 }, (_, i) => { const t = (i / 5) * 2 * PI; return p.map((v, e) => v + (A[e] * cos(t) + D[e] * sin(t)) * q + N[e] * h); }), // prettier-ignore
    R = ring(r, 0.0),
    Q = ring(r * 0.62, 0.15 * high),
    top = p.map((v, e) => v + N[e] * 0.24 * high);
  for (let i = 0; i < 5; i++) {
    const j = (i + 1) % 5;
    out.poly([R[i], R[j], Q[j], Q[i]], { m: 'thin', c, s: null });
    out.poly([Q[i], Q[j], top], { m: 'thin', c: tone(c, 0.14), s: null });
  }
}
// ---------- the body
const SH = F + 29.6, // the shoulders
  LAP = F + 17.2,
  TZ = -10.2,
  bw = line([[LAP - 3, 6.6], [LAP + 1, 6.3], [LAP + 6, 6.5], [SH - 2.6, 7.15], [SH - 0.9, 6.7], [SH + 0.2, 4.6], [SH + 0.85, 2.3]]), // prettier-ignore
  bd = line([[LAP - 3, 4.1], [LAP + 2, 3.9], [LAP + 6, 3.6], [SH - 3, 3.75], [SH - 1, 3.3], [SH + 0.2, 2.7], [SH + 0.85, 2.2]]), // prettier-ignore
  chest = (x, y) => TZ + bd(y) * (1 - min(0.999, abs(x) / bw(y)) ** 3) ** (1 / 3);
function torso(out) {
  const y0 = LAP - 3,
    H = SH + 0.85 - y0;
  // folds of the robe run from the left shoulder down across the belly: broad soft steps, not lines
  const fold = (x, y) => { const t = (y - LAP) * 0.62 + abs(x + 1.5) * 0.2 - (x * x) * 0.02; return 0.13 * (1 - ((t % 1) + 1) % 1) * step(LAP - 1, LAP + 1.5, y) * step(SH - 0.5, SH - 3, y); }; // prettier-ignore
  grid(out, (u, v) => {
    const a = (u - 0.5) * 2 * PI,
      y = y0 + v * H,
      [x, z] = se(a, bw(y), bd(y), 3),
      f = cos(a) > 0 ? fold(x, y) : 0;
    return [x, y, TZ + z + f];
  }, 44, 40, { c: robe(1) }); // prettier-ignore
  solid(out, (u, v) => { const y = y0 + v * H, [x, z] = se((u - 0.5) * 2 * PI, bw(y) + 0.04, bd(y) + 0.06, 3); return [x, y, TZ + z]; }, even(24), [0, 0.2, 0.45, 0.7, 0.8, 0.86, 0.91, 0.955, 1]); // prettier-ignore
  // the open chest: a deep round neckline with the rolled edge of the robe
  const low = SH - 6.3,
    half = (y) => 2.55 * min(1, sqrt(max(0, 1 - (max(0, low + 2.6 - y) / 2.6) ** 2))),
    n = 18;
  grid(out, (u, v) => { const y = low + 0.001 + v * (SH + 0.6 - low), w = half(y); const x = (u - 0.5) * 2 * w; return [x, y, chest(x, y) + 0.17 - 0.06 * (1 - (2 * u - 1) ** 2)]; }, 12, n, { c: plaster }); // prettier-ignore
  const rim = [];
  for (let i = 0; i <= 10; i++) rim.push([-2.62, SH + 0.5 - (i / 10) * (SH + 0.5 - low - 2.6)]);
  for (let i = 1; i < 14; i++) { const t = PI + (i / 14) * PI; rim.push([cos(t) * 2.62, low + 2.6 + sin(t) * 2.68]); } // prettier-ignore
  for (let i = 10; i >= 0; i--) rim.push([2.62, SH + 0.5 - (i / 10) * (SH + 0.5 - low - 2.6)]);
  for (let i = 0; i < rim.length - 1; i++) out.rod([rim[i][0], rim[i][1], chest(...rim[i]) + 0.1], [rim[i + 1][0], rim[i + 1][1], chest(...rim[i + 1]) + 0.1], 0.2, { m: 'wall', c: i % 5 ? C.robe2 : C.moss, s: null, seg: 6, open: 1 }); // prettier-ignore
  // the neck: three folds, a sign of a good life
  const y1 = SH + 0.1,
    nh = HEAD.chin + 0.6 - y1;
  grid(out, (u, v) => { const a = (u - 0.5) * 2 * PI, t = (v * 3) % 1, k = 0.1 * sin(PI * t) ** 0.6, [x, z] = se(a, 1.95 + 0.35 * (1 - v) ** 2 + k, 2.15 + 0.3 * (1 - v) + k, 2.4); return [x, y1 + v * nh, HEAD.z - 0.5 + z]; }, 28, 15, { c: (u, v, p, n) => ((v * 3) % 1 < 0.14 ? C.skinS : plaster(u, v, p, n)) }); // prettier-ignore
  solid(out, (u, v) => { const [x, z] = se((u - 0.5) * 2 * PI, 2.35 - 0.35 * v, 2.45 - 0.25 * v, 2.4); return [x, y1 - 0.3 + v * (nh + 0.3), HEAD.z - 0.5 + z]; }, even(14), [0, 0.4, 1]); // prettier-ignore
  // the throat goes back into the breast, and under the chin there is skin too: one looks up at both from its feet
  grid(out, (u, v) => { const a = (u - 0.5) * 2 * PI, [x, z] = se(a, 2.3 + 0.3 * v, 2.45 + 0.4 * v, 2.4); return [x, SH - 2.5 + v * 0 + (1 - v) * 2.62, HEAD.z - 0.5 + (TZ + 0.7 - HEAD.z + 0.5) * v + z]; }, 28, 4, { c: (u, v) => (v < 0.25 ? C.skinS : C.skin2), flip: 1 }); // prettier-ignore
  grid(out, (u, v) => { const p = headAt((u - 0.5) * 2 * PI, HEAD.chin - 0.25); return [p[0] * (1 - v), p[1] + 0.1 * v, HEAD.z - 0.5 + (p[2] - HEAD.z + 0.5) * (1 - v)]; }, 28, 2, { c: C.skin2, flip: 1 }); // prettier-ignore
}
const ARM = [[7.0, SH - 1.0, -10.3, 1.7, 2.4], [7.7, SH - 4.2, -10.0, 1.9, 2.5], [8.3, SH - 8, -9.3, 2.0, 2.5], [8.35, LAP + 2.6, -8.0, 2.05, 2.35], [7.7, LAP + 1.55, -5.6, 1.95, 1.75], [6.8, LAP + 1.2, -3.4, 1.75, 1.2], [6.4, LAP + 1.1, -2.2, 1.5, 0.85]], // prettier-ignore
  armLine = (t) => { const P = ARM, i = min(P.length - 2, floor(t * (P.length - 1))), f = t * (P.length - 1) - i, g = f * f * (3 - 2 * f) * 0.4 + f * 0.6; return P[i].map((v, k) => v + (P[i + 1][k] - v) * g); }; // prettier-ignore
/** an arm: from the shoulder down beside the body, over the thigh to the knee. s: -1 its right one, on our left */
function arm(out, s) {
  const at = armLine,
    S = (u, v) => {
      const p = at(v),
        q = at(min(1, v + 0.02)),
        o = at(max(0, v - 0.02)),
        // the ring stands square to the way of the arm, turning only in y and z
        ty = q[1] - o[1],
        tz = q[2] - o[2],
        l = sqrt(ty * ty + tz * tz) || 1,
        a = (u - 0.5) * 2 * PI,
        x = sin(a) * p[3] * (1 + 0.035 * sin(v * 26 + sin(a) * 2)),
        d = cos(a) * p[4] * (1 + 0.03 * sin(v * 26 + 1));
      return [s * (p[0] + x), p[1] + (d * -tz) / -l, p[2] + (d * ty) / -l];
    };
  grid(out, S, 18, 26, { c: robe(3 + s), flip: s < 0 });
  solid(out, S, even(12), even(12));
  // the shoulder closes it
  const cap = (u, v) => { const p = S(u, 0); return [p[0] + (s * 6.1 - p[0]) * v, p[1] + (SH + 0.05 - p[1]) * v ** 0.9, p[2] + (-10.3 - p[2]) * v]; }; // prettier-ignore
  grid(out, cap, 18, 4, { c: robe(3 + s), flip: s < 0 });
  solid(out, cap, even(12), [0, 0.4, 1]);
}
/** a leg under the robe, and the knee: one tall block with round edges, as it was cut */
const KNEE = { x: 6.05, z: -4.35, y0: F + B + 1.2, y1: LAP + 0.75 },
  lw = line([[KNEE.y0, 3.35], [KNEE.y0 + 4, 3.0], [KNEE.y1 - 3, 3.15], [KNEE.y1 - 0.4, 3.08], [KNEE.y1, 2.6]]), // prettier-ignore
  ld = line([[KNEE.y0, 4.6], [KNEE.y0 + 4, 4.25], [KNEE.y1 - 3, 4.55], [KNEE.y1 - 0.4, 4.4], [KNEE.y1, 3.9]]), // prettier-ignore
  /** a point on it: a from the front, + to the outside */
  legAt = (s, a, y, off = 0) => { const [x, z] = se(a, lw(y) + off, ld(y) + off, 3.4); return [s * (KNEE.x + x), y, KNEE.z + z]; }; // prettier-ignore
function leg(out, s) {
  const { x: X, y0, y1, z: zc } = KNEE,
    H = y1 - y0;
  grid(out, (u, v) => { const a = (u - 0.5) * 2 * PI, y = y0 + v * H, [x, z] = se(a, lw(y), ld(y), 3.4), pl = 0.09 * sin(x * 4.2 + sin(y * 0.4)) * step(y0 + 7, y0, y) * max(0, cos(a)); return [s * X + x, y, zc + z + pl]; }, 30, 26, { c: robe(5 + s) }); // prettier-ignore
  solid(out, (u, v) => legAt(1, (u - 0.5) * 2 * PI, y0 - 0.3 + v * (H + 0.3), 0.04).map((q, k) => (k ? q : q + (s - 1) * X)), even(24), [0, 0.3, 0.55, 0.78, 0.972]); // prettier-ignore
  // the thigh: from the knee back to the belly, round at both sides
  const thigh = (u, v) => { const x = (u - 0.5) * 6.1, e = max(0, abs(x) - 2.35) / 0.7, k = max(0, 1 - v / 0.08); return [s * X + x, y1 + 0.12 * sin(u * PI) - 0.02 + v * 0.7 * (1 - e) - 0.26 * e ** 1.5 - 0.2 * k * k, zc + 4.05 - v * 8.95]; }; // prettier-ignore
  grid(out, thigh, 10, 6, { c: (u, v, p) => (hash(floor(p[0] * 1.5), floor(p[2] * 1.5), 2) < 0.7 ? C.moss : C.moss2) }); // prettier-ignore
  solid(out, thigh, [0, 0.12, 0.5, 0.88, 1], [0, 0.08, 0.5, 1]);
  // hem of the robe over the foot
  const hem = (u, v) => { const a = (u - 0.5) * PI * 1.3, [x, z] = se(a, 3.45 + 0.25 * (1 - v), 4.75 + 0.35 * (1 - v), 3); return [s * X + x + 0.06 * sin(a * 14), y0 - 0.25 + v * 0.9, zc + z + 0.1 * sin(a * 14)]; }; // prettier-ignore
  grid(out, hem, 34, 3, { c: (u, v) => (v < 0.34 ? C.robe2 : C.robe[1]) });
  out.skin(...(() => { const v = [], ix = [], n = 12; for (let i = 0; i <= n; i++) { const a = hem(i / n, 0), b = hem(i / n, 0.8), c = legAt(1, (i / n - 0.5) * PI * 1.3, y0 + 1.0); v.push(a, b, [c[0] + (s - 1) * X, c[1], c[2]]); if (i) for (const k of [0, 1]) { const p = i * 3 + k; ix.push(p - 3, p, p + 1, p - 3, p + 1, p - 2); } } return [v, ix, { s: 'rock' }]; })()); // prettier-ignore
}
/** a hand lying on the knee, the fingers hanging over it. Its middle at X */
function hand(out, s) {
  const X = 6.1,
    top = LAP + 1.05,
    back = (u, v) => {
      const a = (u - 0.5) * 2 * PI,
        w = 1.62 + 0.38 * v,
        [x, y] = se(a, w, 0.72 - 0.1 * v, 2.6);
      return [s * X + x, top + 0.1 + y - 0.18 * v * v, -3.1 + v * 3.35];
    },
    col = (u, v, p) => (noise(p[0] * 0.9, p[1] * 0.5 + p[2], 13) > 0.7 ? tone(C.hand, -0.14) : C.hand);
  grid(out, back, 18, 8, { c: col, flip: 1 });
  solid(out, back, even(12), [0, 0.35, 0.7, 1]);
  // the fingers, close together
  // over the knuckles and down in front of them
  const F0 = [[0.03, 0.3], [0.7, 0.3], [1.02, -0.2], [1.2, -0.95], [1.12, -3.8], [0.03, -3.8]].map(([z, y]) => [top + y, z]),
    V0 = [-1.97, 1.97].flatMap((x) => F0.map(([y, z]) => [s * X - s * 0.05 + x, y, z]));
  out.skin(V0, [0, 1, 2, 3, 4].flatMap((i) => [i, i + 1, i + 7, i, i + 7, i + 6]).concat([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5, 6, 7, 8, 6, 8, 9, 6, 9, 10, 6, 10, 11]), { s: 'rock' }); // prettier-ignore
  // four fingers, each a little different in length, and the thumb on the inside
  const L = [4.2, 4.75, 4.5, 3.7];
  for (let i = 0; i < 4; i++) {
    const x = s * (X + 1.42 - i * 0.98) - (s < 0 ? 0 : 0),
      l = L[s * 1 > 0 ? 3 - i : 3 - i],
      r = 0.5 - (i === 0 ? 0.06 : 0),
      way = line([[0, 0], [0.16, 0.06], [0.34, 1.0], [1, l]]),
      out1 = line([[0, -0.35], [0.16, 0.5], [0.34, 0.92], [1, 0.74]]);
    grid(out, (u, v) => {
      const a = (u - 0.5) * 2 * PI,
        t = min(1, v * 1.0),
        end = v > 0.88 ? sqrt(max(0, 1 - ((v - 0.88) / 0.12) ** 2)) : 1,
        k = r * (1 - 0.18 * v + 0.07 * exp(-(((v - 0.55) / 0.06) ** 2)) + 0.05 * exp(-(((v - 0.78) / 0.05) ** 2))) * max(0.03, end),
        e = 0.01,
        dy = -(way(min(1, t + e)) - way(max(0, t - e))),
        dz = out1(min(1, t + e)) - out1(max(0, t - e)),
        n = sqrt(dy * dy + dz * dz) || 1;
      return [x + sin(a) * k, top + 0.2 - way(t) + (cos(a) * k * dz) / n, out1(t) - 0.1 + (cos(a) * k * -dy) / n];
    }, 10, 18, { c: (u, v, p) => (v > 0.84 && abs(u - 0.5) < 0.16 ? C.skin2 : col(u, v, p)), flip: 1 }); // prettier-ignore
  }
  const tx = s * (X - 1.85);
  out.hardBox([tx - s * 0.36, top - 0.3, -0.8], [0.96, 1.0, 2.9], { s: 'rock', pitch: 0.26 });
  grid(out, (u, v) => {
    const a = (u - 0.5) * 2 * PI, k = 0.56 * (1 - 0.2 * v) * max(0.03, v > 0.85 ? sqrt(max(0, 1 - ((v - 0.85) / 0.15) ** 2)) : 1); // prettier-ignore
    return [tx - s * (0.55 * sin(v * 1.6)) + sin(a) * k, top - 0.05 - v * v * 0.8 + cos(a) * k, -2.3 + v * 3.0];
  }, 10, 10, { c: col, flip: 1 }); // prettier-ignore
}
function foot(out, s) {
  const X = 6.05,
    y0 = F + B,
    len = line([[0, 2.75], [0.5, 1.95], [0.85, 1.1], [1, 0.85]]);
  // the instep, falling towards the toes
  const instep = (u, v) => { const a = (u - 0.5) * PI, [x, y] = [sin(a) * (2.1 + 0.4 * v), max(0, cos(a)) ** 0.6 * len(v)]; return [s * X + x, y0 + y, -0.6 + v * 3.7]; }; // prettier-ignore
  grid(out, instep, 14, 8, { c: (u, v, p) => (noise(p[0], p[2], 14) > 0.72 ? C.robe2 : C.hand), flip: 1 });
  solid(out, instep, [0, 0.06, 0.2, 0.35, 0.5, 0.65, 0.8, 0.94, 1], even(5));
  out.hardBox([s * X + 0.02, y0 + 0.45, 3.2], [4.7, 0.94, 0.6], { s: 'rock' });
  for (let i = 0; i < 5; i++) {
    const r = [0.66, 0.52, 0.49, 0.46, 0.42][i],
      x = s * (X - 1.86 + [0, 1.13, 2.08, 2.97, 3.78][i]),
      z = 3.0 - [0, 0.02, 0.1, 0.26, 0.5][i];
    grid(out, (u, v) => { const a = (u - 0.5) * 2 * PI, t = v * PI * 0.5, k = v < 0.45 ? 1 : cos(((v - 0.45) / 0.55) * PI * 0.5) ** 0.7; return [x + sin(a) * r * max(0.04, k), y0 + r * 0.86 + cos(a) * r * 0.92 * max(0.04, k), z + sin(t) * 1.0]; }, 9, 8, { c: C.hand, flip: 1 }); // prettier-ignore
    out.hardBox([x, y0 + r * 0.86, z + 0.35], [r * 2.2, r * 1.76, 1.1], { s: 'rock' });
    // the nail
    out.poly([[-0.5, 0.42, 0.72], [0.5, 0.42, 0.72], [0.42, 0.78, 0.5], [-0.42, 0.78, 0.5]].map(([a, b, c]) => [x + a * r, y0 + r * 0.86 + b * r * 1.12, z + 0.33 + c * 0.85]), { m: 'mark', c: C.skin2, s: null }); // prettier-ignore
  }
}
/** the lotus it rests its feet on: two rows of petals. The lower ones have opened: a step up, and the first of the climb */
function lotus(out, s) {
  const X = 6.05, W = 4.1, D = 5.1, Z = -0.55, n = 26; // prettier-ignore
  const at = (a, y, r) => { const [x, z] = se(a, W + r, D + r, 2.6); return [s * X + x, F + y, Z + z]; }; // prettier-ignore
  grid(out, (u, v) => at((u - 0.5) * PI * 1.36, v * (B + 0.02), -0.25 + 0.12 * sin(v * PI)), 20, 5, { c: robe(9), hard: 0 });
  // solid where its petals end: the lower row stands out so far that one can stand on it, but not at the sides, where the rock is near
  const low = (a) => 0.2 + 0.76 * step(1.5, 1.0, abs(a)),
    n1 = 16, P = [], I = []; // prettier-ignore
  for (let i = 0; i <= n1; i++) {
    const t = (i / n1 - 0.5) * PI * 1.4;
    P.push(at(t, 0, low(t) - 0.04), at(t, 1.72, low(t) - 0.04), at(t, 1.72, 0.14), at(t, B + 0.02, 0.14), at(t, B + 0.02, -3.4));
    if (i) for (let k = 0; k < 4; k++) { const p = i * 5 + k; I.push(p - 5, p, p + 1, p - 5, p + 1, p - 4); } // prettier-ignore
  }
  out.skin(P, I, { s: 'rock' });
  // moss lies where the lower petals meet the upper ones
  grid(out, (u, v) => { const t = (u - 0.5) * PI * 1.36; return at(t, 1.7, 0.1 + (low(t) - 0.13) * v); }, 26, 1, { c: (u) => (hash(floor(u * 26), 4) < 0.6 ? C.moss : C.moss2) }); // prettier-ignore
  // its upper side
  grid(out, (u, v) => { const p = at((u - 0.5) * PI * 1.36, B, 0.12); return [s * X + (p[0] - s * X) * v, F + B + 0.02, Z + (p[2] - Z) * v]; }, 20, 2, { c: C.moss, flip: 1 }); // prettier-ignore
  for (const [y0, h, r, c, off] of [[0.0, 1.75, 0.16, 0, 0], [1.35, 1.8, 0.3, 1, 0.5]])
    for (let i = 0; i < n; i++) {
      const a = ((i + off) / n - 0.5) * PI * 1.36 * (n / (n - 0.2)),
        e = ((PI * 1.36) / n) * 0.5,
        col = hash(i, c, s + 3) < 0.25 ? C.moss : hash(i, c, 5) < 0.4 ? C.robe2 : C.robe[c],
        p = (da, k, q) => at(a + da * e, y0 + h * k, (c ? r * q : 0.03 * q + low(a + da * e) - 0.1) - 0.05);
      if (abs(a) > PI * 0.69) continue;
      out.poly([p(-0.92, 0, 0.6), p(0.92, 0, 0.6), p(1, 0.5, 1), p(0, 0.62, 1.55), p(-1, 0.5, 1)], { m: 'wall', c: col, s: null }); // prettier-ignore
      out.poly([p(-1, 0.5, 1), p(0, 0.62, 1.55), p(1, 0.5, 1), p(0.55, 0.86, 0.9), p(0, 1, 0.6), p(-0.55, 0.86, 0.9)], { m: 'wall', c: tone(col, 0.12), s: null }); // prettier-ignore
    }
}
// ---------- the way of the climb. Every line lies on a surface of the statue or of the rock round it; ledge() makes it stand out
const HEM = 19.02, // the robe between the knees: how high its lap is
  /** the robe between the legs, in upright folds, and the lap over it */
  sheet = (x, y) => -3.3 - 0.15 * ((y - F) / (HEM - F)) + 0.2 * sin(x * 3.1) - 0.5 * (1 - (x / 3.5) ** 2),
  lap = (u, v) => { const x = (u - 0.5) * 7; return [x, HEM + 0.12 * min(1, v * 5) + 0.26 * (x / 3.5) ** 2, sheet(x, HEM) * (1 - v) - 6.9 * v]; }, // prettier-ignore
  /** how far forward the upper body reaches at x, y: breast, sleeves */
  front = (x, y) => {
    let z = abs(x) < bw(y) - 0.02 ? chest(x, y) : -99;
    // the arm where its middle is as high as y
    let a = 0, b = 0.62; // prettier-ignore
    for (let i = 0; i < 22; i++) { const m = (a + b) / 2; armLine(m)[1] > y ? (a = m) : (b = m); } // prettier-ignore
    const p = armLine(a),
      k = (abs(x) - p[0]) / p[3];
    if (abs(k) < 0.97) z = max(z, p[2] + p[4] * sqrt(1 - k * k) * 1.02);
    return z;
  },
  rise = (a, b, sag) => (t) => a + (b - a) * t - sag * sin(PI * t),
  onLeg = (s, a0, a1, y0, y1 = y0, sag = 0.12) => [(t) => legAt(s, a0 + (a1 - a0) * t, rise(y0, y1, sag)(t)), [s * KNEE.x, KNEE.z]],
  onSheet = (x0, x1, y) => [(t) => { const x = x0 + (x1 - x0) * t; return [x, y, sheet(x, y) + 0.1]; }, [(x0 + x1) / 2, -30]], // prettier-ignore
  onFront = (x0, x1, y0, y1 = y0, sag = 0) => [(t) => { const x = x0 + (x1 - x0) * t, y = rise(y0, y1, sag)(t); return [x, y, front(x, y)]; }, [(x0 + x1) / 2, -30]], // prettier-ignore
  onHead = (a0, a1, y) => [(t) => { const p = headAt(a0 + (a1 - a0) * t, max(y, HEAD.chin + 1)); return [p[0], y, p[2]]; }, [0, HEAD.z]], // prettier-ignore
  onRock = (x0, x1, y) => [(t) => [x0 + (x1 - x0) * t, y, -4.05], [(x0 + x1) / 2, -30]];
/** [line, what it is]. R: the leg on the right as one stands before it, L: the one on the left */
const WAY = [
  // the right leg: round to the inside of the knee, over the robe between the legs, and into the lap
  [onLeg(1, 0.13, 1.15, 8.75), { seed: 1 }],
  [onLeg(1, 0.06, -1.0, 10.8), { seed: 2, d: 1.05 }],
  [onLeg(1, -1.1, -1.5, 12.6, 12.6, 0), { seed: 3, d: 1.0 }],
  [onSheet(1.7, -0.7, 14.7), { seed: 4, d: 1.15 }],
  [onLeg(1, -1.5, -0.95, 16.9, 16.9, 0), { seed: 5, d: 1.0 }],
  // the left leg: outside, inside; from there a leap to the robe in the middle
  [onLeg(-1, -0.13, -0.95, 8.75), { seed: 6 }],
  [onLeg(-1, -0.02, 1.12, 10.8), { seed: 7 }],
  [onLeg(-1, -0.1, -1.36, 12.85), { seed: 8 }],
  // or on by the outside, over the layers of the rock beside it
  [onRock(-9.2, -11.6, 12.8), { seed: 9, kind: 'rock', d: 1.0 }],
  [onLeg(-1, 0.95, 1.3, 14.9, 14.9, 0), { seed: 10 }],
  [onRock(-9.2, -11.6, 17.0), { seed: 11, kind: 'rock', d: 0.95 }],
  // both sleeves, from the elbow to the shoulder
  ...[-1, 1].flatMap((s) => [
    [onFront(s * 8.05, s * 9.95, 24.45), { seed: 12 + s }],
    [onFront(s * 7.75, s * 6.0, 26.5), { seed: 14 + s }],
    [onFront(s * 7.95, s * 9.0, 28.5), { seed: 16 + s, wall: 0.8 }],
  ]),
  // the great fold, from the lap across the belly up to its left shoulder
  [onFront(-5.7, 0.9, 20.2, 23.5, 0.35), { seed: 20, d: 1.0, h: 0.5 }],
  [onFront(2.3, 5.9, 24.7, 25.9, 0.1), { seed: 21, d: 0.95 }],
  [onFront(4.0, 2.8, 27.6), { seed: 22 }],
  // the hem of the collar, below both shoulders
  [onFront(4.7, 7.1, 29.7), { seed: 23, wall: 0.2 }],
  [onFront(-7.1, -5.4, 29.7), { seed: 24, wall: 0.2 }],
  // behind the ears and round the back of the head, where the old channels take the rain
  ...[-1, 1].flatMap((s) => [
    [onHead(s * 1.72, s * 2.42, 33.4), { seed: 24 + s, kind: 'skin', d: 0.8 }],
    [onHead(s * 2.42, s * 1.85, 37.3), { seed: 26 + s, kind: 'hair', wall: 0.7, d: 0.76, h: 0.3, grow: 0 }],
  ]),
  [onHead(2.5, 2 * PI - 2.5, 35.35), { seed: 28, kind: 'skin', d: 0.85 }],
  [onHead(2.5, 2 * PI - 2.5, 38.85), { seed: 29, kind: 'hair', wall: 0.2, d: 0.76, h: 0.3, grow: 0 }],
];
/** where a ledge runs behind the head there are no knots */
function onBack(a, y) {
  const b = abs(a);
  return (b > 2.42 && (abs(y - 38.7) < 0.42 || y < 35.6)) || (b > 1.8 && b < 2.46 && abs(y - 37.15) < 0.42);
}
/** the rock behind its shoulders, and beside it down to the lap: it was never cut away. A level shelf at the sides, a saddle behind the neck, steep between them */
const behind = (x, z) => {
  const X = abs(x);
  return max(19.12 + 0.1 * (-4.2 - z), X < 6 ? 31.45 - 0.2 * X : 30.25 - 1.9 * (X - 6) - 1.1 * (z + 15.1));
};
function rock(out) {
  const c = (u, v, p, n) => {
    if (n[1] > 0.8) return noise(p[0] * 0.8 + 9, p[2] * 0.7, 3) > 0.42 ? C.moss : C.moss2;
    const l = LAYERS.findIndex((q) => p[1] < q[1]);
    return noise(p[0] * 0.7 + 9, p[2] * 0.6, 3) > 0.6 ? C.moss : mix(C.rock[(l + 7) % 4], C.deep, 0.36);
  };
  const back = (u, v) => { const x = (u - 0.5) * 24.4, z = -15.1 + v * 3.7; return [x, behind(x, z), z]; }, // prettier-ignore
    // and on to the neck: no gap between them
    nape = (u, v) => { const x = (u - 0.5) * 11, z = -11.4 + v * 1.7; return [x, behind(x, z), z]; }; // prettier-ignore
  grid(out, back, 30, 5, { c, flip: 1 });
  solid(out, back, even(22), even(3));
  grid(out, nape, 14, 2, { c, flip: 1 });
  solid(out, nape, even(10), [0, 1]);
  for (const s of [-1, 1]) {
    const side = (u, v) => { const x = s * 10.2 + (u - 0.5) * 4.2, z = -11.4 + v * 7.2; return [x, behind(x, z), z]; }; // prettier-ignore
    grid(out, side, 5, 8, { c, flip: 1 });
    solid(out, side, even(5), even(4));
    const f = crag(out, s < 0 ? [[-12.6, -5.0], [-11.1, -4.22], [-8.4, -4.1]] : [[8.4, -4.1], [12.6, -4.3]], { y0: F - 0.2, y1: 19.12, seed: 40 + s, amp: 0.5, w: 1.1, ends: 0.6, moss: 1 }); // prettier-ignore
    for (const [u, y, r] of [[1.0, 4.2, 0.7], [2.2, 8.2, 0.9], [2.9, 3.0, 0.6], [1.6, 15.0, 0.6]]) { const [x, h, z, nx, nz] = f.at(u, y, 0.4); fern(out, x, h, z, r, { nx, nz, seed: u + s, n: 6 }); } // prettier-ignore
    for (const [x, z, r] of [[11.0, -5.2, 0.5], [10.9, -9.8, 0.7]]) fern(out, s * x, behind(x, z), z, r, { seed: x + s });
    tuft(out, s * 11.2, behind(11.2, -7.4), -7.4, 0.55, { n: 2, m: 'thin', dabs: 2, seed: s + 5 });
  }
  // a tooth of rock on the edge behind the head. From the top one leaps over to it, and down to the way behind
  crag(out, [[-3.3, -14.9], [-3.1, -13.95], [0.2, -13.8], [3.2, -14.0], [3.3, -14.9]], { y0: 30.6, y1: TOOTH, seed: 44, amp: 0.45, w: 1.2, ends: 0, moss: 0.8 }); // prettier-ignore
  crag(out, [[3.3, -14.97], [-3.3, -14.97]], { y0: Y.t - 0.3, y1: TOOTH, seed: 45, amp: 0.02, w: 1.3, ends: 0, dip: 2 });
  out.poly([[-3.45, TOOTH - 0.01, -13.75], [3.45, TOOTH - 0.01, -13.75], [3.4, TOOTH - 0.01, -14.99], [-3.4, TOOTH - 0.01, -14.99]], { m: 'wall', c: C.moss, s: 'rock' }); // prettier-ignore
  for (const [x, r] of [[-2.9, 0.55], [2.8, 0.6]]) tuft(out, x, TOOTH, -14.5, r, { n: 2, m: 'thin', dabs: 1, seed: x });
  for (const [x, z] of [[-5.4, -14.4], [5.0, -14.2], [-6.6, -14.8], [6.8, -14.6]]) fern(out, x, behind(x, z), z, 0.7, { seed: x });
}
const TOOTH = 37.75;
export function buddha(out) {
  torso(out);
  head(out);
  const y0 = F - 0.1,
    robes = (u, v) => { const x = (u - 0.5) * 7, y = y0 + v * (HEM - y0); return [x, y, sheet(x, y)]; }; // prettier-ignore
  grid(out, robes, 26, 20, { c: robe(7) });
  solid(out, (u, v) => { const p = robes(u, v); return [p[0], p[1], p[2] + 0.1 - 0.2 * sin(p[0] * 3.1)]; }, even(6), [0, 1]); // prettier-ignore
  grid(out, lap, 14, 6, { c: (u, v, p) => (v < 0.1 ? C.robe2 : hash(floor(p[0] * 1.5), floor(p[2] * 1.5), 6) < 0.7 ? C.moss : C.moss2) }); // prettier-ignore
  solid(out, lap, even(4), [0, 0.2, 1]);
  for (const s of [-1, 1]) arm(out, s), leg(out, s), hand(out, s), foot(out, s), lotus(out, s);
  // under the legs, behind the petals: rock
  for (const s of [-1, 1]) out.hardBox([s * KNEE.x, F + B / 2, -3.5], [7.5, B + 0.04, 11], { s: 'rock' });
  for (const [[S, from], o] of WAY) {
    ledge(out, S, from, o);
    if (o.kind !== 'hair') continue;
    // its edge is a row of knots like all the others
    const A = S(0), L = S(1), M = S(0.5), n = floor((sqrt((A[0] - M[0]) ** 2 + (A[2] - M[2]) ** 2) + sqrt((L[0] - M[0]) ** 2 + (L[2] - M[2]) ** 2) + 0.8) / 0.38); // prettier-ignore
    for (let i = 0; i <= n; i++) {
      const p = S(i / n), x = p[0] - from[0], z = p[2] - from[1], l = sqrt(x * x + z * z); // prettier-ignore
      for (const [k, y] of [[0.76, -0.17], [0.52, -0.42]]) knot(out, [p[0] + (x / l) * k, p[1] + y, p[2] + (z / l) * k], [x / l, y > -0.2 ? 0.25 : -0.5, z / l], (i + (k > 0.6)) % 3 ? C.hair2 : tone(C.hair2, 0.1)); // prettier-ignore
    }
  }
  rock(out);
  // ---- what grows on it. In front of the shoulders, on the lap, in the bends of the arms
  for (const [x, y, z, r, n] of [
    [-7.4, SH - 0.5, -11.2, 0.6, 2], [7.5, SH - 0.5, -11.4, 0.6, 2], [3.2, SH + 0.55, -10.6, 0.5, 1],
    [-8.9, LAP + 2.2, -7.2, 0.7, 2], [8.9, LAP + 2.0, -7.2, 0.7, 2], [-2.4, HEM + 0.3, -6.0, 0.6, 2], [2.9, HEM + 0.4, -6.1, 0.5, 2],
    [-8.9, LAP + 0.6, -2.4, 0.5, 1], [8.8, LAP + 0.6, -2.6, 0.55, 1], [-3.1, F + 4.4, -2.8, 0.6, 2], [3.2, F + 4.0, -2.8, 0.5, 2],
  ]) tuft(out, x, y, z, r, { n, m: 'thin', dabs: 2 }); // prettier-ignore
  for (const [x, y, z, r] of [[-2.9, LAP + 1.0, -3.6, 0.6], [-5.6, SH + 0.3, -8.6, 0.7], [6.0, SH - 0.1, -8.4, 0.6], [-1.2, F + 9, -3.6, 0.7], [-2.0, F + 5, -3.4, 0.8], [-9.6, LAP + 0.5, -4.6, 0.6]]) fern(out, x, y, z, r, { nx: 0, nz: 1, seed: x }); // prettier-ignore
  vines(out, -2.7, LAP + 0.7, -2.0, 0.4, 1, 1.2, 3.4, 5, 3);
  vines(out, -1.2, HEM + 0.02, -3.75, 0, 1, 1.8, 2.2, 5, 5);
}
export { HEAD, SH, LAP };
