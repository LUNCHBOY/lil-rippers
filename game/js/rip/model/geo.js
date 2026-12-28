// The modelling bench: shapes in, triangles out. No three.js and no DOM, so tests can weigh every part in plain node.
//
//   const s = new Soup();  s.push(T().move(0, 1, 0));  s.plate(poly([[0, 0, r], ..]), { .. });  s.pop();  s.finish()
//   finish() -> { position, normal, look }   look: slot of the palette, kind of surface (FLAG), and two numbers for that kind
// y is up. An outline is a list of [x, z] drawn as if from above with z going UP the page, so counterclockwise is what it looks like.
const { PI, sin, cos, abs, min, max, hypot, sqrt } = Math;
export const TAU = PI * 2;
/** what is drawn on a face: nothing, the paint pattern, an eye, a border between two colours */
export const FLAG = { plain: 0, pattern: 1, eye: 2, eyeR: 3, two: 4, stick: 5, smile: 6, mouth: 7, brow: 8, blush: 9 };

/** a place and a turn, chained like a canvas: T().move(..).turn('y', a).scale(..) */
class Turn {
  constructor(m = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]) {
    this.m = m; // three columns, then the place
  }
  by(n) {
    const a = this.m,
      o = [];
    for (let c = 0; c < 4; c++)
      for (let r = 0; r < 3; r++)
        o.push(a[r] * n[c * 3] + a[3 + r] * n[c * 3 + 1] + a[6 + r] * n[c * 3 + 2] + (c === 3 ? a[9 + r] : 0));
    return new Turn(o);
  }
  move(x = 0, y = 0, z = 0) {
    return this.by([1, 0, 0, 0, 1, 0, 0, 0, 1, x, y, z]);
  }
  scale(x = 1, y = x, z = x) {
    return this.by([x, 0, 0, 0, y, 0, 0, 0, z, 0, 0, 0]);
  }
  turn(axis, a) {
    const c = cos(a),
      s = sin(a);
    if (axis === 'x') return this.by([1, 0, 0, 0, c, s, 0, -s, c, 0, 0, 0]);
    if (axis === 'y') return this.by([c, 0, -s, 0, 1, 0, s, 0, c, 0, 0, 0]);
    return this.by([c, s, 0, -s, c, 0, 0, 0, 1, 0, 0, 0]);
  }
  at([x, y, z]) {
    const m = this.m;
    return [
      m[0] * x + m[3] * y + m[6] * z + m[9],
      m[1] * x + m[4] * y + m[7] * z + m[10],
      m[2] * x + m[5] * y + m[8] * z + m[11],
    ];
  }
  /** a direction: good for turns and even scales, close enough for the rest */
  way(v) {
    const m = this.m,
      o = this.at(v);
    return unit([o[0] - m[9], o[1] - m[10], o[2] - m[11]]);
  }
  get flips() {
    const m = this.m;
    return dot([m[0], m[1], m[2]], cross([m[3], m[4], m[5]], [m[6], m[7], m[8]])) < 0;
  }
  /** the way back, for shapes that are asked "how far am I" */
  back() {
    const m = this.m,
      a = [m[0], m[1], m[2]],
      b = [m[3], m[4], m[5]],
      c = [m[6], m[7], m[8]],
      d = dot(a, cross(b, c)),
      [p, q, r] = [cross(b, c), cross(c, a), cross(a, b)].map((v) => v.map((k) => k / d)),
      t = [m[9], m[10], m[11]];
    return new Turn([p[0], q[0], r[0], p[1], q[1], r[1], p[2], q[2], r[2], -dot(p, t), -dot(q, t), -dot(r, t)]);
  }
}
export const T = () => new Turn();
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a) => {
  const l = hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mad = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

// ---------------------------------------------------------------- outlines
export const area = (p) =>
  p.reduce((s, a, i) => s + a[0] * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * a[1], 0) / 2;
/** corners [x, z, radius] to a smooth outline, counterclockwise. step: the largest turn between two points */
export function poly(c, step = 0.3) {
  const n = c.length,
    o = [];
  for (let i = 0; i < n; i++) {
    const p = c[i],
      a = c[(i + n - 1) % n],
      b = c[(i + 1) % n],
      r = p[2] || 0;
    let ax = a[0] - p[0],
      ay = a[1] - p[1],
      bx = b[0] - p[0],
      by = b[1] - p[1];
    const la = hypot(ax, ay),
      lb = hypot(bx, by);
    (ax /= la), (ay /= la), (bx /= lb), (by /= lb);
    const half = Math.acos(max(-1, min(1, ax * bx + ay * by))) / 2,
      cut = r / Math.tan(half);
    if (!r || half > PI / 2 - 0.02) {
      o.push([p[0], p[1]]);
      continue;
    }
    const d = min(cut, la * 0.499, lb * 0.499),
      R = d * Math.tan(half),
      mx = ax + bx,
      my = ay + by,
      ml = hypot(mx, my),
      far = R / sin(half),
      cx = p[0] + (mx / ml) * far,
      cy = p[1] + (my / ml) * far,
      s = Math.atan2(p[1] + ay * d - cy, p[0] + ax * d - cx);
    let e = Math.atan2(p[1] + by * d - cy, p[0] + bx * d - cx) - s;
    while (e > PI) e -= TAU;
    while (e < -PI) e += TAU;
    const k = max(1, Math.ceil(abs(e) / step));
    for (let j = 0; j <= k; j++) o.push([cx + cos(s + (e * j) / k) * R, cy + sin(s + (e * j) / k) * R]);
  }
  const q = o.filter((p, i) => hypot(p[0] - o[(i + 1) % o.length][0], p[1] - o[(i + 1) % o.length][1]) > 1e-5);
  return area(q) < 0 ? q.reverse() : q;
}
/** a closed curve through points */
export function curve(c, per = 6) {
  const n = c.length,
    o = [];
  for (let i = 0; i < n; i++) {
    const [a, b, d, e] = [-1, 0, 1, 2].map((k) => c[(i + k + n) % n]);
    for (let j = 0; j < per; j++) {
      const t = j / per;
      o.push(
        [0, 1].map(
          (k) =>
            0.5 *
            (2 * b[k] +
              (d[k] - a[k]) * t +
              (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k]) * t * t +
              (3 * b[k] - a[k] - 3 * d[k] + e[k]) * t * t * t),
        ),
      );
    }
  }
  return area(o) < 0 ? o.reverse() : o;
}
/** an open line through points */
export function smooth(c, per = 4) {
  const o = [],
    at = (i) => c[max(0, min(c.length - 1, i))];
  for (let i = 0; i + 1 < c.length; i++)
    for (let j = 0; j < per; j++) {
      const t = j / per,
        [a, b, d, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      o.push([0, 1, 2].map((k) => 0.5 * (2 * b[k] + (d[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k]) * t * t + (3 * b[k] - a[k] - 3 * d[k] + e[k]) * t ** 3))); // prettier-ignore
    }
  o.push(c[c.length - 1]);
  return o;
}
export const circle = (r, n = 24, x = 0, y = 0) =>
  Array.from({ length: n }, (_, i) => [x + cos((i / n) * TAU) * r, y + sin((i / n) * TAU) * r]);
/** every point goes in by d, less where the shape is too slim for it: a thorn stays a thorn */
export function inset(p, d) {
  const n = p.length;
  if (!d) return p;
  const ways = p.map((q, i) => {
      const a = p[(i + n - 1) % n],
        b = p[(i + 1) % n],
        la = hypot(q[0] - a[0], q[1] - a[1]) || 1,
        lb = hypot(b[0] - q[0], b[1] - q[1]) || 1,
        n1 = [-(q[1] - a[1]) / la, (q[0] - a[0]) / la],
        n2 = [-(b[1] - q[1]) / lb, (b[0] - q[0]) / lb],
        k = max(0.3, 1 + n1[0] * n2[0] + n1[1] * n2[1]);
      return [(n1[0] + n2[0]) / k, (n1[1] + n2[1]) / k];
    }),
    room = p.map((q, i) => {
      // how far is the other side, looking in?
      const [x, y] = ways[i],
        l = hypot(x, y) || 1;
      let w = Infinity;
      for (let j = 0; j < n; j++) {
        const k = (j + 1) % n;
        if (j === i || k === i) continue;
        const ex = p[k][0] - p[j][0],
          ey = p[k][1] - p[j][1],
          det = (x * ey - y * ex) / l;
        if (abs(det) < 1e-12) continue;
        const rx = p[j][0] - q[0],
          ry = p[j][1] - q[1],
          t = (rx * ey - ry * ex) / det,
          u = (rx * (y / l) - ry * (x / l)) / det;
        if (t > 1e-7 && u >= -1e-6 && u <= 1 + 1e-6) w = min(w, t);
      }
      return w === Infinity ? 0 : w / l;
    });
  let dist = room.map((w) => min(d, w * 0.4));
  // then nothing may turn back on itself: if an edge comes out the wrong way round, both its ends go in less
  for (let pass = 0; pass < 40; pass++) {
    const o = p.map((q, i) => [q[0] + ways[i][0] * dist[i], q[1] + ways[i][1] * dist[i]]);
    let bad = 0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if ((o[j][0] - o[i][0]) * (p[j][0] - p[i][0]) + (o[j][1] - o[i][1]) * (p[j][1] - p[i][1]) < 0) {
        bad++;
        dist[i] *= 0.8;
        dist[j] *= 0.8;
      }
    }
    if (!bad) break;
  }
  return p.map((q, i) => [q[0] + ways[i][0] * dist[i], q[1] + ways[i][1] * dist[i]]);
}
/** the part of an outline on the left of a line through (x, y) going (dx, dy) */
function half(p, [x, y, dx, dy]) {
  const s = p.map((q) => {
      const v = dx * (q[1] - y) - dy * (q[0] - x);
      return abs(v) < 2e-5 ? 0 : v;
    }),
    o = [];
  p.forEach((a, i) => {
    const j = (i + 1) % p.length,
      b = p[j];
    if (s[i] >= 0) o.push(a);
    if (s[i] * s[j] < 0) {
      const t = s[i] / (s[i] - s[j]);
      o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  });
  return o;
}
/** triangles of an outline, as indices */
export function ears(p) {
  const v = p.map((_, i) => i),
    o = [],
    turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (let guard = p.length * p.length; v.length > 3 && guard--; ) {
    let best = -1,
      score = -Infinity;
    for (let i = 0; i < v.length; i++) {
      const [ia, ib, ic] = [v[(i + v.length - 1) % v.length], v[i], v[(i + 1) % v.length]],
        [a, b, c] = [p[ia], p[ib], p[ic]],
        t = turn(a, b, c);
      if (t < -1e-12) continue;
      if (
        v.some((k) => {
          if (k === ia || k === ib || k === ic) return false;
          const q = p[k];
          return turn(a, b, q) > 1e-12 && turn(b, c, q) > 1e-12 && turn(c, a, q) > 1e-12;
        })
      )
        continue;
      // the ear that is least of a splinter
      const w = -hypot(a[0] - c[0], a[1] - c[1]) + (t < 1e-12 ? 1 : 0);
      if (w > score) [best, score] = [i, w];
    }
    if (best < 0) break;
    o.push([v[(best + v.length - 1) % v.length], v[best], v[(best + 1) % v.length]]);
    v.splice(best, 1);
  }
  if (v.length === 3) o.push([...v]);
  return o;
}

// ---------------------------------------------------------------- triangles
export class Soup {
  constructor() {
    this.f = []; // [a, b, c, slot, flag, uvs or null, normals or null, group]
    this.t = [new Turn()];
    this.g = 0;
  }
  get now() {
    return this.t[this.t.length - 1];
  }
  push(t) {
    this.t.push(this.now.by(t.m));
    return this;
  }
  pop() {
    this.t.pop();
    return this;
  }
  /** f(i) n times, a turn further round each time */
  round(n, f, from = 0) {
    for (let i = 0; i < n; i++) {
      this.push(T().turn('y', from + (i / n) * TAU));
      f(i);
      this.pop();
    }
    return this;
  }
  /** twice: as it is, and in the mirror (x) */
  both(f) {
    f(1);
    this.push(T().scale(-1, 1, 1));
    f(-1);
    return this.pop();
  }
  /** what is drawn in here belongs to a shut mouth: it is gone while the mouth is open */
  shut(draw) {
    this.tag = FLAG.smile;
    draw();
    this.tag = 0;
  }
  tri(a, b, c, slot = 0, flag = 0, uv = null, nn = null) {
    flag ||= this.tag || 0;
    const t = this.now;
    let p = [t.at(a), t.at(b), t.at(c)],
      n = nn && nn.map((q) => t.way(q));
    if (t.flips) {
      p = [p[0], p[2], p[1]];
      uv = uv && [uv[0], uv[2], uv[1]];
      n = n && [n[0], n[2], n[1]];
    }
    this.f.push([...p, slot, flag, uv, n, this.g]);
  }
  quad(a, b, c, d, slot, flag) {
    // along the shorter diagonal
    if (hypot(...sub(a, c)) <= hypot(...sub(b, d))) {
      this.tri(a, b, c, slot, flag);
      this.tri(a, c, d, slot, flag);
    } else {
      this.tri(a, b, d, slot, flag);
      this.tri(b, c, d, slot, flag);
    }
  }
  /** an outline with thickness and clean cut edges.
   *  y0 y1 bottom and top, b bl how wide the edge is cut off above and below, h how high that cut is, top side edge low: slots,
   *  flag: what is drawn on the top, lift(x, z): how much higher the top is there, cuts: lines [x, z, dx, dz] along which the top folds,
   *  under(x, z): the same for the bottom */
  plate(p, o) {
    this.g++;
    const { y0 = 0, y1, b = 0.004, bl = 0, top = 0, lift = () => 0, cuts = [], under = () => 0 } = o,
      { side = top, edge = top, low = side, flag = 0, flags = 0, h = b } = o,
      up = (q, y) => [q[0], y + lift(q[0], q[1]), -q[1]],
      dn = (q, y) => [q[0], y + under(q[0], q[1]), -q[1]],
      n = p.length,
      t = inset(p, b),
      l = bl ? inset(p, bl) : p;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if (b) this.quad(up(p[i], y1 - h), up(p[j], y1 - h), up(t[j], y1), up(t[i], y1), edge);
      this.quad(dn(p[i], y0 + bl), dn(p[j], y0 + bl), up(p[j], y1 - h), up(p[i], y1 - h), side, flags);
      if (bl) this.quad(dn(l[i], y0), dn(l[j], y0), dn(p[j], y0 + bl), dn(p[i], y0 + bl), low);
    }
    let bits = [t];
    for (const c of cuts)
      bits = bits.flatMap((q) => [half(q, c), half(q, [c[0], c[1], -c[2], -c[3]])]).filter((q) => q.length > 2);
    for (const q of bits)
      for (const [a, d, c] of ears(q)) this.tri(up(q[a], y1), up(q[d], y1), up(q[c], y1), top, flag);
    if (o.shut !== false) for (const [a, d, c] of ears(l)) this.tri(dn(l[a], y0), dn(l[c], y0), dn(l[d], y0), low);
    return this;
  }
  /** a line [radius, y, slot, flag] turned round the middle, from the bottom up along the outside. The slot is of what comes after it */
  lathe(line, n = 32, wave = null) {
    this.g++;
    const at = ([r, y], i) => {
      const a = (i / n) * TAU,
        k = r * (wave ? wave(a) : 1);
      return [cos(a) * k, y, -sin(a) * k];
    };
    for (let j = 0; j + 1 < line.length; j++) {
      const p = line[j],
        q = line[j + 1];
      for (let i = 0; i < n; i++) {
        const [a, b, c, d] = [at(p, i), at(p, i + 1), at(q, i + 1), at(q, i)];
        if (p[0] < 1e-6) this.tri(a, c, d, p[2], p[3]);
        else if (q[0] < 1e-6) this.tri(a, b, c, p[2], p[3]);
        else this.quad(a, b, c, d, p[2], p[3]);
      }
    }
    return this;
  }
  ball(rx, ry = rx, rz = rx, slot = 0, nu = 16, nv = 10) {
    this.push(T().scale(rx, ry, rz));
    this.g++;
    const at = (i, j) => {
      const a = (i / nu) * TAU,
        b = (j / nv - 0.5) * PI;
      return [cos(b) * cos(a), sin(b), -cos(b) * sin(a)];
    };
    const own = (q) => q.map((v) => v.map((k, i) => k / [rx, ry, rz][i] ** 2)); // way() scales once more
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const [a, b, c, d] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
        if (j) this.tri(a, b, c, slot, 0, null, own([a, b, c]));
        if (j < nv - 1) this.tri(a, c, d, slot, 0, null, own([a, c, d]));
      }
    return this.pop();
  }
  /** a rope along points. r: thickness, or a function of 0..1. flat: how much thinner the other way */
  tube(pts, r, slot = 0, sides = 8, o = {}) {
    this.g++;
    const R = typeof r === 'function' ? r : () => r,
      n = pts.length,
      loop = !!o.loop,
      way = (i) => unit(sub(pts[loop ? (i + 1) % n : min(n - 1, i + 1)], pts[loop ? (i + n - 1) % n : max(0, i - 1)]));
    let u = o.up || (abs(way(0)[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]);
    const rings = [];
    for (let i = 0; i < n; i++) {
      const w = way(i);
      u = unit(sub(u, w.map((k) => k * dot(u, w)))); // prettier-ignore
      const v = cross(w, u),
        k = R(i / (n - 1), i);
      rings.push(
        Array.from({ length: sides }, (_, j) => {
          const a = ((j + (o.half ? 0.5 : 0)) / sides) * TAU;
          return mad(mad(pts[i], u, cos(a) * k * (o.flat ?? 1)), v, sin(a) * k);
        }),
      );
    }
    const pick = typeof slot === 'function' ? slot : () => slot;
    for (let i = 0; i < (loop ? n : n - 1); i++)
      for (let j = 0; j < sides; j++) {
        const A = rings[i],
          B = rings[(i + 1) % n],
          k = (j + 1) % sides;
        this.quad(A[j], A[k], B[k], B[j], pick(i, j), o.flag);
      }
    if (!loop)
      for (const [q, w] of [
        [rings[0], -1],
        [rings[n - 1], 1],
      ]) {
        const c = q.reduce((s, p) => mad(s, p, 1 / sides), [0, 0, 0]);
        for (let j = 0; j < sides; j++)
          if (w > 0) this.tri(c, q[j], q[(j + 1) % sides], pick(w > 0 ? n - 1 : 0, j), o.flag);
          else this.tri(c, q[(j + 1) % sides], q[j], pick(0, j), o.flag);
      }
    return this;
  }
  /** a box with cut edges, its middle at 0 */
  box(w, h, d, b = 0.004, slots = {}) {
    const k = typeof slots === 'number' ? { top: slots } : slots;
    this.plate(
      [
        [-w / 2, -d / 2],
        [w / 2, -d / 2],
        [w / 2, d / 2],
        [-w / 2, d / 2],
      ],
      { y0: -h / 2, y1: h / 2, b, bl: b, ...k },
    );
    return this;
  }
  /** two: [slot, (x, y, z) => above 0 where that second colour is]: one skin, two colours, a clean border
   *  the skin of a shape that is given as "how far am I from it": surface nets, then every corner is pulled onto the real surface */
  net(f, [x0, y0, z0, x1, y1, z1], h, slot = 0, two = null) {
    this.g++;
    const nx = Math.ceil((x1 - x0) / h) + 1,
      ny = Math.ceil((y1 - y0) / h) + 1,
      nz = Math.ceil((z1 - z0) / h) + 1,
      v = new Float32Array(nx * ny * nz),
      at = (i, j, k) => i + nx * (j + ny * k);
    for (let k = 0; k < nz; k++)
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[at(i, j, k)] = f(x0 + i * h, y0 + j * h, z0 + k * h);
    const cell = new Map(),
      P = [],
      N = [];
    for (let k = 0; k < nz - 1; k++)
      for (let j = 0; j < ny - 1; j++)
        for (let i = 0; i < nx - 1; i++) {
          let s = [0, 0, 0],
            c = 0;
          for (const [a, b] of EDGES) {
            const p = v[at(i + (a & 1), j + ((a >> 1) & 1), k + (a >> 2))],
              q = v[at(i + (b & 1), j + ((b >> 1) & 1), k + (b >> 2))];
            if (p < 0 === q < 0) continue;
            const t = p / (p - q);
            s[0] += (a & 1) + ((b & 1) - (a & 1)) * t;
            s[1] += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t;
            s[2] += (a >> 2) + ((b >> 2) - (a >> 2)) * t;
            c++;
          }
          if (!c) continue;
          let p = [x0 + (i + s[0] / c) * h, y0 + (j + s[1] / c) * h, z0 + (k + s[2] / c) * h],
            n;
          for (let q = 0; q < 2; q++) {
            n = slope(f, p, h * 0.05);
            const d = max(-h * 0.6, min(h * 0.6, f(...p) / (n[3] || 1)));
            p = mad(p, n, -d);
          }
          n = slope(f, p, h * 0.3);
          cell.set(at(i, j, k), P.length);
          P.push(p);
          N.push([n[0], n[1], n[2]]);
        }
    const put = (a, b, c, d, flip) => {
      const q = [a, b, c, d].map((k) => cell.get(k));
      if (q.some((k) => k === undefined)) return;
      const [A, B, C, D] = flip ? [q[0], q[3], q[2], q[1]] : q,
        uv = (i) => [max(-9, min(9, two[1](...P[i]))), two[0]],
        t = (i, j, k) =>
          this.tri(P[i], P[j], P[k], slot, two ? FLAG.two : 0, two && [uv(i), uv(j), uv(k)], [N[i], N[j], N[k]]);
      if (hypot(...sub(P[A], P[C])) < hypot(...sub(P[B], P[D]))) t(A, B, C), t(A, C, D);
      else t(A, B, D), t(B, C, D);
    };
    // an edge needs the cells before it in the two other directions only: the first row counts too
    for (let k = 0; k < nz - 1; k++)
      for (let j = 0; j < ny - 1; j++)
        for (let i = 0; i < nx - 1; i++) {
          const a = v[at(i, j, k)] < 0;
          if (j && k && a !== v[at(i + 1, j, k)] < 0) put(at(i, j - 1, k - 1), at(i, j, k - 1), at(i, j, k), at(i, j - 1, k), !a); // prettier-ignore
          if (i && k && a !== v[at(i, j + 1, k)] < 0) put(at(i - 1, j, k - 1), at(i - 1, j, k), at(i, j, k), at(i, j, k - 1), !a); // prettier-ignore
          if (i && j && a !== v[at(i, j, k + 1)] < 0) put(at(i - 1, j - 1, k), at(i, j - 1, k), at(i, j, k), at(i - 1, j, k), !a); // prettier-ignore
        }
    return this;
  }
  /** something painted or stuck on such a shape: an outline laid on its skin.
   *  way: which way from `from` to look for the skin, up: what is up in the drawing, lift: how thick, bulge: how much rounder in the middle
   *  It is thrown on the skin straight from in front. Where the shape is too slim for that (a mouth wider than the snout it sits on) the rays go
   *  past it and the drawing would hang in the air as torn sheets: there it is wrapped round the shape instead. wrap: true asks for that at once */
  decal(
    f,
    {
      from = [0, 0, 0],
      way,
      up = [0, 1, 0],
      out,
      lift = 0.02,
      bulge = 0,
      rings = 3,
      slot = 0,
      flag = 0,
      size = [1, 1],
      spin = 0,
      sink = 0.05,
      wrap = false,
    },
  ) {
    this.g++;
    const w = unit(way),
      hit = (p, d, far) => {
        let t = 0;
        for (let i = 0; i < 60; i++) {
          const e = f(p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t);
          if (abs(e) < 1e-4) break;
          t += e * 0.7;
          if (t > far) return far;
        }
        return max(0, t);
      },
      p0 = mad(mad(from, w, 3), w, -hit(mad(from, w, 3), [-w[0], -w[1], -w[2]], 3)),
      nn = slope(f, p0, 0.02),
      N = [nn[0], nn[1], nn[2]],
      Y0 = unit(sub(up, N.map((k) => k * dot(up, N)))), // prettier-ignore
      X0 = cross(Y0, N),
      X = unit(mad(X0.map((k) => k * cos(spin)), Y0, sin(spin))), // prettier-ignore
      Y = cross(N, X),
      down = N.map((k) => -k),
      n = out.length,
      uv = (q, r) => [q[0] * r, q[1] * r],
      rad = (j) => 1 - (1 - j / rings) ** 1.35,
      high = (r) => lift + bulge * sqrt(max(0, 1 - r * r)),
      lean = out.map(() => N); // which way is out at every point of the edge
    let R = [];
    for (let j = 0; j <= rings && !wrap; j++)
      R.push(
        out.map((q) => {
          const r = rad(j),
            a = mad(mad(mad(p0, X, q[0] * r * size[0]), Y, q[1] * r * size[1]), N, 0.35),
            t = hit(a, down, 0.95);
          if (t >= 0.95) wrap = true;
          return mad(a, N, high(r) - t);
        }),
      );
    if (wrap) {
      // from the middle outwards along the skin, in small steps, back onto it after each
      R = Array.from({ length: rings + 1 }, () => []);
      out.forEach((q, i) => {
        const go = mad(X.map((k) => k * q[0] * size[0]), Y, q[1] * size[1]), // prettier-ignore
          L = hypot(...go);
        let p = p0,
          o = N,
          d = unit(go);
        R[0].push(mad(p, o, high(0)));
        for (let j = 1; j <= rings; j++) {
          const far = L * (rad(j) - rad(j - 1)),
            k = Math.ceil(far / 0.03);
          for (let m = 0; m < k; m++) {
            p = mad(p, d, far / k);
            for (let c = 0; c < 2; c++) {
              const g = slope(f, p, 0.02);
              p = mad(p, g, -max(-0.05, min(0.05, f(...p) / (g[3] || 1))));
              o = [g[0], g[1], g[2]];
            }
            d = unit(mad(d, o, -dot(d, o)));
          }
          R[j].push(mad(p, o, high(rad(j))));
        }
        lean[i] = o;
      });
    }
    for (let j = 0; j < rings; j++)
      for (let i = 0; i < n; i++) {
        const k = (i + 1) % n,
          [a, b, c, d] = [R[j][i], R[j][k], R[j + 1][k], R[j + 1][i]],
          [ua, ub, uc, ud] = [uv(out[i], rad(j)), uv(out[k], rad(j)), uv(out[k], rad(j + 1)), uv(out[i], rad(j + 1))];
        this.tri(a, d, c, slot, flag, [ua, ud, uc]);
        if (j) this.tri(a, c, b, slot, flag, [ua, uc, ub]);
      }
    // the edge goes into the skin
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n,
        [a, b] = [R[rings][i], R[rings][k]],
        [c, d] = [mad(b, lean[k], -lift - sink), mad(a, lean[i], -lift - sink)],
        [ua, ub] = [uv(out[i], 1), uv(out[k], 1)];
      this.tri(a, d, c, slot, flag, [ua, ua, ub]);
      this.tri(a, c, b, slot, flag, [ua, ub, ub]);
    }
    return this;
  }
  /** every corner gets a normal: smooth where faces meet in less than `crease` degrees, sharp elsewhere */
  finish(crease = 33) {
    const F = this.f,
      n = F.length,
      cut = cos((crease * PI) / 180),
      position = new Float32Array(n * 9),
      normal = new Float32Array(n * 9),
      look = new Float32Array(n * 12),
      own = F.map(([a, b, c]) => cross(sub(b, a), sub(c, a))),
      dir = own.map(unit),
      near = new Map(),
      key = (p, g) => `${Math.round(p[0] * 2e4)},${Math.round(p[1] * 2e4)},${Math.round(p[2] * 2e4)},${g}`;
    F.forEach((f, i) => {
      if (!f[6])
        for (let c = 0; c < 3; c++) {
          const k = key(f[c], f[7]);
          (near.get(k) || near.set(k, []).get(k)).push(i);
        }
    });
    F.forEach((f, i) => {
      for (let c = 0; c < 3; c++) {
        position.set(f[c], i * 9 + c * 3);
        let s;
        if (f[6]) s = f[6][c];
        else {
          s = [0, 0, 0];
          for (const j of near.get(key(f[c], f[7]))) if (dot(dir[i], dir[j]) > cut) s = mad(s, own[j], 1);
          s = unit(s);
        }
        normal.set(s, i * 9 + c * 3);
        look.set([f[3], f[4], f[5]?.[c][0] || 0, f[5]?.[c][1] || 0], i * 12 + c * 4);
      }
    });
    return { position, normal, look, count: n };
  }
}
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]; // prettier-ignore
/** which way is out, and how steep */
export function slope(f, [x, y, z], e) {
  const g = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)],
    l = hypot(...g) || 1;
  return [g[0] / l, g[1] / l, g[2] / l, l / (2 * e)];
}

// ---------------------------------------------------------------- shapes that know how far you are
const mix = (a, b, t) => a + (b - a) * t,
  sat = (t) => max(0, min(1, t));
/** melted together, over k */
export const melt =
  (k, ...f) =>
  (x, y, z) => {
    let d = f[0](x, y, z);
    for (let i = 1; i < f.length; i++) {
      const e = f[i](x, y, z),
        h = sat(0.5 + (0.5 * (e - d)) / k);
      d = mix(e, d, h) - k * h * (1 - h);
    }
    return d;
  };
/** a without b, the border rounded over k */
export const carve = (k, a, b) => (x, y, z) => {
  const d = a(x, y, z),
    e = -b(x, y, z),
    h = sat(0.5 - (0.5 * (e - d)) / k);
  return mix(e, d, h) + k * h * (1 - h);
};
export const both = (k, a, b) => carve(k, a, (x, y, z) => -b(x, y, z));
export const egg =
  (x0, y0, z0, a, b = a, c = a) =>
  (x, y, z) => {
    const X = x - x0,
      Y = y - y0,
      Z = z - z0,
      p = hypot(X / a, Y / b, Z / c),
      q = hypot(X / (a * a), Y / (b * b), Z / (c * c));
    return q < 1e-6 ? -min(a, b, c) : (p * (p - 1)) / q;
  };
/** a rod from a to b, thick ra at one end and rb at the other */
export const rod = (a, b, ra, rb = ra) => {
  const d = sub(b, a),
    l = dot(d, d);
  return (x, y, z) => {
    const p = [x - a[0], y - a[1], z - a[2]],
      t = sat(dot(p, d) / l);
    return hypot(p[0] - d[0] * t, p[1] - d[1] * t, p[2] - d[2] * t) - mix(ra, rb, t);
  };
};
/** a rod through many points */
export const vine = (pts, r) => {
  const n = pts.length - 1,
    R = typeof r === 'function' ? r : () => r,
    q = pts.slice(1).map((p, i) => rod(pts[i], p, R(i / n), R((i + 1) / n)));
  return (x, y, z) => {
    let d = Infinity;
    for (const f of q) d = min(d, f(x, y, z));
    return d;
  };
};
export const slab = (x0, y0, z0, a, b, c, r) => (x, y, z) => {
  const X = abs(x - x0) - a + r,
    Y = abs(y - y0) - b + r,
    Z = abs(z - z0) - c + r;
  return hypot(max(X, 0), max(Y, 0), max(Z, 0)) + min(max(X, Y, Z), 0) - r;
};
/** the same on both sides */
export const twin = (f) => (x, y, z) => f(abs(x), y, z);
/** a shape moved and turned: placed(T().move(..), f) */
export const placed = (t, f) => {
  const m = t.back().m;
  return (x, y, z) =>
    f(
      m[0] * x + m[3] * y + m[6] * z + m[9],
      m[1] * x + m[4] * y + m[7] * z + m[10],
      m[2] * x + m[5] * y + m[8] * z + m[11],
    );
};
/** everything on one side of a flat cut */
export const wallAt = (n, d) => {
  const u = unit(n);
  return (x, y, z) => x * u[0] + y * u[1] + z * u[2] - d;
};
