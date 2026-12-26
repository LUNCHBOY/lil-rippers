// How you stand in the opening. The same poses are in tools/opening/kit.mjs, where the film is made: the shadows in it are theirs.
//   poses()     makes ACTS know them, as f_<name>. A person may bring a face of their own for one of them: person.faces = { kneel: 'happy' }
import { pose, mirror } from '../../anim/pose.js';
import { AIR } from '../../anim/poses.js';
import { ACTS, EYES, PACE } from '../folk/acts.js';
const fist = { curl: 1, point: 1, thumb: 0.7 },
  open = { curl: 0, point: 0, thumb: 0 };
// prettier-ignore
const P = {
  leap: [AIR.leap, 'grin'],
  float: [AIR.float, 'grin'],
  ripit: [{ hips: { down: 24, turn: 30, tilt: 10 }, chest: { turn: 24, bend: 10 }, head: { down: 2 }, L: { fwd: 78, out: 6, elbow: 28, ...fist }, R: { fwd: 6, out: 74, elbow: 118, shrug: 8, ...fist }, footL: { out: 20, fwd: 34, knee: 14 }, footR: { out: 24, fwd: -34, knee: 18, heel: 14 } }, 'happy'],
  akimbo: [{ hips: { down: 5, left: 5, lean: 5 }, chest: { bend: -8, lean: -5 }, head: { down: -6, tilt: 5 }, arms: { fwd: -14, out: 48, elbow: 104, twist: 52, ...fist }, footL: { out: 20, fwd: 4 }, footR: { out: 20, fwd: -4 } }, 'happy'],
  low: [{ hips: { down: 42, tilt: 26, turn: 10 }, chest: { bend: 18 }, head: { down: -12 }, L: { fwd: 52, out: 40, elbow: 30, ...open }, R: { fwd: -30, out: 62, elbow: 60, ...fist }, footL: { out: 30, fwd: 26, knee: 24 }, footR: { out: 30, fwd: -28, knee: 26, heel: 18 } }, 'grin'],
  star: [{ hips: { up: 6, tilt: -8 }, chest: { bend: -14 }, head: { down: -12 }, L: { fwd: 150, out: 40, elbow: 20, ...fist }, R: { fwd: 165, out: 34, elbow: 12, ...fist }, footL: { out: 16, up: 40, fwd: 26, heel: 10 }, footR: { out: 14, up: 20, fwd: -34, heel: 80 } }, 'grin'],
  surf: [{ hips: { down: 34, tilt: 16, turn: 62 }, chest: { bend: 14, turn: 8 }, head: { turn: -30, down: -4 }, L: { fwd: 30, out: 86, elbow: 22, ...open }, R: { fwd: -10, out: 92, elbow: 30, ...open }, footL: { out: 10, fwd: 34, knee: 22 }, footR: { out: 10, fwd: -34, knee: 22 } }, 'grin'],
  sprint: [{ hips: { up: 2, tilt: 20, turn: -14 }, chest: { bend: 10, turn: 22 }, head: { down: -8 }, L: { shrug: 2, fwd: 46, out: 26, twist: 6, elbow: 92, ...fist }, R: { shrug: 2, fwd: -62, out: 34, elbow: 74, ...fist }, footR: { out: 7, up: 16, fwd: 56, heel: -22 }, footL: { out: 7, up: 34, fwd: -58, heel: 96 } }, 'grin'],
  fly: [{ hips: { up: 2, tilt: -4, turn: 8 }, chest: { bend: -8 }, head: { down: 16 }, L: { fwd: 60, out: 96, elbow: 16, ...open }, R: { fwd: 168, out: 22, elbow: 8, shrug: 14, ...fist }, footL: { out: 14, up: 10, fwd: -30, heel: 50 }, footR: { out: 16, up: 34, fwd: -44, heel: 80 } }, 'grin'],
  kneel: [{ hips: { down: 52, tilt: 24 }, chest: { bend: 26 }, head: { down: 24 }, arms: { fwd: 52, out: 6, elbow: 74, palm: 60, curl: 0.4 }, footL: { out: 12, fwd: 22, knee: 14 }, footR: { out: 14, fwd: -34, heel: 60, knee: 20 } }, 'sad'],
};
let made = false;
export function poses() {
  if (made) return;
  made = true;
  const add = (k, q, face, pace) => {
    ACTS['f_' + k] = (o, t, who) => (o.set(q), who?.faces?.[k] || face);
    PACE['f_' + k] = pace;
    EYES['f_' + k] = 1;
  };
  for (const [k, [p, face]] of Object.entries(P)) add(k, p instanceof Float64Array ? p : pose(p), face, 60);
  add('sprintB', mirror(pose(P.sprint[0])), 'grin', 15);
}
