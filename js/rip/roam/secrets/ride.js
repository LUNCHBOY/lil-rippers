// Something one gets on: a boat, a board, a basket, a sledge. You sit in it, it goes, the camera comes along.
//
//   const r = L.ride(id, { at: [x, y, z], yaw, words: 'Row', draw(out) | node(), pose: 'row', seat, with, seats: [[x, y, z], ..],
//                          step(s, hands, dt), off(s) -> [x, y, z, yaw] | null, solid, docks, far, r })
//     s         { x, y, z, yaw, vx, vz, pitch, roll, with, .. }: where it is. step moves it; what else you need you may keep in there.
//               pitch (nose up) and roll (left side up), radians, are drawn, s.with goes to the pose. step may give back false: then you get off
//     hands     { mx, mz, dx.., held, hit, let, jump, slide, sprint, look }   mx right, mz ahead -1..1 from keys, stick or thumb (also x, y). hands.js
//               look: the way the camera looks
//     pose      boat row paddle surf sledge slide basket (docs/notes/anim.md, Doings). Also 'sit' = boat, 'stand' = surf. seat, with: its numbers
//     seats     where the feet are, in its own axes: x to its left, z ahead. The first one steers
//     off       where one gets off right now, on firm ground. null: not here, then nothing is offered. Left out: any free ground beside it
//     solid     how thick it is for whoever walks by: a radius, or [[x, z, r], ..] in its own axes
//     docks     [[x, y, z, yaw], ..] where it may wait. Left behind, it is soon back at the one nearest to you. Left out: only `at`
//     localDock if true, use the dock nearest the boat so waiting vessels stay on their own shore
//     far       metres the camera hangs back further
//   r.on   you are in it     r.seat   on which seat     r.s     r.group     r.to(x, y, z, yaw)   be there at once
//   r.drive(s | null)        a friend steers it (net): it is drawn there, and nobody else gets on the first seat
import { angleDiff } from '../../../util.js';
const { sin, cos, hypot, abs, PI, min, max, exp } = Math,
  POSE = { sit: 'boat', stand: 'surf' },
  LONELY = 14, // seconds until it goes back by itself, when nobody is looking
  AWAY = 9; // metres you have to be away from it for that
export class Ride {
  constructor(kit, id, o) {
    Object.assign(this, { kit, id, o, name: 'ride', on: false, seat: 0, by: null, alone: 0, grow: 1 });
    const [x, y, z] = o.at;
    this.seats = o.seats || [[0, 0, 0]];
    this.pose = POSE[o.pose] || o.pose || 'boat';
    this.s = { x, y, z, yaw: o.yaw || 0, vx: 0, vz: 0, pitch: 0, roll: 0, with: { ...o.with } };
    this.body = { x, y, z, yaw: 0, vx: 0, vz: 0 };
    this.group = kit.thing(o.draw, 0, o.at, o.yaw || 0);
    this.docks = o.docks || [[...o.at, o.yaw || 0]];
    this.touch = kit.offer(id, o.words || 'Get on', [x, y + 0.6, z], o.r || 1.8, () => this.board());
    this.rings = (typeof o.solid === 'number' ? [[0, 0, o.solid]] : o.solid || []).map(([rx, rz, r]) => ({ ox: rx, oz: rz, x, y, z, r })); // prettier-ignore
    this.tip = ['use', o.leave || 'Get off'];
    this.beat = 0;
    this.can = null;
    this.moved();
  }
  /** put it down there, with nobody pushing it */
  to(x, y, z, yaw = 0) {
    Object.assign(this.s, { x, y, z, yaw, vx: 0, vz: 0, pitch: 0, roll: 0 });
    this.moved();
  }
  moved() {
    const { s, group: g, touch: t } = this,
      c = cos(s.yaw),
      n = sin(s.yaw);
    if (g) {
      g.position.set(s.x, s.y, s.z);
      g.rotation.set(-(s.pitch || 0), s.yaw, s.roll || 0, 'YXZ');
    }
    t.x = s.x;
    t.y = s.y + 0.6;
    t.z = s.z;
    for (const q of this.rings) {
      q.x = s.x + q.ox * c + q.oz * n;
      q.z = s.z - q.ox * n + q.oz * c;
      q.y = s.y;
    }
  }
  board(seat = this.by ? 1 : 0) {
    const { kit, o } = this,
      { screen } = kit;
    if (!screen || this.on || !this.seats[seat]) return;
    const { body, view } = screen,
      { me } = body;
    this.on = true;
    this.seat = seat;
    this.from = { x: me.x, y: me.y, z: me.z, yaw: me.yaw };
    this.t = 0;
    this.can = null;
    const pose = seat && this.pose !== 'surf' ? 'boat' : this.pose;
    this.doing = body.act(pose, { seat: o.seat, with: this.s.with });
    this.back = pose === 'row' && !this.s.with.ahead ? PI : 0;
    me.ride = this.id;
    me.seat = seat;
    view.far = o.far || 0;
    this.turned = this.s.yaw;
    kit.sound('step');
    screen.mount(this);
    o.on?.(this.s);
  }
  /** instead of the body's own step, before the camera looks. a: hands.js, tell() */
  carry(dt, a, screen) {
    const { s, o, body: b } = this,
      ox = s.x,
      oz = s.z;
    a.look = screen.view.yaw;
    this.t += dt;
    if (!this.seat) {
      if (o.step(s, a, min(dt, 0.05)) === false) this.want = true;
    }
    const vx = (s.x - ox) / dt,
      vz = (s.z - oz) / dt;
    this.sit(dt, abs(vx) + abs(vz) < 60 ? vx : 0, abs(vx) + abs(vz) < 60 ? vz : 0);
    screen.body.carry(dt, b);
    // the picture turns with it, as the head of somebody sitting in it does. Hands that look about count on top
    const d = angleDiff(this.turned, s.yaw);
    this.turned = s.yaw;
    if (abs(d) < 1) screen.view.yaw += d;
    if (++this.beat % 8 === 0 || this.want) this.can = this.place();
    if (this.want) {
      this.want = false;
      this.alight(true);
    }
  }
  /** where the feet are, and what the body does there */
  sit(dt, vx, vz) {
    const { s, body: b } = this,
      [px, py, pz] = this.seats[this.seat],
      c = cos(s.yaw),
      n = sin(s.yaw);
    this.moved();
    b.x = s.x + px * c + pz * n;
    b.z = s.z - px * n + pz * c;
    // it leans: a seat further out goes up and down with it
    b.y = s.y + py + px * sin(s.roll || 0) + pz * sin(s.pitch || 0);
    b.pitch = s.pitch;
    b.roll = s.roll;
    b.yaw = s.yaw + this.back;
    b.vx += (vx - b.vx) * (1 - exp(-10 * dt));
    b.vz += (vz - b.vz) * (1 - exp(-10 * dt));
    if (this.doing) Object.assign(this.doing.with, s.with);
  }
  hint() {
    return this.can && this.t > 1 ? this.tip : null;
  }
  press(what) {
    if (what !== 'use' || this.t < 0.4) return false;
    this.can = this.place();
    if (this.can) this.alight();
    else this.kit.sound('deny');
    return true;
  }
  /** [x, y, z, yaw] on firm ground, or null */
  place() {
    const { o, s } = this;
    if (o.off) return o.off(s) || null;
    const { app } = this.kit;
    // beside it first, then further round
    for (const d of [1.1, 1.6, 2.2])
      for (const t of [PI / 2, -PI / 2, 0.8, -0.8, 0, PI]) {
        const p = free(app, s.x + sin(s.yaw + t) * d, s.y, s.z + cos(s.yaw + t) * d);
        if (p) return [...p, s.yaw];
      }
    return null;
  }
  /** and you stand beside it. sure: it has to be, wherever that is */
  alight(sure) {
    const { kit, from: f } = this,
      { screen } = kit,
      at = this.can || this.place() || (sure ? [f.x, f.y, f.z, f.yaw] : null);
    if (!at || !this.on) return;
    this.on = false;
    this.alone = 0;
    const { body, view } = screen;
    body.act(null);
    body.me.ride = '';
    body.me.seat = 0;
    view.far = 0;
    body.put(at[0], at[1], at[2], at[3] ?? this.s.yaw);
    this.s.vx = this.s.vz = 0;
    screen.mount(null, this);
    kit.sound('step');
    this.o.done?.(this.s);
  }
  /** a friend steers it, or no longer */
  drive(s) {
    this.by = s;
    if (s) {
      this.s.x = s.x;
      this.s.y = s.y ?? this.s.y;
      this.s.z = s.z;
      this.s.yaw = s.yaw;
      if (s.with) Object.assign(this.s.with, s.with);
      this.moved();
    }
    this.alone = 0;
  }
  step(dt, me, screen) {
    const { s, o } = this;
    if (!this.group && o.node && (this.group = o.node(0))) this.moved();
    if (this.on) return;
    // nobody walks through it. The people of the place count it as one of theirs
    const l = screen.folk?.solid || screen.parts.solid;
    if (l) for (const q of this.rings) l.push(q);
    if (this.by) return;
    o.idle?.(s, dt);
    if (o.idle) this.moved();
    const home = this.dock(o.localDock ? s : me);
    if (this.grow < 1) {
      this.grow = min(1, this.grow + dt * 2.5);
      this.group?.scale.setScalar(max(0.001, 1 - (1 - this.grow) ** 3));
    }
    if (hypot(s.x - home[0], s.z - home[2]) < 0.6 && abs(angleDiff(s.yaw, home[3] || 0)) < 0.5)
      return void (this.alone = 0);
    // left behind: when you have gone away from it, or have let it lie for a while, it waits at the nearest place again
    const d = hypot(me.x - s.x, me.z - s.z);
    this.alone += d > AWAY ? dt * 4 : dt;
    if (this.alone < LONELY || d < 2.5) return;
    this.to(...home);
    this.grow = 0;
    this.alone = 0;
  }
  /** the dock nearest to you */
  dock(me) {
    let best = null,
      far = Infinity;
    for (const q of this.docks) {
      const d = hypot(me.x - q[0], me.y - q[1], me.z - q[2]);
      if (d < far) (far = d), (best = q);
    }
    return best;
  }
  /** the place is left while you sit in it: then you stand where you may stand */
  leave() {
    if (this.on) this.alight(true);
    this.by = null;
    this.to(...this.docks[0]);
  }
}
/** may somebody stand there? [x, y, z] or null: ground near that height, and nothing where the body would be */
export function free(app, x, y, z) {
  const { phys, place } = app,
    g = phys.ground(x, y + 1.1, z, phys.now || 0, 'crew');
  if (!Number.isFinite(g) || abs(g - y) > 1.15 || (place.water && place.water(x, z))) return null;
  for (const h of [0.5, 1.2])
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 2 * PI;
      if (phys.ray(x, g + h, z, sin(a), 0, cos(a), 0.45, phys.now || 0, 0.02, 'crew') < 0.4) return null;
    }
  return [x, g, z];
}
