import assert from 'node:assert/strict';
import { Battle, PHASE } from '../game/js/rip/sim/battle.js';
import { plainSpec, SHOUTS } from '../game/js/rip/sim/rules.js';
import { PATCH } from '../game/js/rip/sim/state.js';
import { strike, wound } from '../game/js/rip/sim/clash.js';
import { numberOf } from '../game/js/rip/sim/moves.js';
import { ARENAS, IDS } from '../game/js/rip/words.js';

const neutral = { x: 0, z: 0, b: 0 }, inward = { ...neutral, x: -127 }, outward = { ...neutral, x: 127 };
const grabs = [
  ['crab', false], ['crab', true], ['sealion', true], ['pelican', false],
  ['macaque', false], ['hippo', false], ['kangal', true], ['crocodile', true],
];

function setup(arena, pos, level, core, target) {
  const spec = name => plainSpec({
    core: IDS.core.indexOf(name), power: level, speed: level, weight: level, stamina: level,
    shout: SHOUTS.indexOf('bubble'),
  });
  const b = new Battle({ arena, specs: [spec(core), spec(target)] });
  b.go(PHASE.FIGHT);
  b.bag.fightT = 300; // past launch protection
  for (const [i, r] of b.rippers.entries()) {
    const x = pos * (b.land.foot - 0.3) + i * 0.3;
    Object.assign(r, { x, y: b.land.y(x, 0), z: 0, vx: 0, vy: 0, vz: 0, alive: 1,
      ripped: 1, flown: 1, spin: 1, ground: 1, whole: 1, size: 1 });
  }
  return b;
}

// Isolate the release. Stop tracking at the next impact so another attack cannot
// count as part of the throw. The defender must be able to steer back inside.
function checkRelease(arena, pos, level, core, big, target) {
  const b = setup(arena, pos, level, core, target), [x, y] = b.rippers;
  const label = [core, big, target, arena, pos, level].join(' ');
  Object.assign(x, { mv: numberOf(IDS.core.indexOf(core), big), grab: 10, grabK: 20, stickX: 1, rx: 1 });
  b.grip(x, y);
  x.mv = 0; // the move can expire while the other blade is still held
  y.stuck = 1;
  b.carry(y);
  assert.ok(y.vx > 0 && Math.hypot(y.vx, y.vz) <= 3.000001, label);
  assert.ok(y.ground && !y.stun && !y.thrown, label);
  for (let i = 0; i < 100; i++) {
    b.step([neutral, inward]);
    assert.ok(Math.hypot(y.x, y.z) <= b.land.R, label);
    assert.ok(!b.events.some(e => e.type === 'finish' && e.seat === 1), label);
    if (b.events.some(e => e.type === 'hit' || e.type === 'lock' || e.why === 'graze')) break;
  }
}

for (const arena of ARENAS) for (const pos of [0, 0.5, 1]) for (const level of [40, 60, 76]) {
  for (const [core, big] of grabs) {
    checkRelease(arena, pos, level, core, big, 'cat');
    if (!big) checkRelease(arena, pos, level, 'raccoon', false, core);
  }
}

// The bubble takes the damage until it has nothing left, then it pops, and the hit that pops it costs only the rest
{
  const b = setup('round', 0, 40, 'cat', 'cat'), [x, y] = b.rippers;
  y.sh = SHOUTS.indexOf('bubble') + 1;
  b.step([neutral, neutral]);
  assert.ok(y.dome && y.domeK > 0.1, 'it is up');
  y.domeK = 0.1;
  const { whole } = y, hp = b.kits[1].hp / 100;
  assert.equal(wound(b, y, 0, 0.06, 'move'), 0);
  assert.deepEqual([y.whole, y.dome > 0], [whole, true]);
  assert.ok(Math.abs(wound(b, y, 0, 0.06, 'move') - 0.02) < 1e-9);
  assert.ok(Math.abs((whole - y.whole) * hp - 0.02) < 1e-9 && !y.dome);
  // and a whole hit
  b.fx(y, 'dome', 600, 4);
  const was = y.whole;
  strike(b, x, y, 3);
  assert.equal(y.whole, was);
  assert.ok(b.events.some((e) => e.id === 'soak'));
}
// Two gates: in at one, out at the other, the same way, just as fast, in every arena, only for whoever opened them. Nobody goes back at once
for (const arena of ARENAS) for (const seat of [0, 1]) for (const end of [1, -1]) {
  const b = setup(arena, 0, 60, 'cat', 'cat'), far = 0.57 * b.land.foot, r = b.rippers[seat];
  b.patch(seat, PATCH.GATE, far, 0, 0.2, 420, -far, 0);
  const at = { x: far * end, z: 0, vx: 0.4, vz: 1.1, ground: 1 }, o = b.rippers[1 - seat];
  Object.assign(r, { x: 0, z: 0.5 * b.land.foot });
  Object.assign(o, at);
  b.onPatches();
  assert.equal(o.x, at.x, 'a gate of the other one');
  Object.assign(o, { x: 0, z: 0.5 * b.land.foot });
  Object.assign(r, at);
  b.onPatches();
  assert.ok(r.x * end < 0 && Math.hypot(r.x + far * end, r.z) < 0.3, `${arena} ${end}: not at the other gate`);
  assert.deepEqual([r.vx, r.vz], [0.4, 1.1]);
  assert.ok(Math.hypot(r.x, r.z) < b.land.R);
  const { x } = r;
  b.onPatches();
  assert.equal(r.x, x);
}
