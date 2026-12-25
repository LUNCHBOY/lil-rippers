// The small server: what it hands out, what it refuses, and that both ways to the outside are off unless asked for. Only on this computer.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { ok, over } from './net-kit.mjs';
const port = await new Promise((r) => {
    const s = net.createServer().listen(0, '127.0.0.1', () => {
      const p = s.address().port;
      s.close(() => r(p));
    });
  }),
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'rip-serve-'));
fs.mkdirSync(path.join(root, 'game/local'), { recursive: true });
fs.writeFileSync(path.join(root, 'game/index.html'), 'hello');
fs.writeFileSync(path.join(root, 'game/local/secret.json'), '{}');
fs.writeFileSync(path.join(root, 'outside.txt'), 'no');
const ask = (p, o = {}) =>
  new Promise((done, no) => {
    const q = http.request(
      { host: '127.0.0.1', port, path: p, method: o.method || 'GET', headers: o.headers || {} },
      (r) => {
        let b = '';
        r.on('data', (d) => (b += d));
        r.on('end', () => done({ s: r.statusCode, b }));
      },
    );
    q.on('upgrade', (r, s) => (s.destroy(), done({ s: 101 })));
    q.on('error', o.dead ? () => done({ s: 0 }) : no);
    q.end(o.body);
  });
const post = (what, b, headers = {}) =>
    ask('/net/' + what, {
      method: 'POST',
      body: JSON.stringify(b),
      headers: { 'content-type': 'application/json', ...headers },
    }).then((r) => ({ s: r.s, ...JSON.parse(r.b) })),
  start = async (...args) => {
    const p = spawn(process.execPath, ['serve.mjs', ...args], {
      env: { ...process.env, PORT: port, ROOT: path.join(root, 'game'), LAN: '' },
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    await new Promise((r) => p.stdout.once('data', r));
    return () => new Promise((r) => (p.once('exit', r), p.kill()));
  },
  ws = {
    connection: 'Upgrade',
    upgrade: 'websocket',
    'sec-websocket-version': '13',
    'sec-websocket-key': 'dGhlIHNhbXBsZSBub25jZQ==',
  };
let stop = await start();
try {
  ok((await ask('/')).b === 'hello', 'the page');
  for (const p of ['/../outside.txt', '/%2e%2e/outside.txt', '/..%5coutside.txt', '/%00', '/nothing'])
    ok([400, 404].includes((await ask(p)).s), 'stays in its folder: ' + p);
  ok((await ask('/local/secret.json')).s === 200, 'this computer may see local');
  for (const p of ['/local/secret.json', '/LOCAL/secret.json', '//local/secret.json', '/local./secret.json'])
    ok((await ask(p, { headers: { host: '192.168.0.9' } })).s === 404, 'others may not: ' + p);
  ok((await ask('/', { method: 'POST' })).s === 405, 'nothing can be written');
  const h = await post('hello', {});
  ok(h.rooms && !h.relay && !h.stun.length && !h.lan.length, 'nothing outside unless asked');
  ok((await ask('/net/relay', { headers: ws, dead: true })).s === 0, 'no relay unless asked');
  ok((await post('hello', {}, { origin: 'http://elsewhere.example' })).s === 403, 'only our own pages');
  const a = await post('host', {}),
    b = await post('join', { code: a.code.toLowerCase() });
  ok(/^[A-Z]{4}$/.test(a.code) && b.id === 'g1', 'a code of four letters');
  ok(
    (await post('send', { code: a.code, id: 'g1', key: 'x', to: 'host', m: {} })).s === 403,
    'nobody writes as somebody else',
  );
  await post('send', { ...b, to: 'host', m: { hi: 1 } });
  ok((await post('poll', a)).mail?.[0]?.m.hi === 1, 'a note arrives');
  ok((await post('send', { ...b, to: 'host', m: { x: 'x'.repeat(20000) } })).s === 413, 'nothing long');
  let s = 0;
  for (let i = 0; i < 12; i++) s = (await post('join', { code: 'AAAA' })).s;
  ok(s === 429, 'guessing codes is stopped');
  await stop();
  stop = await start('--relay', '--stun=stun:stun.example.org:3478', '--stun=http://bad');
  const g = await post('hello', {});
  ok(g.relay && g.stun.join() === 'stun:stun.example.org:3478', 'both can be turned on');
  ok((await ask('/net/relay', { headers: ws })).s === 101, 'then there is a relay');
} finally {
  await stop();
  fs.rmSync(root, { recursive: true, force: true });
}
over();
