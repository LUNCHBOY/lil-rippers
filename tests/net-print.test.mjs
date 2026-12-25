// The version print: it has to change with the rules, by itself, and not with anything else. And a page with other rules is told to load again.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { ok, over } from './net-kit.mjs';
import { house } from './net-house.mjs';
const port = await new Promise((r) => {
    const s = net.createServer().listen(0, '127.0.0.1', () => {
      const p = s.address().port;
      s.close(() => r(p));
    });
  }),
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'rip-print-')),
  game = path.join(root, 'game');
// the real game's code, to be changed at will
fs.cpSync('game/js', path.join(game, 'js'), { recursive: true });
fs.copyFileSync('game/index.html', path.join(game, 'index.html'));
const p = spawn(process.execPath, ['serve.mjs'], { env: { ...process.env, PORT: port, ROOT: game, LAN: '' }, stdio: ['ignore', 'pipe', 'inherit'] }); // prettier-ignore
await new Promise((r) => p.stdout.once('data', r));
const ask = (url, o = {}) =>
    new Promise((done, no) => {
      const q = http.request({ host: '127.0.0.1', port, path: url, ...o }, (r) => {
        let b = '';
        r.on('data', (d) => (b += d));
        r.on('end', () => done({ s: r.statusCode, h: r.headers, b }));
      });
      q.on('error', no);
      q.end(o.method ? '{}' : undefined);
    }),
  page = async () => /<meta name="rules" content="([\w-]+)">/.exec((await ask('/')).b)?.[1],
  hello = async () => JSON.parse((await ask('/net/hello', { method: 'POST', headers: { 'content-type': 'application/json' } })).b).rules, // prettier-ignore
  edit = (f, g) => fs.writeFileSync(path.join(game, f), g(fs.readFileSync(path.join(game, f), 'utf8')));
try {
  const a = await page();
  ok(/^[\w-]{12}$/.test(a) && a === (await hello()), 'the page and the server name the same rules: ' + a);
  // lines as on Windows, and as elsewhere
  for (const f of fs.readdirSync(path.join(game, 'js/rip/sim')))
    edit('js/rip/sim/' + f, (s) => (s.includes('\r\n') ? s.replaceAll('\r\n', '\n') : s.replaceAll('\n', '\r\n')));
  ok((await page()) === a, 'the ends of lines do not matter');
  edit('js/rip/stage/battle.js', (s) => s + '\n// new');
  ok((await page()) === a, 'what only the picture uses does not matter');
  // every file of the rules counts
  const seen = new Set([a]),
    files = [...fs.readdirSync(path.join(game, 'js/rip/sim')).filter((f) => !['local.js', 'bowl.js'].includes(f)).map((f) => 'js/rip/sim/' + f), 'js/rip/words.js', 'js/rip/cup/bot.js', 'js/rip/cup/bracket.js', 'js/rip/parts/catalogue.js', 'js/rip/arena/shape.js', 'js/sim/dmath.js', 'js/rip/net/session.js', 'js/rip/net/wire.js']; // prettier-ignore
  for (const f of files) {
    edit(f, (s) => s + '\nconst changed = 1;');
    const n = await page();
    ok(n && !seen.has(n), f + ' counts');
    seen.add(n);
  }
  ok((await hello()) === [...seen].at(-1), 'the server knows the newest');
  // somebody from outside keeps the page only as long as it is right
  const out = { headers: { 'x-forwarded-for': '203.0.113.7' } },
    one = await ask('/', out),
    again = () => ask('/', { headers: { ...out.headers, 'if-none-match': one.h.etag } });
  ok((await again()).s === 304, 'the page may be kept');
  edit('js/rip/sim/moves.js', (s) => s + '\n// and again');
  const two = await again();
  ok(two.s === 200 && two.b !== one.b, 'until a rule changes');
} finally {
  await new Promise((r) => (p.once('exit', r), p.kill()));
  fs.rmSync(root, { recursive: true, force: true });
}
// the number of the page is in the print
const { print, written } = await import('../game/js/rip/net/print.js');
ok(written() === '' && /^\d+\.\w+$/.test(print()), 'without a page there is still what it does: ' + print());
globalThis.document = { querySelector: (q) => (q === 'meta[name=rules]' ? { content: 'abcdefgh1234' } : null) };
const fresh = await import('../game/js/rip/net/print.js?2');
ok(fresh.print() === print() + '.abcdefgh1234', 'and with one, both: ' + fresh.print());
delete globalThis.document;
// two pages with other rules do not meet
const H = house(),
  A = H.add(true, { print: 'one' }),
  B = H.add(false, { print: 'two' });
H.run(3);
ok(B.ended === 'version' && A.room.doc.people.length === 1 && A.notes.includes('version'), 'another print: not let in, and both are told'); // prettier-ignore
over();
