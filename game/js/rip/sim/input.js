// What a Big Ripper did in one tick: buttons and a stick, in 4 bytes. The stick is in bowl coordinates (x right, z towards seat 1), whole
// numbers -127..127. Everything the battle knows about a person comes through here, so a match can be played again from inputs alone.
import { BTN } from '../words.js';
export { BTN };
export const BYTES = 4;
export const NONE = Object.freeze({ b: 0, x: 0, z: 0 });
const q = (v) => Math.max(-127, Math.min(127, Math.round((+v || 0) * 127))) + 0;
/** from { b, x, z } with x z in -1..1 (or { rip, dash, guard, special, shout }) to steps. Do it BEFORE this computer's own battle sees it */
export function packInput(o) {
  let b = o.b | 0;
  if (o.rip) b |= BTN.RIP;
  if (o.dash) b |= BTN.DASH;
  if (o.guard) b |= BTN.GUARD;
  if (o.special) b |= BTN.SPECIAL;
  if (o.shout) b |= BTN.SHOUT;
  let x = +o.x || 0,
    z = +o.z || 0;
  const l = Math.sqrt(x * x + z * z);
  if (l > 1) {
    x /= l;
    z /= l;
  }
  return { b: b & 63, x: q(x), z: q(z) };
}
export function writeInput(v, at, i) {
  v.setUint16(at, i.b);
  v.setInt8(at + 2, i.x);
  v.setInt8(at + 3, i.z);
  return at + BYTES;
}
export const readInput = (v, at) => ({
  b: v.getUint16(at) & 63,
  x: Math.max(-127, v.getInt8(at + 2)),
  z: Math.max(-127, v.getInt8(at + 3)),
});
export const sameInput = (a, b) => a.b === b.b && a.x === b.x && a.z === b.z;
