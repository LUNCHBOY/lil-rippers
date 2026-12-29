// What the two in a ranked battle have pressed, on the server's side (ladder.mjs). One tick of somebody is one number: buttons, stick x, stick z.
//
//   keyOf(text)                    the key somebody proves their presses with, or null. Made by their page for this one battle
//   readRun(text) -> { from, at }  a piece as a page sends it (packRun in game/js/rip/net/wire.js). null: it is none
//   packRun(log, from, to)         the same the other way round
//   signed(proof, key, n) -> { from, at, tick, hash }   what somebody has sent to the other player, with their signature under it. null: it is not from them,
//                                  or from another battle. hash: of the whole battle at that tick, as they have worked it out
//
// The pages send each other packets (post() in game/js/rip/net/session.js) with 64 bytes of signature behind them, and play with nothing that is not
// signed. So whatever one of them has seen, they can prove. The format is written here a second time, since this server does not have the game: the
// test (tests/ladder.test.mjs) compares both.
import { createPublicKey, verify } from 'node:crypto';
const INPUT = 0x49,
  SIGN = 64, // bytes of signature
  MOST = 256; // ticks in one piece
const bytes = (s, most) => {
  if (typeof s !== 'string' || s.length > most || !/^[A-Za-z0-9+/]+=*$/.test(s)) return null;
  return Buffer.from(s, 'base64');
};
/** every read checks its bounds: this comes from anywhere */
class Reader {
  constructor(a) {
    this.a = a;
    this.n = 0;
  }
  skip(k) {
    if (this.n + k > this.a.length) throw new Error('too short');
    this.n += k;
  }
  u8() {
    this.skip(1);
    return this.a[this.n - 1];
  }
  u16() {
    this.skip(2);
    return this.a.readUInt16BE(this.n - 2);
  }
  num() {
    for (let s = 0, x = 0; s < 35; s += 7) {
      const b = this.u8();
      x |= (b & 127) << s;
      if (b < 128) return x >>> 0;
    }
    throw new Error('number too long');
  }
}
const run = (r) => {
  const from = r.num(),
    n = r.num(),
    at = [];
  if (n > MOST || from > 2 ** 24) throw new Error('too many ticks');
  let i = 0;
  while (at.length < n) {
    const c = r.u8();
    if (c & 0x80) {
      const k = (c & 127) + 1;
      if (!at.length || at.length + k > n) throw new Error('run');
      for (let j = 0; j < k; j++) at.push(i);
    } else {
      const x = r.u8(),
        z = r.u8();
      if (c > 63 || x < 1 || z < 1) throw new Error('buttons');
      at.push((i = c | (x << 8) | (z << 16)));
    }
  }
  if (r.n !== r.a.length) throw new Error('too long');
  return { from, at };
};
const safe = (f) => {
  try {
    return f();
  } catch {
    return null;
  }
};
export const readRun = (s) => safe(() => run(new Reader(bytes(s, 1200))));
export function packRun(log, from, to) {
  const a = [],
    num = (x) => {
      for (; x > 127; x >>>= 7) a.push((x & 127) | 128);
      a.push(x);
    };
  num(from);
  num(to - from + 1);
  let k = -1; // place of the byte that counts
  for (let t = from; t <= to; t++) {
    const i = log[t];
    if (t > from && i === log[t - 1]) {
      if (k >= 0 && a[k] < 255) a[k]++;
      else (k = a.length), a.push(0x80);
    } else a.push(i & 255, (i >> 8) & 255, i >> 16), (k = -1);
  }
  return Buffer.from(a).toString('base64');
}
export const keyOf = (s) =>
  safe(() => {
    const a = bytes(s, 100);
    if (a.length !== 65 || a[0] !== 4) return null;
    return createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: a.subarray(1, 33).toString('base64url'), y: a.subarray(33).toString('base64url') } }); // prettier-ignore
  });
export const signed = (s, key, n) =>
  safe(() => {
    const all = bytes(s, 800),
      a = all.subarray(0, -SIGN);
    if (all.length <= SIGN || !verify('sha256', a, { key, dsaEncoding: 'ieee-p1363' }, all.subarray(-SIGN))) return null;
    const r = new Reader(a);
    if (r.u8() !== INPUT || r.u16() !== n) return null;
    // which packet it is, their clock, what they have of the other one: nobody needs that here
    r.skip(2), r.num(), r.skip(7), r.num();
    const tick = r.num(),
      hash = tick ? r.u16() * 65536 + r.u16() : 0;
    return { ...run(r), tick, hash };
  });
