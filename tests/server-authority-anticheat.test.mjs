// Gate B — Independent Adversarial Anti-Cheat & Server-Authority Penetration Test
// Spawns real server/index.mjs child processes with RANKED=<tempDir>, ephemeral port, ALLOWED_ORIGINS,
// backed by real SQLite WAL database (rip.db). Does NOT weaken assertions.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { Battle, TICK } from '../game/js/rip/sim/battle.js';
import { Local } from '../game/js/rip/sim/local.js';
import { Bot } from '../game/js/rip/cup/bot.js';
import { checkSeat, part, specOf, strengthAt, strengthOf } from '../game/js/rip/parts/catalogue.js';
import { packRun, readRun, toText, KIND, Writer } from '../game/js/rip/net/wire.js';
import { putStroll } from '../game/js/rip/net/stroll.js';
import { print } from '../game/js/rip/net/print.js';
import { SAMPLES, ARENAS, TO_WIN, RIPLORDS } from '../game/js/rip/words.js';
import { RIPLORD as ALLEY_RIPLORD } from '../game/js/rip/folk/neighbours.js';
import { LORD } from '../game/js/rip/tour/cities.js';
import { stronger } from '../game/js/rip/tour/rules.js';
import { forFun } from '../game/js/rip/cup/rivals.js';
import { shoutOf, whole } from '../game/js/rip/stage/who.js';
import { VERSION, fresh, tidy, mergeEnvelopes } from '../game/js/rip/progress/save.js';
import { syncAccount } from '../game/js/rip/net/ladder.js';
import { accountIdOf } from '../server/auth.mjs';
import { ok, over } from './net-kit.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const P = print();
const EC = { name: 'ECDSA', namedCurve: 'P-256' };
const repoRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const serverScript = path.join(repoRoot, 'server', 'index.mjs');

const freePort = () =>
  new Promise((resolve) => {
    const s = net.createServer().listen(0, '127.0.0.1', () => {
      const p = s.address().port;
      s.close(() => resolve(p));
    });
  });

async function startServer(rankedDir, extraEnv = {}) {
  const port = await freePort();
  const logs = [];
  const child = spawn(process.execPath, [serverScript], {
    cwd: repoRoot,
    env: {
      ...process.env,
      RANKED: rankedDir,
      DATA_DIR: rankedDir,
      PORT: String(port),
      HOST: '127.0.0.1',
      ALLOWED_ORIGINS: 'https://test.lilrippers.local',
      RELAY: '1',
      ...extraEnv,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  child.stdout.on('data', (d) => logs.push(d.toString()));
  child.stderr.on('data', (d) => logs.push(d.toString()));
  const baseUrl = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 80; i++) {
    if (child.exitCode !== null) throw new Error(`server exited early (${child.exitCode}): ${logs.join('')}`);
    try {
      const r = await fetch(`${baseUrl}/healthz`, { signal: AbortSignal.timeout(500) });
      if (r.ok) return { child, port, baseUrl, wsUrl: `ws://127.0.0.1:${port}/net/relay`, logs };
    } catch {}
    await sleep(100);
  }
  child.kill('SIGTERM');
  throw new Error(`server did not become ready: ${logs.join('')}`);
}

async function stopServer(srv) {
  if (!srv || srv.child.exitCode !== null) return;
  const exited = new Promise((resolve) => srv.child.once('exit', resolve));
  srv.child.kill('SIGTERM');
  const winner = await Promise.race([exited.then(() => 'exit'), sleep(5000).then(() => 'timeout')]);
  if (winner === 'timeout') {
    srv.child.kill('SIGKILL');
    await Promise.race([exited, sleep(2000)]);
  }
}

async function postNet(baseUrl, what, body = {}, headers = {}) {
  const res = await fetch(`${baseUrl}/net/${what}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  return { status: res.status, ok: res.ok, json };
}

class RelayClient {
  constructor(wsUrl, seat) {
    this.wsUrl = wsUrl;
    this.seat = seat;
    this.n = seat.id === 'host' ? 0 : +seat.id.slice(1);
    this.jsonMsgs = [];
    this.fastMsgs = [];
    this.closeCode = null;
    this.ws = new WebSocket(wsUrl);
    this.ws.binaryType = 'arraybuffer';
    this.ready = new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('ws open timeout')), 5000);
      this.ws.onopen = () => {
        clearTimeout(t);
        this.ws.send(JSON.stringify({ code: seat.code, id: seat.id, key: seat.key }));
        this.pingTimer = setInterval(() => {
          if (this.ws.readyState === 1) this.sendJson({ t: 'q' });
        }, 4000);
        this.pingTimer.unref?.();
        resolve();
      };
      this.ws.onerror = (e) => {
        clearTimeout(t);
        reject(new Error('ws error'));
      };
    });
    this.ws.onmessage = (e) => {
      const a = new Uint8Array(e.data);
      if (a.length < 3) return;
      const kind = a[0];
      const payload = a.subarray(3);
      if (kind === 2) {
        try {
          this.jsonMsgs.push(JSON.parse(Buffer.from(payload).toString('utf8')));
        } catch {}
      } else if (kind === 0) {
        this.fastMsgs.push(payload.slice());
      }
    };
    this.ws.onclose = (e) => (this.closeCode = e.code);
  }
  async connect() {
    await this.ready;
    await sleep(60);
    return this;
  }
  sendJson(obj) {
    const enc = Buffer.from(JSON.stringify(obj), 'utf8');
    const out = new Uint8Array(3 + enc.length);
    out[0] = 2;
    out[1] = 0;
    out[2] = 0;
    out.set(enc, 3);
    this.ws.send(out);
  }
  sendFast(bytes) {
    const out = new Uint8Array(3 + bytes.length);
    out[0] = 0;
    out[1] = 0;
    out[2] = 0;
    out.set(bytes, 3);
    this.ws.send(out);
  }
  async waitFor(pred, ms = 8000, what = 'message') {
    for (const t0 = Date.now(); Date.now() - t0 < ms; await sleep(30)) {
      const hit = this.jsonMsgs.find(pred);
      if (hit) return hit;
    }
    throw new Error(`timeout waiting for ${what}; got ${this.jsonMsgs.map((m) => m.t).join(',')}`);
  }
  lastDoc() {
    for (let i = this.jsonMsgs.length - 1; i >= 0; i--) {
      if (this.jsonMsgs[i].t === 'room') return this.jsonMsgs[i].doc;
    }
    return null;
  }
  close() {
    clearInterval(this.pingTimer);
    try {
      this.ws.close();
    } catch {}
  }
}

function playDeterministicMatch(seat0, seat1, seed, arena, fair) {
  const b = new Battle({
    seed,
    arena,
    specs: [seat0, seat1].map(checkSeat).map((s) => specOf(s.ripper, { person: s.person, cord: s.cord, fair })),
    rules: { toWin: TO_WIN },
  });
  const bots = [0, 1].map((s) => new Bot({ seat: s, seed: seed + s, skill: s === 0 ? 0.95 : 0.05, style: 'rusher' }));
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
      return { winner: e.winner, tick: t + 1, runs, logs };
    }
  }
  throw new Error('battle did not finish');
}

function playCanonicalLocalMatch(seatPlayer, rawFoe, foePerson, foeStrength, seed, arena, hand = 0) {
  const f = forFun(
    { skill: rawFoe.skill },
    hand,
    strengthOf(rawFoe.ripper, { strength: foeStrength }) - strengthOf(seatPlayer.ripper, seatPlayer),
  );
  const playerBot = new Bot({ seat: 0, seed, skill: 0.99, style: 'rusher' });
  const foeBot = new Bot({
    seat: 1,
    seed: seed + 1,
    skill: f.skill,
    gentle: rawFoe.gentle ?? (f.gentle || 0),
    dozy: rawFoe.dozy ?? (f.dozy || 0),
    style: rawFoe.style || 'rusher',
  });
  const specs = [
    specOf(seatPlayer.ripper, { person: shoutOf(whole(seatPlayer.person)), cord: seatPlayer.cord, strength: 0 }),
    specOf(rawFoe.ripper, { person: foePerson, cord: rawFoe.cord || 'string', strength: foeStrength }),
  ];
  const session = new Local({ seed, specs, rules: { toWin: TO_WIN }, arena, me: [0], bots: { 1: foeBot } });
  let ended = null;
  session.on((e) => {
    if (e.type === 'end') ended = e;
  });
  for (let t = 0; t < 60 * 60 * 10 && !ended; t++) {
    const inp = playerBot.think(session.battle) || { b: 0, x: 0, z: 0 };
    session.advance(TICK, [inp]);
  }
  if (!ended) throw new Error('local battle did not finish');
  return { winner: ended.winner, runs: session.packRuns(packRun), session };
}

async function makeIdentity(tag) {
  const pair = await crypto.subtle.generateKey(EC, false, ['sign', 'verify']);
  const pub = toText(new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey)));
  return {
    key: `${tag}_${'x'.repeat(28)}`.slice(0, 32),
    pair,
    pub,
  };
}

// Build a valid ECDSA P-256 signed INPUT packet matching press.mjs signed()
async function signInputPacket(pair, matchN, tick, inputs) {
  const w = new Writer(512);
  w.u8(KIND.INPUT);
  w.u16(matchN);
  w.u16(1); // seq
  w.num(100); // clock
  w.skip = (k) => {
    for (let i = 0; i < k; i++) w.u8(0);
  };
  w.skip(7); // 7 bytes
  w.num(0); // have
  w.num(tick);
  if (tick) {
    w.u16(0x1234);
    w.u16(0x5678);
  }
  w.num(0); // from
  w.num(inputs.length);
  for (const inp of inputs) {
    w.u8(inp.b & 63);
    w.u8((inp.x | 0) + 128);
    w.u8((inp.z | 0) + 128);
  }
  const body = w.done();
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, pair.privateKey, body));
  const full = new Uint8Array(body.length + sig.length);
  full.set(body, 0);
  full.set(sig, body.length);
  return toText(full);
}

function readDbSnapshot(dbFile) {
  const sql = new DatabaseSync(dbFile, { readOnly: true });
  try {
    const table = (name) => sql.prepare(`SELECT * FROM ${name}`).all();
    return {
      journalMode: sql.prepare('PRAGMA journal_mode;').get().journal_mode,
      accounts: table('accounts'),
      progression: table('progression'),
      receipts: table('receipts'),
      ratings: table('ratings'),
      matches: table('matches'),
      audit: table('security_audit'),
    };
  } finally {
    sql.close();
  }
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rip-gate-b-'));
const dbFile = path.join(tmp, 'rip.db');
let srv = null;
const sockets = [];
const track = (c) => (sockets.push(c), c);

try {
  // Probe PORT=0 behavior (audit finding)
  {
    const portZeroCheck = fs.readFileSync(serverScript, 'utf8');
    const portZeroSafe = !/Number\(process\.env\.PORT\)\s*\|\|\s*5190/.test(portZeroCheck);
    console.log(`[INFO] server/index.mjs PORT=0 handling: ${portZeroSafe ? 'handles 0' : 'BUG: Number("0") || 5190 falls back to 5190'}`);
  }

  srv = await startServer(tmp);
  const { baseUrl, wsUrl } = srv;

  // Verify ALLOWED_ORIGINS works & unknown origin rejected
  const goodOrigin = await postNet(baseUrl, 'hello', {}, { origin: 'https://test.lilrippers.local' });
  ok(goodOrigin.status === 200 && goodOrigin.json.rooms === true, 'ALLOWED_ORIGINS accepted on /net/hello');
  const badOrigin = await postNet(baseUrl, 'hello', {}, { origin: 'https://evil.example.com' });
  ok(badOrigin.status === 403, `evil origin rejected with 403 (got ${badOrigin.status})`);

  const idA = await makeIdentity('creator');
  const idB = await makeIdentity('cheater');
  const idC = await makeIdentity('honest');
  const idD = await makeIdentity('fresh');

  const starterSeat = (name, core = SAMPLES[0].core) => ({
    person: 'p01',
    name,
    cord: 'string',
    ripper: { ...SAMPLES[0], core, bond: 10, steps: { crown: 0, weight: 0, tip: 0 } },
  });

  // Authenticate all test identities
  for (const id of [idA, idB, idC, idD]) {
    const res = await postNet(baseUrl, 'auth', { key: id.key });
    ok(res.status === 200 && res.json.ok, `auth ok for ${id.key.slice(0, 7)}`);
  }

  // =========================================================================
  // (1) Forged Duel Win Claim + (2) Infinite Rematch Griefing Attempt
  // =========================================================================
  const hostSeat = await postNet(baseUrl, 'host', { mode: 'duel', version: P, key: idA.key });
  ok(hostSeat.status === 200 && hostSeat.json.serverAuth === true, 'private authoritative duel room created');
  const code = hostSeat.json.code;
  const joinSeat = await postNet(baseUrl, 'join', { code });
  ok(joinSeat.status === 200 && joinSeat.json.serverAuth === true, 'guest joined authoritative duel room');

  const cA = track(await new RelayClient(wsUrl, hostSeat.json).connect());
  const cB = track(await new RelayClient(wsUrl, joinSeat.json).connect());
  cA.sendJson({ t: 'hello', print: P, me: starterSeat('Alice'), key: idA.key });
  const wA = await cA.waitFor((m) => m.t === 'welcome', 5000, 'cA welcome');
  ok(wA.serverAuth === true && wA.host === 0 && wA.creator === 1, 'creator welcome has serverAuth=true, host=0, creator=1');

  cB.sendJson({ t: 'hello', print: P, me: starterSeat('Bob'), key: idB.key });
  const wB = await cB.waitFor((m) => m.t === 'welcome', 5000, 'cB welcome');
  ok(wB.id === 2 && wB.host === 0, 'guest welcome has id=2, host=0');

  // Start authoritative duel
  cA.sendJson({ t: 'cmd', what: 'start' });
  await cA.waitFor((m) => m.t === 'room' && m.doc.matches?.some((x) => x.on), 5000, 'match started');
  const active = cA.lastDoc().matches[0];
  const duelRes = playDeterministicMatch(active.seats[0], active.seats[1], active.seed, active.arena, true);
  const trueWinner = duelRes.winner;
  const loserSeat = 1 - trueWinner;
  const loserClient = loserSeat === 0 ? cA : cB;
  const winnerClient = trueWinner === 0 ? cA : cB;
  console.log(`[INFO] authoritative duel ${active.id}: trueWinner=seat ${trueWinner}, loser=seat ${loserSeat}, tick=${duelRes.tick}`);

  // (1) Losing client sends forged result claim
  loserClient.sendJson({ t: 'result', m: active.id, winner: loserSeat, points: [3, 0], hash: 99999 });
  await sleep(300);
  ok(cA.lastDoc().matches[0].on === true, 'forged result claim ignored; match still active');

  // (2) Infinite rematch griefing: spam forged conflicting result hashes
  for (let i = 0; i < 10; i++) {
    loserClient.sendJson({ t: 'result', m: active.id, winner: i % 2, points: [3, i % 3], hash: 10000 + i });
    winnerClient.sendJson({ t: 'result', m: active.id, winner: 1 - (i % 2), points: [0, 3], hash: 20000 + i });
  }
  await sleep(300);
  ok(cA.lastDoc().matches.length === 1 && cA.lastDoc().matches[0].id === active.id && cA.lastDoc().matches[0].on === true, 'conflicting forged hashes do NOT trigger rematch loop');

  // Now submit the real deterministic inputs for both seats
  for (let i = 0; i < duelRes.runs[0].length; i += 8) {
    const end = i + 8 >= duelRes.runs[0].length ? duelRes.tick : 0;
    cA.sendJson({ t: 'inputs', m: active.id, runs: duelRes.runs[0].slice(i, i + 8), ...(end && { end }) });
  }
  for (let i = 0; i < duelRes.runs[1].length; i += 8) {
    const end = i + 8 >= duelRes.runs[1].length ? duelRes.tick : 0;
    cB.sendJson({ t: 'inputs', m: active.id, runs: duelRes.runs[1].slice(i, i + 8), ...(end && { end }) });
  }

  // Wait for deterministic settlement (up to 25s for cold worker-pool init on Windows)
  let settledDoc = null;
  const tSettle0 = Date.now();
  for (let i = 0; i < 250; i++) {
    const d = cA.lastDoc();
    if (d?.matches?.[0] && !d.matches[0].on) {
      settledDoc = d;
      console.log(`[INFO] authoritative duel settled in ${Date.now() - tSettle0} ms`);
      break;
    }
    await sleep(100);
  }
  if (!settledDoc) {
    console.log('[DEBUG] server logs on duel settle timeout:\n' + srv.logs.join(''));
    console.log('[DEBUG] cA last doc:', JSON.stringify(cA.lastDoc()?.matches));
  }
  ok(!!settledDoc, 'authoritative duel settled after submitting inputs');
  if (settledDoc) {
    ok(settledDoc.matches[0].winner === trueWinner, `TRUE winner (${trueWinner}) awarded, forged loser (${loserSeat}) denied (got ${settledDoc.matches[0].winner})`);
    ok(settledDoc.matches.length === 1 && settledDoc.matches[0].id === active.id, 'settled deterministically once (no rematch spawned)');
  }

  // Send additional forged results AFTER settlement -> must NOT reopen or change winner
  loserClient.sendJson({ t: 'result', m: active.id, winner: loserSeat, points: [3, 0], hash: 77777 });
  await sleep(250);
  ok(cA.lastDoc().matches[0].winner === trueWinner && cA.lastDoc().matches[0].on === false, 'post-settlement forged result ignored');

  // Verify untrusted_result_claim in SQLite security_audit
  await sleep(100);
  const snap1 = readDbSnapshot(dbFile);
  ok(snap1.audit.some((a) => a.event === 'untrusted_result_claim'), 'untrusted_result_claim logged in SQLite security_audit');
  ok(snap1.matches.length >= 1, 'authoritative duel persisted in SQLite matches');

  // =========================================================================
  // (5) Unauthorized Room Control & Walk Spoofing
  // =========================================================================
  // Non-creator guest sends forged { t: 'room', doc: ... }
  cB.sendJson({ t: 'room', doc: { host: 2, rev: 999999, term: 99 } });
  const noDoc = await cB.waitFor((m) => m.t === 'no' && m.why === 'forbidden', 3000, 'forged_room_doc rejection');
  ok(!!noDoc, 'non-creator forged { t: "room" } rejected with forbidden');

  // Non-creator guest sends { t: 'cmd', what: 'kick', id: 1 }
  cB.jsonMsgs.length = 0;
  cB.sendJson({ t: 'cmd', what: 'kick', id: 1 });
  const noKick = await cB.waitFor((m) => m.t === 'no' && m.why === 'forbidden', 3000, 'unauthorized kick rejection');
  ok(!!noKick && cA.closeCode === null, 'non-creator cmd kick rejected and creator still connected');

  // Walk spoofing: NaN, Infinity, and extreme +800m teleport in 50ms
  cA.sendJson({ t: 'where', w: { at: 'home', do: 'out' } });
  cB.sendJson({ t: 'where', w: { at: 'home', do: 'out' } });
  await sleep(150);
  const bFastBefore = cB.fastMsgs.length;

  // Baseline valid walk packet at (0, 0, 0)
  const validWalk = putStroll('home', { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, move: 0 }, 100);
  cA.sendFast(validWalk);
  await sleep(50);
  const bFastAfterValid = cB.fastMsgs.length;
  ok(bFastAfterValid > bFastBefore, 'valid walk packet relayed to neighbor');

  // NaN walk packet
  const nanWalk = putStroll('home', { x: 1, y: 0, z: 2, yaw: 0, vx: 0, vz: 0, move: 0, way: [NaN, 1] }, 120);
  cA.sendFast(nanWalk);
  // Infinity walk packet
  const infWalk = putStroll('home', { x: 1, y: 0, z: 2, yaw: 0, vx: 0, vz: 0, move: 0, way: [Infinity, -Infinity] }, 130);
  cA.sendFast(infWalk);
  await sleep(120);
  const bFastAfterBad = cB.fastMsgs.length;
  ok(bFastAfterBad === bFastAfterValid, `NaN and Infinity walk packets dropped (delta=${bFastAfterBad - bFastAfterValid})`);

  // Extreme teleport +800m in ~50ms (Int16 at CM=50 maxes at 32767/50 = 655.34m, so send +655m X and +655m Z => ~926m jump!)
  const tpWalk = putStroll('home', { x: 655, y: 0, z: 655, yaw: 0, vx: 0, vz: 0, move: 0 }, 160);
  const bFastBeforeTp = cB.fastMsgs.length;
  cA.sendFast(tpWalk);
  await sleep(150);
  const bFastAfterTp = cB.fastMsgs.length;
  const tpForwarded = bFastAfterTp > bFastBeforeTp;
  console.log(`[INFO] impossible teleport (+926m in 50ms) forwarded to peers? ${tpForwarded} (delta=${bFastAfterTp - bFastBeforeTp})`);

  const snap2 = readDbSnapshot(dbFile);
  ok(snap2.audit.some((a) => a.event === 'forged_room_doc'), 'forged_room_doc logged in security_audit');
  ok(snap2.audit.some((a) => a.event === 'unauthorized_cmd'), 'unauthorized_cmd logged in security_audit');
  ok(snap2.audit.some((a) => a.event === 'impossible_teleport'), 'impossible_teleport logged in security_audit');
  // Strict check: did the teleport get dropped/clamped, NOT forwarded raw?
  ok(!tpForwarded, 'AUDIT: extreme teleport (+926m in 50ms) must be dropped/clamped, NOT forwarded raw to peers');

  // Strict check: was NaN/Infinity walk spoofing logged in security_audit?
  const nanLogged = snap2.audit.some((a) => /walk|nan/i.test(a.event));
  ok(nanLogged, 'AUDIT: NaN/Infinity walk spoofing logged in security_audit');

  // =========================================================================
  // (3) Equivocated ECDSA-Signed Inputs (Ranked)
  // =========================================================================
  const seekB1 = await postNet(baseUrl, 'seek', {
    key: idB.key,
    league: 'even',
    n: 1,
    seat: starterSeat('EquivCheater'),
    print: P,
    pub: idB.pub,
  });
  const seekC1 = await postNet(baseUrl, 'seek', {
    key: idC.key,
    league: 'even',
    n: 1,
    seat: starterSeat('HonestVictim'),
    print: P,
    pub: idC.pub,
  });
  ok(seekB1.json.state === 'found' || seekC1.json.state === 'found', 'ranked players matched');
  const [yesB, yesC] = await Promise.all([
    postNet(baseUrl, 'seek', { key: idB.key, league: 'even', n: 1, yes: true, v: seekB1.json.v }),
    postNet(baseUrl, 'seek', { key: idC.key, league: 'even', n: 1, yes: true, v: seekC1.json.v }),
  ]);
  // Re-poll if needed to get play state
  const playB = yesB.json.state === 'play' ? yesB.json : (await postNet(baseUrl, 'seek', { key: idB.key, league: 'even', n: 1, v: -1 })).json;
  const playC = yesC.json.state === 'play' ? yesC.json : (await postNet(baseUrl, 'seek', { key: idC.key, league: 'even', n: 1, v: -1 })).json;
  ok(playB.state === 'play' && playC.state === 'play' && playB.m === playC.m, 'ranked battle started');

  // Cheater creates Input A (tick 0: x=+50, z=0) signed with ECDSA P-256 and sends it to Honest peer
  const inputA = [{ b: 0, x: 50, z: 0 }, { b: 0, x: 50, z: 0 }, { b: 0, x: 50, z: 0 }];
  // Cheater creates Input B (tick 0: x=-50, z=0) and reports it directly to server via /net/moves
  const inputB = [{ b: 1, x: -50, z: 0 }, { b: 1, x: -50, z: 0 }, { b: 1, x: -50, z: 0 }];
  const signedProofA = await signInputPacket(idB.pair, playB.n, 0, inputA);
  const packedB = [packRun((t) => inputB[t], 0, inputB.length - 1)];

  // Cheater submits Input B to server first
  const mB = await postNet(baseUrl, 'moves', { key: idB.key, m: playB.m, runs: packedB });
  ok(mB.status === 200 && !mB.json.over, 'cheater recorded Input B on server');

  // Honest peer submits cheater's signed ECDSA Input A as proof!
  const mC = await postNet(baseUrl, 'moves', { key: idC.key, m: playC.m, runs: [], proof: [signedProofA] });
  ok(mC.status === 200 && mC.json.over?.how === 'lied', `equivocated ECDSA input caught as how='lied' (got ${JSON.stringify(mC.json.over)})`);
  if (mC.json.over) {
    ok(mC.json.over.winner === playC.i, `honest player (seat ${playC.i}) wins, cheater forfeits (winner=${mC.json.over.winner})`);
  }

  // Verify ratings changed in SQLite and v:2 /net/ranked reflects the win/points
  const rankedAfterC = await postNet(baseUrl, 'ranked', { key: idC.key });
  const rankedAfterB = await postNet(baseUrl, 'ranked', { key: idB.key });
  const cYou = rankedAfterC.json.leagues?.even?.you;
  const bYou = rankedAfterB.json.leagues?.even?.you;
  ok(cYou?.p > 0 && cYou?.w === 1, `v2 /net/ranked reflects honest win & points (got ${JSON.stringify(cYou)})`);
  ok(bYou?.l === 1, `v2 /net/ranked reflects cheater loss (got ${JSON.stringify(bYou)})`);
  const snapRanked = readDbSnapshot(dbFile);
  const cAccId = accountIdOf(idC.key);
  const bAccId = accountIdOf(idB.key);
  const cRow = snapRanked.ratings.find((r) => r.league === 'even' && r.account_id === cAccId);
  const bRow = snapRanked.ratings.find((r) => r.league === 'even' && r.account_id === bAccId);
  const cRating = cRow?.rating;
  const bRating = bRow?.rating;
  ok(cRating > 1000 && bRating < 1000, `SQLite ratings updated after lied forfeit: honest=${cRating}, cheater=${bRating}`);

  // =========================================================================
  // (4) Full Power Ranked Loadout Forgery vs Legitimate Receipt Progression
  // =========================================================================
  const forgedSeat = {
    person: 'p01',
    name: 'MythicFraud',
    cord: 'chain',
    ripper: {
      ...SAMPLES[0],
      core: 'fox',
      crown: 'boss_alley',
      weight: 'anvil',
      tip: 'star',
      bond: 140,
      steps: { crown: 5, weight: 5, tip: 5 },
    },
  };
  const seekD = await postNet(baseUrl, 'seek', {
    key: idD.key,
    league: 'full',
    n: 1,
    seat: forgedSeat,
    print: P,
    pub: idD.pub,
  });
  ok(seekD.status === 200 && seekD.json.state === 'seek', `fresh account queued full league (server clamps instead of crashing): ${JSON.stringify(seekD.json)}`);
  await postNet(baseUrl, 'unseek', { key: idD.key, n: 1 });

  const snap3 = readDbSnapshot(dbFile);
  const forgedAudit = snap3.audit.find((a) => a.event === 'forged_loadout');
  ok(!!forgedAudit, 'forged_loadout logged in SQLite security_audit when queueing full league');
  if (forgedAudit) {
    const details = JSON.parse(forgedAudit.details_json);
    ok(details.clampedTo.bond <= 10 && details.clampedTo.crown !== 'boss_alley' && details.clampedTo.core !== 'fox', `forged loadout clamped to starter ceiling: ${JSON.stringify(details.clampedTo)}`);
    console.log(`[INFO] forged_loadout reasons: ${JSON.stringify(details.reasons)}`);
  }

  // Legitimate Local receipt progression against canonical alley-riplord (no RIPLORD_BOT_SKILL override)
  const seatPlayer = starterSeat('LegitHero');
  const lordAlley = RIPLORDS.alley;
  const lordCorePart = part('core', lordAlley.core);
  const strongerLord = stronger(ALLEY_RIPLORD, 0, LORD.alley);
  const rawAlleyLord = {
    ...strongerLord,
    ripper: {
      ...strongerLord.ripper,
      name: lordCorePart.ripper,
      core: lordAlley.core,
      crown: lordAlley.crown,
      paint: { ...strongerLord.ripper.paint, ...lordCorePart.paint },
    },
  };
  const alleyLordStrength = strengthAt('alley').lord;
  const alleyLordPerson = shoutOf(whole(ALLEY_RIPLORD));
  let winMatch = null;
  let winSeed = 1;
  for (let s = 1; s <= 200; s++) {
    const m = playCanonicalLocalMatch(seatPlayer, rawAlleyLord, alleyLordPerson, alleyLordStrength, s, ARENAS[s % ARENAS.length], 0);
    if (m.winner === 0) {
      winMatch = m;
      winSeed = s;
      break;
    }
  }
  ok(!!winMatch, `found deterministic Local win seed against canonical alley-riplord (seed=${winSeed})`);
  const receipt = {
    kind: 'riplord',
    foeId: 'alley-riplord',
    place: 'alley',
    seed: winSeed,
    arena: ARENAS[winSeed % ARENAS.length],
    hand: 0,
    rematch: 0,
    seat: seatPlayer,
    runs: winMatch.runs,
    print: P,
  };
  const prog1 = await postNet(baseUrl, 'progress', { key: idD.key, receipts: [receipt] });
  ok(prog1.status === 200 && prog1.json.ok === true && prog1.json.results?.[0]?.ok === true, `valid canonical receipt accepted (status=${prog1.status}, body=${JSON.stringify(prog1.json)})`);
  ok(prog1.json.progression?.regionsMask === 1 && prog1.json.progression?.maxTier === 1, `progression advanced (mask=${prog1.json.progression?.regionsMask}, maxTier=${prog1.json.progression?.maxTier})`);

  // Replay exact same receipt twice -> must reject as duplicate
  const prog2 = await postNet(baseUrl, 'progress', { key: idD.key, receipts: [receipt] });
  ok(prog2.json.results?.[0]?.ok === false && prog2.json.results?.[0]?.duplicate === true, 'replayed duplicate receipt rejected by receipt_hash dedup');
  ok(prog2.json.progression?.regionsMask === 1 && prog2.json.progression?.maxTier === 1, 'duplicate receipt did NOT double-credit progression');

  // Tampered runs[1] (AI suicide / modified bot input) -> must reject with bot_mismatch
  const botInputs = [];
  for (const chunk of receipt.runs[1]) {
    readRun(chunk, (t, inp) => botInputs.push({ b: inp.b, x: inp.x, z: inp.z }), 256);
  }
  const tamperedBot = botInputs.map((inp, idx) => (idx === 0 ? { b: inp.b ^ 1, x: inp.x, z: inp.z } : inp));
  const tamperedRuns1 = [];
  for (let f = 0; f < tamperedBot.length; f += 200) {
    tamperedRuns1.push(packRun((k) => tamperedBot[k], f, Math.min(tamperedBot.length, f + 200) - 1));
  }
  const tamperedReceipt = { ...receipt, runs: [receipt.runs[0], tamperedRuns1] };
  const progTampered = await postNet(baseUrl, 'progress', { key: idD.key, receipts: [tamperedReceipt] });
  ok(
    progTampered.json.results?.[0]?.ok === false && progTampered.json.results?.[0]?.error === 'bot_mismatch',
    `tampered runs[1] rejected with bot_mismatch (got ${JSON.stringify(progTampered.json.results?.[0])})`,
  );

  // Forged foeId & unknown place rejected cleanly
  const forgedFoe = await postNet(baseUrl, 'progress', { key: idD.key, receipts: [{ ...receipt, seed: winSeed + 100, foeId: 'fake-lord' }] });
  ok(forgedFoe.json.results?.[0]?.ok === false, 'forged foeId rejected cleanly');
  const unknownPlace = await postNet(baseUrl, 'progress', { key: idD.key, receipts: [{ ...receipt, seed: winSeed + 101, place: 'nowhere' }] });
  ok(unknownPlace.json.results?.[0]?.ok === false, 'unknown place rejected cleanly');

  // Verify save.js tidy() and mergeEnvelopes() preserve & deduplicate receipts > 4000 bytes
  const bigPad = 'A'.repeat(2200);
  const bigR1 = { kind: 'riplord', foeId: 'alley-riplord', place: 'alley', seed: 101, arena: 'round', seat: seatPlayer, runs: [[bigPad], [bigPad]] };
  const bigR2 = { kind: 'battle', foeId: 'mexico-1', place: 'mexico', seed: 202, arena: 'hill', seat: seatPlayer, runs: [[bigPad], [bigPad]] };
  ok(JSON.stringify(bigR1).length > 4000 && JSON.stringify(bigR2).length > 4000, 'test receipts exceed 4000-byte generic settings cap');
  const rawSaveA = fresh();
  rawSaveA.settings.receipts = [bigR1, { ...bigR1 }];
  const tidiedA = tidy(rawSaveA);
  ok(tidiedA.settings.receipts?.length === 1 && tidiedA.settings.receipts[0].seed === 101, 'tidy() preserves >4000B receipt and deduplicates');
  const rawSaveB = fresh();
  rawSaveB.settings.receipts = [bigR1, bigR2];
  const mergedEnv = JSON.parse(mergeEnvelopes(
    JSON.stringify({ v: VERSION, at: 1, by: 'pc', data: rawSaveA }),
    JSON.stringify({ v: VERSION, at: 2, by: 'deck', data: rawSaveB }),
  ));
  const mergedSeeds = (mergedEnv.data.settings.receipts || []).map((r) => r.seed).sort((a, b) => a - b);
  ok(mergedSeeds.length === 2 && mergedSeeds[0] === 101 && mergedSeeds[1] === 202, `mergeEnvelopes() preserves & deduplicates offline receipts (got ${JSON.stringify(mergedSeeds)})`);

  // Verify ladder.js syncAccount() batch removal keeps failed receipts & removes only ok/duplicate indices
  {
    const prevFetch = globalThis.fetch;
    const prevStorage = globalThis.localStorage;
    const prevWin = globalThis.window;
    const memStore = new Map();
    const calls = [];
    try {
      globalThis.localStorage = {
        getItem: (k) => memStore.get(k) ?? null,
        setItem: (k, v) => memStore.set(k, String(v)),
      };
      globalThis.window = { location: { origin: baseUrl, protocol: 'http:' } };
      globalThis.fetch = async (url, init) => {
        const u = String(url);
        if (u.endsWith('/net/hello')) return new Response(JSON.stringify({ rooms: true, ranked: true }), { status: 200 });
        if (u.endsWith('/net/auth')) return new Response(JSON.stringify({ ok: true }), { status: 200 });
        if (u.endsWith('/net/progress')) {
          const body = JSON.parse(init.body);
          calls.push(body.receipts.map((r) => r.seed));
          const results = body.receipts.map((r) =>
            r.seed === 1 ? { ok: false, error: 'bad' } : r.seed === 2 ? { ok: true } : { ok: false, duplicate: true },
          );
          return new Response(JSON.stringify({ ok: results.every((x) => x.ok || x.duplicate), results }), { status: 200 });
        }
        return new Response('{}', { status: 404 });
      };
      globalThis.window = { desktop: { isDesktop: true } }; // only the Steam program sends them
      const fakeSave = {
        data: { settings: { receipts: [{ seed: 1 }, { seed: 2 }, { seed: 3 }] } },
        touches: 0,
        touch() { this.touches++; },
      };
      await syncAccount(fakeSave);
      const remaining = fakeSave.data.settings.receipts.map((r) => r.seed);
      ok(remaining.length === 1 && remaining[0] === 1, `syncAccount() keeps failed index 0 and drops ok/duplicate indices (got ${JSON.stringify(remaining)})`);
      ok(calls.length === 2, `syncAccount() stops cleanly when zero progress is made (calls=${calls.length})`);
    } finally {
      globalThis.fetch = prevFetch;
      globalThis.localStorage = prevStorage;
      globalThis.window = prevWin;
    }
  }

  // Capture pre-restart SQLite snapshot
  const beforeRestart = readDbSnapshot(dbFile);
  ok(beforeRestart.journalMode.toLowerCase() === 'wal', `SQLite journal_mode is WAL (got ${beforeRestart.journalMode})`);
  console.log(
    `[INFO] pre-restart DB: accounts=${beforeRestart.accounts.length}, ratings=${beforeRestart.ratings.length}, progression=${beforeRestart.progression.length}, receipts=${beforeRestart.receipts.length}, matches=${beforeRestart.matches.length}, audit=${beforeRestart.audit.length}`,
  );

  // Close WebSockets before stopping server cleanly
  for (const s of sockets) s.close();
  sockets.length = 0;
  await sleep(150);

  // =========================================================================
  // (6) SQLite WAL Persistence Across SIGTERM Restart
  // =========================================================================
  await stopServer(srv);
  srv = null;

  srv = await startServer(tmp);
  const afterRestart = readDbSnapshot(dbFile);
  ok(afterRestart.accounts.length === beforeRestart.accounts.length, `accounts persisted (${afterRestart.accounts.length}/${beforeRestart.accounts.length})`);
  ok(afterRestart.ratings.length === beforeRestart.ratings.length, `ratings persisted (${afterRestart.ratings.length}/${beforeRestart.ratings.length})`);
  ok(afterRestart.progression.length === beforeRestart.progression.length, `progression persisted (${afterRestart.progression.length}/${beforeRestart.progression.length})`);
  ok(afterRestart.receipts.length === beforeRestart.receipts.length, `receipts persisted (${afterRestart.receipts.length}/${beforeRestart.receipts.length})`);
  ok(afterRestart.matches.length === beforeRestart.matches.length, `matches persisted (${afterRestart.matches.length}/${beforeRestart.matches.length})`);
  ok(afterRestart.audit.length === beforeRestart.audit.length, `security_audit persisted (${afterRestart.audit.length}/${beforeRestart.audit.length})`);

  // Verify live HTTP endpoints return persisted state
  const rankedRestarted = await postNet(srv.baseUrl, 'ranked', { key: idC.key });
  const cRowRestarted = afterRestart.ratings.find((r) => r.league === 'even' && r.account_id === cAccId);
  ok(cRowRestarted?.rating === cRating && rankedRestarted.json.leagues?.even?.you?.p === cYou.p && rankedRestarted.json.leagues?.even?.you?.w === 1, `honest player rating & v2 points persisted (${cRowRestarted?.rating} === ${cRating}, p=${rankedRestarted.json.leagues?.even?.you?.p})`);
  const authRestarted = await postNet(srv.baseUrl, 'auth', { key: idD.key });
  ok(authRestarted.json.progression?.regionsMask === 1 && authRestarted.json.progression?.maxTier === 1, 'progression persisted via API after restart');
  // Duplicate receipt still rejected after restart!
  const progAfterRestart = await postNet(srv.baseUrl, 'progress', { key: idD.key, receipts: [receipt] });
  ok(progAfterRestart.json.results?.[0]?.duplicate === true, 'receipt dedup still rejects duplicate after restart');
} finally {
  for (const s of sockets) s.close();
  await stopServer(srv);
  await sleep(150);
  try {
    fs.rmSync(tmp, { recursive: true, force: true });
  } catch {}
}
over();
