// The people round the bowl. Two Big Rippers who live every second of it, and a few who came to watch.
//
//   const p = new BigRipper({ person, seat, colour, launcher });  group.add(p.root)
//   p.ready()  p.pull(k)  p.rip()  p.hit(k)  p.hurt(k)  p.near()  p.lock(on)
//   p.joy()  p.sorry()            the round or the match is over: their own way to cheer, or to take it (cheers.js). It goes on until p.ready()
//   p.turn(at, now)               all of them towards a point, the camera for example. p.calm(): the cheering is over, they stand there and shine
//   p.update(dt, me, them)        me, them: { x, y, z } the two Lil Rippers
//   p.hand(out)                   where a Lil Ripper hangs before it is let go
//   new Watcher({ person, x, z, crouch, colour, likes })     likes: the seat they are for
//     w.gasp(k)  w.happy(k)  w.lock(on)  w.last()  w.leap()  w.grab(k)      during the fight, on the spot
//     w.joy(i)  w.hug(side)  w.put(x, z, yaw)                                 after it, on their feet
//
// Everything is in the bowl's coordinates: the bodies stand in the bowl's own group. The moves are poses in the words of anim/pose.js,
// mixed here from what happens, and handed to the engine's animator as one endless feeling: it does the weight, the feet and the breath.
// Nothing here jumps: update() says where the body wants to be, the Flow takes it there, hips first, hands after them, a little too far and
// back. So a reaction is only two or three poses and the second each of them begins (YES, OW ... and act()).
import { THREE } from '../../render.js';
import { Actor } from '../../anim/actor.js';
import { EMOTES, IDLES, WAYS } from '../../anim/poses.js';
import { pose, mixPose, mirror, C, NC, GROUP, STAND as UPRIGHT } from '../../anim/pose.js';
import { sew } from '../folk/wears.js';
import { whole, wayOf } from './who.js';
import { heightOf } from '../../net/cast.js';
import { BOWL, STAND } from '../words.js';
import { Face, friendly } from './faces.js';
import { Shade } from './shade.js';
import { crate } from '../arena/bowl.js';
import { CHEERS, FRIENDS, hug, lossOf } from './cheers.js';
const { sin, cos, max, min, exp, hypot, atan2 } = Math,
  RAD = Math.PI / 180,
  clamp = (v, a = 0, b = 1) => min(b, max(a, v)),
  ease = (t) => ((t = clamp(t)), t * t * (3 - 2 * t));
const grip = { curl: 0.92, point: 0.85, thumb: 0.6 },
  fist = { curl: 1, point: 1, thumb: 0.7 };
/** how a body gets from one pose to the next: a spring for every number. Hips lead, arms and fingers follow, feet never swing */
const LAG = { hips: 1.06, chest: 1, head: 0.86, L: 0.84, R: 0.9, footL: 1.25, footR: 1.25 },
  RATE = Float64Array.from(GROUP, (g) => LAG[g] * 2 * Math.PI),
  DAMP = Float64Array.from(GROUP, (g) => (g.startsWith('foot') ? 1 : g === 'head' ? 0.85 : 0.68));
class Flow {
  constructor() {
    this.x = new Float64Array(NC);
    this.v = new Float64Array(NC);
    this.g = new Float64Array(NC); // where it is pulled to: p, a moment late, so that no limb starts with a jerk
    this.cold = true;
  }
  /** this is where it is now, and it stands still */
  set(p) {
    this.x.set(p);
    this.g.set(p);
    this.v.fill(0);
    this.cold = false;
  }
  /** towards p. hz: how quickly, 3 is at ease, 8 a start */
  to(p, dt, hz) {
    if (this.cold) this.set(p);
    const n = Math.ceil(dt * 120),
      h = dt / n,
      { x, v, g } = this;
    for (let i = 0; i < NC; i++) {
      const w = RATE[i] * hz,
        d = 2 * DAMP[i] * w,
        e = 1 - exp(-w * h);
      for (let k = 0; k < n; k++) {
        g[i] += (p[i] - g[i]) * e;
        v[i] += (w * w * (g[i] - x[i]) - d * v[i]) * h;
        x[i] += v[i] * h;
      }
    }
    return x;
  }
}
/** which pose of a reaction it is, t seconds in */
const step = (keys, t) => {
  let p = keys[0][1];
  for (const [at, q] of keys) if (t >= at) p = q;
  return p;
};
/** the launcher out over the edge in one hand, the other on the cord. It stays at this height until it is empty: only the body winds up */
const SET = pose({
  hips: { down: 8, fwd: 4, tilt: 12, turn: -14 },
  chest: { bend: 8, turn: -10 },
  L: { shrug: 2, push: 12, fwd: 65, out: 22, twist: 4, elbow: 36, palm: 24, wrist: 2, ...grip },
  R: { shrug: 2, push: 10, fwd: 50, out: -6, twist: 40, elbow: 76, palm: 10, wrist: 0, ...grip },
  footL: { out: 14, fwd: 20, turn: 4, knee: 8 },
  footR: { out: 17, fwd: -18, turn: 36, knee: 12 },
});
/** drawn like a bow: the weight on the back leg, the elbow high behind, the cord tight */
const TIGHT = pose({
  hips: { down: 17, fwd: -11, tilt: 15, turn: -34, lean: -4 },
  chest: { bend: 6, turn: -22, lean: -4 },
  head: { tilt: 4 },
  L: { shrug: 8, push: 16, fwd: 69, out: 61, twist: 0, elbow: 27, palm: 24, wrist: 4, ...grip },
  R: { shrug: 12, push: -12, fwd: 14, out: 83, twist: 20, elbow: 118, palm: 0, wrist: 8, ...grip },
  footL: { out: 14, fwd: 28, turn: 4, knee: 6, heel: -10 },
  footR: { out: 18, fwd: -26, turn: 54, knee: 24 },
});
/** the pull: the hips go through onto the front leg, one line from the back toes to the launcher, the cord flies up behind */
const RIPPED = pose({
  hips: { down: 15, fwd: 15, tilt: 17, turn: -36, lean: 3 },
  chest: { bend: 0, turn: -38, lean: -4 },
  head: { down: -4, tilt: -4 },
  L: { shrug: 6, push: 18, fwd: 64, out: 72, twist: 0, elbow: 12, palm: 24, wrist: -4, ...grip },
  R: { shrug: 16, push: -18, fwd: -30, out: 97, twist: -6, elbow: 18, palm: 0, wrist: -14, ...grip },
  footL: { out: 14, fwd: 28, turn: 4, knee: 14 },
  footR: { out: 16, fwd: -32, turn: 34, heel: 48 },
});
/** and further still, while the arm swings out */
const THROUGH = pose(
  {
    hips: { down: 13, fwd: 18, tilt: 20, turn: -40, lean: 4 },
    chest: { bend: -3, turn: -44, lean: -6 },
    L: { push: 14, fwd: 62, out: 74, elbow: 22 },
    R: { shrug: 18, push: -20, fwd: -36, out: 112, elbow: 30, wrist: 10 },
  },
  RIPPED,
);
/** what is left of it */
const AFTER = pose({
  hips: { down: 11, fwd: 9, tilt: 14, turn: -14, lean: 2 },
  chest: { bend: 9, turn: -8 },
  L: { shrug: 2, push: 8, fwd: 38, out: 24, twist: 16, elbow: 70, palm: 16, ...grip },
  R: { shrug: 4, push: -4, fwd: -8, out: 38, twist: 16, elbow: 84, ...grip },
  footL: { out: 17, fwd: 22, turn: 8, knee: 14 },
  footR: { out: 17, fwd: -18, turn: 30, knee: 8, heel: 24 },
});
/** three ways to follow a fight. Everybody has one of them. The hands stay with the body: out over the bowl they come into the picture alone */
const FOLLOW = [
  // fists up, on the toes
  pose({
    hips: { down: 9, fwd: 4, tilt: 14, turn: -8 },
    chest: { bend: 11, turn: 4 },
    L: { shrug: 4, push: 4, fwd: 24, out: 16, twist: 30, elbow: 112, palm: -10, ...fist },
    R: { shrug: 4, push: 6, fwd: 34, out: 15, twist: 28, elbow: 124, palm: -10, ...fist },
    footL: { out: 19, fwd: 13, turn: 10, knee: 12 },
    footR: { out: 20, fwd: -14, turn: 28, knee: 10, heel: 22 },
  }),
  // bent over the bowl, one hand on the knee, the other on the hip
  pose({
    hips: { down: 17, fwd: -6, tilt: 30, turn: 6 },
    chest: { bend: 12, turn: -6 },
    R: { shrug: 6, push: 8, fwd: 34, out: 20, twist: 26, elbow: 26, palm: 30, wrist: -26, curl: 0.35, point: 0.25, thumb: 0.1 }, // prettier-ignore
    L: { shrug: 4, push: -2, fwd: -16, out: 44, twist: 50, elbow: 92, palm: -10, wrist: 34, ...grip },
    footL: { out: 21, fwd: -8, turn: 24, knee: 14 },
    footR: { out: 21, fwd: 12, turn: 16, knee: 22 },
  }),
  // steering it with both hands, as if that helped
  pose({
    hips: { down: 11, fwd: 1, tilt: 15 },
    chest: { bend: 9 },
    arms: { shrug: 3, push: 6, fwd: 22, out: 18, twist: 12, elbow: 86, palm: -10, wrist: 0, ...fist },
    footL: { out: 21, fwd: 7, turn: 16, knee: 14 },
    footR: { out: 21, fwd: -7, turn: 24, knee: 14 },
  }),
];
/** yes! the fist goes up beside the ear, and down into the ribs with all of the body */
const YES = {
  end: 0.56,
  hz: 5,
  keys: [
    [
      0,
      pose({
        hips: { down: 3, fwd: 2, tilt: 2, turn: 8 },
        chest: { bend: -8, turn: 12 },
        head: { down: -8 },
        R: { shrug: 14, push: 4, fwd: 112, out: 34, twist: 0, elbow: 92, palm: -20, ...fist },
        L: { shrug: 4, fwd: 14, out: 26, twist: 20, elbow: 100, ...fist },
        footL: { out: 20, fwd: 10, turn: 12, knee: 8 },
        footR: { out: 20, fwd: -10, turn: 28, knee: 8, heel: 26 },
      }),
    ],
    [
      0.12,
      pose({
        hips: { down: 20, fwd: 5, tilt: 16, turn: -14 },
        chest: { bend: 14, turn: -14, lean: -5 },
        head: { down: -12, tilt: -5 },
        R: { shrug: 0, push: -12, fwd: -14, out: 26, twist: 6, elbow: 126, palm: -50, ...fist },
        L: { shrug: 4, push: 4, fwd: 22, out: 30, twist: 20, elbow: 112, ...fist },
        footL: { out: 23, fwd: 12, turn: 14, knee: 20 },
        footR: { out: 23, fwd: -10, turn: 30, knee: 18 },
      }),
    ],
  ],
};
/** ouch: thrown back onto the heel by it, shoulders at the ears, a hand to the head */
const OW = {
  end: 0.62,
  hz: 4.6,
  keys: [
    [
      0,
      pose({
        hips: { down: 5, fwd: -12, tilt: -4, turn: 6, lean: 4 },
        chest: { bend: 1, turn: 4, lean: 8 },
        head: { down: 4, tilt: 14 },
        R: { shrug: 20, push: 0, fwd: 122, out: 64, twist: 3, elbow: 116, palm: 6, wrist: 12, curl: 0.3, point: 0.2, thumb: 0.1 }, // prettier-ignore
        L: { shrug: 16, push: 8, fwd: 26, out: 24, twist: 34, elbow: 112, palm: -10, ...fist },
        footL: { out: 15, fwd: 14, heel: -26, knee: 4 },
        footR: { out: 18, fwd: -17, turn: 34, knee: 16 },
      }),
    ],
    [
      0.26,
      pose({
        hips: { down: 11, fwd: -9, tilt: 6, turn: 4, lean: 3 },
        chest: { bend: 12, turn: 4, lean: 7 },
        head: { down: 4, tilt: 13 },
        R: { shrug: 16, push: 0, fwd: 122, out: 64, twist: 3, elbow: 116, palm: 6, wrist: 12, curl: 0.3, point: 0.2, thumb: 0.1 }, // prettier-ignore
        L: { shrug: 13, push: 10, fwd: 26, out: 20, twist: 34, elbow: 114, palm: -10, ...fist },
        footL: { out: 16, fwd: 12, knee: 8 },
        footR: { out: 18, fwd: -15, turn: 34, knee: 16 },
      }),
    ],
  ],
};
/** no no no no: on the toes, all of them pulls it back from the edge */
const NEAR = {
  end: 0.66,
  hz: 4.6,
  keys: [
    [
      0,
      pose({
        hips: { up: 2, fwd: 9, tilt: 7 },
        chest: { bend: -4 },
        head: { down: -4 },
        L: { shrug: 16, push: 8, fwd: 36, out: 24, twist: 32, elbow: 124, palm: -10, ...fist },
        R: { shrug: 16, push: 0, fwd: 122, out: 64, twist: 3, elbow: 116, palm: 6, wrist: 14, curl: 0.3, point: 0.2, thumb: 0.1 }, // prettier-ignore
        footL: { out: 14, fwd: 6, turn: 10, heel: 34 },
        footR: { out: 14, fwd: -6, turn: 22, heel: 38 },
      }),
    ],
    [
      0.34,
      pose({
        hips: { down: 15, fwd: 1, tilt: 17 },
        chest: { bend: 11 },
        L: { shrug: 14, push: 10, fwd: 32, out: 18, twist: 34, elbow: 124, palm: -10, ...fist },
        R: { shrug: 14, push: 0, fwd: 122, out: 64, twist: 3, elbow: 116, palm: 6, wrist: 14, curl: 0.3, point: 0.2, thumb: 0.1 }, // prettier-ignore
        footL: { out: 18, fwd: 8, turn: 12, knee: 18 },
        footR: { out: 18, fwd: -8, turn: 26, knee: 18 },
      }),
    ],
  ],
};
/** crown to crown: behind it, with everything, from the back foot */
const PUSH = pose({
  hips: { down: 23, fwd: 13, tilt: 28, turn: -10 },
  chest: { bend: 12, turn: 2 },
  L: { shrug: 16, push: 4, fwd: 18, out: 28, twist: 30, elbow: 118, palm: -10, ...fist },
  R: { shrug: 18, push: 6, fwd: 30, out: 26, twist: 30, elbow: 124, palm: -10, ...fist },
  footL: { out: 19, fwd: 27, turn: 8, knee: 18 },
  footR: { out: 20, fwd: -32, turn: 28, knee: 6, heel: 40 },
});
/** ways to sit at the edge. on: where the hands lie. One knee up, the arm across it */
const ONE = pose({
    hips: { down: 47, fwd: -4, tilt: 12, turn: 8 },
    chest: { bend: 12, turn: -6 },
    L: { shrug: 5, push: 10, fwd: 48, out: 14, twist: 22, elbow: 40, palm: 40, wrist: 10, curl: 0.35, point: 0.25, thumb: 0.2 }, // prettier-ignore
    R: { shrug: 2, push: 2, fwd: 14, out: 14, twist: 26, elbow: 52, palm: 40, curl: 0.35, point: 0.25, thumb: 0.2 },
    footL: { out: 14, fwd: 24, turn: 12, knee: 14 },
    footR: { out: 11, fwd: -36, turn: 6, knee: 6, heel: 72 },
  }),
  SITS = [
    { at: ONE, on: { L: 'thighL', R: 'thighR' } },
    { at: mirror(ONE), on: { L: 'thighL', R: 'thighR' } },
    // on the heels, both hands on the knees
    {
      at: pose({
        hips: { down: 66, fwd: -14, tilt: 13 },
        chest: { bend: 10 },
        arms: { shrug: 3, push: 6, fwd: 32, out: 14, twist: 24, elbow: 40, palm: 40, curl: 0.3, point: 0.22, thumb: 0.2 },
        feet: { out: 12, fwd: -34, turn: 4, knee: 14, heel: 76 },
      }),
      on: { L: 'thighL', R: 'thighR' },
    },
  ];
/** done, and glad about it: a hand on the hip, chin up */
const PROUD = pose({
  hips: { down: 2, tilt: 0, turn: -10, lean: 4 },
  chest: { bend: -5, turn: 6, lean: -4 },
  head: { down: -4, tilt: 6 },
  R: { shrug: 2, push: -2, fwd: -16, out: 50, twist: 12, elbow: 96, palm: -40, wrist: -30, curl: 0.8, point: 0.7, thumb: 0.2 }, // prettier-ignore
  L: { shrug: 4, push: 4, fwd: 30, out: 26, twist: 10, elbow: 118, palm: 10, ...grip },
  footL: { out: 15, fwd: 8, turn: 14 },
  footR: { out: 16, fwd: -6, turn: 30 },
});
export const stepFor = (h) => (h < 1.3 ? clamp(1.3 - h, 0.12, 0.42) : 0);
let made = 0,
  first = 0; // how the one in seat 0 follows the fight
/** what a hand can lie on: the bone, and from its joint outwards, up and ahead */
const SPOT = { thighL: ['thighL', 0, -0.36, 0.075], thighR: ['thighR', 0, -0.36, 0.075], cheek: ['head', 0.105, 0.045, 0.05] };
/** what both kinds of people share: a body that listens to one mixed pose */
class Somebody {
  constructor({ person, colour, flat, eye, light }) {
    const p = (this.person = whole(person));
    this.tall = heightOf(p);
    this.step = flat ? 0 : stepFor(this.tall);
    this.root = new THREE.Group();
    const a = (this.a = new Actor({ look: friendly(p.look), moves: WAYS[p.id] || p.moves, hand: p.hand, id: p.id }));
    // hats and the like that the wardrobe does not have
    const { head, chest } = a.body.bones.by,
      had = [...head.children, ...chest.children];
    sew(a.body, p.wears);
    this.sewn = [...head.children, ...chest.children].filter((m) => !had.includes(m));
    this.eye = eye; // the camera, in the world
    this.face = new Face(a.body, p.look, light);
    a.hold = 0;
    a.id = 'somebody'; // the engine keeps some habits for its own player
    this.root.add(a.root);
    if (this.step) {
      this.crate = crate(this.step, colour);
      this.root.add(this.crate);
    }
    a.gy = this.step;
    a.look = new THREE.Vector3(0, 0.2, 0);
    this.o = new Float64Array(NC); // what is shown
    this.want = new Float64Array(NC); // and where it is going
    this.flow = new Flow();
    this.re = null; // the reaction that is on: { r, t, k }
    this.name = 'rip' + made++;
    this.t = Math.random() * 9;
    this.mood = null;
    this.act = null;
    this.up = 1;
    this.off = this.to = this.chin = 0;
    this.part = 0; // counts the performances
    this.clap = null; // seconds since the palms met, while they clap
    this.ease = 0; // -1: the engine may shift the weight of somebody who only stands there
    this.balance = -1; // 0: the pose itself says where the weight is. -1: the engine sees to it
    // one feeling without an end. The animator asks it for the pose of this moment
    this.on = { L: null, R: null }; // what each hand lies on: one of SPOT, or nothing
    this.held = { L: null, R: null }; // and a moment ago
    this.laid = { L: 1, R: 1 }; // and how firmly: the pose brings it there, then it settles
    EMOTES[this.name] = { clip: { end: 1e9, sample: (o, t, ask) => this.show(o, ask) }, face: 'neutral' };
  }
  show(o, ask) {
    o.set(this.o);
    if (!ask) return;
    ask.key = 'p' + this.part; // a cheer begins, or ends: the engine carries the body over into it
    if (this.balance >= 0) ask.balance = this.balance;
    ask.stance = this.ease; // the weight goes from leg to leg here, by what happens in the bowl
    if (this.act) {
      if (this.clap !== null) ask.clap(this.clap, 1, 0.1, 0.3, 4.5);
      return;
    }
    for (const g of ['L', 'R']) {
      const at = SPOT[this.on[g]];
      if (at && this.laid[g] > 0) ask.hand(g, at[0], g === 'L' ? at[1] : -at[1], at[2], at[3], this.laid[g]);
      // the fingers go up beside the face, not across it
      if (this.on[g] === 'cheek') ask.palm(g, g === 'L' ? -0.9 : 0.9, 0, -0.35, g === 'L' ? -0.12 : 0.12, 1, -0.1, clamp(this.laid[g] * 1.5, 0, 1));
    }
  }
  put(x, z, yaw) {
    const a = this.a;
    a.pos.set(x, this.step, z);
    a.yaw = yaw;
    a.face = yaw;
    a.an.reset();
    this.crate?.position.set(x, 0, z);
    if (this.crate) this.crate.rotation.y = yaw;
  }
  /** a whole little performance: { at(o, t) } from cheers.js. It has the body to itself until done() */
  play(c, t = 0) {
    this.act = c;
    this.at = t;
    this.part++;
    this.balance = -1;
    this.free = 0;
    this.re = null;
    this.on.L = this.on.R = null;
    this.launcher && (this.launcher.visible = this.cord.visible = false);
    if (!this.a.an.own) this.stool(false); // a dance needs more room than the step has. The baby stays on it
  }
  /** on the step they need to look over the edge, or on the floor. It goes down under them, and up again. now: it is there at once */
  stool(on, now) {
    this.up = on ? 1 : 0;
    if (now) this.lift(1e3);
  }
  lift(dt) {
    if (!this.crate) return;
    const full = stepFor(this.tall),
      from = this.step,
      was = from / full;
    if (was === this.up && dt < 1e3) return;
    const k = clamp(this.up > was ? min(this.up, was + dt * 4) : max(this.up, was - dt * 2.4));
    this.step = full * k;
    this.crate.visible = k > 0.02;
    this.crate.scale.y = max(k, 0.02);
    this.a.gy = this.a.pos.y = this.step;
    this.a.an.lifted(this.step - from);
  }
  done() {
    if (this.act) this.part++;
    this.act = this.re = null;
    this.stool(true);
    this.spin(0);
  }
  /** all of them, as they stand, round the spot they stand on */
  spin(turn) {
    const p = this.a.pos,
      g = this.root,
      s = sin(turn),
      c = cos(turn);
    g.rotation.y = turn;
    g.position.set(p.x - p.x * c - p.z * s, 0, p.z + p.x * s - p.z * c);
  }
  /** at: a point in the bowl's coordinates to face, or null: back to the bowl */
  turn(at, now) {
    const p = this.a.pos,
      d = at ? atan2(at.x - p.x, at.z - p.z) - this.a.yaw : 0;
    this.to = atan2(sin(d), cos(d));
    if (now) this.off = this.to;
  }
  perform(dt) {
    const o = this.o,
      q = this.act.at(o, (this.at += dt));
    this.off += (this.to - this.off) * (1 - exp(-6 * dt));
    this.spin(this.off + q.turn * this.a.an.fit.m);
    this.mood = q.face;
    this.clap = q.clap;
    // whoever is happy looks at us with the chin up, however low the rest of them goes. The others may hang the head a
    // little, never so far that the eyes look out from under the brow
    const far = q.face === 'joy' || q.face === 'glad' ? 0.1 : 0.32;
    this.chin = clamp(this.chin + (this.face.low - far) * dt * 260, 0, 34);
    o[C.head.down] -= this.chin;
    this.flow.set(o); // whatever comes next goes on from here
    this.a.look.set(0, 0.6, 0);
    this.move(dt);
  }
  /** something happened. k: how much, 0..1 */
  react(r, k = 1) {
    this.re = { r, t: 0, k: clamp(k) };
  }
  /** the reaction goes over what the body was doing. Returns how quickly to get there, 0: nothing is on */
  reacting(o, dt) {
    const q = this.re;
    if (!q) return 0;
    if ((q.t += dt) > q.r.end) return (this.re = null), 0;
    const p = step(q.r.keys, q.t),
      w = 0.7 + 0.3 * q.k;
    if (p.half) for (const i of UPPER) o[i] += (p[i] - o[i]) * w;
    else for (let i = 0; i < NC; i++) o[i] += (p[i] - o[i]) * w;
    this.on.L = this.on.R = q.r.on || null;
    return q.r.hz;
  }
  /** one of the engine's own feelings: big, pump, bail, clap, wave, bow ... */
  feel(name, secs) {
    this.a.an.act = null;
    this.a.em = null;
    this.a.emote(name, secs);
    this.free = secs;
  }
  /**
   * Turn the head to it by ourselves: during a feeling the engine only half looks. Down into the bowl the head goes half of the way and the
   * eyes the rest, or we see nothing but hair. What the pose says about the head comes on top. much: how far it turns to it at all
   */
  eyes(o, at, much = 0.85) {
    const a = this.a,
      x = at.x - a.pos.x,
      z = at.z - a.pos.z,
      s = sin(a.yaw),
      c = cos(a.yaw),
      l = x * c - z * s,
      f = x * s + z * c,
      m = a.an.fit.m,
      low = atan2(this.step + this.tall * 0.9 - at.y, max(hypot(l, f) - 0.15, 0.2)) / RAD,
      // the engine adds its own look at the same place, by 0.45: take that away again
      nod = (clamp(low * 0.42, -20, 17) - 0.45 * clamp(low, -46, 46)) / 0.75;
    o[C.head.turn] += (clamp(atan2(l, max(f, 0.05)) / RAD, -78, 78) * m - o[C.head.turn]) * much;
    o[C.head.down] += nod;
    this.gaze = -clamp(low / 50);
    a.look.copy(at);
  }
  move(dt) {
    const a = this.a;
    this.lift(dt);
    for (const g of ['L', 'R']) (this.laid[g] = this.on[g] && this.on[g] === this.held[g] ? min(1, this.laid[g] + dt * 2.5) : -0.4), (this.held[g] = this.on[g]);
    if (this.free > 0) this.free -= dt;
    else if (a.an.act?.name !== this.name) {
      a.an.act = null;
      a.an.emote(this.name, 1e9);
    }
    a.mood = this.mood || 'glad'; // ours, also while one of the engine's own feelings has the body
    a.update(dt, this.step);
    if (!this.act && this.free <= 0) a.body.face.look(a.an.eyeX || 0, this.gaze || 0);
    this.face.see(this.eye);
  }
  dispose() {
    delete EMOTES[this.name];
    this.root.removeFromParent();
    this.launcher?.userData.dispose?.();
    this.cord?.geometry.dispose();
    this.crate?.geometry.dispose();
    this.crate?.material.dispose();
    this.face.dispose();
    this.shade?.dispose();
    for (const m of this.sewn) m.geometry.dispose();
    this.a.body.dispose();
  }
}
const M = new THREE.Vector3(),
  P = new THREE.Vector3(),
  Q = new THREE.Quaternion(),
  Y = new THREE.Vector3(0, 1, 0);
export class BigRipper extends Somebody {
  constructor(o) {
    super(o);
    this.shade = new Shade(this.a.body, this.person.look);
    this.shade.on(false);
    this.seat = o.seat;
    this.put(0, o.seat ? STAND : -STAND, o.seat ? Math.PI : 0);
    this.way = [...this.person.id].reduce((a, c) => a + c.charCodeAt(0), 0) % 3;
    // never two of the same across the bowl
    if (!o.seat) first = this.way;
    else if (this.way === first) this.way = (this.way + 1) % 3;
    this.k = { pull: 0, lean: 0, deep: 0, lock: 0 };
    this.side = 1; // which leg carries, and until when
    this.shift = 1;
    this.state = 'set';
    this.st = 0;
    this.pulled = 0;
    // the launcher and its cord
    const left = this.person.hand === 'left';
    this.gun = this.a.B[left ? 'handR' : 'handL'];
    this.tug = this.a.B[left ? 'handL' : 'handR'];
    this.launcher = o.launcher;
    this.root.add(o.launcher);
    this.cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1, 5), o.cord);
    this.cord.castShadow = false;
    this.root.add(this.cord);
    this.out = 0;
  }
  go(s) {
    this.state = s;
    this.st = 0;
  }
  ready() {
    this.free = 0;
    this.cam = null;
    this.to = this.off = 0;
    this.done();
    this.stool(true, true);
    this.locked = false;
    this.go('set');
    this.k.pull = 0;
    this.flow.cold = true; // a new round, a new picture: there they stand
  }
  /** k: how far the cord is out, 0..1 */
  pull(k) {
    this.pulled = k;
  }
  rip() {
    if (this.state === 'set') this.go('rip');
  }
  /** at: the camera, in the bowl's coordinates. They look at you, and stay so */
  face(at) {
    this.cam = at;
  }
  hit(k) {
    if (k > 0.45 && this.re?.r !== OW) this.react(YES, k);
  }
  hurt(k) {
    if (k > 0.35) this.react(OW, k * 1.2);
  }
  near() {
    if (this.re?.r !== NEAR) this.react(NEAR);
  }
  /** crown to crown: nobody breathes */
  lock(on) {
    this.locked = on;
  }
  joy(t) {
    this.go('won');
    this.play(CHEERS[wayOf(this.person)], t);
  }
  sorry(t) {
    this.go('lost');
    // not yet two: down on the bottom, and that is funny enough to clap for
    if (this.a.an.own) return this.done(), this.feel('bail', 3.2);
    this.play(lossOf(wayOf(this.person)), t);
  }
  calm() {
    this.done();
    this.spin(this.off);
    this.st = 0;
  }
  update(dt, me, them) {
    this.t += dt;
    this.st += dt;
    if (this.act) return this.perform(dt);
    const { k, t, st, a, on } = this,
      o = this.want,
      s = this.state;
    k.lock += ((this.locked ? 1 : 0) - k.lock) * (1 - exp(-(this.locked ? 14 : 6) * dt));
    on.L = on.R = null;
    let mood = 'eager',
      hz = 3.2,
      much = 0.85;
    if (s === 'set') {
      k.pull += (this.pulled - k.pull) * (1 - exp(-22 * dt));
      mixPose(o, SET, TIGHT, ease(k.pull));
      // it trembles when it is all the way out
      const q = max(0, k.pull - 0.75) * 4;
      if (k.pull > 0.55) mood = 'effort';
      o[C.R.elbow] += sin(t * 47) * 1.6 * q;
      o[C.chest.turn] += sin(t * 41) * 0.8 * q;
      o[C.hips.up] += sin(t * 2.3) * 0.8 * (1 - k.pull);
      hz = 7;
    } else if (s === 'rip' && st < 0.5) {
      // out of the hips at once, a little further while the arm flies, and down again
      o.set(st < 0.08 ? RIPPED : st < 0.28 ? THROUGH : AFTER);
      hz = st < 0.08 ? 8 : st < 0.28 ? 5 : 3.2;
      if (st < 0.45) mood = 'joy';
      k.pull = 0;
    } else {
      const f = FOLLOW[this.way],
        side = this.seat ? 1 : -1,
        // on their left is +: they lean the way it goes, more when it comes close
        l = clamp(me.x * -side * 0.9, -1, 1) * a.an.fit.m,
        d = clamp((me.z * -side + 0.3) / BOWL.r, -1, 1);
      k.lean += (l - k.lean) * (1 - exp(-7 * dt));
      k.deep += (d - k.deep) * (1 - exp(-4 * dt));
      // from one leg to the other, never on the beat
      if ((this.shift -= dt) < 0) (this.side = -this.side), (this.shift = 0.9 + 0.9 * (0.5 + 0.5 * sin(t * 7.7 + this.way)));
      const w = this.side,
        bounce = Math.abs(sin(t * (5.2 + this.way * 0.5))) * 2.4 * (a.an.style.bounce ?? 1);
      o.set(f);
      o[C.hips.left] += k.lean * 9 + w * 4;
      o[C.hips.lean] -= k.lean * 3 + w * 4;
      o[C.chest.lean] += k.lean * 15 + w * 5;
      o[C.chest.turn] += k.lean * 8;
      o[C.head.tilt] += k.lean * 8;
      o[w > 0 ? C.footR.heel : C.footL.heel] += 16;
      // far away they come up on their toes to see it, close by they shrink back
      o[C.hips.fwd] += k.deep * 6;
      o[C.hips.tilt] += k.deep * 5;
      o[C.hips.up] += k.deep * 3 + bounce - Math.abs(k.lean) * 2;
      if (this.way === 1) on.R = 'thighR';
      if (this.way === 2)
        // at a wheel
        for (const [g, q] of [[C.L, -1], [C.R, 1]]) (o[g.fwd] += 10 + q * k.lean * 17), (o[g.elbow] += q * k.lean * 5); // prettier-ignore
      if (s === 'won' || s === 'lost') {
        mixPose(o, o, this.cam && s === 'won' ? PROUD : UPRIGHT, this.cam ? ease(st * 2) : 0.55);
        on.R = null;
        mood = 'glad';
      } else {
        if (k.lock > 0.02) {
          // pushing it with the whole body
          mixPose(o, o, PUSH, ease(k.lock));
          o[C.chest.turn] += sin(t * 43) * 1.8 * k.lock;
          o[C.hips.left] += sin(t * 37) * 1 * k.lock;
          on.R = null;
          hz = 4.4;
        }
        const q = this.re?.r;
        hz = this.reacting(o, dt) || hz;
        if (this.re) (mood = q === YES ? 'joy' : q === OW ? 'ouch' : 'wow'), (much = q === OW ? 0.75 : 0.85);
      }
    }
    this.eyes(o, this.cam || (s === 'set' ? P.set(them.x * 0.5, 0.3, them.z * 0.4) : me), much);
    this.o.set(this.flow.to(o, dt, hz));
    this.mood = mood;
    this.balance = (s === 'set' && k.pull > 0.02) || (s === 'rip' && st < 0.5) || k.lock > 0.02 ? 0 : -1;
    this.move(dt);
    this.props();
  }
  props() {
    const s = this.state,
      on = s === 'set' || s === 'rip' || this.st < 0.2;
    this.launcher.visible = on || this.free <= 0;
    this.point(this.gun, M, 0.075);
    // it hangs under the hand, level, whatever the hand does
    this.launcher.position.copy(M);
    this.launcher.rotation.y = this.a.yaw;
    const L = s === 'set' ? 1 : s === 'rip' ? clamp(1 - (this.st - 0.1) / 0.2) : 0;
    this.cord.visible = L > 0.02;
    if (this.cord.visible) {
      this.point(this.tug, P, 0.07);
      P.sub(M);
      const l = P.length() || 1;
      this.cord.position.copy(M).addScaledVector(P, 0.5 * L);
      this.cord.scale.y = l * L;
      this.cord.quaternion.copy(Q.setFromUnitVectors(Y, P.divideScalar(l)));
    }
  }
  /** the middle of a fist, in the bowl's coordinates */
  point(bone, out, d) {
    const e = bone.matrixWorld.elements;
    out.set(e[12] - e[4] * d, e[13] - e[5] * d, e[14] - e[6] * d);
    return this.root.parent ? this.root.worldToLocal(out) : out;
  }
  /** where the tip of a Lil Ripper is while it still hangs in the launcher */
  hand(out) {
    return out.copy(this.launcher.position).setY(this.launcher.position.y - 0.235);
  }
}
const UPPER = [C.chest, C.head, C.L, C.R].flatMap((g) => Object.values(g)),
  /** what only the upper half does: the rest stays as it sits */
  half = (words) => Object.assign(pose(words), { half: true });
/** thrown back by it, one arm up in front, the other hand at the heart. The face stays free */
const FLINCH = {
  end: 0.5,
  hz: 4.6,
  back: 11,
  keys: [
    [
      0,
      half({
        chest: { bend: -12, turn: 18, lean: -7 },
        head: { down: -4, turn: 14, tilt: 13 },
        L: { shrug: 20, push: 12, fwd: 66, out: 34, twist: 0, elbow: 96, palm: 50, wrist: -28, curl: 0.12, point: 0.06, thumb: 0 }, // prettier-ignore
        R: { shrug: 18, push: 10, fwd: 28, out: 20, twist: 44, elbow: 128, palm: 10, curl: 0.4, point: 0.3, thumb: 0.2 },
      }),
    ],
  ],
};
/** both hands at the cheeks: over the mouth they would hide the face */
const GASP = {
  end: 0.85,
  hz: 4.4,
  back: -2,
  on: 'cheek',
  keys: [
    [
      0,
      half({
        chest: { bend: -4 },
        head: { down: -6 },
        arms: { shrug: 14, push: 8, fwd: 85, out: 40, twist: -8, elbow: 136, palm: 30, wrist: -6, curl: 0.2, point: 0.12, thumb: 0.1 }, // prettier-ignore
      }),
    ],
    [
      0.22,
      half({
        chest: { bend: 12 },
        head: { down: -5, tilt: 6 },
        arms: { shrug: 14, push: 8, fwd: 95, out: 34, twist: -6, elbow: 135, palm: 30, wrist: -6, curl: 0.2, point: 0.12, thumb: 0.1 }, // prettier-ignore
      }),
    ],
  ],
};
const UP = { shrug: 18, push: 0, fwd: 150, out: 28, twist: 0, elbow: 16, palm: -30, wrist: 0, ...fist },
  NEXT = { shrug: 4, push: 6, fwd: 32, out: 20, twist: 28, elbow: 122, palm: -20, ...fist }; // the fist beside the chest, ready to go up
/** a fist for theirs, twice */
const CLAIM = {
  end: 0.72,
  hz: 4.6,
  back: -3,
  keys: [
    [0, half({ chest: { bend: 8, turn: -10 }, head: { down: -4 }, R: NEXT, L: { ...NEXT, fwd: 14 } })],
    [0.1, half({ chest: { bend: -9, turn: 10, lean: 6 }, head: { down: -10, tilt: 6 }, R: UP, L: { ...NEXT, fwd: 10 } })],
    [0.32, half({ chest: { bend: 3, turn: 2 }, head: { down: -7 }, R: { ...UP, fwd: 96, elbow: 96 }, L: { ...NEXT, fwd: 14 } })], // prettier-ignore
    [0.42, half({ chest: { bend: -8, turn: 10, lean: 6 }, head: { down: -10, tilt: 6 }, R: UP, L: { ...NEXT, fwd: 10 } })],
  ],
};
/** both fists under the chin, all of it bent towards the bowl */
const TENSE = half({
  chest: { bend: 22 },
  head: { down: -6 },
  arms: { shrug: 17, push: 10, fwd: 44, out: 14, twist: 34, elbow: 130, palm: -10, ...fist },
});
/** off the floor: down into the knees, up with everything, and the knees take it again */
const JUMP = { load: 0.26, push: 0.1, air: 0.38, land: 0.2, high: 17 },
  LOAD = pose({
    hips: { down: 24, tilt: 20, fwd: -5 },
    chest: { bend: 16 },
    head: { down: -8 },
    arms: { shrug: 4, push: -10, fwd: -40, out: 24, twist: 10, elbow: 34, palm: 10, ...fist },
    feet: { out: 17, turn: 16, knee: 18 },
  }),
  /** the feet are still down: up onto the toes, the arms already on their way */
  DRIVE = pose({
    hips: { down: 9, tilt: 10, fwd: 2 },
    chest: { bend: 0 },
    head: { down: -8 },
    arms: { shrug: 8, push: 4, fwd: 52, out: 24, twist: 6, elbow: 74, palm: -10, ...fist },
    feet: { out: 15, turn: 14, knee: 14, heel: 34 },
  }),
  AIR = pose({
    hips: { up: 2, tilt: -6, fwd: 3 },
    chest: { bend: -11 },
    head: { down: -8 },
    arms: { ...UP, curl: 0.2, point: 0.1, thumb: 0.1 },
    feet: { out: 14, turn: 12, knee: 8, heel: 34 },
  }),
  LAND = pose({
    hips: { down: 17, tilt: 11, fwd: -2 },
    chest: { bend: 6 },
    head: { down: -8 },
    arms: { ...UP, fwd: 124, out: 40, elbow: 46 },
    feet: { out: 20, turn: 18, knee: 18 },
  }),
  /** on their feet and beside themselves */
  STANDS = pose({
    hips: { down: 8, fwd: 1, tilt: 9 },
    chest: { bend: 3 },
    head: { down: -6 },
    L: NEXT,
    R: NEXT,
    feet: { out: 18, turn: 18, knee: 12 },
  });
/** somebody on the other side of the bowl. They live through it as well: each at their own pace, for one of the two */
export class Watcher extends Somebody {
  constructor(o) {
    super({ ...o, flat: true }); // the edge is low: even the baby can look over it
    this.shade = new Shade(this.a.body, this.person.look);
    this.face.far = true;
    this.put(o.x, o.z, atan2(-o.x, -o.z));
    this.base = IDLES[this.a.an.who]?.[0] || UPRIGHT;
    const n = [...this.person.id].reduce((a, c) => a * 7 + c.charCodeAt(0), 3);
    // crouch: 1 one knee up, 2 the other one, or on the heels
    this.low = !o.crouch ? null : SITS[o.crouch === 1 ? 0 : 1 + (n % 2)];
    if (this.low) this.a.pos.y = 0;
    this.pace = 4 + (n % 5); // how fast they turn to it
    this.much = 0.75 + (n % 4) * 0.17; // and how much of themselves goes with it
    this.likes = o.likes ?? n % 2;
    this.acc = 0;
    this.odd = !!o.odd; // two of them in this picture, two in the next
    this.k = { lock: 0, grab: 0, hot: 0, lean: 0, deep: 0 };
    this.hop = -1; // seconds into a jump, or -1
    this.more = 0;
    this.side = 1;
    this.shift = 1 + (n % 5) * 0.3;
    this.mad = false;
    this.locked = false;
    this.next = null; // the one beside them
    this.see = new THREE.Vector3(0, 0.2, 0);
  }
  gasp(k) {
    if (this.hop < 0) this.react(GASP, k);
  }
  /** a heavy hit: back they go */
  flinch(k) {
    if (this.hop < 0) this.react(FLINCH, k);
    this.k.hot = min(1, this.k.hot + k * 0.5);
  }
  happy(k) {
    if (this.hop < 0 && !this.re) this.react(CLAIM, k);
    this.k.hot = min(1, this.k.hot + 0.2);
  }
  /** hold on to whoever is next to you */
  grab(k) {
    if (this.next) this.k.grab = max(this.k.grab, k);
  }
  /** off the floor and down again */
  leap(more = 0) {
    this.more = more; // and that often again
    this.hop = 0;
    this.re = null;
    this.k.grab = 0; // nobody jumps holding on to somebody
  }
  lock(on) {
    this.locked = on;
  }
  /** the next big hit wins: up on their feet, or a hand on whoever is beside them, and from here on nobody is quiet */
  wild(on) {
    this.mad = on;
    if (!on) return;
    this.k.hot = 1;
    this.re = null;
    if (this.much < 0.9) this.grab(1.2);
  }
  last() {
    this.k.hot = 1;
  }
  stand() {
    this.low = null;
  }
  joy(i, t) {
    this.stand();
    this.play(FRIENDS[i % FRIENDS.length], t);
  }
  hug(side, t) {
    this.stand();
    this.play(hug(side * this.a.an.fit.m), t);
  }
  ready() {
    this.done();
    this.stool(true, true);
    this.hop = -1;
    this.more = 0;
    this.to = this.off = 0;
  }
  update(dt, a, b) {
    if (this.act) return this.perform(dt);
    this.acc += dt;
    // two of them in this picture, two in the next. Whoever is in the middle of something gets every one: half of them would stutter
    if ((this.odd = !this.odd) && !this.re && this.hop < 0 && !this.mad) return;
    dt = min(0.1, this.acc);
    this.acc = 0;
    this.t += dt;
    const { k, t, see, on } = this,
      o = this.want,
      p = this.a.pos,
      m = this.a.an.fit.m;
    k.grab *= exp(-1.3 * dt);
    k.hot *= exp(-0.35 * dt);
    k.lock += ((this.locked ? 1 : 0) - k.lock) * (1 - exp(-(this.locked ? 10 : 5) * dt));
    const sits = this.low && !this.mad;
    let hz = 3;
    o.set(sits ? this.low.at : this.mad ? STANDS : this.base);
    on.L = sits ? this.low.on.L : null;
    on.R = sits ? this.low.on.R : null;
    if (this.mad) {
      // fists in the air: one after the other, both together, or one of them all the time. Each to a beat of their own
      const q = this.pace % 3,
        b = t * (1.75 + this.pace * 0.07),
        up = b % 1 < 0.45;
      for (const [g, on] of [[C.L, q === 0 ? !up : q === 1 && up], [C.R, up]]) // prettier-ignore
        if (on) for (const w in UP) o[g[w]] = UP[w];
      o[C.hips.up] += up ? 5 : -3;
      o[C.chest.bend] += up ? -7 : 5;
      o[C.chest.lean] += q === 0 ? (up ? 7 : -7) : 0;
      hz = 3.8;
      if (this.hop < 0 && b % (4 + q) < dt * 2) this.leap();
    }
    // the eyes are on the one they are for, mostly
    const l = this.likes ? b : a,
      q = this.likes ? a : b;
    see.lerp(P.set(l.x * 0.65 + q.x * 0.35, 0.2, l.z * 0.65 + q.z * 0.35), 1 - exp(-this.pace * dt));
    // and all of them goes along with it: sideways, and closer when it is far away
    const sn = sin(this.a.yaw),
      cs = cos(this.a.yaw),
      side = clamp(((see.x - p.x) * cs - (see.z - p.z) * sn) * 1.1, -1, 1) * m,
      deep = clamp(hypot(see.x - p.x, see.z - p.z) - 1.1, 0, 1);
    k.lean += (side - k.lean) * (1 - exp(-this.pace * 0.9 * dt));
    k.deep += (deep - k.deep) * (1 - exp(-3 * dt));
    // from one side to the other now and then: nobody sits still for long
    if ((this.shift -= dt) < 0) (this.side = -this.side), (this.shift = 1.1 + (this.pace % 4) * 0.35);
    const w = this.much,
      beat = sin(t * (5.5 + this.pace * 0.4));
    o[C.hips.left] += (k.lean * 9 + this.side * 2.5) * w;
    o[C.hips.lean] -= (k.lean * 3 + this.side * 3) * w;
    o[C.chest.lean] += (k.lean * 20 + this.side * 6) * w;
    o[C.chest.turn] += (k.lean * 9 - this.side * 4) * w;
    o[C.head.tilt] += (k.lean * 10 + this.side * 4) * w;
    o[C.chest.bend] += (k.deep * 9 + k.hot * 6 - 4) * w;
    // the closer it gets, the less they can keep still
    o[C.hips.up] += beat * (0.5 + k.hot * 2);
    o[C.L.shrug] += beat * k.hot * 5;
    o[C.R.shrug] += beat * k.hot * 5;
    if (k.lock > 0.02) {
      const y = ease(k.lock);
      for (const i of UPPER) o[i] += (TENSE[i] - o[i]) * y;
      o[C.chest.turn] += sin(t * 31) * 2 * k.lock;
      on.L = on.R = null;
      hz = 4;
    }
    let much = 0.85;
    const r = this.re?.r;
    hz = this.reacting(o, dt) || hz;
    if (this.re) {
      const y = 0.7 + 0.3 * this.re.k;
      o[C.hips.fwd] -= r.back * y;
      o[C.hips.tilt] -= r.back * 1.1 * y;
      if (r === FLINCH) much = 0.6;
    }
    if (k.grab > 0.12 && this.next && this.hop < 0) {
      // the arm on that side goes round them, and the head after it
      const n = this.next.a.pos,
        s = (n.x - p.x) * cs - (n.z - p.z) * sn > 0 ? 1 : -1,
        left = s * m > 0,
        A = left ? C.L : C.R;
      for (const w in GRAB) o[A[w]] = GRAB[w];
      on[left ? 'L' : 'R'] = null;
      o[C.hips.left] += 7 * s * m;
      o[C.chest.lean] += 11 * s * m;
      o[C.head.tilt] += 12 * s * m;
      hz = max(hz, 4.5);
    }
    let h = 0;
    if (this.hop >= 0) {
      const u = (this.hop += dt) - JUMP.load,
        air = u / JUMP.air;
      o.set(u < -JUMP.push ? LOAD : u < 0 ? DRIVE : air < 0.8 ? AIR : LAND);
      if (air > 0 && air < 1) h = 4 * air * (1 - air) * JUMP.high;
      hz = u < 0 ? 4.6 : 5;
      on.L = on.R = null;
      if (u > JUMP.air + JUMP.land) (this.hop = -1), this.more > 0 && this.leap(this.more - 1);
    }
    this.eyes(o, see, much);
    this.o.set(this.flow.to(o, dt, hz));
    this.balance = sits || this.hop >= 0 ? 0 : -1;
    this.ease = this.low || this.mad || this.re || this.hop >= 0 ? 0 : -1;
    if (h) for (const i of [C.hips.up, C.footL.up, C.footR.up]) this.o[i] += h;
    this.mood =
      this.hop >= 0 || this.mad ? 'joy' : this.re ? (r === FLINCH ? 'ouch' : r === GASP ? 'wow' : 'joy') : k.lock > 0.3 || k.hot > 0.75 ? 'eager' : 'glad'; // prettier-ignore
    this.move(dt);
  }
}
const GRAB = { shrug: 8, push: 10, fwd: 42, out: 66, twist: 10, elbow: 34, palm: 20, curl: 0.5, point: 0.45 };
