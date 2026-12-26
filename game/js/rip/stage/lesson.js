// Practise the launch, then steer, recover from a scrape, block and dash in the same bowl.
// The other one does only what the step needs. It is a battle of its own, on this computer only, that counts for nothing. Nobody can lose it.
// The real one starts from 0:0 after it.
//
//   const l = new Lesson(me);   it is the computer player of the other seat as well: l.think(battle) once a tick
//   l.on(event)       what happened
//   l.step            'push' | 'hold' | 'guard' | 'dash' | 'done', '' before the first
//   l.said            the last one was just done: a moment to enjoy it
//   l.now             the moment is there: push, block, or (hold) it scrapes and wants to be let go
//   l.pace(input, battle)     how fast time runs: nearly not at all when the moment is there, until the hand did it
//   l.over            all of it was done, and seen
import { BTN, PHASE, RIPPER } from '../words.js';
import { T, define } from '../../tuning.js';
define('ripTeach', 'Teaching: on or off', {
  lesson: [1, 0, 1, 'The lesson in the first battle, and How to play in the pause'],
  reasons: [1, 0, 1, 'The reason after a round and on the card'],
  mark: [0, 0, 1, 'The mark round the other one: a dash reaches them'],
}); // prettier-ignore
define('ripLesson', 'The first battle: the lesson', {
  slow: [2.6, 0, 6, 'The first time there is so long to do it', 's'],
  again: [2.2, 0, 6, 'And after that', 's'],
  soon: [8, 2, 20, 'Block: time slows down so long before they hit', 'ticks'],
  push: [13, 4, 50, 'Push: so long before you meet', 'ticks'],
  run: [1.5, 0.5, 4, 'How fast they come for the push', 'm/s'],
  rest: [60, 20, 300, 'Between two times they come', 'ticks'],
  hot: [0.25, 0.1, 1, 'Scrapes so much: now it says let go'],
  ready: [76, 30, 180, 'Time to read before the first approach', 'ticks'],
  nice: [90, 1, 200, 'A moment after each thing that was done', 'ticks'],
}); // prettier-ignore
export const STEPS = ['push', 'hold', 'guard', 'dash'];
const { hypot, max, min } = Math;
export class Lesson {
  constructor(me) {
    this.me = me;
    this.n = -1;
    this.step = '';
    this.said = this.wait = this.tell = this.come = this.tries = this.held = 0;
    this.retry = this.now = this.over = this.hot = false;
    this.spot = null;
    this.rate = 1;
    this.leant = this.dashed = 999; // ticks since you leaned at them, and since you dashed
    this.input = { b: 0, x: 0, z: 0 };
  }
  pace(i, b) {
    // Only practice waits for the first pull. Stretch the actual scoring window,
    // so the ring, the release cue and the grade all agree, even with another cord.
    if (b?.phase === PHASE.RIP) {
      const r = b.rippers[this.me];
      if (r.ripped) return 1;
      if (!(i.b & BTN.RIP)) return r.pull ? 1 : 0;
      if (Math.abs(b.beat - b.phaseT) <= b.kits[this.me].cord.wide) return 0.22;
      return 1;
    }
    if (this.said) return 1;
    if (this.step === 'push' && this.now && b) {
      const a = b.rippers[this.me], o = b.rippers[1 - this.me];
      // An idle mouse still points somewhere. Only speed up for a push toward the target.
      return (o.x - a.x) * i.x + (o.z - a.z) * i.z > 40 * hypot(o.x - a.x, o.z - a.z) ? 1 : this.rate;
    }
    if (this.step === 'guard' && (i.b & BTN.GUARD)) return 1;
    return this.rate;
  }
  think(b) {
    const i = this.input,
      a = b.rippers[this.me],
      o = b.rippers[1 - this.me],
      g = b.bag,
      Q = T.ripLesson;
    i.b = i.x = i.z = 0;
    this.now = false;
    this.rate = 1;
    if (b.phase === PHASE.RIP) {
      // short and slow, into its own half
      i.b = b.phaseT < b.beat - 4 ? BTN.RIP : 0;
      i.z = o.seat ? 90 : -90;
    }
    if (b.phase !== PHASE.FIGHT || b.freeze) return i;
    // nobody goes, nothing runs out, and no clock
    g.allT = min(g.allT, 60);
    if (g.fightT > 360) g.fightT = 120;
    for (const r of b.rippers) {
      r.whole = max(0.5, min(1, r.whole + 0.004));
      r.spin = max(r.spin, 0.78);
      r.heat = 0;
      r.shouted = 1;
      // a net under it, only where it could go over the edge: two hearts go round whoever has it
      r.life = r.ground && hypot(r.x, r.z) < 0.95 ? 0 : 600;
      r.lifeK = 1;
    }
    // No unscripted lock or follow-up blows while reading the result.
    g.locks = T.ripLock.most;
    if (this.n < 0 && a.flown && o.flown && g.fightT > 54) this.next();
    if (this.said && --this.said === 0) this.next();
    const x = a.x - o.x,
      z = a.z - o.z,
      d = hypot(x, z) || 1,
      gap = d - RIPPER.r * (a.size + o.size),
      c = ((o.vx - a.vx) * x + (o.vz - a.vz) * z) / d; // how fast they meet
    this.leant = -(a.stickX * x + a.stickZ * z) / d > 0.35 ? 0 : this.leant + 1;
    this.dashed++;
    const stick = (x, z) => ((i.x = max(-127, min(127, x))), (i.z = max(-127, min(127, z)))),
      slowly = (t) => (this.held ||= min(1, max(1, t) / 60 / (this.tries > 1 ? Q.again : Q.slow))),
      free = !o.stun && !o.thrown && !a.thrown && !a.stun && o.ground && a.ground;
    // led by the hand, not by its stick: the bowl draws them together all the time, and here it has to wait for its turn
    const lead = (vx, vz) => {
        if (o.thrown || o.stun || !o.ground) return;
        o.vx += max(-0.3, min(0.3, vx - o.vx));
        o.vz += max(-0.3, min(0.3, vz - o.vz));
      },
      to = (px, pz) => lead((px - o.x) * 5, (pz - o.z) * 5),
      // so far from you, on its side, but not up at the edge
      keep = (far) => {
        const px = a.x - (x / d) * far,
          pz = a.z - (z / d) * far,
          l = max(1, hypot(px, pz) / 0.9);
        to(px / l, pz / l);
      };
    if (this.said || this.step === 'done' || !this.step) {
      g.clash = max(g.clash, 3);
      keep(0.95);
      return i;
    }
    if (this.step === 'dash') {
      // A pointer aimed at the rival also keeps leaning. Even a well aimed
      // dash can then run short from scraping. Let the rival meet it halfway.
      if (this.dashed >= 45) keep(0.82);
      else if (a.dx * x + a.dz * z < -0.5 * d) lead((x / d) * 1.1, (z / d) * 1.1);
      else lead(0, 0);
      return i;
    }
    if (this.step === 'hold') {
      const held = hypot(a.stickX, a.stickZ) > 0.3;
      // The sparks can flicker on a slope. Keep asking for release until
      // the player actually centres the stick, even if the rim lifts first.
      // A player may still be leaning from the last hit.
      if (this.wait > 0) this.wait--;
      if (held && !this.wait && a.scrape > Q.hot) this.hot = true;
      this.now = this.hot && held;
      if (this.hot && !held) this.praise();
      else if (held) this.rate = this.hot ? 0.45 : 0.72;
      // it stays in one place, up on its side. Going round each other nobody ever leans long enough
      this.spot ||= { x: (-x / d) * 0.95, z: (-z / d) * 0.95 };
      // and no hit in between, that would set it upright again: the air between them stays, as after a hit
      g.clash = max(g.clash, 3);
      return to(this.spot.x, this.spot.z), i;
    }
    if (this.wait) this.wait--;
    if (this.step === 'push') {
      if (!this.come) {
        this.held = 0;
        keep(0.95);
        if (!this.wait && d > 0.7 && free) (this.come = 200), this.tries++;
        return i;
      }
      this.come--;
      // at an even pace, upright: its side is open
      const t = (gap / max(0.4, c)) * 60;
      lead((x / d) * Q.run, (z / d) * Q.run);
      this.now = t < Q.push && c > 0.4 && this.leant > 0 && free;
      if (this.now) this.rate = slowly(t);
      return i;
    }
    // the block
    if (o.dashW || o.dashT) {
      const t = (gap / max(T.ripVerb.dash * 0.9, c)) * 60;
      stick((127 * x) / d, (127 * z) / d);
      if (t < Q.soon && c > 0) {
        this.now = !a.guardT && !a.guardCd;
        // what is left of the way takes as long as somebody needs who does it for the first time
        if (this.now) this.rate = slowly(t);
      }
      return i;
    }
    this.held = 0;
    if (this.tell) {
      // it leans at you first: you see it coming
      stick((127 * x) / d, (127 * z) / d);
      if (--this.tell === 0) (i.b = BTN.DASH), this.tries++, (this.wait = Q.rest);
      else keep(0.85);
      return i;
    }
    // from near enough that it always arrives
    keep(0.85);
    if (!this.wait && d > 0.62 && d < 1.05 && free && !o.dashCd && !a.guardCd && !a.guardT && !a.open) this.tell = 25;
    return i;
  }
  next() {
    this.n++;
    this.step = STEPS[this.n] || 'done';
    this.wait = this.step === 'hold' ? 36 : T.ripLesson.ready;
    this.dashed = this.leant = 999;
    this.tell = 0;
    this.retry = false;
    this.tries = this.held = this.come = 0;
    if (this.step === 'done') this.over = true;
  }
  // Keep the action on screen between the input and contact. The slowdown
  // itself ends as soon as the hand responds.
  get cue() {
    return this.now || (!!this.held && !this.said);
  }
  praise() {
    this.retry = this.now = false;
    this.rate = 1;
    this.said = max(1, Math.round(T.ripLesson.nice * (this.step === 'dash' ? 1.6 : 1)));
  }
  on(e) {
    if (e.type === 'rip' && e.seat === this.me) this.grade = e.grade;
    const { me, step } = this;
    if (e.type === 'dash' && e.seat === me) this.dashed = 0;
    if (this.said || !step || step === 'done') return;
    const met = e.type === 'hit' || e.type === 'lock';
    const sharp = e.type === 'hit' && (e.to === me ? e.edge : e.edgeBy) > T.ripHit.isEdge;
    // The opponent starts its cooldown before it even reaches the player.
    // Wait for contact before asking for a retry.
    if (met && (step === 'guard' || step === 'push')) {
      this.held = 0;
      this.now = false;
      this.rate = 1;
      this.retry = true;
    }
    if (step === 'push' && met) (this.come = 0), (this.wait = T.ripLesson.rest);
    if (
      // scraping does not count, then they come again. But nobody has to do it for ever
      (step === 'push' && met && this.leant < 20 && (sharp || this.tries > 3)) ||
      (step === 'dash' && met && this.dashed < 45) ||
      (step === 'guard' && e.type === 'guard' && e.seat === me)
    )
      this.praise();
  }
}
