import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { action, actionFallback } from '../game/js/rip/fx/action.js';
import { slices, detail } from '../game/js/rip/fx/samples.js';
import { regionTrack, Score } from '../game/js/rip/fx/music.js';
import { DESTINATIONS } from '../game/js/rip/screens.js';

for (const city of DESTINATIONS) {
  assert.equal(regionTrack(city), city);
  assert(statSync(new URL('../game/audio/' + city + '.mp3', import.meta.url)).size > 0);
}
let end = 0;
for (const [id, [start, length]] of Object.entries(action)) {
  const fallback = actionFallback[id] ?? id;
  assert(fallback in slices || fallback in detail, 'missing fallback ' + id);
  assert(start > end + 0.05 && length > 0.05, id);
  end = start + length;
}
assert(statSync(new URL('../game/audio/action.mp3', import.meta.url)).size > 0);

const { BattleSound } = await import('../game/js/rip/fx/sound.js');
const battle = new BattleSound(() => null);
const calls = [];
battle.take = () => ({ sample(id) { calls.push(id); return this; } });
battle.finish('out');
assert.deepEqual(calls, ['ringOut']);
assert('ringOut' in action);

// The guard and its counter hit arrive together. No steel, shine or extra guard layers.
for (const [perfect, cue] of [[false, 'shield'], [true, 'perfectShield']]) {
  const b = new BattleSound(() => ({ A: { currentTime: 1 } }));
  calls.length = 0;
  b.take = battle.take;
  b.guard(perfect, 0);
  b.hit(2, { counter: true, firm: true, metal: 2 });
  assert.deepEqual(calls, [cue, 'thud']);
  assert(cue in action);
}

// A landing is one cue and so is a glancing blow. A heavy blow keeps its shell tap and low bowl layer.
{
  const b = new BattleSound(() => ({ A: { currentTime: 1 } }));
  const heard = [];
  b.take = (volume, pan) => {
    const k = {
      sample(name, gain = 1, rate = 1) {
        heard.push({ name, volume, pan, rate });
        return this;
      },
      stop() { this.stopped = true; },
    };
    b.takes.push(k);
    return k;
  };
  b.land(0, 0.2);
  b.land(0, 1);
  b.hit(1, { metal: 0 });
  b.hit(3, { metal: 0 });
  b.decided(0);
  b.finish('broke');
  assert.deepEqual(heard.map(q => q.name), ['touchdown', 'touchdown', 'glance', 'smashHit', 'tap', 'bowl', 'knockout', 'breakApart', 'crowd']);
  assert(heard[0].volume < heard[1].volume);
  assert(heard[2].volume < heard[3].volume && heard[3].volume < heard[6].volume);
  for (const slot of ['core', 'weight', 'tip', 'crown']) {
    const id = slot + 'Drop';
    assert(id in action);
    for (let i = 1; i <= 3; i++) b.bounce(slot, i, -0.3, 'broken');
    const [first, second, third] = heard.filter(q => q.name === id);
    assert.equal(first.pan, -0.3);
    assert(first.volume > second.volume && second.volume > third.volume);
  }
  b.drop('broken');
  assert.equal(b.takes.filter(k => k.stopped).length, 12);
  heard.length = 0;
  b.floor('post', 0, 1);
  b.shout('pinball');
  // a bumper is a low bop and never rings; touched again at once it is quieter
  const bops = heard.filter(q => q.name === 'pop');
  assert.equal(bops.length, 2);
  assert(bops.every(q => q.rate > 0.45 && q.rate < 0.6) && heard.every(q => q.name !== 'bell'));
}

// Crown contact holds a single sound until release, rollback or an interrupted round.
{
  const clock = { currentTime: 0 };
  const b = new BattleSound(() => ({ A: clock, samples: { crownGrind: {} } }));
  b.take = () => {
    const take = {
      sample(id) { calls.push(id); return this; },
      stop() { this.stopped = true; },
    };
    b.takes.push(take);
    return take;
  };
  calls.length = 0;
  b.bite(0);
  for (let tick = 0; tick < 54; ++tick) {
    clock.currentTime = tick / 60;
    b.lock(0, 'duel');
  }
  assert.deepEqual(calls, ['crownBite', 'crownGrind']);
  const held = b.grind;
  b.flash(0);
  assert(calls.includes('bell'));
  b.unlock(1, 0);
  assert(held.stopped && calls.includes('crownSplit'));
  b.lock(0, 'predicted');
  const predicted = b.grind;
  b.drop('predicted');
  assert(predicted.stopped);
  b.lock(0, 'corrected');
  const corrected = b.grind;
  assert.notEqual(corrected, predicted);
  b.update(1 / 60, { battle: { bag: { lock: 0 } } });
  assert(corrected.stopped);
  b.lock(0, 'last');
  const last = b.grind;
  b.stop();
  assert(last.stopped);
  for (const name of ['shellTap0', 'shellTap1', 'shellTap2', 'crownBite', 'crownGrind', 'crownSplit']) assert(name in action);
}

const node = () => ({
  frequency: {},
  gain: {
    events: [],
    setTargetAtTime(v, t) { this.events.push([v, t]); },
    cancelScheduledValues(t) { this.events = this.events.filter(([, at]) => at < t); },
  },
  connect(n) { return n; },
  start() {},
  stop() {},
});
const a = { currentTime: 0, createBiquadFilter: node, createGain: node, createBufferSource: node };
const score = new Score(a, node());
score.load = async () => ({ duration: 100 });
for (const city of ['home', 'leshan', 'cuando', 'met']) {
  score.mix(city, null, 1);
  await score.region.ready;
  score.exhibit(1);
  a.currentTime += 0.3;
  score.exhibit(1);
  assert.deepEqual(score.backing.events.at(-1), [1, a.currentTime + 1]);
  assert(score.backing.events.at(-2)[0] < 0.3);
  score.mix('sailport', null, 1);
  await score.region.ready;
  assert.deepEqual(score.backing.events.at(-1), [1, a.currentTime]);
  assert.equal(score.until, 0);
}
console.log('All destination tracks, action fallbacks and instrument releases passed.');
