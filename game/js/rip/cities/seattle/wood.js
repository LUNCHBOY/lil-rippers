// What people have built along the trail out of cedar, and the trees that lie: boards round the bowl, bridge, stairs, fences, logs to run along, drift.
// Pure, runs in node.
import { tone, mix, dice, flat, rect, floorOn, holdOn } from '../kit/draw.js';
import { groundAt as H, normalAt, FLIGHTS, SEA } from './ground.js';
import { DECK, LOGS, CEDAR, BRIDGE } from './plan.js';
import { C } from './look.js';
import { W, unit, sapling, fern, mushroom, sheet } from './trees.js';
const { sin, cos, PI, max, min, hypot, abs, sqrt, atan2, round } = Math,
  BOARDS = [C.board, C.board2, C.board3, C.board, C.board4],
  boardOf = (r, i = 0) => tone(BOARDS[(r() * 5) | 0], r.in(-0.08, 0.08) + i * 0);
/** a board from a to b [x, y of its upper side, z], w wide, h thick. o: s: solid */
export function board(out, a, b, w, h, c, o = {}) {
  const l = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
    yaw = atan2(b[0] - a[0], b[2] - a[2]),
    pitch = -Math.asin((b[1] - a[1]) / l);
  out.box([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - h / 2, (a[2] + b[2]) / 2], [w, h, l], { m: 'wall', c, s: null, yaw, pitch, cap: tone(c, 0.14), ...o }); // prettier-ignore
}
/** the round of old boards at the lookout. The bowl stands on it. Every board has its own grey, some have been mended with new ones */
export function deck(out) {
  const r = dice(12),
    R = DECK,
    n = 17,
    w = (2 * R) / n;
  for (let i = 0; i < n; i++) {
    const x0 = -R + i * w,
      x1 = x0 + w - 0.022,
      m = (x0 + x1) / 2,
      l = sqrt(max(0.05, R * R - m * m)),
      l0 = sqrt(max(0.02, R * R - x0 * x0)),
      l1 = sqrt(max(0.02, R * R - x1 * x1)),
      cut = i % 3 === 1 ? r.in(-1.4, 1.4) : i % 3 === 2 ? r.in(-0.6, 2.2) : null,
      parts = cut === null ? [[-1, 1]] : [[-1, cut / l - 0.004], [cut / l + 0.004, 1]]; // prettier-ignore
    for (const [a, b] of parts) {
      const c = r() < 0.1 ? C.cut : boardOf(r),
        p = (x, L, k) => [x, 0, k === -1 || k === 1 ? k * L : k * l];
      out.poly([p(x0, l0, b), p(x1, l1, b), p(x1, l1, a), p(x0, l0, a)], { m: 'ground', c, s: null });
      // two nails at each end
      for (const k of [a + 0.05, b - 0.05]) for (const x of [x0 + 0.07, x1 - 0.07]) if (abs(m) < R - 0.5) floorOn(out, rect(x - 0.012, k * l - 0.012, x + 0.012, k * l + 0.012), C.board4, 0.004); // prettier-ignore
      // the grain: one long darker streak
      if (r() < 0.6) floorOn(out, [[m - 0.02, l * (a + (b - a) * 0.1)], [m + 0.03, l * (a + (b - a) * 0.45)], [m + 0.01, l * (a + (b - a) * 0.85)], [m - 0.03, l * (a + (b - a) * 0.6)]], tone(c, -0.12), 0.003); // prettier-ignore
    }
  }
  // its edge: a hoop of split cedar, dark under it
  for (let i = 0; i < 40; i++) {
    const [a, b] = [(i / 40) * 2 * PI, ((i + 1) / 40) * 2 * PI],
      p = (t, q, y) => [cos(t) * q, y, sin(t) * q];
    out.poly([p(b, R, -0.28), p(a, R, -0.28), p(a, R, 0), p(b, R, 0)], W(i % 5 ? C.board4 : C.board2));
    out.poly([p(a, R - 0.4, -0.018), p(b, R - 0.4, -0.018), p(b, R, -0.018), p(a, R, -0.018)].reverse(), { m: 'ground', c: '#4c3a44', s: null }); // prettier-ignore
  }
  floorOn(
    out,
    Array.from({ length: 32 }, (_, i) => [cos((i / 32) * 2 * PI) * (R - 0.3), sin((i / 32) * 2 * PI) * (R - 0.3)]),
    '#4c3a44',
    -0.03,
  );
  // A cedar step round the foot of the public bowl, with a narrow brass lip. Open in the middle and lower than the floor of the bowl (4 cm):
  // what stands inside the bowl covers the battle. tools/arena-view.mjs looks for it.
  out.lathe(
    [0, 0, 0],
    [
      [1.24, 0],
      [1.24, 0.022, '#cf9961'],
      [1.2, 0.032],
      [0.95, 0.032],
    ],
    W(C.board4, { seg: 40 }),
  );
  out.hard({ t: 'cyl', c: out.P(0, -0.25, 0), r: R, h: 0.25 }, { s: 'deck' });
}
/** split posts with two rails, a [x, z] to [x, z] list. o: h, c, one: only one rail */
export function fence(out, pts, o = {}) {
  const r = dice((o.seed || 1) + pts[0][0]),
    h = o.h || 0.95,
    L = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b] = [pts[i], pts[i + 1]],
      n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / 1.9));
    for (let k = 0; k < n; k++) L.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  L.push(pts.at(-1));
  const P = L.map(([x, z]) => [x, o.y ?? H(x, z), z]);
  P.forEach(([x, y, z], i) => {
    const c = boardOf(r),
      q = r.in(-0.05, 0.05);
    out.box([x, y + h / 2 - 0.1, z], [0.13, h + 0.2, 0.11], { ...W(c), yaw: r.in(-0.4, 0.4), roll: q, cap: C.moss });
    if (i === P.length - 1) return;
    const e = P[i + 1];
    for (const k of o.one ? [0.8] : [0.42, 0.82]) {
      const a = [x, y + h * k + r.in(-0.03, 0.03), z],
        b = [e[0], e[1] + h * k + r.in(-0.03, 0.03), e[2]];
      out.rod(a, b, 0.055, W(boardOf(r), { seg: 5, r2: 0.045 }));
    }
    const l = hypot(e[0] - x, e[2] - z);
    out.hardBox([(x + e[0]) / 2, (y + e[1]) / 2 + h / 2 - 0.05, (z + e[2]) / 2], [0.12, h, l], { s: 'wood', yaw: atan2(e[0] - x, e[2] - z), pitch: -Math.asin((e[1] - y) / hypot(l, e[1] - y)), d: 1 }); // prettier-ignore
  });
}
/** boards across a line of points [x, y, z], a walk over something wet. w: half its width, step: from board to board */
function planks(out, pts, w, seed, o = {}) {
  const r = dice(seed),
    step = o.step || 0.27;
  let left = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b] = [pts[i], pts[i + 1]],
      l = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      yaw = atan2(b[0] - a[0], b[2] - a[2]),
      [nx, nz] = [cos(yaw), -sin(yaw)];
    for (let s = left; s < l; s += step) {
      const t = s / l,
        c = [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t),
        q = w + r.in(-0.05, 0.07),
        y = c[1] + r.in(-0.006, 0.006);
      board(out, [c[0] - nx * q, y, c[2] - nz * q], [c[0] + nx * q, y, c[2] + nz * q], step - 0.03, 0.05, r() < 0.07 ? C.cut : boardOf(r), { skip: 'y' }); // prettier-ignore
      left = s + step - l;
    }
    for (const e of [-1, 1]) board(out, [a[0] + nx * e * (w - 0.15), a[1] - 0.05, a[2] + nz * e * (w - 0.15)], [b[0] + nx * e * (w - 0.15), b[1] - 0.05, b[2] + nz * e * (w - 0.15)], 0.1, 0.16, C.board4, { cap: undefined }); // prettier-ignore
    out.hardBox([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.06, (a[2] + b[2]) / 2], [w * 2, 0.12, l + 0.02], { s: 'deck', yaw, pitch: -Math.asin((b[1] - a[1]) / l) }); // prettier-ignore
  }
}
/** the bridge over the creek: two whole trunks, boards on them, rails of peeled poles, and moss on everything that nobody touches */
export function bridge(out) {
  const a = [BRIDGE.a[0], 0, BRIDGE.a[1]],
    b = [BRIDGE.b[0], 0, BRIDGE.b[1]],
    up = BRIDGE.up,
    at = (t, k = 0) => {
      const yaw = atan2(b[0] - a[0], b[2] - a[2]);
      return [a[0] + (b[0] - a[0]) * t + cos(yaw) * k, up(t), a[2] + (b[2] - a[2]) * t - sin(yaw) * k];
    },
    n = 6,
    L = Array.from({ length: n + 1 }, (_, i) => at(i / n));
  planks(out, L, BRIDGE.w, 5);
  for (const k of [-0.62, 0.62])
    for (let i = 0; i < n; i++) {
      const p = at(i / n, k), q = at((i + 1) / n, k); // prettier-ignore
      out.rod(
        [p[0], p[1] - 0.36, p[2]],
        [q[0], q[1] - 0.36, q[2]],
        0.21,
        W(i % 2 ? C.cedar2 : C.cedar, { seg: 8, open: 1 }),
      );
      out.rod(
        [p[0], p[1] - 0.27, p[2]],
        [q[0], q[1] - 0.27, q[2]],
        0.15,
        W(i % 3 ? C.moss : C.moss3, { seg: 7, open: 1 }),
      );
    }
  for (const k of [-0.98, 0.98]) {
    for (let i = 0; i <= n; i++) {
      const p = at(i / n, k);
      out.rod(
        [p[0], p[1] - 0.45, p[2]],
        [p[0], p[1] + 0.96, p[2]],
        0.055,
        W(i % 2 ? C.board : C.board3, { seg: 6, r2: 0.05 }),
      );
      out.ball([p[0], p[1] + 0.97, p[2]], 0.06, W(C.moss2, { seg: 6, rings: 4 }));
      if (i === n) continue;
      const q = at((i + 1) / n, k);
      out.rod([p[0], p[1] + 0.86, p[2]], [q[0], q[1] + 0.86, q[2]], 0.045, W(C.board3, { seg: 6 }));
      out.rod([p[0], p[1] + 0.12, p[2]], [q[0], q[1] + 0.76, q[2]], 0.028, W(C.board, { seg: 5, open: 1 }));
      out.rod([p[0], p[1] + 0.76, p[2]], [q[0], q[1] + 0.12, q[2]], 0.028, W(C.board, { seg: 5, open: 1 }));
      out.hardBox([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + 0.43, (p[2] + q[2]) / 2], [0.1, 0.92, hypot(q[0] - p[0], q[2] - p[2])], { s: 'wood', yaw: atan2(q[0] - p[0], q[2] - p[2]), d: 1 }); // prettier-ignore
    }
  }
}
/** the stairs down the bluff: logs with a flat top, laid into the clay, a rope from post to post */
export function flights(out) {
  const r = dice(31);
  for (const [f, { a, b, w }] of FLIGHTS.entries()) {
    const [dx, dz] = [b[0] - a[0], b[1] - a[1]],
      l = hypot(dx, dz),
      yaw = atan2(dx, dz),
      drop = a[2] - b[2],
      n = round(drop / 0.2),
      N = [cos(yaw), -sin(yaw)],
      at = (t, k = 0) => [a[0] + dx * t + N[0] * k, a[1] + dz * t + N[1] * k];
    for (let i = 0; i < n; i++) {
      const t0 = i / n,
        t1 = (i + 1) / n,
        y = a[2] - (drop * (i + 1)) / n,
        [x, z] = at((t0 + t1) / 2),
        c = boardOf(r);
      // earth behind, the log in front
      out.box([x, y - 0.3, z], [w * 2, 0.6, l / n + 0.01], {
        ...W(C.path),
        yaw,
        cap: i % 3 ? C.path : C.path2,
        s: 'deck',
        skip: 'y',
      });
      const [p, q] = [at(t1, -w - 0.08), at(t1, w + 0.08)];
      out.rod([p[0], y - 0.075, p[1]], [q[0], y - 0.075, q[1]], 0.085, W(c, { seg: 7 }));
    }
    for (const k of f ? [-w - 0.12, w + 0.12] : [-w - 0.12, w + 0.12]) {
      let was = null;
      for (let i = 0; i <= 5; i++) {
        const [x, z] = at(i / 5, k),
          y = a[2] - (drop * i) / 5;
        out.rod([x, y - 0.5, z], [x, y + 0.95, z], 0.06, W(boardOf(r), { seg: 6, r2: 0.05 }));
        if (was)
          for (let j = 0; j < 4; j++) {
            const e = (t) => [
              was[0] + (x - was[0]) * t,
              was[1] + (y - was[1]) * t + 0.84 - 0.18 * 4 * t * (1 - t),
              was[2] + (z - was[2]) * t,
            ];
            out.rod(e(j / 4), e((j + 1) / 4), 0.026, W(C.rope, { seg: 5, open: 1 }));
          }
        was = [x, y, z];
      }
      const m = at(0.5, k);
      // The rope hangs below a smooth handrail, where feet can also balance.
      out.box(
        [m[0], a[2] - drop / 2 + 0.87, m[1]],
        [0.126, 0.094, hypot(l, drop)],
        W(C.board3, { yaw, pitch: Math.asin(drop / hypot(l, drop)) }),
      );
      out.hardBox([m[0], a[2] - drop / 2 + 0.35, m[1]], [0.1, 0.95, hypot(l, drop)], { s: 'wood', yaw, pitch: Math.asin(drop / hypot(l, drop)), d: 1 }); // prettier-ignore
    }
  }
}
/** a tree that lies. a, b: [x, y of its middle, z], r: radius at a and b. o: bark, moss 0..1, solid, ends: colour of the cut wood, n */
export function log(out, a, b, ra, rb, o = {}) {
  const R = dice((o.seed || 1) + a[0] + b[2]),
    n = o.n || 10,
    seg = o.seg || max(2, round(hypot(b[0] - a[0], b[2] - a[2]) / 2.2)),
    d = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]),
    s = unit([d[2], 0, -d[0]]),
    u = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]],
    K = o.c || [C.fir, C.fir3, C.fir2],
    cols = Array.from({ length: n }, () => R.of(K)),
    P = (t, i) => {
      const e = (i / n) * 2 * PI,
        q = (ra + (rb - ra) * t) * (1 + 0.05 * sin(i * 2.6 + t * 9) * (o.rough ?? 1));
      return [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t + (s[k] * sin(e) + u[k] * cos(e)) * q);
    };
  for (let j = 0; j < seg; j++)
    for (let i = 0; i < n; i++) {
      const [t0, t1] = [j / seg, (j + 1) / seg],
        top = cos(((i + 0.5) / n) * 2 * PI) * Math.sign(u[1] || 1),
        green = top + R.in(-0.35, 0.35) > 1.15 - (o.moss ?? 0.6);
      let c = cols[i];
      if (green) c = R() < 0.35 ? C.moss2 : top > 0.75 ? C.moss : C.moss3;
      out.poly([P(t0, i), P(t1, i), P(t1, i + 1), P(t0, i + 1)], W(c));
    }
  for (const [t, f] of [
    [0, 1],
    [1, -1],
  ]) {
    const q = Array.from({ length: n }, (_, i) => P(t, i)),
      m = [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t);
    out.poly(f > 0 ? q : [...q].reverse(), W(o.ends || C.cut));
    // rings of its years
    for (const [k, c] of [
      [0.72, tone(o.ends || C.cut, -0.14)],
      [0.5, o.ends || C.cut],
      [0.28, tone(o.ends || C.cut, -0.18)],
    ]) {
      const e = q.map((p) => p.map((v, j) => m[j] + (v - m[j]) * k - d[j] * f * 0.01 * (1.4 - k)));
      out.poly(f > 0 ? e : e.reverse(), { m: 'mark', c, s: null });
    }
  }
  if (o.solid !== 0) out.hard({ t: 'rod', a: out.P(...a), b: out.P(...b), r: o.shaft ?? max(ra, rb) * 0.985, c: out.P(...a.map((v, k) => (v + b[k]) / 2)), h: a.map((v, k) => abs(v - b[k]) / 2 + max(ra, rb)) }, { s: 'log' }); // prettier-ignore
  return {
    at: (t, up = 0) => [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t + (k === 1 ? ra + (rb - ra) * t + up : 0)),
    P,
  };
}
/** the underside of a tree that has fallen: a disc of roots and earth. n: which way it looks */
export function roots(out, [x, y, z], r, yaw, seed = 1, c = [C.fir2, C.fir, '#7d5a52']) {
  const R = dice(seed + x);
  out.in(x, y, z, yaw, (q) => {
    q.lathe([0, 0, -0.1], [[0, 0], [r * 0.52, 0.06], [r * 0.5, 0.3], [r * 0.3, 0.55]], W(tone(c[0], -0.3), { seg: 9, tilt: [0, PI / 2, 0], flat: 1 })); // prettier-ignore
    for (let i = 0; i < 15; i++) {
      const a = (i / 15) * 2 * PI + R.in(-0.15, 0.15),
        l = r * R.in(0.6, 0.95),
        b = a + R.in(-0.9, 0.9),
        e = b + R.in(-0.8, 0.8),
        k = R.of(c),
        m = [cos(a) * l * 0.55, sin(a) * l * 0.55, R.in(0.12, 0.3)],
        g = [m[0] + cos(b) * l * 0.34, m[1] + sin(b) * l * 0.34, m[2] + R.in(-0.2, 0.05)];
      q.rod([cos(a) * r * 0.1, sin(a) * r * 0.1, 0.12], m, r * 0.15, W(k, { r2: r * 0.1, seg: 6, open: 1 }));
      q.rod(m, g, r * 0.1, W(k, { r2: r * 0.06, seg: 6, open: 1 }));
      q.rod(
        g,
        [g[0] + cos(e) * l * 0.26, g[1] + sin(e) * l * 0.26, g[2] - R.in(0.05, 0.2)],
        r * 0.06,
        W(k, { r2: r * 0.022, seg: 5 }),
      );
    }
    for (let i = 0; i < 6; i++) { const a = R() * 6.28, l = r * R.in(0.2, 0.6); q.poly([[cos(a) * l - 0.13, sin(a) * l, 0.33], [cos(a) * l, sin(a) * l - R.in(0.2, 0.5), 0.34], [cos(a) * l + 0.13, sin(a) * l + 0.03, 0.33]], { m: 'leaf', c: i % 2 ? C.moss : C.moss2, s: null }); } // prettier-ignore
    // The root ball lies on its side at the broken end of the trunk.
    const radius = r * 0.42;
    q.hard(
      {
        t: 'rod',
        a: q.P(0, 0, 0.04),
        b: q.P(0, 0, 0.23),
        c: q.P(0, 0, 0.135),
        r: radius,
        h: [radius + 0.1, radius, radius + 0.1],
      },
      { s: 'log' },
    );
  });
}
/** a rock with moss on its back */
export function rock(out, x, y, z, [rx, ry, rz], o = {}) {
  const R = dice((o.seed || 1) + x * 1.3 + z),
    n = o.n || 7,
    tiers = [[1.0, -0.3], [1.02, 0.28], [0.74, 0.76], [0.3, 1]], // prettier-ignore
    turn = R() * 6,
    c = o.c || C.stone,
    ring = tiers.map(([k, h], j) => Array.from({ length: n }, (_, i) => {
      const a = (i / n) * 2 * PI + turn, q = k * R.in(0.84, 1.1);
      return [x + sin(a) * rx * q, y + ry * (h + (j === 3 ? 0 : R.in(-0.07, 0.07))), z + cos(a) * rz * q];
    })), // prettier-ignore
    face = (p, k, m) => out.poly(p, W(m > (o.moss ?? 0.55) ? (R() < 0.3 ? C.moss2 : C.moss) : k));
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < n; i++) {
      const e = (i + 1) % n,
        k = tone([c, C.stone2, tone(c, 0.12)][(i * 2 + j) % 3], R.in(-0.08, 0.08)),
        m = j / 2.4 + R.in(-0.2, 0.2);
      face([ring[j][i], ring[j][e], ring[j + 1][e]], k, m),
        face([ring[j][i], ring[j + 1][e], ring[j + 1][i]], k, m - 0.05);
    }
  out.poly(ring[3], W(o.moss === 9 ? tone(c, 0.2) : C.moss));
  if (o.solid !== 0) {
    const v = ring.flat(),
      ix = [];
    for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) { const e = (i + 1) % n; ix.push(j * n + i, j * n + e, (j + 1) * n + e, j * n + i, (j + 1) * n + e, (j + 1) * n + i); } // prettier-ignore
    for (let i = 1; i < n - 1; i++) ix.push(3 * n, 3 * n + i, 3 * n + i + 1);
    out.skin(v, ix, { s: 'stone' });
  }
}
/** the fallen giant over the ravine, and the log beside the trail that feeds a row of small trees */
export function giants(out) {
  const { giant: g, nurse: n } = LOGS,
    L = log(out, g.a, g.b, ...g.r, { moss: 0.62, seed: 4, n: 13 });
  // The snapped crown slopes down to the creek. After a slip one can
  // climb it back to the east bank and get straight onto the giant again.
  const escape = log(out, [16.1, -4.5, 7.6], [21.1, 0.12, 11.1], 0.62, 0.48, { moss: 0.46, seed: 14 });
  for (const t of [0.22, 0.54, 0.8]) {
    const p = escape.at(t, -0.28);
    fern(out, p[0] + 0.26, p[1], p[2] - 0.25, 0.38, { n: 6, fine: 1 });
  }
  roots(out, [g.a[0] - 0.55, g.a[1] + 0.5, g.a[2] - 0.2], 2.0, -PI / 2 + 0.36, 3);
  for (const [t, k] of [[0.18, 0.55], [0.86, 0.5]]) { const p = L.at(t); fern(out, p[0] - 0.36, p[1] - 0.22, p[2] + 0.72, k, { n: 6, fine: 1 }); } // prettier-ignore
  // broken off boughs one has to step round
  for (const [t, a, l] of [[0.3, 1.9, 1.0], [0.62, 4.6, 1.3], [0.78, 1.6, 0.8]]) { const p = L.at(t, -0.5); out.rod([p[0], p[1], p[2]], [p[0] + sin(a) * l * 0.4, p[1] - 0.25, p[2] + cos(a) * l * 1.1], 0.09, W(C.fir2, { r2: 0.04, seg: 6 })); } // prettier-ignore
  const N = log(out, n.a, n.b, ...n.r, { moss: 0.95, seed: 8, shaft: 0.66, n: 12, c: [C.cedar2, C.cedar, C.fir2] });
  for (const [t, h, s] of [[0.1, 1.5, 3], [0.24, 2.3, 5], [0.33, 0.9, 7], [0.9, 1.7, 9], [0.97, 1.1, 2]]) { const p = N.at(t, -0.04); sapling(out, p[0], p[1], p[2] + (t > 0.5 ? 0.25 : -0.28), h, s); } // prettier-ignore
  for (const [t, c, k] of [[0.42, '#f3e6cc', 0.13], [0.45, '#f3e6cc', 0.09], [0.6, C.maple3, 0.12], [0.63, C.maple3, 0.16], [0.655, C.maple3, 0.09]]) { const p = N.at(t); mushroom(out, p[0], p[1] - 0.06, p[2] + 0.3, k, c); } // prettier-ignore
  // shelves of fungus on its side
  for (const [t, y] of [[0.5, 0.05], [0.53, -0.12], [0.56, 0.12], [0.72, 0]]) { const p = N.at(t, -0.62 + y); out.lathe([p[0], p[1], p[2] + 0.62], [[0.02, -0.05], [0.2, 0, '#e8a35c'], [0.17, 0.05, '#c9743f'], [0, 0.07]], W('#c9743f', { seg: 10 })); } // prettier-ignore
}
/** what the sea has brought: whole trunks, silver, without bark, in heaps along the foot of the bluff */
export const DRIFT = [
  [[-16.5, -15.9], [-7.6, -17.2], 0.44, 0.36],
  [[-3.4, -16.2], [3.6, -15.6], 0.46, 0.38],
  [[5.2, -16.6], [12.6, -17.3], 0.42, 0.3],
  [[-10.6, -22.4], [-5.4, -23.4], 0.45, 0.35],
  [[1.2, -23.2], [6.4, -22.3], 0.44, 0.35],
  [[-28.4, -18.4], [-24.2, -23.6], 0.5, 0.4],
  [[13.6, -21.8], [16.9, -23.2], 0.26, 0.2],
  // Drift piled against the long trunks. Go over the crosspieces for
  // the direct run, or loop inland on the clear trail past the fire.
  [[-11.4, -21.1], [-10.2, -22.7], 0.42, 0.32],
  [[1.5, -23.4], [0.85, -21.7], 0.4, 0.3],
];
export function drift(out) {
  const S = [C.drift, C.drift2, C.drift3, C.drift];
  DRIFT.forEach(([a, b, ra, rb], i) => {
    const y = ([x, z], r) => H(x, z) + r * 0.72;
    log(out, [a[0], y(a, ra), a[1]], [b[0], y(b, rb), b[1]], ra, rb, {
      c: S,
      moss: -1,
      ends: '#c9a98e',
      seed: i + 2,
      n: 9,
      seg: 3,
    });
    if (i % 2 === 0) roots(out, [a[0], y(a, ra) + 0.15, a[1]], ra * 2.4, atan2(a[0] - b[0], a[1] - b[1]), i + 1, S);
  });
  // small stuff between them
  const r = dice(9);
  for (let i = 0; i < 44; i++) {
    const x = r.in(-30, 17),
      z = r() < 0.6 ? r.in(-18.2, -15.6) : r.in(-24.4, -22.6),
      a = r() * 6.28,
      l = r.in(0.3, 1.1),
      q = r.in(0.025, 0.07);
    if ((x < -19 && z > -19.5) || (x > 8 && x < 13.5 && z < -22)) continue;
    const e = (k) => [x + sin(a) * l * k, H(x + sin(a) * l * k, z + cos(a) * l * k) + q, z + cos(a) * l * k];
    out.rod(e(-1), e(1), q, W(r.of(S), { r2: q * 0.6, seg: 5, open: 1 }));
  }
}
/** a boom of logs chained to each other, over the whole bay: the end of the shallow water */
export function boom(out) {
  const r = dice(3);
  for (let x = -33.6, i = 0; x < 33.6; i++) {
    const l = r.in(6.6, 8.6),
      z = -29.5 + 0.3 * sin(i * 2.1),
      z1 = -29.5 + 0.3 * sin((i + 1) * 2.1),
      q = r.in(0.34, 0.44),
      x1 = min(33.6, x + l);
    log(out, [x, SEA + 0.08, z], [x1 - 0.3, SEA + 0.08, z1], q, q * 0.9, { c: [C.drift3, C.board4, C.drift2], moss: 0.3, ends: '#b99a86', seed: i, n: 8, seg: 2 }); // prettier-ignore
    if (x1 < 33) out.rod([x1 - 0.34, SEA + 0.36, z1], [x1 + 0.1, SEA + 0.36, z1], 0.05, W('#b5604a', { seg: 5 }));
    x = x1;
  }
  // The gangway crosses the boom. Its top stays below the boards.
  out.hardBox([0, SEA + 0.08, -29.7], [68, 0.76, 0.5], { s: 'log', d: 1 });
}
/** steps of split cedar that go up round the big tree, the platform under its lowest boughs, somebody's rope and thermos, bird houses */
export const STEPS = (() => {
  const L = [],
    { x, z, r, deck } = CEDAR,
    y0 = 2.25,
    n = 17;
  for (let i = 0; i < n; i++) {
    const a = 2.1 - i * 0.238,
      q = r + 0.95;
    L.push({ x: x + sin(a) * q, z: z + cos(a) * q, y: y0 + 0.42 + ((deck - 0.45 - y0 - 0.42) * i) / (n - 1), a });
  }
  return L;
})();
export function climb(out) {
  const { x, z, r, deck: D } = CEDAR,
    R = dice(6);
  for (const [i, s] of STEPS.entries()) {
    const c = i % 4 ? boardOf(R) : C.cut;
    out.box([s.x, s.y - 0.06, s.z], [0.95, 0.12, 1.45], { ...W(c), yaw: s.a, cap: tone(c, 0.16), s: 'deck' });
    // a brace down to the bark
    out.rod([x + sin(s.a) * (r + 1.45), s.y - 0.12, z + cos(s.a) * (r + 1.45)], [x + sin(s.a) * (r - 0.1), s.y - 0.95, z + cos(s.a) * (r - 0.1)], 0.055, W(C.board4, { seg: 5, open: 1 })); // prettier-ignore
  }
  // the platform: a half round that looks over the trail to the water
  const q = r + 2.5,
    a0 = STEPS.at(-1).a - 0.42,
    a1 = a0 - 3.1,
    n = 11;
  for (let i = 0; i < n; i++) {
    const [a, b] = [a0 + ((a1 - a0) * i) / n, a0 + ((a1 - a0) * (i + 1)) / n],
      p = (t, l, y = D) => [x + sin(t) * l, y, z + cos(t) * l],
      c = boardOf(R);
    out.poly([p(b, r - 0.3), p(b, q), p(a, q), p(a, r - 0.3)].reverse(), {
      m: 'wall',
      c,
      s: null,
      two: 1,
      back: C.board4,
    });
    out.poly([p(b, q, D - 0.14), p(a, q, D - 0.14), p(a, q), p(b, q)].reverse(), W(tone(c, -0.1), { two: 1 }));
    out.skin([p(a, r - 0.4), p(a, q), p(b, q), p(b, r - 0.4), p(a, r - 0.4, D - 0.14), p(a, q, D - 0.14), p(b, q, D - 0.14), p(b, r - 0.4, D - 0.14)], [0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 1, 5, 6, 1, 6, 2, 0, 4, 5, 0, 5, 1, 2, 6, 7, 2, 7, 3], { s: 'deck' }); // prettier-ignore
    if (i % 2 === 0) out.rod(p(a, q - 0.2, D - 0.14), p(a, r * 0.8, D - 1.7), 0.09, W(C.cedar2, { seg: 6, open: 1 }));
    // the rail: poles and rope, open where the steps come up
    out.rod(p(a, q - 0.07), p(a, q - 0.07, D + 1.0), 0.05, W(boardOf(R), { seg: 6 }));
    for (const h of [0.5, 0.95])
      out.rod(p(a, q - 0.07, D + h), p(b, q - 0.07, D + h), 0.026, W(C.rope, { seg: 5, open: 1 }));
    const m = p((a + b) / 2, q - 0.05, D + 0.5);
    out.hardBox(m, [2 * q * sin((a0 - a1) / n / 2) + 0.04, 1.0, 0.1], { s: 'wood', yaw: (a + b) / 2, d: 1 });
  }
  const p = (t, l, y = D) => [x + sin(t) * l, y, z + cos(t) * l],
    e = p(a1, q - 0.07);
  out.rod(e, [e[0], D + 1, e[2]], 0.05, W(C.board, { seg: 6 }));
  const f = p(a1 - 0.03, (r + q) / 2, D + 0.5);
  out.box(f, [q - r, 0.9, 0.08], { ...W(C.board2), yaw: a1 + PI / 2, s: 'wood', d: 1 });
}
export { boardOf, planks, holdOn, flat, mix, normalAt, sheet, BOARDS };
