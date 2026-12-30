// A shirt worn over trousers must hang outside them. Every top was cut on a bare body and every pair of trousers too, so a wide pair
// stood up to a centimetre out of a narrow shirt before anybody took a step, and running tore the rest out in strips.
//
// Here the two are eased apart once, when a person is dressed: half of what is missing the shirt gives, half the trousers. Both change
// smoothly round the hips and up and down, so nothing gets an edge. No three.js, and nothing to do while the game runs.
const ROUND = 48, // steps round the body
  STEP = 0.01, // and up it, metres
  LOW = 0.6,
  ROWS = 42,
  MIDDLE = -0.005, // the body's own middle, front to back
  /** clear air between trousers and shirt, metres. Coarse cloth bends in flat pieces: less than this and a corner comes through */
  AIR = 0.013,
  MOST = 0.032, // never more than this in all
  /** steps above the hem from which on nobody can see the trousers any more: they are left out there */
  UNDER = 2.5,
  /** and on the way there they draw in by this much more, metres */
  DIVE = 0.012,
  FADE = 6; // steps up and down over which it goes back to how it was cut
const at = (x, z) => (((Math.atan2(z - MIDDLE, x) / (2 * Math.PI) + 1) % 1) * ROUND) % ROUND,
  soft = (v) => ((v = v < 0 ? 0 : v > 1 ? 1 : v), v * v * (3 - 2 * v));
/** radius of a piece in every field, seen from outside. far: the furthest layer counts, else the nearest */
function round(g, p, far, skip) {
  const { P, N, F } = p;
  for (let f = 0; f < F.length; f += 3) {
    const a = F[f] * 3,
      b = F[f + 1] * 3,
      c = F[f + 2] * 3,
      y = Math.min(P[a + 1], P[b + 1], P[c + 1]);
    if (y > LOW + ROWS * STEP || Math.max(P[a + 1], P[b + 1], P[c + 1]) < LOW || Math.abs(P[a]) > 0.27) continue;
    if (skip?.(F[f]) && skip(F[f + 1]) && skip(F[f + 2])) continue;
    // a lining looks inwards
    if ((N[a] + N[b] + N[c]) * (P[a] + P[b] + P[c]) + (N[a + 2] + N[b + 2] + N[c + 2]) * (P[a + 2] + P[b + 2] + P[c + 2] - 3 * MIDDLE) < 0) continue; // prettier-ignore
    const long = Math.max(
        Math.hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]),
        Math.hypot(P[b] - P[c], P[b + 1] - P[c + 1], P[b + 2] - P[c + 2]),
        Math.hypot(P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]),
      ),
      n = Math.min(12, Math.ceil(long / 0.007));
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= n - i; j++) {
        const u = i / n,
          v = j / n,
          w = 1 - u - v,
          x = P[a] * u + P[b] * v + P[c] * w,
          h = Math.floor((P[a + 1] * u + P[b + 1] * v + P[c + 1] * w - LOW) / STEP),
          z = P[a + 2] * u + P[b + 2] * v + P[c + 2] * w;
        if (h < 0 || h >= ROWS) continue;
        const k = h * ROUND + Math.floor(at(x, z)),
          r = Math.hypot(x, z - MIDDLE);
        if (!g[k] || (far ? r > g[k] : r < g[k])) g[k] = r;
      }
  }
  return g;
}
const known = new WeakMap(); // trousers: { top: what to do }
/**
 * tops: the pieces of a top, the one that counts first. bottom: a piece. Returns null when they fit, or the shirt goes into the
 * trousers; else { top, bottom }, each (P, i) => void, which moves one corner, and
 * under(p, i): this corner of the trousers is never seen. For a shirt worn inside it is { gone, sink }, see below
 */
export function ease(tops, bottom) {
  if (!tops[0] || !bottom) return null;
  const mine = known.get(bottom) || known.set(bottom, {}).get(bottom);
  return (mine[tops[0].name] ??= work(tops, bottom) || 0) || null;
}
/**
 * A shirt worn inside: nobody sees it below the waistband, and running pushed it out through the seat. So there it draws in, and a little
 * further down it is left out. gone(p, i): this corner of the shirt is never seen, sink: (P, i) => void moves one
 */
function inside(bottom) {
  const { P, n } = bottom,
    band = new Float32Array(ROUND);
  for (let i = 0; i < n * 3; i += 3) {
    const a = Math.floor(at(P[i], P[i + 2]));
    band[a] = Math.max(band[a], P[i + 1]);
  }
  // the lowest of it close by, and where no corner is, what is beside it
  const low = band.map((_, a) => {
      let m = 9;
      for (let e = -2; e <= 2; e++) m = Math.min(m, band[(a + e + ROUND) % ROUND] || 9);
      return m === 9 ? 0 : m;
    }),
    below = (P, i) => low[Math.floor(at(P[i], P[i + 2]))] - P[i + 1];
  return {
    gone: (p, i) => below(p.P, i * 3) > UNDER * STEP,
    sink(P, i) {
      if (Math.abs(P[i]) > 0.27) return;
      const s = 1 - (DIVE * soft(below(P, i) / (UNDER * STEP))) / Math.max(Math.hypot(P[i], P[i + 2] - MIDDLE), 0.05);
      P[i] *= s;
      P[i + 2] = MIDDLE + (P[i + 2] - MIDDLE) * s;
    },
  };
}
function work(tops, bottom) {
  const hem = tops[0].bind.hem;
  if (!(hem >= 0.15)) return null; // cut to be tucked in
  const size = ROUND * ROWS,
    shirt = new Float32Array(size),
    legs = new Float32Array(size),
    by = bottom.hidden[tops[0].name];
  for (const p of tops) round(shirt, p, false);
  round(legs, bottom, true, by && ((i) => by[i >> 3] & (1 << (i & 7))));
  let need = new Float32Array(size),
    out = 0,
    all = 0;
  for (let i = 0; i < size; i++)
    if (shirt[i] && legs[i]) {
      all++;
      if (legs[i] > shirt[i] + 0.002) out++;
      need[i] = Math.min(MOST, Math.max(0, legs[i] + AIR - shirt[i]));
    }
  if (!all) return null;
  // nearly all of it outside: that is a shirt worn inside a skirt
  if (out > all * 0.75) return inside(bottom);
  // the most in reach, less and less with the distance; then smooth
  const reach = new Float32Array(size);
  for (let h = 0; h < ROWS; h++)
    for (let a = 0; a < ROUND; a++) {
      let m = 0;
      for (let d = -FADE; d <= FADE; d++) {
        const y = h + d;
        if (y < 0 || y >= ROWS) continue;
        const k = soft(1 - (Math.abs(d) - 1) / FADE);
        for (let e = -1; e <= 1; e++) m = Math.max(m, need[y * ROUND + ((a + e + ROUND) % ROUND)] * k);
      }
      reach[h * ROUND + a] = m;
    }
  need = reach;
  for (let t = 0; t < 2; t++) {
    const s = new Float32Array(size);
    for (let h = 0; h < ROWS; h++)
      for (let a = 0; a < ROUND; a++) {
        const g = (y, b) => need[Math.max(0, Math.min(ROWS - 1, y)) * ROUND + ((b + ROUND) % ROUND)];
        s[h * ROUND + a] = (g(h, a) * 2 + g(h, a - 1) + g(h, a + 1) + g(h - 1, a) + g(h + 1, a)) / 6;
      }
    need = s;
  }
  // how high the hem is, step by step round the body. Where the shirt is open there is none
  const hems = new Float32Array(ROUND).fill(9);
  for (let a = 0; a < ROUND; a++)
    for (let h = ROWS - 1, on = false; h >= 0; h--) {
      if (shirt[h * ROUND + a]) on = true;
      else if (on) break;
      if (on) hems[a] = LOW + h * STEP;
    }
  const above = (P, i) => {
      const a = Math.floor(at(P[i], P[i + 2]));
      return P[i + 1] - Math.max(hems[(a + ROUND - 1) % ROUND], hems[a], hems[(a + 1) % ROUND]);
    },
    under = (p, i) => above(p.P, i * 3) > UNDER * STEP;
  const move = (k, deep) => (P, i) => {
    const h = (P[i + 1] - LOW) / STEP - 0.5;
    if (h < 0 || h >= ROWS - 1 || Math.abs(P[i]) > 0.27) return;
    const a = (at(P[i], P[i + 2]) - 0.5 + ROUND) % ROUND,
      y = Math.floor(h),
      b = Math.floor(a),
      c = (b + 1) % ROUND,
      u = h - y,
      v = a - b,
      g = y * ROUND,
      d =
        (need[g + b] * (1 - v) + need[g + c] * v) * (1 - u) +
        (need[g + ROUND + b] * (1 - v) + need[g + ROUND + c] * v) * u,
      r = Math.hypot(P[i], P[i + 2] - MIDDLE),
      // what lies further in, between the legs, hardly moves
      s = 1 + ((k * d - (deep && deep * soft(above(P, i) / (UNDER * STEP)))) * soft(r / 0.09)) / Math.max(r, 0.05);
    P[i] *= s;
    P[i + 2] = MIDDLE + (P[i + 2] - MIDDLE) * s;
  };
  return { top: move(0.5, 0), bottom: move(-0.5, DIVE), under };
}
const slimmed = new WeakMap(),
  RING = 0.01; // metres down the arm
/**
 * Long sleeves were drawn as wide above the cuff as at the elbow: cloth that has slid down a hanging arm. On a raised arm that made a box of
 * the forearm. They narrow evenly now, from below the elbow to the cuff. Returns null for a sleeve that ends near the elbow, or that is as
 * wide at its end. down: [metres from the shoulder, metres across] of a place, as arm() in rig.js; elbow, wrist: metres from the shoulder
 */
export function slim(p, down, elbow, wrist) {
  if (!p) return null;
  if (slimmed.has(p)) return slimmed.get(p);
  const from = elbow + 0.045, // a short sleeve worn over a long one reaches this far
    on = (x, y) => {
      const [s, n] = down(x, y);
      return Math.abs(x) > 0.2 && Math.abs(n) < 0.11 && s > from && s < wrist + 0.05 ? [s, n] : null;
    },
    // how far the sleeve reaches at each place down the arm: [low, high, back, front]. near: rows of corners are two centimetres apart
    measure = (near, rings = []) => {
      for (let i = 0; i < p.n; i++) {
        const a = on(p.P[i * 3], p.P[i * 3 + 1]);
        for (let k = -near; a && k <= near; k++) {
          const r = (rings[Math.round(a[0] / RING) + k] ||= [9, -9, 9, -9]),
            z = p.P[i * 3 + 2];
          r[0] = Math.min(r[0], a[1]);
          r[1] = Math.max(r[1], a[1]);
          r[2] = Math.min(r[2], z);
          r[3] = Math.max(r[3], z);
        }
      }
      return rings;
    },
    size = (r) => (r[1] - r[0] + r[3] - r[2]) / 2,
    rings = measure(2),
    close = measure(1),
    end = (close.length - 2) * RING,
    top = rings[Math.round(from / RING)] && size(rings[Math.round(from / RING)]),
    cuff = Math.min(...close.slice(-6).filter(Boolean).map(size));
  const last = Math.min(cuff * 1.15, 0.078); // the wrist inside is six centimetres
  let fix = null;
  if (top && end > elbow + 0.11 && cuff > 0.03 && cuff < top * 0.88)
    fix = (P, i) => {
      const a = on(P[i], P[i + 1]),
        r = a && rings[Math.round(a[0] / RING)];
      if (!r) return;
      const t = Math.min(1, (a[0] - from) / (end - 0.03 - from)),
        k = Math.min(1, (top + (last - top) * t) / size(r)),
        n = (a[1] - (r[0] + r[1]) / 2) * (k - 1) * Math.SQRT1_2,
        z = (r[2] + r[3]) / 2;
      P[i] += Math.sign(P[i]) * n;
      P[i + 1] += n;
      P[i + 2] = z + (P[i + 2] - z) * k;
    };
  slimmed.set(p, fix);
  return fix;
}
const mended = new WeakSet();
/**
 * The first stripe of a striped sleeve lay half under the short sleeve over it and was cut into splinters there. Down to its lower edge
 * the sleeve is plain now. Once for each piece
 */
export function mend(p, down) {
  if (!p?.parts || mended.has(p)) return;
  mended.add(p);
  const stripe = p.parts.indexOf('stripe'),
    plain = p.parts.indexOf('under');
  if (stripe < 0 || plain < 0) return;
  const { P, F, A } = p,
    beside = [],
    keep = new Set(),
    cut = [];
  for (let i = 0; i < p.n; i++) if (A[i] === plain) beside.push(i);
  for (let f = 0; f < F.length; f += 3) {
    if (A[F[f]] !== stripe) continue;
    if (Math.min(down(P, F[f]), down(P, F[f + 1]), down(P, F[f + 2])) < STRIPE) cut.push(f, f + 1, f + 2);
    else for (let k = 0; k < 3; k++) keep.add(F[f + k]);
  }
  for (const c of cut) {
    if (!keep.has(F[c])) A[F[c]] = plain;
    else {
      // this corner is the next stripe's too: take the plain one beside it
      const v = F[c] * 3;
      let far = 0.012;
      for (const i of beside) {
        const d = Math.hypot(P[i * 3] - P[v], P[i * 3 + 1] - P[v + 1], P[i * 3 + 2] - P[v + 2]);
        if (d < far) ((far = d), (F[c] = i));
      }
    }
  }
}
/** metres from the shoulder: between the first stripe and the second */
const STRIPE = 0.26;
