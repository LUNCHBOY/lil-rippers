import assert from 'node:assert/strict';
import { Battle } from '../game/js/rip/sim/battle.js';
import { touch } from '../game/js/rip/sim/clash.js';
import { plainSpec, T } from '../game/js/rip/sim/rules.js';
import { IDS } from '../game/js/rip/words.js';
import { numberOf } from '../game/js/rip/sim/moves.js';
import { left, lossText } from '../game/js/rip/fx/health.js';

function setup() {
  const b = new Battle({ specs: [plainSpec(), plainSpec()] });
  for (const r of b.rippers)
    Object.assign(r, { alive: 1, ground: 1, flown: 1, whole: 1, spin: 1, size: 1, x: 0, y: 0, z: 0 });
  return b;
}

const b = setup(), [a, o] = b.rippers;
function meet() {
  Object.assign(a, { x: -0.1, vx: 0.01, z: 0 });
  Object.assign(o, { x: 0.1, vx: -0.01, z: 0 });
  b.events.length = 0;
  touch(b);
}
meet();
assert.ok(b.events.find(e => e.type === 'hit').hurtHp >= 1);
const hp = () => b.rippers.map((r, i) => left(r.whole * b.kits[i].hp));
const before = hp();
meet();
assert.deepEqual(hp(), before, 'continuous overlap cannot drain health every frame');
o.x = 1;
touch(b);
const heat = a.heat, clash = b.bag.clash;
b.bag.scrape = 7; // floor sparks have a separate cooldown
meet();
assert.ok(clash > 0);
assert.equal(b.bag.clash, clash);
assert.equal(a.heat, heat);
assert.deepEqual(hp(), before.map(n => left(n - 1)));
assert.deepEqual(b.events.filter(e => e.type === 'hurt').map(e => lossText(e.hp)), ['-1', '-1']);
assert.equal(lossText(1), '-1');
assert.equal(lossText(0.004), '<0.1');
assert.equal(left(0.004), 0.1);
assert.equal(left(0), 0);
for (const [core, big] of [['crab', false], ['crab', true], ['sealion', true], ['pelican', false],
  ['macaque', false], ['hippo', false], ['kangal', true], ['crocodile', true]]) {
  const arena = setup(), [x, y] = arena.rippers;
  Object.assign(x, { mv: numberOf(IDS.core.indexOf(core), big), grab: 10, grabK: 20,
    x: arena.land.foot - 0.01, stickX: 1, rx: 1 });
  y.x = x.x + 0.1;
  arena.grip(x, y);
  assert.equal(left(y.whole * arena.kits[1].hp), left(arena.kits[1].hp) - 1);
  for (; y.stuck > 1; y.stuck--) {
    arena.carry(y);
    assert.ok(Math.hypot(y.x, y.z) <= arena.land.foot + 1e-6, core);
  }
  const prior = y.whole;
  arena.carry(y);
  assert.equal(y.stun, 0);
  assert.ok(y.whole < prior && y.vx > 0, core);
  assert.ok(Math.hypot(y.x, y.z) <= arena.land.foot + 1e-6);
  assert.equal(arena.bag.clash, T.ripHit.gap);
}
