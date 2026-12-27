// What lies on the trail and beside it once the camp is behind you: stones in the ground, steps of rough rock where it climbs, roots, the trunk
// that came down across it, scrub, and what has come down from the cliffs. And what grows on the slopes nobody goes to. Pure, runs in node.
// Small things are only drawn, so that nobody catches a foot on them. What is solid stands beside the trail.
import { dice, tone, lin } from '../../../map/shape.js';
import { TRAIL, ground, level, cutAt, trodden, trailAt, snowAt, slopeAt, SLOPE } from './beds.js';
import { rock, pebbles, grass, log, cairn, steep } from './nature.js';
import { TRUNK, EDGE } from './plan.js';
import { C } from './look.js';
const { hypot, max, abs, cos, sin, PI } = Math,
  ROCK = [C.rock.low, C.rock.mid, C.rock.warm, C.rock.top, C.rock.talus],
  OAK = [['#8a7a3c', '#b8703a'], ['#6f7a3c', '#a8923e'], ['#7b8444', '#b39a48'], ['#a0632f', '#c98a3e']], // prettier-ignore
  JUNIPER = [['#4d6a54', '#6f8a64'], ['#587258', '#7d9468']];
/** a crooked stone in the ground, r wide, h of it to be seen: five or six sides and a top that leans. Only drawn */
const lump = (out, x, z, r, h, c, q) => {
  const g = out.mesh({ m: 'wall' }), n = 5 + Math.floor(q() * 2), y = ground(x, z), t = q() * 6, a = q() * 6, k = q.in(0.6, 0.85), rgb = lin(c), top = lin(tone(c, 0.12)), P = [], T = []; // prettier-ignore
  for (let i = 0; i < n; i++) {
    const b = t - (i / n) * 2 * PI, e = r * q.in(0.82, 1.08), l = h * (1 + 0.3 * cos(b - a)); // prettier-ignore
    P.push([x + cos(b) * e, y - 0.06, z + sin(b) * e]), T.push([x + cos(b) * e * k, y + l, z + sin(b) * e * k]);
  }
  if (r > 0.13 && y - Math.min(ground(x + r, z), ground(x - r, z), ground(x, z + r), ground(x, z - r)) > r * 1.2) return; // on a sheer face or over a brink nothing lies
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, A = P[i], B = P[j], D = T[j], E = T[i], w = B[2] - A[2], v = A[0] - B[0], l = hypot(w, v) || 1, s = r * (1 - k), e = hypot(h + 0.06, s) || 1, m = [((-w / l) * (h + 0.06)) / e, s / e, ((-v / l) * (h + 0.06)) / e], b = [A, B, D, E].map((p) => out.vert(g, p, m, rgb)); // prettier-ignore
    g.i.push(b[0], b[1], b[2], b[0], b[2], b[3]);
  }
  const f = 0.3 * h / r, l = hypot(f, 1), u = T.map((p) => out.vert(g, p, [(-cos(a) * f) / l, 1 / l, (-sin(a) * f) / l], top)); // prettier-ignore
  for (let i = 1; i < n - 1; i++) g.i.push(u[0], u[i], u[i + 1]);
};
/** where nothing can hold on: down the slope to where something can, or nowhere */
const foot = (x, z, h) => { for (let n = 0; n < 14; n++) { const a = ground(x + 0.5, z) - ground(x - 0.5, z), b = ground(x, z + 0.5) - ground(x, z - 0.5), l = hypot(a, b) || 1; (x -= (a / l) * 0.2), (z -= (b / l) * 0.2); if (steep(x, z, 0.35 + 0.3 * h) < 0.6) { const t = trodden(x, z); return t > 0.5 * h ? [x, z] : [null, 0]; } } return [null, 0]; }; // prettier-ignore
export const scrub = (out, x, z, h, i, kind = OAK) => { if (steep(x, z, 0.35 + 0.3 * h) > 0.8) [x, z] = foot(x, z, h); if (x === null) return; const [a, b] = kind[i % kind.length]; out.plants.push({ kind: 'bush', at: out.P(x, ground(x, z) - 0.12 * h, z), size: [h * (1.2 + 0.13 * (i % 4)), h, h * 1.15], color: a, color2: b, share: 0.4, seed: i * 5 + 3, far: 1, dab: 0.17 }); }; // prettier-ignore
/** the trail from the corner number a to the corner number b, a step every `d` metres: [x, z, which way it goes, how steep] */
const steps = (a, b, d) => {
  const L = [];
  for (let i = a; i < b; i++) {
    const [p, r] = [TRAIL[i], TRAIL[i + 1]], l = hypot(r[0] - p[0], r[1] - p[1]), n = max(1, Math.round(l / d)); // prettier-ignore
    for (let k = 0; k < n; k++) L.push([p[0] + ((r[0] - p[0]) * k) / n, p[1] + ((r[1] - p[1]) * k) / n, (r[0] - p[0]) / l, (r[1] - p[1]) / l, (r[2] - p[2]) / l]); // prettier-ignore
  }
  return L;
};
/** one piece of trail. seed: other stones for every piece. o.grass: its colours, o.roots: how often one crosses it, 0..1 */
function piece(out, a, b, seed, o = {}) {
  const q = dice(seed),
    G = o.grass || ['#8f9a4a', '#a39c50', '#7f8f45'];
  let n = seed;
  for (const [x, z, dx, dz] of steps(a, b, 0.5)) {
    const at = (s, f = 0) => [x - dz * s + dx * f, z + dx * s + dz * f];
    if (cutAt(x, z)[0] < 0.3) continue;
    // in the ground, where one walks: flat and low
    if (q() < 0.8) { const [X, Z] = at(q.in(-0.55, 0.55), q.in(-0.2, 0.2)); lump(out, X, Z, q.in(0.06, 0.2), q.in(0.015, 0.05), tone(q.of(ROCK), q.in(-0.12, 0.06)), q); } // prettier-ignore
    // and what has been kicked aside
    for (const k of [-1, 1]) {
      const [X, Z] = at(k * q.in(0.62, 1.15), q.in(-0.2, 0.2));
      if (cutAt(X, Z)[0] < 0.25) continue;
      if (q() < 0.42) lump(out, X, Z, q.in(0.09, 0.26), q.in(0.06, 0.2), tone(q.of(ROCK), q.in(-0.1, 0.1)), q);
      else if (q() < 0.5 && trodden(X, Z) > 0.1) grass(out, X, Z, q.in(0.5, 0.9), q.in(0.4, 0.7), 4, { seed: n++, h: q.in(0.2, 0.42), c: q.of(G) }); // prettier-ignore
    }
  }
  // where it climbs, rough steps of rock: two or three stones side by side, never level with each other
  for (const [x, z, dx, dz, e] of steps(a, b, 0.78)) {
    if (e < 0.24) continue;
    for (const s of [-0.42, 0.1, 0.55]) {
      if (q() < 0.18) continue;
      const X = x - dz * (s + q.in(-0.1, 0.1)) + dx * q.in(-0.16, 0.16), Z = z + dx * (s + q.in(-0.1, 0.1)) + dz * q.in(-0.16, 0.16); // prettier-ignore
      lump(out, X, Z, q.in(0.16, 0.31), q.in(0.02, 0.06), tone(q.of(ROCK), q.in(-0.06, 0.12)), q);
    }
  }
  // roots: out of the bank, across, and in again
  if (o.roots) for (const [x, z, dx, dz] of steps(a, b, 2.3)) {
    if (q() > o.roots || cutAt(x, z)[0] < 0.5) continue;
    const f = q.in(-0.5, 0.5), L = [-1.1, -0.5, 0.05, 0.55, 1.05].map((s, i) => [x - dz * s + dx * (f * s + 0.14 * (i % 2)), z + dx * s + dz * (f * s + 0.14 * (i % 2))]); // prettier-ignore
    root(out, L, q.in(0.03, 0.055));
  }
}
/** a root that comes out of the bank, crosses the trail and goes in again. L: its points [x, z] */
const root = (out, L, r = 0.045) => {
  const y = (i) => ground(...L[i]) + (i === 0 || i === L.length - 1 ? -0.05 : r * 0.35);
  for (let i = 0; i < L.length - 1; i++) out.rod([L[i][0], y(i), L[i][1]], [L[i + 1][0], y(i + 1), L[i + 1][1]], r * (1 - i * 0.1), { m: 'wall', c: i % 2 ? '#6d4a3a' : '#7d5743', s: null, seg: 5, open: 1 }); // prettier-ignore
};
/** how steep it is there: metres up for a metre along, and which way up */
const lean = (x, z, e = 0.6) => { const a = ground(x + e, z) - ground(x - e, z), b = ground(x, z + e) - ground(x, z - e); return [hypot(a, b) / (2 * e), a, b]; }; // prettier-ignore
/** rubble at the foot of what is steep, large at the wall and small away from it. In the box x0 z0 x1 z1, n tries */
function scree(out, [x0, z0, x1, z1], n, seed) {
  const q = dice(seed);
  for (let i = 0; i < n; i++) {
    const x = q.in(x0, x1), z = q.in(z0, z1), t = trailAt(x, z); // prettier-ignore
    if (cutAt(x, z)[0] < 0.3 || (t && t[0] < 1)) continue;
    const [s, a, b] = lean(x, z);
    if (s > 1.3 || s < 0.05) continue;
    const l = hypot(a, b), h = ground(x + (a / l) * 1.3, z + (b / l) * 1.3) - ground(x, z); // prettier-ignore
    if (h < 1.6) continue;
    const r = q.in(0.1, 0.24) + 0.2 * q() ** 3;
    lump(out, x, z, r, r * q.in(0.7, 1.2), tone(q.of(ROCK), q.in(-0.14, 0.06)), q);
  }
}
/** The trunk that came down across the first climb. It broke: its thick end still has its roots, in the air, up the slope; its thin end lies on the
 *  floor of the camp and has rolled a little. Where it crosses the trail it has sunk in and been trodden smooth: one steps up on it and over */
function trunk(out) {
  const c = '#8a6c56', g = (x, z) => ground(x, z), r = 0.31; // prettier-ignore
  const A = [28.3, -16.2], M = [TRUNK.x, TRUNK.z], B = [26.05, -11.05]; // prettier-ignore
  const ya = g(...A) + 0.34, ym = g(...M) - 0.26; // prettier-ignore
  log(out, A, M, r, { y: ya - r, y2: ym - 0.02, c });
  log(out, M, B, r * 0.92, { y: ym - 0.02, y2: g(...B) + 0.02, c: '#816450' });
  // the break: long splinters of light wood
  const d = [B[0] - M[0], B[1] - M[1]], l = hypot(...d), u = [d[0] / l, d[1] / l], q = dice(4); // prettier-ignore
  for (let i = 0; i < 9; i++) { const a = i * 0.7, o = [cos(a) * r * 0.62, sin(a) * r * 0.62], y = g(...B) + r * 0.85, e = q.in(0.18, 0.55); out.rod([B[0] - u[1] * o[0], y + o[1], B[1] + u[0] * o[0]], [B[0] + u[0] * e - u[1] * o[0] * 1.1, y + o[1] * 1.1, B[1] + u[1] * e + u[0] * o[0] * 1.1], 0.06, { m: 'wall', c: i % 2 ? '#e0b27c' : '#c98f5c', s: null, seg: 4, r2: 0.01 }); } // prettier-ignore
  log(out, [25.5, -10.3], [23.0, -10.75], 0.25, { c: '#8a6c56' });
  for (const [x, z, a, h] of [[24.3, -10.5, 0.9, 0.9], [23.5, -10.7, -0.8, 0.7]]) out.rod([x, g(x, z) + 0.3, z], [x + 0.35, g(x, z) + 0.3 + h, z + a * 0.5], 0.05, { m: 'wall', c: '#7a5c49', s: null, seg: 5, r2: 0.015 }); // prettier-ignore
  // the plate of roots with the earth still in it, on edge, and the hole it has left
  const w = [A[0] - M[0], A[1] - M[1]], m = hypot(...w), v = [w[0] / m, w[1] / m], o = [A[0] + v[0] * 0.12, ya + 0.12, A[1] + v[1] * 0.12]; // prettier-ignore
  out.rod(o, [o[0] + v[0] * 0.3, o[1] + 0.02, o[2] + v[1] * 0.3], 0.86, { m: 'wall', c: '#6b4b3c', s: 'earth', seg: 9, r2: 0.62 });
  for (let i = 0; i < 17; i++) {
    const a = (i / 17) * 2 * PI + q.in(-0.15, 0.15), e = q.in(0.95, 1.5), k = q.in(-0.1, 0.5), p = (s, f) => [o[0] - v[1] * cos(a) * s + v[0] * f, o[1] + sin(a) * s, o[2] + v[0] * cos(a) * s + v[1] * f]; // prettier-ignore
    if (sin(a) < -0.75) continue;
    out.rod(p(0.45, 0.12), p(e * 0.75, k * 0.5), 0.075, { m: 'wall', c: '#7d5743', s: null, seg: 5, r2: 0.05, open: 1 });
    out.rod(p(e * 0.75, k * 0.5), p(e * 1.05 + 0.1, k), 0.05, { m: 'wall', c: i % 2 ? '#6d4a3a' : '#8a6350', s: null, seg: 4, r2: 0.012, open: 1 }); // prettier-ignore
  }
  for (const [x, z] of [[28.9, -16.4], [27.6, -14.6]]) pebbles(out, x, z, 0.8, 8);
}
/** over the creek and up the open slope to the meadow */
export function first(out) {
  piece(out, 6, 24, 43, { roots: 0.45, grass: ['#a39c50', '#b0a25a', '#8f8f48'] });
  // the creek: the stones are in water.js. A trunk the flood has left, blocks at the banks, wet grass
  log(out, [32.0, -9.6], [32.9, -4.2], 0.24, { y: 0.02, y2: -0.06, c: '#8b6d58' });
  for (const [x, z, w, h, d] of [[28.2, -4.6, 1.3, 0.8, 1.0], [32.3, -11.4, 0.9, 0.5, 0.8], [27.4, -9.4, 0.8, 0.5, 0.7]]) rock(out, x, z, w, h, d, { seed: x + z, moss: 1 }); // prettier-ignore
  for (const [x, z] of [[29.0, -8.9], [31.3, -9.0], [29.2, -4.7], [31.2, -4.6], [28.0, -5.2], [33.6, -8.3]]) grass(out, x, z, 0.9, 0.6, 6, { h: 0.5, c: '#6f9a4a', c2: '#a8b858' });
  trunk(out);
  // blocks that hold the bends
  for (const [x, z, w, h, d] of [[18.6, -15.2, 1.4, 1.0, 1.2], [21.6, -15.6, 1.0, 0.6, 0.9], [28.0, -20.4, 1.5, 1.1, 1.2], [24.8, -20.4, 1.1, 0.7, 0.9], [21.4, -23.6, 1.3, 0.8, 1.0], [15.0, -21.7, 1.3, 0.9, 1.1]]) rock(out, x, z, w, h, d, { seed: x + z, moss: h > 0.8 }); // prettier-ignore
  // over the bare rock only this shows where it goes on
  cairn(out, 13.9, -18.4, 0.55);
  // scrub closes in from both sides
  let i = 0;
  for (const [x, z, h] of [[31.9, -12.8, 1.1], [29.6, -14.6, 1.0], [23.8, -14.8, 0.8], [18.6, -13.0, 0.8], [23.2, -16.2, 0.8], [27.8, -17.8, 1.1], [22.6, -20.2, 0.9], [18.6, -19.4, 0.8], [25.4, -24.0, 1.1], [18.4, -22.6, 1.1], [14.0, -21.0, 0.8], [8.8, -18.4, 0.9], [6.4, -16.2, 0.9], [26.0, -10.4, 0.5]]) scrub(out, x, z, h, i++); // prettier-ignore
  for (const [x, z] of [[24.0, -11.8], [22.6, -17.0], [10.4, -18.9], [9.9, -14.6]]) pebbles(out, x, z, 0.9, 8);
  scree(out, [5, -27, 34, -11], 500, 77);
}
/** through the meadow and up its south side */
export function second(out) {
  piece(out, 24, 41, 91, { roots: 0.12, grass: ['#7f9f45', '#93ad4c', '#a9b858'] });
  scree(out, [2, -10, 21.4, 24], 700, 12);
}
/** round the lake */
export function third(out) {
  piece(out, 41, 56, 17, { grass: ['#98a552', '#adb35c', '#c4b98a'] });
  scree(out, [-19, -16, 3, 23], 420, 53);
}
/** up through the ledges of the goats to the saddle */
export function fourth(out) {
  piece(out, 56, 76, 29, { roots: 0.1, grass: ['#98a552', '#b0ab5c', '#a08a5c'] });
  cairn(out, -14.9, -25.9, 0.5);
  scree(out, [-22, -32, 5, -13], 620, 31);
}
/** along the ridge */
export function fifth(out) {
  piece(out, 76, TRAIL.length - 1, 63, { grass: ['#a8a85c', '#c4b98a', '#98a552'] });
}
/** Where the place ends and the ground goes on: a thicket with boulders in it, right behind the edge, so that nobody meets nothing. None where a wall or a drop says it already.
 * The edge stops the body a hand before them, so they are only drawn: on a solid boulder one would climb, and be cut off up there */
export function brim(out) {
  const q = dice(41), N = EDGE.length, open = (x, z) => lean(x, z, 0.4)[0] < 1.27; // prettier-ignore
  let n = 0, area = 0; // prettier-ignore
  EDGE.forEach(([x, z], i) => { const [a, b] = EDGE[(i + 1) % N]; area += x * b - a * z; }); // prettier-ignore
  EDGE.forEach(([ax, az], i) => {
    const [bx, bz] = EDGE[(i + 1) % N], l = hypot(bx - ax, bz - az), u = (bx - ax) / l, v = (bz - az) / l, s = area > 0 ? 1 : -1; // prettier-ignore
    for (let t = 0.4; t < l; t += 1.15) {
      const x = ax + u * t, z = az + v * t, at = (k) => [x + v * s * k, z - u * s * k], up = (k) => ground(...at(k)) - ground(x, z), way = trailAt(x, z); // prettier-ignore
      if (![-0.5, 0, 0.6].every((k) => open(...at(k))) || up(0.6) < -1.2 || up(1.1) > 1.5 || (way && way[0] < 1.3)) continue;
      const high = ground(x, z) > 20 ? 0.8 : 1;
      if (up(1.1) < -1.5) { if (n++ % 2) scrub(out, ...at(0.4), 0.8, n, JUNIPER); continue; } // a brink: low, or it hides the view
      if (n++ % 4 === 2 || cutAt(x, z)[0] < 0.6) rock(out, ...at(1.05), q.in(1.5, 2.1), q.in(1.1, 1.6), q.in(1.0, 1.25), { seed: n, yaw: Math.atan2(-v, u), s: null });
      else scrub(out, ...at(q.in(0.75, 0.95)), q.in(1.2, 1.6) * high, n, q() < 0.3 ? JUNIPER : OAK);
      if (n % 2) scrub(out, ...at(q.in(1.8, 2.5)), q.in(1.0, 1.7) * high, n + 3, q() < 0.3 ? JUNIPER : OAK);
    }
  });
  // the way you came: a trunk came down across it behind you
  log(out, [47.0, 9.9], [47.15, 13.5], 0.36, { y: 0, s: null });
}
/** scrub and low firs on the slopes and ledges, thicker below than above, and none where one walks or looks through to something */
export function slopes(out) {
  const q = dice(23);
  let n = 0;
  for (let i = 0; i < 900 && n < 95; i++) {
    const x = q.in(-33, 34), z = q.in(-34, 27), t = trailAt(x, z), y = ground(x, z), [u, s] = slopeAt(x, z); // prettier-ignore
    if ((t && t[0] < 1.6) || cutAt(x, z)[0] < 0.7 || snowAt(x, z)[0] < 1.2 || (u > -5 && u < SLOPE.l && abs(s) < 6)) continue;
    if (q() < (y - 8) / 34) continue;
    const [e] = lean(x, z);
    if (e < 0.16 || e > 0.95) continue;
    if (max(abs(ground(x + 0.5, z) - ground(x - 0.5, z)), abs(ground(x, z + 0.5) - ground(x, z - 0.5))) > 0.8) continue; // nothing holds on a sheer face
    scrub(out, x, z, q.in(0.5, 1.25) * (y > 20 ? 0.7 : 1), n++, q() < 0.34 ? JUNIPER : OAK);
  }
}
export { level };
