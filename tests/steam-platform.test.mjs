// Verification suite for Steam Platform & Desktop Runtime (Workstream 2).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

import { ACHIEVEMENTS } from '../game/js/rip/progress/achievements.js';
import {
  STEAM_ACHIEVEMENTS,
  STEAM_ACHIEVEMENT_LIST,
  toSteamAchievementId,
  initSteam,
  updatePresence,
  setOnlinePresence,
} from '../game/js/rip/progress/steam.js';
import { KEY, PAY, VERSION, fresh, mergeEnvelopes, open } from '../game/js/rip/progress/save.js';
import { scanDir } from '../steam/scripts/check-privacy.mjs';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const { createSaveHost } = require('../steam/save-host.cjs');

const makeTempDir = (prefix) => fs.mkdtempSync(path.join(os.tmpdir(), prefix));

const tests = [];
const test = (name, fn) => tests.push([name, fn]);

// 1. Atomic disk save + save.json.bak corruption recovery
test('save-host: atomic writes, backup rotation, and corruption recovery', async () => {
  const dir = makeTempDir('rip-savehost-');
  try {
    const cloudStore = new Map();
    const mockSteam = {
      cloud: {
        fileExists: (n) => cloudStore.has(n),
        readFile: (n) => cloudStore.get(n) || null,
        writeFile: (n, buf) => cloudStore.set(n, Buffer.from(buf)),
      },
    };
    const host = createSaveHost({
      baseDir: dir,
      accountId: '76561198000000001',
      steamClient: mockSteam,
      saveModulePath: path.join(repoRoot, 'game/js/rip/progress/save.js'),
    });

    const env1 = JSON.stringify({ v: VERSION, at: 1000, by: 'pc', data: { ...fresh(), coins: 100 } });
    const env2 = JSON.stringify({ v: VERSION, at: 2000, by: 'pc', data: { ...fresh(), coins: 250 } });
    host.setItem(KEY, env1);
    host.setItem(KEY, env2);
    host.setItem(`${KEY}-aside-1`, 'backup-slot-1');
    assert.equal(host.getItem(KEY), env2, 'synchronous read cache reflects latest write immediately');
    assert.equal(await host.flush(), true, 'flush resolves true');

    // Disk and backup should both be valid and rotated.
    const onDisk = JSON.parse(fs.readFileSync(host.savePath, 'utf8'));
    const onBak = JSON.parse(fs.readFileSync(host.backupPath, 'utf8'));
    assert.equal(onDisk.data.coins, 250);
    assert.equal(onBak.data.coins, 100);
    assert.equal(JSON.parse(cloudStore.get('save.json').toString('utf8')).data.coins, 250);
    assert.equal(fs.readFileSync(path.join(host.saveDir, 'aside-1.json'), 'utf8'), 'backup-slot-1');

    // Simulate crash corruption in save.json.
    fs.writeFileSync(host.savePath, '{"v":2,"data":{"coins":TRUNCAT', 'utf8');
    const recovered = createSaveHost({ baseDir: dir, accountId: '76561198000000001', saveKey: KEY });
    assert.equal(recovered.recoveredFromBackup, true, 'should flag backup recovery');
    assert.equal(JSON.parse(recovered.getItem(KEY)).data.coins, 100, 'should recover valid backup coins');
    assert.equal(JSON.parse(fs.readFileSync(recovered.savePath, 'utf8')).data.coins, 100, 'should restore save.json');
    assert.equal(recovered.getItem(`${KEY}-aside-1`), 'backup-slot-1', 'should reload aside-1.json');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// 2. mergeEnvelopes 3-way conflict resolution (no lost progress, no double-paid coins)
test('save.js: mergeEnvelopes merges progress without double-paying milestones', () => {
  const notoday = ACHIEVEMENTS.find((a) => a.id === 'notoday');
  const clean = ACHIEVEMENTS.find((a) => a.id === 'clean');
  const hair = ACHIEVEMENTS.find((a) => a.id === 'hair');
  assert.ok(notoday && clean && hair);

  const aData = fresh();
  aData.achievements.notoday = 100;
  aData.achievements.clean = 120;
  aData.finds['alley.roof'] = 110;
  aData.coins = notoday.reward + clean.reward + PAY.secret;
  aData.stats.earned = aData.coins;
  aData.settings.picture = 'full';

  const bData = fresh();
  bData.achievements.notoday = 105;
  bData.achievements.hair = 130;
  bData.finds['alley.roof'] = 115;
  bData.coins = notoday.reward + hair.reward + PAY.secret;
  bData.stats.earned = bData.coins;
  bData.settings.picture = 'light';

  const aText = JSON.stringify({ v: VERSION, at: 1000, by: 'pc', data: aData });
  const bText = JSON.stringify({ v: VERSION, at: 2000, by: 'deck', data: bData });

  const mergedText = mergeEnvelopes(aText, bText);
  const merged = JSON.parse(mergedText);
  assert.equal(merged.v, VERSION);
  assert.ok(merged.data.achievements.notoday, 'shared achievement preserved');
  assert.ok(merged.data.achievements.clean, 'disk achievement preserved');
  assert.ok(merged.data.achievements.hair, 'cloud achievement preserved');
  assert.ok(merged.data.finds['alley.roof'], 'shared secret preserved');
  const expectedCoins = notoday.reward + clean.reward + hair.reward + PAY.secret;
  assert.equal(merged.data.coins, expectedCoins, 'shared achievement and secret paid only once');
  assert.equal(merged.data.stats.earned, expectedCoins, 'earned stat matches deduplicated milestone pay');
  assert.equal(merged.data.settings.picture, 'full', 'local disk settings win on conflict');

  // Identical saves must not double coins or stats.
  const sameMerged = JSON.parse(mergeEnvelopes(aText, aText));
  assert.equal(sameMerged.data.coins, aData.coins);
  assert.equal(sameMerged.data.stats.earned, aData.stats.earned);

  // Corrupted side falls back cleanly to valid side.
  assert.equal(JSON.parse(mergeEnvelopes('NOT JSON', bText)).data.achievements.hair, 130);
  assert.equal(JSON.parse(mergeEnvelopes(aText, null)).data.achievements.clean, 120);

  // Newer schema version is never downgraded.
  const newerText = JSON.stringify({ v: VERSION + 1, at: 5000, by: 'future', data: fresh() });
  assert.equal(JSON.parse(mergeEnvelopes(aText, newerText)).v, VERSION + 1);
});

// 3. save-host syncCloud integration using save.js mergeEnvelopes
test('save-host: syncCloud merges disk and Steam Cloud cleanly', async () => {
  const dir = makeTempDir('rip-cloud-');
  try {
    const aData = fresh();
    aData.achievements.notoday = 100;
    aData.coins = 30;
    aData.stats.earned = 30;

    const bData = fresh();
    bData.achievements.notoday = 100;
    bData.achievements.clean = 200;
    bData.coins = 80;
    bData.stats.earned = 80;

    const cloudStore = new Map([['save.json', Buffer.from(JSON.stringify({ v: VERSION, at: 2000, by: 'deck', data: bData }))]]);
    const mockSteam = {
      cloud: {
        fileExists: (n) => cloudStore.has(n),
        readFile: (n) => cloudStore.get(n) || null,
        writeFile: (n, buf) => cloudStore.set(n, Buffer.from(buf)),
      },
    };
    const host = createSaveHost({
      baseDir: dir,
      accountId: 'sync-test',
      steamClient: mockSteam,
      saveModulePath: path.join(repoRoot, 'game/js/rip/progress/save.js'),
    });
    host.setItem(KEY, JSON.stringify({ v: VERSION, at: 1000, by: 'pc', data: aData }));
    await host.flush();
    // Overwrite cloud back to bData to simulate offline divergence before boot sync.
    cloudStore.set('save.json', Buffer.from(JSON.stringify({ v: VERSION, at: 2000, by: 'deck', data: bData })));

    const res = await host.syncCloud();
    assert.equal(res.changed, true);
    assert.equal(res.source, 'merged');
    const finalData = JSON.parse(host.getItem(KEY)).data;
    assert.ok(finalData.achievements.notoday && finalData.achievements.clean);
    assert.equal(finalData.coins, 80, 'notoday reward is not double-paid on cloud merge');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// 4. 1:1 mapping of ALL ACHIEVEMENTS in steam.js + bridge behavior
test('steam.js: maps all achievements 1:1 and bridges unlocks/presence', () => {
  assert.equal(ACHIEVEMENTS.length, 36, 'expected 36 in-game achievements');
  assert.equal(Object.keys(STEAM_ACHIEVEMENTS).length, ACHIEVEMENTS.length);
  assert.equal(STEAM_ACHIEVEMENT_LIST.length, ACHIEVEMENTS.length);
  assert.equal(STEAM_ACHIEVEMENTS.champion, 'ACH_CHAMPION');
  for (const a of ACHIEVEMENTS) {
    assert.equal(STEAM_ACHIEVEMENTS[a.id], toSteamAchievementId(a.id));
    assert.equal(STEAM_ACHIEVEMENTS[a.id], `ACH_${a.id.toUpperCase()}`);
  }

  // No-ops cleanly without window.desktop.
  const prevWin = globalThis.window;
  globalThis.window = undefined;
  assert.doesNotThrow(() => {
    const off = initSteam({});
    off();
    updatePresence({ name: 'home' });
    setOnlinePresence('ABCD', 2);
  });

  // With mock window.desktop.
  const unlocked = [];
  const synced = [];
  const presences = [];
  globalThis.window = {
    desktop: {
      unlockAchievement: (id) => unlocked.push(id),
      syncAchievements: (d) => synced.push(d),
      setRichPresence: (status, code, size) => presences.push({ status, code, size }),
    },
  };
  try {
    const save = open(null);
    save.data.achievements.notoday = 123;
    const off = initSteam({ save, name: 'home', place: { name: 'Home' } });
    assert.equal(synced.length, 1);
    assert.equal(synced[0].notoday, 123);
    assert.equal(presences.at(-1).status, 'At Home');

    save.data.achievements.champion = 456;
    save.touch('battle');
    assert.deepEqual(unlocked, ['ACH_CHAMPION'], 'only newly earned achievement sent');

    updatePresence({ name: 'roam', place: { name: 'Seattle' } });
    assert.equal(presences.at(-1).status, 'Exploring Seattle');

    updatePresence({ name: 'battle', foeName: 'Teo' });
    assert.equal(presences.at(-1).status, 'Battling Teo');

    updatePresence({ name: 'ranked' });
    assert.equal(presences.at(-1).status, 'Ranked Match');

    setOnlinePresence('abcd', 5);
    assert.deepEqual(presences.at(-1), { status: 'In Room ABCD (5/20)', code: 'ABCD', size: 5 });
    off();
  } finally {
    globalThis.window = prevWin;
  }
});

// 5. tuning.js production localStorage guard
test('tuning.js: blocks localStorage override in production app:// origin', () => {
  const tuningUrl = pathToFileURL(path.join(repoRoot, 'game/js/tuning.js')).href;
  const runProbe = (locExpr) => {
    const script = `
      const mem = new Map([['risky-tuning', JSON.stringify({ physics: { speed: 999 } })]]);
      globalThis.localStorage = {
        getItem: (k) => mem.get(k) ?? null,
        setItem: (k, v) => mem.set(k, String(v)),
      };
      globalThis.location = ${locExpr};
      const { define, T, set, keep } = await import(${JSON.stringify(tuningUrl)});
      define('physics', 'Physics', { speed: [10, 1, 1000, 'Speed'] });
      const initial = T.physics.speed;
      set('physics.speed', 42);
      keep();
      console.log(JSON.stringify({ initial, kept: mem.get('risky-tuning') }));
    `;
    const r = spawnSync(process.execPath, ['--input-type=module', '-e', script], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    return JSON.parse(r.stdout.trim());
  };

  const prod = runProbe("{ hostname: 'game', search: '' }");
  assert.equal(prod.initial, 10, 'production app:// must ignore localStorage tuning');
  assert.equal(JSON.parse(prod.kept).physics.speed, 999, 'production keep() must not write overrides');

  const local = runProbe("{ hostname: 'localhost', search: '' }");
  assert.equal(local.initial, 999, 'localhost must allow localStorage tuning');

  const devFlag = runProbe("{ hostname: 'example.com', search: '?dev=1' }");
  assert.equal(devFlag.initial, 999, '?dev must allow localStorage tuning');
});

// 6. check-privacy.mjs scanning and whitelist
test('check-privacy.mjs: catches leaks, whitelists only vision/NOTICE.txt @gmail', () => {
  const dir = makeTempDir('rip-privacy-');
  try {
    fs.mkdirSync(path.join(dir, 'vision'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'clean.js'), 'export const ok = 42;\n', 'utf8');
    fs.writeFileSync(path.join(dir, 'vision/NOTICE.txt'), 'Author <someone@gmail.com>\n', 'utf8');
    assert.equal(scanDir(dir).findings.length, 0, 'clean dir + whitelisted NOTICE.txt @gmail should pass');

    fs.writeFileSync(path.join(dir, 'bad.js'), 'const p = "C:\\\\Users\\\\alice\\\\file";\n', 'utf8');
    fs.writeFileSync(path.join(dir, 'leak.txt'), 'ghp_1234567890abcdef and foo@gmail.com\n', 'utf8');
    const bad = scanDir(dir).findings;
    assert.ok(bad.length >= 2, 'must catch private path and token');

    // Verify our own deliverables contain zero privacy leaks (ignore the scanner's own regex definition and build output dirs).
    const steamFindings = scanDir(path.join(repoRoot, 'steam')).findings.filter(
      (f) => f.file !== 'scripts/check-privacy.mjs' && !f.file.startsWith('dist/') && !f.file.startsWith('app-stage/'),
    );
    assert.equal(steamFindings.length, 0, 'steam/ must be privacy clean: ' + JSON.stringify(steamFindings));
    assert.equal(scanDir(path.join(repoRoot, 'game/vendor')).findings.length, 0, 'game/vendor/ must be privacy clean');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// 7. Vendored three@0.187.0 exists and parses as ESM
test('vendor: three@0.187.0 parses cleanly with REVISION 187', async () => {
  const modPath = path.join(repoRoot, 'game/vendor/three.module.min.js');
  const corePath = path.join(repoRoot, 'game/vendor/three.core.js');
  const licPath = path.join(repoRoot, 'game/vendor/LICENSE-three.txt');
  assert.ok(fs.existsSync(modPath) && fs.existsSync(corePath) && fs.existsSync(licPath));
  const THREE = await import(pathToFileURL(modPath).href);
  assert.equal(THREE.REVISION, '187');
});

// 8. Packaging config, multi-OS icons, macOS entitlements, and release preflight
test('packaging: electron-builder.json, icons, macOS entitlements, and preflight', () => {
  const cfgPath = path.join(repoRoot, 'steam/electron-builder.json');
  const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  assert.equal(cfg.asar, true, 'electron-builder must enable asar');
  assert.ok(cfg.win?.icon, 'win.icon must be set');
  assert.ok(cfg.linux?.icon, 'linux.icon must be set');
  assert.ok(cfg.mac?.icon, 'mac.icon must be set');
  assert.ok(cfg.mac?.entitlements, 'mac.entitlements must be set');
  assert.ok(cfg.mac?.extendInfo?.NSCameraUsageDescription, 'mac.extendInfo.NSCameraUsageDescription must be set');
  assert.ok(Array.isArray(cfg.asarUnpack), 'asarUnpack must be an array');
  assert.ok(
    cfg.asarUnpack.some((p) => p.includes('steamworks.js')),
    'asarUnpack must cover steamworks.js',
  );
  assert.ok(
    cfg.asarUnpack.includes('game/video/**'),
    'asarUnpack must cover game/video/**',
  );
  assert.ok(
    cfg.asarUnpack.includes('game/vision/**/*.wasm'),
    'asarUnpack must cover game/vision/**/*.wasm',
  );

  // steam/build/icon.ico: header 00 00 01 00, >=6 entries
  const icoBuf = fs.readFileSync(path.join(repoRoot, 'steam/build/icon.ico'));
  assert.ok(icoBuf.length >= 6, 'icon.ico too small');
  assert.equal(icoBuf[0], 0x00);
  assert.equal(icoBuf[1], 0x00);
  assert.equal(icoBuf[2], 0x01);
  assert.equal(icoBuf[3], 0x00);
  const icoCount = icoBuf.readUInt16LE(4);
  assert.ok(icoCount >= 6, `icon.ico must have >=6 entries, got ${icoCount}`);

  // steam/build/icon.icns: 'icns' magic
  const icnsBuf = fs.readFileSync(path.join(repoRoot, 'steam/build/icon.icns'));
  assert.ok(icnsBuf.length >= 8, 'icon.icns too small');
  assert.equal(icnsBuf.subarray(0, 4).toString('ascii'), 'icns', 'icon.icns must start with icns magic');

  // steam/build/icon.png: PNG magic and 512x512 IHDR
  const pngBuf = fs.readFileSync(path.join(repoRoot, 'steam/build/icon.png'));
  const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.ok(pngBuf.length >= 24, 'icon.png too small');
  assert.ok(pngBuf.subarray(0, 8).equals(pngMagic), 'icon.png must start with PNG magic');
  assert.equal(pngBuf.readUInt32BE(16), 512, 'icon.png width must be 512');
  assert.equal(pngBuf.readUInt32BE(20), 512, 'icon.png height must be 512');

  // steam/build/entitlements.mac.plist required keys
  const plist = fs.readFileSync(path.join(repoRoot, 'steam/build/entitlements.mac.plist'), 'utf8');
  for (const key of [
    'allow-jit',
    'allow-unsigned-executable-memory',
    'disable-library-validation',
    'device.camera',
  ]) {
    assert.ok(plist.includes(key), `entitlements.mac.plist missing ${key}`);
  }

  // configure-release.mjs --check exits 0 and reports PREFLIGHT_OK
  const res = spawnSync(process.execPath, [path.join(repoRoot, 'steam/scripts/configure-release.mjs'), '--check'], {
    cwd: repoRoot,
    encoding: 'utf8',
  });
  assert.equal(res.status, 0, `configure-release.mjs --check failed:\n${res.stdout}\n${res.stderr}`);
  assert.ok(res.stdout.includes('PREFLIGHT_OK'), `expected PREFLIGHT_OK in output:\n${res.stdout}`);
});

let failed = 0;
for (const [name, fn] of tests) {
  try {
    await fn();
    console.log(`ok   ${name}`);
  } catch (err) {
    failed++;
    console.error(`FAIL ${name}\n${err?.stack || err}`);
  }
}
console.log(failed ? `${failed} of ${tests.length} failed` : `all ${tests.length} passed`);
process.exit(failed ? 1 : 0);
