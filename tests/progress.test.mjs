// The save: rules, rewards, broken data, old and future data, two tabs, writing late
import assert from 'node:assert/strict';
import { BOND, IDS, bondLevel } from '../game/js/rip/words.js';
import { LOOKS, PARTS, SHOUTS, check, part } from '../game/js/rip/parts/catalogue.js';
import { KEY, PAY, VERSION, fresh, merge, open, tidy } from '../game/js/rip/progress/save.js';
import { ACHIEVEMENTS, wayTo } from '../game/js/rip/progress/achievements.js';
import { CITIES } from '../game/js/rip/tour/cities.js';
import { CUPS } from '../game/js/rip/cup/cups.js';

const shop = (init = {}) => {
  const m = new Map(Object.entries(init)),
    s = { m, writes: 0, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => (s.writes++, void m.set(k, String(v))), removeItem: (k) => void m.delete(k) }; // prettier-ignore
  return s;
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms)),
  begin = (store, core = 'cat') => {
    const s = open(store);
    s.first('p03', { core, name: ' Mochi ' });
    return s;
  },
  won = (s, o = {}, stats = {}) => ({ me: 0, won: true, winner: 0, points: [3, 0], finishes: [{ how: 'spent', seat: 0, points: 1 }, { how: 'out', seat: 0, points: 2 }], seats: [{ person: 'p03', ripper: s.active() }, { person: 'p05', ripper: { core: 'crab' } }], ...o, stats: { hits: 3, dashes: 2, seconds: 70, ...stats } }), // prettier-ignore
  lost = (s, o = {}, stats = {}) => won(s, { won: false, winner: 1, points: [1, 3], finishes: [], ...o }, stats);
/** what must always be true of a save */
function sane({ data: d }) {
  assert.deepEqual(tidy(JSON.parse(JSON.stringify(d))), d);
  for (const slot of ['crown', 'weight', 'tip'])
    for (const id of IDS[slot])
      assert.ok(d.rippers.filter((r) => r[slot] === id).length <= (d.owned[slot][id] || 0), id);
  for (const r of d.rippers) assert.deepEqual(check(r), r);
  assert.ok(d.coins >= 0);
}

// ---- beginning, buying, fitting
{
  const s = open(shop());
  assert.equal(s.active(), null);
  assert.equal(s.first({ id: 'p03' }, { core: 'octopus' }).core, 'cat', 'only the three starters');
  const b = begin(shop(), 'frog'),
    a = b.active();
  assert.deepEqual([a.core, a.name, a.crown, b.data.who, b.data.coins], ['frog', 'Mochi', 'trio', 'p03', PAY.start]);
  b.first('p07', { core: 'gull' });
  assert.deepEqual([b.data.rippers.length, b.data.who], [1, 'p07']);
  b.data.coins = part('crown', 'ring').price - 1;
  assert.deepEqual(b.buy('crown', 'ring'), { ok: false, why: 'coins' });
  assert.deepEqual(b.buy('crown', 'hammer'), { ok: false, why: 'locked' });
  assert.deepEqual(b.buy('crown', '__proto__'), { ok: false, why: 'unknown' });
  assert.deepEqual(b.buy('__proto__', 'x'), { ok: false, why: 'unknown' });
  assert.deepEqual(b.buy('cord', 'string'), { ok: false, why: 'owned' });
  assert.deepEqual(b.fit(a.id, 'crown', 'ring'), { ok: false, why: 'missing' });
  b.data.coins = 1000;
  assert.ok(b.buy('crown', 'ring').ok);
  assert.equal(b.data.coins, 1000 - part('crown', 'ring').price);
  b.data.coins = 1000;
  assert.ok(b.fit(a.id, 'crown', 'ring').ok);
  assert.equal(b.active().crown, 'ring');
  const n = b.buy('core', 'gull');
  assert.ok(n.ripper.id !== a.id && n.ripper.crown === 'trio' && n.achievements.some((x) => x.id === 'two'));
  assert.equal(b.free('crown', 'trio'), 1);
  assert.deepEqual(b.fit(n.ripper.id, 'crown', 'ring'), { ok: false, why: 'used', by: a.id });
  assert.ok(b.fit(n.ripper.id, 'crown', 'ring', { swap: true }).ok);
  assert.deepEqual([b.of(a.id).crown, b.of(n.ripper.id).crown], ['trio', 'ring']);
  assert.deepEqual(b.fit(a.id, 'core', 'crab'), { ok: false, why: 'unknown' });
  assert.equal(b.rename(a.id, '   '), 'Mochi');
  assert.equal(b.rename(a.id, ' <i>Ñ\u0007 '), '<i>Ñ');
  b.paint(a.id, { a: '#ABCDEF', sticker: 'nope', evil: 1 });
  assert.deepEqual(
    [b.of(a.id).paint.a, b.of(a.id).paint.sticker, b.of(a.id).paint.evil],
    ['#abcdef', 'none', undefined],
  );
  sane(b);
}
// ---- battles, bond, polish
{
  const s = begin(shop()),
    r = won(s),
    w = s.battle(r);
  assert.ok(w.coins >= PAY.win && w.bond.to > w.bond.from && w.lines[0].coins === PAY.win);
  assert.equal(w.coins, w.lines.reduce((n, l) => n + l.coins, 0)); // prettier-ignore
  assert.equal(s.data.coins, PAY.start + w.total);
  assert.equal(s.battle(r).total, 0, 'the same result pays once');
  assert.equal(s.battle(won(s, { me: -1 })).total, 0, 'watching pays nothing');
  assert.equal(s.battle(won(s, { quit: true })).total, 0);
  assert.ok(s.canCare(s.data.active) && s.care(s.data.active).ok);
  assert.equal(s.care(s.data.active).why, 'clean');
  const l = s.battle(lost(s));
  assert.ok(l.coins >= PAY.win * 0.55 && l.bond.to - l.bond.from >= 2, 'a brave loss counts nearly as much');
  assert.equal(s.data.stats.battles, 2);
  assert.deepEqual([s.active().wins, s.active().losses, s.data.met.p05], [1, 1, 1]);
  const back = s.battle(won(s, { points: [3, 2], finishes: [{ how: 'out', seat: 1, points: 2 }, { how: 'broke', seat: 0, points: 2 }, { how: 'spent', seat: 0, points: 1 }] })); // prettier-ignore
  assert.ok(back.achievements.some((a) => a.id === 'notover') && back.unlocked.some((p) => p.id === 'chili'));
  assert.ok(s.unlocked('core', 'chili'));
  // from the other seat too
  const other = s.battle(won(s, { me: 1, winner: 1, points: [2, 3], seats: [{ person: 'p01', ripper: { core: 'cat' } }, { person: 'p03', ripper: s.active() }], finishes: [{ how: 'out', seat: 1, points: 2 }] })); // prettier-ignore
  assert.ok(other.lines.some((q) => q.name === 'Ring out') && s.data.met.p01 === 1);
  // nonsense does no harm
  for (const x of [null, undefined, 5, 'x', [], {}, { stats: 3 }, { stats: { hits: NaN, bestHit: 1e9, seconds: '9' }, points: 'a', finishes: [null, 4, {}], seats: [null, { person: {}, ripper: [] }], me: 7 }]) s.battle(x); // prettier-ignore
  sane(s);
}
// ---- by a hair: little health left, and told
{
  const has = (stats, o) =>
    begin(shop())
      .battle(won(begin(shop()), o, stats))
      .achievements.some((a) => a.id === 'hair');
  assert.deepEqual([has({ healthLeft: 0.12 }), has({ healthLeft: 0.13 }), has({}), has({ spinLeft: 0.05 })], [true, false, false, false]); // prettier-ignore
  assert.equal(has({ healthLeft: 0.1 }, { won: false, winner: 1 }), false);
}
// ---- every dream can come true, not before Buddies, and Family waits for it
const dreams = {
  fox: (s) => dreams.marmot(s),
  xolo: (s) => { for (const c of IDS.core.slice(0, 10)) s.battle(lost(s, { seats: [{ ripper: s.active() }, { person: 'p07', ripper: { core: c } }] })); },
  cougar: (s) => dreams.bulldog(s),
  garibaldi: (s) => dreams.cat(s),
  kangal: (s) => dreams.sardine(s),
  elk: (s) => { for (let i = 0; i < 3; i++) s.battle(won(s, { arena: 'hill' })); },
  pheasant: (s) => { for (const { id: c } of PARTS.crown.slice(0, 9)) (s.data.owned.crown[c] ||= 1), s.fit(s.data.active, 'crown', c), s.battle(lost(s)); },
  crocodile: (s) => dreams.crab(s),
  rascasse: (s) => dreams.pelican(s),
  heron: (s) => dreams.tortoise(s),
  tiger: (s) => s.battle(won(s, {}, { seconds: 20 })),
  griffin: (s) => dreams.elephant(s),
  schnauzer: (s) => { for (let i = 0; i < 4; i++) s.battle(won(s, { finishes: [1, 2, 3].map(() => ({ how: 'out', seat: 0, points: 2 })) })); },
  cat: (s) => { for (let i = 0; i < 4; i++) s.battle(won(s, { finishes: [1, 2, 3].map(() => ({ how: 'out', seat: 0, points: 2 })) })); },
  crab: (s) => s.battle(won(s, {}, { dashes: 0 })),
  gull: (s) => s.battle(won(s, {}, { seconds: 14 })),
  puffer: (s) => { s.data.owned.weight.feather = 1; s.fit(s.data.active, 'weight', 'feather'); s.battle(won(s, { seats: [{ ripper: s.active() }, { person: 'p08', ripper: { core: 'bulldog', weight: 'brick', crown: 'hammer' } }] })); },
  bulldog: (s) => { for (let i = 0; i < 10; i++) s.battle(lost(s)), s.care(s.data.active); },
  moth: (s) => s.battle(lost(s, { seats: [{ ripper: s.active() }, { person: 'p07', ripper: { core: 'gull', paint: { sticker: 'flame' } } }] })),
  chili: (s) => { s.paint(s.data.active, { a: '#3f4bd1', b: '#8fd0ee', c: '#1e1b45' }); s.battle(won(s)); },
  octopus: (s) => { for (const { id: c } of PARTS.crown) (s.data.owned.crown[c] ||= 1), s.fit(s.data.active, 'crown', c), s.battle(lost(s)); },
  axolotl: (s) => s.battle(lost(s, { cup: { id: 'alley', round: 2 } })),
  colibri: (s) => s.battle(won(s, {}, { specials: 0, sigs: 0, shouts: 0 })),
  bee: (s) => s.battle(lost(s, {}, { perfectRips: 1, perfectGuards: 1, specials: 1, shouts: 1 })),
  raptor: (s) => s.battle(won(s, { finishes: ['out', 'broke'].map((how) => ({ how, seat: 0, points: 2 })) }, { bestHit: 1 })),
  sealion: (s) => s.battle(lost(s, { finishes: [1, 2].map(() => ({ how: 'out', seat: 0, points: 2 })) })),
  pelican: (s) => { for (let i = 0; i < 5; i++) s.battle(won(s, { arena: 'round' })); },
  tortoise: (s) => { for (let i = 0; i < 3; i++) s.battle(won(s, { finishes: [{ how: 'spent', seat: 0, points: 1 }] })); },
  horse: (s) => s.battle(won(s, { seats: [{ ripper: s.active() }, { person: 'p07', ripper: { core: 'gull', crown: 'trio' } }] })),
  marmot: (s) => s.battle(lost(s, {}, { seconds: 50 })),
  macaque: (s) => { s.gift('topper', 'party'); s.paint(s.data.active, { topper: 'party' }); s.battle(won(s)); },
  panda: (s) => { for (let i = 0; i < 3; i++) s.battle(won(s)); },
  hippo: (s) => s.battle(lost(s, { finishes: [1, 2].map(() => ({ how: 'broke', seat: 0, points: 2 })) })),
  elephant: (s) => { for (let i = 0; i < 2; i++) s.battle(won(s, { seats: [{ ripper: s.active() }, { person: 'cuando-3', ripper: { core: 'gull' } }] })); },
  cicada: (s) => { for (let i = 0; i < 5; i++) s.battle(lost(s, {}, { shouts: 1 })); },
  sardine: (s) => { for (let i = 0; i < 2; i++) s.battle(lost(s, {}, { perfectGuards: 5 })); },
  otter: (s) => { for (const w of ['washer', 'cog', 'brick']) s.buy('weight', w), s.fit(s.data.active, 'weight', w), s.battle(won(s)); },
  orca: (s) => { for (let i = 0; i < 3; i++) s.battle(won(s, {}, { bestHit: 1 })); },
  redpanda: (s) => { for (let i = 0; i < 3; i++) s.battle(won(s, {}, { perfectGuards: 1 })); },
  giraffe: (s) => { for (const { id } of PARTS.crown.slice(0, 3)) (s.data.owned.crown[id] ||= 1), s.fit(s.data.active, 'crown', id), s.battle(won(s)); },
  faience: (s) => { for (const arena of ['round', 'hill', 'track', 'twin']) s.battle(won(s, { arena })); },
  unicorn: (s) => { for (let i = 0; i < 3; i++) s.battle(won(s, {}, { shouts: 0 })); },
}; // prettier-ignore
assert.deepEqual(Object.keys(dreams).sort(), PARTS.core.filter((p) => !['goat', 'frog'].includes(p.id) && p.lock !== p.id).map((p) => p.id).sort()); // prettier-ignore
for (const [core, live] of Object.entries(dreams)) {
  const s = begin(shop());
  s.data.achievements = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, 1]));
  s.data.coins = 1e5;
  const { city } = part('core', core);
  for (const id of CITIES) s.data.tour.cities[id] = { been: 0, found: 0, done: 0, beat: { [id + '-riplord']: 1 } };
  if (city) s.data.tour.cities[city] = { been: 1, found: 1, done: 0, beat: { [city + '-hero']: 1 } };
  s.data.tour.cities.alley = { been: 0, found: 0, done: 0, beat: { 'alley-riplord': 1 } };
  if (core !== 'cat') s.use(s.buy('core', core).ripper.id);
  const r = s.active();
  assert.equal(s.dream(r.id), null);
  r.bond = BOND[4].at - 1;
  s.battle(lost(s, {}, { seconds: ['marmot', 'fox'].includes(core) ? 49 : 200 }));
  assert.equal(bondLevel(r.bond), 3, `${core}: no Family without the dream`);
  assert.equal(s.dream(r.id).done, false);
  live(s);
  assert.ok(s.dream(r.id).done, `${core} never gets its dream`);
  assert.equal(bondLevel(r.bond), 4);
  sane(s);
}
// ---- the gift API cannot bypass a purchase, even with every coin and an old tour achievement
{
  const s = begin(shop());
  s.data.coins = 1e6;
  s.data.achievements.tour = 1;
  const before = structuredClone(s.data);
  for (const p of Object.values(PARTS).flat()) {
    assert.ok(p.price > 0, p.id);
    assert.equal(s.gift(p.slot, p.id).ok, false, p.id);
  }
  assert.deepEqual(s.data, before);
  for (const p of PARTS.core.filter((q) => q.hero)) assert.equal(s.why('core', p.id), 'locked');
  // the one that hides in a city: for sale from the day it is found, and only then
  for (const p of PARTS.core.filter((q) => q.hidden)) {
    assert.deepEqual([s.why('core', p.id), s.buy('core', p.id).ok, wayTo(p, s.data).place], ['locked', false, p.city]);
    s.data.tour.cities[p.city] = { been: 1, beat: {}, found: 1, done: 0 };
    assert.deepEqual([s.why('core', p.id), s.owned('core', p.id)], ['', 0]);
    const had = s.data.coins,
      r = s.buy('core', p.id);
    assert.deepEqual([r.ok, r.ripper.core, had - p.price + r.achievements.reduce((a, q) => a + q.reward, 0)], [true, p.id, s.data.coins]); // prettier-ignore
    delete s.data.diary[s.data.rippers.pop().id];
    delete s.data.owned.core[p.id];
    s.data.coins = 1e6;
  }
  while (s.buy('core', 'cat').ok);
  assert.deepEqual([s.buy('core', 'cat').why, s.data.rippers.length], ['full', 60]);
  assert.deepEqual([wayTo(part('cord', 'chain'), s.data).at, wayTo(null).line], [[0, 20], 'Not here yet']);
  assert.deepEqual(
    [wayTo(part('crown', 'saw'), s.data).at, wayTo(part('crown', 'saw'), s.data).place],
    [[0, 3], 'alley'],
  );
  sane(s);
}
// ---- cups open one after the other, everything locked can be opened
{
  const s = begin(shop()),
    [a, b, c] = CUPS;
  assert.deepEqual(CUPS.map((q) => s.cupOpen(q.id)), [true, false, false]); // prettier-ignore
  assert.equal(s.cup(a.id, 1).coins, a.coins[1]);
  assert.deepEqual(s.cup(a.id, 3).opens, [b.id]);
  assert.deepEqual(s.cup(a.id, 3).opens, []);
  assert.ok(s.cup(b.id, 3).achievements.some((a) => a.id === 'cup2'));
  assert.ok(s.cup(c.id, 3).unlocked.some((p) => p.id === 'octopus'));
  assert.equal(s.cup('nope', 3).total, 0);
  assert.equal(s.cup(a.id, 9).total, 0);
  const locks = [PARTS, LOOKS].flatMap((o) => Object.values(o).flat()).filter((p) => p.lock && !['tour', 'riplord', 'way', 'ranked'].includes(p.lock)); // prettier-ignore
  assert.equal(ACHIEVEMENTS.flatMap((q) => q.opens).length, locks.length);
  assert.ok(!locks.some((p) => ['hello', 'regular'].includes(p.lock)), 'nothing is only for people online');
  for (const q of ACHIEVEMENTS)
    q.at && assert.equal(q.at(s.data).length, 2), assert.equal(typeof q.test(s.data, null), 'boolean');
  assert.equal(new Set(ACHIEVEMENTS.map((q) => q.id)).size, ACHIEVEMENTS.length);
  assert.equal(SHOUTS.length, 16);
}
// ---- writing: late, once, and on leaving
{
  const st = shop(),
    s = begin(st);
  for (let i = 0; i < 20; i++) s.touch();
  assert.equal(st.writes, 0);
  await wait(480);
  assert.equal(st.writes, 1);
  s.data.settings.sound = 0.5;
  s.touch();
  s.flush();
  const q = open(st);
  assert.deepEqual([q.data.settings.sound, q.active().name], [0.5, 'Mochi']);
  assert.deepEqual(q.data, s.data);
  let heard = 0;
  const off = s.on((d, what) => (heard++, assert.equal(d, s.data), assert.equal(what, 'touch')));
  s.touch();
  off();
  s.touch();
  assert.equal(heard, 1);
  // no room: says so, plays on, writes when there is room again
  const real = st.setItem;
  st.setItem = () => { throw new Error('QuotaExceededError'); }; // prettier-ignore
  s.data.coins = 777;
  s.touch();
  assert.equal(s.flush(), false);
  assert.equal(s.trouble, 'full');
  st.setItem = real;
  assert.ok(s.flush() && s.trouble === '');
  assert.equal(open(st).data.coins, 777);
  const wall = open({ getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); } }); // prettier-ignore
  assert.ok(wall.first('p01', { core: 'gull' }) && !wall.flush() && !wall.kept);
}
// ---- broken, odd and future data: the text is never lost
{
  for (const text of ['', '{', 'null', '[]', '{"v":1}', '{"v":"1","data":{}}', '{"v":1,"data":[', '\u0000']) {
    const st = shop({ [KEY]: text }),
      s = begin(st);
    s.flush();
    assert.equal(st.m.get(`${KEY}-aside-1`), text);
    assert.equal(open(st).active().name, 'Mochi');
  }
  // two different broken ones, two places. The same one twice, one place
  const st = shop({ [KEY]: '{1' });
  begin(st).flush();
  st.m.set(KEY, '{2');
  begin(st).flush();
  st.m.set(KEY, '{2');
  begin(st).flush();
  assert.deepEqual([1, 2, 3].map((i) => st.m.get(`${KEY}-aside-${i}`)), ['{1', '{2', undefined]); // prettier-ignore
  // it cannot be put aside: then it stays where it is
  const tight = shop({ [KEY]: '{x' });
  tight.setItem = () => { throw new Error('full'); }; // prettier-ignore
  const t = begin(tight);
  assert.equal(t.flush(), false);
  assert.equal(tight.m.get(KEY), '{x');
  // from a newer game: what can be read is read
  const d = { ...begin(shop()).data, coins: 432, jets: { a: 1 } },
    text = JSON.stringify({ v: VERSION + 3, data: d }),
    f = shop({ [KEY]: text }),
    s = open(f);
  assert.deepEqual([s.data.coins, s.active().name, f.m.get(`${KEY}-aside-1`)], [432, 'Mochi', text]);
  // a newer game opens in another tab while this one runs: this one stops writing
  const g = shop(),
    old = begin(g);
  old.flush();
  g.m.set(KEY, text);
  old.data.coins = 1;
  old.touch();
  assert.equal(old.flush(), false);
  assert.deepEqual([g.m.get(KEY), old.trouble], [text, 'newer']);
  // half rotten: what is good stays
  const rot = tidy(JSON.parse(`{"who":"p99","coins":"many","rippers":[null,{"core":"cat","name":"A","id":"x","crown":"hammer","bond":9000},{"core":"wolf"},{"core":"crab","id":"x","name":"B"}],"active":"gone","owned":{"crown":{"saw":2,"__proto__":{"a":1},"lol":4},"tip":7},"achievements":{"__proto__":1,"beat":5,"constructor":1},"cups":{"alley":3},"stats":{"wins":-4,"battles":7.5},"settings":{"sound":0.2,"f":{"x":1},"__proto__":{"y":1}},"diary":[]}`)); // prettier-ignore
  assert.deepEqual([rot.who, rot.coins, rot.rippers.length, rot.stats.battles, rot.owned.crown.saw, rot.owned.crown.lol], ['p01', 0, 2, 7, 2, undefined]); // prettier-ignore
  assert.ok(rot.rippers[0].id !== rot.rippers[1].id && rot.rippers[0].crown === 'trio' && rot.active === 'x');
  assert.equal(bondLevel(rot.rippers[0].bond), 3);
  assert.deepEqual(
    [Object.keys(rot.achievements), rot.settings.sound, {}.y, {}.a],
    [['beat'], 0.2, undefined, undefined],
  );
  for (const x of [null, 1, 'a', [], { rippers: 'x', owned: null, diary: 5, settings: [] }]) assert.deepEqual(tidy(tidy(x)), tidy(x)); // prettier-ignore
}
// ---- two tabs on one store
{
  const st = shop(),
    a = begin(st);
  a.data.coins = 1000;
  a.touch();
  a.flush();
  const b = open(st),
    id = a.data.active,
    kept = b.active();
  a.battle(won(a));
  b.battle(lost(b));
  const ca = a.data.coins - 1000,
    cb = b.data.coins - 1000,
    ga = a.active().bond,
    gb = b.active().bond;
  b.data.settings.music = 0;
  a.rename(id, 'Left');
  a.flush();
  b.buy('crown', 'ring');
  b.flush();
  assert.equal(b.active(), kept, 'the same object as before, filled anew');
  assert.deepEqual([b.active().name, b.active().bond, b.data.stats.battles], ['Left', ga + gb, 2]);
  assert.equal(b.data.coins, 1000 + ca + cb - part('crown', 'ring').price);
  a.data.settings.sound = 0.1;
  a.touch();
  a.flush();
  assert.deepEqual(
    [a.data.settings.music, a.data.settings.sound, a.owned('crown', 'ring'), a.data.coins],
    [0, 0.1, 1, b.data.coins],
  );
  // both fit the only ring, both get a new core
  const n = a.buy('core', 'gull').ripper;
  a.flush();
  b.touch();
  b.flush();
  a.fit(id, 'crown', 'ring');
  b.fit(n.id, 'crown', 'ring');
  a.flush();
  b.flush();
  sane(b);
  assert.equal(b.data.rippers.filter((r) => r.crown === 'ring').length, 1);
  a.data.coins = b.data.coins = 2000;
  a.buy('core', 'schnauzer');
  b.buy('core', 'schnauzer');
  a.flush();
  b.flush();
  assert.equal(b.data.rippers.length, 4);
  sane(b);
  // starting over keeps the old game and the settings
  assert.ok(b.reset().ok && b.data.rippers.length === 0 && b.data.settings.sound === 0.1);
  b.flush();
  assert.equal(JSON.parse(st.m.get(`${KEY}-aside-1`)).data.rippers.length, 4);
  a.data.settings.shake = false;
  a.touch();
  a.flush();
  assert.equal(a.data.rippers.length, 0, 'what was thrown away does not come back');
  const e = fresh();
  assert.deepEqual(merge(e, e, { ...e, coins: 5 }).coins, 5);
}
// ---- in a browser: written when the page goes away, heard when another tab writes
{
  const st = shop();
  globalThis.window = Object.assign(new EventTarget(), { localStorage: st });
  globalThis.document = Object.assign(new EventTarget(), { visibilityState: 'visible' });
  const s = open();
  s.first('p02', { core: 'gull', name: 'Clamps' });
  assert.equal(st.writes, 0);
  window.dispatchEvent(new Event('pagehide'));
  assert.equal(st.writes, 1);
  s.rename(s.data.active, 'Clampy');
  document.visibilityState = 'hidden';
  document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(open(st).active().name, 'Clampy');
  const rec = JSON.parse(st.m.get(KEY));
  rec.data.coins = 4242;
  st.m.set(KEY, JSON.stringify(rec));
  let heard = '';
  s.on((d, what) => (heard = what));
  window.dispatchEvent(Object.assign(new Event('storage'), { key: KEY }));
  assert.deepEqual([heard, s.data.coins], ['tab', 4242]);
  s.close();
  delete globalThis.window;
  delete globalThis.document;
}
console.log('progress: fine');
