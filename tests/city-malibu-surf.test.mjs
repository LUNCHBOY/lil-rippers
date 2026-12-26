// A playable break at any point in the three-wave cycle, on any board.
import assert from 'node:assert/strict';
import { DOCKS, GOAL, launch, rideWave, target, needsAir, ashore } from '../game/js/rip/cities/malibu/surf.js';
import { high, wave } from '../game/js/rip/cities/malibu/waves.js';

function trial(dock, start, dt, play, repeat = false) {
  const [x, y, z, yaw] = dock,
    s = { x, y, z, yaw, vx: 0, vz: 0, roll: 0, pitch: 0, with: {} };
  const hands = { mx: 0, mz: 0, jump: false };
  launch(s, start);
  let mounted = true,
    tries = 0,
    carving = 0,
    air = 0,
    spun = 0,
    cleared = 0,
    peak = 0;
  for (let n = 1; n < Math.ceil(50 / dt); n++) {
    const t = start + n * dt;
    const goal = s.hits < GOAL ? target(s) : s.x;
    const scoring = s.phase === 'ride' && play && s.hits < GOAL;
    const spin = s.phase === 'ride' && s.hits === GOAL && s.tricks === 0;
    hands.mx = scoring ? Math.sign(s.x - goal) : spin ? 1 : 0;
    hands.mz = scoring ? 0.33 : 0;
    hands.jump = scoring
      ? needsAir(s) && Math.abs(goal - s.x) < 2.6 && !s.air
      : spin
        ? !s.air && !s.land
        : repeat && tries === 1 && s.phase === 'glide' && s.elapsed > 0.55;
    const prev = s.phase,
      jumped = s.air > 0;
    if (rideWave(s, hands, dt, t, dock) === false) {
      mounted = false;
      break;
    }
    if (prev === 'launch' && s.phase === 'ride') tries++;
    if (prev === 'ride' && s.phase === 'glide' && s.hits === GOAL) cleared++;
    if (s.phase === 'ride') {
      assert(Math.abs(s.z - wave(s.x, s.k, t)[0]) < 0.38);
      carving += Math.abs(s.vx) * dt;
    }
    if (s.air && !jumped) air++;
    spun = Math.max(spun, s.tricks);
    peak = Math.max(peak, s.lift);
    assert(Number.isFinite(s.x + s.y + s.z + s.yaw + s.pitch + s.roll));
    assert(s.y >= high(s.x, s.z, t));
    assert(s.x >= -8 && s.x <= 24 && s.z > -40 && s.z < -10);
  }
  assert(!mounted, 'ride never arrived back at the beach');
  assert.equal(tries, repeat ? 2 : 1);
  assert(Math.hypot(s.x - x, s.z - z) < 0.07);
  if (play) {
    assert.equal(cleared, tries);
    assert(carving > 16 && air >= 3 && peak > 1 && spun >= 1);
  } else assert.equal(s.hits, 0, 'standing still should not collect stars');
}

for (const dock of DOCKS) {
  const [x, , z] = ashore(dock);
  assert(Math.hypot(x - dock[0], z - dock[2]) < 2.2, 'board still within reach after dismount');
  for (let i = 0; i < 27; i++) {
    trial(dock, i + 0.27, i % 2 ? 1 / 60 : 1 / 25, true, i === 0);
    trial(dock, i + 0.27, 1 / 20, false);
  }
}
// A player walking to the central beach boundary stays in the wash.
for (let t = 0; t < 81; t += 0.33) for (let x = -8; x < 36; x += 2) assert(high(x, -14.45, t) < 0.65);
console.log('Surfing: all boards, approach, carving, aerials, repeat and dismount');
