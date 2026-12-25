import test from 'node:test';
import assert from 'node:assert/strict';
import { CAST } from '../game/js/cast/index.js';
import { whole, wayOf, shoutOf } from '../game/js/rip/stage/who.js';
const ids = CAST.map((p) => p.id);
test('the cast keep their own cheer and shout, by id or whole', () => {
  for (const p of CAST) {
    assert.equal(whole(p.id), p);
    assert.equal(whole(p), p);
    assert.equal(wayOf(p), p.id);
    assert.equal(shoutOf(p), p.id);
  }
});
test('anybody else gets one of the fourteen, always the same, never the way of the baby', () => {
  const seen = new Set();
  for (let i = 0; i < 200; i++) {
    const p = { id: 'x' + i };
    assert.equal(whole(p), p);
    assert.ok(ids.includes(wayOf(p)) && wayOf(p) !== 'p14' && wayOf(p) === wayOf({ id: 'x' + i }));
    assert.ok(ids.includes(shoutOf(p)));
    seen.add(wayOf(p));
  }
  assert.ok(seen.size > 9);
  assert.equal(shoutOf({ id: 'x', shout: 'p05' }), 'p05');
  assert.ok(ids.includes(shoutOf({ id: 'x', shout: 'nobody' })));
});
