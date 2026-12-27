// The alley's cat goes from one of its places to the next, always a little before the child who is after it. Runs in node.
//
//   const c = new CatDay(day, 'p07')      c.where(t, out) -> { x, y, z, yaw, run, d }
//     run: 0 sits .. 1 at full speed      d: metres since it set off, the legs go by that
import { LONG } from './day.js';
const { sin, cos, max, min } = Math,
  SPEED = 2.6,
  RAMP = 0.45, // seconds to full speed, and to a stop
  AHEAD = 1.4; // seconds before the child
export class CatDay {
  constructor(day, child) {
    this.day = day;
    const all = ['stairs-foot', 'hall-left', 'hall-right'].filter((p) => day.places[p]),
      track = day.tracks[child] || [],
      l = [];
    // [when it is there, where, how long before that it has to be off: always before the child]
    track.forEach((s, i) => {
      if (s.act !== 'cat' || s.t0 > LONG - 25) return;
      const q = track[i - 1];
      l.push([s.t0 - AHEAD, s.place, q?.act === 'cat' ? s.t0 - AHEAD - q.t1 + 0.5 : 0]);
    });
    // nobody after it: from place to place all the same
    if (l.length < 2) for (let i = 0; i < LONG / 60 && all.length; i++) l[i] = [i * 60 + 20, all[i % all.length], 0];
    this.stops = l;
  }
  /** it sits a step in front of where the child will squat */
  spot(place) {
    const p = this.day.places[place],
      a = p.yaw + (this.day.h.cats?.[place] || 0);
    return { x: p.x + sin(a) * 0.78, y: p.y || 0, z: p.z + cos(a) * 0.78, yaw: a + 2.6 };
  }
  where(time, o = {}) {
    const l = this.stops;
    if (!l.length) return null;
    const t = ((time % LONG) + LONG) % LONG;
    let i = l.length - 1;
    for (let k = 0; k < l.length; k++)
      if (l[k][0] > t) {
        i = k - 1;
        break;
      }
    // the first stop can begin a moment before the day does
    if (t >= l[0][0] + LONG) i = 0;
    const a = l[(i + l.length) % l.length],
      b = l[(i + 1) % l.length],
      at = this.spot(a[1]);
    o.x = at.x;
    o.y = at.y;
    o.z = at.z;
    o.yaw = at.yaw;
    o.run = 0;
    if (a[1] === b[1]) return o;
    const r = this.day.route(a[1], b[1]),
      left = (((b[0] - t) % LONG) + LONG) % LONG,
      ramp = min(RAMP, r.len / SPEED),
      long = max(r.len / SPEED + ramp, b[2]);
    if (left > long) return o;
    // from its spot onto the way, along it, and onto the next spot
    const gone = long - left,
      fast = r.len / (long - ramp),
      half = fast / 2 / ramp,
      d = gone < ramp ? half * gone * gone : left < ramp ? r.len - half * left * left : fast * (gone - ramp / 2),
      to = this.spot(b[1]),
      in_ = max(0, 1 - d / 2),
      out = max(0, 1 - (r.len - d) / 2),
      w = {};
    this.day.along(r, d, w);
    const s0 = r.pts[0],
      s1 = r.pts[r.pts.length - 1];
    o.x = w.x + (at.x - s0[0]) * in_ + (to.x - s1[0]) * out;
    o.y = w.y;
    o.z = w.z + (at.z - s0[2]) * in_ + (to.z - s1[2]) * out;
    o.yaw = w.yaw;
    o.run = min(1, gone / ramp, left / ramp);
    o.d = d;
    return o;
  }
}
