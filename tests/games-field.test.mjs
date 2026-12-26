// A player following the cues should be able to finish, including the return
// flight and the moving cups. Try the same decisions at different frame rates.
import assert from 'node:assert/strict';
import { Flight, GLASSES, WON as TRAYS, SECS as FLIGHT } from '../game/js/rip/cities/anatolia/flight.js';
import { Pour, CUPS, WON as TEA, SECS as POUR } from '../game/js/rip/cities/leshan/pour.js';
import { Surf, SECS as WAVE } from '../game/js/rip/cities/malibu/surf.js';
import { HOLD, Focus, aim, nearby, species } from '../game/js/rip/cities/cuando/focus.js';
import { EAGLE } from '../game/js/rip/cities/cuando/places.js';
import { STONE, CROC } from '../game/js/rip/cities/cuando/plan.js';
import { landAt, WATER } from '../game/js/rip/cities/cuando/ground.js';

for (const hz of [30, 60, 144]) {
  const dt = 1 / hz;
  for (const replay of [false, true]) {
    // Estimate coast from drift and altitude, then hold in each ring.
    const flight = new Flight(replay ? GLASSES.length : TRAYS, replay, () => 0.5);
    let held = false, wait = 0;
    while (!flight.over && flight.t < FLIGHT) {
      const [t, x, y] = flight.route[flight.i], dx = x - flight.x - flight.vx * 1.45;
      const rise = flight.y + flight.vy * 0.7 < (t - flight.t > 1.7 && Math.abs(dx) > 0.72 ? dx > 0 ? 8.9 : 2.1 : y);
      if (rise === held) wait = 0;
      else if ((wait += dt) >= 0.15) (held = rise), (wait = 0);
      flight.step(dt, held);
    }
    assert.equal(flight.score, flight.target);
    assert.equal(flight.i, flight.target, 'a clean first flight ends on the fourth capture');
    assert.ok(flight.over);

    const pour = new Pour(replay ? CUPS.length : TEA);
    for (let t = 0; t < POUR && !pour.over; t += dt) pour.step(dt, pour.lands + pour.w * 0.3 < pour.cup);
    assert.equal(pour.full, pour.target);
    assert.equal(pour.i, pour.target);
    assert.ok(pour.over);
  }

  // Neither holding throughout nor abandoning the controls can win.
  const flight = new Flight(TRAYS), pour = new Pour(TEA);
  for (let t = 0; t < POUR; t += dt) {
    flight.step(dt, false);
    pour.step(dt, true);
  }
  assert.equal(flight.score, 0);
  assert.equal(pour.full, 0);
  assert.equal(flight.i, GLASSES.length - TRAYS + 1, 'land once the target is out of reach');
  assert.equal(pour.i, CUPS.length - TEA + 1, 'stop once the target is out of reach');

  // Force long runs of identical random numbers. The ride must still ask
  // for both moves, with adequate time for each after the cue appears.
  for (const value of [0, 0.8, 0.999]) {
    const surf = new Surf(() => value);
    surf.list.forEach((q, i, list) => {
      if (i >= 2 && q.high === list[i - 1].high) assert.notEqual(q.high, list[i - 2].high);
    });
    while (!surf.fell && surf.t < WAVE) {
      const tip = surf.advice.toLowerCase();
      const height = tip.includes('pelican') ? 0.23 : tip.includes('floats') ? 0.74 : 0.48;
      surf.step(dt, Math.sign(height - surf.h - surf.vh * 0.1));
    }
    assert.equal(surf.past, surf.list.length);
    assert.equal(surf.hits, 0);
    assert.equal(surf.fell, false);
    for (const fixed of [0.3, 0.48, 0.66]) {
      const camp = new Surf(() => value);
      while (!camp.fell && camp.t < WAVE) camp.step(dt, Math.sign(fixed - camp.h - camp.vh * 0.1));
      assert.ok(camp.fell, 'riding at one height must lose even far ahead of the foam');
    }
  }
}

// Try regularly tapping on a metronome instead of watching. Very specific
// timings can line up by chance. That should be rare across a broad range.
let tries = 0, flights = 0, pours = 0;
for (let on = 6; on <= 132; on += 6) {
  for (let off = 6; off <= 132; off += 6) {
    const f = new Flight(TRAYS, false, () => 0.5), p = new Pour(TEA);
    for (let i = 0; i < 60 * Math.max(POUR, FLIGHT); i++) {
      const held = i % (on + off) < on;
      if (f.t < FLIGHT && !f.over) f.step(1 / 60, held);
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
const seen = new Set();
assert.ok(herd[0].y >= WATER && herd[2].y >= WATER, 'both sunbathers belong on sandbars');
for (let i = 0; i < herd.length; i++) {
  const clue = nearby(herd, seen, -2.35, -0.03);
  assert.match(clue, / · look (left|right|up|down)$/);
  seen.add(clue.split(' · ')[0]);
}
assert.deepEqual(seen, new Set(herd.map(species)));
assert.equal(seen.size, HOLD.kinds);
assert.equal(aim(herd, HOLD.eye, -2.1, 0.03, HOLD.fov), null, 'no free opening shot');
assert.equal(aim(herd, HOLD.eye, -2.32, -0.026, HOLD.fov), herd[0]);
assert.equal(aim([{ ...herd[0], up: 0.2 }], HOLD.eye, -2.35, -0.03, HOLD.fov), null);

const lens = new Focus(), press = { hit: true, held: true }, hold = { held: true };
assert.equal(lens.step(0.2, herd[0], 0.6, press), '', 'the lens is still moving');
assert.equal(lens.step(0.1, herd[0], 0, hold), '');
assert.equal(lens.step(0.1, herd[1], 0, hold), '', 'a new subject must come into focus');
assert.equal(lens.step(0.4, herd[1], 0, hold), '', 'holding through focus never fires');
assert.equal(lens.step(0.02, herd[1], 0, press), 'Egret');
assert.equal(lens.step(0.4, herd[0], 0, press), 'Hippo');
assert.equal(lens.step(0.4, herd[3], 0, press), 'Lechwe');
assert.equal(lens.got.size, 3);
assert.equal(lens.left, HOLD.film - 4, 'early shutters use film');
lens.step(0.2, null, 0, press, true);
assert.equal(lens.left, HOLD.film - 4, 'a blocked shutter never wastes film');
assert.equal(lens.step(0.4, herd[2], 0, press), 'Crocodile');
assert.equal(lens.step(0.4, herd[4], 0, press), 'Fish eagle');
assert.equal(lens.got.size, HOLD.kinds, 'a careful player can recover from one mistake');
const rushed = new Focus();
for (const a of herd) rushed.step(0.25, a, 0, press);
assert.ok(rushed.short && !rushed.got.size, 'rushing every shutter loses even with perfect aim');
const spam = new Focus();
for (let i = 0; i < HOLD.film; i++) spam.step(0.2, herd[0], 0, press);
assert.ok(spam.short, 'firing blindly at one subject runs out of film');
assert.equal(spam.got.size, 1);
console.log('Metronome runs', { tries, flights, pours });
console.log('Flight, pour, wave and wildlife camera checks passed.');
