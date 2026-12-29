// What the creatures have below the chin. Same unit as heads.js: a head is about 2 wide. The feet stand at y 0, they look along +z.
//   size: metres in one unit.  head: where its middle is.  body(s, h): the trunk
//   arm, fore, leg(s, h): the one on ITS left (+x), hanging down from 0,0,0. The other is its mirror.  armAt, foreAt, legAt: the joints
//   tail(s, h), tailAt.  wing(s, h), wingAt: another pair, on the back.  mouth(s, h): open wide, round mouthAt, laid over the shut one
import { T, TAU, poly, curve, circle, smooth, melt, both, egg, rod, twin } from './geo.js';
import { S } from './colours.js';
import { HEADS } from './heads.js';
import { limb, toes, ring, shout, feathers } from './limbs.js';
import { TOUR_BODIES } from './tour-bodies.js';
import { DEED_BODIES } from './deed-bodies.js';
import { WORLD_BODIES } from './world-bodies.js';
import { BOSS_BODIES } from './boss-bodies.js';
import { SCHNAUZER } from './schnauzer.js';
import { over } from './new/index.js';
const { PI, cos, sin, abs, hypot } = Math;
export const BODIES = {
  cat: {
    size: 0.082,
    head: [0, 2.28, 0.06],
    armAt: [0.42, 1.42, 0.02],
    foreAt: [0, -0.42, 0],
    legAt: [0.27, 0.52, 0],
    tailAt: [0, 0.62, -0.36],
    body(s, h) {
      const f = melt(0.3, egg(0, 0.92, 0, 0.56, 0.62, 0.47), egg(0, 1.42, 0, 0.42, 0.42, 0.36));
      s.net(f, [-0.8, 0.1, -0.7, 0.8, 2, 0.7], h, S.fur, [S.pale, (x, y, z) => (z < 0 ? -1 : 0.33 - hypot(x * 1.05, (y - 0.98) * 0.62))]); // prettier-ignore
      ring(s, 1.6, 0.42, 0.09, S.c, S.cL, S.cD);
      s.push(T().move(0, 1.44, 0.44));
      s.ball(0.12, 0.12, 0.11, S.gold, 14, 9);
      s.pop();
    },
    arm: (s, h) => limb(s, h, 0.42, 0.17, 0.15, S.fur),
    fore(s, h) {
      limb(s, h, 0.34, 0.15, 0.15, S.fur);
      s.push(T().move(0, -0.4, 0.03));
      s.ball(0.2, 0.18, 0.2, S.pale, 16, 10);
      s.pop();
      toes(s, 0, -0.44, 0.215, 0.95);
    },
    leg(s, h) {
      limb(s, h, 0.3, 0.25, 0.19, S.fur);
      s.net(both(0.04, egg(0, -0.4, 0.1, 0.24, 0.17, 0.34), (x, y) => -0.52 - y), [-0.3, -0.6, -0.3, 0.3, -0.15, 0.5], h, S.pale); // prettier-ignore
      toes(s, 0, -0.4, 0.42, 1);
    },
    tail(s) {
      const line = smooth([[0, -0.12, 0.1], [0.12, -0.2, -0.22], [0.42, -0.1, -0.42], [0.62, 0.28, -0.42], [0.58, 0.74, -0.36], [0.78, 1.12, -0.32], [1.08, 1.16, -0.28]], 4), // prettier-ignore
        n = line.length;
      s.tube(line, (t) => (0.13 + 0.05 * t) * (t > 0.93 ? 0.72 : 1), (i) => (i > n - 8 ? S.pale : i % 6 > 3 ? S.mark : S.fur), 9); // prettier-ignore
    },
    mouthAt: [0, -0.46, 0.84],
    mouth(s) {
      const f = melt(0.1, twin(egg(0.2, -0.33, 0.7, 0.28, 0.22, 0.25)), egg(0, -0.5, 0.56, 0.27, 0.2, 0.24));
      shout(s, f, this.mouthAt, 0.27, 0.23, { way: [0, -0.52, 0.96], lift: 0.045, tooth: true });
    },
  },
  crab: {
    size: 0.108,
    head: [0, 1.12, 0],
    armAt: [0.98, 1.0, 0.24],
    foreAt: [0, -0.5, 0],
    body(s) {
      s.both(() => {
        for (const [z, k] of [[0.42, 0.9], [0.0, 1.05], [-0.42, 0.95]]) // prettier-ignore
          s.tube(smooth([[0.62, 0.86, z * 0.6], [1.1 * k, 1.02, z * 0.9], [1.36 * k, 0.72, z * 1.1], [1.42 * k, 0.03, z * 1.35]], 4), (t) => 0.135 - 0.1 * t, (i) => (i > 7 ? S.mark : S.fur), 8); // prettier-ignore
      });
    },
    arm: (s, h) => limb(s, h, 0.5, 0.19, 0.15, S.fur),
    fore(s, h) {
      limb(s, h, 0.22, 0.17, 0.2, S.fur);
      const palm = egg(0, -0.56, 0.02, 0.4, 0.42, 0.29);
      s.net(melt(0.12, palm, rod([0.2, -0.7, 0.02], [0.13, -1.3, 0.02], 0.25, 0.05), rod([0.2, -0.7, 0.02], [0.3, -1.05, 0.02], 0.22, 0.14)), [-0.55, -1.45, -0.4, 0.65, -0.05, 0.45], h * 1.05, S.x2); // prettier-ignore
      s.net(melt(0.1, rod([-0.2, -0.66, 0.02], [-0.34, -1.0, 0.02], 0.17, 0.13), rod([-0.34, -1.0, 0.02], [-0.1, -1.22, 0.02], 0.13, 0.04)), [-0.6, -1.35, -0.25, 0.1, -0.4, 0.3], h, S.pale); // prettier-ignore
    },
    mouthAt: [0, -0.28, 0.82],
    mouth(s) {
      shout(s, HEADS.crab.skull(), this.mouthAt, 0.33, 0.21, { way: [0, -0.32, 1], lift: 0.06, tongue: S.pink });
    },
  },
  // the bluebird
  gull: {
    size: 0.09,
    head: [0, 1.86, 0.08],
    armAt: [0.5, 1.36, -0.04],
    legAt: [0.24, 0.62, 0],
    tailAt: [0, 0.8, -0.5],
    body(s, h) {
      const f = melt(0.26, egg(0, 0.98, 0, 0.66, 0.62, 0.62), egg(0, 1.38, 0.04, 0.5, 0.42, 0.46));
      // a warm breast, and under it a pale belly
      s.net(f, [-0.85, 0.2, -0.8, 0.85, 1.95, 0.85], h, S.fur, [S.x2, (x, y, z) => (z < 0 ? -1 : 0.46 - hypot(x, (y - 1.12) * 0.72))]); // prettier-ignore
      s.decal(f, { way: [0, -0.5, 1], from: [0, 0.98, 0], out: circle(1, 22), size: [0.34, 0.24], rings: 3, lift: 0.014, slot: S.pale }); // prettier-ignore
    },
    arm(s) {
      s.push(T().turn('y', 0.35));
      feathers(s, [[0.95, 0.17, -0.34, -0.1], [1.12, 0.19, -0.12, -0.04], [1.18, 0.22, 0.1, 0.03]], S.mark, S.fur); // prettier-ignore
      s.pop();
      s.push(T().move(0, -0.12, 0.02));
      s.ball(0.23, 0.3, 0.17, S.fur, 16, 10);
      s.pop();
    },
    leg(s) {
      s.tube([[0, 0.05, 0], [0, -0.3, 0.02], [0, -0.56, 0]], 0.062, S.x1, 8); // prettier-ignore
      s.push(T().move(0, -0.62, 0.02));
      s.plate(poly([[-0.07, 0.12, 0.05], [-0.26, -0.36, 0.04], [-0.1, -0.31, 0.02], [0, -0.44, 0.04], [0.1, -0.31, 0.02], [0.26, -0.36, 0.04], [0.07, 0.12, 0.05]]), { y0: 0, y1: 0.075, b: 0.025, top: S.x1, side: S.x2, edge: S.x1 }); // prettier-ignore
      s.pop();
    },
    tail(s) {
      s.push(T().turn('x', 1.05));
      for (const a of [-0.3, 0.3, 0])
        feathers(s, [[0.62, 0.15, a, a ? 0 : -0.04]], a ? S.mark : S.fur, a ? S.mark : S.fur);
      s.pop();
    },
    /** its mouth is the lower half of a beak, which drops */
    jaw: true,
    mouthAt: [0, -0.18, 0.62],
    mouth(s, h) {
      s.push(T().move(0, 0.18, -0.62));
      s.net(rod([0, -0.21, 0.7], [0, -0.22, 1.08], 0.15, 0.05), [-0.28, -0.45, 0.45, 0.28, 0, 1.25], h * 0.6, S.x1);
      s.push(T().move(0, -0.12, 0.86));
      s.ball(0.09, 0.05, 0.17, S.pink, 12, 6);
      s.pop();
      s.pop();
    },
  },
  puffer: {
    size: 0.104,
    head: [0, 1.5, 0],
    armAt: [0.93, 1.38, 0.08],
    tailAt: [0, 1.5, -0.86],
    /** it does not stand, it hangs in the air */
    float: 0.12,
    arm(s) {
      s.push(
        T()
          .turn('y', 0.5)
          .turn('x', PI / 2),
      );
      const fan = poly([[-0.12, 0.08], [-0.26, -0.34, 0.1], [-0.1, -0.5, 0.08], [0.1, -0.52, 0.08], [0.3, -0.36, 0.1], [0.12, 0.08]]); // prettier-ignore
      s.plate(fan, { y0: -0.05, y1: 0.05, b: 0.03, bl: 0.03, top: S.x1, side: S.x1, edge: S.x1, low: S.x1, lift: (x) => -abs(x - 0.03) * 0.2, cuts: [[0.03, 0, 0, 1]] }); // prettier-ignore
      s.pop();
    },
    tail(s) {
      s.tube([[0, 0, 0.12], [0, 0, -0.18]], (t) => 0.24 - 0.12 * t, S.fur, 10); // prettier-ignore
      s.push(
        T()
          .move(0, 0, -0.14)
          .turn('z', PI / 2),
      );
      s.plate(poly([[-0.09, 0], [-0.38, 0.46, 0.12], [-0.1, 0.4, 0.05], [0.1, 0.4, 0.05], [0.38, 0.46, 0.12], [0.09, 0]]), { y0: -0.05, y1: 0.05, b: 0.03, bl: 0.03, top: S.x1 }); // prettier-ignore
      s.pop();
    },
    mouthAt: [0, -0.24, 0.92],
    mouth(s) {
      s.push(
        T()
          .turn('x', PI / 2 + 0.16)
          .scale(1.15, 1, 1.2),
      );
      s.lathe([[0.27, -0.12, S.x1], [0.29, 0.06, S.x1], [0.25, 0.13, S.x1], [0.19, 0.14, S.x2], [0.17, 0.1, S.pupil], [0, 0.09, S.pupil]], 22); // prettier-ignore
      s.pop();
    },
  },
  bulldog: {
    size: 0.092,
    head: [0, 1.96, 0.14],
    armAt: [0.62, 1.3, 0.08],
    foreAt: [0, -0.42, 0],
    legAt: [0.34, 0.5, -0.06],
    tailAt: [0, 0.8, -0.56],
    body(s, h) {
      const f = melt(0.3, egg(0, 1.14, 0.02, 0.8, 0.6, 0.6), egg(0, 0.72, -0.04, 0.6, 0.46, 0.5));
      s.net(f, [-1, 0.1, -0.8, 1, 1.9, 0.85], h * 1.1, S.fur, [S.pale, (x, y, z) => (z < 0 ? -1 : 0.4 - hypot(x * 0.95, (y - 0.98) * 0.75))]); // prettier-ignore
      s.push(T().move(0, 1.52, 0.04).turn('x', 0.16));
      ring(s, 0, 0.7, 0.11, S.c, S.cL, S.cD);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU + PI / 18;
        s.push(T().move(cos(a) * 0.72, 0, sin(a) * 0.72));
        s.ball(0.055, 0.055, 0.055, S.cream, 8, 5);
        s.pop();
      }
      s.push(
        T()
          .move(0, -0.2, 0.76)
          .turn('x', PI / 2 - 0.2),
      );
      s.plate(circle(0.13, 18), { y0: -0.03, y1: 0.03, b: 0.015, bl: 0.015, top: S.gold, side: S.gold, edge: S.cream });
      s.pop();
      s.pop();
    },
    arm: (s, h) => limb(s, h, 0.42, 0.27, 0.22, S.fur),
    fore(s, h) {
      limb(s, h, 0.3, 0.22, 0.22, S.fur);
      s.net(egg(0, -0.42, 0.05, 0.29, 0.21, 0.3), [-0.4, -0.75, -0.4, 0.4, -0.15, 0.5], h, S.pale);
      toes(s, 0, -0.44, 0.34, 1.4);
    },
    leg(s, h) {
      limb(s, h, 0.26, 0.28, 0.22, S.fur);
      s.net(both(0.04, egg(0, -0.36, 0.1, 0.29, 0.2, 0.35), (x, y) => -0.5 - y), [-0.4, -0.6, -0.4, 0.4, -0.1, 0.55], h, S.pale); // prettier-ignore
      toes(s, 0, -0.36, 0.44, 1.2);
    },
    tail(s) {
      s.tube(smooth([[0, 0, 0.1], [0, 0.08, -0.14], [0.05, 0.26, -0.22], [0.12, 0.32, -0.12]], 3), (t) => 0.13 - 0.07 * t, S.mark, 8); // prettier-ignore
    },
    mouthAt: [0, -0.5, 0.86],
    mouth(s) {
      const f = melt(0.07, twin(egg(0.3, -0.3, 0.62, 0.36, 0.3, 0.32)), egg(0, -0.62, 0.52, 0.5, 0.2, 0.4), twin(egg(0.3, -0.6, 0.6, 0.2, 0.18, 0.28))); // prettier-ignore
      shout(s, f, this.mouthAt, 0.4, 0.2, { way: [0, -0.52, 0.92], lift: 0.06, tongue: S.pink });
    },
  },
  moth: {
    size: 0.088,
    head: [0, 1.95, 0.04],
    armAt: [0.36, 1.2, 0.16],
    foreAt: [0, -0.34, 0],
    legAt: [0.18, 0.5, 0],
    wingAt: [0.16, 1.25, -0.3],
    body(s, h) {
      const f = melt(0.2, egg(0, 1.0, 0, 0.44, 0.46, 0.4), egg(0, 0.66, -0.04, 0.4, 0.4, 0.38));
      s.net(f, [-0.6, 0.1, -0.6, 0.6, 1.6, 0.6], h, S.fur, [S.pale, (x, y) => abs(((y * 2.4 + 0.2) % 1) - 0.5) - 0.3]);
    },
    arm: (s, h) => limb(s, h, 0.34, 0.12, 0.1, S.fur),
    fore(s, h) {
      limb(s, h, 0.26, 0.1, 0.1, S.fur);
      s.push(T().move(0, -0.33, 0));
      s.ball(0.14, 0.14, 0.14, S.pale, 14, 9);
      s.pop();
    },
    leg(s, h) {
      limb(s, h, 0.3, 0.15, 0.12, S.fur);
      s.net(both(0.04, egg(0, -0.4, 0.06, 0.19, 0.16, 0.25), (x, y) => -0.5 - y), [-0.3, -0.6, -0.3, 0.3, -0.2, 0.45], h, S.pale); // prettier-ignore
    },
    wing(s) {
      const up = curve([[-0.06, -0.12], [0.5, -0.12], [1.05, 0.12], [1.42, 0.72], [1.4, 1.02], [1.05, 1.0], [0.45, 0.62], [-0.02, 0.2]], 5), // prettier-ignore
        low = curve([[-0.05, 0.1], [0.5, 0.05], [0.95, -0.2], [1.02, -0.62], [0.72, -0.92], [0.32, -0.68], [0.02, -0.25]], 5), // prettier-ignore
        spot = (x, z, r) => {
          s.plate(circle(r, 22, x, z), { y0: -0.02, y1: 0.055, b: 0.008, top: S.x1 });
          s.plate(circle(r * 0.7, 22, x, z), { y0: -0.02, y1: 0.066, b: 0.008, top: S.pupil });
          s.plate(circle(r * 0.3, 16, x - r * 0.2, z + r * 0.2), { y0: -0.02, y1: 0.077, b: 0.008, top: S.pale });
        },
        flat = { bl: 0.03, b: 0.03, side: S.x2, edge: S.pale, low: S.x2 };
      s.push(T().turn('x', PI / 2));
      s.plate(low, { ...flat, y0: -0.05, y1: 0.02, top: S.x2 });
      s.plate(up, { ...flat, y0: -0.02, y1: 0.045, top: S.fur });
      spot(0.98, 0.56, 0.21);
      spot(0.62, -0.5, 0.15);
      s.pop();
    },
    mouthAt: [0, -0.2, 0.66],
    mouth(s) {
      shout(s, HEADS.moth.skull(), this.mouthAt, 0.18, 0.16, { way: [0, -0.24, 0.8], lift: 0.03, tongue: S.pink }); // prettier-ignore
    },
  },
  chili: {
    size: 0.083,
    head: [0, 2.2, 0],
    armAt: [0.56, 1.75, 0.02],
    foreAt: [0, -0.46, 0],
    legAt: [0.2, 0.92, 0],
    body(s, h) {
      const f = melt(0.24, egg(0, 1.9, 0.06, 0.64, 0.66, 0.6), rod([0, 1.6, 0.04], [0.02, 1.0, 0], 0.54, 0.36), rod([0.02, 1.0, 0], [0.24, 0.6, -0.1], 0.34, 0.17), rod([0.24, 0.6, -0.1], [0.56, 0.5, -0.2], 0.16, 0.05)); // prettier-ignore
      s.net(f, [-0.8, 0.3, -0.75, 0.8, 1.9, 0.8], h, S.fur);
    },
    arm: (s) => s.tube([[0, 0.02, 0], [0, -0.23, 0], [0, -0.48, 0]], 0.075, S.x2, 9), // prettier-ignore
    fore(s, h) {
      s.tube([[0, 0.04, 0], [0, -0.2, 0], [0, -0.38, 0]], 0.075, S.x2, 9); // prettier-ignore
      s.push(T().move(0, -0.34, 0));
      s.lathe([[0.1, -0.05, S.c], [0.14, -0.04, S.c], [0.15, 0.02, S.cL], [0.1, 0.05, S.c]], 16); // prettier-ignore
      s.pop();
      // a white glove
      const hand = melt(0.05, egg(0, -0.53, 0, 0.17, 0.17, 0.13), rod([-0.02, -0.58, 0.0], [-0.02, -0.78, 0.03], 0.09, 0.07), rod([0.09, -0.58, 0], [0.11, -0.75, 0.03], 0.085, 0.065), rod([-0.1, -0.5, 0.05], [-0.22, -0.62, 0.14], 0.075, 0.06)); // prettier-ignore
      s.net(hand, [-0.4, -0.95, -0.25, 0.35, -0.3, 0.3], h * 0.8, S.white);
    },
    leg(s, h) {
      s.tube([[0, 0.1, 0], [0.02, -0.3, 0.02], [0.02, -0.7, 0]], 0.082, S.x2, 9); // prettier-ignore
      // big shoes
      s.push(T().move(0.03, -0.92, 0.1));
      s.net(both(0.04, melt(0.1, egg(0, 0.12, 0.14, 0.21, 0.18, 0.34), egg(0, 0.2, -0.1, 0.18, 0.2, 0.2)), (x, y) => 0.08 - y), [-0.35, -0.05, -0.4, 0.35, 0.5, 0.6], h * 0.9, S.c); // prettier-ignore
      s.push(T().move(0, 0, 0.08));
      s.plate(curve([[-0.21, 0.24], [-0.23, -0.2], [-0.15, -0.42], [0.15, -0.42], [0.23, -0.2], [0.21, 0.24], [0, 0.32]], 4), { y0: 0, y1: 0.11, b: 0.02, bl: 0.02, top: S.white }); // prettier-ignore
      s.pop();
      s.pop();
    },
    mouthAt: [0, -0.36, 0.66],
    mouth(s) {
      shout(s, HEADS.chili.skull(), this.mouthAt, 0.46, 0.38, { way: [0, -0.38, 1], lift: 0.06, tongue: S.pink });
    },
  },
  octopus: {
    size: 0.104,
    head: [0, 1.32, 0],
    armAt: [0.6, 0.98, 0.3],
    foreAt: [0, -0.5, 0],
    body(s) {
      for (const [a, k] of [
        [62, 1],
        [118, 1],
        [8, 1.08],
        [172, 1.08],
        [-52, 1],
        [232, 1],
      ]) {
        // prettier-ignore
        const q = (a * PI) / 180,
          ox = cos(q),
          oz = sin(q),
          d = ox > 0 ? 1 : -1,
          line = smooth([[0.3, 0.95, 0], [0.62, 0.62, 0], [0.82, 0.24, 0], [1.14, 0.12, 0.04], [1.4, 0.24, 0.12], [1.4, 0.46, 0.2], [1.24, 0.46, 0.22]], 3).map(([r, y, t]) => [(ox * r + oz * d * t) * k, y, (oz * r - ox * d * t) * k]), // prettier-ignore
          n = line.length,
          thick = (t) => 0.25 * (1 - t) ** 0.8 + 0.06;
        s.tube(line, thick, S.fur, 9);
        for (let i = 9; i < n - 3; i += 2) {
          const [x, y, z] = line[i],
            r = thick(i / (n - 1)),
            out = i > 12 ? 0.75 : 0.4;
          s.push(T().move(x + ox * r * out, y - (i > 12 ? 0 : r * 0.6), z + oz * r * out));
          s.ball(r * 0.42, r * 0.42, r * 0.42, S.pale, 8, 5);
          s.pop();
        }
      }
    },
    arm: (s) => s.tube([[0, 0.1, 0], [0, -0.2, 0], [0, -0.52, 0]], (t) => 0.235 - 0.05 * t, S.fur, 10), // prettier-ignore
    fore(s) {
      const line = smooth([[0, 0.05, 0], [0, -0.3, 0], [0.04, -0.62, 0.02], [0.2, -0.86, 0.04], [0.42, -0.8, 0.04], [0.42, -0.6, 0.04], [0.28, -0.6, 0.04]], 3), // prettier-ignore
        thick = (t) => 0.19 * (1 - t) ** 0.8 + 0.055;
      s.tube(line, thick, S.fur, 10);
      for (let i = 3; i < 15; i += 2) {
        const [x, y, z] = line[i],
          r = thick(i / (line.length - 1));
        s.push(T().move(x, y, z + r * 0.75));
        s.ball(r * 0.42, r * 0.42, r * 0.42, S.pale, 8, 5);
        s.pop();
      }
    },
    mouthAt: [0.02, -0.24, 0.76],
    mouth(s) {
      s.push(T().turn('x', PI / 2));
      s.lathe([[0.2, -0.12, S.fur], [0.2, 0.1, S.pale], [0.16, 0.15, S.x2], [0.12, 0.1, S.pupil], [0, 0.08, S.pupil]], 20); // prettier-ignore
      s.pop();
    },
  },
};
Object.assign(BODIES, TOUR_BODIES, DEED_BODIES, WORLD_BODIES, BOSS_BODIES, { schnauzer: SCHNAUZER.body });
over(BODIES, 'body');
