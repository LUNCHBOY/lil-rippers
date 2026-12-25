// Three people behind the pretend tunnel, each on a line of 72 ms there and back, so 145 from one to another: the host and two guests who battle each other. The real server, codes and rooms;
// only the browser's straight connection is a pretend one that opens, goes dumb or breaks when we say so (`sky`).
//   far     nothing straight at all: how long there and back between two guests, and between a guest and the host
//   home    as far, but the host has opened the page on the computer of the server itself, at localhost: one line less
//   moves   in the middle of the battle the straight way opens, goes dumb, comes back, breaks: nobody may notice, and both end with the same bits
import { spawn } from 'node:child_process';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { ok, over, ear, same, quant } from './net-kit.mjs';
import { tunnel } from './net-tunnel.mjs';
const how = process.argv[2],
  PING = 72; // measured on the real one
if (!how) {
  const all = await Promise.all(
    ['far', 'home', 'moves'].map(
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
const server = spawn(process.execPath, ['serve.mjs', '--friends', '--at=https://tops.example'], { env: { ...process.env, PORT: port, LAN: '' }, stdio: ['ignore', 'pipe', 'inherit'] }); // prettier-ignore
process.on('exit', () => server.kill());
await new Promise((r) => server.stdout.once('data', r));
const T = await tunnel(port, { ping: PING }),
  sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
  till = async (f, ms, what) => {
    for (const t = Date.now(); !f(); await sleep(20)) if (Date.now() - t > ms) return ok(false, 'waited for: ' + what);
    return true;
  };
globalThis.location = { origin: how === 'home' ? 'http://localhost:' + port : 'http://127.0.0.1:' + T.port };
const real = fetch;
globalThis.fetch = (u, o) => real(new URL(u, location.origin), o);
/** straight connections: whether there are any, whether they carry anything, how long it takes there and back */
const sky = { open: false, dumb: false, ping: 40, all: new Map(), made: 0 };
globalThis.RTCPeerConnection = class {
  constructor() {
    this.id = ++sky.made;
    this.ch = {};
    sky.all.set(this.id, this);
  }
  createDataChannel(name) {
    let last = 0;
    const c = (this.ch[name] = { readyState: 'connecting', bufferedAmount: 0, close() {} });
    c.send = (d) => {
      const q = this.to?.ch[name],
        at = (last = Math.max(last, performance.now() + sky.ping / 2)),
        m = typeof d === 'string' ? d : new Uint8Array(d).slice().buffer;
      if (!sky.dumb) setTimeout(() => q?.readyState === 'open' && q.onmessage({ data: m }), at - performance.now());
    };
    return c;
  }
  sdp = (type) => ({ type, sdp: `v=0\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\na=x:${this.id}\r\n` });
  createOffer = async () => this.sdp('offer');
  createAnswer = async () => this.sdp('answer');
  setLocalDescription = async (d) => void (this.localDescription = d);
  setRemoteDescription = async (d) => {
    this.remoteDescription = d;
    this.to = sky.all.get(+/a=x:(\d+)/.exec(d.sdp)[1]);
    if (d.type === 'answer') this.asks = true;
  };
  addIceCandidate = async () => {};
  close() {
    if (!sky.all.delete(this.id)) return;
    for (const p of [this, this.to]) for (const c of Object.values(p?.ch || {})) if (c.readyState !== 'closed') (c.readyState = 'closed'), setTimeout(() => c.onclose?.(), 5); // prettier-ignore
  }
};
setInterval(() => {
  if (!sky.open) return;
  for (const p of sky.all.values())
    if (p.asks && p.to) {
      p.asks = false;
      const l = [p, p.to].flatMap((q) => Object.values(q.ch));
      for (const c of l) c.readyState = 'open';
      for (const c of l) c.onopen?.();
    }
}, 20).unref();
const { openRoom, joinRoom, server: server_ } = await import('../game/js/rip/net/connect.js'),
  { SAMPLES } = await import('../game/js/rip/words.js'),
  { Bot } = await import('../game/js/rip/cup/bot.js'),
  me = (i) => ({ name: 'P' + i, person: 'p0' + (i + 1), ripper: { ...SAMPLES[i % 3], bond: 145 }, cord: 'string' }),
  A = await openRoom(me(0));
if (how === 'home') {
  ok((await server_()).at === 'https://tops.example', 'Copy link gives the public address');
  await till(() => A.relay?.ws.readyState === 1, 4000, 'the line of the host');
  location.origin = 'http://127.0.0.1:' + T.port; // from here on everybody comes from outside
}
const B = await joinRoom(A.code, me(1)),
  C = await joinRoom(A.code, me(2)),
  all = [A, B, C].map((room, i) => ({ room, i }));
let was = performance.now(),
  most = 0;
for (const c of all)
  c.room.on((what, d) => {
    if (what === 'dare' && d.how === 'ask') c.room.dare(d.id);
    if (what === 'end') c.end = d?.why || 'end';
    if (what !== 'battle' || c.i === 0 || d.me < 0) return;
    c.on = d.session;
    c.ear = ear(d.session);
    c.me = d.me;
    c.brain = new Bot({ seat: d.me, seed: 9 + c.i, skill: 0.6, style: 'rusher' });
  });
let n = 0;
const clock = setInterval(() => {
  const now = performance.now(),
    dt = Math.min(0.1, (now - was) / 1000);
  was = now;
  n++;
  for (const c of all) {
    const s = c.on;
    if (s && !s.closed) {
      const from = s.cur,
        I = [];
      I[c.me] = s.over ? null : c.brain.think(s.battle);
      s.advance(dt, I);
      // how long a screen shows no new tick in the middle of a battle
      if (s.ready && !s.over && s.cur === from) c.still = (c.still || 0) + dt;
      else c.still = 0;
      if (s.cur > 200) most = Math.max(most, c.still);
      if (s.cur > 240 && !s.over) (c.all = (c.all || 0) + dt), (c.slow = (c.slow || 0) + (s.brake < 1 ? dt : 0)), (c.lost = (c.lost || 0) + dt * (1 - Math.min(1, s.brake ?? 1))); // prettier-ignore
    }
    if (n % 20 === 0) c.room.whereabouts({ at: 'alley', do: s && !s.over ? 'battle' : 'walk' });
    c.room.tick();
  }
}, 12);
await till(() => all.every((c) => c.room.doc.people.filter((p) => p.here).length === 3), 8000, 'three in the room');
await sleep(how === 'moves' ? 3500 : 6000);
ok(B.up.l.far && C.up.l.far, 'both are here through the server');
const wire = (r, q) => r.wires.get(q.id)?.l;
B.dare(C.id);
await till(() => all[1].on && all[2].on, 9000, 'the two guests battle');
const [b, c] = [all[1], all[2]],
  pings = { gg: [], hg: [], near: [] },
  look = setInterval(() => {
    const p = b.on?.ping;
    if (!p || b.on.over || b.on.cur < 240) return;
    (wire(B, C)?.far === false && wire(C, B)?.far === false ? pings.near : pings.gg).push(p);
    if (A.pings[B.id]) pings.hg.push(A.pings[B.id]);
  }, 200);
const say = (l) => (l.length ? `p50 ${Math.round(quant(l, 0.5))} p95 ${Math.round(quant(l, 0.95))} ms` : 'none');
if (how === 'moves') {
  const both = (far) => [wire(B, C), wire(C, B), B.up?.l].every((l) => l && l.open && l.far === far),
    up = B.up,
    w = wire(B, C),
    step = async (what, far, ms, f) => {
      const t = performance.now(),
        cur = b.on.cur;
      f();
      if (await till(() => both(far), ms, what))
        console.log(`  ${what}: ${Math.round(performance.now() - t)} ms, at tick ${cur}`);
      ok(!b.on.over && !c.on.over, 'the battle is still on: ' + what);
      await sleep(2500);
    };
  await till(() => b.on.cur > 240, 20000, 'they are at it');
  ok(both(true), 'through the server to begin with');
  await step('the straight way opens', false, 26000, () => (sky.open = true));
  await step('it goes dumb without a word', true, 4000, () => (sky.dumb = true));
  await step('it can be heard again', false, 26000, () => (sky.dumb = false));
  await step('it breaks', true, 4000, () => ((sky.open = false), [...sky.all.values()].forEach((p) => p.close())));
  ok(B.up === up && wire(B, C) === w && !B.up.dead, 'the room has not noticed any of it');
}
await till(() => b.on.over && c.on.over, 150e3, 'the end of the battle');
clearInterval(look);
await till(() => all.every((q) => q.room.doc.matches.every((m) => !m.on)), 8000, 'the result counts');
ok(b.on.stats.desync === 0 && c.on.stats.desync === 0, 'the same on both');
ok(b.on.points.join() === c.on.points.join() && b.on.winner === c.on.winner && b.on.winner >= 0, 'the same result');
// the last tick both are sure of. The battles on the screens go on from there, each at its own tick
const last = [b, c].map(({ on }) => on.checks.find((k) => k.tick === on.sealed?.tick)),
  bits = (k) => Buffer.from(new Uint8Array(k.state.buffer, k.state.byteOffset, k.state.byteLength)).toString('hex');
ok(last[0] && last[1] && last[0].tick === last[1].tick && bits(last[0]) === bits(last[1]), 'the same bits at the end: ' + last.map((k) => k?.tick)); // prettier-ignore
ok(same([b.ear, c.ear]), 'both were told the same story');
ok(!b.ear.wrong.length && !c.ear.wrong.length, 'nothing told twice');
ok(!b.ear.all.includes('bot') && !b.ear.all.includes('away'), 'nobody was missed');
ok(!all.some((q) => q.end), 'everybody is still in the room');
if (how !== 'moves') ok(quant(pings.gg, 0.5) < PING * 2.6, 'no detour through the host: ' + say(pings.gg));
console.log(`  guest to guest ${say(pings.gg)}, straight ${say(pings.near)}, host to guest ${say(pings.hg)}, longest stand still ${Math.round(most * 1000)} ms, rolls ${b.on.stats.rolls} ${c.on.stats.rolls}`); // prettier-ignore
if (how === 'home') ok(quant(pings.hg, 0.5) < PING * 1.8, 'only one line between host and guest: ' + say(pings.hg));
if (wire(B, C)?.trip) console.log(`  the ways themselves: guest to guest ${Math.round(wire(B, C).trip)}, guest to host ${Math.round(B.up.l.trip)} ms`); // prettier-ignore
console.log(`  clock held back: ${[b, c].map((q) => `${((q.slow / q.all) * 100).toFixed(1)}% of the time, ${((q.lost / q.all) * 100).toFixed(1)}% slower on the whole`).join(' | ')}`); // prettier-ignore
if (how === 'far') {
  // the host leaves: one of the two goes on, the other stays with them, and somebody new gets in with the code
  A.leave();
  const here = (l, n) => l.every((r) => r.doc.people.filter((p) => p.here).length === n);
  await till(() => (B.hosting || C.hosting) && here([B, C], 2), 15000, 'one of the guests is the host now');
  const h = B.hosting ? B : C;
  await till(() => h.relay?.ws.readyState === 1 && h.code, 8000, 'their door is open');
  const D = await joinRoom(h.code, me(1)).catch((e) => void ok(false, 'somebody new: ' + (e.why || e.message)));
  if (D) all.push({ room: D, i: 0 }), await till(() => here([B, C, D], 3), 8000, 'three again');
  await sleep(17000);
  ok(D && [B, C, D].every((r) => !r.over) && here([B, C, D], 3), 'and it stays so');
  D?.leave();
}
clearInterval(clock);
C.leave(), B.leave(), A.leave();
await sleep(400);
T.stop();
over();
