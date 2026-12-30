#!/usr/bin/env node
// Stages game/ into steam/app-stage/game/ for Electron/Steam distribution.
// Strips dead legacy assets, transcodes opening.mp4 -> VP9 opening.webm,
// bakes <meta name="rules">, writes static local/index.js stub and needs.json,
// and runs check-privacy.mjs as a hard gate.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scanDir } from './check-privacy.mjs';
import { buildIcons } from './build-icons.mjs';
import esbuild from 'esbuild';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const steamRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(steamRoot, '..');
const srcGame = path.join(repoRoot, 'game');
const stageDir = path.join(steamRoot, 'app-stage');
const dstGame = path.join(stageDir, 'game');

const DEAD_DATA_FILES = new Set([
  'textures.json',
  'garments.json',
  'crew_teo.json',
  'props.json',
  'crew_you.json',
  'crew_juno.json',
  'crew_guard.json',
  'moves.json',
  'locals.json',
  'moves_locals.json',
]);

const LOCAL_STUB = 'export default [];\n';
// Only our own server brings players together here: the way browsers find each other without it (js/net/meet.js) stays out of the program
const MEET_STUB = `const none = async () => {
  throw Object.assign(new Error('No game server is available right now.'), { status: 503 });
};
export const hello = () => false;
export { none as host, none as join, none as lobby };
export class Post {}
`;
/** on Steam everybody makes their own character, whichever branch this is built from. The save has the name preload.cjs knows */
function ownCharacters(dir) {
  const file = path.join(dir, 'js/rip/edition.js');
  const was = fs.readFileSync(file, 'utf8');
  const now = was.replace(/CAST = \w+/, 'CAST = false').replace(/SAVE = '[^']*'/, "SAVE = 'lil-rippers'");
  if (!/CAST = false,\s*SAVE = 'lil-rippers';/.test(now)) throw new Error('edition.js does not look as expected');
  fs.writeFileSync(file, now, 'utf8');
}

function shouldSkip(relPosix) {
  // Never copy local personal data.
  if (relPosix === 'local' || relPosix.startsWith('local/')) return true;
  // Dead Risky Business data blobs.
  if (relPosix.startsWith('data/')) {
    const rest = relPosix.slice('data/'.length);
    if (!rest.includes('/') && DEAD_DATA_FILES.has(rest)) return true;
  }
  // Dead UI kit page.
  if (relPosix === 'ui/kit.html') return true;
  // Dead legacy CSS outside css/rip/.
  if (relPosix.startsWith('css/') && !relPosix.startsWith('css/rip/') && relPosix.endsWith('.css')) return true;
  // Web-only release updater.
  if (relPosix === 'js/rip/release-update.js') return true;
  // Skip dotfiles.
  if (relPosix.split('/').some((seg) => seg.startsWith('.'))) return true;
  return false;
}

function copyGame(srcDir, dstDir, stats = { copiedBytes: 0, skippedBytes: 0, files: 0, skippedFiles: 0 }) {
  fs.mkdirSync(dstDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcFull = path.join(srcDir, entry.name);
    const dstFull = path.join(dstDir, entry.name);
    const relPosix = path.relative(srcGame, srcFull).replaceAll('\\', '/');
    if (shouldSkip(relPosix)) {
      if (entry.isFile()) {
        stats.skippedBytes += fs.statSync(srcFull).size;
        stats.skippedFiles++;
      } else if (entry.isDirectory()) {
        stats.skippedBytes += dirSize(srcFull);
      }
      continue;
    }
    if (entry.isDirectory()) {
      copyGame(srcFull, dstFull, stats);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcFull, dstFull);
      stats.copiedBytes += fs.statSync(srcFull).size;
      stats.files++;
    }
  }
  return stats;
}

function dirSize(dir) {
  let total = 0;
  if (!fs.existsSync(dir)) return 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) total += dirSize(full);
    else if (entry.isFile()) total += fs.statSync(full).size;
  }
  return total;
}

function family(start, rootReal, seen = new Map()) {
  const inside = (f) => f === rootReal || f.startsWith(rootReal + path.sep);
  const look = (f) => {
    const abs = path.resolve(f);
    if (seen.has(abs)) return;
    seen.set(abs, 'missing');
    if (!inside(abs) || !fs.existsSync(abs)) return;
    const t = fs.readFileSync(abs, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
    seen.set(abs, crypto.createHash('sha1').update(t).digest('hex'));
    const uses = [...t.matchAll(/\b(?:from|import)\s*['"](\.[^'"\n]+\.js)['"]/g)].map((m) =>
      path.join(path.dirname(abs), m[1]),
    );
    uses.forEach(look);
  };
  look(start);
  return seen;
}

function computeRulesHash(gameDir) {
  const rootReal = fs.realpathSync(gameDir);
  const seen = family(path.join(rootReal, 'js/rip/net/room.js'), rootReal);
  const all = [...seen].map(([f, sum]) => `${path.relative(rootReal, f).replaceAll('\\', '/')} ${sum}`).sort();
  return crypto.createHash('sha1').update(all.join('\n')).digest('base64url').slice(0, 12);
}

function computeNeeds(gameDir) {
  const rootReal = fs.realpathSync(gameDir);
  const out = {};
  const screensPath = path.join(rootReal, 'js/rip/screens.js');
  if (!fs.existsSync(screensPath)) return out;
  const text = fs.readFileSync(screensPath, 'utf8');
  const refs = new Set();
  for (const m of text.matchAll(/['"](\.\/[\w./-]+\.js)['"]/g)) {
    const rel = path.relative(rootReal, path.resolve(path.dirname(screensPath), m[1])).replaceAll('\\', '/');
    if (rel.startsWith('js/')) refs.add(rel);
  }
  for (const rel of refs) {
    const seen = family(path.join(rootReal, rel), rootReal);
    out[rel] = [...seen]
      .filter(([, sum]) => sum !== 'missing')
      .map(([q]) => path.relative(rootReal, q).replaceAll('\\', '/'))
      .filter((q) => q.startsWith('js/'));
  }
  return out;
}

function transcodeOpening(videoDir) {
  const mp4 = path.join(videoDir, 'opening.mp4');
  const webm = path.join(videoDir, 'opening.webm');
  if (!fs.existsSync(mp4)) {
    console.log('No video/opening.mp4 found; skipping VP9 transcode.');
    return { savedBytes: 0, transcoded: false };
  }
  const st = fs.statSync(mp4);
  const mp4Size = st.size;
  if (process.env.SKIP_TRANSCODE === '1') {
    console.log('SKIP_TRANSCODE=1 set; leaving opening.mp4 as-is.');
    return { savedBytes: 0, transcoded: false };
  }
  const cacheDir = path.join(steamRoot, 'dist', '.cache');
  const cacheKey = `${mp4Size}-${Math.floor(st.mtimeMs)}-v2`;
  const cached = path.join(cacheDir, `opening-${cacheKey}.webm`);
  if (fs.existsSync(cached) && fs.statSync(cached).size > 0) {
    console.log('Reusing cached VP9 opening.webm...');
    fs.copyFileSync(cached, webm);
    const webmSize = fs.statSync(webm).size;
    fs.unlinkSync(mp4);
    return { savedBytes: mp4Size - webmSize, mp4Size, webmSize, transcoded: true };
  }
  let ffmpegPath;
  try {
    ffmpegPath = require('ffmpeg-static');
  } catch {
    throw new Error('ffmpeg-static is not installed. Run npm.cmd install inside steam/.');
  }
  console.log('Transcoding opening.mp4 -> opening.webm (VP9 constrained VBR ~4.5 Mbps, multi-threaded, video-only)...');
  const res = spawnSync(
    ffmpegPath,
    [
      '-y',
      '-i',
      mp4,
      '-an',
      '-c:v',
      'libvpx-vp9',
      '-deadline',
      'realtime',
      '-cpu-used',
      '7',
      '-threads',
      '6',
      '-row-mt',
      '1',
      '-tile-columns',
      '2',
      '-g',
      '120',
      '-crf',
      '31',
      '-b:v',
      '4500k',
      '-maxrate',
      '6500k',
      '-bufsize',
      '9000k',
      webm,
    ],
    { stdio: 'inherit' },
  );
  if (res.status !== 0) {
    throw new Error(`ffmpeg VP9 transcode failed with exit code ${res.status}`);
  }
  if (!fs.existsSync(webm) || fs.statSync(webm).size === 0) {
    throw new Error('opening.webm missing or empty after transcode');
  }
  fs.mkdirSync(cacheDir, { recursive: true });
  fs.copyFileSync(webm, cached);
  const webmSize = fs.statSync(webm).size;
  fs.unlinkSync(mp4);
  return { savedBytes: mp4Size - webmSize, mp4Size, webmSize, transcoded: true };
}

function main() {
  const beforeBytes = dirSize(srcGame);
  if (fs.existsSync(stageDir)) fs.rmSync(stageDir, { recursive: true, force: true });
  fs.mkdirSync(dstGame, { recursive: true });

  console.log('Copying game/ -> steam/app-stage/game/...');
  const stats = copyGame(srcGame, dstGame);

  // Write clean empty local/index.js stub (19 bytes).
  const localDir = path.join(dstGame, 'local');
  fs.mkdirSync(localDir, { recursive: true });
  fs.writeFileSync(path.join(localDir, 'index.js'), LOCAL_STUB, 'utf8');

  // Transcode opening video to VP9/Opus WebM for stock Electron cross-platform playback.
  const videoStats = transcodeOpening(path.join(dstGame, 'video'));

  ownCharacters(dstGame);
  fs.writeFileSync(path.join(dstGame, 'js/net/meet.js'), MEET_STUB, 'utf8');

  // Bake <meta name="rules"> into staged index.html.
  const indexHtmlPath = path.join(dstGame, 'index.html');
  const rulesHash = computeRulesHash(dstGame);
  let indexHtml = fs.readFileSync(indexHtmlPath, 'utf8');
  if (rulesHash && !/<meta\s+name=["']rules["']/i.test(indexHtml)) {
    indexHtml = indexHtml.replace(/<head[^>]*>/i, (tag) => `${tag}<meta name="rules" content="${rulesHash}">`);
  }
  fs.writeFileSync(indexHtmlPath, indexHtml, 'utf8');

  // Write static needs.json.
  const needs = computeNeeds(dstGame);
  fs.writeFileSync(path.join(dstGame, 'needs.json'), JSON.stringify(needs), 'utf8');

  // Generate multi-OS icons and copy icon.png into app-stage.
  console.log('Building multi-OS icons...');
  const iconInfo = buildIcons({
    iconsDir: path.join(srcGame, 'icons'),
    outDir: path.join(steamRoot, 'build'),
  });
  fs.copyFileSync(iconInfo.pngPath, path.join(stageDir, 'icon.png'));
  console.log(`  Built icon.ico (${iconInfo.icoBytes} B), icon.icns (${iconInfo.icnsBytes} B), icon.png (${iconInfo.pngBytes} B)`);

  // Bundle save.js mergeEnvelopes as CommonJS so app.asar can load it synchronously via require().
  const saveEntry = path.join(srcGame, 'js', 'rip', 'progress', 'save.js');
  const saveBundleOut = path.join(stageDir, 'save-merge.cjs');
  console.log('Bundling save-merge.cjs with esbuild...');
  esbuild.buildSync({
    stdin: {
      contents: `export { mergeEnvelopes } from ${JSON.stringify(saveEntry.replaceAll('\\', '/'))};\n`,
      resolveDir: path.dirname(saveEntry),
      sourcefile: 'save-merge-entry.js',
    },
    outfile: saveBundleOut,
    bundle: true,
    platform: 'node',
    format: 'cjs',
    minify: false,
    logLevel: 'warning',
  });
  const bundleSize = fs.statSync(saveBundleOut).size;
  console.log(`  Bundled save-merge.cjs (${(bundleSize / 1024).toFixed(1)} KB)`);

  // Copy Electron runtime files and config.
  for (const file of ['main.cjs', 'preload.cjs', 'save-host.cjs', 'steam.config.json']) {
    fs.copyFileSync(path.join(steamRoot, file), path.join(stageDir, file));
  }

  const rootPkg = JSON.parse(fs.readFileSync(path.join(steamRoot, 'package.json'), 'utf8'));
  const stagePkg = {
    name: rootPkg.name,
    productName: rootPkg.productName,
    version: rootPkg.version,
    description: rootPkg.description,
    author: rootPkg.author,
    private: true,
    main: 'main.cjs',
    dependencies: rootPkg.dependencies || {},
  };
  fs.writeFileSync(path.join(stageDir, 'package.json'), JSON.stringify(stagePkg, null, 2) + '\n', 'utf8');

  const afterBytes = dirSize(stageDir);
  const mb = (b) => (b / 1e6).toFixed(2) + ' MB';
  console.log(`Staged ${stats.files} files (${stats.skippedFiles} skipped).`);
  console.log(`  Source game/: ${mb(beforeBytes)}`);
  console.log(`  Stripped dead assets: ${mb(stats.skippedBytes)}`);
  if (videoStats.transcoded) {
    console.log(`  Video VP9 transcode: ${mb(videoStats.mp4Size)} -> ${mb(videoStats.webmSize)} (delta ${mb(videoStats.savedBytes)})`);
  }
  console.log(`  Rules hash: ${rulesHash}`);
  console.log(`  Final app-stage/: ${mb(afterBytes)}`);

  // Hard privacy gate.
  console.log('Running privacy scan on steam/app-stage...');
  const { findings } = scanDir(stageDir);
  if (findings.length) {
    console.error(`PRIVACY_FAILED (${findings.length} match${findings.length === 1 ? '' : 'es'}):`);
    for (const f of findings.slice(0, 100)) {
      console.error(`  ${f.file}:${f.line} [${f.match}]`);
    }
    process.exit(1);
  }
  console.log('PRIVACY_CLEAN (0 matches)');
}

main();
