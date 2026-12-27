// The rules of the tour with made-up people: from the alley Riplord to a full passport
import assert from 'node:assert/strict';
import { IDS, BOND, RIPLORDS } from '../game/js/rip/words.js';
import { open, tidy } from '../game/js/rip/progress/save.js';
import { check, part } from '../game/js/rip/parts/catalogue.js';
import { at as secretsOf } from '../game/js/rip/secrets/index.js';
import { CITIES, FIRST, LORD, PLACE, REGIONS, STANDS, TEST, isRegion, test } from '../game/js/rip/tour/cities.js';
import { CREATURES, entryOf, reachable } from '../game/js/rip/tour/creatures.js';
import { NEED, rules, stronger } from '../game/js/rip/tour/rules.js';
import fs from 'node:fs';
const ripper = (id) => check({ id: 'x' + id, name: 'Test', core: 'cat', crown: 'trio', weight: 'washer', tip: 'marble', bond: 0 }), // prettier-ignore
  who = (id, skill) => ({ id, name: id.toUpperCase(), rival: { ripper: ripper(id), cord: 'string', skill, style: 'dancer' } }), // prettier-ignore
  crew = Object.fromEntries(CITIES.map((c) => [c, { locals: [1, 2, 3, 4, 5].map((i) => who(`${c}-${i}`, i / 10)), hero: who(`${c}-hero`, 0.6), riplord: who(`${c}-riplord`, 0.1) }])), // prettier-ignore
  shut = (...open) => CITIES.map((c) => open.find(([id]) => id === c)?.[1] || 'shut'),
  begin = (o = {}) => {
    const save = open(null);
    save.first('p03', { core: 'schnauzer' });
    return {
      save,
      T: rules(save, (id) => crew[id], { stands: new Set(CITIES), now: () => 5000, ready: () => true, ...o }),
    };
  },
  fight = (id, won = true, me = 0) => {
    const seats = [];
    seats[me] = { person: 'p03' };
    seats[1 - me] = { person: id };
    return { me, won, winner: won ? me : 1 - me, seats };
  };
// ---- a region whose secrets are not built promises nothing that cannot be done
{
  const { save, T } = begin({ ready: () => false });
  T.beat('alley', 'alley-riplord');
  T.go('mexico');
  crew.mexico.locals.forEach((l) => T.beat('mexico', l.id));
  T.beat('mexico', 'mexico-hero');
  T.find('mexico');
  const p = T.page('mexico');
  assert.equal(p.riplord, '', 'nobody can be challenged');
  assert.equal(p.soon, true);
  assert.deepEqual(
    p.entries.filter((e) => e.kind === 'secret' || e.kind === 'riplord'),
    [],
  );
}
// ---- the first ticket
{
  const { save, T } = begin();
  assert.deepEqual(CITIES.map(T.status), shut());
  assert.deepEqual(T.why('mexico'), { line: 'Beat the alley Riplord', n: 0, need: 1 });
  save.data.stats.wins = 50;
  assert.equal(T.tickets, 0);
  assert.equal(T.go('mexico').ok, false);
  T.beat('alley', 'alley-riplord');
  assert.equal(T.tickets, 1);
  assert.deepEqual(CITIES.map(T.status), shut(['mexico', 'ticket']), 'it is for Mexico City');
  assert.equal(T.go('orem').ok, false);
  assert.deepEqual(T.go('mexico'), { ok: true, why: '', first: true });
  assert.equal(T.tickets, 0);
  assert.deepEqual(T.go('mexico'), { ok: true, why: '', first: false }, 'back whenever you like');
  save.data.stats.wins = 50;
  assert.equal(T.tickets, 0, 'more wins bring no more tickets');
  assert.equal(T.status('atlantis'), 'soon');
  assert.equal(T.go('atlantis').ok, false);
}
// Following a friend cannot bypass the map or spend a ticket on our behalf.
{
  const { enter, goTo } = await import('../game/js/rip/net/friends.js');
  const { save, T } = begin(), trips = [];
  const app = { save, go: (_, o) => trips.push(o.at) };
  const room = {
    on() {}, mine: () => false, me: {}, who: () => ({ here: true }),
    where: () => ({ at: 'mexico', do: 'menu' }),
  };
  enter(room, app);
  assert.equal(goTo('friend'), false);
  T.beat('alley', 'alley-riplord');
  assert.equal(goTo('friend'), false);
  assert.ok(T.go('mexico').ok);
  assert.ok(goTo('friend'));
  assert.deepEqual(trips, ['mexico']);
  enter(null);
}
// A city already visited under the old rules stays open, even before the first crest.
{
  const { save, T } = begin();
  save.data.tour.cities.mexico = { been: 1, beat: {}, done: 123, found: 0 };
  save.data.tour = tidy(save.data).tour;
  assert.ok(T.go('mexico').ok);
  assert.deepEqual(T.stamps, []);
  assert.equal(T.city('mexico').hero.beaten, 1, 'keep the hero credit from an old stamp');
  assert.equal(T.city('mexico').creatures[1].open, true);
  assert.equal(save.unlocked('core', 'colibri'), true);
  assert.equal(save.owned('core', 'colibri'), 0);
  assert.equal(save.through(), 0);
  assert.equal(T.go('orem').ok, false);
  T.beat('mexico', 'mexico-riplord');
  assert.ok(T.go('orem').ok);
  assert.equal(T.go('malibu').ok, false);
}
// ---- a city
{
  const { save, T } = begin();
  T.beat('alley', 'alley-riplord');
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
  assert.equal(save.buy('core', 'colibri').why, 'locked');
  assert.deepEqual([n.stamp, n.creature, T.tickets], [false, null, 0]);
  n = T.after(fight('mexico-hero'));
  assert.deepEqual([n.stamp, n.creature, n.tickets, n.full], [false, 'colibri', 0, false]);
  assert.equal(save.owned('core', 'colibri'), 0);
  assert.equal(save.unlocked('core', 'colibri'), true);
  assert.equal(save.buy('core', 'colibri').why, 'coins');
  assert.equal(T.page('mexico').entries.find(e => e.kind === 'hero').done, true);
  assert.deepEqual([T.city('mexico').stamp, T.tickets, T.stamps], [0, 0, []]);
  n = T.after(fight('mexico-hero'));
  assert.deepEqual([n.stamp, n.creature, T.tickets], [false, null, 0], 'one creature per hero');
  // all five
  n = T.after(fight('mexico-3'));
  assert.equal(n.charm, true);
  assert.deepEqual(T.gifts('mexico'), { sticker: false, charm: true });
  assert.equal(T.after(fight('mexico-3')).charm, false);
  assert.equal(T.go('anatolia').ok, false, 'the hero win alone cannot open another city');
  T.find('mexico');
  save.data.finds = Object.fromEntries(secretsOf('mexico').map(s => [s.id, 1]));
  assert.equal(T.page('mexico').riplord, 'ready');
  assert.equal(T.tickets, 0);
  assert.equal(T.after(fight('mexico-riplord', false)).stamp, false);
  assert.deepEqual(T.stamps, []);
  n = T.after(fight('mexico-riplord'));
  assert.deepEqual([n.stamp, n.crest, n.creature, n.tickets], [true, true, null, 1]);
  assert.deepEqual([T.city('mexico').stamp, T.stamps], [5000, ['mexico']]);
  assert.deepEqual(T.gifts('mexico'), { sticker: true, charm: true });
  n = T.after(fight('mexico-riplord'));
  assert.deepEqual([n.stamp, n.crest, n.tickets], [false, false, 0]);
  // the ticket is for a city of your choice
  assert.deepEqual(
    CITIES.map(T.status),
    CITIES.map((c) => (c === 'mexico' ? 'open' : 'ticket')),
  );
  assert.equal(T.go('anatolia').first, true);
  assert.deepEqual(CITIES.map(T.status), shut(['mexico', 'open'], ['anatolia', 'open']));
  assert.match(T.why('orem').line, /passport/);
  save.data.tour = tidy(save.data).tour;
  assert.deepEqual(rules(save).stamps, ['mexico'], 'keep earned stamps without loaded rosters');
  assert.equal(rules(save).tickets, 0, 'spending a ticket survives reload without rosters');
  assert.equal(T.go('orem').ok, false);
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
  T.beat('alley', 'alley-riplord');
  assert.equal(T.next('alley'), CITIES[0]);
  CITIES.forEach((id, i) => {
    assert.equal(T.go(id).ok, true, id);
    for (let k = 1; k <= NEED; k++) T.after(fight(`${id}-${k}`));
    const n = T.after(fight(id + '-hero'));
    assert.deepEqual([n.full, n.stamp, n.tickets], [false, false, 0]);
    for (let k = NEED + 1; k <= 5; k++) T.after(fight(id + '-' + k));
    T.find(id);
    for (const s of secretsOf(id)) save.data.finds[s.id] = 1;
    assert.equal(T.page(id).riplord, 'ready');
    const win = T.after(fight(id + '-riplord'));
    assert.deepEqual([win.full, win.stamp, win.tickets], [i === CITIES.length - 1, true, i === CITIES.length - 1 ? 0 : 1]);
    assert.equal(T.next(id), CITIES[i + 1] || null, 'the journey goes on by itself');
  });
  assert.deepEqual([T.full, T.stamps, T.tickets], [true, CITIES, 0]);
  // Only crests can arrive without a purchase, even when restoring missing rewards.
  save.gift = (slot, id) => (gifts.push(id), { ok: true });
  T.find('mexico');
  T.settle();
  assert.deepEqual(gifts.sort(), CITIES.map(id => 'crest_' + id).sort());
  save.gift = real;
  T.settle();
  T.settle();
  assert.equal(save.data.rippers.length, 1);
  save.data.tour = tidy(save.data).tour;
  save.data.coins = 1e6;
  for (const id of CITIES) {
    assert.equal(save.owned('sticker', 'crest_' + id), 1);
    for (const core of [PLACE[id].hero, PLACE[id].find]) {
      assert.equal(save.owned('core', core), 0, core);
      const spent = save.data.stats.spent;
      assert.equal(save.buy('core', core).ripper.core, core);
      assert.equal(save.data.stats.spent - spent, part('core', core).price);
      assert.equal(save.owned('core', core), 1, core);
    }
  }
}
// ---- the lists
{
  assert.equal(CREATURES.length, 50);
  assert.equal(new Set(CREATURES.map((c) => c.id)).size, 50);
  // those of the Riplords are at the end
  assert.deepEqual(CREATURES.slice(-12).map((c) => [c.id, c.from, reachable(c)]), ['alley', ...CITIES].map((id) => [RIPLORDS[id].core, 'lord', true]));
  for (const id of IDS.core) if (!Object.keys(PLACE).some((c) => !CITIES.includes(c) && [PLACE[c].find, PLACE[c].hero].includes(id))) assert.ok(entryOf(id), id); // prettier-ignore
  for (const c of CREATURES) assert.ok(c.line.length < 50 && !/[.]$/.test(c.line), c.line);
  assert.ok(CITIES.includes(FIRST));
  // a city is on the list exactly when its people are there and can battle
  for (const id of CITIES) {
    const file = new URL(`../game/js/rip/cities/${id}/people.js`, import.meta.url);
    if (!STANDS.has(id)) {
      if (fs.existsSync(file)) console.log(`note: ${id} has people. When its place is good too: put it into STANDS in tour/cities.js`); // prettier-ignore
      continue;
    }
    const { LOCALS, HERO, RIPLORD } = await import(file),
      all = [...LOCALS, HERO];
    if (!RIPLORD) console.log(`note: ${id} has no Riplord yet`);
    else {
      assert.ok(RIPLORD.id === `${id}-riplord` && RIPLORD.name && RIPLORD.look && RIPLORD.rival, `${id}: its Riplord`);
      assert.ok(RIPLORD.early.length === 3 && RIPLORD.ready && RIPLORD.beaten && RIPLORD.card.line && RIPLORD.at.length, `${id}: what its Riplord says`); // prettier-ignore
    }
    assert.equal(LOCALS.length, 5, id);
    assert.equal(new Set(all.map((p) => p.id)).size, 6, id);
    for (const p of all) {
      assert.ok(p.id.startsWith(id) && p.name && p.look && p.rival, `${id}: ${p.id}`);
      assert.deepEqual(check(p.rival.ripper)?.core, p.rival.ripper.core, p.id);
    }
  }
}
// ---- one whole region, from an empty page to a beaten Riplord
{
  const { save, T } = begin(),
    page = () => T.page('leshan'),
    state = () => [page().left, page().riplord],
    left = 5 + 1 + 1 + secretsOf('leshan').length;
  T.beat('alley', 'alley-riplord');
  T.go('mexico');
  for (const k of [1, 2, 3, 'hero']) T.after(fight(`mexico-${k}`));
  assert.deepEqual(state(), [left, 'early'], 'the page is there before one has been there');
  T.beat('mexico', 'mexico-riplord');
  T.go('leshan');
  assert.deepEqual(page().entries.map((e) => e.kind), [...Array(5).fill('local'), 'hero', 'creature', ...secretsOf('leshan').map(() => 'secret'), 'riplord']); // prettier-ignore
  assert.equal(new Set(page().entries.map((e) => e.id)).size, left + 1);
  for (const e of page().entries) assert.ok(e.id && e.hint && e.done === false && (e.name || e.kind === 'creature'), e.id); // prettier-ignore
  // the locals, the hero
  for (let k = 1; k <= 5; k++) assert.equal(T.after(fight(`leshan-${k}`)).riplord, false);
  assert.deepEqual(state(), [left - 5, 'early']);
  T.after(fight('leshan-hero'));
  assert.deepEqual(state(), [left - 6, 'early']);
  // the creature that hides: for sale from now on, and not given
  assert.deepEqual(T.find('leshan'), { creature: 'macaque' });
  assert.deepEqual(state(), [left - 7, 'early']);
  assert.equal(save.owned('core', 'macaque'), 0);
  assert.equal(save.unlocked('core', 'macaque'), true);
  assert.equal(save.unlocked('core', 'tortoise'), false);
  assert.deepEqual(T.city('leshan').creatures, [{ id: 'macaque', open: true }, { id: 'panda', open: true }]); // prettier-ignore
  // the secrets, as the save keeps them
  const secrets = secretsOf('leshan');
  save.data.finds = {};
  secrets.forEach((s, i) => {
    assert.deepEqual(state(), [secrets.length - i, 'early']);
    save.data.finds[s.id] = 7000 + i;
  });
  assert.deepEqual(state(), [0, 'ready']);
  // and the Riplord
  const seat = T.seat('leshan', 'leshan-riplord');
  assert.equal(seat.skill, LORD.leshan, 'as good as their region asks for');
  assert.deepEqual([seat.ripper.core, seat.ripper.crown, seat.ripper.name], ['pheasant', 'boss_leshan', 'Brocade']);
  assert.equal(check(seat.ripper)?.core, 'pheasant');
  let n = T.after(fight('leshan-riplord', false));
  assert.deepEqual([n.crest, n.won, page().riplord], [false, false, 'ready'], 'one may try again');
  n = T.after(fight('leshan-riplord'));
  assert.deepEqual([n.crest, n.stamp, page().riplord, page().entries.at(-1).done], [true, true, 'beaten', true]);
  assert.equal(save.owned('sticker', 'crest_leshan') > 0, true, 'the crest is yours');
  assert.equal(save.owned('core', 'pheasant'), 0, 'their Lil Ripper stays theirs');
  n = T.after(fight('leshan-riplord'));
  assert.deepEqual([n.crest, page().riplord], [false, 'beaten'], 'one crest, and a rematch whenever you like');
  assert.ok(T.seat('leshan', 'leshan-riplord').skill > LORD.leshan);
  // the same after closing the game, and nothing of it has gone to another region
  assert.deepEqual([T.page('orem').left, T.page('orem').riplord], [left, 'early']);
  assert.equal(T.page('mexico').left, 2 + 1 + secretsOf('mexico').length);
  assert.equal(T.page('home'), null);
}
// ---- the last battle can be the one that was missing
{
  const { save, T } = begin();
  T.beat('alley', 'alley-riplord');
  T.go('mexico');
  T.find('mexico');
  save.data.finds = Object.fromEntries(secretsOf('mexico').map((s) => [s.id, 1]));
  for (const k of [1, 2, 3, 4, 'hero']) assert.equal(T.after(fight(`mexico-${k}`)).riplord, false);
  assert.equal(T.after(fight('mexico-5')).riplord, true);
}
// ---- the alley: no ticket, no stamp. Who only talks is met, who battles is beaten
{
  const talker = { id: 'n1', name: 'One' },
    alley = { locals: [talker, who('n7', 0.1)], hero: null, riplord: who('alley-riplord', 0.1) },
    save = open(null);
  save.first('p03', { core: 'schnauzer' });
  const T = rules(save, (id) => (id === 'alley' ? alley : crew[id]), { stands: new Set(CITIES), ready: () => true });
  assert.deepEqual([T.page('alley').left, T.page('alley').entries.length], [2 + 5, 2 + 5 + 1]);
  assert.equal(T.meet('alley', 'n1'), true);
  assert.equal(T.meet('alley', 'n7'), true);
  assert.equal(T.page('alley').left, 6);
  assert.equal(T.beat('alley', 'n7'), true);
  assert.equal(T.beat('alley', 'n7'), false);
  save.data.finds = Object.fromEntries(secretsOf('alley').map((s) => [s.id, 1]));
  assert.equal(T.page('alley').riplord, 'ready');
  assert.equal(T.tickets, 0);
  const win = T.after(fight('alley-riplord'), 'alley');
  assert.deepEqual([win.crest, win.stamp, T.city('alley').stamp], [true, false, 0]);
  assert.equal(rules(save).tickets, 1, 'saved wins count before any roster loads');
  assert.deepEqual([T.page('alley').riplord, T.stamps, T.tickets], ['beaten', [], 1]);
}
// ---- nobody there yet, and the switch for whoever tests
{
  const { T } = begin(),
    bare = rules(open(null), () => null, { stands: new Set(CITIES), ready: () => true });
  assert.deepEqual([bare.page('seattle').riplord, bare.page('seattle').entries.length], ['', 2 + secretsOf('seattle').length]);
  assert.deepEqual(
    [REGIONS.length, isRegion('home'), Object.keys(LORD).filter(isRegion).length],
    [CITIES.length + 1, false, REGIONS.length],
  );
  assert.ok(REGIONS.every((id, i) => !i || LORD[id] > LORD[REGIONS[i - 1]]) && LORD.seattle === 0.82 && LORD.met === 0.84);
  const stood = new Set(STANDS);
  test('orem', { riplord: true });
  assert.deepEqual([T.page('orem').riplord, T.page('malibu').riplord], ['ready', 'early']);
  TEST.riplord.clear();
  TEST.ticket = false;
  for (const id of [...STANDS]) if (!stood.has(id)) STANDS.delete(id);
}
// ---- a round of testing: every finished city is open without a ticket, an unfinished one is not
{
  assert.equal(TEST.all, false, 'only when the server says so');
  TEST.all = true;
  const { T } = begin({ stands: new Set(['mexico', 'anatolia']) });
  assert.deepEqual(
    CITIES.map(T.status),
    CITIES.map((c) => (c === 'mexico' || c === 'anatolia' ? 'open' : 'soon')),
  );
  assert.deepEqual(
    [T.go('anatolia').first, T.go('anatolia').first, T.go('orem').ok, T.tickets],
    [true, false, false, 0],
  );
  TEST.all = false;
  assert.deepEqual(
    [T.status('anatolia'), T.status('mexico')],
    ['open', 'shut'],
    'the usual rules again, and what was visited stays',
  );
}
console.log('tour ok');
