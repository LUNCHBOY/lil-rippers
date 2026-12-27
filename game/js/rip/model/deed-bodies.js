// What those of the great deeds have below the chin. The same measures and names as in bodies.js
import { T, poly, smooth, melt, both, egg, rod } from './geo.js';
import { S } from './colours.js';
import { DEED_HEADS as HEADS, quills, house, basket } from './deed-heads.js';
import { limb, toes, shout } from './limbs.js';
const { PI, cos, sin, abs, hypot } = Math;
/** a belly of another colour: up to y, as wide as r */
const belly = (y, r, k = 0.7) => [S.pale, (x, q, z) => (z < 0 ? -1 : r - hypot(x, (q - y) * k))];
export const DEED_BODIES = {
  frog: {
    size: 0.092,
    head: [0, 1.62, 0.1],
    armAt: [0.44, 1.04, 0.2],
    foreAt: [0, -0.3, 0],
    legAt: [0.46, 0.4, -0.04],
    body(s, h) {
      const f = melt(0.26, egg(0, 0.72, 0, 0.62, 0.52, 0.5), egg(0, 1.08, 0.06, 0.52, 0.36, 0.42));
      s.net(f, [-0.85, 0.1, -0.7, 0.85, 1.6, 0.75], h, S.fur, belly(0.78, 0.44, 0.75));
    },
    arm: (s, h) => limb(s, h, 0.3, 0.13, 0.1, S.fur),
    fore(s, h) {
      limb(s, h, 0.24, 0.1, 0.1, S.fur);
      for (const a of [-0.6, 0, 0.6]) {
        const [x, y] = [sin(a) * 0.24, -0.32 - cos(a) * 0.2];
        s.tube([[0, -0.28, 0], [x, y, 0.03]], 0.05, S.fur, 6); // prettier-ignore
        s.push(T().move(x * 1.12, y - 0.03, 0.04));
        s.ball(0.085, 0.085, 0.07, S.x2, 10, 6);
        s.pop();
      }
    },
    leg(s, h) {
      // springs, folded up
      const f = melt(
        0.08,
        egg(0.06, -0.02, 0.06, 0.24, 0.24, 0.42),
        rod([0.1, -0.1, 0.32], [0.08, -0.26, -0.1], 0.13, 0.11),
      );
      s.net(f, [-0.35, -0.5, -0.5, 0.5, 0.4, 0.65], h, S.fur);
      for (const a of [-0.5, 0, 0.5]) {
        const q = [0.1 + sin(a) * 0.36, -0.33, 0.1 + cos(a) * 0.4];
        s.tube([[0.08, -0.3, -0.04], q], (t) => 0.09 - 0.03 * t, S.fur, 6); // prettier-ignore
        s.push(T().move(...q));
        s.ball(0.1, 0.07, 0.1, S.x2, 10, 6);
        s.pop();
      }
    },
    mouthAt: [0, -0.3, 0.74],
    mouth(s) {
      shout(s, HEADS.frog.skull(), this.mouthAt, 0.56, 0.24, { way: [0, -0.26, 0.86], lift: 0.05, tongue: S.pink });
    },
  },
  hedgehog: {
    size: 0.09,
    head: [0, 1.76, 0.1],
    armAt: [0.46, 1.08, 0.2],
    foreAt: [0, -0.26, 0],
    legAt: [0.26, 0.4, 0.06],
    body(s, h) {
      const f = melt(0.24, egg(0, 0.82, 0.04, 0.58, 0.56, 0.5), egg(0, 1.14, 0.06, 0.46, 0.4, 0.4)),
        q = egg(0, 0.94, -0.16, 0.66, 0.72, 0.54);
      s.net(f, [-0.8, 0.1, -0.6, 0.8, 1.7, 0.75], h, S.fur, belly(0.88, 0.4));
      s.net(q, [-0.8, 0.1, -0.85, 0.8, 1.8, 0.5], h * 1.2, S.mark);
      quills(s, q, [0, 0.94, -0.16], [[0.5, 6, 0.36], [0.95, 6, 0.36], [1.35, 4, 0.36]], 0.13); // prettier-ignore
    },
    arm: (s, h) => limb(s, h, 0.26, 0.13, 0.1, S.fur),
    fore(s, h) {
      limb(s, h, 0.2, 0.1, 0.1, S.fur);
      s.push(T().move(0, -0.29, 0.01));
      s.ball(0.14, 0.13, 0.12, S.pink, 12, 8);
      s.pop();
    },
    leg(s, h) {
      limb(s, h, 0.16, 0.16, 0.13, S.fur);
      s.net(both(0.04, egg(0, -0.28, 0.1, 0.19, 0.15, 0.28), (x, y) => -0.4 - y), [-0.3, -0.55, -0.3, 0.3, 0, 0.5], h, S.pink); // prettier-ignore
    },
    mouthAt: [0, -0.42, 0.78],
    mouth(s) {
      shout(s, HEADS.hedgehog.skull(), this.mouthAt, 0.28, 0.19, { from: [0, -0.2, 0.5], way: [0, -0.26, 0.5], lift: 0.075, tongue: S.pink }); // prettier-ignore
    },
  },
  raccoon: {
    size: 0.088,
    head: [0, 1.92, 0.08],
    armAt: [0.46, 1.26, 0.1],
    foreAt: [0, -0.34, 0],
    legAt: [0.24, 0.56, 0],
    tailAt: [0, 0.62, -0.4],
    body(s, h) {
      const f = melt(0.26, egg(0, 0.88, 0, 0.6, 0.54, 0.52), egg(0, 1.28, 0.02, 0.46, 0.4, 0.4));
      s.net(f, [-0.8, 0.2, -0.7, 0.8, 1.85, 0.7], h, S.fur, belly(0.92, 0.42));
    },
    arm: (s, h) => limb(s, h, 0.34, 0.14, 0.12, S.fur),
    fore(s, h) {
      limb(s, h, 0.22, 0.106, 0.11, S.mark);
      // quick little fingers
      const f = melt(0.04, egg(0, -0.34, 0, 0.14, 0.13, 0.1), ...[-0.5, 0, 0.5].map((a) => rod([sin(a) * 0.08, -0.38, 0], [sin(a) * 0.22, -0.4 - cos(a) * 0.16, 0.03], 0.05, 0.045))); // prettier-ignore
      s.net(f, [-0.35, -0.7, -0.2, 0.35, -0.15, 0.2], h * 0.8, S.mark);
    },
    leg(s, h) {
      limb(s, h, 0.32, 0.18, 0.14, S.fur);
      s.net(both(0.04, egg(0, -0.46, 0.1, 0.2, 0.16, 0.3), (x, y) => -0.56 - y), [-0.35, -0.7, -0.3, 0.35, -0.2, 0.5], h, S.mark); // prettier-ignore
    },
    tail(s) {
      const line = smooth([[0, 0.02, 0.14], [0.1, -0.12, -0.24], [0.36, -0.1, -0.56], [0.66, 0.16, -0.62], [0.8, 0.52, -0.52], [0.74, 0.8, -0.42]], 4); // prettier-ignore
      s.tube(
        line,
        (t) => 0.1 + 0.2 * sin(PI * Math.min(1, t * 0.94 + 0.02)) ** 0.7,
        (i) => (i % 6 > 2 ? S.mark : S.fur),
        10,
      );
    },
    mouthAt: [0, -0.4, 0.86],
    mouth(s) {
      shout(s, HEADS.raccoon.chops(), this.mouthAt, 0.225, 0.17, { from: [0, -0.2, 0.74], way: [0, -0.3, 0.36], lift: 0.05, tongue: S.pink, tooth: true }); // prettier-ignore
    },
  },
  snail: {
    size: 0.086,
    head: [0, 1.62, 0.16],
    armAt: [0.4, 1.08, 0.26],
    foreAt: [0, -0.2, 0],
    body(s, h) {
      // one foot, and it takes its time with it
      const f = both(0.05, melt(0.24, rod([0, 1.4, 0.12], [0, 0.6, 0.2], 0.36, 0.46), rod([0, 0.24, 0.42], [0, 0.18, -0.6], 0.4, 0.22), rod([0, 0.18, -0.6], [0, 0.06, -1.1], 0.2, 0.05)), (x, y) => 0.03 - y); // prettier-ignore
      s.net(f, [-0.7, -0.1, -1.3, 0.7, 1.8, 1], h, S.fur, belly(0.76, 0.34, 0.5));
      s.push(T().move(-0.2, 1.46, -0.62).turn('x', -0.08).turn('z', 0.08).scale(1.3));
      house(s);
      s.pop();
    },
    arm: (s, h) => limb(s, h, 0.2, 0.12, 0.11, S.fur),
    fore(s, h) {
      limb(s, h, 0.16, 0.11, 0.13, S.fur);
    },
    mouthAt: [0, -0.34, 0.8],
    mouth(s) {
      shout(s, HEADS.snail.skull(), this.mouthAt, 0.44, 0.24, { way: [0, -0.32, 0.94], lift: 0.05, tongue: S.pink });
    },
  },
  bat: {
    size: 0.086,
    head: [0, 1.8, 0.08],
    armAt: [0.36, 1.26, 0],
    legAt: [0.18, 0.62, 0.04],
    float: 0.06,
    body(s, h) {
      const f = melt(0.22, egg(0, 0.94, 0, 0.5, 0.48, 0.44), egg(0, 1.24, 0.04, 0.44, 0.34, 0.38));
      s.net(f, [-0.7, 0.3, -0.6, 0.7, 1.75, 0.65], h, S.fur, belly(0.96, 0.36));
    },
    arm(s) {
      // a wing: three long fingers and what is stretched between them. It hangs from the shoulder
      const skin = poly([[-0.1, 0.12, 0.04], [0.16, 0.06, 0.06], [0.34, -0.5, 0.04], [0.42, -1.18, 0.02], [0.1, -0.86, 0.08], [-0.12, -1.02, 0.02], [-0.26, -0.7, 0.08], [-0.46, -0.72, 0.02], [-0.34, -0.2, 0.1]], 0.4); // prettier-ignore
      s.push(
        T()
          .turn('y', 0.2)
          .scale(1.3)
          .turn('x', PI / 2),
      );
      const bend = (x) => -abs(x) * 0.12;
      s.plate(skin, { y0: -0.03, y1: 0.03, b: 0.018, bl: 0.018, top: S.x1, side: S.mark, edge: S.mark, low: S.mark, lift: bend, under: bend }); // prettier-ignore
      s.pop();
      s.push(T().turn('y', 0.2).scale(1.3));
      for (const [x, y] of [[0.42, -1.18], [-0.12, -1.02], [-0.46, -0.72]]) s.tube([[0.1, 0.02, 0.03], [0.05 + x * 0.5 + 0.06, y * 0.5, 0.04], [x, y, 0.0]], (t) => 0.07 - 0.045 * t, S.fur, 6); // prettier-ignore
      s.pop();
    },
    leg(s) {
      s.tube([[0, 0.12, 0], [0, -0.16, 0.02], [0, -0.34, 0.04]], 0.075, S.mark, 7); // prettier-ignore
      for (const a of [-0.5, 0, 0.5]) s.tube([[0, -0.32, 0.02], [sin(a) * 0.16, -0.39, 0.02 + cos(a) * 0.16], [sin(a) * 0.2, -0.45, 0.04 + cos(a) * 0.2]], (t) => 0.06 - 0.02 * t, S.pink, 6); // prettier-ignore
    },
    mouthAt: [0, -0.36, 0.72],
    mouth(s) {
      shout(s, HEADS.bat.skull(), this.mouthAt, 0.35, 0.25, { way: [0, -0.34, 0.84], lift: 0.05, tongue: S.pink, tooth: true }); // prettier-ignore
    },
  },
  goat: {
    size: 0.082,
    head: [0, 2.14, 0.14],
    armAt: [0.44, 1.38, 0.12],
    foreAt: [0, -0.36, 0],
    legAt: [0.26, 0.76, 0],
    tailAt: [0, 1.12, -0.46],
    body(s, h) {
      // a fleece in soft lumps
      const f = melt(0.16, egg(0, 1.04, -0.02, 0.56, 0.5, 0.48), rod([0, 1.3, 0.02], [0, 1.78, 0.1], 0.42, 0.34), ...Array.from({ length: 7 }, (_, i) => egg(cos((i / 7) * PI * 2) * 0.42, 0.72, sin((i / 7) * PI * 2) * 0.34, 0.22, 0.2, 0.22))); // prettier-ignore
      s.net(f, [-0.85, 0.35, -0.75, 0.85, 2.1, 0.8], h * 1.05, S.fur, belly(1.12, 0.34, 0.62));
    },
    arm: (s, h) => limb(s, h, 0.34, 0.16, 0.13, S.fur),
    fore(s, h) {
      limb(s, h, 0.24, 0.13, 0.12, S.fur);
      hoof(s, -0.26, 0);
    },
    leg(s, h) {
      limb(s, h, 0.42, 0.2, 0.13, S.fur);
      hoof(s, -0.45, 0.02, 1.15);
    },
    tail: (s, h) =>
      s.net(rod([0, 0, 0], [0, 0.34, -0.22], 0.16, 0.06), [-0.3, -0.3, -0.45, 0.3, 0.55, 0.3], h, S.white),
    /** always busy with something */
    chew: true,
    mouthAt: [0, -0.46, 0.98],
    mouth(s) {
      shout(s, HEADS.goat.skull(), this.mouthAt, 0.34, 0.22, { from: [0, -0.28, 0.42], way: [0, -0.22, 0.62], lift: 0.05, tongue: S.pink }); // prettier-ignore
    },
  },
  dumpling: {
    size: 0.104,
    head: [0, 1.28, 0],
    armAt: [0.94, 1.1, 0.1],
    legAt: [0.32, 0.36, 0],
    body(s) {
      // it does not leave the house without its house
      s.push(T().move(0, 1.28, 0));
      basket(s, 0.96, -0.86, -0.38, 1);
      s.lathe(
        [
          [0, -0.86, S.x2],
          [0.9, -0.86, S.x2],
        ].reverse(),
        24,
      );
      s.pop();
    },
    arm: (s, h) => s.net(melt(0.08, rod([0, 0, 0], [0, -0.26, 0], 0.16, 0.13), egg(0, -0.34, 0, 0.17, 0.16, 0.16)), [-0.35, -0.65, -0.35, 0.35, 0.3, 0.35], h, S.fur), // prettier-ignore
    leg(s, h) {
      s.net(both(0.05, melt(0.08, rod([0, 0.12, 0], [0, -0.16, 0], 0.17, 0.15), egg(0, -0.2, 0.08, 0.21, 0.16, 0.28)), (x, y) => -0.35 - y), [-0.4, -0.5, -0.4, 0.4, 0.4, 0.5], h, S.fur); // prettier-ignore
    },
    mouthAt: [0, -0.12, 0.86],
    mouth(s) {
      shout(s, HEADS.dumpling.skull(), this.mouthAt, 0.26, 0.22, { way: [0, -0.12, 0.92], lift: 0.05, tongue: S.pink });
    },
  },
  dragon: {
    size: 0.088,
    head: [0, 1.96, 0.12],
    armAt: [0.5, 1.26, 0.18],
    foreAt: [0, -0.26, 0],
    legAt: [0.36, 0.54, 0.02],
    tailAt: [0, 0.6, -0.42],
    body(s, h) {
      const f = melt(0.26, egg(0, 0.86, 0, 0.68, 0.6, 0.56), egg(0, 1.3, 0.06, 0.5, 0.42, 0.42));
      s.net(f, [-0.9, 0.15, -0.75, 0.9, 1.9, 0.8], h, S.fur, belly(0.92, 0.48, 0.72));
      // three lines on a belly that has never missed a meal
      for (const [y, w] of [[1.16, 0.28], [0.92, 0.36], [0.68, 0.32]]) s.tube(smooth([-1, -0.5, 0, 0.5, 1].map((x) => { let z = 1; for (let i = 0; i < 40; i++) z -= f(x * w, y - 0.05 * (1 - x * x), z) * 0.6; return [x * w, y - 0.05 * (1 - x * x), z]; }), 2), (t) => 0.03 * sin(PI * (t * 0.9 + 0.05)) + 0.006, S.x1, 5); // prettier-ignore
    },
    arm: (s, h) => limb(s, h, 0.26, 0.16, 0.13, S.fur),
    fore(s, h) {
      limb(s, h, 0.18, 0.13, 0.14, S.fur);
      for (const a of [-0.5, 0, 0.5]) s.tube([[sin(a) * 0.1, -0.26, 0.05], [sin(a) * 0.17, -0.38, 0.1]], (t) => 0.055 * (1 - t) + 0.012, S.x1, 6); // prettier-ignore
    },
    leg(s, h) {
      s.net(both(0.05, melt(0.1, rod([0, 0.04, 0], [0, -0.26, 0.02], 0.26, 0.2), egg(0, -0.4, 0.12, 0.26, 0.17, 0.34)), (x, y) => -0.54 - y), [-0.45, -0.7, -0.45, 0.45, 0.45, 0.6], h, S.fur); // prettier-ignore
      toes(s, 0, -0.42, 0.44, 1.3, S.x1);
    },
    tail(s) {
      const line = smooth([[0, 0, 0.16], [0, -0.22, -0.3], [0.16, -0.26, -0.74], [0.5, -0.04, -1.0], [0.7, 0.3, -1.0]], 4); // prettier-ignore
      s.tube(line, (t) => 0.3 * (1 - t) ** 0.8 + 0.06, S.fur, 9);
      // the mane goes on to the very end
      for (let i = 1; i < 4; i++) {
        const [x, y, z] = line[i * 4 - 1];
        s.tube([[x, y + 0.12, z], [x, y + 0.4 - i * 0.03, z - 0.1], [x + 0.02, y + 0.46 - i * 0.04, z - 0.28]], (t) => 0.13 * (1 - t) + 0.02, S.mark, 6); // prettier-ignore
      }
      for (const [x, y, r] of [[0.0, 0.46, 0.15], [0.26, 0.34, 0.13], [-0.22, 0.36, 0.13]]) s.tube([[0.7, 0.26, -1.0], [0.7 + x * 0.7, 0.3 + y * 0.8, -1.02], [0.7 + x * 1.3, 0.3 + y * 1.25, -0.94]], (t) => r * (1 - t) + 0.025, S.mark, 7); // prettier-ignore
    },
    mouthAt: [0, -0.42, 1.08],
    mouth(s) {
      shout(s, HEADS.dragon.skull(), this.mouthAt, 0.33, 0.22, { from: [0, -0.14, 0.5], way: [0, -0.28, 0.6], lift: 0.05, tongue: S.x2, tooth: true }); // prettier-ignore
    },
  },
};
/** a dark hoof, its sole at y - 0.31 */
function hoof(s, y, z, k = 1) {
  s.push(T().move(0, y, z).scale(k));
  s.lathe([[0, -0.265, S.mark], [0.1, -0.265, S.mark], [0.2, -0.255, S.mark], [0.16, -0.02, S.mark], [0.1, 0.0, S.mark]].reverse(), 12); // prettier-ignore
  s.pop();
}
