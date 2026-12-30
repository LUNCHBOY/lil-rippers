// What the ground of an arena does by itself: the volcano, and the posts. When, says arena/clock.js; where, arena/shape.js.
// The same for both of them, always. Nothing here costs health.
import { pops } from '../arena/clock.js';
import { jump } from './body.js';
import { RIPPER } from '../words.js';
import { sqrt, max, cos, sin, round } from '../../sim/dmath.js';
const HZ = 60,
  P = {};
const free = (r) => r.alive && r.ground && !r.stuck && !r.hold && !r.ghost && !r.gone;
/** once a tick, before anybody moves */
export function floorActs(B) {
  const Q = B.land.pop,
    t = B.floorT;
  if (!Q) return;
  // told in time to get away
  if (t % (Q.every * HZ) === round((Q.every - Q.warn) * HZ)) B.emit(null, 'floor', { id: 'soon', x: 0, z: 0 });
  if (!pops(B.land, t, P).now) return;
  B.emit(null, 'floor', { id: 'pop', x: 0, z: 0 });
  for (const r of B.rippers) {
    const d = sqrt(r.x * r.x + r.z * r.z);
    if (d > Q.r || !free(r) || r.rush) continue;
    const nx = d > 0.02 ? r.x / d : cos(r.angle),
      nz = d > 0.02 ? r.z / d : sin(r.angle);
    r.dashT = r.dashW = r.guardT = 0;
    r.vx = r.vx * 0.5 + nx * Q.out;
    r.vz = r.vz * 0.5 + nz * Q.out;
    jump(r, Q.throws);
  }
}
/** after everybody moved: nobody stands in a post, and whoever runs into one comes off it faster than they went in */
export function posts(B) {
  const Q = B.land.pins;
  if (!Q || B.resting) return;
  for (const r of B.rippers) {
    if (!r.alive || r.stuck || r.ghost || r.gone || r.y > B.land.y(r.x, r.z) + Q.high) continue;
    const far = Q.r + RIPPER.r * r.size;
    for (const p of Q.at) {
      const x = r.x - p.x,
        z = r.z - p.z,
        dd = x * x + z * z;
      if (dd >= far * far) continue;
      const d = sqrt(dd),
        nx = d > 1e-4 ? x / d : 1,
        nz = d > 1e-4 ? z / d : 0,
        v = r.vx * nx + r.vz * nz;
      r.x = p.x + nx * far;
      r.z = p.z + nz * far;
      if (v >= 0 || r.hold) continue;
      const off = max(Q.least, -v * Q.spring);
      r.vx += nx * (off - v);
      r.vz += nz * (off - v);
      r.dashT = 0;
      if (r.rush) B.end(r, 'rush');
      B.emit(r, 'floor', { id: 'post', x: p.x, z: p.z, nx, nz, force: off });
    }
  }
}
