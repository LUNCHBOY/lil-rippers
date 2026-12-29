// Draws a person who walks about, from a few plain numbers. It knows nothing about who steers them: a neighbour's habits, a friend's
// computer, or a test. It never moves anybody and never changes the numbers.
//
//   const w = new Walker(person, app.phys)      person: a cast id ('p07'), or an entry like those in cast/: { id, look, moves, hand }
//   app.scene.add(w.root)
//   w.update(dt, s, app.cam)                    every frame. s: the state below. app.cam: far away and out of sight they cost less
//   w.watch({ x, y, z } | null)                 the head turns there       w.mood = 'happy' | null      neutral happy grin focus wow sad smug wince sleepy
//   w.emote('wave', 1.6)                        pump big bail clap wave point shrug comeon bow groove, or one of your own in anim/poses.js EMOTES
//   w.crouch = 0.2                              metres they stand lower. w.cut(): they were put somewhere else, nothing may slide there
//   w.actor                                     the engine's body (anim/actor.js), for whoever puts something in a hand: w.actor.B.handR
//   w.dispose()
//
// The state, the same as roam.me. Small and plain, so that it can be sent:
//   { x, y, z, yaw,  vx, vz,  move, person, way }
//     x y z    the feet, in metres      yaw    the way the body faces: 0 is +z, sin(yaw) cos(yaw) is ahead
//     vx vz    metres a second. Feet and stride go by it, so it must be the speed at which x and z really change
//     move     MOVE in sim/state.js: 0 on the ground, 1 in the air, 2 slide, 3 wall run, 4 vault, 5 pull up, 6 hang, 7 hard landing, 8 roll.
//              Left out: on the ground
//     person   cast id. When it changes they are somebody else from then on. Left out: who they were made as
//     way      only for moves that need a place: see WAY. Without it they are drawn as a jump
//     pose     { pose: 'row', seat, with } while the body does something of its own (folk/doing.js): on a ride, in a game. null or left out: no
import { THREE } from '../../render.js';
import { Actor } from '../../anim/actor.js';
import { WAYS } from '../../anim/poses.js';
import { MOVE, PF, BF } from '../../sim/state.js';
import { HANG } from '../../sim/holds.js';
import { personOf } from '../../cast/index.js';
import { heightOf } from '../../net/cast.js';
import { damp } from '../../util.js';
import { restful } from './rest.js';
import { befriend, kindly } from '../folk/faces.js';
/** what `way` holds for each move, as names of fields in sim/state.js */
export const WAY = {
  [MOVE.WALLRUN]: ['wx', 'wz'],
  [MOVE.VAULT]: ['ax', 'ay', 'az', 'bx', 'by', 'bz', 'cx', 'cy', 'cz', 'dur'],
  [MOVE.MANTLE]: ['ax', 'ay', 'az', 'bx', 'by', 'bz', 'cx', 'cy', 'cz', 'dur'],
  [MOVE.HANG]: ['wx', 'wz', 'ex', 'ey', 'ez'],
};
/** rig's Doing, once it is loaded. Without it they stand */
let Doing = null;
if (typeof document !== 'undefined')
  import('../folk/doing.js').then((m) => (Doing = m.Doing)).catch(() => {}); // prettier-ignore
export const doingOf = (R, actor, root) => (Doing ? new Doing(R, { actor, root }) : null);
/** further than this they move every second picture, and further than that every third */
const FAR = 9,
  AWAY = 18,
  SIGHT = 45; // and from here on only their place changes
export const entryOf = (who) => (typeof who === 'string' || !who ? personOf(who) : who);
/** what is worn on the back, and leaves no place there for a hand */
const ON_BACK = new Set(['backpack']);
/** a body for somebody of the cast or somebody of our own, with nothing in their hands */
export function bodyFor(who, phys) {
  const p = entryOf(who),
    a = new Actor({ look: p.look ? kindly(p.look) : p.id, id: p.id, moves: WAYS[p.id] || p.moves, hand: p.hand });
  befriend(a.body); // nobody here ever looks mean
  // the smallest has ways of its own to stand, and they are right
  if (!a.an.own) restful(a.an, !!a.body.look.extra?.some((e) => ON_BACK.has(e.id)));
  a.phys = phys;
  a.hold = 0;
  a.tall = heightOf(p);
  return a;
}
/** the simulation hangs everybody 1.56 m under an edge. Drawn, it is as far as their own arms reach */
export const liftOf = (tall) => HANG - 0.9 * tall;
let turn = 0;
export class Walker {
  constructor(who, phys) {
    this.phys = phys;
    this.p = { ...PF };
    this.view = { p: this.p, b: { ...BF }, x: 0, y: 0, z: 0, bx: 0, by: 0, bz: 0 };
    this.off = new THREE.Vector3(); // from the feet to where the body is drawn
    this.beat = turn++ % 6; // so that not everybody is drawn anew in the same picture
    this.late = 0;
    this.lift = 0;
    this.crouch = 0;
    this.mood = null;
    this.fresh = true;
    this.root = new THREE.Group();
    this.become(who);
  }
  become(who) {
    this.act(null);
    this.does?.dispose?.();
    this.does = null;
    this.actor?.body.dispose();
    this.who = who;
    const a = (this.actor = bodyFor(who, this.phys));
    this.tall = a.tall;
    this.p.tall = a.tall;
    a.look = this.at || null;
    a.view = this.view;
    this.root.add(a.root);
    this.fresh = true;
  }
  watch(v) {
    this.at = v;
    this.actor.look = v;
  }
  emote(name, secs = 1.5) {
    this.actor.emote(name, secs);
  }
  /** what the body does by itself: { pose, seat, with } or null */
  act(o) {
    if (!o) {
      this.doing?.stop();
      this.doing = this.what = null;
      return;
    }
    this.doing = this.does ||= doingOf(globalThis.window?.rip?.R, this.actor, this.root);
    if (!this.doing) return;
    if (this.what !== o.pose) this.doing.start((this.what = o.pose), { seat: o.seat, with: { ...o.with } });
    else Object.assign(this.doing.with, o.with);
  }
  cut() {
    this.fresh = true;
  }
  /** how many pictures may pass between two poses, seen from there */
  rest(s, cam) {
    if (!cam) return 1;
    const e = cam.matrixWorld.elements,
      dx = s.x - e[12],
      dy = s.y + this.tall / 2 - e[13],
      dz = s.z - e[14],
      d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    // behind the camera (it looks along its -z), with room for a shadow that falls into the picture
    if (dx * e[8] + dy * e[9] + dz * e[10] > 2) return 6;
    return d > SIGHT ? 6 : d > AWAY ? 3 : d > FAR ? 2 : 1;
  }
  update(dt, s, cam) {
    if (!(dt > 0)) return;
    if (s.person && s.person !== this.who && s.person !== this.who?.id) this.become(s.person);
    const { p, view: v, actor: a } = this;
    this.late += dt;
    this.beat++;
    if (!this.fresh && this.beat % this.rest(s, cam)) {
      a.root.position.set(s.x + this.off.x, s.y + this.off.y, s.z + this.off.z);
      return;
    }
    const t = Math.min(0.1, this.late),
      names = WAY[s.move];
    this.late = 0;
    let mode = s.move || MOVE.GROUND;
    if (names && (!s.way || s.way.length < names.length)) mode = MOVE.AIR;
    else if (names) for (let i = 0; i < names.length; i++) p[names[i]] = s.way[i];
    p.hold = mode === MOVE.HANG ? 1 : 0;
    p.modeT = mode === p.mode && !this.fresh ? p.modeT + t : 0;
    p.mode = mode;
    p.vy = this.fresh ? 0 : (s.y - p.y) / t;
    p.x = s.x;
    p.y = s.y;
    p.z = s.z;
    p.vx = s.vx || 0;
    p.vz = s.vz || 0;
    p.yaw = p.look = s.yaw;
    const down = mode === MOVE.SLIDE ? 1 : 0;
    p.low = this.fresh ? down : damp(p.low, down, 14, t);
    // on their feet the ground is where they are; only in the air somebody has to look
    p.gy = mode === MOVE.GROUND || !this.phys ? s.y : this.phys.ground(s.x, s.y + 0.6, s.z, this.phys.now || 0, 'crew');
    this.lift = damp(this.lift, mode === MOVE.HANG ? liftOf(this.tall) : 0, 16, t);
    v.x = s.x;
    v.y = s.y + this.lift;
    v.z = s.z;
    a.pos.set(v.x, v.y, v.z);
    if (s.pose || this.doing) this.act(s.pose);
    if (s.pose) a.vel.set(0, 0, 0);
    else a.vel.set(p.vx, 0, p.vz);
    a.yaw = s.yaw;
    a.gy = p.gy;
    a.crouch = this.crouch;
    a.mood = this.mood;
    if (this.fresh) {
      a.face = s.yaw;
      a.an.reset();
      this.fresh = false;
    }
    if (this.doing) this.doing.update(t, s);
    else a.update(t, p.gy);
    this.off.set(a.root.position.x - s.x, a.root.position.y - s.y, a.root.position.z - s.z);
  }
  dispose() {
    this.act(null);
    this.does?.dispose?.();
    this.actor.body.dispose();
    this.root.removeFromParent();
  }
}
