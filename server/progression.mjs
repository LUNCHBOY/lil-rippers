// Server-side progression ledger and Full Power ranked loadout anti-cheat.
// Single-player deterministic receipts are replayed via replay.mjs and marked spent in SQLite.
// Online server-verified matches credit progression directly.
import { createHash } from 'node:crypto';
import { REGIONS, TIERS, origin, tierAt } from '../game/js/rip/parts/strength.js';
import { among, strengthAt, strengthOf, checkSeat, part, STARTERS, GEAR } from '../game/js/rip/parts/catalogue.js';
import { LORD, STANDS } from '../game/js/rip/tour/cities.js';
import { stronger } from '../game/js/rip/tour/rules.js';
import { forFun } from '../game/js/rip/cup/rivals.js';
import { shoutOf, whole } from '../game/js/rip/stage/who.js';
import { RIPLORDS, BOND } from '../game/js/rip/words.js';
import { accountIdOf } from './auth.mjs';

const rosterCache = new Map();
async function loadRoster(place) {
  if (rosterCache.has(place)) return rosterCache.get(place);
  let roster = null;
  if (place === 'alley') {
    const m = await import('../game/js/rip/folk/neighbours.js');
    roster = {
      locals: m.NEIGHBOURS.filter((n) => n.id !== m.RIPLORD?.id),
      hero: null,
      riplord: m.RIPLORD || null,
    };
  } else if (STANDS.has(place)) {
    const m = await import(`../game/js/rip/cities/${place}/people.js`);
    roster = {
      locals: m.LOCALS || [],
      hero: m.HERO || null,
      riplord: m.RIPLORD || null,
    };
  }
  rosterCache.set(place, roster);
  return roster;
}

function lordly(id, seat) {
  const { core, crown } = RIPLORDS[id];
  const { ripper: name, paint } = part('core', core);
  return { ...seat, ripper: { ...seat.ripper, name, core, crown, paint: { ...seat.ripper.paint, ...paint } } };
}

const clampInt = (v, lo, hi) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  return Math.min(hi, Math.max(lo, Math.trunc(n)));
};

const REGION_INDEX = new Map(REGIONS.map((r, i) => [r.id, i]));
const STARTER_PARTS = new Set([
  ...STARTERS.map((id) => `core.${id}`),
  ...Object.entries(GEAR).map(([slot, id]) => `${slot}.${id}`),
  'cord.string',
  'cord.zip',
  'crown.trio', 'crown.petal', 'crown.ring',
  'weight.washer', 'weight.brick',
  'tip.marble', 'tip.cone', 'tip.flat',
]);

const countBits = (n) => {
  let c = 0;
  let v = n >>> 0;
  while (v) (c += v & 1), (v >>>= 1);
  return c;
};

/** Max unlocked rarity tier index for a given completed region bitmask, matching TIERS[i].regions [0,1,3,5,9,11]. */
export const maxTierForMask = (mask) => {
  const done = countBits(mask);
  let max = 0;
  for (let i = 0; i < TIERS.length; i++) {
    if (done >= TIERS[i].regions) max = i;
  }
  return max;
};

/** Canonical SHA-256 hash of a battle receipt to prevent replay-farming. */
export const receiptHashOf = (r) =>
  createHash('sha256')
    .update(JSON.stringify({
      kind: r.kind,
      foeId: r.foeId,
      place: r.place,
      seed: r.seed,
      arena: r.arena,
      seat: r.seat,
      runs: r.runs,
    }))
    .digest('hex');

const err = (status, message) => Object.assign(new Error(message), { status });

const BOSS_PARTS = new Set(Object.values(RIPLORDS).flatMap((r) => [`core.${r.core}`, `crown.${r.crown}`]));
const isAllowedPart = (prog, slot, id) => {
  const key = `${slot}.${id}`;
  if (BOSS_PARTS.has(key)) return false;
  if (STARTER_PARTS.has(key)) return true;
  if (prog.unlockedParts?.[key]) return true;
  const p = part(slot, id);
  if (!p) return false;
  if (p.boss) return false;
  const orig = origin(slot, id);
  // Allow parts whose origin tier is within maxTier
  if (tierAt(orig.step) <= prog.maxTier) return true;
  return false;
};

/**
 * Validate/clamp a seat's ripper for Full Power ranked (`league === 'full'`) against SQLite progression.
 * Returns { seat, clamped, reasons }. Logs `forged_loadout` into security_audit when clamping occurs.
 */
export function validateFullPowerSeat(db, accountId, rawSeat, { ip = null, now = Date.now(), audit = true } = {}) {
  const checked = checkSeat(rawSeat);
  if (!checked) return { seat: null, clamped: true, reasons: ['invalid_seat'] };

  const prog = db.getProgression(accountId);
  const reasons = [];
  const r = { ...checked.ripper, steps: { ...checked.ripper.steps } };
  let cord = checked.cord;

  // 1. Validate core ownership / non-boss
  const corePart = part('core', r.core);
  if (!corePart || corePart.boss || !isAllowedPart(prog, 'core', r.core)) {
    reasons.push(`core:${r.core}`);
    r.core = STARTERS[0];
  }

  // 2. Validate crown, weight, tip, cord
  for (const slot of ['crown', 'weight', 'tip']) {
    const p = part(slot, r[slot]);
    if (!p || p.boss || !isAllowedPart(prog, slot, r[slot])) {
      reasons.push(`${slot}:${r[slot]}`);
      r[slot] = GEAR[slot];
    }
    const orig = origin(slot, r[slot]);
    const partTier = tierAt(orig.step);
    const step = r.steps[slot] | 0;
    const maxStep = Math.max(0, prog.maxTier - Math.min(prog.maxTier, partTier));
    if (step > maxStep) {
      reasons.push(`step:${slot}:${step}>${maxStep}`);
      r.steps[slot] = maxStep;
    }
  }

  if (!isAllowedPart(prog, 'cord', cord)) {
    reasons.push(`cord:${cord}`);
    cord = 'string';
  }

  // 3. Validate bond ceiling against verified progression
  // Default baseline allows up to BOND[1] (Friendly = 10) or verified core bond + base allowance.
  const verifiedCoreBond = Math.max(0, prog.coreBonds?.[r.core] | 0);
  const ceiling = Math.max(BOND[1].at, verifiedCoreBond);
  if (r.bond > ceiling) {
    reasons.push(`bond:${r.bond}>${ceiling}`);
    r.bond = ceiling;
  }

  const clamped = reasons.length > 0;
  if (clamped && audit) {
    db.audit('forged_loadout', {
      accountId,
      ip,
      severity: 'warn',
      details: { reasons, original: rawSeat?.ripper, clampedTo: r },
      now,
    });
  }

  return {
    seat: { ...checked, cord, ripper: r },
    clamped,
    reasons,
  };
}

/** Credit progression directly from an authoritative server-verified battle, cup, or ranked match. */
export function creditServerMatch(db, accountId, { regionId = '', core = '', bondGain = 4, parts = [], now = Date.now() } = {}) {
  const prog = db.getProgression(accountId);
  let mask = prog.regionsMask | 0;
  if (regionId && REGION_INDEX.has(regionId)) {
    mask |= 1 << REGION_INDEX.get(regionId);
  }
  const maxTier = Math.max(prog.maxTier, maxTierForMask(mask));
  const coreBonds = { ...(prog.coreBonds || {}) };
  if (core && bondGain > 0) {
    const cap = BOND.at(-1).at + 10;
    coreBonds[core] = Math.min(cap, (coreBonds[core] | 0) + bondGain);
  }
  const unlockedParts = { ...(prog.unlockedParts || {}) };
  for (const key of parts) {
    if (typeof key === 'string' && /^[a-z]+\.[a-z0-9_]+$/.test(key)) unlockedParts[key] = 1;
  }
  return db.saveProgression(accountId, { regionsMask: mask, maxTier, coreBonds, unlockedParts }, now);
}

export function progressionService({
  db,
  verify,
  now = Date.now,
  print = () => '',
  botSkill = process.env.RIPLORD_BOT_SKILL !== undefined ? Number(process.env.RIPLORD_BOT_SKILL) : undefined,
  botStyle = process.env.RIPLORD_BOT_STYLE || undefined,
} = {}) {
  const processReceipt = async (accountId, r, { ip = null } = {}) => {
    if (!r || typeof r !== 'object') return { ok: false, error: 'Invalid receipt.' };
    if (r.kind !== 'riplord' && r.kind !== 'battle') return { ok: false, error: 'Unknown receipt kind.' };
    if (typeof r.foeId !== 'string' || !/^[\w-]{1,40}$/.test(r.foeId)) return { ok: false, error: 'Invalid foeId.' };
    if (typeof r.place !== 'string' || !/^[a-z]{1,20}$/.test(r.place)) return { ok: false, error: 'Invalid place.' };
    if (!Number.isInteger(r.seed) || r.seed < 1 || r.seed > 2 ** 31) return { ok: false, error: 'Invalid seed.' };
    if (!Array.isArray(r.runs) || r.runs.length !== 2) return { ok: false, error: 'Invalid runs.' };

    const hash = receiptHashOf(r);
    if (db.hasReceipt(hash)) {
      return { ok: false, duplicate: true, hash, error: 'Receipt already redeemed.' };
    }

    // Validate player loadout strictly against verified SQLite progression (reject & audit forged loadouts)
    const validated = validateFullPowerSeat(db, accountId, r.seat, { ip, now: now(), audit: true });
    if (!validated.seat || validated.clamped) {
      return { ok: false, hash, error: 'Loadout exceeds verified progression.', reasons: validated.reasons };
    }
    const seat = validated.seat;

    // Reconstruct canonical foe seat, strength, and bot parameters from region rosters
    const roster = await loadRoster(r.place);
    if (!roster) return { ok: false, hash, error: 'Unknown region.' };
    const rematch = clampInt(r.rematch, 0, 5);
    const hand = clampInt(r.hand, -24, 100);
    let rawFoe = null;
    let foeStrength = 0;
    let foePerson = 'p01';
    if (r.kind === 'riplord') {
      if (!roster.riplord || !RIPLORDS[r.place] || r.foeId !== roster.riplord.id) {
        return { ok: false, hash, error: 'Unknown riplord.' };
      }
      rawFoe = lordly(r.place, stronger(roster.riplord, rematch, LORD[r.place]));
      foeStrength = strengthAt(r.place).lord;
      foePerson = shoutOf(whole(roster.riplord));
    } else {
      const all = [...roster.locals, ...(roster.hero ? [roster.hero] : [])];
      const idx = all.findIndex((l) => l.id === r.foeId);
      if (idx < 0 || !all[idx]?.rival) {
        return { ok: false, hash, error: 'Unknown trainer.' };
      }
      const entry = all[idx];
      rawFoe = stronger(entry, rematch);
      foeStrength = among(r.place, idx, all.length);
      foePerson = shoutOf(whole(entry));
    }
    const foeSeat = {
      person: foePerson,
      name: rawFoe.name,
      cord: rawFoe.cord || 'string',
      ripper: rawFoe.ripper,
    };

    const f = forFun(
      { skill: rawFoe.skill },
      hand,
      strengthOf(rawFoe.ripper, { strength: foeStrength }) - strengthOf(seat.ripper, seat),
    );
    // Server-side deterministic Bot verification for Seat 1 (only override when env/option explicitly supplied)
    const verifyBot =
      botSkill !== undefined && Number.isFinite(botSkill)
        ? {
            seed: r.seed + 1,
            skill: botSkill,
            style: botStyle || rawFoe.style || 'rusher',
            gentle: 0,
            dozy: 0,
          }
        : {
            seed: r.seed + 1,
            skill: f.skill,
            gentle: rawFoe.gentle ?? (f.gentle || 0),
            dozy: rawFoe.dozy ?? (f.dozy || 0),
            style: rawFoe.style || 'rusher',
          };

    const ver = await verify({
      print: r.print || print(),
      league: 'full',
      seats: [seat, foeSeat],
      seatStrengths: [0, foeStrength],
      seed: r.seed,
      arena: r.arena,
      runs: r.runs,
      verifyBot,
    });
    if (!ver || ver.broken) {
      db.audit('invalid_receipt', {
        accountId,
        ip,
        severity: 'warn',
        details: { kind: r.kind, place: r.place, foeId: r.foeId, broken: ver?.broken || 'unchecked', ...(ver?.tick !== undefined && { tick: ver.tick }) },
        now: now(),
      });
      return { ok: false, hash, error: ver?.broken || 'Could not verify receipt.' };
    }
    if (ver.winner !== 0) {
      return { ok: false, hash, error: 'Receipt does not show a victory.' };
    }

    const t = now();
    let progression;
    db.tx(() => {
      db.recordReceipt(hash, accountId, r.kind, r.foeId, r.place, t);
      const isRegionWin = r.kind === 'riplord' && REGION_INDEX.has(r.place);
      const unlocked = [];
      if (isRegionWin) {
        // Unlock parts earned from defeating this region's Riplord
        const reg = REGIONS.find((q) => q.id === r.place);
        for (const [slot, id] of reg?.parts?.riplord || []) unlocked.push(`${slot}.${id}`);
      }
      progression = creditServerMatch(db, accountId, {
        regionId: isRegionWin ? r.place : '',
        core: seat.ripper.core,
        bondGain: r.kind === 'riplord' ? 12 : 4,
        parts: unlocked,
        now: t,
      });
    });

    return { ok: true, hash, progression };
  };

  return {
    validateFullPowerSeat: (accountId, seat, opts) => validateFullPowerSeat(db, accountId, seat, opts),
    creditServerMatch: (accountId, opts) => creditServerMatch(db, accountId, opts),
    does: {
      async progress(b, who) {
        const accountId = accountIdOf(b.key);
        const ip = who?.name || null;
        if (db.getAccount(accountId)?.banned_until > now()) {
          throw err(403, 'This account is suspended.');
        }
        db.ensureAccount(accountId, { now: now() });
        const list = Array.isArray(b.receipts) ? b.receipts.slice(0, 10) : b.receipt ? [b.receipt] : [];
        if (!list.length) return { ok: true, results: [], progression: db.getProgression(accountId) };
        const results = [];
        for (const r of list) {
          results.push(await processReceipt(accountId, r, { ip }));
        }
        return {
          ok: results.every((x) => x.ok || x.duplicate),
          results,
          progression: db.getProgression(accountId),
        };
      },
    },
  };
}
