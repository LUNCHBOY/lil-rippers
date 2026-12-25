// The shop's arithmetic: what is new, what is locked, what a part would change, what she says.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LINES, SLOTS, compare, cords, keyOf, news, opens, shown, stateOf, talker } from '../game/js/rip/shop/logic.js';
import { PARTS, statsOf } from '../game/js/rip/parts/catalogue.js';
import { ACHIEVEMENTS } from '../game/js/rip/progress/achievements.js';
import { open } from '../game/js/rip/progress/save.js';
import { RARITY, blank } from '../game/js/rip/words.js';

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
    d = s.data;
  assert.deepEqual(news(PARTS, d, RARITY), []);
  const locked = SLOTS.flatMap((k) => PARTS[k]).filter((p) => p.lock);
  assert.ok(locked.length > 5);
  for (const p of locked) d.achievements[p.lock] = 1;
  const n = news(PARTS, d, RARITY);
  assert.equal(n.length, locked.length);
  for (let i = 1; i < n.length; i++) assert.ok(RARITY.indexOf(n[i - 1].rarity) >= RARITY.indexOf(n[i].rarity));
  d.owned[n[0].slot][n[0].id] = 1;
  assert.ok(!news(PARTS, d, RARITY).includes(n[0]));
  shown(d, n);
  assert.deepEqual(news(PARTS, d, RARITY), []);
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
test('every locked part says what opens it, in one line', () => {
  const d = start().data;
  for (const p of SLOTS.flatMap((k) => PARTS[k]).filter((q) => q.lock && !q.city)) {
    const o = opens(p, ACHIEVEMENTS, d);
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
  assert.equal(stateOf(s, of('crown', 'saw')), 'coins');
  s.data.coins = 9999;
  assert.equal(stateOf(s, of('crown', 'saw')), '');
  assert.ok(s.buy('cord', 'zip').ok);
  assert.equal(stateOf(s, of('cord', 'zip')), 'owned');
});
