// The camera that follows you, as plain maths: no three.js, no DOM, so it can be tested and measured in node.
//
// It is calm because of five rules:
//   the direction is exactly what the player's hand asked for: never smoothed, never turned for them;
//   the place it hangs from follows the body with springs that already know its speed, so they neither lag nor catch up;
//   up and down is slower than sideways, so stairs and jumps move the body in the picture and not the picture;
//   when the body stops dead, ducks or lands, the camera does it over a moment, and it brakes before a wall instead of at it;
//   feelers either side see a wall coming before it is in the way, so the camera is already closer when it arrives.
//
// Springs are exact solutions (Holden, "Spring-It-On"), so 30, 60 and 144 pictures a second look the same.
import { define, T } from './tuning.js';
import { clamp, lerp, smooth, angleDiff } from './util.js';
define('camera', 'Camera', {
  dist: [2.85, 0.8, 8, 'Distance', 'm'],
  high: [1.36, 0.4, 3, 'Height', 'm'],
  side: [0, 0, 1.6, 'Over the shoulder', 'm'],
  aimDist: [1.75, 0.5, 6, 'Distance winding up', 'm'],
  aimHigh: [1.6, 0.4, 3, 'Height winding up', 'm'],
  aimSide: [0.78, 0, 1.6, 'Over the shoulder winding up', 'm'],
  aimOut: [0.4, 0, 1.6, 'The same, with the throwing arm on the outside', 'm'],
  fov: [66, 30, 100, 'View angle', 'deg'],
  aimFov: [56, 30, 100, 'View angle winding up', 'deg'],
  sprintFov: [4.5, 0, 20, 'Wider in a sprint', 'deg'],
  fish: [0.46, 0, 1, 'Fisheye'],
  aimFish: [0.3, 0, 1, 'Fisheye winding up'],
  follow: [0.06, 0.005, 0.5, 'Follow sideways: half way in', 's'],
  soften: [0.045, 0, 0.3, 'Takes over a new speed: half way in', 's'],
  brake: [0.1, 0, 0.4, 'Slows down this long before a wall', 's'],
  duck: [0.09, 0.005, 0.5, 'Down and up again when you duck: half way in', 's'],
  rise: [0.12, 0.01, 0.8, 'Follow up and down on foot', 's'],
  riseAir: [0.3, 0.01, 0.8, 'Follow up and down in the air', 's'],
  fall: [0.8, 0.2, 3, 'Falling: comes along fully from here on', 'm'],
  fallEase: [0.1, 0.01, 0.5, 'Falling: takes over the speed, half way in', 's'],
  lead: [0.05, 0, 0.3, 'Look ahead with speed', 's'],
  aimEase: [0.065, 0.005, 0.5, 'Closing in to aim: half way in', 's'],
  radius: [0.17, 0.05, 0.4, 'Keeps this far from walls', 'm'],
  easeIn: [0.075, 0.005, 0.5, 'Coming closer: half way in', 's'],
  easeOut: [0.2, 0.01, 1, 'Going back out: half way in', 's'],
  corner: [0.06, 0.005, 0.3, 'Sliding in round a corner', 's'],
  overFrom: [1.25, 0.5, 2.5, 'Rooted, with less room behind you than this: it goes up in an arc, over what is in the way', 'm'],
  overTo: [1.6, 0.5, 2.5, 'Only as far up as it takes to be so far from you', 'm'],
  overMost: [64, 20, 80, 'And never further round than this, seen from your head', '°'],
  overSide: [32, 0, 45, 'Under a roof: so far to one side instead', '°'],
  overAt: [0.6, 0, 1, 'And you are so far down in the picture', '×'],
  overTilt: [38, 20, 80, 'But it never looks down more steeply than this: the place stays in sight', '°'],
  squeeze: [0.3, 0, 1, 'Past the shoulder when there is no room behind', 'm'],
  uphill: [0.4, 0, 1, 'Higher when going downhill, times the slope'],
  open: [1.7, 0, 2.6, 'A side with less room than this is a wall', 'm'],
  swap: [0.24, 0.02, 1, 'Changing shoulders: half way in', 's'],
  foresee: [0.3, 0, 0.6, 'Comes in this long before a wall is in the way', 's'],
  clearIn: [0.13, 0.01, 0.8, 'Coming closer when something covers the view: half way in', 's'],
  flight: [0.85, 0, 3, 'Step back when the ball is out of sight', 'm'],
  flightFov: [6, 0, 20, 'Wider when the ball is out of sight', 'deg'],
  lobFov: [16, 0, 30, 'Winding up a high throw: at most this much wider', 'deg'],
  tilt: [3.2, 0, 15, 'Tilt on a wall run', 'deg'],
});
/**
 * The numbers above are for somebody of 1.74 m. For everybody else (0.85 to 1.98 m), times: up, how high the camera hangs; aim, the same
 * winding up; out, how far back and over the shoulder. On foot a small child's camera is a little higher than its size says, so it sees over
 * a kerb. Winding up it is as low as they are, and further back than their size says: some throw from between their feet, and that ball
 * has to be in the picture too. For the very smallest it is lower still, so that all of them stands above the card with their ball
 */
export const sized = (tall = 1.74) => {
  const k = tall / 1.74;
  return { up: k ** 0.8, aim: k - 1.5 * Math.max(0, 0.6 - k), out: k ** (k < 1 ? 0.35 : 0.6) };
};
const LN2_4 = 2.772588722239781;
/** a critically damped spring with a goal that may be moving at speed q */
class Spring {
  constructor(x = 0) {
    this.x = x;
    this.v = 0;
  }
  to(goal, half, dt, q = 0) {
    const y = LN2_4 / Math.max(half, 1e-4) / 2,
      j0 = this.x - goal + q * dt, // measured against the moving goal, so a steady run is followed exactly at any frame rate
      w = this.v - q,
      j1 = w + y * j0,
      e = Math.exp(-y * dt);
    this.x = goal + e * (j0 + j1 * dt);
    this.v = q + e * (w - y * j1 * dt);
    return this.x;
  }
  set(x) {
    this.x = x;
    this.v = 0;
    return x;
  }
}
/** where to stand when there is no way over: how high, radians, and to which side */
const SIDES = [[0.15, 0.6], [0.15, -0.6], [0.15, 1], [0.15, -1], [0.6, 1], [0.6, -1], [0.95, 0.8], [0.95, -0.8], [0.15, 1.4], [0.15, -1.4], [0.6, 1.4], [0.6, -1.4]]; // prettier-ignore
const at = (p, t) => {
  const q = typeof p === 'function' ? p(t) : p;
  return !q ? null : Array.isArray(q) ? { x: q[0], y: q[1], z: q[2] } : q;
};
/** poles made of triangles (they get thinner towards the top): one long slim piece each, given as a round bar with its triangles in `tris` */
function strands(cols) {
  const ids = new Map(),
    up = [],
    top = (i) => {
      while (up[i] !== i) i = up[i] = up[up[i]];
      return i;
    },
    all = [];
  for (const k of cols) {
    if (k.t !== 'tri' || k.loose) continue;
    const a = [k.x + k.ax, k.y + k.ay, k.z + k.az],
      v = [a, a.map((q, i) => q + k.e[i]), a.map((q, i) => q + k.f[i])],
      at = v.map((q) => {
        const c = k.s + q.map((n) => n.toFixed(3)).join();
        if (!ids.has(c)) ids.set(c, up.push(up.length) - 1);
        return ids.get(c);
      });
    for (const j of [1, 2]) up[top(at[0])] = top(at[j]);
    all.push([k, v, at[0]]);
  }
  const parts = new Map();
  for (const [k, v, i] of all) {
    const c = top(i);
    if (!parts.has(c)) parts.set(c, { tris: [], v: [] });
    parts.get(c).tris.push(k);
    parts.get(c).v.push(...v);
  }
  const out = [];
  for (const { tris, v } of parts.values()) {
    if (tris.length < 6 || tris.length > 400) continue;
    const m = [0, 1, 2].map((i) => v.reduce((a, q) => a + q[i], 0) / v.length);
    // its long direction: where its corners spread most
    let u = [0.1, 1, 0.13];
    for (let n = 0; n < 12; n++) {
      const w = [0, 0, 0];
      for (const q of v) {
        const d = (q[0] - m[0]) * u[0] + (q[1] - m[1]) * u[1] + (q[2] - m[2]) * u[2];
        for (let i = 0; i < 3; i++) w[i] += (q[i] - m[i]) * d;
      }
      const l = Math.hypot(...w) || 1;
      u = w.map((q) => q / l);
    }
    let lo = 1e9,
      hi = -1e9,
      rad = 0;
    for (const q of v) {
      const d = q.map((n, i) => n - m[i]),
        t = d[0] * u[0] + d[1] * u[1] + d[2] * u[2];
      lo = Math.min(lo, t);
      hi = Math.max(hi, t);
      rad = Math.max(rad, Math.hypot(...d.map((n, i) => n - u[i] * t)));
    }
    const l = (hi - lo) / 2,
      c = m.map((n, i) => n + (u[i] * (lo + hi)) / 2);
    if (rad < 0.25 && l > 4 * rad && l > 0.2)
      out.push({ t: 'rod', s: tris[0].s, x: c[0], y: c[1], z: c[2], ux: u[0], uy: u[1], uz: u[2], l, rad, R: l + rad, tris }); // prettier-ignore
  }
  return out;
}
/**
 * What a camera looks past: posts, poles, bars, wires, and fences you can see through. They never push it about.
 * Sets `thin` on the shapes of a place, which physics.near(…, 'view') skips, and `fades` on what will not cover the picture either,
 * which 'sight' skips. Returns the round and square posts, for veils()
 */
export function lookPast(phys) {
  const posts = [],
    bars = [...phys.cols, ...strands(phys.cols)],
    size = (k) => (k.t === 'box' ? [k.hx, k.hy, k.hz].sort((a, b) => a - b) : null);
  for (const k of bars) {
    if (k.loose) continue; // leaves and cloth: loose.js sees to those
    const h = size(k);
    if (k.t === 'cyl' || k.t === 'rod') k.thin = k.rad < 0.25;
    else if (h) k.thin = h[1] < 0.2 || (h[0] < 0.03 && /fence|railing|net/.test(k.s));
    for (const q of k.tris || []) q.thin = true;
    k.fades = h ? h[0] < 0.03 && /fence|railing|net/.test(k.s) : (k.t === 'cyl' || k.t === 'rod') && k.rad < 0.008; // see-through, or a wire
  }
  for (let k of bars) {
    const col = k;
    const round = k.t === 'cyl' || k.t === 'rod',
      h = size(k);
    if (
      k.loose ||
      !k.thin ||
      (!round && !h) ||
      !(round ? k.rad > 0.025 && k.R > 0.4 : h[0] > 0.03 && h[1] < 0.2 && h[2] > 0.4)
    )
      continue;
    let u, l, r;
    if (k.t === 'rod') [u, l, r] = [[k.ux, k.uy, k.uz], k.l, k.rad];
    else if (k.t === 'cyl') [u, l, r] = [[0, 1, 0], k.hy, k.rad];
    else {
      const i = [k.hx, k.hy, k.hz].indexOf(h[2]);
      u = k.r ? [k.r[i * 3], k.r[i * 3 + 1], k.r[i * 3 + 2]] : [+(i === 0), +(i === 1), +(i === 2)];
      l = h[2];
      r = Math.hypot(h[0], h[1]);
    }
    const ends = [-l, l].map((t) => [k.x + u[0] * t, k.y + u[1] * t, k.z + u[2] * t]); // all of it, also what is in the ground
    // what counts ends at the ground: looking over a kerb is not looking through the post in it
    if (Math.abs(u[1]) > 0.9) {
      const foot = k.y - Math.abs(u[1]) * l;
      let y = k.y;
      for (let i = 0; i < 600 && y > foot; i++) {
        const h = phys.near(k.x + r + 0.12, y, k.z, 0, 'view', true);
        if (h.s !== null && h.d < 0.02 && h.ny > 0.6) break; // level, so not the fence beside it
        y -= Math.max(0.03, h.d);
      }
      const cut = clamp(y + 0.02 - foot, 0, l * 1.8) / 2,
        up = cut * Math.sign(u[1]);
      l -= cut;
      k = { ...k, x: k.x + u[0] * up, y: k.y + u[1] * up, z: k.z + u[2] * up };
    }
    posts.push({
      a: [k.x - u[0] * l, k.y - u[1] * l, k.z - u[2] * l],
      b: [k.x + u[0] * l, k.y + u[1] * l, k.z + u[2] * l],
      ends,
      r: r + 0.05,
      x: k.x,
      y: k.y,
      z: k.z,
      R: k.R,
      w: 0,
      col,
    });
  }
  // only what stands free: a ledge, a drainpipe or the trim of a house belongs to its wall, and must not turn into a hole in it.
  // The netting between two posts is no wall
  const nets = phys.cols.filter((k) => !k.thin && k.t === 'tri' && /fence|railing|net/.test(k.s));
  for (const k of nets) k.thin = true;
  const free = posts.filter((k) => {
    for (const u of [0.3, 0.6])
      for (const [dx, dz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const p = k.a.map((v, i) => lerp(v, k.b[i], u)),
          r = k.r + 0.1;
        if (phys.near(p[0] + dx * r, p[1], p[2] + dz * r, 0, 'view', true).d < 0.1) return false;
      }
    return true;
  });
  for (const k of nets) k.thin = false;
  for (const k of free) for (const q of k.col.tris || [k.col]) q.fades = true;
  return free;
}
/** how close the line a-b comes to the line c-d, and where along each */
function between(a, b, c, d) {
  const u = b.map((v, i) => v - a[i]),
    v = d.map((q, i) => q - c[i]),
    w = a.map((q, i) => q - c[i]),
    dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2],
    A = dot(u, u) || 1e-9,
    B = dot(u, v),
    E = dot(v, v) || 1e-9,
    D = dot(u, w),
    F = dot(v, w),
    n = A * E - B * B;
  let s = n > 1e-9 ? clamp((B * F - E * D) / n) : 0;
  const t = clamp((B * s + F) / E);
  s = clamp((B * t - D) / A);
  return { d: Math.hypot(...w.map((q, i) => q + u[i] * s - v[i] * t)), s, t };
}
const LINE = (o, top = 1.85) => [
  [o.x, o.y + 0.25, o.z],
  [o.x, o.y + top, o.z], // big hair
];
/**
 * How far to fade somebody else, 0..1. Nobody is ever inside the lens: they go within 0.9 m of it and are gone by 0.4 m. Somebody
 * between the camera and you goes too. at, me: feet. tight: another picture than the player's own is being shown, perhaps of this very
 * person, so then only what touches the lens goes.
 * Without `me` only the distance counts. tight 'in': only what the camera is inside of
 */
export function gone(at, cam, me, tight) {
  const c = [cam.x, cam.y, cam.z],
    [a, b] = LINE(at, tight === 'in' ? Math.max(0.5, (at.tall || 1.83) + 0.02) : undefined),
    body = 0.2, // half as thick as a person
    d = between(c, c, a, b).d - body,
    near = tight === 'in' ? smooth(0.22, 0.08, d) : tight ? smooth(0.35, 0.15, d) : smooth(0.9, 0.4, d);
  if (tight || !me) return near;
  const m = between(c, [me.x, me.y + 1.15, me.z], a, b);
  return Math.max(near, m.s < 0.9 ? smooth(0.5, 0.3, m.d) : 0);
}
/** a friend standing in the way of somebody winding up: which way to step (a direction on the ground), or null. */
export function stepAside(at, cam, me, room = 0.8) {
  const dx = me.x - cam.x,
    dz = me.z - cam.z,
    l = Math.hypot(dx, dz) || 1,
    ux = dx / l,
    uz = dz / l,
    s = (at.x - cam.x) * ux + (at.z - cam.z) * uz,
    off = (at.x - cam.x) * -uz + (at.z - cam.z) * ux;
  if (s < -0.9 || s > l + 0.6 || Math.abs(off) > room) return null;
  const k = off < 0 ? -1 : 1;
  return { x: -uz * k, z: ux * k };
}
/** the posts to fade: between the camera and the player, or so close that they would fill the picture, or part of a
 * row that does (`more`, from covers() in loose.js). At most 16, each easing in and out */
export function veils(posts, cam, body, dt) {
  const c = [cam.x, cam.y, cam.z],
    out = [];
  for (const k of posts) {
    let to = 0;
    k.far = 9;
    if ((k.x - cam.x) ** 2 + (k.y - cam.y) ** 2 + (k.z - cam.z) ** 2 < (k.R + 4) ** 2) {
      const m = between(c, body, k.a, k.b);
      if (m.s < 0.95) to = smooth(0.42, 0.22, m.d - k.r);
      const n = between(c, c, k.a, k.b);
      k.far = n.d;
      const wide = (k.r - 0.05) / Math.max(0.05, n.d);
      // broad in the picture, or a thin one right in front of the lens
      to = Math.max(to, k.more || 0, smooth(0.035, 0.065, wide), smooth(1.6, 1, n.d) * smooth(0.01, 0.02, wide));
    }
    if (!to && k.w < 0.01) {
      k.w = 0;
      continue;
    }
    k.w += (to - k.w) * (1 - Math.exp(-dt * 11));
    out.push(k);
  }
  return out.sort((a, b) => b.w - a.w).slice(0, 16);
}
export class Rig {
  /**
   * near(x, y, z) -> { d, nx, ny, nz }: the nearest surface a camera should respect
   * sight: the same, for what covers the picture: also a bar that the camera would go past, unless it fades
   */
  constructor(near, sight = near) {
    this.near = near;
    this.sight = sight;
    this.px = new Spring();
    this.py = new Spring();
    this.climb = new Spring();
    this.hill = new Spring();
    this.pz = new Spring();
    this.qx = new Spring(); // the speed it follows with
    this.qz = new Spring();
    this.ground = new Spring(1); // 1: up and down as on foot, 0: as in a jump
    this.low = new Spring();
    this.fit = new Spring(1); // how much of the look ahead there is room for
    this.lx = new Spring();
    this.lz = new Spring();
    this.aim = new Spring();
    this.len = new Spring(T.camera.dist);
    this.sid = new Spring(T.camera.side);
    this.hand = 1; // the shoulder in use: 1 right, -1 left
    this.pref = 1;
    this.mind = 0;
    this.aimT = 0;
    this.fovS = new Spring(T.camera.fov);
    this.back = new Spring();
    this.tall = new Spring();
    this.roll = new Spring();
    this.tip = new Spring(); // the picture tilts up after something that would leave it at the top
    this.lift = new Spring(); // higher, to see over something
    this.arc = new Spring(); // no room behind you: so far up it has gone round your head, radians
    this.aside = new Spring(); // .. and so far to one side
    this.flat = 9; // how far from you it is on the ground, over a moment
    this.upT = { up: 0, side: 0, t: 0 }; // where it is going, and since when that could be less
    this.sink = new Spring(); // 1: down at the waist, under something low
    this.sank = 0;
    this.pull = 1; // so much of its lag behind you is left, with something in between
    this.arcLen = 0; // and so far from it it is there
    this.turn = new Spring(); // hands are read unevenly, so how fast the view turns is an average
    this.tipT = null;
    this.fresh = true;
    this.wait = 0;
    this.past = null; // where to stand to see past something: { k: how far over the shoulder, up: how much higher, l: how far back }
    this.hid = 0;
    this.look = 0;
    this.hunt = null; // a search for such a place that is under way
    this.asks = [];
    this.rooted = false; // true: always behind the body. It never changes shoulders and never looks for a better place
    this.nudge = 0;
    /** where the player's own camera is. Aiming uses this one, whatever is being shown */
    this.own = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, fov: 66, fish: 0.46 };
    this.out = { ...this.own };
  }
  /** forget the past: after travelling, or a cut */
  snap() {
    this.fresh = true;
  }
  /** how far a ball of radius r can go along a direction before it touches something */
  sweep(x, y, z, dx, dy, dz, max, r, near = this.near) {
    for (let a = 0, i = 0; i < 48; i++) {
      const h = near(x + dx * a, y + dy * a, z + dz * a),
        g = h.d - r;
      // touching something only stops you if you are going into it: a shoulder against a wall may still back away along it
      if (g < 0.004 && (h.d < 0.03 || h.nx * dx + h.ny * dy + h.nz * dz < -0.05))
        return Math.max(0, a + Math.min(0, g));
      a += Math.max(g, 0.05);
      if (a >= max) return max;
    }
    return max;
  }
  /** how much room there is on one side: mostly straight out, a little out and forward. Something ahead blocks both sides alike */
  beside(x, y, z, dx, dz, yaw) {
    const h = Math.SQRT1_2,
      out = this.sweep(x, y, z, dx, 0, dz, 2.6, 0.08);
    return out * 0.8 + 0.2 * this.sweep(x, y, z, (dx + Math.sin(yaw)) * h, 0, (dz + Math.cos(yaw)) * h, 2.6, 0.08);
  }
  /** how far back the camera can go: first slanting out over the shoulder (sx, sz), then straight back along the view f */
  boom(x, y, z, sx, sz, fx, fy, fz, want, r) {
    const N = want * SLANT,
      ax = sx - fx * N,
      ay = -fy * N,
      az = sz - fz * N,
      l = Math.hypot(ax, ay, az),
      f = this.sweep(x, y, z, ax / l, ay / l, az / l, l, r);
    if (f < l - 1e-6) return (f / l) * N;
    return N + this.sweep(x + ax, y + ay, z + az, -fx, -fy, -fz, want - N, r);
  }
  /**
   * s: { x, y, z: feet, as drawn; vx, vy, vz: their speed on screen; yaw, pitch; aim: winding up; power; speed; run; sprint;
   *      air; hand: 1 or -1, the shoulder they like; wall: { nx, nz } on a wall run; ball: { x, y, z } in flight, or null; top: the highest point of the throw being wound up, or null; low: 0..1;
   *      tall: metres, 1.74 if left out; up: { x, y, z } to keep in the picture when it goes high, or null }
   */
  update(dt, s) {
    const z0 = sized(s.tall),
      C = scaled(T.camera, z0),
      far = Math.abs(s.x - this.px.x) + Math.abs(s.z - this.pz.x) > 2.5 || Math.abs(s.y - this.py.x) > 3.5;
    if (this.fresh || far) {
      this.px.set(s.x);
      this.py.set(s.y);
      this.climb.set(0);
      this.hill.set(0);
      this.pz.set(s.z);
      this.lx.set(0);
      this.lz.set(0);
      this.qx.set(s.vx);
      this.qz.set(s.vz);
      this.ground.set(1);
      this.low.set(s.low || 0);
    }
    if (dt > 0) {
      const v = Math.hypot(s.vx, s.vz) || 1,
        // how far the body still gets before a wall, as seen from its chest: 1 is far enough, 0 is right in front of it
        near = v * C.foresee + 0.1,
        open =
          v > 1
            ? clamp((this.sweep(s.x, s.y + C.high * 0.8, s.z, s.vx / v, 0, s.vz / v, near, 0.2) - 0.1) / (near - 0.1))
            : 1,
        slow = Math.min(1, (open * C.foresee) / (C.brake || 1e-4));
      this.qx.to(s.vx * slow, C.soften, dt);
      this.qz.to(s.vz * slow, C.soften, dt);
      this.px.to(s.x, C.follow, dt, this.qx.x);
      this.pz.to(s.z, C.follow, dt, this.qz.x);
      // in a jump the picture mostly stays, unless you really go somewhere
      const e = Math.abs(s.y - this.py.x),
        fall = s.air && s.y < this.py.x && s.vy < 0, // below where you jumped from: it comes along sooner, or you fall out of the picture
        k = clamp(this.ground.to(s.air ? (fall ? smooth(C.fall * 0.2, C.fall, e) : smooth(0.6, 1.7, e)) : 1, 0.05, dt));
      // on a stair the view learns how fast you climb, gently, so neither its first nor its last step is a jolt
      this.climb.to(s.vy * k, fall ? C.fallEase : 0.2, dt);
      this.py.to(s.y, lerp(C.riseAir, C.rise, k), dt, this.climb.x);
      this.low.to(s.low || 0, C.duck, dt);
      // the look ahead is gone by the time you are at the wall
      const l = (Math.min(0.45, v * C.lead) / v) * open,
        half = lerp(0.08, 0.22, open);
      this.lx.to(s.vx * l, half, dt);
      this.lz.to(s.vz * l, half, dt);
      this.aim.to(s.aim ? 1 : 0, C.aimEase, dt);
    }
    const a = clamp(this.aim.x),
      cy = Math.cos(s.yaw),
      sy = Math.sin(s.yaw),
      cp = Math.cos(s.pitch),
      sp = Math.sin(s.pitch),
      fx = sy * cp,
      fz = cy * cp,
      R = C.radius;
    // going downhill the ground behind you is higher, so the camera hangs from higher up. The view does not tip
    if (dt > 0) {
      const v2 = s.vx * s.vx + s.vz * s.vz;
      this.hill.to(
        v2 > 1 && !s.air
          ? clamp((-s.vy * (s.vx * sy + s.vz * cy)) / v2, 0, 0.7) * C.uphill * Math.min(1, this.len.x / C.dist)
          : 0,
        0.22,
        dt,
      ); // under a low roof it is closer, and lifted less
    }
    // the ball in flight: a step back and a wider view when it is near or past the edge of the picture. The view itself is not turned
    let lost = 0;
    if (s.ball) {
      const dx = s.ball.x - this.out.x,
        dy = s.ball.y - this.out.y,
        dz = s.ball.z - this.out.z,
        l = Math.hypot(dx, dy, dz) || 1;
      lost = smooth(0.94, 0.6, (dx * fx + dy * sp + dz * fz) / l);
    }
    if (dt > 0) this.back.to(lost, 0.3, dt);
    if (this.fresh) this.turn.set(0);
    else if (dt > 0) this.turn.to(angleDiff(this.yawWas, s.yaw) / dt, 0.04, dt);
    this.yawWas = s.yaw;
    // a high throw: just wide enough that the top of its path is in the picture. The aim stays where it is, in the middle
    if (dt > 0) {
      const g = s.top;
      let more = 0;
      if (g && s.aim) {
        const o = this.own,
          up = Math.atan2(g.y - o.y, Math.max(0.5, (g.x - o.x) * sy + (g.z - o.z) * cy)) - s.pitch;
        more = clamp(((up * 180) / Math.PI + 4) * 2 - C.aimFov, 0, C.lobFov);
      }
      this.tall.to(more, 0.12, dt);
    }
    // 1. where it hangs from: the head, a little ahead when running, if there is room for that
    let lx = this.lx.x * (1 - a),
      lz = this.lz.x * (1 - a);
    // ducking, it comes down over a moment, but never through what you duck under
    const duck = 0.28 * z0.up,
      under = ((s.low || 0) - this.low.x) * duck;
    let Y = this.py.x + lerp(C.high, C.aimHigh, a) - (under > 0 ? s.low : this.low.x) * duck;
    if (under > 0.005)
      Y += Math.max(0, Math.min(under, this.sweep(this.px.x, Y, this.pz.x, 0, 1, 0, under + 0.1, R) - 0.1));
    const up = this.hill.x * C.dist * (1 - a);
    if (up > 0.01) Y += Math.max(0, Math.min(up, this.sweep(this.px.x, Y, this.pz.x, 0, 1, 0, up + 0.1, R) - 0.1));
    const ll = Math.hypot(lx, lz);
    // it keeps well away from a wall, and gets there over a moment. Only right at the wall it stops at once
    const fits = (r) =>
      Math.min(1, Math.max(0, this.sweep(this.px.x, Y, this.pz.x, lx / ll, 0, lz / ll, ll + 0.05, r) - 0.05) / ll);
    const fit = ll > 0.01 ? fits(R) : 1;
    if (this.fresh) this.fit.set(fit);
    else if (dt > 0) this.fit.to(fit, 0.06, dt);
    if (ll > 0.01) {
      const q = this.fit.x > fit ? Math.min(this.fit.x, fits(0.06)) : this.fit.x;
      lx *= q;
      lz *= q;
    }
    let X = this.px.x + lx,
      Z = this.pz.x + lz;
    if (this.rooted) {
      // it follows a little late. Whoever climbs is on the roof already while it still hangs under the edge, in the wall, and from in there no
      // way back is free: the camera ended up in the head. So nothing is ever between it and the head
      // and under an eave it hangs lower than the head, not in the eave
      const air = 0.06, // touching something, no way is free
        waist = s.y + C.high * 0.44,
        head = Math.max(0.01, s.y + C.high - (s.low || 0) * duck - waist),
        up = this.sweep(s.x, waist, s.z, 0, 1, 0, head, R),
        hy = waist + (up < head ? Math.max(0, up - air) : head) * (1 - clamp(this.sink.x)),
        // the nearer it is, the less it may hang behind: from close by one falls out of the picture at once
        late = lerp(0.25, 1.4, smooth(0.5, 1.8, this.flat)),
        ax = X - s.x,
        ay = clamp(Y - hy, -late, late * (1 - clamp(this.sink.x))),
        az = Z - s.z,
        l = Math.hypot(ax, ay, az);
      if (l > 0.03) {
        const q = this.sweep(s.x, hy, s.z, ax / l, ay / l, az / l, l, R),
          free = q < l ? Math.max(0, q - air) / l : 1,
          // in at once, and back out gently
          k = this.fresh || !(dt > 0) || free <= this.pull ? free : lerp(free, this.pull, 0.5 ** (dt / 0.1));
        this.pull = k;
        (X = s.x + ax * k), (Y = hy + ay * k), (Z = s.z + az * k);
      }
    }
    const Y0 = Y,
      raise = (u) => (u > 0.01 ? clamp(this.sweep(X, Y0, Z, 0, 1, 0, u + 0.1, R) - 0.1, 0, u) : 0);
    if (this.lift.x > 0.01) Y += raise(this.lift.x);
    const want = lerp(C.dist + C.flight * this.back.x, C.aimDist, a),
      rx = -cy, // to the right of the view
      rz = sy,
      reach = (x, z, w, q = 0, r = R, y = Y) => {
        const c = Math.cos(q),
          n = Math.sin(q);
        return this.boom(x, y, z, rx * w, rz * w, fx * c + fz * n, sp, fz * c - fx * n, want, r);
      };
    // where the body will be in a moment. It stops at whatever it is running at, so the guess does too. On a slope or a stair that is
    // lower or higher than here: a roof you now look over is in the way once you are down there
    const q = C.foresee,
      v = Math.hypot(s.vx, s.vz),
      tilt = v > 1 ? clamp((s.air ? this.py.v : this.climb.x) / v, -1, 1) : 0, // in a jump as fast as the picture itself goes up or down
      m = Math.hypot(1, tilt),
      d = v > 1 ? this.sweep(X, Y, Z, s.vx / v / m, tilt / m, s.vz / v / m, v * q * m, 0.3) / m : 0,
      nx = X + (s.vx / (v || 1)) * d,
      ny = Y + tilt * d,
      nz = Z + (s.vz / (v || 1)) * d;
    // which shoulder: the player's own choice (s.hand), unless there is a wall on that side and more room on the other.
    // It changes its mind slowly, goes back only when that side has been open for a while, and never while winding up
    const pref = s.hand < 0 ? -1 : 1,
      // the throwing arm (s.arm: 1 right, -1 left) must fit in the picture, so on that side you stand nearer the middle
      wide = (k) => lerp(C.side, k * (s.arm || 1) < 0 ? C.aimOut : C.aimSide, a),
      // a side is as open as the tightest of: beside you, beside where you will be, and the way back to the camera from both
      back = (x, z, k, y = Y) => (reach(x, z, k * wide(k), 0, R, y) / want) * 2.6,
      room = (k) => {
        const r = Math.min(this.beside(X, Y, Z, rx * k, rz * k, s.yaw), back(X, Z, k));
        return d > 0.3
          ? Math.min(
              r,
              back((X + nx) / 2, (Z + nz) / 2, k, (Y + ny) / 2),
              this.beside(nx, ny, nz, rx * k, rz * k, s.yaw),
              back(nx, nz, k, ny),
            )
          : r;
      };
    if (this.fresh) this.hand = pref;
    if (this.fresh || pref !== this.pref) {
      this.pref = pref;
      this.hand = pref;
      this.mind = 0;
    }
    const here = room(this.hand);
    // the moment you start winding up still counts: later the picture must hold still
    this.aimT = s.aim && !this.fresh ? this.aimT + dt : 0;
    // unless a wall has pushed the camera behind your head: then you would not see what you aim at
    if (!this.rooted && (this.aimT < 0.2 || Math.abs(this.sid.x) < 0.2)) {
      const there = room(-this.hand),
        go = this.hand === pref ? here < C.open && there > here + 0.6 : there > C.open + 0.3 || here < there - 0.6;
      this.mind = go ? this.mind + dt : Math.max(0, this.mind - dt * 2);
      if (go && (this.fresh || this.mind > (this.hand !== pref && here > 1 ? 0.9 : here > 1 ? 0.12 : 0.04))) {
        this.hand *= -1;
        this.mind = 0;
      }
    }
    const over = (k) => k * clamp(this.sweep(X, Y, Z, rx * k, 0, rz * k, wide(k) + 0.05, R) - 0.05, 0, wide(k));
    // where the camera is, seen from the head, when it is l behind and w over the shoulder. Back against a wall: a little past the shoulder
    // and up, where there is room, instead of into the back of the head. Rooted: up over the head, see below
    const stand = (l, w) => {
      const near = smooth(1.1, 0.3, l),
        u = w * Math.min(1, l / (want * SLANT)) + (this.rooted ? 0 : this.hand * C.squeeze * near);
      return [rx * u - fx * l, near * 0.24 - sp * l, rz * u - fz * l];
    };
    // something thin, with open air on both sides and behind it: it may pass in front, instead of the camera jumping forward
    const slips = (w) =>
      Math.abs(sp) < 0.6 &&
      this.near(X + rx * w - fx * want, Y - sp * want, Z + rz * w - fz * want).d > R &&
      reach(X + rx * 0.42, Z + rz * 0.42, w, 0, 0.08) >= want &&
      reach(X - rx * 0.42, Z - rz * 0.42, w, 0, 0.08) >= want;
    let goalSide = over(this.hand);
    // something beside the way back may still cover half the picture: a gatepost, the corner of a house, a drum. Then the place nearby,
    // closer or over the other shoulder, from which you see past it. Not for what only flits by; back when it has been clear for a moment
    if (this.past && this.past.hand !== this.hand) ((this.past = this.hunt = null), (this.look = 0));
    if (!this.rooted && (this.fresh || (dt > 0 && ((this.look -= dt) <= 0 || this.hunt) && !(this.aimT > 0.2)))) {
      const F = [fx, sp, fz],
        O = [rx, 0, rz],
        U = [-rz * sp, rz * fx - rx * fz, rx * sp],
        tan = Math.tan((lerp(C.fov, C.aimFov, a) * Math.PI) / 360),
        hide = (l, w, u, enough) => {
          const [x, y, z] = stand(l, w);
          return this.covered(X + x, Y0 + u + y, Z + z, F, O, U, tan, l, enough);
        },
        // from right behind your neck you see nothing but your neck
        dear = (l) => 0.1 * (1 - l / want) + smooth(1.1, 0.6, l) * 0.4;
      if (this.fresh || !this.hunt) {
        const back = reach(X, Z, goalSide, 0, R, Y0),
          far = back < want && slips(goalSide) ? want : back,
          now = hide(far, goalSide, 0);
        this.hunt = { i: now > 0.05 ? 0 : TRY.length, best: null, cost: now + dear(far) - 0.03 };
        this.look = 0.07;
      }
      // a few looks for each picture, so it never costs much at once
      const h = this.hunt;
      for (let n = 0; h.i < TRY.length && (n < 3 || this.fresh); h.i++) {
        const [k, high, more, m] = TRY[h.i],
          up = high * z0.aim,
          w = k < 0 ? over(-this.hand) : goalSide * k;
        if (more + dear(want * m) >= h.cost) continue; // no better even with nothing in the way
        const u = raise(up),
          most = reach(X, Z, w, 0, R, Y0 + u),
          l = Math.min(most, want * m),
          c = more + dear(l);
        n++;
        if (c >= h.cost) continue;
        const v = c + hide(l, w, u, h.cost - c);
        if (v < h.cost) ((h.cost = v), (h.best = { k, up, hand: this.hand, l: m < 1 || most < want ? l : 1e9 }));
      }
      if (h.i >= TRY.length) {
        const best = h.best,
          was = this.past,
          same = best && was ? best.k === was.k && best.up === was.up && Math.abs(best.l - was.l) < 0.15 : best === was;
        this.hunt = null;
        this.hid = same ? 0 : this.hid + 0.07;
        if (this.fresh || this.hid > (was ? 0.3 : 0.08)) ((this.past = best), (this.hid = 0));
      }
    }
    if (this.fresh) this.lift.set(this.past?.up || 0);
    else if (dt > 0) this.lift.to(this.past?.up || 0, C.clearIn, dt);
    if (this.past) goalSide = this.past.k < 0 ? over(-this.hand) : goalSide * this.past.k;
    if (this.fresh) this.sid.set(goalSide);
    else if (dt > 0) this.sid.to(goalSide, s.aim ? 0.07 : C.swap, dt);
    const most = lerp(C.side, Math.max(C.aimSide, C.aimOut), a),
      w = clamp(this.sid.x, -most, most),
      soon =
        d > 0.05
          ? Math.min(reach(nx, nz, goalSide, 0, R, ny), reach((X + nx) / 2, (Z + nz) / 2, goalSide, 0, R, (Y + ny) / 2))
          : want;
    // 2. back from there
    let hard = reach(X, Z, w),
      goal = hard;
    if (hard < want && slips(w)) goal = hard = want;
    if (goal >= want) {
      // feelers: come in before the wall is there. Two look to the sides, one where the body will be in a moment,
      // and one where the view will be if the hand keeps turning
      for (const [r, k] of FEEL) {
        const f = reach(X, Z, w, r);
        if (f < want) goal = Math.min(goal, lerp(want, Math.max(f, 0.9), k));
      }
      if (soon < want) goal = Math.min(goal, Math.max(soon, 0.7));
      const turn = this.turn.x;
      if (Math.abs(turn) > 0.4) {
        const f = reach(X, Z, w, -clamp(turn * q, -0.7, 0.7));
        if (f < want) goal = Math.min(goal, Math.max(f, 0.7));
      }
    }
    const slow = this.past && this.past.l < goal;
    if (slow) goal = this.past.l;
    if (this.fresh) this.len.set(Math.min(hard, goal));
    else if (dt > 0) {
      if (goal < this.len.x) {
        this.wait = 0.12;
        this.len.to(goal, slow ? C.clearIn : C.easeIn, dt);
      } else if ((this.wait -= dt) <= 0) this.len.to(goal, C.easeOut, dt);
      else this.len.v = 0;
    }
    if (this.len.x > hard) {
      // round a corner: while the camera itself is in open air and still sees past one side of you, it slides in within a few pictures.
      // Anything else is a wall between you two, and then it must be in front of it at once
      const l = this.len.x,
        clear = (e) => this.near(X + rx * w - fx * e, Y - sp * e, Z + rz * w - fz * e).d > R * 0.6,
        open = (k, u = 0) => reach(X + rx * k, Z + rz * k, w, 0, 0.08, Y + u) >= Math.min(l, want) - 0.05;
      let to = hard;
      // or over the top of it: the edge of a roof you drop from
      if (dt > 0 && l - hard > 0.1 && (open(0.35) || open(-0.35) || open(0, 0.35)))
        // a little faster where it would touch something on the way
        for (let i = 0, k = Math.exp(-dt / C.corner); i < 3 && to === hard; i++, k *= 0.75)
          if (clear(hard + (l - hard) * k)) to = hard + (l - hard) * k;
      this.len.x = to;
      this.len.v = Math.min(this.len.v, 0);
    }
    const L = Math.max(0.1, this.len.x),
      tight = smooth(1.1, 0.3, L),
      o = this.own;
    let [dx, dy, dz] = stand(L, w);
    if (L < 1.1) {
      const l = Math.hypot(dx, dy, dz) || 1,
        k = this.sweep(X, Y, Z, dx / l, dy / l, dz / l, l, R) / l;
      dx *= k;
      dy *= k;
      dz *= k;
    }
    // rooted, with no room behind you: a wall you have just come over, or your back against one. It never goes into your head. It keeps its
    // distance and goes up in an arc, over the thing, only as far as it takes, and looks down at you (below). Under a roof, where there is no
    // way up, it stands a little to one side. The view itself is not turned
    let above = 0;
    if (this.rooted) {
      const ahead = d > 0.05,
        now = Math.hypot(dx, dy, dz),
        rest = -s.pitch, // straight behind you, as you look
        most = (C.overMost * Math.PI) / 180,
        aside = (C.overSide * Math.PI) / 180,
        go = (e, q, x = X, y = Y, z = Z) =>
          this.sweep(x, y, z, -Math.sin(s.yaw + q) * Math.cos(e), Math.sin(e), -Math.cos(s.yaw + q) * Math.cos(e), want, R),
        enough = Math.min(C.overTo, want),
        // from here, and from where the body will be in a moment: so it is up before the fence is there, and down before the top of a door
        room = (e, q) => {
          const l = Math.min(go(e, q), enough);
          return ahead && l > 0.3 ? Math.min(l, Math.max(0.3, Math.min(go(e, q, nx, ny, nz), go(e, q, (X + nx) / 2, (Y + ny) / 2, (Z + nz) / 2)))) : l;
        };
      let up = 0,
        side = 0,
        best = now;
      if (now < C.overFrom && rest < most) {
        for (let k = 1; k <= 7 && best < enough; k++) {
          const e = ((most - rest) * k) / 7,
            l = room(rest + e, 0);
          if (l > best + 0.12) (best = l), (up = e);
        }
        const first = this.aside.x < 0 ? -1 : 1; // the side it is on already
        for (let k = 0; k < SIDES.length && best < enough * (k < 8 ? 0.75 : 0.45); k++) {
          const [h, q] = SIDES[k],
            e = Math.max(0, h - rest),
            l = room(rest + e, q * first * aside);
          if (l > best + 0.3) (best = l), (up = e), (side = q * first * aside);
        }
      }
      // not even that: under a low roof it goes down to the waist, and looks from there
      let sink = 0;
      if (best < 0.9) {
        const y = s.y + C.high * 0.44,
          l = this.sweep(s.x, y, s.z, -sy * cp, -sp, -cy * cp, enough, R);
        if (l > best + 0.3) sink = 1;
      }
      if (this.fresh) this.sink.set(sink);
      else if (dt > 0) this.sink.to(sink || ((this.sank -= dt) > 0 ? 1 : 0), sink ? 0.02 : 0.15, dt);
      if (sink) this.sank = 0.2;
      // a steady hand: where it stands is good enough while there is still room, and it only goes back down when that has been so for a moment
      const old = this.upT;
      if (!this.fresh && dt > 0 && (old.up || old.side)) {
        const l = room(rest + old.up, old.side),
          less = !side && up < old.up;
        if (up || side ? l > best - 0.25 && (!less || (old.t += dt) < 0.4) : (old.t += dt) < 0.12 && l > 0.7) (up = old.up), (side = old.side);
        else old.t = 0;
        if (!less && (up || side)) old.t = 0;
      }
      (old.up = up), (old.side = side);
      const was = Math.hypot(this.arc.x, this.aside.x);
      if (this.fresh) this.arc.set(up), this.aside.set(side);
      else if (dt > 0) {
        // down in time as well, when something comes in between there
        const hurry = up > this.arc.x || (this.arc.x - up > 0.02 && room(rest + this.arc.x, this.aside.x) < 0.9);
        this.arc.to(up, hurry ? 0.07 : 0.16, dt);
        this.aside.to(side, side ? 0.045 : 0.2, dt);
      }
      let e = clamp(this.arc.x, 0, Math.max(0, most - rest)),
        q = clamp(this.aside.x, -aside * 1.4, aside * 1.4);
      if (Math.hypot(e, q) > 0.004) {
        let free = go(rest + e, q);
        // on its way there it does not go through your head either
        if (free < 0.45 && best > free + 0.3) (e = this.arc.set(up)), (q = this.aside.set(side)), (free = go(rest + e, q));
        const goal = up || side ? Math.min(free, Math.max(now, 1.8)) : Math.min(free, lerp(now, Math.max(now, enough), smooth(0, 0.4, Math.hypot(e, q))));
        if (was <= 0.004) this.arcLen = this.fresh ? goal : Math.max(now, Math.min(goal, this.lastLen));
        this.arcLen = Math.min(free, dt > 0 ? lerp(goal, this.arcLen, 0.5 ** (dt / 0.12)) : this.arcLen);
        const h = this.arcLen * Math.cos(rest + e);
        dx = -Math.sin(s.yaw + q) * h;
        dy = this.arcLen * Math.sin(rest + e);
        dz = -Math.cos(s.yaw + q) * h;
        above = smooth(0, 0.35, e);
      }
      this.lastLen = Math.hypot(dx, dy, dz);
      const flat = Math.hypot(dx, dz);
      this.flat = this.fresh || !(dt > 0) ? flat : lerp(flat, this.flat, 0.5 ** (dt / 0.06));
    }
    o.x = X + dx;
    o.y = Y + dy;
    o.z = Z + dz;
    o.close = tight; // for whoever draws the body: 1 means the camera is almost touching it
    this.free(o, R * 0.6);
    this.free(o, 0.16, this.sight); // nor inside a ledge that it may go past
    // 3. the lens
    const dash = smooth(s.run * 1.02, s.sprint, s.speed || 0),
      fov = lerp(
        C.fov + C.sprintFov * dash + C.flightFov * this.back.x,
        C.aimFov - (s.power || 0) * 4 * (1 - this.tall.x / (C.lobFov || 1)) + this.tall.x,
        a,
      );
    if (this.fresh) this.fovS.set(fov);
    else if (dt > 0) this.fovS.to(fov, 0.09, dt);
    if (dt > 0) this.roll.to(s.wall ? ((s.wall.nx * -cy + s.wall.nz * sy) * C.tilt * Math.PI) / 180 : 0, 0.11, dt);
    o.yaw = s.yaw;
    // only the picture tilts: where you look, and so where you throw, stays yours
    if (this.fresh || s.aim) this.tip.set(0);
    else if (dt > 0) {
      const u = s.up,
        high = u ? Math.atan2(u.y - o.y, (u.x - o.x) * sy + (u.z - o.z) * cy) : 0,
        room = Math.atan(0.76 * Math.tan((this.fovS.x * Math.PI) / 360)); // an eighth of the picture stays free above it
      // it knows how fast the thing goes, so it does not come after it
      const goal = u ? clamp(high - s.pitch - room, 0, 0.6) : 0,
        q = u && this.tipT !== null ? clamp((goal - this.tipT) / dt, -4, 4) : 0;
      this.tip.to(goal, 0.18, dt, q);
      this.tipT = u ? goal : null;
    }
    o.pitch = s.pitch + this.tip.x;
    if (above > 0.001) {
      // you stay in the picture, in its lower half
      const down = Math.atan2(o.y - Math.min(Y, s.y + C.high), Math.max(0.05, (s.x - o.x) * sy + (s.z - o.z) * cy)),
        low = Math.max((-C.overTilt * Math.PI) / 180, (this.fovS.x * Math.PI * C.overAt) / 360 - down);
      if (low < o.pitch) o.pitch = lerp(o.pitch, low, above);
    }
    o.roll = this.roll.x;
    o.fov = this.fovS.x;
    o.fish = lerp(C.fish, C.aimFish, a);
    this.fresh = false;
    if (s.aim) this.yield(0.12); // you cannot aim through somebody else's picture
    Object.assign(this.out, o);
    this.nudge = Math.max(0, this.nudge - dt * 0.05);
    this.ceremony(dt);
    return this.out;
  }
  /**
   * How much of the middle of the picture is behind something closer than you, 0..1, with the camera at c looking along f: a few looks,
   * evenly spread over the middle half. u: up in the picture, r: right, h: half the height of the picture at one metre, deep: how far
   * away you are, enough: more than this and it need not know how much
   */
  covered(cx, cy, cz, f, r, u, h, deep, enough = 1) {
    const all = ACROSS.length * DOWN.length;
    let n = 0;
    for (const a of ACROSS)
      for (const b of DOWN) {
        const x = f[0] + r[0] * a * h + u[0] * b * h,
          y = f[1] + u[1] * b * h,
          z = f[2] + r[2] * a * h + u[2] * b * h,
          l = Math.hypot(x, y, z),
          far = (deep - 0.3) * l;
        if (
          far > 0.1 &&
          this.sweep(cx, cy, cz, x / l, y / l, z / l, far, 0.03, this.sight) < far - 0.01 &&
          ++n > enough * all
        )
          return n / all;
      }
    return n / all;
  }
  /** out of anything solid, along the shortest way */
  free(o, r, near = this.near) {
    for (let i = 0; i < 3; i++) {
      const h = near(o.x, o.y, o.z),
        d = r - h.d;
      if (d <= 0) return;
      o.x += h.nx * d;
      o.y += h.ny * d;
      o.z += h.nz * d;
    }
  }
  // ---------- somebody would like to show something ----------
  /**
   * request({ from, to, look, fov, roll, priority = 0, blend = 0.35, maxTime = 2, slot })
   *   from, to   where the camera goes from and to: {x, y, z}, [x, y, z] or a function of seconds. `to` may be left out: it stays.
   *              Without `from` it starts where the camera is
   *   look       what it looks at, the same forms. Without it, it looks where the player looks
   *   fov        degrees, or a function of seconds. blend: seconds, or { in, out }. slot: whose moment it is, for you to read
   * -> { alive, slot, end(seconds) }. Higher priority wins; the same priority: the newest.
   * It never touches the player's controls or their view: running stays relative to the view they had, and they get exactly that view
   * back. It gives way at once when they move the view or wind up a throw. It never goes through a wall to see something
   */
  request(o) {
    const b = o.blend ?? 0.35,
      q = {
        ...o,
        priority: o.priority || 0,
        in: Math.max(0.001, b.in ?? (typeof b === 'number' ? b : 0.35)),
        out: Math.max(0.001, b.out ?? (typeof b === 'number' ? b : 0.35)),
        maxTime: o.maxTime ?? 2,
        t: 0,
        k: 0,
        going: false,
        alive: true,
        start: { ...this.out },
        end: (s) => {
          if (s !== undefined) q.out = Math.max(0.001, s);
          q.going = true;
        },
      };
    for (const r of this.asks) if (r.priority <= q.priority) r.end(Math.max(q.in, 0.05));
    this.asks.push(q);
    this.asks.sort((x, y) => x.priority - y.priority);
    return q;
  }
  /** the player wants their own picture back */
  yield(s = 0.18) {
    for (const q of this.asks) if (!q.going) q.end(s);
  }
  /** the player turned the view by this many radians */
  touched(a) {
    this.nudge += Math.abs(a);
    if (this.nudge > 0.012 && this.asks.length) this.yield();
  }
  ceremony(dt) {
    const o = this.out;
    for (let i = 0; i < this.asks.length; i++) {
      const q = this.asks[i];
      q.t += dt;
      if (q.t >= q.maxTime - q.out) q.going = true;
      q.k = clamp(q.k + (q.going ? -dt / q.out : dt / q.in));
      if (q.k <= 0 && (q.going || q.t > q.maxTime)) {
        q.alive = false;
        this.asks.splice(i--, 1);
        continue;
      }
      const u = smooth(0, 1, q.t / q.maxTime),
        a = at(q.from, q.t) || q.start,
        b = at(q.to, q.t) || a,
        p = { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), z: lerp(a.z, b.z, u) },
        l = at(q.look, q.t);
      let yaw = o.yaw,
        pitch = o.pitch;
      if (l) {
        // in front of any wall between the thing and the camera
        let dx = p.x - l.x,
          dy = p.y - l.y,
          dz = p.z - l.z;
        const d = Math.hypot(dx, dy, dz) || 1;
        dx /= d;
        dy /= d;
        dz /= d;
        if (d > 0.6) {
          const f = 0.35 + this.sweep(l.x + dx * 0.35, l.y + dy * 0.35, l.z + dz * 0.35, dx, dy, dz, d - 0.35, 0.12);
          if (f < d) {
            if (f < 0.6) q.end(0.15);
            p.x = l.x + dx * Math.max(0.5, f - 0.05);
            p.y = l.y + dy * Math.max(0.5, f - 0.05);
            p.z = l.z + dz * Math.max(0.5, f - 0.05);
          }
        }
        yaw = Math.atan2(l.x - p.x, l.z - p.z);
        pitch = Math.atan2(l.y - p.y, Math.hypot(l.x - p.x, l.z - p.z));
      }
      this.free(p, 0.12);
      const k = smooth(0, 1, q.k),
        fov = typeof q.fov === 'function' ? q.fov(q.t) : q.fov;
      // around the body, never through it
      const bx = this.px.x,
        bz = this.pz.x,
        ra = Math.hypot(o.x - bx, o.z - bz),
        rb = Math.hypot(p.x - bx, p.z - bz);
      if (Math.max(ra, rb) < 9 && Math.min(ra, rb) > 0.05) {
        const w = Math.atan2(o.x - bx, o.z - bz),
          v = w + angleDiff(w, Math.atan2(p.x - bx, p.z - bz)) * k,
          y = lerp(o.y, p.y, k),
          far = lerp(ra, rb, k),
          r =
            k < 1 && k > 0
              ? Math.max(Math.min(far, 0.35), this.sweep(bx, y, bz, Math.sin(v), 0, Math.cos(v), far, 0.12))
              : far;
        o.x = bx + Math.sin(v) * r;
        o.z = bz + Math.cos(v) * r;
      } else {
        o.x = lerp(o.x, p.x, k);
        o.z = lerp(o.z, p.z, k);
      }
      o.y = lerp(o.y, p.y, k);
      o.yaw += angleDiff(o.yaw, yaw) * k;
      o.pitch = lerp(o.pitch, pitch, k);
      o.roll = lerp(o.roll, q.roll || 0, k);
      if (fov) o.fov = lerp(o.fov, fov, k);
      o.fish = lerp(o.fish, q.fish ?? 0.15, k);
    }
    if (this.asks.length) this.free(o, 0.12);
  }
}
const own = {}; // one object, filled again for every picture
/** the numbers of the camera for somebody of this size */
function scaled(C, { up, aim, out }) {
  Object.assign(own, C);
  own.high = C.high * up;
  own.aimHigh = C.aimHigh * aim;
  for (const k of ['dist', 'side', 'aimDist', 'aimSide', 'aimOut']) own[k] = C[k] * out;
  return own;
}
const SLANT = 0.75; // the camera has reached its shoulder three quarters of the way back
// where to look from when something covers the picture: which shoulder and how far over it, how much higher, how dear that is, how far back
const TRY = [1, 0.7, 0.5, 0.36, 0.31].flatMap((m) =>
  [
    [1, 0, 0],
    [0.65, 0, 0.01],
    [-1, 0, 0.02],
    [1, 0.4, 0.02],
    [0.35, 0, 0.03],
  ].map((q) => [...q, m]),
);
const ACROSS = [-0.78, -0.56, -0.33, -0.11, 0.11, 0.33, 0.56, 0.78], // the middle half, for a picture of 16 by 9
  DOWN = [-0.42, -0.14, 0.14, 0.42];
const FEEL = [
  [0.2, 0.25],
  [-0.2, 0.25],
];
