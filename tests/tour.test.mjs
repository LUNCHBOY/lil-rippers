// The rules of the tour with made-up people: from the third win in the alley to a full passport
import assert from 'node:assert/strict';
import { IDS, BOND } from '../game/js/rip/words.js';
import { open } from '../game/js/rip/progress/save.js';
import { check, part } from '../game/js/rip/parts/catalogue.js';
import { CITIES, FIRST, PLACE, STANDS, TEST } from '../game/js/rip/tour/cities.js';
import { CREATURES, entryOf } from '../game/js/rip/tour/creatures.js';
import { NEED, WINS, rules, stronger } from '../game/js/rip/tour/rules.js';
import fs from 'node:fs';
const ripper = (id) => check({ id: 'x' + id, name: 'Test', core: 'cat', crown: 'trio', weight: 'washer', tip: 'marble', bond: 0 }), // prettier-ignore
  who = (id, skill) => ({ id, name: id.toUpperCase(), rival: { ripper: ripper(id), cord: 'string', skill, style: 'dancer' } }), // prettier-ignore
  crew = Object.fromEntries(CITIES.map((c) => [c, { locals: [1, 2, 3, 4, 5].map((i) => who(`${c}-${i}`, i / 10)), hero: who(`${c}-hero`, 0.6) }])), // prettier-ignore
  begin = (o = {}) => {
    const save = open(null);
    save.first('p03', { core: 'cat' });
    return { save, T: rules(save, (id) => crew[id], { stands: new Set(CITIES), now: () => 5000, ...o }) };
  },
  fight = (id, won = true, me = 0) => {
    const seats = [];
    seats[me] = { person: 'p03' };
    seats[1 - me] = { person: id };
    return { me, won, winner: won ? me : 1 - me, seats };
  };
// ---- the first ticket
{
  const { save, T } = begin();
  assert.deepEqual(CITIES.map(T.status), ['shut', 'shut', 'shut', 'shut']);
  assert.deepEqual(T.why('mexico'), { line: 'Win 3 battles', n: 0, need: WINS });
  save.data.stats.wins = 2;
  assert.equal(T.tickets, 0);
  assert.equal(T.go('mexico').ok, false);
  save.data.stats.wins = 3;
  assert.equal(T.tickets, 1);
  assert.deepEqual(CITIES.map(T.status), ['ticket', 'shut', 'shut', 'shut'], 'it is for Mexico City');
  assert.equal(T.go('orem').ok, false);
  assert.deepEqual(T.go('mexico'), { ok: true, why: '', first: true });
  assert.equal(T.tickets, 0);
  assert.deepEqual(T.go('mexico'), { ok: true, why: '', first: false }, 'back whenever you like');
  save.data.stats.wins = 50;
  assert.equal(T.tickets, 0, 'more wins bring no more tickets');
  assert.equal(T.status('atlantis'), 'soon');
  assert.equal(T.go('atlantis').ok, false);
}
// ---- a city
{
  const { save, T } = begin();
  save.data.stats.wins = 3;
  assert.equal(T.after(fight('mexico-1')), null, 'not there yet');
  T.go('mexico');
  assert.equal(T.after(fight('p05')), null, 'one of the cast counts for nothing here');
  assert.equal(T.after({ ...fight('mexico-1'), me: -1 }), null, 'only watched');
  assert.equal(T.after({ ...fight('mexico-1'), quit: true }), null);
  assert.equal(T.after(null), null);
  let n = T.after(fight('mexico-4', false));
  assert.deepEqual([n.won, n.first, n.left, n.hero], [false, false, 3, false]);
  let c = T.city('mexico');
  assert.deepEqual([c.locals[3].met, c.locals[3].beaten, c.locals[0].met, c.beaten, c.left], [true, 0, false, 0, 3]);
  // any three, in any order, in either seat. The same one twice is one
  n = T.after(fight('mexico-4', true, 1));
  assert.deepEqual([n.won, n.first, n.left, n.hero], [true, true, 2, false]);
  n = T.after(fight('mexico-4'));
  assert.deepEqual([n.first, n.left], [false, 2]);
  T.after(fight('mexico-1'));
  assert.equal(T.city('mexico').hero.here, false);
  // an entry in the seat does as well as an id
  n = T.after({ ...fight('x'), seats: [{}, { person: crew.mexico.locals[4] }] });
  assert.deepEqual([n.left, n.hero, n.stamp], [0, true, false]);
  assert.equal(T.city('mexico').hero.here, true);
  assert.equal(T.after(fight('mexico-2')).hero, false, 'the hero comes once');
  // the hero
  n = T.after(fight('mexico-hero', false));
  assert.deepEqual([n.stamp, n.creature, T.tickets], [false, null, 0]);
  n = T.after(fight('mexico-hero'));
  assert.deepEqual([n.stamp, n.creature, n.tickets, n.full], [true, 'colibri', 1, false]);
  assert.deepEqual([T.city('mexico').stamp, T.tickets, T.stamps], [5000, 1, ['mexico']]);
  n = T.after(fight('mexico-hero'));
  assert.deepEqual([n.stamp, n.creature, T.tickets], [false, null, 1], 'one stamp a city');
  // all five
  n = T.after(fight('mexico-3'));
  assert.equal(n.charm, true);
  assert.deepEqual(T.gifts('mexico'), { sticker: true, charm: true });
  assert.equal(T.after(fight('mexico-3')).charm, false);
  // the ticket is for a city of your choice
  assert.deepEqual(CITIES.map(T.status), ['open', 'ticket', 'ticket', 'ticket']);
  assert.equal(T.go('anatolia').first, true);
  assert.deepEqual(CITIES.map(T.status), ['open', 'shut', 'shut', 'open']);
  assert.equal(T.why('orem').line, 'Needs a stamp');
  assert.equal(T.at, 'anatolia');
  T.home();
  assert.equal(T.at, '');
  // looking for something
  assert.deepEqual(T.find('anatolia'), { creature: 'tortoise' });
  assert.equal(T.find('anatolia'), null);
  assert.equal(T.find('orem'), null);
  assert.equal(T.meet('anatolia', 'anatolia-2'), true);
  assert.equal(T.meet('anatolia', 'anatolia-2'), false);
}
// ---- rematches
{
  const w = who('a', 0.3),
    s = [0, 1, 2, 5, 9].map((n) => stronger(w, n));
  assert.deepEqual([s[0].skill, s[0].ripper.bond], [0.3, 0]);
  for (let i = 1; i < s.length; i++)
    assert.ok(s[i].skill >= s[i - 1].skill && s[i].ripper.bond >= s[i - 1].ripper.bond);
  assert.deepEqual([s[1].skill, s[1].ripper.bond, s[2].ripper.bond, s[4].ripper.bond], [0.36, BOND[1].at, BOND[2].at, BOND[2].at]); // prettier-ignore
  assert.equal(s[3].skill, s[4].skill, 'it ends somewhere');
  assert.equal(stronger(who('b', 0.95), 5).skill, 0.95, 'nobody gets worse');
  assert.ok(stronger(who('b', 0.8), 5).skill <= 0.92);
  assert.equal(w.rival.ripper.bond, 0, 'the person stays as they are');
  assert.ok(check(s[4].ripper));
}
// ---- the passport is full
{
  const { save, T } = begin(),
    gifts = [],
    real = save.gift;
  save.gift = undefined; // first a save that cannot take them
  save.data.stats.wins = 3;
  CITIES.forEach((id, i) => {
    assert.equal(T.go(id).ok, true, id);
    for (let k = 1; k <= NEED; k++) T.after(fight(`${id}-${k}`));
    const n = T.after(fight(id + '-hero'));
    assert.deepEqual([n.full, n.tickets], [i === 3, i === 3 ? 0 : 1]);
  });
  assert.deepEqual([T.full, T.stamps, T.tickets], [true, CITIES, 0]);
  // creatures go into the box as soon as the save can take them, and only those the game knows
  const known = IDS.core.length;
  save.gift = (slot, id) => (gifts.push(id), { ok: true });
  T.find('mexico');
  const want = CITIES.map((c) => PLACE[c].hero).concat(PLACE.mexico.find).filter((id) => IDS.core.includes(id)); // prettier-ignore
  assert.deepEqual([...gifts].sort(), want.sort(), `${known} creatures known`);
  // and with the save's own way of giving: each of them once, however often one comes by
  if (real) {
    save.gift = real;
    T.settle();
    T.settle();
    for (const id of want) assert.equal(save.owned('core', id), 1, id);
  }
}
// ---- the lists
{
  assert.equal(CREATURES.length, 24);
  assert.equal(new Set(CREATURES.map((c) => c.id)).size, 24);
  for (const id of IDS.core) assert.ok(entryOf(id), id);
  for (const c of CREATURES) assert.ok(c.line.length < 50 && !/[.]$/.test(c.line), c.line);
  assert.ok(CITIES.includes(FIRST));
  // a city is on the list exactly when its people are there and can battle
  for (const id of CITIES) {
    const file = new URL(`../game/js/rip/cities/${id}/people.js`, import.meta.url);
    if (!STANDS.has(id)) {
      if (fs.existsSync(file)) console.log(`note: ${id} has people. When its place is good too: put it into STANDS in tour/cities.js`); // prettier-ignore
      continue;
    }
    const { LOCALS, HERO } = await import(file),
      all = [...LOCALS, HERO];
    assert.equal(LOCALS.length, 5, id);
    assert.equal(new Set(all.map((p) => p.id)).size, 6, id);
    for (const p of all) {
      assert.ok(p.id.startsWith(id) && p.name && p.look && p.rival, `${id}: ${p.id}`);
      assert.deepEqual(check(p.rival.ripper)?.core, p.rival.ripper.core, p.id);
    }
  }
}
// ---- a round of testing: every finished city is open without a ticket, an unfinished one is not
{
  assert.equal(TEST.all, false, 'only when the server says so');
  TEST.all = true;
  const { T } = begin({ stands: new Set(['mexico', 'anatolia']) });
  assert.deepEqual(CITIES.map(T.status), CITIES.map((c) => (c === 'mexico' || c === 'anatolia' ? 'open' : 'soon')));
  assert.deepEqual([T.go('anatolia').first, T.go('anatolia').first, T.go('orem').ok, T.tickets], [true, false, false, 0]);
  TEST.all = false;
  assert.deepEqual([T.status('anatolia'), T.status('mexico')], ['open', 'shut'], 'the usual rules again, and what was visited stays');
}
console.log('tour ok');
