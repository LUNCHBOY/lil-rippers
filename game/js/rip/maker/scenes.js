// What each special does, played out by two Lil Rippers: a few seconds of a real battle for the page where somebody new picks theirs
// (clip.js draws it). Only where the two begin and what their hands do is written here. Everything after that is the battle itself, so a
// special that is changed one day is shown the way it is then.
//
//   const s = new Scene('freeze', { mine, theirs })    two specs (parts/catalogue.js)
//   s.battle                                           to read, as everywhere
//   s.advance(dt, f)    f(event) for everything that happens      s.view(seat)      s.over      true: from the top
//
// The picture is taken from the side: z is to the right, x away from us. Yours comes from the left.
import { Battle, TICK } from '../sim/battle.js';
import { BTN, PHASE } from '../words.js';
import { PAST } from '../sim/state.js';
import { SHOUTS } from '../sim/rules.js';

const FULL = 127,
  HOLD = 9, // ticks everything stands still for a special. In a battle it is longer: there somebody's face is seen
  { hypot, sin, cos } = Math,
  NONE = { b: 0, x: 0, z: 0 },
  /** the stick, one way */
  way = (x, z, k = 1, b = 0) => {
    const l = hypot(x, z) || 1;
    return { b, x: (x / l) * FULL * k, z: (z / l) * FULL * k };
  },
  /** at the other one. from: closer than this it dashes */
  at = (q, k = 1, from = 0) => way(q.o.x - q.r.x, q.o.z - q.r.z, k, q.gap < from ? BTN.DASH : 0),
  /** to a place, and stay about there */
  to = (q, x, z, k = 1) => {
    const d = hypot(x - q.r.x, z - q.r.z);
    return d < 0.06 ? NONE : way(x - q.r.x, z - q.r.z, k * Math.min(1, d * 3));
  },
  /** round the bowl, so far from its middle. s: which way */
  round = (q, far, s = 1, k = 1) => {
    const a = Math.atan2(q.r.z, q.r.x) + s * 0.55;
    return way(cos(a) * far - q.r.x, sin(a) * far - q.r.z, k);
  };
/**
 * me, it: where the two begin, [x, z, vx, vz].   when: the tick the special is called.   secs: how long all of it is
 * hands, theirs: what the two do. q: { t, r, o, gap, since } t: ticks, r: whoever it is, o: the other one, since: ticks since it was called, or -1
 */
export const SCENES = {
  // far apart, each on its own side for a moment, so that it can be seen who was where. Then the other way round, and across to it
  swap: {
    me: [0, -0.8, 0, -0.4], it: [0, 0.8, 0, 0.9], when: 28, secs: 2.2,
    hands: (q) => (q.since < 0 ? way(0, -1) : q.since < 26 ? way(0, 1) : at(q, 1, 1)),
    theirs: (q) => way(0, q.since < 0 ? 1 : -1),
  },
  freeze: {
    me: [-0.05, -0.8, 0, 0], it: [-0.55, 0.5, 1.6, 0], when: 16, secs: 2,
    hands: (q) => (q.since < 20 ? to(q, -0.05, -0.8, 0.6) : at(q, 1, 1)),
    theirs: (q) => (q.since < 0 ? way(1, 0) : NONE),
  },
  // round it in a bow, and into its back
  steer: {
    me: [0, -0.8, 1.4, 0.6], it: [0, 0.15, 0, 0], when: 12, secs: 2.7,
    hands: (q) => (q.since < 0 ? way(1, 0.4) : q.since < 34 ? round(q, 0.72, 1) : at(q, 1, 0.75)),
    theirs: (q) => to(q, 0, 0.1, 0.3),
  },
  giant: {
    me: [0, -0.65, 0, 0], it: [0.15, 0.4, 0, 0], when: 10, secs: 2.7,
    hands: (q) => (q.since < 14 ? to(q, 0, -0.65, 0.6) : at(q, 1, 0.8)),
    theirs: (q) => to(q, 0.15, 0.6, 0.6),
  },
  // hit hard, and then it never happened
  rewind: {
    me: [0, -0.3, 0, 0], it: [0, 0.6, 0, -1.4], when: 50, secs: 2.4,
    hands: (q) => (q.since < 0 ? NONE : to(q, 0, -0.3, 0.5)),
    theirs: (q) => (q.t < 16 ? at(q, 1, 0.8) : to(q, -0.1, 0.6, 0.8)),
  },
  volley: {
    me: [0, -0.75, 0, 0], it: [0, 0.55, 0, 0], when: 12, secs: 1.8,
    hands: (q) => to(q, 0, -0.75),
    theirs: (q) => (q.since < 0 ? way(1, 0.3, 0.3) : NONE),
  },
  // through it, and through it again
  ghost: {
    me: [0, -0.8, 0, 0.8], it: [0, 0.25, 0, 0], when: 12, secs: 2.9,
    hands: (q) => (q.since < 0 ? at(q, 0.3) : way(0, Math.floor(q.since / 46) % 2 ? -1 : 1)),
    theirs: (q) => to(q, 0, 0.1, 0.4),
  },
  // round and round along the wall, and down on it
  roller: {
    me: [0.75, -0.55, 0.6, 1.8], it: [0, 0, 0, 0], when: 8, secs: 2.7,
    hands: (q) => (q.since < 80 ? round(q, 1) : at(q, 1, 0.7)),
    theirs: (q) => to(q, 0, 0, 0.5),
  },
  pinball: {
    me: [-0.55, -0.55, 0, 0], it: [0.2, 0.35, 0, 0], when: 8, secs: 2.5,
    hands: (q) => to(q, -0.55, -0.55, 0.6),
    theirs: (q) => (q.since < 0 ? NONE : way(cos(5.4 + q.t * 0.1), sin(5.4 + q.t * 0.1))),
  },
  zip: {
    me: [0.3, -0.85, 0, 0], it: [-0.25, 0.6, 0.3, 0], when: 18, secs: 1.8,
    hands: () => NONE,
    theirs: (q) => (q.since < 0 ? way(1, 0, 0.3) : NONE),
  },
  // it takes all of it
  bubble: {
    me: [0, -0.45, 0, 0], it: [0.1, 0.8, 0, -0.5], when: 12, secs: 2.6,
    hands: (q) => to(q, 0, -0.45, 0.5),
    theirs: (q) => (q.since < 16 ? to(q, 0.1, 0.8, 0.5) : at(q, 1, 0.95)),
  },
  wall: {
    me: [0, -0.6, 0, 0], it: [0, 0.8, 0, -0.8], when: 14, secs: 2,
    hands: (q) => to(q, 0, -0.6, 0.5),
    theirs: (q) => (q.since < 0 ? at(q, 0.4) : q.since < 60 ? at(q, 1, 0.95) : NONE),
  },
  portal: {
    me: [0, -0.95, 0, 0], it: [0.05, 0.05, 0, 0], when: 12, secs: 1.9,
    hands: (q) => (q.since < 0 ? way(0, 1, 0.1) : q.r.z < 0.2 && q.since < 60 ? way(0, 1) : at(q, 1, 0.8)),
    theirs: (q) => to(q, 0.05, 0.05, 0.4),
  },
  anchor: {
    me: [0.1, -0.75, 0, 0.3], it: [0, 0.2, 0.2, 0.6], when: 14, secs: 1.8,
    hands: (q) => (q.since < 0 ? at(q, 0.2) : q.since < 50 ? at(q, 0.15) : at(q, 1, 0.8)),
    theirs: (q) => (q.since < 60 ? way(0.3, 1) : NONE),
  },
  corner: {
    me: [0.1, -0.75, 0, 0], it: [0, 0.4, 0, 0], when: 18, secs: 1.9,
    hands: () => way(1, 0),
    theirs: (q) => (q.since < 0 ? at(q, 0.3) : NONE),
  },
  echo: {
    me: [0.1, -0.8, 0, 0], it: [0, 0.45, 0, 0], when: 18, secs: 2.1,
    hands: () => NONE,
    theirs: (q) => (q.since < 0 ? to(q, 0, 0.45) : way(-0.4, 0.2, 0.4)),
  },
}; // prettier-ignore

export class Scene {
  constructor(sig, { mine, theirs, seed = 7 }) {
    this.sig = sig;
    this.s = SCENES[sig];
    const b = (this.battle = new Battle({ seed, specs: [{ ...mine, shout: SHOUTS.indexOf(sig) }, theirs] }));
    // in the middle of a fight already: both down in the bowl, spinning
    b.go(PHASE.FIGHT);
    b.rippers.forEach((r, i) => {
      const [x, z, vx, vz] = i ? this.s.it : this.s.me;
      Object.assign(r, { x, z, y: b.land.y(x, z), vx, vz, vy: 0, spin: 1, ripped: 1, flown: 1, ground: 1, power: 1, pull: 1 });
      for (let n = 0; n < PAST; n++) Object.assign(r, { ['qx' + n]: x, ['qz' + n]: z, ['qs' + n]: 1, ['qw' + n]: 1 });
    });
    b.keepOld();
    this.t = this.acc = 0;
    this.called = -1;
    this.speed = 1;
    this.hands = [0, 1].map((i) => ({ r: b.rippers[i], o: b.rippers[1 - i], t: 0, gap: 9, since: -1 }));
  }
  get over() {
    return this.t >= this.s.secs * 60;
  }
  step(f) {
    const b = this.battle,
      { s } = this;
    // no longer than this may count, or sudden death would come
    b.bag.allT = 0;
    const [a, c] = b.rippers,
      gap = hypot(a.x - c.x, a.z - c.z),
      since = this.called < 0 ? -1 : b.bag.fightT - this.called,
      [mine, theirs] = this.hands.map((q, i) => (Object.assign(q, { t: b.bag.fightT, gap, since }), { ...(i ? s.theirs : s.hands)(q) }));
    // a button counts when it goes down
    if (this.t % 2) mine.b = theirs.b = 0;
    if (b.bag.fightT >= s.when && this.called < 0 && !a.tell) mine.b |= BTN.SHOUT;
    b.step([mine, theirs]);
    this.t++;
    for (const e of b.events) {
      if (e.type === 'shout') (this.called = b.bag.fightT), (b.bag.freeze = HOLD);
      f?.(e);
    }
  }
  advance(dt, f) {
    this.acc += Math.min(dt, 0.1);
    while (this.acc >= TICK) (this.acc -= TICK), this.step(f);
  }
  view(seat) {
    return this.battle.views(this.acc / TICK)[seat];
  }
}
