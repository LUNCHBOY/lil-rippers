import test from 'node:test';
import assert from 'node:assert/strict';
import { KEY, open } from '../game/js/rip/progress/save.js';
import { ask, build, folk, last, one } from '../game/js/rip/progress/remember.js';
import { NEIGHBOURS } from '../game/js/rip/folk/neighbours.js';
import { CITIES } from '../game/js/rip/tour/cities.js';
const memory = () => { const m = new Map(); return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };

test('the people it counts are the people who live there', async () => {
  assert.deepEqual(folk('alley'), NEIGHBOURS.map((q) => q.id));
  for (const id of CITIES) assert.deepEqual(folk(id), (await import(`../game/js/rip/cities/${id}/people.js`)).LOCALS.map((q) => q.id));
});
test('somebody new gets what they say, and nothing is paid for it', () => {
  const S = memory(), save = open(S), a = ask(save.data);
  Object.assign(a, { who: 'p05', coins: 1234, battles: 80, wins: 50 });
  a.rippers.push({ ...one('cat'), name: 'Pickle', bond: 4, crown: 'saw' }, one('crab'));
  a.have['crown.saw'] = 2;
  a.have['tip.whisk'] = 1;
  a.looks['pattern.zigzag'] = 1;
  Object.assign(a.places, { alley: last('alley'), mexico: last('mexico'), orem: 4 });
  assert.ok(save.put(build(save.data, a)).ok);
  const d = open(S).data;
  assert.equal(d.who, 'p05');
  assert.equal(d.coins, 1234);
  assert.deepEqual(d.rippers.map((r) => [r.name, r.crown, r.bond]), [['Pickle', 'saw', 140], [d.rippers[1].name, d.rippers[1].crown, 10]]);
  const b = ask(d);
  assert.deepEqual([b.places.alley, b.places.mexico, b.places.orem, b.places.malibu], [last('alley'), last('mexico'), 4, 0]);
  assert.equal(b.have['crown.saw'], 2);
  assert.ok('tip.whisk' in b.have && 'pattern.zigzag' in b.looks && 'sticker.crest_mexico' in b.looks);
  // and the next ones cost nothing: asking and building again changes nothing
  assert.deepEqual(ask(build(d, b)), b);
});
test('what was won since stays, and the game before is kept', () => {
  const S = memory(), save = open(S);
  save.first('p02', { core: 'gull', name: 'Newbie', paint: { a: '#8fe3cf' } });
  save.data.rippers[0].bond = 17;
  save.touch(); save.flush();
  const mine = JSON.parse(JSON.stringify(save.data)), a = ask(save.data);
  a.rippers.push(one('cat'));
  save.put(build(save.data, a));
  assert.deepEqual({ ...save.data.rippers[0] }, mine.rippers[0]);
  assert.equal(save.data.rippers.length, 2);
  assert.equal(save.data.active, mine.active);
  assert.equal(save.data.coins, mine.coins);
  assert.match(S.m.get(KEY + '-aside-1'), /Newbie/);
});
