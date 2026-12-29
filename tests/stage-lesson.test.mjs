// The lesson, played by hands of three kinds: does everybody get through, and how long does it take? Nobody may be thrown out of it.
import assert from 'node:assert/strict';
import { Lesson } from '../game/js/rip/stage/lesson.js';
import { Battle } from '../game/js/rip/sim/battle.js';
import { specOf } from '../game/js/rip/parts/catalogue.js';
import { BTN, PHASE, SAMPLES } from '../game/js/rip/words.js';
import { T } from '../game/js/tuning.js';
// it leans on the rules of the fight. While it is switched off they may change under it: FORCE=1 tries it all the same
if (!T.ripTeach.lesson && !process.env.FORCE) console.log('switched off'), process.exit(0);
const specs = SAMPLES.slice(0, 2).map((s) => specOf(s, { person: 'p01', cord: 'string' })),
  hz = 60;
// The launch waits for a pull. The release window follows the equipped cord.
for (const me of [0, 1]) {
  const b = new Battle({ seed: 3, specs, arena: 'round' }),
    l = new Lesson(me),
    idle = { b: 0, x: 0, z: 0 },
    pull = { ...idle, b: BTN.RIP };
  b.go(PHASE.RIP);
  assert.equal(l.pace(idle, b), 0);
  assert.equal(l.pace(pull, b), 1);
  b.rippers[me].pull = 1;
  b.bag.phaseT = b.beat - b.kits[me].cord.wide;
  assert.ok(l.pace(pull, b) < 0.5);
  assert.equal(l.pace(idle, b), 1);
  b.bag.phaseT--;
  assert.equal(l.pace(pull, b), 1);
}
/** late: seconds until the hand does what is asked. me: the seat */
function play(seed, late, me, aimFirst = false) {
  const b = new Battle({ seed, specs, arena: 'round' }),
    l = new Lesson(me),
    at = { b: 0, x: 0, z: 0 },
    feedback = new Map();
  let real = 0,
    asked = 0,
    pushing = 0,
    step = '';
  for (let t = 0; t < hz * 240 && !l.over; t++) {
    const r = b.rippers[me],
      o = b.rippers[1 - me],
      d = Math.hypot(o.x - r.x, o.z - r.z) || 1;
    if (l.step + l.now !== step) (step = l.step + l.now), (asked = real);
    const go = real - asked > late || pushing > 0;
    at.b = at.x = at.z = 0;
    if (b.phase === PHASE.RIP) at.b = b.phaseT < b.beat + (seed % 21) - 10 ? BTN.RIP : 0;
    else if (go && l.step) {
      // the push when it says so, the hold until it scrapes, and let go
      const on = l.step === 'push' ? l.now || pushing > 0 : l.step === 'hold' ? !l.now : l.step === 'dash';
      if (l.step === 'hold' && !l.now && l.hot) asked = Infinity;
      // a push is a third of a second long, whoever does it
      if (l.step === 'push') pushing = l.now && !pushing ? 20 : Math.max(0, pushing - 1);
      if (on && !l.said) {
        at.x = Math.round((127 * (o.x - r.x)) / d);
        at.z = Math.round((127 * (o.z - r.z)) / d);
      }
      if (l.step === 'dash' && t % 24 < 3) at.b = BTN.DASH;
      if (l.step === 'guard' && l.now) at.b = BTN.GUARD;
    }
    // a hand is not quicker with letting go
    else if (l.step === 'hold' && l.now) (at.x = Math.round((127 * (o.x - r.x)) / d)), (at.z = Math.round((127 * (o.z - r.z)) / d)); // prettier-ignore
    // A mouse can be pointing at the target long enough to scrape before the click.
    if (aimFirst && l.step === 'dash' && !l.said) {
      at.x = Math.round((127 * (o.x - r.x)) / d);
      at.z = Math.round((127 * (o.z - r.z)) / d);
      if (real - asked < 2) at.b = 0;
    }
    if (l.step === 'guard' && l.tries === 1 && (o.dashW || o.dashT) && !b.freeze)
      assert.equal(l.retry, false, 'no retry prompt before the first dash reaches you');
    if (l.said) {
      assert.equal(l.cue, false);
      feedback.set(l.step, (feedback.get(l.step) || 0) + 1);
    }
    const i = [at, at];
    const speed = l.pace(at, b);
    assert.ok(speed > 0 && speed <= 1);
    i[1 - me] = l.think(b);
    b.step(i);
    real += 1 / hz / speed;
    for (const e of b.events) {
      assert.ok(e.type !== 'finish' && e.type !== 'sudden', e.type);
      l.on(e);
    }
    assert.ok(r.whole > 0.05 && o.whole > 0.05);
  }
  assert.ok(l.over, `stuck at ${l.step}, seed ${seed}, ${late} s late`);
  assert.deepEqual([...feedback.keys()], ['push', 'hold', 'guard', 'dash']);
  for (const [name, duration] of feedback) assert.ok(duration >= (name === 'dash' ? 2 : 1.4) * hz, name);
  return { real };
}
for (const seat of [0, 1]) play(3, 0.5, seat, true);
for (const late of [0.25, 0.5, 0.9]) {
  const all = Array.from({ length: 40 }, (_, i) => play(100 + i * 13, late, i % 2)),
    time = all.map((q) => q.real).sort((a, b) => a - b),
    mid = (time[19] + time[20]) / 2;
  console.log(`${late} s late: ${mid.toFixed(0)} s, slowest ${time.at(-1).toFixed(0)} s`); // prettier-ignore
  assert.ok(mid > 16, `too fast: ${mid}`);
  assert.ok(mid < 25, `too long: ${mid}`);
}
