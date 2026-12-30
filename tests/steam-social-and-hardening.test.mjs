import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import {
  STEAM_STAT_KEYS,
  extractSteamStats,
  syncSteamStats,
  initSteam,
  updatePresence,
  setOnlinePresence,
  clearOnlinePresence,
  getActiveRoom,
} from '../game/js/rip/progress/steam.js';
import { activePads, onPadActivity, resetPadsForTest } from '../game/js/rip/ui/pad.js';
import { Hands as BattleHands } from '../game/js/rip/stage/input.js';
import { Hands as RoamHands } from '../game/js/rip/roam/hands.js';
import { open } from '../game/js/rip/progress/save.js';

const require = createRequire(import.meta.url);
const mainMod = require('../steam/main.cjs');
const read = (rel) => fs.readFileSync(new URL('../' + rel, import.meta.url), 'utf8');

function makeTarget() {
  const map = new Map();
  return {
    addEventListener(t, fn) {
      if (!map.has(t)) map.set(t, new Set());
      map.get(t).add(fn);
    },
    removeEventListener(t, fn) {
      map.get(t)?.delete(fn);
    },
    on(t, fn) {
      this.addEventListener(t, fn);
    },
    dispatch(t, ...args) {
      for (const fn of [...(map.get(t) || [])]) fn(...args);
    },
  };
}

function makePad({ index = 0, id = 'Xbox Controller', pressed = [], axes = [0, 0, 0, 0] } = {}) {
  return {
    index,
    id,
    mapping: 'standard',
    connected: true,
    axes,
    buttons: Array.from({ length: 16 }, (_, i) => ({
      pressed: pressed.includes(i),
      value: pressed.includes(i) ? 1 : 0,
    })),
  };
}

function withDomGlobals(fn) {
  const prev = {
    window: globalThis.window,
    document: globalThis.document,
    addEventListener: globalThis.addEventListener,
    removeEventListener: globalThis.removeEventListener,
    matchMedia: globalThis.matchMedia,
    innerHeight: globalThis.innerHeight,
    innerWidth: globalThis.innerWidth,
  };
  const win = makeTarget();
  const doc = makeTarget();
  doc.hidden = false;
  doc.activeElement = null;
  doc.body = { classList: { contains: () => false } };
  doc.documentElement = { classList: { contains: () => false } };
  globalThis.window = win;
  globalThis.document = doc;
  globalThis.addEventListener = win.addEventListener.bind(win);
  globalThis.removeEventListener = win.removeEventListener.bind(win);
  globalThis.matchMedia = () => ({ matches: false });
  globalThis.innerWidth = 1280;
  globalThis.innerHeight = 720;
  try {
    return fn({ win, doc });
  } finally {
    for (const [k, v] of Object.entries(prev)) {
      if (v === undefined) delete globalThis[k];
      else globalThis[k] = v;
    }
  }
}

test('steam/main.cjs: parsing helpers, Steam64 regex, devTools gate, overlay & STAT_* allow-lists', () => {
  assert.equal(mainMod.parseRoomCode(['app', '+room', 'ab12']), 'AB12');
  assert.equal(mainMod.parseRoomCode(['app', '+room=xyz99']), 'XYZ99');
  assert.equal(mainMod.parseRoomCode(['app', '--room=qwer']), 'QWER');
  assert.equal(mainMod.parseRoomCode(['app', '+room', 'bad!']), '');

  assert.equal(mainMod.parseConnectLobby(['app', '+connect_lobby', '109775241234567890']), '109775241234567890');
  assert.equal(mainMod.parseConnectLobby(['app', '+connect_lobby=109775241234567890']), '109775241234567890');
  assert.equal(mainMod.parseConnectLobby(['app', '--connect_lobby=123456']), '123456');
  assert.equal(mainMod.parseConnectLobby(['app', '+connect_lobby', 'not-digits']), '');

  assert.equal(mainMod.isValidSteamId64('76561198000000001'), true);
  assert.equal(mainMod.isValidSteamId64('12345678901234567890'), true);
  assert.equal(mainMod.isValidSteamId64('12345'), false);
  assert.equal(mainMod.isValidSteamId64('7656119800000000a'), false);

  assert.equal(mainMod.isAllowedOrigin('app://game/index.html'), true);
  assert.equal(mainMod.isAllowedOrigin('app://game/js/rip/main.js'), true);
  assert.equal(mainMod.isAllowedOrigin('https://evil.example/'), false);
  assert.equal(mainMod.isAllowedOrigin('app://other/index.html'), false);
  assert.equal(mainMod.isAllowedOrigin('not a url'), false);

  assert.equal(mainMod.isDevToolsAllowed({ isPackaged: false }, {}), true);
  assert.equal(mainMod.isDevToolsAllowed({ isPackaged: true }, {}), false);
  assert.equal(mainMod.isDevToolsAllowed({ isPackaged: true }, { ALLOW_DEVTOOLS: '1' }), true);

  assert.equal(mainMod.sanitizeOverlayDialog('friends'), 0);
  assert.equal(mainMod.sanitizeOverlayDialog('PLAYERS'), 2);
  assert.equal(mainMod.sanitizeOverlayDialog('achievements'), 6);
  assert.equal(mainMod.sanitizeOverlayDialog('unknown'), null);
  assert.equal(mainMod.sanitizeOverlayDialog('toString'), null);

  assert.deepEqual(
    mainMod.sanitizeStats({
      STAT_BATTLES: 12.9,
      STAT_WINS: 7,
      STAT_STAMPS: 3,
      STAT_EVIL: 99,
      STAT_ONLINE_WINS: -1,
      STAT_PERFECT_GUARDS: '5',
      STAT_RING_OUTS: NaN,
    }),
    [
      ['STAT_BATTLES', 12],
      ['STAT_WINS', 7],
      ['STAT_STAMPS', 3],
      ['STAT_PERFECT_GUARDS', 5],
    ],
  );
  assert.equal(mainMod.STAT_KEYS.size, 7);
});

test('steam/main.cjs: window lockdown denies popups, blocks external nav, leaves Shift+Tab unblocked, caps crash reloads', () => {
  const wc = makeTarget();
  let windowOpenHandler = null;
  let reloadCount = 0;
  let overlayPauses = 0;
  let flushed = 0;
  const errorBoxes = [];
  wc.setWindowOpenHandler = (fn) => (windowOpenHandler = fn);
  wc.reload = () => reloadCount++;
  const win = { webContents: wc, isDestroyed: () => false };

  let t = 1000;
  mainMod.attachWindowLockdown(win, {
    allowDevTools: false,
    logError: () => {},
    saveHost: { flush: () => flushed++ },
    dialog: { showErrorBox: (title, msg) => errorBoxes.push({ title, msg }) },
    onOverlayPause: () => overlayPauses++,
    now: () => t,
  });

  assert.deepEqual(windowOpenHandler({ url: 'https://example.com' }), { action: 'deny' });

  let blockedNav = false;
  wc.dispatch('will-navigate', { preventDefault: () => (blockedNav = true) }, 'https://example.com');
  assert.equal(blockedNav, true);
  let allowedNav = true;
  wc.dispatch('will-navigate', { preventDefault: () => (allowedNav = false) }, 'app://game/index.html');
  assert.equal(allowedNav, true);

  let f12Blocked = false;
  wc.dispatch('before-input-event', { preventDefault: () => (f12Blocked = true) }, { type: 'keyDown', key: 'F12' });
  assert.equal(f12Blocked, true);
  let ctrlIBlocked = false;
  wc.dispatch(
    'before-input-event',
    { preventDefault: () => (ctrlIBlocked = true) },
    { type: 'keyDown', key: 'I', control: true, shift: true },
  );
  assert.equal(ctrlIBlocked, true);
  let cmdOptIBlocked = false;
  wc.dispatch(
    'before-input-event',
    { preventDefault: () => (cmdOptIBlocked = true) },
    { type: 'keyDown', key: 'i', meta: true, alt: true },
  );
  assert.equal(cmdOptIBlocked, true);

  let shiftTabPrevented = false;
  wc.dispatch(
    'before-input-event',
    { preventDefault: () => (shiftTabPrevented = true) },
    { type: 'keyDown', key: 'Tab', shift: true },
  );
  assert.equal(shiftTabPrevented, false, 'Shift+Tab must NOT call preventDefault');
  assert.equal(overlayPauses, 1, 'Shift+Tab must emit overlay pause');

  // Crash recovery: max 2 reloads per 60s
  wc.dispatch('render-process-gone', {}, { reason: 'crashed' });
  assert.equal(reloadCount, 1);
  assert.equal(flushed, 1);
  t += 10000;
  wc.dispatch('render-process-gone', {}, { reason: 'crashed' });
  assert.equal(reloadCount, 2);
  t += 10000;
  wc.dispatch('render-process-gone', {}, { reason: 'crashed' });
  assert.equal(reloadCount, 2, '3rd crash within 60s must not reload');
  assert.equal(errorBoxes.length, 1, '3rd crash within 60s must show error dialog');

  // After 60s window expires, reloads are allowed again
  t += 61000;
  wc.dispatch('render-process-gone', {}, { reason: 'oom' });
  assert.equal(reloadCount, 3);
});

test('steam/main.cjs: Steam callbacks filter local PersonaStateChange & handle GameLobbyJoinRequested', async () => {
  const registered = new Map();
  const personas = [];
  const lobbyJoins = [];
  const mockClient = {
    localplayer: {
      getSteamId: () => ({ steamId64: 76561198000000001n, accountId: 1 }),
      getName: () => 'RipPlayer',
    },
    callback: {
      SteamCallback: { PersonaStateChange: 0, GameLobbyJoinRequested: 8 },
      register: (id, cb) => {
        registered.set(id, cb);
        return { disconnect: () => registered.delete(id) };
      },
    },
  };
  const handles = mainMod.registerSteamCallbacks(mockClient, {
    onPersona: (p) => personas.push(p),
    onLobbyJoinRequest: (id) => lobbyJoins.push(id),
  });
  assert.equal(handles.length, 2);

  // Friend persona change ignored
  registered.get(0)({ steam_id: 76561198999999999n, flags: { bits: 1 } });
  assert.equal(personas.length, 0);

  // Local persona change emitted
  registered.get(0)({ steam_id: 76561198000000001n, flags: { bits: 1 } });
  assert.deepEqual(personas, [{ steamId: '76561198000000001', steamName: 'RipPlayer' }]);

  await registered.get(8)({ lobby_steam_id: 109775241234567890n, friend_steam_id: 76561198999999999n });
  assert.deepEqual(lobbyJoins, ['109775241234567890']);
});

test('steam/main.cjs & preload.cjs: API fixes and IPC wiring', () => {
  const mainSrc = read('steam/main.cjs');
  assert.match(mainSrc, /auth\.getAuthTicketForWebApi\('lilrippers'\)/);
  assert.match(mainSrc, /utils\.showGamepadTextInput\(0,\s*0,/);
  assert.match(mainSrc, /ipcMain\.handle\('rip:steam-lobby-sync'/);
  assert.match(mainSrc, /ipcMain\.handle\('rip:steam-lobby-leave'/);
  assert.match(mainSrc, /ipcMain\.handle\('rip:steam-invite'/);
  assert.match(mainSrc, /ipcMain\.handle\('rip:steam-overlay'/);
  assert.match(mainSrc, /ipcMain\.handle\('rip:steam-profile'/);
  assert.match(mainSrc, /ipcMain\.handle\('rip:steam-stats'/);
  assert.match(mainSrc, /ipcMain\.handle\('rip:open-logs'/);
  assert.match(mainSrc, /setRichPresence\('connect',\s*connect\)/);
  assert.match(mainSrc, /leaveActiveLobby\(\)/);

  const preloadSrc = read('steam/preload.cjs');
  for (const name of [
    'onSteamPersona',
    'onOverlayPause',
    'syncLobby',
    'leaveLobby',
    'inviteFriends',
    'openOverlay',
    'openProfile',
    'syncStats',
    'openLogs',
  ]) {
    assert.ok(preloadSrc.includes(name), `preload.cjs missing ${name}`);
  }
});

test('progress/steam.js: preserves activeRoom on updatePresence, clears on leave, syncs 7 STAT_* keys', () => {
  const prevWin = globalThis.window;
  const presences = [];
  const statsCalls = [];
  globalThis.window = {
    desktop: {
      setRichPresence: (status, code, size, connect) => presences.push({ status, code, size, connect }),
      syncStats: (s) => statsCalls.push(s),
      unlockAchievement: () => {},
      syncAchievements: () => {},
    },
  };
  try {
    setOnlinePresence('room1', 4);
    assert.deepEqual(getActiveRoom(), { code: 'ROOM1', count: 4 });
    assert.equal(presences.at(-1).status, 'In Room ROOM1 (4/20)');
    assert.equal(presences.at(-1).code, 'ROOM1');
    assert.equal(presences.at(-1).size, 4);

    updatePresence({ name: 'battle', foeName: 'Kai' });
    assert.equal(presences.at(-1).status, 'Battling Kai');
    assert.equal(presences.at(-1).code, 'ROOM1', 'activeRoom preserved across screen change');
    assert.equal(presences.at(-1).size, 4);

    clearOnlinePresence();
    assert.equal(getActiveRoom(), null);
    assert.equal(presences.at(-1).code, '');
    assert.equal(presences.at(-1).size, 0);
    assert.equal(presences.at(-1).connect, '');

    const save = open(null);
    save.data.stats.battles = 10;
    save.data.stats.wins = 6;
    save.data.stats.onlineWins = 2;
    save.data.stats.ringOuts = 3;
    save.data.stats.perfectGuards = 5;
    save.data.stats.bestStreak = 4;
    save.data.tour.cities = {
      mexico: { done: 12345 },
      malibu: { done: 0 },
      orem: { done: 67890 },
    };
    const extracted = extractSteamStats(save.data);
    assert.deepEqual(Object.keys(extracted), [...STEAM_STAT_KEYS]);
    assert.deepEqual(extracted, {
      STAT_BATTLES: 10,
      STAT_WINS: 6,
      STAT_ONLINE_WINS: 2,
      STAT_RING_OUTS: 3,
      STAT_PERFECT_GUARDS: 5,
      STAT_BEST_STREAK: 4,
      STAT_STAMPS: 2,
    });

    const off = initSteam({ save, name: 'home' });
    assert.equal(statsCalls.length, 1);
    assert.deepEqual(statsCalls[0], extracted);
    // Unchanged save does not re-send stats
    assert.equal(syncSteamStats(save.data, { force: true }), false);
    assert.equal(statsCalls.length, 1);
    off();
  } finally {
    globalThis.window = prevWin;
  }
});

test('pad.js onPadActivity fires on button press only; phone.js hooks wake, devicechange & statechange', () => {
  resetPadsForTest();
  const seen = [];
  const off = onPadActivity((p) => seen.push(p.index));
  try {
    activePads([makePad({ index: 0, axes: [0.8, 0, 0, 0] })]);
    assert.equal(seen.length, 0, 'stick movement alone should not trigger button activity');

    activePads([makePad({ index: 1, pressed: [0] })]);
    assert.deepEqual(seen, [1]);

    off();
    activePads([makePad({ index: 1, pressed: [1] })]);
    assert.deepEqual(seen, [1], 'unsubscribed listener should not fire');
  } finally {
    off();
    resetPadsForTest();
  }

  const phoneSrc = read('game/js/rip/ui/phone.js');
  assert.match(phoneSrc, /onPadActivity\(/);
  assert.match(phoneSrc, /devicechange/);
  assert.match(phoneSrc, /statechange/);
  assert.match(phoneSrc, /'interrupted'/);
  assert.match(phoneSrc, /'suspended'/);
});

test('input.js & roam/hands.js: overlay pause, hidden visibility, and blur guard', () => {
  withDomGlobals(({ win, doc }) => {
    let overlayCb = null;
    win.desktop = {
      onOverlayPause: (fn) => {
        overlayCb = fn;
        return () => (overlayCb = null);
      },
    };
    const app = { keys: new Set(), pads: () => [], hold: false };
    const bh = new BattleHands(app);
    let rh = null;
    try {
      // Before any input on non-pad, blur must NOT pause
      win.dispatch('blur');
      assert.equal(bh.paused(), false);

      // After input, blur pauses
      win.dispatch('keydown', { code: 'KeyW', repeat: false, preventDefault() {} });
      win.dispatch('blur');
      assert.equal(bh.paused(), true);

      // Document hidden pauses when !hold
      doc.hidden = true;
      doc.dispatch('visibilitychange');
      assert.equal(bh.paused(), true);

      // When app.hold is true, hidden does not pause
      app.hold = true;
      doc.dispatch('visibilitychange');
      assert.equal(bh.paused(), false);
      app.hold = false;
      doc.hidden = false;

      // Overlay pause pauses immediately
      overlayCb();
      assert.equal(bh.paused(), true);
      bh.dispose();
      assert.equal(overlayCb, null, 'dispose unsubscribes overlay listener');

      // Roam hands
      const pressed = [];
      const cv = makeTarget();
      let roamOverlay = null;
      win.desktop.onOverlayPause = (fn) => {
        roamOverlay = fn;
        return () => (roamOverlay = null);
      };
      rh = new RoamHands(
        { R: { r: { domElement: cv } }, pads: () => [], hold: false },
        { view: { turn() {}, spin() {} }, press: (w) => pressed.push(w) },
      );
      doc.hidden = true;
      doc.dispatch('visibilitychange');
      assert.deepEqual(pressed, ['pause']);
      roamOverlay();
      assert.deepEqual(pressed, ['pause', 'pause']);
      rh.dispose();
      assert.equal(roamOverlay, null);
    } finally {
      bh.dispose();
      rh?.dispose();
    }
  });
});

test('social UI & hardening wiring: main.js, screen.js, friends.js, ranked.js, settings.js, README.md', () => {
  const mainJs = read('game/js/rip/main.js');
  assert.ok(mainJs.includes('app.ready = true;'));
  assert.match(mainJs, /syncAccount/);
  assert.match(mainJs, /onJoinRoom/);
  assert.match(mainJs, /onSteamPersona/);

  const screenJs = read('game/js/rip/net/screen.js');
  assert.match(screenJs, /catalogue\.isOffensiveName\?\./);
  assert.match(screenJs, /Pick another name\./);
  assert.match(screenJs, /Steam Friends/);
  assert.match(screenJs, /Invite Steam Friends/);
  assert.match(screenJs, /Copy code/);
  assert.match(screenJs, /Steam Profile/);
  assert.match(screenJs, /Quit to update/);
  assert.match(screenJs, /setOnlinePresence/);
  assert.match(screenJs, /clearOnlinePresence/);
  assert.match(screenJs, /syncLobby/);
  assert.match(screenJs, /leaveLobby/);

  const netFriends = read('game/js/rip/net/friends.js');
  assert.match(netFriends, /steamId/);

  const uiFriends = read('game/js/rip/ui/friends.js');
  assert.match(uiFriends, /'Profile'/);
  assert.match(uiFriends, /Invite Steam Friends/);
  assert.match(uiFriends, /Steam Friends/);
  assert.match(uiFriends, /Recent Players/);
  assert.match(uiFriends, /openProfile/);

  const rankedJs = read('game/js/rip/net/ranked.js');
  assert.match(rankedJs, /Quit to update/);
  assert.match(rankedJs, /Steam Profile/);
  assert.match(rankedJs, /openProfile/);

  const settingsJs = read('game/js/rip/ui/settings.js');
  assert.match(settingsJs, /Steam Achievements/);
  assert.match(settingsJs, /Diagnostics/);
  assert.match(settingsJs, /Open logs/);
  assert.match(settingsJs, /openLogs/);
  assert.match(settingsJs, /Version/);
  assert.match(settingsJs, /rulesHash/);

  const readme = read('steam/steampipe/README.md');
  assert.match(readme, /\+connect_lobby/);
  assert.match(readme, /#Status/);
  for (const k of STEAM_STAT_KEYS) {
    assert.ok(readme.includes(k), `steampipe README missing ${k}`);
  }
});
