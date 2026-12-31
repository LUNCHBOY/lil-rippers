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
