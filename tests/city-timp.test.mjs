// The mountain without a page: nothing broken, nobody in a rock, one can walk up to the summit, run up the letter and slide down again, and
// everything hidden can be reached.
import assert from 'node:assert/strict';
import { check } from '../game/js/rip/cities/kit/check.js';
import { CITY } from '../game/js/rip/cities/timp/map.js';
import { SIGNS } from '../game/js/rip/cities/timp/signs.js';
import { TRAIL, walk } from '../game/js/rip/cities/timp/plan.js';
import { LINES, WAYS, CAVES, SECRETS } from '../game/js/rip/cities/timp/lines.js';
import { HIDDEN, ROAST, Roast } from '../game/js/rip/cities/timp/hidden.js';
import { Slide, FLAGS, LIMIT, NEED } from '../game/js/rip/cities/timp/slalom.js';
import { dice } from '../game/js/map/shape.js';
import { checkSecrets } from '../game/js/rip/roam/secrets/check.js';
const t = Date.now(),
  up = TRAIL.slice(1).map(([x, z]) => [x, z, walk(x, z)]),
  r = check(CITY, {
    show: process.env.SHOW,
    ways: { 'the whole trail, from the trees to the end of the ridge': [[TRAIL[1][0], TRAIL[1][1]], up], ...WAYS, ...CAVES },
    lines: LINES,
    wander: +(process.env.WANDER || 10),
  }),
  { bad, got, text, outs } = r;
console.log(text, Date.now() - t, 'ms', got);
// the caves are narrow: a small and a large body go through them as well
for (const who of ['p04', 'p09']) {
  const q = check(CITY, { ways: CAVES, wander: 0, who });
  console.log(who, q.got);
  bad.push(...q.bad.map((b) => who + ' ' + b));
}
const c = checkSecrets(r, Object.fromEntries(Object.entries(HIDDEN).map(([k, v]) => [k, { ...v, ...SECRETS[k] }])));
console.log(c.got, Date.now() - t, 'ms');
const used = new Set(outs.flatMap((o) => (o.soft || []).map((q) => q.sign).filter(Boolean)));
console.log('signs nobody hung up:', Object.keys(SIGNS).filter((k) => !used.has(k))); // prettier-ignore
assert.deepEqual([...bad, ...c.bad], []);
// Make steering decisions in 160–220 ms taps. A skilled rider anticipates momentum and only
// tucks on straights. A reactive rider points directly at the next flag and keeps W held.
function ride(seed, hz, tap, lead = 0.16, gas = 'straights', skip = -1) {
  const g = new Slide(dice(seed));
  let air = 0;
  while (!g.done) {
    const gap = (g.flags[g.i]?.side ?? 0) - g.side - g.turn * lead;
    const turn = g.i === skip ? -1 : Math.abs(gap) < (lead ? tap * 1.12 : 0.2) ? 0 : Math.sign(gap);
    const speed = gas === 'straights' ? +!turn : gas;
    const scale = Math.max(1, Math.hypot(turn, speed));
    for (let i = 0; i < Math.round(hz * tap); i++) {
      g.step(1 / hz, turn / scale, speed / scale);
      air = Math.max(air, g.air);
    }
  }
  return { g, air };
}
for (const hz of [24, 30, 60, 120]) {
  const { g, air } = ride(100, hz, 0.2);
  assert.ok(g.won && g.made === FLAGS.length);
  assert.ok(air > 0.5 && !g.air);
  const missed = ride(100, hz, 0.2, 0.16, 'straights', 2).g;
  assert.ok(missed.won && missed.made === FLAGS.length - 1 && missed.t > g.t);
  assert.equal(ride(100, hz, 0.2, 0.16, 0).g.t, LIMIT, 'coasting costs too much time');
}
let skilled = 0, reactive = 0;
for (const tap of [0.15, 0.18, 0.2, 0.22]) for (let seed = 100; seed < 124; seed++) {
  skilled += +ride(seed, 60, tap).g.won;
  reactive += +ride(seed, 60, tap, 0, 1).g.won;
}
console.log('Slalom wins out of 96 · controlled turns', skilled, 'full throttle chasing flags', reactive);
assert.ok(skilled >= 90 && reactive < 20);
for (const speed of [0, 1]) for (const first of [-1, 1]) for (let frames = 6; frames <= 120; frames++) {
  const g = new Slide();
  while (!g.done) {
    const direction = first * (Math.floor(g.t * 60 / frames) % 2 ? -1 : 1);
    g.step(1 / 60, direction / Math.hypot(1, speed), speed / Math.hypot(1, speed));
  }
  assert.ok(!g.won, 'alternating turns cannot clear the slalom');
}
// The player has to turn the skewer during each roast. A late
// switch scorches one face, and a single timed release leaves the other raw.
function roast(seed, hz, strategy, error) {
  const r = dice(seed + 1000), g = new Roast(dice(seed));
  let thresholds = [1.04, 1.04], count = 0;
  for (let i = 0; i < 32 * hz && !g.over; i++) {
    if (g.wait > 0) { count = 0; thresholds = [0, 1].map(() => r.in(1.04 - error, 1.04 + error)); }
    const single = strategy === 'single', blind = typeof strategy === 'number';
    const right = !single && (blind ? count >= strategy * hz : g.sides[0] >= thresholds[0]);
    const hold = blind ? count < 2 * strategy * hz : strategy === 'burn' || g.sides[+right] < thresholds[+right];
    g.step(1 / hz, hold, right ? 1 : -1);
    count++;
  }
  return g.n >= ROAST.want;
}
for (const hz of [30, 60, 120]) {
  const wins = (strategy, error = 0) => Array.from({ length: 100 }, (_, i) => roast(i * 37, hz, strategy, error)).filter(Boolean).length;
  const skilled = wins('both', 0.08), late = wins('both', 0.22);
  const fixed = Math.max(...Array.from({ length: 19 }, (_, i) => wins(0.6 + i * 0.08)));
  console.log('Camp', hz, { skilled, late, fixed });
  assert.equal(wins('single'), 0);
  assert.equal(wins('burn'), 0);
  assert.ok(fixed <= 6, 'a fixed flip and release cannot reliably win');
  assert.ok(late < 15 && skilled >= 90);
}
