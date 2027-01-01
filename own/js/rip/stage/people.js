// The people round the bowl. Two Big Rippers who live every second of it, and a few who came to watch.
//
//   const p = new BigRipper({ person, seat, colour, launcher });  group.add(p.root)
//   p.ready()  p.pull(k)  p.rip()  p.hit(k)  p.hurt(k)  p.near()  p.lock(on)
//   p.joy()  p.sorry()            the round or the match is over: their own way to cheer, or to take it (cheers.js). It goes on until p.ready()
//   p.turn(at, now)               all of them towards a point, the camera for example
//   p.update(dt, me, them)        me, them: { x, y, z } the two Lil Rippers
//   p.hand(out)                   where a Lil Ripper hangs before it is let go
//   new Watcher({ person, x, z, crouch, colour, likes })     likes: the seat they are for
//     w.gasp(k)  w.happy(k)  w.lock(on)  w.last()  w.leap()  w.grab(k)      during the fight, on the spot
//     w.joy(i)  w.hug(side)  w.put(x, z, yaw)                                 after it, on their feet
//
// Everything is in the bowl's coordinates: the bodies stand in the bowl's own group. The moves are poses in the words of anim/pose.js,
// mixed here from what happens, and handed to the engine's animator as one endless feeling: it does the weight, the feet and the breath.
// Nothing here jumps: update() says where the body wants to be, the Flow takes it there, hips first, hands after them, a little too far and
// back. So a reaction is only two or three poses and the second each of them begins: acting.js has them all, several for everything that can
// happen. deal() hands them out: whoever is next to somebody never does the same as they do, and the same person not the same thing twice.
import { THREE } from '../../render.js';
import { Actor } from '../../anim/actor.js';
import { EMOTES, IDLES, SPOTS, TOUCH, WAYS } from '../../anim/poses.js';
import { mixPose, C, NC, GROUP, STAND as UPRIGHT } from '../../anim/pose.js';
import { sew } from '../folk/wears.js';
import { whole, wayOf } from './who.js';
import { heightOf } from '../../net/cast.js';
import { BOWL, STAND } from '../words.js';
import { Face, friendly } from './faces.js';
import { Shade } from './shade.js';
import { crate } from '../arena/bowl.js';
import { CHEERS, FRIENDS, LANDS, hug, lossOf } from './cheers.js';
import { AFTER, BRACE, CLAIM, COCK, DASH, DRIVE, FLINCH, FOLLOW, GASP, GRAB, HOLD, LEAPS, LOAD, NEAR, OW, PUSH, RIPPED, SET, SITS, STANDERS, STANDS, THROUGH, TIGHT, UPPER, WILD, YES } from './acting.js'; // prettier-ignore
const { sin, cos, max, min, exp, hypot, atan2 } = Math,
  RAD = Math.PI / 180,
  clamp = (v, a = 0, b = 1) => min(b, max(a, v)),
  ease = (t) => ((t = clamp(t)), t * t * (3 - 2 * t));
/** how a body gets from one pose to the next: a spring for every number. Hips lead, arms and fingers follow, feet never swing */
const LAG = { hips: 1.06, chest: 1, head: 0.86, L: 0.84, R: 0.9, footL: 1.25, footR: 1.25 },
  RATE = Float64Array.from(GROUP, (g) => LAG[g] * 2 * Math.PI),
  LEGS = GROUP.map((g) => g === 'hips' || g.startsWith('foot')),
  DAMP = Float64Array.from(GROUP, (g) => (g.startsWith('foot') ? 1 : g === 'head' ? 0.85 : 0.68));
class Flow {
  constructor() {
    this.x = new Float64Array(NC);
    this.v = new Float64Array(NC);
    this.g = new Float64Array(NC); // where it is pulled to: p, a moment late, so that no limb starts with a jerk
    this.cold = true;
  }
  /** this is where it is now, and it stands still */
  set(p) {
    this.x.set(p);
    this.g.set(p);
    this.v.fill(0);
    this.cold = false;
  }
  /** towards p. hz: how quickly, 3 is at ease, 8 a start. legs: and what is below the belt, that is heavier */
  to(p, dt, hz, legs = hz) {
    if (this.cold) this.set(p);
    const n = Math.ceil(dt * 120),
      h = dt / n,
      { x, v, g } = this;
    for (let i = 0; i < NC; i++) {
      const w = RATE[i] * (LEGS[i] ? legs : hz),
        d = 2 * DAMP[i] * w,
        e = 1 - exp(-w * h);
      for (let k = 0; k < n; k++) {
        g[i] += (p[i] - g[i]) * e;
        v[i] += (w * w * (g[i] - x[i]) - d * v[i]) * h;
        x[i] += v[i] * h;
      }
    }
    return x;
  }
}
/** which pose of a reaction it is, t seconds in */
const step = (keys, t) => {
  let p = keys[0][1];
  for (const [at, q] of keys) if (t >= at) p = q;
  return p;
};
/** everybody round a bowl right now */
const crew = new Set(),
  /** what somebody is doing, or about to do */
  busy = (w) => [w.re?.r, w.tense, w.wildly, w.leaps, w.low, w.base];
/** one of a list for them, the next one each time, but nothing that anybody else round this bowl is doing */
function deal(who, list, at = who.n + who.turns++) {
  const taken = new Set();
  // whoever is only just being made is not at a bowl yet
  for (const w of crew) if (w !== who && (!who.root.parent || w.root.parent === who.root.parent)) for (const r of busy(w)) taken.add(r);
  for (let i = 0; i < list.length; i++) if (!taken.has(list[(at + i) % list.length])) return list[(at + i) % list.length];
  return list[at % list.length];
}
export const stepFor = (h) => (h < 1.3 ? clamp(1.3 - h, 0.12, 0.42) : 0);
let made = 0,
  first = 0; // how the one in seat 0 follows the fight
const FEET = [C.footL, C.footR];
/** what a hand can lie on: the bone, and from its joint outwards, up and ahead */
const SPOT = { thighL: ['thighL', 0, -0.36, 0.075], thighR: ['thighR', 0, -0.36, 0.075], cheek: ['head', 0.105, 0.045, 0.05] };
/** what both kinds of people share: a body that listens to one mixed pose */
class Somebody {
  constructor({ person, colour, flat, eye }) {
    const p = (this.person = whole(person));
    this.tall = heightOf(p);
    this.small = clamp((1.45 - this.tall) / 0.3); // short arms beside a big head
    this.n = [...p.id].reduce((a, c) => (a * 7 + c.charCodeAt(0)) % 9973, 3); // who they are, as a number
    this.turns = 0;
    this.air = 0; // how high a reaction has them off the floor, cm
    crew.add(this);
    this.step = flat ? 0 : stepFor(this.tall);
    this.root = new THREE.Group();
    const a = (this.a = new Actor({ look: friendly(p.look), moves: WAYS[p.id] || p.moves, hand: p.hand, id: p.id }));
    // hats and the like that the wardrobe does not have
    this.sewn = sew(a.body, p.wears);
    this.eye = eye; // the camera, in the world
    this.face = new Face(a.body, p.look);
    a.hold = 0;
    a.id = 'somebody'; // the engine keeps some habits for its own player
    this.root.add(a.root);
    if (this.step) {
      this.crate = crate(this.step, colour);
      this.root.add(this.crate);
    }
    a.gy = this.step;
    a.look = new THREE.Vector3(0, 0.2, 0);
    this.o = new Float64Array(NC); // what is shown
    this.want = new Float64Array(NC); // and where it is going
    this.flow = new Flow();
    this.re = null; // the reaction that is on: { r, t, k }
    this.name = 'rip' + made++;
    this.t = Math.random() * 9;
    this.mood = null;
    this.act = null;
    this.up = 1;
    this.off = this.to = this.chin = 0;
    this.part = 0; // counts the performances
    this.clap = null; // seconds since the palms met, while they clap
    this.ease = 0; // -1: the engine may shift the weight of somebody who only stands there
    this.balance = -1; // 0: the pose itself says where the weight is. -1: the engine sees to it
    // one feeling without an end. The animator asks it for the pose of this moment
    this.on = { L: null, R: null }; // what each hand lies on: one of SPOT, or nothing
    this.held = { L: null, R: null }; // and a moment ago
    this.laid = { L: 1, R: 1 }; // and how firmly: the pose brings it there, then it settles
    EMOTES[this.name] = { clip: { end: 1e9, sample: (o, t, ask) => this.show(o, ask) }, face: 'neutral' };
  }
  show(o, ask) {
    o.set(this.o);
    if (!ask) return;
    ask.key = 'p' + this.part; // a cheer begins, or ends: the engine carries the body over into it
    if (this.balance >= 0) ask.balance = this.balance;
    ask.stance = this.ease; // the weight goes from leg to leg here, by what happens in the bowl
    if (this.clap !== null) ask.clap(this.clap, 1, 0.1, 0.3, 4.5);
    if (this.act || this.clap !== null) return;
    for (const g of ['L', 'R']) {
      const own = SPOTS[this.held[g]],
        at = SPOT[this.held[g]] || own;
      if (at && this.laid[g] > 0) {
        // on the cloth, however wide, and beside the hair, not in it
        const an = this.a.an,
          cheek = at === SPOT.cheek,
          lap = !cheek && at !== own,
          r = an.own ? null : an.clear.girth.thigh.r,
          x = r && cheek ? max(at[1], an.clear.broad() + 0.004) : at === own ? at[1] + an.rig.body.width - 0.085 : at[1],
          z = r && lap ? max(at[3], (r[3] + r[4]) / 2 + 0.015) : at[3];
        ask.hand(g, at[0], g === 'L' ? x : -x, at[2], z, this.laid[g]);
      }
      // the fingers go up beside the face, not across it
      if (this.held[g] === 'cheek') ask.palm(g, g === 'L' ? -0.9 : 0.9, 0, -0.35, g === 'L' ? -0.12 : 0.12, 1, -0.1, clamp(this.laid[g] * 1.5, 0, 1));
    }
  }
  put(x, z, yaw) {
    const a = this.a;
    a.pos.set(x, this.step, z);
    a.yaw = yaw;
    a.face = yaw;
    a.an.reset();
    this.crate?.position.set(x, 0, z);
    if (this.crate) this.crate.rotation.y = yaw;
  }
  /** a whole little performance: { at(o, t) } from cheers.js. It has the body to itself until done() */
  play(c, t = 0) {
    this.act = c;
    this.at = t;
    this.part++;
    this.balance = -1;
    this.free = 0;
    this.re = null;
    this.on.L = this.on.R = null;
    this.launcher && (this.launcher.visible = this.cord.visible = false);
    if (!this.a.an.own) this.stool(false); // a dance needs more room than the step has. The baby stays on it
  }
  /** on the step they need to look over the edge, or on the floor. It goes down under them, and up again. now: it is there at once */
  stool(on, now) {
    this.up = on ? 1 : 0;
    if (now) this.lift(1e3);
  }
  lift(dt) {
    if (!this.crate) return;
    const full = stepFor(this.tall),
      from = this.step,
      was = from / full;
    if (was === this.up && dt < 1e3) return;
    const k = clamp(this.up > was ? min(this.up, was + dt * 4) : max(this.up, was - dt * 2.4));
    this.step = full * k;
    this.crate.visible = k > 0.02;
    this.crate.scale.y = max(k, 0.02);
    this.a.gy = this.a.pos.y = this.step;
    this.a.an.lifted(this.step - from);
  }
  done() {
    if (this.act) this.part++;
    this.act = this.re = null;
    this.stool(true);
    this.spin(0);
  }
  /** all of them, as they stand, round the spot they stand on */
  spin(turn) {
    const p = this.a.pos,
      g = this.root,
      s = sin(turn),
      c = cos(turn);
    g.rotation.y = turn;
    g.position.set(p.x - p.x * c - p.z * s, 0, p.z + p.x * s - p.z * c);
  }
  /** at: a point in the bowl's coordinates to face, or null: back to the bowl */
  turn(at, now) {
    const p = this.a.pos,
      d = at ? atan2(at.x - p.x, at.z - p.z) - this.a.yaw : 0;
    this.to = atan2(sin(d), cos(d));
    if (now) this.off = this.to;
  }
  perform(dt) {
    const o = this.o,
      q = this.act.at(o, (this.at += dt)),
      up = q.up;
    this.off += (this.to - this.off) * (1 - exp(-6 * dt));
    this.spin(this.off + q.turn * this.a.an.fit.m);
    this.mood = q.face;
    this.clap = q.clap;
    // whoever is happy looks at us with the chin up, however low the rest of them goes. The others may hang the head a
    // little, never so far that the eyes look out from under the brow
    const far = q.face === 'joy' || q.face === 'glad' ? 0.1 : 0.32;
    this.chin = clamp(this.chin + (this.face.low - far) * dt * 260, 0, 34);
    o[C.head.down] -= this.chin;
    o.set(this.flow.to(o, dt, this.act.hz));
    this.rise(up);
    this.a.look.set(0, 0.6, 0);
    this.move(dt);
  }
  /** off the floor, both feet, so many centimetres */
  rise(up) {
    if (!(up > 0)) return;
    this.o[C.hips.up] += up;
    for (const f of FEET) (this.o[f.up] += up), (this.o[f.heel] = max(this.o[f.heel], min(66, this.o[f.heel] + up * 2)));
  }
  /** something happened: one of a list. k: how much, 0..1. wait: seconds until they have seen it */
  react(list, k = 1, wait = 0) {
    this.re = { r: deal(this, list), t: -wait, k: clamp(k) };
  }
  /** the reaction goes over what the body was doing. Returns how quickly to get there, 0: nothing is on */
  reacting(o, dt) {
    const q = this.re;
    if (!q || (q.t += dt) < 0) return 0;
    const { r, t } = q;
    if (t > r.end) return (this.re = null), 0;
    const p = step(r.keys, t),
      w = (0.7 + 0.3 * q.k) * (this.size ?? 1);
    if (p.half) for (const i of UPPER) o[i] += (p[i] - o[i]) * w;
    else for (let i = 0; i < NC; i++) o[i] += (p[i] - o[i]) * w;
    this.lay(r.on);
    if (t > r.clap) this.clap = t - r.clap - 0.12;
    if (r.hop) {
      const u = clamp((t - r.hop[0]) / (r.hop[1] - r.hop[0]));
      this.air = 4 * u * (1 - u) * r.hop[2];
    }
    return r.hz;
  }
  /** where both hands lie: 'cheek', 'lap', or nowhere */
  lay(on) {
    this.on.L = on === 'lap' ? 'thighL' : on || null;
    this.on.R = on === 'lap' ? 'thighR' : on || null;
  }
  /** one of the engine's own feelings: big, pump, bail, clap, wave, bow ... */
  feel(name, secs) {
    this.a.an.act = null;
    this.a.em = null;
    this.a.emote(name, secs);
    this.free = secs;
  }
  /**
   * Turn the head to it by ourselves: during a feeling the engine only half looks. Down into the bowl the head goes half of the way and the
   * eyes the rest, or we see nothing but hair. What the pose says about the head comes on top. much: how far it turns to it at all
   */
  eyes(o, at, much = 0.85) {
    const a = this.a,
      x = at.x - a.pos.x,
      z = at.z - a.pos.z,
      s = sin(a.yaw),
      c = cos(a.yaw),
      l = x * c - z * s,
      f = x * s + z * c,
      m = a.an.fit.m,
      low = atan2(this.step + this.tall * 0.9 - at.y, max(hypot(l, f) - 0.15, 0.2)) / RAD,
      // the engine adds its own look at the same place, by 0.45: take that away again
      nod = (clamp(low * 0.42, -20, 17) - 0.45 * clamp(low, -46, 46)) / 0.75;
    o[C.head.turn] += (clamp(atan2(l, max(f, 0.05)) / RAD, -78, 78) * m - o[C.head.turn]) * much;
    o[C.head.down] += nod;
    this.gaze = -clamp(low / 50);
    a.look.copy(at);
  }
  move(dt) {
    const a = this.a;
    this.lift(dt);
    // a hand lets go of one place before it lies down on another
    for (const g of ['L', 'R'])
      if (this.on[g] === this.held[g]) this.laid[g] = this.on[g] ? min(1, this.laid[g] + dt * 2.5) : 0;
      else if ((this.laid[g] = min(this.laid[g], 1) - dt * 8) <= 0) (this.held[g] = this.on[g]), (this.laid[g] = -0.3);
    if (this.free > 0) this.free -= dt;
    else if (a.an.act?.name !== this.name) {
      a.an.act = null;
      a.an.emote(this.name, 1e9);
    }
    a.mood = this.mood || 'glad'; // ours, also while one of the engine's own feelings has the body
    this.root.updateWorldMatrix(true, false);
    a.update(dt, this.step);
    if (!this.act && this.free <= 0) a.body.face.look(a.an.eyeX || 0, this.gaze || 0);
    this.face.see(this.eye);
  }
  dispose() {
    delete EMOTES[this.name];
    crew.delete(this);
    this.root.removeFromParent();
    this.launcher?.userData.dispose?.();
    this.cord?.geometry.dispose();
    this.crate?.geometry.dispose();
    this.crate?.material.dispose();
    this.shade?.dispose();
    for (const m of this.sewn) m.geometry.dispose();
    this.a.body.dispose();
  }
}
const M = new THREE.Vector3(),
  P = new THREE.Vector3(),
  Q = new THREE.Quaternion(),
  Y = new THREE.Vector3(0, 1, 0);
export class BigRipper extends Somebody {
  constructor(o) {
    super(o);
    this.shade = new Shade(this.a.body, this.person.look);
    this.shade.on(false);
    this.seat = o.seat;
    this.put(0, o.seat ? STAND : -STAND, o.seat ? Math.PI : 0);
    this.way = this.n % FOLLOW.length;
    // never two of the same across the bowl
    if (!o.seat) first = this.way;
    else if (this.way === first) this.way = (this.way + 1) % FOLLOW.length;
    this.k = { pull: 0, lean: 0, deep: 0, lock: 0, brace: 0 };
    this.was = { x: 0, z: 0, d: 9, v: 0 }; // where theirs was, how far from the other one, how fast
    this.rush = { t: 9, l: 0, f: 0 }; // a dash: seconds since, and which way, to their left and ahead
    this.wary = 0; // for so long they keep their guard up
    this.side = 1; // which leg carries, and until when
    this.shift = 1;
    this.state = 'set';
    this.st = 0;
    this.pulled = 0;
    // the launcher and its cord
    const left = this.person.hand === 'left';
    this.gun = this.a.B[left ? 'handR' : 'handL'];
    this.tug = this.a.B[left ? 'handL' : 'handR'];
    this.launcher = o.launcher;
    this.root.add(o.launcher);
    this.cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1, 5), o.cord);
    this.cord.castShadow = false;
    this.root.add(this.cord);
    this.out = 0;
  }
  go(s) {
    this.state = s;
    this.st = 0;
  }
  ready() {
    this.free = 0;
    this.to = this.off = 0;
    this.done();
    this.stool(true, true);
    this.locked = false;
    this.go('set');
    this.pulled = 0;
    this.k.pull = this.k.brace = this.wary = 0;
    this.rush.t = 9;
    this.flow.cold = true; // a new round, a new picture: there they stand
  }
  /** k: how far the cord is out, 0..1 */
  pull(k) {
    this.pulled = k;
  }
  rip() {
    if (this.state === 'set') this.go('rip');
  }
  hit(k) {
    if (k > 0.45 && this.re?.r.face !== 'ouch') this.react(YES, k);
  }
  hurt(k) {
    if (k > 0.35) this.react(OW, k * 1.2);
  }
  near() {
    if (!NEAR.includes(this.re?.r)) this.react(NEAR);
  }
  /** something is coming: they keep their guard up for so many seconds */
  brace(secs) {
    this.wary = max(this.wary, secs);
  }
  /** crown to crown: nobody breathes */
  lock(on) {
    this.locked = on;
  }
  /** t: where it begins. Whoever is still on the way to their picture goes on: it stands a moment after we look at them */
  joy(t) {
    if (this.state === 'won' && this.act && this.at < LANDS) return;
    this.go('won');
    this.play(CHEERS[wayOf(this.person)], t);
  }
  sorry(t) {
    this.go('lost');
    // not yet two: down on the bottom, and that is funny enough to clap for
    if (this.a.an.own) return this.done(), this.feel('bail', 3.2);
    this.play(lossOf(wayOf(this.person)), t);
  }
  /** what theirs is up to, by how it moves: does it shoot off, or is the other one coming for it? */
  watch(dt, me, them) {
    const w = this.was,
      q = this.rush,
      side = this.seat ? 1 : -1,
      x = (me.x - w.x) / dt,
      z = (me.z - w.z) / dt,
      v = hypot(x, z),
      d = hypot(me.x - them.x, me.z - them.z),
      near = (d - w.d) / dt;
    q.t += dt;
    if (!this.re && q.t > 0.5 && d > 0.42 && v > 2.8 && v > w.v + 1.5) (q.t = 0), (q.l = ((-side * x) / v) * this.a.an.fit.m), (q.f = (-side * z) / v);
    else if (near < -1.8 && d < 0.85 && q.t > 0.35) this.brace(0.2);
    w.v += (v - w.v) * (1 - exp(-(d < 0.42 ? 30 : 7) * dt)); // thrown by a hit is no dash
    (w.x = me.x), (w.z = me.z), (w.d = d);
  }
  update(dt, me, them) {
    this.t += dt;
    this.st += dt;
    if (this.act) return this.perform(dt);
    const { k, t, st, a, on } = this,
      o = this.want,
      s = this.state;
    k.lock += ((this.locked ? 1 : 0) - k.lock) * (1 - exp(-(this.locked ? 14 : 6) * dt));
    this.lay();
    this.clap = null;
    this.air = 0;
    this.watch(dt, me, them);
    let mood = 'eager',
      hz = 3.2,
      legs = 0,
      much = 0.85;
    if (s === 'set') {
      k.pull += (this.pulled - k.pull) * (1 - exp(-22 * dt));
      // a little towards the bowl first, and then all the way back
      if (k.pull < 0.18) mixPose(o, SET, COCK, ease(k.pull / 0.18));
      else mixPose(o, COCK, TIGHT, ease((k.pull - 0.18) / 0.7));
      // it trembles when it is all the way out
      const q = max(0, k.pull - 0.7) * 3.3,
        still = 1 - k.pull;
      if (k.pull > 0.5) mood = 'effort';
      o[C.R.elbow] += sin(t * 47) * 2 * q;
      o[C.chest.turn] += sin(t * 41) * 1.1 * q;
      o[C.hips.left] += sin(t * 37) * 0.5 * q + sin(t * 1.9) * 3.5 * still;
      o[C.chest.lean] -= sin(t * 1.9) * 5 * still;
      o[C.hips.up] += sin(t * 3.8) * 1.4 * still;
      this.grow(o);
      hz = 7;
    } else if (s === 'rip' && st < 0.6 && !this.re) {
      // out of the hips at once, on with it while the arm flies, and down again
      o.set(st < 0.09 ? RIPPED : st < 0.34 ? THROUGH[this.n % THROUGH.length] : AFTER);
      this.grow(o);
      hz = st < 0.09 ? 7.4 : st < 0.34 ? 5 : 3.4;
      legs = 3.4;
      if (st < 0.5) mood = 'joy';
      // it takes the small ones off their feet
      const u = clamp((st - 0.05) / 0.26);
      this.air = 4 * u * (1 - u) * 9 * this.small;
      k.pull = 0;
    } else {
      const F = FOLLOW[this.way],
        side = this.seat ? 1 : -1,
        // on their left is +: they lean the way it goes, more when it comes close
        l = clamp(me.x * -side * 1.1, -1, 1) * a.an.fit.m,
        d = clamp((me.z * -side + 0.3) / BOWL.r, -1, 1);
      k.lean += (l - k.lean) * (1 - exp(-8 * dt));
      k.deep += (d - k.deep) * (1 - exp(-5 * dt));
      // from one leg to the other, never on the beat
      if ((this.shift -= dt) < 0) (this.side = -this.side), (this.shift = 0.7 + 0.9 * (0.5 + 0.5 * sin(t * 7.7 + this.way)));
      const w = this.side,
        [hips, chest] = F.lean,
        beat = Math.abs(sin(t * F.beat)) * F.bounce * (a.an.style.bounce ?? 1);
      o.set(F.at);
      o[C.hips.left] += k.lean * hips + w * 4;
      o[C.hips.lean] -= k.lean * 4 + w * 4;
      o[C.chest.lean] += k.lean * chest + w * 5;
      o[C.chest.turn] += k.lean * 10;
      o[C.head.tilt] += k.lean * 11;
      o[w > 0 ? C.footR.heel : C.footL.heel] += 18;
      // far away they come up on their toes to see it, close by they shrink back
      o[C.hips.fwd] += k.deep * 8;
      o[C.hips.tilt] += k.deep * 6;
      o[C.chest.bend] -= k.deep * 4;
      o[C.hips.up] += k.deep * 4 + beat - Math.abs(k.lean) * 4;
      for (const g of [C.L, C.R]) o[g.shrug] += beat * 0.9;
      if (F.on) on.R = F.on.R;
      if (F.wheel) for (const [g, q] of [[C.L, -1], [C.R, 1]]) (o[g.fwd] += q * k.lean * F.wheel), (o[g.elbow] += q * k.lean * F.wheel * 0.3); // prettier-ignore
      if (s === 'won' || s === 'lost') {
        mixPose(o, o, UPRIGHT, 0.55);
        this.lay();
        mood = 'glad';
      } else {
        // it shoots off, and they with it
        const r = this.rush,
          go = 1 - ease((r.t - 0.24) / 0.3);
        if (go > 0.01) {
          o[C.hips.fwd] += DASH.fwd * r.f * go;
          o[C.hips.left] += DASH.left * r.l * go;
          o[C.hips.up] -= DASH.down * go;
          o[C.chest.bend] += DASH.bend * r.f * go;
          o[C.chest.lean] += DASH.lean * r.l * go;
          for (const g of [C.L, C.R]) (o[g.fwd] += DASH.arm * go), (o[g.elbow] += DASH.elbow * go), (o[g.shrug] += DASH.shrug * go);
          if (go > 0.5) (hz = 6), (mood = 'joy'), this.lay();
        }
        k.brace += (((this.wary -= dt) > 0 ? 1 : 0) - k.brace) * (1 - exp(-(this.wary > 0 ? 22 : 7) * dt));
        if (k.brace > 0.02) {
          mixPose(o, o, BRACE, ease(k.brace) * 0.9);
          if (k.brace > 0.3) (hz = 5), (mood = 'effort'), this.lay();
        }
        if (k.lock > 0.02) {
          // pushing it with the whole body, one shoulder after the other
          const q = sin(t * 6.3) * k.lock;
          mixPose(o, o, PUSH, ease(k.lock));
          o[C.chest.turn] += sin(t * 43) * 2 * k.lock + q * 9;
          o[C.hips.left] += sin(t * 37) * k.lock + q * 4;
          o[C.hips.up] -= Math.abs(q) * 5;
          this.lay();
          hz = 4.4;
        }
        hz = this.reacting(o, dt) || hz;
        if (this.re?.t > 0) (mood = this.re.r.face), (much = mood === 'ouch' ? 0.75 : 0.85);
      }
    }
    this.eyes(o, s === 'set' ? P.set(them.x * 0.5, 0.3, them.z * 0.4) : me, much);
    this.o.set(this.flow.to(o, dt, hz, legs || hz));
    this.rise(this.air);
    this.mood = mood;
    this.balance = (s === 'set' && k.pull > 0.02) || (s === 'rip' && st < 0.6) || k.lock > 0.02 || this.air > 0 ? 0 : -1;
    this.move(dt);
    this.props();
  }
  /** a small body has to do more for the same thing: the hips and the back of it go further than those of the others */
  grow(o) {
    const k = this.small * 0.22;
    if (k) for (const w of [C.hips.fwd, C.hips.tilt, C.hips.lean, C.chest.turn, C.chest.lean, C.chest.bend]) o[w] += (o[w] - SET[w]) * k;
  }
  props() {
    const s = this.state,
      on = s === 'set' || s === 'rip' || this.st < 0.2;
    this.launcher.visible = on || this.free <= 0;
    this.point(this.gun, M, 0.075);
    // it hangs under the hand, level, whatever the hand does
    this.launcher.position.copy(M);
    this.launcher.rotation.y = this.a.yaw;
    const L = s === 'set' ? 1 : s === 'rip' ? clamp(1 - (this.st - 0.1) / 0.2) : 0;
    this.cord.visible = L > 0.02;
    if (this.cord.visible) {
      this.point(this.tug, P, 0.07);
      P.sub(M);
      const l = P.length() || 1;
      this.cord.position.copy(M).addScaledVector(P, 0.5 * L);
      this.cord.scale.y = l * L;
      this.cord.quaternion.copy(Q.setFromUnitVectors(Y, P.divideScalar(l)));
    }
  }
  /** the middle of a fist, in the bowl's coordinates */
  point(bone, out, d) {
    const e = bone.matrixWorld.elements;
    out.set(e[12] - e[4] * d, e[13] - e[5] * d, e[14] - e[6] * d);
    return this.root.parent ? this.root.worldToLocal(out) : out;
  }
  /** where the tip of a Lil Ripper is while it still hangs in the launcher */
  hand(out) {
    return out.copy(this.launcher.position).setY(this.launcher.position.y - 0.235);
  }
}
/** they jump: up in so many seconds, that long in the air, and so long until the knees have taken it */
const JUMP = { push: 0.1, air: 0.38, land: 0.2 },
  CALM = [1.08, 0.72, 0.96, 0.84, 1.04]; // not everybody makes much of it
/** somebody on the other side of the bowl. They live through it as well: each at their own pace, for one of the two */
export class Watcher extends Somebody {
  constructor(o) {
    super({ ...o, flat: true }); // the edge is low: even the baby can look over it
    this.shade = new Shade(this.a.body, this.person.look);
    this.face.far = true;
    this.put(o.x, o.z, atan2(-o.x, -o.z));
    const n = this.n;
    this.low = o.crouch ? deal(this, SITS) : null;
    this.base = this.low ? null : deal(this, [IDLES[this.a.an.who]?.[0] || UPRIGHT, ...STANDERS], 0);
    // their own way to stand comes with hands that lie somewhere: on the hips, in a pocket
    this.rests = this.base && this.base === IDLES[this.a.an.who]?.[0] ? TOUCH[this.a.an.who]?.[0] : null;
    if (this.low) this.a.pos.y = 0;
    this.pace = 4 + (n % 5); // how fast they turn to it
    this.much = 0.8 + (n % 4) * 0.17; // and how much of themselves goes with it
    this.size = CALM[n % CALM.length];
    this.likes = o.likes ?? n % 2;
    this.acc = 0;
    this.odd = !!o.odd; // two of them in this picture, two in the next
    this.back = !!o.back; // in the second row: never one of those who run to the winner
    this.k = { lock: 0, grab: 0, hot: 0, lean: 0, deep: 0 };
    this.hop = -1; // seconds into a jump, or -1
    this.down = 0; // seconds until they are back on their knees after it
    this.soon = 0; // seconds until they jump
    this.more = 0;
    this.side = n % 2 ? 1 : -1;
    this.shift = 0.5 + (n % 7) * 0.3;
    this.mad = false;
    this.locked = false;
    this.tense = this.wildly = this.leaps = null; // how they hold their breath, go wild, jump
    this.next = null; // the one beside them
    this.see = new THREE.Vector3(0, 0.2, 0);
  }
  /** it goes round the bowl like a wave: first those it happens in front of. And some are slower than others */
  get late() {
    const p = this.a.pos;
    return clamp((hypot(this.see.x - p.x, this.see.z - p.z) - 0.8) * 0.17, 0, 0.24) + (this.n % 4) * 0.03;
  }
  get jumps() {
    return this.hop >= 0 || this.soon > 0;
  }
  gasp(k) {
    if (!this.jumps) this.react(GASP, k, this.late);
  }
  /** a heavy hit: back they go, or closer */
  flinch(k) {
    if (!this.jumps) this.react(FLINCH, k, this.late);
    this.k.hot = min(1, this.k.hot + k * 0.5);
  }
  happy(k) {
    if (!this.jumps && !this.re) this.react(CLAIM, k, this.late);
    this.k.hot = min(1, this.k.hot + 0.2);
  }
  /** hold on to whoever is next to you: one of the two does */
  grab(k) {
    if (this.next && !(this.next.k.grab > 0.12)) this.k.grab = max(this.k.grab, k);
  }
  /** off the floor and down again */
  leap(more = 0) {
    this.more = more; // and that often again
    this.soon = 0.001 + this.late;
    this.leaps = deal(this, LEAPS);
  }
  lock(on) {
    this.locked = on;
    if (on) this.tense = deal(this, HOLD);
  }
  /** the next big hit wins: up on their feet, or a hand on whoever is beside them, and from here on nobody is quiet */
  wild(on) {
    this.mad = on;
    this.wildly = on ? deal(this, WILD) : null;
    if (!on) return;
    this.k.hot = 1;
    this.re = null;
    if (this.much < 0.9) this.grab(1.2);
  }
  last() {
    this.k.hot = 1;
  }
  stand() {
    this.low = null;
    this.base ||= UPRIGHT;
  }
  joy(i, t) {
    this.stand();
    this.play(FRIENDS[(i * 2 + (this.n % 2)) % FRIENDS.length], t);
  }
  hug(side, t) {
    this.stand();
    this.play(hug(side * this.a.an.fit.m, side > 0), t);
  }
  ready() {
    this.done();
    this.stool(true, true);
    this.hop = -1;
    this.more = this.soon = 0;
    this.to = this.off = 0;
  }
  update(dt, a, b) {
    if (this.act) return this.perform(dt);
    this.acc += dt;
    // two of them in this picture, two in the next. Whoever is in the middle of something gets every one: half of them would stutter
    if ((this.odd = !this.odd) && !this.re && !this.jumps && !this.mad) return;
    dt = min(0.1, this.acc);
    this.acc = 0;
    this.t += dt;
    const { k, t, see, on } = this,
      o = this.want,
      p = this.a.pos,
      m = this.a.an.fit.m;
    // nobody jumps holding on to somebody
    if (this.soon > 0 && (this.soon -= dt) <= 0) (this.hop = 0), (this.re = null), (k.grab = 0);
    k.grab *= exp(-1.3 * dt);
    k.hot *= exp(-0.35 * dt);
    k.lock += ((this.locked ? 1 : 0) - k.lock) * (1 - exp(-(this.locked ? 10 : 5) * dt));
    this.clap = null;
    const sits = this.low && !this.mad;
    let hz = 3,
      legs = 0; // how quickly these go, if not like the rest
    o.set(sits ? this.low.at : this.mad ? STANDS : this.base);
    const lies = sits ? this.low.on : this.mad ? null : this.rests;
    on.L = lies?.L || null;
    on.R = lies?.R || null;
    if (this.mad) {
      // each to a beat of their own
      const w = this.wildly,
        b = t * w.n,
        up = b % 1 < 0.5,
        q = w.keys[up ? 0 : 1][1];
      for (const i of UPPER) o[i] = q[i];
      o[C.hips.up] += up ? 5 : -5;
      hz = 3.8;
      if (!this.jumps && b % (5 + (this.pace % 3)) < dt * w.n) this.leap();
    }
    // the eyes are on the one they are for, mostly
    const l = this.likes ? b : a,
      q = this.likes ? a : b;
    see.lerp(P.set(l.x * 0.65 + q.x * 0.35, 0.2, l.z * 0.65 + q.z * 0.35), 1 - exp(-this.pace * dt));
    // and all of them goes along with it: sideways, and closer when it is far away
    const sn = sin(this.a.yaw),
      cs = cos(this.a.yaw),
      side = clamp(((see.x - p.x) * cs - (see.z - p.z) * sn) * 1.1, -1, 1) * m,
      deep = clamp(hypot(see.x - p.x, see.z - p.z) - 1.1, 0, 1);
    k.lean += (side - k.lean) * (1 - exp(-this.pace * 0.9 * dt));
    k.deep += (deep - k.deep) * (1 - exp(-3 * dt));
    // from one side to the other now and then: nobody sits still for long
    if ((this.shift -= dt) < 0) (this.side = -this.side), (this.shift = 1.1 + (this.pace % 4) * 0.35);
    const w = this.much,
      beat = sin(t * (5.5 + this.pace * 0.4));
    o[C.hips.left] += (k.lean * 9 + this.side * 2.5) * w;
    o[C.hips.lean] -= (k.lean * 3 + this.side * 3) * w;
    o[C.chest.lean] += (k.lean * 20 + this.side * 6) * w;
    o[C.chest.turn] += (k.lean * 9 - this.side * 4) * w;
    o[C.head.tilt] += (k.lean * 10 + this.side * 4) * w;
    o[C.chest.bend] += (k.deep * 9 + k.hot * 6 - 4) * w;
    // the closer it gets, the less they can keep still
    o[C.hips.up] += beat * (0.5 + k.hot * 2);
    o[C.L.shrug] += beat * k.hot * 5;
    o[C.R.shrug] += beat * k.hot * 5;
    if (k.lock > 0.02 && this.tense) {
      const y = ease(k.lock),
        q = this.tense.keys[0][1];
      for (const i of UPPER) o[i] += (q[i] - o[i]) * y;
      o[C.chest.turn] += sin(t * 31) * 2 * k.lock;
      this.lay(k.lock > 0.5 && this.tense.on);
      hz = 4;
    }
    let much = 0.85;
    hz = this.reacting(o, dt) || hz;
    const re = this.re?.t > 0 ? this.re.r : null;
    if (re) {
      const y = 0.7 + 0.3 * this.re.k;
      o[C.hips.fwd] -= re.back * y;
      o[C.hips.tilt] -= re.back * 1.1 * y;
      if (re.face === 'ouch') much = 0.6;
    }
    if (k.grab > 0.12 && this.next && this.hop < 0) {
      // the arm on that side goes round them, and the head after it
      const n = this.next.a.pos,
        s = (n.x - p.x) * cs - (n.z - p.z) * sn > 0 ? 1 : -1,
        left = s * m > 0,
        A = left ? C.L : C.R;
      for (const w in GRAB) o[A[w]] = GRAB[w];
      on[left ? 'L' : 'R'] = this.clap = null;
      o[C.hips.left] += 7 * s * m;
      o[C.chest.lean] += 11 * s * m;
      o[C.head.tilt] += 12 * s * m;
      hz = max(hz, 4.5);
    }
    let up = 0;
    if (this.hop >= 0) {
      const { load, high, air, land } = this.leaps,
        // off the knees takes longer
        u = (this.hop += dt) - load - (sits ? 0.16 : 0),
        f = u / JUMP.air;
      o.set(u < -JUMP.push ? LOAD : u < 0 ? DRIVE : f < 0.8 ? air : land);
      if (f > 0 && f < 1) up = 4 * f * (1 - f) * high;
      hz = u < 0 ? 4.6 : 5;
      legs = sits ? 3 : hz;
      this.down = 1;
      this.lay();
      if (u > JUMP.air + JUMP.land) (this.hop = -1), this.more > 0 && this.leap(this.more - 1);
    }
    if (sits && this.hop < 0 && (this.down -= dt) > 0) {
      // the feet go back first, and then the knees go down: the other way round these would flip over
      legs = 2.6;
      if (this.down > 0.55) o[C.hips.up] = max(o[C.hips.up], -24);
    }
    this.eyes(o, see, much);
    this.o.set(this.flow.to(o, dt, hz, legs || hz));
    this.balance = sits || this.hop >= 0 ? 0 : -1;
    this.ease = this.low || this.mad || this.re || this.hop >= 0 ? 0 : -1;
    if (up) for (const i of [C.hips.up, C.footL.up, C.footR.up]) this.o[i] += up;
    this.mood = this.hop >= 0 || this.mad ? 'joy' : re ? re.face : k.lock > 0.3 || k.hot > 0.75 ? 'eager' : 'glad';
    this.move(dt);
  }
}
