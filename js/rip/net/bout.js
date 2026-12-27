// The two in the bowl, for friends who walk about near it: where both Lil Rippers are, ten times a second, in 30 bytes. One of the two who
// battle sends it, whoever they battle. Nobody works out a battle they are not in. No page in here: tests run it.
//
//   putBout(place, battle, view(seat), now) -> bytes     battle: { phase, winner }. view: what a battle draws, x y z spin tiltX tiltZ size r
//   getBout(bytes, out) -> { place, t, phase, winner, v: [{ x y z vx vz spin tiltX tiltZ size }, ..] }     throws Bad
//   const f = new Flight()   f.add(bout, now)   f.at(now) -> { phase, winner, v } | null      a little in the past, on a curve through what came
import { KIND, Bad } from './wire.js';
import { later, placeNo, placeOf } from './stroll.js';
export const EVERY = 0.1; // seconds
const HEAD = 6,
  ONE = 12,
  MM = 1000,
  FAST = 10, // steps in a metre a second: up to 12
  LEAN = 90,
  BACK = 190, // ms: nearly two packets
  GONE = 700, // so long the last one still counts
  KEYS = ['x', 'y', 'z', 'spin', 'tiltX', 'tiltZ', 'size'];
const i16 = (v) => Math.max(-32767, Math.min(32767, Math.round(v || 0))),
  i8 = (v) => Math.max(-127, Math.min(127, Math.round(v || 0))),
  u8 = (v) => Math.max(0, Math.min(255, Math.round(v || 0)));
export const SIZE = HEAD + 2 * ONE;
export function putBout(place, battle, view, now) {
  const a = new Uint8Array(SIZE),
    d = new DataView(a.buffer);
  a[0] = KIND.BOWL;
  a[1] = placeNo(place);
  d.setUint16(2, Math.floor(now) & 65535);
  a[4] = battle.phase;
  a[5] = 1 + (battle.winner ?? -1);
  for (let i = 0; i < 2; i++) {
    const v = view(i),
      r = v.r || v,
      o = HEAD + i * ONE;
    d.setInt16(o, i16(v.x * MM));
    d.setInt16(o + 2, i16(v.y * MM));
    d.setInt16(o + 4, i16(v.z * MM));
    d.setInt8(o + 6, i8((r.vx || 0) * FAST));
    d.setInt8(o + 7, i8((r.vz || 0) * FAST));
    a[o + 8] = u8(v.spin * 200);
    d.setInt8(o + 9, i8(v.tiltX * LEAN));
    d.setInt8(o + 10, i8(v.tiltZ * LEAN));
    a[o + 11] = u8(v.size * 200);
  }
  return a;
}
export function getBout(a, out = {}) {
  if (a.length !== SIZE || !placeOf(a[1]) || a[4] > 4 || a[5] > 2) throw new Bad('bout');
  const d = new DataView(a.buffer, a.byteOffset, a.byteLength);
  out.place = placeOf(a[1]);
  out.t = d.getUint16(2);
  out.phase = a[4];
  out.winner = a[5] - 1;
  out.v ||= [{}, {}];
  for (let i = 0; i < 2; i++) {
    const v = out.v[i],
      o = HEAD + i * ONE;
    v.x = d.getInt16(o) / MM;
    v.y = d.getInt16(o + 2) / MM;
    v.z = d.getInt16(o + 4) / MM;
    v.vx = d.getInt8(o + 6) / FAST;
    v.vz = d.getInt8(o + 7) / FAST;
    v.spin = a[o + 8] / 200;
    v.tiltX = d.getInt8(o + 9) / LEAN;
    v.tiltZ = d.getInt8(o + 10) / LEAN;
    v.size = a[o + 11] / 200;
  }
  return out;
}
const copy = (q, s) => {
  q.phase = s.phase;
  q.winner = s.winner;
  for (let i = 0; i < 2; i++) Object.assign(q.v[i], s.v[i]);
  return q;
};
export class Flight {
  constructor() {
    this.l = [];
    this.pool = [];
    this.off = null;
    this.heard = -1e9;
    this.out = { phase: 0, winner: -1, v: [{}, {}] };
  }
  add(s, now) {
    const { l } = this,
      last = l.length ? l[l.length - 1] : null;
    let { t } = s;
    if (last) {
      const d = later(s.t, last.t);
      if (now - this.heard > 3000) {
        while (l.length) this.pool.push(l.pop());
        this.off = null;
      } else if (d <= 0) return;
      else t = last.t + d;
    }
    this.heard = now;
    this.off = this.off === null ? now - t : Math.min(this.off + 0.5, now - t);
    const q = copy(this.pool.pop() || { v: [{}, {}] }, s);
    q.t = t;
    l.push(q);
    if (l.length > 12) this.pool.push(l.shift());
  }
  at(now) {
    const { l, out } = this;
    if (!l.length || now - this.heard > GONE) return null;
    const t = now - this.off - BACK;
    while (l.length > 2 && l[1].t <= t) this.pool.push(l.shift());
    const a = l[0],
      b = l.length > 1 ? l[1] : a,
      h = (b.t - a.t) / 1000,
      k = h > 0 ? Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))) : 1,
      n = k < 1 ? a : b;
    out.phase = n.phase;
    out.winner = n.winner;
    // the curve that has the right speed at both ends
    const k2 = k * k,
      k3 = k2 * k,
      p1 = (k3 - 2 * k2 + k) * h,
      p2 = (k3 - k2) * h,
      q = 3 * k2 - 2 * k3;
    for (let i = 0; i < 2; i++) {
      const v = a.v[i],
        w = b.v[i],
        o = out.v[i],
        // put somewhere else for a new round: nothing slides there
        cut = Math.abs(w.x - v.x) + Math.abs(w.z - v.z) > 2.4 || (v.size < 0.05 && w.size > 0.05);
      for (const f of KEYS) o[f] = cut ? n.v[i][f] : v[f] + (w[f] - v[f]) * k;
      if (cut) continue;
      o.x = v.x + (w.x - v.x) * q + v.vx * p1 + w.vx * p2;
      o.z = v.z + (w.z - v.z) * q + v.vz * p1 + w.vz * p2;
    }
    return out;
  }
}
