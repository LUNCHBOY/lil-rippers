// Nothing of a body goes through the rest of it. Whatever put an arm or a leg where it is, a pose, a blend, a hand that follows a ball:
// it is moved until it only touches. Everybody is as thick as they really are, clothes and hair and all (girth.js).
//
// Arms: about the shoulder and in the elbow, together by as little as it takes. A hand that has to be somewhere stays there for as long as
// swinging the elbow is enough; then it goes as well, round the outside. Legs: the knee swings out, and a foot in the air steps aside. One that
// stands on the floor stays where it is.
//
// What was needed is remembered from picture to picture and given back slowly. So a limb comes out on the side it is on already, and it goes on
// round that side for as long as something is in the way. What is shown runs after it like a joint does: it gets up its speed and loses it.
import { v3, q4, set, cpy, sub, add, dot, len, norm, cross, qrot, qmul, qaxis, clamp, ease, lerp } from './math.js';
import { BONE } from './rig.js';
import { girthOf, SLICES, RINGS, RING, BELOW } from './girth.js';
const OK = 0.0015, // this deep is as good as outside, metres
  BACK = 9, // how quickly what is no longer needed is given back, per second
  SOFT = 130, // and that gently when it lets go again
  QUICK = [210, 260], // radians per second it gets faster or slower by in a second: 200 degrees in a sixtieth, and at a run
  ASIDE = { knee: 150, foot: 140 }, // the same for a knee that swings out, and for a foot, metres
  PARTS = 10, // of an arm: upper arm, forearm, seven of the hand (HAND), and the ball in it
  BALL = 9,
  HEAD_MID = 0.1, // the middle of a head, above its joint
  HEAD_TOP = 0.15,
  LEAD = [0.02, 0.035], // that far ahead an arm sees things coming, seconds, and at a run: knees come up fast
  MOST = [0.08, 0.1], // and no further off than this, metres
  SHY = 0.3, // the baby: how readily the hand goes along, against swinging the elbow
  EGG = { y: 0.095, z: -0.012, side: 0.132, up: 0.15, down: 0.137, front: 0.126, back: 0.13, arm: [0.074, 0.036, 0.019] },
  ROUND = 6; // so often at most in one picture
// ---- plain numbers, so that nothing is made anew for each picture
const a = v3(),
  b = v3(),
  c = v3(),
  n = v3(),
  r = v3(),
  q = q4(),
  qs = q4(),
  /** the ends of each part of the arm: as the pose has them, and moved. From the shoulder */
  BASE = new Float64Array(PARTS * 6),
  NOW = new Float64Array(PARTS * 6),
  THICK = new Float64Array(PARTS * 2),
  USED = new Uint8Array(PARTS),
  /** where things are: the turn of a bone as nine numbers, and its place */
  SPACE = { head: new Float64Array(12), hips: new Float64Array(12), spine: new Float64Array(12), chest: new Float64Array(12) },
  /** limbs an arm may meet: both ends, how thick there, which group it belongs to */
  RODS = Array.from({ length: 15 }, () => ({ p: v3(), e: v3(), r0: 0, r1: 0, l: null, from: 0, of: 0, on: false, far: 0 })),
  /** the deepest place of each group: how deep, where, which way out, and behind the elbow or not */
  HITS = Array.from({ length: 7 }, () => ({ d: 0, p: v3(), n: v3(), part: 0 })),
  /** the pieces of a hand: from which finger bone (-1 the wrist) to which, how thick, how far beside both ends, and how far on past the last */
  HAND = [
    [-1, 0, 0.014, 0.012, 0, 0],
    [-1, 2, 0.014, -0.014, -0.012, 0],
    [0, 1, 0.0085, 0, 0, 0],
    [2, 3, 0.0085, -0.01, -0.01, 0],
    [1, 1, 0.008, 0, 0, 0.032],
    [3, 3, 0.008, -0.008, 0, 0.032],
    [4, 5, 0.009, 0, 0, 0.018],
  ],
  OVAL = new Float64Array(3),
  TILT = new Float64Array(3),
  E0 = v3(),
  HINGE = v3(),
  hinge = v3(),
  reach = v3(),
  X = new Float64Array(4),
  J = new Float64Array(4),
  W = new Float64Array(4),
  ownSide = v3(),
  ahead = v3();
const axes = (o, [x, y, z, w], p) => {
    o[0] = 1 - 2 * (y * y + z * z);
    o[1] = 2 * (x * y + w * z);
    o[2] = 2 * (x * z - w * y);
    o[3] = 2 * (x * y - w * z);
    o[4] = 1 - 2 * (x * x + z * z);
    o[5] = 2 * (y * z + w * x);
    o[6] = 2 * (x * z + w * y);
    o[7] = 2 * (y * z - w * x);
    o[8] = 1 - 2 * (x * x + y * y);
    o[9] = p[0];
    o[10] = p[1];
    o[11] = p[2];
  },
  into = (o, m, x, y, z) => {
    x -= m[9];
    y -= m[10];
    z -= m[11];
    o[0] = m[0] * x + m[1] * y + m[2] * z;
    o[1] = m[3] * x + m[4] * y + m[5] * z;
    o[2] = m[6] * x + m[7] * y + m[8] * z;
  },
  outOf = (o, m, x, y, z) => set(o, m[0] * x + m[3] * y + m[6] * z, m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z),
  at = (l, u) => {
    const x = clamp(u * l.length - 0.5, 0, l.length - 1),
      i = Math.min(l.length - 2, Math.floor(x));
    return l[i] + (l[i + 1] - l[i]) * (x - i);
  };
/** how wide, how far back and how far ahead the slices l are at height y (in slices), and how that changes upwards: smoothly from slice to slice */
function slice(l, count, y) {
  const i = Math.round(y),
    t = y - i,
    w0 = 0.5 * (0.5 - t) ** 2,
    w1 = 0.75 - t * t,
    w2 = 0.5 * (0.5 + t) ** 2,
    at = (j) => 3 * Math.max(0, Math.min(count - 1, j)),
    p = at(i - 1),
    o = at(i),
    u = at(i + 1);
  for (let k = 0; k < 3; k++) {
    OVAL[k] = w0 * l[p + k] + w1 * l[o + k] + w2 * l[u + k];
    TILT[k] = -(0.5 - t) * l[p + k] - 2 * t * l[o + k] + (0.5 + t) * l[u + k];
  }
}
/** how deep (x, z) is in that slice, t thicker all round. Leaves the way out in n. step: how high a slice is */
function inSlice(x, z, t, step) {
  if (OVAL[0] < 0.012) return 0;
  const A = OVAL[0] + t,
    k = z > 0 ? 2 : 1,
    s = z > 0 ? 1 : -1,
    C = Math.max(0.03, s * OVAL[k]) + t,
    u = x / A,
    v = z / C,
    f = Math.sqrt(u * u + v * v);
  if (f >= 1) return 0;
  if (f < 1e-3) return set(n, 1, 0, 0), A;
  const gx = u / A / f,
    gz = v / C / f,
    gy = -((u * u * TILT[0]) / A + (v * v * s * TILT[k]) / C) / (f * step),
    l = Math.sqrt(gx * gx + gy * gy + gz * gz);
  set(n, gx / l, gy / l, gz / l);
  return (1 - f) / l;
}
/** the nearest two places of two lengths, each with a thickness that changes: how deep the first is in the second. u, v: where */
let U = 0,
  V = 0;
function inRod(P, i, t0, t1, R, T) {
  const px = P[i] - R.p[0],
    py = P[i + 1] - R.p[1],
    pz = P[i + 2] - R.p[2],
    dx = P[i + 3] - P[i],
    dy = P[i + 4] - P[i + 1],
    dz = P[i + 5] - P[i + 2],
    ex = R.e[0] - R.p[0],
    ey = R.e[1] - R.p[1],
    ez = R.e[2] - R.p[2],
    aa = dx * dx + dy * dy + dz * dz || 1e-9,
    bb = dx * ex + dy * ey + dz * ez,
    cc = ex * ex + ey * ey + ez * ez || 1e-9,
    D = dx * px + dy * py + dz * pz,
    E = ex * px + ey * py + ez * pz,
    m = aa * cc - bb * bb;
  U = m > 1e-9 ? clamp((bb * E - cc * D) / m) : 0.5;
  V = clamp((bb * U + E) / cc);
  U = clamp((bb * V - D) / aa);
  set(n, px + dx * U - ex * V, py + dy * U - ey * V, pz + dz * U - ez * V);
  const l = len(n),
    deep = (T ? at(T, U) : t0 + (t1 - t0) * U) + (R.l ? at(R.l, R.from + (1 - R.from) * V) : R.r0 + (R.r1 - R.r0) * V) - l;
  return deep;
}
const arm = () => ({ x: new Float64Array(4), y: new Float64Array(4), v: new Float64Array(4), fresh: true, lost: 0, was: new Float64Array(54), own: new Float64Array(PARTS * 6), seen: [] }),
  leg = () => ({ x: new Float64Array(3), y: new Float64Array(3), v: new Float64Array(3) });
/** y runs after x: as fast as it can get up its speed and lose it again, and then it is there. from, to: which of the numbers */
function follow(y, v, x, from, to, most, dt) {
  let l = 0;
  for (let i = from; i < to; i++) l += (x[i] - y[i]) ** 2;
  l = Math.sqrt(l);
  const fast = l > 1e-9 ? Math.min(1 / dt, Math.sqrt((1.6 * most) / l)) : 0;
  let dv = 0;
  for (let i = from; i < to; i++) dv += (J[i] = (x[i] - y[i]) * fast - v[i]) ** 2;
  const k = Math.min(1, (most * dt) / (Math.sqrt(dv) || 1));
  for (let i = from; i < to; i++) y[i] += (v[i] += J[i] * k) * dt;
}
export class Clear {
  static HITS = HITS;
  constructor() {
    this.old = [arm(), arm()]; // for each arm: a turn about the shoulder (3) and how much more the elbow bends, radians. x: needed, y: shown
    this.side = [leg(), leg()]; // for each leg: how far the knee swings out, radians, and the foot goes aside, metres in the world
    this.girth = girthOf(null);
    this.points = 4; // of each length of an arm, so many and one more are looked at
    this.off = false; // nobody can see it from there
    this.run = 0; // 1: at a run
    this.floor = false; // y = 0 is a floor, for hands too
    this.shy = false; // the arms keep well away from the head
    this.b = v3();
    this.caught = 0;
    this.came = true;
    this.aside = [0, 0];
  }
  /** look: what they wear and how they are built */
  suit(look) {
    this.girth = girthOf(look);
  }
  forget() {
    for (const o of this.old) this.rest(o), (o.fresh = true);
    for (const o of this.side) this.rest(o);
    this.came = true;
  }
  rest(o) {
    o.x.fill(0);
    o.y.fill(0);
    o.v.fill(0);
    o.lost = 0;
  }
  /** half the width of the head above the jaw with what is on it, metres */
  broad() {
    let w = 0.1;
    for (let i = 8; i < RINGS; i++) w = Math.max(w, this.girth.head[i * 3]);
    return w;
  }
  // ---- single places: where hands and balls are sent -------------------------------------------------------------------------------
  /** how deep a point (thickness t) is in the head. n: the way out. big: the size of the head */
  head(rig, p, t, big) {
    const i = BONE.head;
    if (Math.abs(p[0] - rig.wp[i][0]) + Math.abs(p[1] - rig.wp[i][1]) > 0.7 * big) return 0;
    axes(SPACE.head, rig.wq[i], rig.wp[i]);
    return this.inHead(p[0], p[1], p[2], t, big);
  }
  inHead(x, y, z, t, big) {
    into(c, SPACE.head, x, y, z);
    t /= big;
    let h = c[1] / big;
    if (h > HEAD_MID) h = HEAD_MID + ((h - HEAD_MID) * HEAD_TOP) / (HEAD_TOP + t);
    if (h < -0.03 || h > RINGS * RING - BELOW) return 0;
    slice(this.girth.head, RINGS, (h + BELOW) / RING - 0.5);
    const d = inSlice(c[0] / big, c[2] / big, t, RING) * big;
    if (d > 0) outOf(n, SPACE.head, n[0], n[1], n[2]);
    return d;
  }
  /** the same for the baby on its feet: its arms stay out at the height of its shoulders because its head counts as a good deal rounder than it is */
  inEgg(x, y, z, t, big) {
    into(c, SPACE.head, x, y, z);
    const A = EGG.side * big + t,
      py = c[1] - EGG.y * big,
      pz = c[2] - EGG.z * big,
      B = (py > 0 ? EGG.up : EGG.down) * big + t,
      C = (pz > 0 ? EGG.front : EGG.back) * big + t,
      f = Math.sqrt((c[0] / A) ** 2 + (py / B) ** 2 + (pz / C) ** 2);
    if (f >= 1) return 0;
    if (f < 1e-3) set(n, 1, 0, 0);
    else set(n, c[0] / A / A / f, py / B / B / f, pz / C / C / f);
    const l = len(n) || 1;
    outOf(n, SPACE.head, n[0] / l, n[1] / l, n[2] / l);
    return Math.min(0.08, (1 - f) / l);
  }
  /** a place a hand is asked to go to, moved outside the head if it is in it. s: the side the arm is on */
  outside(rig, p, t, big, s) {
    const d = this.head(rig, p, t, big);
    if (d > 0) {
      // in the very middle there is no nearest way out: then it is the arm's own side
      const k = Math.min(1, d / (0.12 * big));
      qrot(r, rig.wq[BONE.head], set(r, s, 0, 0));
      for (let i = 0; i < 3; i++) p[i] += (n[i] * (1 - k * 0.6) + r[i] * k * 0.6) * d;
      const more = this.head(rig, p, t, big);
      for (let i = 0; i < 3; i++) p[i] += n[i] * more;
    }
  }
  /** a ball on its way to the hand, moved out of the trunk. s: the side it goes past, coming from behind */
  round(rig, p, t, s) {
    this.where(rig);
    set(ownSide, SPACE.chest[0] * s, SPACE.chest[1] * s, SPACE.chest[2] * s);
    const d = this.inTrunk(p[0], p[1], p[2], t);
    for (let i = 0; i < 3; i++) p[i] += n[i] * (d > 0 ? d : 0);
  }
  where(rig) {
    for (const k of ['hips', 'spine', 'chest']) axes(SPACE[k], rig.wq[BONE[k]], rig.wp[BONE[k]]);
    const R = rig.body.rest;
    this.low = R[BONE.hips][1] - 0.1;
    this.step = (R[BONE.neck][1] - this.low) / SLICES;
    this.y0 = R[BONE.hips][1];
    this.y1 = R[BONE.spine][1];
    this.y2 = R[BONE.chest][1];
    this.z1 = R[BONE.spine][2];
    this.top = R[BONE.neck][1] - 0.02;
    // long hair hangs on the shoulders, not on the head
    this.hair = this.y2 - R[BONE.head][1];
  }
  /** the trunk in slices: each belongs to hips, belly or chest. The deepest counts */
  inTrunk(x, y, z, t) {
    let most = 0;
    for (let i = 0; i < 3; i++) {
      const m = i === 0 ? SPACE.hips : i === 1 ? SPACE.spine : SPACE.chest,
        h0 = i === 0 ? this.y0 : i === 1 ? this.y1 : this.y2;
      into(c, m, x, y, z);
      const h = c[1] + h0;
      // (a little over the joints: where the back bends they part in front)
      if (h < (i === 0 ? this.low : h0 - 0.015) || h > (i === 0 ? this.y1 : i === 1 ? this.y2 : this.top)) continue;
      slice(this.girth.trunk, SLICES, (h - this.low) / this.step - 0.5);
      const d = inSlice(c[0], c[2] + (i === 1 ? this.z1 : 0), t, this.step);
      if (d <= most) continue;
      most = d;
      outOf(r, m, n[0], n[1] * 0.5, n[2]);
    }
    if (most > 0) {
      // from behind to in front an arm goes past its own side, never through. The deeper it is, the more so
      // (what lies on the front of it comes off it forward: sideways it would only slide along)
      const K = SPACE.chest,
        k = (0.25 + 1.6 * clamp((most - t - 0.02) / 0.06)) * clamp(1 - 1.3 * (r[0] * K[6] + r[1] * K[7] + r[2] * K[8]));
      norm(set(n, r[0] + ownSide[0] * k, r[1] + ownSide[1] * k, r[2] + ownSide[2] * k));
    }
    return most;
  }
  /** hair from the jaw down, on the shoulders */
  inHair(x, y, z, t) {
    into(c, SPACE.chest, x, y, z);
    const h = c[1] + this.hair;
    if (h > -0.03 || h < -BELOW) return 0;
    slice(this.girth.head, RINGS, (h + BELOW) / RING - 0.5);
    // it hangs down on both sides, not before the throat
    if (c[2] > 0) OVAL[2] *= ease(0.25, 0.6, Math.abs(c[0]) / (OVAL[0] || 1));
    const d = inSlice(c[0], c[2], t, RING);
    if (d > 0) outOf(n, SPACE.chest, n[0], n[1] * 0.3, n[2]), norm(n);
    return d;
  }
  // ---- legs ----------------------------------------------------------------------------------------------------------------------
  /** the three parts of leg i as they are now, into RODS: thigh (without its upper end), shin, shoe */
  put(rig, i) {
    const l = rig.legs[i],
      T = this.girth,
      R = RODS[i * 3];
    this.limb(rig, i * 3, 2 + i, l, l.a, l.b, T.thigh, l.s);
    for (let k = 0; k < 3; k++) R.p[k] += (R.e[k] - R.p[k]) * 0.4;
    R.from = 0.4;
    this.limb(rig, i * 3 + 1, 2 + i, l, l.b, l.c, T.shin, l.s);
    this.shoe(rig, l, i * 3 + 2, 2 + i);
  }
  /** how much x of leg i moves its place p, part 0 thigh 1 shin 2 shoe (u: how far down it), along n. Leaves it in L[i]. Gives back what a push of 1 does */
  lever(rig, i, part, u, p, way, down) {
    const l = rig.legs[i],
      o = L[i],
      H = rig.wp[l.a],
      f = part === 0 ? 0.5 * (0.4 + 0.6 * u) : part === 1 ? 0.5 + 0.5 * u : 1;
    sub(a, rig.wp[l.c], H);
    norm(a);
    sub(b, p, H);
    o[0] = way * dot(cross(c, a, b), n);
    o[1] = way * f * n[0];
    o[2] = way * f * n[2];
    return o[0] * o[0] * EASY.knee + (o[1] * o[1] + o[2] * o[2]) * (down[i] ? EASY.planted : 1);
  }
  /** leg i as it was asked for, and moved by x */
  redo(rig, i, x, s, k, down) {
    const l = rig.legs[i],
      B = ASKED[i];
    cpy(l.goal, B.goal);
    l.turn.set(B.turn);
    l.bend = B.bend;
    const dx = x[1] * k - x[2] * s,
      dz = x[1] * s + x[2] * k,
      far = Math.hypot(dx, dz);
    if (far > 1e-5) {
      // a foot in the air: no further than where the leg reaches easily, for that is where it will stand
      rig.place(l.a);
      const H = rig.wp[l.a],
        gx = l.goal[0] - H[0],
        gy = l.goal[1] - H[1],
        gz = l.goal[2] - H[2],
        most = Math.max((this.long * (l.l1 + l.l2)) ** 2 - gy * gy, gx * gx + gz * gz),
        on = (gx * dx + gz * dz) / far,
        w = down ? 1 : Math.min(1, Math.max(0, -on + Math.sqrt(Math.max(0, on * on + most - gx * gx - gz * gz))) / far);
      l.goal[0] += dx * w;
      l.goal[2] += dz * w;
      x[1] *= w; // where it lands is where it stays
      x[2] *= w;
    }
    l.swing = x[0];
    if (!down && Math.abs(x[0]) > 1e-3) {
      // the foot swings with the knee, for as long as it is not about to stand
      sub(a, l.goal, rig.wp[l.a]);
      norm(a);
      qmul(l.turn, qaxis(q, a[0], a[1], a[2], x[0] * (1 - (l.near || 0))), B.turn);
    }
    rig.leg(l);
    l.swing = 0;
  }
  /** before the legs are bent: what each is asked to do */
  asked(l, i) {
    const B = ASKED[i];
    cpy(B.goal, l.goal);
    B.turn.set(l.turn);
    B.bend = l.bend;
  }
  /** down: which feet stand on the floor. face: where the body looks in the world, a foot that stands does not turn along with it */
  legs(rig, down, face, dt, arms, folded, stands) {
    const [A, B] = this.side;
    if (this.off || rig.baby) return this.rest(A), this.rest(B); // the baby toddles, kneels and slides as it always did
    this.long = stands ? 1.006 : 0.985;
    const s = Math.sin(face),
      k = Math.cos(face),
      least = stands ? OK : 0.02;
    this.where(rig);
    let busy = false;
    for (let i = 0; i < 2; i++) {
      const o = this.side[i];
      if (o.y.some((v) => Math.abs(v) > 1e-4) || o.x.some((v) => Math.abs(v) > 1e-4)) busy = true;
    }
    for (let i = 0; i < 2; i++) this.put(rig, i);
    if (arms)
      for (let i = 0; i < 2; i++) {
        // (as they were a moment ago)
        const g = rig.arms[i],
          t = 0.016 * this.girth.hand;
        this.limb(rig, 6 + i * 2, 4, g, g.b, g.c, this.girth.forearm, g.s);
        this.rod(7 + i * 2, 4, rig.wp[g.c], rig.wp[g.fingers[2]], t, t);
      }
    if (!busy && !this.cross(rig, down, s, k, least, arms, false)) return void (this.came = false);
    for (let i = 0; i < 2; i++) {
      const { x } = this.side[i];
      // how far a foot may step aside: a good deal while it is high, less where it is about to stand, and little with the legs folded in the air
      this.aside[i] = down[i] ? Math.max(0.1, Math.hypot(x[1], x[2])) : folded ? 0.1 : lerp(0.42, stands ? 0.25 : 0.1, rig.legs[i].near || 0);
      x[0] *= Math.exp(-BACK * dt);
      if (!down[i]) for (let j = 1; j < 3; j++) x[j] *= Math.exp(-BACK * dt);
      FROM[i * 2] = x[1];
      FROM[i * 2 + 1] = x[2];
    }
    for (let t = 0; t < 4; t++) {
      for (let i = 0; i < 2; i++) this.redo(rig, i, this.side[i].x, s, k, down[i]), this.put(rig, i);
      if (!this.cross(rig, down, s, k, least, arms, true)) break;
    }
    for (let i = 0; i < 2; i++) {
      const o = this.side[i];
      if (this.came) o.y.set(o.x), o.v.fill(0);
      else {
        follow(o.y, o.v, o.x, 0, 1, ASIDE.knee, dt);
        if (down[i]) {
          // a foot that stands hardly moves: two centimetres in a second, which nobody sees
          const dx = o.x[1] - FROM[i * 2],
            dz = o.x[2] - FROM[i * 2 + 1],
            w = Math.min(1, (CREEP * dt) / (Math.hypot(dx, dz) || 1));
          o.x[1] = FROM[i * 2] + dx * w;
          o.x[2] = FROM[i * 2 + 1] + dz * w;
          const ex = o.x[1] - o.y[1],
            ez = o.x[2] - o.y[2],
            e = Math.min(1, (CREEP * dt) / (Math.hypot(ex, ez) || 1));
          o.y[1] += ex * e;
          o.y[2] += ez * e;
          o.v[1] = o.v[2] = 0;
        } else follow(o.y, o.v, o.x, 1, 3, ASIDE.foot, dt);
      }
      this.redo(rig, i, o.y, s, k, down[i]);
    }
    this.came = false;
  }
  /** is a leg in the other, in the trunk, or in an arm that cannot give way? And if so, and push is true, one step out of it */
  cross(rig, down, s, k, least, arms, push) {
    let most = 0;
    const out = (i, pi, ui, j, pj, uj, d) => {
      most = Math.max(most, d);
      if (!push) return;
      norm(n);
      const P = spot(a1, RODS[i * 3 + pi], ui);
      let all = this.lever(rig, i, pi, ui, P, 1, down);
      if (j >= 0) all += this.lever(rig, j, pj, uj, spot(a1, RODS[j * 3 + pj], uj), -1, down);
      const by = (d - least / 2) / (all + 0.02);
      for (const m of j >= 0 ? [i, j] : [i]) {
        const x = this.side[m].x,
          w = by * (down[m] ? EASY.planted : 1);
        x[0] = clamp(x[0] + clamp(L[m][0] * EASY.knee * by, -0.3, 0.3), -SWING[+down[m]], SWING[+down[m]]);
        const fx = clamp(L[m][1] * w, -0.06, 0.06),
          fz = clamp(L[m][2] * w, -0.25, 0.25);
        x[1] += fx * k + fz * s;
        x[2] += fz * k - fx * s;
        const far = Math.hypot(x[1], x[2]) / this.aside[m];
        if (far > 1) (x[1] /= far), (x[2] /= far);
      }
    };
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) {
        const R = RODS[i],
          Q = RODS[3 + j],
          far = R.far + Q.far;
        if ((R.p[0] + R.e[0] - Q.p[0] - Q.e[0]) ** 2 + (R.p[1] + R.e[1] - Q.p[1] - Q.e[1]) ** 2 + (R.p[2] + R.e[2] - Q.p[2] - Q.e[2]) ** 2 > 4 * far * far) continue; // prettier-ignore
        for (let m = 0; m < 3; m++) (P6[m] = R.p[m]), (P6[m + 3] = R.e[m]);
        const d = inRod(P6, 0, R.r0, R.r1, Q, R.l);
        if (d <= least) continue;
        // each keeps to its own side when they lie right in one another
        n[0] += 0.01;
        out(0, i, U, 1, j, V, d);
      }
    for (let i = 0; i < 2; i++) {
      const l = rig.legs[i],
        up = rig.wp[BONE.hips][1];
      // a knee, a shin or a heel in the belly: only where the leg is folded that far
      if (Math.max(rig.wp[l.b][1], rig.wp[l.c][1]) < up - 0.16 && SPACE.hips[4] > 0.8) continue;
      set(ownSide, SPACE.hips[0] * l.s * 0.4 + SPACE.hips[6], SPACE.hips[1] * l.s * 0.4 + SPACE.hips[7], SPACE.hips[2] * l.s * 0.4 + SPACE.hips[8]); // prettier-ignore
      for (let j = 0; j < 7; j++) {
        const part = j ? (j < 5 ? 1 : 2) : 0,
          u = j ? (j < 5 ? (j - 1) / 3 : j - 5) : 1,
          R = RODS[i * 3 + part];
        spot(a2, R, u);
        const d = this.inTrunk(a2[0], a2[1], a2[2], part ? (R.l ? at(R.l, u) : R.r0) : 0.045);
        if (d > least) out(i, part, u, -1, 0, 0, d);
      }
      // hands that hold on to an edge cannot make room: the knee does
      if (arms)
        for (let j = 6; j < 10; j++)
          for (let m = 0; m < 2; m++) {
            const R = RODS[i * 3 + m],
              Q = RODS[j];
            if (!Q.on) continue;
            for (let t = 0; t < 3; t++) (P6[t] = R.p[t]), (P6[t + 3] = R.e[t]);
            const d = inRod(P6, 0, R.r0, R.r1, Q, R.l);
            if (d > least) out(i, m, U, -1, 0, 0, d);
          }
    }
    return most > least;
  }
  // ---- arms ------------------------------------------------------------------------------------------------------------------------
  rod(i, of, p, e, r0, r1, l = null) {
    const o = RODS[i];
    o.l = l; // five thicknesses down its length, where it is not the same all the way
    o.from = 0;
    cpy(o.p, p);
    cpy(o.e, e);
    o.r0 = r0;
    o.r1 = r1;
    o.of = of;
    o.on = true;
    o.far = Math.hypot(e[0] - p[0], e[1] - p[1], e[2] - p[2]) / 2 + (l ? Math.max(l[0], l[1], l[2], l[3], l[4]) : Math.max(r0, r1));
  }
  /** a limb: not along its bone but along the middle of what is round it. T: from girth.js */
  limb(rig, i, of, g, from, to, T, s) {
    const Q = rig.wq[from],
      P = rig.wp[from],
      N = rig.wp[to];
    qrot(a, Q, set(a, s * T.off[0], 0, T.off[1]));
    qrot(b, Q, set(b, s * T.off[2], 0, T.off[3]));
    for (let k = 0; k < 3; k++) (a[k] += P[k]), (b[k] += N[k]);
    this.rod(i, of, a, b, 0, 0, T.r);
  }
  /** everything this arm may meet but head and trunk. other: the other arm, when it is where it will stay */
  around(rig, g, other) {
    const T = this.girth,
      size = T.hand;
    for (const o of RODS) o.on = false;
    for (let i = 0; i < 2; i++) {
      const l = rig.legs[i];
      this.limb(rig, i * 3, 2 + i, l, l.a, l.b, T.thigh, l.s);
      this.limb(rig, i * 3 + 1, 2 + i, l, l.b, l.c, T.shin, l.s);
      this.shoe(rig, l, i * 3 + 2, 2 + i);
    }
    // the upper arm of the one that comes second, as it was a moment ago: a hand keeps off it. The rest of that arm will keep off this one
    const o = other || rig.arms[g.s > 0 ? 1 : 0];
    this.limb(rig, 6, 4, o, o.a, o.b, T.uparm, o.s);
    // (unless it was caught between this one and the body, and could not: then this one makes room as well, little by little)
    const room = other ? 0 : (1 - this.caught) * 0.06;
    if (room > 0.055) return;
    other = o;
    this.limb(rig, 7, 4, other, other.b, other.c, T.forearm, other.s);
    for (let i = 0; i < HAND.length; i++) this.finger(rig, other, i), this.rod(8 + i, 4, a, b, HAND[i][2] * size, HAND[i][2] * size);
    if (room) for (let i = 7; i < RODS.length; i++) (RODS[i].r0 -= room), (RODS[i].r1 -= room);
    if (room) this.rod(7, 4, RODS[7].p, RODS[7].e, T.forearm.r[1] - room, T.forearm.r[4] - room);
  }
  shoe(rig, l, i, of) {
    const F = this.girth.foot,
      wide = Math.min(0.052, (F[1] - F[0]) * 0.42),
      ank = rig.body.ankle;
    qrot(a, rig.wq[l.c], set(a, l.s * 0.3 * (F[0] + F[1]), 0.045 - ank[1], F[2] + wide));
    add(a, a, rig.wp[l.c]);
    qrot(b, rig.wq[l.toe], set(b, 0, 0.01, F[3] + ank[2] - wide));
    add(b, b, rig.wp[l.toe]);
    this.rod(i, of, a, b, wide, wide);
  }
  /** piece i of a hand, from a to b */
  finger(rig, g, i) {
    const [from, to, , z0, z1, on] = HAND[i],
      size = this.girth.hand,
      B = from < 0 ? g.c : g.fingers[from],
      E = g.fingers[to];
    qrot(a, rig.wq[B], set(a, 0, 0, from < 0 ? z0 : z0 * size));
    add(a, a, rig.wp[B]);
    qrot(b, rig.wq[E], set(b, g.f[0] * on * size, g.f[1] * on * size, g.f[2] * on * size + z1 * size));
    add(b, b, rig.wp[E]);
  }
  /** the arm as the pose has it, seen from its shoulder */
  take(rig, g, ball) {
    const S = rig.wp[g.a],
      T = this.girth,
      size = T.hand,
      put = (i, p, e, t0, t1) => {
        for (let k = 0; k < 3; k++) (BASE[i * 6 + k] = p[k] - S[k]), (BASE[i * 6 + 3 + k] = e[k] - S[k]);
        THICK[i * 2] = t0;
        THICK[i * 2 + 1] = t1;
        USED[i] = 1;
      },
      Wr = rig.wp[g.c];
    qrot(a, rig.wq[g.a], set(a, g.s * T.uparm.off[0], 0, 0));
    for (let k = 0; k < 3; k++) (b[k] = rig.wp[g.b][k] + a[k]), (a[k] += S[k]);
    put(0, a, b, T.uparm.r[0], T.uparm.r[4]);
    put(1, b, Wr, T.forearm.r[0], T.forearm.r[4]);
    for (let i = 0; i < HAND.length; i++) this.finger(rig, g, i), put(2 + i, a, b, HAND[i][2] * size, HAND[i][2] * size);
    if (ball) put(BALL, ball, ball, rig.ballR, rig.ballR);
    else USED[BALL] = 0;
    sub(E0, rig.wp[g.b], S);
    // the axis the elbow bends about, and how far from straight it is
    cross(HINGE, a_(rig, g, b), c_(rig, g, c));
    if (len(HINGE) < 0.01) cpy(HINGE, g.h);
    norm(HINGE);
    this.bent = Math.acos(clamp(dot(b, c) / (len(b) * len(c) || 1), -1, 1));
  }
  /** things are looked at where they will be in a moment: an arm needs that long to get out of the way of a knee that comes up, or of a hand */
  ahead(o, S, dt) {
    const w = o.fresh || !(dt > 0) ? 0 : Math.min(lerp(LEAD[0], LEAD[1], this.run) / dt, 3),
      most = lerp(MOST[0], MOST[1], this.run);
    for (let i = 0; i < 9; i++) {
      const R = RODS[i];
      for (let k = 0; k < 3; k++) {
        const p = R.p[k] - S[k],
          e = R.e[k] - S[k],
          at = i * 6 + k,
          on = R.on && o.seen[i];
        if (on) (R.p[k] += clamp((p - o.was[at]) * w, -most, most)), (R.e[k] += clamp((e - o.was[at + 3]) * w, -most, most));
        o.was[at] = p;
        o.was[at + 3] = e;
      }
      o.seen[i] = R.on;
    }
    for (let i = 0; i < PARTS * 6; i++) {
      const v = BASE[i];
      if (USED[(i / 6) | 0] && o.seen[9]) BASE[i] += clamp((v - o.own[i]) * w, -most, most);
      o.own[i] = v;
    }
    o.seen[9] = true;
  }
  /** and moved by x: the elbow first, then all of it about the shoulder */
  move(x) {
    const l = Math.hypot(x[0], x[1], x[2]);
    if (l > 1e-9) qaxis(q, x[0] / l, x[1] / l, x[2] / l, l);
    else set(q, 0, 0, 0)[3] = 1;
    qaxis(qs, HINGE[0], HINGE[1], HINGE[2], x[3]);
    for (let i = 0; i < PARTS * 2; i++) {
      if (!USED[i >> 1]) continue;
      const o = i * 3;
      set(a, BASE[o], BASE[o + 1], BASE[o + 2]);
      if (i > 2 && x[3]) {
        sub(a, a, E0);
        qrot(a, qs, a);
        add(a, a, E0);
      }
      if (l > 1e-9) qrot(a, q, a);
      NOW[o] = a[0];
      NOW[o + 1] = a[1];
      NOW[o + 2] = a[2];
    }
    qrot(hinge, q, HINGE);
    qrot(reach, q, E0);
  }
  hit(of, d, x, y, z, part) {
    const h = HITS[of];
    if (d <= h.d) return;
    h.d = d;
    set(h.p, x, y, z);
    cpy(h.n, n);
    h.part = part;
  }
  /** the deepest place of it in each: 0 head, 1 trunk, 2 and 3 the legs, 4 the other arm, 5 hair on the shoulders, 6 the floor. Gives back the deepest of all */
  look(S, big) {
    for (const h of HITS) h.d = 0;
    const H = SPACE.head,
      K = SPACE.chest,
      B = SPACE.hips,
      // (an arm is not as thick in the hair of a child's big head: better a little sleeve in there than arms that never get above the shoulder)
      thin = big > 1.2 ? 0.4 : 0.8;
    const low = this.shy ? 0.35 : 0.45;
    for (let i = 0; i < PARTS; i++) {
      if (!USED[i]) continue;
      const o = i * 6,
        t0 = THICK[i * 2],
        t1 = THICK[i * 2 + 1],
        mx = (NOW[o] + NOW[o + 3]) / 2 + S[0],
        my = (NOW[o + 1] + NOW[o + 4]) / 2 + S[1],
        mz = (NOW[o + 2] + NOW[o + 5]) / 2 + S[2],
        half = Math.hypot(NOW[o + 3] - NOW[o], NOW[o + 4] - NOW[o + 1], NOW[o + 5] - NOW[o + 2]) / 2 + Math.max(t0, t1),
        near = (x, y, z, far) => (mx - x) ** 2 + (my - y) ** 2 + (mz - z) ** 2 < (half + far) ** 2,
        head = near(H[9] + H[3] * 0.1 * big, H[10] + H[4] * 0.1 * big, H[11] + H[5] * 0.1 * big, 0.2 * big),
        hair = this.girth.long && near(K[9] + K[3] * 0.25, K[10] + K[4] * 0.25, K[11] + K[5] * 0.25, 0.24),
        trunk = near(K[9], K[10], K[11], 0.32) || near(B[9], B[10], B[11], 0.32),
        L_ = i === 0 ? this.girth.uparm.r : i === 1 ? this.girth.forearm.r : null,
        N = i === BALL ? 0 : i > 3 ? 1 : i > 1 ? 2 : this.points;
      if (head || hair || trunk)
        for (let k = 0; k <= N; k++) {
          // of the upper arm the lower half
          const u = N ? (i ? k / N : low + ((1 - low) * k) / N) : 0,
            x = NOW[o] + (NOW[o + 3] - NOW[o]) * u,
            y = NOW[o + 1] + (NOW[o + 4] - NOW[o + 1]) * u,
            z = NOW[o + 2] + (NOW[o + 5] - NOW[o + 2]) * u,
            t = L_ ? at(L_, u) : t0 + (t1 - t0) * u;
          if (head) {
            const d = this.shy ? this.inEgg(x + S[0], y + S[1], z + S[2], EGG.arm[Math.min(i, 2)], big) : this.inHead(x + S[0], y + S[1], z + S[2], t * (i ? 0.85 : thin), big);
            if (d > 0) this.hit(0, d, x, y, z, i);
          }
          if (hair) {
            const d = this.inHair(x + S[0], y + S[1], z + S[2], t * (i ? 0.85 : 0.6));
            if (d > 0) this.hit(5, d, x, y, z, i);
          }
          // above the elbow it lies on the ribs, and both give way
          if (trunk && (i || u > 0.8)) {
            const d = this.inTrunk(x + S[0], y + S[1], z + S[2], i ? t : 0.6 * t);
            if (d > 0) this.hit(1, d, x, y, z, i);
          }
        }
      if (!i) continue;
      if (this.floor) {
        const e = NOW[o + 4] < NOW[o + 1] ? 3 : 0,
          d = (e ? t1 : t0) + 0.008 - S[1] - NOW[o + e + 1];
        if (d > 0) set(n, 0, 1, 0), this.hit(6, d, NOW[o + e], NOW[o + e + 1], NOW[o + e + 2], i);
      }
      for (const R of RODS) {
        if (!R.on || !near((R.p[0] + R.e[0]) / 2, (R.p[1] + R.e[1]) / 2, (R.p[2] + R.e[2]) / 2, R.far)) continue;
        for (let k = 0; k < 6; k++) P6[k] = NOW[o + k] + S[k % 3];
        const d = inRod(P6, 0, t0, t1, R, L_);
        if (d <= 0) continue;
        if (R.of === 4) for (let k = 0; k < 3; k++) n[k] += ahead[k] * 0.012;
        else {
          // up and out of a lap, past the side of a leg that stands
          for (let k = 0; k < 3; k++) n[k] += ownSide[k] * 0.03;
          n[1] += 0.02;
          n[2] += 0.01;
        }
        norm(n);
        this.hit(R.of, d, NOW[o] + (NOW[o + 3] - NOW[o]) * U, NOW[o + 1] + (NOW[o + 4] - NOW[o + 1]) * U, NOW[o + 2] + (NOW[o + 5] - NOW[o + 2]) * U, i);
      }
    }
    let most = 0;
    for (const h of HITS) most = Math.max(most, h.d);
    return most;
  }
  /** one step out of everything it is in */
  push(x) {
    for (const h of HITS) {
      if (h.d <= OK) continue;
      // how far that place goes outwards for each of the four
      cross(a, h.p, h.n);
      J[0] = a[0];
      J[1] = a[1];
      J[2] = a[2];
      sub(b, h.p, reach);
      J[3] = h.part ? dot(hinge, cross(c, b, h.n)) : 0;
      // the turns cost what they move the hand that has to stay: about the line to it nothing, the rest the more it is held
      const on = a[0] * this.ax[0] + a[1] * this.ax[1] + a[2] * this.ax[2],
        // (but where the hand itself is in something, swinging the elbow only turns it on the spot)
        free = h.part > 1 && this.free > 0.01 ? 1 : this.free;
      for (let k = 0; k < 3; k++) W[k] = J[k] * free + this.ax[k] * on * (1 - free);
      // an elbow is no further from straight than straight, and folds only so far
      W[3] = J[3] * 0.6 * free * (this.bent + x[3] < 0.06 && J[3] < 0 ? 0 : this.bent + x[3] > 2.5 && J[3] > 0 ? 0 : 1);
      const all = J[0] * W[0] + J[1] * W[1] + J[2] * W[2] + J[3] * W[3],
        by = Math.min((h.d - OK / 2) / (all + 0.0006 * (free + 0.05)), 0.22 / (Math.hypot(W[0], W[1], W[2], W[3]) || 1));
      for (let k = 0; k < 4; k++) x[k] += W[k] * by;
    }
    x[3] = clamp(x[3], 0.03 - this.bent, 2.55 - this.bent);
  }
  /** a hand that has hold of something goes no further from it than about as deep as it was in the way, most metres */
  keep(x, most) {
    this.move(x);
    const by = Math.hypot(NOW[9] - BASE[9], NOW[10] - BASE[10], NOW[11] - BASE[11]);
    if (by > most) for (let i = 0; i < 4; i++) x[i] *= most / by;
  }
  /** pin, 0..1: how much the hand must stay exactly where it is. At 1 only the elbow may swing. other: the other arm, if it is done already */
  arm(rig, g, big, ball, pin, dt, other) {
    const o = this.old[g.s > 0 ? 0 : 1];
    if (this.off) return void this.rest(o);
    const S = rig.wp[g.a],
      x = o.x;
    this.where(rig);
    axes(SPACE.head, rig.wq[BONE.head], rig.wp[BONE.head]);
    const K = SPACE.chest;
    set(ownSide, K[0] * g.s, K[1] * g.s, K[2] * g.s);
    set(ahead, K[6], K[7], K[8]);
    this.around(rig, g, other);
    this.take(rig, g, ball);
    this.ahead(o, S, dt);
    sub((this.ax ||= v3()), rig.wp[g.c], S);
    norm(this.ax);
    // a hand that holds on to something, or lies somewhere, stays there for as long as the elbow can make room
    this.free = (1 - pin) * (1 - 0.8 * clamp(g.w)) * (this.shy ? SHY : 1);
    // as the pose has it
    X.fill(0);
    this.move(X);
    const deep = this.look(S, big),
      clear = deep <= OK,
      near4 = HITS[4].d > OK, // the other arm is in the way at all
      busy = Math.abs(x[0]) + Math.abs(x[1]) + Math.abs(x[2]) + Math.abs(x[3]) > 1e-4;
    if (clear && !busy) x.fill(0);
    else if (clear) {
      // nothing is in the way any more: back, and quickly if it has been so for a while
      o.lost += dt;
      const k = Math.exp(-(o.lost > 0.05 ? 13 : BACK) * dt);
      for (let i = 0; i < 4; i++) x[i] *= k;
    } else {
      o.lost = 0;
      // it went a long way round something that is hardly in the way any more: then it comes back more quickly, on the near side
      const far = 0.55 * (Math.hypot(x[0], x[1], x[2]) + 0.5 * Math.abs(x[3])),
        k = Math.exp(-(BACK + 25 * clamp((far - 0.015 - 3 * deep) / 0.05)) * dt);
      for (let i = 0; i < 4; i++) x[i] *= k;
      for (let i = 0; i < ROUND; i++) {
        this.move(x);
        if (this.look(S, big) <= OK) break;
        this.push(x);
      }
      const l = Math.hypot(x[0], x[1], x[2]);
      if (l > 1.5) for (let i = 0; i < 3; i++) x[i] *= 1.5 / l;
      if (g.w > 0.5) this.keep(x, 0.03 + 3 * deep + 0.3 * (1 - clamp(g.w * 2 - 1)));
    }
    if (other) this.caught = clamp(this.caught + (!clear && HITS[4].d + HITS[1].d > 0.004 && near4 ? 5 : -1.5) * dt);
    if (o.fresh) o.y.set(x), o.v.fill(0), (o.fresh = false);
    else follow(o.y, o.v, x, 0, 4, clear ? SOFT : lerp(QUICK[0], QUICK[1], this.run), dt); // letting go is softer
    const y = o.y,
      l = Math.hypot(y[0], y[1], y[2]);
    if (l + Math.abs(y[3]) < 1e-4) return;
    if (Math.abs(y[3]) > 1e-4) {
      qaxis(qs, HINGE[0], HINGE[1], HINGE[2], y[3]);
      rig.turnTo(g.b, qmul(q, qs, rig.wq[g.b]));
    }
    if (l > 1e-5) {
      qaxis(qs, y[0] / l, y[1] / l, y[2] / l, l);
      rig.turnTo(g.a, qmul(q, qs, rig.wq[g.a]));
      rig.place(g.b);
    }
    rig.place(g.c);
    for (const i of g.fingers) rig.place(i);
  }
}
const P6 = new Float64Array(6),
  /** what each leg was asked for, before anything was in the way; and what a push does to it */
  ASKED = [0, 1].map(() => ({ goal: v3(), turn: q4(), bend: 0 })),
  L = [v3(), v3()],
  FROM = new Float64Array(4),
  a1 = v3(),
  a2 = v3(),
  CREEP = 0.02,
  SWING = [0.7, 0.4], // as far as a knee swings at most, its foot in the air and on the floor, radians
  /** how readily a knee swings, and a foot that stands moves, against a foot in the air */
  EASY = { knee: 12, planted: 0.03 },
  spot = (o, R, u) => set(o, R.p[0] + (R.e[0] - R.p[0]) * u, R.p[1] + (R.e[1] - R.p[1]) * u, R.p[2] + (R.e[2] - R.p[2]) * u),
  /** from the shoulder to the elbow, and on to the wrist */
  a_ = (rig, g, o) => sub(o, rig.wp[g.b], rig.wp[g.a]),
  c_ = (rig, g, o) => sub(o, rig.wp[g.c], rig.wp[g.b]);
