// Keeps arms, hands and the ball out of the head (with hair and hat) and the chest. Whatever put the arm where it is, a pose, a blend or
// a hand that follows a ball, the whole arm is then turned about the shoulder until nothing of it is inside. Lengths and bends stay.
//
// First about the line from the shoulder to the hand: the elbow swings out, the hand stays exactly where it has to be. Whatever is left
// moves the hand as well, around the outside. What was needed is remembered and forgotten slowly, so the arm does not flutter.
import { v3, q4, set, cpy, sub, add, dot, len, norm, cross, qmul, qrot, qaxis, cpq, clamp } from './math.js';
import { BONE } from './rig.js';
const c = v3(),
  u = v3(),
  n = v3(),
  r = v3(),
  l = v3(),
  axis = v3(),
  sd = v3(),
  el = v3(),
  at = v3(),
  qi = q4(),
  qt = q4(),
  qs = q4(),
  qk = q4(),
  q0 = q4(),
  was = q4();
/** the head: a middle above the head bone, and how far it goes to the side, up, down, ahead and back. Metres, for a head of ordinary size */
const HEAD = { mid: [0, 0.095, -0.012], side: 0.132, up: 0.15, down: 0.137, front: 0.126, back: 0.13 },
  // the chest: an upright oval
  CHEST = { z: -0.005, side: 0.14, deep: 0.115, low: -0.12, high: 0.13 },
  // below it, from the joint of the spine: belly and hips. And the thighs, round. These are soft, and hands lie on them
  BELLY = { side: 0.148, deep: 0.112, low: -0.17, high: 0.09 },
  THIGH = 0.078,
  TURNED = 3, // what a radian too far in the shoulder costs an elbow, beside being in the head: a centimetre is 0.3
  PICK = 0.075, // the elbow turns by so much more in a tick than in the one before, radians
  OK = 0.002, // this deep is as good as outside
  THICK = { uparm: 0.066, forearm: 0.036, hand: 0.019 },
  THIN = 0.02; // the upper arm beside a child's big head: better a little of the sleeve in the hair than arms that never get above the shoulder
/** who wears wide sleeves or hair that stands out further than HEAD, by their way to move, measured on their bodies by
 * tools/anim/clear.mjs: how thick the upper arm and the forearm are, how far the hair stands out beside the jaw, and all round, metres */
export const WEAR = {
  lazy: [0.066, 0.05, 0.004, 0],
  showoff: [0.066, 0.036, 0.008, 0.006],
  runner: [0.066, 0.057, 0, 0.013],
  loose: [0.078, 0.069, 0.02, 0.002],
  sneaky: [0.068, 0.036, 0.02, 0.005],
  careful: [0.076, 0.08, 0.014, 0.012],
  square: [0.066, 0.063, 0.024, 0.008],
  flowing: [0.066, 0.058, 0.012, 0.01],
  lanky: [0.068, 0.058, 0.01, 0.008],
  breezy: [0.07, 0.064, 0.02, 0.012],
};
export class Clear {
  constructor() {
    this.old = [0, 0].map(() => ({ swing: 0, q: set4(q4()), stuck: 0, home: 0, tried: false, d: v3(), h: v3(), vs: 0, vq: 0, fresh: true }));
    this.wear = null; // one of WEAR
    this.points = 4; // of each length of an arm, so many and one more are looked at
    this.off = false; // nobody can see it from there
    this.shy = false; // the arms keep well away from the head
    this.b = v3();
    this.h = v3();
  }
  forget() {
    for (const o of this.old) (o.swing = o.stuck = o.home = o.vs = o.vq = 0), (o.fresh = true), (o.tried = false), set4(o.q);
  }
  /** how deep a point (thickness t) is in the head. n: the way out. big: the size of the head */
  head(rig, p, t, big) {
    const H = BONE.head,
      hair = this.wear ? Math.max(this.wear[3], this.wear[2]) : 0;
    // most points are nowhere near it
    if (far(p, rig.wp[H], (HEAD.up + 0.096) * big + t + hair)) return 0;
    inv(qi, rig.wq[H]);
    qrot(l, qi, sub(l, p, rig.wp[H]));
    const x = l[0] - HEAD.mid[0] * big,
      y = l[1] - HEAD.mid[1] * big,
      z = l[2] - HEAD.mid[2] * big;
    if (this.wear) t += Math.max(this.wear[3], this.wear[2] * clamp(-y / 0.05));
    const A = HEAD.side * big + t,
      B = (y > 0 ? HEAD.up : HEAD.down) * big + t,
      C = (z > 0 ? HEAD.front : HEAD.back) * big + t,
      d = Math.hypot(x / A, y / B, z / C);
    if (d >= 1) return 0;
    set(n, x / A / A, y / B / B, z / C / C);
    if (len(n) < 1e-3) set(n, 1, 0, 0);
    norm(n);
    const out = d < 0.05 ? A : (1 / d - 1) * Math.abs(x * n[0] + y * n[1] + z * n[2]);
    qrot(n, rig.wq[H], n);
    return out;
  }
  chest(rig, p, t, wide, s) {
    const K = BONE.chest;
    if (far(p, rig.wp[K], CHEST.side + wide + t + 0.135)) return 0;
    inv(qi, rig.wq[K]);
    qrot(l, qi, sub(l, p, rig.wp[K]));
    if (l[1] < CHEST.low || l[1] > CHEST.high) return 0;
    const x = l[0],
      z = l[2] - CHEST.z,
      A = CHEST.side + wide + t,
      C = CHEST.deep + wide + t,
      d = Math.hypot(x / A, z / C);
    if (d >= 1) return 0;
    set(n, x / A / A, 0, z / C / C);
    if (len(n) < 1e-3) set(n, 0, 0, 1);
    norm(n);
    const out = d < 0.05 ? C : (1 / d - 1) * Math.abs(x * n[0] + z * n[2]);
    // from behind to in front an arm goes past its own side, never through
    n[0] += s * 0.7;
    norm(n);
    qrot(n, rig.wq[K], n);
    return out;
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
  /** a ball on its way to the hand, moved out of the chest. s: the side it goes past, coming from behind */
  round(rig, p, t, s) {
    const d = this.chest(rig, p, t, rig.body.broad || 0, s);
    for (let i = 0; i < 3; i++) p[i] += n[i] * (d > 0 ? d : 0);
  }
  /** once for each arm and tick: where head, chest, belly and thighs are, so that worst() is plain sums */
  frame(rig, g, big) {
    const W = rig.wp,
      wide = rig.body.broad || 0,
      sleeve = wide * (big > 1.2 ? 0.4 : 1.5), // broad people wear wide sleeves, a baby does not
      low = THICK.forearm + sleeve * 0.8,
      more = Math.max(0, (this.wear?.[1] || 0) - low);
    this.wide = wide;
    this.big = big;
    this.s = g.s;
    // each length of the arm: how thick, and how much of the clothes over it does not count, metres
    THICKS[0] = Math.max((big > 1.2 && !this.shy ? THIN : THICK.uparm) + sleeve, this.wear?.[0] || 0);
    THICKS[1] = low + more;
    THICKS[2] = THICK.hand;
    THICKS[3] = 0.011;
    THICKS[4] = rig.ballR;
    OVER[1] = 0.035 + sleeve * 0.8 + more;
    axes(HEADS, rig.wq[BONE.head], W[BONE.head]);
    axes(CHESTS, rig.wq[BONE.chest], W[BONE.chest]);
    if (!this.low) return;
    axes(BELLYS, rig.wq[BONE.spine], W[BONE.spine]);
    for (let i = 0; i < 2; i++) {
      const k = rig.legs[i],
        A = W[k.a],
        B = W[k.b],
        o = i * 7;
      for (let j = 0; j < 3; j++) (LEG[o + j] = A[j]), (LEG[o + 3 + j] = B[j] - A[j]);
      LEG[o + 6] = k.l1 * k.l1;
    }
  }
  /**
   * the deepest point of this arm, turned by q about the shoulder. Leaves the point in `at` (from the shoulder) and the way out in `n`.
   * Its joints are turned, not its points, and each length of it is held against the box round a part of the body first: most arms hang free.
   * frame() comes before it
   */
  worst(rig, g, q, big, ball, trunk) {
    const W = rig.wp,
      S = W[g.a],
      F = g.fingers;
    joint(0, S, S, q);
    joint(1, W[g.b], S, q);
    joint(2, W[g.c], S, q);
    joint(3, W[F[2]], S, q);
    joint(4, W[F[3]], S, q);
    if (ball) joint(5, ball, S, q);
    best.most = 0;
    for (let i = 0; i < (ball ? 5 : 4); i++) {
      this.inHead(i);
      if (!trunk || i === 0) continue;
      this.inChest(i);
      if (this.low) this.inLap(i);
    }
    if (best.most > 0) {
      set(at, best.x - S[0], best.y - S[1], best.z - S[2]);
      set(n, best.nx, best.ny, best.nz);
      if (best.of) qrot(n, rig.wq[best.of], n);
    }
    return best.most;
  }
  inHead(i) {
    const big = this.big,
      w = this.wear,
      T = THICKS[i],
      r = T + (w ? Math.max(w[3], w[2]) : 0);
    local(HEADS, i);
    const X0 = E[0],
      Y0 = E[1],
      Z0 = E[2],
      X1 = E[3],
      Y1 = E[4],
      Z1 = E[5];
    if (
      apart(X0, X1, -HEAD.side * big - r, HEAD.side * big + r) ||
      apart(Y0, Y1, (HEAD.mid[1] - HEAD.down) * big - r, (HEAD.mid[1] + HEAD.up) * big + r) ||
      apart(Z0, Z1, (HEAD.mid[2] - HEAD.back) * big - r, (HEAD.mid[2] + HEAD.front) * big + r)
    )
      return;
    const N = i > 3 ? 0 : this.points;
    for (let k = 0; k <= N; k++) {
      const u = N ? FROM[i] + ((TO[i] - FROM[i]) * k) / N : 0,
        x = X0 + (X1 - X0) * u - HEAD.mid[0] * big,
        y = Y0 + (Y1 - Y0) * u - HEAD.mid[1] * big,
        z = Z0 + (Z1 - Z0) * u - HEAD.mid[2] * big,
        t = w ? T + Math.max(w[3], w[2] * clamp(-y / 0.05)) : T,
        A = HEAD.side * big + t,
        B = (y > 0 ? HEAD.up : HEAD.down) * big + t,
        C = (z > 0 ? HEAD.front : HEAD.back) * big + t,
        a = x / A,
        b = y / B,
        c = z / C,
        d = Math.sqrt(a * a + b * b + c * c);
      if (d >= 1) continue;
      let nx = a / A,
        ny = b / B,
        nz = c / C;
      const l = Math.sqrt(nx * nx + ny * ny + nz * nz);
      if (l < 1e-3) (nx = 1), (ny = nz = 0);
      else (nx /= l), (ny /= l), (nz /= l);
      keep(d < 0.05 ? A : (1 / d - 1) * Math.abs(x * nx + y * ny + z * nz), i, u, nx, ny, nz, BONE.head);
    }
  }
  inChest(i) {
    const t = THICKS[i],
      wide = this.wide - OVER[i],
      A = CHEST.side + wide + t,
      C = CHEST.deep + wide + t;
    local(CHESTS, i);
    const X0 = E[0],
      Y0 = E[1],
      Z0 = E[2],
      X1 = E[3],
      Y1 = E[4],
      Z1 = E[5];
    if (apart(Y0, Y1, CHEST.low, CHEST.high) || apart(X0, X1, -A, A) || apart(Z0, Z1, CHEST.z - C, CHEST.z + C)) return;
    const N = i > 3 ? 0 : this.points;
    for (let k = 0; k <= N; k++) {
      const u = N ? FROM[i] + ((TO[i] - FROM[i]) * k) / N : 0,
        y = Y0 + (Y1 - Y0) * u;
      if (y < CHEST.low || y > CHEST.high) continue;
      this.oval(X0 + (X1 - X0) * u, Z0 + (Z1 - Z0) * u - CHEST.z, A, C, 0.7, i, u, BONE.chest); // from behind to in front an arm goes past its own side, never through
    }
  }
  /** an upright oval: x and z from its middle, A and C its half axes. aside: how much the way out goes to the arm's own side */
  oval(x, z, A, C, aside, i, u, bone) {
    const a = x / A,
      c = z / C,
      d = Math.sqrt(a * a + c * c);
    if (d >= 1) return;
    let nx = a / A,
      nz = c / C,
      l = Math.sqrt(nx * nx + nz * nz);
    if (l < 1e-3) (nx = 0), (nz = 1);
    else (nx /= l), (nz /= l);
    const out = d < 0.05 ? C : (1 / d - 1) * Math.abs(x * nx + z * nz);
    nx += this.s * aside;
    l = Math.sqrt(nx * nx + nz * nz) || 1;
    keep(out, i, u, nx / l, 0, nz / l, bone);
  }
  /** belly and thighs. They are soft: an arm may lie on them */
  inLap(i) {
    const T = THICKS[i],
      t = T - (T < THICK.forearm ? 0.03 : 0.02 + OVER[i] - 0.035),
      A = BELLY.side + this.wide + t,
      C = BELLY.deep + this.wide + t,
      N = i > 3 ? 0 : this.points;
    local(BELLYS, i);
    const X0 = E[0],
      Y0 = E[1],
      Z0 = E[2],
      X1 = E[3],
      Y1 = E[4],
      Z1 = E[5];
    if (!(apart(Y0, Y1, BELLY.low, BELLY.high) || apart(X0, X1, -A, A) || apart(Z0, Z1, -C, C)))
      for (let k = 0; k <= N; k++) {
        const u = N ? FROM[i] + ((TO[i] - FROM[i]) * k) / N : 0,
          y = Y0 + (Y1 - Y0) * u;
        if (y > BELLY.low && y < BELLY.high)
          this.oval(X0 + (X1 - X0) * u, Z0 + (Z1 - Z0) * u, A, C, 0.5, i, u, BONE.spine);
      }
    const r = THIGH + this.wide * 0.5 + t,
      a = i > 3 ? 15 : i * 3,
      b = i > 3 ? 15 : a + 3;
    for (let o = 0; o < 14; o += 7) {
      const x0 = J[a] - LEG[o],
        y0 = J[a + 1] - LEG[o + 1],
        z0 = J[a + 2] - LEG[o + 2],
        x1 = J[b] - LEG[o],
        y1 = J[b + 1] - LEG[o + 1],
        z1 = J[b + 2] - LEG[o + 2],
        ux = LEG[o + 3],
        uy = LEG[o + 4],
        uz = LEG[o + 5];
      if (
        apart(x0, x1, Math.min(0, ux) - r, Math.max(0, ux) + r) ||
        apart(y0, y1, Math.min(0, uy) - r, Math.max(0, uy) + r) ||
        apart(z0, z1, Math.min(0, uz) - r, Math.max(0, uz) + r)
      )
        continue;
      for (let k = 0; k <= N; k++) {
        const u = N ? FROM[i] + ((TO[i] - FROM[i]) * k) / N : 0;
        let x = x0 + (x1 - x0) * u,
          y = y0 + (y1 - y0) * u,
          z = z0 + (z1 - z0) * u;
        const h = clamp((x * ux + y * uy + z * uz) / LEG[o + 6]);
        x -= ux * h;
        y -= uy * h;
        z -= uz * h;
        const out = r - Math.sqrt(x * x + y * y + z * z);
        if (out <= best.most) continue;
        // up and out of a lap, past the side of a leg that stands
        x += this.s * 0.03;
        y += 0.02;
        z += 0.01;
        const l = Math.sqrt(x * x + y * y + z * z) || 1;
        keep(out, i, u, x / l, y / l, z / l, 0);
      }
    }
  }
  /** pin, 0..1: how much the hand must stay exactly where it is. At 1 only the elbow may swing */
  arm(rig, g, big, holds, pin, dt) {
    if (this.off) {
      const o = this.old[g.s > 0 ? 0 : 1];
      o.swing = o.stuck = o.vs = o.vq = 0;
      return set4(o.q);
    }
    const o = this.old[g.s > 0 ? 0 : 1],
      ball = holds ? rig.handAt(this.b, g, 'grip', rig.ballR) : null,
      hand = rig.handAt(this.h, g, 'grip', rig.ballR);
    // is there anything of a lap near this hand?
    this.low = !(g.laps && g.w > 0.3) && hand[1] < rig.wp[BONE.spine][1] + 0.16;
    sub(axis, hand, rig.wp[g.a]);
    norm(axis);
    this.frame(rig, g, big);
    // an arm that was free and still is: nearly always so, and then one look is enough
    if (o.swing === 0 && Math.abs(o.q[0]) + Math.abs(o.q[1]) + Math.abs(o.q[2]) < 1e-4) {
      set4(o.q);
      if (this.worst(rig, g, o.q, big, ball, true) <= OK) return void ((o.stuck = o.vs = o.vq = 0), (o.fresh = false));
    }
    cpq(was, o.q);
    const ax = axis[0],
      ay = axis[1],
      az = axis[2],
      ease = Math.exp(-9 * dt),
      deep = (w, k, trunk) => {
        cpq(qk, o.q);
        slack(qk, k);
        return this.worst(rig, g, qmul(qt, qk, qaxis(qs, ax, ay, az, w)), big, ball, trunk);
      },
      // back towards nothing, as far as it stays as clear as it is
      back = (ok, f) => {
        if (f(ease) <= ok) return ease;
        let yes = 1,
          no = ease;
        for (let i = 0; i < 4; i++) {
          const m = (yes + no) / 2;
          if (f(m) > ok) no = m;
          else yes = m;
        }
        return yes;
      };
    // The head first. From where it was last time: not clear, then the elbow swings to the nearest place that is, to either side
    let w = o.swing,
      d = deep(w, 1, false);
    if (d > OK) {
      // elbows go outwards: inside the line of the shoulder is a bad place for one
      qrot(sd, rig.wq[BONE.chest], set(sd, g.s, 0, 0));
      sub(el, rig.wp[g.b], rig.wp[g.a]);
      const inside = (W) => {
        qrot(c, qmul(qt, o.q, qaxis(qs, ax, ay, az, W)), el);
        return Math.max(0, 0.03 - dot(c, sd)) * 6 + (rig.baby ? 0 : Math.abs(rig.wrung(g, qt)) * TURNED);
      };
      let cost = d * 30 + inside(w),
        best = w;
      for (let i = 1; i <= 5; i++)
        for (const s of [1, -1]) {
          const W = w + s * i * 0.12;
          if (Math.abs(W) > 1.7) continue;
          const D = deep(W, 1, false),
            C = Math.max(0, D - OK) * 30 + i * 0.06 + Math.abs(W) * 0.1 + inside(W);
          if (C < cost) (cost = C), (best = W);
        }
      if (best !== w) {
        // no further than it takes
        let no = best - Math.sign(best - w) * 0.12,
          yes = best;
        const ok = Math.max(OK, deep(yes, 1, false));
        for (let i = 0; i < 5; i++) {
          const m = (yes + no) / 2;
          if (deep(m, 1, false) > ok) no = m;
          else yes = m;
        }
        w = yes;
        d = deep(w, 1, false);
      }
    }
    const kw = back(Math.max(OK, d) + 1e-4, (k) => deep(w * k, 1, false));
    w *= kw;
    // what is left of it, and the trunk, takes the hand along, for as long as that helps
    d = deep(w, 1, true);
    let step = 1;
    for (let k = 0; k < 14 && d > OK && pin < 1 && step > 0.1; k++) {
      cross(r, at, n);
      const L = len(r);
      if (L < 0.02) set(r, 0, 0, g.s);
      else norm(r);
      cpq(q0, o.q);
      qmul(o.q, qaxis(qs, r[0], r[1], r[2], Math.min(0.16, d / Math.max(L, 0.08)) * step), q0);
      const D = deep(w, 1, true);
      if (D < d - 1e-4) d = D;
      else {
        cpq(o.q, q0);
        step *= 0.5;
        deep(w, 1, true); // the deepest point again
      }
    }
    const kq = back(Math.max(OK, d) + 1e-4, (k) => deep(w, k, true));
    slack(o.q, kq);
    // the arm would be clear without all this, but on the other side of something: then it goes there, quickly
    const off = Math.abs(w) + 2 * Math.hypot(o.q[0], o.q[1], o.q[2]),
      far = off > 0.05,
      // or it is a long way from where it belongs, and there it would only have to lie on the body: then it tries once to come round to it
      still = dot(o.d, g.d) > 0.9995 && dot(o.h, g.h) > 0.9995,
      astray = !rig.baby && !o.tried && off > 0.6 && still;
    cpy(o.d, g.d);
    cpy(o.h, g.h);
    if (!far) o.tried = false;
    o.stuck = far && Math.max(kq, kw) > ease + 0.01 && deep(0, 0, true) <= (astray ? 0.06 : OK) ? o.stuck + dt : 0;
    if (o.stuck > 0.1 && astray) (o.tried = true), (o.home = 0.12);
    o.home = Math.max(0, o.home - dt);
    if (o.stuck > 0.1 || o.home > 0) {
      const k = Math.exp(-22 * dt);
      slack(o.q, k);
      w *= k;
    }
    // out of the way in a few ticks and not in one: an elbow gets up its speed. Better a sleeve in the hair for a moment than an arm that jumps
    if (!o.fresh && pin < 0.5) {
      const by = w - o.swing,
        most = o.vs + PICK * dt * 60;
      o.vs = Math.min(Math.abs(by), most);
      w = o.swing + Math.sign(by) * o.vs;
      const x = o.q[0] - was[0],
        y = o.q[1] - was[1],
        z = o.q[2] - was[2],
        l = Math.hypot(x, y, z),
        far = o.vq + PICK * 0.5 * dt * 60;
      o.vq = Math.min(l, far);
      if (l > far) {
        const k = far / l;
        set(o.q, was[0] + x * k, was[1] + y * k, was[2] + z * k);
        o.q[3] = Math.sqrt(Math.max(0, 1 - o.q[0] ** 2 - o.q[1] ** 2 - o.q[2] ** 2));
      }
    } else o.vs = o.vq = 0;
    o.fresh = false;
    o.swing = Math.abs(w) < 0.003 ? 0 : w;
    cpq(qk, o.q);
    slack(qk, 1 - pin);
    qmul(qt, qk, qaxis(qs, ax, ay, az, o.swing));
    if (Math.abs(qt[3]) > 0.999999) return;
    rig.turnTo(g.a, qmul(qs, qt, rig.wq[g.a]));
    rig.place(g.b);
    rig.place(g.c);
    for (const i of g.fingers) rig.place(i);
  }
}
// the joints of the arm in question: shoulder, elbow, wrist, knuckles, fingertip, and the ball in the hand. In the world, after the turn
const J = new Float64Array(18),
  // how much of each length counts, the last one is half of the finger again as long
  FROM = [0.35, 0.1, 0.2, 0.2],
  TO = [1, 1, 1, 2],
  THICKS = new Float64Array(5),
  OVER = Float64Array.of(0, 0, 0.01, 0.01, 0),
  // parts of the body: the turn into their own space as nine numbers, and where they are
  HEADS = new Float64Array(12),
  CHESTS = new Float64Array(12),
  BELLYS = new Float64Array(12),
  E = new Float64Array(6), // both ends of a length of the arm in the space of a part: an array, for plain numbers out here would each be made anew
  LEG = new Float64Array(14), // of both thighs: the hip joint, from there to the knee, and that length squared
  best = { most: 0.1, x: 0.1, y: 0.1, z: 0.1, nx: 0.1, ny: 0.1, nz: 0.1, of: 0 };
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
  local = (m, i) => {
    const a = i > 3 ? 15 : i * 3,
      b = i > 3 ? 15 : a + 3;
    let x = J[a] - m[9],
      y = J[a + 1] - m[10],
      z = J[a + 2] - m[11];
    E[0] = m[0] * x + m[1] * y + m[2] * z;
    E[1] = m[3] * x + m[4] * y + m[5] * z;
    E[2] = m[6] * x + m[7] * y + m[8] * z;
    x = J[b] - m[9];
    y = J[b + 1] - m[10];
    z = J[b + 2] - m[11];
    E[3] = m[0] * x + m[1] * y + m[2] * z;
    E[4] = m[3] * x + m[4] * y + m[5] * z;
    E[5] = m[6] * x + m[7] * y + m[8] * z;
  },
  /** nothing between a and b, nor half of it beyond b twice over, is between low and high */
  apart = (a, b, low, high) => {
    const c = 2 * b - a; // a finger counts for twice its length
    return (a < low && b < low && c < low) || (a > high && b > high && c > high);
  },
  joint = (i, p, S, q) => {
    set(c, p[0] - S[0], p[1] - S[1], p[2] - S[2]);
    if (q[0] !== 0 || q[1] !== 0 || q[2] !== 0) qrot(c, q, c);
    J[i * 3] = c[0] + S[0];
    J[i * 3 + 1] = c[1] + S[1];
    J[i * 3 + 2] = c[2] + S[2];
  },
  /** the deepest so far? d: how deep. The way out is in the space of a bone, or of the world (0) */
  keep = (d, i, u, nx, ny, nz, of) => {
    if (d <= best.most) return;
    const a = i > 3 ? 15 : i * 3,
      b = i > 3 ? 15 : a + 3;
    best.most = d;
    best.x = J[a] + (J[b] - J[a]) * u;
    best.y = J[a + 1] + (J[b + 1] - J[a + 1]) * u;
    best.z = J[a + 2] + (J[b + 2] - J[a + 2]) * u;
    best.nx = nx;
    best.ny = ny;
    best.nz = nz;
    best.of = of;
  },
  /** p is further than r from q */
  far = (p, q, r) => {
    const x = p[0] - q[0],
      y = p[1] - q[1],
      z = p[2] - q[2];
    return x * x + y * y + z * z > r * r;
  },
  inv = (o, q) => {
    set(o, -q[0], -q[1], -q[2]);
    o[3] = q[3];
    return o;
  };
function set4(q) {
  q[0] = q[1] = q[2] = 0;
  q[3] = 1;
  return q;
}
/** this turn, but only k of it */
function slack(q, k) {
  const s = q[3] < 0 ? -1 : 1;
  for (let i = 0; i < 3; i++) q[i] *= s * k;
  q[3] = Math.sqrt(Math.max(0, 1 - q[0] * q[0] - q[1] * q[1] - q[2] * q[2]));
}
