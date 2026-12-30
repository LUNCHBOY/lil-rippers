// Lying on a surfboard, chest up, pulling through the water with one arm after the other. One more of the things a body can be told to do
// (folk/doings.js): whoever brings this file along may say act('prone').
//   with: { power 0..1 how hard, lean -1..1 to the side it turns }
// And 'astride': sitting on it with a leg in the water on either side, waiting for a wave. The seat is the deck, the feet hang below it.
import { C, pose } from '../../../anim/pose.js';
import { DOINGS, DOING_PACE, DOING_EYES, DOING_BUSY } from '../../folk/doings.js';
const { sin, cos, PI, max, min, exp } = Math,
  FLAT = pose({ hips: { up: -74, tilt: 80, fwd: -8 }, chest: { bend: -20 }, head: { down: -14 }, feet: { out: 9, up: 8, fwd: -92, heel: 78, turn: 4 }, arms: { fwd: 96, out: 34, elbow: 24, palm: 0, curl: 0.1 } }); // prettier-ignore
DOINGS.prone = (o, t, p, ask) => {
  const w = p.with || {},
    s = (p.strokes ||= { t, ph: 0, k: 0, lean: 0 }),
    dt = min(0.1, max(0, t - s.t)),
    to = min(1, max(0, w.power ?? 1));
  s.t = t;
  s.k += (to - s.k) * (1 - exp(-6 * dt));
  s.lean += ((w.lean || 0) - s.lean) * (1 - exp(-6 * dt));
  s.ph += dt * (0.9 + 5.4 * s.k);
  o.set(FLAT);
  for (const [k, side] of [['L', 1], ['R', -1]]) {
    const a = s.ph + (side > 0 ? 0 : PI),
      reach = cos(a), // 1: far ahead, -1: back at the hip
      dry = max(0, -sin(a)); // on its way ahead again, over the water
    o[C[k].fwd] = 100 + 52 * reach * (0.25 + 0.75 * s.k) + 22 * dry * s.k;
    o[C[k].out] = 30 + 30 * dry * s.k;
    o[C[k].elbow] = 18 + 46 * dry * s.k;
    o[C[k === 'L' ? 'footL' : 'footR'].up] += 5 * max(0, sin(a * 1.0)) * s.k;
  }
  o[C.chest.turn] += 5 * sin(s.ph) * s.k;
  o[C.chest.lean] += 7 * s.lean;
  o[C.head.turn] += 10 * s.lean;
  ask.stance = 0;
  ask.balance = 0;
  return s.k > 0.6 ? 'grin' : 'happy';
};
DOING_PACE.prone = 4;
DOING_EYES.prone = 0;
DOING_BUSY.push('prone');
const ASTRIDE = pose({ hips: { tilt: -3 }, chest: { bend: 9 }, head: { down: -4 }, feet: { out: 30, turn: 20, fwd: 6, heel: -10 }, arms: { fwd: 26, out: 12, twist: 10, elbow: 42, palm: 20, curl: 0.3, point: 0.25, thumb: 0.2 } }); // prettier-ignore
DOINGS.astride = (o, t, p, ask) => {
  const n = p.n || 0,
    u = t * (0.8 + 0.05 * n) + n * 2;
  o.set(ASTRIDE);
  // the swell goes through under them: the board tips, and the back stays upright
  o[C.chest.bend] += 3 * sin(u * 1.1);
  o[C.chest.lean] += 4 * sin(u * 0.83 + 1);
  o[C.chest.turn] += 9 * sin(u * 0.31);
  // out to sea, along the line of the others, and out to sea again
  o[C.head.turn] += 38 * sin(u * 0.27 + n) * sin(u * 0.11 + 1);
  o[C.footL.fwd] += 5 * sin(u * 1.4);
  o[C.footR.fwd] += 5 * sin(u * 1.4 + 2);
  ask.hand('L', 'thighL', 0, -0.26, 0.085);
  ask.hand('R', 'thighR', 0, -0.26, 0.085);
  ask.stance = 0;
  ask.balance = 0;
  return sin(u * 0.2) > 0.3 ? 'happy' : 'neutral';
};
DOING_PACE.astride = 2.4;
DOING_EYES.astride = 0;
