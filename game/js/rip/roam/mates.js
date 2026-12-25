// Friends who walk about in the same place: their bodies, their names, and the question whether they want to battle. Only while we are in a room
// (net/screen.js). What travels is net/stroll.js; who is allowed to battle, the host of the room decides (net/room.js, dare).
//
//   const m = new Mates(app, place, layer, room, { me })
//   m.update(dt, solid)        every frame: tells the others where we are, and puts the others where they are. solid: they are added to it
//   m.near(fit) -> { id, words, f } | null       whom we could ask, or who has asked us. fit(x, y, z, r, was): how well that is meant (near.js)
//   m.dare(id)                 ask them, or say yes
import { THREE } from '../../render.js';
import { el } from '../../ui/el.js';
import { putStroll, getStroll, Trail } from '../net/stroll.js';
import { personOf } from '../../cast/index.js';
import { paints } from '../folk/joined.js';
import { Walker } from './walker.js';
const SOON = 1 / 15, // seconds between two packets while we move
  LATER = 0.4, // and while we stand
  GONE = 2500, // ms without a word: they have gone in somewhere
  ASKED = 14000, // ms a question stands. The host waits a second longer
  NAMES = 16, // metres
  P = new THREE.Vector3();
export class Mates {
  constructor(app, place, layer, room, { me }) {
    Object.assign(this, { app, place, layer, room, me });
    this.by = new Map(); // id -> { trail, s, w, tag, person }
    this.asked = new Map(); // who has asked us -> when
    this.ours = new Map(); // whom we have asked -> when
    this.wait = 0;
    this.news = el('p.mates-say', { role: 'status' });
    layer.append(this.news);
    room.onstroll = (id, a) => this.hear(id, a);
    this.stop = room.on((what, d) => what === 'dare' && this.told(d));
  }
  name(id) {
    const p = this.room.who(id);
    return p ? p.name || personOf(p.person).name : '';
  }
  hear(id, a) {
    let s;
    try {
      s = getStroll(a);
    } catch {
      return;
    }
    let m = this.by.get(id);
    if (!m) this.by.set(id, (m = { id, trail: new Trail(), s: {}, w: null, tag: null }));
    m.trail.add(s, performance.now());
  }
  told({ id, busy }) {
    if (busy) {
      this.ours.delete(id);
      return this.say(`${this.name(id)} is in a battle`);
    }
    this.asked.set(id, performance.now());
    this.by.get(id)?.w?.emote('comeon', 1.6);
    // in another place there is nobody to walk up to, so it is said
    if (!this.by.get(id)?.w) this.say(`${this.name(id)} wants to battle`);
  }
  say(text) {
    this.news.textContent = text;
    this.news.classList.add('on');
    this.until = performance.now() + 2600;
  }
  dare(id) {
    const m = this.by.get(id);
    if (this.fresh(this.asked, id)) this.asked.delete(id);
    else {
      this.ours.set(id, performance.now());
      m?.w?.emote('wave', 1.2);
    }
    this.room.dare(id);
  }
  fresh(l, id) {
    return performance.now() - (l.get(id) ?? -1e9) < ASKED;
  }
  update(dt, solid) {
    const { app, room, me } = this,
      now = performance.now();
    if (this.until && now > this.until) this.news.classList.remove('on'), (this.until = 0);
    if (room.over) return void (this.by.size && this.clear());
    // where we are
    this.wait -= dt;
    const moves = me.move || Math.hypot(me.vx, me.vz) > 0.05 || Math.abs(me.yaw - (this.yaw ?? 9)) > 0.02;
    if (this.wait <= 0 || (moves && this.wait > SOON)) {
      this.wait = moves ? SOON : LATER;
      this.yaw = me.yaw;
      room.stroll(putStroll(this.place.name, me, now));
    }
    // and the others
    for (const [id, m] of this.by) {
      const who = room.who(id),
        here = who?.here && now - m.trail.heard < GONE && m.trail.place === this.place.name;
      if (!here || !m.trail.at(now, m.s)) {
        this.drop(m);
        if (!who || now - m.trail.heard > GONE) this.by.delete(id);
        continue;
      }
      m.s.person = who.person;
      if (!m.w) {
        m.w = new Walker(who.person, app.phys);
        app.scene.add(m.w.root);
        paints(app.R, m.w.root);
        m.tag = this.layer.appendChild(el('b.mate'));
        this.onnew?.(who.person);
      }
      if (m.trail.jumped) m.w.cut(), (m.trail.jumped = false);
      const far = Math.hypot(m.s.x - me.x, m.s.z - me.z);
      m.w.watch(far < 4 ? this.eye(me) : null);
      m.w.update(dt, m.s, app.cam);
      solid.push(Object.assign((m.round ||= { r: 0.25 }), { x: m.s.x, y: m.s.y, z: m.s.z }));
      this.tag(m, who, far);
    }
  }
  eye(me) {
    return Object.assign((this.at ||= { x: 0, y: 0, z: 0 }), { x: me.x, y: me.y + 1.35, z: me.z });
  }
  /** their name over their head, smaller when they are further away. Behind a wall there is none */
  tag(m, who, far) {
    const { app } = this,
      head = m.s.y + m.w.tall + 0.24;
    P.set(m.s.x, head, m.s.z);
    const c = app.cam.position,
      d = P.distanceTo(c);
    m.look = (m.look || 0) - 1;
    if (m.look <= 0) {
      m.look = 10;
      m.free = d < 1 || app.phys.ray(c.x, c.y, c.z, (P.x - c.x) / d, (P.y - c.y) / d, (P.z - c.z) / d, d, app.phys.now || 0, 0, 'view') > d - 0.4; // prettier-ignore
    }
    P.project(app.cam);
    const on = far < NAMES && P.z < 1 && Math.abs(P.x) < 1.1 && Math.abs(P.y) < 1.1 && m.free;
    if (on !== m.on) m.tag.classList.toggle('on', (m.on = on));
    if (!on) return;
    const name = this.name(who.id);
    if (m.tag.textContent !== name) m.tag.textContent = name;
    const W = app.ui.clientWidth || innerWidth,
      H = app.ui.clientHeight || innerHeight,
      k = Math.max(0.7, Math.min(1.1, 5 / d));
    m.tag.style.transform = `translate(${(((P.x + 1) / 2) * W).toFixed(1)}px,${(((1 - P.y) / 2) * H).toFixed(1)}px) translate(-50%,-100%) scale(${k.toFixed(2)})`; // prettier-ignore
  }
  near(fit, was) {
    let best = null;
    for (const [id, m] of this.by) {
      if (!m.w) continue;
      const calls = this.fresh(this.asked, id),
        // whoever has asked us gets their answer from anywhere nearby
        f = calls ? -2 : fit(m.s.x, m.s.y, m.s.z, 1.9, was === id);
      if (f === Infinity || (best && f >= best.f)) continue;
      const wait = !calls && this.fresh(this.ours, id);
      best = { id, f, words: wait ? `Asked ${this.name(id)}` : calls ? `Yes, battle ${this.name(id)}` : `Battle ${this.name(id)}`, wait }; // prettier-ignore
    }
    if (best) return best;
    // from another place
    for (const id of this.asked.keys())
      if (this.fresh(this.asked, id) && this.room.who(id)?.here) return { id, f: 2, words: `Yes, battle ${this.name(id)}`, wait: false }; // prettier-ignore
    return null;
  }
  drop(m) {
    m.w?.dispose();
    m.tag?.remove();
    m.w = m.tag = null;
    m.on = false;
    m.trail.jumped = true;
  }
  clear() {
    for (const m of this.by.values()) this.drop(m);
    this.by.clear();
  }
  dispose() {
    this.stop();
    this.room.onstroll = null;
    this.clear();
  }
}
