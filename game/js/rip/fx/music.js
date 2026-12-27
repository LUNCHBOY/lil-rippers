import { CITIES } from '../screens.js';

export const battles = ['clash', 'relay', 'magnet', 'spark', 'turbo'];
// A rematch comes in on the next downbeat, even when the last bout stopped halfway through a bar.
const tempos = { clash: 126, relay: 168, magnet: 112, spark: 139, turbo: 134 };
export function resumeAt(name, elapsed, duration) {
  const bar = 240 / tempos[name];
  return (tempos[name] ? Math.ceil(elapsed / bar) * bar : elapsed) % duration;
}
// Every city has a track of its own, audio/<id>.mp3; the house and the alley share one
export const regionTrack = (place) => (CITIES.includes(place) ? place : 'cruise');

// Offsets measured from the decoded region mixes. Leave the museum softer under playable exhibits.
const trim = { cincinnati: 1.19, cuando: 1.11, leshan: 1.11, seattle: 1.11, marseille: 1.1, timp: 1.1 };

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
    const attack = deck === this.fight ? (deck.started ? 18 / tempos[deck.name] : 0.006) : 0.18;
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

// Keep the scene mix separate from fetching, retiring and resuming decks.
// A flat shelf passes the score unchanged until a foreground cue needs room.
export class Score extends Music {
  constructor(A, out) {
    const shelf = A.createBiquadFilter();
    shelf.type = 'highshelf';
    shelf.frequency.value = 1550;
    shelf.gain.value = 0;
    shelf.connect(out);
    super(A, shelf);
    this.shelf = shelf.gain;
    this.until = 0;
  }
  select(slot, name) {
    if (slot === 'region' && this.region?.name !== name) {
      // Hold the last audible deck through a download, even on a slow connection.
      if (this.region?.src) {
        this.previous = this.region;
        this.region = null;
      } else if (this.previous?.name === name) {
        this.retire(slot);
        this.region = this.previous;
        this.previous = null;
        return;
      }
    }
    super.select(slot, name);
  }
  level(deck, value) {
    if (deck && deck === this.region) {
      if (deck.src || deck.buffer) this.retire('previous');
      else if (this.previous) deck = this.previous;
      value *= trim[deck.name] ?? 1;
    } else if (deck && deck === this.fight) value *= 0.54 / 0.64;
    super.level(deck, value);
  }
  exhibit(seconds) {
    if (this.region?.name !== 'met' || this.fight) return;
    const now = this.A.currentTime;
    this.until = Math.max(this.until, now + seconds);
    this.shelf.cancelScheduledValues(now);
    this.shelf.setTargetAtTime(-9, now, 0.055);
    this.shelf.setTargetAtTime(0, this.until, 0.39);
  }
  fade() {
    const focus = !!(this.fight?.src && this.match?.focus);
    if (this.focus !== focus || (this.until && (this.region?.name !== 'met' || this.fight || !this.volume))) {
      this.focus = focus;
      this.until = 0;
      this.shelf.cancelScheduledValues(this.A.currentTime);
      this.shelf.setTargetAtTime(focus ? -6 : 0, this.A.currentTime, focus ? 0.024 : 0.14);
    }
    super.fade();
  }
}
