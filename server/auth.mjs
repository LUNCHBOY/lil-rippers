// Account identity and optional Steam Web API auth ticket verification.
// Provides POST /net/auth handler and account resolution helpers shared with ladder & progression.
import { createHash } from 'node:crypto';

export const accountIdOf = (key) => {
  if (typeof key !== 'string' || !/^[\w-]{20,64}$/.test(key)) {
    const e = new Error('Who are you?');
    e.status = 400;
    throw e;
  }
  return createHash('sha256').update('lil-rippers ' + key).digest('base64url').slice(0, 12);
};

const err = (status, message) => Object.assign(new Error(message), { status });

/** Verify a Steam session ticket with Valve's ISteamUserAuth/AuthenticateUserTicket/v1 endpoint. */
export async function verifySteamTicket({ ticket, appId, apiKey, fetchImpl = globalThis.fetch }) {
  if (!apiKey) return { checked: false, ok: false, steamId: null };
  if (typeof ticket !== 'string' || !/^[0-9a-fA-F]{16,4096}$/.test(ticket)) {
    return { checked: true, ok: false, error: 'Invalid Steam ticket format.' };
  }
  const aid = Number.isInteger(appId) && appId > 0 ? appId : Number(process.env.STEAM_APP_ID) || 0;
  if (!aid) return { checked: true, ok: false, error: 'STEAM_APP_ID is not configured.' };
  const url = `https://api.steampowered.com/ISteamUserAuth/AuthenticateUserTicket/v1/?key=${encodeURIComponent(apiKey)}&appid=${aid}&ticket=${encodeURIComponent(ticket)}`;
  try {
    const res = await fetchImpl(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return { checked: true, ok: false, error: `Steam auth HTTP ${res.status}` };
    const json = await res.json();
    const params = json?.response?.params;
    if (params?.result === 'OK' && typeof params.steamid === 'string' && /^\d{10,24}$/.test(params.steamid)) {
      if (params.vacbanned || params.publisherbanned) {
        return { checked: true, ok: false, banned: true, steamId: params.steamid, error: 'Steam account is banned.' };
      }
      return { checked: true, ok: true, steamId: params.steamid };
    }
    return { checked: true, ok: false, error: json?.response?.error?.errordesc || 'Ticket rejected by Steam.' };
  } catch (e) {
    return { checked: true, ok: false, error: e.message };
  }
}

export function authService({ db, fetchImpl = globalThis.fetch, now = Date.now, apiKey = () => process.env.STEAM_WEB_API_KEY || '' } = {}) {
  const handleAuth = async (b, who) => {
    const keyHash = accountIdOf(b.key);
    const t = now();
    const ip = who?.name || null;

    let account = db.getAccount(keyHash);
    let steamId = account?.steam_id || null;
    let steamVerified = false;

    const webKey = apiKey();
    if (webKey && b.steamTicket) {
      const check = await verifySteamTicket({
        ticket: b.steamTicket,
        appId: b.appId,
        apiKey: webKey,
        fetchImpl,
      });
      if (!check.ok) {
        db.audit('steam_auth_failed', { accountId: keyHash, ip, severity: check.banned ? 'high' : 'warn', details: { error: check.error, banned: !!check.banned }, now: t });
        throw err(check.banned ? 403 : 401, check.error || 'Steam authentication failed.');
      }
      steamId = check.steamId;
      steamVerified = true;

      // Merge/bind Steam ID to canonical account if it already existed on another browser/machine
      const existing = db.getAccountBySteam(steamId);
      if (existing && existing.id !== keyHash) {
        account = existing;
      } else if (!account) {
        account = db.ensureAccount(keyHash, { keyHash, steamId, now: t });
      } else if (account.steam_id !== steamId) {
        db.bindSteam(account.id, steamId, t);
        account = db.getAccount(account.id);
      }
    } else if (!account) {
      account = db.ensureAccount(keyHash, { keyHash, now: t });
    }

    if (account.banned_until > t) {
      db.audit('banned_login_attempt', { accountId: account.id, ip, severity: 'high', details: { bannedUntil: account.banned_until }, now: t });
      throw err(403, account.ban_reason || 'This account is suspended.');
    }

    db.ensureAccount(account.id, { keyHash: account.key_hash, displayName: account.display_name, personId: account.person_id, steamId: account.steam_id, now: t });
    const progression = db.getProgression(account.id);

    return {
      ok: true,
      id: account.id,
      steamId: account.steam_id || null,
      steamVerified,
      bannedUntil: account.banned_until || 0,
      progression,
    };
  };

  return {
    accountIdOf,
    does: {
      auth: handleAuth,
    },
    isBanned(id) {
      const a = db.getAccount(id);
      return !!a && a.banned_until > now();
    },
  };
}
