// The QR codes we make: numbers out of the standard, and every version read back by a reader that shares nothing with the maker.
import { qr, qrSvg, correct, maskMark, versionMark } from '../game/js/rip/ui/qr.js';
import { invite } from '../game/js/rip/net/invite.js';
let bad = 0;
const ok = (is, what) => is || (bad++, console.error('NOT', what));
const same = (a, b, what) => ok(String(a) === String(b), `${what}: ${a} instead of ${b}`);

// ---- numbers out of the standard (ISO 18004, tables C.1 and D.1) and the well-known HELLO WORLD in 1-M
const MARKS = '101010000010010 101000100100101 101111001111100 101101101001011 100010111111001 100000011001110 100111110010111 100101010100000'.split(' '); // prettier-ignore
MARKS.forEach((s, i) => same(maskMark(i).toString(2), s, 'mask ' + i));
['000111110010010100', '001000010110111100', '001001101010011001', '001010010011010011'].forEach((s, i) => same(versionMark(i + 7).toString(2).padStart(18, 0), s, 'version ' + (i + 7))); // prettier-ignore
same(correct([32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17], 10), [196, 35, 39, 119, 235, 215, 231, 226, 93, 23], 'correction'); // prettier-ignore

// ---- a reader. Which blocks there are is written out here: [how many, bytes of text in each] ..., and bytes of correction
const PLAN = [0, [10, [1, 16]], [16, [1, 28]], [26, [1, 44]], [18, [2, 32]], [24, [2, 43]], [16, [4, 27]], [18, [4, 31]], [22, [2, 38], [2, 39]], [22, [3, 36], [2, 37]], [26, [4, 43], [1, 44]]]; // prettier-ignore
const slow = (a, b) => {
  let r = 0;
  for (; b; b >>= 1, a = (a << 1) ^ (a & 128 ? 0x11d : 0)) if (b & 1) r ^= a;
  return r;
};
export function read(m) {
  const n = m.length,
    v = (n - 17) / 4;
  let s = '';
  for (const x of [0, 1, 2, 3, 4, 5, 7, 8]) s += m[8][x]; // the first bit stands on the left
  for (const y of [7, 5, 4, 3, 2, 1, 0]) s += m[y][8];
  let t = '';
  for (let y = n - 1; y > n - 8; y--) t += m[y][8];
  for (let x = n - 8; x < n; x++) t += m[8][x];
  ok(s === t, `both marks are the same: ${s} ${t}`);
  ok(m[n - 8][8] === 1, 'the one that is always dark');
  const mask = MARKS.indexOf(s);
  ok(mask >= 0, 'a mark for M: ' + s);
  const at = v < 2 ? [] : [6, ...[[], [18], [22], [26], [30], [34], [22, 38], [24, 42], [26, 46], [28, 50]][v - 1]],
    taken = (x, y) =>
      (x < 9 && y < 9) || (x > n - 9 && y < 9) || (x < 9 && y > n - 9) || x === 6 || y === 6 ||
      (v > 6 && ((x > n - 12 && y < 6) || (y > n - 12 && x < 6))) ||
      at.some((X) => at.some((Y) => !((X === 6 && Y === 6) || (X === 6 && Y === n - 7) || (Y === 6 && X === n - 7)) && Math.abs(X - x) < 3 && Math.abs(Y - y) < 3)); // prettier-ignore
  const flip = [(i, j) => (i + j) % 2 === 0, (i) => i % 2 === 0, (i, j) => j % 3 === 0, (i, j) => (i + j) % 3 === 0, (i, j) => (Math.floor(i / 2) + Math.floor(j / 3)) % 2 === 0, (i, j) => ((i * j) % 2) + ((i * j) % 3) === 0, (i, j) => (((i * j) % 2) + ((i * j) % 3)) % 2 === 0, (i, j) => (((i + j) % 2) + ((i * j) % 3)) % 2 === 0][mask]; // prettier-ignore
  let bits = '',
    up = true;
  for (const c of Array.from({ length: (n - 1) / 2 }, (_, i) => n - 1 - 2 * i).map((x) => (x <= 6 ? x - 1 : x))) {
    for (let i = 0; i < n; i++) for (const x of [c, c - 1]) {
      const y = up ? n - 1 - i : i;
      if (!taken(x, y)) bits += m[y][x] ^ flip(y, x);
    } // prettier-ignore
    up = !up;
  }
  const all = bits.match(/.{8}/g).map((b) => parseInt(b, 2)),
    [ec, ...groups] = PLAN[v],
    blocks = groups.flatMap(([k, size]) => Array.from({ length: k }, () => ({ size, d: [], e: [] })));
  same(all.length, blocks.reduce((a, b) => a + b.size + ec, 0), 'bytes in version ' + v);
  let k = 0;
  for (let i = 0; i < Math.max(...blocks.map((b) => b.size)); i++) for (const b of blocks) if (i < b.size) b.d.push(all[k++]);
  for (let i = 0; i < ec; i++) for (const b of blocks) b.e.push(all[k++]);
  for (const b of blocks)
    for (let i = 0, a = 1; i < ec; i++, a = slow(a, 2)) ok([...b.d, ...b.e].reduce((r, c) => slow(r, a) ^ c, 0) === 0, `block without a mistake, version ${v}`); // prettier-ignore
  const d = blocks.flatMap((b) => b.d).map((b) => b.toString(2).padStart(8, 0)).join(''),
    w = v > 9 ? 16 : 8,
    len = parseInt(d.slice(4, 4 + w), 2);
  ok(d.startsWith('0100'), 'bytes');
  return new TextDecoder().decode(Uint8Array.from({ length: len }, (_, i) => parseInt(d.substr(4 + w + 8 * i, 8), 2)));
}
const seen = new Set();
for (let n = 1; n <= 213; n++) {
  const text = Array.from({ length: n }, (_, i) => String.fromCharCode(33 + ((i * 31 + n * 7) % 90))).join(''),
    m = qr(text);
  seen.add((m.length - 17) / 4);
  same(read(m), text, `${n} letters`);
}
same([...seen], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 'every version');
same(read(qr('Ñandú 日本')), 'Ñandú 日本', 'other letters');
let threw = false;
try { qr('x'.repeat(214)); } catch { threw = true; } // prettier-ignore
ok(threw, 'too long is said');
ok(/viewBox="0 0 41 41"/.test(qrSvg('https://lunchboy.github.io/lil-rippers/?room=BDKWX')), 'four light squares on every side');

// ---- the address in it: the room and nothing else
const HOME = 'https://lunchboy.github.io/lil-rippers/',
  at = (href, server, code) => invite(code, server, new URL(href));
same(at(HOME + '?room=XXXXX&dev&name=me#x', { at: '', lan: [] }, 'BDKWX'), HOME + '?room=BDKWX', 'from the public page');
same(at(HOME + 'index.html', { at: 'https://some.example', lan: [] }, 'BDKWX'), HOME + '?room=BDKWX', 'the page stays the same with a server elsewhere'); // prettier-ignore
same(at('http://localhost:5190/?screen=online', { at: 'https://some.example', lan: ['http://192.168.0.2:5190'] }, 'BDKWX'), 'https://some.example/?room=BDKWX', 'the host with a tunnel'); // prettier-ignore
same(at('http://localhost:5190/', { at: '', lan: ['http://192.168.0.2:5190'] }, 'BDKW'), 'http://192.168.0.2:5190/?room=BDKW', 'the host at home'); // prettier-ignore
same(at('http://192.168.0.2:5190/', { at: '', lan: [] }, 'BDKW'), 'http://192.168.0.2:5190/?room=BDKW', 'a guest at home');
same(at('http://localhost:5190/', { at: '', lan: [], relay: false }, 'BDKW'), '', 'nobody else can come here');
for (const p of ['http://localhost:5190/', 'http://192.168.0.2:5190/x', HOME + '?room=BDKWX']) same(at(p, null, ''), HOME, 'without a room: the public address'); // prettier-ignore
console.log(bad ? `${bad} wrong` : 'qr: all right');
process.exit(bad ? 1 : 0);
