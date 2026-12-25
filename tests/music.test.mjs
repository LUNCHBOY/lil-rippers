import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { battles, regionTrack, Rotation, resumeAt } from '../game/js/rip/fx/music.js';
import { CITIES } from '../game/js/rip/screens.js';

const rotation = new Rotation();
let previous;
for (let round = 0; round < 50; round++) {
  const played = new Set();
  for (const _ of battles) {
    const next = rotation.next();
    assert.notEqual(next, previous);
    played.add(next);
    previous = next;
  }
  assert.deepEqual(played, new Set(battles));
}

for (const place of ['home', 'alley', undefined]) assert.equal(regionTrack(place), 'cruise');
const own = CITIES.filter((city) => existsSync(new URL('../game/audio/' + city + '.mp3', import.meta.url)));
for (const city of CITIES) assert.equal(regionTrack(city), own.includes(city) ? city : 'cruise');
for (const id of ['cruise', ...own, ...battles]) {
  assert.ok(statSync(new URL('../game/audio/' + id + '.mp3', import.meta.url)).size > 0);
  assert.equal(resumeAt(id, 0, 160), 0);
}
assert.equal(resumeAt('mexico', 2.8, 160), 2.8);
for (const [id, bpm] of Object.entries({ clash: 126, relay: 168, magnet: 112, spark: 139, turbo: 134 })) {
  const bar = 240 / bpm;
  assert.equal(resumeAt(id, 1.1 * bar, 80 * bar), 2 * bar);
  assert.equal(resumeAt(id, 79.8 * bar, 80 * bar), 0);
}
