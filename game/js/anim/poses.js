// The pose library: everything a body can be caught doing, except walking (gait.js). Words and units are explained in pose.js.
// People throw with the right hand. All timings are seconds.
import { pose, raised, Clip, mask, mirror, mixPose, NC, STAND } from './pose.js';
// ---------------------------------------------------------------- standing about
/** weight thrown onto one leg: that hip out and up, the shoulders the other way, the other leg bent and loose. Left leg carries */
const LEAN_L = {
  hips: { left: 8, down: 2.6, fwd: 3, tilt: -5, turn: -13, lean: -10 },
  chest: { bend: 6, turn: 9, lean: 13 },
  head: { tilt: -7, turn: 4 },
  footL: { out: 7, fwd: -4, turn: 8, knee: 0 },
  footR: { out: 19, fwd: 11, turn: 38, knee: 26 },
};
const LEAN_R = {
  hips: { left: -8, down: 2.6, fwd: 3, tilt: -5, turn: 13, lean: 10 },
  chest: { bend: 6, turn: -9, lean: -13 },
  head: { tilt: 7, turn: -4 },
  footL: { out: 19, fwd: 11, turn: 38, knee: 26 },
  footR: { out: 7, fwd: -4, turn: 8, knee: 0 },
};
/** feet planted wide, both knees back, hips forward: nobody moves this one */
const PLANTED = {
  hips: { down: 4.6, fwd: 6, tilt: -9, turn: 6 },
  chest: { bend: 7, turn: -5 },
  head: { tilt: 5, down: -3 },
  footL: { out: 26, fwd: 4, turn: 24, knee: 4 },
  footR: { out: 24, fwd: -5, turn: 28, knee: 4 },
};
/** one ankle in front of the other, on the toes: nowhere to be */
const CROSSED = {
  hips: { left: 5, down: 2.4, fwd: 2, tilt: -4, turn: -6, lean: -8 },
  chest: { bend: 7, turn: 7, lean: 11 },
  head: { tilt: -8 },
  footL: { out: 5, fwd: -3, turn: 12, knee: 0 },
  footR: { out: -9, fwd: 11, turn: 6, heel: 46, knee: 16 },
};
/** the ball rests in a loose hand by the hip, elbow bent: weighing it */
export const HOLD = {
  shrug: 0,
  fwd: 2,
  out: 15,
  twist: 6,
  elbow: 74,
  palm: -52,
  wrist: 4,
  curl: 0.46,
  point: 0.4,
  thumb: 0.5,
};
const HOLD_IDLE = pose({ R: HOLD });
export const HOLD_POSE = HOLD_IDLE;
export const holding = (p) => {
  const o = Float64Array.from(p);
  for (let i = 0; i < NC; i++) if (ARM_R[i]) o[i] = HOLD_IDLE[i];
  return o;
};
export const ARM_R = mask({ R: 1 }),
  ARM_L = mask({ L: 1 }),
  ARMS = mask({ L: 1, R: 1 }),
  /** what the upper body does while the legs are busy walking */
  UPPER = mask({ L: 1, R: 1, chest: 1, head: 1 }),
  FEET = mask({ footL: 1, footR: 1 }),
  ALL = mask({ all: 1 });
// each person stands and waits in their own way: two poses they drift between, and one they fall into now and then
const pocket = {
  shrug: 3,
  push: -4,
  fwd: -14,
  out: 17,
  twist: 26,
  elbow: 52,
  palm: 26,
  wrist: 4,
  curl: 0.3,
  point: 0.25,
  thumb: 0.1,
};
const onHip = {
  shrug: 4,
  push: 4,
  fwd: -22,
  out: 42,
  twist: 56,
  elbow: 96,
  palm: -10,
  wrist: 42,
  curl: 0.5,
  point: 0.4,
  thumb: 0.2,
};
/** arms folded: level across the ribs, one over the other, and each hand lies on the other arm. Nobody has to have them pushed apart */
export const FOLDED = {
  L: { shrug: 1, push: 29, fwd: 27, out: 13, twist: 81, elbow: 92, palm: -27, wrist: -16, curl: 0.5, point: 0.42, thumb: 0.25 },
  R: { shrug: 1, push: 33, fwd: 19, out: 12, twist: 70, elbow: 115, palm: -21, wrist: -15, curl: 0.5, point: 0.42, thumb: 0.25 },
};
/** places a hand can rest: bone, then sideways, up and forward from it, for the drawn body */
export const SPOTS = {
  hip: ['hips', 0.148, 0.045, 0.012],
  pocket: ['hips', 0.152, -0.075, 0.05],
  belt: ['hips', 0.128, 0.01, 0.085],
  head: ['head', 0.07, 0.165, 0.02],
  nape: ['head', 0.045, 0.02, -0.105],
  back: ['hips', -0.03, -0.055, -0.15],
  held: ['hips', -0.12, -0.03, -0.14],
  cheek: ['head', 0.118, 0.032, 0.062],
};
/** which hand rests where in each of the idles below. A hand with a ball in it has better things to do */
export const TOUCH = {
  flowing: [null, { L: 'hip' }, null],
  springy: [{ L: 'pocket' }, { L: 'pocket', R: 'pocket' }, { L: 'hip' }],
  lazy: [{ L: 'hip' }, { L: 'pocket' }, { L: 'hip', R: 'hip' }],
  eager: [{ L: 'hip', R: 'hip' }, null, { L: 'pocket' }],
  heavy: [null, { L: 'pocket', R: 'pocket' }, null],
  careful: [null, { L: 'pocket', R: 'pocket' }, null],
  showoff: [{ L: 'hip' }, { L: 'nape' }, { L: 'hip', R: 'hip' }],
  dancer: [{ L: 'hip' }, null, { L: 'nape' }],
  runner: [{ L: 'hip' }, null, { L: 'hip', R: 'hip' }],
  loose: [{ L: 'pocket' }, null, { L: 'nape' }],
  steady: [null, { L: 'pocket' }, { L: 'hip', R: 'hip' }],
  sneaky: [null, null, { L: 'hip' }],
  square: [{ L: 'hip', R: 'hip' }, null, null],
  lanky: [{ L: 'pocket', R: 'pocket' }, { L: 'nape' }, { L: 'hip' }],
  breezy: [{ L: 'hip', R: 'hip' }, null, { L: 'hip' }],
};
export const IDLES = {
  // tall and easy, nothing to prove: hands low and open, weight on one leg, now and then a wrist turned over
  flowing: [
    pose({
      hips: { left: 5, down: 1, fwd: 4, tilt: -5, turn: -10, lean: -6 },
      chest: { bend: -5, turn: 8, lean: 8 },
      head: { down: -5, tilt: -3 },
      L: {
        shrug: -4,
        push: -6,
        fwd: -4,
        out: 24,
        twist: -14,
        elbow: 22,
        palm: -30,
        wrist: -24,
        curl: 0.2,
        point: 0.08,
        thumb: 0.05,
      },
      R: {
        shrug: -4,
        push: -4,
        fwd: 6,
        out: 20,
        twist: -10,
        elbow: 30,
        palm: -24,
        wrist: -20,
        curl: 0.2,
        point: 0.08,
        thumb: 0.05,
      },
      footL: { out: 6, fwd: -5, turn: 12 },
      footR: { out: 13, fwd: 15, turn: 26, knee: 8 },
    }),
    pose({
      ...LEAN_R,
      hips: { ...LEAN_R.hips, down: 1.4, left: -7 },
      chest: { bend: -4, turn: -8, lean: -11 },
      head: { down: -5, tilt: 4 },
      L: onHip,
    }),
    // one hand turned over in front, looking at the nails
    pose({
      hips: { left: 6, down: 1, fwd: 4, tilt: -5, turn: -8, lean: -7 },
      chest: { bend: -4, turn: 6, lean: 9 },
      head: { down: 12, tilt: 6, turn: 10 },
      L: {
        shrug: 0,
        push: 6,
        fwd: 34,
        out: 20,
        twist: 20,
        elbow: 100,
        palm: -60,
        wrist: -26,
        curl: 0.3,
        point: 0.1,
        thumb: 0.1,
      },
      footL: { out: 6, fwd: -5, turn: 12 },
      footR: { out: 13, fwd: 15, turn: 26, knee: 8 },
    }),
  ],
  springy: [pose({ ...LEAN_L, L: pocket }), pose({ ...LEAN_R, arms: pocket }), pose({ ...LEAN_R, L: onHip })],
  lazy: [
    pose({
      ...LEAN_R,
      hips: { ...LEAN_R.hips, left: -9.5, turn: 17, lean: 13 },
      chest: { bend: 1, turn: -12, lean: -16 },
      L: onHip,
    }),
    pose({ ...CROSSED, L: pocket }),
    pose({ ...PLANTED, arms: onHip }),
  ],
  eager: [
    pose({ ...PLANTED, chest: { bend: 0, turn: -5 }, arms: onHip }),
    pose({ ...LEAN_L, chest: { bend: -2, turn: 9, lean: 12 }, L: { fwd: -6, out: 24, twist: 16, elbow: 38 } }),
    pose({ ...LEAN_R, chest: { bend: -2, turn: -9, lean: -12 }, L: pocket }),
  ],
  // wide and solid, arms hanging clear of the body. Nothing moves that does not have to
  heavy: [
    pose({
      ...PLANTED,
      hips: { down: 5, fwd: 7, tilt: -11, turn: 5 },
      chest: { bend: 9, turn: -4 },
      head: { down: 5 },
      arms: {
        shrug: -3,
        push: 4,
        fwd: 2,
        out: 27,
        twist: 22,
        elbow: 26,
        palm: 4,
        wrist: 6,
        curl: 0.55,
        point: 0.5,
        thumb: 0.4,
      },
    }),
    pose({
      ...LEAN_L,
      hips: { ...LEAN_L.hips, left: 6, lean: -7 },
      chest: { bend: 7, turn: 6, lean: 8 },
      arms: pocket,
    }),
    pose({ ...PLANTED, ...FOLDED }),
  ],
  // small: feet close and a little inwards, elbows in, one hand holding the other arm
  careful: [
    pose({
      hips: { left: 3, down: 2, fwd: 1, tilt: 2, turn: -5, lean: -4 },
      chest: { bend: 7, turn: 3, lean: 4 },
      head: { tilt: -7, down: 3 },
      footL: { out: 7, fwd: -2, turn: -2 },
      footR: { out: 8, fwd: 5, turn: -10, knee: 6, heel: 6 },
      L: {
        shrug: 6,
        push: 6,
        fwd: 20,
        out: 5,
        twist: 52,
        elbow: 84,
        palm: -20,
        wrist: 4,
        curl: 0.45,
        point: 0.35,
        thumb: 0.3,
      },
      R: { shrug: 5, push: 3, fwd: 4, out: 6, twist: 10, elbow: 20, curl: 0.35, point: 0.3, thumb: 0.2 },
    }),
    pose({
      hips: { left: -3, down: 2, fwd: 0, tilt: 3, turn: 6, lean: 4 },
      chest: { bend: 9, turn: -5, lean: -4 },
      head: { tilt: 6, down: 4 },
      footL: { out: 8, fwd: 6, turn: -6, knee: 8, heel: 10 },
      footR: { out: 7, fwd: -2, turn: 4 },
      arms: { ...pocket, shrug: 7 },
    }),
    pose({
      hips: { down: 1, fwd: 0, tilt: 2 },
      chest: { bend: 5 },
      head: { down: 2 },
      feet: { out: 6, turn: 2 },
      arms: {
        shrug: 5,
        push: -5,
        fwd: -22,
        out: 10,
        twist: 36,
        elbow: 50,
        palm: 50,
        wrist: 8,
        curl: 0.4,
        point: 0.35,
        thumb: 0.3,
      },
    }),
  ],
  // on show: chest out, chin up, one leg set aside like in a picture
  showoff: [
    pose({
      hips: { left: 10, down: 3.6, fwd: 5, tilt: -8, turn: -22, lean: -13 },
      chest: { bend: -3, turn: 15, lean: 17 },
      head: { tilt: -6, down: -5, turn: 8 },
      footL: { out: 6, fwd: -6, turn: 14 },
      footR: { out: 31, fwd: 12, turn: 44, knee: 8 },
      L: { ...onHip, out: 50 },
    }),
    pose({
      ...LEAN_R,
      hips: { ...LEAN_R.hips, left: -10, lean: 13 },
      chest: { bend: -4, turn: -10, lean: -17 },
      head: { down: -6, tilt: 5 },
      L: {
        shrug: 9,
        push: -4,
        fwd: 118,
        out: 62,
        twist: 30,
        elbow: 128,
        palm: 0,
        wrist: 10,
        curl: 0.3,
        point: 0.2,
        thumb: 0.2,
      },
    }),
    pose({ ...PLANTED, chest: { bend: -4, turn: -5 }, head: { down: -7 }, arms: { ...onHip, out: 50 } }),
  ],
  // one hip after the other, a foot always about to go somewhere
  dancer: [
    pose({
      hips: { left: 11, down: 2, fwd: 2, tilt: -7, turn: -16, lean: -15 },
      chest: { bend: 1, turn: 13, lean: 19 },
      head: { tilt: -10, down: -2 },
      footL: { out: 5, fwd: -3, turn: 16 },
      footR: { out: 24, fwd: 16, turn: 30, heel: 34, knee: 20 },
      L: { ...onHip, wrist: 60 },
    }),
    pose({
      ...CROSSED,
      hips: { ...CROSSED.hips, left: 8, lean: -12 },
      chest: { bend: 0, turn: 10, lean: 15 },
      L: { shrug: 2, fwd: 8, out: 34, twist: 6, elbow: 30, palm: 0, wrist: -46, curl: 0.12, point: 0, thumb: 0 },
    }),
    pose({
      ...LEAN_R,
      hips: { ...LEAN_R.hips, left: -11, lean: 15 },
      chest: { bend: -2, turn: -12, lean: -18 },
      footL: { out: 22, fwd: 14, turn: 26, heel: 30, knee: 22 },
      L: { shrug: 9, push: -4, fwd: 118, out: 62, twist: 30, elbow: 128, wrist: 10, curl: 0.3, point: 0.2, thumb: 0.2 },
    }),
  ],
  // already leaning the way they will go, one heel up, elbows bent
  runner: [
    pose({
      hips: { left: 3, down: 5, fwd: 7, tilt: 8, turn: -8, lean: -3 },
      chest: { bend: 5, turn: 6, lean: 3 },
      head: { down: -6 },
      footL: { out: 9, fwd: 16, turn: 4, knee: 8 },
      footR: { out: 11, fwd: -20, turn: 12, heel: 48, knee: 6 },
      L: { ...onHip, out: 36 },
    }),
    pose({
      hips: { left: -5, down: 3, fwd: 3, tilt: 2, turn: 10, lean: 6 },
      chest: { bend: 3, turn: -7, lean: -7 },
      footL: { out: 13, fwd: 10, turn: 12, heel: 26, knee: 16 },
      footR: { out: 8, fwd: -6, turn: 10 },
      L: { shrug: 1, push: -8, fwd: -24, out: 16, twist: 14, elbow: 72, wrist: 6, curl: 0.6, point: 0.5, thumb: 0.4 },
    }),
    pose({
      hips: { down: 13, fwd: -8, tilt: 34 },
      chest: { bend: 22 },
      head: { down: -14 },
      feet: { out: 16, turn: 14, knee: 8 },
      arms: { shrug: 8, push: 8, fwd: 24, out: 24, twist: 40, elbow: 40, curl: 0.4, point: 0.3, thumb: 0.2 },
    }),
  ],
  // hung up by the belt loops: hips out in front, shoulders round, knees soft
  loose: [
    pose({
      hips: { left: 7, down: 5.5, fwd: 11, tilt: -16, turn: -9, lean: -8 },
      chest: { bend: 19, turn: 6, lean: 10 },
      head: { tilt: -10, down: -4 },
      footL: { out: 10, fwd: -2, turn: 22, knee: 8 },
      footR: { out: 22, fwd: 16, turn: 40, knee: 22 },
      L: { ...pocket, shrug: -4 },
    }),
    pose({
      hips: { left: -8, down: 6, fwd: 10, tilt: -14, turn: 14, lean: 10 },
      chest: { bend: 21, turn: -10, lean: -13 },
      head: { tilt: 11 },
      footL: { out: 20, fwd: 14, turn: 36, knee: 26 },
      footR: { out: 9, fwd: -3, turn: 20, knee: 8 },
      L: { shrug: -7, push: 8, fwd: 6, out: 8, twist: 4, elbow: 9, wrist: 10, curl: 0.24, point: 0.18, thumb: 0.1 },
    }),
    pose({
      ...CROSSED,
      hips: { left: 6, down: 4, fwd: 9, tilt: -13, turn: -7, lean: -9 },
      chest: { bend: 17, turn: 8, lean: 11 },
      L: { shrug: 6, push: -4, fwd: 112, out: 66, twist: 30, elbow: 128, wrist: 10, curl: 0.3, point: 0.2, thumb: 0.2 },
    }),
  ],
  // straight as a rule, feet together, the free hand behind the back
  steady: [
    // feet set wide, weight in the middle, big hands hanging open
    pose({
      hips: { down: 3, fwd: 3, tilt: -2, turn: -3 },
      chest: { bend: 2, turn: 2 },
      head: { down: 2 },
      arms: {
        shrug: 1,
        push: 2,
        fwd: 4,
        out: 27,
        twist: 14,
        elbow: 26,
        palm: 6,
        wrist: 6,
        curl: 0.4,
        point: 0.34,
        thumb: 0.3,
      },
      footL: { out: 19, fwd: 3, turn: 20, knee: 8 },
      footR: { out: 19, fwd: -3, turn: 22, knee: 8 },
    }),
    // a thumb in the pocket
    pose({
      hips: { left: 3, down: 2.4, fwd: 2, turn: -5, lean: -3 },
      chest: { bend: 3, turn: 4, lean: 3 },
      head: { tilt: -4, down: 3 },
      footL: { out: 16, fwd: -2, turn: 18, knee: 4 },
      footR: { out: 20, fwd: 9, turn: 28, knee: 10 },
      L: pocket,
    }),
    // hands on the hips, like watching a practice
    pose({
      hips: { down: 2, fwd: 4, tilt: -4 },
      chest: { bend: -2 },
      head: { down: 1 },
      footL: { out: 20, fwd: 4, turn: 22, knee: 6 },
      footR: { out: 20, fwd: -4, turn: 22, knee: 6 },
      arms: onHip,
    }),
  ],
  // low, on the toes, hands up in front like somebody behind a curtain
  sneaky: [
    pose({
      hips: { left: 4, down: 9, fwd: -4, tilt: 14, turn: -16, lean: -4 },
      chest: { bend: 17, turn: 8, lean: 6 },
      head: { down: -4, tilt: -9, turn: 6 },
      footL: { out: 6, fwd: -10, turn: 6, heel: 18, knee: 8 },
      footR: { out: 6, fwd: 14, turn: 0, heel: 34, knee: 8 },
      L: {
        shrug: 12,
        push: 6,
        fwd: 26,
        out: 12,
        twist: 20,
        elbow: 104,
        palm: 20,
        wrist: 48,
        curl: 0.3,
        point: 0.2,
        thumb: 0.2,
      },
    }),
    pose({
      hips: { left: -5, down: 7, fwd: -2, tilt: 10, turn: 14, lean: 6 },
      chest: { bend: 15, turn: -8, lean: -7 },
      head: { tilt: 10 },
      footL: { out: 4, fwd: 11, turn: -6, heel: 40, knee: 4 },
      footR: { out: 8, fwd: -5, turn: 8, knee: 8 },
      L: {
        shrug: 9,
        push: -6,
        fwd: -26,
        out: 14,
        twist: 44,
        elbow: 64,
        palm: 50,
        wrist: 8,
        curl: 0.4,
        point: 0.3,
        thumb: 0.3,
      },
    }),
    pose({ ...CROSSED, chest: { bend: 11, turn: 8, lean: 9 }, L: onHip }),
  ],
  // built of right angles: feet under the shoulders and a bit more, chest straight ahead, fists
  square: [
    pose({
      hips: { down: 3, fwd: 2, tilt: -2 },
      chest: { bend: -2 },
      head: { down: 1 },
      feet: { out: 23, turn: 14, knee: 2 },
      arms: { ...onHip, out: 50, twist: 50 },
    }),
    pose({
      hips: { down: 3, fwd: 2 },
      chest: { bend: -1 },
      feet: { out: 24, turn: 12 },
      arms: {
        shrug: 1,
        push: -4,
        fwd: 0,
        out: 23,
        twist: 6,
        elbow: 14,
        palm: 0,
        wrist: 0,
        curl: 0.8,
        point: 0.72,
        thumb: 0.6,
      },
    }),
    pose({ hips: { down: 3, fwd: 3, tilt: -4 }, chest: { bend: 0 }, feet: { out: 24, turn: 14 }, ...FOLDED }),
  ],
  guard: (() => {
    // at ease: hands behind the back
    const b = {
        shrug: 1,
        push: -7,
        fwd: -28,
        out: 16,
        twist: 40,
        elbow: 62,
        palm: 60,
        wrist: 10,
        curl: 0.5,
        point: 0.45,
        thumb: 0.4,
      },
      a = {
        hips: { down: 1.6, tilt: 1 },
        chest: { bend: -5 },
        footL: { out: 14, turn: 14 },
        footR: { out: 14, turn: 14 },
        L: b,
        R: b,
      };
    return [
      pose(a),
      pose({ ...a, hips: { left: 3, down: 2, lean: -3, tilt: 1 }, chest: { bend: -4, lean: 3 } }),
      pose({ ...a, hips: { left: -3, down: 2, lean: 3, tilt: 1 }, chest: { bend: -4, lean: -3 } }),
    ];
  })(),
  // hands deep in the pockets and rocked onto one leg; a hand at the back of the neck, laughing at something; up on the toes
  lanky: [
    pose({ ...LEAN_L, chest: { bend: 11, turn: 6, lean: 9 }, head: { down: -3, tilt: -9 }, arms: pocket }),
    pose({
      ...LEAN_R,
      chest: { bend: 2, turn: -8, lean: -9 },
      head: { down: 8, tilt: 9, turn: 8 },
      L: {
        shrug: 10,
        push: -4,
        fwd: 116,
        out: 58,
        twist: 30,
        elbow: 132,
        wrist: 10,
        curl: 0.3,
        point: 0.2,
        thumb: 0.2,
      },
    }),
    pose({
      hips: { up: 1, fwd: 3, tilt: -4, turn: 6 },
      chest: { bend: -4 },
      head: { down: -7, tilt: 5 },
      L: onHip,
      footL: { out: 11, fwd: -2, turn: 14, heel: 26, knee: 4 },
      footR: { out: 11, fwd: 2, turn: 14, heel: 26, knee: 4 },
    }),
  ],
  // both hands on the hips; a little wave from beside the shoulder; a hip out and the head on one side
  breezy: [
    pose({
      hips: { down: 1, fwd: 2, tilt: -4, turn: -6 },
      chest: { bend: -5, turn: 4 },
      head: { down: -5, tilt: 6 },
      arms: onHip,
      footL: { out: 12, fwd: -2, turn: 16 },
      footR: { out: 12, fwd: 4, turn: 20, knee: 8 },
    }),
    pose({
      ...LEAN_L,
      head: { down: -6, tilt: -12, turn: 8 },
      L: {
        shrug: 2,
        push: 4,
        fwd: 40,
        out: 44,
        twist: -40,
        elbow: 120,
        palm: -60,
        wrist: -24,
        curl: 0.08,
        point: 0,
        thumb: 0,
      },
    }),
    pose({ ...LEAN_R, head: { down: -3, tilt: 12, turn: -6 }, L: onHip }),
  ],
};
/**
 * How somebody moves: `moves` in their file under cast/. Shares of the ordinary, except
 *   slouch, chin: degrees forward and down. poke: chin out, radians. light: how much they bounce while waiting for a ball
 *   low: cm the hips are lower. wide: metres the feet are further apart. out, elbow: degrees more on both arms. back: walks with the
 *   hands behind the back. face: their face when nothing is going on
 * and at a run: lift: how high the feet are carried. tilt: degrees the hips lean forward more. hang: how far the arms hang instead of bending, only while walking
 * The same name is a key of IDLES, TOUCH, SIMPLE and AWAIT, so a new way to move needs all five. WALKS and RUNS are extra
 */
export const STYLES = {
  flowing: {
    bounce: 0.6,
    sway: 1.35,
    arms: 1.05,
    twist: 1.3,
    slouch: -6,
    chin: -4,
    stride: 1.16,
    poke: -0.01,
    light: 0.3,
    face: 'smug',
    lift: 0.85,
    out: 5,
  },
  springy: { bounce: 1.15, sway: 1, arms: 1, twist: 1, slouch: 3, chin: 0, stride: 1, poke: 0.2, light: 1 },
  lazy: {
    bounce: 0.5,
    sway: 1.6,
    arms: 0.5,
    twist: 1.25,
    slouch: 12,
    chin: -3,
    stride: 1.1,
    poke: 0.12,
    light: 0.12,
    face: 'smug',
    low: 5,
    lift: 0.72,
    hang: 0.75,
    tilt: -3,
  },
  eager: {
    bounce: 1.4,
    sway: 0.8,
    arms: 1.2,
    twist: 0.9,
    slouch: -3,
    chin: -2,
    stride: 0.84,
    poke: 0.16,
    light: 1.7,
    face: 'happy',
    lift: 1.22,
  },
  heavy: {
    bounce: 0.9,
    sway: 1.5,
    arms: 0.8,
    twist: 1.35,
    slouch: 1,
    chin: 4,
    stride: 0.96,
    poke: 0.02,
    light: 0.6,
    lift: 0.9,
    wide: 0.05,
    low: 2,
    out: 6,
  },
  careful: {
    bounce: 0.85,
    sway: 0.55,
    arms: 0.45,
    twist: 0.7,
    slouch: 6,
    chin: 4,
    stride: 0.8,
    poke: 0.24,
    light: 0.7,
    lift: 0.75,
  },
  showoff: {
    bounce: 1.3,
    sway: 1.2,
    arms: 1.45,
    twist: 1.4,
    slouch: -7,
    chin: -5,
    stride: 1,
    poke: 0.02,
    light: 0.6,
    face: 'grin',
    lift: 1.25,
  },
  dancer: {
    bounce: 1.3,
    sway: 1.7,
    arms: 0.7,
    twist: 1.6,
    slouch: -4,
    chin: -2,
    stride: 1.08,
    poke: 0.02,
    light: 1.3,
    wide: -0.02,
    face: 'happy',
    lift: 1.2,
  },
  runner: {
    bounce: 1.15,
    sway: 0.7,
    arms: 1.35,
    twist: 1.1,
    slouch: 6,
    chin: -5,
    stride: 1.08,
    poke: 0.14,
    light: 1.45,
    low: 1.5,
    elbow: 26,
    lift: 1.08,
  },
  loose: {
    bounce: 1.25,
    sway: 1.45,
    arms: 0.8,
    twist: 1.2,
    slouch: 9,
    chin: -4,
    stride: 1.06,
    poke: 0.3,
    light: 0.3,
    low: 2.5,
    wide: 0.03,
    elbow: -8,
    lift: 0.9,
  },
  // slow and heavy: broad steps, the shoulders roll, the arms hang clear of a big chest
  steady: {
    bounce: 0.7,
    sway: 1.45,
    arms: 0.7,
    twist: 0.9,
    slouch: 0,
    chin: 1,
    stride: 0.9,
    poke: 0.05,
    light: 0,
    wide: 0.035,
    out: 11,
    hang: 0.5,
    lift: 0.7,
    tilt: -3,
  },
  sneaky: {
    bounce: 0.7,
    sway: 0.9,
    arms: 0.3,
    twist: 0.9,
    slouch: 13,
    chin: -7,
    stride: 1.02,
    poke: 0.26,
    light: 1.1,
    low: 8,
    wide: -0.03,
    elbow: 40,
    face: 'smug',
    lift: 0.85,
  },
  square: {
    bounce: 0.5,
    sway: 0.25,
    arms: 0.7,
    twist: 0.12,
    slouch: -7,
    chin: 1,
    stride: 0.76,
    poke: 0,
    light: 0.4,
    wide: 0.045,
    out: 10,
    elbow: 8,
    lift: 1.05,
    tilt: -4,
  },
  guard: {
    bounce: 0.8,
    sway: 0.7,
    arms: 0.5,
    twist: 0.7,
    slouch: -4,
    chin: 2,
    stride: 0.98,
    poke: 0.04,
    light: 0.6,
    back: 1,
  },
  // all legs: long easy strides with a bounce at the top of each, the arms swinging from loose shoulders
  lanky: {
    bounce: 1.4,
    sway: 1.15,
    arms: 1.2,
    twist: 1.15,
    slouch: 8,
    chin: -3,
    stride: 1.18,
    poke: 0.22,
    light: 0.9,
    face: 'happy',
    low: 1,
    lift: 1.3,
    out: 3,
  },
  // seen it all and enjoys it still: a straight back, neat quick steps, at a stroll the hands behind the back
  dapper: {
    bounce: 0.75,
    sway: 0.6,
    arms: 0.75,
    twist: 0.8,
    slouch: -3,
    chin: -1,
    stride: 0.8,
    poke: 0.05,
    light: 0.4,
    face: 'happy',
    back: 1,
    lift: 0.8,
    tilt: -4,
  },
  // quick and sunny: upright, a swing in the step, always about to laugh
  breezy: {
    bounce: 1.4,
    sway: 1.3,
    arms: 1.05,
    twist: 1.25,
    slouch: 1, // -3 in Risky Business: leaning back, the trousers came through her jumper at a walk (tests/body-cloth.test.mjs)
    chin: -3,
    stride: 0.96,
    poke: 0.06,
    light: 1.15,
    face: 'happy',
    lift: 1.05,
  },
};
/** what each way to run adds to the ordinary run: centimetres and degrees on top, as in a pose. Not there: nothing */
const more = (words) => {
  const zero = pose({}, null);
  return pose(words, zero);
};
export const RUNS = {
  // upright, long and smooth, the arms like oars
  flowing: more({
    hips: { fwd: 2, tilt: -2 },
    chest: { bend: -4 },
    head: { down: -2 },
    arms: {
      shrug: -4,
      fwd: -4,
      out: 12,
      twist: -10,
      elbow: -14,
      palm: -6,
      wrist: -10,
      curl: -0.18,
      point: -0.16,
      thumb: -0.16,
    },
  }),
  // like everybody, with the elbows out of the way of the knees
  springy: more({ arms: { out: 4 } }),
  // chin up, fists high: every run is a race
  eager: more({
    hips: { tilt: 4 },
    chest: { bend: 2 },
    head: { down: -5 },
    arms: { shrug: 5, fwd: 12, out: 8, elbow: 10 },
  }),
  // a wardrobe on the move: upright, elbows out, fists low
  heavy: more({
    hips: { tilt: -4 },
    arms: { shrug: 5, fwd: -4, out: 14, twist: 10, elbow: -14 },
  }),
  // in no hurry even now: upright, the elbows close, the hands low before the belt
  lazy: more({
    hips: { tilt: -3 },
    chest: { bend: -4 },
    arms: { shrug: -1, fwd: 9, out: 7, twist: -12, elbow: 10, curl: -0.04, point: -0.04 },
  }),
  // hands up before the chest, small steps
  careful: more({
    chest: { bend: 4 },
    head: { down: 2 },
    arms: { shrug: 5, push: 4, fwd: 12, out: -2, twist: 8, elbow: 16, wrist: 4 },
  }),
  // chest first, chin up, knees and fists high
  showoff: more({
    hips: { fwd: 2, tilt: -1 },
    chest: { bend: -6 },
    head: { down: -4 },
    arms: { out: 10, elbow: 6 },
  }),
  // long leaps with the arms open
  dancer: more({
    hips: { tilt: -2 },
    chest: { bend: -4 },
    head: { down: -4 },
    arms: {
      shrug: 2,
      fwd: -2,
      out: 20,
      twist: -10,
      elbow: -24,
      palm: -8,
      wrist: -8,
      curl: -0.24,
      point: -0.22,
      thumb: -0.24,
    },
  }),
  // falling forwards and never landing
  runner: more({ hips: { fwd: 3, tilt: 6 }, chest: { bend: 2 }, head: { down: -6 }, arms: { out: 10, elbow: 6 } }),
  // the arms come along later
  loose: more({
    hips: { fwd: 3, tilt: -5 },
    chest: { bend: 0 },
    head: { down: -4 },
    arms: {
      shrug: -3,
      push: -2,
      fwd: 5,
      out: 9,
      twist: -9,
      elbow: 8,
      wrist: 4,
      curl: -0.16,
      point: -0.14,
      thumb: -0.16,
    },
  }),
  // a little bent, hands ready
  sneaky: more({
    hips: { tilt: 6 },
    chest: { bend: 4 },
    head: { down: -8 },
    arms: {
      shrug: 6,
      push: 5,
      fwd: 10,
      out: 10,
      twist: 8,
      elbow: 14,
      wrist: 6,
      curl: -0.12,
      point: -0.12,
      thumb: -0.12,
    },
  }),
  // knees up, elbows out, all of it a bit too much leg
  lanky: more({
    hips: { tilt: -3 },
    chest: { bend: 3 },
    head: { down: -5 },
    arms: { shrug: 2, out: 10, elbow: -16 },
  }),
  // chin up, hands a little out to the sides
  breezy: more({
    hips: { tilt: -5 },
    chest: { bend: -5 },
    head: { down: -5 },
    arms: { out: 16, twist: -12, elbow: -14, wrist: -9 },
  }),
};
/** and what each adds to the ordinary walk */
export const WALKS = {
  // hands low and open, turned a little outwards
  flowing: more({ hips: { fwd: 1.5 }, chest: { bend: -3 }, arms: { shrug: -3, out: 7, twist: -14, elbow: -6, wrist: -9, curl: -0.08, point: -0.1 } }), // prettier-ignore
  // hips first, the hands somewhere near the pockets
  lazy: more({ hips: { fwd: 4, tilt: -7 }, chest: { bend: 3 }, head: { down: -3 }, arms: { shrug: 3, fwd: -8, out: 6, twist: 14, elbow: 26 } }), // prettier-ignore
  // fists at the belt, ready to go
  eager: more({ hips: { tilt: 2 }, head: { down: -4 }, arms: { shrug: 3, out: 7, elbow: 26, curl: 0.25, point: 0.2 } }),
  // arms clear of the body, like carrying two buckets
  heavy: more({ hips: { tilt: -3 }, arms: { shrug: 1, out: 11, twist: 10, elbow: 6, curl: 0.15 } }),
  // small: elbows in, hands together before the belt
  careful: more({ chest: { bend: 2 }, arms: { shrug: 3, push: 4, fwd: 12, out: -4, twist: 26, elbow: 40 } }),
  // chest out, elbows out, here I am
  showoff: more({ hips: { fwd: 2.5, tilt: -3 }, chest: { bend: -5 }, head: { down: -4 }, arms: { shrug: 2, push: -5, out: 13, twist: 8, elbow: 6, curl: 0.1 } }), // prettier-ignore
  // hands turned up at the wrist
  dancer: more({ chest: { bend: -4 }, head: { down: -3 }, arms: { out: 13, twist: -8, elbow: 8, palm: -8, wrist: -15, curl: -0.1, point: -0.12, thumb: -0.08 } }), // prettier-ignore
  // leans into it already
  runner: more({ hips: { fwd: 2, tilt: 5 }, chest: { bend: 1 }, head: { down: -5 }, arms: { elbow: -10, curl: 0.2 } }),
  // everything hangs, and comes along later
  loose: more({ hips: { fwd: 4, tilt: -7 }, chest: { bend: 7 }, head: { down: -4 }, arms: { shrug: -5, push: 4, fwd: 3, out: 3, elbow: -8 } }), // prettier-ignore
  steady: more({ hips: { fwd: 1, tilt: -2 }, chest: { bend: -2 }, arms: { shrug: 1, out: 3, elbow: 4, curl: 0.1 } }),
  // on tiptoe past somebody who sleeps
  sneaky: more({ hips: { tilt: 7 }, chest: { bend: 5 }, head: { down: -8 }, arms: { shrug: 6, push: 5, fwd: 6, elbow: 14, wrist: 12 } }), // prettier-ignore
  lanky: more({ hips: { fwd: 2, tilt: -4 }, chest: { bend: 4 }, head: { down: -4 }, arms: { shrug: -3, out: 6, elbow: -8 } }), // prettier-ignore
  // hands out a little to the sides, as if there was music
  breezy: more({ chest: { bend: -3 }, head: { down: -4 }, arms: { out: 14, twist: -10, elbow: 10, wrist: -11, curl: -0.06, point: -0.08 } }), // prettier-ignore
};
/** and to the run of a child: a bird that is about to take off, its hands before the chest and not before the face */
export const CHILD = more({ hips: { tilt: -20 }, chest: { bend: -6 }, head: { down: -2 }, arms: { shrug: 2, fwd: -14, out: 18, twist: 4, elbow: 2, palm: -12, curl: 0.06, point: 0.04, thumb: 0.05 } }); // prettier-ignore
/** `moves` of the first three people, from before anybody could choose, and of the twelve while their files do not say */
export const WAYS = {
  you: 'springy',
  juno: 'lazy',
  teo: 'eager',
  p01: 'springy',
  p02: 'dancer',
  p03: 'lazy',
  p04: 'showoff',
  p05: 'runner',
  p06: 'heavy',
  p07: 'eager',
  p08: 'loose',
  p09: 'steady',
  p10: 'careful',
  p11: 'sneaky',
  p12: 'square',
  p13: 'flowing',
  p14: 'tot',
  p15: 'lanky',
  p16: 'breezy',
  p18: 'heavy',
  p19: 'breezy',
  p20: 'lanky',
  p21: 'runner',
  p22: 'flowing',
  p24: 'dancer',
  p25: 'showoff',
  p26: 'eager',
  luke: 'loose',
  lucien: 'eager',
  shen: 'dapper',
  yiming: 'breezy',
  alex: 'flowing',
};
/** the ball is up and you are after it: low, light, arms loose and ready */
export const READY = pose({
  hips: { down: 15, fwd: -7, tilt: 20 },
  chest: { bend: 12 },
  head: { down: -8 },
  feet: { out: 27, turn: 20, knee: 18 },
  footL: { fwd: 7 },
  footR: { fwd: -7 },
  arms: { push: 6, fwd: 34, out: 30, twist: 2, elbow: 62, palm: -52, wrist: -14, curl: 0.16, point: 0.08, thumb: 0 },
});
export const CROUCH = pose({
  hips: { down: 44, fwd: -14, tilt: 24 },
  chest: { bend: 24 },
  feet: { out: 14, turn: 14, knee: 20 },
  footL: { fwd: 14 },
  footR: { fwd: -16, heel: 40 },
  L: { fwd: 42, out: 24, twist: 22, elbow: 74 },
  R: { fwd: 62, out: 10, twist: 8, elbow: 26, palm: 20, curl: 0.5 },
});
// ---------------------------------------------------------------- throwing overarm
/** cocked, ready for a toss: upright, feet close, ball by the ear, all of it small, so that there is somewhere to go */
export const WIND0 = pose({
  hips: { down: 2, fwd: -1, left: -1, turn: -20, tilt: 0 },
  chest: { bend: 2, turn: -14, lean: -1 },
  head: { down: 1 },
  R: {
    shrug: 2,
    push: -4,
    fwd: 62,
    out: 62,
    twist: 0,
    elbow: 128,
    palm: 0,
    wrist: -12,
    curl: 0.5,
    point: 0.42,
    thumb: 0.5,
  },
  L: { shrug: 0, push: 6, fwd: 40, out: 26, twist: 18, elbow: 88, palm: 6, curl: 0.3, point: 0.15, thumb: 0.15 },
  footL: { fwd: 9, out: 10, turn: 4, knee: 6 },
  footR: { fwd: -9, out: 10, turn: 38, knee: 8 },
});
/**
 * everything you have: a long step out, sat deep over the back leg, front toe up, the free arm out in front. The ball stays beside the
 * head, on the side of the throwing hand: the player looks from behind, over that shoulder. Turned further away it leaves the picture,
 * and the free hand lies over the target (tools/scenes/motion-aim.mjs)
 */
export const WIND1 = pose({
  hips: { down: 19, fwd: -16, left: -3, turn: -40, lean: -9, tilt: -1 },
  chest: { bend: -6, turn: -14, lean: -14 },
  head: { down: 3, tilt: -7 },
  R: {
    shrug: 10,
    push: -14,
    fwd: 84,
    out: 84,
    twist: 0,
    elbow: 108,
    palm: 0,
    wrist: -34,
    curl: 0.52,
    point: 0.45,
    thumb: 0.5,
  },
  L: {
    shrug: 8,
    push: 10,
    fwd: 92,
    out: 44,
    twist: 14,
    elbow: 30,
    palm: 20,
    wrist: -14,
    curl: 0.16,
    point: 0,
    thumb: 0.05,
  },
  footL: { fwd: 38, out: 5, turn: 2, knee: 2, heel: -24 },
  footR: { fwd: -38, out: 8, turn: 70, knee: 20 },
});
const T = 0.0667; // from letting go of the button to the ball leaving
const fing = { curl: 0.52, point: 0.45, thumb: 0.5 },
  tuck = { palm: 10, wrist: 10, curl: 0.6, point: 0.5, thumb: 0.5 };
/** hips first: they already face the target while the shoulders and the arm are still behind */
const OPEN = pose({
  hips: { down: 19, fwd: 3, turn: 8, lean: 1, tilt: 3 },
  chest: { bend: -16, turn: -54, lean: 0 },
  head: { down: 2 },
  R: { shrug: 8, push: -14, fwd: 150, out: 94, twist: 0, elbow: 100, palm: 0, wrist: -50, ...fing },
  L: { shrug: 3, push: 8, fwd: 74, out: 46, twist: 30, elbow: 66, palm: 10, curl: 0.4, point: 0.3, thumb: 0.3 },
  footL: { fwd: 38, out: 5, turn: 2, knee: 4 },
  footR: { fwd: -40, out: 8, turn: 40, knee: -6, heel: 34 },
});
export const LET_GO = pose({
  hips: { down: 16, fwd: 15, left: 3, turn: 28, lean: 6, tilt: 12 },
  chest: { bend: 6, turn: 8, lean: 15 },
  head: { down: 2, tilt: 6 },
  R: {
    shrug: 11,
    push: 14,
    fwd: 132,
    out: 42,
    twist: 0,
    elbow: 26,
    palm: 0,
    wrist: 4,
    curl: 0.34,
    point: 0.22,
    thumb: 0.32,
  },
  L: { shrug: 2, push: -8, fwd: 10, out: 40, twist: 40, elbow: 108, ...tuck },
  footL: { fwd: 38, out: 5, turn: 2, knee: 4 },
  footR: { fwd: -35, out: 7, up: 2, turn: 16, knee: -8, heel: 66 },
});
const SNAP = pose({
  hips: { down: 15, fwd: 20, left: 4, turn: 40, lean: 6, tilt: 21 },
  chest: { bend: 26, turn: 20, lean: 8 },
  head: { down: -4, tilt: 4 },
  R: {
    shrug: 4,
    push: 22,
    fwd: 84,
    out: 10,
    twist: 22,
    elbow: 6,
    palm: 30,
    wrist: 46,
    curl: 0.12,
    point: 0.04,
    thumb: 0.1,
  },
  L: { shrug: 4, push: -14, fwd: -22, out: 42, twist: 40, elbow: 104, ...tuck },
  footL: { fwd: 38, out: 5, turn: 2, knee: 4 },
  footR: { fwd: -29, out: 5, up: 8, turn: 6, knee: -8, heel: 84 },
});
/** chest over the front knee, the arm wrapped round the far hip, the back leg kicked up behind */
const THROUGH = pose({
  hips: { down: 16, fwd: 27, left: 5, turn: 56, lean: 3, tilt: 37 },
  chest: { bend: 38, turn: 28, lean: -4 },
  head: { down: -14, tilt: 2 },
  R: {
    shrug: -1,
    push: 24,
    fwd: 34,
    out: -20,
    twist: 48,
    elbow: 16,
    palm: 36,
    wrist: 24,
    curl: 0.2,
    point: 0.12,
    thumb: 0.15,
  },
  L: { shrug: 7, push: -16, fwd: -48, out: 50, twist: 30, elbow: 74, ...tuck },
  footL: { fwd: 38, out: 5, turn: 2, knee: 8 },
  footR: { fwd: -38, out: 2, up: 40, turn: -6, knee: -4, heel: 98 },
});
/** the leg comes round and pulls the rest with it */
const ROUND_ = pose({
  hips: { down: 13, fwd: 33, left: 6, turn: 58, lean: -5, tilt: 27 },
  chest: { bend: 28, turn: 20, lean: -8 },
  head: { down: -12, tilt: -3 },
  R: {
    shrug: 0,
    push: 16,
    fwd: 22,
    out: -14,
    twist: 44,
    elbow: 30,
    palm: 30,
    wrist: 12,
    curl: 0.24,
    point: 0.16,
    thumb: 0.18,
  },
  L: { shrug: 8, push: -10, fwd: -26, out: 66, twist: 16, elbow: 44, curl: 0.3, point: 0.2, thumb: 0.2 },
  footL: { fwd: 38, out: 5, turn: 10, knee: 6, heel: 6 },
  footR: { fwd: 14, out: 20, up: 20, turn: 6, knee: 14, heel: 30 },
});
/** lands on it, too far over: both arms go out to stay up */
const CATCH_SELF = pose({
  hips: { down: 15, fwd: 38, left: -5, turn: 30, lean: 8, tilt: 20 },
  chest: { bend: 22, turn: 10, lean: 9 },
  head: { down: -8, tilt: -6 },
  R: { shrug: 6, push: 4, fwd: 30, out: 38, twist: 20, elbow: 38, palm: 10, curl: 0.2, point: 0.1, thumb: 0.1 },
  L: { shrug: 8, push: -4, fwd: -8, out: 72, twist: 8, elbow: 26, curl: 0.2, point: 0.1, thumb: 0.1 },
  footL: { fwd: 26, out: 13, up: 9, turn: 14, knee: 10, heel: 58 },
  footR: { fwd: 52, out: 15, turn: 14, knee: 12 },
});
const WATCH = pose({
  hips: { down: 6, fwd: 30, left: -4, turn: 6, tilt: 6, lean: 6 },
  chest: { bend: 7, turn: -2, lean: -6 },
  head: { down: -4 },
  R: { fwd: 14, out: 20, twist: 12, elbow: 48, curl: 0.3, point: 0.2, thumb: 0.15 },
  L: { shrug: 2, fwd: 4, out: 30, twist: 12, elbow: 44, curl: 0.3, point: 0.2, thumb: 0.15 },
  footL: { out: 16, turn: 20, fwd: 24, knee: 14 },
  footR: { out: 14, turn: 14, fwd: 48, knee: 4 },
});
export const THROW1 = new Clip(
  [
    [-T, WIND1, { ease: 'go' }],
    [-0.034, OPEN],
    [0, LET_GO],
    [0.045, SNAP],
    [0.17, THROUGH],
    [0.33, ROUND_],
    [0.5, CATCH_SELF],
    [0.86, WATCH],
    [1.2, WATCH],
  ],
  { late: { L: 0.012 } },
);
const half = (p, q = STAND, k = 0.5) => mixPose(new Float64Array(NC), q, p, k);
const soft = (p, k, own) => {
  const o = half(p, WIND0, k);
  for (let i = 0; i < NC; i++) if (ARM_R[i] && own) o[i] = p[i];
  // no stride in a toss
  for (let i = 0; i < NC; i++) if (FEET[i]) o[i] = WIND0[i];
  return o;
};
const EASY = pose({
  hips: { down: 3, fwd: 5, turn: 6, tilt: 4, lean: 1 },
  chest: { bend: 7, turn: 10, lean: 3 },
  R: { push: 12, fwd: 62, out: 2, twist: 20, elbow: 22, palm: 26, wrist: 40, curl: 0.15, point: 0.05, thumb: 0.1 },
  L: { fwd: 0, out: 20, twist: 22, elbow: 66, curl: 0.4, point: 0.3, thumb: 0.3 },
  footL: { fwd: 9, out: 10, turn: 2, knee: 6 },
  footR: { fwd: -9, out: 10, turn: 30, knee: 0, heel: 22 },
});
const EASY_DOWN = pose({
  hips: { down: 3, fwd: 4, turn: 5, tilt: 3 },
  chest: { bend: 6, turn: 5 },
  R: { push: 4, fwd: 28, out: 8, twist: 18, elbow: 30, wrist: 12, curl: 0.24, point: 0.15, thumb: 0.15 },
  L: { fwd: 6, out: 16, twist: 14, elbow: 44 },
  footL: { fwd: 14, out: 10, turn: 4 },
  footR: { fwd: -6, out: 12, turn: 20 },
});
export const THROW0 = new Clip(
  [
    [-T, WIND0, { ease: 'go' }],
    [-0.034, soft(OPEN, 0.45, true)],
    [0, half(LET_GO, soft(LET_GO, 0.6, true), 0.2)],
    [0.05, half(SNAP, EASY, 0.35)],
    [0.16, EASY],
    [0.42, EASY_DOWN],
    [0.7, STAND],
    [0.95, STAND],
  ],
  { late: { L: 0.015 } },
);
// ---------------------------------------------------------------- the lob: from below, like pitching pennies
export const LOB0 = pose({
  hips: { down: 6, fwd: -2, turn: -16, tilt: 5 },
  chest: { bend: 7, turn: -14, lean: -5 },
  R: {
    shrug: 0,
    push: -8,
    fwd: -24,
    out: 12,
    twist: -6,
    elbow: 14,
    palm: -76,
    wrist: 18,
    curl: 0.46,
    point: 0.4,
    thumb: 0.45,
  },
  L: {
    shrug: 2,
    push: 10,
    fwd: 52,
    out: 26,
    twist: 8,
    elbow: 26,
    palm: 0,
    wrist: -10,
    curl: 0.2,
    point: 0.05,
    thumb: 0.05,
  },
  footL: { fwd: 16, out: 9, turn: 4, knee: 8 },
  footR: { fwd: -14, out: 10, turn: 32, knee: 10 },
});
export const LOB1 = pose({
  // hardly turned, the arm out to its own side: that is where the player can see the ball
  hips: { down: 16, fwd: -12, turn: -26, tilt: 20, lean: -5 },
  chest: { bend: 20, turn: -8, lean: -10 },
  head: { down: -6 },
  R: {
    shrug: 9,
    push: -20,
    fwd: -84,
    out: 64,
    twist: -8,
    elbow: 4,
    palm: -84,
    wrist: 28,
    curl: 0.5,
    point: 0.42,
    thumb: 0.45,
  },
  L: { shrug: 7, push: 14, fwd: 92, out: 36, twist: 8, elbow: 16, wrist: -14, curl: 0.15, point: 0, thumb: 0 },
  footL: { fwd: 36, out: 7, turn: 4, knee: 6, heel: -14 },
  footR: { fwd: -32, out: 9, turn: 58, knee: 16 },
});
const lobKeys = (w, k) => {
  const f = { footL: { fwd: 16 + 20 * k, out: 9 - 2 * k, turn: 4, knee: 6 } },
    b = -14 - 18 * k;
  return [
    [-T, w, { ease: 'go' }],
    [
      -0.032,
      pose({
        hips: { down: 6 + 14 * k, fwd: 3, turn: -4 + 8 * k, tilt: 8 },
        chest: { bend: 12, turn: -10 - 14 * k, lean: -4 },
        R: { fwd: 4, out: 6, twist: -4, elbow: 6, palm: -86, wrist: 20, curl: 0.48, point: 0.4, thumb: 0.45 },
        L: { fwd: 40, out: 24, elbow: 40 },
        ...f,
        footR: { fwd: b, out: 10, turn: 24, heel: 20 },
      }),
    ],
    [
      0,
      pose({
        hips: { up: -1 - 7 * k, fwd: 9 + 8 * k, turn: 10 + 14 * k, tilt: 2, lean: 3 },
        chest: { bend: 0, turn: 14, lean: 6 + 3 * k },
        head: { down: -6 },
        R: {
          shrug: 8,
          push: 14,
          fwd: 104,
          out: 8,
          twist: -4,
          elbow: 14,
          palm: -88,
          wrist: 14,
          curl: 0.3,
          point: 0.2,
          thumb: 0.2,
        },
        L: { fwd: 4, out: 26, elbow: 56 },
        ...f,
        footR: { fwd: b + 6 * k, out: 10, up: 2 * k, turn: 16, heel: 38 + 20 * k },
      }),
    ],
    // up on the front toes after it, the arm still going...
    [
      0.1,
      pose({
        hips: { up: 1 - 3 * k, fwd: 12 + 11 * k, turn: 18 + 22 * k, tilt: -2, lean: 5 },
        chest: { bend: -8, turn: 17 + 5 * k, lean: 8 },
        head: { down: -16 },
        R: {
          shrug: 14,
          push: 16,
          fwd: 150,
          out: 4,
          twist: 8,
          elbow: 14,
          palm: -60,
          wrist: -18,
          curl: 0.06,
          point: 0,
          thumb: 0,
        },
        L: { shrug: 2, push: -8, fwd: -22, out: 38, twist: 10, elbow: 40 },
        ...f,
        footR: { fwd: b + 15 * k, out: 8, up: 15 * k, turn: 10, heel: 46 + 30 * k },
      }),
    ],
    // ...over the far shoulder, and it takes the body round
    [
      0.23,
      pose({
        hips: { down: 1, fwd: 15 + 15 * k, turn: 26 + 24 * k, tilt: 3, lean: 2 },
        chest: { bend: 3, turn: 22 + 6 * k, lean: 2 },
        head: { down: -20 },
        R: {
          shrug: 9,
          push: 22,
          fwd: 104,
          out: -26,
          twist: 26,
          elbow: 62,
          palm: -30,
          wrist: 4,
          curl: 0.16,
          point: 0.06,
          thumb: 0.06,
        },
        L: { shrug: 4, push: -10, fwd: -30, out: 46, twist: 12, elbow: 34 },
        ...f,
        footR: { fwd: b + 24 * k, out: 12, up: 19 * k, turn: 6, heel: 46 + 10 * k },
      }),
    ],
    [
      0.42,
      pose({
        hips: { down: 4 + 5 * k, fwd: 14 + 18 * k, left: -3 * k, turn: 16 + 8 * k, tilt: 8, lean: 3 * k },
        chest: { bend: 11, turn: 13, lean: 3 * k },
        head: { down: -18 },
        R: {
          shrug: 1,
          push: 14,
          fwd: 42,
          out: -8,
          twist: 34,
          elbow: 52,
          palm: 0,
          wrist: 8,
          curl: 0.22,
          point: 0.14,
          thumb: 0.14,
        },
        L: { shrug: 4, push: -4, fwd: -8, out: 46, twist: 8, elbow: 32 },
        ...f,
        footR: { fwd: b + 72 * k, out: 13, turn: 12, heel: 30 * (1 - k), knee: 10 * k },
      }),
    ],
    [
      0.78,
      pose({
        hips: { down: 3, fwd: 6 + 16 * k },
        chest: { bend: 3, turn: 4 },
        head: { down: -8 },
        arms: { fwd: 12, out: 18, elbow: 40 },
        feet: { out: 14, turn: 14 },
        footL: { fwd: 6 + 18 * k },
        footR: { fwd: 2 + 34 * k },
      }),
    ],
    [
      1.2,
      pose({
        hips: { down: 2 },
        chest: { bend: 3 },
        arms: { fwd: 10, out: 16, elbow: 34 },
        feet: { out: 13, turn: 13 },
      }),
    ],
  ];
};
export const LOB_THROW0 = new Clip(lobKeys(LOB0, 0)),
  LOB_THROW1 = new Clip(lobKeys(LOB1, 1));
// ---------------------------------------------------------------- behind the back: turned away from the target, over the head, blind
const twoLow = {
  shrug: 0,
  push: 10,
  fwd: 34,
  out: 6,
  twist: 26,
  elbow: 30,
  palm: -40,
  wrist: 10,
  curl: 0.46,
  point: 0.4,
  thumb: 0.4,
};
export const BACK0 = pose({
  hips: { down: 9, fwd: -4, tilt: 14 },
  chest: { bend: 16, turn: 8 },
  R: twoLow,
  L: { ...twoLow, curl: 0.3 },
  feet: { out: 17, turn: 14, knee: 12 },
});
export const BACK1 = pose({
  hips: { down: 24, fwd: -10, tilt: 27 },
  chest: { bend: 32, turn: 12 },
  R: { ...twoLow, fwd: 30, elbow: 16, twist: 20 },
  L: { ...twoLow, fwd: 32, elbow: 20, twist: 24, curl: 0.3 },
  feet: { out: 20, turn: 17, knee: 18 },
});
const backKeys = (w, k) => [
  [-0.09, w, { ease: 'go' }],
  [
    -0.045,
    pose({
      hips: { down: 8 + 6 * k, fwd: 2, tilt: 8 },
      chest: { bend: 8 },
      arms: {
        shrug: 4,
        push: 14,
        fwd: 92,
        out: 8,
        twist: 14,
        elbow: 22,
        palm: -40,
        wrist: 6,
        curl: 0.45,
        point: 0.4,
        thumb: 0.4,
      },
      feet: { out: 18, turn: 15, knee: 12, heel: 12 * k },
    }),
  ],
  [
    0,
    pose({
      hips: { up: 1, fwd: 7, tilt: -6 },
      chest: { bend: -10 - 5 * k },
      head: { down: -24 },
      R: {
        shrug: 16,
        push: 6,
        fwd: 166,
        out: 10,
        twist: 10,
        elbow: 34,
        palm: -10,
        wrist: -20,
        curl: 0.24,
        point: 0.15,
        thumb: 0.15,
      },
      L: {
        shrug: 12,
        push: 6,
        fwd: 146,
        out: 22,
        twist: 10,
        elbow: 34,
        palm: -10,
        wrist: -10,
        curl: 0.15,
        point: 0.05,
        thumb: 0.05,
      },
      feet: { out: 18, turn: 15, heel: 16 + 20 * k, knee: 6 },
    }),
  ],
  [
    0.1,
    pose({
      hips: { up: 2, fwd: 10, tilt: -9 },
      chest: { bend: -17 - 6 * k },
      head: { down: -42 },
      R: {
        shrug: 16,
        push: -4,
        fwd: 192,
        out: 20,
        twist: 0,
        elbow: 22,
        palm: 0,
        wrist: -40,
        curl: 0.05,
        point: 0,
        thumb: 0,
      },
      L: { shrug: 13, push: -4, fwd: 172, out: 36, twist: 0, elbow: 26, wrist: -26, curl: 0.05, point: 0, thumb: 0 },
      feet: { out: 18, turn: 15, heel: 18 + 18 * k, knee: 6 },
    }),
  ],
  [
    0.3,
    pose({
      hips: { down: 2, fwd: 7, tilt: -4 },
      chest: { bend: -12 },
      head: { down: -36 },
      arms: { shrug: 8, fwd: 140, out: 48, elbow: 30, wrist: -14, curl: 0.1, point: 0.05, thumb: 0.05 },
      feet: { out: 18, turn: 15, knee: 8 },
    }),
  ],
  [0.62, pose({ hips: { down: 5 }, chest: { bend: 4 }, arms: { fwd: 16, out: 22, elbow: 50 }, feet: { out: 16 } })],
  [0.95, STAND],
];
export const BACK_THROW0 = new Clip(backKeys(BACK0, 0)),
  BACK_THROW1 = new Clip(backKeys(BACK1, 1));
// ---------------------------------------------------------------- catching. The hand itself is put on the ball; these say what the rest does
const open = { palm: -70, wrist: -34, curl: 0.1, point: 0.04, thumb: 0 };
export const REACH = {
  /** in front of the chest, both hands, braced: one foot forward to take the weight of it */
  mid: pose({
    hips: { down: 11, fwd: 3, tilt: 11 },
    chest: { bend: 9 },
    arms: { shrug: 3, push: 15, fwd: 58, out: 18, twist: 8, elbow: 44, ...open },
    feet: { turn: 14, knee: 14 },
    footL: { out: 19, fwd: 17 },
    footR: { out: 21, fwd: -15, heel: 14 },
  }),
  low: pose({
    hips: { down: 30, fwd: -12, tilt: 30 },
    chest: { bend: 30 },
    arms: { push: 14, fwd: 62, out: 10, twist: 8, elbow: 28, palm: -88, wrist: 4, curl: 0.16, point: 0.1, thumb: 0 },
    feet: { out: 22, turn: 18, knee: 22 },
    footL: { fwd: 10 },
    footR: { fwd: -12, heel: 26 },
  }),
  high: pose({
    hips: { up: 1.5, fwd: 3, tilt: -3 },
    chest: { bend: -8 },
    arms: {
      shrug: 14,
      push: 6,
      fwd: 150,
      out: 16,
      twist: 0,
      elbow: 22,
      palm: 10,
      wrist: -26,
      curl: 0.08,
      point: 0.03,
      thumb: 0,
    },
    feet: { out: 12, turn: 8, heel: 30 },
    footL: { fwd: 6 },
    footR: { fwd: -6 },
  }),
  /** out to the right with the right hand. Mirrored for the left */
  side: pose({
    hips: { down: 13, left: -10, lean: -9, turn: -14, tilt: 5 },
    chest: { bend: 6, turn: -16, lean: -15 },
    head: { tilt: 8 },
    R: {
      shrug: 8,
      push: 6,
      fwd: 62,
      out: 66,
      twist: -10,
      elbow: 26,
      palm: -40,
      wrist: -22,
      curl: 0.08,
      point: 0.03,
      thumb: 0,
    },
    L: { fwd: -6, out: 46, twist: 0, elbow: 52, curl: 0.2, point: 0.1, thumb: 0 },
    footL: { out: 21, fwd: 0, turn: 6, heel: 18, knee: -4 },
    footR: { out: 27, fwd: 4, turn: 30, knee: 18 },
  }),
  /** all the way out to the right: one line from the trailing foot to the fingertips, the other arm thrown back against it */
  sideMax: pose({
    hips: { down: 22, left: 6, fwd: -8, lean: -18, turn: -16, tilt: 2 },
    chest: { bend: -4, turn: -12, lean: -17 },
    head: { tilt: 14 },
    R: {
      shrug: 16,
      push: 8,
      fwd: 70,
      out: 88,
      twist: -10,
      elbow: 3,
      palm: -30,
      wrist: -18,
      curl: 0.04,
      point: 0,
      thumb: 0,
    },
    L: { shrug: 6, push: -12, fwd: -16, out: 92, twist: 0, elbow: 14, curl: 0.05, point: 0, thumb: 0 },
    footL: { out: 48, up: 12, fwd: -14, turn: 10, heel: 62, knee: -8 },
    footR: { out: 32, fwd: 4, turn: 46, knee: 26 },
  }),
  /** straight up with one hand: on the toes of one foot, everything else hanging from the ball */
  highMax: pose({
    hips: { up: 5, fwd: 5, left: -4, lean: 8, turn: 14, tilt: -5 },
    chest: { bend: -12, turn: 12, lean: 14 },
    head: { down: -14, tilt: 8 },
    R: {
      shrug: 20,
      push: 4,
      fwd: 168,
      out: 8,
      twist: 0,
      elbow: 3,
      palm: 4,
      wrist: -20,
      curl: 0.04,
      point: 0,
      thumb: 0,
    },
    L: { shrug: -2, push: -8, fwd: -14, out: 58, twist: 6, elbow: 26, curl: 0.1, point: 0, thumb: 0 },
    footL: { out: 13, up: 26, fwd: -20, turn: 14, heel: 74, knee: 10 },
    footR: { out: 5, fwd: 3, turn: 14, heel: 42, knee: 0 },
  }),
  /** a lunge straight at it */
  farMax: pose({
    hips: { down: 24, fwd: 4, turn: 26, tilt: 33 },
    chest: { bend: 12, turn: 20 },
    head: { down: -26 },
    R: {
      shrug: 6,
      push: 22,
      fwd: 100,
      out: 6,
      twist: 0,
      elbow: 3,
      palm: -80,
      wrist: -10,
      curl: 0.06,
      point: 0,
      thumb: 0,
    },
    L: { shrug: 6, push: -14, fwd: -50, out: 40, twist: 10, elbow: 20, curl: 0.1, point: 0, thumb: 0 },
    footL: { out: 9, fwd: -58, turn: 24, heel: 58, knee: -8 },
    footR: { out: 10, fwd: 26, turn: 6, knee: 10 },
  }),
  /** past the hip and behind: the arm goes round the back */
  behind: pose({
    hips: { down: 9, fwd: 5, left: 3, turn: -24, tilt: 3 },
    chest: { bend: 4, turn: -28, lean: -5 },
    R: {
      shrug: 0,
      push: -18,
      fwd: -52,
      out: 24,
      twist: 30,
      elbow: 40,
      palm: -30,
      wrist: -10,
      curl: 0.12,
      point: 0.06,
      thumb: 0,
    },
    L: { fwd: 34, out: 30, elbow: 60, curl: 0.2, point: 0.1 },
    footL: { out: 14, fwd: 9, turn: 4 },
    footR: { out: 15, fwd: -8, turn: 40, knee: 14 },
  }),
};
/** got it: pulled in against the chest, shoulders round it, a look at what you have */
/**
 * An easy one, straight at the chest: everybody has their own way. pose: how they stand for it. one: a single hand.
 * away: degrees the head is turned from the ball. hug, dip, hop: what follows, in shares and centimetres
 */
export const SIMPLE = {
  // gathered in with one long curve of the arm
  flowing: {
    one: 1,
    away: 16,
    hug: 0,
    dip: 5,
    hop: 0,
    pose: pose({
      hips: { left: 5, down: 4, fwd: 3, tilt: -6, turn: -20, lean: -6 },
      chest: { bend: -3, turn: 10, lean: 9 },
      R: { shrug: 2, push: 12, fwd: 74, out: 20, twist: 0, elbow: 26, ...open, palm: -20 },
      L: {
        shrug: -2,
        push: -8,
        fwd: -18,
        out: 48,
        twist: -10,
        elbow: 24,
        wrist: -30,
        curl: 0.12,
        point: 0.04,
        thumb: 0,
      },
      footL: { out: 7, fwd: -12, turn: 24 },
      footR: { out: 13, fwd: 14, turn: 10, knee: 6 },
    }),
  },
  // light on the feet, hand already out, a bounce in the knees
  springy: {
    one: 1,
    away: 0,
    hug: 0,
    dip: 9,
    hop: 0,
    pose: pose({
      hips: { left: 4, down: 5, fwd: 1, tilt: 2, turn: -14, lean: -5 },
      chest: { bend: 3, turn: 4, lean: 7 },
      R: { shrug: 2, push: 10, fwd: 64, out: 12, twist: 4, elbow: 44, ...open },
      L: { shrug: 0, push: -6, fwd: -16, out: 26, twist: 10, elbow: 44, curl: 0.3, point: 0.2, thumb: 0.2 },
      footL: { out: 13, fwd: -10, turn: 26, heel: 10, knee: 8 },
      footR: { out: 13, fwd: 13, turn: 4, knee: 8 },
    }),
  },
  // does not even look
  lazy: {
    one: 1,
    away: 52,
    hug: 0,
    dip: 1.5,
    hop: 0,
    pose: pose({
      ...LEAN_L,
      hips: { ...LEAN_L.hips, down: 2, tilt: -7 },
      chest: { bend: -3, turn: 8, lean: 14 },
      R: { shrug: 0, push: 4, fwd: 46, out: 22, twist: 0, elbow: 66, ...open, palm: -56 },
      L: { shrug: 1, push: -10, fwd: -16, out: 38, twist: 28, elbow: 78, curl: 0.4, point: 0.3, thumb: 0.3 },
    }),
  },
  // both arms, whole heart
  eager: {
    one: 0,
    away: 0,
    hug: 1,
    dip: 13,
    hop: 13,
    pose: pose({
      hips: { down: 17, fwd: -5, tilt: 22 },
      chest: { bend: 10 },
      arms: { shrug: 9, push: 18, fwd: 74, out: 30, twist: 6, elbow: 26, ...open },
      feet: { out: 28, turn: 24, knee: 20, heel: 6 },
      footL: { fwd: 9 },
      footR: { fwd: -8 },
    }),
  },
  // stands like a wall, puts up one paw
  heavy: {
    one: 1,
    away: 0,
    hug: 0,
    dip: 2.5,
    hop: 0,
    pose: pose({
      ...PLANTED,
      hips: { down: 6, fwd: 4, tilt: -5, turn: -6 },
      chest: { bend: 5, turn: 2 },
      R: { shrug: 0, push: 8, fwd: 60, out: 20, twist: 0, elbow: 52, ...open },
      L: { shrug: -3, push: 2, fwd: 0, out: 28, twist: 20, elbow: 28, curl: 0.5, point: 0.45, thumb: 0.3 },
    }),
  },
  // two hands, close to the body, just to be sure
  careful: {
    one: 0,
    away: 0,
    hug: 1,
    dip: 5,
    hop: 0,
    pose: pose({
      hips: { down: 7, fwd: -3, tilt: 11 },
      chest: { bend: 12 },
      arms: { shrug: 8, push: 10, fwd: 54, out: 10, twist: 10, elbow: 62, ...open },
      feet: { out: 11, turn: 2, knee: 6 },
      footL: { fwd: 6 },
      footR: { fwd: -6, heel: 8 },
    }),
  },
  // picked out of the air at arm's length, like a waiter with a tray
  showoff: {
    one: 1,
    away: 28,
    hug: 0,
    dip: 4,
    hop: 0,
    pose: pose({
      hips: { left: 8, down: 4, fwd: 4, tilt: -7, turn: -24, lean: -11 },
      chest: { bend: -4, turn: 10, lean: 16 },
      R: { shrug: 5, push: 14, fwd: 74, out: 30, twist: 0, elbow: 18, ...open },
      L: { ...onHip, out: 50 },
      footL: { out: 7, fwd: -8, turn: 16 },
      footR: { out: 26, fwd: 14, turn: 30, knee: 6 },
    }),
  },
  // one step to the side, wrist first
  dancer: {
    one: 1,
    away: 0,
    hug: 0,
    dip: 5,
    hop: 0,
    pose: pose({
      hips: { left: 10, down: 4, fwd: 2, tilt: -4, turn: -22, lean: -14 },
      chest: { bend: 0, turn: 12, lean: 19 },
      R: { shrug: 6, push: 12, fwd: 78, out: 24, twist: 0, elbow: 34, ...open },
      L: { shrug: 3, push: -6, fwd: -12, out: 62, twist: 6, elbow: 34, wrist: -40, curl: 0.1, point: 0, thumb: 0 },
      footL: { out: 5, fwd: -4, turn: 16 },
      footR: { out: 24, fwd: 12, turn: 22, heel: 34, knee: 18 },
    }),
  },
  // takes it on the way past
  runner: {
    one: 1,
    away: 0,
    hug: 0,
    dip: 6,
    hop: 0,
    pose: pose({
      hips: { down: 9, fwd: 6, tilt: 12, turn: -14 },
      chest: { bend: 8, turn: 6 },
      R: { shrug: 2, push: 14, fwd: 62, out: 14, twist: 4, elbow: 36, ...open },
      L: { shrug: 2, push: -10, fwd: -34, out: 20, twist: 12, elbow: 82, curl: 0.6, point: 0.5, thumb: 0.4 },
      footL: { out: 9, fwd: -24, turn: 14, heel: 40, knee: 6 },
      footR: { out: 10, fwd: 20, turn: 4, knee: 10 },
    }),
  },
  // lets it fall into a hand by the hip
  loose: {
    one: 1,
    away: 16,
    hug: 0,
    dip: 8,
    hop: 0,
    pose: pose({
      hips: { left: 7, down: 7, fwd: 10, tilt: -14, turn: -10, lean: -8 },
      chest: { bend: 20, turn: 6, lean: 11 },
      R: { shrug: -4, push: 8, fwd: 40, out: 20, twist: 0, elbow: 50, ...open, palm: -56 },
      L: { shrug: -5, push: 4, fwd: -4, out: 22, twist: 6, elbow: 22, curl: 0.25, point: 0.18, thumb: 0.1 },
      footL: { out: 11, fwd: -6, turn: 24, knee: 12 },
      footR: { out: 20, fwd: 14, turn: 34, knee: 22 },
    }),
  },
  // one hand up, exactly there. The other stays behind the back
  // feet set, one big hand up, taken like a snap
  steady: {
    one: 1,
    away: 0,
    hug: 0,
    dip: 3,
    hop: 0,
    pose: pose({
      hips: { down: 6, fwd: 2, tilt: 2, turn: -10 },
      chest: { bend: 3, turn: 5 },
      R: { shrug: 1, push: 12, fwd: 66, out: 18, twist: 2, elbow: 48, ...open },
      L: { shrug: 1, push: 6, fwd: 30, out: 26, twist: 10, elbow: 62, ...open },
      footL: { out: 18, fwd: 6, turn: 12, knee: 10 },
      footR: { out: 18, fwd: -8, turn: 24, knee: 10 },
    }),
  },
  // snatched, and hidden at once
  sneaky: {
    one: 1,
    away: 0,
    hug: 1,
    dip: 7,
    hop: 0,
    pose: pose({
      hips: { left: 3, down: 14, fwd: -6, tilt: 18, turn: -16 },
      chest: { bend: 18, turn: 8 },
      R: { shrug: 9, push: 16, fwd: 66, out: 10, twist: 6, elbow: 34, ...open },
      L: { shrug: 11, push: 4, fwd: 20, out: 12, twist: 24, elbow: 108, wrist: 44, curl: 0.3, point: 0.2, thumb: 0.2 },
      footL: { out: 6, fwd: -14, turn: 8, heel: 26, knee: 8 },
      footR: { out: 7, fwd: 12, turn: 0, heel: 30, knee: 8 },
    }),
  },
  // both hands up: a goalkeeper
  square: {
    one: 0,
    away: 0,
    hug: 0,
    dip: 3,
    hop: 0,
    pose: pose({
      hips: { down: 9, fwd: -3, tilt: 6 },
      chest: { bend: 3 },
      arms: { shrug: 3, push: 12, fwd: 70, out: 26, twist: 0, elbow: 46, ...open },
      feet: { out: 26, turn: 14, knee: 8 },
    }),
  },
  // reaches down the long way with one hand
  lanky: {
    one: 1,
    away: 20,
    hug: 0,
    dip: 7,
    hop: 2,
    pose: pose({
      hips: { down: 9, fwd: -3, tilt: 12, turn: -16 },
      chest: { bend: 6, turn: 8 },
      head: { down: -6 },
      R: { shrug: 2, push: 10, fwd: 66, out: 26, twist: 0, elbow: 34, ...open, palm: -30 },
      L: { push: -4, fwd: -8, out: 40, twist: 0, elbow: 40, wrist: -16, curl: 0.15, point: 0.05, thumb: 0 },
      footL: { out: 14, fwd: -14, turn: 22, knee: 10 },
      footR: { out: 15, fwd: 16, turn: 12, knee: 12 },
    }),
  },
  // both hands, close to the chest, with a hop
  breezy: {
    one: 0,
    away: 10,
    hug: 1,
    dip: 5,
    hop: 6,
    pose: pose({
      hips: { down: 8, fwd: -2, tilt: 8 },
      chest: { bend: 4 },
      head: { down: -6, tilt: 5 },
      arms: { shrug: 5, push: 12, fwd: 48, out: 14, twist: 16, elbow: 80, ...open, palm: -40 },
      footL: { out: 12, fwd: -6, turn: 18, knee: 12, heel: 14 },
      footR: { out: 12, fwd: 8, turn: 14, knee: 12 },
    }),
  },
};
SIMPLE.guard = SIMPLE.lazy;
/** the ball is on its way: how they wait for it */
export const AWAIT = {
  flowing: pose({
    hips: { down: 5, fwd: 2, tilt: -3, turn: -10 },
    chest: { bend: 0, turn: 6 },
    head: { down: -3 },
    arms: {
      shrug: -2,
      push: 6,
      fwd: 32,
      out: 30,
      twist: -8,
      elbow: 48,
      palm: -30,
      wrist: -14,
      curl: 0.15,
      point: 0.05,
      thumb: 0,
    },
    footL: { out: 11, fwd: 9, turn: 8, knee: 8 },
    footR: { out: 12, fwd: -11, turn: 24, knee: 8 },
  }),
  springy: pose({
    hips: { down: 8, fwd: -3, tilt: 12, turn: -10 },
    chest: { bend: 7, turn: 4 },
    head: { down: -4 },
    feet: { out: 19, turn: 16, knee: 12 },
    footL: { fwd: -10, heel: 10 },
    footR: { fwd: 10 },
    R: { push: 4, fwd: 30, out: 22, elbow: 74, palm: -50, wrist: -14, curl: 0.16, point: 0.08, thumb: 0 },
    L: { push: 2, fwd: 12, out: 30, elbow: 58, palm: -40, wrist: -8, curl: 0.2, point: 0.12, thumb: 0 },
  }),
  lazy: pose({
    ...LEAN_L,
    chest: { bend: 0, turn: 6, lean: 13 },
    R: { fwd: 12, out: 16, elbow: 58, palm: -40, wrist: -10, curl: 0.2, point: 0.1, thumb: 0 },
    L: { shrug: 1, push: -10, fwd: -16, out: 38, twist: 28, elbow: 78, curl: 0.4, point: 0.3, thumb: 0.3 },
  }),
  eager: READY,
  guard: READY,
  heavy: pose({
    hips: { down: 10, fwd: -2, tilt: 8, turn: -4 },
    chest: { bend: 8 },
    head: { down: 2 },
    feet: { out: 27, turn: 24, knee: 14 },
    arms: {
      shrug: -2,
      push: 4,
      fwd: 14,
      out: 30,
      twist: 14,
      elbow: 40,
      palm: -30,
      wrist: -4,
      curl: 0.3,
      point: 0.2,
      thumb: 0.1,
    },
  }),
  careful: pose({
    hips: { down: 8, fwd: -5, tilt: 14 },
    chest: { bend: 11 },
    feet: { out: 12, turn: 2, knee: 6, heel: 6 },
    arms: {
      shrug: 7,
      push: 8,
      fwd: 40,
      out: 12,
      twist: 12,
      elbow: 78,
      palm: -56,
      wrist: -16,
      curl: 0.16,
      point: 0.1,
      thumb: 0,
    },
  }),
  showoff: pose({
    hips: { left: 5, down: 5, fwd: 3, tilt: -4, turn: -26, lean: -8 },
    chest: { bend: -2, turn: 14, lean: 12 },
    footL: { out: 10, fwd: -10, turn: 20 },
    footR: { out: 24, fwd: 14, turn: 20, knee: 10, heel: 10 },
    R: { shrug: 2, push: 10, fwd: 44, out: 40, elbow: 40, palm: -50, wrist: -16, curl: 0.14, point: 0.06, thumb: 0 },
    L: { ...onHip, out: 48 },
  }),
  dancer: pose({
    hips: { left: 6, down: 6, fwd: 0, tilt: 4, turn: -14, lean: -9 },
    chest: { bend: 3, turn: 8, lean: 12 },
    footL: { out: 8, fwd: -6, turn: 14, heel: 8 },
    footR: { out: 20, fwd: 11, turn: 14, heel: 26, knee: 14 },
    R: { shrug: 2, push: 8, fwd: 34, out: 30, elbow: 60, palm: -50, wrist: -20, curl: 0.12, point: 0.04, thumb: 0 },
    L: { shrug: 2, fwd: 4, out: 48, elbow: 38, palm: -30, wrist: -34, curl: 0.12, point: 0.02, thumb: 0 },
  }),
  runner: pose({
    hips: { down: 13, fwd: 4, tilt: 20, turn: -8 },
    chest: { bend: 12, turn: 4 },
    head: { down: -8 },
    footL: { out: 13, fwd: -22, turn: 10, heel: 42, knee: 8 },
    footR: { out: 14, fwd: 14, turn: 6, knee: 12 },
    arms: { push: 2, fwd: 14, out: 22, twist: 4, elbow: 84, palm: -40, wrist: -8, curl: 0.2, point: 0.12, thumb: 0 },
  }),
  loose: pose({
    hips: { left: 5, down: 8, fwd: 7, tilt: -8, turn: -10, lean: -6 },
    chest: { bend: 20, turn: 5, lean: 8 },
    footL: { out: 14, fwd: -6, turn: 24, knee: 14 },
    footR: { out: 20, fwd: 11, turn: 30, knee: 20 },
    arms: { shrug: -4, push: 8, fwd: 22, out: 22, elbow: 40, palm: -46, wrist: -8, curl: 0.2, point: 0.1, thumb: 0 },
  }),
  steady: pose({
    hips: { down: 6, fwd: 1, tilt: 5 },
    chest: { bend: 5 },
    head: { down: -2 },
    arms: { shrug: 1, push: 8, fwd: 28, out: 32, twist: 4, elbow: 62, palm: -10, wrist: -6, ...open },
    footL: { out: 20, fwd: 5, turn: 14, knee: 12 },
    footR: { out: 20, fwd: -5, turn: 18, knee: 12 },
  }),
  sneaky: pose({
    hips: { down: 18, fwd: -8, tilt: 22, turn: -14 },
    chest: { bend: 20, turn: 6 },
    head: { down: -8 },
    footL: { out: 8, fwd: -14, turn: 8, heel: 30, knee: 10 },
    footR: { out: 8, fwd: 12, turn: 0, heel: 26, knee: 10 },
    arms: {
      shrug: 10,
      push: 8,
      fwd: 34,
      out: 14,
      twist: 8,
      elbow: 92,
      palm: -56,
      wrist: -10,
      curl: 0.3,
      point: 0.2,
      thumb: 0.05,
    },
  }),
  square: pose({
    hips: { down: 11, fwd: -4, tilt: 10 },
    chest: { bend: 5 },
    feet: { out: 27, turn: 14, knee: 10 },
    arms: {
      shrug: 2,
      push: 8,
      fwd: 30,
      out: 32,
      twist: 0,
      elbow: 70,
      palm: -56,
      wrist: -20,
      curl: 0.12,
      point: 0.06,
      thumb: 0,
    },
  }),
  lanky: pose({
    hips: { down: 9, fwd: -2, tilt: 11, turn: -8 },
    chest: { bend: 8, turn: 4 },
    head: { down: -6 },
    arms: { push: 6, fwd: 36, out: 34, twist: 0, elbow: 56, palm: -46, wrist: -14, curl: 0.14, point: 0.06, thumb: 0 },
    footL: { out: 20, fwd: -10, turn: 18, knee: 12 },
    footR: { out: 20, fwd: 12, turn: 14, knee: 12 },
  }),
  breezy: pose({
    hips: { down: 8, fwd: -3, tilt: 10, turn: -6 },
    chest: { bend: 5 },
    head: { down: -5 },
    arms: {
      shrug: 4,
      push: 10,
      fwd: 44,
      out: 14,
      twist: 10,
      elbow: 78,
      palm: -50,
      wrist: -18,
      curl: 0.12,
      point: 0.05,
      thumb: 0,
    },
    feet: { out: 15, turn: 18, knee: 12 },
    footL: { heel: 12 },
    footR: { heel: 12 },
  }),
};
/** it got away: everything that was reaching lets go */
export const LOST = pose({
  hips: { down: 6, fwd: 3, tilt: -5 },
  chest: { bend: 27 },
  arms: { shrug: -9, push: 12, fwd: 12, out: 5, twist: 8, elbow: 12, curl: 0.24, point: 0.16, thumb: 0.1 },
  feet: { knee: 6 },
});
export const HUG = pose({
  hips: { down: 6, fwd: -3, tilt: 4 },
  chest: { bend: 13 },
  head: { down: 26 },
  R: {
    shrug: 6,
    push: 10,
    fwd: 22,
    out: 14,
    twist: 44,
    elbow: 116,
    palm: -50,
    wrist: 8,
    curl: 0.46,
    point: 0.4,
    thumb: 0.45,
  },
  L: {
    shrug: 6,
    push: 12,
    fwd: 26,
    out: 16,
    twist: 44,
    elbow: 110,
    palm: -30,
    wrist: 22,
    curl: 0.4,
    point: 0.34,
    thumb: 0.3,
  },
  feet: { out: 14, turn: 12, knee: 10 },
});
/** got THAT: up out of the stretch, ball held high for everyone to see, hip out, chin up */
export const PROUD = pose({
  ...LEAN_L,
  hips: { ...LEAN_L.hips, down: 1.6, turn: -8 },
  chest: { bend: -8, turn: 10, lean: 15 },
  head: { down: -10, turn: -14, tilt: -9 },
  R: {
    shrug: 9,
    push: 4,
    fwd: 96,
    out: 58,
    twist: 0,
    elbow: 62,
    palm: -30,
    wrist: 14,
    curl: 0.42,
    point: 0.32,
    thumb: 0.4,
  },
  L: { shrug: 0, push: -8, fwd: -14, out: 34, twist: 26, elbow: 74, curl: 0.5, point: 0.4, thumb: 0.4 },
});
export const ADMIRE = pose({
  hips: { left: 3, down: 2.4, lean: -3, turn: -4 },
  chest: { bend: 7, lean: 3 },
  head: { down: 24, turn: -10, tilt: -8 },
  R: {
    shrug: 1,
    push: 6,
    fwd: 22,
    out: 10,
    twist: 26,
    elbow: 96,
    palm: -66,
    wrist: 6,
    curl: 0.36,
    point: 0.26,
    thumb: 0.3,
  },
  L: { fwd: 2, out: 12, elbow: 24 },
  footR: { out: 13, fwd: 6, turn: 22 },
});
/** off the fingertips: both hands after it, off balance */
export const FUMBLE = new Clip([
  [
    0,
    pose({
      hips: { down: 4, fwd: -3, tilt: -2 },
      chest: { bend: -6 },
      head: { down: -4 },
      R: { fwd: 78, out: 30, elbow: 50, wrist: -50, palm: -40, curl: 0, point: 0, thumb: 0 },
      L: { fwd: 60, out: 34, elbow: 70, wrist: -30, curl: 0, point: 0, thumb: 0 },
      footL: { fwd: 8, out: 16 },
      footR: { fwd: -10, out: 16 },
    }),
  ],
  [
    0.12,
    pose({
      hips: { down: 10, fwd: 2, tilt: 12, lean: 3 },
      chest: { bend: 14, turn: -8 },
      R: { fwd: 66, out: 18, elbow: 60, palm: -80, wrist: -10, curl: 0.2 },
      L: { fwd: 84, out: 16, elbow: 44, palm: -80, wrist: -10, curl: 0.2 },
      footL: { fwd: 12, out: 18 },
      footR: { fwd: -12, out: 18, heel: 24 },
    }),
  ],
  [
    0.26,
    pose({
      hips: { down: 13, fwd: 6, tilt: 14, lean: -4 },
      chest: { bend: 16, turn: 9 },
      R: { fwd: 90, out: 16, elbow: 36, palm: -80, wrist: -10, curl: 0.15 },
      L: { fwd: 62, out: 22, elbow: 62, palm: -80, wrist: -10, curl: 0.2 },
      footL: { fwd: 12, out: 18 },
      footR: { fwd: -12, out: 18, heel: 30 },
    }),
  ],
  [0.5, READY],
]);
// ---------------------------------------------------------------- in the air
export const AIR = {
  /** off one leg out of a run: the free knee drives up */
  leap: pose({
    hips: { up: 2, fwd: 2, tilt: 6, turn: -6 },
    chest: { bend: 0, turn: 12 },
    L: { shrug: 4, fwd: -34, out: 26, twist: 10, elbow: 78, curl: 0.5, point: 0.4 },
    R: { shrug: 8, fwd: 74, out: 22, twist: 16, elbow: 82, curl: 0.5, point: 0.4 },
    footL: { out: 9, up: 42, fwd: 26, heel: 14, turn: 3 },
    footR: { out: 8, up: 1, fwd: -36, heel: 74, turn: 4 },
  }),
  /** straight up from standing */
  hop: pose({
    hips: { up: 4, tilt: -2 },
    chest: { bend: -8 },
    head: { down: -8 },
    arms: { shrug: 11, fwd: 74, out: 24, twist: 8, elbow: 74, curl: 0.5, point: 0.4 },
    footL: { out: 9, up: 3, fwd: -4, heel: 62 },
    footR: { out: 9, up: 0, fwd: -9, heel: 68 },
  }),
  /** the top of a leap: legs apart, floating */
  float: pose({
    hips: { up: 2, fwd: 0, tilt: 10, turn: 3 },
    chest: { bend: 6, turn: -4 },
    L: { shrug: 8, fwd: 38, out: 42, twist: 6, elbow: 62, curl: 0.3, point: 0.15 },
    R: { shrug: 9, fwd: -28, out: 58, twist: -4, elbow: 44, wrist: -12, curl: 0.3, point: 0.15 },
    footL: { out: 11, up: 37, fwd: 33, heel: 2 },
    footR: { out: 10, up: 34, fwd: -34, heel: 92 },
  }),
  /** the top of a leap out of a run: one big open stride, held. The leg behind stays behind, the arms are wings */
  soar: pose({
    hips: { up: 3, fwd: 2, tilt: 12, turn: -4 },
    chest: { bend: 2, turn: 8 },
    head: { down: -4 },
    L: { shrug: 8, fwd: -26, out: 52, twist: 2, elbow: 46, wrist: -10, curl: 0.3, point: 0.15 },
    R: { shrug: 9, fwd: 52, out: 44, twist: 6, elbow: 54, curl: 0.3, point: 0.15 },
    footL: { out: 10, up: 34, fwd: 44, heel: 2 },
    footR: { out: 9, up: 24, fwd: -56, heel: 88 },
  }),
  /** and down out of it: the front leg stretches for the ground, the other one is still on its way */
  reach: pose({
    hips: { up: 1, fwd: -2, tilt: 9, turn: -3 },
    chest: { bend: 7, turn: 5 },
    head: { down: 8 },
    L: { shrug: 9, fwd: -14, out: 60, twist: 2, elbow: 36, palm: 10, wrist: -14, curl: 0.2, point: 0.1, thumb: 0.1 },
    R: { shrug: 9, fwd: 30, out: 54, twist: 4, elbow: 40, palm: 10, wrist: -12, curl: 0.2, point: 0.1, thumb: 0.1 },
    footL: { out: 9, up: 5, fwd: 38, heel: -8, knee: 4 },
    footR: { out: 9, up: 26, fwd: -48, heel: 80 },
  }),
  /** the top of a hop: knees up */
  tuck: pose({
    hips: { up: 3, fwd: -2, tilt: 12 },
    chest: { bend: 12 },
    arms: { shrug: 9, fwd: 34, out: 52, twist: 0, elbow: 74, curl: 0.3, point: 0.2 },
    footL: { out: 12, up: 34, fwd: 9, heel: 30, knee: 14 },
    footR: { out: 12, up: 27, fwd: -10, heel: 50, knee: 14 },
  }),
  /** coming down: legs reach for the ground, arms up for balance */
  drop: pose({
    hips: { up: 1, fwd: -3, tilt: 8 },
    chest: { bend: 8 },
    head: { down: 10 },
    L: { shrug: 9, fwd: 12, out: 52, twist: 4, elbow: 42, palm: 10, wrist: -14, curl: 0.2, point: 0.1, thumb: 0.1 },
    R: { shrug: 9, fwd: -10, out: 58, twist: 4, elbow: 38, palm: 10, wrist: -16, curl: 0.2, point: 0.1, thumb: 0.1 },
    footL: { out: 12, up: 3, fwd: 14, heel: 14, knee: 8 },
    footR: { out: 12, up: 8, fwd: -9, heel: 34, knee: 10 },
  }),
  /** a long way down: trying to swim */
  flail: pose({
    hips: { up: 0, tilt: 14 },
    chest: { bend: 8 },
    head: { down: 26 },
    arms: { shrug: 16, fwd: 60, out: 118, elbow: 34, wrist: -20, curl: 0.05, point: 0, thumb: 0 },
    footL: { out: 17, up: 26, fwd: 22, heel: 0, knee: 16 },
    footR: { out: 17, up: 20, fwd: -24, heel: 50, knee: 14 },
  }),
};
/** pulling up out of a run, left foot ahead */
export const BRAKE = pose({
  hips: { down: 17, fwd: -13, tilt: 12, turn: -16, lean: 3 },
  chest: { bend: 12, turn: 6, lean: -3 },
  head: { down: -4 },
  L: { shrug: 6, fwd: -8, out: 46, twist: -10, elbow: 34, wrist: -22, curl: 0.1, point: 0, thumb: 0 },
  R: { shrug: 5, fwd: 38, out: 44, twist: -8, elbow: 30, wrist: -20, curl: 0.1, point: 0, thumb: 0 },
  footL: { fwd: 34, out: 13, turn: 6, knee: 8 },
  footR: { fwd: -17, out: 13, turn: 26, heel: 26, knee: 14 },
});
/** down. How deep depends on how hard */
export const LANDED = pose({
  hips: { down: 19, fwd: -6, tilt: 20 },
  chest: { bend: 13 },
  head: { down: 4 },
  arms: { shrug: -2, fwd: -6, out: 30, twist: 4, elbow: 34, curl: 0.25, point: 0.15 },
  feet: { out: 16, turn: 13, knee: 14 },
  footL: { fwd: 7 },
  footR: { fwd: -7 },
});
export const LANDED_HARD = pose({
  hips: { down: 45, fwd: -8, tilt: 36 },
  chest: { bend: 31 },
  head: { down: 6 },
  L: { shrug: 5, push: 10, fwd: 26, out: 52, twist: 0, elbow: 34, wrist: -20, curl: 0.1, point: 0 },
  R: { shrug: 2, push: 18, fwd: 60, out: 10, twist: 4, elbow: 6, palm: 60, wrist: -60, curl: 0.05, point: 0 },
  footL: { out: 18, fwd: 20, turn: 14, knee: 20 },
  footR: { out: 16, fwd: -20, turn: 18, knee: 30, heel: 44 },
});
// ---------------------------------------------------------------- parkour
/** feet first along the ground, one leg folded under, a hand behind for balance */
export const SLIDE = pose({
  hips: { down: 66, fwd: -12, left: -3, tilt: -34, turn: -20, lean: -8 },
  chest: { bend: 26, turn: 8, lean: -4 },
  head: { down: 6 },
  L: { shrug: 6, push: 4, fwd: 44, out: 46, twist: 0, elbow: 42, wrist: -14, curl: 0.2, point: 0.1 },
  R: { shrug: 2, push: -14, fwd: -46, out: 32, twist: 0, elbow: 24, palm: 30, wrist: -56, curl: 0.08, point: 0 },
  footL: { out: 6, up: 7, fwd: 68, heel: -34, turn: 6, knee: 4 },
  footR: { out: 12, up: 6, fwd: 12, heel: 40, turn: 52, knee: 74 },
});
/** ducked, still on both feet: a slide with no speed in it */
export const DUCK = pose({
  hips: { down: 27, fwd: -8, tilt: 24 },
  chest: { bend: 26 },
  arms: { fwd: 24, out: 20, twist: 16, elbow: 84, curl: 0.4, point: 0.3 },
  feet: { out: 15, turn: 12, knee: 14 },
});
/** hands on the edge above, body hanging, feet on the wall */
export const HANG = pose({
  hips: { up: 0, fwd: 4, tilt: -2 },
  chest: { bend: 0 },
  head: { down: -22 },
  arms: {
    shrug: 18,
    push: 6,
    fwd: 172,
    out: 14,
    twist: 0,
    elbow: 14,
    palm: 20,
    wrist: 30,
    curl: 0.6,
    point: 0.6,
    thumb: 0.1,
  },
  footL: { out: 13, up: 24, fwd: 7, heel: 36, knee: 34 },
  footR: { out: 12, up: 4, fwd: 6, heel: 46, knee: 16 },
});
/** up and over, by how far along it is 0..1. The hands are put on the edge itself */
const pushDown = {
  shrug: 6,
  push: 6,
  fwd: 30,
  out: 14,
  twist: 10,
  elbow: 8,
  palm: 70,
  wrist: -74,
  curl: 0.1,
  point: 0.06,
  thumb: 0,
};
export const VAULT = {
  /** one hand down, legs swung past on the other side */
  side: new Clip([
    [
      0,
      pose({
        hips: { up: -4, fwd: 4, tilt: 16, turn: -4 },
        chest: { bend: 14, turn: -6 },
        L: { ...pushDown, fwd: 62, elbow: 26, wrist: -50 },
        R: { fwd: 40, out: 30, elbow: 70 },
        footL: { up: 4, fwd: -30, heel: 60, out: 8 },
        footR: { up: 34, fwd: 24, heel: 20, out: 10 },
      }),
    ],
    [
      0.3,
      pose({
        hips: { up: -6, left: -8, fwd: 0, tilt: 26, lean: 26, turn: 6 },
        chest: { bend: 10, turn: 6, lean: 12 },
        L: { ...pushDown },
        R: { shrug: 8, fwd: 34, out: 78, elbow: 40, curl: 0.2 },
        footL: { up: 34, fwd: -8, heel: 30, out: -38, knee: 20 },
        footR: { up: 38, fwd: 20, heel: 6, out: 66, knee: 20 },
      }),
    ],
    [
      0.58,
      pose({
        hips: { up: -4, left: -8, fwd: 2, tilt: 12, lean: 22, turn: 16 },
        chest: { bend: 8, turn: -6, lean: 10 },
        L: { ...pushDown, fwd: -14, elbow: 6 },
        R: { shrug: 9, fwd: 48, out: 70, elbow: 44, curl: 0.2 },
        footL: { up: 30, fwd: 30, heel: 8, out: -32, knee: 12 },
        footR: { up: 32, fwd: 52, heel: -8, out: 56, knee: 12 },
      }),
    ],
    [
      1,
      pose({
        hips: { up: -2, fwd: -2, tilt: 12, turn: 4 },
        chest: { bend: 12, turn: 4 },
        L: { fwd: -30, out: 30, elbow: 46 },
        R: { shrug: 6, fwd: 46, out: 40, elbow: 58 },
        footL: { up: 14, fwd: -16, heel: 60, out: 10 },
        footR: { up: 1, fwd: 32, heel: -6, out: 9 },
      }),
    ],
  ]),
  /** both hands, knees through the middle */
  kong: new Clip([
    [
      0,
      pose({
        hips: { up: 2, fwd: 4, tilt: 34 },
        chest: { bend: 10 },
        head: { down: 6 },
        arms: {
          shrug: 8,
          push: 14,
          fwd: 118,
          out: 12,
          twist: 6,
          elbow: 12,
          palm: 60,
          wrist: -50,
          curl: 0.05,
          point: 0.02,
        },
        footL: { up: 22, fwd: -46, heel: 88, out: 9 },
        footR: { up: 12, fwd: -40, heel: 84, out: 9 },
      }),
    ],
    [
      0.32,
      pose({
        hips: { up: -12, fwd: -2, tilt: 74 },
        chest: { bend: 16 },
        head: { down: -6 },
        arms: { ...pushDown, fwd: 70, elbow: 8 },
        footL: { up: 44, fwd: -62, heel: 84, out: 15, knee: 16 },
        footR: { up: 38, fwd: -56, heel: 80, out: 15, knee: 16 },
      }),
    ],
    [
      0.6,
      pose({
        hips: { up: 2, fwd: 2, tilt: 34 },
        chest: { bend: 26 },
        head: { down: 6 },
        arms: { ...pushDown, fwd: -10, out: 20, elbow: 10 },
        footL: { up: 40, fwd: 30, heel: 20, out: 12, knee: 14 },
        footR: { up: 36, fwd: 18, heel: 30, out: 12, knee: 14 },
      }),
    ],
    [
      1,
      pose({
        hips: { up: 0, fwd: -4, tilt: 14 },
        chest: { bend: 14 },
        arms: { shrug: 6, fwd: -14, out: 48, elbow: 40 },
        footL: { up: 1, fwd: 34, heel: -6, out: 10 },
        footR: { up: 18, fwd: -4, heel: 50, out: 10 },
      }),
    ],
  ]),
};
/** on the way to an edge. The animator lifts the arms as high as the edge is */
export const MANTLE_REACH = pose({
  hips: { up: 0, fwd: -9, tilt: 4 },
  chest: { bend: -2 },
  head: { down: -18 },
  arms: { shrug: 12, push: 8, fwd: 150, out: 12, elbow: 22, palm: 30, wrist: 16, curl: 0.2, point: 0.1, thumb: 0 },
  footL: { out: 13, up: 24, fwd: 2, heel: 44, knee: 26 },
  footR: { out: 11, up: 4, fwd: -14, heel: 60, knee: 8 },
});
/** hang, sag, pull, push, a foot on top, up */
export const MANTLE = new Clip([
  [
    0,
    pose({
      hips: { fwd: -10, tilt: 4 },
      chest: { bend: -2 },
      head: { down: -26 },
      arms: { shrug: 16, push: 6, fwd: 168, out: 12, elbow: 14, palm: 30, wrist: 20, curl: 0.55, point: 0.5 },
      footL: { out: 12, up: 16, fwd: 2, heel: 40, knee: 26 },
      footR: { out: 11, up: 2, fwd: -8, heel: 62, knee: 8 },
    }),
  ],
  [
    0.27,
    pose({
      hips: { fwd: -9, tilt: -4 },
      chest: { bend: -4 },
      head: { down: -30 },
      arms: { shrug: 18, push: 6, fwd: 172, out: 12, elbow: 8, palm: 30, wrist: 20, curl: 0.55, point: 0.5 },
      footL: { out: 13, up: 24, fwd: 2, heel: 34, knee: 34 },
      footR: { out: 11, up: -2, fwd: 0, heel: 60, knee: 8 },
    }),
  ],
  [
    0.46,
    pose({
      hips: { fwd: -10, tilt: 16 },
      chest: { bend: 12 },
      head: { down: -14 },
      arms: { shrug: 12, push: 4, fwd: 70, out: 40, twist: 10, elbow: 122, palm: 60, wrist: -40, curl: 0.2, point: 0.1 },
      footL: { out: 16, up: 34, fwd: -2, heel: 34, knee: 44 },
      footR: { out: 10, up: -4, fwd: -14, heel: 74, knee: 8 },
    }),
  ],
  [
    0.64,
    pose({
      hips: { up: -2, fwd: -2, tilt: 48, turn: -6 },
      chest: { bend: 24 },
      head: { down: 2 },
      arms: { ...pushDown, fwd: 44, out: 16, elbow: 10 },
      footL: { out: 16, up: 50, fwd: 16, heel: 14, knee: 34 },
      footR: { out: 9, up: -2, fwd: -24, heel: 84 },
    }),
  ],
  [
    0.82,
    pose({
      hips: { down: 22, fwd: 4, tilt: 30, turn: 4 },
      chest: { bend: 24 },
      head: { down: 6 },
      L: { fwd: 28, out: 20, elbow: 50 },
      R: { fwd: 20, out: 26, elbow: 40 },
      footL: { out: 11, up: 0, fwd: 16, knee: 12 },
      footR: { out: 10, up: 12, fwd: -22, heel: 70 },
    }),
  ],
  [
    1,
    pose({
      hips: { down: 6, fwd: 4, tilt: 10 },
      chest: { bend: 10 },
      arms: { fwd: 10, out: 18, elbow: 40 },
      footL: { out: 10, fwd: 12 },
      footR: { out: 11, fwd: -10, heel: 20 },
    }),
  ],
]);
/** once over the shoulder, by how far along 0..1. The turning itself is hips.tilt going up to 360 */
export const ROLL = new Clip([
  [
    0,
    pose({
      hips: { down: 36, fwd: 4, tilt: 34 },
      chest: { bend: 34 },
      head: { down: 40 },
      arms: { push: 14, fwd: 84, out: 12, twist: 12, elbow: 34, palm: 50, wrist: -50, curl: 0.1 },
      footL: { up: 0, fwd: 10, out: 12, heel: 20 },
      footR: { up: 0, fwd: -22, out: 12, heel: 60 },
    }),
  ],
  [
    0.26,
    pose({
      hips: { down: 42, fwd: 2, tilt: 132 },
      chest: { bend: 54 },
      head: { down: 160 },
      arms: { push: 14, fwd: 72, out: 14, twist: 24, elbow: 70, palm: 30, wrist: -20, curl: 0.2 },
      // tucked, the feet keep their distance from the hips and go round with them, or the thighs turn over on the way
      feet: { up: 52, fwd: -56, out: 11, heel: 128 },
    }),
  ],
  [
    0.38,
    pose({
      hips: { down: 58, fwd: -1, tilt: 180 },
      chest: { bend: 57 },
      head: { down: 212 },
      arms: { push: 14, fwd: 64, out: 15, twist: 27, elbow: 84, palm: 14, wrist: -10, curl: 0.3 },
      feet: { up: 72, fwd: -34, out: 11, heel: 190 },
    }),
  ],
  [
    0.5,
    pose({
      hips: { down: 71, fwd: -4, tilt: 228 },
      chest: { bend: 58 },
      head: { down: 262 },
      arms: { push: 14, fwd: 56, out: 16, twist: 30, elbow: 96, curl: 0.4 },
      feet: { up: 72, fwd: 8, out: 11, heel: 250 },
    }),
  ],
  [
    0.62,
    pose({
      hips: { down: 69, fwd: -8, tilt: 278 },
      chest: { bend: 52 },
      head: { down: 308 },
      arms: { push: 14, fwd: 59, out: 16, twist: 25, elbow: 84, curl: 0.4 },
      feet: { up: 44, fwd: 34, out: 12, heel: 312, knee: 8 },
    }),
  ],
  [
    0.74,
    pose({
      hips: { down: 64, fwd: -10, tilt: 326 },
      chest: { bend: 44 },
      head: { down: 350 },
      arms: { push: 14, fwd: 62, out: 16, twist: 20, elbow: 70, curl: 0.4 },
      footL: { up: 1, fwd: 20, out: 12, heel: 364, knee: 12 },
      footR: { up: 1, fwd: 2, out: 13, heel: 384, knee: 24 },
    }),
  ],
  [
    1,
    pose({
      hips: { down: 20, fwd: 2, tilt: 382 },
      chest: { bend: 22 },
      head: { down: 364 },
      arms: { fwd: 26, out: 22, elbow: 66 },
      footL: { up: 0, fwd: 16, out: 11, heel: 360 },
      footR: { up: 0, fwd: -16, out: 11, heel: 402 },
    }),
  ],
]);
/** running along a wall on the right: leaning out from it, the inside hand brushing it */
export const WALL_R = pose({
  R: { shrug: 4, push: 0, fwd: 24, out: 76, twist: 0, elbow: 30, palm: 20, wrist: -46, curl: 0.05, point: 0.02 },
  L: { shrug: 6, fwd: 10, out: 60, twist: 0, elbow: 50, curl: 0.25, point: 0.15 },
});
/** kicking off a wall on the right */
export const KICK_R = pose({
  hips: { up: 2, tilt: 4, turn: 26, lean: 16 },
  chest: { bend: -4, turn: 16, lean: 4 },
  L: { shrug: 10, fwd: 96, out: 40, elbow: 48 },
  R: { shrug: 4, fwd: -30, out: 48, elbow: 40 },
  footL: { out: 12, up: 44, fwd: 22, heel: 24, knee: 10 },
  footR: { out: 40, up: 16, fwd: -16, heel: 56, knee: 6 },
});
// ---------------------------------------------------------------- feelings. Each: a clip, how long one round is, and the face that goes with it
const fist = { curl: 1, point: 1, thumb: 0.7 };
const pumpUp = pose({
  hips: { up: 0.5, left: 2, turn: 10, tilt: -4 },
  chest: { bend: -9, turn: 10, lean: 3 },
  head: { down: -7 },
  R: { shrug: 8, push: 10, ...raised(40, 34, 62, 12), palm: -60, ...fist },
  L: { fwd: 28, out: 22, elbow: 74, twist: 12, ...fist },
  footL: { out: 14, fwd: 9, turn: 12 },
  footR: { out: 14, fwd: -9, turn: 24, heel: 20 },
});
const pumpDown = pose({
  hips: { down: 12, left: 1, turn: -12, tilt: 12, lean: -3 },
  chest: { bend: 17, turn: -14, lean: -5 },
  head: { down: 9 },
  R: { shrug: -3, push: -12, fwd: -26, out: 18, twist: 12, elbow: 128, palm: -50, ...fist },
  L: { fwd: -6, out: 26, elbow: 92, twist: 18, ...fist },
  footL: { out: 17, fwd: 10, turn: 14, knee: 14 },
  footR: { out: 17, fwd: -10, turn: 28, knee: 14 },
});
const pumpHold = pose({
  hips: { down: 9, left: 1, turn: -9, tilt: 10, lean: -2 },
  chest: { bend: 12, turn: -10, lean: -4 },
  head: { down: 3 },
  R: { shrug: 0, push: -8, fwd: -16, out: 18, twist: 14, elbow: 122, palm: -50, ...fist },
  L: { fwd: -2, out: 24, elbow: 86, twist: 18, ...fist },
  footL: { out: 17, fwd: 10, turn: 14, knee: 12 },
  footR: { out: 17, fwd: -10, turn: 28, knee: 12 },
});
/** and then you know it: hip out, chin up, the fist by the shoulder */
const cocky = (k) =>
  pose({
    ...LEAN_R,
    hips: { ...LEAN_R.hips, up: -2.6 + k },
    chest: { bend: -4, turn: -8, lean: -14 },
    head: { down: -9 - k, tilt: 9, turn: 8 },
    R: {
      shrug: 5,
      push: -4,
      fwd: 34,
      out: 42,
      twist: -20,
      elbow: 116,
      palm: -40,
      ...fist,
    },
    L: onHip,
  });
const up2 = (k, l, lean = 0) =>
  pose({
    hips: { up: k, lean, tilt: -3 },
    chest: { bend: -12, lean: lean * 0.7 },
    head: { down: -13, tilt: lean * 0.5 },
    // well up and well out, soft in the elbows, and one a little higher than the other
    L: { shrug: 8, ...raised(57 - l * 2 + lean, 64 + l, 24 - lean * 2, 14), ...fist },
    R: { shrug: 8, ...raised(50 - l * 2 - lean, 70 + l, 32 + lean * 2, 14), ...fist },
    feet: { out: 17, turn: 14 },
  });
const slump = pose({
  hips: { down: 5, fwd: 2, tilt: -4 },
  chest: { bend: 25 },
  head: { down: 36 },
  arms: { shrug: -5, push: 12, fwd: 8, out: 7, twist: 14, elbow: 9, palm: 20, curl: 0.25, point: 0.2 },
  feet: { out: 12, knee: 10 },
});
const onHead = {
  shrug: 14,
  push: 6,
  fwd: 122,
  out: 62,
  twist: 0,
  elbow: 138,
  palm: 6,
  wrist: 16,
  curl: 0.3,
  point: 0.24,
  thumb: 0.1,
};
/** the same for somebody with a big head and short arms: both hands on the cheeks */
const onCheeks = { shrug: 9, push: 12, fwd: 62, out: 40, twist: -30, elbow: 135, palm: 0, wrist: -8, curl: 0.1, point: 0.06, thumb: 0.05 }; // prettier-ignore
const despair = (t, l, arms = onHead) =>
  pose({
    hips: { down: 5, fwd: -3, turn: t * 0.5, tilt: 2 },
    chest: { bend: -7, turn: t, lean: l },
    head: { down: -10, turn: t * 1.4, tilt: l },
    arms,
    footL: { out: 14, fwd: 5 },
    footR: { out: 14, fwd: -7 },
  });
const clapAt = (k, y) =>
  pose({
    hips: { down: 4 + y, tilt: 5, lean: y - 2 },
    chest: { bend: 5, lean: 2 - y },
    arms: {
      shrug: 3,
      push: 12,
      fwd: 44,
      out: 10 + 13 * k,
      twist: 30 - 10 * k,
      elbow: 82,
      palm: -12,
      wrist: -6,
      curl: 0.12,
      point: 0.1,
      thumb: 0.05,
    },
    feet: { out: 13 },
  });
// the upper arm goes up and stays there, the forearm waves from the elbow and the hand trails. The rest of them sways the other way
const waveAt = (k, R) =>
  pose({
    hips: { left: 5 + k, down: 1, lean: -5 },
    chest: { bend: -3, turn: -4, lean: 9 - 2 * k },
    head: { tilt: 5 - 3 * k, down: -3 },
    L: { shrug: 1, fwd: 2, out: 11, elbow: 16, twist: 8, curl: 0.3, point: 0.2, thumb: 0.1 },
    R: { shrug: 5, push: 0, ...(R || raised(36 + 3 * k, 72, 40 + 21 * k, 4)), palm: 0, wrist: 0, side: -k * 18, curl: 0.05, point: 0.02, thumb: 0 }, // prettier-ignore
    footL: { out: 9, turn: 10 },
    footR: { out: 18, fwd: 5, turn: 26, knee: 10, heel: 12 },
  });
/** one hand on the hip, the other one calls: palm up, from the elbow, and the fingers last */
const comeOn = (k) =>
  pose({
    hips: { left: 5, down: 2 - k, lean: -5, turn: 6 },
    chest: { bend: 4 - k * 6, lean: 8, turn: 5 + 5 * k },
    head: { down: -4 - 4 * k, tilt: 7 },
    L: { shrug: 2, push: -2, fwd: -13, out: 48, twist: 57, elbow: 89, palm: -40, wrist: -30, curl: 1, point: 1, thumb: 0.7 },
    R: { shrug: 3 + 3 * k, push: 4, fwd: 40, out: 42, twist: -12 * k, elbow: 36 + 30 * k, palm: -92, wrist: k * 30, curl: 0.1 + k * 0.5, point: 0.06 + k * 0.5, thumb: 0 }, // prettier-ignore
    footL: { out: 9, turn: 8 },
    footR: { out: 19, fwd: 8, turn: 26, knee: 10, heel: 6 },
  });
const shrugUp = pose({
  hips: { down: 2 },
  chest: { bend: 3 },
  head: { tilt: 11, down: 2 },
  arms: {
    shrug: 20,
    push: 2,
    fwd: 14,
    out: 24,
    twist: -40,
    elbow: 78,
    palm: -78,
    wrist: -28,
    curl: 0.12,
    point: 0.06,
    thumb: 0,
  },
  feet: { out: 12 },
});
const pointAt = pose({
  hips: { left: 3, down: 5, fwd: 5, turn: -14, lean: -3, tilt: 4 },
  chest: { bend: 3, turn: -14, lean: 2 },
  head: { tilt: 4 },
  R: { shrug: 6, push: 16, fwd: 96, out: 12, twist: 0, elbow: 5, palm: 40, wrist: 0, curl: 0.95, point: 0, thumb: 0.5 },
  L: { ...onHip },
  footL: { out: 12, fwd: 14, turn: 4 },
  footR: { out: 13, fwd: -11, turn: 36 },
});
const bow = pose({
  hips: { down: 6, fwd: -9, tilt: 38 },
  chest: { bend: 30, turn: -8 },
  head: { down: 48 },
  R: { shrug: 0, push: 8, fwd: 34, out: 2, twist: 60, elbow: 84, palm: 10, curl: 0.2 },
  L: { shrug: 4, push: -8, fwd: -8, out: 74, twist: 0, elbow: 14, palm: -40, wrist: -10, curl: 0.1 },
  footL: { out: 8, fwd: 13, turn: 6 },
  footR: { out: 11, fwd: -15, turn: 30, knee: 16, heel: 10 },
});
const groove = (s) =>
  pose({
    hips: { left: 6 * s, down: 6, lean: -7 * s, turn: 9 * s },
    chest: { bend: 4, turn: -14 * s, lean: 9 * s },
    head: { tilt: 5 * s, down: -4 },
    L: { fwd: 32 + 20 * s, out: 26, elbow: 84, ...fist },
    R: { fwd: 32 - 20 * s, out: 26, elbow: 84, ...fist },
    footL: { out: 15, heel: s < 0 ? 28 : 0, knee: 8 },
    footR: { out: 15, heel: s > 0 ? 28 : 0, knee: 8 },
  });
/** with the right hand, or the left one (waveL, comeonL): whoever is turned away from us does it with the hand further from their face */
const waves = (hand, arm = () => null) => ({
    clip: new Clip(
      [
        [0, hand(waveAt(-1, arm(-1)))],
        [0.19, hand(waveAt(1, arm(1)))],
        [0.38, hand(waveAt(-1, arm(-1)))],
      ],
      { loop: true, late: { head: 0.04 } },
    ),
    face: 'happy',
  }),
  // a baby's arm goes up no further than its cheek
  waving = (hand) => ({
    ...waves(hand),
    tiny: waves(hand, (k) => ({ fwd: 63, out: 56, twist: k * 15, elbow: 88 + k * 14 })),
  }),
  calling = (hand) => ({
    clip: new Clip(
      [
        [0, hand(comeOn(0))],
        [0.16, hand(comeOn(1))],
        [0.36, hand(comeOn(0))],
        [0.52, hand(comeOn(1))],
        [0.98, hand(comeOn(0))],
      ],
      { loop: true, late: { head: 0.05 } },
    ),
    face: 'happy',
  });
const bailing = (arms, at) => ({
  touch: { L: at, R: at, from: 0.1, to: 0.86 },
  clip: new Clip(
    [
      [0, STAND],
      [0.17, despair(0, 0, arms)],
      [0.42, despair(-15, -4, arms)],
      [0.68, despair(13, 4, arms)],
      [0.9, despair(-5, 0, arms)],
      [1.18, slump],
      [5, slump],
    ],
    { late: { L: 0.02, head: 0.05 } },
  ),
  face: 'wince',
});
export const EMOTES = {
  pump: {
    touch: { L: 'hip', from: 0.6, to: 9 },
    clip: new Clip(
      [
        [0, STAND, { ease: 'go' }],
        [0.13, pumpUp],
        [0.27, pumpDown],
        [0.5, pumpHold],
        [0.76, cocky(0)],
        [1.0, cocky(1.2)],
        [1.3, cocky(0)],
        [3, cocky(0)],
      ],
      { late: { L: 0.03, head: 0.035 } },
    ),
    face: 'smug',
  },
  big: {
    clip: new Clip(
      [
        [0, pose({ hips: { down: 6 } })],
        [
          0.1,
          pose({
            hips: { down: 17, tilt: 16, fwd: -5 },
            chest: { bend: 14 },
            head: { down: 8 },
            arms: { fwd: -36, out: 22, elbow: 26, ...fist },
            feet: { out: 16, knee: 14 },
          }),
        ],
        [0.26, up2(4, 0)],
        [0.42, up2(-8, 4, 5)],
        [0.62, up2(-2, 0, -5)],
        [0.84, up2(-8, 4, -6)],
        [1.04, up2(-2, 0, 5)],
        [1.26, up2(-8, 4, 6)],
        [1.46, up2(-2, 0, -5)],
        [1.7, up2(-7, 4, 0)],
        [4, up2(-5, 4, 0)],
      ],
      { late: { L: 0.02, R: 0.035, head: 0.04 } },
    ),
    hop: [0.2, 0.42, 14], // off the ground between these times, this many centimetres
    face: 'grin',
  },
  bail: { ...bailing(onHead, 'head'), little: bailing(onCheeks, 'cheek') },
  clap: {
    clip: new Clip(
      [
        [0, clapAt(1, 0)],
        [0.11, clapAt(0, 1)],
        [0.24, clapAt(1, 0)],
        [0.35, clapAt(0, 3)],
        [0.48, clapAt(1, 0)],
      ],
      { loop: true, late: { hips: 0.02, head: 0.05 } },
    ),
    face: 'happy',
    // the palms meet when the clip has them together
    ask: (ask, t) => ask.clap(t - 0.11, 1, 0.06, 0.3, 1 / 0.24),
  },
  wave: waving((p) => p),
  waveL: waving(mirror),
  comeon: calling((p) => p),
  comeonL: calling(mirror),
  shrug: {
    clip: new Clip(
      [
        [0, STAND],
        [0.17, shrugUp],
        [0.7, shrugUp],
        [1.05, STAND],
        [2, STAND],
      ],
      { late: { head: 0.05 } },
    ),
    face: 'smug',
  },
  point: {
    clip: new Clip(
      [
        [0, STAND],
        [0.09, pose({ R: { fwd: 40, out: 24, elbow: 118, curl: 0.8, point: 0.3 }, chest: { turn: -18 } })],
        [0.21, pointAt],
        [3, pointAt],
      ],
      { late: { head: 0.03, L: 0.05 } },
    ),
    face: 'smug',
  },
  bow: {
    clip: new Clip(
      [
        [0, STAND],
        [0.36, bow],
        [0.8, bow],
        [1.25, STAND],
        [2, STAND],
      ],
      { late: { head: 0.06, L: 0.04 } },
    ),
    face: 'happy',
  },
  groove: {
    clip: new Clip(
      [
        [0, groove(1)],
        [0.26, groove(-1)],
        [0.52, groove(1)],
      ],
      { loop: true, late: { head: 0.05, L: 0.03, R: 0.03 } },
    ),
    face: 'happy',
  },
};
/** little things people do while they wait. arms: only the arms and head, so the weight can go on shifting underneath */
const scratch = (k) =>
  pose({
    hips: { left: 4, down: 2.6, lean: -4 },
    chest: { bend: 5, turn: 6, lean: 5 },
    head: { down: 9, tilt: 9, turn: 6 },
    L: {
      shrug: 12,
      push: 2,
      fwd: 118,
      out: 60,
      twist: 0,
      elbow: 138 + k * 5,
      palm: 20,
      wrist: 14 + k * 14,
      curl: 0.35 + k * 0.1,
      point: 0.3,
      thumb: 0.1,
    },
    footR: { out: 13, fwd: 7, turn: 24 },
  });
// up at the side, the inside of the elbow towards the head, so that the hand comes to lie over it. In front and back it would go behind
const reachUp = (lean, big) =>
    pose({
      hips: { up: 0.5, tilt: -5, fwd: 4, left: 2, lean: 2 },
      chest: { bend: -8, lean: -8 - lean },
      head: { down: -12, tilt: -4 - lean * 0.6 },
      // over a big head no arm reaches: beside it
      L: big
        ? { shrug: 14, fwd: 6, out: 94, twist: -74, elbow: 74 - lean, palm: 10, wrist: -14, curl: 0.2 }
        : { shrug: 16, fwd: 6, out: 131 + lean, twist: -60, elbow: 82, palm: 10, wrist: 14, curl: 0.25 },
      footL: { out: 14 },
      footR: { out: 13 },
    }),
  // on the way there with the elbow first, on the way back with a long arm
  armOut = (elbow, bend) =>
    pose({
      hips: { up: -0.3, tilt: -2, fwd: 2 },
      chest: { bend, lean: -2 },
      head: { down: -4 },
      L: { shrug: 6, fwd: 8, out: 104, twist: elbow > 40 ? -62 : -30, elbow, palm: 6, wrist: elbow > 40 ? 16 : -12, curl: 0.3 },
      footL: { out: 14 },
      footR: { out: 13 },
    });
const rollNeck = (s) =>
  pose({
    hips: { left: 3 * s, down: 2 },
    chest: { bend: 4, lean: 2 * s },
    head: { down: 10, tilt: 20 * s, turn: 8 * s },
    L: { shrug: 6 * s + 5, fwd: 0, out: 12, elbow: 18 },
  });
const toeTap = (k) =>
  pose({
    hips: { left: 5, down: 2.6, lean: -5 },
    chest: { bend: 6, lean: 5 },
    head: { down: 16, turn: -8 },
    footL: { out: 8, fwd: -3 },
    footR: { out: 13, fwd: 14 + k * 3, up: k * 3, heel: -16 * k, turn: 14 },
  });
const stretching = (big) =>
  new Clip(
    [
      [0, STAND],
      [0.3, armOut(58, -3)],
      [0.62, reachUp(0, big)],
      [1.2, reachUp(6, big)],
      [1.55, armOut(16, -4)],
      [1.95, STAND],
    ],
    { late: { head: 0.08 } },
  );
export const HABITS = {
  scratch: {
    touch: { L: 'nape', from: 0.22, to: 1.12 },
    clip: new Clip([
      [0, STAND],
      [0.34, scratch(0)],
      [0.46, scratch(1)],
      [0.58, scratch(0)],
      [0.7, scratch(1)],
      [0.82, scratch(0)],
      [0.94, scratch(1)],
      [1.1, scratch(0)],
      [1.55, STAND],
    ]),
    left: 1,
  },
  stretch: {
    clip: stretching(false),
    big: stretching(true), // for a big head
    left: 1,
  },
  neck: {
    clip: new Clip([
      [0, STAND],
      [0.42, rollNeck(1)],
      [0.72, rollNeck(1)],
      [1.25, rollNeck(-1)],
      [1.5, rollNeck(-1)],
      [1.95, STAND],
    ]),
    left: 1,
  },
  toe: {
    clip: new Clip([
      [0, toeTap(0)],
      [0.12, toeTap(1)],
      [0.24, toeTap(0)],
      [0.36, toeTap(1)],
      [0.48, toeTap(0)],
      [0.62, toeTap(1)],
      [0.75, toeTap(0)],
      [1.3, toeTap(0)],
    ]),
    left: 0,
  },
};
// the one who strolls stands and catches like somebody we know
IDLES.dapper = IDLES.guard;
for (const l of [TOUCH, SIMPLE, AWAIT]) l.dapper = l.steady;
export { mirror };
