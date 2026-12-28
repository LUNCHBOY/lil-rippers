import assert from 'node:assert/strict';
import { open, merge } from '../game/js/rip/progress/save.js';
import { specOf } from '../game/js/rip/parts/catalogue.js';
import { STATS, RIPLORDS } from '../game/js/rip/words.js';
import { rules } from '../game/js/rip/tour/rules.js';
import { contender, FIELD } from '../game/js/rip/tour/championship.js';
import { CITIES, REGIONS, FINAL, region } from '../game/js/rip/tour/cities.js';
import { blankCity } from '../game/js/rip/tour/state.js';
import { RIPLORD } from '../game/js/rip/folk/neighbours.js';

const roster = { alley: { riplord: RIPLORD, locals: [] } };
for (const id of CITIES) {
  const m = await import('../game/js/rip/cities/' + id + '/people.js');
  roster[id] = { riplord: m.RIPLORD, locals: m.LOCALS, hero: m.HERO };
}
assert.deepEqual([...REGIONS].sort(), Object.keys(RIPLORDS).sort());
const data = new Map(),
  storage = {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, v),
    removeItem: (k) => data.delete(k),
  };
let save = open(storage),
  T = rules(save, (id) => roster[id]);
save.first('p03', { core: 'cat' });
for (const id of [...CITIES, 'alley']) {
  assert.equal(T.status(FINAL), 'shut');
  assert.equal(T.go(FINAL).ok, false);
  const city = (save.data.tour.cities[id] = blankCity());
  city.beat[id + '-riplord'] = 1;
}
assert.equal(T.status(FINAL), 'open');
assert.ok(T.go(FINAL).ok);
assert.equal(T.tickets, 0);
assert.ok(!save.data.tour.cities[FINAL].ticket);

let lastSkill = 0,
  lastStrength = T.seat(REGIONS.at(-1), REGIONS.at(-1) + '-riplord').strength;
for (const [i, id] of FIELD.entries()) {
  const q = T.finals,
    foe = contender(T),
    original =
      id === FINAL
        ? { person: { id: 'sailport-riplord' }, strength: lastStrength, skill: lastSkill }
        : T.seat(id, id + '-riplord'),
    spec = specOf(foe.ripper, foe);
  assert.deepEqual([q.titles, q.round, q.id, q.arena], [0, i, id, region(id).arena]);
  assert.equal(foe.person.id, original.person.id);
  if (id === FINAL) {
    assert.equal(foe.name, 'Lord Ripper');
    assert.equal(foe.ripper.core, 'dragon');
    assert.equal(foe.style, 'sovereign');
    assert.equal(q.crests, q.required);
  } else {
    assert.equal(foe.ripper.core, RIPLORDS[id].core);
    assert.equal(foe.ripper.crown, RIPLORDS[id].crown);
  }
  assert.equal(spec.bond, 4);
  assert.equal(
    STATS.reduce((s, k) => s + spec[k.id], 0),
    foe.strength,
  );
  assert.ok(foe.strength > lastStrength && foe.strength > original.strength);
  assert.ok(foe.skill > lastSkill && foe.skill > original.skill && foe.skill <= 1);
  lastStrength = foe.strength;
  lastSkill = foe.skill;
  const result = {
    seats: [{ person: 'p03', ripper: save.active() }, foe],
    arena: q.arena,
    me: 0,
    won: true,
    winner: 0,
    finals: q.total,
  };
  for (const bad of [
    { won: false, winner: 1 },
    { quit: true },
    { online: true },
    { me: -1 },
    { finals: undefined },
    { finals: i + 1 },
    { seats: [{}, original] },
  ]) {
    save.battle({ ...result, ...bad });
    assert.equal(T.finals.total, i);
  }
  save.battle(result);
  save.battle(result);
  save.battle({ ...result });
  assert.equal(T.finals.total, i + 1);
  save.flush();
  save = open(storage);
  T = rules(save, (id) => roster[id]);
  assert.equal(T.at, FINAL);
  assert.equal(T.finals.total, i + 1);
  if (id !== FINAL) assert.equal(save.data.tour.cities[id].beat[foe.person.id], 1);
}
assert.deepEqual([T.finals.titles, T.finals.round, T.finals.id], [1, 0, 'alley']);
assert.deepEqual(T.stamps, CITIES);
assert.equal(merge({ tour: { finals: 9 } }, { tour: { finals: 10 } }, { tour: { finals: 10 } }).tour.finals, 10);
console.log('All Riplords, rematches, saves, championship and title defence passed');
