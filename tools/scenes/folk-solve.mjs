// Works out the arms of the key poses in game/js/rip/folk/poses.js and writes that file. No page needed:
//   node tools/scenes/folk-solve.mjs              all of them, then prettier over poses.js
//   node tools/scenes/folk-solve.mjs FOLD,CHIN    only a try: what is off, nothing is written
// SPEC says for each pose the body in the words of anim/pose.js (base) and where the palms belong in metres on the 1.68 m body: at, which way
// the palm looks (palm), where the elbow should be (el), the fingers. "both" is the left one, the right one mirrors it.
import { writeFileSync } from 'node:fs';
import { Rig } from '../../game/js/anim/rig.js';
import { pose, C } from '../../game/js/anim/pose.js';
import { qrot } from '../../game/js/anim/math.js';
let seed = 7;
/** always the same numbers, so that the same points give the same arms */
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const rig = new Rig();
const K = ['fwd', 'out', 'twist', 'elbow', 'palm', 'wrist'],
  LO = [-55, -10, -75, 12, -85, -45],
  HI = [172, 95, 95, 140, 85, 60],
  REST = [20, 12, 14, 60, 10, 4],
  WG = [0.004, 0.02, 0.012, 0.002, 0.012, 0.03];
function solve(o, side, { at, palm, el }) {
  const g = rig.arms[side === 'L' ? 0 : 1],
    P = C[side];
  rig.trunk(o);
  const cost = (v) => {
    K.forEach((k, i) => (o[P[k]] = v[i]));
    rig.armPose(g, o);
    const q = rig.handAt([0, 0, 0], g, 'palm');
    let c = ((q[0] - at[0]) ** 2 + (q[1] - at[1]) ** 2 + (q[2] - at[2]) ** 2) * 40000;
    if (palm) {
      const n = qrot([0, 0, 0], rig.wq[g.c], g.palm),
        l = Math.hypot(...palm);
      c += (1 - (n[0] * palm[0] + n[1] * palm[1] + n[2] * palm[2]) / l) * 25;
    }
    v.forEach((x, i) => {
      c += ((x - REST[i]) / 10) ** 2 * WG[i] * 10;
      if (x < LO[i]) c += (LO[i] - x) ** 2;
      if (x > HI[i]) c += (x - HI[i]) ** 2;
    });
    if (el) {
      const q = rig.wp[g.b];
      c += ((q[0] - el[0]) ** 2 + (q[1] - el[1]) ** 2 + (q[2] - el[2]) ** 2) * 900;
    }
    const e = rig.wp[g.b],
      x = Math.abs(e[0]);
    if (x < 0.15 && e[2] < 0.12) c += (0.15 - x) * 400;
    return c;
  };
  let best = null,
    bc = 1e9;
  for (let r = 0; r < 14; r++) {
    let v = REST.map((x, i) => (r ? LO[i] + (HI[i] - LO[i]) * rnd() * 0.8 + 5 : x)),
      c = cost(v),
      s = 30;
    for (let n = 0; n < 2600; n++) {
      const u = v.map((x) => x + (rnd() - 0.5) * s * (rnd() < 0.4 ? 1 : 0.15)),
        d = cost(u);
      if (d < c) (v = u), (c = d);
      s = Math.max(0.6, s * 0.9977);
    }
    if (c < bc) (bc = c), (best = v);
  }
  cost(best);
  const q = rig.handAt([0, 0, 0], g, 'palm'),
    e = rig.wp[g.b];
  return {
    v: best.map((x) => Math.round(x)),
    off: Math.hypot(q[0] - at[0], q[1] - at[1], q[2] - at[2]),
    elbow: [...e].map((x) => +x.toFixed(2)),
    c: bc,
  };
}

const EV = { feet: { out: 9.5, turn: 11 } },
  WR = {
    hips: { left: -4, lean: 2, turn: 3 },
    footL: { out: 11, fwd: 4, turn: 16, knee: 9 },
    footR: { out: 9, fwd: 0, turn: 11 },
  },
  WL = {
    hips: { left: 4, lean: -2, turn: -3 },
    footL: { out: 9, fwd: 0, turn: 11 },
    footR: { out: 11, fwd: 4, turn: 16, knee: 9 },
  },
  up = (a, b) => {
    const o = {};
    for (const s of [a, b]) for (const k in s) o[k] = { ...o[k], ...s[k] };
    return o;
  },
  SIT = { hips: { up: -45, fwd: -45 }, feet: { out: 10, fwd: 2, turn: 8 } },
  fist = { curl: 0.8, point: 0.8, thumb: 0.5 },
  soft = { curl: 0.3, point: 0.25, thumb: 0.2 },
  open = { curl: 0.08, point: 0.05, thumb: 0.1 },
  grip = { curl: 0.85, point: 0.85, thumb: 0.7 };
const foldL = { at: [-0.13, 1.16, 0.13], palm: [0.2, 0, -1], el: [0.21, 1.08, 0.12], ...soft },
  foldR = { at: [0.12, 1.12, 0.19], palm: [-0.2, 0, -1], el: [-0.21, 1.08, 0.13], ...soft };
const SPEC = {
  PEEK: {
    base: up(EV, { hips: { tilt: 16, fwd: -6 }, chest: { bend: 12 }, head: { down: 8 } }),
    both: { at: [0.035, 1.0, -0.19], palm: [0, 0.2, -1], el: [0.22, 1.15, -0.15], ...soft },
  },
  KNEES: {
    base: up(EV, { hips: { down: 8, tilt: 26, fwd: -15 }, chest: { bend: 14 }, head: { down: 6 }, feet: { out: 13 } }),
    both: { at: [0.15, 0.64, 0.07], palm: [0, -0.6, -1], ...soft },
  },
  CHIN: {
    base: up(WR, { chest: { lean: -2, turn: -3 }, head: { tilt: 4 } }),
    R: { at: [-0.03, 1.29, 0.12], palm: [0, 0.3, -1], curl: 0.7, point: 0.45, thumb: 0.3 },
    L: { at: [-0.13, 1.12, 0.16], palm: [0, 1, -0.4], ...soft },
  },
  FOLD: { base: up(WL, { chest: { lean: 2, turn: 3 } }), L: foldL, R: foldR },
  FOLD2: { base: up(WR, { chest: { lean: -2, turn: -3 } }), L: foldL, R: foldR },
  LEAN: {
    base: {
      hips: { down: 6, fwd: -28, tilt: -3 },
      chest: { bend: 3 },
      head: { down: -2 },
      footL: { fwd: -1, out: 8, turn: 10 },
      footR: { fwd: 6, out: -2, turn: 14 },
    },
    L: { at: [-0.13, 1.11, -0.13], palm: [0.2, 0, -1], el: [0.21, 1.03, -0.16], ...soft },
    R: { at: [0.12, 1.07, -0.07], palm: [-0.2, 0, -1], el: [-0.21, 1.03, -0.15], ...soft },
  },
  BEHIND: {
    base: up(WR, { chest: { bend: -2, lean: -2, turn: -3 } }),
    both: { at: [0.03, 0.97, -0.15], palm: [0, 0, -1], el: [0.21, 1.08, -0.14], ...soft },
  },
  AKIMBO: {
    base: up(WL, { chest: { lean: 2, turn: 3 } }),
    R: {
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
    },
  },
  CLAP1: { base: up(EV, { chest: { bend: 3 } }), both: { at: [0.012, 1.2, 0.27], palm: [-1, 0, 0], ...open } },
  CLAP0: { base: up(EV, {}), both: { at: [0.13, 1.2, 0.27], palm: [-1, 0, 0.15], ...open } },
  RUB: {
    base: up(EV, { hips: { tilt: 3 }, chest: { bend: 8 } }),
    both: { at: [0.014, 1.08, 0.26], palm: [-1, 0, 0], ...open },
  },
  WARM: {
    base: up(EV, { hips: { tilt: 6, fwd: -3 }, chest: { bend: 8 }, head: { down: 6 } }),
    both: { at: [0.14, 1.02, 0.36], palm: [0, -0.7, 0.7], el: [0.2, 1.1, 0.1], ...open },
  },
  APRON: {
    base: up(WR, { chest: { lean: -2, turn: -3 } }),
    L: { at: [0.02, 1.0, 0.18], palm: [-0.3, -0.2, -1], el: [0.2, 1.1, 0.0], ...soft },
    R: { at: [-0.02, 0.98, 0.2], palm: [0.3, -0.2, -1], el: [-0.2, 1.1, 0.0], ...soft },
  },
  BOW: {
    base: up(EV, { hips: { tilt: 26, fwd: -9 }, chest: { bend: 10 }, head: { down: 20 } }),
    L: { at: [0.02, 0.86, 0.24], palm: [-0.3, -0.2, -1], ...soft },
    R: { at: [-0.02, 0.84, 0.26], palm: [0.3, -0.2, -1], ...soft },
  },
  // eating
  CAKE: {
    base: up(WR, { chest: { lean: -2, turn: -3 }, head: { down: 5 } }),
    R: { at: [-0.07, 1.18, 0.26], palm: [0.6, 0.2, -0.6], curl: 0.6, point: 0.5, thumb: 0.5 },
    L: { at: [0.06, 1.1, 0.23], palm: [-0.2, 1, 0], ...soft },
  },
  BITE: {
    base: up(WR, { chest: { bend: 6, lean: -2, turn: -3 }, head: { down: 7 } }),
    R: { at: [-0.04, 1.33, 0.2], palm: [0.5, 0.2, -0.8], curl: 0.6, point: 0.5, thumb: 0.5 },
    L: { at: [0.05, 1.2, 0.22], palm: [-0.2, 1, -0.1], ...soft },
  },
  // the cord
  WIND1: {
    base: up(EV, {
      hips: { tilt: 3, fwd: -1 },
      chest: { bend: 8 },
      head: { down: 16 },
      footL: { fwd: 8 },
      footR: { fwd: -5 },
    }),
    L: { at: [0.05, 1.1, 0.29], palm: [-1, 0.2, 0], ...fist },
    R: { at: [-0.05, 1.16, 0.27], palm: [1, 0, -0.2], ...fist },
  },
  WIND2: {
    base: up(EV, {
      hips: { tilt: 3, fwd: -1 },
      chest: { bend: 8 },
      head: { down: 16 },
      footL: { fwd: 8 },
      footR: { fwd: -5 },
    }),
    L: { at: [0.05, 1.1, 0.29], palm: [-1, 0.2, 0], ...fist },
    R: { at: [-0.04, 1.08, 0.33], palm: [1, 0, -0.2], ...fist },
  },
  // the rip, as big as in battle: out in front, drawn like a bow, through, and what is left of it
  AIM: {
    base: {
      hips: { down: 8, fwd: 4, tilt: 10, turn: -14 },
      chest: { bend: 6, turn: -10 },
      head: { down: 4 },
      footL: { out: 14, fwd: 20, turn: 4, knee: 8 },
      footR: { out: 15, fwd: -16, turn: 34, knee: 12 },
    },
    L: { shrug: 2, push: 12, fwd: 65, out: 22, twist: 4, elbow: 36, palm: 24, wrist: 2, ...fist },
    R: { shrug: 2, push: 10, fwd: 50, out: -6, twist: 40, elbow: 76, palm: 10, ...fist },
  },
  DRAWN: {
    base: {
      hips: { down: 16, fwd: -10, tilt: 12, turn: -32, lean: -4 },
      chest: { bend: 5, turn: -22, lean: -4 },
      head: { tilt: 4 },
      footL: { out: 14, fwd: 26, turn: 4, knee: 6, heel: -10 },
      footR: { out: 17, fwd: -22, turn: 50, knee: 24 },
    },
    L: { shrug: 8, push: 16, fwd: 69, out: 61, elbow: 27, palm: 24, wrist: 4, ...fist },
    R: { shrug: 12, push: -12, fwd: 14, out: 83, twist: 20, elbow: 118, wrist: 8, ...fist },
  },
  PULL: {
    base: {
      hips: { down: 14, fwd: 14, tilt: 15, turn: -36, lean: 3 },
      chest: { bend: 0, turn: -38, lean: -4 },
      head: { down: -5, tilt: -4 },
      footL: { out: 14, fwd: 26, turn: 4, knee: 14 },
      footR: { out: 16, fwd: -28, turn: 34, heel: 46 },
    },
    L: { shrug: 6, push: 18, fwd: 64, out: 72, elbow: 12, palm: 24, wrist: -4, ...fist },
    R: { shrug: 16, push: -18, fwd: -30, out: 97, twist: -6, elbow: 18, wrist: -14, ...fist },
  },
  FOLLOW: {
    base: {
      hips: { down: 10, fwd: 9, tilt: 12, turn: -14, lean: 2 },
      chest: { bend: 7, turn: -8 },
      head: { down: 4 },
      footL: { out: 16, fwd: 22, turn: 8, knee: 14 },
      footR: { out: 16, fwd: -18, turn: 30, knee: 8, heel: 22 },
    },
    L: { shrug: 2, push: 8, fwd: 38, out: 24, twist: 16, elbow: 70, palm: 16, ...fist },
    R: { shrug: 4, push: -4, fwd: -8, out: 38, twist: 16, elbow: 84, ...fist },
  },
  // showing something on the palm
  SHOW: {
    base: up(WL, { chest: { lean: 2, turn: 3 }, head: { down: 8 } }),
    R: { at: [-0.17, 1.13, 0.32], palm: [0, 1, 0], ...open },
    L: {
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
    },
  },
  DIP: {
    base: up(EV, { hips: { down: 5 }, chest: { bend: 4 }, head: { down: 10 } }),
    R: { at: [-0.17, 1.0, 0.34], palm: [0, 1, 0], ...open },
    L: { at: [0.2, 1.0, 0.12], palm: [-1, 0, 0], ...soft },
  },
  TOSS: {
    base: up(EV, { hips: { up: 0.5 }, chest: { bend: -3 }, head: { down: -16 } }),
    R: { at: [-0.17, 1.28, 0.34], palm: [0, 1, 0], ...open },
    L: { at: [0.3, 1.06, 0.16], palm: [-0.5, 0.8, 0], ...open },
  },
  // telling something
  TELL: {
    base: up(WR, { chest: { bend: 3, lean: -2, turn: -3 } }),
    R: { at: [-0.24, 1.13, 0.33], palm: [0.3, 1, 0.1], ...open },
  },
  WIDE: { base: up(EV, { chest: { bend: 4 } }), both: { at: [0.24, 1.15, 0.31], palm: [-1, 0.4, 0], ...open } },
  HEART: {
    base: up(WL, { chest: { bend: -2, lean: 2, turn: 3 } }),
    R: { at: [-0.02, 1.24, 0.15], palm: [0.1, 0, -1], ...open },
    L: { at: [0.26, 1.0, 0.24], palm: [-0.3, 1, 0.1], ...open },
  },
  WAVE1: {
    base: up(WL, { chest: { lean: 4, turn: 3 } }),
    R: { at: [-0.3, 1.66, 0.13], palm: [0, 0, 1], el: [-0.33, 1.36, 0.12], ...open },
  },
  WAVE2: {
    base: up(WL, { chest: { lean: 4, turn: 3 } }),
    R: { at: [-0.5, 1.6, 0.13], palm: [0.1, 0, 1], el: [-0.35, 1.35, 0.12], ...open },
  },
  ARMSUP: {
    base: up(EV, { hips: { up: 1 }, chest: { bend: -7 }, head: { down: -6 } }),
    both: { at: [0.24, 1.86, 0.08], palm: [0, 0, 1], el: [0.27, 1.6, 0.06], ...fist },
  },
  SINK: {
    base: up(EV, { hips: { down: 14, tilt: 14, fwd: -6 }, chest: { bend: 12 }, head: { down: 4 } }),
    both: { at: [0.2, 0.98, 0.1], palm: [-1, 0, 0], el: [0.24, 1.0, -0.16], ...fist },
  },
  FISTS: {
    base: up(EV, { hips: { down: 2 }, chest: { bend: 4 } }),
    both: { at: [0.13, 1.24, 0.22], palm: [-0.6, 0, -1], el: [0.2, 1.05, 0.04], ...fist },
  },
  HEAD: {
    base: up(EV, { hips: { down: 2 }, chest: { bend: -4 } }),
    both: { at: [0.11, 1.55, 0.0], palm: [-1, -0.4, 0], el: [0.34, 1.56, 0.06], ...open },
  },
  // work
  STIR: {
    base: up(WR, { hips: { tilt: 4, fwd: -2 }, chest: { bend: 10, lean: -2 }, head: { down: 18 } }),
    R: { at: [-0.08, 1.08, 0.36], palm: [0.8, -0.5, -0.2], ...grip },
    L: { at: [0.19, 0.98, 0.28], palm: [-0.4, -1, 0], ...soft },
  },
  TASTE: {
    base: up(WL, { chest: { bend: 3, lean: 2 }, head: { down: 4 } }),
    R: { at: [-0.23, 1.35, 0.22], palm: [0.5, -0.3, -0.8], ...grip },
    L: { at: [0.08, 1.22, 0.24], palm: [-0.2, 1, 0], ...open },
  },
  TURNA: {
    base: up(WR, { hips: { tilt: 5, fwd: -2 }, chest: { bend: 11, lean: -2 }, head: { down: 20 } }),
    R: { at: [-0.12, 1.02, 0.36], palm: [0.7, -0.7, 0], ...grip },
    L: { at: [0.14, 1.02, 0.3], palm: [-0.7, -0.7, 0], ...grip },
  },
  TURNB: {
    base: up(WR, { hips: { tilt: 5, fwd: -2 }, chest: { bend: 9, lean: -2 }, head: { down: 18 } }),
    R: { at: [-0.1, 1.12, 0.36], palm: [1, 0.5, 0], ...grip },
    L: { at: [0.14, 1.02, 0.3], palm: [-0.7, -0.7, 0], ...grip },
  },
  SWEEPA: {
    base: up(WR, {
      hips: { tilt: 10, fwd: -5, turn: -5 },
      chest: { bend: 14, turn: -10 },
      head: { down: 18, turn: -16 },
    }),
    L: { at: [-0.03, 1.12, 0.3], palm: [-0.9, 0, -0.5], ...grip },
    R: { at: [-0.15, 0.88, 0.36], palm: [0.8, 0, -0.6], ...grip },
  },
  SWEEPB: {
    base: up(WL, { hips: { tilt: 10, fwd: -5, turn: 4 }, chest: { bend: 14, turn: 6 }, head: { down: 18, turn: 8 } }),
    L: { at: [-0.1, 1.13, 0.3], palm: [-0.9, 0, -0.5], ...grip },
    R: { at: [-0.07, 0.87, 0.38], palm: [0.8, 0, -0.6], ...grip },
  },
  BROOMUP: {
    base: up(WR, { chest: { lean: -2 }, head: { down: -2 } }),
    L: { at: [-0.2, 1.18, 0.27], palm: [-0.6, 0, -1], ...grip },
    R: { at: [-0.232, 0.915, 0.305], palm: [0.9, 0, -0.5], ...grip },
  },
  CAN: {
    base: up(WL, { chest: { bend: 4, lean: 2 }, head: { down: 12 } }),
    R: { at: [-0.24, 0.9, 0.2], palm: [1, 0, 0], ...grip },
    L: { fwd: 4, out: 18, elbow: 24 },
  },
  POUR: {
    base: up(WR, { hips: { tilt: 7, fwd: -4 }, chest: { bend: 13, lean: -3 }, head: { down: 20 } }),
    R: { at: [-0.14, 1.0, 0.42], palm: [1, -0.2, 0], ...grip },
    L: { fwd: -6, out: 24, elbow: 30 },
  },
  WIPEA: {
    base: up(WR, { hips: { tilt: 9, fwd: -4 }, chest: { bend: 12, turn: -8 }, head: { down: 18, turn: -10 } }),
    R: { at: [-0.28, 0.98, 0.38], palm: [0, -1, 0], ...open },
    L: { at: [0.18, 0.98, 0.3], palm: [0, -1, 0], ...soft },
  },
  WIPEB: {
    base: up(WL, { hips: { tilt: 9, fwd: -4 }, chest: { bend: 12, turn: 8 }, head: { down: 18, turn: 6 } }),
    R: { at: [0.0, 0.98, 0.44], palm: [0, -1, 0], ...open },
    L: { at: [0.2, 0.98, 0.28], palm: [0, -1, 0], ...soft },
  },
  // sitting
  LAP: {
    base: up(SIT, { hips: { tilt: -3 }, chest: { bend: 7 } }),
    L: { at: [0.05, 0.65, -0.13], palm: [-0.3, -1, 0], ...soft },
    R: { at: [-0.04, 0.67, -0.13], palm: [0.3, -1, 0], ...soft },
  },
  THIGHS: {
    base: up(SIT, { hips: { tilt: 4 }, chest: { bend: 8 } }),
    both: { at: [0.12, 0.64, -0.13], palm: [0.1, -1, 0], ...soft },
  },
  NAP: {
    base: up(SIT, { hips: { tilt: -12 }, chest: { bend: 9 }, head: { down: 6 } }),
    L: { at: [-0.05, 0.79, -0.28], palm: [0.1, 0, -1], ...soft },
    R: { at: [0.04, 0.75, -0.25], palm: [-0.1, 0, -1], ...soft },
  },
  KNEEL2: {
    base: up(SIT, { hips: { tilt: 16 }, chest: { bend: 20 }, head: { down: 4 } }),
    L: { at: [0.025, 0.64, 0.06], palm: [-1, 0, -0.2], ...soft },
    R: { at: [-0.02, 0.65, 0.06], palm: [1, 0, -0.2], ...soft },
  },
  HOLDOUT: {
    base: up(SIT, { hips: { tilt: 20 }, chest: { bend: 22 }, head: { down: 8 } }),
    both: { at: [0.13, 0.66, 0.24], palm: [-0.4, 1, 0], ...open },
  },
  DRAW: {
    base: up(SIT, { hips: { tilt: 2 }, chest: { bend: 16 }, head: { down: 22 } }),
    L: { at: [0.12, 0.68, -0.14], palm: [-0.7, 0.7, 0], ...soft },
    R: { at: [-0.03, 0.74, -0.14], palm: [0.4, -0.8, -0.3], curl: 0.6, point: 0.4, thumb: 0.5 },
  },
  EYE: {
    base: up(SIT, { hips: { tilt: -2 }, chest: { bend: 4 }, head: { down: -2 } }),
    L: { at: [0.12, 0.68, -0.14], palm: [-0.7, 0.7, 0], ...soft },
    R: { at: [-0.1, 0.8, -0.1], palm: [0.7, -0.4, -0.3], curl: 0.6, point: 0.4, thumb: 0.5 },
  },
  CAKES: {
    base: up(SIT, { hips: { tilt: -2 }, chest: { bend: 6 }, head: { down: 5 } }),
    R: { at: [-0.07, 0.76, -0.18], palm: [0.6, 0.2, -0.6], curl: 0.6, point: 0.5, thumb: 0.5 },
    L: { at: [0.06, 0.67, -0.16], palm: [-0.2, 1, 0], ...soft },
  },
  BITES: {
    base: up(SIT, { hips: { tilt: 4 }, chest: { bend: 13 }, head: { down: 7 } }),
    R: { at: [-0.04, 0.9, -0.16], palm: [0.5, 0.2, -0.8], curl: 0.6, point: 0.5, thumb: 0.5 },
    L: { at: [0.05, 0.79, -0.16], palm: [-0.2, 1, -0.1], ...soft },
  },
  BOWL: {
    base: { hips: { up: -26, fwd: -45, tilt: 4 }, chest: { bend: 12 }, head: { down: 14 }, feet: { out: 10, fwd: 2 } },
    L: { at: [0.07, 0.93, -0.17], palm: [-0.4, 1, 0], curl: 0.4, point: 0.3, thumb: 0.2 },
    R: { at: [-0.05, 1.02, -0.17], palm: [0.6, -0.4, -0.5], curl: 0.65, point: 0.4, thumb: 0.5 },
  },
  SLURP: {
    base: { hips: { up: -26, fwd: -45, tilt: 10 }, chest: { bend: 20 }, head: { down: 18 }, feet: { out: 10, fwd: 2 } },
    L: { at: [0.06, 1.0, -0.13], palm: [-0.4, 1, 0], curl: 0.4, point: 0.3, thumb: 0.2 },
    R: { at: [-0.07, 1.13, -0.15], palm: [0.6, -0.2, -0.7], curl: 0.65, point: 0.4, thumb: 0.5 },
  },
  STICK: {
    base: up(SIT, { hips: { tilt: 5 }, chest: { bend: 11, turn: -9 }, head: { turn: 6 } }),
    L: { at: [-0.105, 0.815, 0.03], palm: [0, -1, -0.2], ...grip },
    R: { at: [-0.13, 0.79, 0.04], palm: [0, -1, -0.2], ...grip },
  },
  PLAY: {
    base: { hips: { up: -34, fwd: -45, tilt: 4 }, chest: { bend: 8 }, head: { down: 12 }, feet: { out: 9, fwd: -3 } },
    both: { at: [0.2, 0.82, -0.03], palm: [0, -1, 0], curl: 0.35, point: 0.3, thumb: 0.1 },
  },
  WHEEL: {
    base: {
      hips: { up: -56, fwd: -45, tilt: 16 },
      chest: { bend: 20 },
      head: { down: 20 },
      feet: { out: 24, fwd: -3, turn: 16, knee: 16 },
    },
    L: { at: [0.03, 0.63, 0.05], palm: [-0.8, -0.6, 0], ...soft },
    R: { at: [-0.03, 0.53, -0.15], palm: [0.9, -0.4, 0], curl: 0.5, point: 0.3, thumb: 0.4 },
  },
  SPIN: {
    base: {
      hips: { up: -56, fwd: -45, tilt: 18 },
      chest: { bend: 24 },
      head: { down: 16 },
      feet: { out: 24, fwd: -3, turn: 16, knee: 16 },
    },
    L: { at: [0.03, 0.57, 0.2], palm: [-0.8, -0.6, 0], ...soft },
    R: { at: [-0.03, 0.53, -0.15], palm: [0.9, -0.4, 0], curl: 0.5, point: 0.3, thumb: 0.4 },
  },
  // low
  SQUAT: {
    base: {
      hips: { down: 56, tilt: 18, fwd: -12 },
      chest: { bend: 18 },
      head: { down: 0 },
      feet: { out: 13, turn: 18, knee: 16, heel: 18 },
    },
    L: { at: [0.1, 0.52, 0.2], palm: [-0.4, -1, 0], ...soft },
    R: { at: [-0.08, 0.42, 0.4], palm: [0.2, 1, 0], ...open },
  },
  SQUATB: {
    base: {
      hips: { down: 56, tilt: 22, fwd: -12 },
      chest: { bend: 23 },
      head: { down: 0 },
      feet: { out: 13, turn: 18, knee: 16, heel: 18 },
    },
    L: { at: [0.1, 0.52, 0.2], palm: [-0.4, -1, 0], ...soft },
    R: { at: [-0.06, 0.38, 0.46], palm: [0.2, 1, 0], ...open },
  },
  HUG: {
    base: {
      hips: { up: -86, fwd: -45, tilt: -6 },
      chest: { bend: 20 },
      head: { down: 2 },
      feet: { out: 6, fwd: 0, knee: 4 },
    },
    L: { at: [0.02, 0.36, 0.0], palm: [-0.4, 0, -1], ...soft },
    R: { at: [-0.03, 0.33, 0.02], palm: [0.4, 0, -1], ...soft },
  },
  GROOVE1: {
    base: up(WR, { hips: { down: 3 }, chest: { lean: -6, turn: 8 } }),
    L: { at: [0.2, 1.2, 0.26], palm: [-1, 0, 0], ...fist },
    R: { at: [-0.24, 1.0, 0.2], palm: [1, 0, 0], ...fist },
  },
};

const flip = (v) => v && [-v[0], v[1], v[2]];
const str = (o) =>
  '{ ' +
  Object.entries(o)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => k + ': ' + (typeof v === 'object' ? str(v) : v))
    .join(', ') +
  ' }';
const only = process.argv[2]?.split(','),
  out0 = [];
for (const n in SPEC) {
  if (only && !only.includes(n)) continue;
  seed = 7;
  const s = SPEC[n],
    o = pose(s.base || {}),
    out = { ...s.base };
  let bad = '';
  for (const k of ['L', 'R']) {
    const w0 =
      s[k] ||
      (s.both &&
        (k === 'L' ? s.both : { ...s.both, at: flip(s.both.at), palm: flip(s.both.palm), el: flip(s.both.el) }));
    if (!w0) continue;
    const { at, palm, el, ...x } = w0;
    if (!at) {
      out[k] = x;
      continue;
    }
    const r =
      s.both &&
      !s[k] &&
      k === 'R' &&
      !s.base?.chest?.turn &&
      !s.base?.hips?.lean &&
      !s.base?.hips?.left &&
      !s.base?.chest?.lean &&
      out.L
        ? { v: null }
        : solve(o, k, { at, palm, el });
    if (r.v) {
      out[k] = { ...Object.fromEntries(K.map((q, i) => [q, r.v[i]])), ...x };
      if (r.off > 0.012 || r.c > 14) bad += ' ' + k + ' off ' + (r.off * 100).toFixed(1) + 'cm cost ' + r.c.toFixed(0);
    } else {
      out.arms = out.L;
      delete out.L;
    }
  }
  out0.push(n + ' = pose(' + str(out) + ')');
  if (bad) console.log(n + bad);
}

const HEAD = `// The key poses of what people do in their places (acts.js puts them in time). The arms are worked out, not guessed: tools/scenes/folk-solve.mjs
// holds the points where the hands belong (a cheek, a thigh, a handle, the other hand) and prints this list.
//
// Whoever sits does so 45 cm behind their feet: the feet stay where they stood in front of the seat. How high the seat is and how the legs
// go with it is not in here: the rig sees to that (ask.sit in anim/ask.js).
import { pose } from '../../anim/pose.js';
`;
if (!only)
  writeFileSync(
    new URL('../../game/js/rip/folk/poses.js', import.meta.url),
    HEAD + 'export const ' + out0.join(',\n  ') + ';\n',
  );
