// How they win, and how they lose. Everybody has their own way: a wind-up, a peak, and an echo that goes round until somebody stops it.
// Written in the words of anim/pose.js. Everybody is drawn for the right hand; the body itself turns it round for left-handers.
//
//   const c = CHEERS.p01;  c.at(o, t) -> { up, turn, face, clap }     the pose of this moment goes into o. up: how high off the floor, cm.
//                                 turn: how far the whole body has spun, radians.  c.hz: how hard the body follows it (Flow in people.js)
//   lossOf(id)                    how they take it: hard, comically, for `sorry` seconds, then a breath, one gesture, and still
//   FRIENDS                       what those round the bowl do
import { pose, Clip, C, STAND, raised } from '../../anim/pose.js';
const { min, max, sin, cos, PI } = Math,
  clamp = (v, a = 0, b = 1) => min(b, max(a, v)),
  soft = (t) => ((t = clamp(t)), t * t * (3 - 2 * t)),
  RES = { up: 0, turn: 0, face: 'joy', clap: null };
// ---- arms
const fist = { curl: 1, point: 1, thumb: 0.7 },
  flat = { curl: 0.04, point: 0, thumb: 0 },
  open = { curl: 0.2, point: 0.12, thumb: 0.05 },
  one = { curl: 1, point: 0, thumb: 0.7 },
  high = { shrug: 20, push: 0, fwd: 158, out: 24, twist: 0, elbow: 12, palm: -40, wrist: 0, ...fist },
  wide = { shrug: 12, push: 0, fwd: 26, out: 104, twist: 0, elbow: 10, palm: -70, wrist: -14, ...flat },
  back = { shrug: 4, push: -10, fwd: -46, out: 24, twist: 10, elbow: 30, palm: 10, wrist: 0, ...fist },
  chest = { shrug: 4, push: 8, fwd: 42, out: 24, twist: 30, elbow: 124, palm: -30, wrist: 0, ...fist },
  hip = { shrug: 2, push: -2, fwd: -18, out: 48, twist: 14, elbow: 96, palm: -40, wrist: -30, ...fist },
  ears = { shrug: 14, push: 6, fwd: 74, out: 62, twist: 0, elbow: 138, palm: 10, wrist: 10, ...open };
// ---- legs
const spring = { out: 17, knee: 18 }, // bent, ready to go off
  apart = { out: 18, turn: 16, knee: 6 };
/** weight on one leg, k 1: the left. The other one rests on its toes. Down is only for whoever is about to jump */
const on = (k, wide = 0) => ({
  hips: { left: 7 * k, down: 1, lean: -6 * k, tilt: -2 },
  footL: k > 0 ? { out: 9, turn: 10 } : { out: 19 + wide, fwd: 6, turn: 28, knee: 12, heel: 20 },
  footR: k > 0 ? { out: 19 + wide, fwd: 6, turn: 28, knee: 12, heel: 20 } : { out: 9, turn: 10 },
});
const crouch = (more = {}) =>
  pose({
    hips: { down: 21, tilt: 20, fwd: -6 },
    chest: { bend: 17 },
    head: { down: 6 },
    arms: back,
    feet: spring,
    ...more,
  });
/** keys: [time, pose, how it eases]. from: where the echo begins; without it the last pose stays. hops: [from, to, cm]. spins: [from, to, turns].
 *  claps: [from, to, the first touch]: the palms really meet, the engine sees to it */
const cheer = ({
  keys,
  from,
  hops = [],
  spins = [],
  claps = [],
  face = [[0, 'joy']],
  late = { L: 0.025, R: 0.03, head: 0.045 },
  hz = 7.5,
}) => {
  const clip = new Clip(keys, { late }),
    end = clip.end;
  return {
    end,
    hz,
    at(o, time) {
      const again = from !== undefined && time > end,
        t = again ? from + ((time - from) % (end - from)) : min(time, end);
      clip.sample(o, t);
      // the parts that come a little late belong to the round before
      if (again && t - from < 0.12) mixLate(o, clip, t, end - from);
      let up = 0,
        turn = 0;
      for (const [a, b, h] of hops) {
        const u = clamp((t - a) / (b - a));
        up += 4 * u * (1 - u) * h;
      }
      for (const [a, b, n] of spins) turn += soft((t - a) / (b - a)) * n * PI * 2;
      let mood = face[0][1];
      for (const [a, m] of face) if (time >= a) mood = m;
      // seconds since the palms first met, or null
      let clap = null;
      for (const [a, b, c] of claps) if (t >= a && t < b) clap = t - c;
      RES.up = up;
      RES.turn = turn;
      RES.face = mood;
      RES.clap = clap;
      return RES;
    },
  };
};
const L = new Float64Array(STAND.length);
function mixLate(o, clip, t, round) {
  clip.sample(L, t + round);
  const k = soft((t - (clip.end - round)) / 0.12);
  for (let i = 0; i < o.length; i++) if (clip.late[i]) o[i] = L[i] + (o[i] - L[i]) * k;
}
// ---- small ones that several use
const jumpUp = (arms = high, more = {}) =>
  pose({
    hips: { up: 2, tilt: -7, fwd: 3 },
    chest: { bend: -13 },
    head: { down: -15 },
    arms,
    feet: { out: 15, knee: 8 },
    ...more,
  });
const land = (arms = high, more = {}) =>
  pose({
    hips: { down: 12, tilt: 7 },
    chest: { bend: 3 },
    head: { down: -6 },
    arms,
    feet: { ...apart, knee: 16 },
    ...more,
  });
/** the picture that stays: tall, on one leg, the arms open, one of them higher */
const peak = (k, far = 0) =>
  pose({
    ...on(k),
    chest: { bend: -10 - far * 3, lean: 11 * k },
    head: { down: -9, tilt: 7 * k },
    L: { ...high, ...(k > 0 ? raised(54, 62, 12, 10) : raised(33, 76, 26 - far * 10, 6)), ...open },
    R: { ...high, ...(k < 0 ? raised(54, 62, 12, 10) : raised(33, 76, 26 - far * 10, 6)), ...open },
  });
const drive = (k, d = 0) =>
  // both hands at a wheel that is not there
  pose({
    hips: { left: 9 * k, down: 5 + d, lean: -9 * k, tilt: 6 },
    chest: { bend: 7, lean: 25 * k, turn: 12 * k },
    head: { tilt: 13 * k, down: -4 },
    L: { shrug: 6, push: 12, fwd: 46 - 26 * k, out: 20, twist: -8, elbow: 46, palm: -20, ...fist },
    R: { shrug: 6, push: 12, fwd: 46 + 26 * k, out: 20, twist: -8, elbow: 46, palm: -20, ...fist },
    feet: apart,
  });
const swim = (k) =>
  pose({
    hips: { left: 6 * k, down: 2, lean: -7 * k, turn: 12 * k },
    chest: { bend: 2, turn: -20 * k, lean: 8 * k },
    head: { tilt: 8 * k, down: -8 },
    L: { ...high, fwd: 132 + 28 * k, elbow: 40 - 26 * k, out: 30 },
    R: { ...high, fwd: 132 - 28 * k, elbow: 40 + 26 * k, out: 30 },
    footL: { out: 13, heel: k < 0 ? 30 : 0, knee: k < 0 ? 12 : 2 },
    footR: { out: 13, heel: k > 0 ? 30 : 0, knee: k > 0 ? 12 : 2 },
  });
const flex = (k, d) =>
  pose({
    ...on(k, 4),
    hips: { left: 8 * k, down: d, tilt: -4, turn: 16 * k, lean: -8 * k },
    chest: { bend: -8, turn: 14 * k, lean: 15 * k },
    head: { down: -6, turn: -16 * k, tilt: 9 * k },
    // one arm shows what it has, the other one is thrown open
    [k > 0 ? 'L' : 'R']: { shrug: 10, push: -4, fwd: 8, out: 101, twist: -84, elbow: 106, palm: -20, wrist: 26, ...fist },
    [k > 0 ? 'R' : 'L']: { ...high, ...raised(18, 86, 14), ...open },
  });
const beat = (k) =>
  pose({
    hips: { left: 3 * k, down: 3, tilt: -2, turn: 8 * k },
    chest: { bend: -8, turn: 10 * k },
    head: { down: -16 },
    L: { ...chest, fwd: k > 0 ? 40 : 62, elbow: k > 0 ? 138 : 96, twist: 48 },
    R: { ...chest, fwd: k < 0 ? 40 : 62, elbow: k < 0 ? 138 : 96, twist: 48 },
    feet: { out: 17, turn: 20, knee: 5 },
  });
const sprint = (k) =>
  pose({
    hips: { down: 7, tilt: 16, turn: 10 * k },
    chest: { bend: 7, turn: -20 * k },
    head: { down: -6 },
    L: { fwd: 26 + 52 * k, out: 14, elbow: 98, twist: 10, ...fist },
    R: { fwd: 26 - 52 * k, out: 14, elbow: 98, twist: 10, ...fist },
    footL: { out: 9, up: k < 0 ? 34 : 0, fwd: k < 0 ? 22 : -9, heel: k < 0 ? 24 : 8 },
    footR: { out: 9, up: k > 0 ? 34 : 0, fwd: k > 0 ? 22 : -9, heel: k > 0 ? 24 : 8 },
  });
const bump = (k) =>
  pose({
    hips: { left: 13 * k, down: 4, lean: -12 * k, turn: -10 * k },
    chest: { bend: 4, lean: 21 * k, turn: 12 * k },
    head: { tilt: 11 * k, down: -5 },
    arms: { shrug: 5, push: 4, fwd: 46, out: 40, twist: 16, elbow: 100, ...fist },
    footL: { out: 16, heel: k < 0 ? 26 : 0, knee: k < 0 ? 14 : 3 },
    footR: { out: 16, heel: k > 0 ? 26 : 0, knee: k > 0 ? 14 : 3 },
  });
const star = pose({ hips: { up: 3 }, chest: { bend: -10 }, head: { down: -14 }, arms: { ...high, out: 52, elbow: 4, ...flat }, feet: { out: 37, turn: 24 } }),
  ball = pose({ hips: { down: 17, tilt: 14 }, chest: { bend: 15 }, head: { down: 2 }, arms: { fwd: 26, out: 14, elbow: 62, ...fist }, feet: { out: 9, knee: 16 } }); // prettier-ignore
const roll = (k) => {
  // forearms round each other
  const a = 42 + 26 * sin(k * PI * 2),
    b = 42 - 26 * sin(k * PI * 2),
    s = sin(k * PI);
  return pose({
    hips: { left: 6 * s, down: 4 + 3 * s, lean: -6 * s },
    chest: { bend: 5, turn: 8 * s },
    head: { down: -5, tilt: 7 * s },
    L: { shrug: 5, push: 10, fwd: a, out: 14, twist: 48, elbow: 92, ...fist },
    R: { shrug: 5, push: 10, fwd: b, out: 14, twist: 48, elbow: 92, ...fist },
    feet: apart,
  });
};
/** Saturday night: a finger to the ceiling, then across to the floor */
const disco = (k) =>
  pose(
    k
      ? { hips: { left: 9, down: 5, lean: -10, turn: -10 }, chest: { bend: -8, turn: -14, lean: 5 }, head: { down: -12, turn: -26, tilt: -6 }, R: { ...high, ...raised(46, 68, 5), ...one }, L: hip, footL: { out: 13, knee: 4 }, footR: { out: 28, turn: 34, heel: 22, knee: 18 } } // prettier-ignore
      : { hips: { left: -7, down: 13, lean: 7, turn: 24 }, chest: { bend: 16, turn: 30, lean: 4 }, head: { down: 9, turn: 20 }, R: { shrug: 2, push: 18, fwd: 44, out: -14, twist: 20, elbow: 6, palm: 10, ...one }, L: hip, footL: { out: 18, knee: 16 }, footR: { out: 16, turn: 20, knee: 10 } }, // prettier-ignore
  );
const kiss = (k, s) =>
  pose({
    hips: { left: 5 * s, down: 4, lean: -6 * s, turn: 6 * s },
    chest: { bend: k ? -7 : 5, turn: k ? 8 * s : -4 * s },
    head: { down: k ? -10 : 5, tilt: 9 * s },
    arms: k
      ? { shrug: 5, push: 14, fwd: 84, out: 40, twist: -10, elbow: 14, palm: -80, wrist: -30, ...flat }
      : { shrug: 6, push: 10, fwd: 62, out: 16, twist: 40, elbow: 142, palm: 10, wrist: 18, ...open },
    footL: { out: 9, knee: 5 },
    footR: { out: 13, fwd: s > 0 ? -12 : 5, heel: s > 0 ? 44 : 0, turn: 22 },
  });
const boo = (k) =>
  pose({
    hips: { left: 6 * k, down: 12, tilt: 17, lean: -6 * k },
    chest: { bend: 15, lean: 10 * k },
    head: { down: -13, tilt: 12 * k },
    arms: {
      shrug: 19,
      push: 12,
      fwd: 98,
      out: 26,
      twist: -8,
      elbow: 46 + 14 * k,
      palm: 20,
      wrist: 52 - 26 * k,
      ...open,
    },
    footL: { out: 13, knee: 12, heel: k < 0 ? 26 : 0 },
    footR: { out: 13, knee: 12, heel: k > 0 ? 26 : 0 },
  });
const folded = pose({ hips: { down: 1, tilt: -3 }, chest: { bend: -3 }, head: { down: 4 }, L: { shrug: 1, push: 14, fwd: 34, out: 12, twist: 62, elbow: 102, ...fist }, R: { shrug: 1, push: 12, fwd: 28, out: 14, twist: 64, elbow: 108, ...fist }, feet: { out: 16, turn: 16 } }); // prettier-ignore
const twirl = (k) =>
  pose({
    hips: { up: 2, tilt: -3 },
    chest: { bend: -6, lean: 4 * k },
    head: { down: -8, tilt: 7 * k },
    L: { ...high, out: 34, elbow: 32, ...open },
    R: k ? { ...wide } : { ...high, out: 30, elbow: 40, ...open },
    footL: { out: 4, heel: 42 },
    footR: { out: 7, up: 15, fwd: -9, heel: 52, knee: 22 },
  });
const curtsy = pose({ hips: { down: 17, fwd: -7, tilt: 24 }, chest: { bend: 20, turn: -8 }, head: { down: -4, tilt: 8 }, L: { ...wide, out: 74, fwd: -14 }, R: { shrug: 3, push: 10, fwd: 34, out: 4, twist: 62, elbow: 98, ...flat }, footL: { out: 8, fwd: 13, knee: 12 }, footR: { out: 6, fwd: -20, heel: 44, turn: 26, knee: 20 } }); // prettier-ignore
const waddle = (k) =>
  pose({
    hips: { left: 9 * k, down: 4, lean: -21 * k, turn: 12 * k },
    chest: { bend: -8, lean: 13 * k },
    head: { down: -10, tilt: 14 * k },
    arms: { ...high, fwd: 138, out: 42, elbow: 22 + 8 * k, ...open },
    footL: { out: 15, up: k < 0 ? 20 : 0, knee: 14 },
    footR: { out: 15, up: k > 0 ? 20 : 0, knee: 14 },
  });
const clapUp = (k) =>
  pose({
    hips: { down: 6 + 4 * k },
    chest: { bend: -3 },
    head: { down: -8 },
    arms: { shrug: 9, push: 10, fwd: 88, out: k ? 2 : 30, twist: 18, elbow: 46, palm: 0, ...flat },
    feet: { out: 14, knee: 10 },
  });
/** elbows at the sides, one forearm up and one level, everything at once and then nothing */
const robot = (n) =>
  pose(
    [
      { hips: { down: 3 }, L: { shrug: 6, fwd: 34, out: 24, twist: -22, elbow: 124, palm: 60, ...flat }, R: { push: 6, fwd: 4, out: 34, twist: 56, elbow: 88, palm: 0, ...flat }, head: { turn: 30 }, feet: { out: 18 } }, // prettier-ignore
      { hips: { down: 9, lean: 6 }, L: { push: 6, fwd: 4, out: 34, twist: 56, elbow: 88, palm: 0, ...flat }, R: { shrug: 6, fwd: 34, out: 24, twist: -22, elbow: 124, palm: 60, ...flat }, head: { turn: -30, tilt: 10 }, feet: { out: 22, knee: 14 } }, // prettier-ignore
      { hips: { down: 5, turn: 22 }, chest: { turn: 16 }, L: { ...high, elbow: 0, out: 10, ...flat }, R: { fwd: 80, out: 6, elbow: 0, ...flat }, head: { down: -8 }, feet: { out: 20 } }, // prettier-ignore
    ][n],
  );
/** a signpost: one arm straight out, the other one straight up, nothing round about it */
const sign = (k) =>
  pose({
    hips: { left: 5 * k, down: 5, lean: -4 * k, tilt: -2 },
    chest: { bend: -6, lean: 4 * k },
    head: { down: -5, turn: 24 * k },
    [k > 0 ? 'L' : 'R']: { shrug: 4, push: 0, fwd: 0, out: 92, twist: 0, elbow: 3, palm: 0, wrist: 0, ...flat },
    [k > 0 ? 'R' : 'L']: { ...high, fwd: 164, out: 16, elbow: 3, ...flat },
    feet: { out: 20, turn: 18, knee: 7 },
  });
/** across the valley: both hands beside the mouth, up on the front foot */
const call = pose({
    hips: { down: 4, fwd: 4, tilt: 8 },
    chest: { bend: 5 },
    head: { down: -12 },
    arms: { shrug: 8, push: 12, fwd: 66, out: 32, twist: 20, elbow: 128, palm: 0, wrist: 4, curl: 0.3, point: 0.2, thumb: 0.2 },
    footL: { fwd: 14, out: 12, turn: 8, knee: 10 },
    footR: { fwd: -14, out: 13, turn: 30, knee: 6, heel: 30 },
  }), // prettier-ignore
  /** and there it comes: a hand behind the ear, all of her leans towards it */
  listen = pose({
    hips: { left: 7, down: 5, lean: 6, tilt: 3 },
    chest: { bend: 4, turn: 10, lean: 13 },
    head: { down: -4, turn: 20, tilt: 13 },
    L: { shrug: 8, push: 4, ...raised(12, 84, 134, 0), palm: 0, wrist: 0, ...open },
    R: { ...hip, fwd: -14, out: 6, elbow: 58, twist: 40 },
    footL: { out: 14, knee: 10 },
    footR: { out: 20, turn: 26, knee: 8, heel: 22 },
  }); // prettier-ignore
/** lightning: one arm up, the other one down, elbows sharp, and the hips the other way */
const jag = (k) =>
  pose({
    hips: { left: 9 * k, down: 6, lean: -9 * k, turn: 12 * k },
    chest: { bend: -5, turn: 14 * k, lean: 14 * k },
    head: { down: -6, turn: -14 * k, tilt: 6 * k },
    [k > 0 ? 'L' : 'R']: { ...high, fwd: 150, out: 34, elbow: 58, ...flat },
    [k > 0 ? 'R' : 'L']: { shrug: 3, push: 0, fwd: 10, out: 52, twist: 20, elbow: 62, palm: -20, wrist: 0, ...flat },
    footL: { out: 17, knee: k > 0 ? 6 : 18, heel: k > 0 ? 0 : 24 },
    footR: { out: 17, knee: k > 0 ? 18 : 6, heel: k > 0 ? 24 : 0 },
  });
/** an apple, and a big bite of it. k 1: at the mouth */
const bite = (k) =>
  pose({
    hips: { left: 3, down: 4 + 3 * k, lean: -3 },
    chest: { bend: 4 * k },
    head: { down: 8 * k - 4, tilt: 5 * k },
    R: k ? { shrug: 8, push: 12, fwd: 66, out: 20, twist: 42, elbow: 134, palm: 10, wrist: 10, ...fist, curl: 0.6 } : { shrug: 6, push: 12, fwd: 72, out: 34, twist: 10, elbow: 76, palm: -10, wrist: 0, ...fist, curl: 0.6 },
    L: hip,
    feet: apart,
  }); // prettier-ignore
/** a hand to the brim of the cap, and a small nod under it */
const brim = (k) =>
  pose({
    hips: { left: 4, down: 1 + 2 * k, lean: -4 },
    chest: { bend: 2 + 7 * k, lean: 4 },
    head: { down: -2 + 13 * k, tilt: 5 },
    R: { shrug: 8, push: 8, fwd: 104, out: 44, twist: 18, elbow: 118, palm: 0, wrist: 6, ...open },
    L: hip,
    footL: { out: 10, turn: 10 },
    footR: { out: 15, fwd: 5, turn: 24, knee: 8 },
  });
/** come here, all of you: the arms far open, and then closed round everybody */
const gather = (k, s = 1) =>
  pose({
    hips: { left: 6 * s, down: 3 + 4 * k, lean: -6 * s },
    chest: { bend: -9 + 14 * k, lean: 7 * s },
    head: { down: -8 + 8 * k, tilt: 9 * s },
    arms: k ? { shrug: 10, push: 16, fwd: 50, out: 12, twist: 56, elbow: 80, palm: 0, wrist: 0, ...open } : { ...wide, fwd: 48, out: 86, elbow: 16, ...open },
    feet: apart,
  }); // prettier-ignore
/** everybody in the picture? One arm holds it far out and up, the face goes along. k: which arm */
const selfie = (k, d = 0) =>
  pose({
    hips: { left: -8 * k, down: 4 + d, lean: 7 * k, tilt: -2 },
    chest: { bend: -7, lean: -9 * k, turn: 14 * k },
    head: { down: -13, turn: 14 * k, tilt: -13 * k },
    [k > 0 ? 'L' : 'R']: { shrug: 10, push: 10, fwd: 116, out: 26, twist: 0, elbow: 9, palm: -40, wrist: -10, ...fist, curl: 0.6 },
    [k > 0 ? 'R' : 'L']: hip,
    footL: { out: 14, knee: k > 0 ? 14 : 4, heel: k > 0 ? 26 : 0, turn: 14 },
    footR: { out: 14, knee: k > 0 ? 4 : 14, heel: k > 0 ? 0 : 26, turn: 14 },
  });
/** a ball bounced low beside the knee. k 1: the hand down with it. s: which hand */
const dribble = (k, s = 1) =>
  pose({
    hips: { left: 5 * s, down: 13 + 2 * k, tilt: 12, turn: -8 * s },
    chest: { bend: 7, lean: 6 * s, turn: 8 * s },
    head: { down: -10, turn: 6 * s },
    [s > 0 ? 'R' : 'L']: { shrug: 2, push: 8, fwd: 34 - 12 * k, out: 26, twist: 6, elbow: 74 - 50 * k, palm: -70, wrist: -16 + 40 * k, ...open },
    [s > 0 ? 'L' : 'R']: { shrug: 4, push: 10, fwd: 38, out: 34, twist: 22, elbow: 78, palm: -20, ...open },
    footL: { out: 17, fwd: 7 * s, turn: 12, knee: 14 },
    footR: { out: 17, fwd: -7 * s, turn: 12, knee: 14 },
  });
/** the jump shot. k 0: the ball over the forehead, 1: gone, and the hand stays up there with a bent wrist */
const shot = (k) =>
  pose({
    hips: { up: 3 * k, down: k ? 0 : 9, tilt: -3 },
    chest: { bend: -6 },
    head: { down: -13 },
    R: k ? { ...high, fwd: 150, out: 14, elbow: 5, wrist: 58, ...open } : { shrug: 7, push: 10, ...raised(40, 18, 88, 0), palm: 0, wrist: -44, ...open },
    L: k ? { shrug: 7, push: 8, fwd: 116, out: 32, twist: 4, elbow: 36, palm: 0, ...open } : { shrug: 7, push: 12, ...raised(32, 34, 84, 14), palm: 0, ...open },
    feet: { out: 11, knee: k ? 4 : 12 },
  }); // prettier-ignore
/** that way: one arm straight out in front, the other fist at the hip */
const ahead = (d = 0) =>
  pose({
    hips: { down: 6 + d, fwd: 5, tilt: 5, turn: -12 },
    chest: { bend: 1, turn: -16 },
    head: { down: -5, turn: 12 },
    R: { shrug: 7, push: 16, fwd: 88, out: 10, twist: 0, elbow: 4, palm: 0, wrist: 0, ...one },
    L: hip,
    footL: { out: 13, fwd: 14, knee: 12 },
    footR: { out: 15, fwd: -12, turn: 24, knee: 6, heel: 10 },
  });
/** a headphone held to one ear, the other hand pumps */
const deck = (k) =>
  pose({
    hips: { left: 5, down: 5 + 5 * k, lean: -4, tilt: 4 },
    chest: { bend: 4 + 5 * k, lean: 7 },
    head: { down: -2 + 11 * k, tilt: 9, turn: 8 },
    L: { shrug: 8, push: 4, ...raised(12, 84, 134, 0), palm: 0, wrist: 0, ...open },
    R: { ...high, fwd: 152 - 26 * k, out: 30, elbow: 22 + 38 * k, ...(k ? fist : one) },
    footL: { out: 13, knee: 8 + 5 * k },
    footR: { out: 19, turn: 24, knee: 12, heel: k ? 4 : 22 },
  });
/** a deep bow, one hand on the heart, the other one swept wide */
const bow = (k) =>
  pose({
    hips: { down: 4, fwd: -9 * k, tilt: 30 * k },
    chest: { bend: 26 * k },
    head: { down: 4 - 10 * k },
    R: { shrug: 0, push: 6, fwd: 14, out: 16, twist: 62, elbow: 92, palm: 0, wrist: 0, ...flat },
    L: { ...wide, out: 40 + 34 * k, fwd: -12 },
    footL: { out: 12, knee: 4 },
    footR: { out: 13, knee: 4 },
  });
/** once more? both hands wave them on */
const more = (k) =>
  pose({
    hips: { left: 4 * k, down: 5, lean: -4 * k },
    chest: { bend: -4, lean: 7 * k },
    head: { down: -8, tilt: 6 * k },
    L: { shrug: 7, push: 4, ...raised(30, 62, k > 0 ? 38 : 78, 6), palm: -80, wrist: k > 0 ? 0 : 20, ...open },
    R: { shrug: 7, push: 4, ...raised(24, 56, k > 0 ? 46 : 84, 6), palm: -80, wrist: k > 0 ? 0 : 20, ...open },
    feet: { out: 16, turn: 14, knee: 8 },
  }); // prettier-ignore
/** a guitar that is not there: k strums, d leans back into it */
const strum = (k, d = 0) =>
  pose({
    hips: { left: 6, down: 8 + 3 * k, fwd: 7, tilt: -9 - 5 * d, lean: -5, turn: -8 },
    chest: { bend: -7 - 8 * d, lean: 9, turn: -8 },
    head: { down: 4 - 18 * d + 7 * k, tilt: 9, turn: 10 },
    L: { shrug: 5, push: 6, fwd: 34, out: 50, twist: -14, elbow: 58, palm: -40, wrist: 0, curl: 0.7, point: 0.6, thumb: 0.4 },
    R: { shrug: 2, push: 6, fwd: 26, out: 26, twist: 40, elbow: 86 - 24 * k, palm: 10, wrist: 10, ...fist },
    footL: { out: 21, turn: 20, knee: 14 },
    footR: { out: 19, turn: 22, knee: 18, heel: 14 },
  }); // prettier-ignore
/** carried by warm air: arms from low to high, up on the toes */
const float = (k) =>
  pose({
    hips: { up: 2 * k, down: 5 * (1 - k), tilt: -3 },
    chest: { bend: 5 - 14 * k },
    head: { down: 4 - 16 * k },
    arms: { shrug: 4 + 13 * k, push: 0, fwd: 14 + 30 * k, out: 40 + 88 * k, twist: 0, elbow: 26 - 14 * k, palm: -50, wrist: 24 - 44 * k, ...open },
    feet: { out: 10, heel: 34 * k, knee: 12 * (1 - k) },
  }); // prettier-ignore
/** on a board: side on, low, both arms out for balance */
const surf = (k) =>
  pose({
    hips: { down: 17, lean: 9 * k, turn: 46, left: 6 * k },
    chest: { bend: 9, turn: 10, lean: -9 * k },
    head: { down: -8, turn: -44 },
    L: { shrug: 5, push: 0, fwd: 24 + 12 * k, out: 88 + 14 * k, twist: 0, elbow: 20, palm: -40, wrist: 10, ...open },
    R: { shrug: 5, push: 0, fwd: 14 - 12 * k, out: 88 - 14 * k, twist: 0, elbow: 28, palm: -40, wrist: 10, ...open },
    footL: { out: 21, fwd: 6, turn: 34, knee: 22 },
    footR: { out: 21, fwd: -6, turn: 34, knee: 24 },
  });
/** an arm draws the big circle: 0 low, 1 out, 2 up, 3 across */
const wheel = (n) =>
  pose({
    hips: { left: [4, 7, 0, -6][n], down: [9, 5, 2, 5][n], lean: [-3, -7, 0, 6][n] },
    chest: { bend: [9, 0, -10, -2][n], lean: [6, 13, 0, -11][n] },
    head: { down: [2, -4, -14, -6][n], tilt: [4, 8, 0, -8][n], turn: [6, 14, 0, -12][n] },
    L: { shrug: [0, 6, 18, 12][n], push: [6, 0, 0, 12][n], fwd: [24, 10, 162, 66][n], out: [12, 94, 20, 2][n], twist: 0, elbow: [10, 6, 8, 30][n], palm: -20, wrist: 0, ...open },
    R: hip,
    footL: { out: 14, knee: [12, 6, 2, 10][n] },
    footR: { out: 16, turn: 18, knee: [12, 12, 2, 5][n], heel: [0, 20, 10, 0][n] },
  }); // prettier-ignore
/** a ball that is not there: patted down low, k 1 at the top of the bounce */
const pat = (k) =>
  pose({
    hips: { down: 16 - 5 * k, tilt: 13, left: -5, turn: -14 },
    chest: { bend: 11 - 4 * k, turn: -8, lean: -7 },
    head: { down: -6, turn: 12 },
    R: { shrug: 2 + 6 * k, push: 8, fwd: 34 + 8 * k, out: 30, twist: -10, elbow: 38 + 36 * k, palm: 90, wrist: 20 - 34 * k, ...open },
    L: { shrug: 3, push: 8, fwd: 44, out: 38, twist: 26, elbow: 78, palm: -20, wrist: 0, ...open },
    footL: { out: 19, fwd: 9, knee: 20 },
    footR: { out: 18, fwd: -8, knee: 20, heel: 16 },
  }); // prettier-ignore
/** let go at the top: one arm long, the wrist folded over it */
const shoot = (d = 0) =>
  pose({
    hips: { up: 2, tilt: -4 },
    chest: { bend: -8 },
    head: { down: -16 },
    R: { shrug: 21, push: 4, fwd: 164 - 6 * d, out: 8, twist: 0, elbow: 5, palm: 0, wrist: 62, ...open },
    L: { shrug: 11, push: 4, fwd: 122, out: 22, twist: 0, elbow: 58, palm: 0, wrist: 0, ...open },
    feet: { out: 11, knee: 5 + 9 * d, heel: 14 },
  }); // prettier-ignore
/** as small as somebody can be, arms round the knees */
const wee = pose({ hips: { down: 40, tilt: 22, fwd: -6 }, chest: { bend: 24 }, head: { down: 6 }, arms: { shrug: 2, push: 12, fwd: 48, out: 10, twist: 34, elbow: 88, ...fist }, feet: { out: 11, turn: 10, knee: 26, heel: 16 } }); // prettier-ignore
const hold = 'stop',
  go = { ease: 'go' },
  hit = { ease: 'hit' },
  rest = { ease: hold };
/** every victory is one build-up to one picture, and it stands at this second, whoever it is. people.js counts on it */
export const LANDS = 1.3;
const plus = (p, words, k = 1) => {
    const o = Float64Array.from(p);
    for (const [g, w] of Object.entries(words)) for (const [n, v] of Object.entries(w)) o[C[g][n]] += v * k;
    return o;
  },
  /** it breathes, and goes from one side to the other a little: nobody who is happy is a statue */
  LIVE = { hips: { left: 5, up: -3, lean: -4 }, chest: { bend: 5, lean: 9, turn: 7 }, head: { tilt: 10, down: -4 }, L: { shrug: 6, fwd: 5, out: 8, elbow: 14 }, R: { shrug: 6, fwd: -5, out: 8, elbow: -14 } },
  /** between the two sides the knees give and the shoulders drop: they bounce on the beat. Not on one knee, nothing is left to give there */
  BEAT = { hips: { up: -5, tilt: 3 }, chest: { bend: 5 }, head: { down: 5 }, L: { shrug: -8, fwd: -7, elbow: 15 }, R: { shrug: -8, fwd: -7, elbow: 15 }, footL: { knee: 5 }, footR: { knee: 5 } },
  /** down before it, and now and then once more in the middle of it */
  DIP = { hips: { up: -11, tilt: 9 }, chest: { bend: 11 }, L: { shrug: -9, fwd: -14, elbow: 26 }, R: { shrug: -9, fwd: -14, elbow: 26 }, footL: { knee: 9 }, footR: { knee: 9 } };
/**
 * gag: [second, pose] their own way there, it has until 0.95.  icon: the picture that stays.  echo: what they do now and then in the middle of it,
 * and then the picture is there again. Without one they dip.  hop: how high they jump into it
 */
const win = (gag, icon, { hop = 8, echo = [plus(icon, DIP)], hops = [], load, live = LIVE, ...more } = {}) => {
  const a = plus(icon, live, 1),
    b = plus(icon, live, -1),
    m = plus(icon, BEAT, icon[C.hips.up] < -30 ? 0.3 : 1),
    n = echo.length,
    back = LANDS + 2.08 + n * 0.24;
  return {
    icon,
    ...cheer({
      keys: [
        [0, STAND, { ease: 'go' }], ...gag, [LANDS - 0.26, load || crouch()], [LANDS, icon, { ease: 'hit' }], // prettier-ignore
        [LANDS + 0.26, m], [LANDS + 0.5, a], [LANDS + 0.72, m], [LANDS + 0.95, b], [LANDS + 1.17, m], [LANDS + 1.4, a], [LANDS + 1.62, m], [LANDS + 1.85, b], // prettier-ignore
        ...echo.map((p, i) => [LANDS + 2.1 + i * 0.24, p]), [back + 0.22, icon, { ease: 'hit' }], [back + 0.47, m], [back + 0.72, a], // prettier-ignore
      ],
      from: LANDS + 0.5,
      hops: [...hops, ...(hop ? [[LANDS - 0.2, LANDS + 0.04, hop], [back - 0.02, back + 0.2, hop * 0.6]] : [])], // prettier-ignore
      late: {},
      ...more,
    }),
  };
};
// ---- the pictures that nobody else has
const gun = { curl: 1, point: 0, thumb: 0 },
  /** up onto one leg with it, the arms one long line */
  sail = pose({ hips: { left: 7, up: 1, fwd: 5, tilt: 13, lean: -7, turn: -14 }, chest: { bend: -12, lean: 8, turn: -8 }, head: { down: -12, tilt: 8 }, R: { ...high, fwd: 138, out: 44, elbow: 5, ...open }, L: { ...wide, out: 92, fwd: -10, elbow: 6 }, footL: { out: 7, turn: 14, heel: 16 }, footR: { out: 13, up: 26, fwd: -30, turn: 26, heel: 66, knee: 14 } }), // prettier-ignore
  /** that one, up there, is number one */
  first = pose({ hips: { left: 9, down: 1, lean: -9, tilt: -4 }, chest: { bend: -10, lean: 15, turn: 6 }, head: { down: -10, tilt: 8 }, R: { ...high, fwd: 158, out: 20, elbow: 3, ...one }, L: hip, footL: { out: 9, turn: 12 }, footR: { out: 27, fwd: 9, turn: 32, knee: 14, heel: 18 } }), // prettier-ignore
  /** as big as a house */
  giant = pose({ hips: { down: 12, tilt: -4 }, chest: { bend: -9, lean: 5 }, head: { down: -10, tilt: 7 }, L: { shrug: -6, push: -4, fwd: 6, out: 99, twist: -84, elbow: 80, palm: -20, wrist: 34, ...fist }, R: { shrug: -6, push: -4, fwd: 6, out: 92, twist: -84, elbow: 88, palm: -20, wrist: 34, ...fist }, feet: { out: 30, turn: 26, knee: 22 } }), // prettier-ignore
  /** comes in on the heels, arms out: safe! */
  slide = pose({ hips: { down: 23, fwd: -6, tilt: -9, turn: -22, lean: 5 }, chest: { bend: -12, turn: 8, lean: -7 }, head: { down: -14, tilt: -4 }, L: { ...wide, fwd: 30, out: 96, elbow: 4 }, R: { ...wide, fwd: 6, out: 104, elbow: 8 }, footL: { out: 20, fwd: 38, heel: -26, knee: 4 }, footR: { out: 19, fwd: -18, turn: 40, knee: 30, heel: 10 } }), // prettier-ignore
  /** ding, ding: a finger of each hand at whoever is looking */
  guns = pose({ hips: { left: 10, down: 6, lean: -10, turn: -10 }, chest: { bend: -5, lean: 17, turn: 4 }, head: { down: -8, tilt: 13 }, L: { shrug: 6, push: 12, fwd: 62, out: 42, twist: 0, elbow: 40, palm: 0, ...gun }, R: { shrug: 10, push: 12, fwd: 78, out: 26, twist: 0, elbow: 26, palm: 0, ...gun }, footL: { out: 12, turn: 12, knee: 8 }, footR: { out: 26, fwd: 12, turn: 30, knee: 16, heel: 26 } }), // prettier-ignore
  /** every star has five points */
  bang = pose({ hips: { up: 2, tilt: -4 }, chest: { bend: -11 }, head: { down: -13, tilt: 6 }, L: { ...high, ...raised(45, 82, 8), ...flat }, R: { ...high, ...raised(38, 84, 6), ...flat }, feet: { out: 33, turn: 26, knee: 6, heel: 14 } }), // prettier-ignore
  /** down on one knee, a fist to the ceiling */
  knee = pose({ hips: { down: 45, fwd: -2, tilt: 4, turn: 10, lean: -4 }, chest: { bend: -8, turn: -4, lean: 12 }, head: { down: -14, tilt: 8 }, R: { ...high, fwd: 152, out: 26, elbow: 4 }, L: { shrug: 4, push: 4, fwd: 34, out: 24, twist: 16, elbow: 58, palm: 40, ...open }, footL: { out: 16, fwd: 26, turn: 14, knee: 16 }, footR: { out: 13, fwd: -36, turn: 8, knee: 8, heel: 72 } }), // prettier-ignore
  night = pose({ hips: { left: 11, down: 7, lean: -12, turn: -12 }, chest: { bend: -10, turn: -12, lean: 9 }, head: { down: -13, turn: -20, tilt: -7 }, R: { ...high, ...raised(48, 72, 4), ...one }, L: hip, footL: { out: 14, knee: 8 }, footR: { out: 32, turn: 36, heel: 24, knee: 20 } }), // prettier-ignore
  /** BOO: on the toes, ten claws, and a big smile */
  spook = pose({ hips: { up: 1, fwd: 5, tilt: 7 }, chest: { bend: 6, lean: 7 }, head: { down: -14, tilt: 12 }, L: { shrug: 16, push: 8, ...raised(38, 58, 58), palm: 0, wrist: 40, curl: 0.42, point: 0.34, thumb: 0.1 }, R: { shrug: 16, push: 8, ...raised(28, 64, 66), palm: 0, wrist: 40, curl: 0.42, point: 0.34, thumb: 0.1 }, footL: { out: 17, knee: 14, heel: 34 }, footR: { out: 17, fwd: 8, knee: 14, heel: 34 } }), // prettier-ignore
  /** the wall. Nothing goes through here */
  wall = pose({ hips: { down: 3, tilt: -8, fwd: 3 }, chest: { bend: -8, lean: 4 }, head: { down: -12, tilt: 6 }, feet: { out: 24, turn: 22, knee: 6 } }, folded), // prettier-ignore
  /** thank you, dear people. The face stays up */
  grace = pose({ hips: { down: 18, fwd: -5, tilt: 16, turn: -6 }, chest: { bend: 7, turn: -8, lean: 5 }, head: { down: -12, tilt: 10 }, L: { ...wide, out: 92, fwd: 16, elbow: 14, wrist: 16 }, R: { ...wide, out: 98, fwd: 6, elbow: 14, wrist: 16 }, footL: { out: 9, fwd: 15, knee: 14 }, footR: { out: -3, fwd: -22, heel: 46, turn: 24, knee: 20 } }), // prettier-ignore
  /** the arms are a bolt that goes up into the sky, all of the body leans away from it */
  bolt = pose({ hips: { left: -8, down: 7, lean: 12, turn: -16 }, chest: { bend: -8, lean: -18, turn: -10 }, head: { down: -10, tilt: -9, turn: 18 }, L: { ...high, ...raised(46, 88, 4), palm: 0, ...one }, R: { shrug: 10, push: 12, fwd: 78, out: 26, twist: 30, elbow: 112, palm: 0, ...one }, footL: { out: 32, turn: 34, knee: 6, heel: 12 }, footR: { out: 14, turn: 22, knee: 24 } }), // prettier-ignore
  /** the last chord: one arm still up from it */
  chord = pose({ hips: { left: 5, down: 15, fwd: 13, tilt: -20, lean: -5, turn: -12 }, chest: { bend: -15, lean: 11, turn: -8 }, head: { down: -20, tilt: 10 }, L: { shrug: 5, push: 8, fwd: 36, out: 54, twist: -14, elbow: 58, palm: -40, curl: 0.7, point: 0.6, thumb: 0.4 }, R: { ...high, ...raised(42, 72, 18), ...open }, footL: { out: 25, turn: 24, knee: 20 }, footR: { out: 24, fwd: -8, turn: 26, knee: 26, heel: 20 } }), // prettier-ignore
  /** and stands it: feet together, back like a bow */
  landed = pose({ hips: { up: 1, fwd: 7, tilt: -9 }, chest: { bend: -20 }, head: { down: -18 }, arms: { ...high, fwd: 150, out: 38, elbow: 2, wrist: -20, ...flat }, feet: { out: 6, turn: 8, heel: 10 } }), // prettier-ignore
  /** the biggest loop is the one over your own head */
  ring = pose({ hips: { left: 6, up: 1, lean: -7, tilt: -4 }, chest: { bend: -7, lean: 13 }, head: { down: -8, tilt: 12 }, arms: { shrug: 10, push: 4, ...raised(42, 76, 92), palm: 30, wrist: 12, ...flat }, footL: { out: 6, heel: 20 }, footR: { out: -3, fwd: 14, turn: 24, knee: 18, heel: 46 } }), // prettier-ignore
  /** in it goes, and the wrist stays there for everybody to see */
  swish = pose({ hips: { left: 5, up: 1, fwd: 3, lean: -5, tilt: -3 }, chest: { bend: -8, lean: 7 }, head: { down: -15, tilt: 8 }, R: { shrug: 21, push: 6, fwd: 150, out: 14, elbow: 4, wrist: 66, ...open }, L: { ...wide, out: 66, elbow: 40 }, footL: { out: 8, heel: 22 }, footR: { out: 12, up: 20, fwd: -24, heel: 64, knee: 16 } }), // prettier-ignore
  /** too much joy for such a small person */
  squee = pose({ hips: { left: 6, down: 2, lean: -7 }, chest: { bend: 3, lean: 12 }, head: { down: -10, tilt: 14 }, arms: { shrug: 21, push: 10, fwd: 52, out: 20, twist: 26, elbow: 136, palm: -10, ...fist }, footL: { out: 6, heel: 14, knee: -4 }, footR: { out: 7, up: 20, fwd: -18, turn: -8, heel: 60, knee: -8 } }), // prettier-ignore
  /** look at that apple */
  prize = pose({ hips: { left: 7, down: 3, lean: -7, turn: 14 }, chest: { bend: -9, lean: 9, turn: 10 }, head: { down: -9, tilt: 10 }, R: { shrug: 10, push: 14, fwd: 116, out: 34, elbow: 18, palm: -80, wrist: -26, ...open, curl: 0.5 }, L: { ...hip, fwd: -34, elbow: 104 }, footL: { out: 13, turn: 12 }, footR: { out: 21, fwd: 14, turn: 18, knee: 14, heel: 16 } }), // prettier-ignore
  hat = pose({ hips: { left: 9, down: 2, fwd: 3, lean: -9, tilt: -5, turn: 10 }, chest: { bend: 2, lean: 14 }, head: { down: 1, tilt: 13 }, R: { shrug: 8, push: 8, fwd: 104, out: 48, twist: 18, elbow: 118, wrist: 6, ...open }, L: hip, footL: { out: 8, turn: 14 }, footR: { out: -4, fwd: 15, turn: 6, knee: 16, heel: 44 } }), // prettier-ignore
  hello = pose({ hips: { down: 7, fwd: 5, tilt: 7, left: 5, lean: -5 }, chest: { bend: -9, lean: 9 }, head: { down: -9, tilt: 12 }, arms: { shrug: 9, push: 12, fwd: 52, out: 84, elbow: 20, palm: -50, wrist: -10, ...flat }, footL: { out: 19, turn: 16, knee: 12 }, footR: { out: 20, fwd: 6, turn: 24, knee: 14, heel: 22 } }), // prettier-ignore
  wings = pose({ hips: { up: 2, fwd: 3, tilt: -5 }, chest: { bend: -12, lean: 6 }, head: { down: -14, tilt: 7 }, L: { shrug: 10, ...raised(40, 86, 18), palm: -50, wrist: -20, ...open }, R: { shrug: 10, ...raised(32, 88, 14), palm: -50, wrist: -20, ...open }, footL: { out: 8, heel: 36 }, footR: { out: 9, up: 10, fwd: -14, heel: 58, knee: 14 } }), // prettier-ignore
  board = pose({ hips: { down: 22, lean: 6, turn: 46, left: 5 }, chest: { bend: 7, turn: 10, lean: -10 }, head: { down: -10, turn: -42, tilt: -6 }, L: { shrug: 7, fwd: 30, out: 104, elbow: 16, palm: -40, wrist: 14, ...open }, R: { shrug: 5, fwd: 6, out: 76, elbow: 24, palm: -40, wrist: -20, ...open }, footL: { out: 26, fwd: 8, turn: 34, knee: 24 }, footR: { out: 26, fwd: -8, turn: 34, knee: 28 } }), // prettier-ignore
  /** what do I hear? */
  hush = pose({ hips: { left: 9, down: 5, lean: 4, tilt: 4 }, chest: { bend: 4, turn: 12, lean: 19 }, head: { down: -8, turn: 22, tilt: 16 }, footL: { out: 15, knee: 12 }, footR: { out: 27, turn: 30, knee: 10, heel: 26 } }, listen), // prettier-ignore
  me = pose({ hips: { left: 7, down: 6, tilt: -5, lean: -6 }, chest: { bend: -9, lean: 9 }, head: { down: -10, tilt: 9 }, L: { shrug: 5, push: 4, fwd: 26, out: 60, twist: 34, elbow: 126, palm: 20, curl: 1, point: 1, thumb: 0 }, R: { shrug: 7, push: 4, fwd: 30, out: 52, twist: 34, elbow: 129, palm: 20, curl: 1, point: 1, thumb: 0 }, footL: { out: 17, turn: 20, knee: 8 }, footR: { out: 27, turn: 30, knee: 14, heel: 14 } }), // prettier-ignore
  drop = pose({ hips: { left: 8, down: 5, lean: -8, tilt: -2 }, chest: { bend: -6, lean: 14 }, head: { down: -11, tilt: 12, turn: 8 }, R: { ...high, fwd: 140, out: 42, elbow: 8, ...open }, footL: { out: 12, knee: 8 }, footR: { out: 26, turn: 28, knee: 16, heel: 24 } }, deck(0)), // prettier-ignore
  thanks = pose({ hips: { down: 9, fwd: -8, tilt: 25 }, chest: { bend: 14, turn: 8 }, head: { down: -18, tilt: 9 }, R: { shrug: 0, push: 6, fwd: 14, out: 16, twist: 62, elbow: 92, ...flat }, L: { ...wide, out: 88, fwd: -6 }, footL: { out: 13, fwd: 16, knee: 4, heel: -14 }, footR: { out: 14, fwd: -10, turn: 28, knee: 18 } }), // prettier-ignore
  smack = pose({ hips: { left: 7, down: 2, lean: -9, turn: 8 }, chest: { bend: -8, turn: 10, lean: 10 }, head: { down: -11, tilt: 11 }, footL: { out: 8, knee: 4 }, footR: { out: 11, up: 16, fwd: -20, heel: 62, turn: 18, knee: 10 } }, kiss(1, 1)), // prettier-ignore
  hooray = pose({ hips: { left: 5, lean: -8, down: 3 }, chest: { bend: -12, lean: 8 }, head: { down: -12, tilt: 10 }, arms: { ...high, fwd: 138, out: 46, elbow: 14, ...open }, feet: { out: 17, knee: 12 } }); // prettier-ignore
export const CHEERS = {
  // whose Lil Ripper goes where he looks: a lap of honour, both hands at the wheel, and there is only one place to park it
  p01: win([[0.16, drive(0, 6)], [0.4, drive(-1)], [0.66, drive(1)], [0.88, drive(-0.4, 6)]], first), // prettier-ignore
  // who swaps places: this side, that side, round, and up on one leg
  p02: win([[0.2, swim(1)], [0.42, swim(-1)], [0.64, swim(1)], [0.84, crouch({ chest: { bend: 14, turn: -34 } })]], sail, { hop: 12, spins: [[0.88, 1.28, 1]], load: twirl(0), echo: [swim(-1), swim(1)] }), // prettier-ignore
  // who freezes: two hard poses, dead still between them, and the third stays
  p03: win([[0.12, robot(1), { ease: 'stop' }], [0.42, robot(1), { ease: 'go' }], [0.52, robot(2), { ease: 'stop' }], [0.84, robot(2), { ease: 'go' }]], robot(0), { hop: 0, hz: 10, load: robot(1), live: { chest: { bend: 1.5 }, head: { tilt: 5 } }, echo: [robot(1), robot(1), robot(2), robot(2)], face: [[0, 'glad'], [1.2, 'joy']] }), // prettier-ignore
  // the giant: beats the chest, and shows both arms
  p04: win([[0.14, beat(1)], [0.27, beat(-1)], [0.4, beat(1)], [0.53, beat(-1)], [0.66, beat(1)], [0.79, beat(-1)]], giant, { hop: 12, echo: [flex(-1, 6), flex(1, 6)], face: [[0, 'eager'], [0.9, 'joy']] }), // prettier-ignore
  // zip: runs without getting anywhere, and slides in
  p05: win([[0.13, sprint(1)], [0.26, sprint(-1)], [0.39, sprint(1)], [0.52, sprint(-1)], [0.65, sprint(1)], [0.78, sprint(-1)], [0.91, sprint(1)]], slide, { load: sprint(-1), hop: 6, echo: [sprint(1), sprint(-1), sprint(1)] }), // prettier-ignore
  // pinball: off one side, off the other
  p06: win([[0.16, bump(-0.6)], [0.38, bump(1), { ease: 'hit' }], [0.62, bump(-1), { ease: 'hit' }], [0.84, bump(1), { ease: 'hit' }]], guns, { hops: [[0.24, 0.38, 5], [0.48, 0.62, 6], [0.7, 0.84, 6]], load: bump(-0.8), echo: [bump(-1), bump(1)], face: [[0, 'glad'], [1, 'joy']] }), // prettier-ignore
  // volley: up and down like a ball, and there is the star
  p07: win([[0.16, ball], [0.38, star], [0.6, ball], [0.82, star]], bang, { hop: 16, load: ball, hops: [[0.2, 0.52, 16], [0.64, 0.96, 18]], echo: [ball], face: [[0, 'wow'], [0.35, 'joy']] }), // prettier-ignore
  // roller: rolls it up, rolls it up, and down on one knee
  p08: win([[0.14, roll(0)], [0.25, roll(0.25)], [0.36, roll(0.5)], [0.47, roll(0.75)], [0.58, roll(1)], [0.69, roll(1.25)], [0.8, roll(1.5)]], knee, { hop: 10, load: crouch({ hips: { down: 14, tilt: 12 } }), echo: [plus(knee, { chest: { bend: 12 }, R: { fwd: -26, elbow: 72 } })], live: { chest: LIVE.chest, head: LIVE.head } }), // prettier-ignore
  // rewind: this is how it was done in seventy-seven
  p09: win([[0.24, disco(0)], [0.5, disco(1)], [0.8, disco(0)]], night, { hop: 0, load: disco(0), echo: [disco(0), disco(0)], face: [[0, 'glad'], [1, 'joy']] }), // prettier-ignore
  // bubbles: one to this side, and one to that side
  p10: win([[0.22, kiss(0, -1)], [0.46, kiss(1, -1), { ease: 'hit' }], [0.7, kiss(1, -1)]], smack, { hop: 0, load: kiss(0, 1), echo: [kiss(0, -1), kiss(1, -1), kiss(1, -1), kiss(0, 1)], face: [[0, 'glad'], [1.1, 'joy']] }), // prettier-ignore
  // the ghost: creeps, creeps, BOO
  p11: win([[0.22, boo(-1)], [0.46, boo(1)], [0.7, boo(-1)]], spook, { hop: 16, load: crouch({ hips: { down: 32, tilt: 24 } }), echo: [boo(-1), boo(1)], face: [[0, 'glad'], [1.05, 'joy']] }), // prettier-ignore
  // the wall: both fists through the roof, and then as if nothing had happened
  p12: win([[0.2, crouch({ hips: { down: 28, tilt: 22 } })], [0.42, jumpUp()], [0.72, land()]], wall, { hop: 0, load: plus(wall, { hips: { up: -5 }, head: { down: 14 } }), hops: [[0.26, 0.66, 30]], echo: [plus(wall, { head: { down: 22 }, chest: { bend: 6 } })], face: [[0, 'joy'], [1, 'glad'], [1.5, 'joy']] }), // prettier-ignore
  // the portal: round and round, and out of it like somebody from the theatre
  p13: win([[0.2, crouch({ chest: { bend: 12, turn: -30 }, arms: { ...wide, out: 60 } })], [0.42, twirl(0)], [0.7, twirl(1)], [0.9, twirl(0)]], grace, { hop: 0, load: peak(-1), spins: [[0.2, 1.1, 2]], echo: [peak(1), curtsy, curtsy], face: [[0, 'glad'], [0.9, 'joy']] }), // prettier-ignore
  // not yet two: from one foot to the other, and both arms up
  p14: win([[0.16, ball], [0.36, waddle(1)], [0.6, waddle(-1)], [0.84, waddle(1)]], hooray, { hop: 7, load: ball, hops: [[0.46, 0.6, 4], [0.7, 0.84, 4]], echo: [clapUp(0), clapUp(1), clapUp(0), clapUp(1)], face: [[0, 'wow'], [0.4, 'joy']] }), // prettier-ignore
  // corner: off to the side, turns on the spot, and there is a signpost
  p15: win([[0.14, sprint(1)], [0.27, sprint(-1)], [0.4, sprint(1)], [0.53, sprint(-1)], [0.66, sprint(1)], [0.79, sprint(-1)], [0.92, sprint(1)]], sign(1), { load: sprint(-1), hop: 6, spins: [[0, 0.16, 0.25], [1.1, 1.26, -0.25]], echo: [crouch(), sign(-1), sign(-1), sign(-1), crouch()], face: [[0, 'eager'], [0.9, 'joy']] }), // prettier-ignore
  // echo: calls it out, and it does come back
  p16: win([[0.18, crouch()], [0.42, call, { ease: 'hit' }], [0.86, call]], hush, { hop: 0, load: plus(call, { hips: { up: -5 } }), echo: [call, call], face: [[0, 'glad'], [0.3, 'laugh'], [1.05, 'glad'], [1.8, 'joy']] }), // prettier-ignore
  // left, right, left, sharp as lightning, and there it strikes
  p17: win([[0.2, jag(1), { ease: 'hit' }], [0.44, jag(-1), { ease: 'hit' }], [0.68, jag(1), { ease: 'hit' }]], bolt, { hop: 10, hops: [[0.28, 0.44, 6], [0.52, 0.68, 6]], echo: [jag(1), jag(-1)], face: [[0, 'eager'], [0.7, 'joy']] }), // prettier-ignore
  // one arm, the other arm, and who did it? This one here
  p18: win([[0.26, flex(1, 5), { ease: 'hit' }], [0.46, flex(1, 0)], [0.7, flex(-1, 5), { ease: 'hit' }], [0.88, flex(-1, 0)]], me, { load: crouch(), hop: 7, face: [[0, 'glad'], [0.9, 'joy']] }), // prettier-ignore
  // a hand on the headphones, one on the beat, and then it drops
  luke: win([[0.2, deck(0)], [0.38, deck(1), { ease: 'hit' }], [0.58, deck(0)], [0.76, deck(1), { ease: 'hit' }]], drop, { hop: 14, load: crouch({ hips: { down: 28, tilt: 22 } }), echo: [deck(1), deck(0), deck(1)], face: [[0, 'glad'], [1, 'joy']] }), // prettier-ignore
  // thank you, thank you
  p19: win([[0.18, crouch()], [0.4, jumpUp({ ...high, ...flat })], [0.7, land()], [0.9, bow(0)]], thanks, { hop: 0, load: plus(bow(0), { chest: { bend: -8 } }), hops: [[0.24, 0.62, 22]], echo: [more(1), more(-1), more(1), bow(0)], face: [[0, 'wow'], [0.4, 'joy']] }), // prettier-ignore
  // a solo on a guitar that is not there, and the last chord
  p20: win([[0.2, strum(0), { ease: 'hit' }], [0.34, strum(1)], [0.48, strum(0)], [0.62, strum(1)], [0.76, strum(0)], [0.9, strum(1, 1)]], chord, { load: strum(1, 0), hop: 8, echo: [strum(1, 0), strum(0, 1), strum(1, 1)], face: [[0, 'eager'], [0.6, 'joy']] }), // prettier-ignore
  // once round in the air, all tucked up, and it stands
  p21: win([[0.2, sprint(1)], [0.32, sprint(-1)], [0.52, crouch({ chest: { bend: 14, turn: -30 } })], [0.7, ball], [0.92, ball]], landed, { hop: 0, load: land(wide), hops: [[0.56, 1.08, 34]], spins: [[0.54, 1.08, 1]], face: [[0, 'wow'], [1, 'joy']] }), // prettier-ignore
  // up like a warm wind, and there she stays
  p22: win([[0.24, float(0)], [0.62, float(1)], [0.92, float(0.4)]], wings, { load: float(0), hop: 10, hops: [[0.34, 0.92, 14]], echo: [float(0), float(0)], face: [[0, 'glad'], [0.5, 'joy']] }), // prettier-ignore
  // rides it all the way in to the beach
  p23: win([[0.18, crouch()], [0.42, surf(-1), { ease: 'hit' }], [0.76, surf(1)]], board, { load: surf(-1), hop: 0, hops: [[0.24, 0.42, 7]], echo: [surf(1), surf(1), surf(-1), surf(-1)], face: [[0, 'glad'], [0.8, 'joy']] }), // prettier-ignore
  // draws a loop as big as she can, goes round with it, and is one
  p24: win([[0.18, wheel(0)], [0.36, wheel(1)], [0.54, wheel(2)], [0.72, wheel(3)], [0.88, wheel(0)]], ring, { hop: 12, load: twirl(0), spins: [[0.84, 1.26, 1]], echo: [wheel(0), wheel(1)], face: [[0, 'glad'], [0.9, 'joy']] }), // prettier-ignore
  // pat, pat, pat, and in it goes
  p25: win([[0.16, pat(1)], [0.3, pat(0)], [0.44, pat(1)], [0.58, pat(0)], [0.72, pat(1)], [0.86, pat(0)]], swish, { hop: 18, echo: [pat(1), pat(0), pat(1)], face: [[0, 'eager'], [1.1, 'joy']] }), // prettier-ignore
  // as small as she can, all of her at once, and nowhere to put the rest of it
  p26: win([[0.28, wee], [0.5, wee], [0.7, star]], squee, { hop: 6, load: land(), hops: [[0.54, 0.92, 26]], echo: [crouch(), star], face: [[0, 'glad'], [0.6, 'joy']] }), // prettier-ignore
  // two big bites, and up with what is left of it
  lucien: win([[0.18, bite(0)], [0.36, bite(1), { ease: 'hit' }], [0.56, bite(0)], [0.76, bite(1), { ease: 'hit' }]], prize, { hop: 9, echo: [bite(0), bite(1)], face: [[0, 'glad'], [0.9, 'joy']] }), // prettier-ignore
  // folds the arms, thinks about it, and then: a hand to the cap
  shen: win([[0.26, folded], [0.6, folded], [0.78, plus(folded, { head: { down: 15 } })]], hat, { hop: 0, load: brim(0), echo: [brim(1), brim(1)], face: [[0, 'glad'], [1.4, 'joy']] }), // prettier-ignore
  // all of you, come here
  yiming: win([[0.26, gather(0)], [0.56, gather(1, -1)], [0.82, gather(1, 1)]], hello, { load: gather(1, 0), hop: 8, echo: [gather(1, -1), gather(1, 1)], face: [[0, 'glad'], [0.9, 'joy']] }), // prettier-ignore
  // a picture from the left, and one from the right, that is the good one
  alex: win([[0.24, selfie(-1), { ease: 'hit' }], [0.46, selfie(-1, 4)], [0.7, selfie(-1)]], selfie(1), { hop: 9, load: land(wide), echo: [selfie(1, 6), selfie(1), selfie(1, 6)], face: [[0, 'glad'], [1, 'joy']] }), // prettier-ignore
  // two bounces on the right, two on the left, up for the jump shot. The hand stays up until it is in, and long after
  jason: win([[0.13, dribble(0)], [0.27, dribble(1), { ease: 'hit' }], [0.41, dribble(0)], [0.55, dribble(1), { ease: 'hit' }], [0.7, dribble(0, -1)], [0.84, dribble(1, -1), { ease: 'hit' }]], shot(1), { load: shot(0), hop: 22, echo: [dribble(0), dribble(1), dribble(0), shot(0)], face: [[0, 'glad'], [1.2, 'joy']] }), // prettier-ignore
};
// ---- and those who lost
const oh = (k, sag = 0) =>
    // the hands stay where they are, under them everything gives way, slowly
    pose({ hips: { left: 6 * k, down: 1 + 11 * sag, tilt: -4 + 13 * sag, fwd: -4, turn: 8 * k, lean: -5 * k }, chest: { bend: -8 + 24 * sag, turn: 10 * k, lean: 9 * k }, head: { down: -10 + 14 * sag, turn: 18 * k, tilt: 10 * k }, arms: { ...ears, shrug: 16 - 10 * sag, push: 2, fwd: 98 + 31 * sag, out: 62 - 26 * sag, elbow: 122 - 6 * sag }, feet: { out: 13, turn: 12, knee: 4 + 8 * sag } }), // prettier-ignore
  jelly = (k) =>
    // hanging: straight down from the shoulders, in front of the thighs and beside them, not between
    pose({ hips: { left: 5 * k, down: 9, tilt: 20, fwd: -7, lean: -5 * k }, chest: { bend: 26, lean: 7 * k }, head: { down: 16, tilt: 9 * k }, L: { shrug: -4, push: 6, fwd: 46 - 9 * k, out: 13, twist: -20, elbow: 20, ...open }, R: { shrug: -4, push: 6, fwd: 46 + 9 * k, out: 13, twist: -20, elbow: 20, ...open }, feet: { out: 13, turn: 8, knee: 8 } }), // prettier-ignore
  /** all the air out: hands on the knees. k 1: and the face comes up again */
  spent = (k) =>
    pose({ hips: { down: 20 - 3 * k, fwd: -13, tilt: 38 - 6 * k }, chest: { bend: 20 - 12 * k, lean: 5 * k }, head: { down: 6 - 34 * k, tilt: 9 * k }, arms: { shrug: 9 - 6 * k, push: 8, fwd: 62, out: 20, twist: -10, elbow: 24, palm: -30, ...open }, feet: { out: 19, turn: 16, knee: 16 } }), // prettier-ignore
  stamp = (k) =>
    pose({ hips: { down: 8, tilt: 10, lean: 6 * k }, chest: { bend: 12, turn: 8 * k }, head: { down: 12, turn: -10 * k }, arms: { shrug: 13, push: 2, fwd: -6, out: 19, elbow: 14, ...fist }, footL: { out: 13, up: k < 0 ? 20 : 0, fwd: k < 0 ? 9 : 0, knee: 10 }, footR: { out: 13, up: k > 0 ? 20 : 0, fwd: k > 0 ? 9 : 0, knee: 10 } }), // prettier-ignore
  plank = (k) =>
    pose({ hips: { tilt: -7 * k, fwd: 3 * k }, chest: { bend: -5 * k }, head: { down: -10 * k }, arms: { shrug: 2, fwd: 0, out: 8, elbow: 3, ...flat }, feet: { out: 8, heel: -9 * k } }), // prettier-ignore
  shrugs = pose({ hips: { down: 3 }, chest: { bend: 2 }, head: { tilt: 13, down: 2 }, arms: { shrug: 21, push: 2, fwd: 16, out: 28, twist: -40, elbow: 82, palm: -78, wrist: -28, ...flat }, feet: { out: 14 } }), // prettier-ignore
  /** a breath, in and all the way out */
  breath = (k) =>
    pose({ hips: { left: 3, down: k ? 0 : 3, lean: -3, tilt: k ? -2 : 3 }, chest: { bend: k ? -8 : 13, lean: 4 }, head: { down: k ? -7 : 6, tilt: 3 }, arms: { shrug: k ? 15 : -5, push: k ? -3 : 4, fwd: k ? -4 : 10, out: k ? 14 : 9, elbow: k ? 20 : 12, twist: 8, ...open }, footL: { out: 9, turn: 8 }, footR: { out: 15, fwd: 5, turn: 26, knee: 8 } }), // prettier-ignore
  /** and then they just stand there, a hand on the hip, and are fine with it */
  easy = pose({ hips: { left: 6, down: 1, lean: -5, tilt: -2 }, chest: { bend: 3, lean: 8, turn: -4 }, head: { tilt: 8, down: -2 }, L: { ...hip, fwd: -13, elbow: 89, twist: 57 }, R: { shrug: -1, fwd: 7, out: 9, elbow: 16, twist: 8, ...open }, footL: { out: 8, turn: 8 }, footR: { out: 18, fwd: 7, turn: 28, knee: 10, heel: 6 } }), // prettier-ignore
  thumb = pose({ chest: { bend: 1, lean: 8, turn: 6 }, head: { tilt: 10, down: -5 }, R: { shrug: 4, push: 8, fwd: 46, out: 20, twist: -14, elbow: 68, palm: 0, wrist: 0, ...fist, thumb: 0 } }, easy), // prettier-ignore
  /** on the way to the back of the head: past the ear, not over the hair */
  ear = pose({ chest: { bend: 2, lean: 9, turn: 4 }, head: { tilt: 11, down: 2, turn: 4 }, R: { shrug: 8, push: -2, fwd: 125, out: 36, twist: 16, elbow: 128, palm: 10, wrist: 0, ...open, curl: 0.3 } }, easy), // prettier-ignore
  scratch = (k) =>
    pose({ chest: { bend: 5, lean: 9, turn: 4 }, head: { tilt: 13, down: 5, turn: 6 }, R: { shrug: 13, push: -4, fwd: 157, out: 33, twist: 20, elbow: 131 - 7 * k, palm: 10, wrist: 10 + 14 * k, ...open, curl: 0.3 + 0.2 * k } }, easy); // prettier-ignore
/** what they have to say about it, once, and then they are still */
const GOOD = {
  thumb: [[0.26, thumb, hit], [1.0, thumb], [1.42, easy]],
  scratch: [[0.3, ear], [0.52, scratch(0)], [0.64, scratch(1)], [0.76, scratch(0)], [0.88, scratch(1)], [1.0, scratch(0)], [1.18, scratch(0)], [1.42, ear], [1.8, easy]],
  shrug: [[0.24, shrugs, hit], [0.72, shrugs], [1.16, easy]],
}; // prettier-ignore
const CARD = 4.5; // seconds after it is lost the camera is close to them, beside the paper: that is when they say it
/** at first it hurts (keys), from `sorry` on they let it go: a breath, a crooked smile, and one gesture for whoever won */
const loss = (keys, sorry, faces, how, more = {}) =>
  Object.assign(
    cheer({
      keys: [...keys, [sorry + 0.3, breath(1)], [sorry + 0.85, breath(0)], [sorry + 1.35, easy], [CARD, easy, go], ...GOOD[how].map(([t, ...a]) => [CARD + t, ...a])],
      face: [...faces, [sorry + 0.6, 'glad']],
      ...more,
    }),
    { sorry },
  ); // prettier-ignore
/** a top that runs down: round and round on the spot, further out each time. a: where in the circle, k: how far out */
const wobble = (a, k) =>
    pose({ hips: { left: 9 * k * sin(a), fwd: 7 * k * cos(a), down: 3 + 5 * k, tilt: 6 * k * cos(a), lean: 7 * k * sin(a) }, chest: { bend: 4 - 14 * k * cos(a), lean: 20 * k * sin(a) }, head: { down: -5, tilt: 15 * k * sin(a + 0.8) }, L: { ...wide, out: 70 + 26 * k * sin(a), elbow: 22 }, R: { ...wide, out: 70 - 26 * k * sin(a), elbow: 22 }, footL: { out: 14, knee: 9, up: max(0, -sin(a)) * 11 * k }, footR: { out: 14, knee: 9, up: max(0, sin(a)) * 11 * k } }), // prettier-ignore
  /** gone behind the hands. k 1: and there is somebody again */
  hide = (k) =>
    pose({ hips: { down: 13 - 8 * k, tilt: 15 - 10 * k, left: 4 * k, lean: -4 * k }, chest: { bend: 20 - 16 * k, lean: 8 * k }, head: { down: 9 - 19 * k, tilt: 11 * k }, arms: { shrug: 21 - 6 * k, push: 14, fwd: 74 - 14 * k, out: 14 + 14 * k, twist: 22, elbow: 134, palm: 24, wrist: -6, ...flat }, feet: { out: 10, turn: 0, knee: -2, heel: 8 * (1 - k) } }), // prettier-ignore
  /** all the way down, chin in both hands */
  heap = (k) =>
    pose({ hips: { down: 39, fwd: -8, tilt: 20 }, chest: { bend: 20, lean: 5 * k }, head: { down: -6, tilt: 10 * k }, arms: { shrug: 13, push: 10, fwd: 62, out: 15, twist: 28, elbow: 134, palm: -10, wrist: 6, ...open }, feet: { out: 14, turn: 14, knee: 22, heel: 20 } }); // prettier-ignore
const LOSSES = [
  // hands to the head, no, no, no, and it goes out of them like air
  loss([[0, STAND, go], [0.18, oh(0), hit], [0.44, oh(-0.7, 0.15)], [0.78, oh(0.8, 0.5)], [1.14, oh(-0.6, 0.9)], [1.5, oh(0.2, 1.15)]], 1.6, [[0, 'wow'], [0.4, 'aw']], 'scratch'), // prettier-ignore
  // everything goes soft, arms and all, and swings
  loss([[0, STAND, go], [0.16, plank(0.7)], [0.42, jelly(-1.2), hit], [0.78, jelly(1.2)], [1.14, jelly(-0.8)], [1.5, jelly(0.5)]], 1.6, [[0, 'wow'], [0.35, 'aw']], 'thumb'), // prettier-ignore
  // one big breath in, and all of it out again: hands on the knees, and after a while they look up from there
  loss([[0, STAND, go], [0.18, breath(1), hit], [0.42, spent(0), hit], [0.7, spent(0.15)], [0.98, spent(0)], [1.3, spent(1)], [1.7, spent(0.85)]], 1.75, [[0, 'wow'], [0.36, 'aw'], [1.25, 'glad']], 'shrug'), // prettier-ignore
  // a proper tantrum, six stamps long
  loss([[0, STAND, go], [0.15, stamp(1)], [0.29, stamp(-1)], [0.43, stamp(1)], [0.57, stamp(-1)], [0.71, stamp(1)], [0.85, stamp(-1)], [1.1, jelly(0)], [1.45, jelly(0.3)]], 1.5, [[0, 'aw']], 'scratch', { late: {} }), // prettier-ignore
  // stiff as a board, tips back, and just catches it
  loss([[0, STAND, go], [0.12, plank(0), rest], [0.4, plank(0.3)], [0.86, plank(2.3)], [1.06, land(wide, { chest: { bend: 3, lean: -8 }, L: { ...wide, fwd: 50, out: 84, elbow: 26 }, R: { ...wide, ...raised(20, 74, 22) } }), hit]], 1.3, [[0, 'wow']], 'thumb'), // prettier-ignore
  // like their own Lil Ripper: one more round, and one more, and down in a heap
  loss([[0, STAND, go], ...[0, 1, 2, 3, 4, 5, 6].map((i) => [0.16 + i * 0.155, wobble(1.57 + i * 1.35, 0.55 + i * 0.09)]), [1.36, heap(-1)], [1.7, heap(1)], [2.1, heap(-0.6)]], 2.2, [[0, 'wow'], [1.25, 'aw']], 'scratch', { late: {} }), // prettier-ignore
  // nobody here. Or is there?
  loss([[0, STAND, go], [0.2, hide(0), hit], [0.72, hide(0)], [0.98, hide(0.85)], [1.4, hide(1)]], 1.45, [[0, 'wow'], [0.15, 'aw'], [0.9, 'glad']], 'shrug'), // prettier-ignore
];
/** nobody stamps who is not up to it. The children hide and laugh again. The baby sits down: people.js */
const TAKES = { p02: 2, p03: 1, p04: 4, p05: 3, p06: 5, p07: 6, p08: 5, p09: 2, p10: 6, p11: 1, p12: 4, p13: 2, p15: 5, p16: 1, p17: 3, p18: 4, luke: 1, p19: 2, p20: 1, p21: 5, p22: 1, p23: 4, p24: 2, p25: 1, p26: 6, lucien: 6, shen: 1, alex: 2, jason: 4 }; // prettier-ignore
export const lossOf = (id) => LOSSES[TAKES[id] ?? 0];
/** round the bowl: up they go. Each in their own way, and never two of the same beside the winner */
const rises = [0, crouch({ hips: { down: 50, tilt: 24 } }), { ease: 'go' }],
  pump = (k) => pose({ hips: { left: 5 * k, down: k > 0 ? 2 : 8, lean: -5 * k }, chest: { bend: k > 0 ? -8 : 6, lean: 9 * k }, head: { down: -10, tilt: 6 * k }, R: k > 0 ? high : { ...high, fwd: 96, elbow: 92 }, L: { ...chest, twist: 20 }, footL: { out: 14, knee: 8 }, footR: { out: 19, turn: 22, knee: 14, heel: k > 0 ? 24 : 4 } }), // prettier-ignore
  shout = (k) => pose({ hips: { left: 4 * k, down: 5 + 2 * k, fwd: 4, lean: -4 * k }, chest: { bend: 4 + 7 * k, lean: 6 * k }, head: { tilt: 5 * k } }, call); // prettier-ignore
export const FRIENDS = [
  // jumps, and cannot stop the arms
  cheer({ keys: [rises, [0.22, crouch()], [0.42, jumpUp({ ...high, out: 40, ...open }), { ease: 'hit' }], [0.7, land({ ...high, out: 44, ...open })], [0.94, swim(1)], [1.2, swim(-1)], [1.46, swim(1)], [1.72, swim(-1)], [1.94, crouch()], [2.12, jumpUp({ ...high, out: 40, ...open })], [2.4, land({ ...high, out: 44, ...open })]], from: 0.7, hops: [[0.26, 0.64, 20], [1.98, 2.34, 17]] }), // prettier-ignore
  // claps, high, low, high
  cheer({ keys: [rises, [0.3, clapUp(0)], [0.62, clapUp(1)], [0.94, clapUp(0)], [1.26, clapUp(1)], [1.58, clapUp(0)], [1.86, bump(-0.7)], [2.14, bump(0.7)], [2.42, bump(-0.7)], [2.7, clapUp(0)]], from: 0.3, claps: [[0.22, 1.7, 0.46]], face: [[0, 'joy'], [1.8, 'laugh'], [2.6, 'joy']] }), // prettier-ignore
  // one fist, over and over
  cheer({ keys: [rises, [0.26, pump(-1)], [0.44, pump(1), { ease: 'hit' }], [0.74, pump(-1)], [0.92, pump(1), { ease: 'hit' }], [1.22, pump(-1)], [1.4, pump(1), { ease: 'hit' }], [2.0, pump(0.6)], [2.24, pump(-1)]], from: 0.26 }), // prettier-ignore
  // shouts it across, and throws the arms open
  cheer({ keys: [rises, [0.3, shout(1), { ease: 'hit' }], [0.62, shout(0)], [0.9, shout(1)], [1.16, peak(-1), { ease: 'hit' }], [1.6, peak(-1, 1)], [1.9, peak(-1)], [2.2, shout(1)]], from: 0.3, face: [[0, 'laugh']] }), // prettier-ignore
];
/** arm in arm with somebody. side 1: they are on the left, -1: on the right. calls: the free hand waves, or else it is a fist, and off the beat */
export const hug = (side, calls) => {
  const near = { shrug: 12, push: 6, fwd: 30, out: 88, twist: 0, elbow: 40, palm: 0, ...open },
    far = (h) => (calls ? { ...high, fwd: h - 24, out: 50 + (160 - h) * 0.7, elbow: 16, ...open } : { ...high, fwd: h, elbow: 12 + (160 - h) * 1.5 }),
    k = (h, d) =>
      pose({ hips: { left: 6 * side, down: d, lean: -6 * side }, chest: { bend: 1 - d * 0.6, lean: 12 * side }, head: { down: -7, tilt: 15 * side }, [side > 0 ? 'L' : 'R']: near, [side > 0 ? 'R' : 'L']: far(h), footL: { out: 14, knee: 14, heel: d > 5 ? 0 : 14 }, footR: { out: 14, knee: 14, heel: d > 5 ? 0 : 14 } }), // prettier-ignore
    T = calls ? 0.27 : 0.2;
  return cheer({ keys: [rises, [0.3, k(150, 2), { ease: 'hit' }], ...[1, 2, 3, 4, 5].map((i) => [0.3 + i * T, i % 2 ? k(124, 9) : k(160, 0)])], from: 0.3 + T, hops: calls ? [] : [[0.56, 0.84, 7], [0.96, 1.24, 7]] }); // prettier-ignore
};
