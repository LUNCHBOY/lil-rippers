// Lets a body that somebody else draws, the player's or a friend's, do one of the things of doings.js: row, stand on a board, throw a boule.
// From start() until stop() it moves that body, and nobody else does. All names and numbers: docs/notes/anim.md, "Doings".
//
//   const d = new Doing(R, { actor, root })     actor: an anim/actor.js. root: where the things in the hands are put (in the world, unturned)
//   d.start('row', { seat, back, with })        also while it is at something else: one flows into the other. seat, back may be left out
//   d.with                                      the numbers that steer it. Write to it at any time
//   d.update(dt, { x, y, z, yaw, pitch, roll }) every picture. x y z: the boards under the feet. They may move, turn and tip (radians: the nose
//                                               up, the left side up; may be left out): feet, seat and hands go along
//   d.let()                                     let go of what is thrown. d.on = (what, v) => {}   'go' 'in' 'out', v = { x, y, z } in the world
//   d.at('tip' | 'R' | 'L', out)                a point in the world: the end of the thing, a palm
//   d.stop()   d.dispose()
import { THREE } from '../../render.js';
import { EMOTES } from '../../anim/poses.js';
import { C, STAND } from '../../anim/pose.js';
import { PF, BF } from '../../sim/state.js';
import { ACTS, HOLDS, EYES, WORK, PACE } from './acts.js';
import { DOINGS, DOING_PACE, DOING_EYES, DOING_WORK, SEATS } from './doings.js';
import { Held } from './props.js';
const { sin, cos, tan, hypot, PI } = Math;
let made = 0;
export class Doing {
  constructor(R, { actor, root }) {
    this.R = R;
    this.actor = actor;
    this.root = root;
    this.tall = actor.tall || 1.68 * actor.an.fit.size;
    this.n = made % 10;
    this.held = new Held(R, this);
    this.s = { x: 0, y: 0, z: 0, yaw: 0 };
    this.was = { x: 0, y: 0, z: 0, yaw: 0 };
    this.with = {};
    this.what = null;
    this.on = null;
    this.lets = 0;
    this.t = 0;
    this.seat = 0;
    this.back = 0.42;
    this.view = { p: { ...PF }, b: { ...BF }, x: 0, y: 0, z: 0, bx: 0, by: 0, bz: 0 };
    this.view.p.tall = this.tall;
    this.bent = this.tall < 1.5 ? -4 : 7;
    this.palm = new THREE.Vector3();
    // the boards: flat, or tipped over
    this.px = this.pz = 0;
    this.ground = (x, y, z) => this.s.y + (x - this.s.x) * this.px + (z - this.s.z) * this.pz;
    this.face = 'neutral';
    this.name = 'doing' + ++made;
    this.does = EMOTES[this.name] = {
      clip: { end: 1e9, sample: (o, t, ask) => this.sample(o, ask) },
      face: 'neutral',
      hz: 3.4,
    };
  }
  start(what, o = {}) {
    if (!DOINGS[what] && !ACTS[what]) what = 'idle';
    const sits = SEATS[what];
    if (!this.what) {
      this.first = true;
      this.old = this.actor.view;
      this.own = this.actor.ctx.ground;
      this.actor.ctx.ground = this.ground;
    }
    this.what = what;
    this.seat = o.seat ?? sits?.[0] ?? 0;
    this.back = o.back ?? sits?.[1] ?? 0.42;
    this.with = o.with || {};
    this.craft = null;
    this.t = 0;
    return this;
  }
  let() {
    this.lets++;
  }
  sample(o, ask) {
    const f = DOINGS[this.what] || ACTS[this.what];
    ask.key = this.what || '';
    this.face = f ? f(o, this.t, this, ask) : 'neutral';
    if (!f) o.set(STAND);
    this.does.hz = DOING_PACE[this.what] || PACE[this.what] || 3.4;
    if (this.seat > 0) ask.sit(this.seat, this.back);
    ask.look = DOING_EYES[this.what] ?? EYES[this.what] ?? 0.4;
    if (o[C.head.down] > this.bent) o[C.head.down] = this.bent + (o[C.head.down] - this.bent) * 0.3;
  }
  update(dt, at) {
    const { actor: a, s, was, view: v } = this,
      an = a?.an;
    if (!this.what || !an || !(dt > 0) || !at) return;
    const across = this.what === 'surf' ? (-PI / 2) * an.fit.m : 0,
      yaw = at.yaw || 0,
      up = tan(at.pitch || 0),
      left = tan(at.roll || 0),
      tips = !!(up || left || this.px || this.pz);
    if (this.first) {
      // from wherever the walk had them. They turn round by themselves
      const p = an.place((this.here ||= {}));
      Object.assign(was, { x: p.x, y: p.y, z: p.z, yaw: 0 });
    } else Object.assign(was, s);
    s.x = at.x;
    s.y = at.y;
    s.z = at.z;
    s.yaw = yaw + across;
    this.px = up * sin(yaw) + left * cos(yaw);
    this.pz = up * cos(yaw) - left * sin(yaw);
    if (hypot(s.x - was.x, s.y - was.y, s.z - was.z) > 4) {
      a.face = s.yaw;
      an.reset();
    } else if (this.first) an.carried(was, { x: s.x, y: s.y, z: s.z, yaw: 0 });
    else an.carried(was, s, tips);
    this.first = false;
    this.t += dt;
    const { p } = v;
    p.x = v.x = s.x;
    p.y = p.gy = v.y = s.y;
    p.z = v.z = s.z;
    p.yaw = p.look = s.yaw;
    p.mode = p.low = p.vx = p.vy = p.vz = 0;
    p.modeT += dt;
    a.pos.set(s.x, s.y, s.z);
    a.vel.set(0, 0, 0);
    a.yaw = s.yaw;
    a.gy = s.y;
    a.view = v;
    a.alpha = 1;
    a.crouch = 0;
    if (an.act?.name !== this.name) (an.act = null), an.emote(this.name, 1e9);
    a.mood = this.face;
    a.body.face.down = a.look ? 0 : (DOING_WORK[this.what] ?? WORK[this.what] ?? 0);
    a.update(dt, s.y);
    const c = this.craft,
      thing = this.with.thing,
      sits = this.seat > 0 && an.bal.u < 0.85;
    this.held.take(sits || thing ? null : HOLDS[this.what] || null);
    this.held.update(dt, this.t);
    if (thing && c?.k) {
      if (!thing.parent) this.root.add(thing);
      this.at('R', thing.position);
      const r = an.rig.arms[an.fit.m < 0 ? 0 : 1].palm;
      this.palm.fromArray(r).transformDirection(a.B[an.fit.m < 0 ? 'handL' : 'handR'].matrixWorld);
      thing.position.addScaledVector(this.palm, thing.userData.thick || 0.035);
    }
    if (c?.fire) {
      c.fire = false;
      const o = this.at('R', new THREE.Vector3());
      this.on?.('go', { x: o.x, y: o.y, z: o.z });
    }
  }
  /** R is the hand they do things with: for the left-handed it is the left one */
  at(what, out = new THREE.Vector3()) {
    const c = this.craft;
    if (what === 'tip' && c?.tip) return out.set(c.tip.x, c.tip.y, c.tip.z);
    const other = this.actor.an.fit.m < 0;
    this.held.palm((what === 'L') !== other ? 'L' : 'R', out);
    return out;
  }
  stop() {
    if (!this.what) return;
    const { actor: a, held: h } = this;
    if (a.ctx.ground === this.ground) a.ctx.ground = this.own;
    if (a.view === this.view) a.view = this.old;
    if (a.an.act?.name === this.name) a.an.act = null;
    a.body.face.down = 0;
    a.mood = null;
    this.what = null;
    this.with = {};
    h.take(null);
    h.swap();
  }
  dispose() {
    this.stop();
    this.held.dispose();
    delete EMOTES[this.name];
  }
}
