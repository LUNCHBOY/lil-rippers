// The player's own body in a place: the engine's simulation of one person, and the body that is drawn. No ball, no throwing, no calling:
// nobody is given a ball, and only the three buttons of moving get through. Every number of the movement is the engine's (T.move, T.parkour).
//
//   const b = new Body(app, person)            person: an entry of cast/
//   b.put(x, y, z, yaw)                        be there at once
//   b.step(dt, { b, mx, mz, yaw, pitch })      b: BTN.JUMP | SLIDE | SPRINT | FACE. mx right, mz ahead, -1..1, seen along yaw
//   b.solid = [{ x, z, r }]                  people who stand about: you slip past them, softly
//   b.me      { x, y, z, yaw, vx, vz, move, person, way }: always the same object. What Walker draws
//   b.p       all of the truth (sim/state.js)     b.a  the drawn body     b.on(f)  f(event): jump land roll slide vault mantle ...
import { LocalSession } from '../../session.js';
import { pack } from '../../sim/input.js';
import { holding } from '../../sim/mover.js';
import { damp } from '../../util.js';
import { apart } from './near.js';
import { forget, MAY, simOf } from './sim.js';
import { bodyFor, liftOf, WAY } from './walker.js';
export class Body {
  constructor(app, person) {
    this.phys = app.phys;
    this.sim = simOf(app.place, app.phys, { person: person.id });
    this.session = new LocalSession(this.sim, 0);
    this.a = bodyFor(person, app.phys);
    app.scene.add(this.a.root);
    this.lift = 0;
    this.say = [null];
    this.input = { b: 0, mx: 0, mz: 0, yaw: 0, pitch: 0 };
    this.solid = null;
    this.me = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, move: 0, person: person.id, way: null };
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
  step(dt, i) {
    i.b &= MAY;
    this.say[0] = pack(i);
    if (this.solid) apart(this.p, this.solid, dt);
    const n = this.session.advance(dt, this.say);
    this.phys.now = this.sim.t;
    this.show(dt);
    return n;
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
    a.vel.set(p.vx, 0, p.vz);
    a.yaw = v.yaw;
    a.gy = p.gy;
    a.view = v;
    a.alpha = this.session.alpha;
    if (this.leaps !== v.leaps) a.an.reset();
    this.leaps = v.leaps;
    a.update(dt, p.gy);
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
    forget(this.sim);
    this.a.body.dispose();
  }
}
