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
//   l.skip(battle)    no more of it: the round goes on from here
// The other one stands its ground: it has a place in the bowl and stays there, whoever comes at it. It never backs off, and every hit is a real
// one with its number, at any moment. Only who is new to it is spared: nobody loses a round while something is being taught.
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
  empty: [170, 60, 400, 'Spin: theirs runs out in', 'ticks'],
  reel: [170, 60, 400, 'And so long they reel, almost over', 'ticks'],
  slow: [2.6, 0, 6, 'The first time there is so long to do it', 's'],
  again: [2.2, 0, 6, 'After a miss', 's'],
  alone: [1.1, 0, 6, 'And the second time, with little help', 's'],
  soon: [8, 2, 20, 'Block: time slows down so long before they hit', 'ticks'],
  push: [13, 4, 50, 'Hit: so long before you meet', 'ticks'],
  run: [1.5, 0.5, 4, 'How fast they come for it', 'm/s'],
  most: [4, 2, 20, 'Nobody has to try more often than this'],
  near: [0.24, 0.1, 0.6, 'Steer: so near the mark is there', 'm'],
  post: [0.66, 0.3, 0.9, 'The other one stands so far from the middle', 'm'],
  meet: [0.9, 0, 3, 'So fast it comes to whoever goes for it', 'm/s'],
  back: [1.1, 0.3, 4, 'And walks back there after a hit, at most so fast', 'm/s'],
  hot: [0.25, 0.1, 1, 'Scrapes so much: now it says let go'],
  least: [0.55, 0.2, 1, 'Nobody has less health than this while they learn'],
  fit: [0.85, 0.2, 1, 'And before a block or a dash is tried'],
}); // prettier-ignore
/** what each round begins with. Three rounds are always played, so everybody gets to all of it */
export const PLAN = [['rip', 'steer', 'hit', 'spin', 'sparks', 'block', 'dash'], ['aim', 'lock'], ['own']];
const TIMES = { steer: 2, hit: 2, block: 2, dash: 2 },
  LOOK = { hit: 1, spin: 1, lock: 1 };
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
    this.done = this.t = this.wait = this.tell = this.come = this.tries = this.held = this.used = 0;
    this.now = this.hot = this.locked = this.answer = this.open = this.good = this.passed = this.low = false;
    this.miss = '';
    this.spot = this.goal = this.post = null;
    this.theirs = false; // block: it is their dash that is on its way, not yours
    this.reach = 0.85; // so near it comes for a dash. One that fell short brings the two closer together
    this.had = 0; // spin: what theirs was before it runs out
    this.rate = 1;
    this.long = 0; // and for how many you have been leaning at them without a break
    this.leant = this.dashed = 999; // ticks since you leaned at them, and since you dashed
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
    b.resting = this.live; // first how to play, then what the ground is up to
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
    const x = a.x - o.x,
      z = a.z - o.z,
      d = hypot(x, z) || 1,
      gap = d - RIPPER.r * (a.size + o.size),
      c = ((o.vx - a.vx) * x + (o.vz - a.vz) * z) / d; // how fast they meet
    this.leant = -(a.stickX * x + a.stickZ * z) / d > 0.35 ? 0 : this.leant + 1;
    this.long = this.leant ? 0 : this.long + 1;
    this.dashed++;
    this.open = o.open > 0;
    // led by the hand, not by its stick: the bowl pulls it down all the time, and here it has to wait for its turn
    const stick = (x, z) => ((i.x = max(-127, min(127, x))), (i.z = max(-127, min(127, z)))),
      slowly = (t) =>
        (this.held ||= min(1, max(1, t) / 60 / (this.miss ? Q.again : this.done ? Q.alone : Q.slow))),
      // the right distance. Whoever does not give it that gets it a little nearer or further off after a while
      room = (from, till) => (this.wait ? 0 : ++this.used) && d > from - this.used / 300 && d < till + this.used / 300,
      free = !o.stun && !o.thrown && !a.thrown && !a.stun && o.ground && a.ground,
      lead = (vx, vz) => {
        if (o.thrown || o.stun || !o.ground) return;
        o.vx += max(-0.3, min(0.3, vx - o.vx));
        o.vz += max(-0.3, min(0.3, vz - o.vz));
      },
      to = (px, pz) => {
        const vx = (px - o.x) * 5,
          vz = (pz - o.z) * 5,
          l = max(1, hypot(vx, vz) / Q.back);
        lead(vx / l, vz / l);
      },
      // where it stands: on its own side, wherever you are. It holds that place and lets you come. Whoever goes for it is met: leaning uphill all
      // the time one scrapes and gets stuck just short of it, and that looks as if it kept away
      stand = (meets = true) => {
        if (!this.post) {
          const l = hypot(o.x, o.z);
          this.post = l > 0.2 ? { x: (o.x / l) * Q.post, z: (o.z / l) * Q.post } : { x: (-x / d) * Q.post, z: (-z / d) * Q.post };
        }
        if (meets && this.long > 12 && free) lead((x / d) * Q.meet, (z / d) * Q.meet);
        else to(this.post.x, this.post.z);
      },
      // what it is about to do has to reach you: from too far off it comes nearer, but it never goes further away
      near = () => {
        if (d > this.reach * 1.12) {
          const px = a.x - (x / d) * this.reach,
            pz = a.z - (z / d) * this.reach,
            l = max(1, hypot(px, pz) / 0.9);
          this.post = { x: px / l, z: pz / l };
        }
        stand(false); // it is about to show something: that needs a run-up
      };
    // ---- what comes next
    if (!this.step || this.launch) {
      if (a.flown && o.flown && g.fightT > (this.step === 'rip' ? Q.grade : this.launch ? 80 : 40)) this.next(b);
    } else if (this.beat !== 'do' && --this.t <= 0) {
      if (this.beat === 'look') (this.beat = 'do'), (this.wait = Q.ready);
      else if (this.beat === 'good' && this.done < this.need) (this.beat = 'do'), (this.wait = Q.rest);
      else if (this.beat === 'good') (this.beat = 'rest'), (this.t = Q.breath);
      else if (this.beat === 'rest') this.next(b);
      else this.finish(b);
      if (!this.live) return theirs;
    }
    if (!this.step || this.launch || this.beat !== 'do') {
      // room to breathe: it does not come. But who wants to hit it can. What the last step cost comes back, unless the round counts already
      if (this.beat === 'rest' && this.r === 0 && this.n < this.steps.length - 1)
        for (const r of b.rippers) (r.whole = min(1, r.whole + 0.012)), (r.spin = min(1, r.spin + 0.008));
      stand();
      return i;
    }
    if (this.wait > 0) this.wait--;
    const steers = hypot(a.stickX, a.stickZ) > 0.3;
    switch (this.step) {
      case 'steer': {
        // two marks, left and right in the picture, the further one first. The other one waits at the back, out of the way
        this.spot ||= { x: 0, z: a.z > 0 ? -0.5 : 0.5 };
        const p = (this.goal ||= { x: 0, z: this.spot.z * (this.done ? -1 : 1) });
        to(this.me ? -0.88 : 0.88, 0);
        // whoever finds it hard gets a larger one. But somebody has to steer
        if (steers) this.used++;
        if (steers && hypot(a.x - p.x, a.z - p.z) < Q.near + this.used * 0.0009) (this.goal = null), (this.used = 0), this.praise(this.done ? 1 : 0.35);
        return i;
      }
      case 'hit': {
        if (!this.come) {
          // it waits where it is. Whoever goes and hits it has done what this is about (see on)
          this.held = 0;
          stand();
          if (!this.wait) this.used++;
          if (!this.wait && free && (d > 0.6 || this.used > 60)) (this.come = 200), (this.used = 0), this.tries++;
          return i;
        }
        this.come--;
        // it cannot catch who goes round and round and never steers: after so many tries it goes on
        if (!this.come && this.tries >= Q.most) return this.missed(this.miss), i;
        // at an even pace, upright: its side is open
        const t = (gap / max(0.4, c)) * 60;
        lead((x / d) * Q.run, (z / d) * Q.run);
        this.now = t < Q.push && c > 0.4 && this.leant > 0 && free;
        if (this.now) this.rate = slowly(t);
        return i;
      }
      case 'spin': {
        // nothing to do: the other one's spin runs out in front of you. It reels as it does in any round, and gets it back before it goes over
        stand();
        if (this.wait) return i;
        this.had ||= o.spin;
        o.spin = max(0.03, this.had * (1 - ++this.used / Q.empty));
        this.low = o.spin < 0.2;
        if (this.used > Q.empty + Q.reel) this.praise(1.6);
        return i;
      }
      case 'sparks':
        // the sparks can flicker on a slope: once it says let go, it says so until the stick is let go
        if (steers && !this.wait && a.scrape > Q.hot) this.hot = true;
        this.now = this.hot && steers;
        if (this.hot && !steers) this.praise();
        else if (steers) this.rate = this.hot ? 0.45 : 0.8;
        // it stays in one place: going round each other nobody ever leans long enough. And no hit in between, that would set yours upright again
        this.spot ||= { x: (-x / d) * 0.95, z: (-z / d) * 0.95 };
        g.clash = max(g.clash, 3);
        return to(this.spot.x, this.spot.z), i;
      case 'block':
        if (o.dashW || o.dashT) {
          this.theirs = true;
          const t = (gap / max(T.ripVerb.dash * 0.9, c)) * 60;
          stick((127 * x) / d, (127 * z) / d);
          // over a hump too: here a dash always arrives
          if (o.dashT) lead((x / d) * T.ripVerb.dash * 0.9, (z / d) * T.ripVerb.dash * 0.9);
          if (t < Q.soon && c > 0) {
            this.now = !a.guardT && !a.guardCd;
            // what is left of the way takes as long as somebody needs who does it for the first time
            if (this.now) this.rate = slowly(t);
          }
          return i;
        }
        // only their dash counts here: what you hit in between is a hit, and no answer
        this.held = 0;
        if (this.theirs) (this.theirs = false), (this.reach = max(0.3, this.reach * 0.8));
        if (this.tell) {
          // it leans at you first: you see it coming. Not all the way: scraping would cut its dash short
          stick((85 * x) / d, (85 * z) / d);
          if (--this.tell === 0) (i.b = BTN.DASH), this.tries++, (this.wait = Q.rest);
          else near();
          return i;
        }
        near();
        if (room(0.62, 1.05) && free && !o.dashCd && !a.guardCd && !a.guardT && !a.open) (this.tell = 32), (this.used = 0);
        return i;
      case 'dash':
        if (this.dashed === 45) this.reach = max(0.3, this.reach * 0.8);
        if (this.dashed >= 45) near();
        // a mouse that points at the other one also leans, and scraping cuts a dash short: it comes to meet you
        else if (a.dx * x + a.dz * z < -0.5 * d) lead((x / d) * 1.1, (z / d) * 1.1);
        else lead(0, 0);
        if (!this.done) return (this.now = !a.dashCd && !this.wait), i;
        // the second time it blocks, too early, and is left open: that is when a dash is worth most
        if (o.guardT) this.rate = 0.35;
        else if (o.open > 6) (this.now = this.dashed >= 45), (this.rate = 0.3);
        else if (room(0.6, 1.05) && this.dashed >= 45 && free && !a.dashCd && !o.guardCd && !a.open && !a.guardT) (i.b = BTN.GUARD), (this.wait = 130), (this.used = 0), this.tries++;
        return i;
      case 'lock':
        g.locks = 0;
        if (this.answer) {
          // it dashes back at you. Both have to come with the edge: a tap without a direction leans in too
          stick((127 * x) / d, (127 * z) / d);
          i.b = o.dashCd ? 0 : BTN.DASH;
          for (const [r, s] of [[a, -1], [o, 1]]) // prettier-ignore
            if ((r.leanX * x + r.leanZ * z) * s < 0.3 * d) (r.leanX = (0.3 * s * x) / d), (r.leanZ = (0.3 * s * z) / d);
          if (this.dashed > 40) (this.answer = false), (this.wait = Q.rest), this.tries++;
          return i;
        }
        if (this.tries > 3) return this.praise(), i;
        near();
        // whoever is at it all the time gets no run-up. After a second it is time all the same, and nobody has to try for ever
        if (!this.wait) this.used++;
        if (this.used > 1200 && this.long > 60) return (this.passed = true), this.praise(), i;
        this.now = !this.wait && !a.dashCd && !o.dashCd && ((free && d > 0.6) || this.used > 60);
        return i;
      case 'own':
        this.now = true;
        stand();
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
    this.live = this.now = false;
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
    this.held = this.come = 0;
    this.rate = 1;
    this.done++;
    this.beat = 'good';
    this.t = max(1, Math.round(T.ripLesson.nice * k));
  }
  /** they tried often enough: what it is about is said once more, and on it goes */
  missed(why) {
    this.miss = why;
    if (this.tries < T.ripLesson.most) return;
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
      case 'hit': {
        if (!met) return;
        const sharp = (e.to === me ? e.edge : e.edgeBy) > T.ripHit.isEdge;
        if (!this.come) {
          if (this.leant >= 20) return; // it only rolled into them
          this.tries++; // you went to them
        }
        this.come = 0;
        this.wait = T.ripLesson.rest;
        // scraping does not count, then they come again. But nobody has to do it for ever
        this.clean = sharp;
        if (this.leant < 20 && (sharp || this.tries > (this.long > 60 ? 1 : 3))) this.praise();
        else this.missed(this.long > 60 ? 'long' : 'side');
        return;
      }
      case 'block':
        if (e.type === 'guard' && e.seat === me) this.praise();
        else if (e.type === 'whiff' && e.seat === me) this.miss = 'early';
        else if (met && this.theirs) this.missed(this.miss === 'early' ? 'early' : 'late');
        return;
      case 'dash':
        // the next try begins clean
        if (e.type === 'raise' && e.seat !== me) this.miss = '';
        else if (e.type === 'guard' && e.seat !== me) (this.wait = T.ripLesson.rest * 1.5), this.missed('shield');
        else if (!met || this.miss === 'shield' || this.dashed >= 45) return; // a bump is no dash
        else if (this.dashed < 45 && (this.good || this.tries > 3)) this.praise(this.done ? 1.2 : 1);
        else (this.wait = T.ripLesson.rest), this.missed(this.done ? 'open' : '');
        return;
      case 'lock':
        if (e.type === 'hit') this.miss = '';
        else if (e.type === 'lock') (this.locked = true), (this.answer = this.flash = false), (this.pressed = null);
        else if (e.type === 'push' && e.seat === me) this.pressed = e.off;
        else if (e.type === 'unlock') {
          this.locked = false;
          this.wait = T.ripLesson.rest * 2.2; // what went wrong is there to be read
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
