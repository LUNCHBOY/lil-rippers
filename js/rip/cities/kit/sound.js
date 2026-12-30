import { parts, Take, worldPan } from '../../fx/speaker.js';
import { want, has, cut, drop } from '../../fx/bank.js';
const { hypot, random, max, min } = Math,
  r = (a, b) => a + (b - a) * random();
export { r as some };
const cue = (name, gain, wait, rate = 1) => ({
  wait,
  play: (k) => k.sample(name, gain, rate * (name.endsWith('bell') ? 1 : r(0.95, 1.05))),
});
export const SOUNDS = {
  tops: cue('hit', 0.23, [2.5, 7]),
  bell: cue('bell', 0.32, null, 0.67),
  shopbell: cue('shopbell', 0.26),
  chirp: cue('bird', 0.14, [1.2, 5]),
  coo: cue('coo', 0.14, [4, 10]),
  water: cue('water', 0.078, [0.52, 0.69]),
  splash: cue('splash', 0.26),
  cups: cue('glass', 0.15, [1.5, 6]),
  bark: cue('bulldog', 0.25, [14, 40]),
  pant: cue('pant', 0.18),
  purr: cue('purr', 0.19),
  wings: cue('moth', 0.15, null, 1.42),
  leaves: cue('leaves', 0.14, [3, 8]),
};
/** a finished sound, 'place/name', so many dB loud (a hit in a battle is about -20, the music of a place about -22). `old` plays while it is not there.
 *  then: [name, dB, seconds later, how often of 1]      or: [name, dB, how often of 1] instead of it */
export const real = (name, db, old = {}, { wait = old.wait || null, wide = 0.03, then, or } = {}) => {
  const one = (k, n, d, late) => k.sample(n, 10 ** (d / 20), r(1 - wide, 1 + wide), late);
  return {
    wait,
    play(k) {
      if (!has(name)) return old.play?.(k);
      if (or && random() < or[2]) return one(k, or[0], or[1]);
      one(k, name, db);
      if (then && random() < then[3]) one(k, then[0], then[1], then[2]);
    },
  };
};
/** the same for one that goes on: heard at every place in the list, the nearest counts. `to` in the list: anywhere between `at` and there */
export const steady = (name, db, old = {}) => ({
  wait: old.wait || null,
  loop: name,
  gain: 0.707 * 10 ** (db / 20), // as loud as one that goes through a Take's middle
  play: (k) => has(name) || old.play?.(k),
});
/** the old sound for as long as the finished ones of that place are not there, then nothing: something else has taken over */
export const until = (name, old) => ({ wait: old.wait || null, play: (k) => has(name) || old.play(k) });
const fall = (d, reach) => max(0, 1 - d / reach) ** 1.6;
/** how far it is from the eye to the line between two points */
const nearest = (eye, a, b) => {
  const x = b[0] - a[0],
    y = b[1] - a[1],
    z = b[2] - a[2],
    k = max(0, min(1, ((eye.x - a[0]) * x + (eye.y - a[1]) * y + (eye.z - a[2]) * z) / (x * x + y * y + z * z || 1)));
  return [a[0] + k * x, a[1] + k * y, a[2] + k * z];
};
export class Sounds {
  constructor(list, make = {}, place = '') {
    this.place = place; // whose file in fx/bank.js it asks for
    this.age = this.tick = 0;
    this.voices = new Map();
    this.held = new Map();
    this.direction = new Map();
    this.make = { ...SOUNDS, ...make };
    // first: seconds until it is heard for the first time
    this.list = list.map((q) => ({ vol: 1, r: 9, ...q, t: q.first ?? r(0.5, 4) }));
  }
  update(dt, eye) {
    if (!eye) return;
    const S = parts();
    // the picture is open first
    if ((this.age += dt) > 1.5 && S && this.place) want(S.A, this.place);
    if ((this.tick -= dt) < 0) ((this.tick = 0.1), S && this.flow(S, eye));
    for (let i = 0; i < this.list.length; i++) {
      const q = this.list[i];
      if ((q.t -= dt) > 0) continue;
      const w = q.wait || this.make[q.kind].wait || [3, 9];
      q.t = r(w[0], w[1]);
      this.play(q.kind, q.at, eye, q.r, q.vol);
    }
  }
  hold(kind, at, eye, reach, vol) {
    const v = eye ? fall(hypot(at[0] - eye.x, at[1] - eye.y, at[2] - eye.z), reach) * vol : 0;
    if (v > (this.held.get(kind) || 0)) {
      this.held.set(kind, v);
      this.direction.set(kind, worldPan(at, eye));
    }
  }
  /** the steady ones follow where one is. They fall silent by themselves when nobody asks for them any more */
  flow(S, eye) {
    for (const q of this.list)
      if (this.make[q.kind].loop) {
        this.hold(q.kind, q.to ? nearest(eye, q.at, q.to) : q.at, eye, q.r, q.vol);
      }
    const now = S.A.currentTime,
      calm = S.battle ? 0.38 : 1;
    for (const [kind, v] of this.held) {
      const m = this.make[kind];
      this.held.set(kind, 0);
      let h = this.voices.get(kind);
      if (h && now > h.until) (this.voices.delete(kind), (h = null));
      if (v < 0.01 || !m.loop) continue;
      if (!h) {
        const q = cut(m.loop);
        if (!q) continue;
        h = { n: S.A.createBufferSource(), g: S.A.createGain(), k: q.k * m.gain };
        h.n.buffer = q.buffer;
        h.n.loop = true;
        h.n.loopStart = q.from;
        h.n.loopEnd = q.from + q.long;
        h.g.gain.value = 0;
        h.pan = S.A.createStereoPanner();
        h.n.connect(h.g).connect(h.pan).connect(S.effects);
        h.n.start(0, q.from + random() * q.long);
        this.voices.set(kind, h);
      }
      h.pan.pan.setTargetAtTime(0.7 * this.direction.get(kind), now, 0.14);
      h.until = now + 4;
      h.n.stop(now + 5); // put off every time, so that a place nobody is in any more comes to rest
      h.g.gain.cancelScheduledValues(now);
      h.g.gain.setTargetAtTime(v * h.k * calm, now, 0.3);
      h.g.gain.setTargetAtTime(0, now + 0.8, 0.35);
    }
  }
  drop() {
    for (const { n, g } of this.voices.values()) {
      const t = n.context.currentTime;
      g.gain.cancelScheduledValues(t);
      g.gain.setTargetAtTime(0, t, 0.08);
      n.stop(t + 0.5);
    }
    this.voices.clear();
    if (this.place) drop(this.place);
  }
  /** gives the Take, which can be stopped. more: whatever the kind wants to know */
  play(kind, at, eye, reach = 9, vol = 1, pan = 0, more) {
    const S = parts();
    if (!S) return;
    const d = eye ? hypot(at[0] - eye.x, at[1] - eye.y, at[2] - eye.z) : 0,
      v = fall(d, reach) * vol * (S.battle ? 0.7 : 1); // the battle comes first
    if (v < 0.02) return;
    const instrument =
      (this.place === 'met' && !this.make[kind].loop) ||
      (this.place === 'cuando' && kind.startsWith('bar')) ||
      (this.place === 'leshan' && kind.startsWith('note'));
    if (instrument && v > 0.18) S.music.exhibit(this.place === 'met' ? 1.65 : 1.1);
    const k = new Take(S, v, pan || worldPan(at, eye));
    this.make[kind].play(k, more);
    return k;
  }
}
