// The great Buddha. It sits as Maitreya sits: upright, both feet on the ground, both hands on the knees. The measures are those of the real one at .563:
// head 14.7 m high and 10 wide, ears 7, nose 5.6, eyes and mouth 3.3, shoulders 24, fingers 8.3, feet 9 wide and 11 long, 18 rows of knots in the hair.
// The robe is the rock it was cut from, layers and all; the face, the neck and the open chest wear a pale old plaster.
// It is only to be looked at. Nothing is hidden here and nobody gets up: the pedestal is smooth and too high, and whatever is level above it sheds.
import { crag, grid, noise, hash, fern, tuft, vines, LAYERS, tone, mix } from './rock.js';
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
      if (y < hairline(a) + 0.06 || abs(a) > 2.55) continue;
      knot(out, headAt(a, y), [sin(a) * min(1, w / 2), step(HEAD.brow + 0.8, HEAD.top, y) * 1.6, cos(a) * min(1, w / 2)], (r + i) % 3 ? C.hair2 : tone(C.hair2, 0.1)); // prettier-ignore
    }
  }
  knot(out, [0, HEAD.top - 0.05, HEAD.z], [0, 1, 0.01], C.hair2);
}
/** one knot of hair: a small shell that ends in a point. p on the head, n outwards */
function knot(out, p, n, c, r = 0.2) {
  const l = sqrt(n[0] ** 2 + n[1] ** 2 + n[2] ** 2) || 1,
    N = n.map((v) => v / l),
    a = abs(N[1]) < 0.9 ? [N[2], 0, -N[0]] : [1, 0, 0],
    k = sqrt(a[0] ** 2 + a[1] ** 2 + a[2] ** 2),
    A = a.map((v) => v / k),
    D = [N[1] * A[2] - N[2] * A[1], N[2] * A[0] - N[0] * A[2], N[0] * A[1] - N[1] * A[0]],
    ring = (q, h) => Array.from({ length: 5 }, (_, i) => { const t = (i / 5) * 2 * PI; return p.map((v, e) => v + (A[e] * cos(t) + D[e] * sin(t)) * q + N[e] * h); }), // prettier-ignore
    R = ring(r, 0.0),
    Q = ring(r * 0.62, 0.15),
    top = p.map((v, e) => v + N[e] * 0.24);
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
  // the throat goes back into the breast, and under the chin there is skin too: one looks up at both from its feet
  grid(out, (u, v) => { const a = (u - 0.5) * 2 * PI, [x, z] = se(a, 2.3 + 0.3 * v, 2.45 + 0.4 * v, 2.4); return [x, SH - 2.5 + v * 0 + (1 - v) * 2.62, HEAD.z - 0.5 + (TZ + 0.7 - HEAD.z + 0.5) * v + z]; }, 28, 4, { c: (u, v) => (v < 0.25 ? C.skinS : C.skin2), flip: 1 }); // prettier-ignore
  grid(out, (u, v) => { const p = headAt((u - 0.5) * 2 * PI, HEAD.chin - 0.25); return [p[0] * (1 - v), p[1] + 0.1 * v, HEAD.z - 0.5 + (p[2] - HEAD.z + 0.5) * (1 - v)]; }, 28, 2, { c: C.skin2, flip: 1 }); // prettier-ignore
}
/** an arm: from the shoulder down beside the body, over the thigh to the knee. s: -1 its right one, on our left */
function arm(out, s) {
  const P = [[7.0, SH - 1.0, -10.3, 1.7, 2.4], [7.7, SH - 4.2, -10.0, 1.9, 2.5], [8.3, SH - 8, -9.3, 2.0, 2.5], [8.35, LAP + 2.6, -8.0, 2.05, 2.35], [7.7, LAP + 1.55, -5.6, 1.95, 1.75], [6.8, LAP + 1.2, -3.4, 1.75, 1.2], [6.4, LAP + 1.1, -2.2, 1.5, 0.85]], // prettier-ignore
    at = (t) => { const i = min(P.length - 2, floor(t * (P.length - 1))), f = t * (P.length - 1) - i, g = f * f * (3 - 2 * f) * 0.4 + f * 0.6; return P[i].map((v, k) => v + (P[i + 1][k] - v) * g); }, // prettier-ignore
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
}
/** a leg under the robe, and the knee: one tall block with round edges, as it was cut */
function leg(out, s) {
  const X = 6.05,
    y0 = F + B + 1.2,
    y1 = LAP + 0.75,
    H = y1 - y0,
    w = line([[y0, 3.35], [y0 + 4, 3.0], [y1 - 3, 3.15], [y1 - 0.9, 3.05], [y1, 2.2]]),
    d = line([[y0, 4.6], [y0 + 4, 4.25], [y1 - 3, 4.55], [y1 - 0.9, 4.3], [y1, 3.2]]),
    zc = -4.35;
  grid(out, (u, v) => { const a = (u - 0.5) * 2 * PI, y = y0 + v * H, [x, z] = se(a, w(y), d(y), 3.4), pl = 0.09 * sin(x * 4.2 + sin(y * 0.4)) * step(y0 + 7, y0, y) * max(0, cos(a)); return [s * X + x, y, zc + z + pl]; }, 30, 26, { c: robe(5 + s) }); // prettier-ignore
  // the lap: from the knee back to the belly
  grid(out, (u, v) => [s * X + (u - 0.5) * 5.6, y1 + 0.12 * sin(u * PI) - 0.02 + v * 0.7, zc + 3.1 - v * 8], 6, 6, { c: (u, v, p) => (hash(floor(p[0] * 1.5), floor(p[2] * 1.5), 2) < 0.7 ? C.moss : C.moss2) }); // prettier-ignore
  // hem of the robe over the foot
  grid(out, (u, v) => { const a = (u - 0.5) * PI * 1.3, [x, z] = se(a, 3.45 + 0.25 * (1 - v), 4.75 + 0.35 * (1 - v), 3); return [s * X + x + 0.06 * sin(a * 14), y0 - 0.25 + v * 0.9, zc + z + 0.1 * sin(a * 14)]; }, 34, 3, { c: (u, v) => (v < 0.34 ? C.robe2 : C.robe[1]) }); // prettier-ignore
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
  grid(out, (u, v) => { const a = (u - 0.5) * PI, [x, y] = [sin(a) * (2.1 + 0.4 * v), max(0, cos(a)) ** 0.6 * len(v)]; return [s * X + x, y0 + y, -0.6 + v * 3.7]; }, 14, 8, { c: (u, v, p) => (noise(p[0], p[2], 14) > 0.72 ? C.robe2 : C.hand), flip: 1 }); // prettier-ignore
  for (let i = 0; i < 5; i++) {
    const r = [0.66, 0.52, 0.49, 0.46, 0.42][i],
      x = s * (X - 1.86 + [0, 1.13, 2.08, 2.97, 3.78][i]),
      z = 3.0 - [0, 0.02, 0.1, 0.26, 0.5][i];
    grid(out, (u, v) => { const a = (u - 0.5) * 2 * PI, t = v * PI * 0.5, k = v < 0.45 ? 1 : cos(((v - 0.45) / 0.55) * PI * 0.5) ** 0.7; return [x + sin(a) * r * max(0.04, k), y0 + r * 0.86 + cos(a) * r * 0.92 * max(0.04, k), z + sin(t) * 1.0]; }, 9, 8, { c: C.hand, flip: 1 }); // prettier-ignore
    // the nail
    out.poly([[-0.5, 0.42, 0.72], [0.5, 0.42, 0.72], [0.42, 0.78, 0.5], [-0.42, 0.78, 0.5]].map(([a, b, c]) => [x + a * r, y0 + r * 0.86 + b * r * 1.12, z + 0.33 + c * 0.85]), { m: 'mark', c: C.skin2, s: null }); // prettier-ignore
  }
}
/** the lotus it rests its feet on: two rows of petals, smooth, too high for hands */
function lotus(out, s) {
  const X = 6.05, W = 4.1, D = 5.1, Z = -0.55, n = 26; // prettier-ignore
  const at = (a, y, r) => { const [x, z] = se(a, W + r, D + r, 2.6); return [s * X + x, F + y, Z + z]; }; // prettier-ignore
  grid(out, (u, v) => at((u - 0.5) * PI * 1.36, v * (B + 0.02), -0.25 + 0.12 * sin(v * PI)), 20, 5, { c: robe(9), hard: 0 });
  // solid where its petals end, and over them a steep slope: no ledge for feet
  for (const [a, b, r0, r1] of [[0, B + 0.02, 0.32, 0.32], [B + 0.02, B + 2.2, 0.32, -1.2]]) {
    const n1 = 12, P = [], I = []; // prettier-ignore
    for (let i = 0; i <= n1; i++) { const t = (i / n1 - 0.5) * PI * 1.4; P.push(at(t, a, r0), at(t, b, r1)); if (i) { const k = i * 2; I.push(k - 2, k, k + 1, k - 2, k + 1, k - 1); } } // prettier-ignore
    out.skin(P, I, { s: 'rock' });
  }
  // its upper side
  grid(out, (u, v) => { const p = at((u - 0.5) * PI * 1.36, B, -0.25); return [s * X + (p[0] - s * X) * v, F + B + 0.02, Z + (p[2] - Z) * v]; }, 20, 2, { c: C.moss, flip: 1 }); // prettier-ignore
  for (const [y0, h, r, c, off] of [[0.0, 1.75, 0.16, 0, 0], [1.35, 1.8, 0.3, 1, 0.5]])
    for (let i = 0; i < n; i++) {
      const a = ((i + off) / n - 0.5) * PI * 1.36 * (n / (n - 0.2)),
        e = ((PI * 1.36) / n) * 0.5,
        col = hash(i, c, s + 3) < 0.25 ? C.moss : hash(i, c, 5) < 0.4 ? C.robe2 : C.robe[c],
        p = (da, k, q) => at(a + da * e, y0 + h * k, r * q - 0.05);
      if (abs(a) > PI * 0.69) continue;
      out.poly([p(-0.92, 0, 0.6), p(0.92, 0, 0.6), p(1, 0.5, 1), p(0, 0.62, 1.55), p(-1, 0.5, 1)], { m: 'wall', c: col, s: null }); // prettier-ignore
      out.poly([p(-1, 0.5, 1), p(0, 0.62, 1.55), p(1, 0.5, 1), p(0.55, 0.86, 0.9), p(0, 1, 0.6), p(-0.55, 0.86, 0.9)], { m: 'wall', c: tone(col, 0.12), s: null }); // prettier-ignore
    }
}
export function buddha(out) {
  torso(out);
  head(out);
  // the robe between the legs, in upright folds
  grid(out, (u, v) => { const x = (u - 0.5) * 7; return [x, F + 1.2 + v * (LAP + 0.6 - F - 1.2), -3.3 - 1.9 * v + 0.22 * sin(x * 3.1) * (1 - v * 0.6) - 0.5 * (1 - (2 * u - 1) ** 2)]; }, 26, 20, { c: robe(7) }); // prettier-ignore
  for (const s of [-1, 1]) arm(out, s), leg(out, s), hand(out, s), foot(out, s), lotus(out, s);
  // ---- what grows on it. In front of the shoulders, on the lap, in the bends of the arms
  for (const [x, y, z, r, n] of [
    [-6.6, SH - 0.2, -9.2, 0.75, 2], [-4.4, SH + 0.45, -9.4, 0.6, 2], [5.6, SH + 0.2, -9.2, 0.7, 2], [7.3, SH - 0.9, -9.4, 0.6, 2], [3.5, SH + 0.5, -9.0, 0.5, 1],
    [-8.9, LAP + 2.2, -7.2, 0.8, 2], [8.9, LAP + 2.0, -7.2, 0.8, 2], [-3.6, LAP + 1.0, -4.6, 0.7, 2], [3.5, LAP + 1.0, -4.8, 0.6, 2], [0.6, LAP - 0.2, -5.4, 0.55, 2],
    [-8.9, LAP + 0.6, -2.4, 0.5, 1], [8.8, LAP + 0.6, -2.6, 0.55, 1], [-3.1, F + 4.4, -2.8, 0.6, 2], [3.2, F + 4.0, -2.8, 0.5, 2],
  ]) tuft(out, x, y, z, r, { n, m: 'thin', dabs: 2 }); // prettier-ignore
  for (const [x, y, z, r] of [[-2.9, LAP + 1.0, -3.6, 0.9], [3.1, LAP + 0.9, -4.0, 0.8], [-5.6, SH + 0.3, -8.6, 0.8], [6.5, SH - 0.2, -8.6, 0.8], [0.3, LAP + 4.6, -6.4, 0.6], [-1.2, F + 9, -4.6, 0.7], [1.6, F + 6, -4.2, 0.8], [-9.6, LAP + 0.2, -3.6, 0.7]]) fern(out, x, y, z, r, { nx: 0, nz: 1, seed: x }); // prettier-ignore
  vines(out, -2.7, LAP + 0.9, -2.2, 0.4, 1, 1.4, 4.2, 5, 3);
  vines(out, 2.8, LAP + 0.8, -2.4, -0.4, 1, 1.2, 5.0, 5, 4);
  vines(out, 0, LAP + 0.4, -4.9, 0, 1, 2.6, 2.6, 6, 5);
  // ---- solid, much plainer than it looks, and nowhere level: nobody stands on it
  const q = { s: 'rock' };
  const wedge = (P) => out.skin(P, [0, 1, 2, 0, 2, 3, 4, 5, 1, 4, 1, 0, 1, 5, 6, 1, 6, 2, 4, 0, 3, 4, 3, 7, 5, 4, 7, 5, 7, 6], q);
  for (const s of [-1, 1]) {
    const a = s < 0 ? -9.6 : 2.6,
      b = s < 0 ? -2.6 : 9.6;
    // legs, and over them a slope from the knee to the shoulder
    out.skin([[a, F + B - 0.1, 3.9], [b, F + B - 0.1, 3.9], [b, F + 8, 0.6], [a, F + 8, 0.6], [b, LAP - 1.5, 1.2], [a, LAP - 1.5, 1.2], [b, SH + 2.5, -7.6], [a, SH + 2.5, -7.6], [a, F + B - 0.1, -9], [b, F + B - 0.1, -9], [a, SH + 2.5, -13], [b, SH + 2.5, -13], [a, LAP - 1.5, -9], [b, LAP - 1.5, -9]], [0, 1, 2, 0, 2, 3, 3, 2, 4, 3, 4, 5, 5, 4, 6, 5, 6, 7, 1, 9, 13, 1, 13, 4, 1, 4, 2, 4, 13, 11, 4, 11, 6, 8, 0, 5, 8, 5, 12, 0, 3, 5, 12, 5, 7, 12, 7, 10, 7, 6, 11, 7, 11, 10, 9, 8, 12, 9, 12, 13, 13, 12, 10, 13, 10, 11], q); // prettier-ignore
  }
  // under the legs, behind the petals: rock, nobody gets in there
  for (const s of [-1, 1]) out.hardBox([s * 6.1, F + B / 2 - 0.1, -2.8], [7.0, B, 12.4], q);
  // at its back it is still one with the cliff: a ridge of rock from the terrace to the neck, too steep to stay on. Whoever climbs over the rail slides off to the side
  // drawn in the layers of the cliff, dark and grown over, so that it stays behind the head
  const ridge = (x, z) => 38 - 1.5 * abs(x) - (0.5 * abs(x) * (z + 15.1)) / 5.6 + 0.9 * (noise(x * 0.5 + 3, z * 0.5, 4) - 0.62);
  grid(out, (u, v) => { const x = (u - 0.5) * 23.6 + 0.3 * sin(v * 5 + u * 30), z = -15.1 + v * 5.6; return [x, ridge(x, z), z]; }, 30, 7, { c: (u, v, p) => { const y = p[1] + 0.25 * sin(p[2] * 1.7), l = LAYERS.findIndex((q) => y < q[1]); return noise(p[0] * 0.7 + 9, p[2] * 0.6, 3) > 0.5 ? (l % 2 ? C.moss : C.moss2) : mix(C.rock[(l + 7) % 4], C.deep, 0.42); }, hard: 0, flip: 1 }); // prettier-ignore
  for (const [x, z, r] of [[-1.2, -14.2, 0.8], [1.6, -13.4, 0.9], [-2.9, -13.0, 0.9], [3.4, -14.4, 0.8], [-4.6, -14.0, 0.9], [5.2, -13.2, 0.8]]) tuft(out, x, ridge(x, z), z, r, { n: 2, m: 'thin', dabs: 1, seed: x }); // prettier-ignore
  for (const [x, z] of [[-0.6, -13.0], [2.4, -14.6], [-3.8, -14.8], [4.3, -12.6]]) fern(out, x, ridge(x, z), z, 0.8, { nx: x < 0 ? -1 : 1, nz: 0, seed: x }); // prettier-ignore
  wedge([[-3, F, -2.4], [3, F, -2.4], [3, SH + 2.5, -7.6], [-3, SH + 2.5, -7.6], [-3, F, -12], [3, F, -12], [3, SH + 2.5, -12], [-3, SH + 2.5, -12]]); // prettier-ignore
  // the dark corners behind the shoulders, where nobody can look in: rock, as steep as the rest
  for (const s of [-1, 1]) {
    const q0 = [s * 9.6, 8, -4.2], q1 = [s * 12, 8, -4.2], q2 = [s * 12, 15.2, -10.64], q3 = [s * 9.6, 20.83, -11.87], w = [[s * 9.6, F, -15.1], [s * 9.6, F, -4.2], [s * 9.6, 8, -4.2], [s * 9.6, 18.3, -8.8], [s * 9.6, 23.3, -15.1]]; // prettier-ignore
    out.skin(s > 0 ? [q0, q1, q2, q3] : [q1, q0, q3, q2], [0, 1, 2, 0, 2, 3], q);
    const h = [[0, 38, -15.1], [s * 9.6, 23.6, -15.1], [s * 9.6, 18.8, -9.5], [0, 38, -9.5], [s * 12, 20, -15.1]]; // prettier-ignore
    out.skin([...h, q2, q3], s > 0 ? [0, 2, 1, 0, 3, 2, 1, 6, 5, 1, 5, 4] : [0, 1, 2, 0, 2, 3, 1, 5, 6, 1, 4, 5], q); // the ridge at its back, and how it runs out to the side
    out.skin(w, s > 0 ? [0, 2, 1, 0, 3, 2, 0, 4, 3] : [0, 1, 2, 0, 2, 3, 0, 3, 4], q);
    // between it and the walls of its niche the rock was never cut away: nobody gets behind it
    const f = crag(out, s < 0 ? [[-12.6, -4.4], [-8.6, -4.2]] : [[8.6, -4.2], [12.6, -4.4]], { y0: F - 0.2, y1: 8.4, seed: 40 + s, amp: 0.6, w: 1.1, ends: 0.6, moss: 1 }); // prettier-ignore
    out.poly([[s * 10.6 - 2, 8.3, -4], [s * 10.6 + 2, 8.3, -4], [s * 10.6 + 2, 13, -9], [s * 10.6 - 2, 13, -9]], { m: 'ground', c: C.moss, s: null }); // prettier-ignore
    for (const [u, y, r] of [[1.0, 4.2, 0.7], [2.2, 8.2, 0.9], [2.9, 3.0, 0.6]]) { const [x, h, z, nx, nz] = f.at(u, y, 0.4); fern(out, x, h, z, r, { nx, nz, seed: u + s, n: 6 }); } // prettier-ignore
  }
  // shoulders and head: a steep tent
  out.skin([[-9.6, SH + 2.4, -7.5], [9.6, SH + 2.4, -7.5], [9.6, SH + 2.4, -13.2], [-9.6, SH + 2.4, -13.2], [-1.2, HEAD.top + 4, -9.8], [1.2, HEAD.top + 4, -9.8]], [0, 1, 5, 0, 5, 4, 1, 2, 5, 2, 3, 4, 2, 4, 5, 3, 0, 4], q); // prettier-ignore
}
export { HEAD, SH, LAP };
