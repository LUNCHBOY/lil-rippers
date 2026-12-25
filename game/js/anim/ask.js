// What a pose may ask of the body besides its angles: a seat, a hand on a point, how far the weight counts, where the head looks.
//
// A pose is numbers, and numbers do not know how long somebody's legs are or where the broom is. Whatever has to be true in the room is
// asked for here, and the animator sees to it, for every size of body. Everything is asked anew each time a pose is asked for:
//
//   clip.sample(o, t, ask)      an emote's own function gets it as the third thing. Ready-made clips: EMOTES[x].ask = (ask, t) => {}
//
//   ask.sit(h, back)            sit h metres up. back: metres from where the feet stand (their place in the world) back to the hips, 0.45 for a
//                               chair; 0: the hips stay where they are and the feet go forward as posed. hips.up and .fwd of the pose do not
//                               count then. Down and up again take their time by themselves, chest first, weight over the feet. Legs too short
//                               for the seat hang from it
//   ask.hand('R', at, x, y, z, w, how)      this hand is on a point. at: 'chest' 'head' 'hips' 'thighL' .. any bone, from its joint, turning
//                               with it; 'body': from between the feet, x to their left, y up, z ahead; 'world'
//                               w: how much, 0..1. how: 'palm' (default), 'grip' something thick in the fist, 'wrist'
//                               Another point far from the last: the hand lets go, goes with the pose, and takes hold again
//   ask.clap(t, w, y, z, hz)    both palms meet ahead of the chest, hz times a second, the first time at t = 0. True while they touch
//   ask.palm('R', nx, ny, nz, fx, fy, fz, w)   and the palm looks along n, the fingers along f (body space)
//   ask.balance = 0 .. 1        1: hips over the feet, whatever the pose bends. Left alone: 1 standing, 0 for hips lower than a squat.
//                               0 for whoever leans on a wall, kneels, lies. A real squat: 1. hips.left says on which leg
//   ask.stance = 0 .. 1         1: at ease on one leg, hip out, shoulders against it, and now and then on the other. Left alone: for every
//                               standing pose that is the same on both sides. 0 for somebody who stands to attention or works with both feet
//   ask.legs = 0 .. 1           1: standing legs are straight and at ease, unless hips.down asks for bent ones. Left alone: like balance
//   ask.key = 'rip'             something else begins now: whenever this changes, the body goes on as it was moving and flows into the new
//                               pose (EMOTES[x].hz: how fast, 4.5 when left out, 1.5 is slow). Nobody has to mix poses for that
//   ask.look = 0 .. 1           how much of the way head and eyes go to what they look at. Left alone: 0.45 for an emote
//
// Lengths go by the body the poses are drawn on (1.68 m), like all of them, but for the seat and 'world': those are metres in the room.
import { INDEX } from './skeleton.js';
import { v3, q4, set, sub, add, len, damp, norm, square, qinv, qrot, qmul, qframe, qslerp, cpq } from './math.js';
const one = () => ({ w: 0, flat: 0, at: 'body', x: 0, y: 0, z: 0, how: 'palm', tw: 0, n: v3(), f: v3() }),
  /** what is shown of it: a point that jumps is gone after smoothly */
  shown = () => ({ raw: v3(), v: v3(), off: v3(), offv: v3(), a: 0, w: 0, how: 'palm', q: q4(), t: 0 });
export class Ask {
  constructor() {
    this.hands = [one(), one()];
    this.clear();
  }
  clear() {
    this.balance = this.legs = this.stance = this.look = -1;
    this.key = '';
    this.seat = this.back = 0;
    this.hands[0].flat = this.hands[1].flat = 0;
    this.hands[0].w = this.hands[1].w = this.hands[0].tw = this.hands[1].tw = 0;
  }
  sit(h, back = 0) {
    this.seat = h;
    this.back = back;
  }
  hand(side, at, x, y, z, w = 1, how = 'palm') {
    const h = this.hands[side === 'L' ? 0 : 1];
    h.at = at;
    h.x = x;
    h.y = y;
    h.z = z;
    h.w = w;
    h.how = how;
  }
  palm(side, nx, ny, nz, fx, fy, fz, w = 1) {
    const h = this.hands[side === 'L' ? 0 : 1];
    set(h.n, nx, ny, nz);
    set(h.f, fx, fy, fz);
    h.tw = w;
  }
  clap(t, w = 1, y = 0.02, z = 0.3, hz = 3.6) {
    const gap = clapGap(t * hz);
    this.hand('L', 'chest', gap + MEET, y + gap * 0.3, z, w);
    this.hand('R', 'chest', -gap - MEET, y - gap * 0.2, z, w);
    this.hands[0].flat = this.hands[1].flat = 1;
    this.palm('L', ...FACING[0]);
    this.palm('R', ...FACING[1]);
    return gap < 0.015;
  }
}
const LAP = /^(thigh|shin|hips|spine)/,
  FAR = 0.3; // a point that jumps further than this is another place: no hand is dragged there in a straight line, metres
/** half of what is between two clapping palms, u: counted in claps */
export const clapGap = (u) => 0.1 * Math.abs(Math.sin(Math.PI * u)) ** 0.8,
  MEET = 0.005,
  /** where each palm looks and its fingers point when the two meet */
  FACING = [
    [-0.95, 0, -0.3, -0.2, 0.75, 0.66],
    [0.95, 0, -0.3, 0.2, 0.86, 0.5],
  ];
const a = v3(),
  b = v3(),
  n = v3(),
  qa = q4(),
  qb = q4();
/** fingers straight and together, thumb beside them */
export const flatten = (o, P, k) => {
  o[P.curl] += (0.05 - o[P.curl]) * k;
  o[P.point] += (0.05 - o[P.point]) * k;
  o[P.thumb] += (0.1 - o[P.thumb]) * k;
};
/** o: how the hand of arm g is turned when its palm looks along nx.. and its fingers along fx.. */
export const palmTo = (o, g, [nx, ny, nz, fx, fy, fz]) => {
  norm(set(n, nx, ny, nz));
  square(b, set(b, fx, fy, fz), n, set(a, 0, 0, 1));
  return qmul(o, qframe(qa, b, n), qinv(qb, qframe(qb, g.f, g.palm)));
};
/** the hands on their way to what is asked, and back */
export class Reach {
  constructor() {
    this.both = [shown(), shown()];
  }
  forget() {
    this.stoop = 0;
    for (const s of this.both) s.a = s.w = s.t = s.b = 0;
  }
  /** after trunk and legs, before the arms. an: the animator */
  update(dt, an) {
    const r = an.rig,
      ask = an.ask;
    // an arm that is too short for a place low in front of it: the back bends until it is not
    let lack = 0;
    for (const g of r.arms) if (g.goal[1] < r.wp[g.a][1] - 0.1 && g.goal[2] > 0) lack = Math.max(lack, g.lack || 0);
    this.stoop = Math.min(
      24,
      Math.max(0, (this.stoop || 0) + (lack > 0.008 ? Math.min(lack * 700, 45) : -this.stoop * 1.2 || 0) * dt),
    );
    for (let i = 0; i < 2; i++) {
      const h = ask.hands[i],
        s = this.both[i],
        g = r.arms[i];
      if (h.w > 0) {
        this.point(b, h, an);
        const near = s.w > 0.02;
        sub(a, b, s.raw);
        s.go = near && len(a) > (s.go ? FAR / 2 : FAR);
        if (s.go) set(s.v, 0, 0, 0);
        else if (near && len(a) > 0.05 + 2.5 * dt) {
          // another point now: the hand goes on as it was going and turns towards it
          add(s.off, s.off, a, -1);
          add(s.offv, s.offv, s.v);
        } else if (near) set(s.v, a[0] / dt, a[1] / dt, a[2] / dt);
        if (!near) {
          set(s.off, 0, 0, 0);
          set(s.offv, 0, 0, 0);
          set(s.v, 0, 0, 0);
        }
        if (!s.go) {
          s.raw.set(b);
          s.how = h.how;
        }
      } else s.go = false;
      const E = Math.exp(-11 * dt);
      for (let k = 0; k < 3; k++) {
        const j = s.offv[k] + 11 * s.off[k];
        s.off[k] = (s.off[k] + j * dt) * E;
        s.offv[k] = (s.offv[k] - 11 * j * dt) * E;
      }
      s.a = damp(s.a, s.go ? 0 : h.w, s.go ? 24 : 13, dt);
      s.w = damp(s.w, s.a, s.go ? 26 : 16, dt);
      s.b = damp(s.b || 0, h.w > 0 ? h.tw : 0, 18, dt);
      s.t = damp(s.t, s.b, 18, dt);
      s.flat = damp(s.flat || 0, h.flat * h.w, 12, dt);
      if (s.flat > 0.01) flatten(an.pose, g.P, s.flat);
      if (s.w < 0.002 || g.w > 0) continue;
      add(g.goal, s.raw, s.off);
      g.w = Math.min(1, s.w * 1.002);
      g.how = s.how;
      g.round = true;
      g.laps = LAP.test(h.at) && h.w > 0; // it is meant to lie there
      if (h.w > 0 && h.tw > 0) {
        // from the hand at rest to the palm along n and the fingers along f
        norm(n, h.n);
        square(b, h.f, n, set(a, 0, 0, 1));
        qmul(qa, qframe(qa, b, n), qinv(qb, qframe(qb, g.f, g.palm)));
        if (s.t < 0.05) cpq(s.q, qa);
        else qslerp(s.q, s.q, qa, 1 - Math.exp(-14 * dt));
      }
      if (s.t > 0.01) {
        cpq(g.turn, s.q);
        g.w2 = s.t * s.w;
      }
    }
  }
  point(o, h, an) {
    if (h.at === 'body') return set(o, h.x, h.y, h.z);
    if (h.at === 'world') {
      const { size: S, m } = an.fit;
      return an.toBody(o, (h.x / S) * m, h.y / S, h.z / S);
    }
    const i = INDEX[h.at],
      { body } = an.rig,
      // points are given on a grown head and slim hips: on a child's bigger head, or broad hips, they lie as much further out
      // (the face is about 10 cm from its joint; what is before it, a hand or a bite, stays as big as it is)
      far = Math.sqrt(h.x * h.x + h.y * h.y + h.z * h.z),
      big = h.at === 'head' ? 1 + ((an.skull || 1) - 1) * Math.min(1, 0.1 / (far || 1)) : 1,
      wide = h.at === 'hips' && Math.abs(h.x) > 0.1 ? Math.sign(h.x) * (body.broad || 0) : 0;
    return add(o, an.rig.wp[i], qrot(o, an.rig.wq[i], set(o, h.x * big + wide, h.y * big, h.z * big)));
  }
}
