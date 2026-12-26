// What lies round it all. The long layered back of the mountain, to the north and to the south of where one walks: everybody in the valley knows
// it by heart. In the west the valley far below with its lake and its towns, in the east woods upon woods. Nobody goes there.
import { tone, mix, dice } from '../../../map/shape.js';
import { floorOn } from '../kit/draw.js';
import { C } from './look.js';
import { ground } from './beds.js';
const { sin, cos, PI, max, min, abs } = Math,
  DEEP = -58;
/** the crest from the south to the north: [z, height]. Two shoulders, a saddle before each, and the summit (34.4) in the middle over all of them */
const CREST = [
  [300, -30], [262, -16], [232, -6], [205, 9], [184, 6], [160, 20], [146, 17], [124, 26], [108, 22], [92, 29], [78, 25.5], [64, 31], [54, 28.4], [44, 30.6], [34, 29.4], [28, 30.4],
  [-29, 26.6], [-40, 28.2], [-52, 31.4], [-66, 27], [-82, 30.2], [-96, 25], [-112, 28], [-130, 20], [-148, 23.5], [-170, 12], [-192, 15], [-216, 2], [-246, -8], [-290, -30],
]; // prettier-ignore
/** its line of the crest from above: it swings a little */
const X = (z) => -30 + 7 * sin(z * 0.021 + 0.6) + 3.4 * sin(z * 0.063) - (z * z) / 5200;
/** the beds as one sees them from far: [how far down 0..1, colour] */
const BANDS = [[0, 'lip'], [0.05, 'mid'], [0.14, 'line'], [0.165, 'top'], [0.29, 'warm'], [0.36, 'line'], [0.385, 'mid'], [0.5, 'low'], [0.6, 'line'], [0.63, 'top'], [0.76, 'talus'], [1, 'talus']]; // prettier-ignore
/** The long back runs on under the land one walks on, and there are the caves: what of a face lies deep in the ground there is left out,
 *  or one would see it across the hall from the curtains, as long as the outside is drawn */
const face = (out, Q, o) => {
  const of = (k) => Q.map((p) => p[k]);
  if (min(...of(0)) > 13 || max(...of(0)) < -13 || min(...of(2)) > -16 || max(...of(2)) < -51) return out.face(Q, o);
  const deep = ([x, y, z]) => x > -13 && x < 13 && z < -16 && z > -51 && y < ground(x, z) - 0.6,
    at = (u, v) => [0, 1, 2].map((k) => (Q[0][k] * (1 - u) + Q[1][k] * u) * (1 - v) + (Q[3][k] * (1 - u) + Q[2][k] * u) * v),
    n = 10,
    P = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => at(i / n, j / n))),
    D = P.map((l) => l.map(deep));
  if (!D.some((l) => l.some(Boolean))) return out.face(Q, o);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (!(D[i][j] && D[i + 1][j] && D[i + 1][j + 1] && D[i][j + 1])) out.face([P[i][j], P[i + 1][j], P[i + 1][j + 1], P[i][j + 1]], o); // prettier-ignore
};
/** one side of the back. s: 1 to the east (cirques, snow in the gullies), -1 to the west (down to the valley) */
function side(out, s, z0, z1, P = CREST.filter(([z]) => z <= z0 && z >= z1)) {
  const
    air = (c, d) => mix(c, s > 0 ? '#c3bfe0' : '#b7b2dc', min(0.62, 0.1 + d / 330));
  for (let i = 0; i < P.length - 1; i++) {
    const [[a, ha, xa = X(a)], [b, hb, xb = X(b)]] = [P[i], P[i + 1]],
      n = max(2, Math.round((a - b) / 6)),
      col = (u) => {
        // a rib, and between two ribs a gully that goes back into the mountain
        const z = a + (b - a) * u,
          rib = 0.5 + 0.5 * sin(z * 0.42 + 1.6 * sin(z * 0.11)),
          h = ha + (hb - ha) * u + 0.9 * sin(z * 1.7) * sin(u * PI),
          foot = s > 0 ? 6 - Math.abs(z) * 0.09 : DEEP,
          wide = s > 0 ? 46 : 74;
        return BANDS.map(([t]) => {
          const e = t ** 0.9;
          return [xa + (xb - xa) * u + X(z) - X(a) - (X(b) - X(a)) * u + s * (e * wide * (0.62 + 0.3 * rib) + (t > 0 ? 1.4 : 0)), h + (foot - h) * (0.55 * t + 0.45 * t * t) - (1 - rib) * 3 * sin(t * PI), z];
        });
      };
    for (let k = 0; k < n; k++) {
      const [A, B] = [col(k / n), col((k + 1) / n)],
        z = (A[0][2] + B[0][2]) / 2,
        rib = 0.5 + 0.5 * sin(z * 0.42 + 1.6 * sin(z * 0.11));
      for (let j = 0; j < BANDS.length - 1; j++) {
        const kind = BANDS[j][1],
          v = sin(z * 3.1 + j * 7.7);
        let c = tone(C.rock[kind], v * 0.07);
        if (s > 0 && rib < 0.3 && j > 1 && j < 10 && v > -0.55) c = C.snow[j % 2];
        else if (j > 8 || (j > 6 && v > 0.3)) c = tone(j > 9 ? '#8a9a58' : '#a3a466', v * 0.08);
        if (s < 0) c = mix(c, '#8b7fae', 0.34); // the west side lies in the shade in the morning
        const Q = [A[j], B[j], B[j + 1], A[j + 1]];
        face(out, s > 0 ? Q.reverse() : Q, { m: 'glow', c: tone(air(c, Math.abs(z)), s > 0 ? (rib - 0.5) * 0.16 : (0.5 - rib) * 0.12), s: null }); // prettier-ignore
      }
    }
  }
}
export function massif(out) {
  side(out, 1, 300, 28);
  side(out, 1, -29, -290);
  side(out, -1, 300, 28);
  side(out, -1, -29, -290);
  // its two ends, where the land begins that one walks on
  for (const [z, h] of [[28, 30.4], [-29, 26.6]]) {
    const x = X(z),
      // how far it reaches to each side, d below its crest: a stair of rock, never a straight line
      wide = (d, s) => { const P = s > 0 ? [[0, 0.6], [9, 11], [24, 30], [130, 30]] : [[0, 0.6], [9, 9], [48, 40], [130, 40]], k = P.findIndex((p) => p[0] >= d) || 1, [a, b] = [P[k - 1], P[k]]; return a[1] + ((b[1] - a[1]) * (d - a[0])) / (b[0] - a[0]); }, // prettier-ignore
      cs = ['top', 'mid', 'line', 'warm', 'mid', 'low', 'line', 'top', 'warm', 'line'];
    for (let d = 0, n = 0; d < 34; n++) {
      const kind = cs[n % cs.length], t = kind === 'line' ? 0.28 : 0.9 + 0.5 * abs(sin(n * 2.3 + z)), e = d + t, j = kind === 'line' ? 0.5 : 0, l = wide(e, -1) - j, r = wide(e, 1) - j; // prettier-ignore
      // in four pieces, so that the beds do not look ruled
      for (let k = 0; k < 4; k++) { const [a, b] = [k / 4, (k + 1) / 4].map((u) => x - l + (l + r) * u); face(out, [[a, h - e, z], [b, h - e, z], [b, h - d, z], [a, h - d, z]], { m: 'glow', c: tone(mix(C.rock[kind], '#b7b2dc', 0.24), 0.07 * sin(n * 3.7 + k * 5.1 + z)), s: null, two: 1 }); } // prettier-ignore
      d = e;
    }
    out.face([[x - 40, DEEP, z], [x + 48, DEEP, z], [x + 48, h - 34, z], [x - wide(34, -1), h - 34, z]], { m: 'glow', c: '#a58f8e', s: null, two: 1 });
  }
  // under the path on the west side
  side(out, -1, 28, -29, [[28, 30.4], [23.5, 14.6, -35.7], [12, 13.8, -35.7], [0, 14.6, -35.7], [-12, 13.8, -35.7], [-25, 14.6, -35.7], [-29, 26.6]]); // prettier-ignore
}
/** Half a circle of hills. list: [[distance, height, colour, seed], ..] from far to near. At both ends every row runs out, each at a place of its own, and goes down
 *  into the valley like a spur: from up here one sees past the last of them, and a row that simply stops is a sheet of card. o: a0 a1 x, soft (radians) */
function rows(out, list, { a0, a1, x = 0, soft = 0.55 }) {
  const n = 84, ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)); // prettier-ignore
  list.forEach(([R, h, c, s], j) => {
    const A = a0 + 0.07 * j, B = a1 - 0.07 * j, // prettier-ignore
      q = (a) => {
        const k = ease((a - A) / soft) * ease((B - a) / soft), X = x + cos(a) * R, foot = X < 0 ? DEEP - 2 : -6; // prettier-ignore
        return [X, foot, sin(a) * R, foot + (h * (0.55 + 0.25 * sin(a * 3 + s) + 0.14 * sin(a * 7 + s * 2) + 0.08 * sin(a * 13 + s)) - foot) * k];
      };
    for (let i = 0; i < n; i++) {
      const [a, b] = [q(A + ((B - A) * i) / n), q(A + ((B - A) * (i + 1)) / n)];
      out.poly([[a[0], a[1], a[2]], [b[0], b[1], b[2]], [b[0], b[3], b[2]], [a[0], a[3], a[2]]], { m: 'glow', c, s: null, two: 1 }); // prettier-ignore
    }
  });
}
/** the valley in the west, 90 m under the ridge: fields, roofs, a wide pale lake, and the hills behind it */
export function valley(out) {
  const q = dice(5),
    ring = (x, z, a, b, n = 18, k = 0.08) => Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * PI; return [x + cos(t) * a * (1 + k * sin(3 * t + x)), z + sin(t) * b * (1 + k * sin(2 * t + z))]; }), // prettier-ignore
    lay = (P, c, y) => floorOn(out, P, c, DEEP + y, { m: 'glow' });
  lay([[-60, 780], [-60, -780], [-760, -780], [-760, 780]], '#b9bd9c', 0);
  for (let i = 0; i < 46; i++) lay(ring(-q.in(105, 250), q.in(-230, 230), q.in(8, 22), q.in(8, 24), 5, 0.03), ['#c9c990', '#a5b483', '#d9cd9c', '#93a97e', '#cbb894'][i % 5], 0.1 + (i % 7) * 0.05); // prettier-ignore
  lay(ring(-330, 40, 92, 150, 30, 0.1), '#a9b99f', 0.5);
  lay(ring(-330, 40, 86, 143, 30, 0.1), '#8fc6d8', 0.7);
  lay(ring(-322, 60, 54, 96, 24, 0.12), '#b9e0e4', 0.9);
  lay(ring(-306, 84, 20, 60, 16, 0.12), '#ffeccb', 1.0); // where the sky lies in it
  // towns: so far down that a house is one light corner
  for (const [x, z, n, a, b] of [[-150, -20, 90, 34, 50], [-176, 92, 60, 26, 30], [-140, -120, 60, 26, 34], [-215, -70, 40, 22, 26]])
    for (let i = 0; i < n; i++) {
      const t = q() * 2 * PI, l = Math.sqrt(q()), X = x + cos(t) * a * l, Z = z + sin(t) * b * l, w = q.in(0.8, 2.0), h = q.in(0.9, 2.2) * (l < 0.25 ? 2 : 1), c = q.of(['#fff1d6', '#f3d9c0', '#e6b39a', '#dfe3ee', '#d98a6a']), y = DEEP + 0.6; // prettier-ignore
      out.face([[X + w, y, Z + w], [X + w, y, Z - w], [X + w, y + h, Z - w], [X + w, y + h, Z + w]], { m: 'glow', c, s: null, two: 1 });
      out.face([[X + w, y + h, Z + w], [X + w, y + h, Z - w], [X - w, y + h, Z - w], [X - w, y + h, Z + w]], { m: 'glow', c: tone(c, -0.12), s: null, two: 1 }); // prettier-ignore
    }
  for (const [z, w] of [[18, 1.1], [-64, 0.8]]) lay([[-100, z - w], [-250, z - w - 12], [-250, z + w - 12], [-100, z + w]], '#efe2c6', 0.45);
  lay([[-168, 230], [-165, 230], [-186, -230], [-189, -230]], '#efe2c6', 0.5);
  rows(out, [[600, 66, '#bdc6e2', 2], [520, 40, '#a9b6d6', 5], [455, 14, '#a4b5bf', 9]].map(([r, h, c, s]) => [r, h + DEEP * 0.2, c, s]), { a0: PI * 0.34, a1: PI * 1.66, soft: 0.3 }); // prettier-ignore
  out.face([[-470, DEEP - 2, 800], [-470, DEEP - 2, -800], [-470, -4, -800], [-470, -4, 800]], { m: 'glow', c: '#a9b6cc', s: null, two: 1 });
}
/** the woods in the east: rows of ridges, gold where the aspens stand */
export function woods(out) {
  // the ground they stand on: it begins where the camp ends, goes down a little and on
  const b = dice(12), M = { m: 'glow', s: null }, E = 47.2, low = -3; // prettier-ignore
  for (let z = -72; z < 60; z += 6) for (const [x0, y0, x1, y1, c] of [[E - 0.3, -0.02, E + 4, -0.8, '#a39a52'], [E + 4, -0.8, E + 12, low, '#8d9450']]) out.face([[x0, y0, z], [x0, y0, z + 6], [x1, y1, z + 6], [x1, y1, z]], { ...M, c: tone(c, 0.08 * sin(z * 1.7 + x0)) }); // prettier-ignore
  out.face([[E, -0.7, -9], [E, -0.7, -3], [E, 0.02, -3], [E, 0.02, -9]], { ...M, c: '#5a4a52', two: 1 }); // where the creek goes in under the trees
  floorOn(out, [[E + 12, 780], [440, 780], [440, -780], [E + 12, -780]], '#7f8f4e', low, { m: 'glow' });
  floorOn(out, [[440, 1300], [1400, 1300], [1400, -1300], [440, -1300]], '#b3c0dc', low, { m: 'glow' }); // behind the last hills it goes on, as blue as they are
  for (const s of [-1, 1]) floorOn(out, s > 0 ? [[-10, 780], [E + 12, 780], [E + 12, 32], [-10, 32]] : [[-10, -59], [E + 12, -59], [E + 12, -780], [-10, -780]], '#7f8f4e', low, { m: 'glow' }); // prettier-ignore
  for (let i = 0; i < 40; i++) { const x = b.in(62, 130), z = b.in(-120, 120), r = b.in(6, 15); floorOn(out, Array.from({ length: 9 }, (_, k) => [x + cos((k / 9) * 2 * PI) * r * (1 + 0.2 * sin(k * 2 + i)), z + sin((k / 9) * 2 * PI) * r]), ['#a39a4c', '#8f9a4e', '#6f8650', '#b8a24a'][i % 4], low + 0.05 + 0.02 * (i % 9), { m: 'glow' }); } // prettier-ignore
  const L = [[430, 58, '#b3c0dc', 3], [300, 40, '#9db3bd', 8], [205, 26, '#8ba88f', 1], [140, 15, '#7d9a62', 6], [92, 8, '#8f9f52', 4]]; // prettier-ignore
  rows(out, L, { a0: -PI * 0.8, a1: PI * 0.8, x: 10 });
  // crowns in front of the nearest ones
  const q = dice(9);
  for (let i = 0; i < 150; i++) {
    const a = -PI * 0.5 + (i / 150) * PI + q.in(-0.01, 0.01), r = q.in(64, 88), x = 10 + cos(a) * r, z = sin(a) * r, gold = sin(a * 9) + sin(a * 23) > 0.2, h = q.in(5, 9), w = gold ? h * 0.32 : h * 0.24, y = -3, c = gold ? q.of(['#d9b244', '#c4b04a', '#e6c452']) : q.of(['#4c7a62', '#5a8762', '#446f60']), d = [-sin(a), cos(a)], p = (u, v, n = 0) => [x + d[0] * u * w - cos(a) * n, y + v * h, z + d[1] * u * w - sin(a) * n]; // prettier-ignore
    out.face(gold ? [p(-0.5, 0.2), p(0.5, 0.2), p(1, 0.55), p(0.6, 0.92), p(-0.1, 1.05), p(-0.8, 0.85), p(-1, 0.5)] : [p(-1, 0.0), p(1, 0.0), p(0.12, 1.1), p(-0.1, 1.1)], { m: 'glow', c, s: null, two: 1 }); // prettier-ignore
    out.face(gold ? [p(-0.1, 0.55, 0.12), p(0.85, 0.5, 0.12), p(0.55, 0.86, 0.12), p(0, 0.98, 0.12)] : [p(0.1, 0.1, 0.12), p(0.8, 0.1, 0.12), p(0.1, 1.0, 0.12)], { m: 'glow', c: tone(c, 0.2), s: null, two: 1 }); // prettier-ignore
  }
}
