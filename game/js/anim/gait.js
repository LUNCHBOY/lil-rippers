// How people get about on two feet, as numbers: a walk, a jog, a run and a sprint, and everything in between by speed.
//
// One stride is phase 0..1. The left foot lands at 0, the right at 0.5. Phase is driven by the distance covered, never by the clock,
// so feet cannot skate. What each foot does on the ground follows from that; only its way through the air is drawn here.
import { C, NC, STAND } from './pose.js';
import { TAU, clamp, ease, lerp } from './math.js';
/*
  stride   metres in a full stride (two steps)
  duty     part of the stride a foot spends on the ground
  lead     how far ahead of the hips it lands, metres (ball of the foot)
  wide     how far from the middle line, metres
  land     angle of the foot as it lands (minus: heel first), off: when the heel starts to leave (part of the stance), peel: its angle
           when the toes leave
  swing    the way through the air: [part of the swing, metres ahead of the hips, height, angle of the foot]. The ends come from above
*/
const GAITS = [
  {
    // at ease: small quick steps, a knee that lifts a little too much
    at: 1.2,
    k: 0,
    stride: 1.1,
    duty: 0.6,
    lead: 0.35,
    wide: 0.062,
    land: -14,
    off: 0.4,
    peel: 62,
    swing: [
      [0.22, -0.22, 0.1, 66],
      [0.46, 0.05, 0.095, 34],
      [0.7, 0.32, 0.095, -8],
      [0.88, 0.43, 0.05, -24],
    ],
  },
  {
    // somewhere to be: still a walk, one foot always on the ground
    at: 2.35,
    k: 0.5,
    stride: 1.36,
    duty: 0.56,
    lead: 0.36,
    wide: 0.05,
    land: -14,
    off: 0.36,
    peel: 58,
    swing: [
      [0.22, -0.27, 0.155, 76],
      [0.46, 0.04, 0.17, 42],
      [0.7, 0.36, 0.15, -4],
      [0.88, 0.46, 0.075, -26],
    ],
  },
  {
    at: 3.3,
    k: 1,
    stride: 2.05,
    duty: 0.35,
    lead: 0.33,
    wide: 0.048,
    land: -5,
    off: 0.34,
    peel: 60,
    swing: [
      [0.22, -0.46, 0.22, 86],
      [0.46, -0.08, 0.27, 60],
      [0.7, 0.31, 0.21, 12],
      [0.88, 0.43, 0.09, -8],
    ],
  },
  {
    at: 6.2,
    k: 2,
    stride: 3.36,
    duty: 0.2,
    lead: 0.34,
    wide: 0.036,
    land: 2,
    off: 0.26,
    peel: 64,
    swing: [
      [0.2, -0.55, 0.31, 94],
      [0.44, -0.13, 0.4, 76],
      [0.68, 0.38, 0.37, 26],
      [0.87, 0.5, 0.15, 0],
    ],
  },
  {
    at: 9.5,
    k: 3,
    stride: 4.45,
    duty: 0.157,
    lead: 0.31,
    wide: 0.026,
    land: 8,
    off: 0.1,
    peel: 68,
    swing: [
      [0.2, -0.58, 0.37, 98],
      [0.43, -0.1, 0.46, 86],
      [0.67, 0.4, 0.44, 34],
      [0.87, 0.5, 0.2, 6],
    ],
  },
];
const NUM = ['stride', 'duty', 'lead', 'wide', 'land', 'off', 'peel'];
/*
  A run that is not a sprint. By leg length a small body runs at the speed a tall one sprints at, so speed alone made every run look flat out:
  knees up at the hips and next to nothing left for the sprint. `easy` says it is only a run (animator.js). Then the knees stay well below the
  hips, because the foot comes through lower, and the arms swing wider instead. The steps, their length and their time stay what they are
*/
const LOW = [0.28, 0.29, 0.21, 0.1]; // the foot comes no higher than this, metres, at each of the four points of its way through the air
/** the gait for a speed, blended into o. easy 0..1: a run, not a sprint. Allocates once */
export function gaitAt(o, v, easy = 0) {
  o.leap ||= leap;
  o.raise ||= raise;
  o.short ||= short;
  o.swing ||= Array.from({ length: 6 }, () => new Float64Array(4));
  o.slope ||= Array.from({ length: 6 }, () => new Float64Array(4));
  let i = 0;
  while (i < GAITS.length - 2 && v > GAITS[i + 1].at) i++;
  const a = GAITS[i],
    b = GAITS[i + 1],
    k = clamp((v - a.at) / (b.at - a.at)),
    slow = v < a.at && i === 0 ? clamp(v / a.at) : 1, // a stroll is a walk with smaller steps
    q = lerp(0.36, 1, slow);
  for (const n of NUM) o[n] = lerp(a[n], b[n], k);
  o.stride *= q;
  o.lead *= q;
  o.land *= q;
  o.peel *= lerp(0.6, 1, slow);
  o.duty = lerp(0.68, o.duty, slow);
  o.wide = lerp(0.085, o.wide, slow);
  o.k = lerp(a.k, b.k, k); // 0 a stroll, 0.5 a walk, 1 a jog, 2 a run, 3 a sprint
  o.i = i;
  o.t = k;
  o.slow = slow;
  o.easy = easy * ease(0.55, 1.5, o.k);
  shape(o, a, b, k, q);
  return o;
}
/** k times the stride, all of it in the air: the foot stays on the ground for as many metres as before */
function leap(k) {
  const was = (1 - this.duty) * this.stride;
  this.duty /= k;
  this.stride *= k;
  const air = (1 - this.duty) * this.stride;
  for (const n of [0, 5]) this.slope[n][1] *= air / was;
}
/** a smaller stride, on the ground and in the air alike: the first ones of somebody who sets off */
function short(k) {
  this.stride *= k;
  this.lead *= k;
  for (let n = 0; n < 6; n++) {
    this.swing[n][1] *= k;
    this.slope[n][1] *= k;
  }
}
/** feet carried k times as high */
function raise(k) {
  for (let n = 0; n < 6; n++) {
    this.swing[n][2] *= k;
    this.slope[n][2] *= k;
  }
}
function shape(o, a, b, k, q) {
  const S = o.swing,
    M = o.slope,
    back = o.lead - o.duty * o.stride,
    air = (1 - o.duty) * o.stride;
  S[0][0] = 0;
  S[0][1] = back;
  S[0][2] = 0;
  S[0][3] = o.peel;
  for (let n = 0; n < 4; n++)
    for (let c = 0; c < 4; c++) S[n + 1][c] = lerp(a.swing[n][c], b.swing[n][c], k) * (c === 1 || c === 2 ? q : 1);
  if (o.easy > 0) for (let n = 0; n < 4; n++) S[n + 1][2] = lerp(S[n + 1][2], Math.min(S[n + 1][2], LOW[n]), o.easy);
  S[5][0] = 1;
  S[5][1] = o.lead;
  S[5][2] = 0;
  S[5][3] = o.land;
  for (let n = 1; n < 5; n++)
    for (let c = 1; c < 4; c++) {
      const h0 = S[n][0] - S[n - 1][0],
        h1 = S[n + 1][0] - S[n][0],
        d0 = (S[n][c] - S[n - 1][c]) / h0,
        d1 = (S[n + 1][c] - S[n][c]) / h1;
      M[n][c] = (d0 * h1 + d1 * h0) / (h0 + h1);
    }
  // leaving and landing the foot stands still on the ground, which seen from the hips is moving back at full speed
  M[0][1] = -air;
  M[5][1] = -air;
  M[0][2] = (S[1][2] / S[1][0]) * 0.55;
  M[5][2] = (-S[4][2] / (1 - S[4][0])) * 0.55;
  M[0][3] = ((S[1][3] - S[0][3]) / S[1][0]) * 1.5;
  M[5][3] = (S[5][3] - S[4][3]) / (1 - S[4][0]);
}
/** where a foot in the air is, u 0..1. out: [metres ahead of the hips, height, angle in degrees] */
export function swingAt(out, g, u) {
  const S = g.swing,
    M = g.slope;
  let n = 0;
  while (n < 4 && u > S[n + 1][0]) n++;
  const h = S[n + 1][0] - S[n][0],
    s = (u - S[n][0]) / h,
    s2 = s * s,
    s3 = s2 * s;
  for (let c = 1; c < 4; c++)
    out[c - 1] =
      S[n][c] * (2 * s3 - 3 * s2 + 1) +
      M[n][c] * h * (s3 - 2 * s2 + s) +
      S[n + 1][c] * (3 * s2 - 2 * s3) +
      M[n + 1][c] * h * (s3 - s2);
  return out;
}
/** angle of a foot on the ground, q 0..1 through its stance */
export function stanceAngle(g, q) {
  const down = 0.16;
  if (q < down) {
    const u = 1 - q / down;
    return g.land * u * u;
  }
  if (q < g.off) return 0;
  const u = (q - g.off) / (1 - g.off);
  return g.peel * u * u * (0.55 + 0.45 * u);
}
/*
  The body, per gait: [steady, size, when] for things that happen once a stride (left and right opposite), and twice-a-stride things
  marked 2. `when` is the phase at which the left side is at its most. Centimetres and degrees.
*/
const BODY = [
  {
    // the body goes up over a stiff leg and drops onto the next one: highest halfway through the stance
    up: [-1.6, 2.6, 0.3],
    side: [3, 0.3],
    hipTurn: [10, 0.5],
    drop: [6.4, 0.17],
    tilt: [3, 1.6, 0.05],
    bend: [2, 1.6, 0.1],
    ribs: [22, 0.54], // chest against hips
    ribLean: [8, 0.18],
    arm: [-2, 25, 0.53],
    out: [11, 2],
    twist: [9, 5],
    elbow: [20, 13, 0.62],
    hand: [4, 13, 0.7],
    shrug: [0, 1.4],
    head: [0, 1.6, 0.4],
    curl: 0.36,
  },
  {
    up: [-1.6, 4, 0.3],
    side: [2.6, 0.28],
    hipTurn: [13, 0.5],
    drop: [7.4, 0.16],
    tilt: [4.5, 2, 0.06],
    bend: [1.5, 2.4, 0.1],
    ribs: [29, 0.53],
    ribLean: [8.4, 0.16],
    arm: [-2, 33, 0.52],
    out: [12, 3],
    twist: [12, 7],
    elbow: [25, 16, 0.61],
    hand: [4, 15, 0.69],
    shrug: [1, 2],
    head: [0, 2, 0.38],
    curl: 0.4,
  },
  {
    // jog: a bouncing ball, lowest halfway through the stance
    up: [-4.6, 5.2, 0.42],
    side: [1.6, 0.2],
    hipTurn: [11, 0.49],
    drop: [6, 0.12],
    tilt: [11, 2.6, 0.14],
    bend: [6, 3.6, 0.17],
    ribs: [28, 0.52],
    ribLean: [7, 0.13],
    arm: [2, 36, 0.52],
    out: [14, 4],
    twist: [20, 10],
    elbow: [80, 12, 0.57],
    hand: [4, 13, 0.65],
    shrug: [2, 3],
    head: [0, 2.6, 0.26],
    curl: 0.6,
  },
  {
    up: [-5, 5.3, 0.37],
    side: [1.1, 0.13],
    hipTurn: [15, 0.48],
    drop: [6.4, 0.09],
    tilt: [19, 3, 0.1],
    bend: [8, 4, 0.13],
    ribs: [38, 0.5],
    ribLean: [7, 0.1],
    arm: [7, 47, 0.5],
    out: [13, 6],
    twist: [22, 14],
    elbow: [86, 14, 0.54],
    hand: [2, 14, 0.62],
    shrug: [4, 5],
    head: [0, 2.4, 0.2],
    curl: 0.7,
  },
  {
    // flat out: one line from the toes that push to the crown of the head
    up: [-5.6, 5.8, 0.345],
    side: [0.8, 0.1],
    hipTurn: [17, 0.47],
    drop: [6.4, 0.08],
    tilt: [28, 2.6, 0.08],
    bend: [9, 3.4, 0.1],
    ribs: [42, 0.49],
    ribLean: [7, 0.09],
    arm: [6, 50, 0.49],
    out: [12, 7],
    twist: [18, 14],
    elbow: [80, 14, 0.53],
    hand: [0, 14, 0.6],
    shrug: [5, 6],
    head: [2, 1.8, 0.18],
    curl: 0.4,
  },
];
/** fingers of everybody but the baby, per gait: the faster, the flatter, like a sprinter's */
const FINGERS = [0.36, 0.4, 0.26, 0.15, 0.1];
let I = 0,
  U = 0;
const at = (n, j) => lerp(BODY[I][n][j], BODY[I + 1][n][j], U);
const once = (ph, when) => Math.cos(TAU * (ph - when)),
  twice = (ph, when) => Math.cos(2 * TAU * (ph - when));
const { hips: H, chest: B, head: K } = C;
/** the whole body at phase ph of gait g, written into o. s: how somebody moves { bounce, sway, arms, twist } */
export function bodyAt(o, g, ph, s, size = 1) {
  const k = g.k,
    z = g.slow * size;
  I = g.i;
  U = g.t;
  o.set(STAND);
  o[H.up] = at('up', 0) * z + STAND[H.up] * (1 - z) + at('up', 1) * twice(ph, at('up', 2)) * z * s.bounce;
  o[H.left] = at('side', 0) * once(ph, at('side', 1)) * s.sway;
  // the hip goes forward with the leg that reaches: left leg out in front at 0, so the hips are turned to the right then
  o[H.turn] = at('hipTurn', 0) * once(ph, at('hipTurn', 1)) * z * s.twist;
  o[H.lean] = -at('drop', 0) * once(ph, at('drop', 1)) * z * s.sway;
  o[H.tilt] = at('tilt', 0) + at('tilt', 1) * twice(ph, at('tilt', 2)) * z;
  o[B.bend] = at('bend', 0) + at('bend', 1) * twice(ph, at('bend', 2)) * z;
  o[B.turn] = -at('ribs', 0) * once(ph, at('ribs', 1)) * z * s.twist;
  o[B.lean] = at('ribLean', 0) * once(ph, at('ribLean', 1)) * z * s.sway;
  o[K.down] = at('head', 0) + at('head', 1) * twice(ph, at('head', 2)) * z;
  o[K.tilt] = -0.35 * o[H.lean];
  o[K.turn] = 0;
  for (let n = 0; n < 2; n++) {
    const P = n ? C.R : C.L,
      f = ph + n * 0.5,
      sw = once(f, at('arm', 2)), // 1: this arm is furthest forward
      a = s.arms * z,
      w = g.easy * (1 - 0.6 * (s.young || 0)); // small ones have their hands in their face soon enough
    o[P.fwd] = at('arm', 0) * z + at('arm', 1) * sw * a + w * (3 + 9 * sw) * z;
    o[P.out] = at('out', 0) - at('out', 1) * sw * a;
    o[P.twist] = at('twist', 0) + at('twist', 1) * sw * a - w * (4 + 10 * sw) * z; // the hand in front stays on its own side
    o[P.elbow] = at('elbow', 0) + (at('elbow', 1) * a + 9 * w * z) * once(f, at('elbow', 2));
    o[P.wrist] = at('hand', 0) - at('hand', 1) * once(f, at('hand', 2)) * a;
    o[P.shrug] = at('shrug', 0) - at('shrug', 1) * sw * a;
    o[P.push] = 7 * sw * a * Math.min(1, k * 0.6 + 0.3);
    o[P.palm] = 14 + 10 * Math.min(1, k);
    const c = lerp(BODY[I].curl, BODY[I + 1].curl, U);
    o[P.curl] = c;
    o[P.point] = c * 0.8;
    o[P.thumb] = c * 0.9;
    if (s.tot) continue;
    // the palm looks at the body all the way, thumb first: turned down, a hand hangs from its arm like a claw. The wrist only gives a little, and the fingers close a little as the arm comes up
    const b = Math.min(1.2, a),
      c_ = lerp(FINGERS[I], FINGERS[I + 1], U) + 0.06 * once(f, at('arm', 2) + 0.15) * b;
    o[P.palm] = -12 - lerp(14, 0, Math.min(1, k)) * sw * b;
    o[P.wrist] = at('hand', 0) - 0.55 * at('hand', 1) * once(f, at('hand', 2)) * Math.min(1, a);
    o[P.curl] = c_;
    o[P.point] = c_ * 0.8;
    o[P.thumb] = c_ * 0.9;
  }
  return o;
}
export { NC };
