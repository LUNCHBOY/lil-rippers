// Check direct controls at several frame rates, then try the same games
// with held inputs or on a metronome.
import assert from 'node:assert/strict';
import { Flight, TOP, WON as TRAYS, SECS as FLIGHT } from '../game/js/rip/cities/anatolia/flight.js';
import { Pour, WON as TEA, SECS as POUR } from '../game/js/rip/cities/leshan/pour.js';
import { Surf, SECS as WAVE } from '../game/js/rip/cities/malibu/surf.js';
import { HOLD, Album, compose, species } from '../game/js/rip/cities/cuando/focus.js';
import { EAGLE } from '../game/js/rip/cities/cuando/places.js';
import { STONE, CROC } from '../game/js/rip/cities/cuando/plan.js';
import { landAt, WATER } from '../game/js/rip/cities/cuando/ground.js';

for (const hz of [30, 60, 144]) {
  const dt = 1 / hz;
  for (const replay of [false, true]) {
    const f = new Flight(() => replay ? 0.1 : 0.9);
    f.step(dt, { mx: 1, hit: true, held: true });
    assert.ok(f.x > 0 && f.y < TOP, 'move and lower on the first frame');
    const heldX = f.x;
    f.step(dt, { mx: 0, held: false });
    assert.equal(f.x, heldX);
    assert.ok(f.reel, 'release reels in a missed cast');
    const pour = new Pour(() => replay ? 0 : 1);
    // Aim in short bursts as if checking the tray every tenth of a second.
    let x, z, flow;
    for (let i = 0; i < hz * (POUR + 1) && !pour.over; i++) {
      if (i % Math.round(0.1 * hz) === 0) {
        const c = pour.cups.find(c => c.fill < 1), dx = c.x - pour.x, dz = c.z - pour.z;
        x = Math.abs(dx) < 0.035 ? 0 : Math.sign(dx);
        z = Math.abs(dz) < 0.035 ? 0 : Math.sign(dz);
        flow = Math.hypot(dx, dz) < 0.076;
      }
      const len = Math.max(1, Math.hypot(x, z));
      pour.step(dt, flow, x / len, z / len);
    }
    assert.equal(pour.full, TEA);
    assert.ok(pour.over);
  }

  // Neither holding throughout nor abandoning the controls can win.
  const flight = new Flight(), pour = new Pour();
  for (let t = 0; t < POUR; t += dt) {
    flight.step(dt, { mx: 0 });
    pour.step(dt, true);
  }
  assert.equal(flight.score, 0);
  assert.equal(pour.full, 0);
  assert.ok(pour.over && pour.t < 2, 'wasting tea empties the pot promptly');

  // Force long runs of identical random numbers. The ride must still ask
  // for both moves, with adequate time for each after the cue appears.
  for (const value of [0, 0.8, 0.999]) {
    const surf = new Surf(() => value);
    surf.list.forEach((q, i, list) => {
      if (i >= 2 && q.high === list[i - 1].high) assert.notEqual(q.high, list[i - 2].high);
    });
    while (!surf.fell && !surf.complete && surf.t < WAVE) {
      const q = surf.list.find(q => !q.done), d = surf.where(q) - surf.u;
      surf.step(dt, { hit: !q.high && d < 3.8 && !surf.air, mz: q.high && d < 5 ? -1 : 0 });
    }
    assert.equal(surf.past, surf.list.length);
    assert.equal(surf.hits, 0);
    assert.equal(surf.fell, false);
    for (const fixed of [-1, 0, 1]) {
      const camp = new Surf(() => value);
      while (!camp.fell && !camp.complete && camp.t < WAVE) camp.step(dt, { mz: fixed });
      assert.ok(camp.fell, 'riding at one height must lose even far ahead of the foam');
    }
  }
}

// Try regularly tapping on a metronome instead of watching. Very specific
// timings can line up by chance. That should be rare across a broad range.
let tries = 0, flights = 0, pours = 0;
for (let on = 6; on <= 132; on += 6) {
  for (let off = 6; off <= 132; off += 6) {
    const f = new Flight(() => 0.5), p = new Pour();
    for (let i = 0; i < 60 * Math.max(POUR, FLIGHT); i++) {
      const held = i % (on + off) < on;
      if (f.t < FLIGHT && !f.over) f.step(1 / 60, { mx: 0, held, hit: i % (on + off) === 0 });
      if (!p.over) p.step(1 / 60, held);
    }
    tries++;
    if (f.score >= TRAYS) flights++;
    if (p.full >= TEA) pours++;
  }
}
assert.ok(flights < tries / 100 && pours < tries / 100, 'blind tapping should rarely win');

// Five subjects around the eastern sandbars, even when the elephants
// have gone and no animals are visible through the reeds on the far bank.
const animal = (kind, x, z, y = landAt(x, z)) => ({ kind, x, z, y, k: 1 });
const herd = [
  animal('hippo', STONE[0], STONE[2]),
  animal('egret', STONE[0], STONE[2], STONE[1] + 1.5),
  animal('croc', ...CROC),
  animal('ram', -20.2, -18.4),
  animal('eagle', EAGLE.x, EAGLE.z, EAGLE.y),
];
assert.ok(herd[0].y >= WATER && herd[2].y >= WATER, 'sunbathers stay on sandbars');
assert.deepEqual(compose(herd, -2.32, -0.08), ['Hippo', 'Egret']);
assert.deepEqual(compose([{ ...herd[0], act: 'swim', up: 0.1 }], -2.32, -0.08), []);
const album = new Album(), idle = { mx: 0, mz: 0 };
album.step(1 / 60, herd, { mx: 1, mz: 1 });
assert.ok(album.yaw < -2.16 && album.pitch > 0.035);
for (const [yaw, pitch] of [[-2.32, -0.08], [-2.57, -0.07], [-2.825, 0.055]]) {
  Object.assign(album, { yaw, pitch });
  album.step(1 / 60, herd, idle);
  const preview = album.fresh;
  assert.deepEqual(album.step(1 / 60, herd, { ...idle, hit: true }), preview, 'the exposure matches its preview');
}
assert.deepEqual(album.got, new Set(herd.map(species)));
assert.ok(album.won && !album.left);
const spam = new Album();
for (let i = 0; i < HOLD.film; i++) spam.step(1 / 60, herd, { ...idle, hit: true });
assert.ok(!spam.left && !spam.won);
console.log('Metronome runs', { tries, flights, pours });
console.log('Flight, pour, wave and wildlife camera checks passed.');
