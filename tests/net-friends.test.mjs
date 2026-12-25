// Friends in other houses, all of it on this computer: the server with --friends behind a pretend tunnel. What a stranger with the link gets,
// what they do not get, who is counted when somebody guesses, and what is sent a second time.
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { ok, over } from './net-kit.mjs';
import { tunnel } from './net-tunnel.mjs';
const port = await new Promise((r) => {
    const s = net.createServer().listen(0, '127.0.0.1', () => {
      const p = s.address().port;
      s.close(() => r(p));
    });
  }),
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'rip-friends-')),
  put = (f, t) => (fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true }), fs.writeFileSync(path.join(root, f), t)); // prettier-ignore
const text = 'export const long = "' + 'spin '.repeat(4000) + '";';
put('game/index.html', 'hello');
put('game/js/long.js', text);
put('game/data/a.bin', 'bin');
put('game/data/notes.txt', 'SECRET');
put('game/.git/config', 'SECRET');
put('game/.env.json', 'SECRET');
put('game/local/private-names.json', 'SECRET');
for (const f of ['photos/holiday-pictures.jpg', 'previews/p.jpg', '.git/config', 'tools/look.mjs', 'serve.mjs', 'package.json', 'game-old/x.js']) put(f, 'SECRET'); // prettier-ignore
try {
  fs.symlinkSync(path.join(root, 'photos'), path.join(root, 'game/way'), 'junction');
} catch {}
let who = '203.0.113.7';
const p = spawn(process.execPath, ['serve.mjs', '--friends', '--at=https://some-name.example/'], {
  env: { ...process.env, PORT: port, ROOT: path.join(root, 'game'), LAN: '' },
  stdio: ['ignore', 'pipe', 'inherit'],
});
let said = '';
await new Promise((r) => p.stdout.on('data', (d) => ((said += d), r())));
const T = await tunnel(port, { who: () => who });
/** exactly these letters: a browser would tidy the address up first */
const ask = (url, o = {}) =>
  new Promise((done, no) => {
    const q = http.request({ host: '127.0.0.1', port: o.port || T.port, path: url, method: o.method || 'GET', headers: o.headers || {} }, (r) => {
      const l = [];
      r.on('data', (d) => l.push(d));
      r.on('end', () => done({ s: r.statusCode, h: r.headers, b: Buffer.concat(l) }));
    }); // prettier-ignore
    q.on('error', no);
    q.end(o.body);
  });
const post = (what, b, headers = {}, at) =>
  ask('/net/' + what, { method: 'POST', body: JSON.stringify(b), port: at, headers: { 'content-type': 'application/json', ...headers } }).then((r) => ({ s: r.s, ...JSON.parse(r.b) })); // prettier-ignore
try {
  // ---- only game/
  ok((await ask('/')).b.toString() === 'hello', 'the page');
  const short = [];
  if (process.platform === 'win32')
    for (const f of ['game/local', 'photos', 'game/local/private-names.json', 'game/data/notes.txt'])
      try {
        const s = execFileSync('cmd', ['/d', '/c', `for %I in ("${path.join(root, f)}") do @echo %~sI`], { windowsVerbatimArguments: true }).toString().trim(); // prettier-ignore
        const at = s.toLowerCase().lastIndexOf('\\game\\');
        if (at >= 0) short.push('/' + s.slice(at + 6).replaceAll('\\', '/'));
      } catch {}
  const outside = ['photos/holiday-pictures.jpg', 'previews/p.jpg', '.git/config', 'tools/look.mjs', 'serve.mjs', 'package.json', 'game-old/x.js'], // prettier-ignore
    ups = ['../', '%2e%2e/', '..%2f', '..%5c', '..\\', '.%2e/', '%2e%2e%5c', '..;/', '....//', '%252e%252e/', 'js/../../', 'js%2f..%2f..%2f', 'js/..\\..\\']; // prettier-ignore
  const tries = [
    ...outside.flatMap((f) => ups.map((u) => '/' + u + f)),
    ...outside.map((f) => '//' + f),
    ...outside.map((f) => '/' + path.join(root, f)),
    ...outside.map((f) => '/' + encodeURIComponent(path.join(root, f))),
    ...outside.map((f) => '/' + encodeURIComponent('\\\\?\\' + path.join(root, f))),
    ...outside.map((f) => '/' + encodeURIComponent('\\\\localhost\\' + path.join(root, f).replace(':', '$'))),
    ...['/way/holiday-pictures.jpg', '/way', '/.git/config', '/.env.json', '/.git%2fconfig', '/data/notes.txt', '/data/NOTES.TXT', '/data/notes.txt.', '/data/notes.txt%20', '/data/notes.txt::$DATA', '/data/notes~1.txt'], // prettier-ignore
    ...['/local/private-names.json', '/LOCAL/private-names.json', '/local./private-names.json', '/local%20/private-names.json', '//local/private-names.json', '/js/../local/private-names.json', '/local%5cprivate-names.json', '/local/PRIVAT~1.JSO', '/local/private-names.json::$DATA', '/local::$INDEX_ALLOCATION/private-names.json'], // prettier-ignore
    ...short,
    ...['/', '/js/', '/js', '/data', '/CON', '/NUL', '/aux.js', '/js/long.js/', '/%', '/%00', '/js/long.js%00.png'],
  ];
  const got = [];
  for (const t of tries) {
    const r = await ask(t).catch(() => ({ s: 0, b: Buffer.alloc(0) }));
    if (/SECRET/.test(r.b.toString())) got.push(t);
    if (![0, 400, 404].includes(r.s) && t !== '/') got.push(r.s + ' ' + t);
    if (r.b.toString().includes(root) || r.b.toString().includes(os.userInfo().username)) got.push('a name in ' + t);
  }
  ok(!got.length, 'nothing but the game: ' + got.join('  '));
  console.log(`  ${tries.length} ways tried, ${short.length} of them short names (${short.join(' ')})`);
  const l = await ask('/local/index.js');
  ok(l.s === 200 && l.b.toString() === 'export default [];', 'the private list is empty for others');
  ok((await ask('/local/private-names.json', { port })).s === 200, 'and this computer still sees it');
  for (const m of ['POST', 'PUT', 'DELETE', 'OPTIONS', 'TRACE']) ok((await ask('/js/long.js', { method: m })).s === 405, 'only reading: ' + m); // prettier-ignore
  // ---- once, and small
  const a = await ask('/js/long.js', { headers: { 'accept-encoding': 'gzip, br' } });
  ok(a.h['content-encoding'] === 'gzip' && zlib.gunzipSync(a.b).toString() === text, 'small, and the same');
  ok(a.b.length < 500 && +a.h['content-length'] === a.b.length, 'it says how much');
  ok((await ask('/js/long.js')).b.toString() === text, 'plain for whoever wants that');
  ok(/no-cache/.test(a.h['cache-control']) && !/no-store/.test(a.h['cache-control']), 'may be kept, must be asked for');
  for (const e of [a.h.etag, a.h.etag.replace('W/', ''), `"x", ${a.h.etag}`]) {
    const r = await ask('/js/long.js', { headers: { 'if-none-match': e } });
    ok(r.s === 304 && !r.b.length, 'the second time nothing is sent: ' + e);
  }
  ok((await ask('/data/a.bin')).h.etag, 'the big ones too');
  put('game/js/long.js', text + '//new');
  const c = await ask('/js/long.js', { headers: { 'if-none-match': a.h.etag } });
  ok(c.s === 200 && c.b.toString().endsWith('//new'), 'a changed file comes at once');
  const own = await ask('/js/long.js', { port, headers: { 'if-none-match': c.h.etag } });
  ok(own.s === 200 && own.h['cache-control'] === 'no-store' && !own.h.etag, 'on this computer nothing is kept');
  // ---- rooms
  const h = await post('hello', {});
  ok(h.letters === 5 && h.relay && !h.stun.length && !h.lan.length, 'five letters, the relay, nobody outside is asked');
  ok(h.at === 'https://some-name.example', 'the address for links');
  const room = await post('host', {}, {}, port);
  ok(/^[A-Z]{5}$/.test(room.code), 'a code of five letters: ' + room.code);
  ok((await post('join', { code: room.code })).id === 'g1', 'a friend gets in');
  // ---- guessing: who is counted
  who = '198.51.100.1';
  let s = [];
  for (let i = 0; i < 12; i++) s.push((await post('join', { code: 'BBBBB' }, { 'x-forwarded-for': `10.0.0.${i}`, 'cf-connecting-ip': `10.0.1.${i}`, 'x-real-ip': `10.0.2.${i}`, forwarded: `for=10.0.3.${i}` })).s); // prettier-ignore
  ok(s.slice(0, 10).every((x) => x === 404) && s[10] === 429 && s[11] === 429, 'other names do not help: ' + s);
  ok((await post('join', { code: room.code })).s === 429, 'not even with the right one, for a minute');
  who = '198.51.100.2';
  ok((await post('join', { code: room.code })).s === 200, 'somebody else is not made to wait');
  s = [];
  for (let i = 0; i < 12; i++) (who = `2001:db8:1:2:${i + 1}::9`), s.push((await post('join', { code: 'BBBBB' })).s);
  ok(s[9] === 404 && s[10] === 429, 'all the long addresses of one home are one: ' + s);
  who = '2001:db8:1:3::9';
  ok((await post('join', { code: room.code })).s === 200, 'the home next door is another');
  // straight at the server, without a tunnel: what it says about itself is believed, but only because it is on this computer
  who = '198.51.100.3';
  s = [];
  for (let i = 0; i < 9; i++) s.push((await post('host', {})).s);
  ok(s[7] === 200 && s[8] === 429, 'eight rooms for one address: ' + s);
  ok(/five|tunnel/.test(said), 'it says what to do');
} finally {
  T.stop();
  await new Promise((r) => (p.once('exit', r), p.kill()));
  fs.rmSync(root, { recursive: true, force: true });
}
over();
