// The camera inside a house: the engine's own rig, lent other numbers for as long as it works out one picture. Closer and a little
// wider, so that it goes through a door behind you. How much depends on how high the ceiling is: under a tall roof it hangs back.
//   lend(k, () => rig.update(dt, s))      k: 0 outside .. 1 in a small room. Afterwards the numbers are what they were
import { T } from '../../tuning.js';
import { sized } from '../../camrig.js'; // T.camera too
/** the numbers in a small room, instead of the ones for outside (T.camera) */
export const SMALL = {
  dist: 1.95,
  high: 1.42,
  side: 0,
  fov: 73,
  sprintFov: 2.5,
  radius: 0.15,
  open: 0.75,
  uphill: 0.15,
  foresee: 0.36,
  easeOut: 0.28,
  rise: 0.14,
};
const NAMES = Object.keys(SMALL),
  was = new Float64Array(NAMES.length);
export function lend(k, f) {
  const C = T.camera;
  if (!(k > 0)) return f();
  for (let i = 0; i < NAMES.length; i++) {
    const n = NAMES[i];
    was[i] = C[n];
    C[n] += (SMALL[n] - C[n]) * k;
  }
  try {
    return f();
  } finally {
    for (let i = 0; i < NAMES.length; i++) C[NAMES[i]] = was[i];
  }
}
/** how small a room is by its height: 3 m is a small one, from 5.5 m on there is room to hang back a little further */
export const small = (up) => 1 - 0.35 * Math.min(1, Math.max(0, (up - 3.2) / 2.3));
/** metres from the feet to the ceiling: the lowest of over the head, over both shoulders and where you will be in a moment */
export function headroom(phys, p, yaw, most = 7) {
  const s = Math.sin(yaw) * 0.45,
    c = Math.cos(yaw) * 0.45,
    over = (x, z) => 0.5 + phys.ray(p.x + x, p.y + 0.5, p.z + z, 0, 1, 0, most, phys.now || 0, 0.02, 'view');
  let up = over(0, 0);
  for (let i = 0; i < 4; i++) {
    const x = i === 0 ? c : i === 1 ? -c : p.vx * (i - 1) * 0.2,
      z = i === 0 ? -s : i === 1 ? s : p.vz * (i - 1) * 0.2,
      h = over(x, z);
    // less than that is a table or the edge of a door that is not over you
    if (h > 1.1) up = Math.min(up, h);
  }
  return up;
}
/**
 * Under a slope the camera hangs lower than the shoulder, or there is no room for it at all. up: metres from the feet to the ceiling over
 * the head. -> how low, in the rig's own measure (s.low: 1 is somebody who crouches)
 */
export function stoop(up, tall, k) {
  const z = sized(tall).up,
    high = (T.camera.high + (SMALL.high - T.camera.high) * k) * z;
  return Math.max(0, high - Math.max(0.55, up - 0.5)) / (0.28 * z);
}
/** for the rig's `sight`: a ceiling is over the picture, not in front of you. The camera itself still stays out of it (`near`) */
export const under = (hit) => {
  if (hit.ny < -0.3 && hit.d < 0.17) hit.d = 0.17;
  return hit;
};
