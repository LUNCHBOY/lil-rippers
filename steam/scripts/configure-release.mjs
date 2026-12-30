#!/usr/bin/env node
// Release cutover & preflight verification CLI for Lil Rippers Steam builds.
//
// Usage:
//   node scripts/configure-release.mjs --app-id <int> [--server-url <https://...>]
//   node scripts/configure-release.mjs --server-url <https://...>
//   node scripts/configure-release.mjs --check [--strict]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scanDir } from './check-privacy.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const steamRoot = path.resolve(__dirname, '..');
const configPath = path.join(steamRoot, 'steam.config.json');
const builderPath = path.join(steamRoot, 'electron-builder.json');
const steampipeDir = path.join(steamRoot, 'steampipe');
const buildDir = path.join(steamRoot, 'build');
const stageDir = path.join(steamRoot, 'app-stage');
const steamworksDist = path.join(steamRoot, 'node_modules', 'steamworks.js', 'dist');

const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function parseArgs(argv) {
  const opts = { check: false, strict: false, appId: null, serverUrl: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--check') opts.check = true;
    else if (a === '--strict') opts.strict = true;
    else if (a === '--app-id' && i + 1 < argv.length) {
      const val = Number(argv[++i]);
      if (!Number.isInteger(val) || val <= 0) {
        throw new Error(`Invalid --app-id value: ${argv[i]}`);
      }
      opts.appId = val;
    } else if (a.startsWith('--app-id=')) {
      const val = Number(a.slice('--app-id='.length));
      if (!Number.isInteger(val) || val <= 0) {
        throw new Error(`Invalid --app-id value: ${a}`);
      }
      opts.appId = val;
    } else if (a === '--server-url' && i + 1 < argv.length) {
      opts.serverUrl = String(argv[++i]).trim();
    } else if (a.startsWith('--server-url=')) {
      opts.serverUrl = a.slice('--server-url='.length).trim();
    } else {
      throw new Error(`Unknown argument: ${a}`);
    }
  }
  return opts;
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function renderAppBuildVdf(appId, winDepot, linuxDepot, macDepot) {
  return `"AppBuild"
{
\t"AppID" "${appId}"
\t"Desc" "Lil Rippers Desktop Build"
\t"BuildOutput" "..\\dist\\steampipe-output"
\t"ContentRoot" "..\\dist"
\t"SetLive" ""
\t"Preview" "0"
\t"Local" ""
\t"Depots"
\t{
\t\t"${winDepot}" "depot_win64.vdf"
\t\t"${linuxDepot}" "depot_linux64.vdf"
\t\t"${macDepot}" "depot_macos.vdf"
\t}
}
`;
}

function renderWinDepotVdf(depotId) {
  return `"DepotBuildConfig"
{
\t"DepotID" "${depotId}"
\t"ContentRoot" "..\\dist\\win-unpacked"
\t"FileMapping"
\t{
\t\t"LocalPath" "*"
\t\t"DepotPath" "."
\t\t"recursive" "1"
\t}
\t"FileExclusion" "*.pdb"
}
`;
}

function renderLinuxDepotVdf(depotId) {
  return `"DepotBuildConfig"
{
\t"DepotID" "${depotId}"
\t"ContentRoot" "..\\dist\\linux-unpacked"
\t"FileMapping"
\t{
\t\t"LocalPath" "*"
\t\t"DepotPath" "."
\t\t"recursive" "1"
\t}
\t"FileExclusion" "*.pdb"
}
`;
}

function renderMacDepotVdf(depotId) {
  return `"DepotBuildConfig"
{
\t"DepotID" "${depotId}"
\t"ContentRoot" "..\\dist"
\t"FileMapping"
\t{
\t\t"LocalPath" "mac-universal\\Lil Rippers.app\\*"
\t\t"DepotPath" "Lil Rippers.app"
\t\t"recursive" "1"
\t}
\t"FileExclusion" "*.pdb"
}
`;
}

function configureRelease(opts) {
  const cfg = fs.existsSync(configPath)
    ? readJson(configPath)
    : { appId: 480, serverUrl: '', title: 'Lil Rippers' };

  const updated = [];
  if (opts.appId !== null) {
    cfg.appId = opts.appId;
    updated.push(`appId=${opts.appId}`);
  }
  if (opts.serverUrl !== null) {
    if (opts.serverUrl && !/^https:\/\//i.test(opts.serverUrl)) {
      throw new Error(`--server-url must start with https:// (got "${opts.serverUrl}")`);
    }
    cfg.serverUrl = opts.serverUrl;
    updated.push(`serverUrl=${opts.serverUrl || '(empty)'}`);
  }

  fs.writeFileSync(configPath, JSON.stringify(cfg, null, 2) + '\n', 'utf8');
  console.log(`Updated ${path.relative(steamRoot, configPath)}: ${updated.join(', ')}`);

  if (opts.appId !== null) {
    const appId = opts.appId;
    const winDepot = appId + 1;
    const linuxDepot = appId + 2;
    const macDepot = appId + 3;
    fs.mkdirSync(steampipeDir, { recursive: true });

    const files = [
      [`app_build_${appId}.vdf`, renderAppBuildVdf(appId, winDepot, linuxDepot, macDepot)],
      ['depot_win64.vdf', renderWinDepotVdf(winDepot)],
      ['depot_linux64.vdf', renderLinuxDepotVdf(linuxDepot)],
      ['depot_macos.vdf', renderMacDepotVdf(macDepot)],
    ];
    for (const [name, content] of files) {
      const target = path.join(steampipeDir, name);
      fs.writeFileSync(target, content, 'utf8');
      console.log(`Wrote steampipe/${name}`);
    }
    if (appId !== 480 && fs.existsSync(path.join(steampipeDir, 'app_build_480.vdf'))) {
      console.log('Note: steampipe/app_build_480.vdf left intact (Spacewar reference).');
    }
  }
}

function verifyIco(filePath) {
  if (!fs.existsSync(filePath)) return 'missing';
  const buf = fs.readFileSync(filePath);
  if (buf.length < 22) return 'too small';
  const reserved = buf.readUInt16LE(0);
  const type = buf.readUInt16LE(2);
  const count = buf.readUInt16LE(4);
  if (reserved !== 0 || type !== 1 || count < 1) {
    return `invalid header (reserved=${reserved}, type=${type}, count=${count})`;
  }
  const sizes = [];
  for (let i = 0; i < count; i++) {
    const off = 6 + i * 16;
    const w = buf[off] === 0 ? 256 : buf[off];
    const h = buf[off + 1] === 0 ? 256 : buf[off + 1];
    const bytes = buf.readUInt32LE(off + 8);
    const dataOff = buf.readUInt32LE(off + 12);
    if (dataOff + bytes > buf.length) return `truncated frame ${i}`;
    if (!buf.subarray(dataOff, dataOff + 8).equals(PNG_SIG)) return `frame ${i} is not PNG`;
    sizes.push(`${w}x${h}`);
  }
  return { ok: true, detail: `${count} PNG frames (${sizes.join(', ')})` };
}

function verifyIcns(filePath) {
  if (!fs.existsSync(filePath)) return 'missing';
  const buf = fs.readFileSync(filePath);
  if (buf.length < 16) return 'too small';
  const magic = buf.subarray(0, 4).toString('ascii');
  const totalLen = buf.readUInt32BE(4);
  if (magic !== 'icns') return `invalid magic "${magic}"`;
  if (totalLen !== buf.length) return `length mismatch header=${totalLen} file=${buf.length}`;
  const blocks = [];
  let off = 8;
  while (off + 8 <= buf.length) {
    const type = buf.subarray(off, off + 4).toString('ascii');
    const len = buf.readUInt32BE(off + 4);
    if (len < 16 || off + len > buf.length) return `invalid block ${type} len=${len}`;
    const pngOff = off + 8;
    if (!buf.subarray(pngOff, pngOff + 8).equals(PNG_SIG)) return `block ${type} is not PNG`;
    const w = buf.readUInt32BE(pngOff + 16);
    const h = buf.readUInt32BE(pngOff + 20);
    blocks.push(`${type}:${w}x${h}`);
    off += len;
  }
  if (off !== buf.length) return `trailing bytes (${buf.length - off})`;
  return { ok: true, detail: `${blocks.length} blocks (${blocks.join(', ')})` };
}

function verifyPng(filePath) {
  if (!fs.existsSync(filePath)) return 'missing';
  const buf = fs.readFileSync(filePath);
  if (buf.length < 33 || !buf.subarray(0, 8).equals(PNG_SIG)) return 'invalid PNG signature';
  const w = buf.readUInt32BE(16);
  const h = buf.readUInt32BE(20);
  if (w !== 512 || h !== 512) return `expected 512x512, got ${w}x${h}`;
  return { ok: true, detail: `${w}x${h} (${buf.length} bytes)` };
}

function runCheck(strict) {
  let failures = 0;
  const pass = (label, detail = '') => console.log(`[OK]   ${label}${detail ? ` — ${detail}` : ''}`);
  const fail = (label, detail = '') => {
    failures++;
    console.error(`[FAIL] ${label}${detail ? ` — ${detail}` : ''}`);
  };
  const warn = (label, detail = '') => console.warn(`[WARN] ${label}${detail ? ` — ${detail}` : ''}`);

  // 1. electron-builder.json
  if (!fs.existsSync(builderPath)) {
    fail('electron-builder.json', 'missing');
  } else {
    const eb = readJson(builderPath);
    if (eb.asar === true) pass('electron-builder asar', 'true');
    else fail('electron-builder asar', `expected true, got ${eb.asar}`);

    if (eb.win?.icon) pass('win.icon', eb.win.icon);
    else fail('win.icon', 'missing');

    if (eb.linux?.icon) pass('linux.icon', eb.linux.icon);
    else fail('linux.icon', 'missing');

    if (eb.mac?.icon) pass('mac.icon', eb.mac.icon);
    else fail('mac.icon', 'missing');

    const entPath = eb.mac?.entitlements ? path.join(steamRoot, eb.mac.entitlements) : '';
    if (entPath && fs.existsSync(entPath)) pass('mac.entitlements', eb.mac.entitlements);
    else fail('mac.entitlements', `missing (${eb.mac?.entitlements || 'unset'})`);

    if (eb.mac?.extendInfo?.NSCameraUsageDescription) {
      pass('mac.extendInfo.NSCameraUsageDescription', 'present');
    } else {
      fail('mac.extendInfo.NSCameraUsageDescription', 'missing');
    }
  }

  // 2. Icons
  const icoRes = verifyIco(path.join(buildDir, 'icon.ico'));
  if (typeof icoRes === 'object' && icoRes.ok) pass('build/icon.ico', icoRes.detail);
  else fail('build/icon.ico', icoRes);

  const icnsRes = verifyIcns(path.join(buildDir, 'icon.icns'));
  if (typeof icnsRes === 'object' && icnsRes.ok) pass('build/icon.icns', icnsRes.detail);
  else fail('build/icon.icns', icnsRes);

  const pngRes = verifyPng(path.join(buildDir, 'icon.png'));
  if (typeof pngRes === 'object' && pngRes.ok) pass('build/icon.png', pngRes.detail);
  else fail('build/icon.png', pngRes);

  // 3. Privacy scan on app-stage (if present)
  if (fs.existsSync(stageDir)) {
    const { findings } = scanDir(stageDir);
    if (findings.length === 0) pass('privacy scan (app-stage)', '0 matches');
    else fail('privacy scan (app-stage)', `${findings.length} match(es)`);
  } else {
    warn('privacy scan (app-stage)', 'app-stage/ not present yet (run npm run stage)');
  }

  // 4. steamworks.js native binaries
  const expectedBins = [
    ['win64', 'steamworksjs.win32-x64-msvc.node'],
    ['win64', 'steam_api64.dll'],
    ['linux64', 'steamworksjs.linux-x64-gnu.node'],
    ['linux64', 'libsteam_api.so'],
    ['osx', 'steamworksjs.darwin-arm64.node'],
    ['osx', 'steamworksjs.darwin-x64.node'],
    ['osx', 'libsteam_api.dylib'],
  ];
  for (const [sub, file] of expectedBins) {
    const full = path.join(steamworksDist, sub, file);
    if (fs.existsSync(full)) pass(`steamworks.js ${sub}/${file}`, `${fs.statSync(full).size} bytes`);
    else fail(`steamworks.js ${sub}/${file}`, 'missing');
  }

  // 5. steam.config.json
  const cfg = fs.existsSync(configPath) ? readJson(configPath) : { appId: 480, serverUrl: '' };
  console.log(`\nConfig: appId=${cfg.appId}, serverUrl=${cfg.serverUrl ? cfg.serverUrl : '(empty)'}`);
  if (strict) {
    if (cfg.appId === 480) fail('strict appId', 'still set to Spacewar test appId 480');
    if (!cfg.serverUrl) fail('strict serverUrl', 'empty');
  } else {
    if (cfg.appId === 480) warn('appId', 'using Spacewar test appId 480 (pass --strict for release gate)');
    if (!cfg.serverUrl) warn('serverUrl', 'empty (local/offline mode; pass --strict for release gate)');
  }

  if (failures > 0) {
    console.error(`\nPREFLIGHT_FAILED (${failures} failure${failures === 1 ? '' : 's'})`);
    process.exit(1);
  }
  console.log('\nPREFLIGHT_OK');
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const hasConfigEdit = opts.appId !== null || opts.serverUrl !== null;
  if (!hasConfigEdit && !opts.check) {
    console.log('Usage:');
    console.log('  node scripts/configure-release.mjs --app-id <int> [--server-url <https://...>]');
    console.log('  node scripts/configure-release.mjs --check [--strict]');
    process.exit(1);
  }
  if (hasConfigEdit) configureRelease(opts);
  if (opts.check) runCheck(opts.strict);
}

main();
