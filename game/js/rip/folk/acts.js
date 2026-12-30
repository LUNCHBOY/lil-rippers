// What people do in their places: a pose for every moment.
//
//   ACTS[name](o, t, p, ask) -> face  o: the pose to fill in, as in anim/pose.js. t: seconds they have been at it. p: the person, for
//                                     p.n (a number of their own 0..9), p.stirAt (seconds since something happened in the bowl) and p.stir (how
//                                     much of that is still on, 0..1). ask: what has to be true in the room, see anim/ask.js: a hand that rests
//                                     on a knee, somebody who leans. The seat is asked for in person.js, for everybody who sits
//   PACE[name]                        how quickly they flow into it. 4.5 is brisk, 1.5 slow
//   HOLDS[name]                       what is in their hands meanwhile: a name from props.js
//   BUSY                              no head turns away from this. EYES: how far the head follows whoever comes near (1 when it is not named)
//
// An act is a film of a few key poses (poses.js) with rests in between: [pose, seconds it is held, seconds to the next one]. The eyes go
// first, then the hips, then the hands. While a pose is held only the breath moves, and that is the animator's.
// Faces: neutral happy grin wow sleepy, and nothing else. Nobody here looks evil.
import { C, STAND, pose, mixPose, mirror, Clip } from '../../anim/pose.js';
import * as K from './poses.js';
import { clap, hop } from './gestures.js';
import { DOINGS, DOING_BUSY, DOING_EYES, DOING_HOLDS, DOING_PACE, DOING_WORK } from './doings.js';
const { sin, cos, abs, max, min, floor } = Math,
  FOOT_C = [C.footL, C.footR],
  ARMS_C = [C.L, C.R],
  SIGNS = [1, -1],
  LEAN_FWD = [C.hips.fwd, C.footL.fwd, C.footR.fwd],
  ARM_IDX = [...Object.values(C.L), ...Object.values(C.R)];
class Film {
  constructor(clip, holds) {
    this.clip = clip;
    this.holds = holds;
    this.end = clip.end;
  }
  sample(o, t, ask) {
    this.clip.sample(o, t);
    if (!ask) return;
    const u = ((t % this.end) + this.end) % this.end;
    for (const [a, b, touch] of this.holds) if ((u >= a && u < b) || u - this.end >= a) touch(ask);
  }
}
const // for whoever asks for a pose alone
  MUTE = { hand() {}, palm() {}, clap() {} },
  soft = (a, b, v) => ((v = max(0, min(1, (v - a) / (b - a)))), v * v * (3 - 2 * v)),
  LATE = { hips: 0.07, footL: 0.07, footR: 0.07, chest: 0.1, L: 0.15, R: 0.13 },
  keys = (list) => {
    const k = [];
    let t = 0;
    for (const [p, held = 0, move = 0.6] of list) {
      k.push([t, p]);
      if (held) k.push([(t += held), p]);
      t += move;
    }
    return { k, t };
  },
  /** a loop. The fourth thing of an entry: what the hands touch while that pose is there */
  film = (list, late = LATE) => {
    const { k, t } = keys(list),
      holds = list.map((e) => e[3]).some(Boolean) && [];
    if (holds) {
      let at = 0;
      for (const [, held = 0, move = 0.6, touch] of list) {
        if (touch) holds.push([at - 0.12, at + held + 0.1, touch]);
        at += held + move;
      }
    }
    k.push([t, list[0][0]]);
    const c = new Clip(k, { loop: true, late });
    return holds ? new Film(c, holds) : c;
  },
  /** from the first pose to the last, and there it stays */
  once = (list, late = LATE) => new Clip(keys(list).k, { late }),
  on = (p, words) => pose(words, p),
  /** everybody at a pace of their own, and it is not the same all the time either */
  own = (t, p) => t * (0.93 + 0.016 * p.n) + 0.8 * soft(6, 20, t) * sin(t * 0.29 + p.n * 1.9),
  /** is it this part of the loop just now */
  now = (t, clip, a, b) => ((t %= clip.end), t >= a && t < b),
  up = (t, a, b, e = 0.25) => soft(a, a + e, t) * (1 - soft(b - e, b, t)),
  tmp = new Float64Array(STAND.length);
// ---- where hands rest
const both = (at, x, y, z) => (ask) => (ask.hand('L', at + 'L', x, y, z), ask.hand('R', at + 'R', -x, y, z)),
  KNEES = both('thigh', 0, -0.34, 0.085),
  THIGHS = both('thigh', 0, -0.23, 0.09),
  HIP_L = (ask) => ask.hand('L', 'hips', 0.15, 0.045, 0.012),
  CHIN = (ask) => ask.hand('R', 'head', -0.03, -0.085, 0.11),
  MOUTH = (ask) => ask.hand('R', 'head', -0.02, 0.0, 0.16),
  CANE_ = (ask, z) => (ask.hand('L', 'body', -0.105, 0.815, z), ask.hand('R', 'body', -0.13, 0.79, z + 0.01));
// ---- standing about: on one leg, on the other
const HAND = { twist: 10, elbow: 15, palm: 16, wrist: 5, curl: 0.36, point: 0.24, thumb: 0.25 },
  ON_R = pose({ hips: { left: -4, lean: 2, turn: 3 }, chest: { lean: -2, turn: -3 }, footL: { out: 11, fwd: 4, turn: 16, knee: 9 }, footR: { out: 9, fwd: 0, turn: 11 }, L: { fwd: 5, out: 9, ...HAND, elbow: 19 }, R: { fwd: 1, out: 12, ...HAND } }), // prettier-ignore
  ON_L = mirror(ON_R),
  EVEN = pose({ feet: { out: 9.5, turn: 11 }, L: { fwd: 2, out: 10, ...HAND }, R: { fwd: 4, out: 10, ...HAND } }),
  line = (a, d) => on(K.CHIN, { head: { turn: a, down: d, tilt: 4 } }),
  READ = film([[line(-13, -5), 0.4, 1.3], [line(13, -5), 0.1, 0.35], [line(-13, -1), 0.1, 1.3], [line(13, -1), 0.1, 0.35], [line(-13, 3), 0.1, 1.2], [line(6, 3), 0.5, 0.4], [on(K.CHIN, { head: { turn: 0, down: 0, tilt: 9 } }), 1.6, 0.5]]); // prettier-ignore
// ---- against a wall
const LEAN = film([[K.LEAN, 3.4, 0.45], [on(K.LEAN, { head: { turn: 30, down: 2 } }), 2, 0.6], [on(K.LEAN, { head: { turn: -6, down: 9 } }), 1.8, 0.5], [on(K.LEAN, { head: { turn: -26, down: 0 } }), 1.6, 0.6]]); // prettier-ignore
function lean(o, t, p, ask) {
  LEAN.sample(o, own(t, p));
  // the wall carries them, if there is one: p.wall metres behind the place where they stand
  if (!(p.wall > 0)) return;
  ask.balance = 0;
  const far = -((p.wall - 0.085) / ((p.tall || 1.68) / 1.68)) * 100 - K.LEAN[C.hips.fwd];
  for (let i = 0; i < 3; i++) o[LEAN_FWD[i]] += far;
}
// ---- round the bowl. Everybody has a way of their own to be glad
const // the second hop with the arms still up
  UPSINK = on(K.ARMSUP, { hips: { down: 9 }, head: { down: -6 } }),
  oh = (k) => once([[k, 0.75, 0.45], [K.FISTS, 0.1, 0.2], [on(K.FISTS, { hips: { down: 5 }, chest: { bend: 9 } }), 0.05, 0.2], [K.FISTS, 1]]), // prettier-ignore
  HAILS = [
    once([
      [K.SINK, 0.02, 0.24],
      [K.ARMSUP, 0.26, 0.24],
      [UPSINK, 0, 0.16],
      [K.ARMSUP, 0.35, 0.4],
      [K.FISTS, 1],
    ]), // up in the air, twice
    null, // claps
    oh(K.HEAD),
    oh(K.CHEEKS), // a child
  ];
/** something happened in the bowl. arms: only those, for whoever sits */
export function hail(o, p, ask, arms) {
  if (!(p.stir > 0.01)) return;
  const u = max(0, p.stirAt || 0),
    k = min(1, p.stir * 1.3),
    clip = HAILS[p.n % 3 === 2 && p.tall < 1.45 ? 3 : p.n % 3];
  if (!clip) {
    clap(o, u, k, ask);
    o[C.chest.bend] -= 3 * k;
    if (!arms) hop(o, (u - 0.1) / 0.3, 5 * k);
    return;
  }
  clip.sample(tmp, u);
  if (arms) {
    for (let i = 0; i < ARM_IDX.length; i++) {
      const j = ARM_IDX[i];
      o[j] += (tmp[j] - o[j]) * k;
    }
    o[C.chest.bend] -= 5 * k;
    return;
  }
  mixPose(o, o, tmp, k);
  if (clip === HAILS[0]) hop(o, (u - 0.2) / 0.34, 13 * k), hop(o, (u - 0.8) / 0.32, 10 * k);
}
// ---- with a Lil Ripper
const FULL = [K.WIND1, 0, 0.17],
  HALF = [K.WIND2, 0, 0.17],
  GO = [FULL, HALF, FULL, HALF, [K.WIND1, 0.15, 0.45], [K.AIM, 0.35, 0.5], [K.DRAWN, 0.5, 0.1], [K.PULL, 0.5, 0.3]],
  YES = (R, bend, down) => on(EVEN, { R: { twist: 2, curl: 1, point: 1, thumb: 0.8, ...R }, chest: { bend }, hips: { down } }),
  // one that goes well, and one they look after for a while and scratch their head about
  PRACTISE = film([...GO, [K.FOLLOW, 0.9, 0.35], [YES({ shrug: 4, fwd: 62, out: 20, elbow: 104 }, -4, 0), 0.05, 0.16], [YES({ fwd: 8, out: 14, elbow: 112 }, 11, 5), 0.5, 0.6], ...GO, [K.FOLLOW, 1.1, 0.6], [on(ON_L, { hips: { tilt: 6 }, chest: { bend: 9 }, head: { tilt: 11, down: 3 } }), 1.5, 0.7]], { hips: 0, chest: 0.02, L: 0.02, R: 0.03, footL: 0, footR: 0 }), // prettier-ignore
  SECOND = keys([...GO, [0, 0.9, 0.35], [0, 0.05, 0.16], [0, 0.5, 0.6]]).t,
  READY = once([[K.AIM, 0.9, 0.6], [K.DRAWN, 9]]),
  RIP = once([[K.PULL, 0.45, 0.35], [K.FOLLOW, 9]]),
  /** when the one on the palm leaves it, how long it is up, and how long the loop is. props.js goes by it, too */
  TOSS = { at: 3.72, up: 0.62, all: 6 },
  TRICK = film([[K.SHOW, 3.2, 0.35], [K.DIP, 0.05, 0.18], [K.TOSS, 0.4, 0.2], [K.DIP, 0.05, 0.45], [on(K.SHOW, { head: { down: 0, tilt: 8 } }), 0.7, 0.42]], { L: 0.05 }); // prettier-ignore
// ---- moving about on the spot
const OVER = pose({ hips: { up: 1 }, chest: { bend: -6 }, head: { down: -8 }, arms: { fwd: 150, out: 34, elbow: 22, twist: 20, curl: 0.3 }, feet: { out: 11 } }), // prettier-ignore
  side = (s) => on(OVER, { hips: { left: -5 * s, lean: 3 * s }, chest: { lean: 20 * s }, head: { down: -2, tilt: -8 * s } }),
  STRETCH = film([[EVEN, 0.7, 0.8], [OVER, 0.9, 0.8], [side(1), 1.3, 1], [side(-1), 1.3, 0.8], [OVER, 0.2, 0.7], [on(ON_L, { chest: { bend: 4 }, arms: { shrug: 4 } }), 0.5, 0.3], [ON_L, 2, 0.7], [on(ON_R, { chest: { turn: 34 }, head: { turn: 30 } }), 0.8, 0.8], [on(ON_L, { chest: { turn: -34 }, head: { turn: -30 } }), 0.8, 0.7]]), // prettier-ignore
  LOW = pose({ hips: { down: 6 }, chest: { bend: 4 }, head: { down: 7 }, arms: { fwd: -10, out: 17, elbow: 92, twist: -6, curl: 0.7 }, feet: { out: 13 } }), // prettier-ignore
  BEAT = 0.27,
  GROOVE_R = on(K.GROOVE1, { hips: { left: -6, lean: 4, down: 1 }, head: { tilt: -6, down: 0 }, footL: { out: 13, fwd: 1, heel: 18 }, footR: { out: 13, fwd: 1 } }), // prettier-ignore
  GROOVE = film([[GROOVE_R, 0, BEAT], [LOW, 0, BEAT], [mirror(GROOVE_R), 0, BEAT], [LOW, 0, BEAT]], { chest: 0.03, head: 0.05, L: 0.05, R: 0.05 }); // prettier-ignore
// ---- telling somebody how it is done
const COACH = film([[on(K.FOLD, { head: { down: 4 } }), 2.6, 0.45], [K.CLAP0, 1.5, 0.4], [on(K.TELL, { R: { curl: 0.9, point: 0.9, thumb: 0, palm: 0 } }), 1, 0.6]]); // prettier-ignore
// ---- food
const CHEW = on(K.CAKE, { head: { down: 0 } }),
  meal = (cake, bite, chew, look) =>
    film([
      [cake, 0.7, 0.45],
      [bite, 0.45, 0.45, MOUTH],
      [chew, 2.3, 0.45],
      [bite, 0.45, 0.45, MOUTH],
      [look, 2.8, 0.5],
    ]),
  EAT = meal(K.CAKE, K.BITE, CHEW, on(CHEW, { head: { turn: 24, tilt: 4 } })),
  EATSIT = meal(
    K.CAKES,
    K.BITES,
    on(K.CAKES, { head: { down: 0 } }),
    on(K.CAKES, { head: { turn: 24, down: 0, tilt: 4 } }),
  ),
  chews = (u) => up(u, 1.9, 4.1) + up(u, 5.2, 7.6),
  SLURP = film([
    [K.BOWL, 0.9, 0.5],
    [K.SLURP, 1.3, 0.5],
    [on(K.BOWL, { chest: { bend: 6 }, head: { down: 2 } }), 1.6, 0.5],
  ]),
  // on their feet, beside a cart
  CUP = on(ON_R, { chest: { bend: 5 }, head: { down: 12 }, L: { fwd: 1, out: 11, twist: 12, elbow: 124, palm: -54, wrist: -9, curl: 0.4, point: 0.3, thumb: 0.2 }, R: { fwd: 20, out: 22, twist: 10, elbow: 130, palm: -6, wrist: 13, curl: 0.65, point: 0.4, thumb: 0.5 } }), // prettier-ignore
  SIP = on(ON_R, { chest: { bend: 13 }, head: { down: 17 }, L: { fwd: 23, out: 11, twist: 17, elbow: 139, palm: -49, wrist: -19, curl: 0.4, point: 0.3, thumb: 0.2 }, R: { fwd: 58, out: 11, twist: 5, elbow: 137, palm: -33, wrist: 7, curl: 0.65, point: 0.4, thumb: 0.5 } }), // prettier-ignore
  SLURPUP = film([
    [CUP, 0.9, 0.5],
    [SIP, 1.3, 0.5],
    [on(CUP, { chest: { bend: 1 }, head: { down: 0 } }), 1.6, 0.5],
  ]);
// ---- the fire
const WARM = film([[K.WARM, 3.2, 0.45], [K.RUB, 1.5, 0.45], [on(K.WARM, { hips: { left: 4, lean: -2 }, chest: { lean: 2 }, head: { tilt: 5 } }), 2.6, 0.6]]); // prettier-ignore
// ---- sitting
// Everybody has a few ways of their own, stays in each for a while, and then sits another way. What a hand touches: [at, x, y, z]
const LAID = { curl: 0.3, point: 0.25, thumb: 0.2 },
  LEG = (y) => ({ L: ['thighL', 0, y, 0.09], R: ['thighR', 0, y, 0.09] }),
  SITS = [
    [K.LAP],
    [K.THIGHS, LEG(-0.23)],
    // elbows on the knees
    [K.KNEEL2],
    // leaned back on both hands, the legs out, one ankle over the other
    [on(K.THIGHS, { hips: { tilt: -15 }, chest: { bend: 5 }, head: { down: -2 }, arms: { shrug: 5, push: -6, fwd: -24, out: 22, twist: 4, elbow: 20, palm: 60, wrist: -30, ...LAID }, footL: { fwd: 30, out: 2, heel: -20, turn: 4 }, footR: { fwd: 32, out: -2, heel: -22, up: 5, turn: 10 } }), { L: ['hips', 0.23, -0.03, -0.075], R: ['hips', -0.23, -0.03, -0.075] }, 'sway'], // prettier-ignore
    // the chin on a fist, the other arm across
    [on(K.KNEEL2, { hips: { tilt: 13, left: 2 }, chest: { bend: 19, lean: -5 }, head: { tilt: 8, down: 0 }, L: { fwd: 32, out: 16, twist: 62, elbow: 74, palm: 20, wrist: 4, ...LAID }, R: { fwd: 58, out: 8, twist: 26, elbow: 122, palm: -20, wrist: 16, curl: 0.75, point: 0.7, thumb: 0.4 } }), { L: ['thighR', 0.02, -0.25, 0.09], R: ['head', -0.02, -0.105, 0.095] }], // prettier-ignore
    // arms folded, the heels ahead
    [on(K.THIGHS, { hips: { tilt: -11 }, chest: { bend: 9 }, L: { fwd: 26, out: 7, twist: 73, elbow: 101, palm: -20, wrist: 16, ...LAID }, R: { fwd: 28, out: 24, twist: 65, elbow: 100, palm: -20, wrist: 23, ...LAID }, footL: { fwd: 20, out: 13, heel: -12, turn: 16 }, footR: { fwd: 16, out: 12, turn: 14 } }), null, 'tap'], // prettier-ignore
    // ankles crossed under the seat, both hands between the knees
    [on(K.THIGHS, { hips: { tilt: 5 }, chest: { bend: 7 }, head: { tilt: -5 }, arms: { shrug: 7, push: 6, fwd: 22, out: 2, twist: 22, elbow: 58, palm: -10, ...LAID }, footL: { fwd: -9, out: -1, heel: 26, turn: 2 }, footR: { fwd: -5, out: 1, heel: 20, turn: 2, knee: 4 } }), { L: ['thighL', -0.075, -0.3, 0.07], R: ['thighR', 0.075, -0.3, 0.07] }, 'sway'], // prettier-ignore
    // one hand on the knee, the other on the seat, turned to whoever is there
    [on(K.THIGHS, { hips: { tilt: -4, left: 3 }, chest: { bend: 6, turn: 16, lean: -6 }, head: { turn: 18, tilt: 5 }, R: { shrug: 5, fwd: -14, out: 26, twist: 6, elbow: 14, palm: 60, wrist: -26, ...LAID }, footL: { fwd: 12, turn: 16 }, footR: { fwd: -3, heel: 10 } }), { L: ['thighL', 0, -0.32, 0.085], R: ['hips', -0.23, -0.04, -0.01] }, 'tap'], // prettier-ignore
  ],
  EDGES = { L: ['hips', 0.2, -0.045, 0.13], R: ['hips', -0.2, -0.045, 0.13] },
  // children hold on to the edge, and the legs swing
  PERCHES = [
    [on(K.THIGHS, { chest: { bend: 3 }, head: { down: -2 } }), EDGES, 'legs'],
    [on(K.THIGHS, { hips: { tilt: -12 }, chest: { bend: 2 }, head: { down: -9, tilt: 6 }, feet: { fwd: 16 } }), EDGES, 'both'],
    [on(K.THIGHS, { hips: { tilt: 12 }, chest: { bend: 12 }, head: { down: -4, tilt: -6 } }), EDGES, 'legs'],
    [K.KNEEL2],
    [on(K.THIGHS, { hips: { left: 1.5 }, chest: { lean: 7, turn: 10 }, head: { turn: 24, tilt: 6 } }), EDGES, 'both'],
  ],
  /** and what goes on all the while. k: how much of it */
  SITTING = {
    /** a foot with a song in it */
    tap(o, t, k) {
      o[C.footR.heel] -= 12 * k * up(t % 5, 0.4, 2.6) * abs(sin(t * 6));
    },
    sway(o, t, k) {
      o[C.chest.lean] += 3 * k * sin(t * 1.7);
      o[C.head.tilt] -= 3 * k * sin(t * 1.7 - 0.6);
      o[C.footR.heel] += 7 * k * sin(t * 3.4);
    },
    legs(o, t, k) {
      k *= 12 * up(t % 7, 0.4, 5.4, 0.8);
      o[C.footL.fwd] += k * sin(t * 4.6);
      o[C.footR.fwd] -= k * sin(t * 4.6);
    },
    both(o, t, k) {
      k *= sin(t * 3.8) * up(t % 8, 0.4, 6, 0.8);
      o[C.footL.fwd] += 13 * k;
      o[C.footR.fwd] += 13 * k;
      o[C.chest.bend] -= 3 * k;
    },
  },
  nap = (down, tilt) => on(K.NAP, { head: { down, tilt } }),
  DOZE = film([[nap(7, 2), 0.6, 5.2], [nap(33, 12), 2.4, 0.16], [nap(-3, 0), 0.7, 1.1]], { chest: 0.05, L: 0.1, R: 0.1 }),
  NOD = film([[K.THIGHS, 4, 1, THIGHS], [on(K.THIGHS, { hips: { tilt: -6 }, chest: { bend: 5, lean: 4 } }), 4, 1, THIGHS]]),
  DRAW = film([[K.DRAW, 3.6, 0.35], [on(K.EYE, { head: { turn: 20 } }), 1.2, 0.35], [K.DRAW, 2.4, 0.5], [on(K.EYE, { hips: { tilt: -7 }, head: { down: 12, tilt: 10 } }), 1.5, 0.5]]), // prettier-ignore
  // the same at a railing, on their feet
  SKETCH = on(ON_R, { chest: { bend: 7 }, head: { down: 17 }, L: { fwd: 5, out: 11, twist: 2, elbow: 109, palm: -40, wrist: -4, curl: 0.3, point: 0.25, thumb: 0.2 }, R: { fwd: 21, out: 24, twist: 22, elbow: 118, palm: 26, wrist: 12, curl: 0.6, point: 0.4, thumb: 0.5 } }), // prettier-ignore
  DRAWUP = film([[SKETCH, 3.6, 0.35], [on(SKETCH, { chest: { bend: 2 }, head: { down: -3, turn: 20 } }), 1.2, 0.35], [SKETCH, 2.4, 0.5], [on(SKETCH, { head: { down: 9, tilt: 10 } }), 1.5, 0.5]]), // prettier-ignore
  FLOOR = film([[K.HUG, 3.2, 0.6], [on(K.HUG, { hips: { tilt: -2 }, chest: { bend: 26, lean: 4 }, head: { tilt: 6 } }), 2.6, 0.7]]),
  hands = (l, r, w) => on(K.PLAY, { L: { out: 34 + l }, R: { out: 34 + r }, chest: { lean: w }, head: { tilt: w * 1.5 } }),
  PLAY = film([[hands(-8, -14, 0), 1.2, 0.35], [hands(-8, 6, -3), 0.9, 0.3], [hands(6, 14, -4), 1.2, 0.4], [hands(4, -6, 2), 0.9, 0.35], [hands(-12, -20, 4), 1.2, 0.5]]), // prettier-ignore
  MIND = film([[K.KNEEL2, 3, 0.5], [on(K.KNEEL2, { head: { tilt: 9, down: 8 } }), 1.8, 0.6], [K.HOLDOUT, 1.9, 0.7]]),
  CANE = film([[K.STICK, 3.6, 0.7], [on(K.STICK, { head: { turn: 28 } }), 2.2, 0.5], [on(K.STICK, { head: { turn: 24, down: 10 } }), 0.1, 0.4], [on(K.STICK, { head: { turn: 22 } }), 0.9, 0.8], [on(K.STICK, { head: { turn: -20 } }), 2, 0.7]]); // prettier-ignore
// ---- the neighbours at work
const FLIP = [[K.TURNA, 0.55, 0.14], [K.TURNB, 0.04, 0.24]],
  FRY = film([...FLIP, ...FLIP, ...FLIP, [on(K.TURNA, { head: { turn: 14 } }), 1.1, 0.5], [on(K.TURNA, { hips: { tilt: 0 }, chest: { bend: -1 }, head: { down: -3, turn: -18, tilt: 5 } }), 1, 0.5], [on(K.TURNA, { head: { down: 2 } }), 1.3, 0.4]], { chest: 0.03, L: 0.05, R: 0.05 }), // prettier-ignore
  COOK = film([[K.STIR, 4.2, 0.7], [K.TASTE, 0.9, 0.35], [on(K.TASTE, { head: { down: -4, tilt: 8 }, R: { elbow: 92, fwd: 30 } }), 1.1, 0.7]]), // prettier-ignore
  STROKE = [[K.SWEEPA, 0.08, 0.6], [K.SWEEPB, 0.16, 0.7]],
  SWEEP = film([...STROKE, ...STROKE, ...STROKE, [K.SWEEPA, 0.1, 0.8], [K.BROOMUP, 1.2, 0.5], [on(K.BROOMUP, { head: { turn: 24 } }), 1.6, 0.8]], { chest: 0.05, L: 0.08, R: 0.08 }), // prettier-ignore
  // where the broom is meanwhile: two points of it, on the ground and in the upper hand, in centimetres. In time with the body
  stick = (...v) => {
    const o = new Float64Array(STAND.length);
    v.forEach((x, i) => (o[i] = x));
    return o;
  },
  POLE_A = stick(-58, 2, 57, -3, 112, 30),
  POLE_B = stick(3, 2, 64, -10, 113, 30),
  POLE_UP = stick(-34, 2, 42, -20, 118, 27),
  POLE_ON = [[POLE_A, 0.08, 0.6], [POLE_B, 0.16, 0.7]],
  POLE = film([...POLE_ON, ...POLE_ON, ...POLE_ON, [POLE_A, 0.1, 0.8], [POLE_UP, 1.2, 0.5], [POLE_UP, 1.6, 0.8]], {}), // prettier-ignore
  WATER = film([[K.CAN, 0.8, 0.7], [on(K.POUR, { chest: { turn: -10 } }), 1.6, 0.9], [on(K.POUR, { hips: { left: 4 }, chest: { turn: 12 } }), 1.5, 0.7], [on(K.CAN, { head: { down: -2, tilt: 6 } }), 1.3, 0.5]]), // prettier-ignore
  WIPE = [[K.WIPEA, 0.6, 0.6], [K.WIPEB, 0.6, 0.6]],
  TIDY = film([...WIPE, ...WIPE, [on(K.APRON, { head: { turn: 18, tilt: 5 } }), 1.8, 0.8], [K.WIPEB, 0.9, 0.5], ...WIPE, [on(K.APRON, { hips: { fwd: 3 }, chest: { bend: -5, lean: 4 }, head: { down: 6, tilt: 11 } }), 1.3, 0.7]]), // prettier-ignore
  /** when a hand gives the wheel a push, and how long the loop is. props.js goes by it, too */
  PUSH = { at: [1.75, 3.45], all: 8 },
  AWAY = on(K.WHEEL, { hips: { tilt: 8 }, chest: { bend: 14 }, head: { down: 12, tilt: 11 } }),
  MEND = film([[K.WHEEL, 1.4, 0.3], [K.SPIN, 0.05, 0.45], [K.WHEEL, 0.9, 0.3], [K.SPIN, 0.05, 0.5], [AWAY, 2.6, 1.45]], { chest: 0.03, L: 0.02, R: 0.04 }); // prettier-ignore
// ---- not habits
const JOY = once([[K.SINK, 0.02, 0.24], [K.ARMSUP, 0.21, 0.22], [UPSINK, 0, 0.17], [K.ARMSUP, 0.7, 0.4], [K.FISTS, 0.15, 0.16], [on(K.FISTS, { hips: { down: 6 }, chest: { bend: 11 } }), 0, 0.2], [K.FISTS, 0.9, 0.7], [ON_L, 9]], { chest: 0.02, L: 0.05, R: 0.04 }), // prettier-ignore
  PRAISE = once([[K.CLAP0, 2.5, 0.4], [on(K.TELL, { head: { down: 7 } }), 0.4, 0.3], [K.TELL, 0.8, 0.7], [ON_R, 9]]),
  CAT = film([[K.SQUAT, 1.6, 0.4], [K.SQUATB, 1.3, 0.4], [on(K.SQUAT, { head: { tilt: 10 } }), 1.1, 0.5]]),
  // down on one knee
  DOWN = pose({ hips: { down: 42, tilt: 14, fwd: -4 }, chest: { bend: 22 }, head: { down: 4 }, L: { fwd: 34, out: 14, elbow: 74, twist: 34 }, R: { fwd: 66, out: 3, elbow: 16, twist: 6, curl: 0.12 }, footL: { fwd: 20, out: 9 }, footR: { fwd: -26, out: 9, heel: 52 } }), // prettier-ignore
  // the two at the bowl
  [LOSE, LOSES] = [K.HEAD, K.CHEEKS].map((k) => once([[k, 0.9, 0.5], [on(k, { chest: { bend: 6 }, head: { down: 8 } }), 0.2, 0.4], [K.CLAP0, 2, 0.6], [ON_R, 9]])), // prettier-ignore
  SPIN = film([[K.KNEES, 2.6, 0.7, KNEES], [on(K.KNEES, { hips: { left: 5, tilt: 30 }, chest: { lean: 6 }, head: { tilt: 6 } }), 1.9, 0.6, KNEES], [on(K.FISTS, { hips: { down: 6 }, chest: { bend: 12 }, head: { down: 9 } }), 1.6, 0.6]]); // prettier-ignore
const stands = (o) => (o.set(ON_R), 'happy');
export const ACTS = {
  // how they stand comes from roam/rest.js, and what their hands do there from gestures.js: person.js puts both together. This is for
  // whoever has neither
  idle: stands,
  peer: stands,
  keep: stands,
  watch: stands,
  cheer: stands,
  chat: stands,
  wave: stands,
  read(o, t, p, ask = MUTE) {
    READ.sample(o, own(t, p));
    CHIN(ask);
    return now(own(t, p), READ, 6.6, 99) ? 'happy' : 'neutral';
  },
  lean(o, t, p, ask = MUTE) {
    lean(o, t, p, ask);
    return 'neutral';
  },
  // a song in their ears: the head, and the foot that carries nothing
  nodlean(o, t, p, ask = MUTE) {
    lean(o, t, p, ask);
    const b = max(0, sin(t * 10.4)) * soft(0.6, 1.4, t);
    o[C.head.down] += b * 6;
    o[C.footR.heel] -= b * 13;
    return 'happy';
  },
  // round the corner, up, down again. She finds it very funny
  hide(o, t, p, ask = MUTE) {
    HIDE.sample(o, t, ask);
    // and has to laugh
    if (now(t, HIDE, 4.3, 5.5)) {
      const s = up(t % HIDE.end, 4.3, 5.5) * sin(t * 30) * 2.2;
      for (let i = 0; i < 2; i++) o[ARMS_C[i].shrug] += s;
      o[C.chest.bend] += s * 0.6;
    }
    return now(t, HIDE, 2.2, 4) ? 'wow' : 'grin';
  },
  // three ways of their own to sit, one after the other: now a little longer, now a little shorter
  sit(o, t, p, ask = MUTE) {
    const all = p.tall < 1.45 ? PERCHES : SITS,
      n = p.n || 0,
      u = (t + 2.4 * sin(t * 0.23 + n)) / (8 + (n % 4)) + n * 0.37,
      j = floor(u),
      way = (j) => all[(n * 3 + (j % 3) * 2 + (j % 3 === 2)) % all.length],
      k = j ? soft(0, 0.17, u - j) : 1, // on the way there from the one before
      a = way(max(0, j - 1)),
      b = way(j),
      lay = k < 0.2 ? a[1] : k > 0.6 ? b[1] : null;
    mixPose(o, a[0], b[0], k);
    if (k < 1) SITTING[a[2]]?.(o, t, 1 - k);
    SITTING[b[2]]?.(o, t, k);
    // (not a hand that is telling something just now)
    for (const h in lay) if (!(p.uses?.[h] > 0.1)) ask.hand(h, ...lay[h]), all === PERCHES && ask.palm(h, 0, -1, 0, h === 'L' ? 0.25 : -0.25, 0, 1); // prettier-ignore
    return 'happy';
  },
  // the head sinks, and comes up with a start
  doze(o, t, p, ask = MUTE) {
    DOZE.sample(o, own(t, p), ask);
    o[C.chest.bend] += sin(t * 1.5) * 1.6;
    return now(own(t, p), DOZE, 8.25, 9.2) ? 'wow' : 'sleepy';
  },
  nod(o, t, p, ask = MUTE) {
    NOD.sample(o, own(t, p), ask);
    const b = max(0, sin(t * 10.4));
    o[C.head.down] += b * 7;
    o[C.R.wrist] -= b * 16;
    o[C.footR.heel] -= b * 13;
    return 'happy';
  },
  draw(o, t, p, ask = MUTE) {
    const u = own(t, p);
    (p.seat > 0 ? DRAW : DRAWUP).sample(o, u, ask);
    // a few strokes, a rest, a few more
    const on_ = now(u, DRAW, 0.2, 3.5) || now(u, DRAW, 5.7, 7.8) ? up(u % 1.5, 0.1, 1.2, 0.15) : 0;
    o[C.R.twist] += on_ * sin(u * 15) * 5;
    o[C.R.elbow] += on_ * cos(u * 15) * 3;
    return now(u, DRAW, 3.8, 5.2) ? 'neutral' : 'happy';
  },
  // on the carpet, knees up. Something happens in the bowl: arms up
  floor(o, t, p, ask = MUTE) {
    FLOOR.sample(o, own(t, p), ask);
    hail(o, p, ask, true);
    return p.stir > 0.2 ? 'grin' : 'happy';
  },
  // at the piano: the hands go somewhere, stay there and play
  play(o, t, p, ask = MUTE) {
    PLAY.sample(o, t, ask);
    const rest = up(t % 23, 19.5, 22.5, 0.4);
    o[C.L.wrist] += (1 - rest) * max(0, sin(t * 6.6)) * 12;
    o[C.R.wrist] += (1 - rest) * sin(t * 13.2) * 9;
    o[C.head.down] -= rest * 10;
    return 'happy';
  },
  // hands out to the fire, rubs them now and then
  warm(o, t, p, ask = MUTE) {
    const u = own(t, p),
      rub = up(u % WARM.end, 3.8, 5.6);
    WARM.sample(o, u, ask);
    o[C.L.fwd] += rub * sin(t * 15) * 5;
    o[C.R.fwd] -= rub * sin(t * 15) * 5;
    return 'happy';
  },
  // elbows on the knees, all eyes for the baby. Now and then two open hands
  mind(o, t, p, ask = MUTE) {
    MIND.sample(o, own(t, p), ask);
    return now(own(t, p), MIND, 5.6, 8.4) ? 'grin' : 'happy';
  },
  eat(o, t, p, ask = MUTE) {
    const u = own(t, p) % EAT.end;
    EAT.sample(o, u, ask);
    o[C.head.down] += chews(u) * sin(t * 13) * 1.5;
    return bites(u) ? 'wow' : 'happy';
  },
  eatsit(o, t, p, ask = MUTE) {
    const u = own(t, p) % EATSIT.end;
    EATSIT.sample(o, u, ask);
    o[C.head.down] += chews(u) * sin(t * 13) * 1.5;
    return bites(u) ? 'wow' : 'happy';
  },
  slurp(o, t, p, ask = MUTE) {
    (p.seat > 0 ? SLURP : SLURPUP).sample(o, own(t, p), ask);
    return now(own(t, p), SLURP, 1.5, 2.9) ? 'wow' : 'happy';
  },
  // wind it on, breathe out, rip
  practise(o, t, p, ask = MUTE) {
    t = own(t, p) % PRACTISE.end;
    PRACTISE.sample(o, t, ask);
    // drawn and pulled the weight is where the pose has it, and not over both feet
    const u = t % SECOND;
    if (u > 1.3 && u < 3.7) ask.balance = 0;
    return u > 2.75 && u < 5 ? 'grin' : 'happy';
  },
  stretch(o, t, p, ask = MUTE) {
    STRETCH.sample(o, own(t, p), ask);
    return 'happy';
  },
  groove(o, t, p, ask = MUTE) {
    GROOVE.sample(o, t, ask);
    return 'happy';
  },
  coach(o, t, p, ask = MUTE) {
    const u = own(t, p) % COACH.end;
    COACH.sample(o, u, ask);
    clap(o, t, up(u, 2.95, 4.75, 0.3), ask);
    hail(o, p, ask);
    return u > 2.8 && u < 6.4 ? 'grin' : 'happy';
  },
  // squats before the cat, and holds out a hand
  cat(o, t, p, ask = MUTE) {
    CAT.sample(o, t, ask);
    ask.balance = 1; // on their toes, and steady
    o[C.R.curl] += 0.35 * up(t % CAT.end, 2.1, 3.3) * abs(sin(t * 8));
    return now(t, CAT, 2, 3.8) ? 'grin' : 'happy';
  },
  // a Lil Ripper goes round on the palm, and up, and is there again
  trick(o, t, p, ask = MUTE) {
    TRICK.sample(o, t, ask);
    if (t % TRICK.end < 3.2) HIP_L(ask);
    return now(t, TRICK, 3.7, 4.5) ? 'wow' : 'happy';
  },
  // the two at the bowl. p.duel: 'wait' 'ready' 'rip' 'spin' 'won' 'lost'
  duel(o, t, p, ask = MUTE) {
    const s = p.duel || 'wait',
      u = p.duelT || 0;
    ask.key = 'duel' + s;
    if (s === 'ready') READY.sample(o, u);
    else if (s === 'rip') RIP.sample(o, u);
    else if (s === 'spin') {
      SPIN.sample(o, u, ask);
      if (p.stir > 0.02) o[C.chest.bend] -= p.stir * 10;
    } else if (s === 'won') return joy(o, u, p, ask);
    else if (s === 'lost') {
      // a laugh, hands on the head, and then they clap for the other one
      (p.tall < 1.45 ? LOSES : LOSE).sample(o, u, ask);
      clap(o, u, up(u, 1.9, 4.2, 0.3), ask);
      return u < 0.8 ? 'wow' : 'happy';
    } else return stands(o);
    return p.stir > 0.4 ? 'wow' : 'happy';
  },
  // ---- the neighbours at work
  cook(o, t, p, ask = MUTE) {
    COOK.sample(o, t, ask);
    const k = up(t % COOK.end, 0.1, 4.1, 0.3);
    o[C.R.fwd] += k * sin(t * 4.2) * 6;
    o[C.R.twist] += k * cos(t * 4.2) * 9;
    return now(t, COOK, 5.9, 7.2) ? 'grin' : 'happy';
  },
  // turns the cakes one after the other, wipes his forehead, looks up
  fry(o, t, p, ask = MUTE) {
    FRY.sample(o, t, ask);
    return now(t, FRY, 4.6, 7.4) ? 'grin' : 'happy';
  },
  sweep(o, t, p, ask = MUTE) {
    SWEEP.sample(o, t, ask);
    // both hands are on one straight pole
    POLE.sample(tmp, t);
    const [gx, gy, gz, x, y, z] = tmp,
      k = 27 / Math.hypot(gx - x, gy - y, gz - z);
    ask.hand('L', 'body', x / 100, y / 100, z / 100);
    ask.hand('R', 'body', (x + (gx - x) * k) / 100, (y + (gy - y) * k) / 100, (z + (gz - z) * k) / 100);
    return now(t, SWEEP, 5.5, 9) ? 'happy' : 'neutral';
  },
  water(o, t, p, ask = MUTE) {
    WATER.sample(o, own(t, p), ask);
    p.tip = pouring(o);
    return 'happy';
  },
  // on a low stool: one hand turns the wheel, the other holds it
  mend(o, t, p, ask = MUTE) {
    MEND.sample(o, t, ask);
    if (!(p.seat > 0)) ask.balance = 1; // no stool here: a squat
    // two pushes on top of the rim, and it runs. Meanwhile his hands are on his knees, and when it is out they go back to it. The wheel stands
    // on the ground, whatever he does (props.js)
    const q = (p.tall || 1.68) / 1.68,
      back = p.back ?? 0.45,
      z = 0.5 - back,
      u = t % MEND.end,
      still = max(1 - soft(1, 1.35, u), soft(6.9, 7.3, u));
    mendHand(ask, back, 'R', still, -0.02 / q, 0.54 / q, (z - 0.2) / q);
    let a = -0.32,
      k = u < PUSH.at[0] ? 1 : soft(6.9, 7.3, u);
    for (let i = 0; i < PUSH.at.length; i++) {
      const at = PUSH.at[i];
      if (u > at - 0.8) k = max(k, up(u, at - 0.8, at + 0.42, 0.37));
      if (u < at + 0.45) a += 0.5 * soft(at - 0.33, at + 0.05, u);
    }
    mendHand(ask, back, 'L', k, 0.015, (0.335 + 0.29 * cos(a)) / q, (z + 0.29 * sin(a)) / q);
    return now(t, MEND, 4.2, 6.8) ? 'wow' : 'happy';
  },
  tidy(o, t, p, ask = MUTE) {
    TIDY.sample(o, own(t, p), ask);
    const k = soft(24, 38, o[C.R.fwd]); // as long as the arm is out over the counter
    o[C.R.fwd] += k * sin(t * 7) * 4;
    o[C.R.twist] += k * cos(t * 7) * 5;
    return 'happy';
  },
  // both hands on his stick
  cane(o, t, p, ask = MUTE) {
    CANE.sample(o, own(t, p), ask);
    CANE_(ask, 0.48 - (p.back ?? 0.45));
    return now(own(t, p), CANE, 4.6, 8.6) ? 'grin' : 'happy';
  },
  // ---- the smallest
  plop(o, t, p, ask = MUTE) {
    const u = (t + p.n) % 6.5,
      c = up(u, 1.4, 3.2, 0.2);
    o.set(STAND);
    o[C.hips.tilt] = 4;
    for (let i = 0; i < 2; i++)
      (o[FOOT_C[i].fwd] = 70), (o[FOOT_C[i].out] = 17), (o[FOOT_C[i].up] = 21), (o[FOOT_C[i].heel] = -38);
    for (let i = 0; i < 2; i++)
      (o[ARMS_C[i].fwd] = 28 + c * (14 + 22 * abs(sin(t * 7)))), (o[ARMS_C[i].out] = 22), (o[ARMS_C[i].elbow] = 40);
    o[C.head.down] = 8 - c * 6;
    o[C.head.tilt] = up(u, 4, 6, 0.4) * 9;
    return c > 0.3 ? 'grin' : 'happy';
  },
  babble(o, t, p, ask = MUTE) {
    const u = t % 5,
      c = up(u, 0.8, 2.6, 0.2);
    o.set(STAND);
    for (let i = 0; i < 2; i++)
      (o[ARMS_C[i].fwd] = 26 + c * 34), (o[ARMS_C[i].out] = 24 + c * 14 * abs(sin(t * 8))), (o[ARMS_C[i].elbow] = 40);
    o[C.hips.up] -= 1 + c * abs(sin(t * 7)) * 2.5;
    o[C.head.tilt] = up(u, 3.2, 4.8, 0.4) * 8;
    return c > 0.4 ? 'grin' : 'wow';
  },
  // arms up: she wants to be picked up
  reach(o, t, p, ask = MUTE) {
    const u = t % 5,
      k = up(u, 0.5, 3.8, 0.35),
      j = up(u, 1.2, 3.2, 0.2);
    o.set(STAND);
    for (let i = 0; i < 2; i++) {
      const a = ARMS_C[i];
      o[a.fwd] = 24 + k * 108;
      o[a.out] = 22;
      o[a.elbow] = 34;
      o[a.curl] = 0.2 + 0.5 * j * abs(sin(t * 6));
    }
    o[C.head.down] = -14 * k;
    o[C.hips.up] -= 2 * j * abs(sin(t * 6));
    return 'happy';
  },
  // down to a dog, one hand on its back, to and fro. The player does this one, too (dogs.js)
  stroke(o, t, p, ask = MUTE) {
    const d = soft(0, 0.5, t) * (1 - soft(2.4, 2.9, t));
    mixPose(o, EVEN, DOWN, d);
    ask.balance = 1 - d;
    const k = soft(0.4, 0.65, t) * (1 - soft(2.2, 2.4, t));
    o[C.R.fwd] += k * sin(t * 6.5) * 9;
    o[C.R.elbow] -= k * sin(t * 6.5) * 4;
    o[C.head.tilt] = k * 7;
    return 'happy';
  },
  // ---- not a habit: after a battle with you
  joy,
  bravo(o, t, p, ask = MUTE) {
    PRAISE.sample(o, t, ask);
    clap(o, t, up(t, -0.2, 2.6, 0.25), ask);
    return t < 2.6 ? 'grin' : 'happy';
  },
};
const HID = on(K.KNEES, { hips: { down: 20, tilt: 24 }, head: { down: 0 } }),
  HIDE = film([[HID, 1.9, 0.45, KNEES], [on(HID, { hips: { down: 9, left: 9, lean: -5, tilt: 14, fwd: -8 }, chest: { lean: 17, bend: 6 }, head: { tilt: 10, down: 0, turn: 8 } }), 1.5, 0.2], [on(HID, { hips: { down: 23 }, chest: { bend: 19 } }), 1.2, 0.5]]), // prettier-ignore
  bites = (u) => (u > 1 && u < 1.7) || (u > 4.4 && u < 5.1);
function mendHand(ask, back, side, k, x, y, zz) {
  const s = side === 'L' ? 1 : -1;
  ask.hand(
    side,
    'body',
    0.18 * s * (1 - k) + x * k,
    0.575 * (1 - k) + y * k + 0.16 * k * (1 - k),
    (0.29 - back) * (1 - k) + zz * k,
  );
}
function joy(o, t, p, ask) {
  JOY.sample(o, t, ask);
  hop(o, (t - 0.2) / 0.34, 14);
  hop(o, (t - 0.86) / 0.32, 11);
  return t < 4 ? 'grin' : 'happy';
}
export { TOSS, PUSH };
export const PACE = { joy: 5, bravo: 5, wave: 5, lean: 2.4, nodlean: 2.4, sit: 2.6, hide: 5, stroke: 7, duel: 3.5, duelready: 5, duelrip: 11, duelspin: 3.5, duelwon: 7, duellost: 5, floor: 2.6, sweep: 2.8, water: 2.8, tidy: 2.8 }; // prettier-ignore
/** how much the can is tipped just now, 0..1 */
export const pouring = (o) => max(0, min(1, (o[C.R.fwd] - K.CAN[C.R.fwd]) / (K.POUR[C.R.fwd] - K.CAN[C.R.fwd])));
/** what somebody does instead where there is nothing to sit on */
export const AFOOT = { sit: 'idle', nod: 'idle', doze: 'idle', eatsit: 'eat', play: 'cat' };
export const HOLDS = {
  draw: 'pad',
  eat: 'cake',
  eatsit: 'cake',
  slurp: 'noodles',
  practise: 'cord',
  trick: 'ripper',
  cook: 'ladle',
  fry: 'irons',
  sweep: 'broom',
  water: 'can',
  mend: 'wheel',
  cane: 'cane',
  tidy: 'cloth', // prettier-ignore
};
/** how far the head follows whoever comes near, where it is not all the way */
export const EYES = { doze: 0, hide: 0.5, slurp: 0.35, watch: 0.45, floor: 0.7, play: 0.5, cheer: 0.35, duel: 0, mind: 0.6, practise: 0.4, fry: 0.7, mend: 0.7, sweep: 0.8, plop: 0.7, groove: 0.7 }; // prettier-ignore
/** how far down the eyes look while they do it, 0..-1. The head does not follow */
export const WORK = { watch: -0.4, floor: -0.2, play: -0.5, warm: -0.4, cheer: -0.4, coach: -0.3, duel: -0.45, fry: -0.55, cook: -0.6, tidy: -0.5, sweep: -0.6, water: -0.55, mend: -0.6, practise: -0.4, draw: -0.6, trick: -0.2, cat: -0.5, mind: -0.6, slurp: -0.5 }; // prettier-ignore
export const BUSY = new Set(['duel', 'doze', 'slurp', ...DOING_BUSY]);
// the rig's own: rides, games and the work of the new places (docs/notes/anim.md, Doings)
Object.assign(ACTS, DOINGS);
Object.assign(HOLDS, DOING_HOLDS);
Object.assign(PACE, DOING_PACE);
Object.assign(EYES, DOING_EYES);
Object.assign(WORK, DOING_WORK);
