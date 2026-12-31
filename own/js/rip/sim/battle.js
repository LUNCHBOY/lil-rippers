// A battle of two Lil Rippers: everything that decides what happens, and nothing about how it looks.
//
//   const b = new Battle({ seed, specs: [specA, specB], rules: { toWin: 3 }, arena: 'round' })
//   b.step([inputA, inputB])   one tick, 1/60 s. Inputs from input.js. What happened in this tick is in b.events
//   b.save() / b.load(buf)     the whole state as a Float64Array of SIZE numbers. Loading it and stepping the same inputs gives the same bits
//   b.hash()                   to notice when two computers disagree
//   b.views(alpha)             where to draw the two, between the last tick and this one
//   tick phase phaseT round points freeze freezeBy winner rippers patches    to read
//
// Rules for everything under rip/sim/: no Math.random, no Date, no Math.sin/cos/tan/atan2/exp/log/pow/hypot (dmath.js has them), no drawing, no
// DOM, no timers. Anything remembered between ticks is a field in state.js. Anything tunable is in rules.js.
import { BTN, PHASE, FINISH, TO_WIN, IDS, STAND, ARENAS } from '../words.js';
import { BAG, RF, HF, BK, RK, HK, SIZE, MAXH, EFFECTS, PATCH, PATCHES, PAST, PAST_GAP } from './state.js';
import { T, kitOf } from './rules.js';
import { NONE } from './input.js';
import { shapeOf } from '../arena/shape.js';
import { stepBody, jump } from './body.js';
import { floorActs, posts } from './floor.js';
import { touch, blow, strike, wound, soak, contact, hitStop } from './clash.js';
import { M, moveOf, shoutOf, numberOf, isBig, lender, strengthOf, heldBy } from './moves.js';
import { sqrt, max, min, round, clamp, hash, cos, sin, abs } from '../../sim/dmath.js';
export { SIZE, PHASE, BTN };
export const HZ = 60,
  TICK = 1 / 60,
  READY_FOR = 40,
  READY_AGAIN = 10, // from the second round on nobody needs telling what comes
  POINT_FOR = 140,
  END_FOR = 150; // after the last point
const HOW = ['', 'spent', 'out', 'broke'],
  HAND = { r: STAND - 0.73, y: 1 }; // where the hand with the cord is
/** what aimed() and shot() fill in, one for each seat */
const lines = [0, 1].map(() => ({ x: 0, z: 0, dx: 0, dz: 0, speed: 0 }));
const ways = [0, 1].map(() => ({ x: 0, z: 0, at: 0 }));
const spots = [{ tx: 0, tz: 0 }, { tx: 0, tz: 0 }]; // prettier-ignore
export class Battle {
  constructor({ seed = 1, specs, rules = {}, arena = 'round' }) {
    this.seed = seed >>> 0;
    this.toWin = rules.toWin || TO_WIN;
    this.SIZE = SIZE;
    this.kits = specs.map(kitOf);
    this.specs = specs;
    this.events = [];
    /** the ground: rip/arena/shape.js */
    this.land = shapeOf(arena);
    this.bag = { ...BAG, arena: this.land.n };
    this.rippers = [0, 1].map((seat) => ({ seat, ...RF }));
    // health in points, to read. Not part of the state: `whole` is
    this.rippers.forEach((r, i) => {
      Object.defineProperty(r, 'hpMax', { get: () => this.kits[i].hp });
      Object.defineProperty(r, 'hp', { get: () => r.whole * this.kits[i].hp });
    });
    this.patches = Array.from({ length: MAXH }, () => ({ ...HF }));
    this.pts = [0, 0];
    this.old = this.rippers.map(() => ({}));
    this.drawn = this.rippers.map(() => ({}));
    this.setUp();
    this.keepOld();
  }
  get arena() { return this.land.id; } // prettier-ignore
  get tick() { return this.bag.tick; } // prettier-ignore
  get phase() { return this.bag.phase; } // prettier-ignore
  get phaseT() { return this.bag.phaseT; } // prettier-ignore
  get round() { return this.bag.round; } // prettier-ignore
  get freeze() { return this.bag.freeze; } // prettier-ignore
  get freezeBy() { return this.bag.freezeBy; } // prettier-ignore
  get freezeOf() { return this.bag.freezeOf; } // prettier-ignore
  get winner() { return this.bag.winner; } // prettier-ignore
  get points() {
    this.pts[0] = this.bag.p0;
    this.pts[1] = this.bag.p1;
    return this.pts;
  }
  /** ticks between two numbers of the count. Quicker from the second round on */
  get count() {
    return this.bag.round > 1 ? T.ripCord.again : T.ripCord.count;
  }
  /** the tick of phase RIP on which to let go */
  get beat() {
    return 3 * this.count;
  }
  /** the clock of what the ground does. It rests while somebody is taught how to play (stage/lesson.js sets `resting`, never online) */
  get floorT() {
    return this.resting ? 0 : this.bag.fightT;
  }
  emit(r, type, o) {
    if (this.bag.phase === PHASE.END && type !== 'end') return; // what the loser still scrapes afterwards is no news
    this.events.push({ type, tick: this.bag.tick, seat: r ? r.seat : -1, ...o });
  }
  /** time stops for so many ticks. The longest one counts */
  stop(ticks, by, seat) {
    const g = this.bag;
    if (ticks <= g.freeze || (g.freeze && g.freezeBy > by)) return;
    g.freeze = ticks;
    g.freezeBy = by;
    g.freezeOf = seat;
  }
  /** a dash or a block takes spin, so doing them all the time is dangerous. Never the last of it: nobody ends their own round with a button */
  spend(i, cost) {
    const r = this.rippers[i];
    r.spin = max(min(r.spin, 0.05), r.spin - cost / this.kits[i].life);
  }
  /** heat for something it did */
  warm(r, k) {
    r.heat = min(1, r.heat + k);
  }
  // effects
  fx(r, id, ticks, k = 1) {
    if (!r[id]) this.emit(r, 'effect', { id, on: true, k });
    r[id] = ticks;
    r[id + 'K'] = k;
  }
  end(r, id) {
    if (!r[id]) return;
    r[id] = 0;
    r[id + 'K'] = 0;
    this.emit(r, 'effect', { id, on: false });
  }
  patch(seat, kind, x, z, r, ticks, ex = 0, ez = 0) {
    let h = this.patches[0];
    for (const p of this.patches) {
      if (!p.kind) {
        h = p;
        break;
      }
      if (p.t < h.t) h = p;
    }
    h.kind = kind;
    h.x = x;
    h.z = z;
    h.r = r;
    h.t = h.life = ticks;
    h.own = seat + 1;
    h.ex = ex;
    h.ez = ez;
    this.emit(this.rippers[seat], 'patch', { id: PATCHES[kind], x, z, r, ex, ez });
  }
  /** x takes hold of y */
  grip(x, y) {
    const n = min(x.grabK, T.ripVerb.heldMost);
    this.end(x, 'grab');
    this.end(x, 'rush');
    const m = moveOf(x.mv),
      yours = this.kits[y.seat].core;
    // strength: how hard it will be thrown
    this.fx(
      y,
      'stuck',
      n,
      m ? strengthOf(m, yours) * (isBig(x.mv) && this.kits[x.seat].bond >= 4 ? T.ripHeat.bond4 : 1) : 1,
    );
    y.held = m ? heldBy(m, yours) : 0;
    y.dashW = y.dashT = y.guardT = 0;
    this.end(y, 'rush');
    wound(this, y, x.seat, T.ripHit.glancing, 'grab');
    this.emit(x, 'scrape', { x: (x.x + y.x) / 2, y: x.y + 0.09, z: (x.z + y.z) / 2, force: 1 });
  }
  setUp() {
    this.rippers.forEach((r, i) => {
      const { heat, shouted, hits, prev } = r;
      Object.assign(r, RF, { heat, shouted, hits, prev });
      const s = i ? 1 : -1;
      r.z = s * HAND.r;
      r.y = HAND.y;
      r.spin = 0;
      for (let n = 0; n < PAST; n++) {
        r['qz' + n] = this.land.spots[i].z;
        r['qs' + n] = 0;
        r['qw' + n] = 1;
      }
    });
    for (const h of this.patches) Object.assign(h, HF);
    for (const k of ['sudden', 'ahead', 'late', 'chain', 'chainT', 'quiet', 'lock', 'lockK', 'locks']) this.bag[k] = 0;
    this.bag.touching = this.bag.blow = this.bag.clash = this.bag.scrape = this.bag.allT = this.bag.fightT = this.bag.freeze = 0;
  }
  keepOld() {
    for (let i = 0; i < 2; i++) {
      const o = this.old[i],
        r = this.rippers[i];
      o.x = r.x;
      o.y = r.y;
      o.z = r.z;
      o.angle = r.angle;
      o.tiltX = r.tiltX;
      o.tiltZ = r.tiltZ;
      o.leanX = r.leanX;
      o.leanZ = r.leanZ;
      o.size = r.size;
    }
  }
  step(inputs) {
    const g = this.bag;
    this.events.length = 0;
    this.keepOld();
    const ia = inputs[0] || NONE,
      ib = inputs[1] || NONE;
    this.press(0, ia);
    this.press(1, ib);
    if (g.phase === PHASE.FIGHT) g.allT++;
    if (g.freeze > 0) g.freeze--;
    else {
      if (g.phase === PHASE.READY && g.phaseT >= (g.round > 1 ? READY_AGAIN : READY_FOR)) this.go(PHASE.RIP);
      else if (g.phase === PHASE.RIP) this.stepRip(ia, ib);
      else if (g.phase === PHASE.POINT && g.phaseT >= (max(g.p0, g.p1) >= this.toWin ? END_FOR : POINT_FOR))
        this.nextRound();
      if (g.phase === PHASE.FIGHT) this.fight(ia, ib);
      else if (g.phase !== PHASE.READY) this.roll(null, null);
      g.phaseT++;
    }
    g.tick++;
  }
  go(phase) {
    this.bag.phase = phase;
    this.bag.phaseT = 0;
    if (phase === PHASE.RIP) this.emit(null, 'count', { n: 3 });
  }
  /** presses count a few ticks long, so one made during a stop, or a moment early, is not lost */
  press(i, input) {
    const r = this.rippers[i],
      down = input.b & ~r.prev;
    r.prev = input.b;
    if (this.bag.phase !== PHASE.FIGHT) return;
    // held by the other one: every press tears at it
    if (down) {
      if (r.stuck > 1) r.stuck = max(1, r.stuck - T.ripVerb.tear);
      if (r.hold > 1) r.hold = max(1, r.hold - T.ripVerb.tear);
    }
    if (this.bag.lock) {
      if (down & BTN.DASH) this.push(r);
      return;
    }
    if (down & BTN.DASH) r.dashB = T.ripVerb.keep;
    if (down & BTN.GUARD) r.guardB = T.ripVerb.keep;
    if (r.tell || !r.alive) return;
    // one button for both moves of the Lil Ripper: the big one when the heat is full, else the small one. Settled in the tick of the press
    const by =
      down & BTN.SHOUT && this.can(i, 3) ? 3 : !(down & BTN.SPECIAL) ? 0 : this.can(i, 2) ? 2 : this.can(i, 1) ? 1 : 0;
    if (!by || r.stuck) return;
    r.tell = T.ripHeat.tell;
    r.tellBy = by;
    this.emit(r, 'tell', { by });
  }
  /** what: 1 special, 2 signature, 3 shout. For the screen and for computer players */
  can(i, what) {
    const r = this.rippers[i],
      bond = this.kits[i].bond;
    // in sudden death there is only the dash, the guard and the lock. The heat is kept for the next round
    if (this.bag.sudden) return false;
    if (what === 3) return !r.shouted;
    if (r.mv) return false;
    return what === 2 ? bond >= 3 && r.heat >= 1 : bond >= 1 && r.heat >= 0.5;
  }
  /** which side it would show the other one right now: 1 the hard edge, .5 the side, 0 the underside. For the screen and for computer players */
  brace(seat) {
    const r = this.rippers[seat],
      o = this.rippers[1 - seat],
      x = r.x - o.x,
      z = r.z - o.z,
      d = sqrt(x * x + z * z) || 1;
    return contact(this, r, -x / d, -z / d);
  }
  // the rip
  stepRip(ia, ib) {
    const g = this.bag,
      C = T.ripCord,
      t = g.phaseT,
      each = this.count,
      beat = this.beat;
    if (t && t <= beat && t % each === 0) this.emit(null, 'count', { n: 3 - t / each });
    let down = 0;
    for (let i = 0; i < 2; i++) {
      const r = this.rippers[i],
        k = this.kits[i],
        input = i ? ib : ia;
      if (!r.ripped) {
        r.aimX += (input.x / 127 - r.aimX) * 0.2;
        r.aimZ += (input.z / 127 - r.aimZ) * 0.2;
        const hold = input.b & BTN.RIP;
        if (hold) r.pull = min(1, r.pull + (k.cord.rate * C.count) / each); // the cord goes with the count
        if ((!hold && r.pull > 0.15) || t >= beat + C.late) this.rip(r, k, t - beat, t >= beat + C.late);
        else if (!hold) r.pull = max(0, r.pull - 0.05);
      }
      down += r.flown;
    }
    if (down === 2) {
      this.go(PHASE.FIGHT);
      this.emit(null, 'fight');
    }
  }
  /**
   * Where a rip goes, by how it is aimed and how good it is (0..1): lands at x z, along dx dz (one long), and shoots off that way at `speed` m/s.
   * To a side: round the bowl. At the other one: straight. Pulled back: short and slow. Not aimed: straight, a little off the middle.
   * The answer is one object for each seat, filled in anew every time.
   */
  aimed(seat, power) {
    const C = T.ripCord,
      r = this.rippers[seat],
      k = this.kits[seat],
      p = this.land.spots[seat],
      o = lines[seat],
      s = seat ? 1 : -1,
      ahead = max(0, -r.aimZ * s),
      back = max(0, r.aimZ * s),
      side = r.aimX + s * C.off * (1 - abs(r.aimX)) * (1 - ahead);
    o.x = p.x + side * p.dx * C.wide;
    o.z = p.z + r.aimZ * p.dz * (back ? 1 : 0.5);
    const x = o.x,
      z = o.z - s * HAND.r,
      l = sqrt(x * x + z * z);
    o.dx = x / l;
    o.dz = z / l;
    o.speed = C.go * k.cord.fast * (C.poor + (1 - C.poor) * power * power) * (1 - C.near * back);
    return o;
  }
  /** before letting go: the line of this seat's rip if it lets go perfectly now. Changes nothing */
  shot(seat) {
    return this.aimed(seat, 1);
  }
  rip(r, k, off, slept) {
    const C = T.ripCord,
      miss = max(0, abs(off) / k.cord.wide - 1), // counted in perfect windows: a narrow cord forgives less
      time = clamp(1 - miss * C.miss, 0.15, 1),
      perfect = !slept && miss === 0 && r.pull > 0.92,
      q = slept ? 0.12 : perfect ? 1 : (0.3 + 0.7 * r.pull) * time,
      grade = perfect ? 'perfect' : q >= 0.86 ? 'great' : q >= 0.6 ? 'good' : miss && off < 0 ? 'early' : 'late', // the same q makes the speed
      t = C.fly / HZ;
    r.power = q;
    r.ripped = 1;
    r.spin = clamp(C.low + (k.cord.top - C.low) * q + (perfect ? 0.02 : 0));
    if (perfect) r.heat = min(1, r.heat + 0.06);
    const { x, z, dx, dz } = this.aimed(r.seat, q);
    r.vx = (x - r.x) / t;
    r.vz = (z - r.z) / t;
    r.vy = (this.land.y(x, z) - r.y) / t + 0.5 * T.ripMove.fall * t;
    this.emit(r, 'rip', { power: q, perfect, grade, off, dx, dz });
  }
  // the fight
  fight(ia, ib) {
    const g = this.bag;
    g.fightT++;
    g.quiet++;
    if (g.chainT && --g.chainT === 0) g.chain = 0;
    if (!g.late && g.fightT >= T.ripLate.at * HZ) {
      g.late = 1;
      this.emit(null, 'last');
    }
    if (g.lock) return this.grind(ia, ib);
    if (g.sudden ? ++g.sudden <= T.ripSudden.breath : this.suddenly()) return; // the breath before it: nothing moves
    if (g.sudden === T.ripSudden.breath + 1) this.tearOff();
    for (let i = 0; i < 2; i++) this.hands(i, i ? ib : ia);
    for (let i = 0; i < 2 && !g.freeze; i++) this.moves(i, i ? ib : ia);
    if (g.freeze) {
      // A move can land a knockout here. Start the finish on the same tick as the hit.
      if (!g.freezeBy) this.judge();
      return;
    }
    if (g.lock) return this.grind(ia, ib);
    this.onPatches();
    floorActs(this);
    this.roll(ia, ib);
    posts(this);
    if (g.fightT % PAST_GAP === 0) for (const r of this.rippers) this.note(r);
    this.judge();
  }
  /** time for sudden death? A lock, a move or a flight is played out first */
  suddenly() {
    const g = this.bag,
      S = T.ripSudden,
      [a, b] = this.rippers,
      over = g.allT - S.at * HZ,
      busy = (r) => r.mv || r.sh || r.tell || r.rush || r.stuck || r.hold || r.float || r.dashT || r.dashW || !r.ground;
    if (over < 0 || ((busy(a) || busy(b)) && over < S.wait * HZ)) return false;
    g.sudden = 1;
    for (const r of this.rippers) {
      for (const e of EFFECTS) this.end(r, e);
      r.mv =
        r.mvT =
        r.sh =
        r.shT =
        r.tell =
        r.tellBy =
        r.dashW =
        r.dashT =
        r.guardT =
        r.stun =
        r.open =
        r.dashCd =
        r.guardCd =
        r.thrown =
          0;
      r.tiltX = r.tiltZ = r.tilt = 0;
      r.spin = S.spin;
    }
    for (const h of this.patches) Object.assign(h, HF);
    g.chain = g.chainT = g.clash = g.touching = g.blow = g.locks = 0;
    this.emit(null, 'sudden');
    return true;
  }
  /** and off they go, past each other and round, both alike */
  tearOff() {
    const [a, b] = this.rippers,
      x = b.x - a.x,
      z = b.z - a.z,
      d = sqrt(x * x + z * z) || 1,
      v = T.ripSudden.off * (hash(this.seed, this.bag.round, 11) < 0.5 ? -1 : 1);
    a.vx = (-z / d) * v;
    a.vz = (x / d) * v;
    b.vx = -a.vx;
    b.vz = -a.vz;
  }
  /** the hit that ends it: a knockout, always, also where it then flies out over the edge */
  last(r, nx, nz) {
    const v = T.ripSudden.fly;
    r.gone = 3;
    r.vx = nx * v;
    r.vz = nz * v;
    r.vy = 2.6;
    r.y += 0.01;
    r.ground = 0;
  }
  note(r) {
    for (let n = PAST - 1; n > 0; n--) for (const k of ['x', 'z', 's', 'w']) r['q' + k + n] = r['q' + k + (n - 1)];
    r.qx0 = r.x;
    r.qz0 = r.z;
    r.qs0 = r.spin;
    r.qw0 = r.whole;
  }
  hands(i, input) {
    const r = this.rippers[i],
      V = T.ripVerb;
    r.heat = min(1, r.heat + T.ripHeat.slow * TICK);
    if (r.stun) r.stun = min(r.stun, V.dazeMost) - 1; // nobody is left without hands for longer
    if (r.thrown) r.thrown--;
    if (r.open) r.open--;
    if (r.guardCd) r.guardCd--;
    if (r.dashCd) r.dashCd--;
    if (r.dashT) r.dashT--;
    if (r.slips) r.slips--;
    const free = !r.stun && !r.hold && !r.stuck && !r.rush && !r.float;
    if (!free) r.dashW = r.guardT = 0;
    // a block is a press. It is up at once, for a moment. When nothing came, it is left without hands for a while
    if (r.guardT && ++r.guardT > V.guard) {
      r.guardT = 0;
      r.open = round(V.open);
      this.emit(r, 'whiff');
    }
    if (r.guardT && input.x * input.x + input.z * input.z > (127 * T.ripMove.dead) ** 2) this.face(i, input);
    if (r.guardB) {
      if (free && !r.guardT && !r.guardCd && !r.open && !r.dashW) {
        r.guardT = 1;
        this.face(i, input);
        r.guardB = r.dashT = 0;
        r.guardCd = round(V.guardCd);
        this.spend(i, V.guardCost);
        this.emit(r, 'raise');
      } else r.guardB--;
    }
    if (r.dashB) {
      if (free && !r.dashCd && !r.dashW && !r.guardT && !r.open) {
        const w = this.way(i, input);
        r.dx = w.x;
        r.dz = w.z;
        const steer = r.quick && r.quickK >= 2;
        r.dashW = steer ? 2 : V.dashWind;
        r.dashCd = round(steer ? V.dashCd * 0.5 : V.dashCd);
        if (!steer) this.spend(i, V.dashCost);
        r.dashB = 0;
        this.emit(r, 'dash', { x: r.dx, z: r.dz });
      } else r.dashB--;
    }
  }
  /** a block faces where the stick points. No stick: the way it is going, and one that hardly moves looks at the other one */
  face(i, input) {
    const r = this.rippers[i],
      o = this.rippers[1 - i],
      w = this.way(i, input),
      x = o.x - r.x,
      z = o.z - r.z,
      d = sqrt(x * x + z * z),
      still = input.x * input.x + input.z * input.z <= (127 * T.ripMove.dead) ** 2 && r.vx * r.vx + r.vz * r.vz < 0.09;
    r.gx = still && d > 1e-4 ? x / d : w.x;
    r.gz = still && d > 1e-4 ? z / d : w.z;
  }
  /** where a dash goes that is pressed right now, one long: where the stick points. No stick: on, the way it is already going */
  way(i, input) {
    const r = this.rippers[i],
      w = ways[i],
      l = sqrt(input.x * input.x + input.z * input.z),
      v = sqrt(r.vx * r.vx + r.vz * r.vz);
    if (l > 127 * T.ripMove.dead) (w.x = input.x / l), (w.z = input.z / l);
    else if (v > 0.02) (w.x = r.vx / v), (w.z = r.vz / v);
    else (w.x = cos(r.angle)), (w.z = sin(r.angle));
    return w;
  }
  moves(i, input) {
    const r = this.rippers[i],
      o = this.rippers[1 - i],
      kit = this.kits[i],
      g = this.bag;
    if (r.tell && --r.tell === 0) {
      const H = T.ripHeat,
        by = r.tellBy;
      r.tellBy = 0;
      r.dashW = r.dashT = r.guardT = 0;
      if (by === 3) {
        r.shouted = 1;
        r.sh = kit.spec.shout + 1;
        r.shT = 0;
        r.stun = 0;
        this.stop(H.shout, 3, i);
        this.emit(r, 'shout', { id: kit.shout });
      } else {
        r.heat = max(0, r.heat - (by === 2 ? 1 : 0.5));
        r.mv = numberOf(IDS.core.indexOf(kit.core), by === 2);
        r.mvT = 0;
        r.stun = 0;
        const id = moveOf(r.mv).id;
        this.stop(by === 2 ? H.sig : H.special, by, i);
        if (by === 2) this.emit(r, 'sig', { id, core: kit.core, level: kit.bond });
        else {
          const ok = this.kits[1 - i];
          // as: whose special it is. Only the raccoon has somebody else's
          this.emit(r, 'special', { id, core: kit.core, as: lender(kit.core, ok.core) });
          if (ok.trait === 'moth' && !o.dodged && !o.stuck) {
            o.dodged = 1;
            this.fx(o, 'ghost', ok.traitK, 0);
          }
        }
      }
      if (g.freeze) return;
    }
    if (r.mv) {
      const m = moveOf(r.mv);
      m.at(M.set(this, r, o, input, T.ripMoves[m.id] * (isBig(r.mv) && kit.bond >= 4 ? T.ripHeat.bond4 : 1)), r.mvT++);
      if (r.mvT >= m.for) r.mv = r.mvT = 0;
    }
    if (r.sh) {
      const m = shoutOf(r.sh);
      m.at(M.set(this, r, o, input, T.ripMoves['shout_' + m.id]), r.shT++);
      if (r.shT >= m.for) r.sh = r.shT = 0;
    }
  }
  onPatches() {
    const g = this.bag;
    for (const h of this.patches) {
      if (!h.kind) continue;
      if (--h.t <= 0) {
        Object.assign(h, HF);
        continue;
      }
      const r = this.rippers[2 - h.own], // the other one: a patch never hurts its owner
        a = this.rippers[h.own - 1];
      if (h.kind === PATCH.GATE) {
        this.gate(h, a); // only for whoever opened it
        continue;
      }
      if (!r.alive || r.ghost || h.kind === PATCH.HOLE) continue;
      const x = r.x - h.x,
        z = r.z - h.z,
        d = sqrt(x * x + z * z);
      if (h.kind === PATCH.INK) {
        if (d < h.r && r.ground) {
          // it stays on the tip for a while, and drags
          this.fx(r, 'slick', 26);
          this.fx(r, 'sap', 20, 0.05);
        }
      } else if (h.kind === PATCH.FIRE) {
        if (d < h.r && r.ground) {
          if (!r.slips) {
            r.slips = 24;
            wound(this, r, a.seat, 0.025, 'move');
            a.heat = min(1, a.heat + 0.01);
          }
        }
      } else if (h.kind === PATCH.LAMP) {
        if (d > 0.12) {
          r.vx -= (x / d) * 4.5 * TICK;
          r.vz -= (z / d) * 4.5 * TICK;
        }
      } else if (h.kind === PATCH.HONEY) {
        if (d < h.r && r.ground) {
          this.fx(r, 'honey', 30);
          this.fx(r, 'sap', 8, 0.035);
          if (r.dashT > 2) r.dashT = 2;
        }
      } else if (h.kind === PATCH.WATER) {
        // it swims: carried outwards, and wet things spin badly. The pelican is at home in it
        if (d < h.r && r.ground) {
          this.fx(r, 'sap', 6, 0.03);
          r.vx += (d > 1e-4 ? x / d : 1) * 3 * TICK;
          r.vz += (d > 1e-4 ? z / d : 0) * 3 * TICK;
        }
        const ax = a.x - h.x,
          az = a.z - h.z;
        if (ax * ax + az * az < h.r * h.r) this.fx(a, 'quick', 12, max(1.3, a.quickK));
      } else if (h.kind === PATCH.HERD) {
        h.x += h.ex * TICK;
        h.z += h.ez * TICK;
        const v = sqrt(h.ex * h.ex + h.ez * h.ez);
        if (d < h.r + 0.15 * r.size && !r.slips && !r.stuck && !g.clash && v > 0) {
          r.slips = 14;
          blow(this, a, r, 1 + T.ripHit.far * v, h.ex / v, h.ez / v, h.x, r.y + 0.09, h.z);
        }
      } else if (h.kind === PATCH.BUMPER) {
        if (d < h.r + 0.15 * r.size && r.ground && !r.slips) {
          const nx = d > 1e-4 ? x / d : 1,
            nz = d > 1e-4 ? z / d : 0;
          r.slips = 12;
          r.vx = nx * 1.8;
          r.vz = nz * 1.8;
          if (!g.clash) blow(this, a, r, 1.6, nx, nz, h.x + nx * h.r, r.y + 0.09, h.z + nz * h.r);
        }
      } else if (h.kind === PATCH.WALL) {
        const n = x * h.ex + z * h.ez,
          s = x * -h.ez + z * h.ex,
          v = r.vx * h.ex + r.vz * h.ez,
          side = n >= 0 ? 1 : -1;
        if (abs(s) < h.r && abs(n) < 0.15 * r.size + 0.03 && v * side < 0 && !r.slips && !r.stuck) {
          r.slips = 8;
          r.vx += h.ex * (1.4 * side - v);
          r.vz += h.ez * (1.4 * side - v);
          if (!g.clash) blow(this, a, r, 1 + 0.45 * abs(v), h.ex * side, h.ez * side, r.x, r.y + 0.09, r.z);
        }
      }
    }
  }
  /** in at one gate, out at the other: the same way and just as fast. Whoever is held stays where it is */
  gate(h, r) {
    if (!r.alive || !r.ground || r.slips || r.stuck || r.hold || r.rope || r.gone) return;
    const near = (x, z) => (r.x - x) * (r.x - x) + (r.z - z) * (r.z - z) < h.r * h.r,
      s = near(h.x, h.z) ? 1 : near(h.ex, h.ez) ? -1 : 0;
    if (!s) return;
    const v = sqrt(r.vx * r.vx + r.vz * r.vz),
      // it comes out in front of the gate. One that stands still comes out towards the middle
      x = s > 0 ? h.ex : h.x,
      z = s > 0 ? h.ez : h.z,
      d = sqrt(x * x + z * z) || 1,
      nx = v > 0.05 ? r.vx / v : -x / d,
      nz = v > 0.05 ? r.vz / v : -z / d,
      out = h.r + 0.05;
    this.emit(r, 'act', { id: 'warp', x: r.x, z: r.z, r: h.r, nx, nz });
    r.x = x + nx * out;
    r.z = z + nz * out;
    r.y = this.land.y(r.x, r.z);
    r.slips = 24;
    this.emit(r, 'act', { id: 'warp', x: r.x, z: r.z, r: h.r, nx, nz });
  }
  /** bodies move, touch, and every effect gets one tick older */
  roll(ia, ib) {
    const g = this.bag,
      [a, b] = this.rippers,
      fighting = g.phase === PHASE.FIGHT;
    if (g.clash > 0) g.clash--;
    if (g.scrape > 0) g.scrape--;
    spots[0].tx = b.x;
    spots[0].tz = b.z;
    spots[1].tx = a.x;
    spots[1].tz = a.z;
    for (let i = 0; i < 2; i++) {
      const r = this.rippers[i],
        o = this.rippers[1 - i];
      if (!r.ripped) continue;
      stepBody(this, r, this.kits[i], o, fighting ? (i ? ib : ia) : null, spots[i]);
      r.size += ((r.big ? r.bigK : 1) - r.size) * 0.18;
      if (r.hot && r.ground && r.alive && ++r.fireT >= 13) {
        r.fireT = 0;
        this.patch(i, PATCH.FIRE, r.x, r.z, 0.15, 80);
      }
    }
    for (const r of this.rippers) {
      if (r.stuck) this.carry(r);
      const o = this.rippers[1 - r.seat],
        on = fighting && r.alive;
      if (on && r.swarm && r.swarm % 24 === 0 && !r.ghost && !r.stuck) {
        // the bees sting from all sides
        const a = hash(this.seed, g.round, g.fightT) * 6.283185307179586,
          nx = cos(a),
          nz = sin(a);
        this.emit(o, 'act', { id: 'sting', x: r.x, z: r.z, r: 0.2, nx, nz });
        wound(this, r, o.seat, 0.02 * r.swarmK, 'move');
        r.vx += nx * 0.8;
        r.vz += nz * 0.8;
      }
      // ink, honey, water, old age: a little every third of a second
      if (on && r.sap && g.fightT % 40 === 0) wound(this, r, o.seat, (r.sapK * 2) / 3, 'move');
      for (const e of EFFECTS)
        if (r[e] && --r[e] === 0) {
          r[e + 'K'] = 0;
          this.emit(r, 'effect', { id: e, on: false });
        }
    }
    if (g.phase === PHASE.FIGHT) {
      touch(this);
    }
  }
  // the lock: two hard attacks met head on. At a moment nobody knows both flash, and whoever presses closest to it wins. One press each, too early
  // counts like too late. Nothing else decides it. It always lasts as long, whenever they flash
  bite(nx, nz, x, z) {
    const g = this.bag;
    const L = T.ripLock;
    g.lock = 1;
    g.lockAt = round(L.from + hash(this.seed, g.round, g.fightT) * max(0, L.to - L.from));
    g.lockX = x;
    g.lockZ = z;
    g.lockNX = nx;
    g.lockNZ = nz;
    g.lockK = 0;
    g.locks++;
    g.quiet = 0;
    for (const r of this.rippers) {
      r.pushed = r.dashT = r.dashW = r.dashB = r.guardB = 0;
      this.end(r, 'rush');
    }
    this.stop(5, 0, 0);
    this.emit(null, 'lock', { x, z, nx, nz });
  }
  push(r) {
    const g = this.bag,
      L = T.ripLock,
      off = g.lock - g.lockAt;
    if (r.pushed || g.lock <= L.deaf) return;
    r.pushed = 1 + abs(off);
    this.emit(r, 'push', { k: max(0, 1 - abs(off) / L.wide), off });
  }
  grind(ia, ib) {
    const g = this.bag,
      L = T.ripLock,
      [a, b] = this.rippers,
      [ka, kb] = this.kits,
      nx = g.lockNX,
      nz = g.lockNZ,
      off = (r) => (r.pushed ? r.pushed - 1 : 999),
      best = min(off(a), off(b)),
      since = ++g.lock - g.lockAt, // ticks after the flash
      // nobody can come closer any more
      done = since > best || g.lock >= L.time,
      won = off(a) === off(b) ? (hash(this.seed, g.round, g.lockAt) < 0.5 ? a : b) : off(a) < off(b) ? a : b;
    if (done) g.lockK = clamp(g.lockK + (won === a ? 5 : -5) * TICK, -1, 1);
    const v = clamp(g.lockK, -1, 1) * L.move,
      far = 0.147 * (a.size + b.size),
      x = g.lockX + nx * v * TICK,
      z = g.lockZ + nz * v * TICK;
    if (sqrt(x * x + z * z) < 0.95 * this.land.foot) {
      g.lockX = x;
      g.lockZ = z;
    }
    for (const r of this.rippers) {
      const s = r.seat ? 0.5 : -0.5;
      r.x = g.lockX + nx * far * s;
      r.z = g.lockZ + nz * far * s;
      r.y = this.land.y(r.x, r.z);
      r.vx = nx * v;
      r.vz = nz * v;
      r.vy = 0;
      r.ground = 1;
      r.angle = (r.angle + (5 + 40 * r.spin) * TICK) % 6.283185307179586;
      r.leanX += ((r.seat ? ib.x : ia.x) / 127 - r.leanX) * 0.22;
      r.leanZ += ((r.seat ? ib.z : ia.z) / 127 - r.leanZ) * 0.22;
    }
    if (g.lock < L.time) return;
    g.lock = 0;
    const lost = won === a ? b : a,
      s = won === a ? 1 : -1,
      f = 0.7 + 0.3 * max(0, 1 - best / L.wide),
      blast = (L.blast * f) / sqrt(this.kits[lost.seat].mass);
    lost.vx = nx * s * blast;
    lost.vz = nz * s * blast;
    won.vx = -nx * s * 0.8;
    won.vz = -nz * s * 0.8;
    const hp = this.kits[lost.seat].hp / 100;
    const cost = L.hurt * f;
    let k = min(lost.whole, (cost - soak(this, lost, cost)) / hp);
    if ((k && (lost.whole - k) * hp < T.ripHit.crumbs) || g.sudden) k = lost.whole;
    lost.whole -= k;
    lost.thrown = L.daze;
    if (lost.whole <= 0) lost.gone = 3;
    this.emit(lost, 'hurt', { by: won.seat, k, hp: k * hp * 100, why: 'lock' });
    lost.heat = min(1, lost.heat + 0.05);
    won.heat = min(1, won.heat + 0.1);
    if (g.sudden) this.last(lost, nx * s, nz * s);
    g.clash = T.ripHit.gap;
    g.blow = 3;
    g.quiet = 0;
    this.stop(hitStop(k * hp * 100), 0, won.seat);
    this.emit(won, 'unlock', { force: f, x: g.lockX, z: g.lockZ, nx: nx * s, nz: nz * s });
    this.judge();
  }
  // Make room for the held top inside the lip. Move the pair together so the
  // throw still follows the stick, even if the carrier has reached the edge.
  fitCarry(x, y) {
    const d = sqrt(y.x * y.x + y.z * y.z);
    if (d <= this.land.foot) return;
    const excess = 1 - this.land.foot / d,
      dx = y.x * excess, dz = y.z * excess;
    x.x -= dx;
    x.z -= dz;
    y.x -= dx;
    y.z -= dz;
    if (x.ground) x.y = this.land.y(x.x, x.z);
  }
  // Land the throw on the slope so grip and steering can save it. An airborne,
  // stunned target used to cross the entire bowl before it could respond.
  release(x, y, attack) {
    this.fitCarry(x, y);
    y.stun = 0;
    y.y = this.land.y(y.x, y.z);
    y.ground = 1;
    y.vy = 0;
    if (strike(this, x, y, attack)) {
      // Strike determines HP loss. A grab ends in a short, steerable shove,
      // even with a lifting crown or a high-damage signature.
      const v = sqrt(y.vx * y.vx + y.vz * y.vz);
      if (v > T.ripVerb.throwSpeed) {
        const scale = T.ripVerb.throwSpeed / v;
        y.vx *= scale;
        y.vz *= scale;
      }
      y.thrown = y.vy = 0;
      y.ground = 1;
      y.y = this.land.y(y.x, y.z);
    }
    this.bag.clash = T.ripHit.gap;
  }
  /** y is held: it goes where the other one goes, and is thrown at the end */
  carry(y) {
    const x = this.rippers[1 - y.seat];
    if (y.held) return this.lift(y, x);
    let nx = y.x - x.x,
      nz = y.z - x.z;
    const d = sqrt(nx * nx + nz * nz) || 1,
      c = cos(0.09),
      q = sin(0.09);
    [nx, nz] = [(nx * c - nz * q) / d, (nx * q + nz * c) / d];
    const far = 0.15 * (x.size + y.size);
    y.x = x.x + nx * far;
    y.z = x.z + nz * far;
    if (y.stuck > 1) this.fitCarry(x, y);
    y.y = max(x.y, this.land.y(y.x, y.z)) + 0.03;
    y.ground = 0;
    y.vy = 0;
    if (!x.alive || !y.alive) return this.end(y, 'stuck');
    if (y.stuck > 1) return;
    const hard = y.stuckK;
    this.end(y, 'stuck');
    // thrown where the stick points, or outwards from where it is
    const l = sqrt(x.stickX * x.stickX + x.stickZ * x.stickZ);
    if (l > 0.35) {
      nx = x.stickX / l;
      nz = x.stickZ / l;
      y.x = x.x + nx * far;
      y.z = x.z + nz * far;
    }
    this.release(x, y, 7 * hard);
  }
  /** held in a bill, or tossed up on a nose. It gets there quickly, but nobody sees it jump */
  lift(y, x) {
    const bill = y.held === 1,
      p = (y.stuck % 10) / 10,
      go = (to, now) => now + (to - now) * 0.4;
    y.x = go(x.x + (bill ? x.rx * 0.2 : 0), y.x);
    y.z = go(x.z + (bill ? x.rz * 0.2 : 0), y.z);
    y.y = go(x.y + (bill ? 0.17 : 0.2 + 1.4 * p * (1 - p)), y.y);
    y.ground = y.vy = y.vx = y.vz = 0;
    if (!x.alive || !y.alive) return this.end(y, 'stuck');
    if (y.stuck > 1) this.fitCarry(x, y);
    if (!bill && y.stuck % 10 === 0) this.emit(x, 'act', { id: 'toss', x: x.x, z: x.z, r: 0.2, nx: 0, nz: 1 });
    if (y.stuck > 1) return;
    const hard = y.stuckK,
      l = sqrt(x.stickX * x.stickX + x.stickZ * x.stickZ),
      d = sqrt(x.x * x.x + x.z * x.z);
    this.end(y, 'stuck');
    // where the stick points, else on the way it runs, else outwards
    let nx = x.rx,
      nz = x.rz;
    if (l > 0.35) {
      nx = x.stickX / l;
      nz = x.stickZ / l;
    } else if (!bill && d > 0.1) {
      nx = x.x / d;
      nz = x.z / d;
    }
    const s = sqrt(nx * nx + nz * nz) || 1;
    nx = nx / s || (s === 1 && !nz ? 1 : 0);
    nz /= s;
    y.x = x.x + nx * 0.3;
    y.z = x.z + nz * 0.3;
    this.release(x, y, (bill ? 4 : 6.5) * hard);
    this.emit(x, 'act', { id: bill ? 'spit' : 'bat', x: y.x, z: y.z, r: 0.3, nx, nz });
  }
  /** it was gone, and is not: back in the bowl, away from the other one */
  revive(r) {
    const o = this.rippers[1 - r.seat],
      far = (p) => (p.x - o.x) * (p.x - o.x) + (p.z - o.z) * (p.z - o.z);
    let p = this.land.spots[0];
    for (const q of this.land.spots) if (far(q) > far(p)) p = q;
    this.emit(r, 'act', { id: 'secondlife', x: p.x, z: p.z, r: 0.5, nx: 0, nz: 1 });
    r.spin = max(r.spin, 0.6);
    r.whole = max(r.whole, min(1, r.lifeK));
    r.x = p.x;
    r.z = p.z;
    r.y = this.land.y(p.x, p.z) + 0.45;
    r.vx = r.vy = r.vz = r.tilt = r.tiltX = r.tiltZ = r.edge = r.stun = r.thrown = r.ground = r.gone = 0;
    for (const e of ['life', 'stuck', 'rush', 'swarm', 'wind', 'tow', 'sap', 'honey', 'slow']) this.end(r, e);
    this.fx(r, 'ghost', 40, 0);
    this.stop(10, 0, r.seat);
  }
  /** has somebody gone? */
  judge() {
    const g = this.bag,
      [a, b] = this.rippers;
    for (const r of this.rippers) if (r.gone && r.life) this.revive(r);
    if (!a.gone && !b.gone) return;
    let lost = a.gone ? a : b;
    if (a.gone && b.gone) {
      // both in one tick: whoever is in better shape keeps the point
      const s = (r) => r.spin + 3 * r.whole + r.heat;
      lost = s(a) < s(b) || (s(a) === s(b) && hash(this.seed, g.round, 7) < 0.5) ? a : b;
      (lost === a ? b : a).gone = 0;
    }
    const won = this.rippers[1 - lost.seat],
      how = HOW[lost.gone],
      worth = FINISH[how].points;
    lost.alive = 0;
    for (const r of this.rippers) {
      for (const e of EFFECTS) this.end(r, e);
      r.mv =
        r.mvT =
        r.sh =
        r.shT =
        r.tell =
        r.tellBy =
        r.dashW =
        r.dashT =
        r.guardT =
        r.stun =
        r.thrown =
        r.dashB =
        r.guardB =
        r.open =
          0;
    }
    g['p' + won.seat] += worth;
    g.last = won.seat;
    g.how = lost.gone;
    this.emit(lost, 'finish', { how, sudden: g.sudden ? 1 : 0 });
    this.emit(won, 'point', { points: worth, total: g['p' + won.seat] });
    this.stop(14, 0, won.seat);
    this.go(PHASE.POINT);
  }
  nextRound() {
    const g = this.bag;
    if (g.p0 >= this.toWin || g.p1 >= this.toWin) {
      g.winner = g.p0 > g.p1 ? 0 : 1;
      this.go(PHASE.END);
      this.emit(this.rippers[g.winner], 'end', { winner: g.winner });
      return;
    }
    g.round++;
    this.setUp();
    this.go(PHASE.READY);
    this.emit(null, 'round', { n: g.round });
  }
  save(o = new Float64Array(SIZE)) {
    let k = 0;
    for (let i = 0; i < BK.length; i++) o[k++] = this.bag[BK[i]];
    for (const r of this.rippers) for (let i = 0; i < RK.length; i++) o[k++] = r[RK[i]];
    for (const h of this.patches) for (let i = 0; i < HK.length; i++) o[k++] = h[HK[i]];
    return o;
  }
  load(o) {
    let k = 0;
    for (let i = 0; i < BK.length; i++) this.bag[BK[i]] = o[k++];
    if (this.bag.arena !== this.land.n) this.land = shapeOf(ARENAS[this.bag.arena]);
    for (const r of this.rippers) for (let i = 0; i < RK.length; i++) r[RK[i]] = o[k++];
    for (const h of this.patches) for (let i = 0; i < HK.length; i++) h[HK[i]] = o[k++];
    this.events.length = 0;
    this.keepOld();
  }
  hash() {
    const w = new Uint32Array((this.scratch = this.save(this.scratch)).buffer);
    let h = 2166136261;
    for (let i = 0; i < w.length; i++) h = Math.imul(h ^ w[i], 16777619);
    return h >>> 0;
  }
  /** the two as they look between the last tick (alpha 0) and this one (1). The same two objects every time */
  views(alpha = 1) {
    for (let i = 0; i < 2; i++) {
      const v = view(this.drawn[i], this.old[i], this.rippers[i], alpha);
      v.hpMax = this.kits[i].hp;
      v.hp = v.whole * v.hpMax;
    }
    return this.drawn;
  }
}
/** v: filled in. o: before, r: now */
export function view(v, o, r, k) {
  const far = abs(r.x - o.x) + abs(r.z - o.z) + abs(r.y - o.y) > 0.4; // put somewhere else at once: nothing slides there
  if (far) k = 1;
  const m = (f) => o[f] + (r[f] - o[f]) * k;
  let da = r.angle - o.angle;
  if (da < 0) da += 6.283185307179586;
  v.cut = far;
  v.x = m('x');
  v.y = m('y');
  v.z = m('z');
  v.angle = far ? r.angle : o.angle + da * k;
  v.tiltX = m('tiltX') + m('leanX') * T.ripMove.over;
  v.tiltZ = m('tiltZ') + m('leanZ') * T.ripMove.over;
  v.tilt = sqrt(v.tiltX * v.tiltX + v.tiltZ * v.tiltZ);
  v.size = m('size');
  v.spin = r.spin;
  v.heat = r.heat;
  v.whole = r.whole;
  // the lean as an arrow, 0..1 long. How far the crown drags on the floor. And how long it still has no hands
  v.leanX = m('leanX');
  v.leanZ = m('leanZ');
  v.lean = min(1, sqrt(v.leanX * v.leanX + v.leanZ * v.leanZ));
  v.scrape = r.scrape;
  v.helpless = min(1, max(r.open / T.ripVerb.open, r.stun / T.ripVerb.dazeMost));
  v.alive = r.alive;
  v.r = r;
  return v;
}
