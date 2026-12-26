// The shop's arithmetic: what is new, what is locked, what a part would change, what she says.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BARE,
  LINES,
  LOOK_SLOTS,
  SLOTS,
  compare,
  cords,
  keyOf,
  news,
  shown,
  sorted,
  stateOf,
  stocked,
  talker,
  wearing,
} from '../game/js/rip/shop/logic.js';
import * as C from '../game/js/rip/parts/catalogue.js';
import { wayTo } from '../game/js/rip/progress/achievements.js';
import { open } from '../game/js/rip/progress/save.js';
import { READY, SECRETS, secret } from '../game/js/rip/secrets/index.js';
import { STANDS } from '../game/js/rip/tour/cities.js';
import { RARITY, blank } from '../game/js/rip/words.js';

const { PARTS, statsOf } = C,
  GOODS = stocked(PARTS, C.LOOKS, STANDS);
const start = () => {
  const s = open(null);
  s.first('juno', { core: 'crab', name: 'Biscuit' });
  return s;
};
const of = (slot, id) => PARTS[slot].find((p) => p.id === id);

test('she says at most six words', () => {
  for (const [k, l] of Object.entries(LINES)) for (const t of l) assert.ok(t.split(/\s+/).length <= 6, `${k}: ${t}`);
});
test('she never says the same thing twice running', () => {
  for (const r of [() => 0, () => 0.999, Math.random]) {
    const say = talker(r);
    let was = '';
    for (let i = 0; i < 40; i++) {
      const now = say('bye');
      assert.notEqual(now, was);
      was = now;
    }
  }
});
test('news: opened, not owned, not shown before, the rarest first, once', () => {
  const s = start(),
    d = s.data,
    gear = Object.fromEntries(SLOTS.map((k) => [k, GOODS[k]]));
  assert.deepEqual(news(GOODS, s, RARITY), []);
  const locked = Object.values(gear)
    .flat()
    .filter((p) => p.lock && !p.given);
  assert.ok(locked.length > 5);
  for (const p of locked)
    if (p.hidden || p.hero || p.way)
      d.tour.cities[p.city || p.region] = { been: 1, beat: { a: 1, b: 1, c: 1, [`${p.city || p.region}-hero`]: 1, [`${p.city || p.region}-riplord`]: 1 }, found: 1, done: 0 }; // prettier-ignore
    else d.achievements[p.lock] = 1;
  for (const q of SECRETS) d.finds[q.id] = 1;
  const n = news(gear, s, RARITY);
  assert.equal(n.length, locked.length);
  for (let i = 1; i < n.length; i++) assert.ok(RARITY.indexOf(n[i - 1].rarity) >= RARITY.indexOf(n[i].rarity));
  d.owned[n[0].slot][n[0].id] = 1;
  assert.ok(!news(gear, s, RARITY).includes(n[0]));
  shown(d, n);
  assert.deepEqual(news(gear, s, RARITY), []);
});
test('the shelves only sell priced items and keep local gear at city stands', () => {
  for (const [slot, l] of Object.entries(GOODS))
    for (const p of l) {
      assert.equal(p.slot, slot);
      assert.ok(!p.free && !p.boss && !p.given && p.price > 0, keyOf(p));
      if (p.city) assert.ok(STANDS.has(p.city), keyOf(p));
      if (p.secret) assert.ok(READY.has(secret(p.secret).place), keyOf(p));
      if (slot !== 'core') assert.ok(!p.given && !p.city, keyOf(p));
    }
});
test('what you can buy comes first, new things before the rest, hidden things last', () => {
  const s = start(),
    fresh = [of('crown', 'ring')];
  for (const [slot, l] of Object.entries(GOODS)) {
    const { open, rest } = sorted(l, s, fresh);
    assert.equal(open.length + rest.length, l.length);
    for (const p of open) assert.ok(!['locked', 'owned'].includes(stateOf(s, p)), keyOf(p));
    const st = rest.map((p) => stateOf(s, p));
    assert.deepEqual(
      st,
      [...st].sort((a, b) => (a === 'locked') - (b === 'locked')),
    );
    if (slot === 'crown') assert.equal(open[0], fresh[0]);
  }
});
test('a look goes on the paint and leaves the rest alone', () => {
  const mine = start().active();
  for (const slot of LOOK_SLOTS) {
    const w = wearing(mine, { slot, id: 'x' });
    assert.deepEqual(w, { ...mine, paint: { ...mine.paint, [slot]: 'x' } });
    assert.ok(BARE[slot]);
  }
  assert.equal(wearing(mine, of('crown', 'saw')).crown, 'saw');
});
test('what was shown is still known after saving and loading', () => {
  const m = new Map(),
    store = {
      getItem: (k) => m.get(k) ?? null,
      setItem: (k, v) => m.set(k, String(v)),
      removeItem: (k) => m.delete(k),
    },
    s = open(store);
  s.first('juno', { core: 'crab' });
  const all = SLOTS.flatMap((k) => PARTS[k]);
  shown(s.data, all); // more than there will ever be news
  s.touch();
  s.flush();
  assert.deepEqual(open(store).data.settings.shop.seen, all.map(keyOf));
});
test('everything hidden says how to get it', () => {
  const d = start().data;
  for (const p of Object.values(GOODS)
    .flat()
    .filter((q) => q.lock || q.secret)) {
    const o = wayTo(p, d);
    assert.ok(o.line && o.line !== 'Not here yet', keyOf(p));
    if (o.at) assert.ok(o.at[0] <= o.at[1] && o.at[1] > 1);
  }
});
test('a part is compared with what is worn now, a core with nothing', () => {
  const mine = start().active(),
    c = compare(statsOf, mine, of('crown', 'saw'), blank());
  assert.deepEqual(c.was, statsOf(mine));
  assert.deepEqual(c.now, statsOf({ ...mine, crown: 'saw' }));
  assert.equal(compare(statsOf, mine, of('core', 'cat'), blank()).was, null);
  assert.equal(compare(statsOf, mine, of('cord', 'zip'), blank()), null);
  for (const p of PARTS.cord) for (const q of cords(PARTS.cord, p, 'string')) assert.ok(q.now > 0 && q.now <= 1);
});
test('the state of a part: locked, coins, bought', () => {
  const s = start();
  s.data.coins = 0;
  assert.equal(stateOf(s, of('crown', 'bramble')), 'locked');
  assert.equal(stateOf(s, of('crown', 'ring')), 'coins');
  s.data.coins = 9999;
  assert.equal(stateOf(s, of('crown', 'ring')), '');
  assert.ok(s.buy('cord', 'zip').ok);
  assert.equal(stateOf(s, of('cord', 'zip')), 'owned');
});
