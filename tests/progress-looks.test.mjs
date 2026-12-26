// Secrets, looks and crests in the save: found is for sale, won is yours, one of each is enough, nothing that is not yours can be put on
import assert from 'node:assert/strict';
import { LOOK_IDS, RIPLORDS, blank } from '../game/js/rip/words.js';
import { LOOKS, WORN, part } from '../game/js/rip/parts/catalogue.js';
import { merge, open, tidy } from '../game/js/rip/progress/save.js';
import { wayOf } from '../game/js/rip/progress/regions.js';
import { wayTo } from '../game/js/rip/progress/achievements.js';
import { SECRETS } from '../game/js/rip/secrets/index.js';
const begin = (store = null) => {
    const s = open(store, { now: () => 77 });
    s.first('p03', { core: 'schnauzer' });
    return s;
  },
  looks = Object.values(LOOKS).flat(),
  same = (s) => assert.deepEqual(tidy(JSON.parse(JSON.stringify(s.data))), s.data);
// everybody starts with the 20 free ones, which are not written down
{
  const s = begin();
  assert.equal(looks.filter((p) => p.free).length, 20);
  for (const p of looks) assert.equal(s.owned(p.slot, p.id), p.free ? 1 : 0, p.id);
  for (const slot in LOOK_IDS) assert.deepEqual(s.data.owned[slot], {});
  for (const p of looks.filter((q) => q.free)) assert.deepEqual([s.why(p.slot, p.id), s.buy(p.slot, p.id).ok, s.gift(p.slot, p.id).why], ['owned', false, 'owned']); // prettier-ignore
}
// every secret: hint first, then for sale, then bought once, then worn by whoever likes
{
  const s = begin();
  s.data.coins = 1e6;
  for (const q of SECRETS) {
    const p = part(...q.opens),
      way = wayTo(p, s.data);
    assert.deepEqual([s.why(...q.opens), s.buy(...q.opens).ok], ['locked', false], q.id);
    assert.deepEqual([way.line, way.name, way.place, way.at], [q.hint, q.name, q.place, null]);
    assert.ok(way.placeName, q.place);
    assert.deepEqual(s.find(q.id), { ok: true, first: true, item: q.opens });
    assert.deepEqual(s.find(q.id), { ok: true, first: false, item: q.opens });
    assert.deepEqual(
      [s.owned(...q.opens), s.unlocked(...q.opens), s.why(...q.opens)],
      [0, true, ''],
      'found is not given',
    );
    const had = s.data.coins;
    assert.ok(s.buy(...q.opens).ok);
    assert.equal(s.data.coins, had - p.price);
    assert.deepEqual([s.buy(...q.opens).why, s.data.coins], ['owned', had - p.price]);
  }
  assert.equal(Object.keys(s.data.finds).length, 64);
  // what no secret opens is for sale at once, except crests and gold
  for (const p of looks.filter((q) => !q.free && !q.secret))
    assert.equal(s.why(p.slot, p.id), p.given || p.id === 'gold' ? 'locked' : '', p.id);
  // every one that is locked says how one gets it
  for (const p of looks)
    if (!begin().unlocked(p.slot, p.id) && !p.free) assert.notEqual(wayTo(p, s.data).line, 'Not here yet', p.id);
  same(s);
  for (const id of ['nope', '', null, undefined, '__proto__', 'constructor', {}]) assert.deepEqual(s.find(id), { ok: false, first: false, item: null }); // prettier-ignore
}
// painting: what is not yours stays as it was, the rest goes on
{
  const s = begin(),
    r = s.active();
  assert.ok(
    s.paint(r.id, { a: '#8fe3cf', pattern: 'dots', topper: 'kettle', finish: 'gold', sticker: 'crest_orem' }).ok,
  );
  assert.deepEqual(r.paint, { ...blank().paint, ...part('core', 'schnauzer').paint, a: '#8fe3cf', pattern: 'dots' });
  s.gift('topper', 'kettle');
  s.paint(r.id, { topper: 'kettle', trail: 'snow' });
  assert.deepEqual([r.paint.topper, r.paint.trail], ['kettle', 'none']);
  s.data.coins = part('core', 'crab').price;
  const two = s.buy('core', 'crab').ripper;
  s.paint(two.id, { topper: 'kettle' });
  assert.equal(two.paint.topper, 'kettle', 'one is enough for all');
  same(s);
  // and nobody brings one along at the very beginning
  const q = open(null);
  assert.equal(q.first('p01', { core: 'gull', paint: { ...blank().paint, sticker: 'crest_alley', topper: 'crown' } }).paint.topper, 'none'); // prettier-ignore
  assert.equal(q.active().paint.sticker, part('core', 'gull').paint.sticker);
  // smuggled into the text of a save
  const d = JSON.parse(JSON.stringify(s.data));
  d.rippers[0].paint.finish = 'gold';
  d.owned.trail = { snow: 7, none: 3, lol: 1 };
  const t = tidy(d);
  assert.deepEqual(
    [t.rippers[0].paint.finish, t.rippers[0].paint.topper, t.owned.trail],
    ['clay', 'kettle', { snow: 1 }],
  );
}
// crests: won, given, once. Never sold, however rich and whatever one has achieved
{
  const s = begin();
  s.data.coins = 1e6;
  s.data.achievements.riplord = s.data.achievements.tour = 1;
  for (const [place, { crest }] of Object.entries(RIPLORDS)) {
    assert.deepEqual([s.why('sticker', crest), s.buy('sticker', crest).ok, wayTo(part('sticker', crest), s.data).place], ['locked', false, place]); // prettier-ignore
    assert.ok(s.gift('sticker', crest).ok);
    assert.deepEqual(
      [s.owned('sticker', crest), s.gift('sticker', crest).why, s.why('sticker', crest)],
      [1, 'owned', 'owned'],
    );
  }
  s.paint(s.data.active, { sticker: 'crest_leshan' });
  assert.equal(s.active().paint.sticker, 'crest_leshan');
  for (const p of [...WORN.core.filter((q) => q.lord), ...WORN.crown.filter((q) => q.boss)]) assert.deepEqual([s.gift(p.slot, p.id).why, s.buy(p.slot, p.id).why], ['unknown', p.lord ? 'locked' : 'unknown'], p.id); // prettier-ignore
  same(s);
}
// five of a gather: any order, twice is once, the fifth finds
{
  const s = begin();
  assert.deepEqual(s.bit('alley.caps', 2), { ok: true, have: 1, n: 5, mask: 4, first: false, item: null });
  assert.deepEqual(wayTo(part('pattern', 'waves'), s.data).at, [1, 5]);
  s.bit('alley.caps', 2);
  for (const i of [0, 4, 1]) s.bit('alley.caps', i);
  assert.equal(s.data.finds['alley.caps'], undefined);
  assert.deepEqual(s.bit('alley.caps', 3), {
    ok: true,
    have: 5,
    n: 5,
    mask: 31,
    first: true,
    item: ['pattern', 'waves'],
  });
  assert.equal(s.bit('alley.caps', 3).first, false);
  for (const [id, i] of [['alley.caps', 5], ['alley.caps', -1], ['alley.caps', '1'], ['alley.roof', 1], ['nope', 1]]) assert.equal(s.bit(id, i).ok, false); // prettier-ignore
  assert.deepEqual([s.data.finds, s.data.bits], [{ 'alley.caps': 77 }, { 'alley.caps': 31 }]);
  same(s);
}
// bests: a course is quick
{
  const s = begin();
  assert.deepEqual(s.best('alley.run'), { best: 0, first: false, better: false });
  assert.deepEqual(s.best('alley.run', 31.4), { best: 31.4, first: true, better: true });
  assert.deepEqual(
    [s.best('alley.run', 40).best, s.best('alley.run', 29).best, s.best('alley.run').best],
    [31.4, 29, 29],
  );
  for (const v of [NaN, -1, 0, Infinity, '9']) assert.equal(s.best('alley.run', v).best, 29);
  assert.equal(s.best('alley.yoyo', 8).best, 0);
  assert.equal(s.best('nope', 3).best, 0);
  same(s);
}
// Retired activities have no journal or shop gate, even in a new save.
{
  const s = begin();
  assert.ok(!SECRETS.some(q => q.kind === 'game'));
  for (const [slot, item] of [
    ['sticker', 'sock'], ...['kettle', 'icecream', 'bone', 'snorkel', 'teaglass',
      'marshmallow', 'teapot', 'camera', 'sailboat', 'umbrella'].map(id => ['topper', id]),
  ]) {
    assert.equal(part(slot, item).secret, undefined);
    assert.equal(s.unlocked(slot, item), true);
  }
  assert.equal(s.find('alley.yoyo').ok, false);
  const old = structuredClone(s.data);
  old.finds = { 'alley.roof': 3, 'alley.yoyo': 7, 'unknown.game': 4 };
  old.bests['leshan.tea@2'] = 5;
  old.owned.topper.kettle = 1;
  const d = tidy(old);
  assert.deepEqual(d.finds, { 'alley.roof': 3, 'alley.yoyo': 7 });
  assert.equal(d.owned.topper.kettle, 1);
  assert.equal(d.bests['leshan.tea@2'], 5);
  assert.ok(wayOf(part('tip', 'rubber'), d).open, 'do not relock a previously earned regional part');
}
// Revised layouts get new bests without losing previous records or unlocks.
{
  const s = begin();
  s.data.bests['cuando.reeds'] = 7;
  assert.equal(s.best('cuando.reeds').best, 0, 'a short former route cannot set the target for the new crossing');
  assert.equal(s.best('cuando.reeds', 33).first, true);
  assert.equal(s.data.bests['cuando.reeds'], 7);
  const base = tidy(s.data), a = structuredClone(base), b = structuredClone(base);
  a.bests['cuando.reeds@2'] = 31;
  b.bests['cuando.reeds@2'] = 30;
  assert.equal(tidy(merge(base, a, b)).bests['cuando.reeds@2'], 30);
}
// two tabs: both keep what they found, picked up, ran and bought
{
  const base = tidy(begin().data),
    a = structuredClone(base),
    b = structuredClone(base);
  Object.assign(a, {
    finds: { 'alley.roof': 5 },
    bits: { 'alley.caps': 3 },
    bests: { 'alley.run': 30, 'alley.yoyo': 4 },
  });
  Object.assign(b, { finds: { 'alley.roof': 9, 'home.nook': 2 }, bits: { 'alley.caps': 9 }, bests: { 'alley.run': 25, 'alley.yoyo': 2 } }); // prettier-ignore
  a.owned.topper = { party: 1, crown: 1 };
  b.owned.topper = { party: 1 };
  const m = tidy(merge(base, a, b));
  assert.deepEqual([m.finds, m.bits, m.bests, m.owned.topper], [{ 'alley.roof': 9, 'home.nook': 2 }, { 'alley.caps': 11 }, { 'alley.run': 25, 'alley.yoyo': 4 }, { party: 1, crown: 1 }]); // prettier-ignore
}
// rubbish
for (const x of [
  { finds: 5, bits: [], bests: 'x' },
  { finds: { nope: 1, __proto__: 1 }, bits: { 'alley.roof': 3, 'alley.caps': 'x' }, bests: { 'alley.run': -3 } },
]) {
  // prettier-ignore
  const t = tidy(x);
  assert.deepEqual([t.finds, t.bits, t.bests], [{}, {}, {}]);
}
console.log('looks and secrets: fine');
