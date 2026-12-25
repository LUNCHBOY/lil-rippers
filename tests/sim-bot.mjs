// Computer players for the tests of the battle. Not the ones people meet: those are rip/cup/bot.js.
// It sees the battle as it was `slow` ticks ago, as a person does, and skill decides how late, how often wrong.
import { BTN, PHASE } from '../game/js/rip/words.js';
import { hash } from '../game/js/sim/dmath.js';
import { R } from '../game/js/rip/sim/bowl.js';
import { T } from '../game/js/rip/sim/rules.js';
export class TestBot {
  /** dash, guard: may it. guard 'spam': all the time. patient: dashes only at one that is open or dazed, and steps back from a raised guard
   *  style: 0..1, how keen on dashing. moves: false: never uses special, signature, shout */
  constructor(o) {
    const { moves = true } = o,
      all = { seat: 0, seed: 1, skill: 0.6, style: 0.5, passive: false, dash: true, guard: true, patient: false, shout: moves, special: moves, sig: moves }; // prettier-ignore
    Object.assign(this, all, o, { past: [], n: 0, wait: 0, saw: 0, eta: 0, brave: false, out: { b: 0, x: 0, z: 0 } });
    this.slow = Math.round(22 - 10 * this.skill);
  }
  roll(k) {
    return hash(this.seed * 31 + this.seat * 977, this.n, k);
  }
  think(b) {
    this.n++;
    const o = this.out,
      me = b.rippers[this.seat],
      he = b.rippers[1 - this.seat];
    o.b = o.x = o.z = 0;
    if (b.phase === PHASE.RIP) {
      if (!this.aimed) this.aimed = Math.round((this.roll(1) - 0.5) * (2.2 - 2 * this.skill) * 20);
      if (b.phaseT < b.beat + this.aimed) o.b = BTN.RIP;
      o.x = Math.round((hash(this.seed, b.round, 3) - 0.5) * 200);
      return o;
    }
    this.aimed = 0;
    if (b.phase !== PHASE.FIGHT) return (this.past.length = 0), o;
    this.past.push([
      he.x,
      he.z,
      he.vx,
      he.vz,
      he.dashW || (he.dashT || he.rush ? 1 : 0), // ticks until it goes
      he.guardT + he.guardCd * 0,
      he.open,
      he.stun,
      he.guardCd,
    ]);
    if (this.past.length > this.slow) this.past.shift();
    if (b.bag.lock) {
      // the lock: lean in, and press once, about on the beat
      const L = T.ripLock,
        s = this.seat ? -127 : 127,
        off = Math.round((hash(this.seed, b.round * 9 + b.bag.locks, 12) - 0.5) * 24 * (1.1 - this.skill));
      if (this.passive) return o;
      o.x = Math.round(b.bag.lockNX * s);
      o.z = Math.round(b.bag.lockNZ * s);
      if (!me.pushed && L.time - b.bag.lock >= L.beat + off) o.b = BTN.DASH;
      return o;
    }
    if (this.passive) return o;
    const [hx, hz, hvx, hvz, hw, hd, hg, hopen, hstun, hgcd] = this.past[0],
      t = this.slow / 60,
      px = hx + hvx * t * 0.8 - me.x,
      pz = hz + hvz * t * 0.8 - me.z,
      d = Math.sqrt(px * px + pz * pz) || 1,
      r = Math.sqrt(me.x * me.x + me.z * me.z),
      hr = Math.sqrt(hx * hx + hz * hz),
      say = (x, z, k = 127) => {
        const l = Math.sqrt(x * x + z * z) || 1;
        o.x = Math.round((x / l) * k);
        o.z = Math.round((z / l) * k);
      };
    if (this.wait > 0) this.wait--;
    const soft = hopen || hstun,
      busy = me.rush || me.stun;
    // near the edge: back in. Otherwise at the other one, or hold the middle and let it come
    if (r > 0.72 * R) say(-me.x, -me.z);
    else if (this.style > 0.4 && !me.dashCd && !soft && d < 0.33 * R && this.dash)
      say(-px, -pz); // makes room for a run-up
    else if (soft || this.style > 0.4) say(px, pz);
    else say(-me.x - me.vx * 0.3, -me.z - me.vz * 0.3, r > 0.3 ? 120 : 40);
    if (this.patient && hg && d < 0.6) say(-px, -pz);
    if (this.roll(2) > 0.3 + 0.7 * this.skill) say(this.roll(3) - 0.5, this.roll(4) - 0.5);
    // sees a dash or a rush begin, works out when it arrives, guards then
    if ((hw || hd) && !this.saw) {
      this.saw = 24;
      this.eta = Math.max(
        0,
        hw + ((Math.sqrt((hx - me.x) ** 2 + (hz - me.z) ** 2) - 0.3) / (T.ripVerb.dash * 1.05)) * 60 - this.slow,
      );
      this.brave = this.roll(5) < 0.1 + 0.6 * this.skill;
    }
    if (this.saw) {
      this.saw--;
      if (this.brave && this.eta-- <= 4 && !busy) {
        if (this.guard && !me.guardCd && d < 1.1) o.b |= BTN.GUARD;
        this.brave = false;
      }
    } else if (this.guard === 'spam' && !me.guardCd && d < 0.6) o.b |= BTN.GUARD;
    else if (
      this.guard &&
      !me.guardCd &&
      !hd &&
      d > 0.35 &&
      d < 0.8 &&
      -(hvx * px + hvz * pz) / d > 1 &&
      this.roll(11) < 0.04 * this.skill
    )
      o.b |= BTN.GUARD; // from close up nobody sees a dash in time: it guesses when one has to come
    else if (this.dash && !me.dashCd && !me.guardT && this.wait === 0 && !busy) {
      const keen = soft
        ? 0.6
        : this.patient
          ? 0
          : hg
            ? 0.004
            : (0.04 + 0.12 * this.style) * (hgcd ? 1.6 : 1) * (hr > 0.5 * R ? 1.6 : 1);
      if (d < 0.7 * R && d > 0.37 * R - 0.3 * this.roll(10) && this.roll(6) < keen * (0.4 + 0.8 * this.skill)) {
        say(px, pz);
        o.b |= BTN.DASH;
        this.wait = 12;
      } else if (r > 0.78 * R && this.roll(6) < 0.15 * this.skill) {
        say(-me.x, -me.z);
        o.b |= BTN.DASH;
      }
    }
    // some matches it saves its heat for the signature, some it spends it early
    const save = b.kits[this.seat].bond >= 3 && hash(this.seed, 5) < 0.5;
    if (this.sig && b.can(this.seat, 2) && d < 1.2 && this.roll(7) < 0.03) o.b |= BTN.SPECIAL;
    else if (this.special && b.can(this.seat, 1) && !b.can(this.seat, 2) && d < 0.9 && !save && this.roll(8) < 0.03)
      o.b |= BTN.SPECIAL;
    if (this.shout && !me.shouted && b.bag.fightT > 200 && d < 1 && this.roll(9) < 0.006) o.b |= BTN.SHOUT;
    return o;
  }
}
/** play a whole match, as fast as it goes */
export function play(Battle, { seed, specs, bots, arena, toWin = 3, onTick, max = 60 * 60 * 6 }) {
  const b = new Battle({ seed, specs, arena, rules: { toWin } }),
    brain = bots.map((o, seat) => new TestBot({ ...o, seat, seed: seed * 7 + seat })),
    log = { rounds: [], events: {}, force: [], froze: 0 },
    inp = [null, null];
  while (b.phase !== PHASE.END && b.tick < max) {
    for (const p of brain) inp[p.seat] = p.think(b);
    b.step(inp);
    if (b.freeze) log.froze++;
    for (const e of b.events) {
      if (e.type === 'hit') log.force.push(e.force);
      if (e.type === 'guard' && e.perfect) log.events.perfect = (log.events.perfect || 0) + 1;
      log.events[e.type] = (log.events[e.type] || 0) + 1;
      if (e.type === 'finish') log.rounds.push({ s: b.bag.fightT / 60, how: e.how, lost: e.seat });
    }
    if (!(b.rippers[0].x < 99)) throw new Error('NaN at tick ' + b.tick);
    onTick?.(b, inp);
  }
  log.winner = b.winner;
  log.b = b;
  return log;
}
