// Getting going, pulling up and turning round: what a body does when its speed changes, as against what it does at a speed (gait.js).
//
// The simulation stops somebody within half a metre and turns them round in a quarter of a second. Nothing here changes that. It is told
// after the fact, and works out how a body would have had to move for it:
//   off      the first strides are short and quick, the body leans into them
//   halt     one foot goes out ahead of where the body will come to rest and takes the weight, the other comes after. One or two short steps
//   round    the same foot out ahead, then it is behind the new way and pushes off. The lean belongs to the world, not to the way the body
//            faces: leaning back against the old way is leaning into the new one
//
// What the rest of the animator reads: m.go (the feet walk), m.halt { x, z: metres still to go until it stands, t: seconds }, m.early (0..1,
// how long the strides are already), m.hurry (steps of somebody who has just stopped), m.going (0 stands at ease .. 1 on the move), m.back
import { clamp, damp, ease, lerp, wrap } from './math.js';
import { MOVE } from '../sim/state.js';
import { T } from '../tuning.js';
import { C } from './pose.js';
const { hips: H, chest: B, head: K } = C;
/** two numbers of a spring, to the left and ahead, while the body turns by d */
const turned = (S, l, f, d) => {
  const c = Math.cos(d),
    s = Math.sin(d);
  for (const a of [S.x, S.v]) {
    const L = a[l],
      F = a[f];
    a[l] = L * c - F * s;
    a[f] = F * c + L * s;
  }
};
export class Going {
  constructor() {
    this.at = { x: 0, z: 0, t: 0 };
    this.reset();
  }
  reset() {
    this.on = false; // pulling up
    this.dec = 0; // how fast it gets slower, m/s2, smooth
    this.sv = 0;
    this.dx = this.dz = 0; // the way it was going when that began
    this.since = 9; // seconds since that ended
    this.far = 9; // metres since it set off
    this.off = 9; // and seconds
    this.burst = 0; // how hard
    this.wayT = 0;
    this.slowing = false;
    this.brake = 0;
    this.w = 0;
  }
  /** an: the animator, once it knows where it is (x z face, pv: how it is seen to move, speed). was: which way it faced before */
  read(an, dt, p, was) {
    const m = an.m,
      { pv, rv, speed: sp } = an,
      X = T.anim,
      size = an.fit.size,
      s = Math.sin(an.face),
      k = Math.cos(an.face),
      ax = p.vx - rv[0],
      az = p.vz - rv[2],
      al = clamp(ax * k - az * s, -9, 9),
      af = clamp(ax * s + az * k, -9, 9),
      fwd = pv[0] * s + pv[2] * k,
      sv = Math.hypot(p.vx, p.vz),
      ground = p.mode === MOVE.GROUND && !(an.ctx_.crouch > 0.03);
    // out of a roll or a slide and straight on: the first steps lose a little speed, nobody is pulling up
    this.rolled = p.mode === MOVE.ROLL || (p.mode === MOVE.SLIDE && !an.own) ? 0 : (this.rolled ?? 1) + dt;
    const settled = this.rolled > 0.12;
    rv[0] = p.vx;
    rv[2] = p.vz;
    // ---- the lean, in the world
    const d = wrap(an.face - was);
    turned(an.sLean, 1, 0, d);
    turned(an.sBody, 0, 2, d);
    if (p.mode !== MOVE.AIR) {
      const slows = af * fwd < 0,
        // whoever turns round leans into the new way at once. Whoever stops has feet that stand and a trunk that does not know it yet
        over = slows && !(p.skid > 0) && !m.back;
      an.sLean.kick(0, af * (over ? -34 : slows ? (an.own ? 56 : 40) : an.own ? 100 : 36) * X.lean * (an.own ? 0.5 : 1));
      an.sLean.kick(1, al * 26 * X.lean);
      if (slows) {
        if (over) {
          // and the arms know it last
          an.sArm.kick(0, -af * 60 * X.weight);
          an.sArm.kick(3, -af * 60 * X.weight);
        } else an.sBody.kick(2, -af * 6 * X.weight); // the hips carry on for a moment
        if (!this.on && settled) an.brake = clamp((an.brake || 0) + Math.abs(af) * 0.26);
      }
    }
    // ---- does it pull up?
    if (Math.abs(sv - this.sv) > 1e-4) this.slowing = sv < this.sv;
    this.dec = damp(this.dec, clamp((this.sv - sv) / dt, 0, 90) * size, 40, dt);
    this.sv = sv;
    this.since += dt;
    // slower because it goes round a corner is not pulling up
    const cut = sv > 0.05 && Math.abs(ax * p.vz - az * p.vx) > 0.7 * Math.abs(ax * p.vx + az * p.vz);
    this.round = clamp((this.round || 0) + (cut ? dt : -dt) * 20);
    let on = p.vx * this.dx + p.vz * this.dz;
    // at a walk it is over within a tick or two: then the feet just walk on, the other way. Pulling up for a single tick, off again, and
    // up again made the body sink into its knees
    const turns = this.since > 0.3 && !m.back && sv > 0.4 && p.vx * m.dx + p.vz * m.dz < -0.5 * sv,
      walks = !an.own && an.gv * size < 3,
      flip = turns && !walks && (an.feet.on || this.on);
    this.about = turns && walks ? 0.12 : Math.max(0, (this.about || 0) - dt);
    if (
      !this.on &&
      ground &&
      sp > 0.8 &&
      (flip || (settled && this.slowing && !cut && !this.round && this.dec > 13.6 && sv * size > 1.6))
    ) {
      this.on = true;
      this.dx = flip ? m.dx : p.vx / sv;
      this.dz = flip ? m.dz : p.vz / sv;
      on = p.vx * this.dx + p.vz * this.dz;
      this.up = 0;
      an.braking = 0;
    } else if (this.on) {
      this.up = this.slowing || on < 0 ? 0 : this.up + dt;
      const over = on < 0 && pv[0] * p.vx + pv[2] * p.vz > 0; // seen to go the other way, too
      if (!ground || sv < 0.12 || over || this.round > 0.9 || this.up > 0.05) {
        this.on = false;
        this.since = 0;
      }
    }
    if (this.on) {
      const a = (p.skid > 0 ? T.move.pivot : T.move.brake) / size,
        go = on > 0 ? (sv * sv) / (2 * a) : 0;
      this.at.x = this.dx * go;
      this.at.z = this.dz * go;
      this.at.t = on > 0 ? sv / a : 0;
      m.halt = this.at;
      an.brake = damp(an.brake || 0, 1, 34, dt);
    } else m.halt = null;
    m.hurry = !this.on && this.since < 0.5;
    // ---- do the feet walk, and which way do the hips point?
    const pull = this.slowing && (an.brake || 0) > 0.25 && sv < 1.1;
    m.go = !this.on && !pull && (an.feet.on ? sp > 0.16 || this.about > 0 : sp > 0.3);
    if (sp > 0.12) {
      m.dx = pv[0] / sp;
      m.dz = pv[2] / sp;
    }
    const way = wrap(Math.atan2(m.dx, m.dz) - an.face);
    // backwards only for somebody who keeps facing that way: in the middle of turning round everybody goes backwards for a moment
    this.wayT = Math.abs(way) > 1.95 && sp > 0.4 && Math.abs(m.spin) < 4 && this.since > 0.3 ? this.wayT + dt : 0;
    if (!m.go) {
      m.back = false;
      an.hipTurn = damp(an.hipTurn, 0, 9, dt);
      this.far = this.off = this.burst = 0;
    } else {
      this.far += sp * dt;
      this.off += dt;
      if (this.off < 0.15 && !m.back) this.burst = Math.max(this.burst, ease(1.5, 5, sv * size));
      if (this.wayT > 0.1) m.back = true;
      else if (Math.abs(way) < 1.6) m.back = false;
      let to = m.back ? wrap(way - Math.PI) : Math.abs(way) > 1.95 ? 0 : way;
      // on their way round already the hips do not hurry ahead of the rest
      if (!an.rig.baby && to * m.spin > 0) to *= 1 - ease(2, 7, Math.abs(m.spin));
      an.hipTurn = damp(an.hipTurn, clamp(to, -1.25, 1.25) * 0.78, 11, dt);
    }
    m.hip = an.hipTurn;
    m.speed = sp;
    m.lead = al;
    m.drop = an.drop || 0; // how far the hips have come down to feet that are far away
    m.early = m.back ? 1 : lerp(0.58, 1, ease(0.2, 2.6, this.far / Math.min(1, an.rig.body.step)));
    // ---- how much of all this is still in the body
    const busy = m.go || this.on || p.mode !== MOVE.GROUND ? 1 : clamp((an.brake || 0) * 1.4);
    m.going = this.w = damp(this.w, busy, busy > this.w ? 16 : 6, dt);
    return way;
  }
  /** the lean goes through the whole body, not only the back: the hips come along */
  lean(o, an) {
    const f = clamp(an.sLean.x[0], -12, 22) * (1 - 0.6 * an.young);
    o[H.tilt] += f * 0.4;
    o[H.fwd] += f * 0.32;
    o[B.bend] += f * 0.05;
    if (f > 0 && an.now === 'go') (o[C.L.fwd] += f * 0.45), (o[C.R.fwd] += f * 0.45);
    // pushing off: down onto the leg that pushes, head first, and up into the stride. It begins with the very first step
    // (a back is not thrown down in three frames, and the hands stay below the chin: that looked like a dive. The baby keeps its own)
    const tot = !!an.own,
      w =
        this.burst *
        (1 - 0.7 * an.young) *
        (tot ? ease(-0.03, 0.05, this.off) * (1 - ease(0.1, 0.42, this.off)) : ease(0, 0.16, this.off) * (1 - ease(0.16, 0.5, this.off)));
    if (w > 0 && !tot) {
      o[H.up] -= 5 * w;
      o[H.tilt] += 5 * w;
      o[B.bend] += 3 * w;
      o[K.down] -= 3 * w;
      for (const P of [C.L, C.R]) {
        o[P.fwd] += 4 * w;
        o[P.out] += 8 * w;
      }
    } else if (w > 0) {
      o[H.up] -= 7 * w;
      o[H.tilt] += 15 * w;
      o[B.bend] += 5 * w;
      o[K.down] -= 5 * w;
      for (const P of [C.L, C.R]) {
        o[P.fwd] += 38 * w; // the back goes down between the arms
        o[P.out] += 12 * w;
        o[P.elbow] += 14 * w;
      }
    }
  }
}
