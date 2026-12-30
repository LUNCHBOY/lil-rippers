import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CITIES, TEST } from '../game/js/rip/tour/cities.js';
import { rules } from '../game/js/rip/tour/rules.js';
import { open } from '../game/js/rip/progress/save.js';
import { regionTrack } from '../game/js/rip/fx/music.js';

const read = (rel) => fs.readFileSync(new URL('../' + rel, import.meta.url), 'utf8');

// 1. The rules themselves keep a place shut. That all are open for now is tour/everywhere.js
{
  assert.equal(TEST.all, false);
  const s = open(null);
  s.first('p03', { core: 'schnauzer' });
  const T = rules(s, () => null, { stands: new Set(CITIES), ready: () => true });
  assert.equal(T.status('mexico'), 'shut');
  assert.equal(T.status('marseille'), 'shut');
}

// 3. Passport 11-city angles never produce undefineddeg and scrollIntoView is guarded
{
  const p = read('game/js/rip/tour/passport.js');
  assert.match(p, /ANGLES\s*=\s*\[([^\]]+)\]/);
  assert.match(p, /ANGLES\[i\s*%\s*ANGLES\.length\]\s*\+\s*'deg'/);
  assert.doesNotMatch(p, /\[-7,\s*5,\s*-3,\s*4,\s*-6,\s*8,\s*-4,\s*6,\s*-5\]\[i\]/);
  assert.match(p, /pages\.scrollHeight\s*>\s*pages\.clientHeight\s*\+\s*2/);
  const m = p.match(/ANGLES\s*=\s*(\[[^\]]+\])/);
  const angles = JSON.parse(m[1]);
  for (let i = 0; i < CITIES.length; i++) {
    const deg = angles[i % angles.length] + 'deg';
    assert.match(deg, /^-?\d+deg$/);
  }
  const css = read('game/css/rip/tour.css');
  assert.match(css, /\.ttabs button\{flex:1 1 0;min-height:0;/);
  assert.match(css, /:where\(\.tpass\) \.nine\{[^}]*gap:1\.4em \.4em/);
}

// 4. Title screen: Play -> with everybody, Play offline and Ranked & rooms, Quit desktop-only
{
  const t = read('game/js/rip/ui/title.js');
  assert.match(t, /first\s*=\s*btn\('Play',\s*together,\s*'\.hot\.big'\)/);
  assert.match(t, /btn\('Play offline',\s*offline\)/);
  assert.match(t, /btn\('Ranked & rooms',\s*online\)/);
  assert.match(t, /desktop\s*\?\s*btn\('Quit'/);
  assert.match(t, /Quit Lil Rippers\?/);
  assert.match(t, /save\(\)\.flush\?\.\(\)/);
  assert.match(t, /window\.desktop\?\.quit\?\.\(\)/);
}

// 5. Settings: Old progress hidden unless window.rip?.dev, desktop controls present
{
  const st = read('game/js/rip/ui/settings.js');
  assert.match(st, /window\.rip\?\.dev\s*\?\s*row\('Old progress'/);
  assert.match(st, /loud\('Master',\s*'master'/);
  assert.match(st, /flip\('Mute in background',\s*'muteBlur',\s*true\)/);
  assert.match(st, /choice\('Picture',\s*'picture'/);
  assert.doesNotMatch(st, /'Resolution'/); // the picture always has every point of the screen
  assert.match(st, /desktop\s*\?\s*choice\('Window',\s*'windowMode'/);
}

// 6. index.html uses local vendor three.js and guards .phone against desktop/Deck
{
  const html = read('game/index.html');
  assert.match(html, /"three":"\.\/vendor\/three\.module\.min\.js"/);
  assert.doesNotMatch(html, /cdn\.jsdelivr\.net/);
  assert.match(html, /!window\.desktop\?\.isDesktop/);
  assert.match(html, /Math\.min\(screen\.width,\s*screen\.height\)\s*<\s*820/);
}

// 7. input.js only defaults to touch on .phone
{
  const inp = read('game/js/rip/stage/input.js');
  assert.match(inp, /classList\.contains\('phone'\)\s*\?\s*'touch'\s*:\s*'keys'/);
}

// 8. Sailport has its own music track (not starter cruise)
{
  const track = regionTrack('sailport');
  assert.notEqual(track, 'cruise');
  assert.ok(fs.statSync(new URL(`../game/audio/${track}.mp3`, import.meta.url)).size > 0);
}

// 9. Maker updates load_ copy, tracks photoUsed, closes vision, uses preset names & Deck skip focus
{
  const mk = read('game/js/rip/maker/maker.js');
  assert.doesNotMatch(mk, /Check your connection and try again/);
  assert.match(mk, /closeVision/);
  assert.match(mk, /PRESET_NAMES/);
  assert.match(mk, /window\.desktop\?\.isSteamDeck\s*\?\s*skip\s*:\s*up/);
  assert.match(mk, /showGamepadTextInput/);
}

console.log('steam-ux ok');
