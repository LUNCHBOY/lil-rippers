// Tests for offensive name moderation, unspoofable steamId propagation, DoS caps,
// per-route rate limits, STATS_TOKEN gating, and SQLite audit pruning/backups.
// All offensive test vectors are base64-encoded and decoded at runtime.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { cleanName, isOffensiveName } from '../game/js/cast/names.js';
import { isOffensiveName as catalogueIsOffensiveName, WORN, part } from '../game/js/rip/parts/catalogue.js';
import { CAST } from '../game/js/cast/index.js';
import { RIPLORDS, SAMPLES } from '../game/js/rip/words.js';
import { CITIES, PLACE } from '../game/js/rip/tour/cities.js';
import { rooms } from '../rooms.mjs';
import { ladder } from '../ladder.mjs';
import { openDb } from '../server/db.mjs';
import { authority } from '../server/authority.mjs';
import { accountIdOf } from '../server/auth.mjs';
import { toText } from '../game/js/rip/net/wire.js';

const dec = (b) => Buffer.from(b, 'base64').toString('utf8');
const mkTmp = (prefix) => fs.mkdtempSync(path.join(os.tmpdir(), prefix));

// Same PRESET_NAMES list used in game/js/rip/maker/maker.js
const PRESET_NAMES = [
  'Kai', 'Mina', 'Leo', 'Nora', 'Toby', 'Zara', 'Sam', 'Hana', 'Nico', 'Ava', 'Jude', 'Mei',
  'Eli', 'Sora', 'Rina', 'Omar', 'Lina', 'Max', 'Koa', 'Tessa', 'Remy', 'Yuki', 'Ben', 'Iris',
];

const TIER_A_VECTORS_B64 = [
  'bmlnZ2Vy', 'TklHR0VS', 'bjFnZzNy', 'biFnZzNy', 'bmlpaWlnZ2dnZ2VycnJy', 'bl9pX2dfZ19lX3I=',
  'buKAi2nigItn4oCLZ+KAi2XigIty', '8J2Rm/CdkZbwnZGU8J2RlPCdkZLwnZGf', 'btGWZ2fQtXI=', 'bjFnZzQ=',
  'ZmFnZ290', 'ZkBnZzB0', 'ZkBnZzAwMHQ=', 'ZmFnMHQ=', 'dHJhbm55', 'dHI0bm55',
  'cmV0YXJk', 'cjN0NHJk', 'a2lrZQ==', 'azFrMw==', 'Y2hpbms=', 'Y2gxbms=', 'Z29vaw==',
  'aGl0bGVy', 'aDF0bDNy', 'c2llZ2hlaWw=', 'a2lsbHlvdXJzZWxm', 'd2hpdGVwb3dlcg==',
  'bmF6aQ==', 'TkB6MQ==', 'U3VwZXJOYXpp', 'd2V0YmFjaw==',
];

const TIER_B_VECTORS_B64 = [
  'ZnVjaw==', 'RnVjaw==', 'ZlVjSw==', 'ZnV1dXV1Y2s=', 'Zi51LmMuaw==', 'ZiB1IGMgaw==',
  'U3VwZXJGdWNr', 'RnVja01hc3Rlcg==', 'ZsyBdcyBY8yBaw==', '772G772V772D772L',
  'c2hpdA==', 'JGghdA==', 'c2hpaWlpdA==', 'YnVsbHNoaXQ=', 'ZGlwc2hpdA==',
  'Yml0Y2g=', 'YiF0Y2g=', 'YmlpaXRjaA==', 'YXNzaG9sZQ==', '0LBzc2hvbGU=',
  'YSQkaG9sZQ==', 'ZHVtYmFzcw==', 'Y3VudA==', 'Y3V1dXVudA==', 'Y29ja3N1Y2tlcg==',
  'ZGlja2hlYWQ=', 'd2hvcmU=', 'c2x1dA==', 'YmFzdGFyZA==', 'a3lz', 'c3RmdQ==',
  'cG9ybmh1Yg==', 'aGVudGFp', 'Ymxvd2pvYg==', 'd2Fua2Vy', 'ZmFn', 'ZHlrZQ==',
  'c3BpYw==', 'Y29vbg==', 'amFw', 'cGFraQ==', 'a2tr', 'cHV0YQ==', 'bWllcmRh',
  'c2V4', 'bnVkZXM=', 'ZGlsZG8=', 'cGlzc2Vk', 'Y3JhcA==', 'cmFwaXN0', 'YzBjaw==',
];

const INNOCENT_SCUNTHORPE = [
  'Classic', 'Contessa', 'Cockatoo', 'Peacock', 'Grape', 'Brass', 'Glass', 'Grass',
  'Pass', 'Button', 'Butter', 'Spiky', 'Scunthorpe', 'Ashkenazi', 'Therapist',
  'Niger', 'Nigeria', 'Nigerian', 'Raccoon', 'Spice', 'Spicy', 'Suspicious',
  'Pakistan', 'Japan', 'Japanese', 'Prickles', 'Headbutt', 'Essex', 'Sussex',
  'Title', 'Cucumber', 'Analysis', 'Analog', 'Asset', 'Assign', 'Scrap', 'Scrape',
  'Dickens', 'Pissarro', 'Shell', 'Hello', 'Tardigrade', 'Custard', 'Mustard',
];

async function makePub() {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign', 'verify']);
  return toText(new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey)));
}

const makeSeat = (name, ripperName = 'Pickle') => ({
  person: 'p01',
  name,
  cord: 'string',
  ripper: { ...SAMPLES[0], name: ripperName },
});

const makeConn = (ip = '127.0.0.1') => {
  const sent = [];
  let closed = null;
  return {
    ip,
    sent,
    get closed() { return closed; },
    sendJson(m) { sent.push(m); },
    sendFast() {},
    sendSure() {},
    close(code) { closed = code; },
  };
};

test('isOffensiveName & cleanName: blocks obfuscated Tier A and Tier B terms with zero false positives', () => {
  assert.equal(catalogueIsOffensiveName, isOffensiveName, 'catalogue re-exports isOffensiveName');

  for (const b64 of [...TIER_A_VECTORS_B64, ...TIER_B_VECTORS_B64]) {
    const word = dec(b64);
    assert.equal(isOffensiveName(word), true, `expected offensive for vector ${b64}`);
    assert.equal(cleanName(word), '', `expected cleanName to blank vector ${b64}`);
  }

  for (const safe of INNOCENT_SCUNTHORPE) {
    assert.equal(isOffensiveName(safe), false, `false positive on ${safe}`);
    assert.equal(cleanName(safe), safe, `cleanName altered ${safe}`);
  }

  // Verify exact cleanName behavior on markup/accent/control char string
  assert.equal(isOffensiveName(' <i>Ñ\u0007 '), false);
  assert.equal(cleanName(' <i>Ñ\u0007 '), '<i>Ñ');

  // Verify ALL CAST names
  for (const c of CAST) {
    assert.equal(isOffensiveName(c.name), false, `false positive on CAST: ${c.name}`);
  }
  // Verify ALL PRESET_NAMES
  for (const n of PRESET_NAMES) {
    assert.equal(isOffensiveName(n), false, `false positive on PRESET_NAMES: ${n}`);
  }
  // Verify ALL WORN.core names, suggested names, traits, specials, signatures
  for (const core of WORN.core) {
    assert.equal(isOffensiveName(core.name), false, `false positive on core.name: ${core.name}`);
    for (const n of core.names || []) {
      assert.equal(isOffensiveName(n), false, `false positive on core.names: ${n}`);
    }
    if (core.trait?.name) assert.equal(isOffensiveName(core.trait.name), false, `false positive on trait: ${core.trait.name}`);
    if (core.special?.name) assert.equal(isOffensiveName(core.special.name), false, `false positive on special: ${core.special.name}`);
    if (core.signature?.name) assert.equal(isOffensiveName(core.signature.name), false, `false positive on signature: ${core.signature.name}`);
  }
  // Verify ALL RIPLORDS
  for (const [placeId, info] of Object.entries(RIPLORDS)) {
    const core = part('core', info.core);
    if (core?.ripper) assert.equal(isOffensiveName(core.ripper), false, `false positive on RIPLORDS.${placeId}: ${core.ripper}`);
  }
  // Verify ALL CITIES
  for (const cityId of CITIES) {
    const nm = PLACE[cityId]?.name || cityId;
    assert.equal(isOffensiveName(nm), false, `false positive on CITIES: ${nm}`);
  }
});

test('ladder.mjs: rejects offensive seek names and returns verified steamId in Standings row & profile', async () => {
  const dir = mkTmp('rip-ladder-mod-');
  const db = openDb(':memory:');
  const L = ladder({
    dir,
    db,
    pair: () => [{ code: 'AAAAA', id: 'host', key: 'k1' }, { code: 'AAAAA', id: 'g1', key: 'k2' }],
    knows: async () => 'ok',
    verify: async () => null,
    log: () => {},
  });
  try {
    const key1 = 'player_one_secret_key_1234567890';
    const key2 = 'player_two_secret_key_1234567890';
    const pub = await makePub();
    const id1 = accountIdOf(key1);
    const id2 = accountIdOf(key2);

    db.ensureAccount(id1, { displayName: 'Alice', steamId: '76561198000000001' });
    db.ensureAccount(id2, { displayName: 'Bob', steamId: null });

    // Offensive seat.name rejected with 400 + audit
    await assert.rejects(
      () => L.does.seek({ key: key1, league: 'even', n: 1, print: '1.0.0', pub, seat: makeSeat(dec(TIER_A_VECTORS_B64[0])) }, { name: '1.2.3.4' }, () => {}),
      (e) => e.status === 400,
    );
    // Offensive ripper.name rejected with 400 + audit
    await assert.rejects(
      () => L.does.seek({ key: key1, league: 'even', n: 2, print: '1.0.0', pub, seat: makeSeat('Alice', dec(TIER_B_VECTORS_B64[0])) }, { name: '1.2.3.4' }, () => {}),
      (e) => e.status === 400,
    );
    const audits = db.recentAudit(10).filter((a) => a.event === 'offensive_name');
    assert.equal(audits.length, 2, 'two offensive_name audit records logged');
    assert.equal(audits[0].details.field, 'ripper.name');
    assert.equal(audits[1].details.field, 'seat.name');

    // Seed a standing entry for id1 (with steamId) and id2 (without steamId) to check row() and profile()
    db.saveSeason(L.season, null);
    const s = L.does.ranked({ key: key1 });
    assert.equal(s.id, id1);
    const p1 = L.does.profile({ key: key1 });
    const p2 = L.does.profile({ key: key2 });
    assert.equal(p1.steamId, '76561198000000001');
    assert.equal(p2.steamId, undefined);

    // Check standings row() includes verified steamId only for linked account
    const dir2 = mkTmp('rip-ladder-row-');
    const db2 = openDb(':memory:');
    db2.ensureAccount(id1, { displayName: 'Alice', steamId: '76561198000000001' });
    db2.ensureAccount(id2, { displayName: 'Bob', steamId: null });
    const season = { n: 1, start: Date.now() - 1000, end: Date.now() + 86400e3 };
    db2.setMeta('season', season);
    db2.saveSeason(season, null);
    db2.saveRating(1, 'even', id1, { r: 1100, p: 520, best: 520, w: 5, l: 1, at: 1, name: 'Alice', person: 'p01', ripper: SAMPLES[0] });
    db2.saveRating(1, 'even', id2, { r: 1050, p: 510, best: 510, w: 4, l: 2, at: 2, name: 'Bob', person: 'p01', ripper: SAMPLES[0] });
    const L2 = ladder({ dir: dir2, db: db2, pair: () => [], verify: async () => null, log: () => {} });
    try {
      const board = L2.does.ranked({ key: key1 });
      const rows = board.leagues.even.rows;
      assert.equal(rows.length, 2);
      assert.equal(rows[0].steamId, '76561198000000001');
      assert.equal(rows[1].steamId, undefined);
    } finally {
      L2.stop();
      db2.close();
      fs.rmSync(dir2, { recursive: true, force: true });
    }
  } finally {
    L.stop();
    db.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('authority.mjs: rejects offensive hello/set names, blocks steamId spoofing, enforces shard/room/version caps & meta.by', () => {
  const db = openDb(':memory:');
  const table = rooms({ rooms: 100, own: 100, letters: 5 });
  let rulesVer = 'v1.0.0';
  const auth = authority({
    db,
    verify: async () => null,
    table,
    maxVersionShards: 2,
    maxRooms: 4,
    rulesVersion: () => rulesVer,
    log: () => {},
  });
  try {
    // rulesVersion mismatch -> 409
    assert.throws(() => auth.joinLobbyShard('v0.9.9'), (e) => e.status === 409);

    // Matching version creates shard
    const shard1 = auth.joinLobbyShard('v1.0.0');
    assert.equal(shard1.serverAuth, true);
    assert.equal(table.all.get(shard1.code)?.by, 'server');

    // Disable rulesVersion pin to test maxVersionShards (currently 1 active version)
    rulesVer = '';
    auth.joinLobbyShard('v2.0.0'); // 2nd shard version
    assert.throws(() => auth.joinLobbyShard('v3.0.0'), (e) => e.status === 429);

    // Private room sets meta.by (custom IP and default 'server')
    const key1 = 'auth_test_key_verified_steam_12345';
    const acc1 = accountIdOf(key1);
    db.ensureAccount(acc1, { displayName: 'Legit', steamId: '76561198000000042' });

    const priv1 = auth.createPrivateRoom({ mode: 'duel', version: 'v1.0.0', key: key1, by: '10.0.0.5' });
    assert.equal(table.all.get(priv1.code)?.by, '10.0.0.5');

    const priv2 = auth.createPrivateRoom({ mode: 'duel', version: 'v1.0.0' });
    assert.equal(table.all.get(priv2.code)?.by, 'server');

    // maxRooms (4) reached -> 503
    assert.throws(() => auth.createPrivateRoom({ mode: 'duel', version: 'v1.0.0', by: '10.0.0.6' }), (e) => e.status === 503);

    const room = auth.get(priv1.code);
    // Offensive hello rejected with denied/why:'name' and audited
    const badConn = makeConn('10.0.0.9');
    room.attach(1, badConn);
    room.onJson(1, badConn, { t: 'hello', me: makeSeat(dec(TIER_A_VECTORS_B64[1])), key: key1 });
    assert.deepEqual(badConn.sent[0], { t: 'denied', why: 'name', message: 'Pick another name.' });
    assert.equal(room.doc.people.length, 0);

    // Good hello with SPOOFED steamId ignores client steamId and uses SQLite verified steam_id
    const goodConn = makeConn('10.0.0.5');
    room.attach(2, goodConn);
    room.onJson(2, goodConn, {
      t: 'hello',
      me: { ...makeSeat('Legit'), steamId: '76561199999999999' },
      key: key1,
    });
    assert.equal(room.doc.people.length, 1);
    assert.equal(room.doc.people[0].steamId, '76561198000000042');

    // Offensive set message rejected & does not overwrite name or steamId
    room.onJson(2, goodConn, { t: 'set', me: { ...makeSeat(dec(TIER_B_VECTORS_B64[0])), steamId: '76561190000000000' } });
    assert.equal(goodConn.sent.at(-1).t, 'denied');
    assert.equal(goodConn.sent.at(-1).why, 'name');
    assert.equal(room.doc.people[0].name, 'Legit');
    assert.equal(room.doc.people[0].steamId, '76561198000000042');

    // Clean me message updates name while preserving verified steamId
    room.onJson(2, goodConn, { t: 'me', me: { ...makeSeat('Pickle'), steamId: '76561190000000000' } });
    assert.equal(room.doc.people[0].name, 'Pickle');
    assert.equal(room.doc.people[0].steamId, '76561198000000042');

    const offAudits = db.recentAudit(10).filter((a) => a.event === 'offensive_name');
    assert.equal(offAudits.length, 2);
  } finally {
    auth.stop();
    table.stop();
    db.close();
  }
});

test('rooms.mjs: enforces own/rooms before hostHandler, routeRates 429, and code-space exhaustion', async () => {
  // 1) Code-space exhaustion in open() with letters=1 (20 possible codes)
  const smallTable = rooms({ letters: 1, rooms: 100, own: 100, each: 500, routeRates: { host: 100 } });
  const srvSmall = await new Promise((resolve) => {
    const httpMod = import('node:http');
    httpMod.then(({ createServer }) => {
      const s = createServer((q, r) => smallTable.handle(q, r));
      s.listen(0, '127.0.0.1', () => resolve(s));
    });
  });
  const baseSmall = `http://127.0.0.1:${srvSmall.address().port}`;
  const post = (base, what, body = {}) =>
    fetch(`${base}/net/${what}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }).then(async (res) => ({ status: res.status, json: await res.json() }));
  try {
    let created = 0;
    let sawExhausted = false;
    for (let i = 0; i < 25; i++) {
      const r = await post(baseSmall, 'host');
      if (r.status === 200) {
        assert.equal(sawExhausted, false, 'should stay refused once exhausted');
        created++;
      } else {
        assert.equal(r.status, 503, 'exhausted code space must return 503 instead of hanging');
        sawExhausted = true;
        break;
      }
    }
    assert.ok(created >= 10 && created <= 20, `expected 10..20 rooms before exhaustion, got ${created}`);
    assert.equal(sawExhausted, true, 'exhausted code space must return 503');
  } finally {
    smallTable.stop();
    await new Promise((r) => srvSmall.close(r));
  }

  // 2) L.own and L.rooms checked BEFORE hostHandler, plus per-IP routeRates
  let hostCalls = 0;
  const t2 = rooms({
    rooms: 2,
    own: 1,
    letters: 5,
    routeRates: { host: 4, auth: 2 },
    from: (q) => q.headers['x-test-ip'] || '1.1.1.1',
    hostHandler: (b, who) => {
      hostCalls++;
      const s = t2.openServerRoom();
      t2.all.get(s.code).by = who.name;
      return s;
    },
    more: { auth: () => ({ ok: true }) },
  });
  const { createServer } = await import('node:http');
  const srv2 = await new Promise((resolve) => {
    const s = createServer((q, r) => t2.handle(q, r));
    s.listen(0, '127.0.0.1', () => resolve(s));
  });
  const base2 = `http://127.0.0.1:${srv2.address().port}`;
  const postIp = (ip, what) =>
    fetch(`${base2}/net/${what}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-test-ip': ip },
      body: '{}',
    }).then(async (res) => ({ status: res.status, json: await res.json() }));
  try {
    assert.equal((await postIp('1.1.1.1', 'host')).status, 200);
    assert.equal(hostCalls, 1);
    // 2nd room from same IP hits L.own BEFORE hostHandler
    assert.equal((await postIp('1.1.1.1', 'host')).status, 429);
    assert.equal(hostCalls, 1, 'hostHandler must NOT run when L.own exceeded');

    // 2nd IP gets room 2
    assert.equal((await postIp('2.2.2.2', 'host')).status, 200);
    assert.equal(hostCalls, 2);
    // 3rd IP hits L.rooms (2) BEFORE hostHandler
    assert.equal((await postIp('3.3.3.3', 'host')).status, 503);
    assert.equal(hostCalls, 2, 'hostHandler must NOT run when L.rooms exceeded');

    // routeRates: auth=2 per 60s per IP
    assert.equal((await postIp('4.4.4.4', 'auth')).status, 200);
    assert.equal((await postIp('4.4.4.4', 'auth')).status, 200);
    assert.equal((await postIp('4.4.4.4', 'auth')).status, 429);
    // Different IP still allowed
    assert.equal((await postIp('5.5.5.5', 'auth')).status, 200);
  } finally {
    t2.stop();
    await new Promise((r) => srv2.close(r));
  }
});

test('server/db.mjs: pruneAudit() enforces maxAgeMs & maxRows; backupTo() creates valid DB and prunes old files', () => {
  const dir = mkTmp('rip-db-maint-');
  const dbPath = path.join(dir, 'rip.db');
  const backupDir = path.join(dir, 'backups');
  const db = openDb(dbPath);
  try {
    const now = Date.UTC(2026, 11, 30, 12, 0, 0);
    const oldMs = now - 35 * 24 * 3600 * 1000;
    // 2 expired rows + 5 recent rows
    db.audit('old_1', { now: oldMs });
    db.audit('old_2', { now: oldMs });
    for (let i = 1; i <= 5; i++) db.audit(`new_${i}`, { now: now - i * 1000 });

    // Prune age only
    const p1 = db.pruneAudit({ maxAgeMs: 30 * 24 * 3600 * 1000, maxRows: 50000, now });
    assert.equal(p1.deletedAge, 2);
    assert.equal(p1.deletedCap, 0);
    assert.equal(p1.remaining, 5);

    // Prune maxRows cap (keep newest 3)
    const p2 = db.pruneAudit({ maxAgeMs: 30 * 24 * 3600 * 1000, maxRows: 3, now });
    assert.equal(p2.deletedCap, 2);
    assert.equal(p2.remaining, 3);
    const kept = db.recentAudit(10).map((r) => r.event);
    assert.deepEqual(kept, ['new_5', 'new_4', 'new_3']);

    // Atomic backups and pruning to keep=2
    db.ensureAccount('acc_bk', { displayName: 'BackupTest', steamId: '76561198000000099' });
    const d1 = db.backupTo(backupDir, { keep: 2, now: Date.UTC(2026, 11, 28) });
    const d2 = db.backupTo(backupDir, { keep: 2, now: Date.UTC(2026, 11, 29) });
    const d3 = db.backupTo(backupDir, { keep: 2, now: Date.UTC(2026, 11, 30) });
    assert.equal(path.basename(d1.file), 'rip-2026-12-28.db');
    assert.equal(path.basename(d2.file), 'rip-2026-12-29.db');
    assert.equal(path.basename(d3.file), 'rip-2026-12-30.db');
    assert.equal(d3.pruned, 1);

    const files = fs.readdirSync(backupDir).sort();
    assert.deepEqual(files, ['rip-2026-12-29.db', 'rip-2026-12-30.db']);

    // Verify backup is a valid SQLite DB with intact data
    const checkSql = new DatabaseSync(d3.file, { readOnly: true });
    try {
      const acct = checkSql.prepare('SELECT steam_id FROM accounts WHERE id = ?').get('acc_bk');
      assert.equal(acct?.steam_id, '76561198000000099');
    } finally {
      checkSql.close();
    }
  } finally {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('server/index.mjs: optional STATS_TOKEN protects /stats with constant-time compare', async () => {
  const dir = mkTmp('rip-stats-tok-');
  const port = await new Promise((resolve) => {
    const s = net.createServer().listen(0, '127.0.0.1', () => {
      const p = s.address().port;
      s.close(() => resolve(p));
    });
  });
  const token = 'super-secret-ops-token-2026';
  const child = spawn(process.execPath, [path.resolve('server/index.mjs')], {
    env: {
      ...process.env,
      PORT: String(port),
      HOST: '127.0.0.1',
      DATA_DIR: dir,
      STATS_TOKEN: token,
      RELAY: '0',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const base = `http://127.0.0.1:${port}`;
  try {
    let ready = false;
    for (let i = 0; i < 60; i++) {
      try {
        const r = await fetch(`${base}/healthz`, { signal: AbortSignal.timeout(400) });
        if (r.ok) { ready = true; break; }
      } catch {}
      await new Promise((r) => setTimeout(r, 100));
    }
    assert.equal(ready, true, 'server became ready');
    assert.equal((await fetch(`${base}/stats`)).status, 401);
    assert.equal((await fetch(`${base}/stats`, { headers: { authorization: 'Bearer wrong' } })).status, 401);
    assert.equal((await fetch(`${base}/stats`, { headers: { authorization: `Bearer ${token}` } })).status, 200);
    assert.equal((await fetch(`${base}/stats`, { headers: { 'x-stats-token': token } })).status, 200);
  } finally {
    const exited = new Promise((r) => child.once('exit', r));
    child.kill('SIGTERM');
    await Promise.race([exited, new Promise((r) => setTimeout(r, 4000))]);
    if (child.exitCode === null) child.kill('SIGKILL');
    await new Promise((r) => setTimeout(r, 150));
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
  }
});
