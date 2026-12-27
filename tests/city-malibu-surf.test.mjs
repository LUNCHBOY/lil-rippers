// Surfing with nobody watching: out to the waves by hand, onto one, along it, and out again. From every board, whenever one starts.
import assert from 'node:assert/strict';
import { DOCKS, GOAL, LINE, launch, rideWave, ashore } from '../game/js/rip/cities/malibu/surf.js';
import { high, wave } from '../game/js/rip/cities/malibu/waves.js';

const lie = ([x, y, z, yaw]) => ({ x, y, z, yaw, vx: 0, vz: 0, roll: 0, pitch: 0, with: {} });
/** what a player does who sees the next star. slow: seconds until they react */
function hands(s, h, t, slow, mem) {
  h.jump = false;
  if (s.phase !== 'ride') {
    h.mx = 0;
    h.mz = s.ready ? -1 : s.z > LINE - 1.5 ? 1 : s.due < 9 ? 0 : 0.2;
    return;
  }
  if (t < mem.at) return;
  mem.at = t + slow;
  const q = s.stars[0];
  h.mx = Math.sign(q.x - s.x);
  h.mz = q.air ? 0 : q.u < 0.5 ? 1 : -1;
  h.jump = q.air && Math.abs(q.x - s.x) < 1.9;
}
function trial(dock, start, dt, { slow = 0.12, waves = 1 } = {}) {
  const s = lie(dock), h = { mx: 0, mz: 0, jump: false }, mem = { at: 0 }, seen = { caught: 0, hits: [], ride: 0, spins: 0 }; // prettier-ignore
  launch(s);
  for (let n = 1; n * dt < 45 * waves; n++) {
    const t = start + n * dt,
      was = s.phase,
      { x, z } = s;
    hands(s, h, t, slow, mem);
    assert.notEqual(rideWave(s, h, dt, t), false);
    if (was === 'paddle' && s.phase === 'turn') seen.caught ||= n * dt;
    if (s.phase === 'ride') {
      seen.ride += dt;
      assert(Math.abs(s.z - wave(s.x, s.k, t)[0]) < 1.9, 'on the face');
    }
    assert(Number.isFinite(s.x + s.y + s.z + s.yaw + s.pitch + s.roll));
    assert(s.y >= high(s.x, s.z, t));
    assert(Math.hypot(s.x - x, s.z - z) < 9 * dt + 0.02, 'no leaps');
    assert(s.x > -8 && s.x < 23.4 && s.z > -36 && s.z < -11);
    if (was === 'ride' && s.phase === 'paddle' && (seen.hits.push(s.hits), seen.hits.length === waves)) return seen;
  }
  assert.fail('no wave from ' + dock[0] + ' at ' + start);
}
let out = 0, most = 0, won = 0, all = 0, least = 99; // prettier-ignore
for (const dock of DOCKS) {
  const [x, , z] = ashore(dock);
  assert(Math.hypot(x - dock[0], z - dock[2]) < 2.2, 'the board can be reached from where one gets off');
  for (let i = 0; i < 27; i += 1.5) {
    const a = trial(dock, i + 0.27, i % 2 ? 1 / 60 : 1 / 25, { slow: 0.22, waves: i ? 1 : 3 });
    (out += a.caught), (most = Math.max(most, a.caught)), all++;
    for (const n of a.hits) (least = Math.min(least, n)), n >= GOAL && won++;
    assert(a.ride > 5, 'time enough to do something');
  }
}
console.log(`caught after ${(out / all).toFixed(1)} s, at most ${most.toFixed(1)}. Five stars in ${won} of ${all + 6} rides, never fewer than ${least}`);
assert(most < 26 && won > all * 0.6 && least >= 2);
// Every push goes where it points, seen by the camera that looks out to sea.
{
  const ride = (h, secs, from) => {
    const s = lie(DOCKS[0]), k = { mx: 0, mz: 0, jump: false }, mem = { at: 0 }; // prettier-ignore
    launch(s);
    let t = 1;
    for (; s.phase !== 'ride'; t += 1 / 60) hands(s, k, t, 0.1, mem), rideWave(s, k, 1 / 60, t);
    for (const [q, u] of [[from, 1.1], [h, secs]]) for (const e = t + u; t < e; t += 1 / 60) rideWave(s, { jump: false, ...q }, 1 / 60, t); // prettier-ignore
    return s;
  };
  const left = { mx: -1, mz: 0 }, right = { mx: 1, mz: 0 }; // prettier-ignore
  assert(ride(right, 0.6, left).vx > 1.5, 'round to the right in half a second');
  assert(ride(left, 0.6, right).vx < -1.5, 'and to the left');
  assert(ride({ mx: 1, mz: 1 }, 0.6, right).level < 0.2, 'up to the lip');
  assert(ride({ mx: 1, mz: -1 }, 0.6, right).level > 1.1, 'down to the foot');
  const still = ride({ mx: 0, mz: 0 }, 3, right);
  assert(still.phase === 'ride' && still.vx > 2, 'hands off: it rides on by itself');
}
// Whoever does nothing at all just lies there, and whoever wants to go home gets there.
{
  const s = lie(DOCKS[1]);
  launch(s);
  for (let t = 0; t < 30; t += 1 / 30) assert.notEqual(rideWave(s, { mx: 0, mz: 0, jump: false }, 1 / 30, t), false);
  assert(s.z > -14);
  let t = 30;
  for (; t < 32; t += 1 / 30) rideWave(s, { mx: 0, mz: 1, jump: false }, 1 / 30, t);
  let on = true;
  for (; t < 60 && on; t += 1 / 30) on = rideWave(s, { mx: 0, mz: -1, jump: false }, 1 / 30, t) !== false;
  assert(!on, 'back on the sand');
}
// A player walking to the central beach boundary stays in the wash.
for (let t = 0; t < 81; t += 0.33) for (let x = -8; x < 36; x += 2) assert(high(x, -14.45, t) < 0.65);
console.log('Surfing: paddling out, catching, riding both ways, stars, and home again');
