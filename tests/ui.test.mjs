import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  COLOURS,
  COLOUR_NAMES,
  CONTROLS,
  PAT,
  SHOUTS,
  STICK,
  TROUBLE,
  surprise,
  trouble,
} from '../game/js/rip/ui/logic.js';
import { PATTERNS, STICKERS } from '../game/js/rip/words.js';
import { contrast, deep, shout } from '../game/js/ui/shout.js';
import { CAST, SIGS } from '../game/js/cast/index.js';
import { checkPaint } from '../game/js/rip/parts/catalogue.js';
import { SHOW } from '../game/js/rip/stage/input.js';
import { open } from '../game/js/rip/progress/save.js';

test('every pattern, sticker and shout has its drawing or words', () => {
  assert.deepEqual(Object.keys(PAT).sort(), [...PATTERNS].sort());
  assert.deepEqual(Object.keys(STICK).sort(), [...STICKERS].sort());
  assert.deepEqual(Object.keys(SHOUTS).sort(), Object.keys(SIGS).sort());
  assert.equal(new Set(COLOUR_NAMES).size, COLOURS.length);
  for (const s of Object.values(SHOUTS)) assert.ok(s.split(' ').length <= 6, s);
});
test('a surprise is always three different colours the save keeps, never the same set twice running', () => {
  const other = { a: '#000000', b: '#000000', c: '#000000', pattern: 'plain', sticker: 'none' };
  let was = '';
  for (let i = 0; i < 300; i++) {
    const p = surprise();
    assert.deepEqual(checkPaint(p, other), p);
    assert.equal(new Set([p.a, p.b, p.c]).size, 3);
    assert.ok([p.a, p.b, p.c].every((c) => COLOURS.includes(c)));
    assert.notEqual([p.a, p.b, p.c].join(), was);
    was = [p.a, p.b, p.c].join();
  }
});
test('painted letters stand out from their backing, for every colour there is', () => {
  const seen = (html, what) => {
    const s = /--s1:([^;"]+)/.exec(html)[1];
    for (const [, a, b, t] of html.matchAll(/--a:([^;]+);--b:([^;]+);[^>]*>([^<]*)</g))
      for (const c of [a, b])
        assert.ok(contrast(c, s) >= 3, `${what}: ${t} ${c} on ${s}, ${contrast(c, s).toFixed(2)}`);
  };
  const all = [
    ...COLOURS,
    ...CAST.map((p) => p.colour),
    '#000000',
    '#ffffff',
    '#ff0000',
    '#00ff00',
    '#0000ff',
    '#808080',
  ];
  for (let i = 0; i < 4096; i += 7) all.push('#' + i.toString(16).padStart(3, '0'));
  for (const c of all)
    for (const d of [deep(c), '#1e1b45', c]) seen(shout('Lord Squid', { color: c, deep: d }), `${c} over ${d}`);
  for (const m of ['good', 'big', 'bad']) seen(shout('Spun out', m), m);
});
test('an I, a 1 and an l are never coloured', () => {
  for (const mood of ['good', 'big', 'bad', { color: '#8a4fe0', deep: deep('#8a4fe0') }])
    for (const name of ['Lord Squid', 'Ring out', 'Lil 11 Illi', 'Big Lunch']) {
      const I = [...shout(name, mood).matchAll(/--a:([^;]+);[^>]*>([^<]*)</g)],
        plain = /--a:([^;]+)/.exec(shout('O', mood))[1];
      for (const [, a, t] of I) if (/[iIl1]/.test(t)) assert.equal(a, plain, `${name}: ${t}`);
    }
});
test('settings show the buttons the battle really reads', () => {
  const verb = {
    'Aim, steer': 'lean',
    'Rip, dash': 'main',
    Block: 'guard',
    Special: 'special',
    'Your own move': 'shout',
  };
  // aiming and leaning are the same keys: one row for both. Nothing the battle reads may be missing
  for (const [what, keys] of Object.entries(SHOW))
    assert.ok(
      CONTROLS.some(([, ...k]) => k.join() === keys.join()),
      what,
    );
  assert.equal(CONTROLS.length, Object.keys(verb).length);
  for (const [name, keys, pad] of CONTROLS) assert.deepEqual([keys, pad], SHOW[verb[name]], name);
});
test('trouble with the save is told, and a broken one is remembered after save.js forgets it', () => {
  const m = new Map([['lil-rippers', '{broken']]),
    S = open({ getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) });
  assert.equal(trouble({ trouble: '' }), '');
  assert.equal(trouble({ trouble: 'full' }), TROUBLE.full);
  assert.equal(trouble({ trouble: 'newer' }), TROUBLE.newer);
  assert.equal(trouble(S), TROUBLE.broken);
  S.touch();
  S.flush();
  assert.equal(S.trouble, '');
  assert.equal(trouble(S), TROUBLE.broken);
  S.close();
});
test('every rule in ui.css stays on our own pages', () => {
  const css = fs
    .readFileSync(new URL('../game/css/rip/ui.css', import.meta.url), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '');
  const at = css.indexOf('.pg.start h2');
  assert.ok(at > 0);
  for (const m of css.slice(at).matchAll(/([^{}]+)\{/g))
    for (const q of m[1].split(/,(?![^()]*\))/).map((s) => s.trim()))
      if (/^[.:]/.test(q)) assert.match(q, /\.(pg|sheet|sets|trouble|stats)\b/, q);
});
