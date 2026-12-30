// The camera that follows: the engine's own (camrig.js), with what the page needs round it. The view goes where the player's hand says.
//
//   const v = new View(app, { tall })     v.turn(dx, dy, how)   'mouse' counts, 'keys', 'touch'     v.spin(yaw, pitch)  radians
//   v.follow(dt, session view, phys)      v.rig.request(...)    somebody would like to show something, see camrig.js
//   v.snap()                              the next picture is a cut
import { THREE } from '../../render.js';
import { Rig, lookPast, veils, gone } from '../../camrig.js';
import { loose, finder, covers } from '../../loose.js';
import { veil, fade } from '../../veil.js';
import { airborne } from '../../sim/mover.js';
import { MOVE } from '../../sim/state.js';
import { k as stat } from '../../sim/stats.js';
import { T } from '../../tuning.js';
import { clamp, damp } from '../../util.js';
import { headroom, lend, small, stoop, under } from './indoor.js';
import '../../controls.js'; // T.look
const eyes = new WeakMap(); // place -> what the camera looks past in it, worked out once
export function past(phys) {
  let q = eyes.get(phys);
  if (!q) {
    const things = loose(phys); // first: posts are what is left
    eyes.set(phys, (q = { things, posts: lookPast(phys) }));
  }
  return q;
}
let veiled = null; // the place whose posts and plants are ready to fade. The engine keeps one at a time
export const rigFor = (phys, house) => {
  const [near, sight] = ['view', 'sight'].map((m) => (x, y, z) => phys.near(x, y, z, phys.now || 0, m, true));
  const rig = new Rig(near, house ? (x, y, z) => under(sight(x, y, z)) : sight);
  rig.rooted = true; // the picture belongs to the player: it hangs behind the body and nothing moves it round
  return rig;
};
export class View {
  constructor(app) {
    this.app = app;
    this.phys = app.phys;
    this.yaw = 0;
    this.pitch = -0.02;
    // a place says so itself, and the home is one anyway
    this.house = app.place.inside ?? app.place.name === 'home';
    this.near = 0; // how much of the numbers for a small room
    this.low = 0;
    this.far = 0; // metres it hangs back further: on a boat one wants to see the boat
    this.back = 0;
    this.rig = rigFor(app.phys, this.house);
    this.past = past(app.phys);
    this.n = 0;
    this.wall = { nx: 0, nz: 0 };
    this.body = [0, 0, 0];
    this.dt = 0;
    this.self = 0; // how much of you is gone
    this.mine = [];
    this._self = { x: 0, y: 0, z: 0, tall: 0 };
    this.step = () => {
      const C = T.camera,
        { dist, high } = C;
      C.dist += this.back;
      C.high += this.back * 0.22;
      try {
        return this.rig.update(this.dt, this.s);
      } finally {
        C.dist = dist;
        C.high = high;
      }
    };
    this.s = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, aim: false, power: 0, speed: 0, run: 0, sprint: 0, air: false, top: null, hand: 1, low: 0, tall: 1.74, arm: 1, wall: null, up: null, ball: null }; // prettier-ignore
  }
  turn(dx, dy) {
    const L = T.look;
    this.spin(-dx * L.mouse, -dy * L.mouse * (L.invert ? -1 : 1));
  }
  spin(yaw, pitch) {
    this.yaw += yaw;
    this.pitch = clamp(this.pitch + pitch, -1.1, 1.15);
    this.rig.touched(Math.hypot(yaw, pitch));
  }
  snap() {
    this.self ||= 0; // never stays no number
    this.cut = true;
    this.rig.snap();
  }
  /** worn: more things that are part of you */
  follow(dt, a, p) {
    const { s, rig } = this,
      c = this.app.cam,
      ground = p.mode === MOVE.GROUND || p.mode === MOVE.SLIDE || p.mode === MOVE.LAND || p.mode === MOVE.ROLL;
    s.x = a.pos.x;
    s.y = a.pos.y;
    s.z = a.pos.z;
    s.vx = p.vx + p.mvx;
    s.vz = p.vz + p.mvz;
    s.speed = Math.hypot(p.vx, p.vz);
    s.vy = ground ? p.slope * s.speed : p.vy;
    s.yaw = this.yaw;
    s.pitch = this.pitch;
    s.run = T.move.run * stat(p.sSpeed, 'speed');
    s.sprint = T.move.sprint * stat(p.sSpeed, 'speed');
    // hanging and pulling yourself up you really go somewhere: the picture comes along
    s.air = airborne(p) && p.mode !== MOVE.HANG && p.mode !== MOVE.MANTLE;
    s.low = p.low;
    if (this.house) {
      const up = headroom(this.phys, p, this.yaw),
        cut = this.cut || !this.near;
      this.near = cut ? small(up) : damp(this.near, small(up), 3, dt);
      const low = stoop(up, p.tall, this.near);
      this.low = cut ? low : damp(this.low, low, 9, dt);
      s.low = Math.max(p.low, this.low);
    }
    this.cut = false;
    s.tall = p.tall;
    this.wall.nx = p.wx;
    this.wall.nz = p.wz;
    s.wall = p.mode === MOVE.WALLRUN ? this.wall : null;
    this.dt = dt;
    this.back = damp(this.back, this.far, 2.5, dt);
    const o = lend(this.near, this.step),
      cp = Math.cos(o.pitch);
    c.near = this.lens(o);
    c.up.set(0, 1, 0);
    c.position.set(o.x, o.y, o.z);
    c.lookAt(o.x + Math.sin(o.yaw) * cp, o.y + Math.sin(o.pitch), o.z + Math.cos(o.yaw) * cp);
    if (o.roll) c.rotateZ(o.roll);
    this.app.R.setLens(clamp(o.fov, 30, 100), o.fish);
    this.clear(o, a, dt);
    // no room behind you and none above, so that the camera is inside you: only then you go too, with what you wear on the belt. The rig
    // does what it can to keep that from happening (camrig.js, above)
    const me = this._self;
    me.x = a.pos.x;
    me.y = a.pos.y;
    me.z = a.pos.z;
    me.tall = a.tall;
    const to = gone(me, c.position, null, 'in');
    this.self = damp(this.self, to, to > this.self ? 26 : 16, dt);
    if (this.self < 0.004) this.self = 0;
    const mine = this.mine;
    mine.length = 0;
    mine.push(a.root);
    for (let i = 3; i < arguments.length; i++) mine.push(arguments[i]);
    for (let i = 0; i < mine.length; i++) fade(mine[i], this.self);
    return o;
  }
  /** how near the picture begins. The nearer, the coarser the depth far away, and hills and houses that stand close behind each other start to
   * flicker. So only as near as something really is to the lens: up at once when the camera has room, down at once when it comes to a wall */
  lens(o) {
    const d = this.phys.near(o.x, o.y, o.z, this.phys.now || 0, 'view', true)?.d ?? 9,
      n = this.app.cam.near;
    return d > (n > 0.2 ? 0.62 : 0.8) ? 0.25 : d > (n > 0.09 ? 0.25 : 0.34) ? 0.1 : 0.05;
  }
  /** posts, plants and cloth between the camera and you turn see-through */
  clear(o, a, dt) {
    const q = this.past;
    // only what has been drawn before can fade, so not in the first pictures
    if (++this.n < 4) return;
    const some = q.things.length + q.posts.length;
    if (veiled !== this.phys) {
      veiled = this.phys;
      veil(this.app.R.r, some ? this.app.place.group : new THREE.Group(), q.posts, q.things, some ? finder(this.phys, q.things) : undefined); // prettier-ignore
    }
    if (!some) return;
    const b = this.body;
    b[0] = a.pos.x;
    b[1] = this.rig.py.x + 0.6 * a.tall;
    b[2] = a.pos.z;
    const l = covers(q.things, o, b, dt, q.posts); // first: it tells the posts about each other
    for (const k of veils(q.posts, o, b, dt)) l.push(k);
    veil.show(l);
  }
  /** nobody but you is ever inside the lens, or between it and you. people: [{ root, s }], the ones folk has, and friends online */
  others(people, dt, me) {
    const c = this.app.cam.position,
      // when somebody shows something, only what touches the lens goes
      tight = this.rig.asks.length > 0;
    for (const p of people) {
      const far = Math.hypot(p.s.x - c.x, p.s.z - c.z),
        was = p.gone || 0;
      if (far > 7 && !was) continue;
      const to = gone(p.s, c, me, tight);
      p.gone = Math.max(gone(p.s, c, null, tight), damp(was, to, to > was ? 26 : 9, dt));
      if (!(p.gone >= 0.004)) p.gone = 0;
      // what goes is listed when it begins. Something new in their hand: begin again
      const has = p.held?.now || null;
      if (was && has !== p.goneWith) fade(p.root, 0);
      p.goneWith = has;
      if (p.gone || was) fade(p.root, p.gone, far);
    }
  }
  /** everybody there again. Before they go */
  shown(people) {
    for (const p of people) if (p.gone) (p.gone = 0), fade(p.root, 0);
  }
  /** everything as solid as it was */
  dispose() {
    for (const r of this.mine) fade(r, 0);
    if (veiled === this.phys) veil.show([]);
  }
}
