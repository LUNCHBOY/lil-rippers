// How the shapes move: small shared functions for Mark.move. Nothing here makes anything new. EYE is set once a frame by index.js.
import { THREE } from '../../render.js';
import { lerp } from '../../util.js';
import { floorAt } from './marks.js';
export const EYE = new THREE.Vector3();
const A = new THREE.Vector3(),
  B = new THREE.Vector3();
export const out = (a) => 1 - (1 - a) ** 3;
/** the flash at the clash: there at once, then it goes hollow */
export const hollow = (m, a) => {
  m.grow = lerp(0.86, 1, out(Math.min(1, a * 3)));
  m.dry = a < 0.12 ? 0 : (a - 0.12) / 0.88;
};
/** a ring that runs out and gets thin. x0: from, x1: how thick at first */
export const wave = (m, a) => {
  m.grow = lerp(m.x0 || 0.2, 1, out(a));
  m.k0 = ((m.x1 || 0.22) * (1 - a) ** 1.3 + 0.006) * m.grow;
  m.alpha = 1 - a * a;
};
/** the other way: closes in */
export const shut = (m, a) => {
  m.grow = 1 - out(a) * 0.82;
  m.k0 = (m.x1 || 0.14) * m.grow;
};
/** a spark: flies the way it points, falls, gets short. x0: how long, x1: how wide, x2: how much of its speed is left after a second */
export const spark = (m, a, dt) => {
  if (dt > 0) {
    m.vel.multiplyScalar((m.x2 || 0.02) ** dt);
    m.vel.y -= 7 * dt;
    m.p.addScaledVector(m.vel, dt);
    const y = floorAt(m.p.x, m.p.z) + 0.01;
    if (m.p.y < y && y > -0.5) {
      m.p.y = y;
      m.vel.y *= -0.45;
    }
  }
  aim(m, m.x0 * (1 - a) ** 0.7, m.x1 * (1 - a * a));
};
/** turns a mark so that +u is the way it flies, its flat side to the eye */
export const aim = (m, l, w) => {
  A.copy(m.vel);
  const v = A.length() || 1;
  A.multiplyScalar(l / v);
  B.subVectors(EYE, m.p).cross(A);
  B.multiplyScalar(w / (B.length() || 1));
  m.u.copy(A);
  m.v.copy(B);
};
/** a chip: tumbles and bounces. x0: its size, x1: how fast it turns */
export const chip = (m, a, dt) => {
  m.vel.y -= 6.5 * dt;
  m.p.addScaledVector(m.vel, dt);
  const y = floorAt(m.p.x, m.p.z) + 0.02;
  if (m.p.y < y && y > -0.5) {
    m.p.y = y;
    m.vel.y *= -0.4;
    m.vel.x *= 0.7;
    m.vel.z *= 0.7;
    m.x1 *= 0.6;
  }
  m.turn += m.x1 * dt;
  m.wide = 0.35 + 0.65 * Math.abs(Math.cos(m.turn * 1.3));
  m.size = m.x0 * (a < 0.7 ? 1 : (1 - a) / 0.3);
};
/** a stroke that dries up where it is */
export const dryup = (m, a) => {
  m.dry = a < 0.2 ? 0 : ((a - 0.2) / 0.8) * 1.95;
};
/** a slash: drawn across in a moment, then eaten from where it began */
export const slash = (m, a) => {
  m.grow = Math.min(1.1, 0.25 + a * 5);
  m.dry = a < 0.3 ? 0 : ((a - 0.3) / 0.7) * 1.05;
};
/** a drawn shape: pops past its size, stands, shrinks. x0: its size */
export const pop = (m, a) => {
  const g = a < 0.16 ? lerp(0.5, 1.18, a / 0.16) : a < 0.3 ? lerp(1.18, 1, (a - 0.16) / 0.14) : 1;
  m.size = m.x0 * g * (a > 0.8 ? 1 - ((a - 0.8) / 0.2) ** 2 : 1);
};
