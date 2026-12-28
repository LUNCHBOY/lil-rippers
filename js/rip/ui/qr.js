// A QR code, made right here: nobody outside gets to see the address of a room. Bytes only, versions 1 to 10, error correction M.
//
//   qr('https://...')        rows of 0 and 1, dark is 1, without the quiet edge. Throws when the text is longer than 213 bytes
//   qrSvg('https://...')     the same as text of an <svg>: plain dark squares on white, with the quiet edge of 4 that every reader needs
//
// tests/qr.test.mjs reads them back.
const EC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26], // for each version: how many bytes of correction a block has
  BLOCKS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5], // and how many blocks there are
  MID = [[], [], [18], [22], [26], [30], [34], [22, 38], [24, 42], [26, 46], [28, 50]]; // where the small squares sit, besides 6
/** how many bytes fit in altogether */
const room = (v) => {
  const n = MID[v].length + 1;
  return ((16 * v + 128) * v + 64 - (v > 1 ? (25 * n - 10) * n - 55 : 0) - (v > 6 ? 36 : 0)) >> 3;
};
// counting in GF(256), with 0x11d
const EXP = [],
  LOG = [];
for (let i = 0, x = 1; i < 255; i++, x = (x << 1) ^ (x > 127 ? 0x11d : 0)) (EXP[i] = x), (LOG[x] = i);
const mul = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);
/** the bytes of correction for these bytes */
export function correct(data, n) {
  let g = [1];
  for (let i = 0; i < n; i++) g = [...g, 0].map((c, k) => c ^ (k ? mul(g[k - 1], EXP[i]) : 0));
  const r = [...data, ...Array(n).fill(0)];
  for (let i = 0; i < data.length; i++) {
    const f = r[i];
    for (let k = 0; k <= n; k++) r[i + k] ^= mul(g[k], f);
  }
  return r.slice(data.length);
}
/** a number with the rest of its division behind it, as the marks of mask and version have it */
const rest = (v, by, n) => {
  let r = v << n;
  for (let i = 31 - Math.clz32(r); i >= n; i--) if ((r >> i) & 1) r ^= by << (i - n);
  return (v << n) | r;
};
export const maskMark = (mask) => rest(mask, 0x537, 10) ^ 0x5412; // M is 00
export const versionMark = (v) => rest(v, 0x1f25, 12);

function bytes(text) {
  const s = [...new TextEncoder().encode(text)];
  let v = 1;
  const holds = () => room(v) - EC[v] * BLOCKS[v],
    head = () => (v > 9 ? 3 : 2); // four bits say it is bytes, then 8 or 16 bits how many. The other half byte is at the end
  while (v <= 10 && s.length + head() > holds()) if (++v > 10) throw new Error('too long for a QR code');
  const bits = [0, 1, 0, 0],
    put = (n, w) => {
      while (w--) bits.push((n >> w) & 1);
    };
  put(s.length, v > 9 ? 16 : 8);
  s.forEach((b) => put(b, 8));
  put(0, 4);
  const d = [];
  for (let i = 0; i < bits.length; i += 8) d.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let i = 0; d.length < holds(); i++) d.push(i % 2 ? 17 : 236);
  // blocks: the last ones may be one byte longer
  const n = BLOCKS[v],
    size = Math.floor(d.length / n),
    short = n - (d.length % n),
    A = [],
    B = [];
  for (let i = 0, at = 0; i < n; i++) {
    const b = d.slice(at, (at += size + (i >= short ? 1 : 0)));
    A.push(b);
    B.push(correct(b, EC[v]));
  }
  // one of each in turn
  const out = [];
  for (const [list, long] of [[A, size + 1], [B, EC[v]]]) for (let i = 0; i < long; i++) for (const b of list) if (i < b.length) out.push(b[i]); // prettier-ignore
  return { v, out };
}
const MASKS = [
  (x, y) => (x + y) % 2,
  (x, y) => y % 2,
  (x) => x % 3,
  (x, y) => (x + y) % 3,
  (x, y) => ((x / 3 | 0) + (y / 2 | 0)) % 2,
  (x, y) => ((x * y) % 2) + ((x * y) % 3),
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2,
]; // prettier-ignore
/** how hard it is to read: long lines, blocks of four, what looks like a corner, too dark or too light */
function hard(m) {
  const n = m.length;
  let bad = 0,
    dark = 0;
  for (const rows of [m, m[0].map((_, x) => m.map((r) => r[x]))])
    for (const r of rows) {
      const s = r.join('');
      for (const q of s.match(/0{5,}|1{5,}/g) || []) bad += q.length - 2;
      for (const q of ['10111010000', '00001011101']) for (let i = s.indexOf(q); i >= 0; i = s.indexOf(q, i + 1)) bad += 40;
    }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      dark += m[y][x];
      if (x && y && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x] && m[y][x] === m[y - 1][x - 1]) bad += 3;
    }
  return bad + Math.floor(Math.abs((dark * 20) / (n * n) - 10)) * 10;
}
export function qr(text) {
  const { v, out } = bytes(text),
    n = 17 + 4 * v,
    m = Array.from({ length: n }, () => Array(n).fill(0)),
    fixed = m.map((r) => r.slice()),
    set = (x, y, on) => {
      if (x < 0 || y < 0 || x >= n || y >= n) return;
      m[y][x] = +!!on;
      fixed[y][x] = 1;
    };
  for (let i = 0; i < n; i++) set(6, i, i % 2 === 0), set(i, 6, i % 2 === 0);
  // three corners, with the light line round them
  for (const [X, Y] of [[3, 3], [n - 4, 3], [3, n - 4]])
    for (let y = -4; y <= 4; y++)
      for (let x = -4; x <= 4; x++) {
        const d = Math.max(Math.abs(x), Math.abs(y));
        set(X + x, Y + y, d !== 2 && d !== 4);
      } // prettier-ignore
  const mid = v > 1 ? [6, ...MID[v]] : [],
    last = n - 7;
  for (const Y of mid)
    for (const X of mid) {
      if ((X === 6 && (Y === 6 || Y === last)) || (Y === 6 && X === last)) continue;
      for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(X + x, Y + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
    }
  const mark = (mask) => {
    const b = maskMark(mask),
      bit = (i) => (b >> i) & 1;
    for (let i = 0; i < 15; i++) {
      // once round the first corner, once shared by the other two. Both leave out the dotted line
      i < 6 ? set(8, i, bit(i)) : i < 8 ? set(8, i + 1, bit(i)) : i === 8 ? set(7, 8, bit(i)) : set(14 - i, 8, bit(i));
      i < 8 ? set(n - 1 - i, 8, bit(i)) : set(8, n - 15 + i, bit(i));
    }
    set(8, n - 8, 1);
  };
  mark(0);
  if (v > 6)
    for (let i = 0, b = versionMark(v); i < 18; i++) {
      const a = n - 11 + (i % 3),
        c = Math.floor(i / 3);
      set(a, c, (b >> i) & 1);
      set(c, a, (b >> i) & 1);
    }
  // the bytes, two columns at a time from the right, up and down
  let k = 0;
  for (let right = n - 1, up = true; right > 0; right -= 2, up = !up) {
    if (right === 6) right = 5;
    for (let i = 0; i < n; i++)
      for (const x of [right, right - 1]) {
        const y = up ? n - 1 - i : i;
        if (fixed[y][x]) continue;
        m[y][x] = ((out[k >> 3] || 0) >> (7 - (k & 7))) & 1;
        k++;
      }
  }
  let best = null;
  MASKS.forEach((f, i) => {
    mark(i);
    const q = m.map((r, y) => r.map((c, x) => (fixed[y][x] ? c : c ^ +!f(x, y)))),
      bad = hard(q);
    if (!best || bad < best.bad) best = { q, bad };
  });
  return best.q;
}
export function qrSvg(text) {
  const m = qr(text),
    n = m.length + 8;
  let d = '';
  m.forEach((r, y) => {
    for (const q of r.join('').matchAll(/1+/g)) d += `M${q.index + 4} ${y + 4}h${q[0].length}v1h-${q[0].length}z`;
  });
  return `<svg class="qr" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" aria-hidden="true"><path d="M0 0h${n}v${n}H0z" fill="#fff"/><path d="${d}" fill="#14112f"/></svg>`;
}
