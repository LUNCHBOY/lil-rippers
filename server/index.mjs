// Production cloud server for Lil Rippers (HTTP + WS relay + SQLite WAL + Auth + Progression + Authoritative Rooms + Ranked).
// Usage: node server/index.mjs
import http from 'node:http';
import path from 'node:path';
import net from 'node:net';
import { timingSafeEqual } from 'node:crypto';
import { rooms } from '../rooms.mjs';
import { relay } from '../relay.mjs';
import { ladder } from '../ladder.mjs';
import { replayer } from '../replay.mjs';
import { openDb } from './db.mjs';
import { authService } from './auth.mjs';
import { progressionService } from './progression.mjs';
import { authority } from './authority.mjs';

const port = process.env.PORT !== undefined && process.env.PORT !== '' ? Number(process.env.PORT) : 5190;
const host = process.env.HOST || '0.0.0.0';
const dataDir = path.resolve(process.env.DATA_DIR || process.env.RANKED || 'data');
const dbPath = path.resolve(process.env.DB_PATH || path.join(dataDir, 'rip.db'));
const gameDir = path.resolve(process.env.GAME_DIR || process.env.ROOT || 'game');
const publicUrl = process.env.PUBLIC_URL || '';
const relayOn = process.env.RELAY !== '0';

// Allowed origins: official web host, Electron app://game, file://, null (Steam desktop), localhost, plus env list
const EXTRA_ORIGINS = new Set(
  String(process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
);

export function isAllowedOrigin(origin, req) {
  if (!origin) return true;
  if (EXTRA_ORIGINS.has(origin)) return true;
  if (origin === 'https://lunchboy.github.io') return true;
  if (origin === 'app://game') return true;
  if (origin === 'file://') return true;
  if (origin === 'null' && req?.headers?.['x-rip-client'] === 'steam') return true;
  try {
    const u = new URL(origin);
    if (u.host === req?.headers?.host) return true;
    if ((u.protocol === 'http:' || u.protocol === 'https:') && (u.hostname === 'localhost' || u.hostname === '127.0.0.1')) {
      return true;
    }
  } catch {}
  return false;
}

const fromIp = (req) => {
  const trustProxy = process.env.TRUST_PROXY === '1';
  if (trustProxy) {
    const xff = String(req.headers['x-forwarded-for'] || '').split(',').map((s) => s.trim()).filter(Boolean);
    const cf = String(req.headers['cf-connecting-ip'] || '').trim();
    const pick = [cf, xff.at(-1)].find((a) => a && net.isIP(a));
    if (pick) return pick.replace(/^::ffff:(?=\d+\.)/i, '');
  }
  return (req.socket.remoteAddress || '?').replace(/^::ffff:(?=\d+\.)/i, '');
};

const db = openDb(dbPath);
const rep = replayer({
  from: process.env.GAME_URL || gameDir,
  dir: path.join(dataDir, 'versions'),
  poolSize: Math.max(2, Math.min(4, Number(process.env.REPLAY_POOL_SIZE) || 2)),
  watchdogMs: Number(process.env.REPLAY_WATCHDOG_MS) || 5000,
});

const auth = authService({ db });
const prog = progressionService({ db, verify: rep.verify });

let ranked = null;
let authRooms = null;

const table = rooms({
  rooms: Number(process.env.MAX_ROOMS) || 2000,
  own: Number(process.env.MAX_OWN_ROOMS) || 12,
  guests: Number(process.env.MAX_GUESTS) || 500,
  each: Number(process.env.MAX_REQ_EACH) || 1200,
  letters: Number(process.env.CODE_LETTERS) || 5,
  relay: relayOn,
  at: publicUrl,
  from: fromIp,
  allowedOrigin: isAllowedOrigin,
  rules: () => process.env.RULES_VERSION || '',
  lobbyHandler: (b, who) => authRooms.joinLobbyShard(b.v || b.version || '', who?.name || ''),
  hostHandler: (b, who) => authRooms.createPrivateRoom({ mode: b.mode || 'duel', version: b.v || b.version || '', key: b.key || '', by: who?.name || '' }),
  routeLimits: {
    progress: Number(process.env.PROGRESS_MAX_BYTES) || 512 * 1024,
    moves: Number(process.env.MOVES_MAX_BYTES) || 64 * 1024,
  },
  more: {
    ...auth.does,
    ...prog.does,
    ranked: (b, w, g, q) => ranked.does.ranked(b, w, g, q),
    profile: (b, w, g, q) => ranked.does.profile(b, w, g, q),
    seek: (b, w, g, q) => ranked.does.seek(b, w, g, q),
    unseek: (b, w, g, q) => ranked.does.unseek(b, w, g, q),
    moves: (b, w, g, q) => ranked.does.moves(b, w, g, q),
  },
});

ranked = ladder({
  dir: dataDir,
  db,
  pair: () => table.pair(),
  verify: rep.verify,
  knows: rep.knows,
  validateSeat: (id, seat, ctx) => prog.validateFullPowerSeat(id, seat, ctx),
  onMatchVerified: (id, info) => prog.creditServerMatch(id, info),
  ...(Number(process.env.RANKED_DAYS) > 0 && { days: Number(process.env.RANKED_DAYS) }),
});

// Wire ladder handlers into rooms.more cleanly
Object.assign(table, {});
authRooms = authority({
  db,
  verify: rep.verify,
  table,
  maxRooms: Number(process.env.MAX_ROOMS) || 2000,
  maxVersionShards: Number(process.env.MAX_VERSION_SHARDS) || 8,
  rulesVersion: () => process.env.RULES_VERSION || '',
  ...(process.env.AUTH_BACK_MS !== undefined && process.env.AUTH_BACK_MS !== '' && { backMs: Number(process.env.AUTH_BACK_MS) }),
});

const backupDir = process.env.BACKUP_DIR ? path.resolve(process.env.BACKUP_DIR) : path.join(dataDir, 'backups');
const maintenanceTimer = setInterval(() => {
  try {
    const pruned = db.pruneAudit();
    if (pruned.deletedAge || pruned.deletedCap) {
      console.log(`db: pruned audit log (age=${pruned.deletedAge}, cap=${pruned.deletedCap}, remaining=${pruned.remaining})`);
    }
  } catch (e) {
    console.error('db: audit prune failed:', e.message);
  }
  if (backupDir) {
    try {
      const bk = db.backupTo(backupDir, { keep: Number(process.env.BACKUP_KEEP) || 7 });
      if (bk?.file) console.log(`db: backup written to ${bk.file} (pruned=${bk.pruned})`);
    } catch (e) {
      console.error('db: backup failed:', e.message);
    }
  }
}, 6 * 3600 * 1000);
maintenanceTimer.unref?.();

const bridge = relayOn
  ? relay(table, {
      all: Number(process.env.RELAY_MAX_ALL) || 5000,
      each: Number(process.env.RELAY_MAX_EACH) || 64,
      new: Number(process.env.RELAY_MAX_NEW) || 200,
      allowedOrigin: isAllowedOrigin,
      getAuthRoom: (code) => authRooms.get(code),
    })
  : null;

const statsToken = process.env.STATS_TOKEN || '';
const safeTokenEqual = (a, b) => {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
};
const startedAt = Date.now();
const jsonReply = (res, status, data, req) => {
  const headers = {
    'content-type': 'application/json',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  };
  if (req?.headers?.origin && isAllowedOrigin(req.headers.origin, req)) {
    headers['access-control-allow-origin'] = req.headers.origin;
    headers['access-control-allow-headers'] = 'content-type, x-rip-client, authorization, x-stats-token';
    headers.vary = 'origin';
  }
  res.writeHead(status, headers);
  res.end(JSON.stringify(data));
};

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  if (urlPath === '/healthz') {
    return jsonReply(res, 200, { ok: true, uptimeSec: Math.round((Date.now() - startedAt) / 1000) }, req);
  }
  if (urlPath === '/stats') {
    if (statsToken) {
      const authHdr = String(req.headers.authorization || '');
      const bearer = authHdr.startsWith('Bearer ') ? authHdr.slice(7).trim() : '';
      const hdr = String(req.headers['x-stats-token'] || '');
      const got = bearer || hdr;
      if (!got || !safeTokenEqual(got, statsToken)) {
        return jsonReply(res, 401, { error: 'Unauthorized.' }, req);
      }
    }
    const dbStats = db.stats();
    const roomStats = authRooms.stats();
    return jsonReply(
      res,
      200,
      {
        uptimeSec: Math.round((Date.now() - startedAt) / 1000),
        rooms: table.all.size,
        relayConnections: bridge ? bridge.open.size : 0,
        authoritative: roomStats,
        seekers: ranked.seekers.size,
        battles: ranked.battles.size,
        season: ranked.season.n,
        db: dbStats,
      },
      req,
    );
  }
  if (urlPath.startsWith('/net/')) return void table.handle(req, res);
  if (req.method === 'OPTIONS') {
    if (req.headers.origin && !isAllowedOrigin(req.headers.origin, req)) return res.writeHead(403).end();
    res.writeHead(204, {
      'access-control-allow-origin': req.headers.origin || '*',
      'access-control-allow-methods': 'GET, POST, OPTIONS',
      'access-control-allow-headers': 'content-type, x-rip-client',
    });
    return res.end();
  }
  return jsonReply(res, 404, { error: 'Not found.' }, req);
});

server.on('upgrade', (req, socket) => {
  if (bridge && (req.url || '').split('?')[0] === '/net/relay') {
    bridge.upgrade(req, socket, fromIp(req));
  } else {
    socket.destroy();
  }
});

let shuttingDown = false;
async function shutdown(sig) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`server: received ${sig}, shutting down cleanly...`);
  try {
    clearInterval(maintenanceTimer);
    authRooms.stop();
    ranked.stop();
    bridge?.stop();
    table.stop();
    await new Promise((resolve) => server.close(() => resolve()));
    await rep.close();
    db.close();
  } catch (e) {
    console.error('server: error during shutdown:', e.message);
  }
  process.exit(0);
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

server.listen(port, host, () => {
  console.log(`Lil Rippers cloud server listening on http://${host}:${port}`);
  console.log(`  db: ${dbPath} (WAL)`);
  console.log(`  relay: ${relayOn ? 'on' : 'off'}`);
  console.log(`  steam auth: ${process.env.STEAM_WEB_API_KEY ? 'enabled' : 'disabled'}`);
});
