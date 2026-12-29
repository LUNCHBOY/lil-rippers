// What a top leaves behind while it is fast: the trails of the shop and of ranked seasons (paint.trail). Small flat pieces, few of them, gone in half a second.
//
//   Trails                       the battle's, both tops in one draw call: made by index.js
//   t = trail(parent, { cam, scale, id, floor, a, b })     one top anywhere else (shop, bench). Positions are the parent's.
//   t.set(id, a, b)              'none' or an unknown one draws nothing. a, b: the top's paint, for `paint` and `ribbon`
//   t.update(dt, pos, speed)     pos: its foot. speed as in a battle, 3 is full
//   t.demo(dt, pos, r)           for a top that stands still: the trail runs round it, r metres out
//   t.clear(), t.dispose()
//   drawTrail(ctx, id, size, { a, b })     a still picture of it, for a list: trail-still.js
//
// They never tell anything about the fight, so they keep out of it: behind the two and behind every other paint, none while the bowl is held,
// none within QUIET of a hit, none when the two are close to each other, none for one that was just hit (then the clear stroke of live.js is
// the news), none in sudden death. What is still lying there when a hit comes goes at once.
import { THREE } from '../../render.js';
import { clamp } from '../../util.js';
import { P } from '../../throwfx/ink.js';
import { RIPPER } from '../words.js';
import { K, Marks, LAYER, BEHIND, floorAt } from './marks.js';
import { EYE, aim } from './motion.js';
export { drawTrail } from './trail-still.js';
const QUIET = 0.35, // seconds without any after a hit
  NEAR = 0.52, // metres between the two: closer than this nobody leaves anything
  SLOW = 1.25, // m/s: slower ones leave nothing
  FAST = 2.6, // from here on all of it
  GAP = 1 / 34; // seconds between two pieces at least, however fast it is
const A = new THREE.Vector3(),
  N = new THREE.Vector3(),
  M = new THREE.Matrix4(),
  AHEAD = new THREE.Vector3(0, 0, 1),
  AXES = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0) };
/** what the next piece is made from. One for all, filled anew each time: x y z where it begins (just behind the foot), dx dz where the top goes,
 *  s which side of it, r a chance number, k the scale, g the ground there, n which piece it is */
const o = { x: 0, y: 0, z: 0, dx: 0, dz: 1, s: 1, r: 0, k: 1, g: 0, n: 0, a: P.vermilion, b: P.cream, floor: floorAt };
// ---------- how they move. x0: size, x2: the ground under it. None of them fades: they get smaller
const end = (a, from = 0.6) => (a > from ? 1 - ((a - from) / (1 - from)) ** 2 : 1);
const born = (a) => Math.min(1, 0.45 + a * 6);
const fly = (m, dt, g, drag) => {
  if (!(dt > 0)) return;
  const f = Math.exp(-drag * dt);
  m.vel.x *= f;
  m.vel.z *= f;
  m.vel.y = m.vel.y * f - g * dt;
  m.p.addScaledVector(m.vel, dt);
  if (m.p.y < m.x2) {
    m.p.y = m.x2;
    m.vel.y *= -0.35;
  }
};
const ember = (m, a, dt) => {
  fly(m, dt, 6, 2);
  aim(m, m.x0 * (1 - a * 0.7), m.x1 * end(a, 0.3));
};
const twirl = (m, a, dt) => {
  fly(m, dt, 1.2, 4);
  m.turn += m.x1 * dt;
  m.size = m.x0 * born(a) * end(a, 0.45);
};
/** a petal or a leaf: rocks from side to side and shows its narrow side */
const flutter = (m, a, dt) => {
  fly(m, dt, 1.5, 3.4);
  const q = m.sd * 6.283 + m.t * m.x1;
  m.p.addScaledVector(AXES.x, Math.cos(q) * 0.16 * dt);
  m.turn = m.k0 + Math.sin(q) * 0.7;
  m.wide = 0.45 + 0.55 * Math.abs(Math.cos(q * 0.7));
  m.size = m.x0 * born(a) * end(a, 0.65);
};
const sink = (m, a, dt) => {
  fly(m, dt, 0.5, 5);
  m.turn += m.x1 * dt;
  m.size = m.x0 * born(a) * end(a, 0.6);
};
/** up it goes, wobbles, and is suddenly not there */
const rise = (m, a, dt) => {
  fly(m, dt, -1.1, 3);
  const w = Math.sin(m.t * 16 + m.sd * 6) * 0.07;
  m.wide = 1 + w;
  m.size = m.x0 * Math.min(1, 0.3 + a * 3) * (1 - w * 0.5) * (a > 0.88 ? 1.22 : 1);
};
const lying = (m, a) => {
  m.grow = Math.min(1, 0.55 + a * 5);
  m.alpha = end(a, 0.45);
};
const thin = (m, a) => {
  m.v.setLength(m.x0 * (0.4 + 0.6 * Math.min(1, a * 8)) * end(a, 0.2) + 1e-5);
};
const drift = (m, a, dt) => {
  fly(m, dt, -0.25, 4);
  m.size = m.x0 * (0.7 + 0.5 * a) * end(a, 0.4);
};
const wander = (m, a, dt) => {
  const q = m.sd * 6.283 + m.t * 7;
  fly(m, dt, 0, 5);
  m.p.addScaledVector(AXES.x, Math.cos(q) * 0.22 * dt).addScaledVector(AXES.y, Math.sin(q * 1.7) * 0.2 * dt);
  m.turn = Math.sin(q) * 0.35;
  m.size = m.x0 * born(a) * end(a, 0.75);
};
const splash = (m, a, dt) => {
  fly(m, dt, 7, 1.2);
  // the point of a drop is behind it
  m.turn = Math.atan2(m.vel.dot(AXES.x), -m.vel.dot(AXES.y));
  m.size = m.x0 * end(a, 0.6);
};
const pour = (m, a, dt) => {
  m.p.y -= m.x1 * dt;
  m.alpha = m.p.y - m.x2 < m.x0 * 0.6 ? 0 : 1;
};
const plip = (m, a) => {
  m.grow = 0.35 + 0.65 * a;
  m.k0 = 0.34 * (1 - a) + 0.02;
  m.alpha = end(a, 0.5);
};
const strike = (m, a) => {
  m.size = m.x0 * (a < 0.12 ? 1.25 : 1) * end(a, 0.6);
};
// ---------- the pieces
/** where it starts: so far out to its side, so high */
const from = (T, k, life, side, up) => {
  const m = T.marks.spawn(k, life),
    q = side * o.s * o.k;
  m.p.set(o.x - o.dz * q, o.y + up * o.k, o.z + o.dx * q);
  m.x2 = o.g + 0.012 * o.k;
  m.bias = 0.03;
  return m;
};
/** thrown: back along its way, out to its side, up. In metres a second */
const send = (m, back, side, up) => {
  const k = o.k,
    q = side * o.s;
  m.vel.set((-o.dx * back - o.dz * q) * k, up * k, (-o.dz * back + o.dx * q) * k);
  return m;
};
const cell = (m, name, size, turn = 0) => {
  m.cell = name;
  m.x0 = size * o.k;
  return m.look(m.x0 * 0.45, turn);
};
/** lies on the ground, whatever its slope */
const lay = (m, r) => {
  const d = 0.03 * o.k,
    { x, z } = m.p;
  N.set(o.floor(x - d, z) - o.floor(x + d, z), 2 * d, o.floor(x, z - d) - o.floor(x, z + d)).normalize();
  m.p.y = o.floor(x, z) + 0.008 * o.k;
  return m.on_(N, r * o.k, r * o.k, AHEAD, o.r * 6);
};
const PAPER = [
  ['#f2552c', '#c23a1e'],
  ['#ffd56b', '#dd9a40'],
  ['#4fc3c9', '#2f8f9c'],
  ['#fff1d6', '#d8c6b4'],
];
const LEAF = [
  ['#d9793a', '#b3532f'],
  ['#c9a13f', '#93732f'],
  ['#8f9445', '#666b32'],
];
/** every: metres between two pieces. make: puts one there */
export const TRAILS = {
  sparks: {
    every: 0.05,
    make(T) {
      const m = from(T, K.NEEDLE, 0.32, 0.05, 0.03).col('#e88a3c', '#e88a3c', '#f6c866');
      send(m, 0.5 + 0.5 * o.r, 0.55 * o.r, 0.7 + 0.7 * o.r);
      m.x0 = 0.05 * o.k;
      m.x1 = 0.012 * o.k;
      m.move = ember;
      aim(m, m.x0, m.x1);
    },
  },
  stars: {
    every: 0.1,
    make(T) {
      const m = send(from(T, K.STAR, 0.46, 0.085, 0.08), 0.25, 0.3, 0.45).col('#f3c65c', '#dd9a40', '#f9e2a4');
      m.k0 = 5;
      m.k1 = 0.5;
      m.x0 = (0.036 + 0.014 * o.r) * o.k;
      m.x1 = 7 * o.s;
      m.look(m.x0 * 0.45, o.r * 6);
      m.move = twirl;
    },
  },
  petals: {
    every: 0.085,
    make(T) {
      const m = send(from(T, K.SHAPE, 0.5, 0.08, 0.1), 0.2, 0.35, 0.5).col('#f3b1c4', '#dd7f9b', '#c4597b');
      cell(m, 'petal', 0.036 + 0.01 * o.r);
      m.k0 = o.r * 6;
      m.x1 = 9 * o.s;
      m.move = flutter;
    },
  },
  paint: {
    every: 0.1,
    make(T) {
      const c = o.n % 3 === 2 ? o.b : o.a,
        m = lay(from(T, K.SPLAT, 0.5, 0.055, 0), 0.05 + 0.03 * o.r).col(c, c, c);
      m.grow = 0.55;
      m.move = lying;
    },
  },
  snow: {
    every: 0.085,
    make(T) {
      const m = send(from(T, K.SHAPE, 0.5, 0.09, 0.1), 0.15, 0.3, 0.3).col('#e6eef4', '#b4cbe0', '#e6eef4');
      cell(m, 'snow', 0.03 + 0.012 * o.r, o.r * 3);
      m.x1 = 2.4 * o.s;
      m.move = sink;
    },
  },
  bubbles: {
    every: 0.1,
    make(T) {
      const m = send(from(T, K.SHAPE, 0.36 + 0.14 * o.r, 0.075, 0.05), 0.1, 0.3, 0.25).col('#e4f2f4', '#8cc7d8');
      cell(m, 'bubble', 0.022 + 0.026 * o.r);
      m.move = rise;
    },
  },
  ribbon: {
    every: 0.085,
    chain: true,
    make(T, q) {
      // half a turn of the band: from where the last one ended to here
      const w = (o.n % 2 ? 1 : -1) * 0.014 * o.k,
        c = o.n % 2 ? o.a : o.b;
      A.set(o.x - o.dz * w, o.y + 0.07 * o.k, o.z + o.dx * w);
      if (q.tied) {
        const m = T.marks.spawn(K.SHAPE, 0.42).col(c, c, o.n % 2 ? o.b : o.a);
        m.cell = 'twist';
        m.x0 = 0.034 * o.k;
        m.span(q.end, A, m.x0, EYE);
        m.u.multiplyScalar(1.12);
        m.bias = 0.02;
        m.move = thin;
        thin(m, 0);
      }
      q.end.copy(A);
      q.tied = true;
    },
  },
  leaves: {
    every: 0.1,
    make(T) {
      const l = LEAF[o.n % 3],
        m = send(from(T, K.SHAPE, 0.5, 0.085, 0.07), 0.15, 0.4, 0.6).col(l[0], l[1], l[1]);
      cell(m, 'leaf', 0.044 + 0.012 * o.r);
      m.k0 = o.r * 6;
      m.x1 = 8 * o.s;
      m.move = flutter;
    },
  },
  mist: {
    every: 0.075,
    make(T) {
      const m = send(from(T, K.PUFF, 0.48, 0.05, 0.03), 0.1, 0.25, 0.08).col('#b7c6d4', '#94a8bd');
      m.x0 = (0.042 + 0.026 * o.r) * o.k;
      m.look(m.x0 * 0.7, 0, 1.35);
      m.move = drift;
    },
  },
  notes: {
    every: 0.12,
    make(T) {
      const c = ['#ffd56b', '#ff8a6a', '#8fe0c8'][o.n % 3],
        m = send(from(T, K.SHAPE, 0.55, 0.085, 0.1), 0.12, 0.4, 0.3).col(c, c, c);
      cell(m, 'note', 0.04 + 0.01 * o.r, (o.r - 0.5) * 0.7);
      m.move = rise;
    },
  },
  fireflies: {
    every: 0.14,
    make(T) {
      const m = send(from(T, K.SHAPE, 0.5, 0.1, 0.1), 0.1, 0.5, 0.35).col('#f2dc6a', '#b9cf5a', '#4a4a3a');
      cell(m, 'firefly', 0.034 + 0.008 * o.r);
      m.move = wander;
    },
  },
  spray: {
    every: 0.045,
    make(T) {
      const m = from(T, K.SHAPE, 0.34, 0.07, 0.01).col('#cfe8f0', '#6fb4d2');
      send(m, 0.2 + 0.3 * o.r, 0.55 + 0.4 * o.r, 0.9 + 0.7 * o.r);
      cell(m, 'drop', 0.026 + 0.014 * o.r);
      m.move = splash;
    },
  },
  rain: {
    every: 0.045,
    make(T) {
      const h = 0.3 + 0.08 * o.r,
        side = 0.11 * o.r,
        m = from(T, K.NEEDLE, 0.2, side, 0).col('#79a9c9', '#79a9c9', '#b8d6e4');
      m.p.y = o.g + h * o.k;
      m.x0 = 0.058 * o.k;
      m.x1 = (h / 0.2) * o.k;
      m.u.set(0, -m.x0, 0);
      m.v.copy(AXES.x).multiplyScalar(0.0095 * o.k);
      m.move = pour;
      if (o.n % 2) return;
      const w = lay(from(T, K.DISC, 0.22, side, 0), 0.036).col('#8fb9d4');
      w.wait = 0.17;
      w.grow = 0.35;
      w.k0 = 0.3;
      w.move = plip;
    },
  },
  // ---- from a ranked season
  confetti: {
    every: 0.05,
    make(T) {
      const c = PAPER[o.n % 4],
        m = send(from(T, K.CHIP, 0.55, 0.09, 0.09), 0.2, 0.4 + 0.3 * o.r, 0.6 + 0.4 * o.r).col(c[0], c[1]);
      m.x0 = (0.02 + 0.009 * o.r) * o.k;
      m.look(m.x0 * 0.45, o.r * 6);
      m.k0 = o.r * 6;
      m.x1 = 13 * o.s;
      m.move = flutter;
    },
  },
  // each bolt is there at once, stands for a blink, and is gone from the top down
  lightning: {
    every: 0.13,
    make(T) {
      const m = from(T, K.SHAPE, 0.26, 0.085, 0.085).col('#fff1a8', '#f5b92e', '#f5b92e');
      cell(m, 'bolt', 0.06 + 0.016 * o.r, (o.r - 0.5) * 0.8);
      m.flipX = o.s;
      m.move = strike;
    },
  },
};
const kindOf = (id) => (typeof id === 'string' && Object.hasOwn(TRAILS, id) ? TRAILS[id] : null);
/** where it was, and how far it came since the last piece */
const track = () => ({ x: 0, z: 0, far: 0, wait: 0, n: 0, on: false, tied: false, end: new THREE.Vector3() });
export class Trails {
  constructor({ tops = 2, scale = 1, floor = floorAt, order = BEHIND + 0.05, behind = true } = {}) {
    this.marks = new Marks({ cap: 40 * tops, now: 1, behind, order });
    this.mesh = this.marks.mesh;
    this.scale = scale;
    this.floor = floor;
    this.q = Array.from({ length: tops }, track);
    this.seed = 7;
    this.quiet = 0;
  }
  rnd() {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647;
  }
  /** a hit, or anything else that takes the picture: all of it goes, and nothing new comes for a while */
  hush(t = QUIET) {
    this.marks.sweep();
    this.quiet = t;
    this.untie();
  }
  untie() {
    for (const q of this.q) q.tied = q.on = false;
  }
  /** top i stands at p and moves at speed v. It leaves a piece when it has come far enough. thin: 0..1, how many of them */
  run(i, id, p, v, dt, a, b, much = 1) {
    const q = this.q[i],
      kind = kindOf(id);
    if (!kind || v < SLOW || !(dt > 0)) {
      if (dt > 0) q.on = q.tied = false;
      return;
    }
    const x = p.x - q.x,
      z = p.z - q.z,
      d = Math.sqrt(x * x + z * z);
    q.x = p.x;
    q.z = p.z;
    // the first moment, or put somewhere else at once
    if (!q.on || d > 0.5 * this.scale) {
      q.on = true;
      q.tied = false;
      return;
    }
    if (d < 1e-5) return;
    q.far += d / this.scale;
    q.wait -= dt;
    const full = clamp((v - SLOW) / (FAST - SLOW)),
      every = kind.chain ? kind.every : kind.every / ((0.45 + 0.55 * full) * much);
    if (q.far < every || q.wait > 0) return;
    q.far = q.far > 2 * every ? 0 : q.far - every;
    q.wait = GAP;
    q.n++;
    o.dx = x / d;
    o.dz = z / d;
    o.k = this.scale;
    o.floor = this.floor;
    // just behind it, under the edge of its crown
    const back = RIPPER.r * 0.8 * o.k;
    o.x = p.x - o.dx * back;
    o.z = p.z - o.dz * back;
    o.g = this.floor(o.x, o.z);
    o.y = Math.max(p.y, o.g);
    o.s = q.n % 2 ? 1 : -1;
    o.r = this.rnd();
    o.n = q.n;
    o.a = a || P.vermilion;
    o.b = b || P.cream;
    kind.make(this, q);
  }
  /** the battle's, once a frame. dt: the bowl's time */
  battle(fx, dt) {
    AXES.x.copy(fx.axes.x);
    AXES.y.copy(fx.axes.y);
    const b = fx.battle,
      x = fx.now[0].x - fx.now[1].x,
      z = fx.now[0].z - fx.now[1].z;
    if (fx.stop > 0 || fx.busy || (b?.phase ?? 0) !== 2 || b?.bag?.sudden || fx.ended) this.quiet = QUIET;
    this.quiet -= dt;
    if (this.quiet > 0 || x * x + z * z < NEAR * NEAR) this.untie();
    else
      for (let i = 0; i < 2; i++) {
        const t = fx.now[i],
          l = fx.live.s[i],
          g = fx.seats[i]?.ripper?.paint,
          // in the air, hit, just ripped, out: that is news, and the news has paint of its own
          free = t.alive && !(l.hit > 0 || l.shot > 0) && t.s.ground !== 0;
        this.run(i, free ? g?.trail : '', t, t.v, dt, g?.a, g?.b, fx.calm ? 0.5 : 1);
      }
    this.marks.update(dt, AXES, 0);
  }
  clear() {
    this.marks.clear();
    this.quiet = 0;
    this.untie();
  }
  dispose() {
    this.marks.dispose();
  }
}
/** one top, anywhere. Nothing is built before the first real trail */
export function trail(parent, { cam, scale = 1, id = 'none', floor = 0, a, b } = {}) {
  let T = null,
    turn = 0,
    known = false;
  const ground = typeof floor === 'function' ? floor : () => floor,
    was = new THREE.Vector3(),
    p = new THREE.Vector3();
  const t = {
    id: 'none',
    set(id, x = a, y = b) {
      if (id !== t.id) T?.clear();
      t.id = kindOf(id) ? id : 'none';
      a = x;
      b = y;
      if (t.id === 'none' || T) return;
      T = new Trails({ tops: 1, scale, floor: ground, order: 1, behind: false });
      parent.add(T.mesh);
    },
    update(dt, pos, speed) {
      if (!T || !pos) return;
      if (cam) {
        cam.layers.enable(LAYER);
        parent.updateWorldMatrix(true, false);
        const e = M.copy(parent.matrixWorld).invert().multiply(cam.matrixWorld).elements;
        AXES.x.set(e[0], e[1], e[2]).normalize();
        AXES.y.set(e[4], e[5], e[6]).normalize();
        EYE.set(e[12], e[13], e[14]);
      }
      const v = speed ?? (known && dt > 0 ? Math.hypot(pos.x - was.x, pos.z - was.z) / dt / scale : 0);
      was.copy(pos);
      known = true;
      T.run(0, t.id, pos, v, dt, a, b);
      T.marks.update(dt, AXES, 0);
    },
    demo(dt, pos, r = 0.17 * scale) {
      if (!T || !pos) return;
      turn = (turn + (dt * 1.7 * scale) / r) % 6.28319;
      p.set(pos.x + Math.cos(turn) * r, pos.y ?? 0, pos.z + Math.sin(turn) * r);
      t.update(dt, p, 3);
    },
    clear() {
      T?.clear();
      known = false;
    },
    dispose() {
      T?.dispose();
      T = null;
      t.id = 'none';
    },
  };
  t.set(id);
  return t;
}
