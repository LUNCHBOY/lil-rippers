import { describe, it, before, after, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { rooms } from '../rooms.mjs';
import { relay } from '../relay.mjs';
import { hasRooms, Mail, resetDiscoveryCache, combineSignals } from '../game/js/net/transport.js';
import { server, openRoom, joinServer, joinRoom } from '../game/js/rip/net/connect.js';
import { print } from '../game/js/rip/net/print.js';
import { SAMPLES } from '../game/js/rip/words.js';

const P = print();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const makeMe = (name = 'Tester') => ({
  person: 'p01',
  name,
  cord: 'string',
  ripper: { ...SAMPLES[0], bond: 10, steps: { crown: 0, weight: 0, tip: 0 } },
});

/** Minimal fake AuthRoom that sends valid Room `welcome` + `room` messages over the relay adapter */
function createMockAuthRoom(code, opts = {}) {
  const peers = new Map();
  let nextId = 1;
  return {
    code,
    peers,
    detached: [],
    attach(seatN, adapter) {
      peers.set(seatN, { adapter, id: 0 });
    },
    detach(seatN) {
      peers.delete(seatN);
      this.detached.push(seatN);
    },
    onJson(seatN, adapter, msg) {
      if (msg?.t === 'hello') {
        if (opts.holdWelcome) return; // keep waiting to test cancellation during welcome
        const id = nextId++;
        const peer = peers.get(seatN);
        if (peer) peer.id = id;
        const doc = {
          v: 1,
          rev: 1,
          term: 1,
          host: 0,
          creator: 1,
          serverAuth: true,
          mode: opts.mode || 'world',
          duel: 'stay',
          arena: '',
          people: [
            {
              id,
              seat: seatN,
              here: true,
              ready: false,
              name: msg.me?.name || 'Tester',
              person: msg.me?.person || 'p01',
              cord: msg.me?.cord || 'string',
              ripper: msg.me?.ripper || makeMe().ripper,
              bag: '0.0.0.0',
            },
          ],
          matches: [],
          cup: null,
          swap: null,
        };
        adapter.sendJson({ t: 'welcome', id, token: 'tok-' + id, host: 0, serverAuth: true, creator: 1 });
        adapter.sendJson({ t: 'room', doc });
      }
    },
    onBinary() {},
  };
}

/** Spin up an in-process HTTP + WebSocket relay server with request counters and configurable delays */
async function startTestServer(cfg = {}) {
  const counts = { hello: 0, lobby: 0, host: 0, join: 0, poll: 0, send: 0, close: 0 };
  const bodies = { host: [] };
  const authRooms = new Map();
  let mode = {
    serverAuth: cfg.serverAuth ?? true,
    holdWelcome: false,
    helloDelay: 0,
    lobbyDelay: 0,
    hostDelay: 0,
    joinDelay: 0,
  };

  let table;
  table = rooms({
    relay: true,
    routeRates: null,
    lobbyHandler: () => {
      let code = [...authRooms.keys()].find((c) => authRooms.get(c).isLobby);
      if (!code) {
        const opened = table.openServerRoom();
        code = opened.code;
        const ar = createMockAuthRoom(code, { mode: 'world', get holdWelcome() { return mode.holdWelcome; } });
        ar.isLobby = true;
        authRooms.set(code, ar);
      }
      return { ...table.joinSeat(code), shared: true };
    },
    hostHandler: () => {
      const opened = table.openServerRoom();
      const ar = createMockAuthRoom(opened.code, { mode: 'duel', get holdWelcome() { return mode.holdWelcome; } });
      authRooms.set(opened.code, ar);
      return table.joinSeat(opened.code);
    },
  });
  const p2pTable = rooms({ relay: true, routeRates: null });

  const rel = relay(table, {
    allowedOrigin: () => true,
    getAuthRoom: (code) => authRooms.get(code) || null,
  });

  const httpServer = http.createServer(async (req, res) => {
    const m = /^\/net\/([a-z]+)$/.exec(req.url || '');
    if (req.method === 'POST' && m) {
      const what = m[1];
      if (Object.hasOwn(counts, what)) counts[what]++;
      const delay = mode[what + 'Delay'] || 0;
      if (delay > 0) {
        await new Promise((resolve) => {
          const t = setTimeout(resolve, delay);
          req.on('close', () => {
            clearTimeout(t);
            resolve();
          });
        });
        if (req.destroyed || res.destroyed) return;
      }
    }
    const activeTable = mode.serverAuth ? table : p2pTable;
    await activeTable.handle(req, res);
    if (!res.headersSent) {
      res.writeHead(404);
      res.end();
    }
  });

  httpServer.on('upgrade', (req, sock) => {
    if (req.url === '/net/relay') rel.upgrade(req, sock, '127.0.0.1');
    else sock.destroy();
  });

  await new Promise((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
  const { port } = httpServer.address();
  const origin = `http://127.0.0.1:${port}`;
  const wsUrl = `ws://127.0.0.1:${port}/net/relay`;

  return {
    origin,
    wsUrl,
    counts,
    bodies,
    mode,
    table,
    rel,
    authRooms,
    resetCounts() {
      for (const k of Object.keys(counts)) counts[k] = 0;
      bodies.host.length = 0;
    },
    async close() {
      rel.stop();
      table.stop();
      p2pTable.stop();
      await new Promise((resolve) => httpServer.close(resolve));
    },
  };
}

describe('Connecting fast-path, caching, cancellation, and relay single-buffer framing', () => {
  let srv;
  let prevWin;
  let prevLoc;
  let prevRtc;
  let prevFetch;
  let rtcCreated = 0;
  const openRooms = [];

  before(async () => {
    srv = await startTestServer({ serverAuth: true });
    prevWin = globalThis.window;
    prevLoc = globalThis.location;
    prevRtc = globalThis.RTCPeerConnection;
    prevFetch = globalThis.fetch;
  });

  beforeEach(() => {
    rtcCreated = 0;
    srv.resetCounts();
    srv.mode.serverAuth = true;
    srv.mode.holdWelcome = false;
    srv.mode.helloDelay = 0;
    srv.mode.lobbyDelay = 0;
    srv.mode.hostDelay = 0;
    srv.mode.joinDelay = 0;
    globalThis.fetch = prevFetch;
    globalThis.location = { origin: srv.origin, hostname: '127.0.0.1', protocol: 'http:' };
    globalThis.window = {
      location: globalThis.location,
      desktop: { serverUrl: srv.origin, isDesktop: true },
    };
    // Simulate browser/Electron where WebRTC exists so HEAD=2500ms WOULD trigger if not skipped
    globalThis.RTCPeerConnection = class FakeRTC {
      constructor() {
        rtcCreated++;
        throw new Error('RTCPeerConnection must not be called for serverAuth rooms');
      }
    };
    resetDiscoveryCache();
  });

  afterEach(async () => {
    while (openRooms.length) {
      const r = openRooms.pop();
      try {
        r.leave();
        r.relay?.end();
      } catch {}
    }
    globalThis.fetch = prevFetch;
    await sleep(60);
  });

  after(async () => {
    globalThis.window = prevWin;
    globalThis.location = prevLoc;
    globalThis.RTCPeerConnection = prevRtc;
    globalThis.fetch = prevFetch;
    resetDiscoveryCache();
    await srv.close();
  });

  it('serverAuth joinServer/openRoom/joinRoom connect in < 500ms with zero WebRTC, zero /net/poll, and aborted mail.stop', async () => {
    const createdMails = [];
    const origLobby = Mail.lobby;
    const origHost = Mail.host;
    const origJoin = Mail.join;
    Mail.lobby = async (...args) => {
      const m = await origLobby(...args);
      createdMails.push(m);
      return m;
    };
    Mail.host = async (...args) => {
      const m = await origHost(...args);
      createdMails.push(m);
      return m;
    };
    Mail.join = async (...args) => {
      const m = await origJoin(...args);
      createdMails.push(m);
      return m;
    };

    try {
      // 1. joinServer
      const t0 = performance.now();
      const worldPhases = [];
      const worldRoom = await joinServer(makeMe('WorldPlayer'), null, {
        onPhase: (p) => worldPhases.push(p),
      });
      const dtWorld = performance.now() - t0;
      openRooms.push(worldRoom);
      assert.ok(dtWorld < 500, `joinServer took ${dtWorld.toFixed(1)}ms (expected < 500ms)`);
      assert.equal(rtcCreated, 0, 'zero RTCPeerConnection created on serverAuth joinServer');
      assert.equal(srv.counts.poll, 0, 'zero /net/poll requests on serverAuth joinServer');
      assert.equal(createdMails.at(-1).stop.signal.aborted, true, 'mail.stop.signal.aborted === true');
      assert.deepEqual(worldPhases, ['server', 'world', 'peer']);

      // 2. openRoom
      const t1 = performance.now();
      const openPhases = [];
      const hostRoom = await openRoom(makeMe('HostPlayer'), {
        onPhase: (p) => openPhases.push(p),
      });
      const dtOpen = performance.now() - t1;
      openRooms.push(hostRoom);
      assert.ok(dtOpen < 500, `openRoom took ${dtOpen.toFixed(1)}ms (expected < 500ms)`);
      assert.equal(rtcCreated, 0, 'zero RTCPeerConnection created on serverAuth openRoom');
      assert.equal(srv.counts.poll, 0, 'zero /net/poll requests on serverAuth openRoom');
      assert.equal(createdMails.at(-1).stop.signal.aborted, true, 'openRoom mail.stop.signal.aborted === true');
      assert.deepEqual(openPhases, ['server', 'host', 'peer']);

      // 3. joinRoom (joins the serverAuth room opened above)
      const t2 = performance.now();
      const joinPhases = [];
      const guestRoom = await joinRoom(hostRoom.code, makeMe('GuestPlayer'), '', {
        onPhase: (p) => joinPhases.push(p),
      });
      const dtJoin = performance.now() - t2;
      openRooms.push(guestRoom);
      assert.ok(dtJoin < 500, `joinRoom took ${dtJoin.toFixed(1)}ms (expected < 500ms)`);
      assert.equal(rtcCreated, 0, 'zero RTCPeerConnection created on serverAuth joinRoom');
      assert.equal(srv.counts.poll, 0, 'zero /net/poll requests on serverAuth joinRoom');
      assert.equal(createdMails.at(-1).stop.signal.aborted, true, 'joinRoom mail.stop.signal.aborted === true');
      assert.deepEqual(joinPhases, ['server', 'peer']);
      assert.equal(guestRoom.doc.serverAuth, true, 'joinRoom sets room.doc.serverAuth = true');
    } finally {
      Mail.lobby = origLobby;
      Mail.host = origHost;
      Mail.join = origJoin;
    }
  });

  it('hasRooms() + server() + stale() reuse fresh < 5s hello response (only 1 /net/hello per open/join)', async () => {
    const room = await openRoom(makeMe('CacheTester'));
    openRooms.push(room);
    assert.equal(srv.counts.hello, 1, `expected exactly 1 /net/hello POST, got ${srv.counts.hello}`);

    // A second join immediately after also reuses the 5s cache (still 1 /net/hello total)
    const room2 = await joinRoom(room.code, makeMe('CacheTester2'));
    openRooms.push(room2);
    assert.equal(srv.counts.hello, 1, `second join within 5s should reuse cache, got ${srv.counts.hello}`);

    // Explicit force: true bypasses cache and triggers 1 fresh /net/hello
    const fresh = await server({ force: true });
    assert.equal(fresh.rooms, true);
    assert.equal(srv.counts.hello, 2, `server({ force: true }) should issue 1 fresh /net/hello, got ${srv.counts.hello}`);
  });

  it('Mail.host({ v, signal }) does not serialize signal into JSON body', async () => {
    const sentHostBodies = [];
    globalThis.fetch = async (url, init) => {
      if (String(url).endsWith('/net/host') && init?.body) {
        sentHostBodies.push(JSON.parse(init.body));
      }
      return prevFetch(url, init);
    };
    const ac = new AbortController();
    const room = await openRoom(makeMe('HostBodyCheck'), { signal: ac.signal });
    openRooms.push(room);
    assert.equal(sentHostBodies.length, 1);
    assert.equal('signal' in sentHostBodies[0], false, 'signal must not be serialized into /net/host JSON body');
    assert.equal(sentHostBodies[0].v, P);
  });

  it('onPhase emits non-serverAuth host sequence for openRoom and joinServer', async () => {
    srv.mode.serverAuth = false;
    const openPhases = [];
    const r1 = await openRoom(makeMe('P2PHost'), { onPhase: (p) => openPhases.push(p) });
    openRooms.push(r1);
    assert.deepEqual(openPhases, ['server', 'host']);

    const worldPhases = [];
    const r2 = await joinServer(makeMe('P2PWorldHost'), null, { onPhase: (p) => worldPhases.push(p) });
    openRooms.push(r2);
    assert.deepEqual(worldPhases, ['server', 'world', 'host']);
    assert.equal(r2.shared, true);
  });

  it('deduplicates concurrent hasRooms() calls and isolates caller cancellation', async () => {
    srv.mode.helloDelay = 120;
    const ac1 = new AbortController();
    const ac2 = new AbortController();

    const p1 = hasRooms({ signal: ac1.signal });
    const p2 = hasRooms({ signal: ac2.signal });

    await sleep(30);
    ac1.abort();

    await assert.rejects(p1, (e) => e?.name === 'AbortError');
    const res2 = await p2;
    assert.equal(res2?.rooms, true, 'second caller resolves cleanly when first caller cancels');
    assert.equal(srv.counts.hello, 1, `concurrent hasRooms() should only send 1 /net/hello (got ${srv.counts.hello})`);

    // Lone caller abort cancels underlying discovery cleanly
    resetDiscoveryCache();
    srv.resetCounts();
    srv.mode.helloDelay = 300;
    const acLone = new AbortController();
    const pLone = hasRooms({ signal: acLone.signal });
    await sleep(30);
    const t0 = performance.now();
    acLone.abort();
    await assert.rejects(pLone, (e) => e?.name === 'AbortError');
    assert.ok(performance.now() - t0 < 100, 'lone caller abort rejects immediately without waiting for slow server');
  });

  it('skips relative /net/hello on github.io and app:// static hosts without poisoning awayAt on abort', async () => {
    const requestedUrls = [];
    globalThis.window = { location: { hostname: 'lunchboy.github.io', protocol: 'https:', origin: 'https://lunchboy.github.io' } };
    globalThis.location = globalThis.window.location;

    // First attempt: abort during WHERE discovery -> must NOT set awayAt cooldown
    globalThis.fetch = async (url, init) => {
      requestedUrls.push(String(url));
      return new Promise((_, reject) => {
        init?.signal?.addEventListener('abort', () => reject(Object.assign(new Error('Aborted'), { name: 'AbortError' })), { once: true });
      });
    };

    const ac = new AbortController();
    const p = hasRooms({ signal: ac.signal });
    const rejected = assert.rejects(p, (e) => e?.name === 'AbortError');
    await sleep(20);
    ac.abort();
    await rejected;
    assert.ok(
      !requestedUrls.some((u) => u === '/net/hello'),
      `github.io must skip relative /net/hello (got ${JSON.stringify(requestedUrls)})`,
    );
    assert.ok(
      requestedUrls.some((u) => u.includes('online.json')),
      'github.io jumped straight to WHERE discovery',
    );

    // Immediately retry without abort: if awayAt had been poisoned, WHERE would not be fetched again!
    requestedUrls.length = 0;
    globalThis.fetch = async (url, init) => {
      const u = String(url);
      requestedUrls.push(u);
      if (u.includes('online.json')) {
        return new Response(JSON.stringify({ at: srv.origin }), { status: 200, headers: { 'content-type': 'application/json' } });
      }
      return prevFetch(url, init);
    };
    const found = await hasRooms();
    assert.equal(found?.rooms, true, 'retry after cancelled discovery succeeds immediately (awayAt not poisoned)');
    assert.ok(requestedUrls.some((u) => u.includes('online.json')), 'WHERE queried again because prior check was aborted');

    // Also verify app:// protocol skips relative /net/hello immediately
    resetDiscoveryCache();
    requestedUrls.length = 0;
    globalThis.window = { location: { hostname: '', protocol: 'app:', origin: 'app://lil-rippers' } };
    globalThis.location = globalThis.window.location;
    const foundApp = await hasRooms();
    assert.equal(foundApp?.rooms, true);
    assert.ok(!requestedUrls.some((u) => u === '/net/hello'), 'app:// must skip relative /net/hello');
  });

  it('combineSignals aborts on caller signal', () => {
    const ac = new AbortController();
    const combined = combineSignals(ac.signal, 5000);
    assert.equal(combined.aborted, false);
    ac.abort();
    assert.equal(combined.aborted, true);
  });

  it('AbortSignal cancels joinServer, openRoom, and joinRoom cleanly with why === "cancelled" and cleans up resources', async () => {
    // 1. Pre-aborted signals reject immediately
    const pre = new AbortController();
    pre.abort();
    for (const fn of [
      () => joinServer(makeMe('A'), null, { signal: pre.signal }),
      () => openRoom(makeMe('B'), { signal: pre.signal }),
      () => joinRoom('BBBB', makeMe('C'), '', { signal: pre.signal }),
    ]) {
      await assert.rejects(fn, (e) => e?.why === 'cancelled');
    }
    assert.equal(srv.counts.hello, 0, 'pre-aborted calls do not send /net/hello');

    // 2. Abort mid-flight during /net/lobby on joinServer
    srv.mode.lobbyDelay = 250;
    const acLobby = new AbortController();
    const pLobby = joinServer(makeMe('CancelLobby'), null, { signal: acLobby.signal });
    const lobbyRejected = assert.rejects(pLobby, (e) => e?.why === 'cancelled');
    await sleep(40);
    acLobby.abort();
    await lobbyRejected;
    srv.mode.lobbyDelay = 0;

    // 3. Abort mid-flight during /net/host on openRoom
    srv.mode.hostDelay = 250;
    const acHost = new AbortController();
    const pHost = openRoom(makeMe('CancelHost'), { signal: acHost.signal });
    const hostRejected = assert.rejects(pHost, (e) => e?.why === 'cancelled');
    await sleep(40);
    acHost.abort();
    await hostRejected;
    srv.mode.hostDelay = 0;

    // 4. Abort during guestSeat welcome wait on joinRoom -> closes WebSocket & detaches peer on server
    const liveRoom = await openRoom(makeMe('LiveHost'));
    openRooms.push(liveRoom);
    const authRoom = srv.authRooms.get(liveRoom.code);
    const detachedBefore = authRoom.detached.length;

    srv.mode.holdWelcome = true;
    const acWelcome = new AbortController();
    const pJoin = joinRoom(liveRoom.code, makeMe('CancelWelcome'), '', { signal: acWelcome.signal });
    const joinRejected = assert.rejects(pJoin, (e) => e?.why === 'cancelled');
    // Wait until WebSocket attaches to AuthRoom
    for (let i = 0; i < 40 && authRoom.peers.size < 2; i++) await sleep(15);
    assert.equal(authRoom.peers.size, 2, 'guest WebSocket attached to AuthRoom before cancel');

    acWelcome.abort();
    await joinRejected;

    // Verify server saw WebSocket close & detached the cancelled guest
    for (let i = 0; i < 40 && authRoom.detached.length === detachedBefore; i++) await sleep(15);
    assert.ok(authRoom.detached.length > detachedBefore, 'cancelled joinRoom closed WebSocket and detached from AuthRoom');
  });

  it('relay.mjs single-buffer framing works for < 126B and >= 126B payloads (sendJson, sendFast, and guest-to-guest)', async () => {
    // Part A: AuthRoom sendJson & sendFast across boundary sizes (< 126B, exact 125B/126B, and > 126B)
    const opened = srv.table.openServerRoom();
    const seat = srv.table.joinSeat(opened.code);
    const seatN = +seat.id.slice(1);
    let capturedAdapter = null;
    srv.authRooms.set(opened.code, {
      attach(_n, adapter) {
        capturedAdapter = adapter;
      },
      detach() {},
      onJson() {},
      onBinary() {},
    });

    const ws = new WebSocket(srv.wsUrl);
    ws.binaryType = 'arraybuffer';
    const received = [];
    await new Promise((resolve, reject) => {
      ws.onopen = () => ws.send(JSON.stringify({ code: seat.code, id: seat.id, key: seat.key }));
      ws.onmessage = (e) => {
        const a = new Uint8Array(e.data);
        received.push(a);
        if (a[0] === 3) resolve();
      };
      ws.onerror = reject;
    });
    assert.ok(capturedAdapter, 'authAdapter attached');

    // Test sendJson < 126B, exact 125B WS payload (122B json + 3B header), exact 126B WS payload (123B json + 3B header), and > 300B
    const jsonPayloads = [
      { t: 'sm', v: 1 },
      { t: 'b125', p: 'a'.repeat(122 - '{"t":"b125","p":""}'.length) },
      { t: 'b126', p: 'b'.repeat(123 - '{"t":"b126","p":""}'.length) },
      { t: 'lg', p: 'z'.repeat(400), utf8: 'caf\u00e9-\u2603' },
    ];
    for (const obj of jsonPayloads) capturedAdapter.sendJson(obj);

    // Test sendFast < 126B, exact 122B (125B WS), exact 123B (126B WS), and 300B Uint8Array (including subarray view)
    const backing = new Uint8Array(400);
    for (let i = 0; i < backing.length; i++) backing[i] = (i * 37) & 255;
    const fastPayloads = [
      backing.subarray(5, 29), // 24 bytes (< 126)
      backing.subarray(10, 132), // 122 bytes (total 125 -> 2-byte WS header)
      backing.subarray(10, 133), // 123 bytes (total 126 -> 4-byte WS header)
      backing.subarray(20, 320), // 300 bytes (>= 126)
    ];
    for (const buf of fastPayloads) capturedAdapter.sendFast(buf);

    const expectedTotal = 1 + jsonPayloads.length + fastPayloads.length;
    for (let i = 0; i < 60 && received.length < expectedTotal; i++) await sleep(15);
    assert.equal(received.length, expectedTotal, `expected ${expectedTotal} frames, got ${received.length}`);

    // Verify HERE frame
    assert.equal(received[0][0], 3);
    assert.equal((received[0][1] << 8) | received[0][2], seatN);

    // Verify all sendJson frames
    for (let i = 0; i < jsonPayloads.length; i++) {
      const f = received[1 + i];
      assert.equal(f[0], 2, `json frame ${i} kind=2`);
      assert.equal((f[1] << 8) | f[2], seatN, `json frame ${i} seatN`);
      const decoded = JSON.parse(Buffer.from(f.subarray(3)).toString('utf8'));
      assert.deepEqual(decoded, jsonPayloads[i], `json frame ${i} payload exact match`);
    }

    // Verify all sendFast frames
    for (let i = 0; i < fastPayloads.length; i++) {
      const f = received[1 + jsonPayloads.length + i];
      assert.equal(f[0], 0, `fast frame ${i} kind=0`);
      assert.equal((f[1] << 8) | f[2], seatN, `fast frame ${i} seatN`);
      assert.deepEqual(f.subarray(3), fastPayloads[i], `fast frame ${i} bytes exact match`);
    }
    ws.close();

    // Part B: Guest-to-guest relay via frame() + put() for < 126B and >= 126B
    const [p2pHost, g1Seat] = srv.table.pair();
    const g2Seat = srv.table.joinSeat(p2pHost.code);
    const g1N = +g1Seat.id.slice(1);
    const g2N = +g2Seat.id.slice(1);

    const openWs = (s) =>
      new Promise((resolve, reject) => {
        const sock = new WebSocket(srv.wsUrl);
        sock.binaryType = 'arraybuffer';
        const msgs = [];
        sock.onopen = () => {
          sock.send(JSON.stringify({ code: s.code, id: s.id, key: s.key }));
          resolve({ sock, msgs });
        };
        sock.onmessage = (e) => msgs.push(new Uint8Array(e.data));
        sock.onerror = reject;
      });

    const hostConn = await openWs(p2pHost);
    const g1Conn = await openWs(g1Seat);
    const g2Conn = await openWs(g2Seat);
    await sleep(60);
    g2Conn.msgs.length = 0;

    const sendRelayMsg = (sock, kind, toN, payload) => {
      const out = new Uint8Array(3 + payload.length);
      out[0] = kind;
      out[1] = toN >> 8;
      out[2] = toN & 255;
      out.set(payload, 3);
      sock.send(out);
    };

    const smallMsg = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]); // < 126B
    const largeMsg = new Uint8Array(260); // >= 126B
    for (let i = 0; i < largeMsg.length; i++) largeMsg[i] = (255 - i) & 255;

    sendRelayMsg(g1Conn.sock, 0, g2N, smallMsg); // fast < 126B
    sendRelayMsg(g1Conn.sock, 1, g2N, largeMsg); // sure >= 126B

    for (let i = 0; i < 60 && g2Conn.msgs.length < 2; i++) await sleep(15);
    assert.equal(g2Conn.msgs.length, 2, 'guest 2 received both < 126B and >= 126B relayed frames');

    assert.equal(g2Conn.msgs[0][0], 0);
    assert.equal((g2Conn.msgs[0][1] << 8) | g2Conn.msgs[0][2], g1N, 'server rewrote sender seat to g1N');
    assert.deepEqual(g2Conn.msgs[0].subarray(3), smallMsg);

    assert.equal(g2Conn.msgs[1][0], 1);
    assert.equal((g2Conn.msgs[1][1] << 8) | g2Conn.msgs[1][2], g1N, 'server rewrote sender seat to g1N');
    assert.deepEqual(g2Conn.msgs[1].subarray(3), largeMsg);

    hostConn.sock.close();
    g1Conn.sock.close();
    g2Conn.sock.close();
    await sleep(30);
  });
});
