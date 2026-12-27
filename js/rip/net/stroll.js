// Where somebody is who walks about, as a few bytes, and where they are now, worked out from what has arrived. No page in here: tests run it.
//
//   putStroll(place, me, now, slow) -> bytes  me: { x y z yaw vx vz move way }, the same that Walker draws. now: ms of our own clock
//                                             slow: for somebody far away, who gets only every third one
//   getStroll(bytes, out) -> { place, t, x, .. }    throws Bad for anything that cannot be meant
//   const t = new Trail()                     one for each friend
//   t.add(stroll, now)                        in the order they arrive: a late one is dropped. The stroll is copied
//   t.at(now, out) -> true | false            fills out, a little in the past, so that there is always one before and one after it
//   t.jumped                                  they were put somewhere else: nothing may slide there
import { KIND, Bad } from './wire.js';
import { PLACES } from '../screens.js';
const IDS = Object.keys(PLACES),
  HEAD = 16,
  CM = 50, // steps in a metre. It reaches 655 m
  SPEED = 6, // and in a metre a second: up to 21
  WAY = 10, // numbers a move brings along at most (roam/walker.js)
  MOVES = 8,
  SLOW = 0x80,
  TURN = Math.PI * 2,
  BACK = 120, // ms in the past they are drawn: two packets, and a little for the way
  FAR = 330, // and with a third of the packets
  AHEAD = 180, // so long they go on by themselves when nothing comes
  KEEP = 20,
  LEAP = 3.5; // metres between two packets nobody can run
const i16 = (v) => Math.max(-32767, Math.min(32767, Math.round(v))),
  i8 = (v) => Math.max(-127, Math.min(127, Math.round(v)));
export const placeNo = (id) => IDS.indexOf(id),
  placeOf = (n) => IDS[n];
export function putStroll(place, me, now, slow = false) {
  const way = me.way?.length <= WAY ? me.way : null,
    n = way?.length || 0,
    a = new Uint8Array(HEAD + 4 * n),
    v = new DataView(a.buffer);
  a[0] = KIND.WALK;
  a[1] = IDS.indexOf(place);
  v.setUint16(2, Math.floor(now) & 65535);
  v.setInt16(4, i16(me.x * CM));
  v.setInt16(6, i16(me.y * CM));
  v.setInt16(8, i16(me.z * CM));
  v.setUint16(10, Math.round((((me.yaw % TURN) + TURN) % TURN) * (65535 / TURN)));
  v.setInt8(12, i8((me.vx || 0) * SPEED));
  v.setInt8(13, i8((me.vz || 0) * SPEED));
  a[14] = (me.move || 0) | (slow ? SLOW : 0);
  a[15] = n;
  for (let i = 0; i < n; i++) v.setFloat32(HEAD + 4 * i, way[i]);
  return a;
}
export function getStroll(a, o = {}) {
  const move = a[14] & ~SLOW;
  if (a.length < HEAD || a[15] > WAY || a.length !== HEAD + 4 * a[15]) throw new Bad('stroll');
  if (a[1] >= IDS.length || move > MOVES) throw new Bad('stroll');
  const v = new DataView(a.buffer, a.byteOffset, a.byteLength),
    way = a[15] ? Array.from({ length: a[15] }, (_, i) => v.getFloat32(HEAD + 4 * i)) : null;
  if (way?.some((n) => !(Math.abs(n) < 2000))) throw new Bad('stroll');
  o.place = IDS[a[1]];
  o.t = v.getUint16(2);
  o.x = v.getInt16(4) / CM;
  o.y = v.getInt16(6) / CM;
  o.z = v.getInt16(8) / CM;
  o.yaw = v.getUint16(10) * (TURN / 65535);
  o.vx = v.getInt8(12) / SPEED;
  o.vz = v.getInt8(13) / SPEED;
  o.move = move;
  o.slow = a[14] >= SLOW;
  o.way = way;
  return o;
}
const turn = (a, b) => a + (((((b - a) % TURN) + TURN * 1.5) % TURN) - Math.PI);
/** sixteen bits of a clock go round once a minute. The nearest reading is the one that is meant: how much later than `last` */
export const later = (t, last) => ((((t - last) & 65535) + 32768) & 65535) - 32768;
export class Trail {
  constructor() {
    this.l = []; // oldest first
    this.pool = [];
    this.off = null; // our clock less theirs, for the quickest packet of late
    this.back = BACK;
    this.heard = -1e9;
    this.jumped = true;
  }
  clear() {
    while (this.l.length) this.pool.push(this.l.pop());
    this.off = null;
    this.jumped = true;
  }
  add(s, now) {
    const { l } = this,
      last = l.length ? l[l.length - 1] : null;
    let { t } = s;
    if (last) {
      const d = later(s.t, last.t);
      if (d <= 0 && now - this.heard < 5000) return;
      t = last.t + d;
      if (now - this.heard > 5000 || s.place !== last.place || Math.hypot(s.x - last.x, s.y - last.y, s.z - last.z) > LEAP * (s.slow ? 2 : 1)) this.clear(); // prettier-ignore
    }
    this.heard = now;
    this.place = s.place;
    // the quickest one counts, and is slowly forgotten: the way may have become longer
    this.off = this.off === null ? now - t : Math.min(this.off + 0.5, now - t);
    const q = this.pool.pop() || {};
    Object.assign(q, s);
    q.t = t;
    l.push(q);
    if (l.length > KEEP) this.pool.push(l.shift());
  }
  at(now, o) {
    const { l } = this;
    if (!l.length) return false;
    // further back when they come seldom, and never there at once: that would be a jerk
    const want = l[l.length - 1].slow ? FAR : BACK,
      dt = Math.min(100, now - (this.was ?? now));
    this.was = now;
    this.back += Math.max(-dt * 0.25, Math.min(dt * 0.25, want - this.back));
    const t = now - this.off - this.back;
    while (l.length > 2 && l[1].t <= t) this.pool.push(l.shift());
    const a = l[0],
      b = l.length > 1 ? l[1] : null,
      n = b && b.t <= t ? b : a;
    if (b && t > a.t && t < b.t) {
      const k = (t - a.t) / (b.t - a.t);
      o.x = a.x + (b.x - a.x) * k;
      o.y = a.y + (b.y - a.y) * k;
      o.z = a.z + (b.z - a.z) * k;
      o.vx = a.vx + (b.vx - a.vx) * k;
      o.vz = a.vz + (b.vz - a.vz) * k;
      o.yaw = turn(a.yaw, a.yaw + (turn(a.yaw, b.yaw) - a.yaw) * k);
    } else {
      // only on their feet: whoever jumps would fly on through a wall
      const s = n.move ? 0 : Math.max(0, Math.min(AHEAD, t - n.t)) / 1000;
      o.x = n.x + n.vx * s;
      o.y = n.y;
      o.z = n.z + n.vz * s;
      o.yaw = n.yaw;
      const still = t - n.t > AHEAD && !n.move;
      o.vx = still ? 0 : n.vx;
      o.vz = still ? 0 : n.vz;
    }
    o.move = n.move;
    o.way = n.way;
    return true;
  }
}
