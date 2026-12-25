// The catalogue is whole and fair, and nothing from outside gets past check()
import assert from 'node:assert/strict';
import { IDS, PATTERNS, RARITY, SAMPLES, STATS, STICKERS, blank } from '../game/js/rip/words.js';
import * as C from '../game/js/rip/parts/catalogue.js';
import { ACHIEVEMENTS } from '../game/js/rip/progress/achievements.js';
import { DREAMS } from '../game/js/rip/progress/dreams.js';
import { DEEDS } from '../game/js/rip/progress/deeds.js';
import { CITIES, PLACE } from '../game/js/rip/tour/cities.js';
import { COLOURS } from '../game/js/rip/ui/logic.js';
import { KIND } from '../game/js/rip/sim/rules.js';
import { GEAR } from '../game/js/rip/model/gear.js';
import { HEADS } from '../game/js/rip/model/heads.js';
import { open } from '../game/js/rip/progress/save.js';
import { CAST } from '../game/js/cast/index.js';
const { PARTS, SPEC_KEYS, check, checkSeat, cleanName, part, specOf, statsOf } = C,
  shown = Object.values(PARTS).flat(),
  all = [...shown, ...C.COMING]; // also those whose id is not in words.js yet

// ---- the catalogue
// 24 creatures, 25 parts, 8 more that only one city sells
assert.equal(all.length, 57);
assert.equal(all.filter((p) => p.slot === 'core').length, 24);
for (const slot in IDS) assert.deepEqual(PARTS[slot].map((p) => p.id), IDS[slot]); // prettier-ignore
assert.equal(new Set(all.map((p) => p.name)).size, all.length, 'two parts have the same name');
for (const p of all) {
  assert.ok(p.name.split(' ').length <= 2 && p.name.length <= 14, p.name);
  assert.ok(p.line.length > 3 && p.line.length <= 50, `${p.id}: ${p.line}`);
  assert.ok(RARITY.includes(p.rarity) && Number.isInteger(p.price));
  assert.equal(p.price === 0, !!p.given, `${p.id}: only what is given has no price`);
  assert.ok(
    p.lock === null || (p.given && p.city && p.lock === 'tour' && p.where) || [...ACHIEVEMENTS, ...DEEDS].some((a) => a.id === p.lock), // prettier-ignore
    `${p.id}: nobody can open ${p.lock}`,
  );
  assert.equal(
    p.lock !== null || !!p.city,
    RARITY.indexOf(p.rarity) >= 2,
    `${p.id}: rare parts are earned, others are not`,
  );
  assert.deepEqual(Object.keys(p.stats), STATS.map((s) => s.id)); // prettier-ignore
  assert.equal(Object.values(p.stats).reduce((a, b) => a + b, 0), 0, `${p.id} is no fair trade`); // prettier-ignore
}
// dearer is stranger, not better: no part is as good or better than another one at everything
for (const slot of ['crown', 'core', 'weight', 'tip'])
  for (const a of all)
    for (const b of all)
      if (a !== b && a.slot === slot && b.slot === slot)
        assert.ok(
          STATS.some(({ id }) => a.stats[id] < b.stats[id]),
          `${a.id} beats ${b.id} at everything`,
        );
for (const k of ['power', 'window']) {
  assert.ok(
    PARTS.cord.every((c) => c[k] > 0),
    k,
  );
  assert.ok(new Set(PARTS.cord.map((c) => c[k])).size > 1, 'the shop shows the difference');
}
// creatures of the tour live where the tour says, and every city sells two things nobody else has
for (const id of CITIES) {
  const of = all.filter((p) => p.city === id);
  assert.deepEqual(of.filter((p) => p.slot === 'core').map((p) => p.id).sort(), [PLACE[id].find, PLACE[id].hero].sort()); // prettier-ignore
  assert.equal(of.filter((p) => p.slot !== 'core').length, 2, id);
}
assert.deepEqual(DEEDS.map((q) => q.id), all.filter((p) => p.given && !p.city).map((p) => p.id)); // prettier-ignore
for (const c of all.filter((p) => p.slot === 'core')) {
  for (const k of ['trait', 'special', 'signature']) assert.ok(c[k].id && c[k].name && c[k].line, `${c.id} ${k}`);
  assert.ok(DREAMS[c.dream.id] && c.dream.need > 0 && c.dream.line);
  for (const k of ['happy', 'lost', 'polished', 'hungry', 'bond']) {
    assert.ok(c.lines[k].length >= 2, `${c.id} ${k}`);
    assert.equal(new Set(c.lines[k]).size, c.lines[k].length);
    for (const l of c.lines[k]) assert.ok(l.split(/\s+/).length <= 5, `too long: ${l}`);
  }
  for (const n of c.names) assert.equal(cleanName(n), n);
  assert.deepEqual(C.checkPaint(c.paint), c.paint);
  for (const k of ['a', 'b', 'c']) assert.ok(COLOURS.includes(c.paint[k]), `${c.id}: ${c.paint[k]} is no colour of the paint box`); // prettier-ignore
}
// whatever one can have is whole: words, rules and a shape. What is still coming cannot be bought, given or put on
for (const p of shown) {
  assert.notEqual(p.lock, 'later', `${p.id} has an id and no words`);
  assert.ok(p.slot === 'core' ? HEADS[p.id] : KIND[p.slot][p.id] && GEAR[p.slot][p.id], `${p.id} is only half there`);
}
{
  const s = open(null);
  s.first('p01', { core: 'cat' });
  s.data.coins = 1e6;
  for (const { slot, id } of C.COMING) {
    assert.ok(!s.buy(slot, id).ok && !s.gift(slot, id).ok && !part(slot, id), id);
    assert.notEqual(check({ ...blank(), [slot]: id })?.[slot], id);
    assert.ok(!ACHIEVEMENTS.some((a) => a.id === id || a.opens.some((p) => p.id === id)), id);
  }
}
// words we never use: the other series, and places nobody has given us
const text = JSON.stringify([all, [...ACHIEVEMENTS, ...DEEDS].map((a) => [a.name, a.line])]).replace(
  /"(id|lock)":"[^"]*"|sea lion/gi,
  '',
);
const never =
  /\b(bey\w*|bladers?|let it rip|burst\w*|stadiums?|launchers?|bits?|town|streets?|seas?|stairs|square|harbour|alley|summit|kitchen|sofa|table|room)\b/i;
assert.equal(text.match(never), null);

// ---- stats and spec
const spans = STATS.map(() => [99, 0]);
let odd = 0,
  n = 0;
for (const core of IDS.core) for (const crown of IDS.crown) for (const weight of IDS.weight) for (const tip of IDS.tip) {
  const r = { ...blank(), core, crown, weight, tip },
    s = Object.values(statsOf(r));
  n++;
  if (s.some((v) => v === 5 || v === 95)) odd++;
  s.forEach((v, i) => ((spans[i][0] = Math.min(spans[i][0], v)), (spans[i][1] = Math.max(spans[i][1], v))));
  const spec = specOf(r, { person: 'p05', cord: 'zip' });
  assert.deepEqual(Object.keys(spec), SPEC_KEYS);
  for (const k of SPEC_KEYS) assert.ok(Number.isInteger(spec[k]) && spec[k] >= 0 && spec[k] <= 95, k);
} // prettier-ignore
console.log(`${n} Lil Rippers, ${odd} touch an end of a stat. Spans: ${STATS.map((s, i) => `${s.id} ${spans[i].join('..')}`).join(', ')}`); // prettier-ignore
assert.ok(odd / n < 0.05, 'too many stats run off the scale');
assert.equal(specOf(SAMPLES[2], {}).bond, 4);
assert.equal(specOf(null).core, 0);
assert.equal(specOf(blank(), { person: CAST[3], cord: 'nope' }).cord, 0);
assert.equal(specOf(blank(), { person: 'p04' }).shout, C.SHOUTS.indexOf(CAST[3].sig));

// ---- check
for (const r of SAMPLES) {
  const c = check(r);
  assert.deepEqual(Object.keys(c).sort(), Object.keys(blank()).sort());
  assert.deepEqual(c, r);
  assert.deepEqual(check(JSON.parse(JSON.stringify(c))), c);
  assert.notEqual(c.paint, r.paint);
}
const NASTY = [undefined, null, 0, -1, NaN, Infinity, 1e308, '', 'cat', 'x'.repeat(1e5), '__proto__', 'constructor', 'toString', 'length', [], ['cat'], {}, { length: 3 }, true, Symbol('a'), 10n, () => 'cat', new Date(), new Map(), Object.create(null), JSON.parse('{"__proto__":{"core":"cat"}}'), { toString: () => 'cat', valueOf: () => 5 }, { toString() { throw new Error('no') } }, new Proxy({}, { get() { throw new Error('no') }, getOwnPropertyDescriptor() { throw new Error('no') } })]; // prettier-ignore
const fine = (r) => {
  if (r === null) return;
  assert.deepEqual(Object.keys(r), ['id', 'name', 'core', 'crown', 'weight', 'tip', 'paint', 'bond', 'wins', 'losses']);
  for (const s of ['core', 'crown', 'weight', 'tip']) assert.ok(IDS[s].includes(r[s]));
  assert.ok(typeof r.name === 'string' && r.name.length > 0 && r.name.length <= 64);
  assert.match(r.id, /^[\w-]{1,24}$/);
  for (const k of ['a', 'b', 'c']) assert.match(r.paint[k], /^#[0-9a-f]{6}$/);
  assert.ok(PATTERNS.includes(r.paint.pattern) && STICKERS.includes(r.paint.sticker));
  for (const k of ['bond', 'wins', 'losses']) assert.ok(Number.isInteger(r[k]) && r[k] >= 0);
  assert.equal(Object.getPrototypeOf(r), Object.prototype);
  for (const v of Object.values(specOf(r, {}))) assert.ok(Number.isFinite(v));
};
for (const v of NASTY) {
  fine(check(v));
  assert.equal(checkSeat(v), null);
  assert.equal(part('crown', v), undefined);
  assert.equal(part(v, 'trio'), undefined);
  assert.equal(typeof cleanName(v), 'string');
  specOf(v, { person: typeof v === 'object' ? 'p01' : v, cord: v });
  statsOf({ ...blank(), crown: v });
  for (const k of Object.keys(blank())) {
    const r = check({ ...blank(), [k]: v });
    if (r === null && k === 'paint') continue; // one that throws when it is looked at
    assert.ok(k !== 'core' || v === 'cat' ? r : r === null, `${k}: ${String(typeof v)}`);
    fine(r);
  }
  for (const k of ['a', 'pattern', 'sticker']) fine(check({ ...blank(), paint: { ...blank().paint, [k]: v } }));
  const s = checkSeat({ person: v, ripper: blank(), cord: v, name: v });
  assert.ok(CAST.some((p) => p.id === s.person) && IDS.cord.includes(s.cord) && s.name);
}
assert.equal(check(Object.create({ core: 'cat' })), null, 'inherited fields do not count');
assert.equal(check({ ...blank(), evil: 1 }).evil, undefined);
assert.equal({}.core, undefined);

// ---- names
for (const [from, to] of [
  ['  Pickle  ', 'Pickle'],
  ['a\u0000b\u202ec\u200bd\ne', 'abcd e'],
  ['1234567890123456789', '1234567890123456'],
  ['ねこ大将', 'ねこ大将'],
  ['Жужа', 'Жужа'],
  ['قطة', 'قطة'],
  ['👨‍👩‍👧‍👦🦀', '👨‍👩‍👧‍👦🦀'],
  ['<b>&"', '<b>&"'],
  ['\u3164\u200b \u2800', ''],
  ['\ud800x', '\ufffdx'],
])
  assert.equal(cleanName(from), to);
assert.ok(cleanName('Z' + '\u0301'.repeat(300)).length <= 5);
assert.ok(cleanName('👨‍👩‍👧‍👦'.repeat(40)).length <= 64);
const twice = cleanName('  é\u0301\u0301\u0301\u0301 ' + 'क्ष'.repeat(30));
assert.equal(cleanName(twice), twice);
console.log('parts: fine');
