// How they win, and how they lose. Everybody has their own way: a wind-up, a peak, and an echo that goes round until somebody stops it.
// Written in the words of anim/pose.js. Everybody is drawn for the right hand; the body itself turns it round for left-handers.
//
//   const c = CHEERS.p01;  c.at(o, t) -> { up, turn, face, clap }     the pose of this moment goes into o. turn: how far the whole body has spun, radians
//   lossOf(id)                    how they take it: hard, comically, for `sorry` seconds, then a breath, one gesture, and still
//   FRIENDS                       what those round the bowl do
import { pose, Clip, C, STAND } from '../../anim/pose.js';
const { min, max, sin, PI } = Math,
  clamp = (v, a = 0, b = 1) => min(b, max(a, v)),
  soft = (t) => ((t = clamp(t)), t * t * (3 - 2 * t)),
  FEET = [C.footL, C.footR],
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
}) => {
  const clip = new Clip(keys, { late }),
    end = clip.end;
  return {
    end,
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
      if (up) {
        o[C.hips.up] += up;
        for (let i = 0; i < 2; i++) {
          const f = FEET[i];
          o[f.up] += up;
          o[f.heel] += min(50, up * 2.2);
        }
      }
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
    L: { ...high, fwd: k > 0 ? 146 : 118, out: k > 0 ? 34 : 58, elbow: k > 0 ? 10 : 24 - far * 10, ...open },
    R: { ...high, fwd: k < 0 ? 146 : 118, out: k < 0 ? 34 : 58, elbow: k < 0 ? 10 : 24 - far * 10, ...open },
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
    L: { ...high, fwd: 118 + 40 * k, elbow: 46 - 34 * k, out: 26 },
    R: { ...high, fwd: 118 - 40 * k, elbow: 46 + 34 * k, out: 26 },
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
    [k > 0 ? 'L' : 'R']: { shrug: 12, push: -4, fwd: 8, out: 94, twist: -84, elbow: 98, palm: -20, wrist: 22, ...fist },
    [k > 0 ? 'R' : 'L']: { ...high, fwd: 60, out: 92, elbow: 12, ...open },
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
      ? { hips: { left: 9, down: 5, lean: -10, turn: -10 }, chest: { bend: -8, turn: -14, lean: 5 }, head: { down: -12, turn: -26, tilt: -6 }, R: { ...high, fwd: 128, out: 56, elbow: 3, ...one }, L: hip, footL: { out: 13, knee: 4 }, footR: { out: 28, turn: 34, heel: 22, knee: 18 } } // prettier-ignore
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
const robot = (n) =>
  pose(
    [
      { hips: { down: 3 }, L: { fwd: 0, out: 88, twist: -88, elbow: 90, ...flat }, R: { fwd: 0, out: 88, twist: 88, elbow: 90, ...flat }, head: { turn: 30 }, feet: { out: 18 } }, // prettier-ignore
      { hips: { down: 9, lean: 6 }, L: { fwd: 0, out: 88, twist: 88, elbow: 90, ...flat }, R: { fwd: 0, out: 88, twist: -88, elbow: 90, ...flat }, head: { turn: -30, tilt: 10 }, feet: { out: 22, knee: 14 } }, // prettier-ignore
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
    L: { shrug: 8, push: -4, fwd: 34, out: 96, twist: 10, elbow: 138, palm: 0, wrist: 0, ...open },
    R: { ...hip, fwd: -13, elbow: 89, twist: 57 },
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
    [k > 0 ? 'L' : 'R']: { shrug: 10, push: 10, fwd: 104, out: 22, twist: 0, elbow: 6, palm: -40, wrist: -10, ...fist, curl: 0.6 },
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
    R: k ? { ...high, fwd: 150, out: 14, elbow: 5, wrist: 58, ...open } : { shrug: 9, push: 10, fwd: 108, out: 16, twist: 6, elbow: 104, palm: 0, wrist: -44, ...open },
    L: k ? { shrug: 7, push: 8, fwd: 116, out: 32, twist: 4, elbow: 36, palm: 0, ...open } : { shrug: 9, push: 12, fwd: 100, out: 26, twist: 16, elbow: 100, palm: 0, ...open },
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
    L: { shrug: 8, push: -4, fwd: 34, out: 96, twist: 10, elbow: 138, palm: 0, wrist: 0, ...open },
    R: { ...high, fwd: 146 - 34 * k, out: 30, elbow: 22 + 46 * k, ...(k ? fist : one) },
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
    arms: { shrug: 9, push: 4, fwd: 74, out: 54, twist: -20, elbow: k > 0 ? 58 : 104, palm: -80, wrist: k > 0 ? 0 : 20, ...open },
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
export const CHEERS = {
  // Mckane, whose Lil Ripper goes where he looks: drives a lap of honour, both hands at the wheel
  p01: cheer({
    keys: [
      [0, STAND, go], [0.16, crouch()], [0.34, jumpUp(), hit], [0.6, land()], [0.86, drive(0, 3)], [1.12, drive(-1)], [1.5, drive(1)], [1.88, drive(-1)], [2.2, drive(1, 4)], // prettier-ignore
      [2.42, crouch()], [2.64, jumpUp()], [2.9, land()], [3.16, drive(0, 3)], [3.4, drive(-1)],
    ], // prettier-ignore
    from: 1.12,
    hops: [[0.2, 0.56, 24], [2.5, 2.86, 20]], // prettier-ignore
  }),
  // Joice, who swaps places: a spin in the air, both arms to one side, then to the other
  p02: cheer({
    keys: [
      [0, STAND, go], [0.18, crouch({ chest: { bend: 14, turn: -34 } })], [0.36, twirl(0), hit], [0.74, land(wide)], [1.0, swim(1)], [1.24, swim(-1)], [1.48, swim(1)], [1.72, swim(-1)], // prettier-ignore
      [1.94, crouch({ chest: { bend: 14, turn: -34 } })], [2.12, twirl(0)], [2.5, land(wide)], [2.76, swim(1)],
    ], // prettier-ignore
    from: 1.0,
    hops: [[0.22, 0.68, 22], [1.98, 2.44, 22]], // prettier-ignore
    spins: [[0.18, 0.72, 1], [1.94, 2.48, 1]], // prettier-ignore
    face: [[0, 'wow'], [0.5, 'joy']], // prettier-ignore
  }),
  // Zoya, who freezes: three hard poses, dead still between them, and then it all comes out
  p03: cheer({
    keys: [
      [0, STAND, go], [0.1, robot(0), rest], [0.44, robot(0), go], [0.52, robot(1), rest], [0.86, robot(1), go], [0.94, robot(2), rest], [1.3, robot(2)], // prettier-ignore
      [1.48, crouch()], [1.66, jumpUp({ ...high, ...flat })], [1.94, crouch()], [2.12, jumpUp({ ...high, ...flat })], [2.4, land(), go], [2.6, robot(0), rest], [2.84, robot(0)],
    ], // prettier-ignore
    from: 0.44,
    late: {},
    hops: [[1.52, 1.86, 22], [1.98, 2.34, 26]], // prettier-ignore
    face: [[0, 'glad'], [1.4, 'joy']], // prettier-ignore
  }),
  // Asher, the giant: beats his chest, shows both arms, stamps
  p04: cheer({
    keys: [
      [0, STAND, go], [0.16, beat(1)], [0.28, beat(-1)], [0.4, beat(1)], [0.52, beat(-1)], [0.72, crouch()], [0.92, jumpUp(), hit], [1.18, land()], [1.42, peak(1), hit], [2.0, peak(1, 1)], // prettier-ignore
      [2.24, flex(-1, 2), hit], [2.7, flex(-1, 0)], [2.94, beat(1)], [3.06, beat(-1)], [3.18, beat(1)], [3.3, beat(-1)], [3.5, crouch()], [3.7, jumpUp()], [3.96, land()], [4.2, peak(1)],
    ], // prettier-ignore
    from: 1.42,
    hops: [[0.76, 1.14, 16], [3.54, 3.92, 16]], // prettier-ignore
    face: [[0, 'eager'], [0.7, 'joy']], // prettier-ignore
  }),
  // Tristan, zip: cannot stand still. Sprints on the spot, slides in, arms wide
  p05: cheer({
    keys: [
      [0, STAND, go], [0.12, sprint(1)], [0.23, sprint(-1)], [0.34, sprint(1)], [0.45, sprint(-1)], [0.56, sprint(1)], [0.67, sprint(-1)], [0.78, sprint(1)], // prettier-ignore
      [1.0, pose({ hips: { down: 19, fwd: 10, tilt: -14 }, chest: { bend: -20 }, head: { down: -22 }, arms: { ...wide, fwd: 40 }, footL: { out: 17, fwd: 32, heel: -18, knee: 8 }, footR: { out: 16, fwd: -22, heel: 36, knee: 18 } }), hit], [1.3, peak(1), hit], [1.66, peak(1, 1)],
      [1.84, sprint(-1)], [1.95, sprint(1)], [2.06, sprint(-1)], [2.17, sprint(1)], [2.28, sprint(-1)], [2.39, sprint(1)],
    ], // prettier-ignore
    from: 0.78,
    late: {},
  }),
  // Tom, pinball: off one side, off the other, ding, ding, ding
  p06: cheer({
    keys: [
      [0, STAND, go], [0.15, bump(-0.6)], [0.32, bump(1), hit], [0.56, bump(-1), hit], [0.8, bump(1), hit], [0.96, bump(-1), hit], [1.12, bump(1), hit], [1.34, crouch()], [1.54, jumpUp()], [1.82, land()], // prettier-ignore
      [2.06, bump(-1), hit], [2.3, bump(1), hit],
    ], // prettier-ignore
    from: 0.32,
    hops: [[0.2, 0.32, 5], [0.42, 0.56, 6], [0.66, 0.8, 6], [0.84, 0.96, 5], [1.0, 1.12, 5], [1.4, 1.76, 22], [1.92, 2.06, 6], [2.14, 2.3, 6]], // prettier-ignore
    face: [[0, 'glad'], [1.3, 'joy']], // prettier-ignore
  }),
  // Peri, volley: star jumps, as many as there are
  p07: cheer({
    keys: [
      [0, STAND, go], [0.14, ball], [0.32, star, hit], [0.52, ball], [0.7, star], [0.9, ball], [1.08, star], [1.28, ball], [1.46, star], [1.66, ball], // prettier-ignore
      [1.86, clapUp(0)], [1.96, clapUp(1)], [2.08, clapUp(0)], [2.18, clapUp(1)], [2.32, ball],
    ], // prettier-ignore
    from: 0.14,
    hops: [[0.18, 0.48, 20], [0.56, 0.86, 22], [0.94, 1.24, 22], [1.32, 1.62, 26]], // prettier-ignore
    claps: [[1.8, 2.26, 1.96]],
    face: [[0, 'wow'], [0.3, 'joy']], // prettier-ignore
  }),
  // Dax, roller: rolls it up, and shoots it to the ceiling
  p08: cheer({
    keys: [
      [0, STAND, go], [0.14, roll(0)], [0.24, roll(0.25)], [0.34, roll(0.5)], [0.44, roll(0.75)], [0.54, roll(1)], [0.64, roll(1.25)], [0.74, roll(1.5)], [0.86, crouch()], // prettier-ignore
      [1.02, disco(1), hit], [1.45, disco(1)], [1.68, roll(0)], [1.78, roll(0.25)], [1.88, roll(0.5)], [1.98, roll(0.75)], [2.08, roll(1)], [2.24, crouch()], [2.4, jumpUp()], [2.66, land()], [2.86, roll(0)],
    ], // prettier-ignore
    from: 0.14,
    late: { head: 0.05 },
    hops: [[2.28, 2.62, 20]], // prettier-ignore
  }),
  // Lou, rewind: this is how it was done in seventy-seven
  p09: cheer({
    keys: [
      [0, STAND, go], [0.2, disco(0)], [0.5, disco(1), hit], [0.82, disco(1)], [1.06, disco(0)], [1.36, disco(1), hit], [1.66, disco(1)], [1.9, disco(0)], // prettier-ignore
      [2.16, twirl(1)], [2.56, land(wide)], [2.74, peak(1)], [3.1, peak(1, 1)], [3.36, disco(0)],
    ], // prettier-ignore
    from: 0.2,
    spins: [[2.0, 2.62, 1]], // prettier-ignore
    face: [[0, 'glad'], [0.5, 'glad'], [1.3, 'joy']], // prettier-ignore
  }),
  // Lorelie, bubbles: a kiss to this side, a kiss to that side, and a little jump because nobody can stop her
  p10: cheer({
    keys: [
      [0, STAND, go], [0.16, crouch()], [0.34, jumpUp({ ...high, ...flat }), hit], [0.6, land()], [0.84, kiss(0, 1)], [1.06, kiss(1, 1), hit], [1.4, kiss(1, 1)], [1.62, kiss(0, -1)], [1.84, kiss(1, -1), hit], [2.16, kiss(1, -1)], // prettier-ignore
      [2.36, crouch()], [2.54, jumpUp({ ...high, ...flat })], [2.8, land()], [3.04, kiss(0, 1)],
    ], // prettier-ignore
    from: 0.84,
    hops: [[0.2, 0.56, 20], [2.4, 2.76, 20]], // prettier-ignore
    face: [[0, 'joy'], [0.8, 'glad']], // prettier-ignore
  }),
  // Mar, the ghost: creeps, creeps, BOO
  p11: cheer({
    keys: [
      [0, STAND, go], [0.2, boo(-1)], [0.42, boo(1)], [0.64, boo(-1)], [0.86, boo(1)], [1.04, crouch({ hips: { down: 32, tilt: 24 } })], // prettier-ignore
      [1.24, jumpUp({ ...high, out: 46, ...flat }), hit], [1.5, land({ ...high, out: 44, ...flat })], [1.76, swim(1)], [2.0, swim(-1)], [2.24, swim(1)], [2.5, boo(-1)],
    ], // prettier-ignore
    from: 0.2,
    hops: [[1.08, 1.48, 32]], // prettier-ignore
    face: [[0, 'glad'], [1.0, 'joy']], // prettier-ignore
  }),
  // Kieran, the wall: nothing. A nod. And then both fists through the roof
  p12: cheer({
    keys: [
      [0, STAND, go], [0.24, folded, rest], [0.62, folded], [0.74, pose({ head: { down: 15 } }, folded)], [0.92, folded, rest], [1.1, folded], [1.32, crouch({ hips: { down: 28, tilt: 22 } })], // prettier-ignore
      [1.52, jumpUp(), hit], [1.84, land()], [2.04, crouch()], [2.22, jumpUp()], [2.52, land()], [2.74, peak(-1), hit], [3.14, peak(-1, 1)], [3.4, folded],
    ], // prettier-ignore
    from: 0.24,
    hops: [[1.36, 1.8, 34], [2.08, 2.48, 26]], // prettier-ignore
    face: [[0, 'glad'], [1.3, 'joy']], // prettier-ignore
  }),
  // Suja, the portal: round and round, out of it with open arms, and a deep curtsy
  p13: cheer({
    keys: [
      [0, STAND, go], [0.18, crouch({ chest: { bend: 12, turn: -30 }, arms: { ...wide, out: 60 } })], [0.36, twirl(0)], [0.66, twirl(1)], [0.94, twirl(0)], [1.2, land({ ...wide, fwd: 34, out: 116 }), hit], [1.44, peak(-1)], [1.7, peak(-1, 1)], // prettier-ignore
      [1.96, curtsy], [2.24, curtsy], [2.54, peak(1)], [2.76, crouch({ chest: { bend: 12, turn: -30 }, arms: { ...wide, out: 60 } })],
    ], // prettier-ignore
    from: 0.18,
    spins: [[0.18, 1.2, 2]], // prettier-ignore
    face: [[0, 'glad'], [1.1, 'joy'], [2.0, 'glad']], // prettier-ignore
  }),
  // Freya, not yet two: from one foot to the other with both arms up, claps, and does it again
  p14: cheer({
    keys: [
      [0, STAND, go], [0.16, ball], [0.32, waddle(1)], [0.54, waddle(-1)], [0.76, waddle(1)], [0.98, waddle(-1)], [1.2, clapUp(0)], [1.3, clapUp(1)], [1.42, clapUp(0)], [1.52, clapUp(1)], [1.64, clapUp(0)], [1.74, clapUp(1)], // prettier-ignore
      [1.92, ball], [2.08, waddle(1)],
    ], // prettier-ignore
    from: 0.32,
    hops: [[0.18, 0.32, 14], [0.42, 0.54, 4], [0.64, 0.76, 4], [0.86, 0.98, 4], [1.94, 2.08, 14]], // prettier-ignore
    claps: [[1.1, 1.86, 1.3]],
    face: [[0, 'wow'], [0.4, 'joy']], // prettier-ignore
  }),
  // Avi, corner: runs off to the side, turns on the spot, and there is a signpost. Then the same the other way
  p15: cheer({
    keys: [
      [0, STAND, go], [0.14, sprint(1)], [0.25, sprint(-1)], [0.36, sprint(1)], [0.47, sprint(-1)], [0.62, sign(1), hit], [1.02, sign(1)], // prettier-ignore
      [1.16, sprint(1)], [1.27, sprint(-1)], [1.38, sprint(1)], [1.49, sprint(-1)], [1.64, sign(-1), hit], [2.04, sign(-1)], // prettier-ignore
      [2.22, crouch()], [2.42, jumpUp({ ...high, ...flat }), hit], [2.7, land()], [2.92, peak(1), hit], [3.36, peak(1, 1)], [3.52, sprint(1)],
    ], // prettier-ignore
    from: 0.14,
    late: {},
    hops: [[0.49, 0.62, 5], [1.51, 1.64, 5], [2.26, 2.64, 26]], // prettier-ignore
    spins: [[0, 0.14, 0.25], [0.49, 0.61, -0.25], [1.02, 1.15, -0.25], [1.51, 1.63, 0.25], [3.38, 3.52, 0.25]], // prettier-ignore
    face: [[0, 'eager'], [0.6, 'joy']], // prettier-ignore
  }),
  // Bella, echo: calls it out, listens, and it does come back: a jump, and the same jump again, only smaller
  p16: cheer({
    keys: [
      [0, STAND, go], [0.14, crouch()], [0.36, call, hit], [0.8, call], [1.04, listen], [1.5, listen], // prettier-ignore
      [1.68, crouch()], [1.88, jumpUp({ ...high, ...flat }), hit], [2.14, crouch()], [2.32, jumpUp({ ...high, ...flat })], [2.56, land()], // prettier-ignore
      [2.74, clapUp(0)], [2.84, clapUp(1)], [2.96, clapUp(0)], [3.06, clapUp(1)], [3.2, clapUp(0)], [3.44, call],
    ], // prettier-ignore
    from: 0.36,
    hops: [[1.72, 2.1, 26], [2.18, 2.48, 13]], // prettier-ignore
    claps: [[2.68, 3.14, 2.84]],
    face: [[0, 'glad'], [0.3, 'wow'], [0.95, 'glad'], [1.6, 'joy']], // prettier-ignore
  }),
  // Kat: left, right, left, sharp as lightning, and off she goes
  p17: cheer({
    keys: [
      [0, STAND, go], [0.12, crouch()], [0.28, jag(1), hit], [0.5, jag(-1), hit], [0.72, jag(1), hit], [0.94, jag(-1), hit], [1.16, crouch()], [1.36, jumpUp({ ...high, ...flat }), hit], [1.64, land()], // prettier-ignore
      [1.88, peak(1), hit], [2.3, peak(1, 1)], [2.52, jag(-1), hit],
    ], // prettier-ignore
    from: 0.28,
    late: {},
    hops: [[0.32, 0.5, 6], [0.54, 0.72, 6], [0.76, 0.94, 6], [1.2, 1.58, 26], [2.34, 2.52, 6]], // prettier-ignore
    face: [[0, 'eager'], [0.7, 'joy']], // prettier-ignore
  }),
  // Jon: points at the winner's place, straight ahead, and then both fists
  p18: cheer({
    keys: [
      [0, STAND, go], [0.2, ahead(), hit], [0.7, ahead(3)], [0.94, ahead()], [1.2, crouch()], [1.42, jumpUp(), hit], [1.68, land()], // prettier-ignore
      [1.92, flex(1, 3), hit], [2.36, flex(1, 0)], [2.6, flex(-1, 3), hit], [3.0, flex(-1, 0)], [3.24, ahead(), hit],
    ], // prettier-ignore
    from: 0.2,
    hops: [[1.24, 1.64, 18]], // prettier-ignore
    face: [[0, 'glad'], [1.1, 'joy']], // prettier-ignore
  }),
  // Luke: a hand on the headphones, one on the beat, and then it drops
  luke: cheer({
    keys: [
      [0, STAND, go], [0.18, deck(0)], [0.36, deck(1), hit], [0.56, deck(0)], [0.76, deck(1), hit], [0.96, deck(0)], [1.16, deck(1), hit], [1.4, crouch({ hips: { down: 30, tilt: 22 } })], // prettier-ignore
      [1.62, jumpUp(), hit], [1.9, land()], [2.08, crouch()], [2.26, jumpUp()], [2.54, land()], [2.78, peak(-1), hit], [3.16, peak(-1, 1)], [3.36, deck(0)],
    ], // prettier-ignore
    from: 0.18,
    hops: [[1.44, 1.86, 28], [2.12, 2.5, 24]], // prettier-ignore
    face: [[0, 'glad'], [1.3, 'joy']], // prettier-ignore
  }),
  // Harry: thank you, thank you. Once more? Once more!
  p19: cheer({
    keys: [
      [0, STAND, go], [0.16, crouch()], [0.34, jumpUp({ ...high, ...flat }), hit], [0.6, land()], [0.86, bow(0)], [1.12, bow(1)], [1.44, bow(1)], [1.7, bow(0)], // prettier-ignore
      [1.92, more(1)], [2.08, more(-1)], [2.24, more(1)], [2.4, more(-1)], [2.58, crouch()], [2.76, jumpUp({ ...high, ...flat }), hit], [3.02, land()], [3.26, bow(0)],
    ], // prettier-ignore
    from: 0.86,
    hops: [[0.2, 0.56, 22], [2.62, 2.98, 24]], // prettier-ignore
    face: [[0, 'wow'], [0.4, 'joy']], // prettier-ignore
  }),
  // Zach: a solo on a guitar that is not there
  p20: cheer({
    keys: [
      [0, STAND, go], [0.2, strum(0), hit], [0.34, strum(1)], [0.48, strum(0)], [0.62, strum(1)], [0.76, strum(0)], [0.98, strum(1, 1)], [1.12, strum(0, 1)], [1.26, strum(1, 1)], [1.4, strum(0, 1)], // prettier-ignore
      [1.6, crouch()], [1.8, jumpUp({ ...wide, fwd: 60 }), hit], [2.08, land(wide)], [2.32, peak(1), hit], [2.72, peak(1, 1)], [2.96, strum(0)],
    ], // prettier-ignore
    from: 0.2,
    late: { head: 0.05 },
    hops: [[1.64, 2.04, 26]], // prettier-ignore
    face: [[0, 'eager'], [0.6, 'joy']], // prettier-ignore
  }),
  // Sam: a full turn in the air, all tucked up. And one the other way
  p21: cheer({
    keys: [
      [0, STAND, go], [0.18, crouch({ chest: { bend: 14, turn: -30 } })], [0.36, ball, hit], [0.6, ball], [0.76, land(wide), hit], [1.0, peak(1)], [1.26, crouch({ chest: { bend: 14, turn: 30 } })], // prettier-ignore
      [1.44, ball, hit], [1.68, ball], [1.84, land(wide), hit], [2.08, peak(-1)], [2.3, sprint(1)], [2.41, sprint(-1)], [2.52, sprint(1)], [2.63, sprint(-1)], [2.82, crouch({ chest: { bend: 14, turn: -30 } })],
    ], // prettier-ignore
    from: 0.18,
    hops: [[0.22, 0.74, 36], [1.3, 1.82, 36]], // prettier-ignore
    spins: [[0.2, 0.74, 1], [1.28, 1.82, -1]], // prettier-ignore
    face: [[0, 'wow'], [0.7, 'joy']], // prettier-ignore
  }),
  // Amy: up like a warm wind, and slowly down again
  p22: cheer({
    keys: [
      [0, STAND, go], [0.24, float(0)], [0.62, float(1)], [1.06, float(1)], [1.44, float(0)], [1.76, swim(1)], [2.0, swim(-1)], [2.24, swim(1)], // prettier-ignore
      [2.5, float(0)], [2.88, float(1)], [3.3, float(1)], [3.66, float(0)],
    ], // prettier-ignore
    from: 0.24,
    hops: [[0.4, 1.28, 20], [2.66, 3.52, 20]], // prettier-ignore
    face: [[0, 'glad'], [0.5, 'joy']], // prettier-ignore
  }),
  // Scott: rides it all the way in to the beach
  p23: cheer({
    keys: [
      [0, STAND, go], [0.16, crouch()], [0.36, surf(-1), hit], [0.74, surf(1)], [1.12, surf(-1)], [1.5, surf(1)], [1.72, crouch()], [1.92, jumpUp(), hit], [2.18, land()], // prettier-ignore
      [2.42, peak(-1), hit], [2.86, peak(-1, 1)], [3.08, crouch()], [3.28, surf(-1)],
    ], // prettier-ignore
    from: 0.36,
    hops: [[0.2, 0.36, 7], [1.76, 2.14, 22], [3.12, 3.28, 7]], // prettier-ignore
    face: [[0, 'glad'], [1.6, 'joy']], // prettier-ignore
  }),
  // Jade: draws a loop as big as she can, and goes round with it
  p24: cheer({
    keys: [
      [0, STAND, go], [0.18, wheel(0)], [0.36, wheel(1)], [0.54, wheel(2)], [0.72, wheel(3)], [0.9, wheel(0)], [1.06, wheel(1)], [1.22, wheel(2)], [1.38, wheel(3)], [1.56, wheel(0)], // prettier-ignore
      [1.76, twirl(0), hit], [2.14, land(wide)], [2.38, peak(1)], [2.76, peak(1, 1)], [3.0, wheel(0)],
    ], // prettier-ignore
    from: 0.18,
    late: { head: 0.045 },
    hops: [[1.6, 2.08, 18]], // prettier-ignore
    spins: [[1.56, 2.12, 1]], // prettier-ignore
    face: [[0, 'glad'], [0.9, 'joy']], // prettier-ignore
  }),
  // Robert: pat, pat, pat, and in it goes
  p25: cheer({
    keys: [
      [0, STAND, go], [0.18, pat(1)], [0.32, pat(0)], [0.46, pat(1)], [0.6, pat(0)], [0.74, pat(1)], [0.88, pat(0)], [1.02, pat(1)], [1.2, crouch()], // prettier-ignore
      [1.42, shoot(), hit], [1.74, shoot(1)], [2.08, shoot(1)], [2.26, crouch()], [2.46, jumpUp(), hit], [2.72, land()], [2.94, pat(0)], [3.08, pat(1)],
    ], // prettier-ignore
    from: 0.18,
    hops: [[1.24, 1.7, 28], [2.3, 2.68, 22]], // prettier-ignore
    face: [[0, 'eager'], [1.3, 'joy']], // prettier-ignore
  }),
  // Ivy: as small as she can, smaller, and then all of her at once
  p26: cheer({
    keys: [
      [0, STAND, go], [0.3, wee], [0.6, wee], [0.8, star, hit], [1.06, land()], [1.3, clapUp(0)], [1.4, clapUp(1)], [1.52, clapUp(0)], [1.62, clapUp(1)], [1.76, clapUp(0)], // prettier-ignore
      [2.04, wee], [2.28, wee], [2.48, star, hit], [2.74, land()], [2.98, peak(1)], [3.3, peak(1, 1)], [3.6, wee],
    ], // prettier-ignore
    from: 0.3,
    hops: [[0.64, 1.02, 30], [2.32, 2.7, 32]], // prettier-ignore
    claps: [[1.24, 1.7, 1.4]],
    face: [[0, 'glad'], [0.7, 'joy']], // prettier-ignore
  }),
  // Lucien: two big bites, and what is in an apple comes straight out at the legs
  lucien: cheer({
    keys: [
      [0, STAND, go], [0.16, bite(0)], [0.32, bite(1), hit], [0.5, bite(0)], [0.66, bite(1), hit], [0.84, sprint(1)], [0.95, sprint(-1)], [1.06, sprint(1)], [1.17, sprint(-1)], [1.28, sprint(1)], [1.39, sprint(-1)], // prettier-ignore
      [1.56, ball], [1.76, star, hit], [2.0, land()], [2.18, ball], [2.38, star, hit], [2.62, land()], [2.84, bite(0)],
    ], // prettier-ignore
    from: 0.16,
    hops: [[1.6, 1.96, 24], [2.22, 2.58, 26]], // prettier-ignore
    spins: [[0.8, 1.5, 1]], // prettier-ignore
    face: [[0, 'glad'], [0.8, 'joy']], // prettier-ignore
  }),
  // Shen: a hand to the cap, once to the left, once to the right. That would be all. Or is it?
  shen: cheer({
    keys: [
      [0, STAND, go], [0.3, brim(0)], [0.62, brim(1), hit], [1.02, brim(0)], [1.34, folded], [1.86, folded], [2.06, crouch()], [2.26, jumpUp(), hit], [2.54, land()], // prettier-ignore
      [2.8, peak(1), hit], [3.3, peak(1, 1)], [3.7, brim(0)],
    ], // prettier-ignore
    from: 0.3,
    hops: [[2.1, 2.5, 14]], // prettier-ignore
    face: [[0, 'glad'], [1.95, 'joy']], // prettier-ignore
  }),
  // Yiming: all of you, come here! And round everybody go the arms
  yiming: cheer({
    keys: [
      [0, STAND, go], [0.24, gather(0), hit], [0.6, gather(0, -1)], [0.88, gather(1, -1), hit], [1.14, gather(1, 1)], [1.4, gather(1, -1)], // prettier-ignore
      [1.64, clapUp(0)], [1.74, clapUp(1)], [1.86, clapUp(0)], [1.96, clapUp(1)], [2.08, clapUp(0)], [2.18, clapUp(1)], [2.32, clapUp(0)], [2.56, peak(-1), hit], [2.98, peak(-1, 1)], [3.24, gather(0)],
    ], // prettier-ignore
    from: 0.24,
    claps: [[1.58, 2.26, 1.74]],
    face: [[0, 'glad'], [0.5, 'joy']], // prettier-ignore
  }),
  // Alex: a picture from the left, one from the right, and one in the air
  alex: cheer({
    keys: [
      [0, STAND, go], [0.22, selfie(1), hit], [0.46, selfie(1, 4)], [0.7, selfie(1)], [0.96, selfie(-1), hit], [1.2, selfie(-1, 4)], [1.44, selfie(-1)], [1.66, crouch()], // prettier-ignore
      [1.88, jumpUp({ ...high, out: 40, ...open }), hit], [2.16, land(wide)], [2.36, twirl(1), hit], [2.8, peak(1), hit], [3.2, peak(1, 1)], [3.44, selfie(1)],
    ], // prettier-ignore
    from: 0.22,
    hops: [[0.76, 0.94, 6], [1.7, 2.12, 28]], // prettier-ignore
    spins: [[2.2, 2.74, 1]], // prettier-ignore
    face: [[0, 'glad'], [0.9, 'joy']], // prettier-ignore
  }),
  // Jason: two bounces on the right, two on the left, up for the jump shot. The hand stays up until it is in
  jason: cheer({
    keys: [
      [0, STAND, go], [0.2, dribble(0)], [0.36, dribble(1), hit], [0.52, dribble(0)], [0.68, dribble(1), hit], [0.86, dribble(0, -1)], [1.02, dribble(1, -1), hit], [1.18, dribble(0, -1)], // prettier-ignore
      [1.38, shot(0)], [1.6, shot(1), hit], [1.86, shot(1)], [2.24, shot(1)], [2.46, crouch()], [2.68, jumpUp(), hit], [2.96, land()], [3.18, peak(1), hit], [3.58, peak(1, 1)], [3.84, dribble(0)],
    ], // prettier-ignore
    from: 0.2,
    hops: [[1.42, 1.84, 26], [2.5, 2.92, 22]], // prettier-ignore
    face: [[0, 'glad'], [1.6, 'joy']], // prettier-ignore
  }),
};
// ---- and those who lost
const oh = (k, sag = 0) =>
    // the hands stay where they are, under them everything gives way, slowly
    pose({ hips: { left: 6 * k, down: 1 + 11 * sag, tilt: -4 + 13 * sag, fwd: -4, turn: 8 * k, lean: -5 * k }, chest: { bend: -8 + 24 * sag, turn: 10 * k, lean: 9 * k }, head: { down: -10 + 14 * sag, turn: 18 * k, tilt: 10 * k }, arms: { ...ears, shrug: 16 - 10 * sag, push: 2, fwd: 98 + 31 * sag, out: 62 - 26 * sag, elbow: 122 - 6 * sag }, feet: { out: 13, turn: 12, knee: 4 + 8 * sag } }), // prettier-ignore
  jelly = (k) =>
    // hanging: straight down from the shoulders, in front of the thighs and beside them, not between
    pose({ hips: { left: 5 * k, down: 9, tilt: 20, fwd: -7, lean: -5 * k }, chest: { bend: 26, lean: 7 * k }, head: { down: 16, tilt: 9 * k }, L: { shrug: -4, push: 6, fwd: 46 - 9 * k, out: 13, twist: -20, elbow: 20, ...open }, R: { shrug: -4, push: 6, fwd: 46 + 9 * k, out: 13, twist: -20, elbow: 20, ...open }, feet: { out: 13, turn: 8, knee: 8 } }), // prettier-ignore
  sky = (k) =>
    pose({ hips: { down: 9 + 4 * k, tilt: -9, fwd: 5 }, chest: { bend: -20 }, head: { down: -34, turn: 14 * k }, arms: { shrug: 9 + 8 * k, push: 0, fwd: 62 + 26 * k, out: 48, twist: -30, elbow: 78 - 34 * k, palm: -80, wrist: -20, ...open }, feet: { out: 14, knee: 20, heel: 24 } }), // prettier-ignore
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
const LOSSES = [
  // hands to the head, no, no, no, and it goes out of them like air
  loss([[0, STAND, go], [0.16, oh(0), hit], [0.42, oh(-0.7, 0.15)], [0.76, oh(0.8, 0.45)], [1.12, oh(-0.6, 0.8)], [1.5, oh(0.2, 1)]], 1.55, [[0, 'wow'], [0.4, 'aw']], 'scratch'), // prettier-ignore
  // everything goes soft, arms and all, and swings
  loss([[0, STAND, go], [0.34, jelly(-1), hit], [0.72, jelly(1)], [1.1, jelly(-0.7)], [1.46, jelly(0.4)]], 1.6, [[0, 'aw']], 'thumb'), // prettier-ignore
  // why! to the ceiling, nearly on their knees
  loss([[0, STAND, go], [0.2, crouch()], [0.42, sky(0.6), hit], [0.6, sky(-0.6)], [0.78, sky(0.8)], [0.96, sky(-0.6)], [1.14, sky(0.6)]], 1.3, [[0, 'wow'], [0.4, 'aw']], 'shrug'), // prettier-ignore
  // a proper tantrum, six stamps long
  loss([[0, STAND, go], [0.13, stamp(1)], [0.26, stamp(-1)], [0.39, stamp(1)], [0.52, stamp(-1)], [0.65, stamp(1)], [0.78, stamp(-1)], [1.0, jelly(0)], [1.35, jelly(0.3)]], 1.4, [[0, 'aw']], 'scratch', { late: {} }), // prettier-ignore
  // stiff as a board, tips back, and just catches it
  loss([[0, STAND, go], [0.12, plank(0), rest], [0.45, plank(0.3)], [0.9, plank(2.1)], [1.08, land({ ...wide, fwd: 50 }), hit]], 1.25, [[0, 'wow']], 'thumb'), // prettier-ignore
];
/** nobody stamps who is not up to it. The children only shake their heads and laugh again. The baby sits down: people.js */
const TAKES = { p02: 2, p03: 1, p04: 4, p05: 3, p08: 4, p09: 2, p11: 1, p12: 4, p13: 2, p15: 2, p16: 1, p18: 4, luke: 1, p19: 2, p20: 1, p22: 1, p23: 4, p24: 2, p25: 1, shen: 1, alex: 2, jason: 4 }; // prettier-ignore
export const lossOf = (id) => LOSSES[TAKES[id] ?? 0];
/** round the bowl: up they go. Each a little different */
export const FRIENDS = [
  cheer({ keys: [[0, crouch({ hips: { down: 50, tilt: 24 } }), go], [0.22, crouch()], [0.42, jumpUp(), hit], [0.7, land()], [0.88, crouch()], [1.06, jumpUp()], [1.34, land()], [1.56, swim(1)], [1.8, swim(-1)], [2.04, swim(1)], [2.28, swim(-1)], [2.5, crouch()], [2.68, jumpUp()], [2.96, land()], [3.18, peak(1), hit], [3.7, peak(1, 1)], [3.92, crouch()], [4.1, jumpUp()], [4.38, land()]], from: 0.7, hops: [[0.26, 0.64, 22], [0.92, 1.28, 18], [2.54, 2.9, 20], [3.96, 4.32, 20]] }), // prettier-ignore
  cheer({ keys: [[0, crouch({ hips: { down: 50, tilt: 24 } }), go], [0.3, land({ ...high, ...flat }), hit], [0.56, swim(-1)], [0.8, swim(1)], [1.04, swim(-1)], [1.28, crouch()], [1.46, jumpUp({ ...high, ...flat })], [1.74, land({ ...high, ...flat })], [1.94, peak(-1), hit], [2.36, peak(-1, 1)], [2.6, clapUp(0)], [2.7, clapUp(1)], [2.82, clapUp(0)], [2.92, clapUp(1)], [3.06, clapUp(0)], [3.2, swim(-1)]], from: 0.56, claps: [[2.5, 3.1, 2.7]], hops: [[1.32, 1.68, 22]] }), // prettier-ignore
  cheer({ keys: [[0, crouch({ hips: { down: 50, tilt: 24 } }), go], [0.26, clapUp(0)], [0.36, clapUp(1)], [0.48, clapUp(0)], [0.58, clapUp(1)], [0.7, clapUp(0)], [0.92, crouch()], [1.1, jumpUp(), hit], [1.38, land()], [1.58, peak(1), hit], [1.98, peak(1, 1)], [2.2, bump(-1), hit], [2.44, bump(1), hit], [2.68, bump(-1), hit], [2.92, clapUp(0)]], from: 0.26, claps: [[0.18, 0.82, 0.36], [2.8, 2.92, 3.02]], hops: [[0.96, 1.32, 20]] }), // prettier-ignore
];
/** arm in arm with somebody. side 1: they are on the left, -1: on the right. The free arm goes up */
export const hug = (side) => {
  const near = { shrug: 12, push: 6, fwd: 30, out: 88, twist: 0, elbow: 40, palm: 0, ...open },
    k = (h, d) =>
      pose({ hips: { left: 5 * side, down: d, lean: -5 * side }, chest: { bend: 1, lean: 10 * side }, head: { down: -7, tilt: 13 * side }, [side > 0 ? 'L' : 'R']: near, [side > 0 ? 'R' : 'L']: { ...high, fwd: h }, feet: { out: 14, knee: 14 } }); // prettier-ignore
  return cheer({ keys: [[0, crouch({ hips: { down: 50, tilt: 24 } }), go], [0.3, k(150, 2), hit], [0.5, k(128, 7)], [0.7, k(160, 0)], [0.9, k(128, 7)], [1.1, k(160, 0)], [1.3, k(128, 7)]], from: 0.5, hops: [[0.56, 0.84, 9], [0.96, 1.24, 9]] }); // prettier-ignore
};
