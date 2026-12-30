// Somebody of the alley: roam's Walker, with something to do. The Walker draws them, the day says where they are, acts.js what they do.
//
//   const p = new Person(R, who, phys)      who: an entry of cast/ or of neighbours.js        group.add(p.root)
//   p.act('sweep', { t, seat, back, .. })    from now on. One flows into the other (ask.key in anim/ask.js). null: just walking about
//                                            seat: how high they sit, 0 for standing. back: metres from where their feet are to the seat
//   p.go(x, y, z, yaw, speedx, speedz)       where they are now
//   p.look = { x, y, z } | null              what head and eyes follow, as far as what they do allows
//   p.say(secs)                              the mouth moves
//   p.draw(dt, cam, purse)                   every frame. Far away and out of the picture it costs next to nothing
//   p.top(out)                               over their head, in the world
import { THREE } from '../../render.js';
import { EMOTES } from '../../anim/poses.js';
import { C, STAND } from '../../anim/pose.js';
import { INDEX } from '../../anim/skeleton.js';
import { Walker } from '../roam/walker.js';
import { restful } from '../roam/rest.js';
import { ACTS, HOLDS, EYES, WORK, PACE, hail } from './acts.js';
import { Gestures } from './gestures.js';
import { befriend } from './faces.js';
import { sew } from './wears.js';
import { Held } from './props.js';
import { Joined, ready } from './joined.js';
import { seatOf } from './town.js';
import { idle } from '../lean.js';
const { sin, min, max, hypot, abs } = Math,
  RAD = Math.PI / 180,
  /** so long before they leave a seat they get up */
  RISE = 0.9;
/** what is quick, and would look choppy */
const BUSTLE = new Set(['duel', 'cheer', 'joy', 'bravo', 'groove', 'stretch']);
/** they only stand there, each in their own way (roam/rest.js), and now and then the hands have something to do (gestures.js). What is
 *  written behind it is how far they bend towards what they look at: back and head, in degrees */
const STANDS = { idle: [0, 0], keep: [1, 0], chat: [2, 0], wave: [0, 0], peer: [5, 5], watch: [4, 8], cheer: [3, 5] },
  /** so many seconds each of two who talk has their say, one after the other */
  SAYS = [4.6, 3.1, 5.8, 2.6, 3.9, 5.2],
  SAID = SAYS.reduce((a, b) => a + b),
  /** where people bow when they sell something */
  BOWS = /^(n\d|leshan)/;
/** the one who began the chat: is it their turn? */
const saying = (t) => {
  let i = 0;
  for (t %= SAID; t >= SAYS[i]; i++) t -= SAYS[i];
  return i % 2 < 1;
};
/** whoever is this near gets a new pose in every picture */
export const CLOSE = 3;
/** from here on one mesh is all of them, and from there on their face does not move any more */
const JOINED = 3.6,
  FROZEN = 8,
  /** and from here on with fewer triangles: nobody can tell any more */
  SMALL = 17,
  TINY = 42;
const HEAD = INDEX.head,
  FOOT_FWD = [C.footL.fwd, C.footR.fwd];
let made = 0,
  sewnAt = -1;
export class Person extends Walker {
  constructor(R, who, phys) {
    super({ id: who.id, look: who.look, moves: who.moves, hand: who.hand }, phys); // with a kind face: see bodyFor
    idle(this.root);
    this.me = who;
    this.id = who.id;
    this.waits = made % 6; // spread out: never everybody in the same picture
    this.due = true;
    this.n = made++ % 10;
    befriend(this.actor.body);
    const { an } = this.actor;
    if (sew(this.actor.body, who.wears)?.laden) restful(an, true);
    this.hands = new Gestures();
    this.uses = this.hands.uses;
    this.bend = [0, 0];
    this.lays = { L: null, R: null };
    const wait = an.wait;
    an.wait = (o, dt, ctx, busy) => (wait.call(an, o, dt, ctx, busy), this.stands && this.standing(o, dt, an));
    const mine = seatOf(who);
    this.toy = mine?.ripper || who.toy;
    this.cord = mine?.cord || 'string';
    this.held = new Held(R, this);
    this.s = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0 };
    this.what = null;
    this.t = 0;
    this.stir = 0;
    this.seat = 0;
    this.back = 0.45;
    this.left = 9;
    this.goes = this.rises = false;
    this.sharp = false; // casts a shadow of their own
    this.hid = false; // behind a house, seen from the camera
    this.look = null;
    this.lookK = 0;
    this.talkT = -9;
    this.stands = false;
    this.eye = new THREE.Vector3();
    this.last = Float64Array.from(STAND);
    // whoever sits has their feet on the floor, not on the edge of the counter before them
    const { ctx } = this.actor,
      { ground } = ctx;
    ctx.ground = (x, y, z) => (this.seat > 0 && this.what ? this.s.y : ground(x, y, z));
    // everybody looks down on children as it is: theirs stays up
    this.bent = this.tall < 1.5 ? -4 : 7;
    // one feeling without an end: the animator asks it for the pose of this moment
    this.name = 'folk' + made;
    this.face = 'neutral';
    this.does = EMOTES[this.name] = {
      clip: { end: 1e9, sample: (o, t, ask) => this.sample(o, ask) },
      face: 'neutral',
      hz: 3.2,
    };
  }
  act(what, o) {
    if (o) Object.assign(this, o);
    this.what = what;
  }
  go(x, y, z, yaw, vx = 0, vz = 0) {
    const s = this.s;
    s.x = x;
    s.y = y;
    s.z = z;
    s.yaw = yaw;
    s.vx = vx;
    s.vz = vz;
  }
  say(secs) {
    this.talkT = secs;
  }
  /** what the hands do just now. talkT runs on below 0: they go on for a moment after the last word */
  get busyWith() {
    const w = this.what;
    if (this.talkT > -1.4) return 'talk';
    if (w === 'chat') return (this.tells = saying(this.t) === !!this.first) ? 'tells' : 'hears';
    return w === 'keep' && BOWS.test(this.id) ? 'keepbow' : w === 'duel' ? 'watch' : w;
  }
  /** on top of how they stand: a little closer to what they look at, and the hands. o: the pose the animator has just now */
  standing(o, dt, an) {
    const { ask } = an,
      { bend, lays, uses } = this,
      to = STANDS[this.what] || STANDS.watch,
      k = 1 - Math.exp(-4 * dt);
    o[C.chest.bend] += bend[0] += (to[0] - bend[0]) * k;
    o[C.head.down] += bend[1] += (to[1] - bend[1]) * k;
    const cheers = this.stir > 0.01 && (this.what === 'watch' || this.what === 'cheer');
    this.face = this.hands.update(o, dt, cheers ? 'hail' : this.busyWith, this, ask) || 'happy';
    if (cheers) {
      hail(o, this, ask);
      uses.L = uses.R = 1;
      if (this.stir > 0.25) this.face = 'grin';
    }
    // a hand that is needed does not stay in the pocket
    lays.L = uses.L > 0.08 ? null : an.lays.L;
    lays.R = uses.R > 0.08 ? null : an.lays.R;
    an.lays = lays;
    ask.look = this.lookK * (this.turns ? 1 : (EYES[this.what] ?? 1));
    this.level(o);
    this.last.set(o);
  }
  /** a bent head hides a kind face. They bend their backs, and the eyes do the rest */
  level(o) {
    if (this.face !== 'sleepy' && o[C.head.down] > this.bent)
      o[C.head.down] = this.bent + (o[C.head.down] - this.bent) * 0.3;
  }
  sample(o, ask) {
    // on their way up already: hands off whatever it was
    const rises = (this.rises = this.seat > 0 && this.goes && this.left < RISE),
      what = rises ? 'idle' : this.what,
      f = what && ACTS[what];
    // something new begins: the rig carries on from how they were moving, at the pace of the new thing
    ask.key = what || '';
    this.face = f ? f(o, this.t, this, ask) : 'neutral';
    if (!f) o.set(STAND);
    this.does.hz = PACE[ask.key] || PACE[what] || 3.2;
    // they are on their feet again before they go
    if (what === 'sit') this.face = this.hands.update(o, this.step, this.busyWith, this, ask) || this.face;
    if (this.seat > 0 && !rises) {
      ask.sit(this.seat, this.back);
      // the poses are made for a seat behind the feet. Where that is not so the feet go ahead
      // (at a high stool only half as far: there is a counter)
      if (this.back < 0.2) {
        const add = ((this.seat > 0.5 ? 0.24 : 0.45) - this.back) * 100;
        o[FOOT_FWD[0]] += add;
        o[FOOT_FWD[1]] += add;
      }
    }
    ask.look = this.lookK * (this.turns ? 1 : (EYES[this.what] ?? 1));
    this.level(o);
    this.last.set(o);
  }
  /** the Walker asks how many pictures may pass between two poses. That is decided in draw() */
  rest() {
    return this.due ? 1 : Infinity;
  }
  /** Is it time for a new pose? Whoever is close by always gets one. The others take turns, seldom when far away, and only as many in one
   *  picture as there is time for (purse.left). In between the whole body still moves on, so nobody stutters along */
  turnFor(purse) {
    this.waits = (this.waits || 0) + 1;
    // in a crowd of friends somebody has looked already who needs it most (roam/mates.js)
    if (purse?.crowd) return this.turn;
    // a face right before you in every picture, somebody else at arm's length at least in every second one
    if (!purse || this.far < 1.9 || (this.far < CLOSE && (purse.left >= 1 || this.waits > 1)))
      return purse && purse.left--, true;
    // just come into the picture, at its very edge: they are there as soon as there is time for them, and soon in any case
    if (this.fresh) return (purse.left >= 1 || this.waits > 8) && (purse.left--, true);
    // whoever walks goes before those who stand or sit: with them nobody sees whether it is 15 poses a second or 30
    const goes = !this.what && hypot(this.s.vx, this.s.vz) > 0.2,
      every = this.far < 12 ? (goes || BUSTLE.has(this.what) ? 1 : 3) : this.far < 25 ? (goes ? 3 : 5) : this.far < 50 ? 12 : 24;
    if (this.waits < every) return false;
    const must = goes && this.far < 25 && this.waits >= 5;
    if (purse.left < 1 && !must) return false;
    purse.left--;
    return true;
  }
  draw(dt, cam, purse) {
    const { s, actor: a } = this;
    if (cam) {
      const e = cam.matrixWorld.elements,
        dx = s.x - e[12],
        dy = s.y + this.tall * 0.55 - e[13],
        dz = s.z - e[14],
        ahead = -(dx * e[8] + dy * e[9] + dz * e[10]),
        side = abs(dx * e[0] + dy * e[1] + dz * e[2]),
        wide = Math.tan((cam.fov * RAD) / 2) * cam.aspect;
      this.far = hypot(dx, dy, dz);
      // how steeply we look down on them, degrees
      this.under = this.far < 8 ? Math.atan2(-dy - this.tall * 0.35, hypot(dx, dz)) / RAD : 0;
      this.seen = this.far < 3 || (!this.hid && ahead > -1.2 && side < max(0, ahead) * wide + 1.9);
    } else (this.far = this.under = 0), (this.seen = true);
    // out of the picture nobody is worked out at all: only the day goes on
    if (!this.seen) {
      this.root.visible = this.dark = false;
      this.away = (this.away || 0) + dt;
      this.talkT -= dt;
      if (this.away > 0.4) this.cut();
      return;
    }
    this.away = 0;
    this.talkT -= dt;
    this.lookK += ((this.look ? 1 : 0) - this.lookK) * min(1, dt * 5);
    if (this.look) this.eye.copy(this.look);
    const an = a.an;
    an.far = this.far; // how much care a pose needs
    this.stands = !(this.seat > 0) && (!!STANDS[this.what] || (this.what === 'duel' && (this.duel || 'wait') === 'wait'));
    if (this.what && !this.stands) {
      if (an.act?.name !== this.name) (an.act = null), an.emote(this.name, 1e9);
    } else {
      if (an.act?.name === this.name) an.act = null;
      if (!this.stands) {
        this.hands.drop();
        this.last.set(STAND);
        this.face = 'happy';
      }
    }
    this.at = a.look = this.look && this.lookK > 0.2 ? this.eye : null;
    a.body.face.rough = this.far < CLOSE ? 0.004 : this.far < 6 ? 0.03 : 0.06;
    a.body.face.down = this.at ? 0 : WORK[this.what] || 0;
    this.mood = this.talkT > 0 ? 'happy' : this.face;
    this.due = this.turnFor(purse);
    if (this.due) {
      this.waits = 0;
      if (purse) purse.made++;
    }
    // the Walker counts 0.1 s at most between two poses. After a longer wait the way looked too long for that, and they broke into a run
    const gap = this.late + dt;
    this.step = min(gap, 0.1);
    if (this.due && gap > 0.1 && !this.fresh) {
      // the animator measures in the body's own lengths, and in a mirror for those who are left-handed
      const { p0: v, fit } = this.actor.an,
        k = 1 - 0.1 / gap;
      v[0] += ((s.x * fit.m) / fit.size - v[0]) * k;
      v[2] += (s.z / fit.size - v[2]) * k;
    }
    const wait = this.fresh && !this.due;
    this.root.visible = !wait;
    if (wait) return;
    this.dress(purse);
    // the same pose as before: one piece. Not with what is sewn onto a bone (off, shadow), nor while something else moves them
    a.body.rig.still = !this.due && !!this.one && this.one.now !== 'off' && this.one.now !== 'shadow' && !this.doing;
    this.update(dt, s, cam);
    if (!this.due) return;
    // from above brows and lids run together into a glare just as they do when the head is bent
    a.body.face.bow((this.last[C.head.down] + this.last[C.chest.bend] * 0.35 + max(0, this.under - 8) * 0.7 - 3) / 13);
    a.body.face.talk(this.talkT > 0 ? 0.25 + 0.75 * abs(sin(this.t * 15) * sin(this.t * 6.3 + 1)) : 0);
    // whoever sits takes it up when they sit, and puts it down before they rise
    const busy = this.what && this.far < 12 && !(this.seat > 0 && (an.bal.u < 0.85 || this.rises));
    this.held.take(busy ? HOLDS[this.what] || null : null);
    this.held.cast(this.sharp);
    this.held.update(dt, this.t);
  }
  /** the joined mesh. folk.js has it made while the picture is still covered */
  join() {
    if (!this.one && ready(this.actor.body)) this.one = new Joined(this.actor.body);
    return this.one;
  }
  /** as many meshes as can be seen from there: near by all of them, further off one. Their own shadow only when folk.js says so (sharp),
   *  the others are in shade.js. One of them a picture gets the joined mesh made: it takes a few milliseconds */
  dress(purse) {
    if (this.gone) return; // the camera sees through them just now (veil.js)
    if (!this.one) {
      const now = purse ? 0 : performance.now();
      if (purse ? purse.sewn : now - sewnAt < 8) return;
      if (!this.join()) return;
      if (purse) purse.sewn = true;
      else sewnAt = now;
    }
    const was = this.one.now,
      far = this.far + (was === 'off' || was === 'shadow' ? 0 : 0.4);
    this.dark = this.sharp;
    this.one.show(far > TINY ? 'tiny' : far > SMALL ? 'small' : far > FROZEN ? 'all' : far > JOINED ? 'body' : this.sharp ? 'shadow' : 'off', this.sharp);
  }
  /** how far the camera sees through them, 0..1 (view.js). Never quite 1: three.js does not pass a blending of exactly 0 on to the graphics
   *  card after something solid, and then all of them is there again, right in front of the lens */
  get gone() {
    return this.off_ || 0;
  }
  set gone(w) {
    this.off_ = min(w, 0.998);
  }
  /** how high the top of their head is over their feet just now, also when they sit */
  get high() {
    const { an, body } = this.actor;
    return max(0.35, an.rig.wp[HEAD][1] * an.fit.size + 0.28 * body.size);
  }
  top(out) {
    out.setFromMatrixPosition(this.actor.B.head.matrixWorld);
    out.y += 0.2 * this.actor.body.size;
    return out;
  }
  dispose() {
    delete EMOTES[this.name];
    this.held.dispose();
    this.one?.dispose();
    super.dispose();
  }
}
