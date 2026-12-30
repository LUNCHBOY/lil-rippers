import assert from 'node:assert/strict';
import { SOUND, AMBIENCE } from '../game/js/rip/cities/met/play.js';
import { want, cut, drop } from '../game/js/rip/fx/bank.js';
import { BANKS } from '../game/js/rip/fx/banks.js';

const heard = new Set();
const take = { sample(name, gain, rate) {
  assert.ok(gain > 0);
  if (name.includes('/')) {
    assert.ok(cut(name), name);
    if (name !== 'met/whirl') assert.equal(rate, 1);
  }
  heard.add(name);
}};
SOUND.harp.play(take);
assert.deepEqual([...heard], ['beads']);
heard.clear();
globalThis.fetch = async url => {
  assert.ok(url.pathname.endsWith('/audio/at-met.mp3'));
  return { ok: true, arrayBuffer: async () => new ArrayBuffer(8) };
};
await want({ decodeAudioData: async () => ({}) }, 'met');
const random = Math.random;
try {
  for (let i = 0; i < 30; i++) {
    Math.random = () => (i + 0.5) / 30;
    for (const cue of Object.values(SOUND)) cue.play(take);
  }
} finally {
  Math.random = random;
}
for (const { kind } of AMBIENCE) {
  const name = SOUND[kind].loop;
  assert.ok(cut(name));
  assert.equal(BANKS.met[name.split('/')[1]][3], 1);
  heard.add(name);
}
assert.deepEqual(heard, new Set(Object.keys(BANKS.met).map(id => 'met/' + id)));
assert.equal(heard.size, 41);
drop('met');
assert.equal(cut('met/hall'), null);
console.log('All 41 Met sounds routed, loading fallback and unload verified.');
