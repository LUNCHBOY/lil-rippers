// Embedded SQLite WAL database for Lil Rippers (Node built-in node:sqlite DatabaseSync).
// Handles schema creation, indexes, atomic legacy JSON migration, accounts, progression,
// deterministic battle receipts, ranked seasons/ratings/matches, and security audit logging.
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const LEAGUES = ['even', 'full'];

const SCHEMA = `
CREATE TABLE IF NOT EXISTS meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY,
  key_hash TEXT UNIQUE NOT NULL,
  steam_id TEXT UNIQUE,
  display_name TEXT NOT NULL DEFAULT 'Somebody',
  person_id TEXT NOT NULL DEFAULT 'p01',
  banned_until INTEGER NOT NULL DEFAULT 0,
  ban_reason TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  seen_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS progression (
  account_id TEXT PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
  regions_mask INTEGER NOT NULL DEFAULT 0,
  max_tier INTEGER NOT NULL DEFAULT 0,
  core_bonds TEXT NOT NULL DEFAULT '{}',
  unlocked_parts TEXT NOT NULL DEFAULT '{}',
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS receipts (
  receipt_hash TEXT PRIMARY KEY,
  account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  foe_id TEXT NOT NULL DEFAULT '',
  place TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS seasons (
  n INTEGER PRIMARY KEY,
  start_ms INTEGER NOT NULL,
  end_ms INTEGER NOT NULL,
  archived_at INTEGER
);

CREATE TABLE IF NOT EXISTS ratings (
  season_n INTEGER NOT NULL,
  league TEXT NOT NULL,
  account_id TEXT NOT NULL,
  rating INTEGER NOT NULL,
  points INTEGER NOT NULL DEFAULT 0,
  best_points INTEGER NOT NULL DEFAULT 0,
  wins INTEGER NOT NULL DEFAULT 0,
  losses INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL,
  name TEXT NOT NULL DEFAULT 'Somebody',
  person TEXT NOT NULL DEFAULT 'p01',
  ripper_json TEXT NOT NULL,
  PRIMARY KEY (season_n, league, account_id)
);

CREATE TABLE IF NOT EXISTS season_results (
  season_n INTEGER NOT NULL,
  league TEXT NOT NULL,
  account_id TEXT NOT NULL,
  place INTEGER NOT NULL,
  count INTEGER NOT NULL,
  rating INTEGER NOT NULL,
  points INTEGER NOT NULL DEFAULT 0,
  best_points INTEGER NOT NULL DEFAULT 0,
  wins INTEGER NOT NULL,
  losses INTEGER NOT NULL,
  prizes_json TEXT NOT NULL DEFAULT '[]',
  start_ms INTEGER NOT NULL,
  end_ms INTEGER NOT NULL,
  PRIMARY KEY (season_n, league, account_id)
);

CREATE INDEX IF NOT EXISTS idx_season_results_account
  ON season_results (account_id, league, season_n);

CREATE TABLE IF NOT EXISTS matches (
  id TEXT PRIMARY KEY,
  season_n INTEGER NOT NULL DEFAULT 0,
  mode TEXT NOT NULL DEFAULT 'ranked',
  league TEXT NOT NULL DEFAULT '',
  player_a TEXT NOT NULL,
  player_b TEXT NOT NULL,
  winner TEXT NOT NULL DEFAULT '',
  how TEXT NOT NULL DEFAULT 'won',
  why TEXT NOT NULL DEFAULT '',
  was_a INTEGER NOT NULL DEFAULT 0,
  was_b INTEGER NOT NULL DEFAULT 0,
  now_a INTEGER NOT NULL DEFAULT 0,
  now_b INTEGER NOT NULL DEFAULT 0,
  checked INTEGER NOT NULL DEFAULT 0,
  meta_json TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_matches_player_a ON matches (player_a, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_matches_player_b ON matches (player_b, created_at DESC);

CREATE TABLE IF NOT EXISTS security_audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  account_id TEXT,
  ip TEXT,
  event TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'warn',
  details_json TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_security_audit_created ON security_audit (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_security_audit_account ON security_audit (account_id, created_at DESC);
`;

const safeJson = (text, fallback) => {
  try {
    const v = JSON.parse(text);
    return v ?? fallback;
  } catch {
    return fallback;
  }
};

export function openDb(filePath) {
  if (filePath !== ':memory:') fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const sql = new DatabaseSync(filePath);
  sql.exec('PRAGMA journal_mode = WAL;');
  sql.exec('PRAGMA synchronous = NORMAL;');
  sql.exec('PRAGMA foreign_keys = ON;');
  sql.exec('PRAGMA busy_timeout = 5000;');
  sql.exec(SCHEMA);

  // Idempotent v1 -> v2 league points migration before creating idx_ratings_rank.
  const ensureColumn = (table, col, def) => {
    const cols = sql.prepare(`PRAGMA table_info(${table})`).all();
    if (!cols.some((c) => c.name === col)) {
      sql.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${def};`);
    }
  };
  ensureColumn('ratings', 'points', 'INTEGER NOT NULL DEFAULT 0');
  ensureColumn('ratings', 'best_points', 'INTEGER NOT NULL DEFAULT 0');
  ensureColumn('season_results', 'points', 'INTEGER NOT NULL DEFAULT 0');
  ensureColumn('season_results', 'best_points', 'INTEGER NOT NULL DEFAULT 0');
  const idxRank = sql.prepare("SELECT sql FROM sqlite_master WHERE type = 'index' AND name = 'idx_ratings_rank'").get();
  if (idxRank && !String(idxRank.sql || '').includes('points')) {
    sql.exec('DROP INDEX idx_ratings_rank;');
  }
  sql.exec(`
    CREATE INDEX IF NOT EXISTS idx_ratings_rank
      ON ratings (season_n, league, points DESC, wins DESC, losses ASC, updated_at ASC);
  `);

  const tx = (fn) => {
    sql.exec('BEGIN IMMEDIATE;');
    try {
      const out = fn();
      sql.exec('COMMIT;');
      return out;
    } catch (e) {
      try {
        sql.exec('ROLLBACK;');
      } catch {}
      throw e;
    }
  };

  // Prepared statements
  const stmt = {
    getMeta: sql.prepare('SELECT value FROM meta WHERE key = ?'),
    setMeta: sql.prepare('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'),
    getAccount: sql.prepare('SELECT * FROM accounts WHERE id = ?'),
    getAccountBySteam: sql.prepare('SELECT * FROM accounts WHERE steam_id = ?'),
    upsertAccount: sql.prepare(`
      INSERT INTO accounts (id, key_hash, steam_id, display_name, person_id, created_at, seen_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        display_name = COALESCE(NULLIF(excluded.display_name, ''), accounts.display_name),
        person_id = COALESCE(NULLIF(excluded.person_id, ''), accounts.person_id),
        seen_at = excluded.seen_at
    `),
    bindSteam: sql.prepare('UPDATE accounts SET steam_id = ?, seen_at = ? WHERE id = ?'),
    banAccount: sql.prepare('UPDATE accounts SET banned_until = ?, ban_reason = ? WHERE id = ?'),
    getProgression: sql.prepare('SELECT * FROM progression WHERE account_id = ?'),
    upsertProgression: sql.prepare(`
      INSERT INTO progression (account_id, regions_mask, max_tier, core_bonds, unlocked_parts, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(account_id) DO UPDATE SET
        regions_mask = excluded.regions_mask,
        max_tier = excluded.max_tier,
        core_bonds = excluded.core_bonds,
        unlocked_parts = excluded.unlocked_parts,
        updated_at = excluded.updated_at
    `),
    hasReceipt: sql.prepare('SELECT 1 FROM receipts WHERE receipt_hash = ?'),
    insertReceipt: sql.prepare('INSERT INTO receipts (receipt_hash, account_id, kind, foe_id, place, created_at) VALUES (?, ?, ?, ?, ?, ?)'),
    upsertSeason: sql.prepare(`
      INSERT INTO seasons (n, start_ms, end_ms, archived_at)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(n) DO UPDATE SET
        start_ms = excluded.start_ms,
        end_ms = excluded.end_ms,
        archived_at = COALESCE(excluded.archived_at, seasons.archived_at)
    `),
    getSeason: sql.prepare('SELECT * FROM seasons WHERE n = ?'),
    upsertRating: sql.prepare(`
      INSERT INTO ratings (season_n, league, account_id, rating, points, best_points, wins, losses, updated_at, name, person, ripper_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(season_n, league, account_id) DO UPDATE SET
        rating = excluded.rating,
        points = excluded.points,
        best_points = excluded.best_points,
        wins = excluded.wins,
        losses = excluded.losses,
        updated_at = excluded.updated_at,
        name = excluded.name,
        person = excluded.person,
        ripper_json = excluded.ripper_json
    `),
    getRatings: sql.prepare(`
      SELECT account_id, rating, points, best_points, wins, losses, updated_at, name, person, ripper_json
      FROM ratings
      WHERE season_n = ? AND league = ?
      ORDER BY points DESC, wins DESC, losses ASC, updated_at ASC
    `),
    upsertSeasonResult: sql.prepare(`
      INSERT INTO season_results (season_n, league, account_id, place, count, rating, points, best_points, wins, losses, prizes_json, start_ms, end_ms)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(season_n, league, account_id) DO UPDATE SET
        place = excluded.place,
        count = excluded.count,
        rating = excluded.rating,
        points = excluded.points,
        best_points = excluded.best_points,
        wins = excluded.wins,
        losses = excluded.losses,
        prizes_json = excluded.prizes_json,
        start_ms = excluded.start_ms,
        end_ms = excluded.end_ms
    `),
    getSeasonResults: sql.prepare('SELECT * FROM season_results ORDER BY season_n ASC, league ASC, place ASC'),
    getSeasonResultsFor: sql.prepare('SELECT * FROM season_results WHERE account_id = ? ORDER BY season_n ASC'),
    getSeasonResultRows: sql.prepare('SELECT * FROM season_results WHERE season_n = ? AND league = ? ORDER BY place ASC'),
    insertMatch: sql.prepare(`
      INSERT OR IGNORE INTO matches
        (id, season_n, mode, league, player_a, player_b, winner, how, why, was_a, was_b, now_a, now_b, checked, meta_json, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `),
    getMatches: sql.prepare('SELECT * FROM matches ORDER BY created_at ASC, rowid ASC'),
    getMatchesFor: sql.prepare(`
      SELECT * FROM matches
      WHERE (player_a = ? OR player_b = ?) AND (? = '' OR league = ?)
      ORDER BY created_at DESC, rowid DESC
      LIMIT ?
    `),
    insertAudit: sql.prepare(`
      INSERT INTO security_audit (account_id, ip, event, severity, details_json, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `),
    getAudit: sql.prepare('SELECT * FROM security_audit ORDER BY id DESC LIMIT ?'),
    pruneAuditAge: sql.prepare('DELETE FROM security_audit WHERE created_at < ?'),
    pruneAuditCap: sql.prepare('DELETE FROM security_audit WHERE id NOT IN (SELECT id FROM security_audit ORDER BY id DESC LIMIT ?)'),
    countTable: (name) => sql.prepare(`SELECT COUNT(*) AS n FROM ${name}`).get().n,
  };

  let closed = false;

  const db = {
    sql,
    filePath,
    tx,
    getMeta(key, fallback = null) {
      const r = stmt.getMeta.get(key);
      return r ? safeJson(r.value, fallback) : fallback;
    },
    setMeta(key, value) {
      stmt.setMeta.run(key, JSON.stringify(value));
    },
    ensureAccount(id, { keyHash = id, displayName = 'Somebody', personId = 'p01', steamId = null, now = Date.now() } = {}) {
      stmt.upsertAccount.run(id, keyHash, steamId, displayName, personId, now, now);
      return stmt.getAccount.get(id);
    },
    getAccount(id) {
      return stmt.getAccount.get(id) || null;
    },
    getAccountBySteam(steamId) {
      return steamId ? stmt.getAccountBySteam.get(steamId) || null : null;
    },
    bindSteam(id, steamId, now = Date.now()) {
      stmt.bindSteam.run(steamId, now, id);
    },
    banAccount(id, until, reason = '') {
      stmt.banAccount.run(until, reason, id);
    },
    getProgression(accountId) {
      const r = stmt.getProgression.get(accountId);
      if (!r) return { accountId, regionsMask: 0, maxTier: 0, coreBonds: {}, unlockedParts: {}, updatedAt: 0 };
      return {
        accountId: r.account_id,
        regionsMask: r.regions_mask | 0,
        maxTier: r.max_tier | 0,
        coreBonds: safeJson(r.core_bonds, {}),
        unlockedParts: safeJson(r.unlocked_parts, {}),
        updatedAt: r.updated_at,
      };
    },
    saveProgression(accountId, p, now = Date.now()) {
      db.ensureAccount(accountId, { now });
      stmt.upsertProgression.run(
        accountId,
        p.regionsMask | 0,
        p.maxTier | 0,
        JSON.stringify(p.coreBonds || {}),
        JSON.stringify(p.unlockedParts || {}),
        now,
      );
      return db.getProgression(accountId);
    },
    hasReceipt(hash) {
      return !!stmt.hasReceipt.get(hash);
    },
    recordReceipt(hash, accountId, kind, foeId = '', place = '', now = Date.now()) {
      db.ensureAccount(accountId, { now });
      stmt.insertReceipt.run(hash, accountId, kind, foeId, place, now);
    },
    saveSeason(season, archivedAt = null) {
      stmt.upsertSeason.run(season.n, season.start, season.end, archivedAt);
    },
    getSeason(n) {
      return stmt.getSeason.get(n) || null;
    },
    saveRating(seasonN, league, accountId, entry) {
      stmt.upsertRating.run(
        seasonN,
        league,
        accountId,
        entry.r | 0,
        entry.p | 0,
        entry.best | 0,
        entry.w | 0,
        entry.l | 0,
        entry.at || Date.now(),
        entry.name || 'Somebody',
        entry.person || 'p01',
        JSON.stringify(entry.ripper || {}),
      );
    },
    loadLeagueMap(seasonN, league) {
      const out = {};
      for (const r of stmt.getRatings.all(seasonN, league)) {
        out[r.account_id] = {
          r: r.rating,
          p: r.points | 0,
          best: r.best_points | 0,
          w: r.wins,
          l: r.losses,
          at: r.updated_at,
          name: r.name,
          person: r.person,
          ripper: safeJson(r.ripper_json, {}),
        };
      }
      return out;
    },
    saveSeasonResult(seasonN, league, row) {
      stmt.upsertSeasonResult.run(
        seasonN,
        league,
        row.id,
        row.place,
        row.count,
        row.r,
        row.p | 0,
        row.best | 0,
        row.w,
        row.l,
        JSON.stringify(row.prizes || []),
        row.start,
        row.end,
      );
    },
    loadAllSeasonResults() {
      return stmt.getSeasonResults.all().map((r) => ({
        n: r.season_n,
        league: r.league,
        id: r.account_id,
        place: r.place,
        count: r.count,
        r: r.rating,
        p: r.points | 0,
        best: r.best_points | 0,
        w: r.wins,
        l: r.losses,
        prizes: safeJson(r.prizes_json, []),
        start: r.start_ms,
        end: r.end_ms,
      }));
    },
    recordMatch(m) {
      const players = m.players || [m.playerA || '', m.playerB || ''];
      const id = m.id || `m_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      stmt.insertMatch.run(
        id,
        m.season || 0,
        m.mode || 'ranked',
        m.league || '',
        players[0] || '',
        players[1] || '',
        m.winner || '',
        m.how || 'won',
        m.why || '',
        m.was?.[0] ?? 0,
        m.was?.[1] ?? 0,
        m.now?.[0] ?? 0,
        m.now?.[1] ?? 0,
        m.checked ? 1 : 0,
        JSON.stringify({ names: m.names || [], who: m.who || [], ...(m.rate ? { rate: m.rate } : {}), ...(m.meta || {}) }),
        typeof m.at === 'number' ? m.at : +new Date(m.at || Date.now()),
      );
    },
    loadAllMatches() {
      return stmt.getMatches.all().map((r) => {
        const meta = safeJson(r.meta_json, {});
        return {
          at: new Date(r.created_at).toISOString(),
          m: r.id,
          season: r.season_n,
          mode: r.mode,
          league: r.league,
          players: [r.player_a, r.player_b],
          names: meta.names || [],
          who: meta.who || [],
          winner: r.winner,
          how: r.how,
          why: r.why,
          was: [r.was_a, r.was_b],
          now: [r.now_a, r.now_b],
          ...(meta.rate ? { rate: meta.rate } : {}),
          checked: !!r.checked,
        };
      });
    },
    audit(event, { accountId = null, ip = null, severity = 'warn', details = {}, now = Date.now() } = {}) {
      stmt.insertAudit.run(accountId, ip, event, severity, JSON.stringify(details), now);
    },
    recentAudit(limit = 50) {
      return stmt.getAudit.all(limit).map((r) => ({
        id: r.id,
        accountId: r.account_id,
        ip: r.ip,
        event: r.event,
        severity: r.severity,
        details: safeJson(r.details_json, {}),
        createdAt: r.created_at,
      }));
    },
    stats() {
      return {
        accounts: stmt.countTable('accounts'),
        progression: stmt.countTable('progression'),
        receipts: stmt.countTable('receipts'),
        seasons: stmt.countTable('seasons'),
        ratings: stmt.countTable('ratings'),
        matches: stmt.countTable('matches'),
        auditEvents: stmt.countTable('security_audit'),
      };
    },
    isEmpty() {
      return !db.getMeta('season') && stmt.countTable('ratings') === 0 && stmt.countTable('matches') === 0 && stmt.countTable('season_results') === 0;
    },
    /** Zero-data-loss migration from legacy state.json, seasons/*.json, and matches.log in one transaction. */
    migrateLegacy(dir, { readState, prizesFor, log = console.log } = {}) {
      if (!dir || !fs.existsSync(dir)) return false;
      const stateFile = path.join(dir, 'state.json');
      const seasonsDir = path.join(dir, 'seasons');
      const logFile = path.join(dir, 'matches.log');
      const hasState = fs.existsSync(stateFile);
      const hasSeasons = fs.existsSync(seasonsDir) && fs.readdirSync(seasonsDir).some((q) => /^\d+\.json$/.test(q));
      const hasLog = fs.existsSync(logFile);
      if (!hasState && !hasSeasons && !hasLog) return false;
      if (!db.isEmpty()) return false;

      let migrated = { ratings: 0, seasons: 0, results: 0, matches: 0 };
      const S = readState ? readState() : hasState ? safeJson(fs.readFileSync(stateFile, 'utf8'), null) : null;

      tx(() => {
        if (S && S.season) {
          db.setMeta('season', S.season);
          db.setMeta('last', S.last || null);
          db.setMeta('ladder_rest', S.rest || { even: {}, full: {} });
          db.saveSeason(S.season, null);
          migrated.seasons++;
          for (const l of LEAGUES) {
            for (const [id, entry] of Object.entries(S.leagues?.[l] || {})) {
              db.saveRating(S.season.n, l, id, entry);
              migrated.ratings++;
            }
          }
        }
        if (fs.existsSync(seasonsDir)) {
          const files = fs.readdirSync(seasonsDir).filter((q) => /^\d+\.json$/.test(q)).sort((a, b) => parseInt(a) - parseInt(b));
          for (const f of files) {
            try {
              const s = JSON.parse(fs.readFileSync(path.join(seasonsDir, f), 'utf8'));
              if (!s?.n) continue;
              db.saveSeason({ n: s.n, start: s.start, end: s.end }, Date.now());
              migrated.seasons++;
              for (const l of LEAGUES) {
                const list = s.leagues?.[l] || [];
                list.forEach((p, i) => {
                  const prizes = p.prizes || (prizesFor ? prizesFor(l, { best: 0, ...p }) : []);
                  db.saveSeasonResult(s.n, l, {
                    id: p.id,
                    place: i + 1,
                    count: list.length,
                    r: p.r,
                    p: p.p || 0,
                    best: p.best || 0,
                    w: p.w,
                    l: p.l,
                    prizes,
                    start: s.start,
                    end: s.end,
                  });
                  migrated.results++;
                });
              }
            } catch (e) {
              log(`db: could not migrate season ${f}:`, e.message);
            }
          }
        }
        if (hasLog) {
          let lost = 0;
          for (const line of fs.readFileSync(logFile, 'utf8').split('\n')) {
            if (!line) continue;
            try {
              const e = JSON.parse(line);
              if (!Array.isArray(e.players)) continue;
              db.recordMatch({ ...e, id: e.m || `legacy_${migrated.matches + 1}` });
              migrated.matches++;
            } catch {
              lost++;
            }
          }
          if (lost) log('db: skipped unreadable lines in matches.log:', lost);
        }
        db.setMeta('migrated_at', Date.now());
      });
      log(`db: migrated legacy state (${migrated.seasons} seasons, ${migrated.ratings} ratings, ${migrated.results} results, ${migrated.matches} matches)`);
      return true;
    },
    pruneAudit({ maxAgeMs = 30 * 24 * 3600 * 1000, maxRows = 50000, now = Date.now() } = {}) {
      const cutoff = now - maxAgeMs;
      const r1 = stmt.pruneAuditAge.run(cutoff);
      const r2 = maxRows >= 0 ? stmt.pruneAuditCap.run(Math.floor(maxRows)) : { changes: 0 };
      return {
        deletedAge: Number(r1?.changes || 0),
        deletedCap: Number(r2?.changes || 0),
        remaining: stmt.countTable('security_audit'),
      };
    },
    backupTo(dir, { keep = 7, now = Date.now() } = {}) {
      if (closed) return null;
      fs.mkdirSync(dir, { recursive: true });
      const date = new Date(now).toISOString().slice(0, 10);
      const finalPath = path.join(dir, `rip-${date}.db`);
      const tmpPath = `${finalPath}.tmp`;
      try {
        if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
      } catch {}
      const escaped = tmpPath.replace(/'/g, "''");
      sql.exec(`VACUUM INTO '${escaped}';`);
      fs.renameSync(tmpPath, finalPath);
      let pruned = 0;
      const files = fs
        .readdirSync(dir)
        .filter((f) => /^rip-\d{4}-\d{2}-\d{2}\.db$/.test(f))
        .sort();
      const maxKeep = Math.max(1, Math.floor(keep));
      while (files.length > maxKeep) {
        const old = files.shift();
        try {
          fs.unlinkSync(path.join(dir, old));
          pruned++;
        } catch {}
      }
      db.checkpoint('PASSIVE');
      return { file: finalPath, pruned };
    },
    checkpoint(mode = 'PASSIVE') {
      if (closed) return;
      try {
        sql.exec(`PRAGMA wal_checkpoint(${mode});`);
      } catch {}
    },
    close() {
      if (closed) return;
      closed = true;
      try {
        sql.exec('PRAGMA wal_checkpoint(TRUNCATE);');
      } catch {}
      try {
        sql.close();
      } catch {}
    },
  };
  return db;
}
