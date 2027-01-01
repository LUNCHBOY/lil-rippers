import { PHASE } from '../words.js';
import { clamp } from '../../util.js';
import { open, parts, Take, mix } from './speaker.js';
import { has } from './bank.js';
import { voices } from './voices.js';
export { open, parts, volume, mute } from './speaker.js';

const vary = () => 0.94 + Math.random() * 0.12;
// Repeated inputs are dry and percussive. The rising ratchet conveys progress without a second melody.
const step = (n) => 2 ** ([0, 2, 4, 7, 9, 12][Math.max(1, Math.min(6, n)) - 1] / 12);
const buttons = {
  tick: (k) => k.sample('tick', 0.25, vary(), 0, 0.075),
  pick: (k) => k.sample('pick', 0.29).sample('tap', 0.1, 1.34, 0.036),
  back: (k) => k.sample('back', 0.29, 0.94),
  coin: (k) => k.sample('coin', 0.28, 1.04),
  buy: (k) => k.sample('equip', 0.32).sample('coin', 0.3, 1, 0.076).sample('sparkle', 0.15, 1.25, 0.1),
  deny: (k) => k.sample('deny', 0.36),
  // the last result on the board of a cup: the breath before it, the clash, the trophy
  hush: (k) => k.sample('charge', 0.26, 1.5).sample('knock', 0.3, 0.8, 0.02).sample('knock', 0.34, 0.9, 0.17).sample('knock', 0.4, 1, 0.32),
  decide: (k) => k.sample('smashHit', 0.6, 0.95).sample('blast', 0.5, 1.1, 0.02).sample('rush', 0.35, 1.3, 0.14),
  crown: (k) => k.sample('thud', 0.5, 0.8).sample('prize', 0.5, 1, 0.02).sample('sparkle', 0.4, 0.95, 0.06).sample('bell', 0.35, 1.1, 0.04).sample('fans', 0.55, 1.03, 0.08),
  open: (k) => k.sample('open', 0.31, 1.3),
  equip: (k) => k.sample('equip', 0.37, vary()),
  name: (k) => k.sample('pick', 0.25).sample('shine', 0.24, 1, 0.05),
  polish: (k) => k.sample('polish', 0.21, vary() * 1.43),
  found: (k) => k.sample('open', 0.25).sample('sparkle', 0.32, 0.85, 0.1),
  piece: (k, { n = 1 }) => {
    k.sample('pick', 0.32, step(n)).sample('coin', 0.21, step(n), 0.02);
    if (n >= 5) k.sample('sparkle', 0.3, 1, 0.11);
  },
  ready: (k) => k.sample('knock', 0.23, 1.32).sample('snap', 0.23, 1, 0.13),
  gate: (k, { n = 1 }) => k.sample('whoosh', 0.17, 1.63).sample('tap', 0.31, step(1 + ((n - 1) % 6)), 0.02),
  finish: (k) => k.sample('dash', 0.22).sample('equip', 0.29, 1.3, 0.09).sample('sparkle', 0.29, 1, 0.19),
  late: (k) => k.sample('deny', 0.25, 0.76).sample('soft', 0.15, 0.85, 0.12),
  won: (k) => k.sample('coin', 0.29).sample('prize', 0.24, 1.1, 0.1).sample('fans', 0.1, 1.05, 0.14, 1.4),
  step: (k) => has('steps/plant') ? k.sample('steps/plant', 0.016, vary()) : k.sample('foot', 0.13, vary()),
};
export const UI = Object.keys(buttons);
const ticks = new WeakMap();
/** o: { vol, pan, n } n: which one in a row, for piece and gate */
export function play(name, o = {}, a = parts() || open()) {
  if (!a || !UI.includes(name)) return null;
  if (name === 'tick') {
    if (a.A.currentTime - (ticks.get(a) ?? -1) < 0.055) return null;
    ticks.set(a, a.A.currentTime);
  }
  const k = new Take(a, o.vol ?? 1, o.pan ?? 0);
  if (a.samples.tick) buttons[name](k, o);
  else
    a.ready
      .then(() => {
        if (a.A.currentTime - k.t > 0.35) return;
        k.t = a.A.currentTime;
        buttons[name](k, o);
      })
      .catch(() => {});
  return k;
}
// A bumper is a soft low bop. It is hit dozens of times in a round, so nothing in it may ring.
const bumperRate = 0.52;
const tricks = {
  swap: 'snap',
  freeze: 'glass',
  steer: 'slide',
  giant: 'heavy',
  rewind: 'back',
  volley: 'rattle',
  ghost: 'rush',
  roller: 'rub',
  pinball: 'pop',
  zip: 'rip',
  bubble: 'puffer',
  wall: 'guard',
  portal: 'charge',
  anchor: 'shell',
  corner: 'scrape',
  echo: 'knock',
};
export function trick(id, k) {
  // The movement leads, but the identifying layer should be the loudest part.
  k?.sample('whoosh', 0.52, 1.47, 0, 0.19).sample(tricks[id] || 'prize', 1, id === 'pinball' ? bumperRate : 1, 0.042);
  if (id === 'swap') k?.sample('tap', 0.81, 0.95, 0.09).sample('tap', 0.64, 1.48, 0.17);
  if (id === 'volley') k?.sample('tap', 0.73, 1.22, 0.07).sample('tap', 0.67, 1, 0.2);
  if (id === 'freeze') k?.sample('shine', 0.58, 1.3, 0.09);
  if (id === 'wall') k?.sample('bowl', 0.69, 1.2, 0.05);
  // skids, and snaps round
  if (id === 'corner') k?.sample('snap', 1, 1.1, 0.34);
  // the same knock again, from further off each time
  if (id === 'echo') k?.sample('knock', 0.5, 0.97, 0.27).sample('knock', 0.26, 0.94, 0.47).sample('knock', 0.13, 0.91, 0.67);
}

export class BattleSound {
  constructor(from = parts) {
    this.from = from;
    this.takes = [];
    this.t = {};
    this.key = '';
    this.vol = this.intensity = 1;
    this.low = 0;
    this.lastMixInt = -1;
    this.lastMixBattle = undefined;
  }
  prune() {
    let w = 0;
    for (let i = 0; i < this.takes.length; i++) if (!this.takes[i].done) this.takes[w++] = this.takes[i];
    this.takes.length = w;
  }
  take(vol, pan = 0) {
    const a = this.from();
    if (!a) return null;
    if (this.takes.length >= 16) this.prune();
    const k = new Take(a, vol * this.vol, pan);
    k.key = this.key;
    this.takes.push(k);
    if (this.takes.length > 64) this.takes.shift();
    return k;
  }
  drop(key) {
    for (const k of this.takes) if (k.key === key) k.stop();
    this.prune();
  }
  cue(name, vol, pan = 0, rate = 1, gap = 0, length = Infinity) {
    const a = this.from();
    if (!a || a.A.currentTime - this.t[name] < gap) return;
    this.t[name] = a.A.currentTime;
    return this.take(vol, pan)?.sample(name, 1, rate, 0, length);
  }
  scrape(f, pan) {
    const now = this.from()?.A.currentTime;
    if (now == null || now - this.t.scrape < 0.11) return;
    this.t.scrape = now;
    this.take(0.1 + 0.14 * clamp(f), pan)?.sample('scrape', 1, vary(), 0, 0.155, 0.14 + 0.48 * Math.random());
  }
  hit(size, { pan = 0, metal = 1, chain = 1, mine = 0, firm = false, counter = false } = {}) {
    // The guard event already sounded the shield. Only add the weight of the rebound.
    if (counter) {
      this.cue('thud', [0, 0.19, 0.33, 0.46][size], pan, 0.94, 0.05);
      if (size === 3) this.under(0.16);
      return;
    }
    const speed = vary() * (1 + 0.105 * mine + 0.015 * Math.min(6, chain - 1));
    const k = this.cue(
      ['', 'glance', 'punch', 'smashHit'][size],
      [0, 0.5, 0.62, 0.63][size],
      pan,
      speed,
      size === 1 ? 0.064 : size === 3 ? 0.095 : 0.052,
    );
    if (!k) return;
    // The leading edge identifies material. A short lower layer gives incoming hits more weight.
    const steel = clamp(metal / 2);
    if (size > 1) k.sample('tap', 0.54 - 0.3 * steel, speed, 0.003);
    if (firm) k.sample('guard', size === 1 ? 0.4 : 0.7, speed * 0.89, 0.006, 0.24);
    if (size > 1) k.sample('bowl', mine < 0 ? 0.58 : 0.39, speed * (size === 3 ? 0.83 : 1.22), 0.009);
    if (steel) k.sample('ring', 0.25 * steel, speed * 0.94, 0.008, size === 3 ? 0.37 : 0.14);
    if (chain >= 3 && mine >= 0) k.sample('snap', size === 1 ? 0.18 : 0.36, step(chain - 2), 0.022, 0.12);
    if (size === 3) this.under(0.16);
  }
  rattle(pan) {
    this.cue('rattle', 0.11, pan, vary(), 0.26);
  }
  bite(pan) {
    this.stopGrind();
    this.cue('crownBite', 0.67, pan);
  }
  // Called every frame. Keep one continuous mesh, with no timing hint before the flash.
  lock(pan, key = this.key) {
    if (!this.grind || this.grind.done || this.grind.stopped) {
      if (!this.from()?.samples.crownGrind) return;
      this.grind = this.take(0.59, pan)?.sample('crownGrind');
      if (this.grind) this.grind.key = key;
    }
    this.under(0.1);
  }
  stopGrind() {
    if (this.grind && !this.grind.stopped) this.grind.stop();
    this.grind = null;
  }
  /** Both flash. The bell marks the first instant to push. */
  flash(pan) {
    this.cue('contact', 0.72, pan, 1.32)?.sample('bell', 0.94, 1.75).sample('steel2', 0.48, 1.3);
  }
  shove(f, pan) {
    this.cue('hit', 0.29 + 0.37 * f, pan, 1 + f * 0.18)?.sample('tap', 0.8, 0.78 + f * 0.35);
  }
  unlock(f, pan) {
    this.stopGrind();
    this.cue('crownSplit', 0.41 + 0.31 * f, pan)?.sample('blast', 0.64, 1.1, 0.02).sample('dash', 0.45);
    this.under(0.35);
  }
  sudden() {
    this.cue('rush', 0.42, 0, 0.72)?.sample('bell', 0.7, 0.8, 0.8);
  }
  decided(pan) {
    this.cue('knockout', 0.93, pan * 0.6);
    this.under(0.54);
  }
  face(feel, pan) {
    const accent = {
      dealt: 'tap',
      took: 'thud',
      cool: 'coin',
      edge: 'slide',
      saved: 'shine',
      spent: 'back',
      lock: 'snap',
      sudden: 'rush',
    };
    this.cue(accent[feel] || 'tick', 0.18, pan, 1.25, 0, 0.3);
  }
  rim(f, pan) {
    this.cue('shell', 0.28 + 0.3 * clamp(f), pan, vary(), 0.085)?.sample('light', 0.8);
  }
  /** what the ground does: a post rings, the volcano rumbles and throws */
  floor(id, pan, f = 0.5) {
    if (id === 'post') {
      // Touched again within a moment it is quieter.
      const now = this.from()?.A.currentTime ?? 0,
        again = now - (this.bumped ?? -9) < 0.4 ? 0.6 : 1,
        speed = vary();
      this.bumped = now;
      this.cue('pop', (0.315 + 0.357 * clamp(f)) * again, pan, bumperRate * speed, 0.07, 0.34)?.sample('bowl', 0.75, 1.05 * speed);
    } else if (id === 'pop') this.cue('blast', 0.4, pan, 1.2, 0.2)?.sample('fire', 0.5, 1.2, 0, 0.6).sample('whoosh', 0.4, 1.2);
    else this.cue('rattle', 0.3, pan, 0.6, 0.2, 1.2);
  }
  dash(pan) {
    this.cue('whoosh', 0.39, pan, 1.29 * vary(), 0.09, 0.27)
      ?.sample('teeth', 0.35, 1.4, 0, 0.089).sample('dash', 0.46, 1.26, 0.008, 0.28);
  }
  guard(perfect, pan) {
    if (perfect) {
      this.cue('perfectShield', 0.78, pan, 1, 0.09);
      this.under(0.23);
    } else this.cue('shield', 0.72, pan, vary(), 0.055);
  }
  raise(pan) {
    this.cue('equip', 0.26, pan, 1.45);
  }
  whiff(pan) {
    this.cue('wind', 0.3, pan, 1.42);
  }
  wobble(pan) {
    this.cue('drop', 0.24, pan, 1.4, 0.4, 0.48);
  }
  edge(pan) {
    this.cue('slide', 0.25, pan, 0.91, 0.3);
  }
  half(pan) {
    this.cue('pick', 0.21, pan, 1.19);
  }
  full(pan) {
    this.cue('prize', 0.31, pan)?.sample('coin', 0.93, 1.2, 0.18);
  }
  crowd(f, how = 'ooh') {
    this.cue(how === 'yes' ? 'fans' : 'crowd', 0.27 * clamp(f), 0, how === 'aww' ? 0.8 : vary(), 1.35, 1.65);
  }
  special(core, pan) {
    voices(this.take(0.36, pan), core, false);
  }
  /** a moment of a move that has a voice: one sample, soft */
  cry(name, vol, rate, pan) {
    this.cue(name, 0.5 * vol, pan, rate * vary(), 0.08, 0.6);
  }
  /** a Riplord. 0: the lights go down and something comes, 1: there they are */
  lord(step) {
    if (step) this.cue('fans', 0.4, 0, 1.05)?.sample('bell', 0.55, 0.9).sample('thud', 0.8, 0.7).sample('sparkle', 0.4, 1, 0.24); // prettier-ignore
    else this.cue('charge', 0.2, 0, 1.5)?.sample('pick', 0.5, 0.8).sample('pick', 0.5, 1, 0.12).sample('pick', 0.5, 1.25, 0.24); // prettier-ignore
    this.under(step ? 1.1 : 0.5);
  }
  signature(core, rich) {
    voices(this.take(rich ? 0.65 : 0.52), core, true);
    this.under(0.7);
  }
  strike() {
    this.cue('smashHit', 0.62, 0, 1.03, 0.09)?.sample('blast', 0.39, 1.26, 0.03);
  }
  shout(id) {
    trick(id, this.take(0.45));
  }
  count(n) {
    this.cue('knock', 0.48, 0, n > 1 ? 1 : 1.32, 0, 0.18)
      ?.sample('tap', 0.86, n > 1 ? 0.81 : 1.25, 0.008, 0.17);
  }
  rip(power, perfect) {
    const k = this.cue('launcher', 0.39 + 0.19 * power, 0, 1 + 0.35 * power, 0.052);
    k?.sample('teeth', 0.68, 0.94 + power * 0.32)
      .sample('pass', 0.39, 1.17, 0.095).sample('snap', 0.72, 1.15, 0.214);
    if (perfect) k?.sample('block', 0.75, 0.8, 0.17).sample('shine', 0.49, 1, 0.205);
  }
  land(pan, f = 1) {
    // A short hop after a hit should settle quietly under the impact.
    const force = clamp(f);
    this.cue('touchdown', 0.09 + 0.48 * force, pan, (1.12 - 0.16 * force) * vary());
  }
  bounce(slot, hop, pan, key) {
    const k = this.take([0, 0.5, 0.255, 0.11][hop], pan);
    if (!k) return;
    k.key = key;
    k.sample(slot + 'Drop', 1, vary() * (1 + 0.045 * (hop - 1)));
  }
  finish(how) {
    const k = this.take(0.64);
    if (how === 'spent') k?.sample('drop', 0.79, 1.65);
    else if (how === 'out') k?.sample('ringOut', 0.68);
    else k?.sample('breakApart', 1.16);
    this.under(how === 'broke' ? 1.18 : 0.58);
    this.crowd(how === 'broke' ? 0.49 : 0.85, how === 'spent' ? 'aww' : 'ooh');
  }
  won(yes) {
    if (yes) {
      this.cue('sparkle', 0.32, 0, 0.92)
        ?.sample('rush', 0.67, 1.45)
        .sample('equip', 0.88, 0.91, 0.12)
        .sample('fans', 0.92, 1.03, 0.19, 2.3);
    } else this.cue('back', 0.29, 0, 0.68)?.sample('tap', 1, 0.71, 0.28).sample('soft', 0.86, 0.72, 0.36);
  }
  under(secs) {
    this.low = Math.max(this.low, secs);
  }
  start() {
    this.want = true;
  }
  warm() {
    const a = this.from();
    if (!this.want || !a) return;
    a.battle = this;
    this.owner = a;
    if (this.hum || !a.samples.bearing) return;
    this.spins = a.A.createGain();
    this.spins.connect(a.effects);
    this.spinLevel = 1;
    this.hum = [0, 1].map((i) => {
      const src = a.A.createBufferSource(),
        g = a.A.createGain(),
        p = a.A.createStereoPanner();
      src.buffer = a.samples.bearing;
      src.loop = true;
      g.gain.value = 0;
      src.connect(g).connect(p).connect(this.spins);
      src.start(0, i * 0.45);
      return { src, g, p, gv: 0, rv: 1, pv: 0 };
    });
  }
  update(dt, fx) {
    // Also releases a clash interrupted by a knockout or a corrected online frame.
    if (this.grind && !fx.battle?.bag?.lock) this.stopGrind();
    if (!this.want || !this.from()) return;
    this.warm();
    const phase = fx.battle?.phase ?? PHASE.FIGHT;
    this.vol = fx.T.sound;
    this.low = Math.max(0, this.low - dt);
    const hush = fx.hush || (fx.night.now === 3 && fx.night.since < 0.9);
    this.focus = !!(this.low || fx.stop > 3);
    const spinLevel = hush ? 0 : this.focus ? 0.51 : 1.14;
    if (this.spins && this.spinLevel !== spinLevel) {
      this.spinLevel = spinLevel;
      this.spins.gain.setTargetAtTime(spinLevel, this.owner.A.currentTime, 0.04);
    }
    this.intensity = fx.T.music * 2 * (hush ? 0 : this.focus ? 0.53 : 1);
    if (phase === PHASE.END) this.owner.battle = null;
    if (this.owner !== parts() || this.owner.battle !== this.lastMixBattle || this.intensity !== this.lastMixInt) {
      this.lastMixBattle = this.owner.battle;
      this.lastMixInt = this.intensity;
      mix(this.owner);
    }
    if (this.hum) {
      const t = this.owner.A.currentTime;
      for (let i = 0; i < 2; i++) {
        const h = this.hum[i],
          n = fx.now[i];
        const on = n.alive && phase >= PHASE.RIP && phase < PHASE.END && n.spin > 0.02 && !fx.hush && (n.s.ripped ?? 1);
        const gv = on ? this.vol * (0.033 + 0.055 * clamp(n.spin)) : 0;
        if (Math.abs(gv - h.gv) > 0.004 || (gv === 0 && h.gv !== 0)) {
          h.gv = gv;
          h.g.gain.setTargetAtTime(gv, t, 0.055);
        }
        if (on) {
          const rv = 0.67 + 0.45 * clamp(n.spin) + 0.11 * clamp(n.v / 6);
          if (Math.abs(rv - h.rv) > 0.004) {
            h.rv = rv;
            h.src.playbackRate.setTargetAtTime(rv, t, 0.09);
          }
          const pv = fx.pan(n);
          if (Math.abs(pv - h.pv) > 0.004) {
            h.pv = pv;
            h.p.pan.setTargetAtTime(pv, t, 0.05);
          }
        }
      }
    }
  }
  stop() {
    this.stopGrind();
    this.want = false;
    this.lastMixInt = -1;
    this.lastMixBattle = undefined;
    const a = this.owner;
    if (a?.battle === this) {
      a.battle = null;
      mix(a);
    }
    this.spins = null;
    for (const h of this.hum || []) {
      h.g.gain.setTargetAtTime(0, a.A.currentTime, 0.03);
      h.src.onended = () => {
        try {
          h.src.disconnect();
        } catch {}
        try {
          h.g.disconnect();
        } catch {}
        try {
          h.p.disconnect();
        } catch {}
      };
      h.src.stop(a.A.currentTime + 0.18);
    }
    this.prune();
    this.hum = this.owner = null;
  }
}
