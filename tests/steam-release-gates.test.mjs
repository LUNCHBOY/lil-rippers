// Gate D — Commercial Steam Release Gates
// Strict static & runtime checks for zero external CDN/relay leaks, local vendor three.js,
// app.ready marker, git cleanliness for game/local/*, progression/save integrity, and 1:1 Steam achievements.
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { ok, over } from './net-kit.mjs';
import { CITIES, TEST } from '../game/js/rip/tour/cities.js';
import { rules } from '../game/js/rip/tour/rules.js';
import { open } from '../game/js/rip/progress/save.js';
import { ACHIEVEMENTS } from '../game/js/rip/progress/achievements.js';
import { STEAM_ACHIEVEMENTS, STEAM_ACHIEVEMENT_LIST, toSteamAchievementId } from '../game/js/rip/progress/steam.js';

const repoRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const read = (rel) => fs.readFileSync(path.join(repoRoot, rel), 'utf8');

function walkJs(relDir) {
  const full = path.join(repoRoot, relDir);
  if (!fs.existsSync(full)) return [];
  const out = [];
  for (const entry of fs.readdirSync(full, { withFileTypes: true })) {
    const r = path.posix.join(relDir, entry.name);
    if (entry.isDirectory()) out.push(...walkJs(r));
    else if (/\.(js|mjs|html|css)$/i.test(entry.name)) out.push(r);
  }
  return out;
}

// 1. Static scan: zero external cdn.jsdelivr.net, unpkg.com, trystero, or trycloudflare references
const FORBIDDEN = [
  { re: /cdn\.jsdelivr\.net/i, label: 'cdn.jsdelivr.net' },
  { re: /unpkg\.com/i, label: 'unpkg.com' },
  { re: /trystero/i, label: 'trystero' },
  { re: /trycloudflare/i, label: 'trycloudflare' },
];
// net/meet.js is for browsers only: stage.mjs puts an empty one into the program
const scanTargets = ['game/index.html', ...walkJs('game/js/rip'), ...walkJs('game/js/net')].filter((f) => !f.endsWith('js/net/meet.js'));
ok(read('steam/scripts/stage.mjs').includes("'js/net/meet.js'), MEET_STUB"), 'stage.mjs leaves js/net/meet.js out of the program');
ok(read('steam/scripts/stage.mjs').includes('ownCharacters(dstGame)'), 'stage.mjs builds the edition without finished characters');
const hits = [];
for (const rel of scanTargets) {
  const text = read(rel);
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // Flag ALL occurrences (including comments/strings) so auditor sees the exact truth!
    for (const f of FORBIDDEN) {
      if (f.re.test(line)) {
        hits.push({ file: rel, line: i + 1, match: f.label, text: line.trim().slice(0, 120) });
      }
    }
  }
}
if (hits.length) {
  console.log('[FINDING] Forbidden external references found:');
  for (const h of hits) console.log(`  ${h.file}:${h.line} [${h.match}] ${h.text}`);
}
ok(hits.length === 0, `zero cdn.jsdelivr.net/unpkg.com/trystero/trycloudflare refs in index.html, rip/, net/ (found ${hits.length})`);

// 2. Local vendored Three.js exists and is referenced by game/index.html
const threeMod = path.join(repoRoot, 'game/vendor/three.module.min.js');
const threeCore = path.join(repoRoot, 'game/vendor/three.core.js');
ok(fs.existsSync(threeMod) && fs.statSync(threeMod).size > 100000, 'game/vendor/three.module.min.js exists and non-empty');
ok(fs.existsSync(threeCore) && fs.statSync(threeCore).size > 100000, 'game/vendor/three.core.js exists and non-empty');
const html = read('game/index.html');
ok(html.includes('./vendor/three.module.min.js'), 'game/index.html importmap references local ./vendor/three.module.min.js');

// 3. Literal `app.ready = true;` in game/js/rip/main.js
const mainJs = read('game/js/rip/main.js');
ok(mainJs.includes('app.ready = true;'), 'game/js/rip/main.js contains literal "app.ready = true;"');

// 4. Zero game/local/* files tracked in git
const trackedLocal = execSync('git ls-files game/local', { cwd: repoRoot, encoding: 'utf8' }).trim();
ok(trackedLocal === '', `zero game/local/* files tracked in git (found: ${trackedLocal || 'none'})`);

// 5. Progression & Tour integrity
ok(TEST.all === false, `TEST.all === false (got ${TEST.all})`);
const freshSave = open(null);
freshSave.first('p01', { core: 'schnauzer' });
const T = rules(freshSave, () => null, { stands: new Set(CITIES), ready: () => true });
for (const city of ['orem', 'cincinnati', 'sailport']) {
  ok(T.status(city) === 'shut', `${city} starts "shut" on fresh save (got ${T.status(city)})`);
}

// 6. settings.js hides Old progress unless dev
const settingsJs = read('game/js/rip/ui/settings.js');
ok(/window\.rip\?\.dev\s*\?\s*row\('Old progress'/.test(settingsJs), 'settings.js hides "Old progress" unless window.rip?.dev');

// 7. All 36 ACHIEVEMENTS map 1:1 in progress/steam.js
ok(ACHIEVEMENTS.length === 36, `expected 36 ACHIEVEMENTS (got ${ACHIEVEMENTS.length})`);
ok(Object.keys(STEAM_ACHIEVEMENTS).length === 36 && STEAM_ACHIEVEMENT_LIST.length === 36, 'steam.js maps all 36 achievements');
let mapOk = true;
for (const a of ACHIEVEMENTS) {
  if (STEAM_ACHIEVEMENTS[a.id] !== toSteamAchievementId(a.id) || STEAM_ACHIEVEMENTS[a.id] !== `ACH_${a.id.toUpperCase()}`) {
    mapOk = false;
    console.log(`  mismatch: ${a.id} -> ${STEAM_ACHIEVEMENTS[a.id]}`);
  }
}
ok(mapOk, 'all 36 ACHIEVEMENTS map 1:1 in progress/steam.js');

// 8. Check for any external http(s) URLs in game/index.html or active JS files
const htmlExt = [...html.matchAll(/(?:src|href)=["'](https?:\/\/[^"']+)["']/gi)].map((m) => m[1]);
ok(htmlExt.length === 0, `zero external src/href URLs in game/index.html (found: ${htmlExt.join(', ') || 'none'})`);

// 9. Check vision/onnxruntime local offline assets if referenced
const makerFiles = walkJs('game/js/rip/maker');
const cdnMaker = [];
for (const rel of makerFiles) {
  const txt = read(rel);
  for (const m of txt.matchAll(/https?:\/\/[^\s'"`]+/g)) {
    if (!/127\.0\.0\.1|localhost|github\.com\/|example/i.test(m[0])) cdnMaker.push(`${rel}: ${m[0]}`);
  }
}
if (cdnMaker.length) console.log('[FINDING] External URLs in maker/:', cdnMaker);
ok(cdnMaker.length === 0, `zero unexpected external URLs in game/js/rip/maker/ (found ${cdnMaker.length})`);

over();
