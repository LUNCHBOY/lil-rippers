// Whole duels through the relay, with nothing pretended but the tunnel: the real server with --friends, the real codes, letterboxes and rooms,
// and browsers' connections that never get through. Once on a clean line (faster than real time), once with 60 ms and 1% lost for the friend.
// Then what somebody meets who floods the relay.
import { spawn } from 'node:child_process';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { ok, over, ear, same, quant } from './net-kit.mjs';
import { tunnel } from './net-tunnel.mjs';
const how = process.argv[2];
if (!how) {
  const all = await Promise.all(
    ['clean', 'bad', 'flood', 'world', 'shared'].map(
      (k) =>
        new Promise((r) => {
          const p = spawn(process.execPath, [fileURLToPath(import.meta.url), k], { stdio: ['ignore', 'pipe', 'pipe'] });
          let s = '';
          for (const o of [p.stdout, p.stderr]) o.on('data', (d) => (s += d));
          p.on('close', (c) => (console.log(`${k}: ${s.trim()}`), r(c)));
        }),
    ),
  );
  process.exit(all.some(Boolean) ? 1 : 0);
}
const port = await new Promise((r) => {
  const s = net.createServer().listen(0, '127.0.0.1', () => {
    const p = s.address().port;
    s.close(() => r(p));
  });
});
const server = spawn(process.execPath, ['serve.mjs', '--friends'], { env: { ...process.env, PORT: port, LAN: '' }, stdio: ['ignore', 'pipe', 'inherit'] }); // prettier-ignore
process.on('exit', () => server.kill());
await new Promise((r) => server.stdout.once('data', r));
const T = await tunnel(port, how === 'bad' ? { ping: 60, loss: 1, slow: 1 } : {}),
  sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
  till = async (f, ms, what) => {
    for (const t = Date.now(); !f(); await sleep(20)) if (Date.now() - t > ms) return ok(false, 'waited for: ' + what);
    return true;
  };
// what a browser has, and node has not
globalThis.location = { origin: 'http://127.0.0.1:' + T.port };
const real = fetch;
globalThis.fetch = (u, o) => real(new URL(u, location.origin), o);
/** two networks that do not let anything straight through */
globalThis.RTCPeerConnection = class {
  createDataChannel = () => ({ readyState: 'connecting', close() {} });
  createOffer = async () => ({ type: 'offer', sdp: '' });
  setLocalDescription = async (d) => (this.localDescription = { type: d.type, sdp: 'v=0\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\n' }); // prettier-ignore
  setRemoteDescription = async () => {};
  createAnswer = async () => ({ type: 'answer', sdp: '' });
  addIceCandidate = async () => {};
  close() {}
};
if (how === 'world') delete globalThis.RTCPeerConnection;
if (how === 'flood') await flood();
else await duel();
async function duel() {
  const { openRoom, joinRoom, joinServer } = await import('../game/js/rip/net/connect.js'),
    { SAMPLES } = await import('../game/js/rip/words.js'),
    { Bot } = await import('../game/js/rip/cup/bot.js'),
    me = (i) => ({ name: 'P' + i, person: 'p0' + (i + 1), ripper: { ...SAMPLES[i], bond: 145 }, cord: 'string' }),
    speed = how === 'clean' ? 3 : 1;
  if (how === 'shared') {
    const privateRoom = await openRoom(me(0));
    const [a,b] = await Promise.all([joinServer(me(0)), joinServer(me(1))]);
    const [host,guest] = a.hosting ? [a,b] : [b,a];
    await till(() => guest.who(guest.id), 3000, 'shared roster');
    ok(host.shared && guest.shared && host.code === guest.code && host.code !== privateRoom.code, 'single separate shared lobby');
    ok(guest.doc.mode === 'world' && host.doc.people.length === 2, 'both in world');
    guest.leave();
    host.leave();
    privateRoom.leave();
    await sleep(300);
    return;
  }
  const A = await openRoom(me(0));
  if (how === 'world') {
    A.choose({ mode: 'world' });
    const guest = await joinRoom(A.code, me(1));
    await till(() => guest.who(guest.id), 3000, 'room list after welcome');
    ok(guest.up?.l.far && guest.doc.mode === 'world', 'open world via relay without peer support');
    ok(!guest.upNext.length && !A.start(), 'no match waiting');
    guest.leave();
    A.leave();
    await sleep(300);
    return;
  }
  const t0 = performance.now(),
    B = await joinRoom(A.code, me(1)),
    took = performance.now() - t0,
    all = [A, B].map((room, i) => ({ room, i }));
  ok(A.code.length === 5, 'five letters');
  ok(B.up?.l.far === true, 'through the relay, not straight');
  ok(took < 5000, `in the room after ${(took / 1000).toFixed(1)} s`);
  for (const c of all)
    c.room.on((what, d) => {
      if (what !== 'battle') return;
      c.on = d.session;
      c.ear = ear(d.session);
      c.me = d.me;
      c.brain = new Bot({ seat: d.me, seed: 9 + c.i, skill: 0.6, style: 'rusher' });
    });
  let was = performance.now();
  const clock = setInterval(() => {
    const now = performance.now(),
      dt = Math.min(0.1, (now - was) / 1000);
    was = now;
    for (const c of all) {
      const s = c.on;
      // steps as a screen makes them
      if (s && !s.closed)
        for (let left = dt * speed; left > 1e-6; left -= 1 / 60) {
          const I = [];
          I[c.me] = s.over ? null : c.brain.think(s.battle);
          s.advance(Math.min(left, 1 / 60), I);
        }
      c.room.tick();
    }
  }, 12);
  B.set({ ready: true });
  await till(() => A.who(B.id)?.ready, 5000, 'ready');
  ok(A.start(), 'the battle starts');
  await till(() => all.every((c) => c.on), 8000, 'the battle on both');
  // in the middle of it the lines break: they must come back by themselves
  if (how === 'clean') {
    await till(() => A.game?.session.cur > 600, 60000, 'ten seconds of battle');
    const old = B.up.l;
    T.cut();
    await till(() => !old.open, 3000, 'the line is cut');
    await till(() => B.up?.l !== old && B.up?.l.open && B.up.l.far && A.who(B.id)?.here, 14000, 'back again');
  }
  const pings = [],
    look = setInterval(() => B.game?.session.ping && pings.push(B.game.session.ping), 200);
  await till(() => all.every((c) => c.on?.over), 170e3, 'the end of the battle');
  clearInterval(look);
  const [a, b] = all.map((c) => c.on);
  await till(() => A.doc.matches.every((m) => !m.on) && B.doc.matches.every((m) => !m.on), 8000, 'the result counts');
  ok(a.stats.desync === 0 && b.stats.desync === 0, 'the same on both');
  ok(a.points.join() === b.points.join() && a.winner === b.winner && a.winner >= 0, 'the same result: ' + a.points + ' and ' + b.points); // prettier-ignore
  if (how === 'bad') ok(same([all[0].ear, all[1].ear]), 'both were told the same story');
  ok(
    all.every((c) => !c.ear.wrong.length),
    'nothing told twice',
  );
  ok(!all.some((c) => c.ear.all.includes('bot')), 'nobody was replaced by a computer');
  console.log(`  ${a.points.join(':')}, ${(a.cur / 60).toFixed(0)} s of battle, in the room after ${(took / 1000).toFixed(1)} s, ping p50 ${Math.round(quant(pings, 0.5))} p95 ${Math.round(quant(pings, 0.95))} ms, ${T.count.pieces} pieces, ${T.count.lost} late, rolls ${a.stats.rolls} ${b.stats.rolls}`); // prettier-ignore
  clearInterval(clock);
  B.leave();
  A.leave();
  await sleep(300);
}
async function flood() {
  const post = (what, b) => fetch('/net/' + what, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }).then((r) => r.json()), // prettier-ignore
    ws = () => {
      const w = new WebSocket(location.origin.replace('http', 'ws') + '/net/relay');
      w.binaryType = 'arraybuffer';
      w.got = w.bytes = 0;
      w.onmessage = (e) => ((w.got += 1), (w.bytes += e.data.byteLength));
      w.done = new Promise((r) => (w.onclose = (e) => r(e.code)));
      w.up = new Promise((r) => (w.onopen = r));
      return w;
    },
    within = (p, ms) => Promise.race([p, sleep(ms).then(() => 'still there')]),
    out = async (w, ms) => (await within(w.done, ms)) !== 'still there';
  const h = await post('host', {}),
    sit = async (seat) => {
      const w = ws();
      await w.up;
      w.send(JSON.stringify({ code: seat.code, id: seat.id, key: seat.key }));
      await sleep(150);
      return w;
    },
    host = await sit(h),
    good = await sit(await post('join', { code: h.code })),
    seatOf = async () => sit(await post('join', { code: h.code })),
    packet = (n, kind = 0) => {
      const a = new Uint8Array(n);
      a[0] = kind;
      return a;
    };
  // a flood of fast ones: most are dropped, and then they are out
  const loud = await seatOf();
  let was = host.bytes;
  for (let i = 0; i < 30000 && loud.readyState === 1; i++) loud.send(packet(100));
  ok(await out(loud, 4000), 'who floods with small ones is out');
  ok(host.bytes - was < 400e3, 'and little of it arrives: ' + (host.bytes - was));
  const big = await seatOf();
  was = host.bytes;
  for (let i = 0; i < 200 && big.readyState === 1; i++) big.send(packet(32000, 1));
  ok(await out(big, 4000), 'who floods with big ones is out');
  ok(host.bytes - was < 720e3, 'and little of it arrives: ' + (host.bytes - was));
  const long = await seatOf();
  long.send(packet(40000, 1));
  ok(await out(long, 2000), 'nothing long');
  // a stolen place, and no words at all
  const thief = ws();
  await thief.up;
  thief.send(JSON.stringify({ code: h.code, id: 'host', key: 'x'.repeat(24) }));
  ok(await out(thief, 2000), 'no place without its key');
  ok(await out(ws(), 7000), 'who says nothing has to go');
  // guest to guest: only at the same table, and the server says who it was
  const list = (w) => (
      (w.list = []), (w.onmessage = (e) => ((w.got += 1), w.list.push([...new Uint8Array(e.data)]))), w
    ),
    s1 = await post('join', { code: h.code }),
    s2 = await post('join', { code: h.code }),
    g1 = list(await sit(s1)),
    g2 = list(await sit(s2)),
    n1 = +s1.id.slice(1),
    n2 = +s2.id.slice(1),
    h9 = await post('host', {}),
    host9 = list(await sit(h9)),
    s9 = await post('join', { code: h9.code }),
    g9 = list(await sit(s9)),
    n9 = +s9.id.slice(1),
    to = (n, kind, ...more) => new Uint8Array([kind, n >> 8, n & 255, ...more]),
    said = (w, x) => w.list.filter((a) => a[0] < 3 && a[3] === x);
  was = host.got;
  for (const kind of [0, 1, 2]) g1.send(to(n2, kind, 70 + kind));
  await sleep(150);
  ok([70, 71, 72].every((x, k) => said(g2, x).join() === [k, n1 >> 8, n1 & 255, x].join()), 'from guest to guest, with the number of the sender'); // prettier-ignore
  ok(host.got === was, 'and the host has no part in it');
  // the numbers of both rooms are the same few: what somebody writes to one must stay in their own room
  const there = [host9, g9].map((w) => w.list.length);
  for (let n = 0; n < 40; n++) g1.send(to(n, 1, 90));
  await sleep(200);
  ok(!said(g9, 90).length && !said(host9, 90).length && [host9, g9].every((w, i) => w.list.length === there[i]), 'nothing gets into another room'); // prettier-ignore
  ok(said(g2, 90).length === 1, 'once to whom it was for');
  // pretending: whatever number they write, it is their own that arrives. And nobody can say that somebody came or went
  g2.list.length = 0;
  g1.send(to(n2, 1, 91, n9 >> 8, n9 & 255));
  await sleep(100);
  ok(
    said(g2, 91).every((a) => ((a[1] << 8) | a[2]) === n1) && said(g2, 91).length === 1,
    'nobody speaks for somebody else',
  );
  g1.close();
  await sleep(200);
  ok(
    g2.list.some((a) => a[0] === 4 && ((a[1] << 8) | a[2]) === n1),
    'who was talked to hears that they are gone',
  );
  const liar = await seatOf();
  liar.send(to(n2, 4, 0));
  ok(await out(liar, 2000), 'who plays the server is out');
  const noisy = await seatOf();
  was = g2.bytes;
  g2.onmessage = (e) => (g2.bytes += e.data.byteLength);
  for (let i = 0; i < 30000 && noisy.readyState === 1; i++) noisy.send(new Uint8Array([0, n2 >> 8, n2 & 255, ...new Array(97).fill(0)])); // prettier-ignore
  ok(await out(noisy, 4000), 'who floods a guest is out');
  ok(g2.readyState === 1 && g2.bytes - was < 400e3, 'and that guest is still there: ' + (g2.bytes - was));
  for (const w of [g2, g9, host9]) w.close();
  // only so many lines from one address
  const many = Array.from({ length: 40 }, ws);
  // the laptop may be busy: until each of them knows, but before those who say nothing have to go
  for (const t = Date.now(); many.some((w) => w.readyState === 0) && Date.now() - t < 4000; ) await sleep(50);
  const open = many.filter((w) => w.readyState === 1).length;
  ok(open > 10 && open <= 24, 'so many lines from one address: ' + open);
  many.forEach((w) => w.close());
  // and through all of it, the one who only plays
  was = host.got;
  for (let i = 0; i < 60; i++) good.send(packet(60)), await sleep(16);
  await sleep(200);
  ok(good.readyState === 1 && host.readyState === 1 && host.got - was >= 60, 'the others play on: ' + (host.got - was));
}
T.stop();
over();
