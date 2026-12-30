import { DESTINATIONS } from '../screens.js';

export const battles = ['clash', 'relay', 'magnet', 'spark', 'turbo'];
// A rematch comes in on the next downbeat, even when the last bout stopped halfway through a bar.
const tempos = { clash: 126, relay: 168, magnet: 112, spark: 139, turbo: 134 };
export function resumeAt(name, elapsed, duration) {
  const bar = 240 / tempos[name];
  return (tempos[name] ? Math.ceil(elapsed / bar) * bar : elapsed) % duration;
}
// Every city has a track of its own, audio/<id>.mp3; the house and the alley share one
export const regionTrack = (place) => (DESTINATIONS.includes(place) ? place : 'cruise');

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

const CACHE_LIMIT = 3;

// Retain a small LRU of decoded tracks so rematches and returns avoid re-fetching and
// re-decoding. Pause the silent region source during battle and resume at its saved offset.
export class Music {
  constructor(A, out) {
    this.A = A;
    this.out = out;
    this.rotation = new Rotation();
    this.positions = new Map();
    this.cache = new Map();
    this.match = null;
  }
  remember(name, buffer) {
    this.cache.delete(name);
    this.cache.set(name, buffer);
    if (this.cache.size <= CACHE_LIMIT) return;
    for (const k of this.cache.keys()) {
      if (this.cache.size <= CACHE_LIMIT) break;
      if (k !== this.region?.name && k !== this.fight?.name) this.cache.delete(k);
    }
  }
  mount(deck, buffer) {
    const src = (deck.src = this.A.createBufferSource());
    const node = (deck.node = this.A.createGain());
    deck.buffer = buffer;
    deck.gain = node.gain;
    node.gain.value = 0;
    src.buffer = buffer;
    src.loop = true;
    src.connect(node).connect(this.out);
    // Most games last less than a track. Continue where the last match or visit left off.
    const offset = resumeAt(deck.name, this.positions.get(deck.name) || 0, buffer.duration);
    deck.origin = this.A.currentTime - offset;
    src.start(0, offset);
  }
  pauseRegion(deck) {
    if (!deck || deck !== this.region || !deck.src || deck.pauseTimer) return;
    deck.pauseTimer = setTimeout(() => {
      deck.pauseTimer = 0;
      if (this.region !== deck || deck.level !== 0 || !deck.src) return;
      this.positions.set(deck.name, this.A.currentTime - deck.origin);
      const src = deck.src,
        node = deck.node;
      deck.src = deck.node = deck.gain = null;
      src.onended = () => {
        try {
          src.disconnect();
        } catch {}
        try {
          node.disconnect();
        } catch {}
      };
      try {
        src.stop();
      } catch {}
    }, 420);
  }
  select(slot, name) {
    if (this[slot]?.name === name) return;
    this.retire(slot);
    const deck = (this[slot] = { name, level: 0, controller: new AbortController(), pauseTimer: 0 });
    const cached = this.cache.get(name);
    if (cached) {
      this.remember(name, cached);
      if (slot === 'region' && this.fight?.src) deck.buffer = cached;
      else this.mount(deck, cached);
      deck.ready = Promise.resolve();
      this.fade();
      return;
    }
    const { signal } = deck.controller;
    const early = this.picked?.name === name ? this.unpack() : Promise.resolve();
    deck.ready = early
      .then((buffer) => buffer || this.load(name, signal))
      .then((buffer) => {
        if (signal.aborted) return;
        this.remember(name, buffer);
        if (slot === 'region' && this.fight?.src) deck.buffer = buffer;
        else this.mount(deck, buffer);
        this.fade();
      })
      .catch((error) => {
        if (signal.aborted) return;
        console.warn('Music', name, error);
        deck.failed = true;
        this.fade();
      });
  }
  /** The track of the next battle is drawn and fetched beforehand, so that it can begin at once. It stays packed until then: unpacked it is
   * more than ten times as big */
  prepareBattle() {
    if (this.picked || !this.volume) return;
    const name = this.rotation.next(),
      bytes = this.cache.has(name) ? Promise.resolve() : this.bytes(name, { priority: 'low' });
    this.picked = { name, bytes: bytes.catch((error) => console.warn('Music', name, error)) };
  }
  /** nothing, if it could not be fetched: then it is tried again */
  unpack() {
    const p = this.picked;
    return (p.buffer ||= p.bytes.then((b) => b && this.A.decodeAudioData(b)).catch((error) => console.warn('Music', p.name, error)));
  }
  /** From now until the next battle is over there is only the music of that battle: the place stays silent, however long the battle or its
   * track take to load. wait: so many seconds until it begins, unless the battle is there sooner. on false: it does not come after all */
  expect(on = true, wait = 0) {
    if (this.match || !!this.sole === on) return;
    this.sole = on;
    this.track = on ? this.draw() : null;
    this.from = this.A.currentTime + wait;
    if (!on) this.retire('fight');
    else if (this.picked && !this.cache.has(this.track)) this.unpack();
    this.fade(); // now: building the battle can hold up the next picture
  }
  draw() {
    return this.picked?.name ?? this.rotation.next();
  }
  async bytes(name, o) {
    const r = await fetch(new URL('../../../audio/' + name + '.mp3', import.meta.url), o);
    if (!r.ok) throw Error(name + ': ' + r.status);
    return r.arrayBuffer();
  }
  async load(name, signal) {
    return this.A.decodeAudioData(await this.bytes(name, { signal }));
  }
  prepareOpening() {
    if (this.volume) return this.load('opening').catch((error) => console.warn('Music', error));
  }
  async playOpening(ready) {
    if (this.opening || this.match || !this.volume) return;
    const deck = (this.opening = {});
    const buffer = await ready;
    // The player may have started a battle while the track was loading.
    if (this.opening !== deck) return;
    if (!buffer || !this.volume) {
      this.opening = null;
      return;
    }
    const src = (deck.src = this.A.createBufferSource());
    const node = this.A.createGain();
    deck.gain = node.gain;
    deck.level = node.gain.value = 0.64 * this.volume;
    src.buffer = buffer;
    src.connect(node).connect(this.out);
    src.onended = () => {
      src.disconnect();
      node.disconnect();
      if (this.opening !== deck) return;
      this.opening = null;
      this.fade();
    };
    src.start();
    this.fade();
  }
  retire(slot) {
    const deck = this[slot];
    if (!deck) return;
    deck.controller.abort();
    if (deck.pauseTimer) clearTimeout(deck.pauseTimer), (deck.pauseTimer = 0);
    this[slot] = null;
    if (!deck.src) return;
    this.positions.set(deck.name, this.A.currentTime - deck.origin);
    const src = deck.src,
      node = deck.node;
    deck.gain.setTargetAtTime(0, this.A.currentTime, 0.045);
    src.onended = () => {
      try {
        src.disconnect();
      } catch {}
      try {
        node?.disconnect();
      } catch {}
    };
    src.stop(this.A.currentTime + 0.58);
  }
  level(deck, value) {
    if (!deck) return;
    if (value > 0 && deck.pauseTimer) {
      clearTimeout(deck.pauseTimer);
      deck.pauseTimer = 0;
    }
    if (value > 0 && !deck.src && deck.buffer) this.mount(deck, deck.buffer);
    if (!deck.gain) return;
    if (value === deck.level) {
      if (value === 0 && deck === this.region) this.pauseRegion(deck);
      return;
    }
    // Preserve the first kick. Recover gradually after ducking under big hits.
    const attack = deck === this.fight ? (deck.started ? 18 / tempos[deck.name] : 0.006) : 0.18;
    deck.gain.setTargetAtTime(value, this.A.currentTime, value > deck.level ? attack : 0.032);
    if (value) deck.started = true;
    deck.level = value;
    if (value === 0 && deck === this.region) this.pauseRegion(deck);
  }
  fade() {
    const silent = this.fight?.src || this.opening?.src || ((this.sole || this.match) && !this.fight?.failed);
    this.level(this.region, silent ? 0 : 0.39 * this.volume);
    this.level(this.opening, 0.64 * this.volume);
    this.level(this.fight, 0.64 * this.volume * this.intensity);
  }
  mix(place, battle, volume) {
    battle ||= null; // before the first one it is undefined
    this.volume = volume;
    this.intensity = battle?.intensity ?? 1;
    if (volume) this.select('region', regionTrack(place));
    if (battle !== this.match) {
      this.match = battle;
      if (battle && this.opening) {
        this.level(this.opening, 0);
        this.opening.src?.stop(this.A.currentTime + 0.35);
        this.opening = null;
      }
      // the one that was expected keeps the track that is already playing for it
      if (!battle || !this.sole) {
        this.retire('fight');
        this.track = battle ? this.draw() : null;
        this.sole = false;
        if (!battle) this.picked = null;
      }
    }
    // once the place has its own music, the next battle gets ready
    if (!battle && !this.sole && this.region?.src) this.prepareBattle();
    if (volume && this.track && (battle || this.A.currentTime >= this.from)) this.select('fight', this.track);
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
    const backing = A.createGain();
    shelf.connect(backing).connect(out);
    super(A, shelf);
    this.shelf = shelf.gain;
    this.backing = backing.gain;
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
    } else if (deck && deck === this.fight) value *= 0.54 / 0.64;
    super.level(deck, value);
  }
  exhibit(seconds) {
    if (!this.region?.src || this.fight || this.opening || !this.volume) return;
    this.solo = this.region;
    const now = this.A.currentTime;
    this.until = Math.max(this.until, now + seconds);
    this.shelf.cancelScheduledValues(now);
    // The piano, silimba, bells and gallery play independent melodies.
    this.backing.cancelScheduledValues(now);
    this.backing.setTargetAtTime(0.18, now, 0.035);
    this.backing.setTargetAtTime(1, this.until, 0.36);
    this.shelf.setTargetAtTime(-9, now, 0.055);
    this.shelf.setTargetAtTime(0, this.until, 0.39);
  }
  fade() {
    const focus = !!(this.fight?.src && this.match?.focus);
    if (this.focus !== focus || (this.until && (this.region !== this.solo || this.fight || this.opening || !this.volume))) {
      this.focus = focus;
      if (this.solo) {
        this.backing.cancelScheduledValues(this.A.currentTime);
        this.backing.setTargetAtTime(1, this.A.currentTime, 0.025);
        this.solo = null;
      }
      this.until = 0;
      this.shelf.cancelScheduledValues(this.A.currentTime);
      this.shelf.setTargetAtTime(focus ? -6 : 0, this.A.currentTime, focus ? 0.024 : 0.14);
    }
    super.fade();
  }
}
