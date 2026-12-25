// How people stand while they walk about: loose, arms down, the weight goes from one leg to the other, now and then a look at the feet or a
// roll of the shoulders. The engine's own ways to stand are made for a throwing game: hands at the neck and on the hip.
// It takes the place of one step of one body's animator. The engine's file and everybody else's bodies stay as they are.
import { pose, mixPose, C } from '../../anim/pose.js';
import { clamp } from '../../util.js';
const { sin, PI } = Math,
  ease = (t) => ((t = clamp(t)), t * t * (3 - 2 * t)),
  hand = { twist: 10, elbow: 15, palm: 16, wrist: 5, curl: 0.36, point: 0.24, thumb: 0.25 },
  /** on both feet, then more on the right one, then more on the left one */
  EVEN = pose({
    hips: { down: 1, tilt: 1 },
    L: { fwd: 2, out: 10, ...hand },
    R: { fwd: 4, out: 10, ...hand },
    footL: { out: 9.5, fwd: 2, turn: 10 },
    footR: { out: 9.5, fwd: -2, turn: 14 },
  }),
  RIGHT = pose({
    hips: { left: -3, down: 1.4, lean: 1.6, turn: 3 },
    chest: { lean: -1.6, turn: -3 },
    L: { fwd: 5, out: 9, ...hand, elbow: 19 },
    R: { fwd: 1, out: 12, ...hand },
    footL: { out: 11, fwd: 6, turn: 17, knee: 9 },
    footR: { out: 8.5, fwd: -2, turn: 11 },
  }),
  LEFT = pose({
    hips: { left: 3, down: 1.4, lean: -1.6, turn: -3 },
    chest: { lean: 1.6, turn: 3 },
    L: { fwd: 1, out: 12, ...hand },
    R: { fwd: 5, out: 9, ...hand, elbow: 19 },
    footL: { out: 8.5, fwd: -2, turn: 11 },
    footR: { out: 11, fwd: 6, turn: 17, knee: 9 },
  }),
  ALL = [EVEN, RIGHT, LEFT];
export function restful(an) {
  const r = { i: 0, was: 0, t: 9, long: 3 + Math.random() * 3, small: 0, st: 9 };
  an.wait = (o, dt, ctx, busy) => {
    an.habit = null;
    an.idle.i = 9; // none of the engine's: no hand is held anywhere
    r.t += dt;
    if (r.t > r.long && !busy) {
      r.was = r.i;
      r.i = r.i ? (Math.random() < 0.45 ? 0 : 3 - r.i) : 1 + Math.floor(Math.random() * 2);
      r.t = 0;
      r.long = 4 + Math.random() * 5;
      r.small = Math.random() < 0.4 ? 1 + Math.floor(Math.random() * 2) : 0;
      r.st = -1.8;
    }
    mixPose(o, ALL[r.was], ALL[r.i], ease(r.t / 0.95));
    o[C.chest.bend] += an.style.slouch * 0.5;
    r.st += dt;
    const u = r.st / 1.5;
    if (r.small && u > 0 && u < 1) {
      const k = sin(u * PI) ** 2;
      if (r.small === 1) {
        // the shoulders go up, back and down
        for (const h of [C.L, C.R]) {
          o[h.shrug] += 7 * sin(u * PI) * k;
          o[h.push] -= 8 * k;
        }
        o[C.chest.bend] -= 4 * k;
      } else {
        o[C.head.down] += 13 * k;
        o[C.head.tilt] += (r.i === 1 ? 4 : -4) * k;
      }
    }
    // straight out of a run the arms are down soon. Shifting the weight takes its time
    an.cut('stand rest' + r.i, busy ? 5 : an.key.startsWith('stand') ? 2.2 : 3.6);
  };
}
