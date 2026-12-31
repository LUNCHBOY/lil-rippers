// What a Lil Ripper is doing right now: dashing, guarding, running hot, dying. Drawn from the state, so it is always true.
import { THREE } from '../../render.js';
import { clamp, smooth } from '../../util.js';
import { P } from '../../throwfx/ink.js';
import { BOWL, RIPPER } from '../words.js';
import { K, floorAt } from './marks.js';
import { Ribbons } from './ribbon.js';
import { Shield } from './shield.js';
import { Field } from './field.js';
import { T } from '../sim/rules.js';
import { wave, shut, spark, aim, pop } from './motion.js';
const A = new THREE.Vector3(),
  B = new THREE.Vector3(),
  N = new THREE.Vector3(),
  UP = new THREE.Vector3(0, 1, 0);
const POWER = 2.4; // metres a second: slower than that is no dash any more, plain rolling is 1 to 2.5
export class Live {
  constructor(fx) {
    this.fx = fx;
    this.ribbons = new Ribbons(2);
    this.walls = new Shield();
    this.fields = new Field();
    this.s = [0, 1].map(() => ({
      run: 0,
      push: 0,
      on: false,
      fast: false,
      ran: false,
      age: 0,
      up: 0,
      px: 1,
      pz: 0,
      gone: 0,
      wx: 0,
      wz: 0,
      wall: 0,
      guard: 0,
      gT: 0,
      perfect: 0,
      wob: 0,
      heat: 0,
      shot: 0, // seconds left of the stroke behind a perfect rip
      hit: 0, // and of the one behind somebody who was hit
      out: -1, // seconds since it left the bowl, while it still flies. -1: it does not
      wide: 1,
      low: 0, // until the next sparks of one that is nearly gone
      rattle: 0, // and until it rattles again
      full: false,
    }));
  }
  clear() {
    this.ribbons.clear();
    this.walls.clear();
    this.fields.clear();
    for (const s of this.s) (s.on = s.ran = false), (s.run = s.push = s.guard = s.wob = s.heat = s.shot = s.hit = s.low = s.rattle = 0), (s.out = -1);
  }
  dash(seat, key) {
    const fx = this.fx,
      n = fx.now[seat];
    fx.sound.dash(fx.pan(n));
    this.power(seat);
  }
  /** the power field comes up. It goes out at the first contact, or when it is no longer fast */
  power(seat) {
    const s = this.s[seat];
    (s.on = true), (s.fast = false), (s.age = s.gone = 0);
  }
  /** it ran into something */
  touch(seat) {
    this.s[seat].on = false;
  }
  /** a perfect rip: a broad stroke behind it, from the hand to the floor */
  shoot(seat) {
    const c = this.fx.col[seat];
    this.ribbons.start(seat, c.main, P.butter);
    this.s[seat].shot = 0.42;
  }
  /** it was hit, and flies: a clear stroke behind it in its own colour, whatever its speed */
  thrown(seat, size) {
    const c = this.fx.col[seat],
      s = this.s[seat];
    this.ribbons.start(seat, c.main, P.white);
    s.hit = size > 2 ? 0.5 : 0.3;
    s.wide = size > 2 ? 1.4 : 1;
    s.run = s.wide;
  }
  /** out of the bowl: the broadest stroke of all, on it from the lip until it lands */
  leaves(seat) {
    const s = this.s[seat];
    if (!(s.run > 0)) this.ribbons.start(seat, this.fx.col[seat].main, P.white);
    s.out = 0;
    s.run = s.shot = s.hit = 0;
  }
  landed(seat) {
    this.s[seat].out = -1;
  }
  /** the last spin begins: one ring runs in from the edge, and from now on what they leave behind is white */
  guard(seat, perfect, key) {
    const fx = this.fx,
      s = this.s[seat],
      c = fx.col[seat],
      n = fx.now[seat];
    if (!perfect) {
      // one that let half of it through: a dull knock and the arc gives
      if (fx.t - s.gT > 0.05) fx.sound.guard(false, fx.pan(n)), fx.numbers.say(seat, 'Guard', key);
      s.gT = fx.t;
      return;
    }
    fx.sound.guard(true, fx.pan(n));
    fx.numbers.say(seat, 'Perfect', key, 0.075);
    if (!fx.busy) fx.wipe();
    s.perfect = 1;
    fx.pos(seat, A);
    fx.between(N, seat);
    B.copy(A).addScaledVector(N, 0.18);
    // a bright ring that stands up like a plate and rings out, and two glints. Thin and clean against the dirty star of a hit
    for (const [r, w, col, wait, life] of [
      [0.62, 0.13, P.white, 0, 0.34],
      [0.44, 0.1, c.main, 0.02, 0.28],
    ]) {
      const m = fx.air.spawn(K.DISC, life, key, seat).col(col);
      m.p.copy(B);
      m.look(r);
      m.x0 = m.grow = 0.42;
      m.x1 = w;
      m.k0 = w * 0.42;
      m.wait = wait;
      m.bias = 0.8;
      m.move = wave;
    }
    for (const [x, y, z, w] of [
      [0.2, 0.17, 0.12, 0],
      [-0.19, -0.05, 0.08, 0.05],
    ]) {
      const m = fx.air.spawn(K.SHAPE, 0.3, key, seat).col(P.white, c.pale);
      m.cell = 'glint';
      m.p.copy(B).addScaledVector(fx.axes.x, x).addScaledVector(fx.axes.y, y);
      m.look(z, 0.2);
      m.x0 = z;
      m.wait = w;
      m.bias = 0.3;
      m.move = pop;
    }
    fx.crowd(0.3);
    fx.faces.ask('cool', seat, 5.2, key);
  }
  whiff(seat, key) {
    // met nothing: the arc falls apart. It is open now, and that has to be seen
    const fx = this.fx,
      n = fx.now[seat],
      c = fx.col[seat];
    fx.sound.whiff(fx.pan(n));
    const m = fx.floor.spawn(K.DISC, 0.3, key, seat).col(c.pale);
    m.p.set(n.x, 0.03, n.z);
    m.lie(0.27);
    m.x1 = 0.1;
    m.k1 = 7;
    m.move = shut;
  }
  wobble(seat, key) {
    const fx = this.fx;
    fx.sound.wobble(fx.pan(fx.now[seat]));
  }
  edge(seat, key) {
    // hanging over the lip: drops of sweat jump off it
    const fx = this.fx;
    fx.sound.edge(fx.pan(fx.now[seat]));
    fx.crowd(0.35);
    fx.faces.ask('edge', seat, 6, key);
    fx.pos(seat, A);
    N.set(-A.x, 0, -A.z).normalize();
    for (let i = -1; i < 2; i++) {
      const m = fx.air.spawn(K.SHAPE, 0.42, key, seat).col(P.white, P.sky, P.white);
      m.cell = 'drop';
      m.p.copy(A);
      m.p.y += 0.1;
      m.vel.set(N.x * 0.5 - N.z * i * 0.7, 1.5 - Math.abs(i) * 0.3, N.z * 0.5 + N.x * i * 0.7);
      m.look(0.04, -i * 0.5);
      m.x0 = 0.045;
      m.bias = 0.2;
      m.move = sweat;
    }
  }
  /** back from the edge: everybody breathes again */
  saved(seat, key) {
    const fx = this.fx,
      n = fx.now[seat],
      c = fx.col[seat];
    fx.sound.crowd(0.6, 'yes');
    fx.faces.ask('saved', seat, 6.4, key);
    fx.pos(seat, A);
    N.set(-n.x, 0, -n.z).normalize();
    fx.hits.sparks(A, N.x, N.z, 5, { a: c.main, v: 1.6, fan: 0.5, up: 0.7, long: 0.09, wide: 0.009, life: 0.28, key, seat }); // prettier-ignore
  }
  update(dt, bowl) {
    const fx = this.fx;
    for (let i = 0; i < 2; i++) {
      const n = fx.now[i],
        s = this.s[i],
        q = n.s,
        c = fx.col[i];
      if (!n.alive) {
        s.heat = 0;
        if (s.out >= 0 && bowl > 0) {
          s.out += bowl;
          // it swells as it leaves, nearly as wide as the Lil Ripper itself
          this.ribbons.add(i, n.x, n.y + 0.1, n.z, 0.08 + 0.05 * smooth(0, 0.12, s.out));
        }
        continue;
      }
      // a dash or a rush pushes forward inside a power field, that is its trail too
      // speed itself is drawn: a thin line at a run, a broad one at full tilt. Slow ones leave nothing
      const run = q.dashT > 0 || q.rush > 0,
        fast = smooth(1.5, 4.2, n.v),
        shot = s.shot > 0 || s.hit > 0,
        want = s.hit > 0 ? s.wide : shot ? 1.25 : run || s.push > 0 ? 0 : fast * 0.32;
      if (shot) (s.shot = Math.max(0, s.shot - bowl)), (s.hit = Math.max(0, s.hit - bowl));
      if (want > 0.04 && !s.run && !shot && !(q.dashT > 0)) this.ribbons.start(i, c.main, fx.battle?.bag?.late ? P.white : c.pale); // prettier-ignore
      s.run = want > s.run ? Math.min(want, s.run + bowl * 9) : Math.max(want < 0.04 ? 0 : want, s.run - bowl * 5);
      if (s.run > 0 && bowl > 0) this.ribbons.add(i, n.x, n.y + 0.1, n.z, 0.088 * s.run * (n.size || 1));
      this.wall(i, n, s, c, bowl);
      this.field(i, n, s, run, c, bowl, dt);
      this.shield(i, n, s, q, c, dt);
      this.fire(i, n, s, q, c, dt);
      this.dying(i, n, s, c, bowl);
      this.low(i, n, s, bowl);
    }
    this.ribbons.update(bowl);
  }
  field(i, n, s, run, c, bowl, dt) {
    const rush = n.s.rush > 0;
    if (rush && !s.ran) this.power(i);
    s.ran = rush;
    s.age += bowl;
    if (n.v > POWER) s.fast = true;
    else if (s.fast || (!run && s.age > 0.12)) s.on = false;
    s.push = s.on ? Math.min(1, s.push + bowl * 14) : Math.max(0, s.push - dt * 6);
    this.fx.pos(i, A);
    // it points along the way really gone, and does not flip when it bounces off a hit
    const x = A.x - s.wx,
      z = A.z - s.wz,
      l = Math.hypot(x, z),
      same = x * s.px + z * s.pz > 0;
    if (l > 0.004 && l < 0.6 && (same || s.push < 0.12)) {
      const k = s.push < 0.12 ? 1 : 0.35;
      (s.px += (x / l - s.px) * k), (s.pz += (z / l - s.pz) * k);
    }
    if (bowl > 0) (s.wx = A.x), (s.wz = A.z), (s.gone += l < 0.6 ? l : 0);
    this.fields.put(i, s.push, A, s.px, s.pz, s.gone, n.size || 1, c, this.fx.t);
  }
  /** at full tilt along the lip the crown grinds on it: sparks up the wall */
  wall(i, n, s, c, bowl) {
    const r = Math.hypot(n.x, n.z);
    if (r < BOWL.r * 0.76 || n.v < 2.6 || !bowl) return;
    s.wall -= bowl;
    if (s.wall > 0) return;
    s.wall = 0.06;
    const fx = this.fx,
      k = smooth(2.6, 4.6, n.v);
    A.set(n.x + (n.x / r) * 0.12, n.y + 0.09, n.z + (n.z / r) * 0.12);
    for (let j = 0; j < 1 + Math.round(k); j++) {
      const w = fx.air.spawn(K.NEEDLE, 0.16 + 0.14 * fx.rnd(), '', i).col(j % 2 ? P.butter : c.main, P.butter, P.white);
      w.p.copy(A);
      w.vel.set(-n.vx * 0.3 + (n.x / r) * fx.rnd(), 0.9 + 1.5 * fx.rnd() * (0.5 + k), -n.vz * 0.3 + (n.z / r) * fx.rnd()); // prettier-ignore
      w.x0 = 0.05 + 0.06 * k;
      w.x1 = 0.007 + 0.004 * k;
      w.bias = 0.12;
      w.move = spark;
      aim(w, w.x0, w.x1);
    }
  }
  shield(i, n, s, q, c, dt) {
    const on = q.guardT > 0 ? 1 : 0;
    s.up = s.guard > 0 ? s.up + dt : 0;
    s.guard = on ? Math.min(1, s.guard + dt * 16) : Math.max(0, s.guard - dt * 11);
    const fx = this.fx;
    fx.pos(i, A);
    this.walls.put(i, s.guard, q.guardT > 0 && q.guardT <= T.ripVerb.perfect ? 1 : 0, A, q.gx, q.gz, n.size || 1, c, fx.t, s.up);
    if (s.guard <= 0.02) return;
    N.set(q.gx, 0, q.gz);
    // and one clean band in front of it, so that its width reads from above too
    const m = fx.air.put(K.ARC).col(c.main, c.main, c.pale),
      z = 0.27 * (n.size || 1) * (0.8 + 0.2 * s.guard);
    fx.pos(i, m.p);
    B.set(N.x, 0.3, N.z).normalize();
    A.crossVectors(UP, B).normalize();
    m.u.copy(A).multiplyScalar(z);
    m.v.copy(B).multiplyScalar(z);
    m.k0 = 0.24 * s.guard;
    m.k1 = ((T.ripVerb.guardArc * Math.PI) / 360) * s.guard;
    m.bias = 0.1;
  }
  /** heat, from half full: a rim of hot paint round the crown, low and close, painted twelve times a second. Never over the face */
  fire(i, n, s, q, c, dt) {
    const want = q.heat >= 0.5 ? 0.45 + 0.55 * smooth(0.5, 1, q.heat) : 0;
    s.heat += (want - s.heat) * (1 - Math.exp(-dt * 7));
    const full = q.heat >= 0.999;
    if (full && !s.full) this.fx.sound.full(this.fx.pan(n));
    else if (q.heat >= 0.5 && !s.half) this.fx.sound.half(this.fx.pan(n));
    s.full = full;
    s.half = q.heat >= 0.5;
    if (s.heat < 0.06 || n.spin < 0.05) return;
    const fx = this.fx,
      beat = Math.floor(fx.t * 12),
      z = (n.size || 1) * RIPPER.r,
      m = fx.air.put(K.STAR).col(c.main, c.main, full ? P.butter : c.pale);
    fx.pos(i, m.p);
    // flat round the crown, tipped a little towards us
    m.u.copy(fx.axes.x);
    m.v.copy(fx.axes.y).lerp(UP, 0.12);
    B.crossVectors(m.u, UP).normalize();
    m.v.copy(B).multiplyScalar(-0.8).addScaledVector(UP, 0.35);
    const r = z * (1.28 + 0.42 * s.heat);
    m.u.multiplyScalar(r);
    m.v.multiplyScalar(r);
    m.k0 = 15;
    m.k1 = 0.8;
    m.sd = noise(beat);
    m.bias = 0.02;
  }
  /** hardly any health left: now and then it spits a few sparks, never at an even beat. Only every few seconds one also hears it, softly: more than that grates */
  low(i, n, s, bowl) {
    if (n.whole >= 0.3 || n.whole <= 0 || !bowl || (this.fx.battle?.phase ?? 2) !== 2) return;
    s.low -= bowl;
    s.rattle -= bowl;
    if (s.low > 0) return;
    const fx = this.fx,
      a = fx.rnd() * 6.283;
    s.low = 0.2 + 0.25 * fx.rnd();
    fx.pos(i, A);
    A.x += Math.cos(a) * RIPPER.r * 0.8;
    A.z += Math.sin(a) * RIPPER.r * 0.8;
    fx.hits.sparks(A, Math.cos(a), Math.sin(a), 3, { a: P.butter, e: P.white, v: 1.3, fan: 0.5, up: 1.1, long: 0.06, wide: 0.008, life: 0.26, seat: i }); // prettier-ignore
    if (s.rattle > 0) return;
    s.rattle = 2.5 + 1.5 * fx.rnd();
    fx.sound.rattle(fx.pan(n));
  }
  /** running out: two short strokes at its sides, in turns */
  dying(i, n, s, c, bowl) {
    const low = clamp((0.3 - n.spin) / 0.2);
    if (low <= 0 || n.spin <= 0.005) return;
    const fx = this.fx;
    s.wob += bowl * (7 + 6 * low);
    const side = Math.sin(s.wob);
    fx.pos(i, A);
    if (Math.abs(side) > 0.35) {
      const f = side > 0 ? 1 : -1;
      for (let k = 0; k < 2; k++) {
        const m = fx.air.put(K.SLASH).col(P.white, c.main, P.white),
          z = (0.052 - k * 0.013) * (0.6 + 0.4 * low);
        m.p.copy(A).addScaledVector(fx.axes.x, f * (0.19 + k * 0.05)).addScaledVector(fx.axes.y, 0.035); // prettier-ignore
        m.look(z, -f * 1.57 - f * 0.25);
        m.k0 = 0.32;
        m.k1 = 0.75;
        m.bias = 0.1;
      }
    }
  }
  dispose() {
    this.walls.dispose();
    this.fields.dispose();
    this.ribbons.dispose();
  }
}
const noise = (n) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};
const sweat = (m, a, dt) => {
  m.vel.y -= 6 * dt;
  m.p.addScaledVector(m.vel, dt);
  m.size = m.x0 * (a > 0.7 ? (1 - a) / 0.3 : 1);
};
export { noise, floorAt, spark, aim };
