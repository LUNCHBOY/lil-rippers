// The tutorial. It is no battle of its own: it is the first rounds of a real one. It holds the hands of the other one for as long as something is
// being taught, and gives them back in the middle of the same round. That round is then played to its end and counts like any other.
//
//   const l = new Lesson(me, bot, { plan, from })   it is the computer player of the other seat: l.think(battle) once a tick. bot: whose hands they are
//   l.on(event)       what happened
//   l.live            it teaches right now. Otherwise the other one plays by itself, and the round is a round
//   l.step, l.beat    what is taught, and where in it we are:   'look' something to read, nothing to do   'do' your turn   'good' it worked
//                     'rest' nothing at all, a breath before the next one   'end' the round goes on from here
//   l.done, l.need    how often it has worked, and how often it has to. The first time with much help, then with little
//   l.now             this is the moment: time runs slowly until the hand did it
//   l.start           the spin this round began with, 0..1, 0 before the launch
//   l.low             spin: theirs is as good as gone
//   l.miss            why it did not work the last time, '' for none
//   l.pace(input, battle)     how fast time runs
//   l.give(input, battle)     what of your hands gets through: only what the moment is about, as long as something is being taught
//   l.staging         both are on their way to their places: read what comes, there is nothing to do yet
//   l.skip(battle)    no more of it: the round goes on from here
// It is made of beats, no stream. Each one: both roll to their places and stand still, the strip says one thing, that one thing works and nothing else
// does, it makes one hit at most, one sees what came of it, and both go back to their places. Nobody can bump into anybody in between (sim: `apart`):
// a hit nobody asked for spoils what is being tried. Nobody loses a round while something is being taught.
// What it says is in lines.js, how it looks in hud.js.
import { BTN, PHASE, RIPPER } from '../words.js';
import { T, define } from '../../tuning.js';
define('ripTeach', 'Teaching: on or off', {
  lesson: [1, 0, 1, 'The tutorial in the first battle, and How to play in the pause'],
  reasons: [1, 0, 1, 'The reason after a round and on the card'],
  mark: [0, 0, 1, 'The mark round the other one: a dash reaches them'],
}); // prettier-ignore
define('ripLesson', 'The first battle: the tutorial', {
  look: [170, 60, 400, 'Something to read before it begins', 'ticks'],
  ready: [80, 20, 240, 'And before they come the first time', 'ticks'],
  rest: [70, 20, 300, 'Between two times they come', 'ticks'],
  nice: [120, 30, 300, 'A moment to see that it worked', 'ticks'],
  breath: [55, 0, 200, 'And then nothing at all', 'ticks'],
  end: [130, 30, 300, 'Before the round goes on', 'ticks'],
  grade: [170, 40, 300, 'How the first launch went, and what it did to the spin', 'ticks'],
  theirs: [36, 10, 90, 'Clash: they press so long after the flash', 'ticks'],
  empty: [140, 60, 400, 'Spin: theirs runs out in', 'ticks'],
  reel: [120, 60, 400, 'And so long they reel, almost over', 'ticks'],
  slow: [2.6, 0, 6, 'The first time there is so long to do it', 's'],
  again: [2.2, 0, 6, 'After a miss', 's'],
  alone: [1.1, 0, 6, 'And the second time, with little help', 's'],
  soon: [8, 2, 20, 'Block: time slows down so long before they hit', 'ticks'],
  push: [13, 4, 50, 'Hit: so long before you meet', 'ticks'],
  run: [1.5, 0.5, 4, 'How fast they come for it', 'm/s'],
  most: [4, 2, 20, 'Nobody has to try more often than this'],
  near: [0.24, 0.1, 0.6, 'Steer: so near the mark is there', 'm'],
  back: [1.3, 0.3, 4, 'Both go back to their places, at most so fast', 'm/s'],
  see: [38, 0, 120, 'After a hit nobody goes anywhere for so long: one sees it', 'ticks'],
  windup: [26, 0, 90, 'Hit: it draws back first', 'ticks'],
  hot: [0.25, 0.1, 1, 'Scrapes so much: now it says let go'],
  least: [0.55, 0.2, 1, 'Nobody has less health than this while they learn'],
  fit: [0.85, 0.2, 1, 'And before a block or a dash is tried'],
}); // prettier-ignore
/** what each round begins with. Three rounds are always played, so everybody gets to all of it */
export const PLAN = [['rip', 'steer', 'hit', 'spin', 'sparks', 'block', 'dash'], ['aim', 'lock'], ['own']];
const TIMES = { steer: 2, hit: 2, block: 2, dash: 2 },
  LOOK = { hit: 1, spin: 1, lock: 1 },
  // how far from the middle they stand, metres
  FAR = { hit: 0.54, spin: 0.36, block: 0.43, dash: 0.43, lock: 0.45 };
/** the same in fewer rounds: what is left over goes into the last one. All of it in one: How to play */
export const fit = (rounds) => {
  const out = PLAN.slice(0, rounds).map((q) => [...q]);
  for (const q of PLAN.slice(rounds)) out.at(-1).push(...q.filter((s) => s !== 'aim'));
  return out;
};
const { hypot, max, min } = Math;
export class Lesson {
  constructor(me, bot = null, { plan = PLAN, from = 1 } = {}) {
    Object.assign(this, { me, bot, plan, from });
    this.input = { b: 0, x: 0, z: 0 };
    this.mine = { b: 0, x: 0, z: 0 };
    this.right = null; // which way right is in the picture: { x, z }, one long. Whoever draws it says so
    this.aims = 0; // pictures for which a dash is still being aimed
    this.stale = 0; // buttons that went down when they were not asked for: they count again once they have been let go
    this.seen = {}; // what has been explained stays on the screen: 'hit' the health, 'spin' the spin
    this.freed = false; // the moves of one's own wait until they are explained
    this.spent = null;
    this.begin(from);
  }
  /** a round begins */
  begin(round) {
    this.r = round - this.from;
    this.steps = this.plan[this.r] || [];
    this.live = this.steps.length > 0;
    this.heat = null;
    this.grade = '';
    this.start = 0;
    this.clear();
    const s = this.steps[0];
    // the launch comes before the fight, everything else when both have landed
    this.launch = s === 'rip' || s === 'aim';
    this.n = this.launch ? 0 : -1;
    this.step = this.launch ? s : '';
    this.beat = 'do';
  }
  clear() {
    this.done = this.t = this.wait = this.tries = this.held = 0;
    this.now = this.hot = this.locked = this.answer = this.open = this.good = this.passed = this.low = false;
    this.miss = '';
    this.spot = this.goal = null;
    this.reach = 1; // so far apart they stand for this. A dash that fell short brings the two closer together
    this.had = 0; // spin: what theirs was before it runs out
    this.rate = 1;
    this.leant = 999; // ticks since you leaned at them
    this.stage(0);
  }
  /** back to their places, and `wait` ticks there before the next try. see: first one looks at what has just happened */
  stage(wait, see = 0) {
    this.wait = wait;
    this.see = see;
    this.marks = null;
    this.staging = true;
    this.meet = false; // may they touch each other
    this.can = 0; // the buttons that get through
    this.stick = false; // and the stick
    this.gave = this.theirs = false; // hit: you have been given the stick. block: it is their dash that is on its way
    this.come = this.tell = this.used = this.took = this.aims = 0;
    this.dashed = 999; // ticks since you dashed
  }
  get need() {
    return TIMES[this.step] || 1;
  }
  pace(i, b) {
    if (!this.live || !b) return 1;
    const r = b.rippers[this.me];
    if (b.phase === PHASE.RIP) {
      // the moment to let go is stretched, so the ring, the word and the grade all agree, whatever the cord
      if (!this.launch || r.ripped || !(i.b & BTN.RIP)) return 1;
      return Math.abs(b.beat - b.phaseT) <= b.kits[this.me].cord.wide ? (this.step === 'rip' ? 0.22 : 0.5) : 1;
    }
    if (this.beat !== 'do') return 1;
    if (this.step === 'hit' && this.now) {
      const o = b.rippers[1 - this.me];
      // a mouse always points somewhere: only a push towards the other one is one
      return (o.x - r.x) * i.x + (o.z - r.z) * i.z > 40 * hypot(o.x - r.x, o.z - r.z) ? 1 : this.rate;
    }
    if (this.step === 'block' && i.b & BTN.GUARD) return 1;
    if (this.step === 'dash' && (i.b & BTN.DASH || this.dashed < 45)) return 1;
    return this.rate;
  }
  give(i, b) {
    const q = this.live && b?.phase === PHASE.FIGHT,
      can = !q ? -1 : b.bag.lock ? BTN.DASH : this.can,
      m = this.mine;
    this.stale = (this.stale | (i.b & ~can)) & i.b;
    if (!q && !this.stale) return i;
    m.b = i.b & can & ~this.stale;
    m.x = !q || this.stick ? i.x : 0;
    m.z = !q || this.stick ? i.z : 0;
    // one press takes you straight there, whichever way it was rolling
    if (m.b & BTN.DASH && q && !b.bag.lock) this.aims = 20;
    if (this.aims > 0 && q) {
      this.aims--;
      const a = b.rippers[this.me],
        o = b.rippers[1 - this.me],
        k = 127 / (hypot(o.x - a.x, o.z - a.z) || 1);
      m.x = Math.round((o.x - a.x) * k);
      m.z = Math.round((o.z - a.z) * k);
    }
    return m;
  }
  /** one's own move waits until its round, for both. What was used before stays used */
  keep(b) {
    this.spent ||= b.rippers.map((r) => r.shouted);
    if (!this.freed) for (const r of b.rippers) r.shouted = 1;
  }
  free(b) {
    if (!this.freed && this.spent) b.rippers.forEach((r, i) => (r.shouted = this.spent[i]));
    this.freed = true;
  }
  think(b) {
    // the hands of the other one watch all the time, so that they know where everybody is when it is their turn
    const theirs = this.bot?.think(b) || { b: 0, x: 0, z: 0 },
      i = this.input,
      a = b.rippers[this.me],
      o = b.rippers[1 - this.me],
      g = b.bag,
      Q = T.ripLesson;
    if (a.ripped) this.start ||= a.spin;
    this.keep(b);
    b.resting = b.apart = this.live; // first how to play, then what the ground is up to
    if (!this.live) return theirs;
    i.b = i.x = i.z = 0;
    this.now = false;
    this.rate = 1;
    if (b.phase === PHASE.RIP) {
      if (!this.launch) return theirs;
      // nothing closes and nobody waits for you: it begins with your pull
      if (!a.ripped && !a.pull) g.phaseT = 0;
      // short and slow, into its own half
      i.b = b.phaseT < b.beat - 4 ? BTN.RIP : 0;
      i.z = o.seat ? 90 : -90;
    }
    if (b.phase !== PHASE.FIGHT) return i;
    // no clock
    g.allT = min(g.allT, 60);
    if (g.fightT > 360) g.fightT = 120;
    if (g.lock) {
      // it presses too, but takes its time: whoever is closer to the flash wins
      const s = this.me ? 1 : -1;
      i.x = 127 * g.lockNX * s;
      i.z = 127 * g.lockNZ * s;
      this.flash = g.lock >= g.lockAt;
      i.b = g.lock - g.lockAt >= Q.theirs ? BTN.DASH : 0;
      this.rate = 0.7;
      return i;
    }
    if (b.freeze) return i;
    // nobody goes, nothing runs out
    this.heat ||= b.rippers.map((r) => r.heat);
    for (const r of b.rippers) {
      // before the next try they get more of it back: a good block and a wall behind it take more than half
      const least = this.beat === 'do' && (this.step === 'block' || this.step === 'dash') ? Q.fit : Q.least;
      if (r.whole < least) r.whole = min(least, r.whole + 0.015);
      // who is shown running out is the only one who may. Afterwards it comes back, and one sees that too
      r.spin = max(r.spin, this.had && r === o && this.beat !== 'rest' ? 0.03 : min(0.7, r.spin + 0.012));
      r.heat = this.heat[r.seat];
      // a net under it, only where it could go over the edge: two hearts go round whoever has it
      r.life = r.ground && hypot(r.x, r.z) < 0.95 ? 0 : 600;
      r.lifeK = 1;
    }
    g.locks = T.ripLock.most; // no lock before it is explained
    b.apart = !this.meet;
    const x = a.x - o.x,
      z = a.z - o.z,
      d = hypot(x, z) || 1,
      gap = d - RIPPER.r * (a.size + o.size),
      c = ((o.vx - a.vx) * x + (o.vz - a.vz) * z) / d; // how fast they meet
    this.leant = -(a.stickX * x + a.stickZ * z) / d > 0.35 ? 0 : this.leant + 1;
    this.dashed++;
    this.open = o.open > 0;
    // led by the hand, not by their sticks: the bowl pulls them down all the time, and here they have to wait for their turn
    const stick = (x, z) => ((i.x = max(-127, min(127, x))), (i.z = max(-127, min(127, z)))),
      slowly = (t) => (this.held ||= min(1, max(1, t) / 60 / (this.miss ? Q.again : this.done ? Q.alone : Q.slow))),
      loose = (r) => !r.thrown && !r.stun && r.ground,
      free = loose(o) && loose(a),
      lead = (r, vx, vz) => {
        if (!loose(r) || r.dashW || r.dashT) return;
        r.vx += max(-0.3, min(0.3, vx - r.vx));
        r.vz += max(-0.3, min(0.3, vz - r.vz));
      },
      to = (r, p) => {
        const vx = (p.x - r.x) * 5,
          vz = (p.z - r.z) * 5,
          l = max(1, hypot(vx, vz) / Q.back);
        lead(r, vx / l, vz / l);
      },
      hold = () => (to(a, this.marks[0]), to(o, this.marks[1])),
      there = (r, p) => hypot(r.x - p.x, r.z - p.z) < 0.08 && hypot(r.vx, r.vz) < 0.3;
    // ---- what comes next
    if (!this.step || this.launch) {
      if (a.flown && o.flown && g.fightT > (this.step === 'rip' ? Q.grade : this.launch ? 80 : 40)) this.next(b);
    } else if (this.beat !== 'do' && --this.t <= 0) {
      if (this.beat === 'look') (this.beat = 'do'), (this.wait = Q.ready);
      else if (this.beat === 'good' && this.done < this.need) (this.beat = 'do'), (this.wait = this.step === 'steer' ? 0 : Q.rest);
      else if (this.beat === 'good') (this.beat = 'rest'), (this.t = Q.breath);
      else if (this.beat === 'rest') this.next(b);
      else this.finish(b);
      if (!this.live) return theirs;
    }
    // What the last step cost comes back, unless the round counts already
    if (this.beat === 'rest' && this.r === 0 && this.n < this.steps.length - 1)
      for (const r of b.rippers) (r.whole = min(1, r.whole + 0.012)), (r.spin = min(1, r.spin + 0.008));
    // ---- both to their places. From one mark to the other one just goes on steering
    if (this.staging) {
      if (!a.flown || !o.flown) return i;
      if (this.see > 0) return this.see--, i;
      if (!this.marks) {
        if (!free && ++this.took < 90) return i;
        this.took = 0;
        this.angle = null;
        this.marks = [];
        if (this.step === 'steer' || this.step === 'sparks') {
          // a mark or two to go to, and a floor to scrape on: the other one waits out of the way, at the back of the picture
          const u = this.right ? this.right.z : o.x < a.x ? -1 : 1,
            v = this.right ? -this.right.x : 0;
          this.marks = [{ x: -0.15 * u, z: -0.15 * v }, { x: 0.86 * u, z: 0.86 * v }]; // prettier-ignore
        } else {
          // each on the side it is on already, so they never get into each other's way
          this.angle = Math.atan2(z, x);
        }
      }
      let turned = true;
      if (this.angle !== null) {
        // .. and round to where they are side by side in the picture, or one hides the other
        if (this.right) {
          const { x: u, z: v } = this.right,
            s = Math.cos(this.angle) * u + Math.sin(this.angle) * v < 0 ? -1 : 1,
            by = Math.atan2(v * s, u * s) - this.angle,
            off = Math.atan2(Math.sin(by), Math.cos(by));
          this.angle += max(-0.04, min(0.04, off));
          turned = Math.abs(off) < 0.05;
        }
        const f = (FAR[this.step] || 0.45) * this.reach,
          u = Math.cos(this.angle) * f,
          v = Math.sin(this.angle) * f;
        this.marks = [{ x: u, z: v }, { x: -u, z: -v }]; // prettier-ignore
      }
      hold();
      if (this.beat !== 'do' || !this.step || this.launch) return i;
      if (this.wait > 0) this.wait--;
      // some ground is hard to stand still on
      const ok = ++this.took > 150 || (turned && there(a, this.marks[0]) && there(o, this.marks[1]));
      if (this.wait || !ok || (!free && this.took < 200)) return i;
      this.staging = false;
    }
    const [mine, its] = this.marks,
      steers = hypot(a.stickX, a.stickZ) > 0.3;
    if (this.beat !== 'do') return to(o, its), i;
    switch (this.step) {
      case 'steer': {
        // two marks, left and right in the picture, the further one first
        this.stick = true;
        this.spot ||= { x: 0, z: a.z > 0 ? -0.5 : 0.5 };
        const p = (this.goal ||= { x: 0, z: this.spot.z * (this.done ? -1 : 1) });
        to(o, its);
        // whoever finds it hard gets a larger one. But somebody has to steer
        if (steers) this.used++;
        if (steers && hypot(a.x - p.x, a.z - p.z) < Q.near + this.used * 0.0009) {
          this.goal = null;
          this.praise(this.done ? 1 : 0.35);
          // from the first mark straight on to the second one
          if (this.done < this.need) (this.marks = [mine, its]), (this.staging = false), (this.stick = true);
        }
        return i;
      }
      case 'hit': {
        if (!this.come) (this.come = 200), (this.tell = Q.windup), (this.meet = true), this.tries++;
        if (this.tell) {
          // it draws back: here it comes
          this.tell--;
          to(a, mine);
          return lead(o, (-x / d) * 0.3, (-z / d) * 0.3), i;
        }
        // at an even pace, upright: its side is open
        const t = (gap / max(0.4, c)) * 60;
        lead(o, (x / d) * Q.run, (z / d) * Q.run);
        this.now = t < Q.push && c > 0.4 && this.leant > 0 && free;
        if (this.now) (this.rate = slowly(t)), (this.gave = this.stick = true);
        if (!this.gave) to(a, mine);
        if (--this.come === 0) this.stage(Q.rest);
        return i;
      }
      case 'spin': {
        // nothing to do: the other one's spin runs out in front of you. It reels as it does in any round, and gets it back before it goes over
        hold();
        this.had ||= o.spin;
        o.spin = max(0.03, this.had * (1 - ++this.used / Q.empty));
        this.low = o.spin < 0.2;
        if (this.used > Q.empty + Q.reel) this.praise(1.6);
        return i;
      }
      case 'sparks':
        this.stick = true;
        to(o, its);
        // the sparks can flicker on a slope: once it says let go, it says so until the stick is let go
        if (steers && a.scrape > Q.hot) this.hot = true;
        this.now = this.hot && steers;
        if (this.hot && !steers) this.praise();
        else if (this.hot && ++this.used > 300) (this.passed = true), this.praise(); // nobody has to for ever
        else if (steers) this.rate = this.hot ? 0.45 : 0.8;
        return i;
      case 'block':
        this.can = BTN.GUARD;
        to(a, mine);
        if (o.dashW || o.dashT) {
          this.theirs = this.meet = true;
          const t = (gap / max(T.ripVerb.dash * 0.9, c)) * 60;
          stick((127 * x) / d, (127 * z) / d);
          // over a hump too: here a dash always arrives
          if (o.dashT) (o.vx = (x / d) * T.ripVerb.dash * 0.9), (o.vz = (z / d) * T.ripVerb.dash * 0.9);
          if (t < Q.soon && c > 0) {
            this.now = !a.guardT && !a.guardCd;
            // what is left of the way takes as long as somebody needs who does it for the first time
            if (this.now) this.rate = slowly(t);
          }
          return i;
        }
        this.held = 0;
        if (this.theirs) return (this.reach = max(0.5, this.reach * 0.85)), this.stage(Q.rest), i;
        to(o, its);
        if (this.tell) {
          // it leans at you first: you see it coming. Not all the way: scraping would cut its dash short
          stick((85 * x) / d, (85 * z) / d);
          if (--this.tell === 0) (i.b = BTN.DASH), this.tries++;
        } else if (free && !o.dashCd && !a.guardCd && !a.guardT && !a.open) this.tell = 32;
        return i;
      case 'dash': {
        const goes = this.dashed < 45;
        this.can = !this.done || o.guardT || o.open || goes ? BTN.DASH : 0; // the second time it is about their shield, and there is none yet
        this.meet = goes;
        if (this.dashed === 45) return (this.reach = max(0.5, this.reach * 0.85)), this.stage(Q.rest), i;
        if (goes && !this.done) lead(o, (x / d) * 1.1, (z / d) * 1.1); // it comes to meet you
        else to(o, its);
        if (!goes) to(a, mine);
        if (!this.done) return (this.now = !goes && !a.dashCd), i;
        // the second time it blocks, too early, and is left open: that is when a dash is worth most
        if (o.guardT) this.rate = 0.35;
        else if (o.open > 6) (this.now = !goes), (this.rate = 0.3);
        else if (!goes && free && !a.dashCd && !o.guardCd && ++this.used > 24) (i.b = BTN.GUARD), (this.used = -90), this.tries++;
        return i;
      }
      case 'lock':
        g.locks = 0;
        this.can = BTN.DASH;
        if (this.answer) {
          // it dashes back at you. Both have to come with the edge: a tap without a direction leans in too
          this.meet = true;
          stick((127 * x) / d, (127 * z) / d);
          i.b = o.dashCd ? 0 : BTN.DASH;
          for (const [r, s] of [[a, -1], [o, 1]]) // prettier-ignore
            if ((r.leanX * x + r.leanZ * z) * s < 0.3 * d) (r.leanX = (0.3 * s * x) / d), (r.leanZ = (0.3 * s * z) / d);
          if (this.dashed > 40) (this.answer = false), this.tries++, this.stage(Q.rest);
          return i;
        }
        if (this.tries > 3) return this.praise(), i;
        hold();
        this.now = !a.dashCd && !o.dashCd;
        return i;
      case 'own':
        this.can = BTN.SHOUT;
        this.now = true;
        hold();
        // who does not want to keeps it for later
        if (++this.used > 900) this.finish(b);
        return i;
    }
    return i;
  }
  next(b) {
    this.launch = false;
    this.clear();
    this.step = this.steps[++this.n] || '';
    if (this.step === 'own') {
      this.free(b);
      if (b.rippers[this.me].shouted) return this.next(b);
    }
    if (!this.step) {
      // the first time it is said that it counts now. Later everybody knows
      if (this.r || !this.n) return this.finish(b);
      this.step = 'end';
      this.beat = 'end';
      this.t = T.ripLesson.end;
      return;
    }
    if (LOOK[this.step]) this.seen[this.step] = true;
    this.beat = LOOK[this.step] ? 'look' : 'do';
    this.t = T.ripLesson.look;
    this.wait = T.ripLesson.ready;
  }
  /** the hands go back to whose they are, and the round goes on: with all its clocks from the start, and you in one piece */
  finish(b) {
    const g = b.bag;
    this.live = this.now = b.apart = false;
    this.goal = null;
    this.rate = 1;
    if (this.r >= this.plan.length - 1) this.free(b);
    if (b.phase !== PHASE.FIGHT) return;
    g.allT = g.late = g.locks = 0;
    g.fightT = 220; // the first seconds after a rip have rules of their own
    for (const r of b.rippers) (r.life = 0), (r.spin = max(r.spin, 0.92));
    b.rippers[this.me].whole = max(b.rippers[this.me].whole, this.r ? 0.9 : 1);
  }
  skip(b) {
    this.plan = this.plan.slice(0, this.r + 1);
    this.keep(b);
    this.finish(b);
  }
  praise(k = 1) {
    this.now = this.hot = this.answer = false;
    this.miss = '';
    this.held = 0;
    this.rate = 1;
    this.stage(0, this.meet ? T.ripLesson.see : 0);
    this.done++;
    this.beat = 'good';
    this.t = max(1, Math.round(T.ripLesson.nice * k));
  }
  /** they tried often enough: what it is about is said once more, and on it goes */
  missed(why, wait = T.ripLesson.rest) {
    this.miss = why;
    if (this.tries < T.ripLesson.most) return this.stage(wait, T.ripLesson.see);
    this.praise();
    this.done = this.need;
    this.passed = true;
  }
  on(e) {
    const { me, step } = this;
    if (e.type === 'round') return this.begin(e.n);
    if (!this.live) return;
    // whatever happened, it has an end now
    if (e.type === 'finish') return void (this.live = this.now = false);
    if (e.type === 'rip' && e.seat === me) this.grade = e.grade;
    if (e.type === 'dash' && e.seat === me) {
      this.dashed = 0;
      this.good = this.open || !this.done;
      if (step === 'lock' && this.beat === 'do' && this.now) this.answer = true;
    }
    // whoever is hit before it is explained sees at once what it cost
    if (e.type === 'hit') this.seen.hit = true;
    if (this.beat !== 'do' || !step || this.launch) return;
    const met = e.type === 'hit' || e.type === 'lock';
    if (met) (this.held = 0), (this.now = false), (this.rate = 1);
    switch (step) {
      case 'hit':
        if (!met) return;
        // too late does not count, then they come again. But nobody has to do it for ever
        this.clean = (e.to === me ? e.edge : e.edgeBy) > T.ripHit.isEdge;
        if (this.leant < 20 && (this.clean || this.tries > 3)) this.praise();
        else this.missed('side');
        return;
      case 'block':
        if (e.type === 'guard' && e.seat === me) this.praise();
        else if (e.type === 'whiff' && e.seat === me) this.miss = 'early';
        else if (met && this.theirs) this.missed(this.miss === 'early' ? 'early' : 'late');
        return;
      case 'dash':
        // the next try begins clean
        if (e.type === 'raise' && e.seat !== me) this.miss = '';
        else if (e.type === 'guard' && e.seat !== me) this.missed('shield', T.ripLesson.rest * 1.5);
        else if (!met || this.miss === 'shield' || this.dashed >= 45) return; // a bump is no dash
        else if (this.dashed < 45 && (this.good || this.tries > 3)) this.praise(this.done ? 1.2 : 1);
        else this.missed(this.done ? 'open' : '');
        return;
      case 'lock':
        if (e.type === 'hit') {
          // they met, but not head on
          if (!this.answer) return;
          this.answer = false;
          this.miss = '';
          this.tries++;
          this.stage(T.ripLesson.rest, T.ripLesson.see);
        } else if (e.type === 'lock') (this.locked = true), (this.answer = this.flash = false), (this.pressed = null);
        else if (e.type === 'push' && e.seat === me) this.pressed = e.off;
        else if (e.type === 'unlock') {
          this.locked = false;
          this.stage(T.ripLesson.rest * 2.2, T.ripLesson.see); // what went wrong is there to be read
          this.tries++;
          this.won = e.seat === me && this.pressed !== null;
          if (this.won || this.tries > 2) this.praise(1.8);
          else this.miss = this.pressed === null ? 'none' : this.pressed < 0 ? 'early' : 'late';
        }
        return;
      case 'own':
        if (e.type === 'shout' && e.seat === me) this.used = 1e9; // the round goes on with it
        return;
    }
  }
}
