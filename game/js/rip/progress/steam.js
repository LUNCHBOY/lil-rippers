// Steamworks achievement and Rich Presence bridge. No-ops cleanly in plain web browsers.
import { ACHIEVEMENTS } from './achievements.js';

export const toSteamAchievementId = (id) => `ACH_${String(id).toUpperCase().replace(/[^A-Z0-9_]/g, '_')}`;

/** Single source of truth mapping every in-game achievement id to its Steam Partner API name. */
export const STEAM_ACHIEVEMENTS = Object.freeze(
  Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, toSteamAchievementId(a.id)])),
);

/** Ordered metadata list matching Steamworks Partner configuration and CSV docs. */
export const STEAM_ACHIEVEMENT_LIST = Object.freeze(
  ACHIEVEMENTS.map((a) =>
    Object.freeze({
      id: a.id,
      steamId: STEAM_ACHIEVEMENTS[a.id],
      name: a.name,
      line: a.line,
      reward: a.reward,
    }),
  ),
);

/** Allow-listed integer Steam Stats keys synced from the local save. */
export const STEAM_STAT_KEYS = Object.freeze([
  'STAT_BATTLES',
  'STAT_WINS',
  'STAT_ONLINE_WINS',
  'STAT_RING_OUTS',
  'STAT_PERFECT_GUARDS',
  'STAT_BEST_STREAK',
  'STAT_STAMPS',
]);

const STATS_THROTTLE_MS = 1500;
const statsState = new WeakMap();
let activeRoom = null; // { code, count } | null

const getDesktop = () => (typeof window !== 'undefined' && window.desktop ? window.desktop : null);

function getStatsState(desktop) {
  let s = statsState.get(desktop);
  if (!s) {
    s = { lastSent: new Map(), lastAt: 0, timer: null, pending: null };
    statsState.set(desktop, s);
  }
  return s;
}

/** Extract the 7 integer Steam Stats from save data. */
export function extractSteamStats(data) {
  const st = data?.stats || {};
  const cities = data?.tour?.cities || {};
  let stamps = 0;
  for (const c of Object.values(cities)) {
    if (c && typeof c === 'object' && c.done > 0) stamps++;
  }
  const intVal = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.floor(Number(v)) : 0);
  return {
    STAT_BATTLES: intVal(st.battles),
    STAT_WINS: intVal(st.wins),
    STAT_ONLINE_WINS: intVal(st.onlineWins),
    STAT_RING_OUTS: intVal(st.ringOuts),
    STAT_PERFECT_GUARDS: intVal(st.perfectGuards),
    STAT_BEST_STREAK: intVal(st.bestStreak),
    STAT_STAMPS: stamps,
  };
}

/** Push changed Steam Stats via desktop bridge (deduped & throttled to avoid spamming stats.store()). */
export function syncSteamStats(data, { force = false } = {}) {
  const desktop = getDesktop();
  if (!desktop?.syncStats || !data || typeof data !== 'object') return false;
  const s = getStatsState(desktop);
  const current = extractSteamStats(data);
  const diff = {};
  let changed = false;
  for (const k of STEAM_STAT_KEYS) {
    if (s.lastSent.get(k) !== current[k]) {
      diff[k] = current[k];
      changed = true;
    }
  }
  if (!changed) return false;

  const flush = (payload) => {
    s.timer = null;
    s.pending = null;
    s.lastAt = Date.now();
    for (const [k, v] of Object.entries(payload)) s.lastSent.set(k, v);
    try {
      desktop.syncStats(payload);
    } catch {}
  };

  const elapsed = Date.now() - s.lastAt;
  if (force || s.lastAt === 0 || elapsed >= STATS_THROTTLE_MS) {
    if (s.timer) {
      clearTimeout(s.timer);
      s.timer = null;
    }
    flush(diff);
    return true;
  }

  s.pending = { ...(s.pending || {}), ...diff };
  if (!s.timer) {
    const wait = Math.max(50, STATS_THROTTLE_MS - elapsed);
    s.timer = setTimeout(() => {
      if (s.pending) flush(s.pending);
    }, wait);
    s.timer.unref?.();
  }
  return false;
}

/** Push any newly unlocked achievements (and retroactively sync existing ones & stats on boot). */
export function initSteam(app) {
  const desktop = getDesktop();
  if (!desktop) return () => {};
  const seen = new Set();
  const sync = (achievements) => {
    if (!achievements || typeof achievements !== 'object') return;
    for (const id of Object.keys(achievements)) {
      if (!achievements[id] || seen.has(id)) continue;
      const steamId = STEAM_ACHIEVEMENTS[id];
      if (!steamId) continue;
      seen.add(id);
      try {
        desktop.unlockAchievement?.(steamId);
      } catch {}
    }
  };
  const save = app?.save;
  let off = () => {};
  if (save) {
    try {
      desktop.syncAchievements?.(save.data?.achievements || {});
    } catch {}
    for (const id of Object.keys(save.data?.achievements || {})) {
      if (save.data.achievements[id] && STEAM_ACHIEVEMENTS[id]) seen.add(id);
    }
    syncSteamStats(save.data, { force: true });
    if (typeof save.on === 'function') {
      off = save.on((data) => {
        sync(data?.achievements);
        syncSteamStats(data);
      });
    }
  }
  updatePresence(app);
  return () => {
    try {
      off?.();
    } catch {}
    const s = statsState.get(desktop);
    if (s?.timer) {
      clearTimeout(s.timer);
      s.timer = null;
    }
  };
}

/** Update Steam Rich Presence from the current screen, place, or battle state (preserving activeRoom). */
export function updatePresence(app) {
  const desktop = getDesktop();
  if (!desktop?.setRichPresence || !app) return;
  const screenName = String(app.name || '').toLowerCase();
  const placeName = app.place?.name || '';
  let status = 'At Home';
  if (screenName.includes('ranked') || app.ranked) {
    status = 'Ranked Match';
  } else if (screenName.includes('battle') || screenName.includes('stage') || app.battle) {
    const foe = app.foeName || app.screen?.foeName || app.battle?.foeName || '';
    status = foe ? `Battling ${foe}` : placeName ? `Exploring ${placeName}` : 'Battling';
  } else if (placeName && placeName.toLowerCase() !== 'home' && placeName.toLowerCase() !== 'at home') {
    status = `Exploring ${placeName}`;
  }
  try {
    if (activeRoom?.code) {
      desktop.setRichPresence(status, activeRoom.code, activeRoom.count);
    } else {
      desktop.setRichPresence(status);
    }
  } catch {}
}

/** Update Steam Rich Presence when hosting or inside an online room. */
export function setOnlinePresence(code, count = 1) {
  const desktop = getDesktop();
  if (!desktop?.setRichPresence) return;
  const cleanCode = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
  if (!cleanCode) {
    clearOnlinePresence();
    return;
  }
  const n = Math.max(1, Math.min(20, Math.floor(Number(count) || 1)));
  activeRoom = { code: cleanCode, count: n };
  try {
    desktop.setRichPresence(`In Room ${cleanCode} (${n}/20)`, cleanCode, n);
  } catch {}
}

/** Clear active room metadata, connect string, and steam_player_group from Rich Presence. */
export function clearOnlinePresence(app) {
  activeRoom = null;
  const desktop = getDesktop();
  if (!desktop?.setRichPresence) return;
  if (app) {
    updatePresence(app);
    return;
  }
  try {
    desktop.setRichPresence('At Home', '', 0, '');
  } catch {}
}

/** Read current tracked online room (used by tests and diagnostics). */
export const getActiveRoom = () => (activeRoom ? { ...activeRoom } : null);
