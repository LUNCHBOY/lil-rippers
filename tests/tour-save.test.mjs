// The save keeps the tour, whatever happens to it: old saves, broken data, another tab
import assert from 'node:assert/strict';
import { KEY, VERSION, fresh, merge, open, tidy } from '../game/js/rip/progress/save.js';
import { blankCity, blankTour, tidyTour } from '../game/js/rip/tour/state.js';
const copy = (v) => JSON.parse(JSON.stringify(v)),
  store = (init) => {
    const m = new Map(init);
    return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, String(v)), removeItem: (k) => void m.delete(k) }; // prettier-ignore
  };
assert.deepEqual(fresh().tour, blankTour());
// a save from before the tour
{
  const old = fresh();
  delete old.tour;
  old.coins = 77;
  const s = open(store([[KEY, JSON.stringify({ v: VERSION, data: old })]]));
  assert.deepEqual([s.data.coins, s.data.tour, s.trouble], [77, blankTour(), '']);
}
// nonsense of every kind
for (const raw of [null, 1, 'x', [], { cities: 5 }, { cities: [1] }, { cities: { mexico: 'x', orem: null, malibu: [] } }, { at: {}, v: 'q' }])
  assert.deepEqual(tidyTour(raw), blankTour(), JSON.stringify(raw)); // prettier-ignore
{
  const q = tidyTour(JSON.parse('{"at":"mexico","cities":{"__proto__":{"been":1},"mexico":{"been":2.7,"beat":{"a":-3,"b":"x","c":2,"bad id!":4,"__proto__":3},"found":"yes","done":1e99},"mars":{"been":1}}}')); // prettier-ignore
  assert.deepEqual(q, {
    v: 1,
    at: 'mexico',
    cities: {
      mexico: { been: 2, beat: { a: 0, b: 0, c: 2, 'mexico-hero': 1 }, found: 1, done: 0 },
      mars: { ...blankCity(), been: 1 },
    },
  });
  assert.deepEqual(tidyTour(copy(q)), q, 'clean stays clean');
  assert.equal(tidyTour({ at: 'toString', cities: {} }).at, '');
}
// there and back again
{
  const S = store(),
    a = open(S);
  a.first('p03', { core: 'schnauzer' });
  a.data.tour.cities.mexico = { been: 1, beat: { x: 1, 'mexico-riplord': 1 }, found: 0, done: 1234567 };
  a.data.tour.at = 'mexico';
  a.touch();
  a.flush();
  const b = open(S), concurrent = open(S);
  assert.equal(b.catchup, 750);
  assert.equal(b.data.coins, a.data.coins + 750);
  assert.equal(b.data.stats.earned, a.data.stats.earned + 750);
  a.data.tour.cities.mexico.paid = 1;
  assert.deepEqual(b.data.tour, a.data.tour);
  b.flush();
  concurrent.flush();
  const c = open(S);
  assert.equal(c.catchup, 0);
  assert.equal(c.data.coins, b.data.coins);
  assert.equal(c.data.stats.earned, b.data.stats.earned);
}
// two tabs: both count, a stamp's time is not added up
{
  const base = tidy({ tour: { cities: { mexico: { been: 1, beat: { x: 1 } } } } }),
    m = copy(base),
    t = copy(base);
  Object.assign(m.tour.cities.mexico, { been: 2, beat: { x: 2, y: 1, 'mexico-riplord': 1 }, found: 1, done: 1000 });
  Object.assign(t.tour.cities.mexico, { been: 2, beat: { x: 1, z: 1, 'mexico-riplord': 1 }, found: 1, done: 2000 });
  t.tour.cities.orem = blankCity();
  const c = tidy(merge(base, m, t)).tour.cities;
  assert.deepEqual(c.mexico, { been: 3, beat: { x: 2, z: 1, y: 1, 'mexico-riplord': 2 }, found: 1, done: 2000 });
  assert.ok(c.orem);
}
console.log('tour-save ok');
