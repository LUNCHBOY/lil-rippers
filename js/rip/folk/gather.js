// Everybody comes to the bowl: a Riplord is waiting there. They leave whatever they do in the middle of their day, walk over, stand round it
// in two or three rows with the small ones in front, and go back to their day when it is over. Runs in node.
//
//   const g = new Gather(day, { lord, now, small(id), free(x, y, z), unseen(id), here })
//                          lord: their id. free: is there room for somebody? unseen: not in the picture. here: already there
//   g.where(id, now, out) -> what day.where gives, or null: they are still (or again) at their day
//   g.end(now)               back to the day, one after the other. g.over(now): the last one is
//
// Two gaps stay open in the rings: one where the Riplord stands, and one opposite, for you.
import { dice, LONG } from './day.js';
import { BABY } from './habits.js';
const { sin, cos, hypot, atan2, abs, min, max, floor, ceil, PI } = Math,
  ROWS = [2.4, 3.1, 3.85, 4.6], // metres from the middle of the bowl
  STEP = 0.72, // so far apart they stand
  LORD = 2.3,
  GAP = 0.44, // radians to each side of the Riplord, and
  AISLE = 0.5, // to each side of the way to the bowl
  LATE = 5, // the last one sets off so many seconds after the first
  FAR = 40, // whoever would walk longer than that was on the way already
  wrap = (a) => a - 2 * PI * Math.round(a / (2 * PI));
/** what they do while they stand there: something else every ten seconds or so, each in their own time */
const GROWN = ['watch', 'idle', 'watch', 'cheer'],
  SMALL = ['cheer', 'watch', 'cheer'],
  WAITS = ['idle', 'stretch', 'idle', 'idle'];
export class Gather {
  constructor(day, { lord, now, small = () => false, free = () => true, unseen = () => false, here = false }) {
    this.day = day;
    this.lord = lord;
    this.on = {};
    this.unseen = unseen;
    const w = day.bowl,
      own = day.post,
      stand = own || this.beside(free);
    this.front = atan2(stand.x - w.x, stand.z - w.z);
    this.spots = this.rows(free);
    this.give(lord, this.put(stand.x, stand.y ?? w.y ?? 0, stand.z, own?.yaw), now, 0.4, here);
    // the baby stays with whoever minds her, and they stay where they are
    const where = {},
      come = day.people.filter((id) => {
        if (id === lord || id === BABY || id === day.minder) return false;
        // who is across the water stays there: no way on foot leads here
        return day.joined((where[id] = { ...day.where(id, now, {}) }), w);
      });
    come.sort((a, b) => !!small(b) - !!small(a) || dice(day.seed, 800, day.people.indexOf(a)) - dice(day.seed, 800, day.people.indexOf(b)));
    const left = [...this.spots];
    come.forEach((id, i) => {
      if (!left.length) return;
      // of the first row that has room the spot that is nearest to them
      const row = left[0].row,
        s = left.filter((q) => q.row === row).reduce((a, b) => (hypot(a.x - where[id].x, a.z - where[id].z) <= hypot(b.x - where[id].x, b.z - where[id].z) ? a : b)); // prettier-ignore
      left.splice(left.indexOf(s), 1);
      this.give(id, this.put(s.x, s.y, s.z), now, 1 + LATE * dice(day.seed, 810, i), here);
      this.on[id].small = small(id);
    });
  }
  /** a place of the day's own, so that its ways lead there */
  put(x, y, z, yaw) {
    const w = this.day.bowl,
      id = `gather ${x.toFixed(2)} ${z.toFixed(2)}`; // the ways to it are kept by name
    this.day.places[id] = { id, tag: 'gather', seat: false, x, y, z, yaw: yaw ?? atan2(w.x - x, w.z - z) };
    return id;
  }
  give(id, place, now, wait, here) {
    this.on[id] = { place, t0: now + wait, way: null, here, n: this.day.people.indexOf(id) + 1 };
  }
  /** no stand for a Riplord in this place: the first one with room */
  beside(free) {
    const w = this.day.bowl,
      yaw = (w.yaw || 0) + PI / 2;
    for (let i = 0; i < 12; i++) {
      const a = yaw + ((i % 2 ? 1 : -1) * ceil(i / 2) * PI) / 6,
        x = w.x + sin(a) * LORD,
        z = w.z + cos(a) * LORD;
      if (free(x, w.y || 0, z)) return { x, y: w.y || 0, z };
    }
    return { x: w.x + sin(yaw) * LORD, y: w.y || 0, z: w.z + cos(yaw) * LORD };
  }
  rows(free) {
    const w = this.day.bowl,
      y = w.y || 0,
      seats = Object.values(this.day.places).filter((p) => p.seat),
      // the baby toddles about in front of whoever minds her
      nurse = this.day.minder && this.day.places[this.day.tracks[this.day.minder][0].place],
      out = [];
    ROWS.forEach((r, row) => {
      const n = floor((2 * PI * r) / STEP);
      for (let i = 0; i < n; i++) {
        // every second row looks through between two heads
        const a = this.front + ((i + (row % 2 ? 0.5 : 0)) / n) * 2 * PI,
          off = wrap(a - this.front),
          x = w.x + sin(a) * r,
          z = w.z + cos(a) * r;
        if (abs(off) < GAP + 0.2 * (row === 0) || PI - abs(off) < AISLE || !free(x, y, z)) continue;
        if (seats.some((p) => hypot(p.x - x, p.z - z) < (p === nurse ? 1.2 : 0.5))) continue;
        // they get there without climbing over anything
        const at = [x, y, z];
        if (this.day.paths.points.length > 1 && !this.day.paths.points.some((p) => hypot(p[0] - x, p[2] - z) < 5 && abs(p[1] - y) < 0.6 && this.day.clear(at, p))) continue; // prettier-ignore
        out.push({ x, y, z, row });
      }
    });
    return out;
  }
  /** from where they are now to a place. null while they are on stairs: a moment later then */
  path(id, now, to) {
    const { day } = this,
      o = day.where(id, now, {}),
      from = o.walk ? 'from-' + id : o.place.id;
    if (o.walk) {
      if (!day.paths.points.some((p) => abs(p[1] - o.y) < 0.3)) return null;
      day.places[from] = { id: from, tag: 'from', seat: false, x: o.x, y: o.y, z: o.z, yaw: o.yaw };
      day.routes.delete(from + '>' + to);
    }
    return this.timed(id, from, to);
  }
  timed(id, from, to) {
    const { day } = this,
      r = day.route(from, to),
      [walk, quick] = day.h.pace[id] || day.h.pace.any;
    return { r, from: day.places[from], to: day.places[to], span: r.len / (this.on[id].small ? quick : walk * 1.15) + 0.5, run: !!this.on[id].small }; // prettier-ignore
  }
  where(id, now, o = {}) {
    const g = this.on[id];
    if (!g || (now < g.t0 && !g.here)) return null;
    if (g.back) return this.home(id, g, now, o);
    if (!g.way && !g.here) {
      if (!(g.way = this.path(id, now, g.place))) return (g.t0 = now + 1), null;
      // from the other end of a long place, and nobody sees it
      g.t0 = now - (this.unseen(id) ? max(0, g.way.span - FAR) : 0);
    }
    const t = now - g.t0;
    if (!g.here && t < g.way.span) return this.walk(g.way, t, o);
    return this.stand(id, g, this.day.places[g.place], g.here ? t + 60 : t - g.way.span, o);
  }
  stand(id, g, p, t, o) {
    const long = 8 + 5 * dice(this.day.seed, 820, g.n),
      k = floor(t / long),
      l = id === this.lord ? WAITS : g.small ? SMALL : GROWN;
    this.at(p, l[floor(dice(this.day.seed, 830 + g.n, k) * l.length)], t - k * long, o);
    o.left = (k + 1) * long - t;
    return o;
  }
  at(p, act, t, o) {
    Object.assign(o, { place: p, act, stop: HERE, walk: false, run: false, speed: 0, t, left: 9, goes: false, to: null, x: p.x, y: p.y || 0, z: p.z, yaw: p.yaw }); // prettier-ignore
    return o;
  }
  walk({ r, from, to, span, run }, t, o) {
    const soft = min(0.45, 0.6 / span),
      u = min(1, t / span),
      e = u < soft ? (u * u) / (2 * soft) : u > 1 - soft ? 1 - soft - ((1 - u) * (1 - u)) / (2 * soft) : u - soft / 2;
    Object.assign(o, { place: from, act: 'walk', stop: HERE, walk: true, run, t, left: span - t, goes: false, to, yaw: o.yaw ?? to.yaw }); // prettier-ignore
    this.day.along(r, (e / (1 - soft)) * r.len, o);
    o.speed = r.len / span;
    const turn = max(0, 1 - o.left / 0.55);
    if (turn > 0) o.yaw = wrap(o.yaw + wrap(to.yaw - o.yaw) * turn * turn * (3 - 2 * turn));
    return o;
  }
  /** it is over. They go to where their day has them soon, and wait there until it does */
  end(now) {
    if (this.ends) return;
    this.ends = now;
    for (const id in this.on) {
      const g = this.on[id];
      if (now < g.t0 && !g.here) delete this.on[id];
      // whoever is still coming gets there first
      else g.back = { t0: max(now + 0.5 + LATE * dice(this.day.seed, 840, g.n), g.here ? 0 : g.t0 + g.way.span + 0.5) };
    }
  }
  /** straight into the day: nobody sees them */
  skip(id) {
    if (this.ends) delete this.on[id];
  }
  over() {
    for (const _ in this.on) return false;
    return true;
  }
  home(id, g, now, o) {
    const b = g.back,
      { day } = this;
    if (now < b.t0) {
      const t = now - g.t0;
      if (!g.here && t < g.way.span) return this.walk(g.way, t, o);
      return this.stand(id, g, day.places[g.place], g.here ? t + 60 : t - g.way.span, o);
    }
    if (!b.way) {
      const l = day.tracks[id],
        zero = floor(b.t0 / LONG) * LONG;
      for (let turn = 0; turn < 2 && !b.way; turn++)
        for (const s of l) {
          const w = this.timed(id, g.place, s.place),
            base = zero + turn * LONG;
          if (base + s.t1 < b.t0 + w.span + 2) continue;
          b.way = w;
          b.act = s.act;
          b.t1 = max(b.t0 + w.span, base + s.t0);
          break;
        }
    }
    if (now >= b.t1) return delete this.on[id], null;
    const t = now - b.t0;
    if (t < b.way.span) return this.walk(b.way, t, o);
    this.at(b.way.to, b.act === 'duel' || b.act === 'chat' ? 'idle' : b.act, t - b.way.span, o);
    return o;
  }
}
const HERE = {};
