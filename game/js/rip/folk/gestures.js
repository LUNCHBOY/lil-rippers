// What people do with their hands while they stand or sit somewhere: they tell, they wave, they point, they straighten their wares.
//
//   const g = new Gestures()
//   g.update(o, dt, 'keep', p, ask) -> face | null     o: the pose of this moment, as the way they stand (roam/rest.js) or sit has it. A
//                                                      gesture goes on top of that, and the hands go back to it afterwards
//   g.uses.L, g.uses.R                                 how much a hand is away from where it rested, 0..1
//
// Each gesture is a short film of its own. Which one comes next, on which side and after how long is chance: never two people in time
// with each other, and nobody does the same thing twice running. The feet stay where they are.
import { C, NC, STAND, GROUP, pose, raised, mirrorTo, Clip } from '../../anim/pose.js';
import { clapGap } from '../../anim/ask.js';
import * as K from './poses.js';
const { sin, abs, max, min, random, PI } = Math,
  soft = (a, b, v) => ((v = max(0, min(1, (v - a) / (b - a)))), v * v * (3 - 2 * v)),
  up = (t, a, b, e = 0.2) => soft(a, a + e, t) * (1 - soft(b - e, b, t)),
  NO = {};
const ARM = GROUP.map((g) => (g === 'L' ? 1 : g === 'R' ? 2 : 0)),
  FOOT = GROUP.map((g) => g === 'footL' || g === 'footR'),
  FEET = [C.footL, C.footR],
  OTHER = { L: 'R', R: 'L' },
  LATE = { hips: 0.02, chest: 0.05, L: 0.04, R: 0.04, head: 0.02 };
const OPEN = { curl: 0.08, point: 0.05, thumb: 0.1 },
  FIST = { curl: 0.85, point: 0.85, thumb: 0.6 },
  FINGER = { curl: 0.85, point: 0, thumb: 0.6 };
/** both feet off the ground for a moment, u: 0..1 of it */
export function hop(o, u, h) {
  if (u <= 0 || u >= 1) return;
  const y = 4 * u * (1 - u) * h;
  o[C.hips.up] += y;
  for (const F of FEET) (o[F.up] += y), (o[F.heel] += y * 2);
}
/** up on the toes */
const toes = (o, k) => {
  o[C.hips.up] += 5 * k;
  for (const F of FEET) o[F.heel] += 32 * k;
};
/**
 * list: [pose in words, seconds it is held, seconds on the way there]
 * more: arms    'L' 'R' 'LR' or '': which of them have something to do in it. The rest of the pose counts as a difference from standing
 *       lay     { R: [at, x, y, z] }: what a hand touches. at 'thigh': the one on its own side
 *       also    (o, u, k, ask, p) => {}: whatever does not fit into poses. u: seconds since it began, k: how much of it is there, 0..1
 *       little  the same for a child, where its short arms do not reach
 *       face    out: seconds back to how they stood
 */
const bit = (list, { arms = 'R', lay = null, also = null, face = 'happy', out = 0.55, little = null } = {}) => {
  const k = [];
  let t = 0;
  list.forEach(([words, held = 0, move = 0.35], i) => {
    const p = words instanceof Float64Array ? words : pose(words);
    if (!i) k.push([0, p]);
    k.push([(t += move), p]);
    if (held) k.push([(t += held), p]);
  });
  return {
    clip: new Clip(k, { late: LATE }),
    into: list[0][2] || 0.35,
    end: t + out,
    out,
    arms: (arms.includes('L') ? 1 : 0) | (arms.includes('R') ? 2 : 0),
    lay,
    also,
    face,
    little,
  };
};
/** beside the thigh, clear of the body: a hand from behind the back or out of a pocket comes past here, and not straight through */
const SIDE = pose({ arms: { fwd: 2, out: 21, twist: 8, elbow: 24, palm: 10, wrist: 2, curl: 0.35, point: 0.28, thumb: 0.25 } }),
  ROUND = 0.34; // seconds that takes
const beat = (o, P, k, hz, u, words) => {
  const s = sin(u * hz * 2 * PI) * k;
  for (const q in words) o[P[q]] += words[q] * s;
};
/** two hands that meet, 3.6 times a second */
export function clap(o, t, k, ask) {
  if (k <= 0) return;
  const open = clapGap(t * 3.6) * 10;
  for (let j = 0; j < NC; j++) if (ARM[j]) o[j] += (K.CLAP1[j] + (K.CLAP0[j] - K.CLAP1[j]) * open - o[j]) * k;
  if (k > 0.5) ask.clap(t, 1, 0.09, 0.3, 3.6);
}
/** a laugh goes through the shoulders and the back */
const shake = (o, u, k) => {
  const s = sin(u * 27) * k;
  o[C.L.shrug] += 2.6 * s;
  o[C.R.shrug] += 2.6 * s;
  o[C.chest.bend] += 1.6 * s;
};
// ---------------------------------------------------------------- while they talk
const PALM = { fwd: 27, out: 11, twist: -16, elbow: 92, palm: -56, wrist: -6, ...OPEN },
  tell = bit([[{ R: PALM, chest: { turn: 7, bend: 5 }, head: { tilt: -4 } }, 0.5, 0.3], [{ R: { ...PALM, fwd: 18, out: 27, elbow: 80, wrist: 8 }, chest: { turn: -5, bend: 2 }, head: { tilt: 6 } }, 0.6, 0.28]]), // prettier-ignore
  who = bit([[{ arms: { shrug: 10, fwd: 9, out: 23, twist: -26, elbow: 100, palm: -34, wrist: 14, ...OPEN }, chest: { bend: -3 }, head: { tilt: 11, down: 1 } }, 0.75, 0.28]], { arms: 'LR' }), // prettier-ignore
  me = bit([[{ R: { fwd: -10, out: 34, twist: 7, elbow: 134, palm: -38, wrist: 27, ...OPEN }, chest: { bend: -3, turn: 5 }, head: { tilt: 7 } }, 0.9, 0.32]], { lay: { R: ['chest', 0.0, 0.05, 0.155] } }), // prettier-ignore
  THERE = { shrug: 4, fwd: 66, out: 46, twist: 0, elbow: 14, palm: 12, ...FINGER },
  there = bit([[{ R: THERE, chest: { turn: -15, lean: -3 }, head: { turn: -38, down: -4 } }, 0.8, 0.32], [{ R: THERE, chest: { turn: -8 }, head: { turn: 0, tilt: 5 } }, 0.45, 0.3]], { also: (o, u, k) => beat(o, C.R, k * up(u, 0.3, 1.1), 2.6, u, { fwd: 4, wrist: 5 }) }), // prettier-ignore
  one = bit([[{ R: { shrug: 2, fwd: 40, out: 17, twist: -4, elbow: 120, palm: -8, ...FINGER }, chest: { bend: 6 }, head: { down: 3, tilt: -5 } }, 1.2, 0.28]], { also: (o, u, k) => (beat(o, C.R, k, 2.5, u, { elbow: 9, wrist: 9 }), (o[C.head.down] += 2 * k * sin(u * 15.7))) }), // prettier-ignore
  big = bit([[{ arms: { shrug: 3, fwd: 30, out: 26, twist: -20, elbow: 92, palm: -10, ...OPEN }, chest: { bend: 7 }, hips: { down: 3 } }, 0.02, 0.24], [{ arms: { shrug: 6, fwd: 46, out: 66, twist: -30, elbow: 42, palm: -16, wrist: -10, ...OPEN }, chest: { bend: -8 }, head: { down: -6 } }, 0.65, 0.24]], { arms: 'LR', face: 'grin' }), // prettier-ignore
  haha = bit([[{ R: { fwd: 6, out: 24, twist: 50, elbow: 96, palm: 10, wrist: 10, curl: 0.3, point: 0.25, thumb: 0.2 }, hips: { tilt: -4, fwd: 3 }, chest: { bend: -8 }, head: { down: -10 } }, 0.35, 0.3], [{ R: { fwd: 10, out: 24, twist: 50, elbow: 98, palm: 10, wrist: 10, curl: 0.3, point: 0.25, thumb: 0.2 }, hips: { tilt: 7, fwd: -3 }, chest: { bend: 11 }, head: { down: 5, tilt: 6 } }, 0.6, 0.4]], { lay: { R: ['spine', 0.02, 0.06, 0.13] }, also: (o, u, k) => shake(o, u, k), face: 'grin' }), // prettier-ignore
  both = bit([[{ arms: { fwd: 27, out: 13, twist: -8, elbow: 88, palm: -20, wrist: 0, ...OPEN }, chest: { bend: 6 } }, 0.35, 0.28], [{ arms: { fwd: 20, out: 20, twist: -26, elbow: 78, palm: -40, wrist: 6, ...OPEN }, chest: { bend: 1 }, head: { tilt: -7 } }, 0.55, 0.25]], { arms: 'LR' }); // prettier-ignore
// ---------------------------------------------------------------- and while they listen
const nod = bit([[{ chest: { bend: 3 } }, 0.7, 0.2]], { arms: '', out: 0.3, also: (o, u, k) => (o[C.head.down] += 8 * k * max(0, sin(u * 12))) }), // prettier-ignore
  aha = bit([[{ hips: { fwd: 2 }, chest: { bend: -6 }, head: { down: -7 }, arms: { shrug: 5, fwd: 16, out: 19, twist: -10, elbow: 98, palm: -34, wrist: -6, ...OPEN } }, 0.7, 0.2]], { arms: 'LR', face: 'wow' }), // prettier-ignore
  tilts = bit([[{ chest: { lean: 4, bend: 3 }, head: { tilt: 13, down: 2 } }, 1.5, 0.45]], { arms: '' }),
  THINK = { fwd: -8, out: 12, twist: 30, elbow: 140, palm: -43, wrist: 20, curl: 0.7, point: 0.45, thumb: 0.3 },
  hmm = bit([[{ L: { fwd: 10, out: 20, twist: 62, elbow: 104, palm: -63, wrist: 8, curl: 0.3, point: 0.25, thumb: 0.2 }, R: THINK, chest: { bend: 3 }, head: { tilt: 7, down: 3 } }, 2.2, 0.5]], { arms: 'LR', lay: { R: ['head', -0.03, -0.085, 0.11] } }); // prettier-ignore
// ---------------------------------------------------------------- waiting
const BROW = { shrug: 3, fwd: 76, out: 42, twist: 46, elbow: 126, palm: 30, wrist: 4, curl: 0.1, point: 0.05, thumb: 0.15 },
  brow = bit([[{ R: BROW, chest: { turn: 14, bend: 4 }, head: { turn: 26 } }, 0.7, 0.45], [{ R: BROW, chest: { turn: -12, bend: 4, lean: -4 }, head: { turn: -28 } }, 0.8, 1]], { lay: { R: ['head', -0.055, 0.075, 0.125] }, also: (o, u, k, ask) => ask.palm('R', 0, -1, 0.15, 0.9, 0, 0.35, k) }), // prettier-ignore
  // short arms do not get round a child's big head: a child scratches its cheek
  CHEEK = { shrug: 3, fwd: 52, out: 34, twist: -14, elbow: 136, palm: -34, wrist: -6, curl: 0.45, point: 0.2, thumb: 0.2 },
  scratches = bit([[{ R: CHEEK, chest: { lean: 4, bend: 3 }, head: { tilt: 11, down: 4 } }, 1.1, 0.42]], { out: 0.9, lay: { R: ['head', -0.088, -0.005, 0.082] }, also: (o, u, k) => ((o[C.R.point] += 0.3 * k * sin(u * 24)), (o[C.R.wrist] += 6 * k * sin(u * 24))) }), // prettier-ignore
  SCRATCH = { shrug: 7, ...raised(38, 55, 138), palm: -30, wrist: -20, curl: 0.4, point: 0.35, thumb: 0.2 },
  scratch = bit([[{ R: SCRATCH, chest: { lean: 5, bend: 3 }, head: { tilt: 11, down: 6 } }, 1.1, 0.42]], { out: 0.9, little: scratches, lay: { R: ['head', -0.055, 0.035, -0.105] }, also: (o, u, k) => ((o[C.R.curl] += 0.3 * k * sin(u * 24)), (o[C.R.wrist] += 6 * k * sin(u * 24))) }), // prettier-ignore
  TALL = { shrug: 14, fwd: 164, out: 16, twist: 20, elbow: 20, palm: 10, curl: 0.4, point: 0.35 },
  long = bit([[{ arms: { shrug: 5, fwd: 70, out: 30, twist: 10, elbow: 110, ...FIST }, chest: { bend: 4 } }, 0, 0.4], [{ arms: TALL, hips: { fwd: 3 }, chest: { bend: -10 }, head: { down: -8 } }, 0.7, 0.55], [{ arms: TALL, chest: { bend: -7, lean: 12 }, hips: { left: -3 }, head: { tilt: 5 } }, 0.4, 0.45]], { arms: 'LR', out: 0.8, also: (o, u, k) => toes(o, 0.5 * k * up(u, 0.6, 1.8, 0.3)) }), // prettier-ignore
  hum = bit([[{ R: { fwd: 14, out: 17, twist: 4, elbow: 78, palm: 0, wrist: 0, curl: 0.55, point: 0.3, thumb: 0.35 }, chest: { bend: 3 } }, 2.7, 0.35]], { also: (o, u, k) => { const s = sin(u * 6.6); o[C.chest.lean] += 5 * s * k; o[C.hips.left] -= 1.6 * s * k; o[C.head.tilt] -= 7 * s * k; o[C.head.down] += 5 * abs(s) * k; o[C.R.elbow] += 9 * s * k; o[C.R.wrist] += 12 * s * k; } }), // prettier-ignore
  pats = bit([[{ arms: { fwd: 8, out: 14, twist: 20, elbow: 44, palm: 40, wrist: 0, curl: 0.15, point: 0.1, thumb: 0.2 }, chest: { bend: 7 }, head: { down: 9 } }, 0.9, 0.3]], { arms: 'LR', also: (o, u, k) => { const s = abs(sin(u * 9)) * k; for (const A of [C.L, C.R]) (o[A.elbow] += 16 * s), (o[A.wrist] -= 12 * s); } }), // prettier-ignore
  tall = bit([[{ chest: { bend: -4 }, head: { down: -5, turn: 16 } }, 1.1, 0.35], [{ chest: { bend: -4 }, head: { down: -5, turn: -16 } }, 0.8, 0.5]], { arms: '', also: (o, u, k) => toes(o, k) }), // prettier-ignore
  back = bit([[{ chest: { turn: 26, bend: 2 }, hips: { turn: 6 }, head: { turn: 54, tilt: 3 } }, 1.1, 0.5]], { arms: '', out: 0.6 });
// ---------------------------------------------------------------- behind a counter
const APRON = { L: { fwd: -4, out: 35, twist: 38, elbow: 93, palm: 4, wrist: 20, curl: 0.3, point: 0.25, thumb: 0.2 }, R: { fwd: 1, out: 17, twist: 38, elbow: 81, palm: 12, wrist: 19, curl: 0.3, point: 0.25, thumb: 0.2 } }, // prettier-ignore
  fold = bit([[{ ...APRON, head: { turn: 10 } }, 2.6, 0.55], [{ ...APRON, head: { turn: -18, tilt: 4 }, chest: { lean: 3 } }, 1.6, 0.6]], { arms: 'LR' }), // prettier-ignore
  smooth = bit([[{ arms: { fwd: 6, out: 13, twist: 36, elbow: 62, palm: 44, wrist: 4, ...OPEN }, chest: { bend: 9 }, head: { down: 10 } }, 0.1, 0.4], [{ arms: { fwd: 14, out: 12, twist: 32, elbow: 34, palm: 44, wrist: 4, ...OPEN }, chest: { bend: 15 }, head: { down: 12 } }, 0.1, 0.5]], { arms: 'LR', also: (o, u, k, ask) => { const y = -0.02 - 0.2 * soft(0.45, 1, u); if (k > 0.4) ask.hand('L', 'thighL', 0, y, 0.1, k), ask.hand('R', 'thighR', 0, y, 0.1, k); } }), // prettier-ignore
  dust = bit([[{ arms: { fwd: 3, out: 12, twist: 24, elbow: 106, palm: -3, wrist: -7, ...OPEN }, chest: { bend: 5 }, head: { down: 8 } }, 1, 0.35]], { arms: 'LR', also: (o, u, k) => { const s = sin(u * 17) * k; o[C.L.elbow] += 9 * s; o[C.R.elbow] -= 9 * s; } }), // prettier-ignore
  PROUD = { shrug: 4, push: 4, fwd: -22, out: 42, twist: 56, elbow: 96, wrist: 42, curl: 0.5, point: 0.4, thumb: 0.2 },
  proud = bit([[{ arms: PROUD, hips: { fwd: 3, tilt: -4 }, chest: { bend: -6 }, head: { down: -4 } }, 1.4, 0.45], [{ arms: PROUD, hips: { fwd: 3, tilt: -4 }, chest: { bend: -4, turn: 10 }, head: { turn: 24 } }, 1.2, 0.5]], { arms: 'LR', lay: { L: ['hips', 0.148, 0.045, 0.012], R: ['hips', -0.148, 0.045, 0.012] } }), // prettier-ignore
  WARE = { twist: 10, elbow: 60, palm: 42, wrist: -8, curl: 0.35, point: 0.3, thumb: 0.3 },
  wares = (turn, lift) => ({ L: { fwd: 36 + lift, out: 12 + turn * 0.5, ...WARE }, R: { fwd: 36 + lift, out: 12 - turn * 0.5, ...WARE }, hips: { tilt: 4, fwd: -2 }, chest: { bend: 9, turn }, head: { turn: turn * 1.3, down: 12 } }), // prettier-ignore
  sorts = bit([[wares(20, 0), 0.35, 0.45], [wares(4, 16), 0, 0.3], [wares(-18, 0), 0.5, 0.35], [wares(-14, 8), 0, 0.2], [wares(-20, 0), 0.4, 0.2]], { arms: 'LR' }), // prettier-ignore
  COME = { shrug: 3, fwd: 62, out: 24, twist: 0, elbow: 66, palm: -44, wrist: 0, ...OPEN },
  come = bit([[{ R: COME, chest: { bend: 7, turn: 6 }, head: { tilt: -7 } }, 1.35, 0.32]], { face: 'grin', also: (o, u, k) => { const s = 0.5 - 0.5 * Math.cos((u - 0.3) * 13); o[C.R.elbow] += 34 * s * k; o[C.R.wrist] += 26 * s * k; o[C.R.curl] += 0.5 * s * k; o[C.head.down] -= 3 * s * k; } }), // prettier-ignore
  wipes = bit([[{ R: { ...BROW, elbow: 122, curl: 0.35 }, chest: { bend: 2 }, head: { down: 2, tilt: 5 } }, 0.15, 0.42], [{ R: { ...BROW, out: 58, elbow: 116, curl: 0.35 }, chest: { bend: -4 }, head: { down: -5, tilt: -3 } }, 0.2, 0.45]], { also: (o, u, k, ask) => k > 0.4 && ask.hand('R', 'head', 0.03 - 0.11 * soft(0.45, 0.95, u), 0.075, 0.135, k) }), // prettier-ignore
  street = bit([[{ hips: { left: 5, tilt: 6, fwd: -3, turn: 6 }, chest: { lean: 15, bend: 14, turn: 12 }, head: { turn: 48, tilt: -7 } }, 1.3, 0.5]], { arms: '', out: 0.6 }), // prettier-ignore
  bow = bit([[{ hips: { tilt: 26, fwd: -9 }, chest: { bend: 10 }, head: { down: 18 }, L: { fwd: 30, out: 17, twist: 37, elbow: 70, palm: 22, wrist: 14, curl: 0.3, point: 0.25, thumb: 0.2 }, R: { fwd: 36, out: 13, twist: 38, elbow: 60, palm: 21, wrist: 14, curl: 0.3, point: 0.25, thumb: 0.2 } }, 0.5, 0.6]], { arms: 'LR', out: 0.8 }); // prettier-ignore
// ---------------------------------------------------------------- before something to look at
const DOWN = { hips: { down: 11, tilt: 19, fwd: -9 }, chest: { bend: 9 }, head: { down: -8 } },
  ONKNEES = { fwd: 41, out: 11, twist: 60, elbow: 13, palm: 22, wrist: -6, curl: 0.3, point: 0.25, thumb: 0.2 },
  knees = bit([[{ ...DOWN, arms: ONKNEES }, 1.5, 0.45], [{ ...DOWN, hips: { down: 11, tilt: 19, fwd: -9, left: 4 }, arms: ONKNEES, head: { turn: 14, tilt: 9, down: -8 } }, 1.1, 0.5]], { arms: 'LR', lay: { L: ['thigh', 0, -0.34, 0.085], R: ['thigh', 0, -0.34, 0.085] } }), // prettier-ignore
  CLOSE = { hips: { tilt: 17, fwd: -7 }, chest: { bend: 13 }, head: { down: 3 } },
  close = bit([[CLOSE, 1.3, 0.5], [{ ...CLOSE, chest: { bend: 14, lean: 7 }, head: { down: 3, turn: 16, tilt: 10 } }, 1.2, 0.5]], { arms: '' }), // prettier-ignore
  wow = bit([[{ hips: { fwd: 3, down: 2 }, chest: { bend: -8 }, head: { down: -5 }, arms: { shrug: 7, fwd: 18, out: 27, twist: -8, elbow: 104, palm: -26, wrist: -12, ...OPEN } }, 0.85, 0.2]], { arms: 'LR', face: 'wow' }), // prettier-ignore
  SHOW = { shrug: 4, fwd: 80, out: 8, twist: 10, elbow: 10, palm: 16, ...FINGER },
  show = bit([[{ R: SHOW, hips: { tilt: 5 }, chest: { bend: 9, turn: 10 }, head: { down: 4, tilt: -4 } }, 1.1, 0.35]], { also: (o, u, k) => beat(o, C.R, k * up(u, 0.35, 1.1), 3, u, { fwd: 5, wrist: 6 }), face: 'grin' }); // prettier-ignore
// ---------------------------------------------------------------- round the bowl
const sways = bit([[{ hips: { tilt: 4 }, chest: { bend: 8 }, head: { down: 7 } }, 2.6, 0.4]], { arms: '', also: (o, u, k) => { const s = sin(u * 3.3); o[C.hips.left] += 3 * s * k; o[C.chest.lean] += 7 * s * k; o[C.head.turn] += 9 * s * k; o[C.head.tilt] += 5 * s * k; } }), // prettier-ignore
  yes = bit([[{ R: { shrug: 4, fwd: 62, out: 20, twist: 0, elbow: 104, ...FIST }, chest: { bend: -4 }, head: { down: -3 } }, 0.02, 0.24], [{ R: { fwd: 8, out: 14, twist: 4, elbow: 112, ...FIST }, hips: { down: 5 }, chest: { bend: 11, turn: 6 } }, 0.35, 0.14]], { face: 'grin' }), // prettier-ignore
  claps = bit([[{ arms: { fwd: 2, out: 11, twist: 12, elbow: 113, palm: -3, wrist: -8, ...OPEN }, chest: { bend: 4 } }, 1.5, 0.3]], { arms: 'LR', face: 'grin', also: (o, u, k, ask) => clap(o, u, up(u, 0.22, 1.85, 0.15), ask) }), // prettier-ignore
  // (a child: on its cheeks)
  ohnos = bit([[{ arms: { fwd: 62, out: 40, twist: -30, elbow: 135, palm: -30, ...OPEN }, hips: { down: 3 }, chest: { bend: -5 }, head: { down: 2 } }, 0.9, 0.28]], { arms: 'LR', face: 'wow', lay: { L: ['head', 0.105, 0.01, 0.055], R: ['head', -0.105, 0.01, 0.055] } }), // prettier-ignore
  ohno = bit([[{ arms: { fwd: 104, out: 62, twist: 28, elbow: 136, palm: -38, wrist: -36, ...OPEN }, hips: { down: 3 }, chest: { bend: -5 }, head: { down: 2 } }, 0.9, 0.28]], { arms: 'LR', face: 'wow', little: ohnos, lay: { L: ['head', 0.09, 0.12, 0.01], R: ['head', -0.09, 0.12, 0.01] } }), // prettier-ignore
  MOUTH = { shrug: 6, fwd: 66, out: 24, twist: 26, elbow: 128, palm: -18, wrist: 4, curl: 0.25, point: 0.15, thumb: 0.1 },
  shout = bit([[{ arms: MOUTH, chest: { bend: -5 }, head: { down: -3 } }, 0.15, 0.32], [{ arms: MOUTH, hips: { tilt: 5 }, chest: { bend: 10 }, head: { down: -5 } }, 0.8, 0.16]], { arms: 'LR', face: 'wow', lay: { L: ['head', 0.075, -0.045, 0.125], R: ['head', -0.075, -0.045, 0.125] } }), // prettier-ignore
  CROUCH = { hips: { down: 13, tilt: 12, fwd: -5 }, chest: { bend: 11 }, arms: { fwd: -40, out: 17, twist: -30, elbow: 120, palm: -20, ...FIST } },
  HIGH = { chest: { bend: -8 }, head: { down: -7 }, L: { shrug: 6, ...raised(52, 70, 22), palm: 31, ...FIST }, R: { shrug: 6, ...raised(44, 64, 34), palm: 31, ...FIST } }, // prettier-ignore
  hops = bit([[CROUCH, 0.02, 0.26], [HIGH, 0.3, 0.22], [{ ...HIGH, hips: { down: 10 } }, 0, 0.16], [HIGH, 0.75, 0.3]], { arms: 'LR', face: 'grin', also: (o, u) => (hop(o, (u - 0.36) / 0.34, 13), hop(o, (u - 0.92) / 0.33, 10)) }), // prettier-ignore
  SHAKE = { fwd: 24, out: 20, twist: -12, elbow: 118, palm: -30, ...FIST },
  jig = bit([[{ arms: SHAKE, chest: { bend: 5 }, head: { down: -4 } }, 1.9, 0.26]], { arms: 'LR', face: 'grin', also: (o, u, k) => { const s = sin(u * 12.6); hop(o, ((u * 2) % 1) * 1.6 - 0.3, 5 * k); o[C.L.fwd] += 13 * s * k; o[C.R.fwd] -= 13 * s * k; o[C.chest.turn] += 6 * s * k; o[C.chest.lean] += 3 * sin(u * 6.3) * k; } }), // prettier-ignore
  // a fist drawing rings overhead: round a point up there, not to and fro in the three angles of a shoulder, or the elbow swings round with it
  RING = raised(58, 66, 34),
  round = (o, a, k) => {
    const q = raised(58 + 13 * sin(a), 66 + 25 * Math.cos(a), 34);
    for (const j in q) o[C.R[j]] += (q[j] - RING[j]) * k;
  },
  whirl = bit([[{ R: { shrug: 8, ...RING, ...FIST }, chest: { bend: -6, lean: 5 }, head: { down: -6 } }, 1.5, 0.28]], { face: 'grin', also: (o, u, k) => { round(o, u * 14, k); hop(o, ((u * 1.7) % 1) * 1.5 - 0.25, 4 * k); } }); // prettier-ignore
// ---------------------------------------------------------------- hello
const waves = (arm, by, hz, more = {}) =>
    bit([[{ R: { shrug: 4, ...arm, palm: 22, ...OPEN }, chest: { lean: 5, bend: -2 }, head: { tilt: -7 }, ...more.pose }, more.held || 1.35, 0.3]], { face: 'grin', also: (o, u, k) => { const s = sin((u - 0.2) * hz * 2 * PI); o[C.R.elbow] += by * s * k; o[C.R.out] -= by * 0.25 * s * k; o[C.R.wrist] -= 9 * Math.cos((u - 0.2) * hz * 2 * PI) * k; o[C.chest.lean] += 1.5 * s * k; more.also?.(o, u, k); } }), // prettier-ignore
  wide = waves(raised(34, 72, 44, 4), 22, 2),
  high = waves(raised(50, 76, 28, 8), 24, 1.8, { also: (o, u, k) => toes(o, k * 0.8), pose: { chest: { lean: 8, bend: -6 }, head: { down: -4, tilt: -6 } } }), // prettier-ignore
  // beside the cheek, never before the face
  small = waves({ fwd: 28, out: 46, twist: -34, elbow: 112 }, 13, 2.6, { held: 1.1, pose: { chest: { bend: 3 }, head: { tilt: -9 } } }),
  arms2 = bit([[{ L: { shrug: 6, ...raised(50, 70, 20), palm: 15, ...OPEN }, R: { shrug: 6, ...raised(42, 76, 30), palm: 15, ...OPEN }, chest: { bend: -6 }, head: { down: -5 } }, 1.4, 0.3]], { arms: 'LR', face: 'grin', also: (o, u, k) => { const s = sin(u * 10.5) * k; for (const A of [C.L, C.R]) (o[A.out] += 14 * s), (o[A.elbow] -= 14 * s); toes(o, 0.6 * k * abs(sin(u * 5.2))); } }); // prettier-ignore
/** nobody who cheers stands still in between: the hands stay up, and from one foot to the other it goes, up and down. k: how much of it */
const READY = pose({ L: { fwd: 14, out: 17, twist: 6, elbow: 92, palm: -8, ...FIST }, R: { fwd: 22, out: 15, twist: 4, elbow: 84, palm: -8, ...FIST } }), // prettier-ignore
  bounces = (o, t, k) => {
    const s = sin(t * 4.4) * k,
      c = Math.cos(t * 8.8) * k,
      out = soft(0, 0.6, k),
      there = soft(0.35, 1, k);
    for (let i = 0; i < NC; i++) if (ARM[i]) o[i] += (SIDE[i] + (READY[i] - SIDE[i]) * there - o[i]) * out;
    o[C.hips.left] += 2.4 * s;
    o[C.hips.down] += 1.6 * k + 1.6 * c;
    o[C.chest.lean] += 4 * s;
    o[C.chest.bend] += 3 * k;
    o[C.head.tilt] -= 4 * s;
    for (const A of [C.L, C.R]) o[A.elbow] += 9 * c;
  };
/** which ones belong to what, and how long the hands rest in between: at least, and so much more at most. first: right away.
 *  base: what goes on under all of it */
export const SETS = {
  talk: { all: [tell, who, me, there, one, big, haha, both, tell, both], rest: [0.05, 0.35], first: 0.1 },
  tells: { all: [tell, who, me, there, one, big, both, tell, both], rest: [0.1, 0.5], first: 0.2 },
  hears: { all: [nod, tilts, aha, nod, haha, hmm], rest: [0.5, 1.4], first: 0.7 },
  idle: { all: [brow, scratch, long, hum, pats, tall, back, tilts], rest: [3, 5] },
  keep: { all: [fold, smooth, dust, proud, sorts, come, wipes, street, sorts, fold], rest: [1.2, 3] },
  peer: { all: [knees, close, hmm, wow, show, close, tall], rest: [0.7, 2] },
  watch: { all: [knees, sways, yes, claps, show, sways, hmm, ohno], rest: [1.8, 3.6] },
  cheer: { all: [hops, claps, yes, jig, shout, whirl, hops], rest: [0, 0.4], first: 0.1, base: bounces },
  wave: { all: [wide, high, small, arms2, wide], rest: [0.4, 1.1], first: 0.02 },
  sit: { all: [brow, scratch, hum, tilts, back, haha], rest: [5, 8] },
};
// who sells something where people bow has that, too
SETS.keepbow = { ...SETS.keep, all: [...SETS.keep.all, bow, bow] };
const A = new Float64Array(NC),
  M = new Float64Array(NC),
  /** what a gesture asks for on its other side */
  flipped = {
    ask: null,
    hand(s, at, x, y, z, w) {
      const o = OTHER[s];
      this.ask.hand(o, at.startsWith('thigh') ? 'thigh' + o : at, -x, y, z, w);
    },
    palm(s, nx, ny, nz, fx, fy, fz, w) {
      this.ask.palm(OTHER[s], -nx, ny, nz, -fx, fy, fz, w);
    },
    clap(...a) {
      this.ask.clap(...a);
    },
  };
/** is a hand it needs folded away somewhere? (not when they sit: beside the thigh is the seat) */
const rests = (o, b, p) => b.arms && !(p.seat > 0) && max(o[C.L.elbow], o[C.R.elbow]) > 42;
export class Gestures {
  constructor() {
    this.uses = { L: 0, R: 0 };
    this.what = this.b = this.last = null;
    this.t = this.u = this.w = this.at = this.lead = this.tail = 0;
    this.pace = 0.88 + random() * 0.24;
    this.clock = random() * 9;
    this.base = null;
    this.low = 0;
    this.flip = false;
  }
  /** gone somewhere else meanwhile */
  drop() {
    this.what = this.b = null;
    this.low = 0;
    this.uses.L = this.uses.R = 0;
  }
  update(o, dt, what, p, ask) {
    const set = SETS[what] || NO;
    if (what !== this.what) {
      this.what = what;
      this.t = 0;
      this.at = set.first ?? 0.4 + random() * (set.rest?.[1] || 0);
    }
    this.t += dt;
    // what goes on underneath comes and goes little by little
    if (set.base) this.base = set.base;
    const low = (this.low = max(0, min(1, this.low + (set.base ? dt : -dt) * 1.6)));
    if (low) this.base(o, (this.clock += dt * this.pace), low);
    this.uses.L = this.uses.R = soft(0, 0.6, low);
    let b = this.b;
    if (!b) {
      if (!set.all || this.t < this.at) return null;
      // never the same one twice running
      for (let i = (random() * set.all.length) | 0; !b || b === this.last; i++) b = set.all[i % set.all.length];
      this.last = b;
      this.b = b = (p.tall < 1.45 && b.little) || b;
      this.of = what;
      this.w = 1;
      this.lead = this.tail = !low && rests(o, b, p) ? ROUND : 0;
      this.u = -this.lead;
      this.flip = random() < 0.4;
      // some take their time, and nobody is ever quite as quick as the last time
      this.pace = 0.88 + random() * 0.24;
    }
    // something else to do now: this one is let go of
    if (this.of !== what) this.w = max(0, this.w - dt * 4.5);
    const v = (this.u += dt * this.pace),
      u = max(0, v),
      home = b.end - b.out;
    // how they stand may be another way by now
    if (v < home) this.tail = !low && rests(o, b, p) ? ROUND : 0;
    if (v >= b.end + this.tail || !this.w) {
      this.b = null;
      this.t = 0;
      if (this.of === what) this.at = set.rest[0] + random() * set.rest[1];
      return null;
    }
    const w = this.w * this.w * (3 - 2 * this.w),
      k = soft(0, b.into, u) * (1 - soft(home, b.end, u)) * w,
      // the arms: away from where they rest, and into the gesture. The same way back
      go = this.lead + b.into,
      back = this.tail + b.out,
      off = soft(-this.lead, go * (this.lead ? 0.6 : 1) - this.lead, v) * (1 - soft(home + back * (this.tail ? 0.4 : 0), home + back, v)) * w,
      arm = this.lead ? soft(b.into - go * 0.66, b.into, v) : 1,
      there = min(arm, this.tail ? 1 - soft(home, home + back * 0.66, v) : 1),
      f = this.flip;
    b.clip.sample(A, u);
    const q = f ? mirrorTo(M, A) : A,
      arms = f ? ((b.arms & 1) << 1) | (b.arms >> 1) : b.arms;
    for (let i = 0; i < NC; i++) {
      if (FOOT[i]) continue;
      const a = ARM[i];
      if (!a) o[i] += (q[i] - STAND[i]) * k;
      else if (arms & a) o[i] += (SIDE[i] + (q[i] - SIDE[i]) * there - o[i]) * off;
    }
    flipped.ask = ask;
    if (b.also) {
      // it is written for the right hand
      if (f) mirrorTo(M, o), b.also(M, u, k, flipped, p), mirrorTo(o, M);
      else b.also(o, u, k, ask, p);
    }
    if (b.lay && k > 0.45 && there > 0.8)
      for (const s in b.lay) {
        const [at, x, y, z] = b.lay[s];
        (f ? flipped : ask).hand(s, at === 'thigh' ? at + s : at, x, y, z);
      }
    if (arms & 1) this.uses.L = max(this.uses.L, off);
    if (arms & 2) this.uses.R = max(this.uses.R, off);
    return k > 0.4 ? b.face : null;
  }
}
