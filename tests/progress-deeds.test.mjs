// Great deeds unlock creatures or the gold finish for purchase.
import assert from 'node:assert/strict';
import { ARENAS, IDS } from '../game/js/rip/words.js';
import { open, merge, tidy } from '../game/js/rip/progress/save.js';
import { ACHIEVEMENTS } from '../game/js/rip/progress/achievements.js';
import { DEEDS, tidyDeeds } from '../game/js/rip/progress/deeds.js';
import { PARTS, part } from '../game/js/rip/parts/catalogue.js';
import { CITIES } from '../game/js/rip/tour/cities.js';
const ALL = ['frog', 'hedgehog', 'raccoon', 'snail', 'bat', 'anywhere', 'dumpling', 'dragon'],
  NEW = ALL.filter((id) => id !== 'anywhere');
const begin = () => {
    const s = open(null);
    s.first('p03', { core: 'cat' });
    s.data.coins = 1e6;
    return s;
  },
  spent = { how: 'spent', seat: 0, points: 1 },
  out = { how: 'out', seat: 0, points: 2 },
  win = (s, o = {}, stats = {}) =>
    s.battle({ me: 0, won: true, points: [3, 1], finishes: [out, spent], seats: [{ ripper: s.active() }, { person: 'p05', ripper: { core: 'crab' } }], ...o, stats: { dashes: 3, seconds: 25, shouts: 1, ...stats } }), // prettier-ignore
  lose = (s, o = {}, stats) => win(s, { won: false, points: [1, 3], finishes: [], ...o }, stats),
  cup = (s, id, cores) => {
    cores.forEach((core, round) => {
      s.use((s.data.rippers.find((r) => r.core === core) || s.buy('core', core).ripper).id);
      win(s, { cup: { id, round } });
    });
    return s.cup(id, 3);
  };
/** [does it, nearly does it] */
const does = {
  frog: [(s) => win(s, { cup: { id: 'alley', round: 2 } }, { saves: 2 }), (s) => (win(s, {}, { saves: 9 }), win(s, { cup: { id: 'alley', round: 1 } }, { saves: 9 }), lose(s, { cup: { id: 'alley', round: 2 } }, { saves: 9 }))],
  hedgehog: [(s) => win(s, {}, { perfectGuards: 3 }), (s) => (win(s, {}, { perfectGuards: 2 }), lose(s, {}, { perfectGuards: 5 }))],
  raccoon: [(s) => cup(s, 'alley', ['cat', 'gull', 'frog']), (s) => cup(s, 'alley', ['cat', 'gull', 'cat'])],
  snail: [(s) => (win(s, { finishes: [{ ...out, sudden: 1 }, out] }), lose(s, { finishes: [{ ...spent, sudden: 1 }] }), win(s, { finishes: [{ ...out, sudden: 1 }, out] })), (s) => { for (let i = 0; i < 9; i++) win(s, { finishes: [{ ...out, seat: 1, sudden: 1 }, spent, out] }); for (let i = 0; i < 2; i++) win(s, { finishes: [{ ...out, sudden: 1 }, out] }); }],
  bat: [(s) => { for (let i = 0; i < 6; i++) win(s, { finishes: [out, { ...spent, sudden: 1 }] }); return win(s, { finishes: [out, { ...spent, sudden: 1 }] }); }, (s) => { for (let i = 0; i < 9; i++) win(s, { finishes: [{ ...out, sudden: 1 }, spent] }); }],
  anywhere: [(s) => ARENAS.slice(3, 9).map((arena) => win(s, { arena, points: [3, 0] })).at(-1), (s) => { const b = s.buy('core', 'gull').ripper.id; ARENAS.slice(0, 10).forEach((arena, i) => (i === 5 && s.use(b), win(s, { arena, points: [3, 0] }))); win(s, { arena: 'moon', points: [3, 0] }); }],
  dumpling: [(s) => cup(s, 'harbour', ['cat', 'cat', 'cat']), (s) => { cup(s, 'alley', ['cat', 'cat', 'cat']); for (let i = 0; i < 14; i++) lose(s); cup(s, 'harbour', ['cat', 'cat', 'cat']); }],
  dragon: [(s) => { s.data.tour.cities = Object.fromEntries(CITIES.map((c) => [c, { been: 1, beat: { [`${c}-riplord`]: 1 }, found: 0, done: 5 }])); for (let i = 0; i < 16; i++) lose(s); s.cup('alley', 3); s.cup('harbour', 3); return s.cup('summit', 3); }, (s) => { for (const id of CITIES) s.data.tour.cities[id] = { beat: { [`${id}-hero`]: 1 }, done: 5 }; for (const c of ['alley', 'harbour', 'summit']) s.cup(c, 3); }],
}; // prettier-ignore
assert.deepEqual(Object.keys(does), ALL);
assert.deepEqual(DEEDS.map((q) => q.id), ALL); // prettier-ignore
for (const id of NEW) {
  const opens = DEEDS.find((q) => q.id === id).creature || id;
  const s = begin();
  does[id][1](s);
  assert.ok(!s.data.deeds.done[id] && !s.owned('core', opens), `${id}: nearly is not done`);
  const t = begin(),
    r = does[id][0](t);
  const p = part('core', opens);
  assert.equal(s.why('core', opens), 'locked');
  assert.ok(r.achievements.some((a) => a.id === id) && r.unlocked.includes(p), id);
  assert.deepEqual(r.gifts, []);
  assert.equal(win(t).unlocked.includes(p), false, 'only announce the unlock once');
  assert.equal(t.owned('core', opens), 0);
  t.data.coins = p.price - 1;
  assert.equal(t.buy('core', opens).why, 'coins');
  t.data.coins++;
  const spent = t.data.stats.spent;
  assert.equal(t.buy('core', opens).ripper.core, opens);
  assert.equal(t.data.stats.spent - spent, p.price);
  assert.equal(t.owned('core', opens), 1);
  assert.deepEqual(tidy(JSON.parse(JSON.stringify(t.data))), t.data);
}
{
  const s = begin();
  does.anywhere[1](s);
  assert.ok(!s.data.deeds.done.anywhere);
  const t = begin(),
    r = does.anywhere[0](t);
  assert.deepEqual([r.achievements.some((a) => a.id === 'anywhere'), r.gifts, r.unlocked.filter((p) => p.slot === 'finish')], [true, [], [part('finish', 'gold')]]); // prettier-ignore
  t.data.coins = 900;
  assert.deepEqual([t.owned('finish', 'gold'), t.why('finish', 'gold'), begin().why('finish', 'gold'), t.owned('core', 'goat')], [0, '', 'locked', 0]); // prettier-ignore
}
assert.match(ACHIEVEMENTS.find((a) => a.id === 'all').line, new RegExp(`all ${PARTS.core.length} `));
// done, and not told yet: the next battle brings it
{
  const s = begin();
  s.data.deeds.done.bat = 77;
  const r = lose(s);
  assert.deepEqual([r.gifts, s.owned('core', 'bat'), s.unlocked('core', 'bat')], [[], 0, true]);
}
// A full box never queues a free Ripper.
{
  const s = begin();
  while (s.buy('core', 'cat').ok);
  assert.equal(win(s, {}, { perfectGuards: 3 }).gifts.length, 0);
  assert.equal(s.why('core', 'hedgehog'), 'full');
  s.data.rippers.pop();
  assert.deepEqual(lose(s).gifts, []);
  assert.equal(s.owned('core', 'hedgehog'), 0);
  assert.equal(s.why('core', 'hedgehog'), '');
}
// broken data, two tabs
for (const x of [
  null,
  5,
  'x',
  [],
  { done: [1], clean: 'q', cup: {} },
  { done: { __proto__: 4, bat: 'x' }, sudden: -4 },
])
  assert.deepEqual(tidyDeeds(x), tidyDeeds(null));
{
  const base = tidy({ deeds: { clean: { r0: ['round'] }, sudden: 1 } }),
    a = structuredClone(base),
    b = structuredClone(base);
  a.deeds = { done: { bat: 9 }, clean: { r0: ['round', 'hill'] }, sudden: 2, rounds: 5, cup: ['cat'] };
  b.deeds = { done: { bat: 4 }, clean: { r0: ['round', 'deep'] }, sudden: 3, rounds: 3, cup: ['cat', 'crab'] };
  assert.deepEqual(tidy(merge(base, a, b)).deeds, { done: { bat: 9 }, clean: { r0: ['round', 'deep', 'hill'] }, sudden: 4, rounds: 8, cup: ['cat'] }); // prettier-ignore
}
// the eight dreams
const dreams = {
  frog: (s) => { s.buy('tip', 'spring'); s.fit(s.data.active, 'tip', 'spring'); win(s); },
  hedgehog: (s) => { s.buy('crown', 'petal'); s.fit(s.data.active, 'crown', 'petal'); win(s); },
  raccoon: (s) => { for (const k of ['crown', 'weight', 'tip']) for (const p of PARTS[k].slice(0, 5)) s.buy(k, p.id), s.fit(s.data.active, k, p.id), lose(s); },
  snail: (s) => win(s, {}, { seconds: 19 }),
  bat: (s) => { s.paint(s.data.active, { a: '#ffd56b', b: '#ff7a59', c: '#f2552c' }); win(s); },
  goat: (s) => { for (let i = 0; i < 3; i++) win(s, { arena: 'hill' }); },
  dumpling: (s) => lose(s, { seats: [{ ripper: s.active() }, { ripper: { core: 'chili' } }] }),
  dragon: (s) => { for (const core of IDS.core.slice(0, 10)) lose(s, { seats: [{ ripper: s.active() }, { ripper: { core } }] }); },
}; // prettier-ignore
for (const id of Object.keys(dreams)) {
  const s = begin();
  s.data.achievements[id] = 1;
  for (const city of ['alley', 'mexico', 'orem', 'malibu', 'timp']) {
    s.data.tour.cities[city] = { beat: { a: 1, b: 1, c: 1, [city + '-hero']: 1, [city + '-riplord']: 1 } };
  }
  const r = s.buy('core', id).ripper;
  s.use(r.id);
  r.bond = 40;
  lose(s, {}, { seconds: 40 });
  assert.equal(s.dream(r.id).done, false, id);
  dreams[id](s);
  assert.ok(s.dream(r.id).done, `${id} never gets its dream`);
}
console.log('deeds: fine');
