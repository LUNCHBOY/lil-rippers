// What goes over the fast, unreliable channel, byte by byte, and how a saved moment travels. Everything read here comes from another
// computer: every read checks its bounds and throws, and a bad packet is dropped whole by whoever called us.
import { Writer, Reader, Bad } from '../../net/wire.js';
export { Bad };
export const PROTO = 6; // change this when anything here or in the room's messages changes meaning
export const KIND = { INPUT: 0x49, VIA: 0x56, WALK: 0x57, BOWL: 0x42 };
export const RUN = 64; // most ticks in one packet
const MASK = 63; // six buttons. The top bit says: the same again
/** a tick is three bytes when something changed, and a run of equal ticks is one */
export function putRun(w, at, from, to) {
  w.num(from);
  w.num(to - from + 1);
  let a = null,
    run = 0; // place of the byte that counts
  for (let t = from; t <= to; t++) {
    const i = at(t);
    if (a && a.b === i.b && a.x === i.x && a.z === i.z) {
      if (run && w.a[run] < 255) w.a[run]++;
      else {
        run = w.n;
        w.u8(0x80);
      }
    } else {
      w.u8(i.b & MASK);
      w.u8(i.x + 128);
      w.u8(i.z + 128);
      run = 0;
    }
    a = i;
  }
}
/** got(t, input) for each tick. The input is used again: copy it */
export function getRun(r, got, most = RUN) {
  const from = r.num(),
    n = r.num(),
    i = { b: 0, x: 0, z: 0 };
  if (n > most || from > 2 ** 30) throw new Bad('too many ticks');
  for (let t = from; t < from + n; ) {
    const c = r.u8();
    if (c & 0x80) {
      const k = (c & 127) + 1;
      if (t === from || t + k > from + n) throw new Bad('run');
      for (let j = 0; j < k; j++) got(t++, i);
    } else {
      i.b = c;
      if (c > MASK) throw new Bad('buttons');
      i.x = r.u8() - 128;
      i.z = r.u8() - 128;
      if (i.x < -127 || i.z < -127) throw new Bad('stick');
      got(t++, i);
    }
  }
  return from + n - 1;
}
const u8 = (a) => new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
export function toText(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 4096) s += String.fromCharCode(...bytes.subarray(i, i + 4096));
  return btoa(s);
}
export function fromText(s, most) {
  if (typeof s !== 'string' || s.length > most * 1.4 + 8 || !/^[A-Za-z0-9+/]*=*$/.test(s)) throw new Bad('text');
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}
/** a saved moment as text, bit for bit */
export const packState = (f) => toText(u8(f));
export function readState(s, size) {
  const b = fromText(s, size * 8);
  if (b.length !== size * 8) throw new Bad('state');
  const f = new Float64Array(b.buffer);
  if (!f.every(Number.isFinite)) throw new Bad('state');
  return f;
}
/** a short number for a long list of numbers. One different bit gives another one */
export function hashOf(f, h = 0x811c9dc5) {
  const w = new Uint32Array(f.buffer, f.byteOffset, f.length * 2);
  for (let i = 0; i < w.length; i++) {
    h = Math.imul(h ^ w[i], 0x01000193);
    h ^= h >>> 15;
  }
  return h >>> 0;
}
export function hashText(s, h = 0x811c9dc5) {
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  return (h ^ (h >>> 13)) >>> 0;
}
/** inputs of one seat as text, for the sure channel */
export function packRun(at, from, to) {
  const w = new Writer(24 + Math.max(0, to - from + 1) * 3);
  putRun(w, at, from, to);
  return toText(w.done());
}
export function readRun(s, got, most) {
  const r = new Reader(fromText(s, 24 + most * 3)),
    to = getRun(r, got, most);
  r.end();
  return to;
}
export { Writer, Reader };
