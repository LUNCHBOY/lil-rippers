// Gate C — 20-Player Relay Cup Stress Test & 25-Player Auto-Sharded Shared World
// Spawns real server/index.mjs with production caps and connects clients via WebSocket relay ONLY (rtc: false).
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { Battle } from '../game/js/rip/sim/battle.js';
import { Bot } from '../game/js/rip/cup/bot.js';
import { checkSeat, specOf } from '../game/js/rip/parts/catalogue.js';
import { packRun } from '../game/js/rip/net/wire.js';
import { print } from '../game/js/rip/net/print.js';
import { SAMPLES, TO_WIN } from '../game/js/rip/words.js';
import { ok, over } from './net-kit.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const P = print();
const repoRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const serverScript = path.join(repoRoot, 'server', 'index.mjs');

const freePort = () =>
  new Promise((resolve) => {
    const s = net.createServer().listen(0, '127.0.0.1', () => {
      const p = s.address().port;
      s.close(() => resolve(p));
    });
  });

async function startServer(dataDir) {
  const port = await freePort();
  const logs = [];
  const child = spawn(process.execPath, [serverScript], {
    cwd: repoRoot,
    env: {
      ...process.env,
      RANKED: dataDir,
      DATA_DIR: dataDir,
      PORT: String(port),
      HOST: '127.0.0.1',
      RELAY: '1',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  child.stdout.on('data', (d) => logs.push(d.toString()));
  child.stderr.on('data', (d) => logs.push(d.toString()));
  const baseUrl = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 80; i++) {
    if (child.exitCode !== null) throw new Error(`server exited: ${logs.join('')}`);
    try {
      const r = await fetch(`${baseUrl}/healthz`, { signal: AbortSignal.timeout(500) });
      if (r.ok) return { child, port, baseUrl, wsUrl: `ws://127.0.0.1:${port}/net/relay`, logs };
    } catch {}
    await sleep(100);
  }
  child.kill('SIGTERM');
  throw new Error(`server timeout: ${logs.join('')}`);
}

async function stopServer(srv) {
  if (!srv || srv.child.exitCode !== null) return;
  const exited = new Promise((resolve) => srv.child.once('exit', resolve));
  srv.child.kill('SIGTERM');
  const w = await Promise.race([exited.then(() => 'exit'), sleep(5000).then(() => 'timeout')]);
  if (w === 'timeout') {
    srv.child.kill('SIGKILL');
    await Promise.race([exited, sleep(2000)]);
  }
}

async function postNet(baseUrl, what, body = {}) {
  const res = await fetch(`${baseUrl}/net/${what}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { status: res.status, json: await res.json() };
}

class RelayPeer {
  constructor(wsUrl, seat, name, i) {
    this.wsUrl = wsUrl;
    this.seat = seat;
    this.name = name;
    this.i = i;
    this.n = seat.id === 'host' ? 0 : +seat.id.slice(1);
    this.id = 0;
    this.doc = null;
    this.jsonMsgs = [];
    this.closeCode = null;
    this.kicked1008 = false;
    this.viaReceived = 0;
    this.ws = new WebSocket(wsUrl);
    this.ws.binaryType = 'arraybuffer';
    this.opened = new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error(`${name} ws open timeout`)), 8000);
      this.ws.onopen = () => {
        clearTimeout(t);
        this.ws.send(JSON.stringify({ code: seat.code, id: seat.id, key: seat.key }));
        resolve();
      };
      this.ws.onerror = () => {
        clearTimeout(t);
        reject(new Error(`${name} ws error`));
      };
    });
    this.ws.onmessage = (e) => {
      const a = new Uint8Array(e.data);
      if (a.length < 3) return;
      const kind = a[0];
      const fromN = (a[1] << 8) | a[2];
      if (kind === 2) {
        try {
          const m = JSON.parse(Buffer.from(a.subarray(3)).toString('utf8'));
          this.jsonMsgs.push({ fromN, m });
          if (m.t === 'welcome') this.id = m.id;
          if (m.t === 'room') this.doc = m.doc;
          if (m.t === 'via') this.viaReceived++;
        } catch {}
      }
    };
    this.ws.onclose = (e) => {
      this.closeCode = e.code;
      if (e.code === 1008) this.kicked1008 = true;
    };
  }
  async join(me) {
    await this.opened;
    this.sendJson({ t: 'hello', print: P, me, key: `key_${String(this.i).padStart(28, '0')}`.slice(0, 32) });
    for (const t0 = Date.now(); !this.id && !this.closeCode && Date.now() - t0 < 8000; ) await sleep(20);
    if (!this.id) throw new Error(`${this.name} failed to welcome (close=${this.closeCode}, msgs=${JSON.stringify(this.jsonMsgs.slice(-3))})`);
    // Keep alive ping
    this.pingTimer = setInterval(() => {
      if (this.ws.readyState === 1) this.sendJson({ t: 'q' });
    }, 4000);
    this.pingTimer.unref?.();
    return this;
  }
  sendJson(obj, toN = 0) {
    if (this.ws.readyState !== 1) return;
    const enc = Buffer.from(JSON.stringify(obj), 'utf8');
    const out = new Uint8Array(3 + enc.length);
    out[0] = 2;
    out[1] = toN >> 8;
    out[2] = toN & 255;
    out.set(enc, 3);
    this.ws.send(out);
  }
  close() {
    clearInterval(this.pingTimer);
    try {
      this.ws.close();
    } catch {}
  }
}

function playMatch(match) {
  const b = new Battle({
    seed: match.seed,
    arena: match.arena,
    specs: match.seats.map(checkSeat).map((s) => specOf(s.ripper, { person: s.person, cord: s.cord, fair: true })),
    rules: { toWin: TO_WIN },
  });
  const bots = [0, 1].map((s) => new Bot({ seat: s, seed: match.seed + s * 17, skill: s === 0 ? 0.8 : 0.6, style: 'rusher' }));
  const logs = [[], []];
  for (let t = 0; t < 60 * 60 * 10; t++) {
    const now = bots
      .map((q) => ({ b: 0, x: 0, z: 0, ...q.think(b) }))
      .map((i) => ({ b: i.b & 63, x: Math.round(i.x) || 0, z: Math.round(i.z) || 0 }));
    now.forEach((i, k) => logs[k].push(i));
    b.step(now);
    const e = b.events.find((q) => q.type === 'end');
    if (e) {
      const runs = logs.map((l) => {
        const out = [];
        for (let f = 0; f < l.length; f += 200) out.push(packRun((k) => l[k], f, Math.min(l.length, f + 200) - 1));
        return out;
      });
      return { winner: e.winner, tick: t + 1, runs };
    }
  }
  throw new Error('cup match did not finish');
}

const makeMe = (i) => ({
  person: `p0${(i % 9) + 1}`,
  name: `Player${i}`,
  cord: 'string',
  ripper: { ...SAMPLES[i % SAMPLES.length], bond: 10, steps: { crown: 0, weight: 0, tip: 0 } },
});

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rip-gate-c-'));
let srv = null;
const allPeers = [];

try {
  // Ensure zero WebRTC P2P is used
  delete globalThis.RTCPeerConnection;

  srv = await startServer(tmp);
  const { baseUrl, wsUrl } = srv;

  // =========================================================================
  // Part 1: 25-Player Auto-Sharded Shared World via POST /net/lobby
  // =========================================================================
  console.log('--- Part 1: 25-Player Auto-Sharded Shared World ---');
  const shardCounts = new Map();
  const lobbyPeers = [];
  for (let i = 1; i <= 25; i++) {
    const res = await postNet(baseUrl, 'lobby', { v: P });
    ok(res.status === 200 && res.json.serverAuth === true && res.json.shared === true, `lobby seat ${i} allocated on ${res.json.code}`);
    const peer = new RelayPeer(wsUrl, res.json, `World${i}`, i);
    allPeers.push(peer);
    await peer.join(makeMe(i));
    lobbyPeers.push(peer);
    shardCounts.set(res.json.code, (shardCounts.get(res.json.code) || 0) + 1);
  }
  await sleep(300);
  const stats1 = await (await fetch(`${baseUrl}/stats`)).json();
  const shardDist = [...shardCounts.entries()].map(([c, n]) => `${c}:${n}`).join(', ');
  console.log(`[INFO] 25-player shard distribution: ${shardDist} | server stats: ${JSON.stringify(stats1.authoritative)}`);
  const sizes = [...shardCounts.values()].sort((a, b) => b - a);
  ok(shardCounts.size === 2, `expected 2 shards for 25 players (got ${shardCounts.size}: ${shardDist})`);
  ok(sizes[0] <= 20, `Shard #1 holds at most 20 players (got ${sizes[0]})`);
  ok(sizes[0] === 20 && sizes[1] === 5, `Shard #1=20 and Shard #2=5 (got ${shardDist})`);
  ok(!lobbyPeers.some((p) => p.kicked1008), 'zero 1008 kicks across 25 shared-world players');

  // Disconnect all 25 world peers cleanly before Part 2
  for (const p of lobbyPeers) p.close();
  await sleep(400);

  // =========================================================================
  // Part 2: 20-Player Relay-Only 8-Player Cup (8 fighters + 12 spectators)
  // =========================================================================
  console.log('--- Part 2: 20-Player Relay-Only 8-Player Cup ---');
  const creatorKey = `cuphost_${'z'.repeat(24)}`.slice(0, 32);
  const hostSeat = await postNet(baseUrl, 'host', { mode: 'cup', version: P, key: creatorKey });
  ok(hostSeat.status === 200 && hostSeat.json.serverAuth === true, `cup room created: ${hostSeat.json.code}`);
  const cupCode = hostSeat.json.code;

  const cupPeers = [];
  for (let i = 0; i < 20; i++) {
    const seat = i === 0 ? hostSeat.json : (await postNet(baseUrl, 'join', { code: cupCode })).json;
    const p = new RelayPeer(wsUrl, seat, i < 8 ? `Fighter${i}` : `Spec${i - 8}`, 100 + i);
    allPeers.push(p);
    await p.join(makeMe(i));
    cupPeers.push(p);
  }
  await sleep(500);
  const byId = new Map(cupPeers.map((p) => [p.id, p]));
  const creator = cupPeers[0];
  ok(creator.doc?.people?.length === 20, `all 20 players in cup room (got ${creator.doc?.people?.length})`);
  ok(!cupPeers.some((p) => p.kicked1008), 'zero 1008 kicks on 20-player room join');

  // Check if server-auth AuthRoom allows starting an 8-player cup directly (note: humans = all 20 here players!)
  creator.sendJson({ t: 'cmd', what: 'mode', mode: 'cup', newCup: true });
  await sleep(200);
  creator.sendJson({ t: 'cmd', what: 'start', force: true });
  await sleep(600);

  let cupDoc = creator.doc;
  console.log(`[INFO] cup started: mode=${cupDoc?.mode}, cup=${!!cupDoc?.cup}, humans=${cupDoc?.cup?.humans?.length}, activeMatches=${cupDoc?.matches?.filter((m) => m.on).length}`);
  ok(cupDoc?.mode === 'cup' && !!cupDoc?.cup, 'cup bracket initialized on server');
  ok((cupDoc?.matches?.filter((m) => m.on).length || 0) >= 1, 'round 1 cup matches started');

  // Import bracket helper to track champion
  const bracket = await import('../game/js/rip/cup/bracket.js');
  const getChampion = (d) => {
    if (!d?.cup) return null;
    try {
      let c = bracket.makeCup(d.cup);
      for (const a of d.cup.acts || []) {
        if (a.type === 'settle') {
          const st = bracket.settler(c);
          while (!st.step(500)) {}
          c = st.cup;
        } else {
          c = bracket.act(c, a);
        }
      }
      return c.champion;
    } catch (e) {
      return `ERR:${e.message}`;
    }
  };

  let droppedOne = false;
  let finalWatched = false;
  let roundsPlayed = 0;

  for (let round = 1; round <= 4; round++) {
    const activeMatches = (creator.doc?.matches || []).filter((m) => m.on);
    if (!activeMatches.length) break;
    roundsPlayed++;
    console.log(`[INFO] Round ${round}: ${activeMatches.length} active match(es)`);

    // On final round (1 active match), have all 12+ spectators request live feed via `via` simultaneously!
    if (activeMatches.length === 1 && !finalWatched) {
      finalWatched = true;
      const fm = activeMatches[0];
      const fighterIds = new Set(fm.seats.map((s) => s.who));
      const spectators = cupPeers.filter((p) => !fighterIds.has(p.id) && p.ws.readyState === 1);
      const sourceId = fm.seats.find((s) => s.who && !s.bot && byId.get(s.who)?.ws.readyState === 1)?.who;
      console.log(`[INFO] Final match ${fm.id}: ${spectators.length} spectators watching source player ${sourceId} via relay`);
      if (sourceId) {
        const sourcePeer = byId.get(sourceId);
        // Spectators ask source for state via relay
        for (const sp of spectators) {
          sp.sendJson({ t: 'via', to: sourceId, m: { t: 's', m: fm.id, q: { t: 'look' } } });
        }
        await sleep(250);
        // Source broadcasts 10 feed chunks to all spectators simultaneously over relay (stress test!)
        for (let tick = 0; tick < 60; tick += 6) {
          for (const sp of spectators) {
            sourcePeer.sendJson({ t: 'via', to: sp.id, m: { t: 's', m: fm.id, q: { t: 'feed', from: tick, data: 'x'.repeat(256) } } });
          }
          await sleep(16);
        }
        await sleep(400);
        const gotFeed = spectators.filter((sp) => sp.viaReceived > 0).length;
        console.log(`[INFO] Spectators receiving relay feed during Final: ${gotFeed}/${spectators.length}`);
        ok(gotFeed === spectators.length, `all ${spectators.length} spectators received Final feed via relay (got ${gotFeed})`);
      }
    }

    // Play every active match in this round
    for (const m of activeMatches) {
      const p0 = byId.get(m.seats[0].who);
      const p1 = byId.get(m.seats[1].who);
      // Simulate 1 mid-match disconnect in Round 1!
      if (round === 1 && !droppedOne && p1 && p1 !== creator) {
        droppedOne = true;
        console.log(`[INFO] Simulating mid-match disconnect of ${p1.name} (id=${p1.id}) during ${m.id}`);
        p1.close();
        await sleep(400);
        // Check whether server turned disconnected seat into a bot AND can finish the match without deadlock!
        const updatedM = creator.doc.matches.find((q) => q.id === m.id);
        const botFlag = updatedM?.seats?.some((s) => s.who === p1.id && s.bot);
        console.log(`[INFO] After disconnect: seat marked bot=${botFlag}, match.on=${updatedM?.on}`);
        ok(!!botFlag, 'AUDIT: disconnected player in AuthRoom match converted to bot for clean takeover');

        // Remaining player submits inputs for both (or just their own) and waits to see if server settles
        const res = playMatch(m);
        for (let i = 0; i < res.runs[0].length; i += 8) {
          const end = i + 8 >= res.runs[0].length ? res.tick : 0;
          p0?.sendJson({ t: 'inputs', m: m.id, runs: res.runs[0].slice(i, i + 8), ...(end && { end }) });
        }
        await sleep(1000);
        const afterCheck = creator.doc.matches.find((q) => q.id === m.id);
        if (afterCheck?.on) {
          console.log(`[INFO] DEADLOCK DETECTED: match ${m.id} still on=true after disconnect of seat 1! p0 submitted full inputs + end, server never settles because AuthRoom.handleInputs requires BOTH ml.logs[0] and ml.logs[1]!`);
        }
        ok(!afterCheck?.on, 'AUDIT: mid-match disconnect in AuthRoom must settle without cup deadlock');
        continue;
      }

      const res = playMatch(m);
      for (let i = 0; i < res.runs[0].length; i += 8) {
        const end = i + 8 >= res.runs[0].length ? res.tick : 0;
        p0?.sendJson({ t: 'inputs', m: m.id, runs: res.runs[0].slice(i, i + 8), ...(end && { end }) });
      }
      for (let i = 0; i < res.runs[1].length; i += 8) {
        const end = i + 8 >= res.runs[1].length ? res.tick : 0;
        p1?.sendJson({ t: 'inputs', m: m.id, runs: res.runs[1].slice(i, i + 8), ...(end && { end }) });
      }
    }

    // Wait up to 10s for round to finish
    let done = false;
    for (let t = 0; t < 100; t++) {
      if (!(creator.doc?.matches || []).some((m) => m.on)) {
        done = true;
        break;
      }
      await sleep(100);
    }
    ok(done, `Round ${round} settled cleanly`);
    if (!done) break;

    if (getChampion(creator.doc) != null) break;
    // Advance to next round
    creator.sendJson({ t: 'cmd', what: 'start', force: true });
    await sleep(600);
  }

  await sleep(400);
  const connected = cupPeers.filter((p) => p.ws.readyState === 1);
  const kicked = cupPeers.filter((p) => p.kicked1008);
  ok(kicked.length === 0, `zero 1008 kicks during entire 20-player relay cup (kicked=${kicked.length})`);

  const champs = connected.map((p) => getChampion(p.doc));
  const uniqueChamps = new Set(champs);
  console.log(`[INFO] Rounds played=${roundsPlayed}, connected=${connected.length}, unique champions=${JSON.stringify([...uniqueChamps])}`);
  ok(champs[0] != null && typeof champs[0] === 'number', `cup produced a Champion (got ${champs[0]})`);
  ok(uniqueChamps.size === 1, `unanimous champion agreement across all ${connected.length} peers (got ${JSON.stringify([...uniqueChamps])})`);

  // Also check bracket unanimity
  const brackets = new Set(connected.map((p) => JSON.stringify(p.doc?.cup)));
  ok(brackets.size === 1, `unanimous bracket agreement across all ${connected.length} peers (${brackets.size} distinct)`);
} finally {
  for (const p of allPeers) p.close();
  await stopServer(srv);
  await sleep(150);
  try {
    fs.rmSync(tmp, { recursive: true, force: true });
  } catch {}
}
over();
