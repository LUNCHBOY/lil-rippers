import assert from 'node:assert/strict';
import { Battle, PHASE } from '../game/js/rip/sim/battle.js';
import { deal, hitStop, touch, wound } from '../game/js/rip/sim/clash.js';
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

// A stop holds both tops for exactly the specified ticks, including on a replay.
for (const [hp, ticks] of [
  [1, 0], [9.9, 0], [10, 6], [19.9, 6], [20, 10], [29.9, 10],
  [30, 14], [39.9, 14], [40, 18], [60, 18],
]) {
  const arena = setup(), [x, y] = arena.rippers;
  arena.bag.phase = PHASE.FIGHT;
  x.x = -0.5;
  y.x = 0.5;
  deal(arena, x, y, 2, 1, 1, 0, 0, 0, 0, 'move', hp / (100 * T.ripHit.solid));
  assert.equal(arena.freeze, ticks, hp + ' HP');
  const saved = arena.save(), pose = () => arena.rippers.map(r => [r.x, r.z, r.angle, r.thrown]);
  const at = pose();
  for (let i = 0; i < ticks; i++) {
    arena.step([null, null]);
    assert.deepEqual(pose(), at);
  }
  assert.equal(arena.freeze, 0);
  arena.step([null, null]);
  assert.notDeepEqual(pose(), at);
  const after = arena.hash();
  arena.load(saved);
  for (let i = 0; i <= ticks; i++) arena.step([null, null]);
  assert.equal(arena.hash(), after);
}
{
  const arena = setup(), [x, y] = arena.rippers;
  deal(arena, x, y, 2, 0.5, 1, 0, 0, 0, 0, '', 0.3);
  assert.equal(arena.freeze, 0, 'two small losses do not add up to a big hit');
  for (let i = 0; i < 8; i++) wound(arena, y, 0, 0.02, 'move');
  assert.equal(arena.freeze, 0, 'chip ticks never accumulate hit stop');
  wound(arena, y, 0, 0.15, 'wall');
  assert.equal(arena.freeze, 6);
}
{
  const arena = setup(), [x, y] = arena.rippers;
  arena.bag.phase = PHASE.FIGHT;
  Object.assign(x, { mv: numberOf(IDS.core.indexOf('horse'), false), mvT: 10, x: -0.2 });
  y.whole = 15 / y.hpMax;
  arena.step([null, null]);
  assert.ok(arena.events.some(e => e.type === 'hit'));
  assert.equal(arena.phase, PHASE.POINT, 'move knockout and finish share one pause');
  assert.equal(arena.freeze, 14);
}
{
  const arena = setup(), [x, y] = arena.rippers;
  y.whole = 42 / y.hpMax;
  deal(arena, x, y, 4, 1, 1, 0, 0, 0, 0, 'dash');
  arena.judge();
  assert.equal(arena.freeze, 18, 'the finish cannot shorten a big hit');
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
  assert.equal(arena.freeze, 0, 'the grab only chips');
  assert.equal(left(y.whole * arena.kits[1].hp), left(arena.kits[1].hp) - 1);
  for (; y.stuck > 1; y.stuck--) {
    arena.carry(y);
    assert.ok(Math.hypot(y.x, y.z) <= arena.land.foot + 1e-6, core);
  }
  const prior = y.whole;
  arena.carry(y);
  const hit = arena.events.find(e => e.type === 'hit');
  assert.equal(arena.freeze, hitStop(hit.hurtHp), 'the throw is the impact');
  assert.equal(y.stun, 0);
  assert.ok(y.whole < prior && y.vx > 0, core);
  assert.ok(Math.hypot(y.x, y.z) <= arena.land.foot + 1e-6);
  assert.equal(arena.bag.clash, T.ripHit.gap);
}
