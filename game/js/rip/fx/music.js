import { CITIES } from '../screens.js';

export const battles = ['clash', 'relay', 'magnet', 'spark', 'turbo'];
// A rematch comes in on the next downbeat, even when the last bout stopped halfway through a bar.
const tempos = { clash: 126, relay: 168, magnet: 112, spark: 139, turbo: 134 };
export function resumeAt(name, elapsed, duration) {
  const bar = 240 / tempos[name];
  return (tempos[name] ? Math.ceil(elapsed / bar) * bar : elapsed) % duration;
}
// Every city has a track of its own, audio/<id>.mp3; the house and the alley share one
export const regionTrack = (place) => (CITIES.includes(place) && place !== 'met' ? place : 'cruise');

// A new match draws once. Keep the last draw out of the next bag's first slot.
export class Rotation {
  bag = [];
  next() {
    if (!this.bag.length) this.bag = [...battles];
    const choices = this.bag.filter((name) => name !== this.last);
    this.last = choices[Math.floor(Math.random() * choices.length)];
    this.bag.splice(this.bag.indexOf(this.last), 1);
    return this.last;
  }
}

// Retain only the current region and one battle track. The region keeps its place
// under a match. An old download cannot switch the music back after leaving.
export class Music {
  constructor(A, out) {
    this.A = A;
    this.out = out;
    this.rotation = new Rotation();
    this.positions = new Map();
  }
  select(slot, name) {
    if (this[slot]?.name === name) return;
    this.retire(slot);
    const deck = (this[slot] = { name, level: 0, controller: new AbortController() });
    const { signal } = deck.controller;
    deck.ready = fetch(new URL('../../../audio/' + name + '.mp3', import.meta.url), { signal })
      .then((r) => {
        if (!r.ok) throw Error(name + ': ' + r.status);
        return r.arrayBuffer();
      })
      .then((bytes) => this.A.decodeAudioData(bytes))
      .then((buffer) => {
        if (signal.aborted) return;
        const src = (deck.src = this.A.createBufferSource());
        const node = this.A.createGain();
        deck.gain = node.gain;
        node.gain.value = 0;
        src.buffer = buffer;
        src.loop = true;
        src.connect(node).connect(this.out);
        // Most games last less than a track. Continue where the last match or visit left off.
        const offset = resumeAt(name, this.positions.get(name) || 0, buffer.duration);
        deck.origin = this.A.currentTime - offset;
        src.start(0, offset);
        this.fade();
      })
      .catch((error) => {
        if (signal.aborted) return;
        console.warn('Music', name, error);
        deck.failed = true;
        this.fade();
      });
  }
  retire(slot) {
    const deck = this[slot];
    if (!deck) return;
    deck.controller.abort();
    this[slot] = null;
    if (!deck.src) return;
    this.positions.set(deck.name, this.A.currentTime - deck.origin);
    deck.gain.setTargetAtTime(0, this.A.currentTime, 0.09);
    deck.src.stop(this.A.currentTime + 0.58);
  }
  level(deck, value) {
    if (!deck?.gain || value === deck.level) return;
    // Preserve the first kick. Recover gradually after ducking under big hits.
    const attack = deck === this.fight && !deck.started ? 0.008 : 0.18;
    deck.gain.setTargetAtTime(value, this.A.currentTime, value > deck.level ? attack : 0.05);
    if (value) deck.started = true;
    deck.level = value;
  }
  fade() {
    this.level(this.region, this.fight?.src ? 0 : 0.39 * this.volume);
    this.level(this.fight, 0.64 * this.volume * this.intensity);
  }
  mix(place, battle, volume) {
    this.volume = volume;
    this.intensity = battle?.intensity ?? 1;
    if (volume) this.select('region', regionTrack(place));
    if (battle !== this.match) {
      this.match = battle;
      this.retire('fight');
      this.track = battle ? this.rotation.next() : null;
    }
    if (volume && this.track) this.select('fight', this.track);
    this.fade();
  }
}
