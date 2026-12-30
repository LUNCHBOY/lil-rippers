// Friends who walk about in the same place: their bodies, their names, what they ride on, the bowl they battle at, and the question whether
// they want to battle. Only while we are in a room (net/screen.js). What travels is net/stroll.js, bout.js and where.js; who is allowed to
// battle, the host of the room decides (net/room.js, dared).
//
//   const m = new Mates(app, place, layer, room, { me })
//   m.update(dt, solid)        every frame: tells the others where we are, and puts the others where they are. solid: they are added to it
//   m.near(fit, was) -> { id, words, f, act, wait } | null       whom we could ask or watch, or who has asked us. fit(x, y, z, r, was): near.js
//   m.dare(id)                 ask them, or say yes        m.watch(id)     what near() gave with act 'watch'
//   beside(app, p) -> { x, y, z, yaw } | null    room for you next to somebody, facing them. p: { x, y, z, yaw }, or { bowl: true }
//   closed(app, city) -> bool  you have no ticket for it: you are there as a guest
//
// What it costs: a new pose is the dear part, so only as many are made in one picture as fit into SPEND. Whoever is close comes first, whoever is
// out of sight or behind a house costs nothing. In between every body still moves on. No picture leaves garbage behind but the names that move.
import { THREE } from '../../render.js';
import { el } from '../../ui/el.js';
import { putStroll, getStroll, Trail } from '../net/stroll.js';
import { OUT } from '../net/where.js';
import { DARE } from '../net/room.js';
import { personOf } from '../../cast/index.js';
import { CITIES } from '../screens.js';
import { tour } from '../tour/index.js';
import { paints } from '../folk/joined.js';
import { Person } from '../folk/person.js';
import { Shade } from '../folk/shade.js';
import { doingOf } from './walker.js';
import { free } from './secrets/ride.js';
import { Bouts, bowlOf } from './bouts.js';
const SOON = 1 / 15, // seconds between two packets while we move
  LATER = 0.4, // and while we stand
  GONE = 2500, // ms without a word from somebody who never said where they are
  THIN = 20, // metres: from here on they get every third packet
  NAMES = 16, // metres
  PULL = 1.6, // metres a second: so fast a boat goes when somebody pulls with all they have
  SPEND = 0.7, // ms a picture for new poses
  CROWD = 4, // friends in the picture: with more of them the poses are shared out (share)
  PART = 0.12, // so much of the time of a picture may go into all of their new poses together
  LEAST = 9, // new poses a second for each of them, however slow the computer is
  { sin, cos, hypot, abs, max, min, PI } = Math,
  P = new THREE.Vector3(),
  IDLE = { t: 0, seat: 0, back: 0 },
  NEED = (a, b) => b.need - a.need;
export function closed(app, id) {
  try {
    return CITIES.includes(id) && tour(app).status(id) !== 'open';
  } catch {
    return true;
  }
}
export function beside(app, p) {
  const { phys, place } = app,
    c = p.bowl ? bowlOf(place) : p;
  if (!c) return null;
  const y = c.y ?? phys.ground(c.x, 1.5, c.z, 0, 'crew');
  for (const d of p.bowl ? [3, 3.6, 2.6] : [1.3, 1.8, 2.4])
    for (const t of [0, 0.7, -0.7, PI / 2, -PI / 2, 2.4, -2.4, PI]) {
      const a = (c.yaw || 0) + (p.bowl ? PI / 2 : 0) + t,
        q = free(app, c.x + sin(a) * d, y, c.z + cos(a) * d);
      // not on the other side of a wall
      if (!q || (!p.bowl && phys.ray(c.x, y + 1, c.z, sin(a), 0, cos(a), d, phys.now || 0, 0.05, 'crew') < d - 0.05)) continue; // prettier-ignore
      return { x: q[0], y: q[1], z: q[2], yaw: a + PI };
    }
  return null;
}
export class Mates {
  constructor(app, place, layer, room, { me }) {
    Object.assign(this, { app, place, layer, room, me });
    this.by = new Map(); // id -> { id, trail, s, w, tag, .. }
    this.list = []; // the same, to go through
    this.queue = []; // who needs a new pose
    this.pace = 1 / 60; // seconds between two pictures of late
    this.owed = 0; // poses there is time for, and what was left of one
    this.extras = []; // bodies at the bowl that are nobody of the room
    this.wait = this.beat = this.first = 0;
    this.seen = {};
    this.news = el('p.mates-say', { role: 'status' });
    layer.append(this.news);
    this.shade = new Shade(24);
    app.scene.add(this.shade.mesh);
    this.purse = { left: 0, made: 0, cost: 0.4, sewn: false };
    this.bouts = new Bouts(app, place, room, () => app.screen?.folk);
    this.point = { x: 0, y: 0, z: 0 };
    this.offer = { id: 0, f: 0, words: '', act: '', wait: false };
    this.dirty = true;
    this.size();
    room.onstroll = (id, a) => this.hear(id, a);
    room.onbout = (id, a) => this.bouts.hear(id, a);
    this.stop = room.on((what, d) => {
      if (what === 'change' || what === 'where') this.dirty = true;
      else if (what === 'dare' && (d.how === 'ask' || d.how === 'yes')) this.by.get(d.id)?.w?.emote('comeon', 1.6);
    });
  }
  size() {
    this.W = this.app.ui.clientWidth || innerWidth;
    this.H = this.app.ui.clientHeight || innerHeight;
  }
  name(id) {
    const p = this.room.who(id);
    return p ? p.name || personOf(p.person).name : '';
  }
  mate(id) {
    let m = this.by.get(id);
    if (!m) {
      m = { id, trail: new Trail(), s: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, move: 0, way: null }, w: null, tag: null, who: null, far: 0, thin: false, round: { x: 0, y: 0, z: 0, r: 0.25 } }; // prettier-ignore
      m.who = this.room.who(id) || null;
      this.by.set(id, m);
      this.list.push(m);
    }
    return m;
  }
  hear(id, a) {
    try {
      getStroll(a, this.seen);
    } catch {
      return;
    }
    this.mate(id).trail.add(this.seen, performance.now());
  }
  say(text) {
    this.news.textContent = text;
    this.news.classList.add('on');
    this.until = performance.now() + 2600;
  }
  dare(id) {
    if (!this.wants(id)) this.by.get(id)?.w?.emote('wave', 1.2);
    this.room.dare(id);
  }
  watch(id) {
    return this.room.watch(String(id).slice(1));
  }
  /** they have asked us, and it still counts */
  wants(id) {
    const q = this.room.theirs?.get(id);
    return !!q && this.room.clock() - q.at < DARE;
  }
  // ---------- us ----------
  tell(dt, now) {
    const { me, room } = this,
      ride = me.ride && !me.seat ? this.place.secrets?.rides?.get(me.ride) : null,
      // whoever steers says where the boat is: from that everybody knows where the people in it sit
      s = ride ? ride.s : me,
      moves = me.move || hypot(s.vx || 0, s.vz || 0) > 0.05 || abs(s.yaw - (this.yaw ?? 9)) > 0.02;
    this.wait -= dt;
    if (this.wait > 0 && !(moves && this.wait > SOON)) return;
    this.wait = moves ? SOON : LATER;
    this.yaw = s.yaw;
    this.beat++;
    let full = null,
      thin = null;
    for (const p of room.doc.people) {
      if (p.id === room.id || !p.here) continue;
      const m = this.by.get(p.id);
      if (m?.thin && moves) {
        if (this.beat % 3 === 0) room.stroll((thin ||= putStroll(this.place.name, s, now, true)), p.id);
      } else room.stroll((full ||= putStroll(this.place.name, s, now)), p.id);
    }
  }
  // ---------- them ----------
  update(dt, solid) {
    const { app, room, me, purse, list, bouts } = this,
      now = performance.now();
    if (this.until && now > this.until) this.news.classList.remove('on'), (this.until = 0);
    if (room.over) return void ((this.by.size || this.extras.length) && this.clear());
    this.tell(dt, now);
    // the people of the place come a moment after us
    const folk = app.screen?.folk || null;
    if (folk !== this.town) (this.town = folk), (bouts.lent = null), (this.dirty = true);
    if (this.dirty) (this.dirty = false), this.refresh();
    if (++this.pics % 40 === 0) this.size(); // asked for seldom: it makes the browser work out the page
    bouts.update(dt, now, me);
    purse.left = max(1, min(5, SPEND / purse.cost));
    purse.made = 0;
    purse.sewn = false;
    this.shade.begin();
    // who sharply casts a shadow of their own: only the nearest one
    // whoever steers a boat comes before whoever sits in it
    for (let i = 0; i < list.length; i++) if (room.where(list[i].id)?.seat !== 1) this.put(list[i], now, me);
    for (let i = 0; i < list.length; i++) if (room.where(list[i].id)?.seat === 1) this.put(list[i], now, me);
    this.near_ = null;
    for (let i = 0; i < list.length; i++) if (list[i].w && list[i].far < (this.near_ ? this.near_.far : 6)) this.near_ = list[i];
    const n = list.length;
    purse.crowd = this.share(dt);
    this.first = (this.first + 1) % (n || 1);
    // in a crowd those without a new pose first: so we know what the poses alone cost
    if (purse.crowd) for (let i = 0; i < n; i++) if (list[i].w && !list[i].w.turn) this.draw(list[i], dt, me, solid);
    const from = performance.now();
    for (let i = 0; i < n; i++) {
      const m = list[(this.first + i) % n];
      if (m.w && (!purse.crowd || m.w.turn)) this.draw(m, dt, me, solid);
    }
    const took = performance.now() - from,
      made = purse.made;
    purse.crowd = false;
    for (let i = 0; i < this.extras.length; i++) this.draw(this.extras[i], dt, me, solid);
    if (made) purse.cost += (min(3, took / made) - purse.cost) * 0.04;
    this.shade.end();
  }
  /** Many friends in the picture: their new poses together get a part of its time. On a quick computer that is enough for everybody. On a slow one
   *  they go to those who have waited the longest for how near they are, and the others move on as they are. false: they are few */
  share(dt) {
    const { list, purse, queue } = this;
    queue.length = 0;
    let seen = 0;
    for (let i = 0; i < list.length; i++) {
      const { w } = list[i];
      if (!w) continue;
      w.turn = false;
      if (!w.seen) continue;
      seen++;
      const every = w.far < 1.9 ? 1 / 60 : w.far < 3 ? 1 / 40 : w.far < 7 ? 1 / 20 : w.far < 12 ? 1 / 16 : w.far < 25 ? 1 / 10 : 1 / 4;
      // due when that is nearer to their time than the next picture is. Whoever has just come into the picture is not there yet: they come first
      w.need = w.fresh ? 9 + w.waits : (w.late + dt * 1.5) / every / (w.what || hypot(w.s.vx, w.s.vz) > 0.2 ? 1 : 2.5);
      if (w.need >= 1) queue.push(w);
    }
    if (seen <= CROWD) return false;
    queue.sort(NEED);
    // one hiccup changes nothing
    this.pace += (dt - this.pace) * 0.05;
    this.owed = (this.owed % 1) + max(1, seen * LEAST * this.pace, (PART * this.pace * 1000) / purse.cost);
    for (let i = 0; i < queue.length && this.owed >= 1; i++) (queue[i].turn = true), this.owed--;
    return true;
  }
  /** somebody has come, gone, changed, or begun something */
  refresh() {
    const { room, bouts } = this;
    bouts.refresh();
    for (const p of room.doc.people) if (p.id !== room.id && p.here && bouts.of(p.id)) this.mate(p.id);
    for (let i = this.list.length; i--; ) {
      const m = this.list[i];
      m.who = room.who(m.id) || null;
      if (m.who) continue;
      this.drop(m);
      this.by.delete(m.id);
      this.list.splice(i, 1);
    }
    // the ones at the bowl who are nobody of the room
    const want = bouts.extras;
    this.extras = this.extras.filter((m) => want.some((e) => e.key === m.key) || void this.drop(m));
    for (const e of want) {
      let m = this.extras.find((q) => q.key === e.key);
      if (!m) this.extras.push((m = { key: e.key, id: 0, s: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, move: 0, way: null }, round: { x: 0, y: 0, z: 0, r: 0.25 }, w: null, tag: null, far: 0 })); // prettier-ignore
      m.side = e.side;
      if (!m.w) this.body(m, e.who);
    }
    this.rides();
  }
  body(m, who) {
    const { app } = this;
    m.w = new Person(app.R, who, app.phys);
    m.w.s = m.s;
    m.w.root.visible = false;
    app.scene.add(m.w.root);
    paints(app.R, m.w.root);
  }
  /** where this one is now, or not here at all */
  put(m, now, me) {
    const { room, bouts, place } = this,
      p = m.who,
      w = room.where(m.id),
      side = p?.here ? bouts.of(m.id) : null,
      out = w ? OUT.has(w.do) && w.at === place.name : now - m.trail.heard < GONE;
    if (side !== m.side) {
      m.side = side;
      m.w?.cut();
      if (!side) m.w?.act(null), (m.trail.jumped = true);
    }
    // they are here as long as they say so, even when their page sleeps and nothing comes
    if (!p?.here || !(side || (out && m.trail.place === place.name && m.trail.at(now, m.s)))) return void (m.w && this.drop(m)); // prettier-ignore
    if (m.w && m.w.id !== p.person) this.drop(m);
    if (!m.w) {
      this.body(m, personOf(p.person));
      m.tag = this.layer.appendChild(el('b.mate'));
      this.onnew?.(p.person);
    }
    if (m.trail.jumped) m.w.cut(), (m.trail.jumped = false);
    if (!side) this.seat(m, w?.do === 'ride' ? w : null, me);
    m.far = hypot(m.s.x - me.x, m.s.z - me.z);
    m.thin = m.far > (m.thin ? THIN - 3 : THIN);
  }
  // ---------- on the water ----------
  /** what a friend steers is moved by them, and whoever sits in it sits in it, wherever our picture of it is */
  seat(m, w, me) {
    const r = w && this.place.secrets?.rides?.get(w.ride);
    if (!r) {
      if (m.ride) this.off(m);
      return;
    }
    const { s } = m,
      i = r.seats[w.seat] ? w.seat : 0;
    if (m.ride !== r) this.off(m), (m.ride = r);
    if (!i) {
      if (r.on && !r.seat) {
        // both of us got on in the same moment. The one with the lower number steers, the other one moves over
        if (m.id < this.room.id && r.seats[1]) r.alight(true), r.drive(s), r.board(1);
      } else r.drive(s);
      // how hard they pull is not sent: the way the boat goes says it
      const k = r.s.with;
      if (k && 'power' in k) k.power += (min(1, hypot(s.vx, s.vz) / PULL) - k.power) * 0.1;
      if (k && 'side' in k) k.side = performance.now() % 9000 < 4500 ? 1 : -1;
    } else {
      r.mate = m.id;
      // two on one seat: the one with the lower number has it
      if (r.on && r.seat === 1 && m.id < this.room.id) r.alight(true);
    }
    m.place = i;
    const pose = i && r.pose !== 'surf' ? 'boat' : r.pose,
      [px, py, pz] = r.seats[i],
      b = r.s,
      c = cos(b.yaw),
      n = sin(b.yaw);
    if (m.pose !== pose) {
      m.pose = pose;
      // the Walker lets it move the body as long as there is one. A Person's own act() leaves it alone
      m.doing ||= m.w.doing = doingOf(this.app.R, m.w.actor, m.w.root);
      m.doing?.start(pose, { seat: r.o?.seat, with: { ...b.with } });
    }
    if (m.doing) Object.assign(m.doing.with, b.with);
    s.x = b.x + px * c + pz * n;
    s.z = b.z - px * n + pz * c;
    s.y = b.y + py + px * sin(b.roll || 0) - pz * sin(b.pitch || 0);
    s.pitch = b.pitch || 0;
    s.roll = b.roll || 0;
    s.yaw = b.yaw + (pose === 'row' && !b.with?.ahead ? PI : 0);
    s.vx = s.vz = s.move = 0;
  }
  off(m) {
    const r = m.ride;
    m.ride = null;
    m.pose = '';
    m.doing?.stop();
    m.doing?.dispose();
    m.doing = null;
    m.s.pitch = m.s.roll = 0;
    if (m.w) m.w.doing = null;
    if (!r) return;
    if (r.mate === m.id) r.mate = 0;
    if (m.place) return;
    r.drive(null);
    // whoever sat beside them has the oars now, and is not left out there
    if (r.on && r.seat === 1) r.alight(true), r.board(0);
  }
  rides() {
    for (const m of this.list) if (m.ride && this.room.where(m.id)?.ride !== m.ride.id) this.off(m);
  }
  // ---------- one of them, in this picture ----------
  draw(m, dt, me, solid) {
    const { s, w, side } = m,
      { app } = this;
    if (side) {
      s.x = side.x;
      s.y = side.y;
      s.z = side.z;
      s.yaw = side.yaw;
      s.vx = s.vz = s.move = 0;
      m.far = hypot(s.x - me.x, s.z - me.z);
      w.duel = side.state;
      w.duelT = side.t;
      IDLE.t = w.t + dt;
      w.act('duel', IDLE);
      w.look = null;
    } else if (m.far < 4 && hypot(s.vx, s.vz) < 1.6) {
      // whoever runs looks where they are going, not at you
      this.point.x = me.x;
      this.point.y = me.y + 1.35;
      this.point.z = me.z;
      w.look = this.point;
    } else w.look = null;
    m.look = (m.look ?? w.waits) - 1;
    if (m.look < 0) (m.look = 9), this.sight(m);
    w.hid = m.far > 7 && m.hidden;
    w.sharp = m === this.near_;
    w.draw(dt, app.cam, this.purse);
    if (!w.dark && w.far < 20 && !w.hid) this.shade.add(s.x, s.y, s.z, s.yaw, w.seat > 0 ? w.high : w.tall, w.tall);
    m.round.x = s.x;
    m.round.y = s.y;
    m.round.z = s.z;
    if (!m.ride) solid.push(m.round);
    if (m.tag) this.tag(m);
  }
  /** can the camera see their head, or at least the rest of them? */
  sight(m) {
    const { app } = this,
      c = app.cam.position,
      head = m.s.y + m.w.tall + 0.2;
    m.free = this.ray(c, m.s.x, head, m.s.z) || hypot(m.s.x - c.x, m.s.z - c.z) < 1;
    m.hidden = !m.free && m.far > 7 && !this.ray(c, m.s.x, m.s.y + 0.7, m.s.z);
  }
  ray(c, x, y, z) {
    const { phys } = this.app,
      dx = x - c.x,
      dy = y - c.y,
      dz = z - c.z,
      d = hypot(dx, dy, dz) || 1;
    return phys.ray(c.x, c.y, c.z, dx / d, dy / d, dz / d, d, phys.now || 0, 0, 'view') > d - 0.4;
  }
  /** their name over their head, smaller when they are further away. Behind a wall there is none */
  tag(m) {
    const { cam } = this.app,
      { s, w } = m;
    let on = m.far < NAMES && m.free && w.seen;
    if (on) {
      P.set(s.x, s.y + w.tall + 0.24, s.z);
      m.d = P.distanceTo(cam.position);
      P.project(cam);
      on = P.z < 1 && abs(P.x) < 1.1 && abs(P.y) < 1.1;
    }
    if (on !== m.on) m.tag.classList.toggle('on', (m.on = on));
    if (!on) return;
    if (m.called !== m.who.name) (m.called = m.who.name), (m.tag.textContent = this.name(m.id));
    const x = ((P.x + 1) / 2) * this.W,
      y = ((1 - P.y) / 2) * this.H;
    // half a point is nothing anybody sees, and every word for the browser is garbage afterwards
    if (abs(x - m.tx) < 0.5 && abs(y - m.ty) < 0.5) return;
    m.tx = x;
    m.ty = y;
    m.tag.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%) scale(${max(0.7, min(1.1, 5 / m.d)).toFixed(2)})`; // prettier-ignore
  }
  near(fit, was) {
    const { room, list, offer: o } = this;
    let best = Infinity,
      id = 0,
      calls = false;
    for (let i = 0; i < list.length; i++) {
      const m = list[i];
      if (!m.w || m.ride) continue;
      const c = this.wants(m.id),
        // whoever has asked us gets their answer from anywhere nearby
        f = c ? -2 : fit(m.s.x, m.s.y, m.s.z, m.side ? 1.3 : 1.9, was === m.id);
      if (f < best) (best = f), (id = m.id), (calls = c);
    }
    const see = calls ? null : this.bouts.near(fit, was);
    if (see && see.f < best) return see;
    if (!id && room.theirs?.size)
      // from another place
      for (const k of room.theirs.keys()) if (this.wants(k) && room.who(k)?.here) (id = k), (best = 2), (calls = true);
    if (!id) return null;
    const wait = !calls && !!room.ours?.has(id);
    // the words are only made anew when they are other ones
    if (o.id !== id || o.calls !== calls || o.wait !== wait) o.words = wait ? `Asked ${this.name(id)}` : calls ? `Yes, battle ${this.name(id)}` : `Battle ${this.name(id)}`; // prettier-ignore
    o.id = id;
    o.f = best;
    o.calls = calls;
    o.wait = wait;
    return o;
  }
  drop(m) {
    if (m.ride) this.off(m);
    m.w?.dispose();
    m.tag?.remove();
    m.w = m.tag = null;
    m.on = false;
    m.called = undefined;
    m.tx = m.ty = NaN;
    if (m.trail) m.trail.jumped = true;
  }
  clear() {
    for (const m of this.list) this.drop(m);
    for (const m of this.extras) this.drop(m);
    this.by.clear();
    this.list.length = this.extras.length = 0;
    this.bouts.dispose();
  }
  dispose() {
    this.stop();
    this.room.onstroll = this.room.onbout = null;
    this.clear();
    this.shade.mesh.removeFromParent();
    this.shade.dispose();
  }
}
Mates.prototype.pics = 0;
