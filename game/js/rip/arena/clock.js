// The volcano throws whoever sits in its crater. When follows from one number, how long they have been fighting (battle.floorT, in ticks), so it is no
// state of its own: the simulation, the drawing and the computer players all ask here, and what you see is what happens. Pure.
//   pops(S, t)     { soon 0..1 it rumbles, up 0..1 how far its floor is up, now: true in the very tick it throws }
import { clamp, floor } from '../../sim/dmath.js';
const HZ = 60;
export function pops(S, t, out = {}) {
  const Q = S.pop,
    // it throws at the end of every turn. The first ticks after that its floor is still up
    k = Q ? t - floor(t / (Q.every * HZ)) * Q.every * HZ : 0;
  out.now = !!Q && t > 1 && k === 0;
  out.soon = Q ? clamp(1 - (Q.every * HZ - k) / (Q.warn * HZ)) : 0;
  out.up = Q && t >= Q.every * HZ ? clamp(1 - k / 24) : 0;
  return out;
}
