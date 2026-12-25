// The first battle begins with a lesson: four things, one at a time, by doing them. Steer into them, hold too long once and let go, block, dash.
// The other one does only what the step needs. It is a battle of its own, on this computer only, that counts for nothing. Nobody can lose it.
// The real one starts from 0:0 after it.
//
//   const l = new Lesson(me);   it is the computer player of the other seat as well: l.think(battle) once a tick
//   l.on(event)       what happened
//   l.step            'push' | 'hold' | 'guard' | 'dash' | 'done', '' before the first
//   l.said            the last one was just done: a moment to enjoy it
//   l.now             the moment is there: push, block, or (hold) it scrapes and wants to be let go
//   l.pace(input)     how fast time runs: nearly not at all when the moment is there, until the hand did it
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
  nice: [50, 0, 200, 'A moment after each thing that was done', 'ticks'],
}); // prettier-ignore
export const STEPS = ['push', 'hold', 'guard', 'dash'];
const { hypot, max, min } = Math;
export class Lesson {
  constructor(me) {
    this.me = me;
    this.n = -1;
    this.step = '';
    this.said = this.wait = this.tell = this.come = this.tries = this.held = 0;
    this.now = this.over = this.hot = false;
    this.spot = null;
    this.rate = 1;
    this.leant = this.dashed = 999; // ticks since you leaned at them, and since you dashed
    this.input = { b: 0, x: 0, z: 0 };
  }
  pace(i) {
    const did = this.step === 'push' ? hypot(i.x, i.z) > 40 : i.b & BTN.GUARD;
    return did ? 1 : this.rate;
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
    if (this.n < 0 && a.flown && o.flown && g.fightT > 20) this.next();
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
    if (this.said || this.step === 'done' || !this.step) return keep(0.85), i;
    if (this.step === 'dash') return to(0, 0), i; // it sits in the middle and shows its side
    if (this.step === 'hold') {
      const held = hypot(a.stickX, a.stickZ) > 0.3;
      this.now = held && a.scrape > (this.hot ? 0.05 : Q.hot);
      if (this.now) this.hot = true;
      else if (this.hot && !held) this.said = Q.nice * 1.6;
      // it stays in one place, up on its side. Going round each other nobody ever leans long enough
      this.spot ||= { x: (-x / d) * 0.95, z: (-z / d) * 0.95 };
      // and no hit in between, that would set it upright again: the air between them stays, as after a hit
      if (!this.hot) g.clash = max(g.clash, 8);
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
    if (!this.wait && d > 0.62 && d < 1.05 && free && !o.dashCd && !a.guardCd && !a.guardT && !a.open) this.tell = 16;
    return i;
  }
  next() {
    this.n++;
    this.step = STEPS[this.n] || 'done';
    this.wait = 30;
    this.tries = this.held = this.come = 0;
    if (this.step === 'done') this.over = true;
  }
  on(e) {
    const { me, step } = this;
    if (e.type === 'dash' && e.seat === me) this.dashed = 0;
    if (this.said || !step || step === 'done') return;
    const met = e.type === 'hit' || e.type === 'lock';
    const sharp = e.type === 'hit' && (e.to === me ? e.edge : e.edgeBy) > T.ripHit.isEdge;
    if (step === 'push' && met) (this.come = this.held = 0), (this.wait = T.ripLesson.rest);
    if (
      // scraping does not count, then they come again. But nobody has to do it for ever
      (step === 'push' && met && this.leant < 20 && (sharp || this.tries > 3)) ||
      (step === 'dash' && met && this.dashed < 45) ||
      (step === 'guard' && e.type === 'guard' && e.seat === me)
    )
      this.said = T.ripLesson.nice;
  }
}
