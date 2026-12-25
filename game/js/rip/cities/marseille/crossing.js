// The little ferry: to and fro between the quays all day, whether anybody sits in it or not. Pure, so that a test can wait for it.
import { FERRY } from './plan.js';
const { sin } = Math,
  LONG = 11, // seconds from quay to quay
  STAY = 7, // seconds it waits there
  SOON = 1.4; // seconds until it goes once somebody has sat down
/** s: { x, y, z, yaw, .. } of the ride. side 0: at the north quay, 1: at the south quay. go: 0..1 on its way */
export const start = () => ({ side: 0, wait: STAY, go: 0, speed: 0 });
export function sail(q, s, dt, t) {
  if (q.wait > 0) (q.wait -= dt), (q.speed = 0);
  else {
    q.go += dt / LONG;
    if (q.go >= 1) (q.go = 0), (q.side = 1 - q.side), (q.wait = STAY), (q.speed = 0);
  }
  const k = q.go * q.go * (3 - 2 * q.go),
    u = q.side ? 1 - k : k,
    was = s.z;
  s.x = FERRY.x;
  s.z = FERRY.z0 + (FERRY.z1 - FERRY.z0) * u;
  s.yaw = 0;
  if (dt > 0) q.speed = (s.z - was) / dt / 1.8;
  s.y = FERRY.y + 0.018 * sin(t * 1.3);
  s.roll = 0.012 * sin(t * 0.9);
  s.pitch = 0.008 * sin(t * 1.1) + 0.012 * q.speed;
}
/** somebody is in: do not let them wait */
export const aboard = (q) => (q.wait = q.wait > 0 ? Math.min(q.wait, SOON) : q.wait);
/** somebody rings at quay 0 or 1: it comes at once. false: it lies there already */
export const call = (q, side) => {
  if (q.wait > 0 && q.side === side) return false;
  if (q.wait > 0) q.wait = 0.3;
  return true;
};
/** where one steps ashore, null: on the water */
export const ashore = (q) => (q.wait > 0 || q.go < 0.02 ? (q.side ? [FERRY.x, 0, 14.0, 0] : [FERRY.x, 0, -10.1, Math.PI]) : null);
