// What people do round the bowl while it goes on: poses in the words of anim/pose.js, and when each of them begins. people.js moves the bodies.
//
// A reaction: { end, hz, keys: [[second, pose], ...] } and, if it needs one:
//   face   what the face says meanwhile (faces.js SHOW)        on     where the hands lie (SPOT in people.js)
//   hop    [from, to, cm]: both feet leave the floor           clap   from this second on the palms really meet
//   back   the hips go back by so much (watchers, whose legs stay as they sit)
// There are several for everything that can happen. Nobody does what somebody beside them is doing: people.js deals them out.
import { pose, mirror, C } from '../../anim/pose.js';
const UPPER = [C.chest, C.head, C.L, C.R].flatMap((g) => Object.values(g)),
  /** what only the upper half does: the legs stay as they are */
  half = (words) => Object.assign(pose(words), { half: true }),
  turned = (p) => Object.assign(mirror(p), { half: p.half });
export { UPPER };
// ---- hands. A hand is open unless it holds something or means it
export const grip = { curl: 0.92, point: 0.85, thumb: 0.6 },
  fist = { curl: 1, point: 1, thumb: 0.7 };
const loose = { curl: 0.62, point: 0.5, thumb: 0.35 }, // half closed, as if round a ball
  open = { curl: 0.18, point: 0.08, thumb: 0 },
  flat = { curl: 0.04, point: 0, thumb: 0 },
  one = { curl: 1, point: 0, thumb: 0.7 },
  claw = { curl: 0.45, point: 0.4, thumb: 0.1 };
// ---- arms
const up = { shrug: 20, push: 0, fwd: 154, out: 28, twist: 0, elbow: 10, palm: -30, wrist: 0 },
  hip = { shrug: 3, push: -2, fwd: -16, out: 48, twist: 14, elbow: 94, palm: -40, wrist: -30, ...loose },
  chin = { shrug: 12, push: 10, fwd: 56, out: 15, twist: 34, elbow: 134, palm: -10, wrist: 6 }, // the hand under the chin
  ribs = { shrug: 4, push: 6, fwd: 26, out: 20, twist: 28, elbow: 118, palm: -20, wrist: 0 },
  crown = { shrug: 15, push: 2, fwd: 122, out: 48, twist: 0, elbow: 118, palm: 6, wrist: 10, ...open }, // on top of the head, elbows wide
  across = { shrug: 3, push: 12, fwd: 28, out: 11, twist: 60, elbow: 98, palm: 0, wrist: 0, ...loose }, // round one's own tummy
  aside = { shrug: 12, push: 0, fwd: 24, out: 92, twist: 0, elbow: 34, palm: -60, wrist: -22, ...flat };
// ---- the cord --------------------------------------------------------------------------------------------------------------
/** the launcher out over the edge in one hand, the other on the cord. It stays at this height until it is empty: only the body winds up */
export const SET = pose({
    hips: { down: 9, fwd: 6, tilt: 15, turn: -12 },
    chest: { bend: 9, turn: -8 },
    L: { shrug: 2, push: 12, fwd: 65, out: 22, twist: 4, elbow: 36, palm: 24, wrist: 2, ...grip },
    R: { shrug: 2, push: 10, fwd: 50, out: -6, twist: 40, elbow: 76, palm: 10, wrist: 0, ...grip },
    footL: { out: 15, fwd: 22, turn: 4, knee: 10 },
    footR: { out: 18, fwd: -20, turn: 36, knee: 14 },
  }),
  /** first the other way: everything goes towards the bowl, the shoulders come up */
  COCK = pose(
    {
      hips: { down: 5, fwd: 13, tilt: 19, turn: -4 },
      chest: { bend: 14, turn: 4 },
      L: { shrug: 9 },
      R: { shrug: 10, fwd: 56, elbow: 66 },
      footR: { out: 18, fwd: -20, turn: 36, knee: 12, heel: 20 },
    },
    SET,
  ),
  /** drawn like the biggest bow there is: sitting on the back leg, the front one long, the elbow high up behind */
  TIGHT = pose({
    hips: { down: 25, fwd: -19, tilt: 11, turn: -46, lean: -8 },
    chest: { bend: -2, turn: -32, lean: -13 },
    head: { tilt: 7, down: -2 },
    L: { shrug: 8, push: 24, fwd: 28, out: 80, twist: 0, elbow: 5, palm: 24, wrist: 4, ...grip },
    R: { shrug: 18, push: -20, fwd: 4, out: 98, twist: 18, elbow: 112, palm: 0, wrist: 8, ...grip },
    footL: { out: 14, fwd: 36, turn: 2, knee: 4, heel: -20 },
    footR: { out: 21, fwd: -28, turn: 58, knee: 30 },
  }),
  /** and it goes: the hips shoot through onto the front leg, one line from the back toes to the launcher, the cord flies up behind */
  RIPPED = pose({
    hips: { down: 20, fwd: 23, tilt: 19, turn: -34, lean: 4 },
    chest: { bend: -4, turn: -40, lean: -6 },
    head: { down: -8, tilt: -4 },
    L: { shrug: 8, push: 20, fwd: 64, out: 74, twist: 0, elbow: 6, palm: 24, wrist: -4, ...grip },
    R: { shrug: 18, push: -20, fwd: -34, out: 106, twist: -6, elbow: 8, palm: 0, wrist: -14, ...grip },
    footL: { out: 15, fwd: 34, turn: 4, knee: 18 },
    footR: { out: 17, fwd: -40, turn: 30, heel: 56 },
  }),
  /** where that takes them. One of these, by who they are: the arm flies on over the head, all of them is swung round, or up onto the toes */
  THROUGH = [
    pose(
      {
        hips: { down: 23, fwd: 27, tilt: 24, turn: -28, lean: 5 },
        chest: { bend: -8, turn: -30, lean: 4 },
        L: { push: 14, fwd: 48, out: 64, elbow: 14 },
        R: { shrug: 22, push: -10, fwd: 30, out: 134, elbow: 14, wrist: 18 },
      },
      RIPPED,
    ),
    pose(
      {
        hips: { down: 18, fwd: 24, tilt: 24, turn: -48, lean: 9 },
        chest: { bend: -2, turn: -52, lean: -14 },
        L: { push: 12, fwd: 60, out: 80, elbow: 16 },
        R: { shrug: 14, push: -22, fwd: -46, out: 92, elbow: 26, wrist: 12 },
        footR: { out: 24, fwd: -40, up: 12, turn: 36, heel: 60 },
      },
      RIPPED,
    ),
    pose(
      {
        hips: { up: 0, fwd: 20, tilt: 8, turn: -30, lean: 2 },
        chest: { bend: -14, turn: -36, lean: -6 },
        head: { down: -12 },
        L: { push: 10, fwd: 70, out: 78, elbow: 14 },
        R: { shrug: 20, push: -14, fwd: -20, out: 122, elbow: 10, wrist: 14 },
        footL: { out: 14, fwd: 18, turn: 6, knee: 8, heel: 34 },
        footR: { out: 16, fwd: -18, turn: 28, heel: 58 },
      },
      RIPPED,
    ),
  ],
  /** down again, low, and looking where it goes */
  AFTER = pose({
    hips: { down: 19, fwd: 12, tilt: 24, turn: -10, lean: 2 },
    chest: { bend: 14, turn: -6 },
    head: { down: -6 },
    L: { shrug: 6, push: 8, fwd: 34, out: 26, twist: 16, elbow: 76, palm: 16, ...grip },
    R: { shrug: 8, push: -4, fwd: -14, out: 46, twist: 16, elbow: 78, ...grip },
    footL: { out: 19, fwd: 24, turn: 10, knee: 20 },
    footR: { out: 20, fwd: -20, turn: 30, knee: 12, heel: 26 },
  });
// ---- the two whose fight it is ---------------------------------------------------------------------------------------------
/**
 * Ways to follow it. Everybody has one of them. The hands stay with the body: out over the bowl they come into the picture alone.
 * lean: how much of it is in the hips and in the chest.  beat: how quick they are on their feet, bounce: how high.  wheel: the arms steer
 */
export const FOLLOW = [
  // a boxer: light on the toes, always moving
  {
    lean: [13, 18], beat: 6.4, bounce: 4.2,
    at: pose({
      hips: { down: 8, fwd: 4, tilt: 13, turn: -12 },
      chest: { bend: 12, turn: 4 },
      L: { shrug: 7, push: 6, fwd: 30, out: 18, twist: 26, elbow: 108, palm: -10, ...loose },
      R: { shrug: 5, push: 6, fwd: 38, out: 16, twist: 26, elbow: 124, palm: -10, ...loose },
      footL: { out: 19, fwd: 15, turn: 10, knee: 12, heel: 12 },
      footR: { out: 20, fwd: -15, turn: 28, knee: 10, heel: 24 },
    }),
  },
  // bent over it, one hand on the knee, the other on the hip
  {
    lean: [9, 20], beat: 3.1, bounce: 1.8, on: { R: 'thighR' },
    at: pose({
      hips: { down: 18, fwd: -7, tilt: 32, turn: 8 },
      chest: { bend: 12, turn: -8 },
      R: { shrug: 8, push: 8, fwd: 34, out: 20, twist: 26, elbow: 24, palm: 30, wrist: -26, ...open },
      L: { ...hip, twist: 40 },
      footL: { out: 22, fwd: -9, turn: 26, knee: 14 },
      footR: { out: 22, fwd: 13, turn: 16, knee: 22 },
    }),
  },
  // steers it with both hands, as if that helped
  {
    lean: [11, 26], beat: 4.6, bounce: 2.4, wheel: 24,
    at: pose({
      hips: { down: 14, fwd: 1, tilt: 15 },
      chest: { bend: 8 },
      arms: { shrug: 5, push: 8, fwd: 34, out: 18, twist: 8, elbow: 80, palm: -10, wrist: 0, ...fist },
      footL: { out: 23, fwd: 7, turn: 16, knee: 16 },
      footR: { out: 23, fwd: -7, turn: 24, knee: 16 },
    }),
  },
  // talks it round with open hands
  {
    lean: [15, 22], beat: 5.2, bounce: 2.6, wheel: -14,
    at: pose({
      hips: { down: 12, fwd: 5, tilt: 19, turn: 10 },
      chest: { bend: 7, turn: -4 },
      L: { shrug: 8, push: 8, fwd: 28, out: 36, twist: 6, elbow: 84, palm: 40, wrist: -26, ...open },
      R: { shrug: 6, push: 10, fwd: 42, out: 26, twist: 10, elbow: 72, palm: 40, wrist: -20, ...open },
      footL: { out: 20, fwd: -10, turn: 24, knee: 12, heel: 16 },
      footR: { out: 20, fwd: 14, turn: 10, knee: 18 },
    }),
  },
  // can hardly look: one hand at the chin, the other arm holds on to the tummy
  {
    lean: [10, 16], beat: 7.2, bounce: 2,
    at: pose({
      hips: { down: 9, fwd: -3, tilt: 13, turn: 6 },
      chest: { bend: 17, turn: 6 },
      head: { tilt: 5 },
      R: { ...chin, ...claw },
      L: across,
      footL: { out: 12, fwd: 4, turn: 0, knee: -2, heel: 8 },
      footR: { out: 12, fwd: -5, turn: 4, knee: -2, heel: 20 },
    }),
  },
  // both hands on the hips, chest out: goes well, does it not
  {
    lean: [15, 14], beat: 2.5, bounce: 1.6,
    at: pose({
      hips: { down: 4, fwd: 7, tilt: 5, turn: -6 },
      chest: { bend: 5, turn: 4 },
      arms: hip,
      footL: { out: 21, fwd: 6, turn: 22, knee: 10 },
      footR: { out: 21, fwd: -6, turn: 28, knee: 10 },
    }),
  },
];
/** it shoots off, and all of them wants to go with it: added to how they stand. The arms push */
export const DASH = { fwd: 13, bend: 12, left: 13, lean: 22, down: 8, arm: 34, elbow: -46, shrug: 9 };
/** here it comes: small, shoulders at the ears, on the back foot */
export const BRACE = pose({
  hips: { down: 20, fwd: -9, tilt: 13, turn: -10 },
  chest: { bend: 14, turn: -4 },
  L: { shrug: 21, push: 8, fwd: 26, out: 16, twist: 34, elbow: 124, palm: -10, ...fist },
  R: { shrug: 21, push: 8, fwd: 34, out: 14, twist: 34, elbow: 130, palm: -10, ...fist },
  footL: { out: 20, fwd: 18, turn: 8, knee: 12 },
  footR: { out: 21, fwd: -20, turn: 34, knee: 24 },
});
/** crown to crown: behind it, with everything, from the back foot */
export const PUSH = pose({
  hips: { down: 25, fwd: 17, tilt: 31, turn: -12 },
  chest: { bend: 13, turn: 2 },
  head: { down: -8 },
  L: { shrug: 18, push: 8, fwd: 26, out: 28, twist: 24, elbow: 112, palm: -10, ...fist },
  R: { shrug: 20, push: 8, fwd: 36, out: 26, twist: 24, elbow: 118, palm: -10, ...fist },
  footL: { out: 20, fwd: 32, turn: 8, knee: 22 },
  footR: { out: 21, fwd: -38, turn: 28, knee: 6, heel: 46 },
});
const ready = { footL: { out: 21, fwd: 11, turn: 12, knee: 14 }, footR: { out: 21, fwd: -11, turn: 28, knee: 14 } };
/** yes! */
export const YES = [
  // the fist goes up beside the ear, and down into the ribs with all of the body
  {
    end: 0.66, hz: 5, face: 'joy',
    keys: [
      [0, pose({ hips: { up: 0, fwd: 2, tilt: 2, turn: 10 }, chest: { bend: -10, turn: 14 }, head: { down: -8 }, R: { shrug: 16, push: 4, fwd: 116, out: 34, elbow: 84, palm: -20, ...fist }, L: { ...ribs, ...loose }, footL: { out: 20, fwd: 10, turn: 12, knee: 8 }, footR: { out: 20, fwd: -10, turn: 28, knee: 8, heel: 28 } })],
      [0.13, pose({ hips: { down: 23, fwd: 6, tilt: 17, turn: -16 }, chest: { bend: 15, turn: -16, lean: -7 }, head: { down: -14, tilt: -6 }, R: { shrug: 0, push: -12, fwd: -16, out: 26, twist: 6, elbow: 126, palm: -50, ...fist }, L: { shrug: 4, push: 4, fwd: 22, out: 34, twist: 16, elbow: 104, ...loose }, footL: { out: 25, fwd: 12, turn: 14, knee: 22 }, footR: { out: 25, fwd: -10, turn: 30, knee: 20 } })],
    ],
  },
  // off the floor, both arms open
  {
    end: 0.74, hz: 5, face: 'joy', hop: [0.13, 0.45, 9],
    keys: [
      [0, pose({ hips: { down: 18, tilt: 17, fwd: -2 }, chest: { bend: 14 }, head: { down: -6 }, arms: { shrug: 3, push: -6, fwd: -22, out: 28, elbow: 44, ...open }, feet: { out: 19, turn: 16, knee: 16 } })],
      [0.11, pose({ hips: { up: 1, tilt: -4, fwd: 3 }, chest: { bend: -10 }, head: { down: -10 }, arms: { ...up, out: 40, ...open }, feet: { out: 17, turn: 14, knee: 8, heel: 30 } })],
      [0.46, pose({ hips: { down: 14, tilt: 11 }, chest: { bend: 4 }, head: { down: -8 }, arms: { ...up, fwd: 116, out: 52, elbow: 56, ...open }, feet: { out: 21, turn: 18, knee: 18 } })],
    ],
  },
  // did you see that? an arm straight at it
  {
    end: 0.72, hz: 5, face: 'laugh',
    keys: [
      [0, pose({ hips: { down: 6, fwd: -8, turn: -24 }, chest: { bend: -4, turn: -20, lean: -6 }, R: { shrug: 12, push: -8, fwd: 40, out: 82, elbow: 118, ...one }, L: { ...ribs, ...loose }, ...ready })],
      [0.12, pose({ hips: { down: 15, fwd: 13, tilt: 17, turn: 18 }, chest: { bend: 4, turn: 20, lean: 5 }, head: { down: -8, tilt: 6 }, R: { shrug: 9, push: 18, fwd: 72, out: 4, elbow: 6, palm: 20, ...one }, L: hip, footL: { out: 20, fwd: -14, turn: 30, knee: 12, heel: 26 }, footR: { out: 19, fwd: 22, turn: 6, knee: 22 } })],
    ],
  },
  // both elbows in, the hips forward, and a little shake of joy
  {
    end: 0.7, hz: 5.2, face: 'joy',
    keys: [
      [0, pose({ hips: { down: 5, fwd: -6, tilt: 15 }, chest: { bend: 12 }, arms: { shrug: 10, push: 14, fwd: 66, out: 24, elbow: 40, palm: 40, ...loose }, ...ready })],
      [0.11, pose({ hips: { down: 12, fwd: 13, tilt: -9 }, chest: { bend: -10 }, head: { down: -16 }, arms: { shrug: 12, push: -14, fwd: -14, out: 28, twist: 4, elbow: 122, palm: 60, ...fist }, footL: { out: 24, fwd: 4, turn: 22, knee: 22, heel: 14 }, footR: { out: 24, fwd: -4, turn: 26, knee: 22, heel: 14 } })],
      [0.36, pose({ hips: { down: 17, fwd: 11, tilt: -4 }, chest: { bend: -2 }, head: { down: -14 }, arms: { shrug: 16, push: -10, fwd: -8, out: 30, twist: 4, elbow: 124, palm: 60, ...fist }, footL: { out: 24, fwd: 4, turn: 22, knee: 24, heel: 10 }, footR: { out: 24, fwd: -4, turn: 26, knee: 24, heel: 10 } })],
    ],
  },
];
/** ouch. It is the Lil Ripper that was hit, and they feel all of it */
export const OW = [
  // thrown back onto the heel, a hand to the head
  {
    end: 0.7, hz: 4.6, face: 'ouch',
    keys: [
      [0, pose({ hips: { down: 6, fwd: -17, tilt: -7, turn: 8, lean: 5 }, chest: { bend: -5, turn: 6, lean: 10 }, head: { down: 4, tilt: 14 }, R: { shrug: 20, fwd: 122, out: 64, twist: 3, elbow: 116, palm: 6, wrist: 12, ...open }, L: { ...aside, fwd: 44, out: 74, elbow: 40 }, footL: { out: 16, fwd: 20, heel: -30, knee: 4 }, footR: { out: 20, fwd: -22, turn: 34, knee: 18 } })],
      [0.3, pose({ hips: { down: 13, fwd: -10, tilt: 7, turn: 4, lean: 3 }, chest: { bend: 13, turn: 4, lean: 8 }, head: { down: 4, tilt: 13 }, R: { shrug: 16, fwd: 122, out: 64, twist: 3, elbow: 116, palm: 6, wrist: 12, ...open }, L: across, footL: { out: 16, fwd: 12, knee: 8 }, footR: { out: 18, fwd: -15, turn: 34, knee: 16 } })],
    ],
  },
  // right in the tummy: folded round it, on the toes
  {
    end: 0.7, hz: 4.8, face: 'ouch',
    keys: [
      [0, pose({ hips: { down: 9, fwd: -19, tilt: 27 }, chest: { bend: 23 }, head: { down: -16, tilt: 6 }, arms: { shrug: 16, push: 12, fwd: 30, out: 12, twist: 46, elbow: 88, ...open }, footL: { out: 11, fwd: 8, turn: -4, knee: -6, heel: 30 }, footR: { out: 11, fwd: -2, turn: 0, knee: -6, heel: 34 } })],
      [0.28, pose({ hips: { down: 20, fwd: -12, tilt: 25, lean: 5 }, chest: { bend: 18, lean: 8 }, head: { down: -13, tilt: 13 }, arms: { shrug: 10, push: 12, fwd: 28, out: 13, twist: 48, elbow: 92, ...open }, footL: { out: 13, fwd: 6, knee: 0, heel: 10 }, footR: { out: 13, fwd: -6, turn: 6, knee: 0, heel: 16 } })],
    ],
  },
  // knocked off one leg, the arms look for something to hold on to
  {
    end: 0.74, hz: 4.6, face: 'wow',
    keys: [
      [0, pose({ hips: { down: 6, fwd: -11, left: 9, tilt: -4, lean: -13 }, chest: { bend: -6, lean: 24, turn: 8 }, head: { down: -4, tilt: 13 }, L: { ...aside, out: 112, elbow: 14 }, R: { ...aside, fwd: 40, out: 70, elbow: 30 }, footL: { out: 8, turn: 8, knee: 10 }, footR: { out: 30, up: 24, fwd: 8, turn: 24, knee: 14, heel: 10 } })],
      [0.3, pose({ hips: { down: 15, fwd: -4, left: -6, tilt: 12, lean: 8 }, chest: { bend: 10, lean: -12 }, head: { tilt: -8, down: -2 }, L: { ...aside, out: 66, elbow: 44 }, R: { ...aside, out: 96, elbow: 26 }, footL: { out: 20, fwd: 6, turn: 14, knee: 12, heel: 18 }, footR: { out: 20, fwd: -4, turn: 24, knee: 20 } })],
    ],
  },
  // both hands on the head, the knees together
  {
    end: 0.74, hz: 4.6, face: 'wow',
    keys: [
      [0, pose({ hips: { down: 3, fwd: -10, tilt: -5 }, chest: { bend: -10, turn: -10 }, head: { down: -8, tilt: -6 }, arms: { ...crown, shrug: 20 }, footL: { out: 13, fwd: 9, heel: -18, turn: 6 }, footR: { out: 14, fwd: -10, turn: 22, knee: 10 } })],
      [0.3, pose({ hips: { down: 18, fwd: -6, tilt: 18, turn: -6 }, chest: { bend: 16, turn: -8 }, head: { down: -4, tilt: -10 }, arms: crown, footL: { out: 14, fwd: 4, turn: -6, knee: -8, heel: 12 }, footR: { out: 14, fwd: -4, turn: -4, knee: -8, heel: 12 } })],
    ],
  },
];
/** it hangs over the edge: no no no no */
export const NEAR = [
  // on the toes, a hand to the head, all of them pulls it back
  {
    end: 0.74, hz: 4.6, face: 'wow',
    keys: [
      [0, pose({ hips: { up: 2, fwd: 11, tilt: 7 }, chest: { bend: -4 }, head: { down: -4 }, L: { shrug: 16, push: 14, fwd: 60, out: 28, twist: 6, elbow: 56, palm: 30, ...open }, R: { shrug: 16, fwd: 122, out: 64, twist: 3, elbow: 116, palm: 6, wrist: 14, ...open }, footL: { out: 14, fwd: 6, turn: 10, heel: 36 }, footR: { out: 14, fwd: -6, turn: 22, heel: 40 } })],
      [0.34, pose({ hips: { down: 19, fwd: -6, tilt: 16 }, chest: { bend: 10 }, L: { shrug: 14, push: -4, fwd: 6, out: 24, twist: 24, elbow: 116, palm: -10, ...fist }, R: { shrug: 14, fwd: 122, out: 64, twist: 3, elbow: 116, palm: 6, wrist: 14, ...open }, footL: { out: 19, fwd: 16, turn: 12, knee: 14, heel: -12 }, footR: { out: 20, fwd: -10, turn: 28, knee: 22 } })],
    ],
  },
  // on a rope that is not there: both hands out, and heave
  {
    end: 0.84, hz: 4.6, face: 'effort',
    keys: [
      [0, pose({ hips: { down: 6, fwd: 11, tilt: 21, turn: -14 }, chest: { bend: 11, turn: -6 }, head: { down: -8 }, L: { shrug: 10, push: 18, fwd: 64, out: 20, elbow: 16, palm: 10, ...loose }, R: { shrug: 10, push: 14, fwd: 58, out: 14, elbow: 34, palm: 10, ...loose }, footL: { out: 16, fwd: 20, turn: 6, knee: 12 }, footR: { out: 18, fwd: -18, turn: 34, knee: 10, heel: 28 } })],
      [0.24, pose({ hips: { down: 23, fwd: -20, tilt: 6, turn: -26, lean: -4 }, chest: { bend: 4, turn: -20, lean: -8 }, head: { down: -8, tilt: 6 }, L: { shrug: 8, push: 8, fwd: 46, out: 44, elbow: 60, palm: 10, ...fist }, R: { shrug: 14, push: -14, fwd: -6, out: 46, twist: 14, elbow: 112, palm: 0, ...fist }, footL: { out: 16, fwd: 30, turn: 4, knee: 4, heel: -24 }, footR: { out: 21, fwd: -22, turn: 48, knee: 28 } })],
    ],
  },
  // on one leg, leaning so far the other way that they nearly go over themselves
  {
    end: 0.8, hz: 4.6, face: 'wow',
    keys: [
      [0, pose({ hips: { down: 4, fwd: -9, left: 8, tilt: -4, lean: -12 }, chest: { bend: -8, lean: 22 }, head: { down: -4, tilt: 14 }, L: { ...aside, out: 78, elbow: 30 }, R: { ...aside, out: 118, elbow: 10 }, footL: { out: 8, turn: 10, knee: 8 }, footR: { out: 28, up: 20, turn: 26, knee: 12 } })],
      [0.24, pose({ hips: { down: 9, fwd: -6, left: 9, tilt: 4, lean: -12 }, chest: { bend: 4, lean: 25 }, head: { down: -4, tilt: 14 }, L: { ...aside, out: 112, elbow: 12 }, R: { ...aside, out: 84, elbow: 26 }, footL: { out: 8, turn: 10, knee: 12 }, footR: { out: 29, up: 12, turn: 26, knee: 14 } })],
      [0.5, pose({ hips: { down: 15, tilt: 16 }, chest: { bend: 12 }, arms: { ...chin, ...loose }, ...ready })],
    ],
  },
];
// ---- those who watch -------------------------------------------------------------------------------------------------------
const lap = { shrug: 3, push: 6, fwd: 32, out: 14, twist: 24, elbow: 40, palm: 40, ...open },
  /** one knee up, the arm across it */
  KNEE = pose({
    hips: { down: 47, fwd: -4, tilt: 12, turn: 8 },
    chest: { bend: 12, turn: -6 },
    L: { shrug: 5, push: 10, fwd: 48, out: 14, twist: 22, elbow: 40, palm: 40, wrist: 10, ...open },
    R: { ...lap, fwd: 14, twist: 26, elbow: 52 },
    footL: { out: 14, fwd: 24, turn: 12, knee: 14 },
    footR: { out: 11, fwd: -36, turn: 6, knee: 6, heel: 72 },
  }),
  HEELS = { hips: { down: 66, fwd: -14, tilt: 13 }, feet: { out: 12, fwd: -34, turn: 4, knee: 14, heel: 76 } },
  /** up off the heels, on both knees: closer to it */
  KNEES = { hips: { down: 45, fwd: 2, tilt: 13 }, feet: { out: 13, fwd: -34, turn: 4, knee: 12, heel: 78 } };
/** ways to sit at the edge. on: where the hands lie */
export const SITS = [
  { at: KNEE, on: { L: 'thighL', R: 'thighR' } },
  { at: pose({ ...HEELS, chest: { bend: 10 }, arms: lap }), on: { L: 'thighL', R: 'thighR' } },
  // chin on the hand, the elbow on the knee
  { at: pose({ hips: { down: 47, fwd: -3, tilt: 17, turn: -8 }, chest: { bend: 20, turn: -8, lean: -6 }, head: { tilt: -9 }, R: { ...chin, fwd: 60, ...claw }, L: { ...lap, fwd: 18, elbow: 46 } }, mirror(KNEE)), on: { L: 'thighL' } },
  // on both knees, hands together: please
  { at: pose({ ...KNEES, chest: { bend: 7 }, arms: { shrug: 9, push: 14, fwd: 46, out: 14, twist: 34, elbow: 114, palm: 0, wrist: 0, curl: 0.4, point: 0.35, thumb: 0.2 } }), on: {} },
  { at: mirror(KNEE), on: { L: 'thighL', R: 'thighR' } },
  // on both knees, one hand on the hip
  { at: pose({ ...KNEES, hips: { down: 45, fwd: 1, left: 5, tilt: 10, lean: -5 }, chest: { bend: 7, lean: 10 }, head: { tilt: 6 }, L: { ...lap, fwd: 22 }, R: hip }), on: { L: 'thighL' } },
  // on the heels, both arms round the tummy
  { at: pose({ ...HEELS, chest: { bend: 16 }, L: across, R: { ...across, fwd: 34, elbow: 90 } }), on: {} },
];
/** and to stand there, when somebody near them already stands as they would */
export const STANDERS = [
  pose({ hips: { left: 6, lean: -6, down: 1 }, chest: { bend: 3, lean: 8 }, head: { tilt: 5 }, L: { ...across, fwd: 32 }, R: { ...chin, ...claw }, footL: { out: 9 }, footR: { out: 18, fwd: 6, turn: 24, knee: 10 } }),
  pose({ hips: { down: 1, tilt: -2 }, chest: { bend: -2 }, L: { shrug: 1, push: 14, fwd: 34, out: 12, twist: 62, elbow: 102, ...loose }, R: { shrug: 1, push: 12, fwd: 28, out: 14, twist: 64, elbow: 108, ...loose }, feet: { out: 17, turn: 16 } }),
  pose({ hips: { left: -5, lean: 5, down: 1 }, chest: { bend: 2, lean: -7 }, arms: hip, footL: { out: 18, fwd: 5, turn: 24, knee: 10 }, footR: { out: 9 } }),
  pose({ hips: { down: 3, fwd: 4, tilt: 6 }, chest: { bend: 8 }, arms: { shrug: 9, push: 14, fwd: 46, out: 14, twist: 34, elbow: 112, ...claw }, feet: { out: 10, turn: 4, heel: 14 } }),
  pose({ hips: { left: 5, lean: -5, down: 1 }, chest: { bend: 1, lean: 8 }, L: hip, R: { shrug: 0, fwd: 6, out: 12, elbow: 20, ...open }, footL: { out: 9 }, footR: { out: 20, fwd: 7, turn: 28, knee: 10, heel: 8 } }),
];
/** a list, and behind it everything in it that has another side */
const sides = (list) => [...list, ...list.filter((r) => !r.even).map((r) => ({ ...r, keys: r.keys.map(([t, p]) => [t, turned(p)]) }))],
  long = (r) => ({ hz: 4.6, back: 0, ...r });
/** a heavy hit: some duck away from it, some could jump right in */
export const FLINCH = sides([
  { end: 0.6, back: 11, face: 'ouch', keys: [[0, half({ chest: { bend: -12, turn: 18, lean: -7 }, head: { down: -4, turn: 14, tilt: 13 }, L: { shrug: 20, push: 12, fwd: 66, out: 34, elbow: 96, palm: 50, wrist: -28, ...flat }, R: { ...ribs, ...claw } })]] },
  { end: 0.85, back: 6, even: true, face: 'wow', keys: [[0, half({ chest: { bend: -12 }, head: { down: -8 }, arms: { ...crown, shrug: 20 } })], [0.3, half({ chest: { bend: 8 }, head: { down: -4, tilt: 7 }, arms: crown })]] },
  { end: 0.75, back: -8, even: true, face: 'laugh', keys: [[0, half({ chest: { bend: 20 }, head: { down: -10 }, arms: { ...chin, shrug: 20, ...fist } })], [0.3, half({ chest: { bend: 13 }, head: { down: -12 }, arms: { ...chin, shrug: 15, elbow: 122, ...fist } })]] },
  { end: 0.8, back: -4, face: 'laugh', keys: [[0, half({ chest: { bend: 2, turn: -16 }, head: { down: -4 }, R: { ...ribs, fwd: 30, out: 60, ...one }, L: { ...lap, elbow: 60 } })], [0.12, half({ chest: { bend: 12, turn: 14, lean: 5 }, head: { down: -10, tilt: 7 }, R: { shrug: 8, push: 18, fwd: 70, out: 8, elbow: 8, palm: 20, ...one }, L: { ...lap, elbow: 46 } })]] },
  { end: 0.7, back: 9, even: true, face: 'wow', keys: [[0, half({ chest: { bend: -15 }, head: { down: -8 }, arms: { ...aside, fwd: 30, out: 96, elbow: 22 } })], [0.26, half({ chest: { bend: -4 }, head: { down: -6 }, arms: { ...aside, fwd: 34, out: 74, elbow: 62 } })]] },
  { end: 0.8, back: 3, face: 'ouch', keys: [[0, half({ chest: { bend: 4, turn: 38, lean: 15 }, head: { down: -2, tilt: 12 }, R: { shrug: 20, push: 14, fwd: 74, out: 6, twist: 20, elbow: 104, palm: 40, wrist: -10, ...flat }, L: across })]] },
  { end: 0.85, back: 2, face: 'glad', keys: [[0, half({ chest: { bend: -6, lean: 7 }, head: { down: -4, tilt: 9 }, R: { shrug: 8, push: 4, fwd: 34, out: 34, elbow: 124, palm: -30, wrist: -34, ...open }, L: lap })], [0.2, half({ chest: { bend: -2, lean: 4 }, head: { tilt: 3 }, R: { shrug: 5, push: 4, fwd: 34, out: 36, elbow: 104, palm: -30, wrist: 40, ...open }, L: lap })], [0.38, half({ chest: { bend: -5, lean: 7 }, head: { down: -4, tilt: 9 }, R: { shrug: 8, push: 4, fwd: 34, out: 34, elbow: 122, palm: -30, wrist: -34, ...open }, L: lap })], [0.56, half({ chest: { bend: -2, lean: 4 }, head: { tilt: 3 }, R: { shrug: 5, push: 4, fwd: 34, out: 36, elbow: 104, palm: -30, wrist: 36, ...open }, L: lap })]] },
  { end: 0.8, back: -7, face: 'eager', keys: [[0, half({ chest: { bend: 20, lean: -10, turn: -8 }, head: { down: -4, tilt: -9 }, R: { shrug: 10, push: 8, fwd: 104, out: 44, twist: 18, elbow: 118, palm: 0, wrist: 6, ...flat }, L: { ...lap, elbow: 48 } })]] },
].map(long));
/** will it, will it not? */
export const GASP = sides([
  // both hands at the cheeks: over the mouth they would hide the face
  { end: 0.95, hz: 4.4, back: -2, on: 'cheek', even: true, face: 'wow', keys: [[0, half({ chest: { bend: -4 }, head: { down: -6 }, arms: { shrug: 14, push: 8, fwd: 85, out: 40, twist: -8, elbow: 136, palm: 30, wrist: -6, ...open } })], [0.22, half({ chest: { bend: 12 }, head: { down: -5, tilt: 6 }, arms: { shrug: 14, push: 8, fwd: 95, out: 34, twist: -6, elbow: 135, palm: 30, wrist: -6, ...open } })]] },
  // stop! one hand out, the other at the heart
  { end: 0.9, back: -6, face: 'wow', keys: [[0, half({ chest: { bend: 3, turn: 12 }, head: { down: -6 }, R: { shrug: 12, push: 18, fwd: 74, out: 16, elbow: 14, palm: 50, wrist: -46, ...flat }, L: { shrug: 8, push: 10, fwd: 34, out: 12, twist: 50, elbow: 116, ...flat } })], [0.3, half({ chest: { bend: 12, turn: 14 }, head: { down: -8, tilt: 6 }, R: { shrug: 14, push: 18, fwd: 68, out: 14, elbow: 26, palm: 50, wrist: -40, ...flat }, L: { shrug: 10, push: 10, fwd: 34, out: 12, twist: 50, elbow: 116, ...flat } })]] },
  // as small as they can, and one look over the fingers
  { end: 1.05, hz: 4.2, back: 6, even: true, face: 'wow', keys: [[0, half({ chest: { bend: 25 }, head: { down: 6 }, arms: { shrug: 23, push: 14, fwd: 74, out: 15, twist: 20, elbow: 130, palm: 24, wrist: -8, ...flat } })], [0.5, half({ chest: { bend: 17 }, head: { down: -9 }, arms: { shrug: 17, push: 14, fwd: 56, out: 14, twist: 24, elbow: 128, palm: 24, wrist: 0, ...flat } })]] },
  { end: 0.95, back: 2, even: true, face: 'aw', keys: [[0, half({ chest: { bend: -8 }, head: { down: -8 }, arms: { ...crown, shrug: 21 } })], [0.34, half({ chest: { bend: 15, lean: 8 }, head: { down: -2, tilt: 10 }, arms: crown })]] },
  // the nails, all of them
  { end: 1, hz: 5, back: -7, even: true, face: 'wow', keys: [[0, half({ chest: { bend: 14 }, head: { down: -4 }, arms: { ...chin, shrug: 18, fwd: 64, elbow: 138, ...claw } })], [0.24, half({ chest: { bend: 18, turn: 5 }, head: { down: -5, tilt: 5 }, arms: { ...chin, shrug: 21, fwd: 66, elbow: 138, ...claw } })], [0.48, half({ chest: { bend: 16, turn: -5 }, head: { down: -5, tilt: -5 }, arms: { ...chin, shrug: 18, fwd: 64, elbow: 138, ...claw } })]] },
  // leans the way it ought to go, one arm shows it
  { end: 0.95, back: 0, face: 'effort', keys: [[0, half({ chest: { bend: 6, lean: 24, turn: 10 }, head: { tilt: 14, down: -4 }, L: { ...aside, fwd: 34, out: 78, elbow: 18 }, R: { shrug: 14, push: 10, fwd: 56, out: 8, twist: 40, elbow: 90, ...open } })]] },
  { end: 0.95, back: 4, face: 'wow', keys: [[0, half({ chest: { bend: -4, turn: -8 }, head: { down: -6, tilt: -6 }, R: { ...crown, shrug: 20 }, L: { ...across, shrug: 10 } })], [0.3, half({ chest: { bend: 12, turn: -8 }, head: { down: -4, tilt: -9 }, R: crown, L: across })]] },
  { end: 0.9, back: -5, face: 'wow', keys: [[0, half({ chest: { bend: 11, turn: 16 }, head: { down: -8, tilt: 5 }, R: { shrug: 10, push: 18, fwd: 70, out: 8, elbow: 6, palm: 20, ...one }, L: { ...chin, shrug: 14, ...claw } })]] },
].map(long));
/** theirs did it */
const NEXT = { ...ribs, ...fist }, // the fist beside the chest, ready to go up
  UP = { ...up, ...fist };
export const CLAIM = sides([
  // a fist for it, twice
  { end: 0.78, back: -3, face: 'joy', keys: [[0, half({ chest: { bend: 8, turn: -10 }, head: { down: -4 }, R: NEXT, L: lap })], [0.1, half({ chest: { bend: -9, turn: 10, lean: 7 }, head: { down: -10, tilt: 7 }, R: UP, L: lap })], [0.34, half({ chest: { bend: 3, turn: 2 }, head: { down: -7 }, R: { ...UP, fwd: 96, elbow: 96 }, L: lap })], [0.44, half({ chest: { bend: -8, turn: 10, lean: 7 }, head: { down: -10, tilt: 7 }, R: UP, L: lap })]] },
  { end: 1.1, back: -2, even: true, clap: 0.2, face: 'joy', keys: [[0, half({ chest: { bend: 5 }, head: { down: -8, tilt: 5 }, arms: { shrug: 6, push: 10, fwd: 52, out: 18, twist: 16, elbow: 82, ...flat } })]] },
  // both arms wide open
  { end: 0.85, back: -4, even: true, face: 'joy', keys: [[0, half({ chest: { bend: 11 }, head: { down: -4 }, arms: { ...ribs, ...open } })], [0.11, half({ chest: { bend: -12 }, head: { down: -12 }, arms: { ...up, fwd: 130, out: 54, elbow: 12, ...open } })], [0.46, half({ chest: { bend: -8 }, head: { down: -11, tilt: 7 }, arms: { ...up, fwd: 118, out: 58, elbow: 30, ...open } })]] },
  // go! through both hands
  { end: 0.95, back: -5, even: true, face: 'laugh', keys: [[0, half({ chest: { bend: -6 }, head: { down: -4 }, arms: { ...ribs, ...open } })], [0.12, half({ chest: { bend: 14 }, head: { down: -13 }, arms: { shrug: 9, push: 12, fwd: 62, out: 36, twist: 18, elbow: 124, palm: 0, wrist: 4, ...open } })]] },
  // that is the one
  { end: 0.9, back: -3, face: 'glad', keys: [[0, half({ chest: { bend: 5, turn: -10 }, head: { down: -4 }, R: { ...ribs, ...one }, L: hip })], [0.12, half({ chest: { bend: -5, turn: 6, lean: 10 }, head: { down: -9, tilt: 10 }, R: { ...up, fwd: 134, out: 40, elbow: 34, ...one }, L: hip })], [0.5, half({ chest: { bend: 4, turn: 12, lean: 5 }, head: { down: -8, tilt: 5 }, R: { shrug: 8, push: 16, fwd: 72, out: 10, elbow: 14, palm: 20, ...one }, L: hip })]] },
  // all of it stays inside, and nearly bursts
  { end: 0.95, hz: 5, back: -2, even: true, face: 'joy', keys: [[0, half({ chest: { bend: 16 }, head: { down: -12 }, arms: { ...chin, shrug: 22, out: 20, ...fist } })], [0.2, half({ chest: { bend: 11, lean: 5 }, head: { down: -14, tilt: 8 }, arms: { ...chin, shrug: 16, out: 22, ...fist } })], [0.4, half({ chest: { bend: 15, lean: -5 }, head: { down: -13, tilt: -8 }, arms: { ...chin, shrug: 22, out: 20, ...fist } })]] },
  // boom: the arm comes down with it
  { end: 0.8, back: 0, face: 'laugh', keys: [[0, half({ chest: { bend: -9, turn: -14, lean: 6 }, head: { down: -8 }, R: { ...up, fwd: 128, elbow: 60, ...flat }, L: lap })], [0.17, half({ chest: { bend: 19, turn: 12, lean: -5 }, head: { down: -14, tilt: 6 }, R: { shrug: 0, push: 14, fwd: 48, out: 12, elbow: 34, palm: 40, ...flat }, L: lap })]] },
  { end: 0.9, back: 3, face: 'joy', keys: [[0, half({ chest: { bend: -5, turn: 10, lean: 9 }, head: { down: -8, tilt: 9, turn: -8 }, R: { shrug: 12, push: -4, fwd: 8, out: 92, twist: -84, elbow: 100, palm: -20, wrist: 20, ...fist }, L: { ...lap, elbow: 60 } })]] },
].map(long));
/** crown to crown: nobody breathes. They stay like that until it is over */
export const HOLD = sides([
  { even: true, keys: [[0, half({ chest: { bend: 22 }, head: { down: -6 }, arms: { ...chin, shrug: 18, elbow: 130, ...fist } })]] },
  { keys: [[0, half({ chest: { bend: 15, turn: 6 }, head: { down: -5, tilt: 6 }, R: { ...chin, shrug: 16, ...claw }, L: across })]] },
  { even: true, keys: [[0, half({ chest: { bend: 11 }, head: { down: -5 }, arms: crown })]] },
  { on: 'lap', even: true, keys: [[0, half({ chest: { bend: 31 }, head: { down: -13 }, arms: { ...lap, shrug: 16, elbow: 30 } })]] },
  { on: 'cheek', even: true, keys: [[0, half({ chest: { bend: 16 }, head: { down: -5 }, arms: { shrug: 14, push: 8, fwd: 95, out: 34, twist: -6, elbow: 135, palm: 30, wrist: -6, ...open } })]] },
  { keys: [[0, half({ chest: { bend: 17, turn: -8 }, head: { down: -7, tilt: -5 }, R: { shrug: 16, push: 10, fwd: 42, out: 28, twist: 10, elbow: 122, ...fist }, L: { ...lap, elbow: 44 } })]] },
  { keys: [[0, half({ chest: { bend: 8, turn: 24, lean: 9 }, head: { down: -4, tilt: 9 }, R: { shrug: 20, push: 14, fwd: 64, out: 8, twist: 24, elbow: 118, palm: 40, ...flat }, L: across })]] },
]);
/** the next one wins, and nobody is quiet any more: two poses, one on the beat and one off it. n: beats a second */
const wild = (n, on, off, more) => ({ n, keys: [[0, half(on)], [1, half(off)]], ...more }),
  calm = { ...ribs, ...loose };
export const WILD = sides([
  wild(1.7, { chest: { bend: -7, lean: 8 }, R: UP, L: calm }, { chest: { bend: 5, lean: -8 }, L: UP, R: calm }),
  wild(1.5, { chest: { bend: -10 }, arms: { ...up, out: 42, ...open } }, { chest: { bend: 9 }, arms: { ...ribs, ...open } }, { even: true }),
  wild(1.9, { chest: { bend: 7 }, head: { down: -10 }, arms: { shrug: 9, push: 12, fwd: 62, out: 36, twist: 18, elbow: 124, wrist: 4, ...open } }, { chest: { bend: -6 }, head: { down: -8 }, arms: { ...up, fwd: 112, out: 56, elbow: 52, ...open } }, { even: true }),
  wild(1.35, { chest: { bend: -6, turn: 10, lean: 9 }, R: { ...up, fwd: 142, out: 34, elbow: 20, ...one }, L: hip }, { chest: { bend: 9, turn: 14 }, R: { shrug: 8, push: 16, fwd: 70, out: 10, elbow: 18, ...one }, L: hip }),
  wild(2.1, { chest: { bend: 15, lean: 7 }, head: { down: -12, tilt: 8 }, arms: { ...chin, shrug: 21, ...fist } }, { chest: { bend: 9, lean: -7 }, head: { down: -12, tilt: -8 }, arms: { ...chin, shrug: 13, ...fist } }, { even: true }),
  wild(1.25, { chest: { bend: 11 }, arms: crown }, { chest: { bend: -8 }, arms: { ...up, fwd: 126, out: 52, elbow: 34, ...open } }, { even: true }),
  wild(1.6, { chest: { bend: -7, lean: 15 }, head: { tilt: 9 }, L: { ...up, out: 44, ...open }, R: { ...aside, out: 78 } }, { chest: { bend: 0, lean: -13 }, head: { tilt: -8 }, L: { ...up, fwd: 110, out: 62, elbow: 34, ...open }, R: { ...aside, out: 58, elbow: 60 } }),
]);
/** off the floor: down into the knees, up with everything, and the knees take it again. load: some are quicker than others */
export const LOAD = pose({
    hips: { down: 24, tilt: 20, fwd: -5 },
    chest: { bend: 16 },
    head: { down: -8 },
    arms: { shrug: 4, push: -10, fwd: -40, out: 24, twist: 10, elbow: 34, palm: 10, ...loose },
    feet: { out: 17, turn: 16, knee: 18 },
  }),
  /** the feet are still down: up onto the toes, the arms already on their way */
  DRIVE = pose({
    hips: { down: 9, tilt: 10, fwd: 2 },
    chest: { bend: 0 },
    head: { down: -8 },
    arms: { shrug: 8, push: 4, fwd: 52, out: 24, twist: 6, elbow: 74, palm: -10, ...loose },
    feet: { out: 15, turn: 14, knee: 14, heel: 34 },
  });
const jump = (load, high, air, land, more = {}) => ({
  load, high,
  air: pose({ hips: { up: 2, tilt: -6, fwd: 3 }, chest: { bend: -11 }, head: { down: -8 }, feet: { out: 14, turn: 12, knee: 8, heel: 34 }, ...air }),
  land: pose({ hips: { down: 17, tilt: 11, fwd: -2 }, chest: { bend: 6 }, head: { down: -8 }, feet: { out: 20, turn: 18, knee: 18 }, ...land }),
  ...more,
});
export const LEAPS = [
  jump(0.26, 17, { arms: { ...up, out: 36, ...open } }, { arms: { ...up, fwd: 124, out: 44, elbow: 46, ...open } }),
  // one fist first
  jump(0.22, 15, { chest: { bend: -8, turn: 14, lean: 8 }, R: UP, L: { ...ribs, fwd: 0, ...fist }, footL: { out: 12, up: 9, fwd: 10, knee: 10, heel: 10 }, footR: { out: 13, fwd: -6, heel: 46 } }, { R: { ...UP, fwd: 112, elbow: 70 }, L: { ...ribs, ...fist } }),
  // all four of them away from the middle
  jump(0.3, 20, { chest: { bend: -12 }, arms: { ...up, fwd: 100, out: 74, elbow: 4, ...flat }, feet: { out: 33, turn: 24, heel: 24 } }, { arms: { ...aside, out: 88 } }),
  // knees up, fists in
  jump(0.24, 19, { hips: { down: 9, tilt: 10 }, chest: { bend: 8 }, head: { down: -12 }, arms: { ...ribs, shrug: 14, ...fist }, feet: { out: 11, up: 12, knee: 12, heel: 40 } }, { arms: { ...ribs, shrug: 8, ...fist } }),
  // hardly off the floor, but the arms
  jump(0.34, 5, { hips: { up: 1, left: 5, lean: -5 }, chest: { bend: -9, lean: 13 }, head: { down: -10, tilt: 9 }, L: { ...up, out: 40, ...open }, R: { ...aside, out: 100, elbow: 12 }, footL: { out: 10, heel: 20 }, footR: { out: 20, turn: 26, knee: 10, heel: 36 } }, { hips: { left: 5, lean: -5, down: 7 }, chest: { bend: 0, lean: 11 }, L: { ...up, fwd: 128, elbow: 36, ...open }, R: { ...aside, elbow: 50 } }),
];
/** on their feet and beside themselves */
export const STANDS = pose({
  hips: { down: 8, fwd: 1, tilt: 9 },
  chest: { bend: 3 },
  head: { down: -6 },
  arms: calm,
  feet: { out: 18, turn: 18, knee: 12 },
});
/** the arm that goes round whoever is beside them */
export const GRAB = { shrug: 8, push: 10, fwd: 42, out: 66, twist: 10, elbow: 34, palm: 20, curl: 0.5, point: 0.45 };
