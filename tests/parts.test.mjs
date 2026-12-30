// The catalogue is whole and fair, and nothing from outside gets past check()
import assert from 'node:assert/strict';
import { IDS, LOOK_IDS, PRIZES, RARITY, RIPLORDS, SAMPLES, STATS, blank } from '../game/js/rip/words.js';
import * as C from '../game/js/rip/parts/catalogue.js';
import { ACHIEVEMENTS, wayTo } from '../game/js/rip/progress/achievements.js';
import { DREAMS } from '../game/js/rip/progress/dreams.js';
import { DEEDS } from '../game/js/rip/progress/deeds.js';
import { SECRETS } from '../game/js/rip/secrets/index.js';
import { CITIES, PLACE } from '../game/js/rip/tour/cities.js';
import { COLOURS } from '../game/js/rip/ui/logic.js';
import { KIND } from '../game/js/rip/sim/rules.js';
import { SIGNATURE, SPECIAL } from '../game/js/rip/sim/moves.js';
import { GEAR } from '../game/js/rip/model/gear.js';
import { HEADS } from '../game/js/rip/model/heads.js';
import { open, tidy } from '../game/js/rip/progress/save.js';
import { CAST } from '../game/js/cast/index.js';
const { WORN, LOOKS, PARTS, SPEC_KEYS, check, checkSeat, cleanName, part, specOf, statsOf } = C,
  shown = Object.values(PARTS).flat(),
  bosses = Object.values(WORN).flat().filter((p) => p.boss),
  all = [...shown, ...bosses];

// ---- the catalogue
// 38 creatures and the twelve of the Riplords, 25 parts, 24 more that only one city sells. The crowns of the Riplords are not sold alone
assert.deepEqual([PARTS.core.length, PARTS.core.filter((p) => p.lord).length, shown.length, bosses.length], [50, 12, 99, 12]);
for (const slot in IDS) {
  assert.deepEqual(
    WORN[slot].map((p) => p.id),
    IDS[slot],
  );
  for (const p of WORN[slot]) assert.equal(IDS[slot][p.index], p.id);
  assert.deepEqual(PARTS[slot], WORN[slot].filter((p) => !p.boss));
}
assert.equal(new Set(all.map((p) => p.name)).size, all.length, 'two parts have the same name');
for (const p of all) {
  assert.ok(p.name.split(' ').length <= 2 && p.name.length <= 14, p.name);
  assert.ok(p.line.length > 3 && p.line.length <= 50, `${p.id}: ${p.line}`);
  assert.ok(RARITY.includes(p.rarity) && Number.isInteger(p.price));
  assert.ok(!p.given && (p.boss ? p.price === 0 : p.price > 0), `${p.id} must be paid for`);
  assert.ok(
    p.lock === null || ((p.boss || p.lord) && p.lock === 'riplord') || (p.lock === 'way' && p.step > 0 && p.region !== 'home' && p.way) || ((p.hero || p.hidden) && p.city && p.lock === 'tour' && p.where) || [...ACHIEVEMENTS, ...DEEDS].some((a) => a.id === p.lock), // prettier-ignore
    `${p.id}: nobody can open ${p.lock}`,
  );
  assert.equal(
    p.lock !== null,
    RARITY.indexOf(p.rarity) >= (p.way || p.boss ? 1 : 2),
    `${p.id}: rare parts are earned, others are not`,
  );
  assert.deepEqual(Object.keys(p.stats), STATS.map((s) => s.id)); // prettier-ignore
  assert.equal(Object.values(p.stats).reduce((a, b) => a + b, 0), 0, `${p.id} is no fair trade`); // prettier-ignore
}
// dearer is stranger, not better: no part is as good or better than another one at everything
for (const slot of ['crown', 'core', 'weight', 'tip'])
  for (const a of all)
    for (const b of all)
      // the schnauzer and the cat have the same numbers on purpose
      if (a !== b && a.slot === slot && b.slot === slot && ![a, b].every((p) => ['cat', 'schnauzer'].includes(p.id)))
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
// creatures of the tour live where the tour says, and every city sells two things nobody else has. The museum three: nothing older was left for it
for (const id of CITIES) {
  const of = all.filter((p) => p.city === id);
  assert.deepEqual([part('core', PLACE[id].find).hidden, part('core', PLACE[id].hero).hero], [true, true], id);
  assert.deepEqual(of.filter((p) => p.slot === 'core').map((p) => p.id).sort(), [PLACE[id].find, PLACE[id].hero].sort()); // prettier-ignore
  assert.equal(of.filter((p) => p.slot !== 'core').length, ['met','cincinnati'].includes(id) ? 3 : 2, id);
}
assert.deepEqual(DEEDS.filter((q) => q.creature !== false).map((q) => q.creature || q.id).sort(), all.filter((p) => p.slot === 'core' && DEEDS.some((q) => q.id === p.lock)).map((p) => p.id).sort()); // prettier-ignore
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
  if (!c.lord) for (const k of ['a', 'b', 'c']) assert.ok(COLOURS.includes(c.paint[k]), `${c.id}: ${c.paint[k]} is no colour of the paint box`); // prettier-ignore
}
for (const p of all) assert.notEqual(p.lock, 'later', `${p.id} has an id and no words`);
// what is a Riplord's is good in a battle and over the net, like any part one does not own. Whoever has beaten them can buy their Lil Ripper,
// and its crown comes with it, never alone
// one whose place is not on the map yet may be there already
assert.deepEqual(Object.keys(RIPLORDS).slice(0, CITIES.length + 1), ['alley', ...CITIES]);
for (const [place, q] of Object.entries(RIPLORDS)) {
  const core = part('core', q.core),
    crown = part('crown', q.crown),
    s = open(null),
    mine = s.first('p01', { core: 'cat' });
  assert.equal(core.names[0], core.ripper);
  assert.deepEqual([core.place, crown.place, crown.id, q.crest], [place, place, 'boss_' + place, 'crest_' + place]);
  s.data.coins = 1e6;
  s.data.achievements.riplord = 1;
  for (const p of [core, crown]) {
    assert.ok(!p.given && C.ownable(p.slot, p.id));
    assert.deepEqual([s.why(p.slot, p.id), s.unlocked(p.slot, p.id), s.owned(p.slot, p.id)], [p.lord ? 'locked' : 'unknown', false, 0]);
    assert.ok(!s.buy(p.slot, p.id).ok && !s.gift(p.slot, p.id).ok && !s.fit(mine.id, p.slot, p.id).ok, p.id);
    assert.ok(!ACHIEVEMENTS.some((a) => a.opens.includes(p)), p.id);
  }
  const theirs = checkSeat({ person: 'p01', cord: 'zip', ripper: { ...blank(), name: core.ripper, core: q.core, crown: q.crown, paint: core.paint } }); // prettier-ignore
  assert.deepEqual([theirs.ripper.core, theirs.ripper.crown, theirs.ripper.name, theirs.ripper.paint], [q.core, q.crown, core.ripper, core.paint]); // prettier-ignore
  assert.equal(specOf(theirs.ripper).core, core.index);
  // beaten: for sale, with its name, its colours, its crown on and the weight and the tip of its region
  for (const s of ['weight', 'tip']) assert.equal(part(s, core.brings[s]).region, place);
  const way = wayTo(core, s.data);
  assert.deepEqual([way.line, way.place, core.price, core.rarity], ['Beat the Riplord there', place, 2000, 'legendary']);
  s.data.tour.cities[place] = { been: 1, beat: { [place + '-riplord']: 1 }, found: 0, done: 0 };
  assert.deepEqual([s.why('core', q.core), s.why('crown', q.crown), s.unlocked('crown', q.crown)], ['', 'unknown', false]);
  const { spent } = s.data.stats,
    { ripper: bought } = s.buy('core', q.core);
  assert.deepEqual([s.data.stats.spent - spent, bought.core, bought.crown, bought.name, bought.weight, bought.tip, bought.bond], [2000, q.core, q.crown, core.ripper, core.brings.weight, core.brings.tip, 0]); // prettier-ignore
  assert.deepEqual([bought.paint.a, bought.paint.b, bought.paint.c], [core.paint.a, core.paint.b, core.paint.c]);
  // the crown is a crown like all the others: another one can wear it, it can be improved, and it is still there tomorrow
  // (the bench upgrades it once enough regions are finished: for this one line, all of them are)
  const been = s.data.tour.cities;
  s.data.tour.cities = { alley: { beat: { a: 1, b: 1, c: 1 } }, ...Object.fromEntries(CITIES.map((id) => [id, { beat: { [id + '-riplord']: 1 } }])) };
  assert.ok(s.fit(mine.id, 'crown', q.crown, { swap: true }).ok && s.improve('crown', q.crown).ok === crown.step < 11);
  s.data.tour.cities = been;
  assert.deepEqual([mine.crown, bought.crown, s.owned('crown', q.crown)], [q.crown, 'trio', 1]);
  const kept = tidy(JSON.parse(JSON.stringify(s.data)));
  assert.deepEqual([kept.rippers, kept.owned, kept.steps], [s.data.rippers, s.data.owned, s.data.steps]);
  // a crown nobody bought is not worn, and a crest nobody won
  const d = JSON.parse(JSON.stringify(s.data));
  d.rippers.length = 1;
  d.rippers[0].paint.sticker = q.crest;
  delete d.owned.crown[q.crown];
  const t = tidy(d);
  assert.deepEqual([t.rippers.length, t.rippers[0].crown, t.rippers[0].paint.sticker], [1, 'trio', 'star']);
  assert.ok(!t.owned.crown[q.crown] && !t.owned.core[q.core]);
}
// ---- looks
const looks = Object.values(LOOKS).flat();
assert.deepEqual(
  Object.values(LOOKS).map((l) => l.length),
  [31, 55, 11, 16, 33],
);
for (const slot in LOOKS) {
  assert.deepEqual(
    LOOKS[slot].map((p) => p.id),
    LOOK_IDS[slot],
  );
  assert.equal(new Set(LOOKS[slot].map((p) => p.name)).size, LOOKS[slot].length, slot);
}
for (const p of looks) {
  assert.equal(part(p.slot, p.id), p);
  assert.ok(p.name.length <= 16 && p.line.length > 3 && p.line.length <= 50 && RARITY.includes(p.rarity), p.id);
  // free, sold, or given: a crest, or from a ranked season
  assert.equal(p.price === 0, !!(p.free || p.given), p.id);
  if (p.price) assert.ok(p.price >= 80 && p.price <= 900, p.id);
  assert.equal(!!p.given, p.id.startsWith('crest_') || p.lock === 'ranked', p.id);
  if (p.lock === 'ranked') assert.ok(PRIZES[p.league].some(([least, slot, id]) => least === p.least && slot === p.slot && id === p.id) && wayTo(p, null).line.includes('Power'), p.id); // prettier-ignore
  assert.ok(!p.lock || p.given || ACHIEVEMENTS.some((a) => a.id === p.lock && a.opens.includes(p)), p.id);
}
// every secret opens something that is there, for sale, and opened by nothing else
assert.equal(new Set(SECRETS.map((q) => q.opens.join())).size, SECRETS.length);
for (const q of SECRETS) {
  const p = part(...q.opens);
  assert.ok(p && p.price > 0 && !p.free && p.secret === q.id && p.place === q.place && !p.lock, q.id);
}
// words we never use: the other series, and places nobody has given us
const text = JSON.stringify([all, looks, [...ACHIEVEMENTS, ...DEEDS].map((a) => [a.name, a.line])]).replace(
  /"(id|lock|place|region|secret|sticker)":"[^"]*"|sea (lion|otter)/gi,
  '',
);
const never =
  /\b(bey\w*|bladers?|let it rip|burst\w*|stadiums?|launchers?|bits?|town|streets?|seas?|stairs|square|harbour|alley|summit|kitchen|sofa|table|room)\b/i;
assert.equal(text.match(never)?.[0], undefined);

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
assert.ok(odd / n < 0.08, 'too many stats run off the scale');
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
  assert.deepEqual(Object.keys(r), [
    'id',
    'name',
    'core',
    'crown',
    'weight',
    'tip',
    'steps',
    'paint',
    'bond',
    'wins',
    'losses',
  ]);
  for (const s of ['core', 'crown', 'weight', 'tip']) assert.ok(IDS[s].includes(r[s]));
  assert.ok(typeof r.name === 'string' && r.name.length > 0 && r.name.length <= 64);
  assert.match(r.id, /^[\w-]{1,24}$/);
  for (const k of ['a', 'b', 'c']) assert.match(r.paint[k], /^#[0-9a-f]{6}$/);
  for (const k in LOOK_IDS) assert.ok(LOOK_IDS[k].includes(r.paint[k]), k);
  for (const k of ['bond', 'wins', 'losses']) assert.ok(Number.isInteger(r[k]) && r[k] >= 0);
  assert.deepEqual(Object.keys(r.steps), ['crown', 'weight', 'tip']);
  for (const v of Object.values(r.steps)) assert.ok(Number.isInteger(v) && v >= 0 && v <= 99);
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
    if (r === null && (k === 'paint' || k === 'steps')) continue; // one that throws when it is looked at
    assert.ok(k !== 'core' || v === 'cat' ? r : r === null, `${k}: ${String(typeof v)}`);
    fine(r);
  }
  for (const k of ['a', 'pattern', 'sticker', 'finish', 'trail', 'topper'])
    fine(check({ ...blank(), paint: { ...blank().paint, [k]: v } }));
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
// last, so that everything above is looked at first: each has its rules (sim/) and its shape (model/), nothing plays or looks like another one
const half = (what, f) => all.filter((p) => p.slot !== 'cord' && f(p)).map((p) => what + ' ' + p.id);
assert.deepEqual([
  ...half('no rules:', (p) => (p.slot === 'core' ? !SPECIAL[p.id] || !SIGNATURE[p.id] : !KIND[p.slot][p.id])),
  ...half('no shape:', (p) => (p.slot === 'core' ? !HEADS[p.id] : !GEAR[p.slot][p.id])),
], []); // prettier-ignore
