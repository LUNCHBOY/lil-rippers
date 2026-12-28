import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { Music } from '../game/js/rip/fx/music.js';

assert.ok(statSync(new URL('../game/audio/opening.mp3', import.meta.url)).size > 0);
const context = {
  currentTime: 0,
  createBufferSource: () => ({
    loop: false,
    connect: (node) => node,
    disconnect() {},
    start(at = 0, offset = 0) {
      this.offset = offset;
    },
    stop() {
      this.stopped = true;
    },
  }),
  createGain: () => ({
    connect() {},
    disconnect() {},
    gain: {
      setTargetAtTime(value) {
        this.value = value;
      },
    },
  }),
};
const music = new Music(context, {});
const loads = [];
music.load = async (name) => {
  loads.push(name);
  return { duration: 54 };
};
music.mix('home', null, 0);
assert.equal(music.prepareOpening(), undefined);
assert.deepEqual(loads, []);
music.mix('home', null, 1);
await music.region.ready;
const ready = music.prepareOpening();
assert.ok(music.region.level > 0);
await music.playOpening(ready);
assert.deepEqual(loads, ['cruise', 'opening']);
const first = music.opening;
assert.equal(first.src.offset, 0);
assert.equal(first.src.loop, false);
assert.equal(music.region.level, 0);
music.mix('home', null, 0);
assert.equal(first.level, 0);
music.mix('home', null, 1);
assert.ok(first.level > 0);
first.src.onended();
assert.equal(music.opening, null);
assert.ok(music.region.level > 0);

// A failed load leaves the game music alone.
await music.playOpening(Promise.resolve(undefined));
assert.ok(music.region.level > 0);
assert.equal(music.opening, null);

// Battle takes priority both during and after loading.
for (const pending of [true, false]) {
  const playing = music.playOpening(music.prepareOpening());
  if (!pending) await playing;
  const opening = music.opening;
  music.mix('home', {}, 1);
  await playing;
  await music.fight.ready;
  assert.equal(music.opening, null);
  assert.ok(music.fight.level > 0);
  if (pending) assert.equal(opening.src, undefined);
  else assert.equal(opening.src.stopped, true);
  music.mix('home', null, 1);
}
