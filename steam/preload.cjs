'use strict';

const { contextBridge, ipcRenderer } = require('electron');

const init = ipcRenderer.sendSync('rip:init') || {
  isSteam: false,
  isSteamDeck: false,
  appId: 480,
  serverUrl: '',
  saveKey: 'lil-rippers',
  saves: {},
  display: { mode: 'windowed', width: 1280, height: 720 },
  pendingRoom: '',
  version: '',
  rulesHash: '',
  steamId: '',
  steamName: '',
};

const saveKey = init.saveKey || 'lil-rippers';
const cache = new Map(Object.entries(init.saves || {}));
let displayState = {
  mode: init.display?.mode || 'windowed',
  width: Number(init.display?.width) || 1280,
  height: Number(init.display?.height) || 720,
};

// Mirror primary save into window.localStorage BEFORE page ES modules execute
// so modules like paint/ease.js read settings.picture on frame 0.
function mirrorLocalStorage(key, value) {
  try {
    if (key !== saveKey) return;
    if (value === null || value === undefined) window.localStorage.removeItem(saveKey);
    else window.localStorage.setItem(saveKey, value);
  } catch {
    // Ignore storage quota or restricted-origin errors.
  }
}

if (cache.has(saveKey)) {
  mirrorLocalStorage(saveKey, cache.get(saveKey));
}

const roomListeners = new Set();
const personaListeners = new Set();
const overlayPauseListeners = new Set();
let pendingRoom = typeof init.pendingRoom === 'string' ? init.pendingRoom : '';
let steamIdentity = {
  steamId: String(init.steamId || ''),
  steamName: String(init.steamName || ''),
};

ipcRenderer.on('rip:join-room', (_evt, code) => {
  const clean = String(code || '').trim().toUpperCase();
  if (!/^[A-Z0-9]{4,5}$/.test(clean)) return;
  if (!roomListeners.size) {
    pendingRoom = clean;
    return;
  }
  for (const cb of [...roomListeners]) {
    try {
      cb(clean);
    } catch {}
  }
});

ipcRenderer.on('rip:steam-persona', (_evt, payload) => {
  if (!payload || typeof payload !== 'object') return;
  steamIdentity = {
    steamId: typeof payload.steamId === 'string' ? payload.steamId : steamIdentity.steamId,
    steamName: typeof payload.steamName === 'string' ? payload.steamName : steamIdentity.steamName,
  };
  const snapshot = { ...steamIdentity };
  for (const cb of [...personaListeners]) {
    try {
      cb(snapshot);
    } catch {}
  }
});

ipcRenderer.on('rip:overlay-pause', () => {
  for (const cb of [...overlayPauseListeners]) {
    try {
      cb();
    } catch {}
  }
});

ipcRenderer.on('rip:display-changed', (_evt, state) => {
  if (state && typeof state === 'object') {
    displayState = {
      mode: state.mode || displayState.mode,
      width: Number(state.width) || displayState.width,
      height: Number(state.height) || displayState.height,
    };
  }
});

ipcRenderer.on('rip:save-updated', (_evt, payload) => {
  if (!payload || typeof payload.key !== 'string') return;
  if (typeof payload.value === 'string') {
    cache.set(payload.key, payload.value);
    mirrorLocalStorage(payload.key, payload.value);
  }
});

ipcRenderer.on('rip:before-quit', async () => {
  try {
    if (typeof window.rip?.save?.flush === 'function') {
      window.rip.save.flush();
    }
    await ipcRenderer.invoke('rip:save-flush');
  } catch {
    // Main process enforces a hard timeout.
  } finally {
    ipcRenderer.send('rip:quit-ready');
  }
});

window.addEventListener('error', (event) => {
  try {
    ipcRenderer.send('rip:log-error', {
      where: 'window.error',
      err: String(event?.error?.stack || event?.message || event),
    });
  } catch {}
});

window.addEventListener('unhandledrejection', (event) => {
  try {
    ipcRenderer.send('rip:log-error', {
      where: 'unhandledrejection',
      err: String(event?.reason?.stack || event?.reason || event),
    });
  } catch {}
});

const saveStore = {
  getItem(k) {
    const key = String(k);
    return cache.has(key) ? cache.get(key) : null;
  },
  setItem(k, v) {
    const key = String(k);
    const val = String(v);
    cache.set(key, val);
    mirrorLocalStorage(key, val);
    ipcRenderer.send('rip:save-set', { key, value: val });
  },
  removeItem(k) {
    const key = String(k);
    cache.delete(key);
    mirrorLocalStorage(key, null);
    ipcRenderer.send('rip:save-remove', { key });
  },
};

const desktopApi = {
  isDesktop: true,
  isSteam: !!init.isSteam,
  isSteamDeck: !!init.isSteamDeck,
  appId: Number(init.appId) || 480,
  serverUrl: String(init.serverUrl || ''),
  version: String(init.version || ''),
  rulesHash: String(init.rulesHash || ''),
  steamId: steamIdentity.steamId,
  steamName: steamIdentity.steamName,
  getSteamIdentity: () => ({ ...steamIdentity }),
  saveStore,
  flushSave: () => ipcRenderer.invoke('rip:save-flush'),
  getDisplay: () => ({ ...displayState }),
  setWindowMode: async (mode) => {
    const res = await ipcRenderer.invoke('rip:window-mode', String(mode || 'windowed'));
    if (res && typeof res === 'object') {
      displayState = {
        mode: res.mode || displayState.mode,
        width: Number(res.width) || displayState.width,
        height: Number(res.height) || displayState.height,
      };
      return displayState.mode;
    }
    return displayState.mode;
  },
  toggleFullscreen: async () => {
    const res = await ipcRenderer.invoke('rip:toggle-fullscreen');
    if (res && typeof res === 'object') {
      displayState = {
        mode: res.mode || displayState.mode,
        width: Number(res.width) || displayState.width,
        height: Number(res.height) || displayState.height,
      };
      return displayState.mode;
    }
    return displayState.mode;
  },
  unlockAchievement: (id) => {
    if (typeof id === 'string' && id) ipcRenderer.send('rip:steam-achievement', id);
  },
  syncAchievements: (data) => {
    if (data && typeof data === 'object') ipcRenderer.send('rip:steam-sync-achievements', data);
  },
  setRichPresence: (status, groupCode, groupSize, connect) => {
    ipcRenderer.send('rip:steam-presence', {
      status: String(status || ''),
      groupCode: groupCode ? String(groupCode) : '',
      groupSize: Number.isFinite(Number(groupSize)) ? Number(groupSize) : 0,
      connect: connect ? String(connect) : '',
    });
  },
  syncLobby: (opts) => ipcRenderer.invoke('rip:steam-lobby-sync', opts && typeof opts === 'object' ? opts : {}),
  leaveLobby: () => ipcRenderer.invoke('rip:steam-lobby-leave'),
  inviteFriends: () => ipcRenderer.invoke('rip:steam-invite'),
  openOverlay: (dialog) => ipcRenderer.invoke('rip:steam-overlay', String(dialog || '')),
  openProfile: (steamId) => ipcRenderer.invoke('rip:steam-profile', String(steamId || '')),
  syncStats: (stats) => ipcRenderer.invoke('rip:steam-stats', stats && typeof stats === 'object' ? stats : {}),
  openLogs: () => ipcRenderer.invoke('rip:open-logs'),
  getAuthTicket: () => ipcRenderer.invoke('rip:steam-auth-ticket'),
  onSteamPersona: (cb) => {
    if (typeof cb !== 'function') return () => {};
    personaListeners.add(cb);
    return () => personaListeners.delete(cb);
  },
  onOverlayPause: (cb) => {
    if (typeof cb !== 'function') return () => {};
    overlayPauseListeners.add(cb);
    return () => overlayPauseListeners.delete(cb);
  },
  onJoinRoom: (cb) => {
    if (typeof cb !== 'function') return () => {};
    roomListeners.add(cb);
    if (pendingRoom) {
      const code = pendingRoom;
      pendingRoom = '';
      queueMicrotask(() => {
        try {
          cb(code);
        } catch {}
      });
    }
    return () => roomListeners.delete(cb);
  },
  showGamepadTextInput: (existing = '', maxLen = 64, desc = '') =>
    ipcRenderer.invoke('rip:gamepad-text', {
      existing: String(existing || ''),
      maxLen: Number(maxLen) || 64,
      desc: String(desc || ''),
    }),
  logError: (where, err) => {
    ipcRenderer.send('rip:log-error', { where: String(where || 'app'), err: String(err || '') });
  },
  quit: async () => {
    try {
      await ipcRenderer.invoke('rip:save-flush');
    } catch {}
    await ipcRenderer.invoke('rip:quit');
  },
};

contextBridge.exposeInMainWorld('desktop', desktopApi);
