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
const own = 'mexico orem malibu anatolia timp leshan cuando marseille seattle cincinnati met'.split(' ');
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

// The tutorial battle is announced beforehand. From then on, until it is over, nothing of the place is heard, and it is one track all the way
{
  const { Music } = await import('../game/js/rip/fx/music.js');
  const param = () => ({ value: 0, setTargetAtTime(v) { this.value = v; } }); // prettier-ignore
  const node = () => ({ gain: param(), connect: (n) => n, disconnect() {}, start() {}, stop() {} });
  const A = { currentTime: 0, createBufferSource: node, createGain: node, decodeAudioData: async () => ({ duration: 160 }) };
  const make = () => {
    const m = new Music(A, node()),
      go = {};
    m.bytes = (name) => new Promise((yes) => (go[name] = () => yes({})));
    return { m, go };
  };
  const rest = () => new Promise((r) => setImmediate(r)),
    heard = (m) => [m.region?.src && m.region.level > 0 && 'place', m.fight?.src && m.fight.level > 0 && m.fight.name].filter(Boolean).join();
  for (const early of [true, false]) {
    const { m, go } = make(),
      battle = { intensity: 1 };
    m.mix('home', undefined, 1), await rest(), go.cruise(), await rest(), m.mix('home', undefined, 1);
    assert.equal(heard(m), 'place');
    assert.ok(m.picked, 'the next one is on its way');
    if (early) go[m.picked.name](), await rest();
    m.mix('home', null, 0); // the film: silence
    m.expect(true, 1.4), m.mix('home', undefined, 1);
    assert.equal(heard(m), '', 'silent on the way there');
    const track = m.track;
    m.mix('home', battle, 1), await rest(), m.mix('home', battle, 1);
    // slow to load: silence, never the place
    if (!early) assert.equal(heard(m), ''), await rest(), go[track](), await rest(), m.mix('home', battle, 1);
    assert.equal(heard(m), track);
    const { src } = m.fight;
    for (let i = 0; i < 5; i++) m.mix('home', battle, 1), assert.equal(m.fight.src, src, 'one track, never begun again');
    m.mix('home', null, 1);
    assert.equal(heard(m), 'place', 'over: the place again');
    // the next battle has its own. Nobody announced this one, and it is slow: silence all the same
    m.mix('home', { intensity: 1 }, 1);
    assert.notEqual(m.track, track);
    assert.equal(heard(m), '');
  }
  // it does not come after all
  const { m, go } = make();
  m.mix('home', null, 1), await rest(), go.cruise(), await rest(), m.expect(), m.mix('home', null, 1), m.expect(false), m.mix('home', null, 1);
  assert.equal(heard(m), 'place');
}
