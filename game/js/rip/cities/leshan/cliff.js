// The hill the Buddha sits in: the niche, the wall the Nine Turns climb, the nose of rock with the tunnel, the side over the stream, and what closes the
// valley round the village. One wall of crag() after the other, from left to right as one looks at them.
import { crag, corner, fern, tuft, vines, boulder, hash, noise, grid, tone, mix } from './rock.js';
import { C } from './look.js';
import { hewn } from './ways.js';
import { Y, FEET, BRIDGE, GALLERY as G, TUNNEL, EAST, WEST, TOPEAST, COURT, QUAY, TURN, laneY, laneZ } from './plan.js';
const { max, min, sin, cos, PI, floor } = Math;
export const leanW = (y) => max(0, y - Y.f) * (TURN.lane / TURN.rise),
  leanE = (y) => max(0, y - Y.f) * 0.215,
  HOLLOW = 21,
  NOSE = 10.2;
/** plants on a face: every so often a fern, a cushion or a curtain of vines on the edge of a layer */
function green(out, face, o) {
  const { u0 = 0, u1 = face.L, y0, y1, n, seed = 1, keep } = o;
  for (let i = 0; i < n; i++) {
    const u = u0 + (u1 - u0) * hash(i, seed, 1),
      y = y0 + (y1 - y0) * hash(i, seed, 2),
      k = hash(i, seed, 3),
      [x, h, z, nx, nz] = face.at(u, y, 0.3);
    if (keep && !keep(x, h, z)) continue;
    if (k < 0.5) fern(out, x, h, z, 0.45 + k, { nx, nz, seed: i, n: 5 });
    else if (k < 0.78) vines(out, x, h, z, nx, nz, 1 + k * 1.6, 1.6 + 4 * hash(i, seed, 4), 4, i);
    else tuft(out, x, h, z, 0.35 + 0.4 * hash(i, seed, 5), { n: 2, m: 'thin', dabs: 0, seed: i });
  }
}
/** a flat piece of the hill's top, grown over */
const turf = (out, P, y, c = C.moss) => out.poly(P.map(([x, z]) => [x, y, z]).reverse(), { m: 'ground', c, s: 'earth' });
/** grass up to the edge of a face, P along it: no slit between the rock and the ground behind it */
const lip = (out, P) => {
  for (let i = 1; i < P.length; i++) {
    const [[x0, y, z0], [x1, , z1]] = [P[i - 1], P[i]], l = Math.hypot(x1 - x0, z1 - z0) || 1, nx = ((z1 - z0) / l) * 1.1, nz = ((x0 - x1) / l) * 1.1; // prettier-ignore
    out.poly([[x0, y - 0.03, z0], [x1, y - 0.03, z1], [x1 + nx, y - 0.03, z1 + nz], [x0 + nx, y - 0.03, z0 + nz]], { m: 'ground', c: C.moss, s: 'earth' }); // prettier-ignore
  }
};
export function west(out) {
  const a = crag(out, [[-40, 17], [-34, 13.4], [-31, 13.8], [-26.6, 12.4], [-26.6, -9]], { y0: -1.4, y1: 43, back: leanW, seed: 3, amp: 1.5, w: 2.1, keep: (x, y, z) => x < -27 || y > 32.5 }), // prettier-ignore
    b = crag(out, [[-27, 12.1], [-25.33, 11.7], [-25.33, 4.4]], { y0: -1.4, y1: Y.t, back: leanW, seed: 5, amp: 0.6, ends: 0.4 }),
    p = crag(out, [[-13.78, 4.4], [-13.78, 11.4], [-13.0, 11.8], [-11.9, 11.2]], { y0: 0, y1: Y.t, back: leanW, seed: 8, amp: 0.46, w: 1.2, ends: 0.3 }), // prettier-ignore
    q = crag(out, [[-11.9, 11.2], [-11.4, 9.4], [-11.4, -15]], { y0: 0, y1: Y.t, back: leanW, seed: 9, amp: 0.7, w: 1.9, ends: 0.3, moss: 0.7 }); // prettier-ignore
  for (const f of [b, p, q]) lip(out, f.top);
  turf(out, [[-27.4, -5.0], [-25.2, -5.6], [-25.2, -8], [-27.4, -8]], Y.t - 0.045);
  turf(out, [[-13.7, -6.4], [-11.2, -6.4], [-11.2, -8], [-13.7, -8]], Y.t - 0.045);
  green(out, a, { u1: a.L - 21, y0: 5, y1: 40, n: 34, seed: 2 });
  green(out, b, { y0: 4, y1: 33, n: 10, seed: 4 });
  green(out, p, { u0: 4, y0: 6, y1: 33, n: 12, seed: 6 });
  green(out, q, { u0: 1, u1: 12, y0: 4, y1: 33, n: 14, seed: 7 });
}
export function east(out) {
  const T = TUNNEL,
    lo = Y.f + T.h + 0.35,
    // the niche's right side, with the way out of the tunnel left open
    n0 = crag(out, [[11.4, -1.2], [11.4, T.z0 - 0.35]], { y0: 0, y1: NOSE, seed: 11, amp: 0.7, w: 1.9, ends: 0, moss: 0.7 }),
    // higher up the rock steps back: from the landing stage one sees a hand of the Buddha lying on its knee, and nothing else of it
    // Over that hollow it hangs out again, and hides the face
    n4 = crag(out, [[11.4, -22], [11.4, -1.2]], { y0: 0, y1: HOLLOW, seed: 11, amp: 0.7, w: 1.9, ends: 0, moss: 0.7 }),
    n5 = crag(out, [[11.4, -22], [11.4, 9.0]], { y0: HOLLOW, y1: Y.t, back: leanE, seed: 11, amp: 0.7, w: 1.9, ends: 0, moss: 0.7 }), // prettier-ignore
    n1 = crag(out, [[11.4, T.z0 - 0.35], [11.4, T.z1 + 0.35]], { y0: lo, y1: NOSE, seed: 12, amp: 0.7, ends: 0, w: 1 }),
    n2 = crag(out, [[11.4, T.z1 + 0.35], [11.7, 11.4], [12.9, 13.4], [14.8, 14.3], [16.7, 13.7], [17.6, 11.8], [17.6, T.z1 + 0.35]], { y0: -1.4, y1: NOSE, back: (y) => max(0, y - 5) * 0.12, seed: 13, amp: 0.9, w: 1.3, ends: 0 }), // prettier-ignore
    n3 = crag(out, [[17.6, T.z1 + 0.35], [17.6, T.z0 - 2.4]], { y0: Y.g + T.h + 0.35, y1: NOSE, seed: 14, amp: 0.7, ends: 0, w: 1 });
  // the foot of the rock under the gallery: who wades there finds rock, not the way under the tunnel
  crag(out, [[17.6, T.z1 + 0.35], [17.6, T.z0 - 0.35]], { y0: -1.4, y1: Y.g - 0.1, seed: 18, amp: 0.7, ends: 0, w: 1 });
  turf(out, [[11, -1.6], [16.7, -1.6], [17.5, 2.6], [17.8, 4.4], [18, 8.4], [17.6, 12.2], [16.4, 12.6], [14.8, 13], [13, 12.2], [11.8, 10.4], [11.2, 8.6]], NOSE - 0.04); // prettier-ignore
  // above it the great wall, and round the corner the side over the stream
  crag(out, [[11.4, -1.2], [16.6, -1.3], [17.4, 2.6], [17.6, 4.6]], { y0: NOSE - 0.4, y1: HOLLOW, seed: 15, amp: 0.6, w: 1.5, ends: 0 });
  const e = leanE(HOLLOW);
  out.poly([[11.2, HOLLOW, -2], [17.8, HOLLOW, -2], [17.8, HOLLOW, 5.7 - e], [17.4, HOLLOW, 6.8 - e], [13.6, HOLLOW, 9.6 - e], [11.2, HOLLOW, 9.4 - e]], { m: 'wall', c: C.deep, s: 'rock' }); // prettier-ignore
  const up = crag(out, [[11.4, 9.0], [13.6, 9.2], [17.4, 6.6], [17.7, 5.7]], { y0: HOLLOW, y1: Y.t, back: leanE, seed: 16, amp: 1.1, w: 1.5, ends: 0.2 }), // prettier-ignore
    m = crag(out, [[17.4, T.z0 - 0.35], [24, 5.8]], { y0: -1.4, y1: Y.t, back: leanE, seed: 17, amp: 0.9, w: 1.4, ends: 0.2 }),
    s = crag(out, [[24, 5.8], [24.5, -2], [24, -9], [24.6, -17], [24.1, -26]], { y0: -1.4, y1: Y.t, back: (y) => leanE(y) * 0.98, seed: 19, amp: 0.8, w: 1.7, ends: 0.2 }); // prettier-ignore
  corner(out, up, m, 17), corner(out, m, s, 19);
  // where the bridge ends: a crane before the sun, for everybody who comes over it
  out.in(s.at(5.8 - BRIDGE.z, 3)[0] + 0.12, G.y + 1.74, BRIDGE.z, PI / 2, (q) => hewn(q, 'turn crane', 2.05));
  for (const f of [n2, n5, up, m, s]) lip(out, f.top);
  green(out, n0, { y0: 5, y1: 9.5, n: 4, seed: 12 });
  green(out, n5, { u0: 15, y0: 23, y1: 33, n: 8, seed: 12 });
  green(out, n2, { y0: 4, y1: 9.8, n: 11, seed: 13 });
  green(out, up, { y0: 22, y1: 33, n: 8, seed: 14 });
  green(out, m, { y0: 6, y1: 33, n: 12, seed: 15 });
  green(out, s, { y0: 4, y1: 33, n: 22, seed: 16 });
  for (const [x, z, k] of [[12.4, 9.2, 0.9], [14.2, 11.6, 1.1], [16.6, 11.2, 0.8], [16.9, 8.4, 0.7], [13.0, 3.6, 1.0], [15.8, 4.6, 0.7]]) tuft(out, x, NOSE, z, k, { seed: x }); // prettier-ignore
  vines(out, 12.6, NOSE, 12.6, -0.6, 0.8, 2.4, 4.5, 10, 2);
  vines(out, 16.8, NOSE, 12.2, 0.8, 0.6, 2.0, 4.0, 8, 3);
}
/** what closes the valley: the head of the stream, the hill behind the village and on its right */
export function round(out) {
  const f = crag(out, [[23.4, -24], [27, -25.2], [33, -25.4], [38, -23.4]], { y0: -1.4, y1: 27, back: (y) => max(0, y) * 0.2, seed: 21, amp: 1.3, w: 1.9 }), // prettier-ignore
    g = crag(out, [[38, -24.4], [36.8, -17], [36.2, -9.6]], { y0: -1.4, y1: 13, back: () => 0, seed: 22, amp: 0.9, w: 1.7 }),
    h = crag(out, [[36.2, -9.6], [42, -10.8], [50, -11.4], [58, -11.0], [66.6, -11.6]], { y0: 0, y1: 8, back: (y) => max(0, y - 1.5) * 0.35, seed: 23, amp: 1.0, w: 1.8 }), // prettier-ignore
    e = crag(out, [[66.4, -12.6], [66.0, -2], [66.8, 8], [66.2, 15], [70, 24], [72, 36]], { y0: -1.4, y1: 15, back: () => 0, seed: 24, amp: 1.4, w: 2.2 }); // prettier-ignore
  corner(out, g, h, 23), corner(out, h, e, 24);
  // where the side of the stream and the back of the village meet: closed
  out.hardBox([36.5, 5, -9.95], [0.8, 13, 1.4], { s: 'rock' });
  crag(out, [[37.0, -10.0], [37.8, -17], [38.8, -24.4]], { y0: 2, y1: 13, seed: 25, amp: 0.8, w: 1.8, hard: 0 }); // its other side, as the village sees it
  // fallen rock in the slit behind the last house: nobody gets caught in there
  boulder(out, 65.7, Y.q, -3.4, 0.8, 0.7, 2.4, 31, { moss: 1 });
  boulder(out, 65.6, Y.q, -8.3, 0.8, 0.7, 2.4, 32, { moss: 1 });
  green(out, f, { y0: 3, y1: 26, n: 20, seed: 21 });
  green(out, g, { y0: 3, y1: 12, n: 12, seed: 22 });
  green(out, h, { y0: 3, y1: 7.5, n: 20, seed: 23 });
  green(out, e, { y0: 3, y1: 14, n: 20, seed: 24 });
  // over the yard of the fishermen the wall is grown over
  for (const [z, h, w, l] of [[-0.6, 8.6, 3.4, 4.6], [3.6, 7.4, 2.4, 3.0], [7.6, 9.4, 3.8, 5.4], [12.0, 7.0, 2.6, 3.4]]) vines(out, 65.7, h, z, -1, 0, w, l, 12, z), fern(out, 65.8, h - 0.1, z, 0.9, { nx: -1, nz: 0, seed: z }), tuft(out, 65.9, h, z + 0.8, 0.6, { n: 3, m: 'thin', dabs: 0, seed: z }); // prettier-ignore
}
