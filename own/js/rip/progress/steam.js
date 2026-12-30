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

const getDesktop = () => (typeof window !== 'undefined' && window.desktop ? window.desktop : null);

/** Push any newly unlocked achievements (and retroactively sync existing ones on boot). */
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
    if (typeof save.on === 'function') {
      off = save.on((data) => {
        sync(data?.achievements);
      });
    }
  }
  updatePresence(app);
  return () => {
    try {
      off?.();
    } catch {}
  };
}

/** Update Steam Rich Presence from the current screen, place, or battle state. */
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
    desktop.setRichPresence(status);
  } catch {}
}

/** Update Steam Rich Presence when hosting or inside an online room. */
export function setOnlinePresence(code, count = 1) {
  const desktop = getDesktop();
  if (!desktop?.setRichPresence) return;
  const cleanCode = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
  const n = Math.max(1, Math.min(20, Math.floor(Number(count) || 1)));
  try {
    if (cleanCode) desktop.setRichPresence(`In Room ${cleanCode} (${n}/20)`, cleanCode, n);
    else desktop.setRichPresence('At Home');
  } catch {}
}
