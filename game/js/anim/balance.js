// Where the hips go so that a body stands: over the feet, on legs that are straight unless a pose bends them. And how it sits down.
//
// Poses say how a body bends. Bend it, and its weight moves: somebody has to put the hips where the feet can carry that. This does, every
// tick, from where the weight of trunk, head, arms and legs really is and from where the feet really stand (feet.js), not from where the
// pose thinks they are. Sideways the weight may be anywhere between the two feet: on which leg somebody stands is up to the pose.
import { C } from './pose.js';
import { INDEX as I } from './skeleton.js';
import { v3, q4, set, add, sub, clamp, lerp, ease, damp, qrot, qinv, RAD } from './math.js';
const { hips: H, chest: B, head: K } = C,
  /** parts of the weight of a grown body */
  M = {
    low: 0.112,
    belly: 0.163,
    ribs: 0.16,
    head: 0.069,
    uparm: 0.0271,
    fore: 0.0162,
    hand: 0.0061,
    thigh: 0.1416,
    shin: 0.0433,
    foot: 0.0137,
  },
  ARM = M.uparm + M.fore + M.hand,
  LEG = M.thigh + M.shin + M.foot,
  /** how much of a leg goes with the hips, and not with the foot */
  UP = (M.thigh * 0.795 + M.shin * 0.275) / LEG,
  EASY = 0.99905, // a leg this long against a straight one is a knee bent by 5 degrees
  LOW = 0.018, // so far the hips of STAND are drawn below that, metres
  FLESH = 0.1, // from the hip joint down to the seat
  SLOPE = Math.sin(7 * RAD), // thighs on a seat slope down by no more than this
  SHIFT = 14, // how fast weight goes from foot to foot
  DOWN = 1, // seconds to sit down, and to get up
  RISE = 0.85;
const a = v3(),
  b = v3(),
  c = v3(),
  q = q4();
export class Balance {
  constructor() {
    this.k = this.legs = 0; // how much it counts now
    this.on = [1, 1]; // how much each foot carries
    this.work = 0; // 1: the hands do something, and need the back where their work expects it
    this.goes = [1, 1]; // and where that is going: a weight gets up speed, it does not jump off a foot that lifts
    this.high = [0, 0]; // each ankle, as far as the hips care: a foot that lifts does not lift them
    this.mid = [v3(), v3()]; // the middle of each foot
    this.arms = v3(0.0, -0.05, 0.03); // where the weight of both arms is, from the chest and turned with it
    this.first = true;
    this.floor = 0; // under the feet that stand
    this.u = 0; // 0 standing .. 1 on the seat
    this.seat = this.back = 0;
    this.s = this.vs = 0; // on which leg: 1 left .. -1 right, and how fast that changes
    this.side = Math.random() < 0.5 ? 1 : -1;
    this.st = 0; // how much of standing on one leg there is
    this.wait = 3 + Math.random() * 7;
    this.round = 0; // the back, on the way to a seat and up again: it comes after the hips
  }
  /** after the arms, for the next tick */
  remember(r) {
    const W = r.wp;
    set(a, 0, 0, 0);
    for (const g of r.arms) {
      add(a, a, W[g.a], (M.uparm * 0.56) / ARM / 2);
      add(a, a, W[g.b], (M.uparm * 0.44 + M.fore * 0.57) / ARM / 2);
      add(a, a, W[g.c], (M.fore * 0.43 + M.hand) / ARM / 2);
    }
    sub(a, a, W[I.chest]);
    qrot(this.arms, qinv(q, r.wq[I.chest]), a);
  }
  /** where the weight of the whole body is, in body space */
  weight(o, r, headK) {
    const W = r.wp,
      big = r.body.head * headK,
      head = M.head * big * big * big ** 0.5,
      all = 1 - M.head + head;
    set(o, 0, 0, 0);
    add(o, o, W[I.hips], M.low);
    add(o, o, W[I.spine], M.belly * 0.55);
    add(o, o, W[I.chest], M.belly * 0.45 + M.ribs * 0.5);
    add(o, o, W[I.neck], M.ribs * 0.5);
    qrot(a, r.wq[I.head], set(a, 0, 0.08 * big, 0.01));
    add(o, o, W[I.head], head);
    add(o, o, a, head);
    qrot(a, r.wq[I.chest], this.arms);
    add(o, o, W[I.chest], 2 * ARM);
    add(o, o, a, 2 * ARM);
    for (const g of r.legs) {
      add(o, o, W[g.a], LEG * UP);
      add(o, o, g.goal, LEG * (1 - UP));
    }
    for (let i = 0; i < 3; i++) o[i] /= all;
    return o;
  }
  /** how much of all this counts now, and how far down they are. Before the feet are moved, for they have to know */
  begin(dt, an) {
    const { ask, m, act } = an,
      size = an.fit.size,
      up = an.pose[H.up] / an.rig.body.step,
      still = an.now === 'stand' && !(an.brake > 0.5) && (!act || act.kind === 'emote') && !an.got && !an.reaching,
      calm = still ? 1 - clamp(m.going || 0) : 0,
      auto = ease(-36, -22, up),
      want = calm * (ask.balance >= 0 ? ask.balance : auto),
      legs = calm * (ask.legs >= 0 ? ask.legs : ask.balance >= 0 ? ask.balance : auto);
    this.k = this.first ? want : damp(this.k, want, want > this.k ? 7 : 13, dt);
    this.legs = this.first ? legs : damp(this.legs, legs, legs > this.legs ? 7 : 13, dt);
    this.stance(dt, an, calm, still && (act ? act.kind === 'emote' : an.key.startsWith('stand')));
    const sits = ask.seat > 0 && an.now === 'stand';
    if (sits) {
      const s = ask.seat / size,
        z = ask.back / size;
      // another seat while already down: slide there
      this.seat = this.u > 0 && !this.first ? damp(this.seat, s, 6, dt) : s;
      this.back = this.u > 0 && !this.first ? damp(this.back, z, 6, dt) : z;
    }
    if (this.first) this.u = sits ? 1 : 0;
    else this.u = clamp(this.u + (sits ? dt / DOWN : -dt / (an.now === 'stand' ? RISE : 0.3)));
    if (this.first) this.on[0] = this.on[1] = 1;
    this.fresh = this.first;
    this.first = false;
    if (this.u > 0) this.feet(an);
  }
  /**
   * Nobody at ease stands on both legs alike. A pose that is the same on both sides gets a leg to stand on: the hip goes out over it, the
   * other side of the pelvis drops, the shoulders go against that, the free foot stands a little ahead, turned out, its heel light. Now
   * and then it is the other leg's turn. And an arm that is raised takes the shoulders along
   */
  stance(dt, an, calm, emote) {
    const { ask, m, pose: o } = an,
      L = C.footL,
      Q = C.footR,
      odd =
        // a pose that only sways from one leg to the other says when, and this how much
        Math.max(0, Math.abs(o[H.left]) - 5) / 4 +
        Math.max(0, Math.abs(o[H.lean]) - 3) / 4 +
        Math.max(0, Math.abs(o[L.fwd] - o[Q.fwd]) - 6) / 8 +
        Math.max(0, Math.abs(o[L.out] - o[Q.out]) - 5) / 8 +
        (Math.abs(o[L.heel]) + Math.abs(o[Q.heel])) / 14 +
        (Math.abs(o[L.up]) + Math.abs(o[Q.up])) / 2,
      auto = emote && !an.own && ask.balance < 0 && !(ask.seat > 0) ? 1 - clamp(odd) : 0,
      want = calm * (ask.stance >= 0 ? ask.stance : auto);
    this.st = this.first ? want : damp(this.st, want, want > this.st ? 4 : 8, dt);
    if (this.first) {
      if (Math.abs(o[H.left]) > 1.2) this.side = Math.sign(o[H.left]);
      this.s = this.side;
    }
    if (this.st < 0.002) return;
    this.wait -= dt;
    if (Math.abs(o[H.left]) > 1.2) (this.side = Math.sign(o[H.left])), (this.wait = Math.max(this.wait, 3));
    else if (this.wait < 0) {
      this.side = -this.side;
      this.wait = 5 + Math.random() * 8;
    }
    // over to the other leg in about a second
    this.vs += ((this.side - this.s) * 22 - this.vs * 8.6) * dt;
    this.s += this.vs * dt;
    // whoever does nothing else stands on it with all their weight. Hands at work want a quieter back
    const k = this.st,
      s = this.s * k,
      e = an.atEase,
      b = s * (1 + 0.32 * e);
    o[H.lean] -= 6 * b;
    o[H.turn] -= 5 * b;
    o[B.lean] += 9.5 * b;
    o[B.turn] += 7 * b;
    o[K.tilt] -= 2.5 * b;
    for (let i = 0; i < 2; i++) {
      const W = m.want[i],
        free = clamp(i ? s : -s);
      W.fwd += (0.057 * free - 0.02 * (k - free)) * an.rig.body.step;
      W.out += (0.022 + 0.023 * e) * free * an.rig.body.step;
      W.turn += (17 + 3 * e) * RAD * free;
      W.heel += (7 + 4 * e) * free;
      // over the leg that stands the arm hangs, on the other side it bends and comes forward
      if (an.style.back) continue;
      const P = i ? C.R : C.L;
      o[P.fwd] += 9 * free * e;
      o[P.elbow] += 12 * free * e;
      o[P.out] += (2 * k + 3 * free) * e;
    }
  }
  /** the shoulders go with an arm: towards what it reaches for, and away from one held high. In o, before the trunk is built */
  follow(o) {
    const k = this.k * (1 - this.u);
    if (k < 0.002) return;
    const ahead = (P) => clamp(o[P.fwd] / 90, -0.5, 1) * (1 - 0.6 * clamp(o[P.out] / 90)),
      high = (P) => ease(55, 160, Math.max(o[P.fwd], o[P.out]));
    const l = high(C.L),
      r = high(C.R);
    o[B.turn] += 9 * (ahead(C.R) - ahead(C.L)) * k;
    o[B.lean] += 7 * (r - l) * k;
    o[B.bend] -= 7 * Math.min(l, r) * k;
  }
  /** on a seat: where the feet go. Flat on the floor before it if the legs are long enough, else they hang */
  feet(an) {
    const { m, rig } = an,
      [g] = rig.legs,
      foot = rig.body.ankle,
      flesh = FLESH,
      high = this.seat + flesh, // the hip joints
      w = ease(0.35, 1, this.u),
      knee = high - g.l1 * SLOPE,
      lack = knee - g.l2 - foot[1];
    for (let i = 0; i < 2; i++) {
      const W = m.want[i],
        by = -foot[2]; // want is where the ball of the foot goes, and the leg ends at the ankle
      if (lack > 0.05) {
        const t = an.t * 2.1 + i * 2.4;
        W.up = lerp(W.up, lack + 0.012 * Math.abs(Math.sin(t)), w);
        W.fwd = lerp(W.fwd, -this.back + g.l1 + by - 0.03 + 0.035 * Math.sin(t), w);
        W.heel = lerp(W.heel, 14, w);
        continue;
      }
      // the thighs stay level: a foot goes neither so far ahead nor so far under the seat that they would slope
      const s = Math.sqrt(Math.max(0, g.l2 * g.l2 - (knee - foot[1]) ** 2)),
        mid = -this.back + g.l1 * 0.99 + by;
      W.fwd = lerp(W.fwd, clamp(W.fwd, mid - Math.max(s, 0.03), mid + Math.max(s, 0.03)), w);
      if (lack > 0) W.heel = Math.max(W.heel, (w * Math.asin(clamp(lack / by))) / RAD);
    }
  }
  /** the middle of the two hip joints */
  joints(o, r) {
    r.hipJoints();
    const [l, k] = r.legs;
    return set(
      o,
      (r.wp[l.a][0] + r.wp[k.a][0]) / 2,
      (r.wp[l.a][1] + r.wp[k.a][1]) / 2,
      (r.wp[l.a][2] + r.wp[k.a][2]) / 2,
    );
  }
  /** after the trunk, before the legs. Changes hips (and on the way to a seat the back) in o, and the trunk with it */
  place(dt, an, o) {
    const { rig: r, feet: F } = an,
      u = this.u;
    if (this.k < 0.002 && this.legs < 0.002 && u <= 0) return;
    const step = r.body.step,
      foot = r.body.ankle;
    const work = an.act || an.got ? 1 : 0;
    this.work = this.fresh ? work : damp(this.work, work, 9, dt);
    // ---- what carries ----
    const jumps = F.both[0].st !== 0 && F.both[1].st !== 0;
    let flat = 0,
      feet = 0;
    for (let i = 0; i < 2; i++) {
      const f = F.both[i],
        g = r.legs[i],
        to = f.st === 0 ? 1 : 0.35; // a foot on its way somewhere carries little
      if (this.fresh) this.goes[i] = this.on[i] = to;
      else if (jumps) this.goes[i] = this.on[i] = damp(this.on[i], to, 11, dt);
      else this.on[i] = damp(this.on[i], (this.goes[i] = damp(this.goes[i], to, SHIFT, dt)), SHIFT, dt);
      if (f.st === 0) (flat += f.p[1] - an.y), feet++;
      // from the ankle to the ball of the foot, on the floor. On tiptoe it is the ball that carries
      qrot(a, g.turn, foot);
      sub(b, g.goal, a);
      const toe = ease(4, 34, f.pitch),
        l = Math.hypot(a[0], a[2]) || 1,
        k = ((1 - toe) * (-foot[2] - lerp(0.052, 0.016, this.work) * r.body.foot)) / l;
      set(this.mid[i], b[0] + a[0] * k, b[1], b[2] + a[2] * k);
    }
    if (feet) this.floor = this.fresh ? flat / feet : damp(this.floor, flat / feet, 14, dt);
    const [p, s] = this.mid,
      [w0, w1] = this.on,
      // while one is in the air, the weight is nearer to the other
      ax = lerp(s[0], p[0], w0),
      az = lerp(s[2], p[2], w0),
      dx = lerp(p[0], s[0], w1) - ax,
      dz = lerp(p[2], s[2], w1) - az;
    // ---- hips over the feet ----
    let mx = 0,
      mz = 0;
    if (this.k > 0.002 || u > 0) {
      const k = this.k * (1 - u);
      r.hipJoints();
      this.weight(c, r, an.headK);
      const l2 = dx * dx + dz * dz,
        mine = l2 > 1e-6 ? clamp(((c[0] - ax) * dx + (c[2] - az) * dz) / l2) : 0.5,
        t = lerp(mine, 0.5 - 0.4 * this.s, clamp(this.st)),
        tx = ax + dx * t,
        tz = az + dz * t,
        ex = tx - c[0],
        ez = tz - c[2],
        e = Math.hypot(ex, ez),
        // a little beside the middle is alive, and nobody falls over by it
        go = e / (e + 0.012) / (1 - 2 * LEG * (1 - UP));
      mx = clamp(ex * go, -0.3, 0.3) * k;
      mz = clamp(ez * go, -0.3, 0.3) * k;
      o[H.left] += mx * 100;
      o[H.fwd] += mz * 100;
      r.shift(o);
    }
    // ---- as high as easy legs reach, and lower only by what the pose bends them ----
    if (!(this.legs > 0.002)) for (let i = 0; i < 2; i++) this.high[i] = r.legs[i].goal[1];
    else {
      r.hipJoints();
      const L = r.body.long * EASY;
      let most = 9,
        mean = 0;
      for (let i = 0; i < 2; i++) {
        const g = r.legs[i],
          j = r.wp[g.a],
          x = g.goal[0] - j[0],
          z = g.goal[2] - j[2],
          // both on the floor: nearly at once, or a jump would be held back as it pushes off
          alone = feet === 1 && F.both[i].st !== 0, // (in a jump they all go up together)
          y = alone ? Math.min(this.high[i], g.goal[1]) : g.goal[1],
          up =
            (this.high[i] = this.fresh || !feet ? y : damp(this.high[i], y, feet > 1 ? 120 : 40, dt)) +
            Math.sqrt(Math.max(L * L - x * x - z * z, 0.05 * step * step)) -
            j[1];
        most = Math.min(most, up + Math.max(1 - this.on[i], 0.6 * this.st * clamp(i ? this.s : -this.s)) * 0.1);
        mean += j[1] / 2;
      }
      const posed = this.floor + foot[1] + Math.sqrt(L * L - 0.0009) + (o[H.up] / 100 + LOW * step) - mean,
        d = most - posed,
        dy = 0.5 * (most + posed - Math.sqrt(d * d + 1.6e-5));
      o[H.up] += clamp(dy, -0.25, 0.12) * 100 * this.legs * (1 - u);
      r.shift(o);
    }
    if (u > 0) this.settle(dt, an, o, r, az + dz / 2);
  }
  /** on the way to the seat, and on it */
  settle(dt, an, o, r, cz) {
    const u = this.u,
      back = ease(0, 0.8, u),
      down = ease(0.1, 1, u),
      lean = ease(0, 0.2, u) * (1 - ease(0.66, 1, u));
    this.joints(a, r);
    const y = lerp(a[1], this.seat + FLESH, down),
      z = lerp(a[2], -this.back, back),
      to = () => {
        for (let i = 0; i < 2; i++) {
          this.joints(a, r);
          o[H.up] += (y - a[1]) * 100;
          o[H.fwd] += (z - a[2]) * 100;
          r.shift(o);
        }
      };
    // whoever sits rests on the back of the pelvis, with a back that is a little round, and more so when the feet do not reach the floor
    const rest = ease(0.6, 1, u),
      hangs = ease(0.03, 0.12, this.seat + FLESH - r.legs[0].l1 * SLOPE - r.legs[0].l2 - r.body.ankle[1]);
    o[H.tilt] -= 5 * rest;
    o[B.bend] += (9 + 6 * hangs) * rest;
    // the back rounds on the way, and unrolls after the hips have arrived
    this.round = damp(this.round, 17 * ease(0.08, 0.45, u) * (1 - ease(0.7, 1, u)), 7, dt);
    o[B.bend] += this.round;
    r.trunk(o);
    to();
    if (lean > 0.001) {
      // the hips go back: the chest comes forward by as much as it takes to stay over the feet, or as far as a back goes
      r.hipJoints();
      this.weight(c, r, an.headK);
      const t = Math.max(0, cz - c[2]) / 0.2,
        by = ((0.4 * Math.tanh(t / 0.4)) / RAD) * lean;
      o[H.tilt] += by * 0.72;
      o[B.bend] += by * 0.28;
      o[K.down] -= by * 0.3; // the face stays up
      r.trunk(o);
      to();
    }
  }
}
