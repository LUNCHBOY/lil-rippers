import assert from 'node:assert/strict';
import { Battle } from '../game/js/rip/sim/battle.js';
import { deal } from '../game/js/rip/sim/clash.js';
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
const bump = impact(1, T.ripHit.half);
close(bump.hurtHp, 1);
close(bump.backHp, 1);
assert.equal(bump.size, 1);
close(impact(1, 0.2, '', 0.8).backHp, 0.25); // recoil stays proportional
close(impact(1, 0.75).hurtHp, 1.5); // no extra damage above the minimum
for (const why of ['dash', 'back']) close(impact(1, 0.12, why).hurtHp, 1);
close(impact(1, 0.12, 'move').hurtHp, 0.24); // ranged effects keep their own damage
close(impact(2, T.ripHit.half).hurtHp, 3.48);
close(impact(3, T.ripHit.half).hurtHp, 4.62);
close(impact(3, 1).hurtHp, 38.5);
assert.equal(T.ripHit.flingPer, 31);
assert.equal(T.ripHit.dizzy, 0.35);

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
