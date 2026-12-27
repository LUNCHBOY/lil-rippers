// What every pose and dance of a creature is made of. Runs in node. The poses of each one and its dance: dances.js, tour-dances.js
const { sin, max, min, PI } = Math;
/** what a pose is made of. Turns in radians: lean and nod go forwards. Arms: x swings back, z lifts out to the side */
export const KEYS = ['up', 'ahead', 'lean', 'roll', 'twist', 'nod', 'turn', 'tip', 'aLx', 'aLz', 'fLx', 'fLz', 'aRx', 'aRz', 'fRx', 'fRz', 'legL', 'legR', 'tail', 'mouth', 'wing', 'fat'], // prettier-ignore
  N = KEYS.length,
  I = Object.fromEntries(KEYS.map((k, i) => [k, i]));
export const POSE = {
  idle: { roll: 0.05, tip: -0.08, turn: 0.1, aLz: 0.22, fLx: -0.35, aRz: 0.95, aRx: 0.15, fRz: -1.75, fRx: -0.2 },
  happy: {
    nod: -0.2,
    tip: 0.12,
    aLz: 1.85,
    aRz: 1.85,
    aLx: -0.3,
    aRx: -0.3,
    fLz: 0.95,
    fRz: 0.95,
    mouth: 0.85,
    tail: 0.4,
    wing: 0.5,
  },
  angry: { lean: 0.2, nod: 0.06, aLz: 0.62, aRz: 0.62, aLx: 0.25, aRx: 0.25, fLx: -1.5, fRx: -1.5, tail: -0.3, wing: 0.35 }, // prettier-ignore
  attack: { lean: 0.3, ahead: 0.35, twist: 0.42, nod: -0.24, turn: -0.3, aRx: -1.75, aRz: 0.3, fRx: -0.25, aLx: 0.95, aLz: 0.6, fLx: -0.7, legL: 0.75, legR: -0.75, mouth: 1, tail: 0.5, wing: 0.9 }, // prettier-ignore
};
/** eyes: upper lid, how it leans (both added to the face it always has), lower lid, pupil, how a shut eye bends */
export const EYES = {
  // nobody looks mean: the lids stay up, and never go down towards the nose. What laughs is the lower lid, which the cheeks push up
  idle: [0, 0, 0, 1, 1],
  happy: [0.5, 0, 0.9, 1, 1],
  angry: [-0.04, -0.06, 0.45, 0.96, 1],
  attack: [-0.18, -0.02, 0.16, 1.04, 1],
  smug: [0.02, -0.08, 0.42, 1, 1],
  wide: [-0.4, -0.1, -0.1, 0.84, 1],
};
export const SHUT = { happy: 1 },
  POP = 0.78; // seconds in the air
// ---------------------------------------------------------------- celebrations
/** b: beats since it began (8 in a loop of 4 s). p: the pose to go to. o: what does not swing but is simply so: yaw, flip, roll, up, aside, squash,
 *  face (one of EYES), mouth */
export const wave = (b, per = 1, at = 0) => sin(((b - at) / per) * PI * 2),
  bump = (b, from, long) => (b > from && b < from + long ? sin(((b - from) / long) * PI) : 0),
  ease = (b, from, long) => ((b = max(0, min(1, (b - from) / long))), b * b * (3 - 2 * b)),
  arms = (p, side, x, z, fx, fz) => {
    const i = side > 0 ? I.aLx : I.aRx;
    p[i] = x;
    p[i + 1] = z;
    p[i + 2] = fx;
    p[i + 3] = fz;
  };
