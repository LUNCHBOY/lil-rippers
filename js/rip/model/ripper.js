// A Lil Ripper to look at. The simulation says where it is and how it leans; this only draws.
//
//   const m = new RipperMesh(R, ripper);  parent.add(m.root)          root: the tip at 0,0,0, standing up. You move root.position
//   m.pose({ angle, spin, tilt, tiltX, tiltZ })  then  m.update(dt)   every picture. angle standing still = nothing turns (a hit stop)
//   m.set(ripper)          other parts, or anything in its paint (pattern, sticker, finish, topper too). Only what differs is changed
//   m.flash(k, colour)     one flash, k 0..1. It also makes the creature squint
//   m.land(k)              it comes down: squash and spring back
//   m.explode(dir)         the parts fly up and off, the way dir { x, z } points, each turned to you.   m.whole()  together again
//   m.react(what, dir)     'dealt' 'took' 'lock' (until react('')): the whole head does it. dir { x, z }: towards the other one,
//                          in the coordinates root hangs in (the bowl's, not the world's). So for explode
//   m.stand(k, x, z, dazed, near)   how it would take a hit now, every picture: k as battle.brace gives it (0..1), -1 when that means nothing. x z:
//                          towards the other one, in the same coordinates as for react. Firm: low, upright, still, head down and into it.
//                          Off balance: a wide slow wobble that goes round, arms out, wide eyes. Dazed: all of it sways in a circle
//                          near 0..1: the other one is close, so it shows it with all of its body. Firm: a little into them, off balance: a little
//                          back, and there is some of its bright belly (skin.js)
//   m.ground(gx, gz, h, drags)   the floor under it: its slope, how high over it the tip is, and 0..1 how far the crown drags on it. It stands
//                          on that slope, and leans from there only as far as its rim has room: a top never cuts into the bowl
//   m.clear(land)          after update: where the floor bends up under the rim (at the wall), it rides on its rim. land.y(x, z): the floor
//   m.wear(whole)          1..0: three clear steps, under 2/3, 1/3 and 1/8: pieces out of the rim, the crown sits crooked. pose({ whole }) does it too
//   m.empty(on)            the creature has left its seat
//   m.puff(k)              0 as it is, 1 swollen to one and a half times. Follows softly
//   m.mood(name)           '' by itself, or: calm fierce hurt spent sleepy dizzy happy.   m.look(x, y)   where it looks, -1..1
//   m.idle(on)             standing still and looked at: it breathes, blinks, looks around (idle.js). off: back to you, softly
//   m.facing               true: at speed the face turns to R.cam. A number: to that angle instead
//   part(R, slot, id, paint)   thumb(R, ripper, px)   shellThumb(the same, empty)   partThumb(R, slot, id, px, { dark, paint })   creature(R, coreId)
//                          slot: a part's, or 'topper' 'finish' 'pattern' 'sticker'
import { THREE } from '../../render.js';
import { blank } from '../words.js';
import { partGeometry, coreGeometry, sweepGeometry, seatGeometry, mouthGeometry, armGeometry, topperGeometry, discGeometry, buttonGeometry } from './build.js'; // prettier-ignore
import { Skin } from './skin.js';
import { FACTORY } from './colours.js';
import { HEADS, SEAT } from './heads.js';
import { browOf } from './ink.js';
import { TURNS, STROKES } from './gear.js';
import { TOPS } from './toppers.js';
import { drawPattern } from './drawn.js';
import { FLAG } from './geo.js';
import { ART } from '../ui/stickers.js';
import { shoot } from './booth.js';
import { Idle } from './idle.js';
export { creature } from './creature.js';
const { PI, sin, cos, abs, min, max, hypot, exp, atan2 } = Math,
  TAU = PI * 2,
  clamp = (v, a = 0, b = 1) => max(a, min(b, v)),
  soft = (a, b, v) => ((v = clamp((v - a) / (b - a))), v * v * (3 - 2 * v)),
  round = (a) => a - TAU * Math.floor(a / TAU + 0.5),
  PARTS = ['crown', 'core', 'weight', 'tip'],
  EYE = new THREE.Vector3(),
  AXIS = new THREE.Vector3(),
  INV = new THREE.Matrix4(),
  COL = new THREE.Color(),
  Q = new THREE.Quaternion(),
  TILT = new THREE.Euler(),
  UP = new THREE.Vector3(0, 1, 0),
  FACE = new THREE.Vector3();
/** added to the face it has at rest: upper lid, how it leans, lower lid, pupil, how a shut eye bends, dizzy */
const MOODS = {
  calm: [0, 0, 0, 1, 1, 0],
  fierce: [-0.06, 0, 0.26, 1, 1, 0],
  hurt: [0.6, 0, 1, 1, -1, 0],
  sleepy: [0.38, -0.14, 0.04, 0.95, -0.5, 0],
  dizzy: [-0.2, -0.1, 0, 1, 1, 1],
  happy: [0.5, 0, 0.9, 1, 1, 0],
  dealt: [-0.2, -0.04, 0.3, 1.08, 1, 0],
  took: [0.6, 0, 1, 1, -1, 0],
  lock: [-0.04, 0.02, 0.55, 0.94, 1, 0],
  spent: [0.12, -0.5, 0.1, 0.92, -0.5, 0],
  firm: [-0.02, 0, 0.36, 1.04, 1, 0],
  loose: [-0.24, -0.1, 0, 0.78, 1, 0],
};
/** what the head does: how far towards the other one, how far up, how it nods that way, how much bigger, wider than tall, open mouth, for how
 *  long, tremble */
const REACT = {
  '': [0, 0, 0, 0, 0, 0, 9, 0],
  dealt: [0.012, 0.012, 0.4, 0.34, -0.1, 1, 0.7, 0],
  took: [-0.012, -0.002, -0.55, 0.16, 0.24, 0.9, 0.65, 0.3],
  lock: [0.012, 0.004, 0.36, 0.2, 0.06, 1, 9, 1],
  spent: [0, -0.004, 0.2, -0.02, 0.08, 0, 9, 0],
  firm: [0.016, -0.006, 0.46, 0.05, 0.14, 0, 9, 0],
  loose: [-0.008, 0.008, -0.2, 0.1, -0.14, 0.9, 9, 0],
  dazed: [0.01, 0, 0.42, 0.08, 0.04, 0, 9, 0],
};
/** how far it leans into the other one, and rocks back from them, radians */
const POSE = { dive: 0.22, bare: 0.28 };
/** it leans no further than this, but with its crown on the floor: there the rim just touches (atan of .064 up and .147 out). In the air there is more room */
const ROOM = { most: 0.3, drags: 0.41, air: 3, high: 0.75 };
/** off balance and dazed: how far it leans (radians) and how often it goes round in a second. A lean is steady and points somewhere, this goes round */
const SWAY = { loose: [0.23, 1.7], dazed: [0.4, 2.1] };
/** health in three steps, so that the toy says the same as the bar: under how much, and how crooked the crown sits then */
const STEPS = [
  [9, 0],
  [0.667, 0.05],
  [0.334, 0.11],
  [0.125, 0.19],
];
/** where pieces break out of the rim: which way, how deep (deeper with each step), and with which step. The first two lie opposite each other, so
 *  that one of them is always in sight */
const CHIPS = [
  [2.1, 0.018, 1],
  [5.24, 0.016, 1],
  [0.5, 0.014, 2],
  [3.7, 0.016, 2],
  [2.9, 0.018, 3],
];
/** how the parts fly off: the way it goes against the blow, how fast outwards and up, how it turns, somersaults, and how much it grows */
const FLY = {
    crown: [0.35, 0.6, 2.35, 15, 0, 0.35],
    core: [0, 0.16, 2.0, 1.2, 1, 0.5],
    weight: [-1.9, 0.75, 1.9, -13, 0, 0.3],
    tip: [2.1, 0.62, 2.15, 9, 3, 0.9],
  },
  LOW = { crown: 0.064, core: 0.066, weight: 0.034, tip: 0 },
  FALL = 4.6,
  NECK = 0.098;
const RIM = new THREE.Vector3();
export class RipperMesh {
  constructor(R, ripper = blank()) {
    this.R = R;
    this.root = new THREE.Group();
    this.tilted = new THREE.Group();
    this.body = new THREE.Group(); // squash and swell
    this.root.add(this.tilted);
    this.tilted.add(this.body);
    this.skin = new Skin(ripper.paint, ripper.core);
    this.parts = {};
    for (const slot of PARTS) {
      const m = (this.parts[slot] = new THREE.Mesh(undefined, slot === 'crown' ? this.skin.worn : this.skin.solid));
      m.castShadow = true;
      m.name = slot;
      this.body.add(m);
    }
    this.sweep = new THREE.Mesh(undefined, this.skin.sweep);
    this.sweep.name = 'sweep';
    // its paint takes 0.1 to 0.2 s to prepare, the first time it is drawn. So it is in the very first picture already, as small as a grain
    // inside the toy, while the screen is still covered, and not only when the toy gets fast
    this.sweep.scale.setScalar(0.001);
    this.sweep.castShadow = true;
    this.sweep.frustumCulled = false;
    this.fresh = true;
    this.sweep.onAfterRender = () => {
      this.fresh = false;
      this.sweep.visible = this.long > 0.02 && !this.bits;
      this.sweep.scale.setScalar(1);
      this.sweep.frustumCulled = true;
      this.sweep.onAfterRender = () => {};
    };
    this.body.add(this.sweep);
    this.mouth = new THREE.Mesh(undefined, this.skin.solid);
    this.mouth.name = 'mouth';
    this.parts.core.add(this.mouth);
    this.sweep.rotation.order = this.parts.crown.rotation.order = 'YXZ';
    // two arms that are only there while it loses its balance
    this.arms = [1, -1].map((e) => {
      const m = new THREE.Mesh(undefined, this.skin.solid);
      m.name = 'arm';
      m.visible = false;
      m.position.set(e * 0.04, 0.115, 0.012);
      this.parts.core.add(m);
      return m;
    });
    this.gx = this.gz = 0;
    this.room = ROOM.most;
    this.fallen = false;
    this.k = -1; // how it stands: what we were told, and firm, loose, dazed as drawn, 0..1. near, close: how near the other one is, told and drawn. bear: 1 dives at them, -1 rocks back
    this.sx = this.sz = this.hx = this.hz = 0; // towards the other one, and where the head bends to
    this.stun = false;
    this.firm = this.loose = this.daze = this.out = this.outv = this.near = this.close = this.bear = 0;
    this.phase = 0;
    this.lx = this.lz = this.ll = this.wx = this.wz = 0; // the lean we were given, and how much of it is the top's own wobble
    this.act = ''; // what the head is doing, since when, towards where, and where it is
    this.since = 0;
    this.dx = this.dz = 0;
    this.head = new Float32Array(6);
    this.headv = new Float32Array(6);
    this.step = 0; // how worn it is, 0..3, and how crooked that makes the crown
    this.crook = this.crookv = 0;
    this.gone = false;
    this.t = Math.random() * 9;
    this.angle = this.last = this.shown = 0;
    this.spin = this.long = 0; // long: 0 teeth .. 1 strokes
    this.fast = false;
    this.moved = false;
    this.facing = true;
    this.yaw = 0;
    this.sq = this.sqv = 0; // squash and how fast
    this.big = this.toBig = 0;
    this.fl = 0;
    this.hurt = 0;
    this.eye = [0.2, 0.1, 0, 1, 1, 0];
    this.gaze = [0, 0, 0, 0]; // now x y, wanted x y
    this.own = '';
    this.bits = null; // flying parts
    this.set(ripper);
  }
  set(ripper) {
    const was = this.is || {},
      now = {
        crown: ripper.crown,
        core: ripper.core,
        weight: ripper.weight,
        tip: ripper.tip,
        topper: ripper.paint?.topper,
      };
    for (const slot of PARTS) if (was[slot] !== now[slot]) this.parts[slot].geometry = partGeometry(slot, now[slot]);
    if (was.core !== now.core || was.topper !== now.topper)
      this.parts.core.geometry = coreGeometry(now.core, now.topper);
    if (was.core !== now.core) {
      const o = mouthGeometry(now.core);
      this.mouth.geometry = o.geometry;
      this.mouth.position.set(...o.at);
      this.jaw = o.jaw;
      this.arms.forEach((m, i) => (m.geometry = armGeometry(now.core, i ? -1 : 1)));
    }
    if (this.gone) this.empty(true);
    if (was.crown !== now.crown) this.sweep.geometry = sweepGeometry(now.crown);
    this.skin.set(ripper.paint || blank().paint, now.core, now.crown);
    const u = this.skin.u,
      h = HEADS[now.core] || HEADS.cat;
    u.uPupil.value.set(...h.pupil);
    for (const m of [this.parts.core, this.mouth, ...this.arms]) m.material = this.skin.fur(h);
    this.unit = (SEAT[now.core] || SEAT.cat)[0];
    this.rest = h.rest;
    this.strokes = STROKES[now.crown] || 3;
    this.turns = TURNS[now.crown] || 3;
    u.uSweep.value.y = this.strokes;
    this.is = now;
    this.ripper = ripper;
    const w = this.step;
    this.step = -1;
    this.wear(w ? STEPS[w][0] - 0.01 : 1);
    return this;
  }
  pose(p) {
    const a = p.angle ?? this.angle;
    if (a !== this.last) this.moved = true;
    this.last = this.angle = a;
    this.spin = p.spin ?? this.spin;
    if (p.whole !== undefined) this.wear(p.whole);
    const x = (this.lx = p.tiltX || 0),
      z = (this.lz = p.tiltZ || 0);
    this.ll = p.tilt ?? hypot(x, z);
    this.fallen = !!p.r && !p.r.alive;
    this.wx = p.r?.tiltX || 0;
    this.wz = p.r?.tiltZ || 0;
    this.lay();
  }
  ground(gx = 0, gz = 0, h = 0, drags = 0) {
    const g = hypot(gx, gz),
      k = g > 1e-4 ? (-Math.atan(g) / g) * clamp(1 - h * 5) : 0;
    this.gx = gx * k;
    this.gz = gz * k;
    this.room = ROOM.most + (ROOM.drags - ROOM.most) * clamp(drags) + min(ROOM.high - ROOM.most, h * ROOM.air);
  }
  clear(land) {
    const T = this.tilted,
      s = this.root.scale.x,
      at = this.root.position;
    let deep = 0;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      RIM.set(cos(a) * 0.147, 0.066, sin(a) * 0.147).multiply(this.body.scale).applyQuaternion(T.quaternion).add(T.position).multiplyScalar(s).add(at); // prettier-ignore
      deep = max(deep, land.y(RIM.x, RIM.z) - RIM.y);
    }
    T.position.y += min(deep, 0.08) / s;
  }
  stand(k = -1, x = 0, z = 0, dazed = false, near = 0) {
    this.k = k;
    this.near = near;
    this.stun = dazed && k >= 0;
    const l = hypot(x, z);
    if (l > 1e-4) (this.sx = x / l), (this.sz = z / l);
  }
  /** the lean: what the simulation and the stick say, at once. Standing firm it holds the wobble still, and on top of it comes the sway of one
   *  who is losing its stand */
  lay() {
    let x = this.lx,
      z = this.lz,
      k = this.ll;
    const l = hypot(x, z),
      show = abs(this.bear) * this.close,
      far = max(this.loose * SWAY.loose[0], this.daze * SWAY.dazed[0]) * (1 - 0.75 * show),
      T = this.tilted;
    if (l > 1e-5) (x *= k / l), (z *= k / l);
    x += cos(this.phase) * far - this.wx * 0.7 * this.firm;
    z += sin(this.phase) * far - this.wz * 0.7 * this.firm;
    if (show > 0) {
      // along the line to the other one the pose takes over, across it stays what it is
      const to = x * this.sx + z * this.sz,
        by = ((this.bear > 0 ? POSE.dive : -POSE.bare) - to) * show;
      x += this.sx * by;
      z += this.sz * by;
    }
    k = hypot(x, z);
    // out of the round it falls over, as far as it likes
    if (!this.fallen) {
      // little leans are what they are, large ones come softly up against the room there is
      const to = this.room * Math.tanh(k / this.room);
      if (k > 1e-5) (x *= to / k), (z *= to / k);
      x += this.gx;
      z += this.gz;
      k = hypot(x, z);
    }
    if (k > 1e-5) T.quaternion.setFromAxisAngle(AXIS.set(z / k, 0, -x / k), k);
    else T.quaternion.identity();
    // the rim stays off the floor, and the foot goes the other way round
    T.position.set(-cos(this.phase) * far * 0.05, 0, -sin(this.phase) * far * 0.05); // prettier-ignore
  }
  /** from what we were told to what is drawn: quick, but it does not flicker */
  settle(dt) {
    const k = this.k,
      on = k >= 0 && !this.bits,
      to = (now, v, up, down) => now + (v - now) * (1 - exp(-dt * (v > now ? up : down)));
    this.daze = to(this.daze, on && this.stun ? 1 : 0, 40, 14);
    this.firm = to(this.firm, on && !this.stun ? soft(0.4, 0.6, k) : 0, 16, 18);
    this.loose = to(this.loose, on ? (this.stun ? 1 : 1 - soft(0.14, 0.34, k)) : 0, 13, 9);
    // which way it bears itself: quick, so that it is there before they meet. Between firm and off balance there is no pose
    this.bear +=
      ((on ? (this.stun ? -1 : soft(0.52, 0.7, k) - (1 - soft(0.26, 0.42, k))) : 0) - this.bear) * (1 - exp(-dt * 24));
    this.close = to(this.close, on ? this.near : 0, 26, 9);
    const d = this.daze;
    this.phase = round(this.phase + (SWAY.loose[1] * (1 - d) + SWAY.dazed[1] * d) * TAU * dt);
    // the arms fly out and row
    this.outv += (((this.loose > 0.4 ? 1 : 0) - this.out) * 700 - this.outv * 30) * dt;
    this.out = clamp(this.out + this.outv * dt, 0, 1.3);
    this.arms.forEach((m, i) => {
      const e = i ? -1 : 1;
      m.visible = this.out > 0.03 && !this.gone;
      m.scale.setScalar(this.out || 1);
      m.rotation.set(0.25 * cos(this.t * 17 + i * 2.4), 0, e * (1.85 + 0.42 * sin(this.t * 17 + i * 2.4)));
    });
    this.lay();
  }
  flash(k = 1, colour = '#fff6e0') {
    this.fl = max(this.fl, k);
    COL.set(colour);
    this.skin.u.uFlash.value.set(COL.r, COL.g, COL.b, this.fl);
    if (k > 0.25) this.hurt = max(this.hurt, 0.16 + k * 0.3);
  }
  land(k = 1) {
    this.sqv -= 7 * clamp(k);
  }
  puff(k) {
    this.toBig = k;
  }
  mood(name = '') {
    this.own = name;
  }
  react(what = '', dir) {
    this.act = REACT[what] ? what : '';
    this.since = 0;
    const x = dir?.x || 0,
      z = dir?.z || 0,
      l = hypot(x, z) || 1;
    this.dx = x / l;
    this.dz = z / l;
    if (what === 'took') this.sqv -= 4;
  }
  wear(whole = 1) {
    let step = 0;
    while (step < 3 && whole < STEPS[step + 1][0]) step++;
    if (step === this.step) return;
    const cut = this.skin.u.uCut.value,
      n = this.is.crown === 'ring' || this.is.crown === 'saw' ? 0 : this.turns;
    CHIPS.forEach(([a0, deep, at], i) => {
      // out of an arm, never out of the gap between two
      const a = n ? PI / 2 + (((i + 1) % n) * TAU) / n + (i >= n ? 0.3 : -0.12) : a0;
      cut[i].set(cos(a), sin(a), step >= at ? 0.15 - deep - 0.008 * step : 9);
    });
    if (step > this.step && this.step >= 0) this.crookv += 7; // a piece breaks out: the crown jumps
    this.step = step;
  }
  /** the creature has jumped out */
  empty(on = true) {
    this.gone = on;
    this.parts.core.geometry = on ? seatGeometry() : coreGeometry(this.is.core, this.is.topper);
  }
  /** alive while it stands still. It goes on for a moment after it was switched off, until the head is back */
  idle(on = true) {
    if (on) this.life ||= new Idle();
    else this.life?.rest();
    this.alive = on;
  }
  /** something new on it: it looks there at once. up: on its head, else below */
  glance(up) {
    this.life?.glance(up);
  }
  look(x = 0, y = 0) {
    this.gaze[2] = x;
    this.gaze[3] = y;
  }
  explode(dir) {
    const x = dir?.x || 0,
      z = dir?.z || 0,
      l = hypot(x, z) || 1;
    // up, all of them, as if they enjoyed it. Each its own way: the crown sails highest, the creature turns a somersault
    this.bits = PARTS.map((slot) => {
      const [turn, out, up, spin, flips, big] = FLY[slot],
        c = cos(turn),
        s = sin(turn),
        m = this.parts[slot];
      m.visible = true;
      return {
        m,
        slot,
        v: [((x * c - z * s) / l) * out, up, ((z * c + x * s) / l) * out],
        a: m.rotation.y,
        spin,
        flip: 0,
        flips: flips * TAU,
        rate: (flips * TAU * FALL) / (2 * up),
        big,
        low: LOW[slot],
        hops: 0,
      };
    });
    this.sweep.visible = false;
    this.tilted.quaternion.identity();
    this.act = '';
    this.long = 0;
    this.fast = false;
    this.stand();
    this.firm = this.loose = this.daze = this.out = this.outv = this.near = this.close = this.bear = 0;
    this.arms.forEach((m) => (m.visible = false));
    this.tilted.position.set(0, 0, 0);
  }
  whole() {
    this.bits = null;
    for (const slot of PARTS) {
      const m = this.parts[slot];
      m.visible = true;
      m.position.set(0, 0, 0);
      m.rotation.set(0, 0, 0);
      m.scale.setScalar(1);
    }
    this.gx = this.gz = 0;
    this.room = ROOM.most;
    this.stand();
    this.sx = this.sz = this.hx = this.hz = 0;
    this.firm = this.loose = this.daze = this.out = this.outv = this.near = this.close = this.bear = 0;
    this.lx = this.lz = this.ll = this.wx = this.wz = 0;
    this.fallen = false;
    this.act = '';
    this.since = 0;
    this.dx = this.dz = 0;
    this.head.fill(0);
    this.headv.fill(0);
    this.wear(1);
    this.crook = this.crookv = 0;
    this.long = 0;
    this.fast = false;
    this.sweep.visible = false;
    this.parts.crown.rotation.x = this.sweep.rotation.x = 0;
    this.parts.crown.position.y = this.sweep.position.y = 0;
    this.arms.forEach((m) => (m.visible = false));
    this.tilted.quaternion.identity();
    this.tilted.position.set(0, 0, 0);
    this.sq = this.sqv = this.big = this.toBig = 0;
    this.body.scale.set(1, 1, 1);
    this.spin = 0;
    this.moved = false;
  }
  update(dt) {
    dt = min(dt, 0.05);
    this.t += dt;
    const u = this.skin.u,
      spin = clamp(this.spin),
      t = this.t;
    // ---- turning. Nobody's eye, and no screen, can follow teeth this fast: past a fifth of a tooth per picture a wheel seems to stand
    // still or run backwards. So the drawn speed stays under that, and what is lost in speed comes back as strokes
    if (spin <= 0.001) this.shown = this.angle;
    else if (this.moved && !this.bits) {
      const most = (0.2 * TAU * 60) / this.turns,
        k = this.long;
      this.shown = round(
        this.shown +
          (min(most, 4 + spin * 60) * (1 - k) + min(22, (0.16 * TAU * 60) / this.strokes) * (0.55 + 0.45 * spin) * k) *
            dt,
      );
    }
    this.moved = false;
    if (!this.bits) this.settle(dt);
    // teeth or strokes: one or the other. Two borders, so that it never dithers between them
    if (this.bits || spin < 0.2) this.fast = false;
    else if (spin > 0.26) this.fast = true;
    const long = this.bits ? 0 : (this.long = clamp(this.long + (this.fast ? dt : -dt) * 11));
    if (!this.bits) {
      this.sweep.visible = long > 0.02 || this.fresh;
      this.sweep.castShadow = long > 0.7 || this.fresh;
      u.uSweep.value.x = long;
      u.uSweep.value.z = 0.075 * soft(0.3, 1, long);
      this.parts.crown.visible = long < 0.985;
      this.sweep.rotation.y =
        this.parts.crown.rotation.y =
        this.parts.weight.rotation.y =
        this.parts.tip.rotation.y =
          this.shown;
      // ---- damage: the crown sits crooked, and so it wobbles as it turns
      this.crookv += ((STEPS[this.step][1] * (1 - 0.6 * this.firm) - this.crook) * 260 - this.crookv * 13) * dt;
      this.crook = clamp(this.crook + this.crookv * dt, -0.1, 0.3);
      this.parts.crown.rotation.x = this.sweep.rotation.x = this.crook;
      this.parts.crown.position.y = this.sweep.position.y = abs(this.crook) * 0.05;
      // ---- the creature keeps looking at you while everything under it whirls
      let at = this.shown;
      const free = soft(0.03, 0.16, spin);
      if (free > 0 && this.facing !== false) {
        let to = this.facing;
        if (to === true) {
          this.root.updateWorldMatrix(true, false);
          EYE.setFromMatrixPosition(this.R.cam.matrixWorld).applyMatrix4(INV.copy(this.root.matrixWorld).invert());
          to = atan2(EYE.x, EYE.z);
        }
        at += round(to + sin(t * 2.3) * 0.16 - at) * free;
      }
      this.yaw = free > 0 ? this.yaw + round(at - this.yaw) * (1 - exp(-dt * (free > 0.9 ? 9 : 24))) : at;
      this.life?.update(dt, this.gaze[2], this.gaze[3]);
      if (this.life && !this.alive) this.life.rest();
      this.nod(dt, spin);
    } else this.fly(dt);
    // ---- squash and swell: a stiff spring
    this.sqv += (-this.sq * 420 - this.sqv * 17) * dt;
    this.sq = clamp(this.sq + this.sqv * dt, -0.42, 0.3);
    this.big += (this.toBig - this.big) * (1 - exp(-dt * 16));
    const b = 1 + this.big * 0.5,
      q0 = this.sq - 0.09 * this.firm; // firm: low and wide
    this.body.scale.set(b * (1 - q0 * 0.55), b * (1 + q0), b * (1 - q0 * 0.55));
    // ---- flash
    if (this.fl > 0) {
      this.fl = max(0, this.fl - dt * 7);
      u.uFlash.value.w = this.fl > 0.02 ? min(1, this.fl * 1.15) : 0;
    }
    // ---- the face
    this.hurt = max(0, this.hurt - dt);
    const mood = this.act ? this.act : this.hurt > 0 ? 'hurt' : this.own || (this.alive && this.life.glad ? 'happy' : this.daze > 0.5 ? 'dizzy' : this.loose > 0.5 ? 'loose' : this.firm > 0.5 ? 'firm' : this.bits ? (this.bits[1].hops ? 'dizzy' : 'happy') : spin > 0.5 ? 'fierce' : spin > 0.22 || spin <= 0.001 ? 'calm' : 'spent'), // prettier-ignore
      M = MOODS[mood] || MOODS.calm,
      e = this.eye,
      // open or shut and nothing between: half a blink looks like a dirty look
      q =
        abs(M[0] - e[0]) > 0.3
          ? 1
          : 1 - exp(-dt * (mood === 'hurt' || this.act || mood === 'dizzy' ? 60 : mood === 'loose' ? 30 : 14));
    for (let i = 0; i < 6; i++)
      e[i] =
        i > 3
          ? M[i]
          : e[i] +
            (M[i] +
              (i < 2 && mood !== 'dizzy' && mood !== 'loose' && mood !== 'happy' && mood !== 'spent'
                ? this.rest[i]
                : 0) -
              e[i]) *
              q;
    const w = t % (mood === 'sleepy' ? 2.1 : 3.9),
      blink =
        mood === 'sleepy'
          ? w < 0.5
            ? sin(w * TAU)
            : 0
          : (this.alive ? this.life.shut : w < 0.12) && (mood === 'calm' || mood === 'fierce' || mood === 'firm')
            ? 1
            : 0;
    u.uEye.value.set(e[0] + (1.02 - e[0]) * blink, e[1] * (1 - blink), e[2], e[3]);
    browOf(u, e, this.unit);
    const g = this.gaze;
    const [gx, gy] = this.alive ? [this.life.gx, this.life.gy] : [g[2], g[3]];
    g[0] += (gx * 0.3 + sin(t * 0.7) * 0.05 - g[0]) * q;
    g[1] += (gy * 0.3 + sin(t * 0.53) * 0.04 - g[1]) * q;
    u.uEye2.value.set(g[0], g[1], blink > 0.5 ? -0.5 : e[4], e[5]);
  }
  /** the head: it answers to a blow, dealt or taken, with all of itself. Six springs */
  nod(dt, spin) {
    this.since += dt;
    // who is dazed says ouch only for a moment
    if (this.act && (this.since > REACT[this.act][6] || (this.act === 'took' && this.daze > 0.5 && this.since > 0.15)))
      this.act = '';
    const what =
        this.act ||
        (this.daze > 0.5
          ? 'dazed'
          : this.loose > 0.5
            ? 'loose'
            : this.firm > 0.5
              ? 'firm'
              : this.own === 'spent' || (spin > 0.001 && spin <= 0.22 && !this.own)
                ? 'spent'
                : ''),
      A = REACT[what],
      h = this.head,
      v = this.headv,
      n = dt > 0.02 ? 4 : 2;
    for (let k = 0; k < n; k++)
      for (let i = 0; i < 6; i++) {
        v[i] += ((A[i] - h[i]) * 900 - v[i] * 36) * (dt / n);
        h[i] += (v[i] * dt) / n;
      }
    const m = this.parts.core,
      t = this.t,
      shake = A[7] * sin(t * 71) * 0.0035,
      // tired: it sways, and has no direction but down
      stands = what === 'firm' || what === 'loose',
      // dazed: it lolls round after the toy
      tx = what === 'spent' ? sin(this.yaw) : what === 'dazed' ? cos(this.phase - 0.9) : stands ? this.sx : this.dx,
      tz = what === 'spent' ? cos(this.yaw) : what === 'dazed' ? sin(this.phase - 0.9) : stands ? this.sz : this.dz,
      turn = 1 - exp(-dt * 40),
      x = (this.hx += (tx - this.hx) * turn),
      z = (this.hz += (tz - this.hz) * turn),
      lean = h[2] + (what === 'spent' ? sin(t * 5) * 0.1 : 0),
      // wider than tall, and back: it breathes
      wide = h[4] - (this.alive ? this.life.air * 0.022 : 0);
    m.scale.set((1 + h[3]) * (1 + wide * 0.5), (1 + h[3]) * (1 - wide), (1 + h[3]) * (1 + wide * 0.5));
    // it bends at the neck
    m.quaternion.setFromAxisAngle(AXIS.set(z, 0, -x).normalize(), lean * min(1, hypot(x, z)));
    const l = this.act ? null : this.life;
    m.quaternion.multiply(Q.setFromAxisAngle(UP, this.yaw + (l ? l.yaw : 0) + (what === 'spent' ? sin(t * 3.1) * 0.2 : 0)));
    if (l) m.quaternion.multiply(Q.setFromEuler(TILT.set(l.nod, 0, l.roll)));
    FACE.set(0, NECK * m.scale.y, 0).applyQuaternion(m.quaternion);
    m.position.set(x * h[0] + z * shake - FACE.x, h[1] + NECK - FACE.y, z * h[0] - x * shake - FACE.z);
    this.open(h[5]);
  }
  /** its mouth, 0..1 */
  open(k) {
    const m = this.mouth;
    k = clamp(k, 0, 1.15);
    m.visible = !this.gone && (this.jaw || k > 0.12);
    this.skin.u.uOpen.value = +(m.visible && !this.jaw);
    if (this.jaw) m.rotation.x = k * this.jaw;
    else m.scale.setScalar(0.45 + 0.55 * k);
  }
  /** the parts in the air. Up there each one turns its best side to the camera, and comes down flat */
  fly(dt) {
    this.root.updateWorldMatrix(true, false);
    EYE.setFromMatrixPosition(this.R.cam.matrixWorld).applyMatrix4(INV.copy(this.root.matrixWorld).invert());
    for (const b of this.bits) {
      const p = b.m.position,
        v = b.v;
      if (b.hops < 3) {
        v[1] -= FALL * dt;
        p.x += v[0] * dt;
        p.y += v[1] * dt;
        p.z += v[2] * dt;
        b.a += b.spin * dt;
        b.flip = min(b.flips, b.flip + b.rate * dt);
        if (p.y < -b.low && v[1] < 0) {
          p.y = -b.low;
          b.hops++;
          b.flip = b.flips;
          v[1] *= b.hops < 3 ? -0.4 : 0;
          v[0] *= 0.5;
          v[2] *= 0.5;
          b.spin *= 0.4;
        }
      }
      const high = soft(0, 0.3, p.y + b.low),
        l = hypot(EYE.x - p.x, EYE.z - p.z) || 1;
      FACE.set((EYE.x - p.x) / l, 0, (EYE.z - p.z) / l);
      // tipped towards the camera, so that you see the crown from above and not its edge
      b.m.quaternion.setFromAxisAngle(AXIS.set(FACE.z, 0, -FACE.x), b.slot === 'core' ? -b.flip : 0.85 * high + b.flip);
      b.m.quaternion.multiply(
        Q.setFromAxisAngle(
          UP,
          b.slot === 'core' ? atan2(FACE.x, FACE.z) + (b.hops > 1 ? sin(this.t * 4) * 0.3 : 0) : b.a,
        ),
      );
      b.m.scale.setScalar(1 + b.big * high);
      if (b.slot === 'core') this.open(b.hops ? 0.35 : 1);
    }
  }
  /** what fx may want: where the face is */
  get face() {
    return this.parts.core;
  }
  dispose() {
    this.root.removeFromParent();
    this.skin.dispose(); // shapes are shared, they stay
  }
}
/** the looks, each on the thing that shows it best */
const PLAIN = { a: '#f2552c', b: '#fff1d6', c: '#3f4bd1' },
  LOOKS = {
    topper: topperGeometry,
    finish: buttonGeometry,
    pattern: () => discGeometry(FLAG.pattern),
    sticker: () => discGeometry(FLAG.stick),
  };
/** one part alone, its middle at 0,0,0. Its paint is group.userData.skin */
export function part(R, slot, id, paint) {
  const g = new THREE.Group(),
    core = slot === 'core' ? id : 'cat',
    look = LOOKS[slot],
    skin = new Skin(look ? { ...PLAIN, ...paint, pattern: 'plain', sticker: 'none', finish: 'clay', [slot]: id } : paint || FACTORY[slot]?.[id] || blank().paint, core), // prettier-ignore
    geo = look ? look(id) : partGeometry(slot, id),
    m = new THREE.Mesh(geo, slot === 'core' ? skin.fur(HEADS[id]) : skin.solid),
    b = geo.boundingBox;
  if (slot === 'crown') skin.set(paint || FACTORY[slot][id] || blank().paint, core, id);
  if (slot === 'sticker') skin.u.uStick.value.set(0, 0, 1, 0), (skin.u.uStick2.value.x = 1 / 0.72); // as large as the disc
  if (slot === 'core') {
    const h = HEADS[id] || HEADS.cat;
    skin.u.uPupil.value.set(...h.pupil);
    skin.u.uEye.value.set(h.rest[0], h.rest[1], 0, 1);
  }
  m.castShadow = true;
  m.position.set(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, -(b.min.z + b.max.z) / 2);
  g.add(m);
  g.userData.skin = skin;
  g.userData.dispose = () => (g.removeFromParent(), skin.dispose());
  return g;
}
// ---------------------------------------------------------------- small pictures
const kept = new Map(),
  MOST = 420;
/** a canvas of your own with a copy of the kept picture in it, so it can be put into the page more than once */
function copy(key, make) {
  let c = kept.get(key);
  if (!c) c = make();
  kept.delete(key);
  kept.set(key, c);
  if (kept.size > MOST) kept.delete(kept.keys().next().value);
  const o = document.createElement('canvas');
  o.width = c.width;
  o.height = c.height;
  o.getContext('2d').drawImage(c, 0, 0);
  return o;
}
let model = null;
export const thumb = (R, ripper, px = 160) =>
  copy(
    `${px} ${ripper.core} ${ripper.crown} ${ripper.weight} ${ripper.tip} ${Object.values(ripper.paint || {}).join()}`,
    () => {
      model ||= new RipperMesh(R, ripper);
      model.sweep.visible = model.fresh = false;
      model.set(ripper);
      model.t = 1;
      model.pose({ angle: 0, spin: 0 });
      for (let i = 0; i < 12; i++) model.update(0.05);
      const at = { middle: [0, 0.083, 0], radius: 0.166 };
      return shoot(R, model.root, { px, turn: 0.42, pitch: 0.58, ...(TOPS[ripper.paint?.topper] ? fit(model.root, 0.42, 0.58, 0.166) : at) }); // prettier-ignore
    },
  );
/** the toy alone, nobody sits in it: the signs of the ranked leagues (net/leagues.js) */
export const shellThumb = (R, ripper, px = 160) =>
  copy(`${px} shell ${ripper.crown} ${ripper.weight} ${ripper.tip} ${Object.values(ripper.paint || {}).join()}`, () => {
    model ||= new RipperMesh(R, ripper);
    model.sweep.visible = model.fresh = false;
    model.set(ripper);
    model.empty(true);
    model.t = 1;
    model.pose({ angle: 0, spin: 0 });
    for (let i = 0; i < 12; i++) model.update(0.05);
    const c = shoot(R, model.root, { px, turn: 0.42, pitch: 0.92, ...fit(model.root, 0.42, 0.92, 0.1) });
    model.empty(false);
    return c;
  });
const VIEW = { crown: [0.3, 0.82], core: [0.4, 0.36], weight: [0.3, 0.72], tip: [0.3, 0.12], cord: [-0.32, 0.12], topper: [0.42, 0.3], finish: [0.3, 0.85] }; // prettier-ignore
/** where to look and how wide, so that gills, wings and balls are all in the picture */
const fit = (g, turn, pitch, least) => {
  const a = [cos(turn), 0, -sin(turn)],
    b = [-sin(turn) * sin(pitch), cos(pitch), -cos(turn) * sin(pitch)],
    box = [9, -9, 9, -9];
  g.updateMatrixWorld(true);
  g.traverse((m) => {
    if (!m.isMesh || !m.visible) return;
    const p = m.geometry.attributes.position,
      M = m.matrixWorld;
    for (let i = 0; i < p.count; i++) {
      AXIS.fromBufferAttribute(p, i).applyMatrix4(M).sub(FACE.setFromMatrixPosition(g.matrixWorld));
      const u = AXIS.x * a[0] + AXIS.z * a[2],
        v = AXIS.x * b[0] + AXIS.y * b[1] + AXIS.z * b[2];
      box[0] = min(box[0], u);
      box[1] = max(box[1], u);
      box[2] = min(box[2], v);
      box[3] = max(box[3], v);
    }
  });
  const u = (box[0] + box[1]) / 2,
    v = (box[2] + box[3]) / 2;
  return { middle: a.map((q, i) => q * u + b[i] * v), radius: max(least, (box[1] - box[0]) * 0.54, (box[3] - box[2]) * 0.54) }; // prettier-ignore
};
/** what is only a drawing needs no camera */
function flat(slot, id, px, { dark, paint }) {
  const cv = document.createElement('canvas'),
    x = cv.getContext('2d'),
    { a, b, c } = { ...PLAIN, ...paint },
    [low, mid, high] = ['#2a2156', '#3a2f70', '#493c84'];
  cv.width = cv.height = px;
  if (slot === 'pattern') {
    // a round piece of it with a pale rim
    x.arc(px / 2, px / 2, px * 0.49, 0, TAU);
    x.fillStyle = dark ? low : '#fff1d6';
    x.fill();
    x.beginPath();
    x.arc(px / 2, px / 2, px * 0.45, 0, TAU);
    x.clip();
    drawPattern(x, id, px, dark ? { a: low, b: high, c: mid, d: '#33296a' } : { a, b, c });
    return cv;
  }
  const o = ART[id];
  if (!o) return cv;
  x.translate(px / 2, px / 2);
  x.scale(px / 212, px / 212);
  x.lineJoin = 'round';
  x.lineWidth = 34;
  const [C, P, I] = [o.c, o.p, o.i].map((d) => d && new Path2D(d));
  x.strokeStyle = dark ? low : '#fff1d6';
  for (const q of [C, P]) if (q) x.stroke(q);
  for (const [q, f, g] of [[C, c, mid], [P, '#fff1d6', low], [I, '#241d52', low]]) if (q) (x.fillStyle = dark ? g : f), x.fill(q); // prettier-ignore
  return cv;
}
let thumbPart = null;
export const partThumb = (R, slot, id, px = 120, o = {}) =>
  copy(`${px} ${slot} ${id} ${o.dark ? 'dark' : Object.values(o.paint || {}).join()}`, () => {
    if (slot === 'sticker' || slot === 'pattern') return flat(slot, id, px, o);
    if (!thumbPart) {
      const g = new THREE.Group(),
        skin = new Skin(PLAIN, 'cat'),
        m = new THREE.Mesh(undefined, skin.solid);
      m.castShadow = true;
      g.add(m);
      thumbPart = { g, skin, m };
    }
    const { g, skin, m } = thumbPart,
      core = slot === 'core' ? id : 'cat',
      look = LOOKS[slot],
      p = look
        ? { ...PLAIN, ...o.paint, pattern: 'plain', sticker: 'none', finish: 'clay', [slot]: id }
        : o.paint || FACTORY[slot]?.[id] || blank().paint,
      geo = look ? look(id) : partGeometry(slot, id),
      b = geo.boundingBox;
    skin.set(p, core, slot === 'crown' ? id : 'trio');
    if (slot === 'core') {
      const h = HEADS[id] || HEADS.cat;
      skin.u.uPupil.value.set(...h.pupil);
      skin.u.uEye.value.set(h.rest[0], h.rest[1], 0, 1);
    }
    m.geometry = geo;
    m.material = slot === 'core' ? skin.fur(HEADS[id]) : skin.solid;
    m.position.set(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, -(b.min.z + b.max.z) / 2);
    const [turn, tilt] = VIEW[slot],
      pitch = tilt + (id === 'marigold' ? 0.5 : 0), // it lies on its back: its face looks up
      s = { crown: 0.156, weight: 0.133, core: 0.093, tip: 0.045, cord: 0.137, finish: 0.15, topper: 0.03 }[slot];
    const view = slot === 'core' || slot === 'topper' ? fit(g, turn, pitch, s) : { middle: [0, 0, 0], radius: s };
    return shoot(R, g, { px, turn, pitch, ...view, dark: o.dark });
  });
