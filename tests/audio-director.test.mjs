import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { Score } from '../game/js/rip/fx/music.js';
import { worldPan } from '../game/js/rip/fx/speaker.js';
import { detail, slices } from '../game/js/rip/fx/samples.js';

const at = { x: 0, z: 0 };
const camera = (x, z) => ({ matrixWorld: { elements: [x, 0, z] } });
assert(worldPan([3, 0, 0], at, camera(1, 0)) > 0);
assert(worldPan([3, 0, 0], at, camera(-1, 0)) < 0);
assert.equal(worldPan([3, 0, 0], at, camera(0, 1)), 0);
assert.equal(worldPan([0, 0, 0], at, camera(1, 0)), 0);
assert.equal(worldPan([1, 0, 0], at, null), 0);

assert(statSync(new URL('../game/audio/detail.mp3', import.meta.url)).size < 400000);
let end = 0;
for (const [name, [from, duration]] of Object.entries(detail)) {
  assert(!(name in slices));
  assert(from >= end + 0.05 && duration > 0.1, name);
  end = from + duration;
}

// Leave the first city playing while travelling, including on a slow or cancelled load.
const param = () => ({
  events: [],
  cancelScheduledValues(t) { this.events = this.events.filter(([, when]) => when < t); },
  setTargetAtTime(value, t) { this.events.push([value, t]); },
});
const node = () => ({ gain: param(), frequency: {}, connect(target) { return target; } });
const context = {
  currentTime: 1,
  createBiquadFilter: node,
  createGain: node,
  createBufferSource: () => ({ ...node(), start() {}, stop() { this.stopped = true; } }),
  decodeAudioData: async () => ({ duration: 140 }),
};
const old = globalThis.fetch;
try {
  globalThis.fetch = async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(1) });
  const score = new Score(context, node());
  score.mix('home', null, 1);
  const home = score.region;
  await home.ready;
  score.mix('malibu', null, 1);
  const cancelled = score.region;
  assert(home.level > 0 && !home.src.stopped);
  score.mix('malibu', null, 0);
  assert.equal(home.level, 0);
  score.mix('home', null, 1);
  await cancelled.ready;
  assert.equal(cancelled.src, undefined);
  assert.equal(score.region, home);
  assert(home.level > 0);
  score.mix('met', null, 1);
  await score.region.ready;
  assert(home.src.stopped);
  score.exhibit(1.25);
  context.currentTime += 0.25;
  score.exhibit(1.25);
  assert.deepEqual(score.shelf.events.at(-1), [0, 2.5]);
  const match = { focus: true, intensity: 0.53 };
  score.mix('met', match, 1);
  await score.fight.ready;
  assert.equal(score.region.level, 0);
  assert(score.shelf.events.at(-1)[0] < 0);
  const quiet = score.fight.level;
  match.focus = false;
  match.intensity = 1;
  score.mix('met', match, 1);
  assert(score.fight.level > quiet);
  assert.equal(score.shelf.events.at(-1)[0], 0);
  score.mix('met', null, 1);
  assert(score.region.level > 0);
} finally {
  globalThis.fetch = old;
}
