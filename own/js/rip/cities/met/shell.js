// The building itself: for every room its own half of the walls with real holes in them, its floor and its ceiling. Pure, runs in node.
// ROOMS and DOORS in plan.js say where. Light and shadow close at the walls because every floor and ceiling reaches to the middle of them.
import { tone, holdOn, rect, floorOn } from '../kit/draw.js';
import { wallWith, surround } from '../kit/build.js';
import { ROOMS, DOORS, sideOf, T, U, SLAB } from './plan.js';
const { PI, sin, cos, max, min, hypot, atan2, sqrt, round, abs } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o });
/** a flat shape that shows its face to a point, so that nobody has to think about which way round its corners go */
export const face = (out, pts, eye, c, o) => {
  const [a, b, d] = pts,
    u = [0, 1, 2].map((i) => b[i] - a[i]),
    v = [0, 1, 2].map((i) => d[i] - a[i]),
    n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
    s = n[0] * (eye[0] - a[0]) + n[1] * (eye[1] - a[1]) + n[2] * (eye[2] - a[2]);
  out.poly(s < 0 ? [pts[0], ...pts.slice(1).reverse()] : pts, W(c, o));
};
/** solid behind a wall that looks to +z, with the same holes; an arch in steps */
function solid(out, x0, y0, x1, y1, holes, s = 'house') {
  const box = (a, b, c, d) => c - a > 0.005 && d - b > 0.005 && out.hardBox([(a + c) / 2, (b + d) / 2, -T / 2], [c - a, d - b, T], { s }), // prettier-ignore
    X = [...new Set([x0, x1, ...holes.flatMap((h) => [h[0], h[2]])])].filter((x) => x >= x0 && x <= x1).sort((a, b) => a - b); // prettier-ignore
  for (let i = 0; i < X.length - 1; i++) {
    const m = (X[i] + X[i + 1]) / 2;
    let y = y0;
    for (const h of holes.filter((h) => h[0] < m && h[2] > m).sort((a, b) => a[1] - b[1])) box(X[i], y, X[i + 1], h[1]), (y = max(y, h[3])); // prettier-ignore
    box(X[i], y, X[i + 1], y1);
  }
  for (const [a, , b, t, r = 0] of holes) {
    if (!r) continue;
    const w = (b - a) / 2, m = (a + b) / 2, n = 10; // prettier-ignore
    for (let i = 0; i < n; i++) {
      const u = -w + (2 * w * i) / n, v = u + (2 * w) / n, far = max(abs(u), abs(v)) / w; // prettier-ignore
      box(m + u, t - r + r * sqrt(max(0, 1 - far * far)) + 0.02, m + v, t);
    }
  }
}
/** the four walls of a room: a turn, the length, and how a place along the wall becomes x in the wall's own space */
const SIDES = {
  n: (r) => [r.x0, r.z0, 0, r.x0, r.x1, 1],
  s: (r) => [r.x0, r.z1, PI, r.x0, r.x1, -1],
  w: (r) => [r.x0, r.z0, PI / 2, r.z0, r.z1, -1],
  e: (r) => [r.x1, r.z0, -PI / 2, r.z0, r.z1, 1],
};
/** draw on a wall of a room: fn(o, a, b) in a space whose z 0 is the wall, whose x is the place along it (turned if need be: X gives it) */
export function onWall(out, k, side, fn) {
  const r = ROOMS[k],
    [x, z, a, p, q, d] = SIDES[side](r),
    along = side === 'n' || side === 's';
  out.in(along ? 0 : x, 0, along ? z : 0, a, (o) => fn(o, d > 0 ? p : -q, d > 0 ? q : -p, (t) => t * d));
}
/** walls of a room. o: c colour, skip: sides that are something else, foot: colour of a skirting */
export function walls(out, k, o = {}) {
  const r = ROOMS[k],
    y0 = r.y ? r.y - SLAB : 0;
  for (const s of 'nswe') {
    if (o.skip?.includes(s)) continue;
    const mine = DOORS.filter((d) => (d[0] === k || d[1] === k) && place(d, k) === s);
    onWall(out, k, s, (q, a, b, X) => {
      const holes = mine.map(([, , , u, v, y, t, rise]) => [min(X(u), X(v)), max(y, y0), max(X(u), X(v)), t, rise]);
      // where the floor below ends the wall of the room above begins
      // a little further than one sees, up and to the sides: no light comes in where two planes only touch
      wallWith(q, a - 0.3, r.y, b + 0.3, r.h + (o.up ?? 0.3), holes, { c: tone(o.c, s === 'n' || s === 's' ? 0 : -0.05), depth: T, inner: o.inner || tone(o.c, -0.18) }); // prettier-ignore
      solid(q, a - T, y0, b + T, r.h, holes);
      trim(q, a, b, r, holes, o);
    });
  }
}
/** what makes a wall out of a plane: a skirting at its foot, a moulding under the ceiling, a frame of stone round every opening */
function trim(q, a, b, r, holes, o) {
  const t = o.trim || {},
    c = t.c || tone(o.c, 0.3);
  if (t.foot !== 0) {
    let x = a;
    const gaps = holes.filter((h) => h[1] <= r.y + 0.01 && h[3] > r.y + 0.3).sort((g, h) => g[0] - h[0]);
    for (const h of [...gaps, [b + 0.17, 0, b]]) {
      if (h[0] - 0.17 - x > 0.05) q.span([x, r.y, 0], [h[0] - 0.17, r.y + 0.2, 0.05], W(t.foot || tone(o.c, -0.3), { cap: c, skip: 'yzxX' })); // prettier-ignore
      x = h[2] + 0.17;
    }
  }
  if (t.top !== 0) {
    const y = r.h;
    q.span([a, y - 0.3, 0], [b, y - 0.12, 0.09], W(c, { skip: 'zxX' }));
    q.span([a, y - 0.12, 0], [b, y + 0.02, 0.2], W(tone(c, -0.1), { skip: 'zxXY' }));
  }
  if (t.frame !== 0) for (const h of holes) if (h[3] > r.y + 0.3) surround(q, [h[0], max(h[1], r.y), h[2], h[3], h[4]], t.w || 0.16, c, { d: 0.07, key: t.key }); // prettier-ignore
}
/** which wall of room k an opening is in */
export const place = (d, k) => {
  const s = sideOf(d, d[0]);
  return d[0] === k ? s : { n: 's', s: 'n', w: 'e', e: 'w' }[s];
};
/** the floor of a room, to the middle of its walls. less: rectangles that stay open */
export function floor(out, k, c, less = []) {
  const r = ROOMS[k],
    big = [r.x0 - T, r.z0 - T, r.x1 + T, r.z1 + T],
    d = r.y ? SLAB : 0.5;
  grid(big, less, (a, p, b, q) =>
    out.span([a, r.y - d, p], [b, r.y, q], { m: 'ground', c, s: 'ground', skip: 'XxZzy' }),
  );
}
/** a rectangle without some smaller ones, as rows of rectangles */
export function grid([x0, z0, x1, z1], less, fn) {
  const cut = (a, b, i) => [...new Set([a, b, ...less.flatMap((h) => [h[i], h[i + 2]])])].filter((v) => v >= a && v <= b).sort((p, q) => p - q), // prettier-ignore
    X = cut(x0, x1, 0),
    Z = cut(z0, z1, 1);
  for (let j = 0; j < Z.length - 1; j++) {
    let run = null;
    for (let i = 0; i < X.length - 1; i++) {
      const [x, z] = [(X[i] + X[i + 1]) / 2, (Z[j] + Z[j + 1]) / 2];
      if (less.some((h) => x > h[0] && x < h[2] && z > h[1] && z < h[3]))
        run && fn(run[0], Z[j], run[1], Z[j + 1]), (run = null); // prettier-ignore
      else run = run ? [run[0], X[i + 1]] : [X[i], X[i + 1]];
    }
    if (run) fn(run[0], Z[j], run[1], Z[j + 1]);
  }
}
/** a flat ceiling, solid. holes [x0, z0, x1, z1]: windows in it, each in a well with bars. area: only this part of the room */
export function ceiling(out, k, c, holes = [], o = {}) {
  const r = ROOMS[k],
    y = o.y || r.h,
    A = o.area || [r.x0 - T, r.z0 - T, r.x1 + T, r.z1 + T];
  grid(A, holes, (a, p, b, q) => out.poly([[a, y, p], [b, y, p], [b, y, q], [a, y, q]], W(c))); // prettier-ignore
  // a second one over it: with only one the sun draws a thin line along the top of the walls
  grid(A, holes, (a, p, b, q) => out.poly([[a, y + 0.24, q], [b, y + 0.24, q], [b, y + 0.24, p], [a, y + 0.24, p]], W(c))); // prettier-ignore
  out.hardBox([(A[0] + A[2]) / 2, y + 0.2, (A[1] + A[3]) / 2], [A[2] - A[0], 0.4, A[3] - A[1]], { s: 'house' });
  for (const h of holes) well(out, h, y, o.well || 0.5, o.inner || tone(c, 0.25), o.pane);
}
/** a window in a roof: the four sides of its well, and its bars */
export function well(out, [a, p, b, q], y, up, c, pane = 1.25) {
  const e = [(a + b) / 2, y + up / 2, (p + q) / 2],
    t = y + up;
  for (const [u, v] of [[[a, p], [b, p]], [[b, p], [b, q]], [[b, q], [a, q]], [[a, q], [a, p]]]) face(out, [[u[0], y, u[1]], [v[0], y, v[1]], [v[0], t, v[1]], [u[0], t, u[1]]], e, c); // prettier-ignore
  const B = (u, v) => out.rod(u, v, 0.04, { m: 'metal', c: '#f3e4da', s: null, seg: 4 }),
    n = max(1, round((b - a) / pane)),
    m = max(1, round((q - p) / pane));
  for (let i = 1; i < n; i++) B([a + ((b - a) * i) / n, t, p], [a + ((b - a) * i) / n, t, q]);
  for (let i = 1; i < m; i++) B([a, t, p + ((q - p) * i) / m], [b, t, p + ((q - p) * i) / m]);
}
/**
 * A vault over z -l to 0, half as wide as w, springing at y and rising r. Goes along z: turn it with in(). bands: how many along it, every other
 * one with glass in its crown (panes: how many of its 12 strips). ends: 1 closes both ends above y
 */
export function vault(out, { w, l, y, r, bands, panes = 4, c, c2, inner, ends = 1 }) {
  const n = 12,
    P = Array.from({ length: n + 1 }, (_, i) => [-w * cos((i * PI) / n), y + r * sin((i * PI) / n)]),
    eye = [0, y, -l / 2],
    k = l / bands,
    lo = (n - panes) / 2;
  for (let j = 0; j < bands; j++) {
    const z0 = -j * k, z1 = z0 - k, open = panes && j % 2 === 0, m = 0.2; // prettier-ignore
    for (let i = 0; i < n; i++) {
      const [a, b] = [P[i], P[i + 1]],
        q = (u, v) => face(out, [[a[0], a[1], u], [b[0], b[1], u], [b[0], b[1], v], [a[0], a[1], v]], eye, tone(open ? c : c2, i < n / 2 ? 0 : -0.07)); // prettier-ignore
      if (open && i >= lo && i < n - lo) q(z0, z0 - m), q(z1 + m, z1);
      else q(z0, z1);
    }
    if (open) {
      const [x0, a] = P[lo],
        t = y + r + 0.4,
        [p, q] = [z1 + m, z0 - m],
        e = [0, t - 0.2, (p + q) / 2];
      for (const x of [x0, -x0])
        face(
          out,
          [
            [x, a, p],
            [x, a, q],
            [x, t, q],
            [x, t, p],
          ],
          e,
          inner,
        );
      for (const z of [p, q]) for (let i = lo; i < n - lo; i++) face(out, [[...P[i], z], [...P[i + 1], z], [P[i + 1][0], t, z], [P[i][0], t, z]], e, inner); // prettier-ignore
      well(out, [x0, p, -x0, q], t, 0.02, inner);
    }
  }
  if (ends)
    for (const z of [T / 2, -l - T / 2])
      out.hardBox([0, y + r / 2 + 0.2, z], [2 * w + 0.5, r + 0.4, T], { s: 'house' });
  if (ends) for (const z of [0, -l]) for (let i = 0; i < n; i++) face(out, [[P[i][0], y, z], [P[i + 1][0], y, z], [...P[i + 1], z], [...P[i], z]].filter((p, h, L) => L.findIndex((q) => hypot(...p.map((v, g) => v - q[g])) < 1e-6) === h), [0, y, -l / 2], tone(c, -0.1)); // prettier-ignore
  for (let i = 0; i < n; i++) {
    const [a, b] = [P[i], P[i + 1]],
      d = [b[0] - a[0], b[1] - a[1]],
      m = hypot(...d);
    out.hardBox([(a[0] + b[0]) / 2 - (d[1] / m) * 0.26, (a[1] + b[1]) / 2 + (d[0] / m) * 0.26, -l / 2], [m + 0.24, 0.5, l], { s: 'house', roll: atan2(d[1], d[0]) }); // prettier-ignore
  }
}
/** a ceiling with round domes in it, each with an eye open to the sky. domes: { x, z, r, eye, top }, cells: one rectangle of the ceiling each */
export function domes(out, y, list, cells, c, c2) {
  const n = 24,
    at = (d, r, h, i) => [d.x + r * cos((i / n) * 2 * PI), h, d.z + r * sin((i / n) * 2 * PI)];
  list.forEach((d, j) => {
    const [x0, z0, x1, z1] = cells[j],
      // from the round edge out to the edge of the cell
      E = (i) => { const u = cos((i / n) * 2 * PI), v = sin((i / n) * 2 * PI), k = min(abs(u) < 1e-9 ? 1e9 : (u > 0 ? x1 - d.x : d.x - x0) / abs(u), abs(v) < 1e-9 ? 1e9 : (v > 0 ? z1 - d.z : d.z - z0) / abs(v)); return [d.x + u * k, y, d.z + v * k]; }, // prettier-ignore
      eye = [d.x, y - 4, d.z],
      K = 5,
      ringAt = (h) => { const a = (h / K) * (PI / 2 - 0.02), t = 1 - sin(a); return [d.eye + (d.r - d.eye) * (h === K ? 0 : cos(a)), y + 0.35 + (d.top - y - 0.35) * (1 - t)]; }; // prettier-ignore
    for (let i = 0; i < n; i++) {
      const [a, b] = [E(i), E(i + 1)],
        corner = [x0, x1].flatMap((x) => [z0, z1].map((z) => [x, y, z])).find((q) => abs(a[0] - b[0]) > 1e-6 && abs(a[2] - b[2]) > 1e-6 && ((abs(q[0] - a[0]) < 1e-6 && abs(q[2] - b[2]) < 1e-6) || (abs(q[0] - b[0]) < 1e-6 && abs(q[2] - a[2]) < 1e-6))); // prettier-ignore
      face(out, [at(d, d.r, y, i), a, b, at(d, d.r, y, i + 1)], eye, c);
      if (corner) face(out, [a, corner, b], eye, c);
      face(out, [at(d, d.r, y, i), at(d, d.r, y, i + 1), at(d, d.r, y + 0.35, i + 1), at(d, d.r, y + 0.35, i)], [d.x, y, d.z], tone(c, 0.3)); // prettier-ignore
      for (let h = 0; h < K; h++) {
        const [r0, y0] = ringAt(h), [r1, y1] = ringAt(h + 1); // prettier-ignore
        face(out, [at(d, r0, y0, i), at(d, r0, y0, i + 1), at(d, r1, y1, i + 1), at(d, r1, y1, i)], eye, tone(c2, (i % 3 ? 0 : -0.1) - h * 0.03)); // prettier-ignore
      }
      const [r1, y1] = ringAt(K);
      face(out, [at(d, r1, y1, i), at(d, r1, y1, i + 1), at(d, r1, y1 + 0.4, i + 1), at(d, r1, y1 + 0.4, i)], [d.x, y1, d.z], tone(c, 0.4)); // prettier-ignore
    }
    out.hardBox([(x0 + x1) / 2, d.top + 0.6, (z0 + z1) / 2], [x1 - x0, 0.4, z1 - z0], { s: 'house' });
    // the flat part round it: beyond the circle in the south and the north, and the corners
    for (const [a, b] of [[z0, d.z - d.r], [d.z + d.r, z1]]) out.hardBox([(x0 + x1) / 2, y + 0.2, (a + b) / 2], [x1 - x0, 0.4, b - a], { s: 'house' }); // prettier-ignore
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * 2 * PI;
      out.hardBox([d.x + cos(a) * (d.r + 1.02), y + 0.2, d.z + sin(a) * (d.r + 1.02)], [2, 0.4, 1.8], {
        yaw: -a,
        s: 'house',
      });
    }
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * 2 * PI,
        L = ((2 * PI * d.r) / n) * 1.15;
      out.hardBox([d.x + cos(a) * (d.r + 0.25), (y + d.top) / 2 + 0.2, d.z + sin(a) * (d.r + 0.25)], [0.5, d.top - y + 0.4, L], { yaw: -a, s: 'house' }); // prettier-ignore
    }
  });
}
/** an upper floor inside a room: a slab whose top is y, with a low stone wall along the edges named in rails: n s w e, each [from, to] or a list of them */
export function gallery(out, [x0, z0, x1, z1], c, rails = {}, o = {}) {
  const y = o.y || U,
    d = o.d || SLAB;
  out.span([x0, y - d, z0], [x1, y, z1], { m: 'wall', c, cap: o.top || tone(c, 0.2), s: 'deck', skip: o.skip || '' });
  for (const [k, L] of Object.entries(rails))
    for (const [a, b] of Array.isArray(L[0]) ? L : [L]) parapet(out, k === 'n' || k === 's' ? [a, k === 'n' ? z0 : z1, b, k === 'n' ? z0 : z1, k === 'n' ? 1 : -1] : [k === 'w' ? x0 : x1, a, k === 'w' ? x0 : x1, b, k === 'w' ? 1 : -1], y, o.rail || tone(c, 0.35)); // prettier-ignore
}
/** the low wall along an edge; what is left open can be climbed from below */
export function parapet(out, [x0, z0, x1, z1, s], y, c, h = 0.6) {
  const t = 0.22 * s;
  const [a, b] = x0 === x1 ? [[x0, z0], [x0 + t, z1]] : [[x0, z0], [x1, z0 + t]]; // prettier-ignore
  out.span([min(a[0], b[0]), y, min(a[1], b[1])], [max(a[0], b[0]), y + h, max(a[1], b[1])], { m: 'wall', c, cap: tone(c, 0.25), s: 'stone', skip: 'y' }); // prettier-ignore
}
/** an edge for the hands, from [x, z] to [x, z], which looks to the angle a: 0 is +z, PI / 2 is +x */
export const hold = (out, [x0, z0], [x1, z1], y, a) =>
  out.in(0, 0, 0, a, (q) => {
    const X = (x, z) => x * cos(a) - z * sin(a),
      Z = (x, z) => x * sin(a) + z * cos(a);
    holdOn(q, X(x0, z0), X(x1, z1), y, Z(x0, z0));
  });
export { rect, floorOn, W };
