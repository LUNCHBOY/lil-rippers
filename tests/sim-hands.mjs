// Simple hands with late eyes, for tests/ways.mjs and tests/sim-worth.mjs. They stay as they are while the computer players of the cup change,
// so that two measurements can be compared
import { T } from '../game/js/rip/sim/rules.js';
import { PHASE, BTN } from '../game/js/rip/words.js';
import { hash } from '../game/js/sim/dmath.js';
/**
 * What hands do. q: me, it (as it was `late` ticks ago), d how far, eta seconds until they meet as far as the eye can tell, t ticks, luck(k) 0..1 for
 * this approach. Answers [stick to it, stick round, stick out, buttons]
 */
const tap = (q, b) => (q.t % 8 < 3 ? b : 0);
export const HANDS = {
  nothing: () => [0, 0, 0, 0],
  lean: () => [1, 0, 0, 0],
  late: (q) => [q.eta < 0.3 && q.d < 1.4 ? 1 : 0, 0, 0, 0],
  dash: (q) => [1, 0, 0, tap(q, BTN.DASH)],
  block: (q) => [1, 0, 0, tap(q, BTN.GUARD)],
  out: () => [0, 0, 1, 0],
  // who knows its own lean and never lets it come to scraping: as long as it lasts, then up again
  feel(q) {
    const l = Math.hypot(q.me.leanX, q.me.leanZ);
    if (l > 0.64) q.mem.rest = 1;
    if (l < 0.36) q.mem.rest = 0;
    return [q.mem.rest ? 0 : 1, 0, 0, 0];
  },
  // who does what the lesson teaches: steers into the other one, lets go when it scrapes, and blocks in one approach of five
  lesson(q) {
    if (q.me.scrape > 0.12) q.mem.rest = 1;
    else if (q.me.scrape < 0.02) q.mem.rest = 0;
    if (q.luck(2) < 0.2 && !q.me.guardCd) return [0, 0, 0, q.eta < 0.2 ? BTN.GUARD : 0];
    return [q.mem.rest ? 0 : 1, 0, 0, 0];
  },
  mix(q) {
    const l = q.luck(1),
      { me, it } = q;
    if (q.fresh < 14) return [0, 0, 0, 0];
    // it has no hands, wobbles or drags: at once
    if ((it.open > 6 || it.scrape > 0.4) && q.d < 1.5) return [1, 0, 0, me.dashCd ? 0 : tap(q, BTN.DASH)];
    // a guess for this approach: block, dash, step aside, or lean in late
    if (l < 0.3 && !me.guardCd) return [0, 0, 0, q.eta < 0.2 ? BTN.GUARD : 0];
    if (l < 0.55 && !me.dashCd) return [q.eta < 0.4 ? 1 : 0, 0, 0, q.eta < 0.28 ? BTN.DASH : 0];
    if (l > 0.9) return [0, 1, 0, 0];
    return HANDS.late(q);
  },
};
// the lazy ones: a stick held only so far in, and tapping it in time, on and off, in ticks
export const SMALL = [0.2, 0.3, 0.5, 0.6, 0.8].map((k) => ((HANDS['small' + k * 100] = () => [k, 0, 0, 0]), 'small' + k * 100)),
  TAPS = [[6, 6], [10, 10], [12, 20], [16, 16], [20, 12], [20, 30], [26, 26]].map(([on, off]) => ((HANDS[`tap${on}-${off}`] = (q) => [q.t % (on + off) < on ? 1 : 0, 0, 0, 0]), `tap${on}-${off}`)); // prettier-ignore
const LEAD = 0.7;
const KEYS = ['x', 'z', 'vx', 'vz', 'dashT', 'guardT', 'open', 'scrape', 'tilt', 'thrown'];
/** `moves`: uses its special, saves it up every other round, and its own move once a match */
export class Hand {
  constructor(way, seat, seed, late, moves = false) {
    Object.assign(this, { way, seat, seed, late, moves, past: [], beats: 0, mem: {} });
  }
  think(b) {
    const me = b.rippers[this.seat],
      o = b.rippers[1 - this.seat],
      s = {};
    for (const k of KEYS) s[k] = o[k];
    s.dashT = o.dashT || o.dashW;
    this.past.push(s);
    if (b.phase === PHASE.RIP)
      return { b: b.phaseT < b.beat + (hash(this.seed, b.round, 5) - 0.5) * 24 ? BTN.RIP : 0, x: 0, z: 0 };
    if (b.phase !== PHASE.FIGHT) return { b: 0, x: 0, z: 0 };
    if (b.bag.quiet < 2) this.beats = b.bag.fightT;
    const it = this.past[Math.max(0, this.past.length - 1 - this.late)],
      // the eye is late, so the hand leads a little, as anybody's does who catches a ball
      ahead = (LEAD * this.late) / 60,
      dx = it.x + it.vx * ahead - me.x,
      dz = it.z + it.vz * ahead - me.z,
      d = Math.hypot(dx, dz) || 1,
      m = Math.hypot(me.x, me.z) || 1,
      turn = me.x * me.vz - me.z * me.vx > 0 ? 1 : -1,
      near = ((me.vx - it.vx) * dx + (me.vz - it.vz) * dz) / d,
      // where they were when the eye saw them, and how fast they came: that is all it can go by
      eta = (d - 0.3) / Math.max(0.6, near) - this.late / 60 + ahead,
      [a, c, w, bt] = HANDS[this.way]({
        me,
        it,
        mem: this.mem,
        d,
        eta,
        t: b.tick,
        fresh: b.bag.quiet,
        luck: (k) => hash(this.seed, this.beats, b.round * 9 + k),
      }),
      // on its way over the rim everybody steers back in, whatever they had in mind. Not those who only ever do one thing
      out = ['late', 'lesson', 'mix'].includes(this.way) && m > 0.72 && me.x * me.vx + me.z * me.vz > 0.35 * m,
      x = out ? -me.x / m : (dx * a) / d + (c * turn * -me.z) / m + (w * me.x) / m,
      z = out ? -me.z / m : (dz * a) / d + (c * turn * me.x) / m + (w * me.z) / m,
      l = Math.max(1, Math.hypot(x, z));
    let press = b.bag.lock ? (b.bag.lock < T.ripLock.time - T.ripLock.beat ? BTN.DASH : 0) : bt;
    if (this.moves && !b.bag.lock && d < 1.1 && b.tick % 8 < 2) {
      const save = b.kits[this.seat].bond >= 3 && hash(this.seed, b.round, 5) < 0.5;
      if (b.can(this.seat, 2) || (!save && b.can(this.seat, 1))) press |= BTN.SPECIAL;
      if (!me.shouted && b.can(this.seat, 3) && b.bag.fightT > 150 && hash(this.seed, b.round, 6) < 0.6)
        press |= BTN.SHOUT;
    }
    return { b: press, x: Math.round((127 * x) / l), z: Math.round((127 * z) / l) };
  }
}
