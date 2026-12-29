// What a move looks like in the bowl. While one goes on it is drawn from the state, every frame, so it is never wrong; only the moment
// it begins and the moments it lands have a life of their own. Few and large: every move has one shape you know it by.
import { THREE } from '../../render.js';
import { clamp, lerp } from '../../util.js';
import { P } from '../../throwfx/ink.js';
import { BOWL } from '../words.js';
import { SHOUTS } from '../sim/rules.js';
import { PATCH } from '../sim/state.js';
import { whose, isBig, lender } from '../sim/moves.js';
import { K, floorAt } from './marks.js';
import { noise } from './live.js';
import * as tour from './tour.js';
import { going } from './wild.js';
import { slash, shut, pop, dryup, wave } from './motion.js';
const A = new THREE.Vector3(),
  B = new THREE.Vector3(),
  C = new THREE.Vector3(),
  N = new THREE.Vector3(),
  X = new THREE.Vector3(),
  UP = new THREE.Vector3(0, 1, 0),
  TAU = Math.PI * 2;
/** stamped once over whoever it is about. The others have a drawing that stays as long as they do */
const BADGE = { swap: 'swap', freeze: 'snow', rewind: 'back', volley: 'bolt', zip: 'chev', anchor: 'anchor' };
export class Moves {
  constructor(fx) {
    this.fx = fx;
    this.intro = [null, null];
    this.later = []; // what lets go when the bowl moves again
    this.was = [0, 1].map(() => ({ mv: 0, t: 0, vx: 0, vz: 0, ground: 1, stuck: 0, sh: 0 }));
  }
  clear() {
    this.intro = [null, null];
    this.later.length = 0;
  }
  /** a hit or an ending takes the picture */
  over() {
    this.intro[0] = this.intro[1] = null;
  }
  drop(key) {
    for (let i = 0; i < 2; i++) if (this.intro[i]?.key === key) this.intro[i] = null;
    this.later = this.later.filter((q) => q.key !== key);
  }
  core(s) {
    return this.fx.seats[s]?.ripper?.core || 'cat';
  }
  /** whose moves it makes: the raccoon's special is the other one's */
  who(s) {
    const id = this.core(s);
    return id === 'raccoon' && !isBig(this.fx.now[s].s.mv || 0) ? lender(id, this.core(1 - s)) : id;
  }
  special(s, e, key) {
    const id = e.as || this.core(s),
      fx = this.fx;
    fx.sound.special(id, fx.pan(fx.now[s]));
    fx.wipe();
    fx.faces.leave();
    this.over();
    this.intro[s] = { key, t: 0, id };
    this.later.push({ key, s, what: id, big: false });
  }
  sig(s, e, key) {
    const fx = this.fx;
    fx.sound.signature(this.core(s), (e.level ?? 0) >= 4);
    fx.wipe();
    this.over();
    fx.cuts.signature(s, e, key);
    this.later.push({ key, s, what: this.core(s), big: true, rich: (e.level ?? 0) >= 4 });
  }
  shout(s, e, key) {
    this.fx.sound.shout(e.id);
    this.fx.wipe();
    this.over();
    this.fx.cuts.shout(s, e, key);
    this.later.push({ key, s, what: e.id, shout: true });
  }
  /** it gathers itself: a ring closes on it. Whoever watches for it can answer */
  tell(s, e, key) {
    const n = this.fx.now[s],
      m = this.fx.floor.spawn(K.DISC, 0.16, key, s).col(this.fx.col[s].main);
    m.p.set(n.x, 0.014, n.z);
    m.lie(0.46);
    m.x1 = 0.1;
    m.move = shut;
  }
  act(s, e, key) {
    if (e.id === 'corner') this.corner(s, e, key);
    else if (e.id === 'thinair') this.thinair(s, e, key);
    else tour.act(this, s, e, key);
  }
  /** a right angle, drawn thick where it turns: in the way it came, out the way it goes */
  corner(s, e, key) {
    const fx = this.fx,
      c = fx.col[s];
    A.set(e.x, floorAt(e.x, e.z) + 0.1, e.z);
    for (const [x, z, k, a, b, wait] of [
      [e.ox, e.oz, -0.52, c.main, c.deep, 0],
      [e.nx, e.nz, 0.62, P.white, c.pale, 0.05],
    ]) {
      const m = fx.air.spawn(K.STROKE, 0.4, key, s).col(a, b);
      B.set(A.x + x * k, 0, A.z + z * k);
      B.y = floorAt(B.x, B.z) + 0.1;
      if (k < 0) m.span(B, A, 0.05, fx.eye);
      else m.span(A, B, 0.05, fx.eye);
      m.k0 = m.k1 = 1;
      m.wait = wait;
      m.bias = 0.12;
      m.move = dryup;
    }
    const m = fx.floor.spawn(K.SHAPE, 0.34, key, s).col(P.white, c.main, P.white);
    m.cell = 'chev';
    m.p.set(e.x + e.nx * 0.42, 0.014, e.z + e.nz * 0.42);
    m.lie(0.14, Math.atan2(e.nx, e.nz));
    m.wait = 0.05;
    m.move = ends;
    fx.hits.ring(e.x, e.z, 0.4, c.main, key, s, 0.28, 0.16);
    fx.kick(N.set(e.nx, 0, e.nz), 0.015, 0.2);
    fx.sound.cry('snap', 0.6, 0.9, fx.pan(A));
  }
  /** a floor that is not there, ringing: three times, each fainter and wider */
  thinair(s, e, key) {
    const fx = this.fx;
    fx.pos(s, A);
    for (let i = 0; i < 3; i++) {
      const m = fx.air.spawn(K.DISC, 0.44, key, s).col(i === 1 ? P.white : fx.col[s].main);
      m.p.copy(A);
      m.p.y -= 0.06 + i * 0.035;
      m.lie(0.24 + i * 0.13);
      m.grow = m.x0 = 0.35;
      m.x1 = 0.24 - i * 0.06;
      m.k0 = m.x1 * m.x0;
      m.wait = i * 0.07;
      m.move = wave;
    }
    fx.sound.cry('knock', 0.8, 1.7, fx.pan(A));
  }
  effect(s, e) {
    if (e.id === 'stuck' && e.on) this.fx.crowd(0.4);
  }
  // ---------- the moment it lets go
  release(q) {
    const { fx } = this,
      { s, key } = q,
      n = fx.now[s],
      o = fx.now[1 - s],
      c = fx.col[s];
    fx.pos(s, A);
    fx.pos(1 - s, B);
    fx.between(N, s);
    if (q.shout) return this.shouted(q, n, o, c);
    if (q.big) {
      fx.hits.ring(n.x, n.z, 1, q.rich ? P.butter : P.white, key, s, 0.34, 0.14);
      fx.hits.star(A, 0.5, c.main, c.pale, P.white, 11, 0.42, 0.22, key, s);
      fx.kick(N, 0.03, 0.3, 0.02);
      fx.zoom(0.05);
      if (q.rich)
        for (let i = 0; i < 6; i++) {
          const m = fx.air.spawn(K.SHAPE, 0.55, key, s).col(P.butter, P.orange, P.white),
            a = (i / 6) * TAU;
          m.cell = 'glint';
          m.p.copy(A).addScaledVector(fx.axes.x, Math.cos(a) * 0.34).addScaledVector(fx.axes.y, Math.sin(a) * 0.26); // prettier-ignore
          m.look(0.09);
          m.x0 = 0.09;
          m.wait = i * 0.03;
          m.bias = 0.3;
          m.move = pop;
        }
    } else fx.hits.ring(n.x, n.z, q.what === 'puffer' ? 0.8 : 0.5, c.main, key, s, 0.3, 0.16);
    if (q.what === 'octopus' && !q.big) {
      // it spits: three blots on their way
      for (let i = 0; i < 3; i++) {
        const m = fx.air.spawn(K.SPLAT, 0.2, key, s).col(P.plum, P.ink, c.pale);
        m.p.copy(A);
        m.vel.copy(B).sub(A).multiplyScalar(5);
        m.vel.y += 0.7;
        m.look(0.1 - i * 0.02, i);
        m.wait = i * 0.03;
        m.bias = 0.2;
        m.move = lob;
      }
    }
  }
  /** a shout: something the person does to the bowl from outside. Big, plain, once */
  shouted(q, n, o, c) {
    const { fx } = this,
      { s, key, what } = q,
      on = { freeze: 1, volley: 1, bubble: 1, portal: 1, anchor: 1 }[what] ? 1 - s : s,
      at = on === s ? A : B,
      w = on === s ? n : o;
    const id = BADGE[what];
    if (id) {
      // stamped over whoever it is about
      const m = fx.air.spawn(K.SHAPE, 0.6, key, s).col(...(what === 'freeze' ? [P.white, P.sky, P.white] : [c.main, c.deep, P.white])); // prettier-ignore
      m.cell = id;
      m.p.copy(at);
      m.p.y += 0.36;
      m.look(0.2);
      m.x0 = 0.2;
      m.bias = 0.35;
      m.move = pop;
    }
    fx.hits.ring(w.x, w.z, 0.56, c.main, key, s, 0.32, 0.18);
    if (what === 'swap') {
      // two strokes, round each other
      for (const f of [-1, 1])
        for (let i = 0; i < 6; i++) {
          const m = fx.air.spawn(K.STROKE, 0.42, key, s).col(f < 0 ? c.main : P.white, f < 0 ? c.deep : c.pale);
          bow(A, B, i / 6, f * 0.34, X);
          bow(A, B, Math.min(1, (i + 1.9) / 6), f * 0.34, C);
          m.span(X, C, 0.045, fx.eye);
          m.k0 = m.k1 = 1;
          m.wait = (f < 0 ? i : 5 - i) * 0.02;
          m.bias = 0.12;
          m.move = dryup;
        }
    } else if (what === 'volley') {
      const m = fx.air.spawn(K.SLASH, 0.36, key, s).col(P.white, c.main, P.white);
      m.p.copy(B);
      m.p.y -= 0.05;
      m.look(0.46, 0.5);
      m.k0 = 0.36;
      m.k1 = -0.9;
      m.bias = 0.25;
      m.move = slash;
      fx.hits.star(B, 0.4, c.main, P.butter, P.white, 9, 0.45, 0.24, key, s);
      fx.kick(UP, 0.05, 0.4, 0.03);
    } else if (what === 'zip' || what === 'steer') {
      for (let i = 0; i < 3; i++) {
        const m = fx.floor.spawn(K.SHAPE, 0.34, key, s).col(i ? c.main : P.white, c.main, P.white);
        m.cell = 'chev';
        m.p.set(n.x + N.x * (0.3 + i * 0.22), 0.014, n.z + N.z * (0.3 + i * 0.22));
        m.lie(0.13, Math.atan2(N.x, N.z));
        m.wait = i * 0.04;
        m.move = ends;
      }
    } else if (what === 'rewind') {
      const m = fx.floor.spawn(K.SWIRL, 0.6, key, s).col(c.main, c.pale);
      m.p.set(n.x, 0.014, n.z);
      m.lie(0.6);
      m.k0 = 3;
      m.k1 = -1.4;
      m.move = unwind;
    } else if (what === 'giant') {
      fx.kick(UP, 0.03, 0, 0.02);
    } else if (what === 'freeze') fx.hits.star(B, 0.36, P.sky, P.white, P.white, 6, 0.24, 0.3, key, s);
    fx.crowd(0.6);
  }
  // ---------- every frame
  update(dt, bowl) {
    const fx = this.fx;
    if (!fx.stop && this.later.length) {
      for (const q of this.later) this.release(q);
      this.later.length = 0;
    }
    for (let s = 0; s < 2; s++) {
      this.begin(s, dt);
      const n = fx.now[s],
        w = this.was[s],
        q = n.s;
      if (n.alive && (!fx.battle || (fx.battle.phase ?? 2) === 2)) {
        const mv = q.mv || 0;
        if (mv) {
          const k = whose(mv);
          this.move(s, n, q, k.big ? k.core : this.who(s), k.big, q.mvT || 0, w, bowl);
        }
        // the dive ends the moment it touches
        else if (w.mv === 13 && w.t > 60 && !this.stop) this.slam(s, n);
        if (q.sh) this.called(s, n, q, SHOUTS[q.sh - 1]);
        this.marks(s, n, q);
        tour.lasting(this, s, n, q);
      }
      w.mv = q.mv || 0;
      w.t = q.mvT || 0;
      w.vx = q.vx || 0;
      w.vz = q.vz || 0;
      w.stuck = q.stuck || 0;
    }
    const list = fx.battle?.patches;
    if (list) for (const p of list) if (p.kind && p.t > 0) this.patch(p);
  }
  /** a special begins: for as long as the bowl holds its breath, and a little longer, one big drawing that is this creature's alone */
  begin(s, dt) {
    const q = this.intro[s],
      fx = this.fx;
    if (!q) return;
    q.t += dt;
    const a = q.t / 0.5;
    if (a >= 1) return void (this.intro[s] = null);
    const g = a < 0.16 ? lerp(0.35, 1.18, a / 0.16) : a < 0.3 ? lerp(1.18, 1, (a - 0.16) / 0.14) : a > 0.78 ? 1 - ((a - 0.78) / 0.22) ** 2 : 1, // prettier-ignore
      c = fx.col[s],
      go = clamp((a - 0.5) / 0.3); // the bowl moves again: so does the drawing
    fx.pos(s, A);
    fx.between(N, s);
    const w = fx.slant(N),
      left = Math.cos(w) < 0 ? -1 : 1,
      big = (cell, up, side, size, turn = 0, bias = 0.3) => {
        const m = fx.air.put(K.SHAPE).col(cell === 'moth' ? c.pale : P.white, c.main, P.ink);
        m.cell = cell;
        m.p.copy(A).addScaledVector(fx.axes.y, up).addScaledVector(fx.axes.x, side);
        m.look(size * g, turn);
        m.bias = bias;
        return m;
      };
    switch (q.id) {
      case 'cat':
        // a paw as big as the clash to come, lifted, and down
        big('paw', 0.42 - 0.2 * go * go, left * (0.05 + 0.3 * go), 0.36, left * lerp(0.35, -0.9, go));
        break;
      case 'crab':
        // two halves of a claw on either side of it, wide open
        for (const f of [1, -1]) {
          this.jaw(big('jaw', 0, 0, 0.34).col(c.pale, c.main, P.ink), A, w, f, lerp(0.8, 0.35, go), 0.34 * g);
        }
        break;
      case 'gull':
        // wings from one side of the bowl to the other
        big('gull', 0.34 + 0.25 * go, 0, 0.5, -left * 0.12).wide = 1.25;
        break;
      case 'puffer':
        big('puffer', 0.14, 0, 0.42 * lerp(0.86, 1.1, clamp(a * 2)), 0, 0.02);
        break;
      case 'bulldog': {
        big('bulldog', 0.36, left * 0.06 + left * 0.3 * go, 0.3, -left * 0.14);
        for (let i = 0; i < 2; i++) {
          if (a * 9 < i) continue;
          const m = fx.floor.put(K.SHAPE).col(i ? c.main : P.white, c.main, P.white),
            d = 0.34 + i * 0.27 + go * 0.2;
          m.cell = 'chev';
          m.p.set(A.x + N.x * d, 0.014, A.z + N.z * d);
          m.lie(0.17 * g, Math.atan2(N.x, N.z));
        }
        break;
      }
      case 'moth': {
        const m = big('moth', 0.16, 0, 0.52, 0, -0.05);
        m.wide = 0.55 + 0.6 * Math.abs(Math.cos(q.t * 17));
        break;
      }
      case 'chili':
        // a fire as high as a hand
        for (let i = -2; i < 3; i++) {
          const m = fx.air.put(K.FLAME).col(c.main, P.vermilion, P.butter),
            h = (0.36 - Math.abs(i) * 0.075) * g * (0.92 + 0.16 * noise(i * 3 + Math.floor(q.t * 14)));
          m.p
            .copy(A)
            .addScaledVector(fx.axes.x, i * 0.13)
            .addScaledVector(fx.axes.y, h * 0.86 - 0.1);
          m.u.copy(fx.axes.x).multiplyScalar(0.17 * g);
          m.v
            .copy(fx.axes.y)
            .multiplyScalar(h)
            .addScaledVector(fx.axes.x, i * 0.03);
          m.k0 = i + Math.floor(q.t * 14);
          m.k1 = 0.5;
          m.bias = 0.05 - Math.abs(i) * 0.02;
        }
        big('chili', 0.26, 0, 0.17, 0.2, 0.4);
        break;
      default:
        // once it holds the other one the drawing that holds is enough
        if (!(this.was[1 - s].stuck > 0)) tour.first(q.id, { big, go, left, t: q.t });
        break;
      case 'octopus': {
        // a blot, and arms that come out of it
        const m = fx.air.put(K.SPLAT).col(P.ink, P.plum, c.main);
        m.p.copy(A).addScaledVector(fx.axes.y, 0.24);
        m.look(0.5 * g, 0.4);
        m.sd = 0.31;
        m.bias = 0.05;
        for (let i = -1; i < 2; i++) big('arm', 0.3 - Math.abs(i) * 0.06, i * 0.27, 0.23, -i * 0.55 + 0.1 * Math.sin(q.t * 14 + i), 0.2 + i * 0.01); // prettier-ignore
      }
    }
  }
  /** one half of a claw, its hinge at p, pointing along the angle w on the screen. f: 1 the upper, -1 the lower. open: radians */
  jaw(m, p, w, f, open, size) {
    const x = this.fx.axes.x,
      y = this.fx.axes.y,
      a = w + f * open,
      c = Math.cos(a),
      s = Math.sin(a);
    m.face = false;
    m.u.copy(x).multiplyScalar(c).addScaledVector(y, s).multiplyScalar(size);
    m.v
      .copy(x)
      .multiplyScalar(-s)
      .addScaledVector(y, c)
      .multiplyScalar(size * f);
    m.p.copy(p).addScaledVector(m.u, 0.7);
    return m;
  }
  /** a drawing over somebody, for this frame */
  sign(cell, p, up, size, c, turn = 0, bias = 0.3) {
    const m = this.fx.air.put(K.SHAPE).col(c.main, c.deep, P.white);
    m.cell = cell;
    m.p.copy(p);
    m.p.y += up;
    m.look(size, turn);
    m.bias = bias;
    return m;
  }
  /** three claws across a place */
  claws(at, size, turn, c, s, wait = 0) {
    for (let i = -1; i < 2; i++) {
      const m = this.fx.air.spawn(K.SLASH, 0.34, '', s).col(P.white, c.main, P.white),
        f = turn + Math.PI / 2;
      m.p.copy(at).addScaledVector(this.fx.axes.x, Math.cos(f) * i * size * 0.36).addScaledVector(this.fx.axes.y, Math.sin(f) * i * size * 0.36); // prettier-ignore
      m.look(size * (i ? 0.84 : 1), turn);
      m.k0 = 0.2;
      m.k1 = 0.42;
      m.wait = wait + (i + 1) * 0.025;
      m.bias = 0.3;
      m.move = slash;
    }
  }
  move(s, n, q, id, big, t, w, bowl) {
    const fx = this.fx,
      c = fx.col[s],
      o = fx.now[1 - s],
      now = (k) => bowl > 0 && w.mv === q.mv && w.t < k && t >= k,
      left = (end) => clamp((end - t) / 14);
    fx.pos(s, A);
    fx.pos(1 - s, B);
    fx.between(N, s);
    if (id === 'cat') {
      if (!big && now(20)) this.claws(A.lerp(B, 0.5), 0.3, -0.8, c, s);
      if (big)
        for (let i = 0; i < 3; i++)
          if (now(i * 28 + 12)) {
            this.claws(B, 0.62, i % 2 ? 0.75 : -0.75, c, s);
            fx.kick(N, 0.02, 0.4);
          }
    } else if (id === 'crab') {
      // two halves of a claw, open in front of it, shut round the other one
      const held = o.s.stuck > 0,
        g = held ? 0.1 + 0.1 * Math.abs(Math.sin(t * 0.26)) : 0.62,
        z = (big ? 0.42 : 0.26) * left(big ? 110 : 40);
      if (z > 0.02 && (held || q.grab > 0)) {
        const a = fx.slant(N);
        if (held) A.copy(B).addScaledVector(N, -0.26);
        for (const f of [1, -1]) {
          const m = fx.air.put(K.SHAPE).col(c.pale, c.main, P.ink);
          m.cell = 'jaw';
          m.bias = 0.3;
          this.jaw(m, A, a, f, g, z);
        }
      }
      if (big && bowl && w.stuck && Math.floor(w.stuck / 12) !== Math.floor(o.s.stuck / 12)) fx.hits.star(B, 0.3, c.main, P.white, P.white, 8, 0.4, 0.14, '', s); // prettier-ignore
    } else if (id === 'gull') {
      if (big && t < 74) {
        // its shadow says where it will come down
        const k = clamp(t / 70),
          m = fx.floor.put(K.DISC).col(P.ink);
        m.p.set(n.x, 0.012, n.z);
        m.lie(lerp(0.12, 0.34, k));
        const r = fx.floor.put(K.DISC).col(c.main);
        r.p.set(n.x, 0.014, n.z);
        r.lie(lerp(1.1, 0.42, k));
        r.k0 = 0.09;
        r.k1 = 6;
        r.sd = t * 0.006;
      } else if (big) {
        // straight down: one stroke from under the ceiling
        const m = fx.air.put(K.STROKE).col(P.white, c.main);
        C.copy(A).setY(Math.min(A.y + 1.3, 1.9));
        m.span(C, A, 0.13, fx.eye);
        m.k0 = 0.2;
        m.k1 = 1;
      } else if (now(21)) {
        const m = fx.air.spawn(K.SHAPE, 0.42, '', s).col(P.white, c.pale, c.deep);
        m.cell = 'gull';
        m.p.copy(A);
        m.p.y += 0.16;
        m.look(0.32, 0);
        m.x0 = 0.32;
        m.bias = 0.25;
        m.move = pop;
      }
    } else if (id === 'puffer') {
      // spikes all round it
      const k = left(big ? 190 : 60) * clamp(t / 6),
        m = fx.air.put(K.STAR).col(c.main, c.main, c.pale);
      m.p.copy(A);
      m.look((big ? 0.5 : 0.36) * k * (1 + 0.04 * Math.sin(t * 0.4)), t * 0.02);
      m.k0 = 16;
      m.k1 = 0.7;
      m.sd = 0.4;
      m.bias = -0.25;
      if (big && bowl && t % 36 < 1.5 && w.t !== t) fx.hits.ring(n.x, n.z, 0.7, c.main, '', s, 0.32, 0.14);
    } else if (id === 'bulldog') {
      const v = n.v;
      if (v > 0.6) {
        X.set(n.vx / v, 0, n.vz / v);
        const a = fx.slant(X);
        // what it pushes in front of it
        const m = fx.air.put(K.ARC).col(P.white, c.main, P.white),
          z = big ? 0.36 : 0.27;
        m.p.copy(A);
        m.look(z, a - Math.PI / 2);
        m.k0 = 0.24;
        m.k1 = 0.95;
        m.bias = 0.12;
        for (let i = 1; i < 3; i++) {
          const h = fx.floor.put(K.SHAPE).col(c.main, c.main, P.white),
            d = 0.2 + ((i * 0.2 + t * 0.03) % 0.6);
          h.cell = 'chev';
          h.p.set(n.x + X.x * d, 0.012, n.z + X.z * d);
          h.lie(0.09 * (1 - d * 0.7), Math.atan2(X.x, X.z));
        }
        // off the wall: it turns round in one tick
        if (big && bowl && t > 3 && w.vx * n.vx + w.vz * n.vz < 0) {
          fx.hits.ring(n.x, n.z, 0.6, P.white, '', s, 0.36, 0.2);
          this.sign('bulldog', A, 0.34, 0.24, c);
          fx.kick(X, 0.02, 0.3);
        }
      }
    } else if (id === 'moth') {
      const f = Math.abs(Math.sin(t * 0.42)),
        z = (big ? 0.42 : 0.34) * left(big ? 190 : 50);
      // wings that beat behind it
      const m = this.sign('moth', A, 0.05, z, c, 0, -0.18);
      m.wide = 0.45 + 0.55 * f;
      if (big && bowl && t % 45 < 1.5 && t > 2 && w.t !== t)
        fx.hits.star(A, 0.24, P.butter, P.white, P.white, 8, 0.3, 0.2, '', s);
    } else if (id === 'raptor' || (id === 'pelican' && big)) tour.flight(this, n, q, c);
    else if (id === 'octopus' && big) {
      // eight arms: up out of the middle of itself and round the other one
      const k = clamp(t / 16) * left(158);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU,
          sway = Math.sin(t * 0.13 + i * 1.7);
        const reach = i % 2 ? 1 : 0.62;
        for (let j = 0; j < 4; j++) {
          this.armAt(A, B, a, sway, (j / 4) * k * reach, X);
          this.armAt(A, B, a, sway, ((j + 1.15) / 4) * k * reach, C);
          const m = fx.air.put(K.STROKE).col(c.main, c.deep);
          m.span(X, C, lerp(0.062, 0.022, j / 4), fx.eye);
          m.k0 = 1;
          m.k1 = j === 3 ? 0.55 : 0.95;
          m.sd = i * 0.13;
        }
      }
      if (now(152)) {
        fx.hits.ring(n.x, n.z, 1, c.main, '', s, 0.34, 0.2);
        fx.hits.star(B, 0.36, c.main, P.white, P.white, 9, 0.4, 0.2, '', s);
      }
    } else going(this, s, n, q, id, big, t, tour.flight);
  }
  /** a point on an arm, k 0..1 of the way */
  armAt(a, b, turn, sway, k, v) {
    v.lerpVectors(a, b, k);
    const r = Math.sin(Math.min(1, k) * Math.PI) * (0.3 + 0.07 * sway) + 0.1 * k;
    v.x += Math.cos(turn + k * 1.6) * r;
    v.z += Math.sin(turn + k * 1.6) * r;
    v.y += Math.sin(k * Math.PI) * 0.2 + 0.05 * sway * k;
    return v;
  }
  slam(s, n) {
    const fx = this.fx,
      c = fx.col[s];
    fx.pos(s, A);
    fx.wipe();
    fx.flash(A, c.main);
    fx.sound.key = '';
    fx.sound.hit(3, { pan: fx.pan(n) });
    fx.kick(UP, 0.09, 0.6, 0.05);
    fx.zoom(0.08);
    fx.hits.star(A, 0.7, c.main, c.pale, P.white, 13, 0.46, 0.24, '', s);
    fx.hits.ring(n.x, n.z, BOWL.r * 0.8, P.white, '', s, 0.34, 0.16);
  }
  /** a shout that goes on */
  called(s, n, q, id) {
    const fx = this.fx,
      c = fx.col[s];
    fx.pos(s, A);
    if (id === 'ghost' && q.ghost > 0) {
      const m = this.sign('ghost', A, 0.04, 0.3, { main: P.white, deep: c.pale }, Math.sin(fx.t * 5) * 0.12, -0.15);
      m.e = c.deep;
    } else if (id === 'roller' && q.safe > 0) {
      for (const f of [-1, 1]) {
        X.copy(A).addScaledVector(fx.axes.x, f * 0.19);
        X.y -= 0.08;
        this.sign('wheel', X, 0, 0.075, c, -fx.t * 14, 0.2);
      }
    } else if (id === 'steer' && q.quick > 0) this.sign('hand', A, 0.34 + 0.02 * Math.sin(fx.t * 9), 0.13, c, -0.2);
    else if (id === 'giant' && q.big > 0) {
      const r = fx.floor.put(K.DISC).col(c.main);
      r.p.set(n.x, 0.012, n.z);
      r.lie(0.38);
      r.k0 = 0.12;
    }
  }
  /** what has been done to somebody */
  marks(s, n, q) {
    const fx = this.fx,
      by = fx.col[1 - s];
    fx.pos(s, A);
    if (q.hold > 0) {
      // in a block of ice: six flat sides, and it shakes just before it goes
      const m = fx.air.put(K.DISC).col(P.sky, P.white),
        z = 0.27 * clamp(q.hold / 6);
      m.p.copy(A);
      m.look(z, q.hold < 20 ? Math.sin(fx.t * 60) * 0.1 : 0);
      m.k0 = 0.16;
      m.bias = 0.15;
      for (let i = 0; i < 3; i++) {
        const a = i * 2.1 + 0.6;
        X.copy(A)
          .addScaledVector(fx.axes.x, Math.cos(a) * 0.23)
          .addScaledVector(fx.axes.y, Math.sin(a) * 0.21);
        this.sign('snow', X, 0, 0.075, { main: P.white, deep: P.sky }, a);
      }
    }
    if (q.rope > 0) {
      X.set(q.ax || 0, floorAt(q.ax || 0, q.az || 0) + 0.05, q.az || 0);
      const m = fx.air.put(K.STROKE).col(by.main, by.deep);
      m.span(X, A, 0.018, fx.eye);
      m.k0 = m.k1 = 1;
      this.sign('anchor', X, 0.07, 0.12 * clamp(q.rope / 10), by, 0, 0.2);
    }
    // carried off in a bubble: only somebody else can do that to you
    if (q.float > 0 && q.stun > 0) {
      const m = fx.air.put(K.DISC).col(P.white, by.pale),
        w = 1 + 0.05 * Math.sin(fx.t * 7);
      m.p.copy(A);
      m.look(0.27, 0, w);
      m.k0 = 0.075;
      m.bias = 0.15;
      const g = fx.air.put(K.ARC).col(P.white);
      g.p.copy(A);
      g.look(0.2, 0.75);
      g.k0 = 0.2;
      g.k1 = 0.42;
      g.bias = 0.2;
    } else if (q.stun > 6 && !(q.hold > 0))
      // it sees stars
      for (let i = 0; i < 3; i++) {
        const a = fx.t * 6 + (i * TAU) / 3;
        X.copy(A).addScaledVector(fx.axes.x, Math.cos(a) * 0.17);
        X.y += 0.17 + Math.sin(a) * 0.035;
        this.sign('glint', X, 0, 0.045, { main: P.butter, deep: P.orange }, a, 0.2);
      }
    if (q.hot > 0) {
      // burning: big plain flames behind it, small ones in front
      const c = fx.col[s],
        k = clamp(q.hot / 16) * (q.mv && isBig(q.mv) ? 1.45 : 1),
        beat = Math.floor(fx.t * 12);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + beat * 0.4,
          x = Math.cos(a),
          z = Math.sin(a),
          front = x * fx.back.x + z * fx.back.z,
          h = 0.19 * k * (0.7 + 0.5 * noise(i * 5 + beat)) * (front > 0 ? 1 - 0.6 * front : 1),
          m = fx.air.put(K.FLAME).col(P.vermilion, c.main, P.butter);
        m.p.set(n.x + x * 0.12, n.y + 0.05 + h * 0.8, n.z + z * 0.12);
        m.u.copy(fx.axes.x).multiplyScalar(0.085 * k);
        m.v.set(x * 0.2, 1, z * 0.2).multiplyScalar(h);
        m.k0 = noise(i + beat) * 3;
        m.k1 = 0.5;
        m.bias = -0.02;
      }
    }
  }
  patch(p) {
    const fx = this.fx,
      c = fx.col[p.own ? p.own - 1 : 0],
      a = p.life ? 1 - p.t / p.life : 0.5,
      age = (p.life || 0) - p.t,
      grow = clamp(age / 8) * clamp(p.t / 24),
      y = floorAt(p.x, p.z);
    if (tour.patch(this, p, c, grow)) return;
    if (p.kind === PATCH.INK) {
      const m = fx.floor.put(K.SPLAT).col(P.ink, P.plum, c.main);
      m.p.set(p.x, 0.008, p.z);
      m.lie(p.r * 1.15);
      m.grow = grow;
      m.sd = 0.31;
    } else if (p.kind === PATCH.FIRE) {
      const b = Math.floor(fx.t * 12 + p.x * 9);
      const m = fx.floor.put(K.DISC).col(P.vermilion, P.orange);
      m.p.set(p.x, 0.008, p.z);
      m.lie(p.r * 0.9 * grow);
      for (let i = 0; i < 2; i++) {
        const f = fx.air.put(K.FLAME).col(P.vermilion, c.main, P.butter),
          h = (0.085 + 0.05 * noise(b + i * 3)) * grow;
        f.p.set(p.x + (i - 0.5) * p.r * 0.7, y + h * 0.85, p.z + (i ? -1 : 1) * p.r * 0.25);
        f.u.copy(fx.axes.x).multiplyScalar(0.05 * grow);
        f.v.set(0, h, 0);
        f.k0 = b + i;
        f.k1 = 0.5;
      }
    } else if (p.kind === PATCH.LAMP) {
      // a lamp over the bowl, and its light on the floor with the edge of a cut-out
      A.set(p.x, 0.98 + 0.03 * Math.sin(fx.t * 2), p.z);
      this.sign('lamp', A, 0, 0.24 * grow, { main: P.butter, deep: P.orange }, Math.sin(fx.t * 1.7) * 0.12, 0.05);
      for (const [r, k, n, d] of [[0.98, 0.07, 9, 0.12]]) {
        const m = fx.floor.put(K.DISC).col(P.butter, P.orange);
        m.p.set(p.x, 0.01, p.z);
        m.lie(p.r * r * grow);
        m.k0 = k;
        m.k1 = n;
        m.sd = fx.t * d;
      }
    } else if (p.kind === PATCH.BUMPER) {
      A.set(p.x, y + 0.1 * grow, p.z);
      const m = this.sign('bumper', A, 0, 0.15 * grow, c, 0, 0.06);
      m.wide = 1 + 0.03 * Math.sin(fx.t * 11);
      const r = fx.floor.put(K.DISC).col(c.main);
      r.p.set(p.x, 0.01, p.z);
      r.lie(p.r * 1.35 * grow);
      r.k0 = 0.16;
    } else if (p.kind === PATCH.WALL) {
      const m = fx.air.put(K.SHAPE).col(c.main, c.deep, P.white);
      m.cell = 'wall';
      m.p.set(p.x, y + 0.15 * grow, p.z);
      N.set(p.ex, 0, p.ez);
      m.on_(N, p.r, 0.19 * grow);
      m.grow = 1;
      m.bias = 0.02;
    } else if (p.kind === PATCH.HOLE) {
      for (const [x, z, k] of [
        [p.x, p.z, 1],
        [p.ex, p.ez, 0.8],
      ]) {
        const h = fx.floor.put(K.DISC).col(P.ink);
        h.p.set(x, 0.012, z);
        h.lie(p.r * 1.25 * k * grow);
        const w = fx.floor.put(K.SWIRL).col(c.main, c.deep);
        w.p.set(x, 0.014, z);
        w.lie(p.r * 1.35 * k * grow, a * 9);
        w.k0 = 4;
        w.k1 = 1.2;
      }
    }
  }
}
/** from a to b in a bow over the bowl, f: how far to the side */
function bow(a, b, k, f, v) {
  v.lerpVectors(a, b, k);
  const h = Math.sin(clamp(k) * Math.PI),
    dx = b.x - a.x,
    dz = b.z - a.z,
    l = Math.hypot(dx, dz) || 1;
  v.x += (-dz / l) * h * f;
  v.z += (dx / l) * h * f;
  v.y += h * 0.12;
  return v;
}
const lob = (m, a, dt) => {
  m.vel.y -= 7 * dt;
  m.p.addScaledVector(m.vel, dt);
};
const ends = (m, a) => {
  m.alpha = 1;
  m.dry = a < 0.6 ? 0 : 1 + (a - 0.6) * 2.5;
};
const unwind = (m, a) => {
  m.sd = -a * 1.5;
  m.grow = 1 - a * a;
  m.dry = a > 0.7 ? 1 + (a - 0.7) * 3 : 0;
};
