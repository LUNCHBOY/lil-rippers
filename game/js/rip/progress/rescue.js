// Finds saves of this game in the files in which a browser keeps what pages store. For players whose old address is gone: nobody can open it any
// more, but what it kept is still on their computer. Chrome, Edge, Brave, Opera: the folder "Local Storage/leveldb" of their profile.
//
//   find(files) -> [{ from: 'https://…', text }]     files: [{ name, bytes: Uint8Array }]. The newest text of each address, only of our own key
//
// Only reads, and looks at nothing but our own key. LevelDB: *.log has the latest changes one after the other, *.ldb what is older, sorted and
// packed. The same key may be in several of them: the highest number is the newest, also when it says that the key was deleted.
const KEY = 'lil-rippers',
  latin = new TextDecoder('latin1'),
  wide = new TextDecoder('utf-16le');
const u32 = (b, i) => (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16)) + b[i + 3] * 2 ** 24,
  u64 = (b, i) => u32(b, i) + u32(b, i + 4) * 2 ** 32;
/** reads numbers of any length and pieces of text, one after the other. Throws at the end of the file */
class Reader {
  constructor(b, i = 0) {
    Object.assign(this, { b, i });
  }
  num() {
    for (let v = 0, m = 1; ; m *= 128) {
      if (this.i >= this.b.length || m > 2 ** 49) throw new Error('cut off');
      const c = this.b[this.i++];
      v += (c & 127) * m;
      if (c < 128) return v;
    }
  }
  take(n) {
    if (this.i + n > this.b.length) throw new Error('cut off');
    return this.b.subarray(this.i, (this.i += n));
  }
}
function unsnap(b) {
  const r = new Reader(b),
    size = r.num();
  if (size > 64e6) throw new Error('too big');
  const o = new Uint8Array(size);
  let n = 0;
  while (r.i < b.length) {
    const c = r.take(1)[0],
      kind = c & 3;
    let len, back;
    if (!kind) {
      len = c >> 2;
      if (len > 59) len = r.take(len - 59).reduce((v, x, i) => v + x * 256 ** i, 0);
      o.set(r.take(len + 1), n);
      n += len + 1;
      continue;
    }
    if (kind === 1) (len = ((c >> 2) & 7) + 4), (back = ((c >> 5) << 8) | r.take(1)[0]);
    else (len = (c >> 2) + 1), (back = r.take(kind === 2 ? 2 : 4).reduce((v, x, i) => v + x * 256 ** i, 0));
    if (!back || back > n || n + len > size) throw new Error('broken');
    for (let i = 0; i < len; i++, n++) o[n] = o[n - back];
  }
  return o;
}
function log(b, say) {
  const run = (a) => {
    const r = new Reader(a, 12);
    let seq = u64(a, 0);
    for (let n = u32(a, 8); n > 0; n--, seq++) {
      const put = r.take(1)[0] === 1,
        k = r.take(r.num());
      say(k, seq, put ? r.take(r.num()) : null);
    }
  };
  let parts = [];
  for (let at = 0; at + 7 <= b.length; ) {
    const left = 32768 - (at % 32768);
    if (left < 7) {
      at += left;
      continue;
    }
    const len = b[at + 4] | (b[at + 5] << 8),
      kind = b[at + 6];
    if (!kind || kind > 4 || len > left - 7) {
      parts = [];
      at += left; // empty space, or broken: on with the next block
      continue;
    }
    if (kind < 3) parts = [];
    parts.push(b.subarray(at + 7, at + 7 + len));
    at += 7 + len;
    if (kind !== 1 && kind !== 4) continue;
    const a = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    parts.reduce((n, p) => (a.set(p, n), n + p.length), 0);
    parts = [];
    try {
      run(a);
    } catch {} // the last one may be half written
  }
}
function table(b, say) {
  const block = (at, size) => {
      const a = b.subarray(at, at + size);
      return b[at + size] === 1 ? unsnap(a) : b[at + size] ? new Uint8Array(4) : a;
    },
    each = (a, f) => {
      const end = a.length - 4 - 4 * u32(a, a.length - 4),
        r = new Reader(a);
      let k = new Uint8Array(0);
      while (r.i < end) {
        const same = r.num(),
          more = r.num(),
          size = r.num(),
          q = new Uint8Array(same + more);
        q.set(k.subarray(0, same));
        q.set(r.take(more), same);
        f((k = q), r.take(size));
      }
    },
    foot = new Reader(b, b.length - 48);
  foot.num(), foot.num();
  each(block(foot.num(), foot.num()), (_, h) => {
    const r = new Reader(h);
    try {
      each(block(r.num(), r.num()), (k, v) => {
        const n = k.length - 8;
        say(k.subarray(0, n), u64(k, n) / 256, k[n] === 1 ? v : null);
      });
    } catch {} // one broken block does not spoil the others
  });
}
const text = (a) => (a[0] === 1 ? latin.decode(a.subarray(1)) : wide.decode(a.slice(1)));
export function find(files) {
  const best = new Map(); // address -> { seq, v }
  const say = (k, seq, v) => {
    if (k[0] !== 95) return; // "_address\0" and the key
    const i = k.indexOf(0);
    if (i < 0 || text(k.subarray(i + 1)) !== KEY) return;
    const from = latin.decode(k.subarray(1, i)),
      n = Math.floor(seq);
    if (!(best.get(from)?.seq >= n)) best.set(from, { seq: n, v: v && v.slice() });
  };
  for (const f of files)
    try {
      if (/\.log$/i.test(f.name)) log(f.bytes, say);
      else if (/\.(ldb|sst)$/i.test(f.name) && f.bytes.length > 48) table(f.bytes, say);
    } catch (e) {
      console.warn('rescue:', f.name, e.message);
    }
  return [...best].filter(([, q]) => q.v?.length > 1).map(([from, q]) => ({ from, text: text(q.v) }));
}
