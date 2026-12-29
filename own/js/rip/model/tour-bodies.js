// What those of the World Tour have below the chin. The same measures and names as in bodies.js
import { T, poly, curve, smooth, melt, both, egg, rod } from './geo.js';
import { S } from './colours.js';
import { TOUR_HEADS as HEADS, plates, sprout } from './tour-heads.js';
import { limb, toes, shout, feathers } from './limbs.js';
const { PI, cos, sin, abs, hypot } = Math;
/** a white sock and a hoof, its sole at y - 0.32 */
const hoof = (s, y, z, k = 1) => {
  s.push(T().move(0, y, z).scale(k));
  s.lathe([[0.1, 0.08, S.white], [0.16, 0.05, S.white], [0.17, -0.08, S.white], [0.17, -0.09, S.mark], [0.21, -0.26, S.mark], [0.1, -0.265, S.mark], [0, -0.265, S.mark]].reverse(), 14); // prettier-ignore
  s.pop();
};
export const TOUR_BODIES = {
  axolotl: {
    size: 0.088,
    head: [0, 1.98, 0.06],
    armAt: [0.46, 1.24, 0.1],
    foreAt: [0, -0.32, 0],
    legAt: [0.28, 0.46, 0],
    tailAt: [0, 0.6, -0.36],
    body(s, h) {
      const f = melt(0.3, egg(0, 0.82, 0, 0.56, 0.56, 0.48), egg(0, 1.24, 0.02, 0.46, 0.4, 0.4));
      s.net(f, [-0.8, 0.1, -0.7, 0.8, 1.8, 0.7], h, S.fur, [S.pale, (x, y, z) => (z < 0 ? -1 : 0.36 - hypot(x, (y - 0.86) * 0.66))]); // prettier-ignore
    },
    arm: (s, h) => limb(s, h, 0.32, 0.15, 0.12, S.fur),
    fore(s, h) {
      limb(s, h, 0.24, 0.12, 0.12, S.fur);
      // four fingers, always spread
      const hand = melt(0.05, egg(0, -0.34, 0, 0.14, 0.12, 0.1), ...[-0.62, -0.2, 0.22, 0.64].map((a) => rod([sin(a) * 0.08, -0.36, 0], [sin(a) * 0.3, -0.36 - cos(a) * 0.24, 0.02], 0.055, 0.062))); // prettier-ignore
      s.net(hand, [-0.4, -0.75, -0.2, 0.4, -0.15, 0.2], h * 0.72, S.x2);
    },
    leg(s, h) {
      limb(s, h, 0.24, 0.2, 0.15, S.fur);
      const foot = melt(0.05, egg(0, -0.36, 0.06, 0.18, 0.1, 0.2), ...[-0.5, 0, 0.5].map((a) => rod([sin(a) * 0.1, -0.38, 0.12], [sin(a) * 0.36, -0.4, 0.12 + cos(a) * 0.24], 0.065, 0.07))); // prettier-ignore
      s.net(foot, [-0.45, -0.6, -0.25, 0.45, -0.15, 0.6], h * 0.8, S.x2);
    },
    tail(s) {
      // a rudder: thick in the middle, a thin frill above and below
      const line = smooth([[0, 0, 0.1], [0, -0.16, -0.34], [0.06, -0.1, -0.76], [0.16, 0.18, -1.1], [0.22, 0.5, -1.22]], 3); // prettier-ignore
      s.tube(line, (t) => 0.24 * (1 - t) + 0.05, S.fur, 8);
      s.push(
        T()
          .move(0.03, 0, 0)
          .turn('y', PI / 2 + 0.14)
          .turn('x', PI / 2),
      );
      s.plate(curve([[-0.02, 0.1], [0.3, 0.26], [0.7, 0.34], [1.06, 0.66], [1.36, 0.98], [1.42, 0.5], [1.12, -0.06], [0.7, -0.4], [0.24, -0.34]], 3), { y0: -0.045, y1: 0.045, b: 0.03, bl: 0.03, top: S.mark, side: S.mark, edge: S.mark, low: S.mark }); // prettier-ignore
      s.pop();
    },
    mouthAt: [0, -0.36, 0.72],
    mouth(s) {
      shout(s, HEADS.axolotl.skull(), this.mouthAt, 0.56, 0.25, { way: [0, -0.33, 0.95], lift: 0.05, tongue: S.pink });
    },
  },
  colibri: {
    size: 0.084,
    head: [0, 1.86, 0.08],
    armAt: [0.36, 1.26, -0.06],
    legAt: [0.17, 0.62, 0.06],
    tailAt: [0, 0.6, -0.26],
    // it never sits: its wings hum, whatever the rest of it is doing
    float: 0.34,
    hum: 0.3,
    body(s, h) {
      const f = melt(0.22, egg(0, 1.2, 0.02, 0.44, 0.42, 0.42), rod([0, 1.0, 0], [0, 0.6, -0.16], 0.4, 0.24));
      s.net(f, [-0.65, 0.2, -0.6, 0.65, 1.75, 0.6], h, S.fur, [S.pale, (x, y, z) => (z < 0 ? -1 : 0.3 - hypot(x, (y - 0.92) * 0.6))]); // prettier-ignore
    },
    arm(s) {
      s.push(T().turn('y', 0.3));
      feathers(s, [[1.05, 0.12, -0.5, -0.08], [1.4, 0.13, -0.26, -0.03], [1.62, 0.14, -0.02, 0.02]], S.mark, S.pale); // prettier-ignore
      s.pop();
      s.push(T().move(0, -0.08, 0.02));
      s.ball(0.17, 0.2, 0.14, S.fur, 14, 9);
      s.pop();
    },
    leg(s) {
      // feet it has hardly ever used
      s.tube([[0, 0.1, 0], [0, -0.16, 0.03]], 0.05, S.x1, 7); // prettier-ignore
      for (const a of [-0.5, 0, 0.5]) s.tube([[0, -0.15, 0.02], [sin(a) * 0.14, -0.21, 0.13], [sin(a) * 0.17, -0.29, 0.17]], (t) => 0.045 - 0.015 * t, S.x1, 6); // prettier-ignore
    },
    tail(s) {
      s.push(T().turn('x', 0.45));
      for (const a of [-0.34, 0.34, 0]) feathers(s, [[a ? 0.74 : 0.6, 0.12, a, a ? 0 : -0.04]], a ? S.mark : S.x2, a ? S.fur : S.x2); // prettier-ignore
      s.pop();
    },
    mouthAt: [0, -0.3, 0.7],
    mouth(s) {
      // the lower half of the beak has nothing to say, so the smile sits under it
      shout(s, HEADS.colibri.skull(), this.mouthAt, 0.26, 0.2, { way: [0, -0.32, 0.86], lift: 0.05, tongue: S.pink });
    },
  },
  bee: {
    size: 0.092,
    head: [0, 1.76, 0.06],
    armAt: [0.44, 1.12, 0.12],
    foreAt: [0, -0.26, 0],
    legAt: [0.24, 0.5, 0.04],
    wingAt: [0.14, 1.2, -0.34],
    tailAt: [0, 0.62, -0.42],
    float: 0.2,
    hum: 0.4,
    body(s, h) {
      const f = melt(0.2, egg(0, 1.12, 0.02, 0.48, 0.42, 0.42), egg(0, 0.76, -0.08, 0.62, 0.54, 0.58));
      s.net(f, [-0.8, 0.1, -0.85, 0.8, 1.7, 0.7], h, S.fur, [S.mark, (x, y, z) => { const t = y - z * 0.3; return Math.max(0.1 - abs(t - 1.02), 0.1 - abs(t - 0.6)); }]); // prettier-ignore
    },
    arm: (s, h) => limb(s, h, 0.26, 0.11, 0.1, S.mark),
    fore(s, h) {
      limb(s, h, 0.22, 0.1, 0.1, S.mark);
      s.push(T().move(0, -0.32, 0));
      s.ball(0.16, 0.16, 0.16, S.x1, 14, 9);
      s.pop();
    },
    leg(s, h) {
      limb(s, h, 0.22, 0.12, 0.11, S.mark);
      // pollen on both boots
      s.net(egg(0, -0.34, 0.06, 0.2, 0.16, 0.24), [-0.3, -0.6, -0.3, 0.3, -0.1, 0.4], h * 0.9, S.x1);
    },
    tail: (s) => s.tube([[0, 0.02, 0.1], [0, -0.06, -0.16], [0, -0.1, -0.3]], (t) => 0.15 * (1 - t) + 0.045, S.mark, 9), // prettier-ignore
    wing(s) {
      s.push(T().turn('x', PI / 2));
      const pane = (out, y) => s.plate(curve(out, 4), { y0: -0.03 + y, y1: 0.03 + y, b: 0.025, bl: 0.02, top: S.pale, side: S.pale, edge: S.white, low: S.pale }); // prettier-ignore
      pane(
        [
          [-0.02, 0.08],
          [0.34, -0.1],
          [0.62, 0.0],
          [0.6, 0.32],
          [0.3, 0.42],
        ],
        -0.03,
      );
      pane(
        [
          [0, -0.1],
          [0.3, 0.16],
          [0.6, 0.62],
          [0.42, 0.9],
          [0.1, 0.72],
          [-0.06, 0.2],
        ],
        0.03,
      );
      s.pop();
    },
    mouthAt: [0, -0.32, 0.8],
    mouth(s) {
      shout(s, HEADS.bee.skull(), this.mouthAt, 0.32, 0.26, { way: [0, -0.34, 0.92], lift: 0.05, tongue: S.x2 });
    },
  },
  sealion: {
    size: 0.088,
    head: [0, 1.92, 0.14],
    armAt: [0.5, 1.12, 0.12],
    legAt: [0.2, 0.2, -0.34],
    body(s, h) {
      // like a skittle that has sat down
      const f = melt(0.3, egg(0, 0.6, -0.08, 0.72, 0.58, 0.66), rod([0, 0.9, 0.02], [0, 1.56, 0.08], 0.56, 0.46));
      s.net(both(0.05, f, (x, y) => 0.03 - y), [-0.95, -0.1, -0.95, 0.95, 2, 0.8], h * 1.05, S.fur, [S.pale, (x, y, z) => (z < 0 ? -1 : 0.4 - hypot(x * 0.95, (y - 0.86) * 0.62))]); // prettier-ignore
    },
    arm(s, h) {
      // a flipper: broad, flat, made for clapping
      const f = melt(0.08, egg(0, -0.12, 0, 0.2, 0.26, 0.13), rod([0, -0.24, 0], [0.04, -0.72, 0.03], 0.17, 0.12));
      const flat = (x, y, z) => f(x * 0.78, y, z * 1.7) / 1.5;
      s.net(flat, [-0.42, -1.05, -0.25, 0.42, 0.3, 0.25], h * 0.9, S.fur, [S.mark, (x, y) => -0.62 - y]);
    },
    leg(s, h) {
      const f = melt(0.05, rod([0, 0, 0], [0.24, -0.08, -0.3], 0.17, 0.11), rod([0.24, -0.08, -0.3], [0.62, -0.1, -0.42], 0.12, 0.08), rod([0.24, -0.08, -0.3], [0.42, -0.1, -0.62], 0.12, 0.08)); // prettier-ignore
      s.net(f, [-0.3, -0.35, -0.85, 0.85, 0.3, 0.3], h, S.fur, [S.mark, (x, y, z) => x - z - 0.86]);
    },
    mouthAt: [0, -0.4, 0.8],
    mouth(s) {
      shout(s, HEADS.sealion.chops(), this.mouthAt, 0.24, 0.2, { way: [0, -0.4, 0.84], lift: 0.05, tongue: S.pink });
    },
  },
  pelican: {
    size: 0.09,
    head: [0, 1.96, 0.06],
    armAt: [0.56, 1.3, -0.04],
    legAt: [0.26, 0.52, 0.04],
    tailAt: [0, 0.7, -0.5],
    body(s, h) {
      const f = melt(0.26, egg(0, 0.94, -0.04, 0.7, 0.6, 0.64), rod([0, 1.2, 0], [0, 1.64, 0.04], 0.44, 0.34));
      s.net(f, [-0.9, 0.2, -0.9, 0.9, 2.05, 0.85], h * 1.05, S.fur, [S.pale, (x, y, z) => (z < 0 ? -1 : 0.46 - hypot(x * 0.95, (y - 0.94) * 0.86))]); // prettier-ignore
    },
    arm(s) {
      s.push(T().turn('y', 0.35));
      feathers(s, [[0.86, 0.19, -0.4, -0.1], [1.04, 0.21, -0.14, -0.04], [1.08, 0.24, 0.12, 0.03]], S.mark, S.fur); // prettier-ignore
      s.pop();
      s.push(T().move(0, -0.12, 0.02));
      s.ball(0.25, 0.32, 0.19, S.fur, 16, 10);
      s.pop();
    },
    leg(s) {
      s.tube([[0, 0.05, 0], [0, -0.26, 0.02], [0, -0.46, 0]], 0.075, S.x2, 8); // prettier-ignore
      s.push(T().move(0, -0.52, 0.02));
      s.plate(poly([[-0.08, 0.12, 0.05], [-0.31, -0.4, 0.05], [-0.12, -0.35, 0.02], [0, -0.5, 0.05], [0.12, -0.35, 0.02], [0.31, -0.4, 0.05], [0.08, 0.12, 0.05]]), { y0: 0, y1: 0.085, b: 0.03, top: S.x2, side: S.x2, edge: S.x2 }); // prettier-ignore
      s.pop();
    },
    tail(s) {
      s.push(T().turn('x', 1.05));
      for (const a of [-0.36, 0.36, 0]) feathers(s, [[0.5, 0.17, a, a ? 0 : -0.04]], S.mark, S.fur);
      s.pop();
    },
    /** what drops is the bag. There is always room for one more */
    jaw: true,
    mouthAt: [0, -0.2, 0.5],
    mouth(s, h) {
      s.push(T().move(0, 0.2, -0.5));
      s.net(HEADS.pelican.bag(), [-0.75, -1.05, 0.1, 0.75, 0.2, 1.95], h * 1.2, S.x2, [S.pupil, (x, y) => y + 0.13]);
      s.pop();
    },
  },
  horse: {
    size: 0.082,
    head: [0, 2.22, 0.12],
    armAt: [0.46, 1.42, 0.12],
    foreAt: [0, -0.38, 0],
    legAt: [0.27, 0.78, 0],
    tailAt: [0, 0.96, -0.42],
    body(s, h) {
      const f = melt(0.26, egg(0, 1.06, -0.02, 0.56, 0.52, 0.48), rod([0, 1.3, 0.02], [0, 1.84, 0.1], 0.46, 0.38));
      s.net(f, [-0.8, 0.3, -0.7, 0.8, 2.2, 0.75], h, S.fur, [S.pale, (x, y, z) => (z < 0 ? -1 : 0.34 - hypot(x, (y - 1.06) * 0.72))]); // prettier-ignore
    },
    arm: (s, h) => limb(s, h, 0.36, 0.17, 0.14, S.fur),
    fore(s, h) {
      limb(s, h, 0.24, 0.14, 0.13, S.fur);
      hoof(s, -0.24, 0);
    },
    leg(s, h) {
      limb(s, h, 0.42, 0.23, 0.15, S.fur);
      hoof(s, -0.46, 0.03, 1.22);
    },
    tail(s, h) {
      // as well brushed as the mane, and in the same wind
      const f = melt(0.09, rod([0, 0, 0.06], [0.1, 0.12, -0.3], 0.13, 0.2), rod([0.1, 0.12, -0.3], [0.5, -0.22, -0.56], 0.22, 0.2), rod([0.5, -0.22, -0.56], [1.06, -0.3, -0.56], 0.18, 0.04), rod([0.3, -0.1, -0.5], [0.72, -0.62, -0.6], 0.18, 0.04)); // prettier-ignore
      s.net(f, [-0.3, -0.8, -0.95, 1.2, 0.45, 0.3], h * 1.15, S.x1);
    },
    mouthAt: [0, -0.52, 0.98],
    mouth(s) {
      shout(s, HEADS.horse.skull(), this.mouthAt, 0.36, 0.24, { from: [0, -0.3, 0.42], way: [0, -0.26, 0.62], lift: 0.05, tongue: S.pink, tooth: true }); // prettier-ignore
    },
  },
  raptor: {
    size: 0.085,
    head: [0, 2.02, 0.42],
    armAt: [0.4, 1.34, 0.32],
    foreAt: [0, -0.26, 0.02],
    legAt: [0.34, 0.86, -0.06],
    tailAt: [0, 0.98, -0.42],
    body(s, h) {
      const f = melt(0.28, egg(0, 0.98, -0.06, 0.52, 0.5, 0.6), rod([0, 1.2, 0.2], [0, 1.72, 0.36], 0.4, 0.34));
      s.net(f, [-0.75, 0.3, -0.9, 0.75, 2, 0.85], h, S.fur, [S.pale, (x, y, z) => 0.62 * z - 0.12 - hypot(x * 0.9, (y - 1.2) * 0.2)]); // prettier-ignore
    },
    arm: (s, h) => limb(s, h, 0.26, 0.13, 0.1, S.fur),
    fore(s, h) {
      s.push(T().turn('y', 0.6));
      feathers(s, [[0.5, 0.11, -0.5, -0.03], [0.56, 0.12, -0.16, 0.01]], S.mark, S.x1); // prettier-ignore
      s.pop();
      limb(s, h, 0.24, 0.1, 0.08, S.fur);
      // the tiny hands of somebody with very large plans
      for (const a of [-0.45, 0, 0.45]) s.tube([[sin(a) * 0.06, -0.28, 0.02], [sin(a) * 0.17, -0.42, 0.08], [sin(a) * 0.18, -0.48, 0.16]], (t) => 0.05 * (1 - t * 0.7), S.pale, 6); // prettier-ignore
    },
    leg(s, h) {
      const f = melt(0.1, egg(0, -0.06, 0, 0.27, 0.36, 0.34), rod([0, -0.3, -0.06], [0, -0.48, -0.14], 0.14, 0.1), rod([0, -0.48, -0.14], [0, -0.74, 0], 0.09, 0.1)); // prettier-ignore
      s.net(f, [-0.45, -0.95, -0.5, 0.45, 0.45, 0.5], h, S.fur);
      for (const a of [-0.42, 0, 0.42]) s.tube([[0, -0.78, -0.04], [sin(a) * 0.24, -0.8, cos(a) * 0.24], [sin(a) * 0.36, -0.81, cos(a) * 0.38]], (t) => 0.085 - 0.03 * t, S.x2, 7); // prettier-ignore
    },
    tail(s) {
      const line = smooth(
        [
          [0, -0.04, 0.2],
          [0, 0.0, -0.3],
          [0, 0.14, -0.78],
          [0.04, 0.36, -1.12],
        ],
        4,
      );
      s.tube(line, (t) => 0.3 * (1 - t) ** 0.8 + 0.06, S.fur, 9);
      s.push(T().move(0.04, 0.3, -1.0).turn('x', 1.25));
      for (const a of [-0.5, 0.5, 0]) feathers(s, [[0.66, 0.14, a, a ? 0 : -0.04]], a ? S.mark : S.x1, a ? S.x1 : S.x2); // prettier-ignore
      s.pop();
    },
    mouthAt: [0, -0.42, 1.12],
    mouth(s) {
      shout(s, HEADS.raptor.skull(), this.mouthAt, 0.35, 0.21, { from: [0, -0.22, 0.56], way: [0, -0.2, 0.7], lift: 0.05, tooth: true, tongue: S.pink }); // prettier-ignore
    },
  },
  tortoise: {
    size: 0.092,
    head: [0, 1.84, 0.3],
    armAt: [0.62, 1.14, 0.14],
    foreAt: [0, -0.26, 0],
    legAt: [0.34, 0.42, 0.04],
    tailAt: [0, 0.42, -0.5],
    shell: () => egg(0, 1.0, -0.2, 0.92, 0.94, 0.72),
    body(s, h) {
      const q = this.shell(),
        f = melt(0.14, egg(0, 0.94, 0.06, 0.66, 0.68, 0.48), rod([0, 1.3, 0.14], [0, 1.7, 0.24], 0.28, 0.24));
      s.net(q, [-1.1, 0, -1.1, 1.1, 2.1, 0.7], h * 1.2, S.x1);
      s.net(f, [-0.9, 0.1, -0.6, 0.9, 2, 0.85], h, S.fur, [S.pale, (x, y, z) => (y > 1.42 ? -1 : 0.62 - hypot(x * 1.1, (y - 0.92) * 0.92))]); // prettier-ignore
      s.tube(Array.from({ length: 24 }, (_, i) => [cos((i / 24) * PI * 2) * 0.9, 1.0 + sin((i / 24) * PI * 2) * 0.92, 0.02]), 0.1, S.mark, 7, { loop: true }); // prettier-ignore
      plates(s, q, [0, 1.0, -0.2], 0.78);
      sprout(s, [0.06, 1.88, -0.3], 0.72);
    },
    arm: (s, h) => limb(s, h, 0.26, 0.2, 0.17, S.fur),
    fore(s, h) {
      limb(s, h, 0.26, 0.17, 0.18, S.fur);
      toes(s, 0, -0.36, 0.13, 1);
    },
    leg(s, h) {
      s.net(both(0.05, melt(0.1, rod([0, 0, 0], [0, -0.22, 0], 0.26, 0.24), egg(0, -0.32, 0.08, 0.27, 0.16, 0.3)), (x, y) => -0.42 - y), [-0.4, -0.55, -0.4, 0.4, 0.35, 0.5], h, S.fur); // prettier-ignore
      toes(s, 0, -0.33, 0.36, 1.1);
    },
    tail: (s) => s.tube([[0, 0, 0.1], [0, -0.05, -0.2], [0, 0.02, -0.4]], (t) => 0.13 * (1 - t) + 0.03, S.fur, 7), // prettier-ignore
    mouthAt: [0, -0.28, 0.84],
    mouth(s) {
      shout(s, HEADS.tortoise.skull(), this.mouthAt, 0.36, 0.22, { way: [0, -0.32, 0.92], lift: 0.05, tongue: S.pink }); // prettier-ignore
    },
  },
};
