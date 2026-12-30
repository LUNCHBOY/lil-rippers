// The player's own body in a place: the engine's simulation of one person, and the body that is drawn. No ball, no throwing, no calling:
// nobody is given a ball, and only the three buttons of moving get through. Every number of the movement is the engine's (T.move, T.parkour).
//
//   const b = new Body(app, person)            person: an entry of cast/
//   b.put(x, y, z, yaw)                        be there at once
//   b.step(dt, { b, mx, mz, yaw, pitch })      b: BTN.JUMP | SLIDE | SPRINT | FACE. mx right, mz ahead, -1..1, seen along yaw
//   b.solid = [{ x, z, r }]                  people who stand about: you slip past them, softly
//   b.me      { x, y, z, yaw, vx, vz, move, person, way, ride, seat, pose }: always the same object. What Walker draws. ride: the id of what you
//             ride on, or ''. pose: { pose, seat, with } while your body does something of its own (folk/doing.js), or null
//   b.act('row', { seat, with })             it does that from now on, b.act(null) no more. Gives back the Doing, or null when there is none
//   b.carry(dt, { x, y, z, yaw, vx, vz })    instead of step: something carries you
//   b.p       all of the truth (sim/state.js)     b.a  the drawn body     b.on(f)  f(event): jump land roll slide vault mantle ...
import { LocalSession } from '../../session.js';
import { pack } from '../../sim/input.js';
import { holding } from '../../sim/mover.js';
import { damp } from '../../util.js';
import { apart } from './near.js';
import { forget, MAY, simOf } from './sim.js';
import { bodyFor, doingOf, liftOf, WAY } from './walker.js';
import { Shade } from '../folk/shade.js';
export class Body {
  constructor(app, person) {
    this.phys = app.phys;
    this.sim = simOf(app.place, app.phys, { person: person.id });
    this.session = new LocalSession(this.sim, 0);
    this.a = bodyFor(person, app.phys);
    this.shade = new Shade(1);
    this._quietMeshes = new WeakSet();
    app.scene.add(this.a.root);
    app.scene.add(this.shade.mesh);
    this.muteShadow();
    this.lift = 0;
    this.say = [null];
    this.input = { b: 0, mx: 0, mz: 0, yaw: 0, pitch: 0 };
    this.solid = null;
    this.me = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, move: 0, person: person.id, way: null, ride: '', seat: 0, pose: null }; // prettier-ignore
    this.scene = app.scene;
    this.R = app.R;
    this.doing = null;
    this.at = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0 };
    this.ways = Object.fromEntries(Object.entries(WAY).map(([k, l]) => [k, new Array(l.length).fill(0)]));
    this.leaps = 0;
    this.show(0.016);
  }
  get p() {
    return this.sim.players[0];
  }
  on(f) {
    return this.session.on(f);
  }
  put(x, y, z, yaw = 0) {
    Object.assign(this.p, { x, y, z, gy: y, vx: 0, vy: 0, vz: 0, mode: 0, modeT: 0, low: 0, yaw, look: yaw });
    this.session.cut(0);
    this.a.face = yaw;
    this.a.an.reset();
    this.show(1e-4);
  }
  act(name, o = {}) {
    if (!name) {
      this.doing?.stop();
      this.doing = this.me.pose = null;
      return null;
    }
    this.doing = this.does ||= doingOf(this.R, this.a, this.scene);
    this.me.pose = { pose: name, seat: o.seat, with: o.with || {} };
    if (this.doing) this.doing.start(name, o);
    return this.doing;
  }
  carry(dt, s) {
    const { p } = this;
    p.x = s.x;
    p.y = p.gy = s.y;
    p.z = s.z;
    p.vx = s.vx || 0;
    p.vz = s.vz || 0;
    p.vy = p.mvx = p.mvz = p.slope = p.low = p.mode = 0;
    p.yaw = p.look = s.yaw;
    this.session.cut(0);
    this.at.pitch = s.pitch || 0;
    this.at.roll = s.roll || 0;
    this.carried = true;
    this.show(dt);
    this.carried = false;
    this.at.pitch = this.at.roll = 0;
  }
  step(dt, i) {
    i.b &= MAY;
    this.say[0] = pack(i);
    if (this.solid) apart(this.p, this.solid, dt);
    const n = this.session.advance(dt, this.say);
    this.phys.now = this.sim.t;
    this.show(dt);
    return n;
  }
  muteShadow() {
    this.a.root.traverse((m) => {
      if (m.isSkinnedMesh && !this._quietMeshes.has(m)) {
        m.castShadow = false;
        this._quietMeshes.add(m);
      }
    });
  }
  /** where to draw it: between the last two ticks */
  show(dt) {
    const v = this.session.view(0),
      { p } = v,
      { a, me } = this,
      hang = holding(p),
      goal = hang ? liftOf(p.tall) : 0;
    this.lift = Math.abs(goal - this.lift) < 0.002 ? goal : damp(this.lift, goal, 16, Math.min(dt, 0.1));
    a.pos.set(v.x, v.y + this.lift, v.z);
    // carried, their feet do not run
    if (this.carried) a.vel.set(0, 0, 0);
    else a.vel.set(p.vx, 0, p.vz);
    a.yaw = v.yaw;
    a.gy = p.gy;
    a.view = v;
    a.alpha = this.session.alpha;
    if (this.leaps !== v.leaps) a.an.reset();
    this.leaps = v.leaps;
    if (this.doing) {
      const q = this.at;
      q.x = v.x;
      q.y = v.y;
      q.z = v.z;
      q.yaw = v.yaw;
      this.doing.update(dt, q);
    } else a.update(dt, p.gy);
    this.muteShadow();
    this.shade.begin();
    this.shade.add(v.x, v.y + this.lift, v.z, v.yaw, a.tall || 1.7, a.tall || 1.7);
    this.shade.end();
    me.x = v.x;
    me.y = v.y;
    me.z = v.z;
    me.yaw = v.yaw;
    me.vx = p.vx + p.mvx;
    me.vz = p.vz + p.mvz;
    me.move = p.mode;
    const names = WAY[p.mode],
      way = (me.way = names ? this.ways[p.mode] : null);
    if (way) for (let i = 0; i < names.length; i++) way[i] = p[names[i]];
  }
  dispose() {
    this.act(null);
    this.does?.dispose?.();
    this.shade.mesh.removeFromParent();
    this.shade.dispose();
    forget(this.sim);
    this.a.body.dispose();
  }
}
