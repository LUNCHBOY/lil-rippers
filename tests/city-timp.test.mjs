// The mountain without a page: nothing broken, nobody in a rock, one can walk up to the summit, run up the letter and slide down again, and
// everything hidden can be reached.
import assert from 'node:assert/strict';
import { check } from '../game/js/rip/cities/kit/check.js';
import { CITY } from '../game/js/rip/cities/timp/map.js';
import { SIGNS } from '../game/js/rip/cities/timp/signs.js';
import { TRAIL, walk } from '../game/js/rip/cities/timp/plan.js';
import { LINES, WAYS, CAVES, SECRETS } from '../game/js/rip/cities/timp/lines.js';
import { HIDDEN, ROAST, Roast } from '../game/js/rip/cities/timp/hidden.js';
import { Slide, lane, fork, LIMIT, FINISH } from '../game/js/rip/cities/timp/slalom.js';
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
// Read the visible strip a little way ahead. Pick a fresh direction in 150–250 ms taps.
function ride(hz, tap = 0.2, lead = 0.58, fast = true, cut = true, straight = null, mistake = false) {
  const g = new Slide();
  let air = 0;
  while (!g.done) {
    const d = g.d + lead;
    const target = cut ? fork(d) ?? lane(d) : lane(d);
    const offset = target - g.side;
    const turn = straight ?? (Math.abs(offset) > tap * 0.78 ? Math.sign(offset) : 0);
    const speed = +fast;
    const scale = Math.max(1, Math.hypot(turn, speed));
    for (let i = 0; i < Math.round(hz * tap); i++) {
      g.step(1 / hz, mistake && g.t > 2 && g.t < 2.23 ? -1 : turn / scale, speed / scale);
      air = Math.max(air, g.air);
    }
  }
  return { g, air };
}
for (const hz of [24, 30, 60, 120]) {
  for (const cut of [false, true]) {
    const { g, air } = ride(hz, 0.2, 0.58, true, cut, null, true);
    assert.ok(g.won && g.fox < FINISH, 'either route wins even after a short mistake');
    assert.ok(air > 0.5 && !g.air, 'land before the finish');
  }
  for (const straight of [-1, 0, 1]) assert.ok(!ride(hz, 0.2, 0, true, false, straight).g.won);
  assert.ok(!ride(hz, 0.2, 0, false).g.won, 'coasting without tucking loses');
  const g = new Slide();
  g.step(1 / hz, 1, 0);
  assert.ok(g.side > 0);
  const previous = g.side;
  g.step(1 / hz, -1, 0);
  assert.ok(g.side < previous, 'reversing direction acts in the same frame');
  g.step(LIMIT, 0, 1);
  assert.ok(g.done && !g.won);
}
for (const first of [-1, 1]) for (let frames = 6; frames <= 120; frames++) {
  const g = new Slide();
  while (!g.done) {
    const direction = first * (Math.floor(g.t * 60 / frames) % 2 ? -1 : 1);
    g.step(1 / 60, direction * Math.SQRT1_2, Math.SQRT1_2);
  }
  assert.ok(!g.won, 'fixed turns cannot keep up with the fox');
}
// Wait for the food, then turn it. Allow a human delay between tending
// adjacent sticks, including when two of them are ready at once.
function camp(seed, hz, style) {
  const g = new Roast(dice(seed)), input = dice(seed + 35);
  g.step(5);
  assert.equal(g.slots[0].heat, 0);
  assert.equal(g.act(0), 'start');
  let next = 0, j = 0;
  for (let i = 0; i < hz * 42 && !g.over; i++) {
    if (i >= next) {
      let n = -1;
      if (style === 'watch') n = g.slots.findIndex(s => s && !s.result && s.heat >= 1.1);
      if (style === 'mash') n = j++ % 3;
      if (style === 'one') n = g.slots[0]?.heat >= 1.07 ? 0 : -1;
      if (n >= 0) {
        const result = g.act(n);
        if (result === 'flip') assert.equal(g.slots[n].face, 1);
        next = i + Math.ceil(input.in(0.16, 0.27) * hz);
      }
    }
    g.step(1 / hz);
  }
  assert.ok(g.over);
  return g.n >= ROAST.want;
}
for (const hz of [20, 60, 144]) {
  const wins = style => Array.from({length: 60}, (_, i) => camp(37 * i, hz, style)).filter(Boolean).length;
  assert.ok(wins('watch') >= 55);
  for (const play of ['one', 'mash', 'idle']) assert.equal(wins(play), 0);
}
