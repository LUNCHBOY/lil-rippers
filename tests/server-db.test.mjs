// Tests for embedded SQLite WAL DB, legacy migration, Steam auth, progression receipts,
// Full Power loadout anti-cheat, warm worker-pool replay, authoritative rooms & sharding, and monotonic host term.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { openDb } from '../server/db.mjs';
import { authService } from '../server/auth.mjs';
import { progressionService, maxTierForMask } from '../server/progression.mjs';
import { authority, sanitizeWalkPacket } from '../server/authority.mjs';
import { rooms } from '../rooms.mjs';
import { ladder } from '../ladder.mjs';
import { replayer } from '../replay.mjs';
import { Battle, TICK } from '../game/js/rip/sim/battle.js';
import { Local } from '../game/js/rip/sim/local.js';
import { Bot } from '../game/js/rip/cup/bot.js';
import { checkSeat, part, specOf, strengthAt, strengthOf } from '../game/js/rip/parts/catalogue.js';
import { packRun, toText } from '../game/js/rip/net/wire.js';
import { putStroll } from '../game/js/rip/net/stroll.js';
import { print } from '../game/js/rip/net/print.js';
import { SAMPLES, ARENAS, TO_WIN, RIPLORDS } from '../game/js/rip/words.js';
import { RIPLORD as ALLEY_RIPLORD } from '../game/js/rip/folk/neighbours.js';
import { LORD } from '../game/js/rip/tour/cities.js';
import { stronger } from '../game/js/rip/tour/rules.js';
import { forFun } from '../game/js/rip/cup/rivals.js';
import { shoutOf, whole } from '../game/js/rip/stage/who.js';
import { ok, over } from './net-kit.mjs';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rip-server-db-'));
const P = print();
const R = replayer({ from: 'game', dir: path.join(tmp, 'versions'), poolSize: 2, watchdogMs: 5000, log() {} });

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
    const now = bots.map((q) => ({ b: 0, x: 0, z: 0, ...q.think(b) })).map((i) => ({ b: i.b & 63, x: Math.round(i.x) || 0, z: Math.round(i.z) || 0 }));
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

function lordly(id, seat) {
  const { core, crown } = RIPLORDS[id];
  const { ripper: name, paint } = part('core', core);
  return { ...seat, ripper: { ...seat.ripper, name, core, crown, paint: { ...seat.ripper.paint, ...paint } } };
}

const openDbs = [];
const trackDb = (d) => (openDbs.push(d), d);
try {
  // 1. SQLite WAL mode, schema tables, and indexes
  const dbFile = path.join(tmp, 'schema.db');
  const db = trackDb(openDb(dbFile));
  const jm = db.sql.prepare('PRAGMA journal_mode;').get().journal_mode;
  ok(jm.toLowerCase() === 'wal', 'SQLite uses WAL mode: ' + jm);
  const tables = new Set(db.sql.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map((r) => r.name));
  for (const t of ['meta', 'accounts', 'progression', 'receipts', 'seasons', 'ratings', 'season_results', 'matches', 'security_audit']) {
    ok(tables.has(t), 'table exists: ' + t);
  }
  const indexes = new Set(db.sql.prepare("SELECT name FROM sqlite_master WHERE type='index'").all().map((r) => r.name));
  ok(indexes.has('idx_ratings_rank'), 'idx_ratings_rank exists');
  ok(indexes.has('idx_matches_player_a') && indexes.has('idx_matches_player_b'), 'match player indexes exist');

  // Persistence across close/reopen
  db.setMeta('hello', { ok: 1 });
  db.close();
  const db2 = trackDb(openDb(dbFile));
  ok(db2.getMeta('hello')?.ok === 1, 'WAL state persists across restart');
  db2.close();

  // 2. Zero-data-loss migration from legacy state.json, seasons/*.json, matches.log
  const legacyDir = path.join(tmp, 'legacy');
  fs.mkdirSync(path.join(legacyDir, 'seasons'), { recursive: true });
  const t0 = +new Date('2026-12-28T00:00:00');
  fs.writeFileSync(
    path.join(legacyDir, 'state.json'),
    JSON.stringify({
      v: 1,
      season: { n: 2, start: t0 + 7 * 864e5, end: t0 + 14 * 864e5 },
      leagues: {
        even: { acc1: { r: 1032, w: 2, l: 0, at: t0 + 1000, name: 'Alice', person: 'p01', ripper: SAMPLES[0] } },
        full: {},
      },
      last: null,
    }),
  );
  fs.writeFileSync(
    path.join(legacyDir, 'seasons', '1.json'),
    JSON.stringify({
      n: 1,
      start: t0,
      end: t0 + 7 * 864e5,
      leagues: {
        even: [{ id: 'acc1', r: 1048, w: 3, l: 0, at: t0 + 500, name: 'Alice', person: 'p01', ripper: SAMPLES[0], prizes: ['topper.goldcup', 'trail.confetti', 'sticker.balance'] }],
        full: [],
      },
    }),
  );
  fs.writeFileSync(
    path.join(legacyDir, 'matches.log'),
    JSON.stringify({
      at: new Date(t0 + 200).toISOString(),
      m: 'm_legacy_1',
      season: 1,
      league: 'even',
      players: ['acc1', 'acc2'],
      names: ['Alice', 'Bob'],
      who: [{ person: 'p01', ripper: SAMPLES[0] }, { person: 'p02', ripper: SAMPLES[1] }],
      winner: 'acc1',
      how: 'won',
      was: [1000, 1000],
      now: [1016, 984],
      checked: true,
    }) + '\n',
  );
  const Lmig = ladder({ dir: legacyDir, now: () => t0 + 8 * 864e5, pair: () => [], log() {} });
  Lmig.stop();
  openDbs.push(Lmig);
  const migStats = Lmig.db.stats();
  ok(migStats.seasons >= 2 && migStats.ratings === 1 && migStats.matches === 1, 'legacy data migrated in one transaction: ' + JSON.stringify(migStats));
  Lmig.close();

  // 2b. Idempotent v1 -> v2 SQLite migration (no points/best_points columns) and v2 persistence across reopen
  const v1File = path.join(tmp, 'v1-upgrade.db');
  const rawV1 = new DatabaseSync(v1File);
  rawV1.exec(`
    CREATE TABLE ratings (
      season_n INTEGER NOT NULL,
      league TEXT NOT NULL,
      account_id TEXT NOT NULL,
      rating INTEGER NOT NULL,
      wins INTEGER NOT NULL DEFAULT 0,
      losses INTEGER NOT NULL DEFAULT 0,
      updated_at INTEGER NOT NULL,
      name TEXT NOT NULL DEFAULT 'Somebody',
      person TEXT NOT NULL DEFAULT 'p01',
      ripper_json TEXT NOT NULL,
      PRIMARY KEY (season_n, league, account_id)
    );
    CREATE INDEX idx_ratings_rank
      ON ratings (season_n, league, rating DESC, wins DESC, losses ASC, updated_at ASC);
    CREATE TABLE season_results (
      season_n INTEGER NOT NULL,
      league TEXT NOT NULL,
      account_id TEXT NOT NULL,
      place INTEGER NOT NULL,
      count INTEGER NOT NULL,
      rating INTEGER NOT NULL,
      wins INTEGER NOT NULL,
      losses INTEGER NOT NULL,
      prizes_json TEXT NOT NULL DEFAULT '[]',
      start_ms INTEGER NOT NULL,
      end_ms INTEGER NOT NULL,
      PRIMARY KEY (season_n, league, account_id)
    );
  `);
  rawV1.prepare('INSERT INTO ratings VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(1, 'even', 'old1', 1120, 4, 1, t0, 'OldOne', 'p01', '{}');
  rawV1.prepare('INSERT INTO season_results VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(1, 'even', 'old1', 1, 1, 1120, 4, 1, '[]', t0, t0 + 7 * 864e5);
  rawV1.close();

  const up1 = trackDb(openDb(v1File));
  const oldRatings = up1.loadLeagueMap(1, 'even');
  ok(oldRatings.old1?.r === 1120 && oldRatings.old1?.p === 0 && oldRatings.old1?.best === 0, 'v1 ratings upgrade seamlessly with default p/best=0');
  const oldRes = up1.loadAllSeasonResults();
  ok(oldRes.length === 1 && oldRes[0].r === 1120 && oldRes[0].p === 0 && oldRes[0].best === 0, 'v1 season_results upgrade seamlessly with default p/best=0');
  const idxSql = up1.sql.prepare("SELECT sql FROM sqlite_master WHERE type = 'index' AND name = 'idx_ratings_rank'").get()?.sql || '';
  ok(idxSql.includes('points DESC'), 'idx_ratings_rank upgraded to points DESC: ' + idxSql);
  up1.saveRating(2, 'even', 'highElo', { r: 1500, p: 120, best: 180, w: 3, l: 1, at: t0 + 20, name: 'HighElo', person: 'p02', ripper: SAMPLES[0] });
  up1.saveRating(2, 'even', 'highPts', { r: 1050, p: 520, best: 540, w: 9, l: 2, at: t0 + 10, name: 'HighPts', person: 'p01', ripper: SAMPLES[1] });
  up1.saveSeasonResult(2, 'even', { id: 'highPts', place: 1, count: 2, r: 1050, p: 520, best: 540, w: 9, l: 2, prizes: ['topper.goldcup'], start: t0, end: t0 + 7 * 864e5 });
  up1.setMeta('ladder_rest', { even: { highPts: { r: 1050, p: 520 } }, full: {} });
  up1.recordMatch({ id: 'm_v2_1', season: 2, league: 'even', players: ['highPts', 'highElo'], names: ['HighPts', 'HighElo'], who: [], winner: 'highPts', how: 'won', was: [500, 140], now: [520, 120], rate: [1050, 1500], checked: true, at: t0 + 50 });
  up1.close();

  // Reopen twice to verify idempotency and full v2 persistence across restart
  const up2 = trackDb(openDb(v1File));
  const map2 = up2.loadLeagueMap(2, 'even');
  ok(Object.keys(map2)[0] === 'highPts' && map2.highPts.p === 520 && map2.highPts.best === 540 && map2.highPts.r === 1050, 'v2 ratings order by points DESC and persist p/best/r across reopen');
  const res2 = up2.loadAllSeasonResults().find((r) => r.n === 2 && r.id === 'highPts');
  ok(res2 && res2.p === 520 && res2.best === 540 && res2.r === 1050, 'v2 season_results persist p/best/r across reopen');
  const rest2 = up2.getMeta('ladder_rest');
  ok(rest2?.even?.highPts?.r === 1050 && rest2?.even?.highPts?.p === 520, 'ladder_rest persists across reopen');
  const match2 = up2.loadAllMatches().find((m) => m.m === 'm_v2_1');
  ok(Array.isArray(match2?.rate) && match2.rate[0] === 1050 && match2.rate[1] === 1500, 'match rate persists inside meta_json across reopen');
  up2.close();

  // 3. Auth service & Steam Web API ticket verification + ban check
  const mainDb = trackDb(openDb(path.join(tmp, 'main.db')));
  const auth = authService({
    db: mainDb,
    apiKey: () => 'FAKE_STEAM_KEY',
    fetchImpl: async (url) => {
      assert(url.includes('AuthenticateUserTicket/v1'));
      return {
        ok: true,
        json: async () => ({ response: { params: { result: 'OK', steamid: '76561198000000001', vacbanned: false, publisherbanned: false } } }),
      };
    },
  });
  const keyA = 'a'.repeat(32);
  const keyB = 'b'.repeat(32);
  const authRes = await auth.does.auth({ key: keyA, steamTicket: '0123456789abcdef0123456789abcdef', appId: 480 }, { name: '127.0.0.1' });
  ok(authRes.ok && authRes.steamVerified && authRes.steamId === '76561198000000001', 'Steam ticket verified and bound');
  const mergeRes = await auth.does.auth({ key: keyB, steamTicket: '0123456789abcdef0123456789abcdef', appId: 480 }, { name: '127.0.0.1' });
  ok(mergeRes.id === authRes.id, 'second key with same Steam ID merges to canonical account');

  mainDb.banAccount(authRes.id, Date.now() + 60000, 'Cheating');
  let bannedErr = 0;
  try {
    await auth.does.auth({ key: keyA }, { name: '127.0.0.1' });
  } catch (e) {
    bannedErr = e.status;
  }
  ok(bannedErr === 403, 'banned account rejected with 403');
  mainDb.banAccount(authRes.id, 0, '');

  // 4. Progression receipt verification via warm worker pool & duplicate rejection
  const prog = progressionService({ db: mainDb, verify: R.verify, print: () => P });
  ok(maxTierForMask(0) === 0 && maxTierForMask(1) === 1 && maxTierForMask(0b111) === 2 && maxTierForMask(0b11111) === 3, 'maxTierForMask aligns to TIERS.regions');

  const seatPlayer = { person: 'p01', name: 'Hero', cord: 'string', ripper: { ...SAMPLES[0], bond: 10, steps: { crown: 0, weight: 0, tip: 0 } } };
  const rawAlleyLord = lordly('alley', stronger(ALLEY_RIPLORD, 0, LORD.alley));
  const alleyLordStrength = strengthAt('alley').lord;
  const alleyLordPerson = shoutOf(whole(ALLEY_RIPLORD));
  // Find a seed where player 0 beats canonical alley-riplord (no RIPLORD_BOT_SKILL override)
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
  ok(!!winMatch, 'found deterministic win seed against alley riplord');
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
  const tWarm0 = performance.now();
  const progRes = await prog.does.progress({ key: keyA, receipts: [receipt] }, { name: '127.0.0.1' });
  const tWarm1 = performance.now();
  ok(progRes.ok && progRes.results[0].ok && progRes.progression.regionsMask === 1 && progRes.progression.maxTier === 1, `receipt verified in ${Math.round(tWarm1 - tWarm0)} ms and upgraded maxTier=1`);
  const dupRes = await prog.does.progress({ key: keyA, receipts: [receipt] }, { name: '127.0.0.1' });
  ok(dupRes.results[0].duplicate === true, 'duplicate receipt rejected (anti replay-farming)');

  // Verify tampered seed rejected via deterministic Bot verification (bot_mismatch)
  const badSeedRes = await prog.does.progress({ key: keyA, receipts: [{ ...receipt, seed: winSeed + 100 }] }, { name: '127.0.0.1' });
  ok(!badSeedRes.results[0].ok && badSeedRes.results[0].error === 'bot_mismatch', 'tampered seed receipt rejected with bot_mismatch');

  // Verify fabricated AI-suicide runs[1] rejected with bot_mismatch
  const idleRuns = winMatch.runs[1].map((_, idx) => packRun(() => ({ b: 0, x: 0, z: 0 }), idx * 200, idx * 200 + 199));
  const suicideRes = await prog.does.progress({ key: keyA, receipts: [{ ...receipt, seed: winSeed + 200, runs: [winMatch.runs[0], idleRuns] }] }, { name: '127.0.0.1' });
  ok(!suicideRes.results[0].ok && suicideRes.results[0].error === 'bot_mismatch', 'AI-suicide runs[1] rejected with bot_mismatch');

  // Verify cheated Tier-5 / boss loadout in receipt rejected & audited before replay
  const forgedReceiptRes = await prog.does.progress(
    { key: keyA, receipts: [{ ...receipt, seed: winSeed + 300, seat: { ...seatPlayer, ripper: { ...seatPlayer.ripper, core: 'fox', crown: 'boss_alley', bond: 999 } } }] },
    { name: '127.0.0.1' },
  );
  ok(!forgedReceiptRes.results[0].ok && Array.isArray(forgedReceiptRes.results[0].reasons), 'forged loadout receipt rejected before replay');

  // Verify warm worker-pool second call speed
  const tCheck0 = performance.now();
  const kRes = await R.knows(P, seatPlayer);
  const tCheck1 = performance.now();
  ok(kRes === 'ok', `warm replayer knows() ok in ${(tCheck1 - tCheck0).toFixed(1)} ms`);

  // 5. Full Power loadout anti-cheat clamping + security_audit logging
  const forged = {
    person: 'p01',
    name: 'Cheater',
    cord: 'chain',
    ripper: { ...SAMPLES[0], core: 'fox', crown: 'boss_alley', bond: 9999, steps: { crown: 5, weight: 5, tip: 5 } },
  };
  const clamped = prog.validateFullPowerSeat('new_acc_id_1', forged, { ip: '1.2.3.4' });
  ok(clamped.clamped && clamped.seat.ripper.crown !== 'boss_alley' && clamped.seat.ripper.core !== 'fox' && clamped.seat.ripper.bond <= 10 && clamped.seat.ripper.steps.crown === 0, 'forged Full Power loadout clamped cleanly: ' + JSON.stringify(clamped.reasons));
  const audits = mainDb.recentAudit(10);
  ok(audits.some((a) => a.event === 'forged_loadout'), 'forged_loadout logged into security_audit');

  // 6. Authoritative room sharding, forged doc rejection, creator cmd enforcement, WALK sanity, and replay adjudication
  const table = rooms({ rooms: 100, letters: 5 });
  const authMgr = authority({ db: mainDb, verify: R.verify, table, log() {} });

  const s1 = authMgr.joinLobbyShard('v1');
  const s2 = authMgr.joinLobbyShard('v1');
  ok(s1.serverAuth && s1.shared && s1.code === s2.code, 'lobby shards fill same shard under MOST');
  const r1 = authMgr.get(s1.code);
  // Fill shard to 20 active players -> next join must spawn a second shard
  for (let i = 1; i <= 20; i++) {
    r1.doc.people.push({ id: i, ...seatPlayer, ready: false, bag: { crown: [], weight: [], tip: [], cord: [] }, here: true, wins: 0, seat: i });
  }
  const s3 = authMgr.joinLobbyShard('v1');
  ok(s3.code !== s1.code, 'full lobby shard spawns a new shard instantaneously');

  // Private authoritative room: creator cmd vs non-creator vs forged doc
  const pSeat = authMgr.createPrivateRoom({ mode: 'duel', version: P, key: keyA });
  const pRoom = authMgr.get(pSeat.code);
  const makeConn = (ip = '127.0.0.1') => {
    const sent = [];
    return { ip, sent, sendJson: (m) => sent.push(m), sendFast: () => {}, close: () => {} };
  };
  const c1 = makeConn();
  const c2 = makeConn();
  pRoom.attach(1, c1);
  pRoom.onJson(1, c1, { t: 'hello', print: P, me: seatPlayer, key: keyA });
  ok(c1.sent.some((m) => m.t === 'welcome' && m.serverAuth === true && m.host === 0 && m.creator === 1), 'creator gets welcome with serverAuth=true and host=0');
  ok(!c1.sent.some((m) => m.t === 'keys'), 'no client ever receives keys/tokens/mail');

  pRoom.attach(2, c2);
  pRoom.onJson(2, c2, { t: 'hello', print: P, me: { ...seatPlayer, name: 'Guest' }, key: keyB });

  // Forged room doc rejected & audited
  pRoom.onJson(2, c2, { t: 'room', doc: { host: 2 } });
  ok(mainDb.recentAudit(10).some((a) => a.event === 'forged_room_doc'), 'forged room doc rejected and audited');

  // Unauthorized cmd rejected
  pRoom.onJson(2, c2, { t: 'cmd', what: 'mode', mode: 'cup' });
  ok(pRoom.doc.mode === 'duel' && mainDb.recentAudit(10).some((a) => a.event === 'unauthorized_cmd'), 'non-creator cmd rejected and audited');

  // Creator cmd accepted
  pRoom.onJson(1, c1, { t: 'cmd', what: 'arena', arena: 'twin' });
  ok(pRoom.doc.arena === 'twin', 'creator cmd updates arena');

  // KIND.WALK sanity checks (NaN dropped, out-of-range clamped, teleport audited)
  const goodWalk = putStroll('home', { x: 1, y: 0, z: 2, yaw: 0, vx: 0, vz: 0, move: 0, way: [5, 2000] }, 100);
  const wRes1 = sanitizeWalkPacket(goodWalk, null, 1000);
  ok(wRes1.ok, 'valid walk packet passes sanity check');
  const clampedWay = new DataView(wRes1.bytes.buffer).getFloat32(16 + 4);
  ok(clampedWay === 1500, 'way coordinate clamped to 1500: ' + clampedWay);
  const nanWalk = putStroll('home', { x: 1, y: 0, z: 2, yaw: 0, vx: 0, vz: 0, move: 0, way: [NaN] }, 100);
  ok(!sanitizeWalkPacket(nanWalk, null, 1000).ok, 'NaN walk packet dropped');
  const tpWalk = putStroll('home', { x: 500, y: 0, z: 500, yaw: 0, vx: 0, vz: 0, move: 0 }, 200);
  ok(!!sanitizeWalkPacket(tpWalk, wRes1.pos, 1100).teleport, 'extreme impossible teleport detected');

  // Authoritative duel adjudication via replay (untrusted result claim ignored)
  pRoom.onJson(1, c1, { t: 'cmd', what: 'start' });
  ok(pRoom.doc.matches.length === 1 && pRoom.doc.matches[0].on, 'authoritative duel match started');
  const active = pRoom.doc.matches[0];
  const duelRes = playDeterministicMatch(active.seats[0], active.seats[1], active.seed, active.arena, true);
  // Send a lying result claim first
  pRoom.onJson(2, c2, { t: 'result', m: active.id, winner: 1 - duelRes.winner, hash: 12345 });
  ok(pRoom.doc.matches[0].on === true, 'untrusted client result claim does not settle match');
  // Submit real inputs for both seats (in batches of 8, then end)
  for (let i = 0; i < duelRes.runs[0].length; i += 8) {
    const end = i + 8 >= duelRes.runs[0].length ? duelRes.tick : 0;
    pRoom.onJson(1, c1, { t: 'inputs', m: active.id, runs: duelRes.runs[0].slice(i, i + 8), ...(end && { end }) });
  }
  for (let i = 0; i < duelRes.runs[1].length; i += 8) {
    const end = i + 8 >= duelRes.runs[1].length ? duelRes.tick : 0;
    pRoom.onJson(2, c2, { t: 'inputs', m: active.id, runs: duelRes.runs[1].slice(i, i + 8), ...(end && { end }) });
  }
  for (let i = 0; i < 60 && pRoom.doc.matches[0].on; i++) await new Promise((r) => setTimeout(r, 100));
  ok(!pRoom.doc.matches[0].on && pRoom.doc.matches[0].winner === duelRes.winner, 'authoritative match settled via deterministic replay');
  ok(mainDb.stats().matches >= 1, 'authoritative match written to SQLite matches table');

  // 7. Monotonic host term validation in rooms.mjs
  const h = table.seat({ code: 'NOPE' });
  ok(h === null, 'invalid room seat returns null');
  const testHost = (() => {
    const r = table.openServerRoom();
    r.term = 0;
    return r;
  })();
  table.all.get(testHost.code).term = 3;
  let staleStatus = 0;
  const mockReq = {
    url: '/net/poll',
    method: 'POST',
    headers: { 'content-type': 'application/json', host: 'localhost' },
    socket: { remoteAddress: '127.0.0.1' },
    async *[Symbol.asyncIterator]() {
      yield Buffer.from(JSON.stringify({ code: testHost.code, id: 'host', key: testHost.key, term: 1 }));
    },
  };
  await new Promise((resolve) => {
    const mockRes = {
      headersSent: false,
      destroyed: false,
      writeHead(s) {
        staleStatus = s;
        this.headersSent = true;
      },
      end() {
        resolve();
      },
      on() {},
    };
    table.handle(mockReq, mockRes);
  });
  ok(staleStatus === 409, 'stale host term poll rejected with 409');

  authMgr.stop();
  table.stop();
  mainDb.close();
} finally {
  await R.close();
  for (const d of openDbs) try { d.close?.(); } catch {}
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {}
}
over();
