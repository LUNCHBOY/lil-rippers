// Friends who battle in this place, for whoever walks about in it: the two at the public bowl, each on their side, and their Lil Rippers in it.
// Where those two are comes in small packets (net/bout.js). Nothing is worked out here, and far away nothing is drawn.
//
//   const b = new Bouts(app, place, room, folk)     folk(): the people of the place, or undefined
//   b.refresh()               somebody has begun, or is done. Not every picture
//   b.of(id) -> Side | null   where a friend stands because they battle: { x, y, z, yaw, state, t }
//   b.extras                  bodies nobody of the room is in: somebody of the town, or a friend who dropped out. [{ key, who, side }]
//   b.update(dt, now, me)     b.near(fit, was) -> { id, words, f } | null       b.hear(id, bytes)       b.dispose()
//
// There is one bowl. The first two who battle have it, and the next ones stand face to face near it until it is theirs.
import { THREE } from '../../render.js';
import { CAST, personOf } from '../../cast/index.js';
import { isMade } from '../../cast/made.js';
const isPerson = (id) => typeof id === 'string' && (CAST.some((p) => p.id === id) || isMade(id));
import { RipperMesh } from '../model/ripper.js';
import { Bowl, LIFT } from '../arena/bowl.js';
import { STAND, PHASE } from '../words.js';
import { townOf } from '../folk/town.js';
import { paints } from '../folk/joined.js';
import { getBout, Flight } from '../net/bout.js';
import { free } from './secrets/ride.js';
const { sin, cos, hypot, PI } = Math,
  SIGHT = 24, // metres: from further off the two in the bowl are not drawn
  THROW = 0.45, // seconds it takes to pull the cord
  AWAY = { x: 0, y: -99, z: 0, yaw: 0, state: 'wait', t: 0 };
/** where the public bowl of a place stands */
export const bowlOf = (place, me) => place.spots?.[townOf(place, me)?.spot] || place.spots?.main || null;
export class Bouts {
  constructor(app, place, room, folk) {
    Object.assign(this, { app, place, room, folk });
    this.at = bowlOf(place, room.me?.person);
    this.l = []; // { key, id: whose packets, seats: [{ who, person, name, ripper, side }], arena, match, flight }
    this.extras = [];
    this.flights = new Map(); // id -> Flight
    this.lent = null;
    this.group = null;
    this.got = { v: [{}, {}] };
  }
  hear(id, a) {
    let s;
    try {
      s = getBout(a, this.got);
    } catch {
      return;
    }
    if (s.place !== this.place.name) return;
    let f = this.flights.get(id);
    if (!f) this.flights.set(id, (f = new Flight()));
    f.add(s, performance.now());
  }
  /** who battles here, out of what everybody in the room knows */
  refresh() {
    const { room, place } = this,
      was = this.l,
      now = [],
      at = (id) => {
        const w = room.where(id);
        return room.who(id)?.here && w?.do === 'battle' && w.at === place.name ? w : null;
      };
    for (const m of room.doc.matches) {
      const src = m.seats.find((s) => s.who && s.who !== room.id && at(s.who));
      // over, and somebody still looks at the end of it: they stay until they go
      if (!src || at(src.who).foe || room.doc.matches.some((q) => q.n > m.n && q.seats.some((s) => s.who === src.who))) continue; // prettier-ignore
      now.push({ key: m.id, id: src.who, arena: m.arena, match: m.on ? m.id : '', seats: m.seats });
    }
    for (const p of room.doc.people) {
      const w = p.id !== room.id && at(p.id);
      if (w?.foe) now.push({ key: 't' + p.id + w.foe.id, id: p.id, arena: '', match: '', seats: [{ who: p.id, person: p.person, ripper: p.ripper, name: p.name }, { who: 0, person: w.foe.id, ripper: w.foe.ripper, name: w.foe.name }] }); // prettier-ignore
    }
    // whoever has the bowl keeps it
    const has = now.findIndex((q) => q.key === was[0]?.key);
    if (has > 0) now.unshift(...now.splice(has, 1));
    this.l = now.map((q, i) => {
      const old = was.find((o) => o.key === q.key),
        spot = old && i > 0 === old.aside ? old.spot : i ? this.aside(i) : this.at,
        b = { ...q, aside: i > 0, spot, state: old?.state || 'wait', t: old?.t || 0, phase: old?.phase ?? -1 };
      b.sides = [0, 1].map((k) => this.side(spot, k, i > 0, old?.sides?.[k]));
      return b;
    });
    this.extras = this.l.flatMap((b) =>
      b.seats.flatMap((s, k) => {
        // a friend who battles is drawn where they stand by whoever draws friends. One who has gone on walks somewhere already
        if (s.who === room.id || (s.who && room.who(s.who)?.here)) return [];
        return [{ key: b.key + k, id: s.person, who: null, side: b.sides[k] }];
      }),
    );
    for (const e of this.extras) e.who = this.entry(e.id);
    this.extras = this.extras.filter((e) => e.who);
    this.back(this.extras.map((e) => e.id));
    place.friends = this.l.length > 0;
    if (this.l[0]?.key !== this.shown) this.show(this.l[0]);
  }
  /** who that is. Somebody of the town leaves their usual place for it */
  entry(id) {
    const f = this.folk();
    this.lent ||= new Map();
    if (this.lent.has(id)) return this.lent.get(id);
    const who = f?.lend?.(id) || (isPerson(id) ? personOf(id) : null);
    if (who) this.lent.set(id, who);
    return who;
  }
  back(still) {
    if (!this.lent) return;
    for (const id of [...this.lent.keys()])
      if (!still.includes(id)) {
        this.lent.delete(id);
        // unless a friend walks about as them
        if (!this.room.doc.people.some((p) => p.person === id && p.here)) this.folk()?.give?.(id);
      }
  }
  side(c, k, aside, o = {}) {
    const d = (k ? 1 : -1) * (aside ? 0.75 : STAND);
    o.x = c.x + sin(c.yaw) * d;
    o.z = c.z + cos(c.yaw) * d;
    o.y = c.y ?? (this.app.phys.ground(c.x, 1.5, c.z, 0, 'crew') || 0);
    if (aside) o.y = this.app.phys.ground(o.x, o.y + 1.2, o.z, 0, 'crew');
    o.yaw = c.yaw + (k ? PI : 0);
    o.state ||= 'wait';
    o.t ||= 0;
    return o;
  }
  /** room for two more, near the bowl and not in anybody's way */
  aside(n) {
    const c = this.at,
      y = c.y ?? 0;
    for (const d of n > 8 ? [5.6, 6.6] : [3.8, 4.6, 5.6])
      for (let i = 0; i < 8; i++) {
        const a = c.yaw + PI / 2 + ((n * 3 + i) % 8) * (PI / 4),
          p = free(this.app, c.x + sin(a) * d, y, c.z + cos(a) * d);
        if (p) return { x: p[0], y: p[1], z: p[2], yaw: a + PI / 2 };
      }
    return { ...AWAY };
  }
  of(id) {
    for (const b of this.l) for (let k = 0; k < 2; k++) if (b.seats[k].who === id && this.room.where(id)?.do === 'battle') return b.sides[k]; // prettier-ignore
    return null;
  }
  show(b) {
    this.shown = b?.key;
    this.hide();
    if (!b) return;
    const { app, at } = this,
      g = (this.group = new THREE.Group());
    g.position.set(at.x, this.side(at, 0, false).y + LIFT, at.z);
    g.rotation.y = at.yaw;
    this.tops = b.seats.map((s) => {
      const m = new RipperMesh(app.R, s.ripper);
      m.whole?.();
      m.root.visible = false;
      g.add(m.root);
      return m;
    });
    this.draw = b.seats.map(() => ({ x: 0, y: 0, z: 0, angle: 0, spin: 0, tiltX: 0, tiltZ: 0, tilt: 0, size: 1 }));
    app.scene.add(g);
    paints(app.R, g);
    // the public bowl is the round one. On any other ground its own bowl stands there: a place puts its own away while app.bowl has something in it
    if (!b.arena || b.arena === 'round') return;
    const q = (this.bowl = new Bowl({ arena: b.arena })),
      { position: p, rotation: r } = app.bowl,
      c = cos(-r.y),
      n = sin(-r.y),
      dx = at.x - p.x,
      dz = at.z - p.z;
    q.root.position.set(dx * c + dz * n, g.position.y - LIFT - p.y, -dx * n + dz * c);
    q.root.rotation.y = at.yaw - r.y;
    app.bowl.add(q.root);
    paints(app.R, q.root);
    this.own = this.folk()?.duel?.bowl?.root;
    if (this.own) this.own.visible = false;
  }
  hide() {
    this.group?.removeFromParent();
    this.group = null;
    for (const m of this.tops || []) m.dispose();
    this.tops = null;
    this.bowl?.root.removeFromParent();
    this.bowl?.dispose();
    this.bowl = null;
    if (this.own) this.own.visible = true;
    this.own = null;
  }
  update(dt, now, me) {
    for (let i = 0; i < this.l.length; i++) {
      const b = this.l[i],
        o = this.flights.get(b.id)?.at(now) || null;
      if (o && o.phase !== b.phase) (b.phase = o.phase), (b.t = 0);
      b.t += dt;
      for (let k = 0; k < 2; k++) {
        const s = b.sides[k],
          is = !o ? (b.phase < 0 ? 'wait' : s.state) : o.phase < PHASE.FIGHT ? 'ready' : o.phase === PHASE.FIGHT ? (b.t < THROW ? 'rip' : 'spin') : o.phase === PHASE.END && o.winner >= 0 ? (o.winner === k ? 'won' : 'lost') : 'spin'; // prettier-ignore
        if (is !== s.state) (s.state = is), (s.t = 0);
        s.t += dt;
      }
      if (!i && this.tops) this.spin(dt, o, hypot(me.x - this.at.x, me.z - this.at.z));
    }
  }
  spin(dt, o, far) {
    const live = !!o && o.phase >= PHASE.FIGHT && far < SIGHT;
    this.group.visible = live;
    if (!live) return;
    for (let k = 0; k < 2; k++) {
      const m = this.tops[k],
        v = o.v[k],
        d = this.draw[k];
      m.root.visible = v.size > 0.01;
      if (!m.root.visible) continue;
      m.root.position.set(v.x, v.y, v.z);
      d.spin = v.spin;
      d.angle = (d.angle + dt * (4 + v.spin * 60)) % (PI * 2);
      d.tiltX = v.tiltX;
      d.tiltZ = v.tiltZ;
      d.tilt = hypot(v.tiltX, v.tiltZ);
      m.pose(d);
      m.update(dt);
      // their shadows stay inside the bowl: from further off nobody sees them
      const close = far < 7;
      for (const q in m.parts) m.parts[q].castShadow = close;
      if (!close) m.sweep.castShadow = false;
    }
  }
  /** can we sit down and watch one of them? */
  near(fit, was) {
    let best = null;
    for (const b of this.l) {
      if (!b.match) continue;
      const { spot: c, sides } = b,
        key = 'w' + b.match,
        f = fit(c.x, sides[0].y, c.z, b.aside ? 1.9 : 3.3, was === key) - 1.2; // friends in the bowl come before anybody who stands round it
      if (f < (best?.f ?? Infinity)) (best = this.offer ||= { id: '', words: 'Watch', f: 0, act: 'watch', wait: false }), (best.id = key), (best.f = f); // prettier-ignore
    }
    return best;
  }
  dispose() {
    this.hide();
    this.l = [];
    this.extras = [];
    this.lent = null; // the people of the place go as well
    this.place.friends = false;
  }
}
