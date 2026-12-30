import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PARTS, part } from '../game/js/rip/parts/catalogue.js';
import { CORE_PRICES } from '../game/js/rip/parts/kinds.js';
import { CUPS } from '../game/js/rip/cup/cups.js';
import { open, PAY } from '../game/js/rip/progress/save.js';
import { at, SECRETS } from '../game/js/rip/secrets/index.js';
import { REGIONS, PLACE } from '../game/js/rip/tour/cities.js';
import { rules } from '../game/js/rip/tour/rules.js';
import { NEIGHBOURS, RIPLORD } from '../game/js/rip/folk/neighbours.js';

const storage = () => {
  const m = new Map();
  return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) };
};
function begin(store = null, core = 'cat') {
  const s = open(store);
  s.first('p03', { core });
  return s;
}
function balanced(s) {
  assert.equal(s.data.coins, PAY.start + s.data.stats.earned - s.data.stats.spent);
}
const fight = (person, won = true) => ({ me: 0, won, winner: won ? 0 : 1, points: won ? [3, 0] : [0, 3], seats: [{}, { person }] });

test('one price per rarity, including city packs and great deeds', () => {
  const s = begin();
  assert.deepEqual(CORE_PRICES, { common: 300, uncommon: 500, rare: 800, epic: 1200, legendary: 2000 });
  for (const p of PARTS.core) assert.equal(s.offer(p).price, CORE_PRICES[p.rarity], p.id);
  for (const id of ['dragon', 'octopus']) assert.equal(part('core', id).price, 2000);
  for (const p of Object.values(PARTS).flat()) {
    assert.ok(p.price > 0, p.id);
    assert.equal(s.gift(p.slot, p.id).ok, false, p.id);
  }
  assert.equal(s.data.rippers.length, 1);
  assert.equal(s.battle(fight('p04', false)).coins, 25);
  assert.equal(s.buy('crown', 'ring').ok, true);
  balanced(s);
});

test('journal pays once per Riplord, including the alley, even when Cups come first', async () => {
  const store = storage(), s = begin(store);
  for (const c of CUPS) {
    assert.equal(s.cup(c.id, 0).coins, 0);
    assert.equal(s.cup(c.id, 3).coins, c.coins[3]);
  }
  const crew = { alley: { locals: NEIGHBOURS, riplord: RIPLORD } };
  const t = rules(s, id => crew[id], { stands: new Set(REGIONS) });
  for (const id of REGIONS) {
    if (id !== 'alley') {
      const { LOCALS, HERO, RIPLORD } = await import('../game/js/rip/cities/' + id + '/people.js');
      crew[id] = { locals: LOCALS, hero: HERO, riplord: RIPLORD };
      assert.ok(t.go(id).ok);
      t.find(id);
    }
    const { locals, hero, riplord } = crew[id];
    for (const l of locals) l.rival ? t.after(fight(l), id) : t.meet(id, l.id);
    if (hero) {
      assert.equal(t.after(fight(hero), id).coins, 0);
      assert.equal(s.owned('core', PLACE[id].hero), 0);
    }
    for (const q of at(id)) s.find(q.id);
    assert.equal(t.page(id).riplord, 'ready');
    const before = s.data.coins;
    assert.equal(s.finishPage(id), 0);
    assert.equal(t.after({ ...fight(riplord), quit: true }, id), null);
    assert.equal(t.after({ ...fight(riplord), me: -1 }, id), null);
    assert.equal(t.after(fight(riplord, false), id).coins, 0);
    assert.equal(s.data.coins, before);
    const win = t.after(fight(riplord), id);
    assert.equal(win.coins, id === REGIONS.at(-1) ? 750 + 300 : 750);
    assert.equal(t.after(fight(riplord), id).coins, 0);
    assert.equal(s.finishPage(id), 0);
    t.settle();
    assert.equal(s.data.coins - before, win.coins);
    balanced(s);
  }
  assert.equal(s.data.rippers.length, 1);
  assert.equal(s.owned('core', 'dragon'), 0);
  assert.ok(s.buy('core', 'dragon').ok);
  assert.equal(s.data.stats.spent, 2000);
  balanced(s);
  s.close();
  const back = open(store);
  assert.equal(back.catchup, 0);
  assert.equal(back.data.coins, s.data.coins);
  balanced(back);
});

test('legacy hero stamps earn nothing, actual pages pay once', () => {
  const store = storage(), s = begin(store);
  s.data.tour.cities = {
    mexico: { beat: { 'mexico-hero': 1 }, done: 1 },
    alley: { beat: { 'alley-riplord': 2 } },
    orem: { beat: { 'orem-riplord': 1 } },
    unknown: { beat: { 'unknown-riplord': 1 } },
  };
  s.close();
  const back = open(store);
  assert.equal(back.catchup, 1500);
  assert.equal(back.data.stats.earned, 1500);
  assert.equal(back.data.tour.cities.mexico.done, 0);
  back.close();
  assert.equal(open(store).catchup, 0);
});

test('the fifth piece pays, duplicate discoveries and parallel tabs do not pay twice', () => {
  const store = storage(), a = begin(store);
  a.flush();
  const b = open(store), q = SECRETS.find(s => s.kind === 'gather');
  for (const s of [a, b]) {
    for (let i = 0; i < 4; i++) s.bit(q.id, i);
    assert.equal(s.data.stats.earned, 0);
    assert.ok(s.bit(q.id, 4).first);
    assert.equal(s.find(q.id).first, false);
    assert.equal(s.data.stats.earned, 25);
    s.battle(fight('p04', false));
    s.close();
  }
  const back = open(store);
  assert.equal(back.data.stats.earned, 25 + 2 * PAY.lose);
  balanced(back);
});

test('each dream pays once, including dreams fulfilled by care', () => {
  const s = begin(null, 'gull');
  const win = () => ({ ...fight('p04'), stats: { dashes: 0, seconds: 14 } });
  s.active().bond = 100;
  const r = s.battle(win());
  assert.equal(r.dream.reward, 100);
  assert.equal(r.total, s.data.stats.earned);
  assert.equal(s.battle(win()).dream, null);
  while (s.data.coins < 500) s.battle(win());
  const dog = s.buy('core', 'bulldog').ripper;
  s.use(dog.id);
  dog.bond = 100;
  s.data.diary[dog.id].dream.n = 9;
  s.battle(fight('p04', false));
  const before = s.data.coins, care = s.care(dog.id);
  assert.equal(care.dream.reward, 100);
  assert.equal(s.data.coins - before, care.total);
  assert.equal(s.care(dog.id).total, 0);
  balanced(s);
});
