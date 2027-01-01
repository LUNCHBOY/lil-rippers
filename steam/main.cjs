'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { Readable } = require('node:stream');
const { app, BrowserWindow, dialog, ipcMain, Menu, protocol, screen, session, shell, systemPreferences } = require('electron');
const { createSaveHost, DEFAULT_SAVE_KEY } = require('./save-host.cjs');

// Chromium flags must be applied before app.whenReady().
if (app?.commandLine?.appendSwitch) {
  app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
  app.commandLine.appendSwitch('disable-renderer-backgrounding');
  app.commandLine.appendSwitch('disable-background-timer-throttling');
}

// Register privileged scheme before app.whenReady().
if (protocol?.registerSchemesAsPrivileged) {
  protocol.registerSchemesAsPrivileged([
    {
      scheme: 'app',
      privileges: {
        standard: true,
        secure: true,
        supportFetchAPI: true,
        corsEnabled: true,
        stream: true,
      },
    },
  ]);
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.ttf': 'font/ttf',
  '.svg': 'image/svg+xml',
  '.bin': 'application/octet-stream',
  '.wasm': 'application/wasm',
  '.txt': 'text/plain; charset=utf-8',
};

const VALID_MODES = new Set(['fullscreen', 'borderless', 'windowed']);
const MAX_LOG_BYTES = 1024 * 1024;
const CLOSE_FLUSH_TIMEOUT_MS = 1500;
const SMOKE_TEST = process.env.STEAM_SMOKE_TEST === '1';
const STEAM_ID64_RE = /^\d{17,20}$/;
const STAT_KEYS = new Set([
  'STAT_BATTLES',
  'STAT_WINS',
  'STAT_ONLINE_WINS',
  'STAT_RING_OUTS',
  'STAT_PERFECT_GUARDS',
  'STAT_BEST_STREAK',
  'STAT_STAMPS',
]);
const OVERLAY_DIALOGS = Object.freeze({
  friends: 0,
  community: 1,
  players: 2,
  settings: 3,
  group: 4,
  stats: 5,
  achievements: 6,
});
const STEAM_CALLBACK = Object.freeze({
  PersonaStateChange: 0,
  GameLobbyJoinRequested: 8,
});
const LOBBY_TYPE_FRIENDS_ONLY = 1;
const CRASH_MAX_RELOADS = 2;
const CRASH_WINDOW_MS = 60000;

function readAppVersion() {
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8'));
    if (typeof pkg.version === 'string' && pkg.version) return pkg.version;
  } catch {}
  try {
    if (typeof app?.getVersion === 'function') return app.getVersion();
  } catch {}
  return '';
}

function loadConfig() {
  const defaults = { appId: 480, serverUrl: '', title: 'Lil Rippers' };
  const candidates = [
    path.join(__dirname, 'steam.config.json'),
    path.join(__dirname, 'app-stage', 'steam.config.json'),
  ];
  for (const p of candidates) {
    try {
      if (fs.existsSync(p)) {
        const parsed = JSON.parse(fs.readFileSync(p, 'utf8'));
        return {
          appId: Number.isInteger(parsed.appId) && parsed.appId > 0 ? parsed.appId : defaults.appId,
          serverUrl: process.env.RIP_SERVER_URL || String(parsed.serverUrl || '').trim(),
          title: String(parsed.title || defaults.title),
        };
      }
    } catch {
      // Fall through to defaults.
    }
  }
  return { ...defaults, serverUrl: process.env.RIP_SERVER_URL || '' };
}

function resolveGameRoot() {
  const staged = path.join(__dirname, 'app-stage', 'game');
  if (fs.existsSync(path.join(staged, 'index.html'))) return staged;
  const sibling = path.join(__dirname, 'game');
  if (fs.existsSync(path.join(sibling, 'index.html'))) return sibling;
  return path.resolve(__dirname, '..', 'game');
}

function parseRoomCode(argv) {
  const args = Array.isArray(argv) ? argv : [];
  for (let i = 0; i < args.length; i++) {
    const a = String(args[i] || '');
    if (a === '+room' && i + 1 < args.length) {
      const code = String(args[i + 1] || '').trim().toUpperCase();
      if (/^[A-Z0-9]{4,5}$/.test(code)) return code;
    }
    const eq = /^--room=([A-Za-z0-9]{4,5})$/i.exec(a);
    if (eq) return eq[1].toUpperCase();
    const plus = /^\+room=([A-Za-z0-9]{4,5})$/i.exec(a);
    if (plus) return plus[1].toUpperCase();
  }
  return '';
}

function parseConnectLobby(argv) {
  const args = Array.isArray(argv) ? argv : [];
  for (let i = 0; i < args.length; i++) {
    const a = String(args[i] || '');
    if (a === '+connect_lobby' && i + 1 < args.length) {
      const id = String(args[i + 1] || '').trim();
      if (/^\d{1,25}$/.test(id)) return id;
    }
    const plus = /^\+connect_lobby=(\d{1,25})$/.exec(a);
    if (plus) return plus[1];
    const eq = /^--connect_lobby=(\d{1,25})$/.exec(a);
    if (eq) return eq[1];
  }
  return '';
}

function isValidSteamId64(id) {
  return typeof id === 'string' && STEAM_ID64_RE.test(id.trim());
}

function isAllowedOrigin(url) {
  try {
    const parsed = new URL(String(url || ''));
    return parsed.protocol === 'app:' && parsed.hostname === 'game';
  } catch {
    return false;
  }
}

function isDevToolsAllowed(appRef = app, env = process.env) {
  return !appRef?.isPackaged || env?.ALLOW_DEVTOOLS === '1';
}

function sanitizeOverlayDialog(name) {
  const key = String(name || '').trim().toLowerCase();
  return Object.hasOwn(OVERLAY_DIALOGS, key) ? OVERLAY_DIALOGS[key] : null;
}

function sanitizeStats(input) {
  const out = [];
  if (!input || typeof input !== 'object') return out;
  for (const [k, v] of Object.entries(input)) {
    if (!STAT_KEYS.has(k)) continue;
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0) continue;
    out.push([k, Math.min(2147483647, Math.floor(n))]);
  }
  return out;
}

function createCrashTracker({ max = CRASH_MAX_RELOADS, windowMs = CRASH_WINDOW_MS } = {}) {
  const timestamps = [];
  return {
    record(now = Date.now()) {
      while (timestamps.length && now - timestamps[0] > windowMs) {
        timestamps.shift();
      }
      if (timestamps.length >= max) return { shouldReload: false, count: timestamps.length };
      timestamps.push(now);
      return { shouldReload: true, count: timestamps.length };
    },
    reset() {
      timestamps.length = 0;
    },
  };
}

function getSteamIdentity(client) {
  let steamId = '';
  let steamName = '';
  let accountId = 'default';
  try {
    const id = client?.localplayer?.getSteamId?.();
    if (id?.steamId64 !== undefined) {
      steamId = String(id.steamId64);
      accountId = steamId;
    } else if (id?.accountId !== undefined) {
      accountId = String(id.accountId);
    }
  } catch {}
  try {
    const name = client?.localplayer?.getName?.();
    if (typeof name === 'string') steamName = name;
  } catch {}
  return { steamId, steamName, accountId };
}

function registerSteamCallbacks(client, { onPersona, onLobbyJoinRequest, logError: log = () => {} } = {}) {
  const handles = [];
  if (!client?.callback?.register) return handles;
  const sc = client.callback.SteamCallback || STEAM_CALLBACK;
  const personaEvent = sc.PersonaStateChange ?? STEAM_CALLBACK.PersonaStateChange;
  const lobbyJoinEvent = sc.GameLobbyJoinRequested ?? STEAM_CALLBACK.GameLobbyJoinRequested;

  try {
    const h = client.callback.register(personaEvent, (value) => {
      try {
        const identity = getSteamIdentity(client);
        if (value?.steam_id !== undefined && identity.steamId && String(value.steam_id) !== identity.steamId) {
          return;
        }
        onPersona?.({ steamId: identity.steamId, steamName: identity.steamName });
      } catch (err) {
        log('steam-persona', err?.message || err);
      }
    });
    if (h) handles.push(h);
  } catch (err) {
    log('steam-callback', `PersonaStateChange: ${err?.message || err}`);
  }

  try {
    const h = client.callback.register(lobbyJoinEvent, async (value) => {
      try {
        const rawLobbyId = value?.lobby_steam_id;
        if (rawLobbyId === undefined || rawLobbyId === null) return;
        await onLobbyJoinRequest?.(String(rawLobbyId));
      } catch (err) {
        log('steam-lobby-join', err?.message || err);
      }
    });
    if (h) handles.push(h);
  } catch (err) {
    log('steam-callback', `GameLobbyJoinRequested: ${err?.message || err}`);
  }

  return handles;
}

function attachWindowLockdown(
  win,
  { allowDevTools = false, logError: log = () => {}, saveHost: host = null, dialog: dlg = dialog, onOverlayPause = () => {}, now = Date.now } = {},
) {
  const wc = win.webContents;
  if (typeof wc.setWindowOpenHandler === 'function') {
    wc.setWindowOpenHandler(() => ({ action: 'deny' }));
  }
  wc.on('will-navigate', (event, url) => {
    if (!isAllowedOrigin(url)) {
      event.preventDefault();
      log('nav-blocked', String(url || '').slice(0, 200));
    }
  });
  wc.on('before-input-event', (event, input) => {
    if (!input || input.type !== 'keyDown') return;
    const key = String(input.key || '');
    const lower = key.toLowerCase();
    if (!allowDevTools) {
      const isF12 = key === 'F12' || input.code === 'F12';
      const isCtrlShiftI = !!input.control && !!input.shift && lower === 'i';
      const isCmdOptI = !!input.meta && !!input.alt && lower === 'i';
      if (isF12 || isCtrlShiftI || isCmdOptI) {
        event.preventDefault();
        return;
      }
    }
    if (input.shift && lower === 'tab') {
      // Do NOT preventDefault so the Steam Overlay still receives Shift+Tab.
      try {
        onOverlayPause();
      } catch {}
    }
  });

  const tracker = createCrashTracker();
  wc.on('render-process-gone', (_evt, details) => {
    log('render-process-gone', JSON.stringify(details));
    try {
      host?.flush?.();
    } catch {}
    if (details?.reason === 'clean-exit') return;
    const verdict = tracker.record(now());
    if (verdict.shouldReload) {
      try {
        if (!win.isDestroyed?.()) {
          if (typeof wc.reload === 'function') wc.reload();
          else if (typeof win.reload === 'function') win.reload();
        }
      } catch (err) {
        log('render-reload', err?.message || err);
      }
    } else {
      try {
        dlg?.showErrorBox?.(
          'Lil Rippers',
          'The game stopped unexpectedly multiple times. Your progress was saved. Check the logs folder for details.',
        );
      } catch {}
    }
  });

  return tracker;
}

function detectSteamDeck() {
  return (
    process.env.SteamDeck === '1' ||
    process.env.STEAM_DECK === '1' ||
    /gamescope/i.test(process.env.XDG_CURRENT_DESKTOP || '') ||
    /gamescope/i.test(process.env.DESKTOP_SESSION || '')
  );
}

// path.resolve() avoids fs.realpathSync failures on virtual paths inside app.asar.
function safeRealpath(p) {
  const full = path.resolve(p);
  if (full.includes('.asar')) return full;
  return fs.realpathSync(full);
}

// Compute the same 12-char base64url SHA-1 rules hash as serve.mjs.
function computeRulesHash(gameRoot) {
  const entry = path.join(gameRoot, 'js', 'rip', 'net', 'room.js');
  if (!fs.existsSync(entry)) return '';
  const rootReal = safeRealpath(gameRoot);
  const inside = (f) => f === rootReal || f.startsWith(rootReal + path.sep);
  const seen = new Map();
  const walk = (filePath) => {
    const resolved = path.resolve(filePath);
    if (seen.has(resolved)) return;
    seen.set(resolved, 'missing');
    if (!inside(resolved) || !fs.existsSync(resolved)) return;
    const text = fs.readFileSync(resolved, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
    seen.set(resolved, crypto.createHash('sha1').update(text).digest('hex'));
    const matches = text.matchAll(/\b(?:from|import)\s*['"](\.[^'"\n]+\.js)['"]/g);
    for (const m of matches) {
      walk(path.join(path.dirname(resolved), m[1]));
    }
  };
  try {
    walk(entry);
    const list = [...seen.entries()]
      .map(([f, sum]) => `${path.relative(rootReal, f).replaceAll('\\', '/')} ${sum}`)
      .sort();
    return crypto.createHash('sha1').update(list.join('\n')).digest('base64url').slice(0, 12);
  } catch {
    return '';
  }
}

function createLogger(userDataDir) {
  const logDir = path.join(userDataDir, 'logs');
  const logFile = path.join(logDir, 'latest.log');
  const lines = [];
  let totalBytes = 0;
  let flushTimer = null;

  try {
    fs.mkdirSync(logDir, { recursive: true });
  } catch {}

  const writeDisk = () => {
    flushTimer = null;
    try {
      fs.writeFileSync(logFile, lines.join('\n') + (lines.length ? '\n' : ''), 'utf8');
    } catch {}
  };

  return (where, err) => {
    const line = `[${new Date().toISOString()}] [${where}] ${String(err || '')}`.slice(0, 2000);
    const size = Buffer.byteLength(line, 'utf8') + 1;
    lines.push(line);
    totalBytes += size;
    while (totalBytes > MAX_LOG_BYTES && lines.length > 1) {
      const removed = lines.shift();
      totalBytes -= Buffer.byteLength(removed, 'utf8') + 1;
    }
    if (!flushTimer) {
      flushTimer = setTimeout(writeDisk, 250);
      if (flushTimer.unref) flushTimer.unref();
    }
  };
}

function clampWindowBounds(bounds, displays) {
  const rawW = Number.isFinite(bounds?.width) ? Math.round(bounds.width) : 1280;
  const rawH = Number.isFinite(bounds?.height) ? Math.round(bounds.height) : 720;
  const hasPos = Number.isFinite(bounds?.x) && Number.isFinite(bounds?.y);
  const areas = (Array.isArray(displays) ? displays : [])
    .map((d) => d?.workArea || d?.bounds || d)
    .filter((a) => a && Number.isFinite(a.x) && Number.isFinite(a.y) && a.width > 0 && a.height > 0);
  if (!areas.length) {
    return {
      width: Math.max(640, rawW),
      height: Math.max(400, rawH),
      ...(hasPos ? { x: Math.round(bounds.x), y: Math.round(bounds.y) } : {}),
    };
  }
  const fitSize = (wa) => ({
    width: Math.max(1, Math.min(Math.round(wa.width), Math.max(640, rawW))),
    height: Math.max(1, Math.min(Math.round(wa.height), Math.max(400, rawH))),
  });
  if (hasPos) {
    const bx = Math.round(bounds.x);
    const by = Math.round(bounds.y);
    let best = null;
    let bestArea = 0;
    for (const wa of areas) {
      const sz = fitSize(wa);
      const ow = Math.min(bx + sz.width, wa.x + wa.width) - Math.max(bx, wa.x);
      const oh = Math.min(by + sz.height, wa.y + wa.height) - Math.max(by, wa.y);
      const minW = Math.min(120, sz.width);
      const minH = Math.min(80, sz.height);
      if (ow >= minW && oh >= minH && ow * oh > bestArea) {
        bestArea = ow * oh;
        best = { x: bx, y: by, width: sz.width, height: sz.height };
      }
    }
    if (best) return best;
  }
  const primary = areas[0];
  const sz = fitSize(primary);
  return {
    x: Math.round(primary.x + (primary.width - sz.width) / 2),
    y: Math.round(primary.y + (primary.height - sz.height) / 2),
    width: sz.width,
    height: sz.height,
  };
}

function getDisplayList() {
  try {
    const all = screen?.getAllDisplays?.();
    if (Array.isArray(all) && all.length) {
      const primary = screen?.getPrimaryDisplay?.();
      if (primary && all[0]?.id !== primary.id) {
        return [primary, ...all.filter((d) => d.id !== primary.id)];
      }
      return all;
    }
    const primary = screen?.getPrimaryDisplay?.();
    return primary ? [primary] : [];
  } catch {
    return [];
  }
}

function formatHardwareSummary({ osRef = os, screenRef = screen, appRef = app } = {}) {
  const platform = osRef?.platform?.() || 'unknown';
  const arch = osRef?.arch?.() || 'unknown';
  const cpus = Array.isArray(osRef?.cpus?.()) ? osRef.cpus().length : 0;
  const ramGb = Number.isFinite(osRef?.totalmem?.()) ? Math.round(osRef.totalmem() / 1073741824) : 0;
  let displays = 'none';
  try {
    const list = screenRef?.getAllDisplays?.();
    if (Array.isArray(list) && list.length) {
      displays = list
        .map((d) => `${d?.size?.width || 0}x${d?.size?.height || 0}@${d?.scaleFactor || 1}x`)
        .join(',');
    }
  } catch {}
  let webgl2 = 'unknown';
  try {
    webgl2 = String(appRef?.getGPUFeatureStatus?.()?.webgl2 || 'unknown');
  } catch {}
  return `os=${platform}/${arch} cpus=${cpus} ram=${ramGb}GB displays=[${displays}] webgl2=${webgl2}`;
}

function loadMachinePrefs(userDataDir) {
  const file = path.join(userDataDir, 'machine.json');
  const defaults = { windowMode: detectSteamDeck() ? 'fullscreen' : 'windowed', width: 1280, height: 720 };
  try {
    if (!fs.existsSync(file)) return { file, prefs: defaults };
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    return {
      file,
      prefs: {
        windowMode: VALID_MODES.has(parsed.windowMode) ? parsed.windowMode : defaults.windowMode,
        width: Number.isFinite(parsed.width) && parsed.width >= 640 ? Math.round(parsed.width) : defaults.width,
        height: Number.isFinite(parsed.height) && parsed.height >= 360 ? Math.round(parsed.height) : defaults.height,
        ...(Number.isFinite(parsed.x) ? { x: Math.round(parsed.x) } : {}),
        ...(Number.isFinite(parsed.y) ? { y: Math.round(parsed.y) } : {}),
      },
    };
  } catch {
    return { file, prefs: defaults };
  }
}

function saveMachinePrefs(file, prefs) {
  try {
    fs.writeFileSync(file, JSON.stringify(prefs, null, 2) + '\n', 'utf8');
  } catch {}
}

function parseRangeHeader(header, fileSize) {
  if (!header || typeof header !== 'string' || !header.startsWith('bytes=')) return null;
  const spec = header.slice(6).split(',')[0].trim();
  const match = /^(\d*)-(\d*)$/.exec(spec);
  if (!match) return { invalid: true };
  const [, startStr, endStr] = match;
  if (startStr === '' && endStr === '') return { invalid: true };
  if (startStr === '') {
    const suffix = Number(endStr);
    if (!Number.isFinite(suffix) || suffix <= 0) return { invalid: true };
    const start = Math.max(0, fileSize - suffix);
    return { start, end: fileSize - 1 };
  }
  const start = Number(startStr);
  const end = endStr === '' ? fileSize - 1 : Math.min(fileSize - 1, Number(endStr));
  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start > end || start >= fileSize) {
    return { invalid: true };
  }
  return { start, end };
}

function toSteamAchievementId(id) {
  const s = String(id || '').trim();
  if (!s) return '';
  if (s.startsWith('ACH_')) return s.toUpperCase().replace(/[^A-Z0-9_]/g, '_');
  return `ACH_${s.toUpperCase().replace(/[^A-Z0-9_]/g, '_')}`;
}

function initSteam(appId, logError) {
  if (process.env.NO_STEAM === '1') return { client: null, accountId: 'default' };
  try {
    const steamworks = require('steamworks.js');
    const client = steamworks.init(appId);
    try {
      steamworks.electronEnableSteamOverlay?.();
    } catch {}
    const identity = getSteamIdentity(client);
    logError('steam', `initialized appId=${appId} account=${identity.accountId}`);
    return { client, ...identity };
  } catch (err) {
    logError('steam', `unavailable (degrading to offline): ${err?.message || err}`);
    return { client: null, steamId: '', steamName: '', accountId: 'default' };
  }
}

const config = loadConfig();
const gameRoot = resolveGameRoot();
const isSteamDeck = detectSteamDeck();
const appVersion = readAppVersion();
const allowDevTools = isDevToolsAllowed(app, process.env);
let cachedRulesHash = '';
let pendingRoom = parseRoomCode(process.argv);
let pendingLobbyId = parseConnectLobby(process.argv);
let steamIdentity = { steamId: '', steamName: '', accountId: 'default' };
let activeLobby = null;
let activeLobbyRoom = '';
let steamCallbackHandles = [];
let mainWindow = null;
let saveHost = null;
let steamClient = null;
let isSteam = false;
let machineFile = '';
let machinePrefs = null;
let logDir = '';
let logError = () => {};
let isQuitting = false;
let quitReadyResolve = null;

function leaveActiveLobby() {
  if (!activeLobby) return;
  try {
    activeLobby.leave?.();
  } catch (err) {
    logError('steam-lobby-leave', err?.message || err);
  }
  activeLobby = null;
  activeLobbyRoom = '';
}

function sendJoinRoom(code) {
  const clean = String(code || '').trim().toUpperCase();
  if (!/^[A-Z0-9]{4,5}$/.test(clean)) return;
  if (mainWindow && !mainWindow.isDestroyed()) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
    mainWindow.webContents.send('rip:join-room', clean);
  } else {
    pendingRoom = clean;
  }
}

async function joinSteamLobby(lobbyIdStr) {
  if (!steamClient?.matchmaking?.joinLobby) return '';
  const cleanId = String(lobbyIdStr || '').trim();
  if (!/^\d{1,25}$/.test(cleanId)) return '';
  try {
    const lobby = await steamClient.matchmaking.joinLobby(BigInt(cleanId));
    if (!lobby) return '';
    if (activeLobby && String(activeLobby.id) !== String(lobby.id)) {
      leaveActiveLobby();
    }
    activeLobby = lobby;
    const rawRoom = lobby.getData?.('room') || '';
    const roomCode = String(rawRoom).trim().toUpperCase();
    if (/^[A-Z0-9]{4,5}$/.test(roomCode)) {
      activeLobbyRoom = roomCode;
      sendJoinRoom(roomCode);
      return roomCode;
    }
  } catch (err) {
    logError('steam-lobby-join', `${cleanId}: ${err?.message || err}`);
  }
  return '';
}

const isElectronRuntime = Boolean(app && typeof app.requestSingleInstanceLock === 'function');

if (isElectronRuntime) {
  // Single-instance lock (skip during automated smoke tests so parallel runs don't conflict).
  const gotLock = SMOKE_TEST ? true : app.requestSingleInstanceLock();
  if (!gotLock) {
    app.quit();
    process.exit(0);
  }

  app.on('second-instance', (_event, argv) => {
    const code = parseRoomCode(argv);
    const lobbyId = parseConnectLobby(argv);
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
    if (code) {
      sendJoinRoom(code);
    } else if (lobbyId) {
      joinSteamLobby(lobbyId).catch(() => {});
    }
  });
}

function getDisplayState(win = mainWindow) {
  const bounds = win && !win.isDestroyed() ? win.getBounds() : { width: machinePrefs.width, height: machinePrefs.height };
  return {
    mode: machinePrefs.windowMode,
    width: bounds.width,
    height: bounds.height,
  };
}

function applyWindowMode(mode, win = mainWindow) {
  const next = VALID_MODES.has(mode) ? mode : 'windowed';
  machinePrefs.windowMode = next;
  if (win && !win.isDestroyed()) {
    if (next === 'fullscreen') {
      win.setFullScreen(true);
    } else if (next === 'borderless') {
      win.setFullScreen(false);
      const disp = screen.getDisplayMatching(win.getBounds());
      win.setBounds(disp.bounds);
    } else {
      win.setFullScreen(false);
      const restored = clampWindowBounds(
        {
          x: machinePrefs.x,
          y: machinePrefs.y,
          width: machinePrefs.width || 1280,
          height: machinePrefs.height || 720,
        },
        getDisplayList(),
      );
      if (Number.isFinite(restored.x) && Number.isFinite(restored.y)) {
        win.setBounds(restored);
      } else {
        win.setSize(restored.width, restored.height);
        win.center();
      }
    }
    const state = getDisplayState(win);
    win.webContents.send('rip:display-changed', state);
  }
  saveMachinePrefs(machineFile, machinePrefs);
  return getDisplayState(win);
}

function registerProtocolHandler() {
  const rootReal = safeRealpath(gameRoot);
  const rulesHash = (cachedRulesHash = computeRulesHash(rootReal));
  const inside = (f) => f === rootReal || f.startsWith(rootReal + path.sep);

  protocol.handle('app', async (request) => {
    try {
      const url = new URL(request.url);
      if (url.hostname !== 'game') {
        return new Response('Not found', { status: 404 });
      }
      let reqPath = decodeURIComponent(url.pathname || '/');
      if (reqPath.includes('\0')) return new Response('Bad request', { status: 400 });

      // Match serve.mjs static fallthrough for networking endpoints.
      if (reqPath.startsWith('/net/')) {
        return new Response(JSON.stringify({ error: 'static' }), {
          status: 404,
          headers: { 'content-type': 'application/json' },
        });
      }

      if (/^\/local\/index\.js$/i.test(reqPath)) {
        return new Response('export default [];\n', {
          status: 200,
          headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-store' },
        });
      }
      if (/^\/local(\/|$)/i.test(reqPath)) {
        return new Response('Not found', { status: 404 });
      }

      if (reqPath === '/needs.json') {
        const staticNeeds = path.join(rootReal, 'needs.json');
        const body = fs.existsSync(staticNeeds) ? fs.readFileSync(staticNeeds, 'utf8') : '{}';
        return new Response(body, {
          status: 200,
          headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
        });
      }

      if (reqPath.endsWith('/')) reqPath += 'index.html';
      const candidate = path.resolve(rootReal, '.' + reqPath);
      if (!fs.existsSync(candidate)) return new Response('Not found', { status: 404 });
      const realFile = safeRealpath(candidate);
      if (!inside(realFile)) return new Response('Forbidden', { status: 403 });
      const stat = fs.statSync(realFile);
      if (!stat.isFile()) return new Response('Not found', { status: 404 });

      const ext = path.extname(realFile).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';

      if (realFile === path.join(rootReal, 'index.html')) {
        let html = fs.readFileSync(realFile, 'utf8');
        let injected = '';
        if (rulesHash && !/<meta\s+name=["']rules["']/i.test(html)) {
          injected += `<meta name="rules" content="${rulesHash}">`;
        }
        if (config.serverUrl && !/<meta\s+name=["']server["']/i.test(html)) {
          const safeUrl = config.serverUrl.replace(/"/g, '&quot;');
          injected += `<meta name="server" content="${safeUrl}">`;
        }
        if (injected) {
          html = html.replace(/<head[^>]*>/i, (tag) => `${tag}${injected}`);
        }
        return new Response(html, {
          status: 200,
          headers: { 'content-type': contentType, 'cache-control': 'no-store' },
        });
      }

      if (request.method === 'HEAD') {
        return new Response(null, {
          status: 200,
          headers: {
            'content-type': contentType,
            'content-length': String(stat.size),
            'accept-ranges': 'bytes',
          },
        });
      }

      const isAsar = realFile.includes('.asar');
      const unpacked = isAsar ? realFile.replace(/app\.asar([/\\])/, 'app.asar.unpacked$1') : realFile;
      const canStream = !isAsar || fs.existsSync(unpacked);
      const useFile = isAsar && fs.existsSync(unpacked) ? unpacked : realFile;

      const rangeHeader = request.headers.get('range');
      if (rangeHeader) {
        const range = parseRangeHeader(rangeHeader, stat.size);
        if (range?.invalid) {
          return new Response(null, {
            status: 416,
            headers: { 'content-range': `bytes */${stat.size}` },
          });
        }
        if (range) {
          const { start, end } = range;
          const length = end - start + 1;
          const headers = {
            'content-type': contentType,
            'content-length': String(length),
            'content-range': `bytes ${start}-${end}/${stat.size}`,
            'accept-ranges': 'bytes',
          };
          if (canStream) {
            const stream = Readable.toWeb(fs.createReadStream(useFile, { start, end }));
            return new Response(stream, { status: 206, headers });
          }
          const buf = fs.readFileSync(realFile).subarray(start, end + 1);
          return new Response(buf, { status: 206, headers });
        }
      }

      const okHeaders = {
        'content-type': contentType,
        'content-length': String(stat.size),
        'accept-ranges': 'bytes',
      };
      if (canStream) {
        const stream = Readable.toWeb(fs.createReadStream(useFile));
        return new Response(stream, { status: 200, headers: okHeaders });
      }
      return new Response(fs.readFileSync(realFile), { status: 200, headers: okHeaders });
    } catch (err) {
      logError('protocol', err?.stack || err);
      return new Response('Internal error', { status: 500 });
    }
  });
}

function registerIpcHandlers() {
  ipcMain.on('rip:init', (event) => {
    event.returnValue = {
      isSteam,
      isSteamDeck,
      appId: config.appId,
      serverUrl: config.serverUrl,
      saveKey: DEFAULT_SAVE_KEY,
      saves: saveHost.getAll(),
      display: getDisplayState(),
      pendingRoom,
      version: appVersion,
      rulesHash: cachedRulesHash,
      steamId: steamIdentity.steamId,
      steamName: steamIdentity.steamName,
    };
    pendingRoom = '';
  });

  ipcMain.on('rip:save-set', (_event, payload) => {
    if (!payload || typeof payload.key !== 'string' || typeof payload.value !== 'string') return;
    saveHost.setItem(payload.key, payload.value);
  });

  ipcMain.on('rip:save-remove', (_event, payload) => {
    if (!payload || typeof payload.key !== 'string') return;
    saveHost.removeItem(payload.key);
  });

  ipcMain.handle('rip:save-flush', () => saveHost.flush());

  ipcMain.handle('rip:window-mode', (_event, mode) => applyWindowMode(mode));

  ipcMain.handle('rip:toggle-fullscreen', () => {
    const next = machinePrefs.windowMode === 'fullscreen' ? 'windowed' : 'fullscreen';
    return applyWindowMode(next);
  });

  ipcMain.on('rip:steam-achievement', (_event, id) => {
    if (!steamClient?.achievement?.activate) return;
    const steamId = toSteamAchievementId(id);
    if (!steamId) return;
    try {
      steamClient.achievement.activate(steamId);
    } catch (err) {
      logError('steam-achievement', `${steamId}: ${err?.message || err}`);
    }
  });

  ipcMain.on('rip:steam-sync-achievements', (_event, data) => {
    if (!steamClient?.achievement?.activate || !data || typeof data !== 'object') return;
    for (const [id, earned] of Object.entries(data)) {
      if (!earned) continue;
      const steamId = toSteamAchievementId(id);
      if (!steamId) continue;
      try {
        steamClient.achievement.activate(steamId);
      } catch (err) {
        logError('steam-achievement', `${steamId}: ${err?.message || err}`);
      }
    }
  });

  ipcMain.on('rip:steam-presence', (_event, payload) => {
    if (!steamClient?.localplayer?.setRichPresence || !payload) return;
    try {
      const status = String(payload.status || '');
      steamClient.localplayer.setRichPresence('status', status);
      steamClient.localplayer.setRichPresence('steam_display', status ? '#Status' : '');
      const groupCode = String(payload.groupCode || '').trim();
      const rawConnect = String(payload.connect || '').trim();
      const connect = rawConnect || (groupCode ? `+room ${groupCode}` : '');
      if (groupCode) {
        steamClient.localplayer.setRichPresence('steam_player_group', groupCode);
        if (payload.groupSize > 0) {
          steamClient.localplayer.setRichPresence('steam_player_group_size', String(payload.groupSize));
        } else {
          steamClient.localplayer.setRichPresence('steam_player_group_size', '');
        }
      } else {
        steamClient.localplayer.setRichPresence('steam_player_group', '');
        steamClient.localplayer.setRichPresence('steam_player_group_size', '');
      }
      steamClient.localplayer.setRichPresence('connect', connect);
    } catch (err) {
      logError('steam-presence', err?.message || err);
    }
  });

  ipcMain.handle('rip:steam-lobby-sync', async (_event, payload) => {
    if (!steamClient?.matchmaking?.createLobby || !payload) return null;
    const room = String(payload.room || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
    if (!/^[A-Z0-9]{4,5}$/.test(room)) return null;
    try {
      const maxMembers = Math.max(2, Math.min(20, Math.floor(Number(payload.size) || 20)));
      if (!activeLobby || activeLobbyRoom !== room) {
        if (activeLobby) leaveActiveLobby();
        const lobbyType = steamClient.matchmaking.LobbyType?.FriendsOnly ?? LOBBY_TYPE_FRIENDS_ONLY;
        activeLobby = await steamClient.matchmaking.createLobby(lobbyType, maxMembers);
        activeLobbyRoom = room;
      }
      const isOpen = payload.open !== false;
      activeLobby?.setJoinable?.(isOpen);
      const data = {
        room,
        mode: String(payload.mode || '').slice(0, 32),
        open: isOpen ? '1' : '0',
        size: String(Math.max(1, Math.min(20, Math.floor(Number(payload.size) || 1)))),
      };
      if (typeof activeLobby?.mergeFullData === 'function') {
        activeLobby.mergeFullData(data);
      } else if (typeof activeLobby?.setData === 'function') {
        for (const [k, v] of Object.entries(data)) activeLobby.setData(k, v);
      }
      return { lobbyId: activeLobby?.id !== undefined ? String(activeLobby.id) : '' };
    } catch (err) {
      logError('steam-lobby-sync', err?.message || err);
      return null;
    }
  });

  ipcMain.handle('rip:steam-lobby-leave', () => {
    leaveActiveLobby();
    return true;
  });

  ipcMain.handle('rip:steam-invite', () => {
    try {
      if (activeLobby?.id !== undefined && typeof steamClient?.overlay?.activateInviteDialog === 'function') {
        steamClient.overlay.activateInviteDialog(BigInt(activeLobby.id));
        return true;
      }
      if (typeof activeLobby?.openInviteDialog === 'function') {
        activeLobby.openInviteDialog();
        return true;
      }
      if (typeof steamClient?.overlay?.activateDialog === 'function') {
        const friendsDialog = steamClient.overlay.Dialog?.Friends ?? OVERLAY_DIALOGS.friends;
        steamClient.overlay.activateDialog(friendsDialog);
        return true;
      }
    } catch (err) {
      logError('steam-invite', err?.message || err);
    }
    return false;
  });

  ipcMain.handle('rip:steam-overlay', (_event, name) => {
    const dialogId = sanitizeOverlayDialog(name);
    if (dialogId === null || typeof steamClient?.overlay?.activateDialog !== 'function') return false;
    try {
      steamClient.overlay.activateDialog(dialogId);
      return true;
    } catch (err) {
      logError('steam-overlay', `${name}: ${err?.message || err}`);
      return false;
    }
  });

  ipcMain.handle('rip:steam-profile', (_event, steamId) => {
    const clean = String(steamId || '').trim();
    if (!isValidSteamId64(clean) || typeof steamClient?.overlay?.activateToWebPage !== 'function') return false;
    try {
      steamClient.overlay.activateToWebPage(`https://steamcommunity.com/profiles/${clean}`);
      return true;
    } catch (err) {
      logError('steam-profile', `${clean}: ${err?.message || err}`);
      return false;
    }
  });

  ipcMain.handle('rip:steam-stats', (_event, payload) => {
    if (!steamClient?.stats?.setInt) return { ok: false, updated: 0 };
    const entries = sanitizeStats(payload);
    if (!entries.length) return { ok: true, updated: 0 };
    let updated = 0;
    try {
      for (const [k, v] of entries) {
        if (steamClient.stats.setInt(k, v) !== false) updated++;
      }
      if (updated > 0) steamClient.stats.store?.();
      return { ok: true, updated };
    } catch (err) {
      logError('steam-stats', err?.message || err);
      return { ok: false, updated };
    }
  });

  ipcMain.handle('rip:open-logs', async () => {
    if (!logDir) return '';
    try {
      fs.mkdirSync(logDir, { recursive: true });
      return await shell.openPath(logDir);
    } catch (err) {
      logError('open-logs', err?.message || err);
      return String(err?.message || err);
    }
  });

  ipcMain.handle('rip:steam-auth-ticket', async () => {
    const auth = steamClient?.auth;
    if (!auth?.getAuthTicketForWebApi && !auth?.getSessionTicket) return null;
    try {
      const ticketObj =
        typeof auth.getAuthTicketForWebApi === 'function'
          ? await auth.getAuthTicketForWebApi('lilrippers')
          : await auth.getSessionTicket();
      const bytes = ticketObj?.getBytes ? ticketObj.getBytes() : ticketObj;
      const hex = Buffer.isBuffer(bytes)
        ? bytes.toString('hex')
        : bytes instanceof Uint8Array
          ? Buffer.from(bytes).toString('hex')
          : '';
      const id = steamClient.localplayer?.getSteamId?.();
      const steamId = id?.steamId64 !== undefined ? String(id.steamId64) : '';
      return hex ? { ticket: hex, steamId } : null;
    } catch (err) {
      logError('steam-auth', err?.message || err);
      return null;
    }
  });

  ipcMain.handle('rip:gamepad-text', async (_event, { existing = '', maxLen = 64, desc = '' } = {}) => {
    const utils = steamClient?.utils;
    if (!utils?.showGamepadTextInput && !utils?.showFloatingGamepadTextInput) return null;
    const limit = Math.max(1, Math.min(256, Math.floor(Number(maxLen) || 64)));
    try {
      if (typeof utils.showGamepadTextInput === 'function') {
        const res = await utils.showGamepadTextInput(0, 0, String(desc || ''), limit, String(existing || ''));
        return typeof res === 'string' ? res.slice(0, limit) : null;
      }
      const res = await utils.showFloatingGamepadTextInput(0, 0, 0, 1280, 400);
      return typeof res === 'string' ? res.slice(0, limit) : null;
    } catch (err) {
      logError('gamepad-text', `${desc} (${String(existing || '').length}): ${err?.message || err}`);
      return null;
    }
  });

  ipcMain.on('rip:log-error', (_event, payload) => {
    logError(payload?.where || 'renderer', payload?.err || '');
  });

  ipcMain.on('rip:quit-ready', () => {
    if (quitReadyResolve) {
      const r = quitReadyResolve;
      quitReadyResolve = null;
      r();
    }
  });

  ipcMain.handle('rip:quit', async () => {
    try {
      await saveHost.flush();
    } catch {}
    isQuitting = true;
    app.quit();
  });
}

function resolveWindowIcon() {
  const candidates = [
    path.join(__dirname, 'icon.png'),
    path.join(__dirname, 'build', 'icon.png'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

function setupApplicationMenu() {
  if (process.platform === 'darwin') {
    const template = [
      {
        label: app.name || config.title,
        submenu: [
          { role: 'about' },
          { type: 'separator' },
          { role: 'hide', accelerator: 'Command+H' },
          { role: 'hideOthers' },
          { role: 'unhide' },
          { type: 'separator' },
          { role: 'quit', accelerator: 'Command+Q' },
        ],
      },
      {
        label: 'Edit',
        submenu: [
          { role: 'undo' },
          { role: 'redo' },
          { type: 'separator' },
          { role: 'cut' },
          { role: 'copy' },
          { role: 'paste' },
          { role: 'selectAll' },
        ],
      },
      {
        label: 'Window',
        submenu: [
          { role: 'minimize', accelerator: 'Command+M' },
          { role: 'togglefullscreen', accelerator: 'Ctrl+Command+F' },
        ],
      },
    ];
    Menu.setApplicationMenu(Menu.buildFromTemplate(template));
  } else {
    Menu.setApplicationMenu(null);
  }
}

function setupPermissionHandler() {
  session.defaultSession.setPermissionRequestHandler(async (webContents, permission, callback, details) => {
    const origin = details?.requestingUrl || webContents?.getURL?.() || '';
    if (!origin.startsWith('app://game/')) {
      return callback(false);
    }
    if (permission === 'media') {
      if (process.platform === 'darwin' && typeof systemPreferences?.askForMediaAccess === 'function') {
        try {
          const granted = await systemPreferences.askForMediaAccess('camera');
          return callback(Boolean(granted));
        } catch {
          return callback(false);
        }
      }
      return callback(true);
    }
    if (permission === 'fullscreen' || permission === 'pointerLock') {
      return callback(true);
    }
    return callback(false);
  });
}

function createWindow() {
  const icon = resolveWindowIcon();
  const restored = clampWindowBounds(
    {
      x: machinePrefs.x,
      y: machinePrefs.y,
      width: machinePrefs.width || 1280,
      height: machinePrefs.height || 720,
    },
    getDisplayList(),
  );
  const win = new BrowserWindow({
    title: config.title,
    width: restored.width,
    height: restored.height,
    ...(Number.isFinite(restored.x) && Number.isFinite(restored.y)
      ? { x: restored.x, y: restored.y }
      : {}),
    fullscreen: machinePrefs.windowMode === 'fullscreen',
    autoHideMenuBar: true,
    ...(icon ? { icon } : {}),
    backgroundColor: '#1e1b45',
    show: !SMOKE_TEST,
    webPreferences: {
      backgroundThrottling: false,
      contextIsolation: true,
      nodeIntegration: false,
      devTools: allowDevTools,
      preload: path.join(__dirname, 'preload.cjs'),
    },
  });

  if (machinePrefs.windowMode === 'borderless') {
    const disp = screen.getDisplayMatching(win.getBounds());
    win.setBounds(disp.bounds);
  }

  let boundsTimer = null;
  const recordBounds = () => {
    if (machinePrefs.windowMode !== 'windowed' || win.isDestroyed() || win.isFullScreen()) return;
    const b = win.getBounds();
    machinePrefs.width = b.width;
    machinePrefs.height = b.height;
    machinePrefs.x = b.x;
    machinePrefs.y = b.y;
    if (boundsTimer) clearTimeout(boundsTimer);
    boundsTimer = setTimeout(() => {
      boundsTimer = null;
      saveMachinePrefs(machineFile, machinePrefs);
    }, 300);
  };
  win.on('resize', recordBounds);
  win.on('move', recordBounds);

  win.on('close', async (event) => {
    if (isQuitting || SMOKE_TEST) return;
    event.preventDefault();
    isQuitting = true;
    leaveActiveLobby();
    const readyPromise = new Promise((resolve) => {
      quitReadyResolve = resolve;
      try {
        win.webContents.send('rip:before-quit');
      } catch {
        resolve();
      }
    });
    const timeoutPromise = new Promise((resolve) => setTimeout(resolve, CLOSE_FLUSH_TIMEOUT_MS));
    await Promise.race([
      Promise.all([readyPromise, saveHost.flush()]),
      timeoutPromise,
    ]);
    quitReadyResolve = null;
    if (!win.isDestroyed()) win.destroy();
    app.quit();
  });

  attachWindowLockdown(win, {
    allowDevTools,
    logError,
    saveHost,
    dialog,
    onOverlayPause: () => {
      try {
        if (!win.isDestroyed()) win.webContents.send('rip:overlay-pause');
      } catch {}
    },
  });

  const startUrl = pendingRoom
    ? `app://game/index.html?room=${encodeURIComponent(pendingRoom)}`
    : 'app://game/index.html';
  win.loadURL(startUrl);
  return win;
}

async function runSmokeTest(win) {
  const errors = [];
  win.webContents.on('console-message', (_event, level, message, line, sourceId) => {
    // Electron level 3 = error
    if (level >= 3) errors.push(`console.error: ${message} (${sourceId}:${line})`);
  });
  win.webContents.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL) => {
    errors.push(`did-fail-load: ${errorCode} ${errorDescription} ${validatedURL}`);
  });
  win.webContents.on('render-process-gone', (_event, details) => {
    errors.push(`render-process-gone: ${JSON.stringify(details)}`);
  });

  const deadline = Date.now() + 30000;
  let ready = false;
  while (Date.now() < deadline) {
    try {
      ready = await win.webContents.executeJavaScript('Boolean(window.rip && window.rip.ready === true)', true);
      if (ready) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  if (!ready) {
    throw new Error(`Timed out waiting for window.rip.ready === true. Errors: ${errors.join('; ')}`);
  }

  // Verify atomic save write/read and flush.
  const saveCheck = await win.webContents.executeJavaScript(
    `(async () => {
      const k = 'lil-rippers-smoke';
      window.desktop.saveStore.setItem(k, JSON.stringify({ v: 2, at: Date.now(), data: {} }));
      const got = window.desktop.saveStore.getItem(k);
      const flushed = await window.desktop.flushSave();
      window.desktop.saveStore.removeItem(k);
      await window.desktop.flushSave();
      return { ok: !!got && flushed === true };
    })()`,
    true,
  );
  if (!saveCheck?.ok) throw new Error('Smoke test saveStore write/flush check failed');

  // Verify window mode IPC.
  const mode = await win.webContents.executeJavaScript(`window.desktop.setWindowMode('windowed')`, true);
  if (mode !== 'windowed') throw new Error(`Expected windowed mode, got ${mode}`);

  // Verify .wasm MIME type if present.
  const wasmPath = path.join(gameRoot, 'vision', 'engine.wasm');
  if (fs.existsSync(wasmPath)) {
    const mime = await win.webContents.executeJavaScript(
      `fetch('app://game/vision/engine.wasm', { method: 'HEAD' }).then(r => r.headers.get('content-type') || '')`,
      true,
    );
    if (!mime.includes('application/wasm')) {
      throw new Error(`Expected application/wasm for engine.wasm, got "${mime}"`);
    }
  }

  // Verify HTTP 206 byte-range serving works for .asar-packed audio.
  const rangeCheck = await win.webContents.executeJavaScript(
    `(async () => {
      const res = await fetch('app://game/audio/sailport.mp3', { headers: { Range: 'bytes=0-63' } });
      const buf = await res.arrayBuffer();
      return { status: res.status, bytes: buf.byteLength };
    })()`,
    true,
  );
  if (rangeCheck?.status !== 206 || rangeCheck?.bytes !== 64) {
    throw new Error(`Expected HTTP 206 with 64 bytes for sailport.mp3 range request, got status=${rangeCheck?.status} bytes=${rangeCheck?.bytes}`);
  }

  // Verify bundled save-merge.cjs loads mergeEnvelopes inside app.asar.
  const merger = await saveHost.loadMerger();
  if (typeof merger !== 'function') {
    throw new Error('Smoke test saveHost.loadMerger() did not return mergeEnvelopes function');
  }

  if (errors.length) {
    throw new Error(`Console/page errors during smoke test:\n${errors.join('\n')}`);
  }
}

if (isElectronRuntime) {
  app.on('before-quit', () => {
    leaveActiveLobby();
    for (const h of steamCallbackHandles) {
      try {
        h?.disconnect?.();
      } catch {}
    }
    steamCallbackHandles = [];
  });

  app.on('child-process-gone', (_e, details) => {
    logError(
      'child-process-gone',
      `type=${details?.type || 'unknown'} reason=${details?.reason || 'unknown'} exitCode=${details?.exitCode ?? 'unknown'}`,
    );
  });

  app.whenReady().then(async () => {
    const userDataDir = app.getPath('userData');
    logDir = path.join(userDataDir, 'logs');
    logError = createLogger(userDataDir);
    logError('startup', formatHardwareSummary());
    const loadedMachine = loadMachinePrefs(userDataDir);
    machineFile = loadedMachine.file;
    machinePrefs = loadedMachine.prefs;

    const steam = initSteam(config.appId, logError);
    steamClient = steam.client;
    isSteam = !!steamClient;
    steamIdentity = {
      steamId: steam.steamId || '',
      steamName: steam.steamName || '',
      accountId: steam.accountId || 'default',
    };

    const saveModulePath = path.join(gameRoot, 'js', 'rip', 'progress', 'save.js');
    saveHost = createSaveHost({
      baseDir: userDataDir,
      accountId: steamIdentity.accountId,
      steamClient,
      saveKey: DEFAULT_SAVE_KEY,
      saveModulePath,
      logger: logError,
    });

    if (isSteam) {
      await saveHost.syncCloud().catch((err) => logError('steam-cloud', err?.message || err));
      steamCallbackHandles = registerSteamCallbacks(steamClient, {
        logError,
        onPersona: (info) => {
          steamIdentity = { ...steamIdentity, steamId: info.steamId, steamName: info.steamName };
          if (mainWindow && !mainWindow.isDestroyed()) {
            try {
              mainWindow.webContents.send('rip:steam-persona', info);
            } catch {}
          }
        },
        onLobbyJoinRequest: (lobbyId) => joinSteamLobby(lobbyId),
      });
    }

    setupApplicationMenu();
    setupPermissionHandler();
    registerProtocolHandler();
    registerIpcHandlers();
    mainWindow = createWindow();

    if (isSteam && pendingLobbyId) {
      const lobbyId = pendingLobbyId;
      pendingLobbyId = '';
      joinSteamLobby(lobbyId).catch(() => {});
    }

    if (SMOKE_TEST) {
      try {
        await runSmokeTest(mainWindow);
        console.log('STEAM_SMOKE_OK');
        isQuitting = true;
        app.exit(0);
      } catch (err) {
        console.error(`STEAM_SMOKE_FAILED: ${err?.message || err}`);
        isQuitting = true;
        app.exit(1);
      }
    }
  });

  app.on('window-all-closed', () => {
    app.quit();
  });
}

module.exports = {
  STAT_KEYS,
  OVERLAY_DIALOGS,
  parseRoomCode,
  parseConnectLobby,
  isValidSteamId64,
  isAllowedOrigin,
  isDevToolsAllowed,
  sanitizeOverlayDialog,
  sanitizeStats,
  toSteamAchievementId,
  parseRangeHeader,
  createCrashTracker,
  readAppVersion,
  getSteamIdentity,
  registerSteamCallbacks,
  attachWindowLockdown,
  clampWindowBounds,
  formatHardwareSummary,
};
