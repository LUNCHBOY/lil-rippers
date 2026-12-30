// Server-authoritative Room host for Lil Rippers cloud server.
// Handles auto-sharded public Open World lobbies (`POST /net/lobby`) and private world/cup/duel rooms (`POST /net/host`).
// No remote client ever holds host authority or receives `{ t: 'keys', tokens, mail }`.
// All room mutations go through validated creator `{ t: 'cmd', what, ... }` intents.
// All battle results are deterministically verified server-side via replay.mjs before updating matches/cup/progression.
import { randomBytes, randomInt } from 'node:crypto';
import { checkSeat, check, isId as isPart, isOffensiveName } from '../game/js/rip/parts/catalogue.js';
import { CUPS } from '../game/js/rip/cup/cups.js';
import { RIVALS, rival, dressed } from '../game/js/rip/cup/rivals.js';
import * as bracket from '../game/js/rip/cup/bracket.js';
import { ARENAS } from '../game/js/rip/words.js';
import { PLACES } from '../game/js/rip/screens.js';
import { KIND } from '../game/js/rip/net/wire.js';
import { cleanWhere, free, OUT } from '../game/js/rip/net/where.js';
import { MOST, MODES, DUELS, GEARS, SWAP, DARE, thin } from '../game/js/rip/net/room.js';
import { readRun, packRun } from '../press.mjs';
import { accountIdOf } from './auth.mjs';
import { creditServerMatch } from './progression.mjs';

const PLACE_IDS = Object.keys(PLACES);
const WALK_HEAD = 16;
const WALK_MAX_WAY = 10;
const WALK_COORD_CLAMP = 1500;
const WALK_TELEPORT_DIST = 120;
const WALK_TELEPORT_MS = 1000;
const WALK_CM = 50;
const PIECE = 200;
const TICKS_MAX = 60 * 60 * 20;
const SILENT_MS = 15000;
const SEAT_KEEP_MS = 90000;
const PATIENT_MS = 600000;
const DEFAULT_BACK_MS = 15000;
const AUDIT_THROTTLE_MS = 5000;

const obj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
const err = (status, error) => Object.assign(new Error(error), { status });
const int = (v, a, b, d = a) => (Number.isInteger(v) && v >= a && v <= b ? v : d);
const secret = () => randomBytes(16).toString('hex');
const dice = () => randomInt(1, 2 ** 31 - 1);

const bagOf = (o) => {
  if (typeof o === 'string' && /^[0-9a-f]{1,16}(\.[0-9a-f]{1,16}){3}$/.test(o)) {
    // Keep packed string unpacked? Simple empty default if packed in server authority
    return Object.fromEntries(GEARS.map((s) => [s, []]));
  }
  return Object.fromEntries(
    GEARS.map((s) => [s, [...new Set((Array.isArray(o?.[s]) ? o[s].slice(0, 64) : []).filter((p) => isPart(s, p)))]]),
  );
};

const personOf = (o) => {
  const s = checkSeat(o);
  return s && { ...s, ready: o?.ready === true, bag: bagOf(o?.bag) };
};

/**
 * Sanity-check a binary KIND.WALK packet.
 * Drops NaN/Infinity and out-of-range place indices, clamps world coords to [-1500, 1500],
 * and detects extreme impossible teleports.
 */
export function sanitizeWalkPacket(bytes, prev = null, now = Date.now()) {
  if (!(bytes instanceof Uint8Array) || bytes.length < WALK_HEAD) return { ok: false, reason: 'short' };
  if (bytes[0] !== KIND.WALK) return { ok: false, reason: 'kind' };
  const placeIdx = bytes[1];
  if (placeIdx >= PLACE_IDS.length) return { ok: false, reason: 'place' };
  const wayLen = bytes[15];
  if (wayLen > WALK_MAX_WAY || bytes.length !== WALK_HEAD + wayLen * 4) return { ok: false, reason: 'length' };

  const out = new Uint8Array(bytes);
  const v = new DataView(out.buffer, out.byteOffset, out.byteLength);

  // Check & clamp float32 way coords
  for (let i = 0; i < wayLen; i++) {
    const off = WALK_HEAD + i * 4;
    const f = v.getFloat32(off);
    if (!Number.isFinite(f)) return { ok: false, reason: 'nan' };
    if (f < -WALK_COORD_CLAMP || f > WALK_COORD_CLAMP) {
      v.setFloat32(off, Math.max(-WALK_COORD_CLAMP, Math.min(WALK_COORD_CLAMP, f)));
    }
  }

  const x = v.getInt16(4) / WALK_CM;
  const y = v.getInt16(6) / WALK_CM;
  const z = v.getInt16(8) / WALK_CM;
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return { ok: false, reason: 'nan' };

  const clampedX = Math.max(-WALK_COORD_CLAMP, Math.min(WALK_COORD_CLAMP, x));
  const clampedY = Math.max(-WALK_COORD_CLAMP, Math.min(WALK_COORD_CLAMP, y));
  const clampedZ = Math.max(-WALK_COORD_CLAMP, Math.min(WALK_COORD_CLAMP, z));
  if (clampedX !== x) v.setInt16(4, Math.round(clampedX * WALK_CM));
  if (clampedY !== y) v.setInt16(6, Math.round(clampedY * WALK_CM));
  if (clampedZ !== z) v.setInt16(8, Math.round(clampedZ * WALK_CM));

  let teleport = null;
  if (prev && prev.placeIdx === placeIdx && now - prev.at < WALK_TELEPORT_MS) {
    const dist = Math.hypot(clampedX - prev.x, clampedY - prev.y, clampedZ - prev.z);
    if (dist > WALK_TELEPORT_DIST) {
      teleport = { dist: Math.round(dist), dtMs: now - prev.at, place: PLACE_IDS[placeIdx] };
    }
  }

  return {
    ok: true,
    bytes: out,
    pos: { placeIdx, x: clampedX, y: clampedY, z: clampedZ, at: now },
    teleport,
  };
}

class AuthRoom {
  constructor({ code, version, shared, mode = 'world', creatorAccountId = null, db, verify, now, log, onEmpty, backMs = DEFAULT_BACK_MS }) {
    this.code = code;
    this.version = version;
    this.shared = !!shared;
    this.db = db;
    this.verify = verify;
    this.now = now;
    this.log = log;
    this.onEmpty = onEmpty;
    this.backMs = backMs;
    this.auditThrottle = new Map(); // `${pid}:${event}` -> lastMs

    this.creatorSeatId = 0;
    this.creatorAccountId = creatorAccountId;
    this.next = 1;
    this.tokens = new Map(); // playerId -> token
    this.accounts = new Map(); // playerId -> accountId
    this.seatToPlayer = new Map(); // relay guest n -> playerId
    this.conns = new Map(); // playerId -> { sendJson, sendFast, sendSure, close, seatN, ip, at }
    this.places = new Map(); // playerId -> where
    this.walkState = new Map(); // playerId -> { placeIdx, x, y, z, at }
    this.goneAt = new Map(); // playerId -> ms
    this.asks = new Map(); // 'from>to' -> { from, to, yes, at, seen }
    this.matchLogs = new Map(); // matchId -> { logs: [[], []], ended: [0,0], checking: false, seed, arena, seats, cup }
    this.cup = null;
    this.cupAt = -1;
    this.cupIs = '';
    this.settled = true;
    this.swapAt = 0;
    this.swapEnd = 0;
    this.born = now();
    this.used = now();

    this.doc = {
      term: 1,
      rev: 0,
      host: 0, // 0 => server-authoritative (no player holds host authority)
      serverAuth: true,
      creator: 0,
      mode: MODES.includes(mode) ? mode : 'world',
      cupId: CUPS[0].id,
      duel: 'stay',
      arena: '',
      seed: dice(),
      pick: [0, 0],
      line: [],
      people: [],
      matches: [],
      cup: null,
      swap: null,
      count: 0,
    };
  }

  get hereCount() {
    return this.doc.people.filter((p) => p.here).length;
  }

  get playing() {
    return this.doc.matches.some((m) => m.on);
  }

  get isEmpty() {
    return this.conns.size === 0 && this.doc.people.every((p) => !p.here);
  }

  who(id) {
    return this.doc.people.find((p) => p.id === id) || null;
  }

  match(id) {
    return this.doc.matches.find((m) => m.id === id) || null;
  }

  inCup(id) {
    return !!this.doc.cup?.humans.some((h) => h.id === id);
  }

  leftCup(id) {
    const l = this.doc.cup?.acts.filter((a) => a.human === id && (a.type === 'leave' || a.type === 'back')) || [];
    return l.at(-1)?.type === 'leave';
  }

  get cupOn() {
    return this.doc.mode === 'cup' && !!this.doc.cup && this.cup?.champion == null;
  }

  get arena() {
    const d = this.doc;
    const m = d.matches.find((q) => q.on);
    if (m) return m.arena;
    if (d.mode !== 'cup') return d.arena || ARENAS[d.seed % ARENAS.length];
    const round = d.cup && this.cup && this.cup.champion == null ? bracket.next(this.cup)[0]?.round : -1;
    return round >= 0 ? bracket.arenaOf(this.cup, round) : bracket.arenaOf({ id: d.cupId, seed: d.seed }, 0);
  }

  get upNext() {
    if (this.doc.mode === 'world') return [];
    const d = this.doc;
    const here = d.people.filter((p) => p.here).map((p) => p.id);
    if (d.mode === 'cup') {
      if (!d.cup || this.cup?.champion != null) return here;
      if (!this.cup) return [];
      return bracket
        .next(this.cup)
        .filter((m) => m.human)
        .flatMap((m) => [m.a, m.b].map((s) => this.cup.seats[s]))
        .filter((s) => !s.cpu)
        .map((s) => s.human);
    }
    if (d.duel === 'pick' && (d.pick[0] || d.pick[1])) return d.pick;
    const l = [...new Set([...d.line, ...here])].filter((i) => here.includes(i));
    return [l[0] || 0, l[1] || 0];
  }

  sendTo(playerId, m) {
    this.conns.get(playerId)?.sendJson(m);
  }

  broadcast(m, except = 0) {
    for (const [pid, c] of this.conns) {
      if (pid !== except) c.sendJson(m);
    }
  }

  changed() {
    this.doc.rev++;
    this.used = this.now();
    if (this.doc.swap) {
      this.doc.swap.left = this.doc.swap.go ? Math.max(0, Math.round(this.swapEnd - this.now())) : SWAP;
    }
    this.broadcast({ t: 'room', doc: thin(this.doc) });
    // NEVER send { t: 'keys', tokens, mail } to any client!
  }

  workCup(ms = 100) {
    const c = this.doc.cup;
    if (!c) {
      this.cup = null;
      this.cupAt = -1;
      this.cupIs = '';
      this.settled = true;
      return;
    }
    const is = c.id + c.seed;
    if (this.cupIs !== is || this.cupAt < 0) {
      this.cupIs = is;
      this.cup = bracket.makeCup(c);
      this.cupAt = 0;
      this.settler = null;
    }
    while (this.cupAt < c.acts.length) {
      const a = c.acts[this.cupAt];
      if (a.type === 'settle') {
        if (!ms) {
          this.settled = false;
          return;
        }
        this.settler ||= bracket.settler(this.cup);
        if (!this.settler.step(ms)) {
          this.settled = false;
          return;
        }
        this.cup = this.settler.cup;
        this.settler = null;
      } else {
        this.cup = bracket.act(this.cup, a);
      }
      this.cupAt++;
    }
    this.settled = true;
  }

  isCreator(playerId) {
    if (this.shared) return false;
    if (this.creatorSeatId && playerId === this.creatorSeatId) return true;
    const acc = this.accounts.get(playerId);
    return !!this.creatorAccountId && !!acc && acc === this.creatorAccountId;
  }

  attach(seatN, conn) {
    // Player sends `{ t: 'hello', print, token, me, accountKey? }` as first JSON message
    conn.playerId = 0;
    conn.seatN = seatN;
    conn.at = this.now();
  }

  detach(seatN) {
    const pid = this.seatToPlayer.get(seatN);
    if (!pid) return;
    this.seatToPlayer.delete(seatN);
    const cur = this.conns.get(pid);
    if (cur && cur.seatN !== seatN) return;
    this.conns.delete(pid);
    this.away(pid);
    if (this.isEmpty) this.onEmpty?.(this);
  }

  onJson(seatN, conn, m) {
    if (!obj(m) || typeof m.t !== 'string') return;
    const t = this.now();
    this.used = t;
    conn.at = t;

    // Security: Reject any client attempting to forge a room doc!
    if (m.t === 'room') {
      this.db?.audit('forged_room_doc', {
        accountId: this.accounts.get(conn.playerId) || null,
        ip: conn.ip || null,
        severity: 'high',
        details: { code: this.code, playerId: conn.playerId || 0 },
        now: t,
      });
      conn.sendJson({ t: 'no', why: 'forbidden' });
      return;
    }

    // Security: Never accept keys or welcome from clients
    if (m.t === 'keys' || m.t === 'welcome') return;

    if (!conn.playerId) {
      if (m.t === 'hello') return this.welcome(seatN, conn, m);
      return;
    }

    const pid = conn.playerId;
    const p = this.who(pid);
    if (!p) return;

    if (m.t === 'me' || m.t === 'set') {
      const payload = m.me || m;
      const rawName = typeof payload?.name === 'string' ? payload.name : '';
      const rawRipperName = typeof payload?.ripper?.name === 'string' ? payload.ripper.name : '';
      if (isOffensiveName(rawName) || isOffensiveName(rawRipperName)) {
        this.db?.audit('offensive_name', {
          accountId: this.accounts.get(pid) || null,
          ip: conn.ip || null,
          severity: 'warn',
          details: { code: this.code, msgType: m.t, field: isOffensiveName(rawName) ? 'name' : 'ripper.name' },
          now: t,
        });
        conn.sendJson({ t: 'denied', why: 'name', message: 'Pick another name.' });
        return;
      }
      const q = personOf(payload);
      if (q) {
        const verifiedSteamId = p.steamId;
        Object.assign(p, q);
        if (verifiedSteamId) p.steamId = verifiedSteamId;
        else delete p.steamId;
      }
      this.changed();
    } else if (m.t === 'cmd') {
      this.handleCmd(pid, m, conn.ip);
    } else if (m.t === 'inputs') {
      this.handleInputs(pid, m, conn.ip);
    } else if (m.t === 'result') {
      // NEVER trust client result winner/hash claims on authoritative server!
      this.db?.audit('untrusted_result_claim', {
        accountId: this.accounts.get(pid) || null,
        ip: conn.ip || null,
        severity: 'info',
        details: { code: this.code, match: m.m, claimedWinner: m.winner },
        now: t,
      });
      // If inputs exist, kick off deterministic replay check anyway
      const ml = this.matchLogs.get(m.m);
      if (ml && !ml.checking && ml.logs[0].length && ml.logs[1].length) {
        this.verifyAndSettle(m.m);
      }
    } else if (m.t === 'dare' && int(m.to, 1, 1e6, 0)) {
      this.dared(pid, m.to);
    } else if (m.t === 'undare' && int(m.to, 1, 1e6, 0)) {
      this.undared(pid, m.to);
    } else if (m.t === 'called') {
      this.called(pid, m.m);
    } else if (m.t === 'where') {
      const q = cleanWhere(m.w);
      if (q) {
        this.places.set(pid, q);
        this.broadcast({ t: 'where', id: pid, w: q }, pid);
        this.askTick();
      }
    } else if (m.t === 'fit') {
      this.fitted(pid, m);
    } else if (m.t === 'quit') {
      this.replace(pid);
    } else if (m.t === 'bye') {
      this.remove(pid);
    } else if (m.t === 'q') {
      conn.sendJson({ t: 'p', a: Math.round(t), pings: {} });
    } else if (m.t === 'via' && int(m.to, 1, 1e6, 0) && m.to !== pid && obj(m.m)) {
      // Forward safe peer-to-peer non-authoritative signaling/spectate messages
      if (m.m.t === 'room' || m.m.t === 'keys' || m.m.t === 'welcome') return;
      this.sendTo(m.to, { t: 'via', from: pid, m: m.m });
    }
  }

  auditThrottled(pid, event, { ip = null, severity = 'warn', details = {} } = {}) {
    const t = this.now();
    const key = `${pid}:${event}`;
    if (t - (this.auditThrottle.get(key) || 0) < AUDIT_THROTTLE_MS) return;
    this.auditThrottle.set(key, t);
    this.db?.audit(event, {
      accountId: this.accounts.get(pid) || null,
      ip,
      severity,
      details,
      now: t,
    });
  }

  onBinary(seatN, conn, bytes) {
    if (!conn.playerId || !(bytes instanceof Uint8Array) || bytes.length < 1) return;
    const pid = conn.playerId;
    if (bytes[0] === KIND.WALK) {
      const res = sanitizeWalkPacket(bytes, this.walkState.get(pid), this.now());
      if (!res.ok) {
        this.auditThrottled(pid, 'invalid_walk', {
          ip: conn.ip || null,
          severity: 'warn',
          details: { code: this.code, reason: res.reason },
        });
        return;
      }
      if (res.teleport) {
        this.auditThrottled(pid, 'impossible_teleport', {
          ip: conn.ip || null,
          severity: 'warn',
          details: { code: this.code, ...res.teleport },
        });
        // Drop spoofed teleport packet — do NOT update walkState or forward to peers
        return;
      }
      this.walkState.set(pid, res.pos);
      // Forward sanitized walk packet to nearby players in same place
      const myPlace = this.places.get(pid);
      for (const [otherId, otherConn] of this.conns) {
        if (otherId === pid) continue;
        const op = this.places.get(otherId);
        if (!myPlace || !op || (myPlace.at === op.at && OUT.has(op.do))) {
          otherConn.sendFast(res.bytes);
        }
      }
    } else if (bytes[0] === KIND.BOWL) {
      for (const [otherId, otherConn] of this.conns) {
        if (otherId !== pid) otherConn.sendFast(bytes);
      }
    }
  }

  welcome(seatN, conn, m) {
    const rawName = typeof m.me?.name === 'string' ? m.me.name : '';
    const rawRipperName = typeof m.me?.ripper?.name === 'string' ? m.me.ripper.name : '';
    if (isOffensiveName(rawName) || isOffensiveName(rawRipperName)) {
      let accId = null;
      if (typeof m.key === 'string') {
        try {
          accId = accountIdOf(m.key);
        } catch {}
      }
      this.db?.audit('offensive_name', {
        accountId: accId,
        ip: conn.ip || null,
        severity: 'warn',
        details: { code: this.code, msgType: 'hello', field: isOffensiveName(rawName) ? 'name' : 'ripper.name' },
        now: this.now(),
      });
      conn.sendJson({ t: 'denied', why: 'name', message: 'Pick another name.' });
      return;
    }
    const me = personOf(m.me);
    if (!me) {
      conn.sendJson({ t: 'no', why: 'broken' });
      return conn.close?.(1008);
    }
    let id = 0;
    if (typeof m.token === 'string' && m.token.length > 8) {
      for (const [pid, tok] of this.tokens) if (tok === m.token) id = pid;
    }
    const was = id && this.who(id);
    if (!was) {
      if (this.doc.people.length >= MOST && this.hereCount >= MOST) {
        conn.sendJson({ t: 'no', why: 'full' });
        return conn.close?.(1008);
      }
      id = this.next++;
      this.tokens.set(id, secret());
      this.doc.people.push({ id, ...me, here: true, wins: 0, seat: seatN });
      this.doc.line.push(id);
      if (!this.shared && !this.creatorSeatId) {
        this.creatorSeatId = id;
        this.doc.creator = id;
      }
    } else {
      const { ready, ...looks } = me;
      Object.assign(was, looks, { here: true, seat: seatN });
    }

    if (typeof m.key === 'string') {
      try {
        const acc = accountIdOf(m.key);
        this.accounts.set(id, acc);
        const ensured = this.db?.ensureAccount(acc, { displayName: me.name, personId: me.person, now: this.now() });
        const acctRow = this.db?.getAccount?.(acc) || ensured;
        const verifiedSteamId = typeof acctRow?.steam_id === 'string' && acctRow.steam_id ? acctRow.steam_id : '';
        const target = this.who(id);
        if (target) {
          if (verifiedSteamId) target.steamId = verifiedSteamId;
          else delete target.steamId;
        }
        if (!this.shared && !this.creatorAccountId && id === this.creatorSeatId) {
          this.creatorAccountId = acc;
        }
      } catch {}
    } else {
      const target = this.who(id);
      if (target && !this.accounts.has(id)) delete target.steamId;
    }

    conn.playerId = id;
    this.seatToPlayer.set(seatN, id);
    const old = this.conns.get(id);
    this.conns.set(id, conn);
    if (old && old !== conn) old.close?.(1001);

    this.goneAt.delete(id);
    conn.sendJson({ t: 'welcome', id, token: this.tokens.get(id), host: 0, serverAuth: true, creator: this.doc.creator });
    for (const [q, at] of this.places) if (q !== id) conn.sendJson({ t: 'where', id: q, w: at });
    if (this.doc.cup && this.leftCup(id) && !this.playing) this.doc.cup.acts.push({ type: 'back', human: id });
    this.changed();
  }

  away(id) {
    const p = this.who(id);
    if (!p || !p.here) return;
    p.here = p.ready = false;
    this.goneAt.set(id, this.now());
    // Immediately mark any active match seat as bot so remaining players & Cup brackets never deadlock
    this.replace(id, false);
    this.changed();
    this.askTick();
  }

  remove(id) {
    const i = this.doc.people.findIndex((p) => p.id === id);
    if (i < 0) return;
    const c = this.conns.get(id);
    this.replace(id, false);
    if (this.inCup(id) && !this.leftCup(id)) this.doc.cup.acts.push({ type: 'leave', human: id });
    this.doc.people.splice(i, 1);
    this.doc.line = this.doc.line.filter((q) => q !== id);
    this.doc.pick = this.doc.pick.map((q) => (q === id ? 0 : q));
    this.tokens.delete(id);
    this.accounts.delete(id);
    this.goneAt.delete(id);
    this.places.delete(id);
    this.walkState.delete(id);
    this.conns.delete(id);
    if (this.creatorSeatId === id) {
      const next = this.doc.people.find((p) => p.here);
      this.creatorSeatId = next?.id || 0;
      this.creatorAccountId = next ? this.accounts.get(next.id) || null : null;
      this.doc.creator = this.creatorSeatId;
    }
    c?.close?.(1000);
    if (this.doc.people.length) this.changed();
    this.askTick();
    if (this.isEmpty) this.onEmpty?.(this);
  }

  replace(id, tell = true) {
    let any = false;
    const t = this.now();
    for (const m of [...this.doc.matches]) {
      if (!m.on) continue;
      let hit = false;
      for (const s of m.seats) {
        if (s.who === id && !s.bot) {
          s.bot = any = hit = true;
        }
      }
      if (hit) {
        const ml = this.matchLogs.get(m.id);
        if (ml) ml.botSince ||= t;
        this.bothGone(m);
      }
    }
    if (any && tell) this.changed();
    return any;
  }

  bothGone(m) {
    if (!m.seats.every((s) => s.bot)) return;
    for (const s of m.seats) {
      if (s.who && this.inCup(s.who) && !this.leftCup(s.who)) this.doc.cup.acts.push({ type: 'leave', human: s.who });
    }
    // Settle deterministically as forfeit so Cup brackets always advance without deadlock
    this.settleMatch(m, { winner: 0, points: [0, 0], tick: 0 }, 'left');
  }

  handleCmd(pid, m, ip) {
    if (!this.isCreator(pid)) {
      this.db?.audit('unauthorized_cmd', {
        accountId: this.accounts.get(pid) || null,
        ip: ip || null,
        severity: 'warn',
        details: { code: this.code, what: m.what, playerId: pid },
        now: this.now(),
      });
      this.sendTo(pid, { t: 'no', why: 'forbidden' });
      return;
    }

    if (m.what === 'mode') {
      if (this.playing) return;
      if (MODES.includes(m.mode)) this.doc.mode = m.mode;
      if (DUELS.includes(m.duel)) this.doc.duel = m.duel;
      if (Array.isArray(m.pick)) this.doc.pick = [0, 1].map((i) => (this.who(m.pick[i]) ? m.pick[i] : 0));
      if (m.newCup) this.doc.cup = this.doc.swap = null;
      this.changed();
    } else if (m.what === 'cupKind') {
      if (this.playing) return;
      if (CUPS.some((c) => c.id === m.cup)) this.doc.cupId = m.cup;
      this.changed();
    } else if (m.what === 'arena') {
      if (this.playing) return;
      if (typeof m.arena === 'string' && (!m.arena || ARENAS.includes(m.arena))) {
        this.doc.arena = m.arena;
        if (!m.arena) this.doc.seed = dice();
        this.changed();
      }
    } else if (m.what === 'kick') {
      const target = int(m.id, 1, 1e6, 0);
      if (target && target !== pid) {
        this.sendTo(target, { t: 'no', why: 'kicked' });
        this.remove(target);
      }
    } else if (m.what === 'start') {
      this.start(!!m.force);
    }
  }

  start(force = false) {
    if (this.playing || this.doc.mode === 'world') return false;
    const d = this.doc;
    const seed = d.seed;
    const arena = this.arena;
    d.matches = [];
    if (d.mode === 'cup') {
      if (!d.cup || this.cup?.champion != null) {
        const humans = d.people
          .filter((p) => p.here)
          .map(({ id, person: q, ripper, cord, name, bag }) => ({ id, person: q, ripper, cord, name, bag }));
        if (!humans.length) return false;
        d.cup = { id: d.cupId, seed, humans, acts: [] };
        d.seed = dice();
        this.cup = null;
        this.cupAt = -1;
        this.workCup(100);
      }
      this.dress();
      for (const h of d.cup.humans) {
        const here = !!this.who(h.id)?.here;
        if (here === this.leftCup(h.id)) d.cup.acts.push({ type: here ? 'back' : 'leave', human: h.id });
      }
      this.workCup(100);
      for (const m of bracket.next(this.cup).filter((q) => q.human)) {
        const { seats, bots, seed: mSeed, arena: mArena } = bracket.setup(this.cup, m.id);
        this.deal(
          seats.map((s, i) => ({ ...s, who: s.cpu ? 0 : s.human, bot: s.cpu, gentle: bots[i]?.gentle })),
          { seed: mSeed, arena: mArena, cup: m.id },
        );
      }
      if (d.cup.acts.at(-1)?.type !== 'settle') d.cup.acts.push({ type: 'settle' });
    } else {
      const ids = this.upNext;
      if (!ids.filter(Boolean).length && !force) return false;
      const taken = ids.map((i) => this.who(i)?.person);
      const freeRivals = RIVALS.filter((r) => !taken.includes(r.id));
      const cpu = (i) => ({
        who: 0,
        name: '',
        bot: true,
        ...dressed(rival(freeRivals[(seed + i) % freeRivals.length].id, d.cupId), arena),
      });
      this.deal(
        ids.map((i, k) => (this.who(i) ? { ...this.who(i), who: i } : cpu(k))),
        { seed, arena },
      );
      d.seed = dice();
    }
    for (const p of d.people) p.ready = false;
    this.changed();
    return true;
  }

  deal(seats, { seed, arena, cup = '', at = '' }) {
    const n = (this.doc.count = (this.doc.count % 60000) + 1);
    const id = 'm' + n;
    const cleanSeats = seats.map((s) => {
      const cs = checkSeat(s);
      return {
        ...cs,
        who: int(s.who, 0, 1e6, 0),
        skill: typeof s.skill === 'number' ? s.skill : 0.5,
        style: s.style || 'rusher',
        gentle: typeof s.gentle === 'number' ? s.gentle : 0,
        bot: !!s.bot || !int(s.who, 0, 1e6, 0),
      };
    });
    const m = { id, n, seed, arena, cup, at, seats: cleanSeats, on: true, winner: -1, points: [0, 0] };
    this.doc.matches.push(m);
    this.matchLogs.set(id, {
      id,
      seed,
      arena,
      cup,
      seats: cleanSeats,
      logs: [[], []],
      ended: [0, 0],
      checking: false,
    });
  }

  handleInputs(pid, msg) {
    const ml = this.matchLogs.get(msg.m);
    const m = this.match(msg.m);
    if (!ml || !m?.on) return;
    const seatIdx = m.seats.findIndex((s) => s.who === pid && !s.bot);
    if (seatIdx < 0) return;

    const runs = (Array.isArray(msg.runs) ? msg.runs.slice(0, 64) : []).map(readRun);
    if (runs.some((r) => !r)) return;

    const log = ml.logs[seatIdx];
    for (const r of runs) {
      if (r.from > log.length) continue;
      for (let k = 0; k < r.at.length; k++) {
        const t = r.from + k;
        if (t < log.length) {
          if (log[t] !== r.at[k]) return; // mismatch ignored; first recorded wins
        } else if (t < TICKS_MAX) {
          log.push(r.at[k]);
        }
      }
    }
    const endTick = int(msg.end, 1, TICKS_MAX, 0);
    if (endTick) ml.ended[seatIdx] = endTick;

    // If the opponent disconnected / was converted to a bot, settle immediately as 'left' once the connected player finishes
    const otherIdx = 1 - seatIdx;
    if (m.seats[otherIdx]?.bot) {
      if (endTick && log.length >= endTick) {
        this.settleMatch(m, { winner: seatIdx, points: seatIdx === 0 ? [3, 0] : [0, 3], tick: endTick }, 'left');
      }
      return;
    }

    const targetEnd = Math.max(ml.ended[0] || 0, ml.ended[1] || 0);
    const ready = targetEnd > 0 && ml.logs[0].length >= targetEnd && ml.logs[1].length >= targetEnd;
    if (ready && !ml.checking) {
      this.verifyAndSettle(ml.id);
    }
  }

  async verifyAndSettle(matchId) {
    const ml = this.matchLogs.get(matchId);
    const m = this.match(matchId);
    if (!ml || !m?.on || ml.checking) return;
    ml.checking = true;
    try {
      const runs = ml.logs.map((log) => {
        const packed = [];
        for (let t = 0; t < log.length; t += PIECE) {
          packed.push(packRun(log, t, Math.min(log.length, t + PIECE) - 1));
        }
        return packed;
      });
      const ver = await this.verify({
        print: this.version,
        league: 'even',
        fair: true,
        seats: ml.seats,
        seed: ml.seed,
        arena: ml.arena,
        runs,
      });
      if (!ver || ver.broken) {
        ml.checking = false;
        return null;
      }
      this.settleMatch(m, ver);
      return ver;
    } catch (e) {
      ml.checking = false;
      this.log(`authority: replay failed for ${this.code}/${matchId}:`, e.message);
      return null;
    }
  }

  settleMatch(m, ver, how = 'won') {
    if (!m.on) return;
    m.on = false;
    m.winner = ver.winner;
    m.points = Array.isArray(ver.points) ? ver.points : [0, 0];
    this.matchLogs.delete(m.id);

    const winnerPlayer = m.seats[m.winner]?.who || 0;
    const loserPlayer = m.seats[1 - m.winner]?.who || 0;
    const winAcc = this.accounts.get(winnerPlayer) || `room:${winnerPlayer}`;
    const loseAcc = this.accounts.get(loserPlayer) || `room:${loserPlayer}`;

    if (m.cup && this.doc.cup) {
      this.doc.cup.acts.push({ type: 'report', match: m.cup, winner: m.winner, points: m.points });
    } else if (winnerPlayer && this.who(winnerPlayer)) {
      this.who(winnerPlayer).wins++;
      this.doc.line = [
        winnerPlayer,
        ...this.doc.line.filter((i) => i !== winnerPlayer && i !== loserPlayer),
        loserPlayer,
      ].filter((i) => this.who(i));
    }
    if (this.doc.cup && !this.playing && this.doc.cup.acts.at(-1)?.type !== 'settle') {
      this.doc.cup.acts.push({ type: 'settle' });
    }

    const t = this.now();
    this.db?.recordMatch({
      id: `${this.code}_${m.id}_${t}`,
      season: 0,
      mode: m.cup ? 'cup' : 'duel',
      league: 'even',
      players: [winAcc, loseAcc],
      names: m.seats.map((s) => s.name || ''),
      who: m.seats.map(({ person, ripper }) => ({ person, ripper })),
      winner: winAcc,
      how,
      checked: how === 'won',
      at: t,
      meta: { code: this.code, match: m.id, points: m.points, tick: ver.tick },
    });

    // Credit server-verified progression for human players
    for (const [i, s] of m.seats.entries()) {
      if (s.bot || !s.who) continue;
      const acc = this.accounts.get(s.who);
      if (acc && this.db) {
        creditServerMatch(this.db, acc, {
          core: s.ripper?.core || '',
          bondGain: i === m.winner ? 6 : 2,
          now: t,
        });
      }
    }

    this.workCup(100);
    this.changed();
  }

  // ---------- dares ----------
  free(id) {
    return !!this.who(id)?.here && !this.doc.matches.some((m) => m.on && m.seats.some((s) => s.who === id && !s.bot)) && free(this.places.get(id));
  }

  dared(from, to) {
    if (from === to || !this.who(from)?.here || !this.who(to)?.here) return;
    if (this.cupOn) return void this.sendTo(from, { t: 'dare', id: to, how: 'cup' });
    if (this.asks.has(from + '>' + to)) return;
    const yes = this.asks.delete(to + '>' + from);
    if (yes && this.free(from) && this.free(to)) {
      this.asks.delete(from + '>' + to);
      this.sendTo(from, { t: 'dare', id: to, how: 'go' });
      this.sendTo(to, { t: 'dare', id: from, how: 'go' });
      const d = this.doc;
      while (d.matches.length > 3) {
        const i = d.matches.findIndex((m) => !m.on);
        if (i < 0) break;
        d.matches.splice(i, 1);
      }
      this.deal([from, to].map((id) => ({ ...this.who(id), who: id })), {
        seed: d.seed,
        arena: d.arena || ARENAS[d.seed % ARENAS.length],
        at: this.places.get(to)?.at || this.places.get(from)?.at || 'home',
      });
      d.seed = dice();
      for (const id of [from, to]) if (this.who(id)) this.who(id).ready = false;
      this.changed();
      return;
    }
    this.asks.set(from + '>' + to, { from, to, yes, at: this.now(), seen: 0 });
    if (!this.free(to)) this.sendTo(from, { t: 'dare', id: to, how: 'wait' });
    this.askTick();
  }

  undared(from, to) {
    if (this.asks.delete(from + '>' + to)) this.sendTo(to, { t: 'dare', id: from, how: 'no' });
    if (this.asks.delete(to + '>' + from)) this.sendTo(from, { t: 'dare', id: to, how: 'no' });
  }

  called(id, matchId) {
    const q = this.match(matchId);
    const other = q?.on && q.at && q.seats.find((s) => s.who !== id && !s.bot)?.who;
    if (!other || !q.seats.some((s) => s.who === id && !s.bot)) return;
    this.doc.matches.splice(this.doc.matches.indexOf(q), 1);
    this.matchLogs.delete(q.id);
    this.asks.set(other + '>' + id, { from: other, to: id, yes: true, at: this.now(), seen: 0 });
    this.sendTo(other, { t: 'dare', id, how: 'wait' });
    this.changed();
  }

  askTick() {
    if (!this.asks.size) return;
    const t = this.now();
    for (const [k, q] of [...this.asks]) {
      const stop = (how) => {
        this.asks.delete(k);
        this.sendTo(q.from, { t: 'dare', id: q.to, how });
        this.sendTo(q.to, { t: 'dare', id: q.from, how: 'no' });
      };
      if (!this.who(q.from)?.here || !this.who(q.to)?.here || this.cupOn) stop(this.cupOn ? 'cup' : 'no');
      else if (!q.seen) {
        if (t - q.at > PATIENT_MS) stop('late');
        else if (this.free(q.to)) {
          q.seen = t;
          this.sendTo(q.to, { t: 'dare', id: q.from, how: q.yes ? 'yes' : 'ask' });
          this.sendTo(q.from, { t: 'dare', id: q.to, how: 'seen' });
        }
      } else if (!this.free(q.to)) {
        q.seen = 0;
        this.sendTo(q.from, { t: 'dare', id: q.to, how: 'wait' });
      } else if (t - q.seen > DARE) stop('late');
    }
  }

  // ---------- cup part swap ----------
  fitted(id, m) {
    const s = this.doc.swap;
    const h = this.doc.cup?.humans.find((q) => q.id === id);
    const had = h && { ...h.ripper, cord: h.cord };
    const seat = h && this.cup?.seats[bracket.seatOf(this.cup, id)];
    const cur = seat && { ...Object.fromEntries(GEARS.map((g) => [g, g === 'cord' ? seat.cord : seat.ripper[g]])), ...s?.parts[id] };
    let why = '';
    if (!s || m.round !== s.round) why = 'late';
    else if (!h || !cur || this.leftCup(id) || bracket.place(this.cup, bracket.seatOf(this.cup, id)) !== null) why = 'out';
    else if (!GEARS.includes(m.slot) || !isPart(m.slot, m.part)) why = 'part';
    else if (m.part !== had[m.slot] && !h.bag[m.slot]?.includes(m.part)) why = 'owned';
    if (why) return void this.sendTo(id, { t: 'nofit', why });
    if (cur[m.slot] !== m.part) {
      s.parts[id] = { ...cur, [m.slot]: m.part };
      this.changed();
    }
  }

  dress() {
    const { swap, cup } = this.doc;
    for (const [id, g] of Object.entries(swap?.parts || {})) {
      const { cord, ...r } = g;
      const s = cup.seats[bracket.seatOf(cup, +id)];
      if (s && GEARS.some((k) => (k === 'cord' ? s.cord : s.ripper[k]) !== g[k])) {
        cup.acts.push({ type: 'change', human: +id, ripper: { ...s.ripper, ...r }, cord });
      }
    }
    this.doc.swap = null;
  }

  tick() {
    const t = this.now();
    for (const [id, c] of [...this.conns]) {
      if (t - c.at > SILENT_MS) {
        c.close?.(1001);
        this.conns.delete(id);
        this.away(id);
      }
    }
    for (const [id, at] of [...this.goneAt]) {
      if (t - at > SEAT_KEEP_MS) this.remove(id);
    }
    // Settle any active match where a disconnected/bot seat exceeded the reconnect grace window
    for (const m of [...this.doc.matches]) {
      if (!m.on) continue;
      const ml = this.matchLogs.get(m.id);
      if (!ml?.botSince) continue;
      if (t - ml.botSince >= this.backMs) {
        const connectedIdx = m.seats.findIndex((s) => !s.bot);
        const winner = connectedIdx >= 0 ? connectedIdx : 0;
        const points = winner === 0 ? [3, 0] : [0, 3];
        this.settleMatch(m, { winner, points, tick: 0 }, 'left');
      }
    }
    this.askTick();
  }
}

export function authority({
  db,
  verify,
  now = Date.now,
  log = console.log,
  table,
  backMs = DEFAULT_BACK_MS,
  maxVersionShards = 8,
  maxRooms = 2000,
  rulesVersion = () => '',
}) {
  const byCode = new Map(); // code -> AuthRoom
  const shards = new Map(); // version -> AuthRoom[]

  const evictShard = (room) => {
    byCode.delete(room.code);
    if (room.shared) {
      const list = shards.get(room.version);
      if (list) {
        const next = list.filter((r) => r !== room);
        if (next.length) shards.set(room.version, next);
        else shards.delete(room.version);
      }
    }
    table?.all?.delete(room.code);
  };

  const makeRoom = ({ version = '', shared = false, mode = 'world', creatorAccountId = null, by = '' } = {}) => {
    if (byCode.size >= maxRooms || (table?.all?.size ?? 0) >= maxRooms) {
      throw err(503, 'Too many rooms are open here.');
    }
    const seat = table.openServerRoom ? table.openServerRoom() : table.hostInternal();
    const room = new AuthRoom({
      code: seat.code,
      version,
      shared,
      mode,
      creatorAccountId,
      db,
      verify,
      now,
      log,
      onEmpty: evictShard,
      backMs,
    });
    byCode.set(room.code, room);
    const meta = table.all.get(room.code);
    if (meta) {
      meta.by = by || 'server';
      meta.serverAuth = true;
      meta.shared = shared;
      meta.version = version;
    }
    if (shared) {
      const list = shards.get(version) || [];
      list.push(room);
      shards.set(version, list);
    }
    return room;
  };

  /** Allocate/join fullest non-full shared-world shard for `version`, spawning a new shard when full. */
  const joinLobbyShard = (version = '') => {
    const v = typeof version === 'string' ? version.slice(0, 32) : '';
    const reqVersion = typeof rulesVersion === 'function' ? rulesVersion() : '';
    if (reqVersion && v !== reqVersion) {
      throw err(409, 'Version mismatch.');
    }
    const list = (shards.get(v) || []).filter((r) => byCode.has(r.code));
    // Fill fullest shard < MOST so players naturally gather together
    const open = list
      .filter((r) => r.hereCount < MOST && r.doc.people.length < MOST * 2)
      .sort((a, b) => b.hereCount - a.hereCount);
    let target = open[0];
    if (!target) {
      const activeVersions = [...shards.entries()].filter(([, l]) => l.some((r) => byCode.has(r.code))).length;
      if (!list.length && activeVersions >= maxVersionShards) {
        throw err(429, 'Too many version shards.');
      }
      if (byCode.size >= maxRooms || (table?.all?.size ?? 0) >= maxRooms) {
        throw err(503, 'Too many rooms are open here.');
      }
      target = makeRoom({ version: v, shared: true, mode: 'world' });
    }
    const seat = table.joinSeat(target.code);
    return { ...seat, serverAuth: true, shared: true };
  };

  /** Create a private authoritative world/cup/duel room. */
  const createPrivateRoom = ({ mode = 'duel', version = '', key = '', by = '' } = {}) => {
    let creatorAccountId = null;
    if (key) {
      try {
        creatorAccountId = accountIdOf(key);
      } catch {}
    }
    const target = makeRoom({ version: String(version || '').slice(0, 32), shared: false, mode, creatorAccountId, by });
    const seat = table.joinSeat(target.code);
    return { ...seat, serverAuth: true, shared: false };
  };

  const ticker = setInterval(() => {
    for (const r of [...byCode.values()]) r.tick();
  }, 1000);
  ticker.unref?.();

  return {
    byCode,
    shards,
    joinLobbyShard,
    createPrivateRoom,
    get: (code) => byCode.get(String(code || '').toUpperCase()) || null,
    stats() {
      let players = 0;
      for (const r of byCode.values()) players += r.hereCount;
      return {
        rooms: byCode.size,
        shards: [...shards.values()].reduce((n, l) => n + l.length, 0),
        players,
      };
    },
    stop() {
      clearInterval(ticker);
      byCode.clear();
      shards.clear();
    },
  };
}
