// Somebody made in the game is one short text: it must come back the same, and nothing a stranger sends may break anything
import test from 'node:test';
import assert from 'node:assert/strict';
import { FIRST, SPECIALS, clean, entryOf, idOf, isMade, recipeOf, roll } from '../game/js/cast/made.js';
import { CAST, personOf } from '../game/js/cast/index.js';
import { find } from '../game/js/net/cast.js';
import { checkPerson, checkSeat, specOf, SHOUTS } from '../game/js/rip/parts/catalogue.js';
import { shoutOf, wayOf, whole } from '../game/js/rip/stage/who.js';
import { blank } from '../game/js/rip/words.js';
import { tidy } from '../game/js/rip/progress/save.js';

test('there and back', () => {
  for (let i = 0; i < 400; i++) {
    const id = idOf({ ...roll(), name: ['Zoë', '你好', 'O’Neil 3', '🙂🙂', ''][i % 5] });
    assert.ok(isMade(id) && id.length < 200);
    assert.equal(idOf(recipeOf(id)), id);
    assert.equal(entryOf(id).id, id);
  }
  assert.equal(recipeOf(idOf({ name: '你好' })).name, '你好');
});
test('from strangers', () => {
  const id = idOf(FIRST);
  for (const v of [null, 7, {}, '', 'me1', 'me1zz', id + '!', id.slice(0, -2), id + 'A'.repeat(200), 'me1' + '_'.repeat(id.length - 4) + '.']) {
    const p = checkPerson(v);
    assert.ok(personOf(p).look && personOf(p).name);
  }
  assert.deepEqual(clean({ skin: 'url(x)', eyes: '__proto__', height: NaN, hair: 'constructor', name: { a: 1 } }), clean({}));
  assert.ok(!/[<>]/.test(entryOf(idOf({ name: '<b>' })).id));
});
test('they play like everybody', () => {
  for (const sig of SPECIALS) {
    const id = idOf({ ...roll(), sig, name: 'Pip' }),
      p = whole(id);
    assert.equal(personOf(shoutOf(p)).sig, sig);
    assert.ok(CAST.some((q) => q.id === wayOf(p)));
    assert.equal(specOf(blank(), { person: shoutOf(p) }).shout, SHOUTS.indexOf(sig));
    assert.equal(find(id).id, id);
    const s = checkSeat({ person: id, ripper: blank(), cord: 'string' });
    assert.equal(s.person, id);
    assert.equal(s.name, 'Pip');
  }
});
test('kept in the save', () => {
  const id = idOf({ name: 'Pip' });
  assert.deepEqual(tidy({ made: [id, id, 'nonsense', 3] }).made, [id]);
});
