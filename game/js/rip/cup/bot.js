// The computer player. It has the same buttons as a person, and a person's limits: it sees the other one a little late, guesses where it is
// by now, lets go of the cord early or late, aims a few degrees off, falls for a bait, and now and then thinks of something else.
//
//   const bot = new Bot({ seat, seed, skill, style, gentle, dozy })      skill 0..1: how soon it sees, how exact its hands are, how well it judges.
//                                                               It never gets a better Lil Ripper, more spin or a look at your buttons
//                                                               gentle 0..1: plays like a child who has fun: holds the stick too long, blocks too early, runs
//                                                               past you, does not see that you are helpless, and attacks all the same
//                                                               dozy 0..1: so many of its seconds it only watches, hands off
// The fight is a guess for every approach (docs/BATTLE.md 00), so that is how it plays: when they fly apart it makes ONE plan for the next clash,
// HOLD LATE BLOCK DASH ROUND or BAIT, by its style and skill. What it sees on the way, a moment late, may change its mind.
//
//   bot.think(battle) -> { b, x, z }       once for every tick, in order. The same object every time
//   style: rusher waiter dancer gambler mirror, for the heroes circler leaper wall charger, for the Riplords the core of their Lil Ripper: what it wants to do. rip/cup/rivals.js says who plays how
//
// The same battle and the same seed give the same buttons, on every computer. What it remembers is kept by tick for the last KEEP ticks. So
// when an online session goes back and plays some ticks again, asking again from there gives the right answers, and nothing has to be saved.
import { define, T } from '../../tuning.js';
import { hash, sqrt, sin, cos, min, max, abs, clamp, lerp } from '../../sim/dmath.js';
import { BTN, BOWL, PHASE, RIPPER } from '../words.js';
import { lender } from '../sim/moves.js';
import { pops } from '../arena/clock.js';
define(
  'ripBot',
  'Computer player',
  {
    slow: [19, 5, 60, 'Sees it after: a beginner', 'ticks'],
    fast: [10, 5, 60, 'Sees it after: a master', 'ticks'],
    ripSlow: [48, 0, 60, 'Off the beat: a beginner', 'ticks'],
    ripFast: [5, 0, 60, 'Off the beat: a master', 'ticks'],
    handSlow: [13, 0, 30, 'Guard too early or late: a beginner', 'ticks'],
    handFast: [4, 0, 30, 'Guard too early or late: a master', 'ticks'],
    aimSlow: [0.9, 0, 2, 'Aims past it: a beginner', 'rad'],
    aimFast: [0.1, 0, 2, 'Aims past it: a master', 'rad'],
    lockSlow: [26, 0, 90, 'In a lock they press so long after the flash: a beginner', 'ticks'],
    lockFast: [16, 0, 90, 'In a lock they press so long after the flash: a master', 'ticks'],
    dream: [0.25, 0, 1, 'A beginner thinks of something else this often', '×'],
  },
  { sim: true },
);
// What it does with one approach, from the moment they have flown apart until they meet again. A guess, as everybody's
const HOLD = 1, // the stick in, all the way. Too long, and the crown scrapes
  LATE = 2, // lets it come, and leans in at the last moment
  BLOCK = 3,
  DASH = 4, // there before anybody expects it
  ROUND = 5, // round it, and in from the side
  BAIT = 6; // comes, and lets go: a block meets nothing
// weak: how often it does each when it is new to this: everybody has one habit, and that is what one learns to beat. good: the same for a master.
// block: a run it sees coming, it answers with a block. dare: sudden death, ticks until it goes. save: how often, a round, it saves its heat for the
// big move instead of spending it at half. ride: the ring it likes to run on in between, as a share of the bowl. run: how hard it leans into that
//          HOLD LATE BLOCK DASH ROUND BAIT
const STYLE = {
  // Lord Ripper opens with a guard, counters, then circles out to set up a dash.
  sovereign: { weak: [0, 36, 28, 22, 8, 6], good: [0, 36, 28, 22, 8, 6], turns: [BLOCK, LATE, ROUND, DASH], block: 0.84, dare: 16, save: 1, ride: 0.32 },
  pusher: { weak: [22, 38, 18, 22, 0, 0], good: [22, 38, 10, 30, 0, 0], block: 0.25, dare: 20, save: 0.2, ride: 0.3 },
  rusher: { weak: [15, 40, 20, 25, 0, 0], good: [12, 38, 6, 38, 6, 0], block: 0.25, dare: 4, save: 0, ride: 0.36 },
  waiter: { weak: [20, 45, 35, 0, 0, 0], good: [0, 42, 36, 6, 2, 14], block: 0.9, dare: 95, save: 1, ride: 0.1 },
  dancer: { weak: [5, 50, 20, 0, 25, 0], good: [0, 26, 10, 18, 40, 6], block: 0.45, dare: 28, save: 0.3, ride: 0.5 },
  gambler: { weak: [0, 45, 20, 35, 0, 0], good: [0, 34, 14, 34, 4, 14], block: 0.4, dare: 65, save: 0.85, ride: 0.52 },
  mirror: { weak: [15, 57, 28, 0, 0, 0], good: [0, 48, 24, 14, 8, 6], block: 0.75, dare: 48, save: 0.5, ride: 0.4 },
  // the heroes of the four cities: one habit each, at every skill, that can be seen after two rounds and answered
  circler: { weak: [0, 25, 5, 0, 70, 0], good: [0, 22, 6, 8, 60, 4], block: 0.2, dare: 28, save: 0.3, ride: 0.62, run: 0.95 },
  leaper: { weak: [0, 20, 5, 75, 0, 0], good: [0, 24, 6, 66, 4, 0], block: 0.15, dare: 10, save: 0.4, ride: 0.52 },
  wall: { weak: [0, 25, 75, 0, 0, 0], good: [0, 30, 62, 0, 0, 8], block: 0.95, dare: 95, save: 1, ride: 0.1 },
  charger: { weak: [60, 20, 0, 20, 0, 0], good: [50, 26, 4, 20, 0, 0], block: 0.1, dare: 4, save: 0, ride: 0.36 },
  // the Riplords. They are good, and each has one habit as well. turns: these plans, one after the other, every round from the first. calm: so many
  // ticks at the start of a round it only lets things come. back: after a hit straight at you again. near far: dashes at a distance under or over that
  // many metres, not at the last moment. on: how often it stays on the stick after its dash, right through. steps: false: it never dashes
  fox: { weak: [0, 30, 0, 0, 0, 70], good: [0, 20, 0, 6, 4, 70], block: 0.3, dare: 50, save: 0.4, ride: 0.45 },
  xolo: { weak: [0, 30, 0, 70, 0, 0], good: [0, 25, 0, 75, 0, 0], block: 0.3, dare: 12, save: 0.4, ride: 0.3, back: true },
  cougar: { weak: [70, 30, 0, 0, 0, 0], good: [55, 45, 0, 0, 0, 0], block: 0, dare: 60, save: 0.6, ride: 0.2, steps: false },
  garibaldi: { weak: [0, 25, 0, 75, 0, 0], good: [0, 30, 0, 70, 0, 0], block: 0.3, dare: 40, save: 0.5, ride: 0.02, near: 0.75 },
  kangal: { weak: [0, 100, 0, 0, 0, 0], good: [0, 94, 0, 0, 0, 6], block: 1, dare: 95, save: 0.7, ride: 0.25 },
  elk: { weak: [0, 25, 0, 75, 0, 0], good: [0, 32, 0, 68, 0, 0], block: 0.2, dare: 16, save: 0.4, ride: 0.66, run: 0.9, far: 0.95 },
  pheasant: { weak: [0, 50, 0, 25, 25, 0], good: [0, 50, 0, 25, 25, 0], turns: [5, 4], block: 0.5, dare: 28, save: 0.3, ride: 0.6, far: 0.9, on: 0.35 },
  crocodile: { weak: [0, 20, 0, 80, 0, 0], good: [0, 24, 0, 70, 0, 6], calm: 300, block: 0.35, dare: 6, save: 0.8, ride: 0.05 },
  rascasse: { weak: [0, 50, 50, 0, 0, 0], good: [0, 50, 50, 0, 0, 0], turns: [2, 3], block: 0.4, dare: 80, save: 0.6, ride: 0.2 },
  heron: { weak: [20, 5, 75, 0, 0, 0], good: [20, 5, 75, 0, 0, 0], block: 0.9, dare: 90, save: 0.8, ride: 0.55 },
  tiger: { weak: [45, 5, 25, 25, 0, 0], good: [55, 5, 20, 20, 0, 0], turns: [0, 0, 3], block: 0.67, dare: 68, save: 0.6, ride: 0.45 },
  griffin: { weak: [20, 5, 50, 25, 0, 0], good: [20, 5, 50, 25, 0, 0], turns: [3, 3, 4], block: 0.9, dare: 60, save: 0.7, ride: 0.35 },
}; // prettier-ignore
/** the rip: how gladly it shoots straight at the other one, round the bowl, or short */
const AIM = {
  pusher: [6, 1, 2],
  rusher: [6, 2, 0],
  waiter: [0, 2, 6],
  dancer: [1, 7, 0],
  gambler: [4, 4, 1],
  mirror: [2, 3, 3],
  circler: [0, 1, 0],
  leaper: [4, 1, 0],
  wall: [0, 1, 6],
  charger: [1, 0, 0],
  fox: [2, 3, 1],
  xolo: [3, 1, 1],
  cougar: [1, 0, 0],
  garibaldi: [0, 0, 1],
  kangal: [1, 1, 4],
  elk: [0, 1, 0],
  pheasant: [0, 1, 0],
  crocodile: [0, 0, 1],
  rascasse: [1, 1, 3],
  heron: [0, 4, 1],
  tiger: [2, 1, 0],
  griffin: [1, 2, 3],
};
/** how close the other one should be for each special: [from, to], in metres of a bowl of 1.35 */
const REACH = { cat: [0.3, 1.1], crab: [0.3, 0.62], gull: [0.4, 2], puffer: [0.25, 0.5], bulldog: [0.4, 1.5], moth: [0.2, 0.7], chili: [0.3, 1], octopus: [0.3, 0.95],
  axolotl: [0, 1.2], colibri: [0.4, 1.2], bee: [0.2, 1.2], raptor: [0.3, 1.1], sealion: [0, 0.9], pelican: [0.25, 0.9], tortoise: [0, 0.8], horse: [0, 0.6],
  frog: [0.3, 1.1], hedgehog: [0.2, 1], snail: [0.3, 1.2], bat: [0.4, 1.8], goat: [0.4, 1.2], dumpling: [0.2, 0.7], dragon: [0.3, 0.75], marmot: [0.3, 2],
  macaque: [0.35, 1.1], panda: [0.3, 1.1], hippo: [0.3, 0.8], elephant: [0.3, 1], cicada: [0.2, 1], sardine: [0.5, 1.3], otter: [0.3, 1.1], orca: [0.3, 1.3],
  fox: [0.4, 1.4], xolo: [0.3, 0.9], cougar: [0.3, 1], garibaldi: [0.3, 0.8], kangal: [0.3, 0.9], elk: [0.35, 1.1], pheasant: [0.4, 1.1], crocodile: [0.3, 1],
  rascasse: [0.2, 0.8], heron: [0.3, 0.8], faience: [0.2, 0.7], unicorn: [0.4, 1.4], griffin: [0.3, 1.1], redpanda: [0.3,1.1], giraffe: [0.2,0.9], tiger: [0.4,1.4], schnauzer: [0.3, 1.1] }; // prettier-ignore
/** specials that help against somebody who is coming */
const SHELTER = ['moth', 'tortoise', 'hedgehog', 'marmot', 'rascasse', 'crocodile', 'dumpling', 'faience'];
export const KEEP = 128;
// distances: crown to crown, and shares of the bowl. The ground itself is battle.land, see rip/arena/shape.js
const R = BOWL.r,
  TOUCH = RIPPER.r * 2,
  PAST = 2.2; // a run that misses is aimed so far beside, for every metre between them: some 65 degrees
/** whose special takes hold of the other one */
const GRABS = ['crab', 'pelican', 'macaque', 'hippo'];
/** what one look at an arena tells: how far out its groove runs (share of R, 0: none), and whether the middle is a hill. Worked out once */
const known = new Map();
function ground(S) {
  let g = known.get(S);
  if (g) return g;
  g = { lane: 0, hill: S.lows.length > 2, dips: S.lows.length === 2 };
  // across the groove, a little beside the places where it is broken
  for (let i = 1, most = 0; S.boost && i < 100; i++) {
    const b = S.boost((R * i) / 100, 0);
    if (b > most) (most = b), (g.lane = i / 100);
  }
  known.set(S, g);
  return g;
}
/** how open the wall is where somebody at x z ends up when pushed along nx nz (one long) */
function wayOut(S, x, z, nx, nz) {
  const b = x * nx + z * nz,
    k = -b + sqrt(max(0, b * b - x * x - z * z + R * R));
  return { far: k, open: S.open(x + nx * k, z + nz * k) };
}
// one line of memory. First what could be seen in that tick, then what it is up to
const [TICK, OX, OZ, OVX, OVZ, RUN, GUARD, SOFT, WHOLE, ROUNDS, CLOCK, BEAT, PLAN, DASHAT, GUARDAT, CALM, SIDE, SIDEWAY, UP, ASK, HOT, PRESS, BLOCKS, SEEN, OFTEN, TURN, WIDE] = Array(27).keys(); // prettier-ignore
const POP = {},
  STEP = { x: 0, z: 0 };
/** what the ground asks of somebody who wants to go gx gz: out of a crater that is about to throw, round a post. In STEP; false: nothing */
function footing(S, t, me, gx, gz) {
  const d = sqrt(me.x * me.x + me.z * me.z) || 1e-6;
  if (S.pop && d < S.pop.r + 0.06 && pops(S, t, POP).soon > 0.3) {
    STEP.x = me.x / d;
    STEP.z = me.z / d;
    return true;
  }
  const g = sqrt(gx * gx + gz * gz);
  if (S.pins && g > 0.2)
    for (const p of S.pins.at) {
      const x = p.x - me.x,
        z = p.z - me.z,
        far = (x * gx + z * gz) / g,
        off = (z * gx - x * gz) / g; // on which side of the way it stands
      if (far < 0.05 || far > 0.4 || abs(off) > S.pins.r + RIPPER.r) continue;
      const k = off > 0 ? 1 : -1;
      STEP.x = gx + gz * k;
      STEP.z = gz - gx * k;
      return true;
    }
  return false;
}
export class Bot {
  constructor({ seat = 1, seed = 1, skill = 0.5, style = 'rusher', gentle = 0, dozy = 0 } = {}) {
    Object.assign(this, {
      seat,
      seed: seed | 0,
      skill: clamp(skill),
      style,
      gentle,
      dozy,
    });
    this.want = STYLE[style] || STYLE.rusher;
    this.rows = new Float64Array(KEEP * WIDE);
    for (let i = 0; i < KEEP; i++) this.rows[i * WIDE + TICK] = -1;
    this.out = { b: 0, x: 0, z: 0 };
  }
  /** a number 0..1 for this bot, this moment and this question */
  dice(a, b) {
    return hash(this.seed, a, b + this.seat * 97);
  }
  /** -1..1, mostly near 0 */
  slip(a, b) {
    return this.dice(a, b) + this.dice(a, b + 1000) - 1;
  }
  think(battle) {
    const o = this.out,
      { rows, skill } = this,
      B = T.ripBot,
      V = T.ripVerb,
      t = battle.tick,
      me = battle.rippers[this.seat],
      it = battle.rippers[1 - this.seat],
      at = (t % KEEP) * WIDE,
      was = ((t + KEEP - 1) % KEEP) * WIDE;
    o.b = o.x = o.z = 0;
    // memory: this tick's line starts as a copy of the last one
    if (rows[was] === t - 1 && rows[was + ROUNDS] === battle.round) rows.copyWithin(at, was, was + WIDE);
    else {
      // a new round. What it has learned about the other one's blocks stays
      const knows = rows[was] === t - 1 ? rows[was + BLOCKS] : 0,
        often = rows[was] === t - 1 ? rows[was + OFTEN] : 0;
      rows.fill(0, at, at + WIDE);
      rows[at + BLOCKS] = knows;
      rows[at + OFTEN] = often;
    }
    rows[at + TICK] = t;
    rows[at + ROUNDS] = battle.round;
    rows[at + OX] = it.x;
    rows[at + OZ] = it.z;
    rows[at + OVX] = it.vx;
    rows[at + OVZ] = it.vz;
    rows[at + RUN] = it.dashW || it.dashT || it.rush ? 1 : 0;
    rows[at + GUARD] = it.guardT ? 1 : 0;
    // nothing to hold on to: without hands, dragging on the floor or about to fall over. All of it can be seen on the toy
    rows[at + SOFT] = it.open > 4 || it.stun > 4 ? 1 : max(it.scrape, clamp(it.tilt * 2.5 - 0.4));
    // how much of the last seconds it has leant in: a push for every hit is about 0.1, a stick that is held in 0.5
    if (!battle.freeze && battle.phase === PHASE.FIGHT) {
      const x = me.x - it.x,
        z = me.z - it.z,
        lean = (it.leanX * x + it.leanZ * z) / (sqrt(x * x + z * z) || 1);
      rows[at + OFTEN] += ((lean > 0.3 ? 1 : 0) - rows[at + OFTEN]) / 240;
    }
    rows[at + WHOLE] = it.whole;
    if (battle.phase === PHASE.RIP) return this.rip(battle, o);
    if (battle.phase !== PHASE.FIGHT || !me.alive) return o;
    if (battle.bag.lock) return this.lock(battle, me, it, o);
    if (!battle.freeze) rows[at + CLOCK]++;
    if (this.dozy && this.dice(Math.floor(t / 60), 777) < this.dozy) return o;
    const clock = rows[at + CLOCK],
      // sudden death: ticks since they tore off again, or 0. In the breath before it everybody only holds on
      last = battle.bag.sudden ? battle.bag.sudden - T.ripSudden.breath || -1 : 0,
      W = this.want,
      S = battle.land,
      land = ground(S);
    if (last < 0) {
      // whatever it had in mind is over
      for (const k of [PLAN, DASHAT, GUARDAT, CALM, SIDE, UP, ASK]) rows[at + k] = 0;
      return o;
    }

    // ---- what it sees: the other one as it was a moment ago, and a guess where that has gone
    const late = Math.round(lerp(B.slow, B.fast, skill)),
      p = (((t - late) % KEEP) + KEEP) % KEEP,
      see = rows[p * WIDE] === t - late && rows[p * WIDE + ROUNDS] === battle.round ? p * WIDE : at,
      guess = (late / 60) * lerp(0.75, 0.95, skill),
      ox = rows[see + OX] + rows[see + OVX] * guess,
      oz = rows[see + OZ] + rows[see + OVZ] * guess,
      dx = ox - me.x,
      dz = oz - me.z,
      d = sqrt(dx * dx + dz * dz) || 1e-6,
      nx = dx / d,
      nz = dz / d,
      closing = (me.vx - rows[see + OVX]) * nx + (me.vz - rows[see + OVZ]) * nz,
      coming = -(rows[see + OVX] * nx + rows[see + OVZ] * nz),
      // seconds until they meet, if nobody does anything
      eta = max(0, d - TOUCH) / max(0.6, closing),
      mine = sqrt(me.x * me.x + me.z * me.z),
      its = sqrt(ox * ox + oz * oz),
      out = mine > 1e-6 ? (me.vx * me.x + me.vz * me.z) / mine : 0,
      soft = rows[see + SOFT],
      open = soft === 1,
      // it leans in all the time, so it scrapes more often than not. Whoever knows that stays upright, comes in early, and goes
      // for the place where they will touch. Those who are new to it notice in one approach of four
      leaner =
        rows[at + OFTEN] > 0.24 + 0.3 * skill &&
        this.dice(battle.round * 10000 + rows[at + BEAT], 50) < lerp(0.25, 1, clamp((skill - 0.04) * 9)),
      guards = rows[see + GUARD] > 0,
      run = rows[see + RUN] > 0,
      // from the inside out, at one who stands near the rim, or with a gap right behind it
      exit = wayOut(S, ox, oz, nx, nz),
      ledge = its > S.foot * 0.63 && mine < its - 0.1 && exit.open > 0.5 && (ox * nx + oz * nz) / its > 0.5,
      // thinking of something else for a second
      away = this.dice(Math.floor(clock / 60) + battle.round * 100, 1) < (1 - skill) * B.dream,
      behind = me.whole < rows[see + WHOLE] - 0.12,
      // nearly out, or the last spin is on and it is behind: now or never
      bold = !last && behind && (me.whole < 0.25 || battle.bag.late > 0),
      leans = sqrt(me.leanX * me.leanX + me.leanZ * me.leanZ);

    // a block that is up long before they meet: whoever does that does it again
    if (guards && !(rows[at + SEEN] > 0 && clock - rows[at + SEEN] < 60)) {
      rows[at + SEEN] = clock || 1;
      if (eta > 0.25) rows[at + BLOCKS]++;
    }
    // ---- one approach, one plan. It begins when they have flown apart, or when for two seconds nothing has come of the last one
    if (battle.bag.quiet < 2 || clock - rows[at + BEAT] > 120) {
      if (clock - rows[at + BEAT] > 3) rows[at + TURN]++;
      rows[at + BEAT] = clock;
      for (const k of [PLAN, DASHAT, GUARDAT, SIDE, UP]) rows[at + k] = 0;
    }
    const beat = battle.round * 10000 + rows[at + BEAT],
      G = (k) => this.dice(beat, k);
    if (!rows[at + PLAN]) {
      const can = (i) =>
          i === BLOCK
            ? me.guardCd < 50 && rows[at + BLOCKS] < 2 + 8 * skill
            : i === DASH
              ? me.dashCd < 45
              : i !== HOLD || !last,
        w = W.good.map((g, i) => (can(i + 1) ? lerp(W.weak[i], g, clamp(skill * 1.25)) : 0));
      if (bold) w[DASH - 1] *= 2;
      let q = G(21) * w.reduce((a, b) => a + b, 0),
        i = 0;
      while (i < 5 && (q -= w[i]) > 0) i++;
      rows[at + PLAN] = q > 0 ? LATE : i + 1;
      if (W.turns) rows[at + PLAN] = W.turns[rows[at + TURN] % W.turns.length];
      if (clock < W.calm && !bold) rows[at + PLAN] = LATE;
      // straight back, as soon as its feet are on the ground
      if (W.back && rows[at + PLAN] === DASH && battle.bag.quiet < 2 && battle.bag.fightT > 60)
        (rows[at + DASHAT] = clock + 26), (rows[at + UP] = 1);
      rows[at + SIDEWAY] = G(22) < 0.8 ? (me.x * me.vz - me.z * me.vx > 0 ? 1 : -1) : G(23) < 0.5 ? 1 : -1;
    }
    const since = clock - rows[at + SEEN],
      // against one who blocks all the time no run and no way round, only the moment after it
      plan =
        rows[at + BLOCKS] > 1 + 8 * skill && rows[at + PLAN] !== HOLD
          ? LATE
          : leaner && (rows[at + PLAN] === HOLD || rows[at + PLAN] === ROUND)
            ? LATE
            : rows[at + PLAN] || LATE,
      // it knows that one by now: keeps off until the block has come and gone, and then it is its turn
      wary = rows[at + BLOCKS] > 6 * skill && since > 90 && since < 124 && !last && G(47) < 0.8 + 2 * skill;

    // ---- the stick, and the moment for a button. x z: where to, much: how far over
    const m = mine || 1e-6,
      turn = rows[at + SIDEWAY] || 1;
    let x = 0,
      z = 0,
      much = 1;
    /** round the bowl on its ring, without leaning on the other one: that would only show it the wrong side */
    const roll = () => {
      const ring = land.lane && G(24) < 0.3 + 0.7 * skill ? land.lane : land.hill ? lerp(W.ride, 0.2, skill * 0.6) : W.ride, // prettier-ignore
        r = clamp((lerp(ring, 0.8, 0.4 * this.gentle) * R - mine) * 3, -1, 1);
      x = (-me.z / m) * turn + (me.x / m) * r;
      z = (me.x / m) * turn + (me.z / m) * r;
      const k = (x * nx + z * nz) * clamp((1.6 - d) * 3);
      x -= nx * k;
      z -= nz * k;
      much = W.run || 0.45;
    };
    const into = () => {
        x = nx;
        z = nz;
        if (leaner) {
          // towards where they will touch, not to where the other one is now
          const vx = rows[see + OVX] - me.vx,
            vz = rows[see + OVZ] - me.vz,
            v = vx * vx + vz * vz || 1e-6,
            b = -(dx * vx + dz * vz) / v,
            c = max(0, b - sqrt(max(0, b * b - (d * d - TOUCH * TOUCH) / v)));
          if (c < 0.6) {
            x = dx + vx * c;
            z = dz + vz * c;
            const l = sqrt(x * x + z * z) || 1;
            x /= l;
            z /= l;
          }
        }
        much = 1;
      },
      // a beginner leans in too early
      lead =
        (leaner ? 0.8 : lerp(0.24, 0.31, clamp(skill * 2 - 1))) +
        (0.05 + (leaner ? 0 : 0.5) * (1 - skill) * (1 - skill)) * G(31) +
        0.35 * this.gentle * (leaner ? 0 : 1);
    roll();
    // upright in between: a lean to the side would first have to come round
    if (leaner) much = mine > S.foot * 0.6 ? 0.3 : 0;
    if (plan === HOLD) into();
    else if (me.thrown > 6) (x = -me.x / m), (z = -me.z / m), (much = mine > S.foot * 0.6 ? 1 : 0);
    else if (plan === LATE) {
      if (d < 1.4 && (leaner || eta < lead)) into();
    } else if (plan === BLOCK) {
      // up just before they meet. A beginner is afraid and much too early
      const early = max((1 - skill) * (1 - skill), 0.8 * this.gentle) * (0.7 + 0.5 * G(32)),
        when = 0.12 + early + (this.slip(beat, 33) * lerp(B.handSlow, B.handFast, skill)) / 60;
      if (!me.guardCd && eta < when && !rows[at + UP]) (rows[at + GUARDAT] = clock), (rows[at + UP] = 1);
      else if (rows[at + UP] && !me.guardT && eta < lead) into();
    } else if (plan === DASH) {
      // a master goes when it is just too late for a block. A beginner as soon as it can
      const when = lerp(0.9, 0.26 + 0.24 * G(34), clamp(skill * 1.5));
      if (eta < when + lerp(1, 0.12, clamp(skill * 1.5)) || (rows[at + UP] && G(25) < W.on)) into();
      const now = W.near ? d < W.near : W.far ? d > W.far && its < S.foot * 0.8 : eta < when;
      if (!me.dashCd && !rows[at + UP] && now && d > 0.45) (rows[at + DASHAT] = clock), (rows[at + UP] = 1);
    } else if (plan === ROUND) {
      if (eta < lead) into();
      else if (d < 1.1) (x = -nz * turn), (z = nx * turn), (much = 0.8);
    } else {
      // it comes, and lets go. When nothing was blocked, in at the last moment after all
      if (eta > 0.35 && eta < 0.6) into();
      else if (eta < 0.18) into();
    }

    // ---- what it sees changes its mind
    const eye = (k, n = 20) => this.dice(Math.floor(clock / n) + battle.round * 1000, k);
    // it has nothing to hold on to: at once, before it is up again
    if (
      soft > 0.45 &&
      d < 1.5 &&
      !me.thrown &&
      G(41) < (open ? lerp(0.9, 1, skill) : lerp(0.2, 1, skill) * (1 - 0.6 * this.gentle))
    ) {
      if (eta < 0.35 || (d > 0.7 && !open)) into();
      if (
        !me.dashCd &&
        d > (open ? 0.4 : 0.5) &&
        !rows[at + DASHAT] &&
        eye(42, open ? 6 : 20) < (open ? lerp(0.85, 1, skill) : lerp(0.1, 0.9, skill))
      )
        rows[at + DASHAT] = clock + 1;
    } else if (guards && eta > 0.1 && eye(43) < 0.75 + 0.25 * skill) {
      // a block is up: let it run out
      x = -me.vx;
      z = -me.vz;
      much = 0.4;
      rows[at + DASHAT] = 0;
    }
    if (wary && !(soft > 0.45)) {
      x = -nz * turn - nx * 0.5;
      z = nx * turn - nz * 0.5;
      much = 1;
      rows[at + DASHAT] = 0;
    }
    // and as long as the next one is not ready, it goes
    if (
      rows[at + BLOCKS] > 0 &&
      rows[at + SEEN] > 0 &&
      since < 30 &&
      !guards &&
      !me.dashCd &&
      !me.thrown &&
      !rows[at + DASHAT] &&
      eta < 0.8 &&
      d > 0.45 &&
      eye(48) < lerp(0.6, 1, skill)
    )
      rows[at + DASHAT] = clock + 1;
    // a run can be seen, and answered: with a block, or out of the way
    const danger = (run || coming > 3) && coming > 1 && eta < 0.5;
    if (danger && clock >= rows[at + CALM] && !me.thrown) {
      rows[at + CALM] = clock + 40;
      const q = this.dice(t, 11) / (lerp(0.35, 1, skill) * (away ? 0.3 : 1));
      if (q < W.block * (run ? 1 : 0.35) && !me.guardCd) {
        rows[at + GUARDAT] = clock + max(0, Math.round(eta * 60 - 6 - 14 * this.gentle * this.dice(t, 13) + this.slip(t, 12) * lerp(B.handSlow, B.handFast, skill))); // prettier-ignore
        rows[at + DASHAT] = 0;
      } else if (q < W.block + 0.3 * skill) {
        rows[at + SIDE] = clock + 14;
        rows[at + SIDEWAY] = -nz * me.x + nx * me.z > 0 ? -1 : 1; // the side towards the middle
      }
    }
    if (clock < rows[at + SIDE]) (x = -nz * turn), (z = nx * turn), (much = 1);
    // sudden death: air between them, and only a run gets through it. Everybody dares after a time of their own
    if (
      last &&
      last < 150 &&
      !guards &&
      !me.dashCd &&
      !rows[at + DASHAT] &&
      last > W.dare * (0.6 + 0.8 * this.dice(battle.round, 3)) - 40 * (1 - skill) * this.dice(battle.round, 4)
    )
      if (eye(44, 12) < 0.35)
        // prettier-ignore
        rows[at + DASHAT] = clock + 3;
    // too far over: it feels the floor coming, and lets go for a moment. A beginner does not
    if (much > 0.7 && leans > 0.68 && eta > 0.1 && x * me.leanX + z * me.leanZ > 0 && eye(45, 24) < (plan === HOLD ? 0.7 : 1.3) * skill * skill * (1 - this.gentle)) much = 0; // prettier-ignore
    // the rim, where it is open: in again. The better it is, the sooner
    const soon = mine + max(0, out) * lerp(0.05, 0.26, skill),
      safe = lerp(R * 0.96, S.foot * lerp(1, 0.86, skill), soon > S.foot * 0.8 ? S.open(me.x + me.vx * 0.12, me.z + me.vz * 0.12) : 0); // prettier-ignore
    if (soon > safe && !rows[at + DASHAT]) (x = -me.x / m), (z = -me.z / m), (much = 1);
    // nor does it lean on somebody up there, from the inside out
    if (skill < 0.35 && !last && !open && !leaner && its > S.foot * 0.5 && mine < its && G(49) > skill * 6) much = 0;
    if (away && !open && !leaner && plan !== HOLD) much = min(much, 0.2);

    // what the ground is up to. A beginner notices it now and then, and nobody while somebody is right in front of them
    if (!last && !open && (eta > 0.25 || !leaner) && eye(51, 30) < 0.25 + 0.75 * skill && footing(S, battle.floorT, me, x, z)) (x = STEP.x), (z = STEP.z), (much = 1); // prettier-ignore

    if (W.steps === false || (clock < W.calm && !bold && !open)) rows[at + DASHAT] = 0;
    // ---- the buttons
    if (clock >= rows[at + ASK]) {
      rows[at + ASK] = clock + 6;
      if (!away && !me.tell && !me.mv && !last && clock > 300 * (1 - 2 * skill))
        this.moves(battle, me, { d, danger, open: soft > 0.7, ledge, bold, behind, health: rows[see + WHOLE], guards }, at, o); // prettier-ignore
    }
    // somebody new to it does not think of the edge: no run at one who stands high, that would only throw them out
    if (rows[at + DASHAT] && its > S.foot * 0.45 && !last && this.dice(beat, 46) > skill * 2) rows[at + DASHAT] = 0;
    // a block is no use against somebody who comes to take hold
    if (rows[at + GUARDAT] && battle.rippers[1 - this.seat].grab && this.dice(beat, 48) < skill) rows[at + GUARDAT] = 0;
    if (t - rows[at + PRESS] < 4);
    else if (rows[at + GUARDAT] && clock >= rows[at + GUARDAT]) {
      // a finger has to come up first
      rows[at + PRESS] = t;
      rows[at + GUARDAT] = 0;
      o.b |= BTN.GUARD;
    } else if (rows[at + DASHAT] && clock >= rows[at + DASHAT]) {
      rows[at + DASHAT] = 0;
      rows[at + PRESS] = t;
      if (!(guards && this.dice(t, 23) < skill)) {
        o.b |= BTN.DASH;
        // a gentle one runs past more often than not, a weak one now and then. Clearly past
        const past = max((last ? 0.35 : 0.6) * this.gentle, last ? 0 : 0.4 * (1 - skill) * (1 - skill)),
          by = this.dice(t, 28) < past ? (this.dice(t, 26) < 0.5 ? -PAST : PAST) : 0;
        // a dash goes where the stick points and nowhere else: whoever is good at it aims at where the other one will be
        const run = min(0.3, max(0, d - TOUCH) / T.ripVerb.dash + 0.06) * skill,
          ax = dx + rows[see + OVX] * run,
          az = dz + rows[see + OVZ] * run,
          al = sqrt(ax * ax + az * az) || 1;
        x = ax / al - nz * by;
        z = az / al + nx * by;
        much = 1;
      }
    }
    // a block covers only the side the stick points to: it has to look at who is coming
    if (o.b & BTN.GUARD || me.guardT) (x = nx), (z = nz), (much = 1);
    this.lean(x, z, t, much, o, open || leaner ? 0.2 : plan === HOLD ? 0.4 : 0.7);
    return o;
  }
  /** the stick towards x z. A hand is never quite straight, and drifts slowly */
  lean(x, z, t, much, o, loose = 1) {
    const B = T.ripBot,
      l = max(1, sqrt(x * x + z * z)),
      s = t / 24,
      i = Math.floor(s),
      wob = lerp(this.slip(i, 31), this.slip(i + 1, 31), s - i) * lerp(B.aimSlow, B.aimFast, this.skill) * loose,
      c = cos(wob),
      q = sin(wob);
    x /= l;
    z /= l;
    o.x = Math.round(clamp(x * c - z * q, -1, 1) * 127 * much) + 0;
    o.z = Math.round(clamp(x * q + z * c, -1, 1) * 127 * much) + 0;
  }
  /** crowns bitten together: lean in and press once, as soon after the flash as its hands can. A beginner sometimes only leans */
  lock(battle, me, it, o) {
    const B = T.ripBot,
      g = battle.bag,
      n = battle.round * 10 + g.locks,
      x = it.x - me.x,
      z = it.z - me.z,
      d = sqrt(x * x + z * z) || 1,
      late = lerp(B.lockSlow, B.lockFast, this.skill) + this.slip(n, 61) * lerp(10, 8, this.skill);
    this.lean(x / d, z / d, battle.tick, lerp(0.7, 1, this.skill), o);
    if (g.lock - g.lockAt === Math.round(late) && this.dice(n, 62) < lerp(0.6, 1, this.skill)) o.b = BTN.DASH;
    return o;
  }
  /** the big things: when they count, not the moment they are ready. But never kept until it is too late */
  moves(battle, me, see, at, o) {
    const { seat, skill, rows } = this,
      { d, danger, open, ledge, bold, behind, health, guards } = see,
      t = battle.tick,
      clock = rows[at + CLOCK],
      kit = battle.kits[seat],
      core = lender(kit.core, battle.kits[1 - seat].core), // the raccoon has the special of the other one
      [a, b] = REACH[core] || [0, 2],
      q = this.dice(t, 41),
      late = battle.bag.late > 0;
    if (battle.can(seat, 2) || battle.can(seat, 1)) {
      if (!rows[at + HOT]) rows[at + HOT] = clock || 1;
    } else rows[at + HOT] = 0;
    const held = rows[at + HOT] ? clock - rows[at + HOT] : 0,
      // a good moment: it hurts most now, or it is needed now
      good = open || ledge || bold || behind || late || held > 150,
      wasted = health < 0.12; // the next hit will do
    if (wasted && this.dice(battle.round, 44) < skill);
    else if (battle.can(seat, 2)) {
      if (d < R * 0.9 && good && q < lerp(0.2, 0.6, skill)) o.b |= BTN.SPECIAL;
    } else if (battle.can(seat, 1)) {
      // it saves up: only when it is nearly beaten and full is far off, the small one now is worth more than none
      const keeps =
        kit.bond >= 3 && this.dice(battle.round, 42) < this.want.save * lerp(0.6, 1, skill) && !(bold && me.heat < 0.8);
      const now = (d > a && d < (b * R) / 1.35) || (danger && SHELTER.includes(core));
      // it takes hold: best of one who blocks
      if (guards && GRABS.includes(core) && d < R * 0.9 && this.dice(t, 53) < skill * 0.5) o.b |= BTN.SPECIAL;
      else if (!keeps && now && good && q < lerp(0.2, 0.6, skill)) o.b |= BTN.SPECIAL;
      // a beginner sometimes just presses it
      else if (!keeps && this.dice(t, 45) < (1 - skill) * 0.012) o.b |= BTN.SPECIAL;
    }
    // once a match: when it is getting tight
    if (!o.b && !me.shouted) {
      const [mine, its] = [battle.points[seat], battle.points[1 - seat]],
        tight = its >= 2 || mine >= 2 || battle.round >= 2;
      if (this.dice(t, 43) < (tight && (behind || late) ? 0.12 : tight ? 0.03 : mine + its > 0 ? 0.01 : 0))
        o.b |= BTN.SHOUT;
    }
  }
  rip(battle, o) {
    const B = T.ripBot,
      k = battle.kits[this.seat].cord,
      t = battle.phaseT,
      n = battle.round,
      s = this.seat ? 1 : -1,
      // a gentle one looks at you instead of the ring, and lets go late
      off = this.slip(n, 51) * lerp(B.ripSlow, B.ripFast, this.skill) + this.gentle * (14 + 10 * this.dice(n, 56)),
      let_ = battle.beat + Math.round(off),
      from = battle.beat - 1 / k.rate - 14 - this.dice(n, 52) * 12;
    if (t >= from && t < let_) o.b = BTN.RIP;
    // where to: first by its style, then by the ground, and a beginner often just points anywhere
    const land = ground(battle.land),
      W = AIM[this.style] || AIM.rusher,
      wild = this.dice(n, 57) > 0.4 + 0.6 * this.skill,
      go = [0, 1, 2].map((i) => (wild ? 1 : W[i] * (land.lane ? [0.6, 2, 0.6] : land.hill ? [0.7, 1.4, 1] : land.dips ? [1.2, 0.8, 1.2] : [1, 1, 1])[i])), // prettier-ignore
      q = this.dice(n, 58) * (go[0] + go[1] + go[2]),
      way = q < go[0] ? 0 : q < go[0] + go[1] ? 1 : 2,
      hand = this.dice(n, 53) < 0.5 ? -1 : 1;
    const x = (way === 1 ? 0.95 * hand : 0) + this.slip(n, 54) * 0.3,
      z = (way === 0 ? -0.9 : way === 2 ? 0.8 : 0) + this.slip(n, 55) * 0.3;
    o.x = Math.round(clamp(x, -1, 1) * 127);
    o.z = Math.round(clamp(z * s, -1, 1) * 127);
    return o;
  }
}
