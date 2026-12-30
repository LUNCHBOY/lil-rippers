import assert from 'node:assert/strict';
import { Battle } from '../game/js/rip/sim/battle.js';
import { crash, deal, touch } from '../game/js/rip/sim/clash.js';
import { T, plainSpec } from '../game/js/rip/sim/rules.js';
import { specOf } from '../game/js/rip/parts/catalogue.js';

// Separate impact strength from how much gets through on each side of the collision.
function impact(strength, cut, why = '', share = 0.5) {
  const b = new Battle({ specs: [plainSpec(), plainSpec()] });
  const [a, target] = b.rippers;
  deal(b, a, target, strength, share, 1, 0, 0, 0, 0, why, cut);
  return b.events.find((e) => e.type === 'hit');
}

const close = (got, expected) => assert.ok(Math.abs(got - expected) < 1e-9, got + ' vs ' + expected);
const bump = impact(1, 0.12);
close(bump.hurtHp, 1);
close(bump.backHp, 1);
assert.equal(bump.size, 1);
close(impact(1, 0.8, '', 0.8).backHp, 0.25 * 0.8 * crash(1) * 100); // recoil stays proportional
close(impact(1, 0.75).hurtHp, 0.75 * crash(1) * 100); // no extra damage above the minimum
for (const why of ['dash', 'back']) close(impact(1, 0.12, why).hurtHp, 1);
close(impact(1, 0.12, 'move').hurtHp, 0.24); // ranged effects keep their own damage
// what two that meet lose grows evenly with how fast they meet: twice as fast is twice as much, with no step in it
const at = (v) => crash(T.ripHit.base + T.ripHit.per * v);
for (const v of [1, 2, 3]) close(at(2 * v), 2 * at(v));
close(impact(3, 1).hurtHp, 100 * crash(3));
close(impact(3, 1, 'move').hurtHp, 38.5); // a move keeps its own strength
// both show the same side: whoever is faster into it comes out of it better, in either seat, and two just as fast pay the same
function meet(va, vb) {
  const b = new Battle({ specs: [plainSpec(), plainSpec()] }), [a, o] = b.rippers;
  for (const r of [a, o]) Object.assign(r, { alive: 1, ground: 1, flown: 1, whole: 1, spin: 1, size: 1, y: 0, z: 0 });
  Object.assign(a, { x: -0.1, vx: va });
  Object.assign(o, { x: 0.1, vx: -vb });
  touch(b);
  return [a, o].map((r) => 1 - r.whole);
}
const [fast, slow] = meet(4, 0), [slow2, fast2] = meet(0, 4), [same, same2] = meet(2, 2);
assert.ok(slow > 2 * fast, `faster ${fast}, slower ${slow}`);
close(slow, slow2), close(fast, fast2), close(same, same2);
assert.equal(T.ripHit.flingPer, 31);
assert.equal(T.ripHit.dizzy, undefined); // a hit takes health, never spin

// Each build must keep exactly the same combat stats against any opponent, in either seat.
for (const strength of [160, 240, 264]) {
  const specs = [strength, strength + 40].map((value) =>
    specOf({ crown: 'trio', core: 'cat', weight: 'washer', tip: 'marble', bond: 0 }, { strength: value }),
  );
  const [low, high] = new Battle({ specs }).kits;
  for (const [seat, kit] of [low, high].entries()) {
    const mirror = new Battle({ specs: [specs[seat], specs[seat]] });
    assert.deepEqual(kit, mirror.kits[seat]);
  }
  for (const key of ['power', 'life', 'speed', 'mass', 'hp'])
    assert.ok(high[key] > low[key], key + ' advantage at ' + strength);
  assert.deepEqual(new Battle({ specs: specs.slice().reverse() }).kits, [high, low]);
}
