// Getting stronger: the table of the regions, the parts of each, improving, the people one meets, and the same strength for everybody in cups
// and against friends. docs/PROGRESSION.md. (Whether a player keeps up is measured, not tested: tests/progress-regions.mjs)
import assert from 'node:assert/strict';
import { BOND, IDS, RIPLORDS, SAMPLES, blank } from '../game/js/rip/words.js';
import * as C from '../game/js/rip/parts/catalogue.js';
import {
  NEED,
  REGIONS,
  TABLE,
  TOP, TIERS, tierAt,
  among,
  priceOf,
  prize,
  strengthAt,
  toImprove,
} from '../game/js/rip/parts/strength.js';
import { open, tidy, merge } from '../game/js/rip/progress/save.js';
import { wayTo } from '../game/js/rip/progress/achievements.js';
import { at as secretsOf } from '../game/js/rip/secrets/index.js';
import { CITIES } from '../game/js/rip/tour/cities.js';
import { rules } from '../game/js/rip/tour/rules.js';
import { atHome, forFun, rival } from '../game/js/rip/cup/rivals.js';
import { makeCup, setup } from '../game/js/rip/cup/bracket.js';
import { seatOf } from '../game/js/rip/folk/town.js';
import { NEIGHBOURS, RIPLORD } from '../game/js/rip/folk/neighbours.js';
import { CAST } from '../game/js/cast/index.js';
const { PARTS, check, part, partsOf, specOf, statsOf, strengthOf } = C,
  sum = (o) => Object.values(o).reduce((a, b) => a + b, 0),
  four = (s) => ['power', 'stamina', 'speed', 'weight'].map((k) => s[k]),
  GEAR = ['crown', 'weight', 'tip'];

// ---- the table: every region is there, each stronger than the one before, its Riplord above its people
assert.deepEqual(REGIONS.map((r) => r.id).sort(), ['alley', ...CITIES].sort()); // prettier-ignore
assert.equal(strengthOf(blank()), 160);
assert.deepEqual(strengthAt('home'), { from: 160, to: 160, at: 160, lord: null });
assert.deepEqual(strengthAt('mexico'), { from: 180, to: 190, at: 185, lord: 195 });
TABLE.forEach((r, i) => {
  assert.equal(r.step, i);
  if (i) assert.ok(r.at > TABLE[i - 1].at && r.lord > r.at + 5, r.id);
});
assert.deepEqual([0, 1, 2, 3, 4, 5].map((k) => among('orem', k, 6)), [195, 197, 199, 201, 203, 205]); // prettier-ignore

// ---- parts: every kind comes from exactly one region, one for each place on a Lil Ripper, at least two without its Riplord
const from = REGIONS.flatMap((r) => partsOf(r.id));
assert.equal(new Set(from).size, from.length);
assert.deepEqual(new Set(from), new Set(GEAR.flatMap((s) => PARTS[s].filter((p) => p.step && (!p.city || CITIES.includes(p.city))))));
for (const r of REGIONS) {
  const l = partsOf(r.id);
  assert.ok(l.length >= 3 && l.filter((p) => p.way !== 'riplord').length >= 2, r.id);
  assert.deepEqual(new Set(l.map((p) => p.slot)), new Set(GEAR), r.id);
  for (const p of l) {
    assert.deepEqual([p.step, p.region, p.price, p.city ?? r.id], [r.step, r.id, priceOf(r.step), r.id]);
    // of the same step, the same strength: only the character differs
    assert.equal(strengthOf({ ...blank(), [p.slot]: p.id }), 160 + TIERS[tierAt(r.step)].bonus, p.id);
  }
}
for (const c of PARTS.core) assert.equal(strengthOf({ ...blank(), core: c.id }), 160, c.id);
assert.deepEqual(TIERS.map(t => t.price), [100, 150, 350, 750, 1500, 2500]);
assert.deepEqual(TABLE.map(r => tierAt(r.step)), [0,1,1,2,2,3,3,3,3,4,4,5,5]);
for (let i = 1; i <= TOP; i++) {
  assert.equal(toImprove(i), priceOf(TIERS[i].regions));
  assert.ok(TIERS[i - 1].price + toImprove(i) > TIERS[i].price);
}
// The same rarity preserves the stat differences between crowns.
for (let crown = 0; crown <= TOP; crown++) {
  const build = id => four(statsOf({ ...blank(), crown: id, steps: { crown } }));
  const teeth = build('trio'), daisy = build('petal');
  assert.deepEqual(teeth.map((v, i) => v - daisy[i]), [10, -12, 0, 2]);
}
const bonds = BOND.map((b) => strengthOf({ ...blank(), bond: b.at }));
bonds.forEach((v, i) => assert.ok(!i || v > bonds[i - 1], 'every level of a bond is worth something'));

// ---- the four stats always add up to what is shown, wherever the ends are, and stay inside them
const any = (l, i) => l[i % l.length];
for (let i = 0; i < 4000; i++) {
  const r = { ...blank(), core: any(IDS.core, i), crown: any(IDS.crown, i * 7 + 1), weight: any(IDS.weight, i * 5 + (i >> 4)), tip: any(IDS.tip, i * 3 + (i >> 6)), bond: (i * 13) % 200, steps: { crown: i % 12, weight: (i >> 2) % 12, tip: (i >> 4) % 12 } }; // prettier-ignore
  for (const how of [undefined, { fair: true }, { strength: 160 + (i % 151) }]) {
    const s = statsOf(r, how),
      n = strengthOf(r, how);
    assert.equal(sum(s), n);
    if (how) assert.equal(n, how.fair ? 200 : how.strength);
    for (const v of four(s)) assert.ok(Number.isInteger(v) && v >= 5 && v <= 95);
    assert.deepEqual(four(specOf(r, { person: 'p01', cord: 'zip', ...how })), four(s));
  }
}
for (const v of [NaN, -5, 1e9, '200', null, {}]) assert.ok(four(statsOf(SAMPLES[1], { strength: v })).every((n) => n >= 5 && n <= 95)); // prettier-ignore
// the shape stays: up to the ends every stat goes up by the same
{
  const [a, b] = [160, 260].map((strength) => four(statsOf(SAMPLES[1], { strength })));
  a.forEach((v, i) => assert.equal(b[i] - v, 25));
}

// ---- improving
const begin = () => {
    const s = open(null, { now: () => 1 });
    s.first('p01', { core: 'schnauzer' });
    s.data.coins = 1e5;
    return s;
  },
  pass = (s, id) => (s.data.tour.cities[id] = { been: 1, beat: { a: 1, b: 1, c: 1, [`${id}-riplord`]: 1 }, found: 0, done: 1 });
{
  for (const slot of GEAR) {
    const fresh = begin(), id = fresh.active()[slot];
    // a rarity opens at the bench when 1, 3, 5, 9 and 11 regions are finished, and not one sooner, whatever one can pay
    const l = ['alley', ...CITIES];
    for (let level = 1; level <= TOP; level++) {
      while (fresh.through() < TIERS[level].regions) {
        fresh.data.coins = 1e5;
        const kept = JSON.stringify(fresh.data);
        assert.equal(fresh.step(slot, id).why, 'region', `${slot} ${level} after ${fresh.through()}`);
        assert.equal(fresh.improve(slot, id).ok, false);
        assert.equal(JSON.stringify(fresh.data), kept); // nothing taken, nothing changed
        pass(fresh, l.shift());
      }
      fresh.data.coins = toImprove(level);
      assert.equal(fresh.improve(slot, id).ok, true, slot);
      assert.equal(fresh.data.coins, 0);
    }
    assert.equal(fresh.step(slot, id).why, 'top');
    assert.equal(fresh.through(), 11);
  }
  // what the bench says, and that it is told once when it opens
  {
    const n = begin(),
      q = () => n.step('crown', 'trio'),
      beat = (k) => (n.data.prized['alley.n' + k] = 1);
    n.data.coins = 0; // the region comes first, then the price
    assert.deepEqual([q().why, q().line, n.benchNews()], ['region', 'Beat 3 people in the alley (0 of 3)', 0]);
    beat(1), beat(2);
    assert.equal(q().line, 'Beat 3 people in the alley (2 of 3)');
    beat(3);
    assert.deepEqual([q().why, q().line, n.benchNews(), n.benchNews()], ['coins', undefined, 1, 0]);
    n.data.coins = 1e5;
    n.improve('crown', 'trio');
    assert.deepEqual([q().why, q().line], ['region', 'Finish 3 regions (1 of 3)']);
    // whoever had improved more before there was a gate keeps it, and is told only the best of what is open
    n.data.steps.crown.trio = 3;
    assert.equal(tidy(JSON.parse(JSON.stringify(n.data))).steps.crown.trio, 3);
    for (const id of CITIES.slice(0, 4)) pass(n, id);
    assert.deepEqual([n.benchNews(), n.benchNews()], [3, 0]);
    assert.equal(tidy(JSON.parse(JSON.stringify(n.data))).told['bench.3'], 1);
  }
  const s = begin(),
    r = s.active(),
    ask = () => s.step('crown', 'trio');
  assert.equal(s.through(), 0);
  pass(s, 'alley');
  assert.deepEqual(ask(), { step: 0, of: TOP, level: 0, price: toImprove(1), why: '' });
  s.data.coins = toImprove(1) - 1;
  assert.equal(ask().why, 'coins');
  assert.deepEqual(s.improve('crown', 'trio'), { ok: false, why: 'coins', step: 0, level: 0 });
  assert.equal(s.data.coins, toImprove(1) - 1);
  s.data.coins = 1e5;
  const what = strengthOf(s.better(r, 'crown'));
  assert.deepEqual(s.improve('crown', 'trio'), { ok: true, why: '', step: 1, level: 1 });
  assert.deepEqual([strengthOf(r), what, s.data.coins, r.steps.crown], [168, 168, 1e5 - toImprove(1), 1]);
  assert.equal(ask().why, 'region');
  // it is the kind of part that is better, wherever it is worn, and it waits while something else is worn
  s.buy('core', 'crab');
  assert.equal(s.data.rippers[1].steps.crown, 1);
  s.buy('crown', 'ring');
  assert.deepEqual([s.wear(r, 'crown', 'ring').steps.crown, s.wear(s.wear(r, 'crown', 'ring'), 'crown', 'trio').steps.crown], [0, 1]); // prettier-ignore
  s.fit(r.id, 'crown', 'ring');
  assert.deepEqual([strengthOf(r), r.steps.crown], [160, 0]);
  s.fit(r.id, 'crown', 'trio');
  assert.equal(strengthOf(r), 168);
  assert.equal(s.step('crown', 'saw').why, 'missing');
  assert.deepEqual([s.step('core', 'cat').why, s.step('cord', 'zip').why, s.improve('crown', 'boss_alley').ok, s.improve('__proto__', 'x').ok], ['missing', 'missing', false, false]); // prettier-ignore
  // to the very end, and no further. A favourite from the first day is as strong as the newest one
  for (const id of CITIES) pass(s, id);
  while (s.improve('crown', 'trio').ok);
  assert.equal(s.through(), REGIONS.length);
  assert.deepEqual([ask().step, ask().level, ask().why, ask().price], [TOP, TOP, 'top', 0]);
  assert.equal(strengthOf(s.wear(r, 'crown', 'trio')), strengthOf(s.wear(r, 'crown', partsOf(REGIONS.at(-1).id).find((p) => p.slot === 'crown').id))); // prettier-ignore
  // saved and read again, and nobody can write themselves stronger than the top
  const d = JSON.parse(JSON.stringify(s.data));
  assert.deepEqual(tidy(d).steps, s.data.steps);
  const old = structuredClone(d);
  delete old.tiered;
  old.steps.crown.trio = 7;
  const migrated = tidy(old);
  assert.equal(migrated.steps.crown.trio, 3);
  assert.deepEqual(tidy(migrated).steps, migrated.steps);
  const before = s.data.stats.spent;
  assert.equal(s.buy('crown', 'trio').part.rarity, 'mythic');
  assert.equal(s.data.stats.spent - before, 2500);
  d.steps = { crown: { trio: 500, saw: 3, nope: 2 }, weight: 'x' };
  d.rippers[0].steps = { crown: 90, weight: 90, tip: 90 };
  assert.deepEqual(tidy(d).steps, { crown: { trio: TOP }, weight: {}, tip: {} });
  assert.deepEqual(tidy(d).rippers[0].steps, { crown: TOP, weight: 0, tip: 0 });
  assert.equal(strengthOf(check({ ...blank(), steps: { crown: 99, weight: 99, tip: 99 } })), 316);
  assert.equal(merge({ prized: {} }, { prized: { 'a.b': 1 } }, { prized: { 'a.b': 1 } }).prized['a.b'], 1);
}
// a new one of everything one has done: well above the last region, so that it lasts through the World Championship
{
  const r = { ...blank(), bond: 150, steps: { crown: TOP, weight: TOP, tip: TOP } };
  assert.equal(strengthOf(r), 340);
}

// ---- what opens the parts of a region: three people, two secrets, its Riplord. For sale, never given
for (const { id } of REGIONS) {
  const s = begin(),
    of = (way) => partsOf(id).filter((p) => p.way === way),
    is = () => ['people', 'secrets', 'riplord'].map((w) => of(w).every((p) => s.unlocked(p.slot, p.id)));
  assert.deepEqual(is(), [false, false, false], id);
  assert.deepEqual(s.news(), []);
  const beat = (who) => {
    s.battle({ me: 0, won: true, winner: 0, points: [3, 0], stats: {}, finishes: [], seats: [{ ripper: s.active() }, { person: { id: who }, region: id, ripper: blank() }] }); // prettier-ignore
  };
  beat('a'), beat('b'), beat('b');
  const w = s.wayOf(of('people')[0].slot, of('people')[0].id);
  assert.deepEqual([w.region, w.by, w.have, w.need, w.open], [id, 'people', 2, NEED.people, false]);
  assert.deepEqual(wayTo(of('people')[0], s.data).at, [2, 3]);
  assert.deepEqual(is(), [false, false, false], id);
  beat('c');
  assert.deepEqual(is(), [true, false, false], id);
  assert.deepEqual(s.news(), of('people'));
  assert.deepEqual(s.news(), []);
  for (const q of secretsOf(id).slice(0, NEED.secrets)) s.find(q.id);
  assert.deepEqual(is(), [true, true, false], id);
  beat(`${id}-riplord`);
  assert.deepEqual(is(), [true, true, true], id);
  assert.deepEqual(s.news(), [...of('secrets'), ...of('riplord')]);
  for (const p of partsOf(id)) {
    assert.equal(s.owned(p.slot, p.id), 0);
    assert.ok(s.buy(p.slot, p.id).ok, p.id);
  }
}

// ---- whoever is beaten for the first time pays more, once, and further on more
{
  const s = begin(),
    go = (region, id, won = true) => s.battle({ me: 0, won, winner: won ? 0 : 1, points: [3, 0], stats: {}, finishes: [], seats: [{ ripper: s.active() }, { person: { id }, region, ripper: blank() }] }), // prettier-ignore
    more = (q) => q.lines.find((l) => l.name === 'First win')?.coins || 0;
  assert.deepEqual([go('mexico', 'x', false), go('mexico', 'x'), go('mexico', 'x'), go('orem', 'y'), go(undefined, 'z')].map(more), [0, prize('mexico'), 0, prize('orem'), 0]); // prettier-ignore
  assert.ok(prize('orem') > prize('mexico'));
  // the strength before and after, when a level of the bond comes
  s.active().bond = 9;
  const q = go('orem', 'y');
  assert.deepEqual(q.strength, { from: 160, to: 164 });
}

// ---- everybody one can meet has the strength of their region, whoever wrote them
{
  const s = begin(),
    all = { alley: { locals: NEIGHBOURS, hero: null, riplord: RIPLORD } };
  for (const id of CITIES) {
    const m = await import(`../game/js/rip/cities/${id}/people.js`);
    all[id] = { locals: m.LOCALS, hero: m.HERO, riplord: m.RIPLORD };
  }
  const T = rules(s, (id) => all[id]),
    is = (seat) => strengthOf(seat.ripper, seat);
  for (const { id, at, lord } of REGIONS) {
    const them = [...all[id].locals, all[id].hero].filter((p) => p?.rival).map((p) => is(T.seat(id, p.id)));
    for (const n of them) assert.ok(n >= at - 5 && n <= at + 5, id);
    if (id !== 'alley') assert.deepEqual([them[0], them.at(-1)], [at - 5, at + 5]);
    const boss = T.seat(id, `${id}-riplord`);
    assert.deepEqual([is(boss), boss.region, boss.ripper.crown], [lord, id, RIPLORDS[id].crown]);
    assert.equal(sum(Object.fromEntries(['power', 'stamina', 'speed', 'weight'].map((k) => [k, specOf(boss.ripper, boss)[k]]))), lord); // prettier-ignore
  }
  for (const p of CAST) {
    assert.equal(is(atHome(p.id)), 160);
    const q = seatOf(p);
    if (q) assert.ok(is(q) >= 165 && is(q) <= 175, p.id);
  }
}

// ---- whoever plays for fun is kind to somebody who loses, but not when it is strength that is missing
{
  const q = { skill: 0.3 },
    at = (under) => forFun(q, 0, under);
  assert.deepEqual(at(12), forFun(q, 0));
  assert.ok(at(26).skill > at(12).skill && at(26).skill < 0.3 && at(26).gentle < at(12).gentle && at(26).gentle > 0);
  for (const n of [40, 150]) assert.ok(Math.abs(at(n).skill - 0.3) < 1e-9 && at(n).gentle === 0);
  assert.deepEqual(at(-50), forFun(q, 0));
}

// ---- cups and friends: strength 200 for everybody, the same bond, and the same on both computers
{
  const strong = { ...SAMPLES[2], bond: 200, steps: { crown: 9, weight: 9, tip: 9 } },
    weak = { ...SAMPLES[2], bond: 0, steps: { crown: 0, weight: 0, tip: 0 } },
    spec = (r) => specOf(r, { person: 'p02', cord: 'zip', fair: true });
  assert.deepEqual(spec(strong), spec(weak));
  assert.deepEqual(spec(JSON.parse(JSON.stringify(strong))), spec(strong));
  assert.equal(spec(weak).bond, C.FAIR.bond);
  assert.ok(C.FAIR.bond >= 3, 'all moves');
  // fair goes before a strength that somebody sends along
  assert.deepEqual(specOf(strong, { person: 'p02', cord: 'zip', fair: true, strength: 380 }), spec(weak));
  for (const id of ['harbour', 'summit', 'alley']) {
    const cup = makeCup({ id, seed: 5, humans: [{ id: 1, person: 'p02', ripper: strong, cord: 'zip', name: 'a' }, { id: 2, person: 'p03', ripper: weak, cord: 'zip', name: 'b' }] }); // prettier-ignore
    for (const m of cup.matches.slice(0, 4)) {
      const a = setup(cup, m.id),
        b = setup(JSON.parse(JSON.stringify(cup)), m.id);
      assert.deepEqual(a.specs, b.specs);
      a.specs.forEach((q, i) => {
        assert.equal(sum(Object.fromEntries(['power', 'stamina', 'speed', 'weight'].map((k) => [k, q[k]]))), 200, id);
        assert.equal(q.bond, C.FAIR.bond);
        assert.equal(strengthOf(a.seats[i].ripper, { fair: true }), 200);
      });
    }
  }
  assert.ok(rival('p01').ripper);
}
console.log('strength: fine');
