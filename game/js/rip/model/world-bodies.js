// What those of the five new places have below the chin. The same measures and names as in bodies.js
import { ZOO_BODIES } from './zoo.js';
import { T, poly, curve, smooth, melt, both, egg, rod } from './geo.js';
import { S } from './colours.js';
import { ROUND, mark } from './face.js';
import { WORLD_HEADS as HEADS, upright, glassWing, fin, rope, star, paddle, sail, tuft } from './world-heads.js';
import { limb, toes, shout } from './limbs.js';
import { MET_BODIES } from './met-bodies.js';
const { PI, cos, sin, abs, hypot } = Math;
/** a belly of another colour: up to y, as wide as r */
const belly = (y, r, k = 0.7, slot = S.pale) => [slot, (x, q, z) => (z < 0 ? -1 : r - hypot(x, (q - y) * k))];
/** a soft foot, flat below: its middle at y, its sole at floor */
const foot = (s, h, y, floor, size, slot, z = 0.1) =>
  s.net(both(0.04, egg(0, y, z, ...size), (x, q) => floor - q), [-size[0] - 0.14, floor - 0.14, z - size[2] - 0.12, size[0] + 0.14, y + size[1] + 0.12, z + size[2] + 0.14], h, slot); // prettier-ignore
/** a hand with three short fingers */
const hand = (s, h, y, k, slot) =>
  s.net(melt(0.04, egg(0, y, 0, 0.14 * k, 0.13 * k, 0.11 * k), ...[-0.5, 0, 0.5].map((a) => rod([sin(a) * 0.08, y - 0.04, 0], [sin(a) * 0.2 * k, y - 0.06 - cos(a) * 0.15 * k, 0.03], 0.055 * k, 0.05 * k))), [-0.36, y - 0.4, -0.22, 0.36, y + 0.26, 0.22], h * 0.85, slot); // prettier-ignore
export const WORLD_BODIES = {
  redpanda: ZOO_BODIES.redpanda,
  giraffe: ZOO_BODIES.giraffe,

  marmot: {
    size: 0.09,
    head: [0, 1.76, 0.1],
    armAt: [0.5, 1.1, 0.18],
    foreAt: [0, -0.26, 0],
    legAt: [0.3, 0.4, 0.06],
    tailAt: [0, 0.4, -0.5],
    body(s, h) {
      // somebody who has to sleep eight months on what is in here
      const f = melt(0.26, egg(0, 0.76, 0, 0.72, 0.6, 0.6), egg(0, 1.16, 0.04, 0.52, 0.42, 0.44));
      s.net(f, [-0.95, 0.05, -0.8, 0.95, 1.75, 0.8], h * 1.05, S.fur, belly(0.86, 0.5, 0.72, S.x3));
    },
    arm: (s, h) => limb(s, h, 0.26, 0.15, 0.12, S.fur),
    fore(s, h) {
      limb(s, h, 0.18, 0.12, 0.11, S.fur);
      hand(s, h, -0.28, 1, S.mark);
    },
    leg(s, h) {
      limb(s, h, 0.14, 0.2, 0.15, S.fur);
      foot(s, h, -0.28, -0.4, [0.2, 0.15, 0.3], S.mark);
    },
    tail: (s, h) => s.net(melt(0.1, rod([0, 0, 0.1], [0.12, -0.12, -0.3], 0.16, 0.2), rod([0.12, -0.12, -0.3], [0.46, 0.04, -0.6], 0.22, 0.12)), [-0.35, -0.5, -0.9, 0.75, 0.35, 0.4], h * 1.1, S.fur, [S.mark, (x) => x - 0.26]), // prettier-ignore
    mouthAt: [0, -0.42, 0.88],
    mouth(s) {
      shout(s, HEADS.marmot.chops(), this.mouthAt, 0.25, 0.19, { from: [0, -0.2, 0.6], way: [0, -0.24, 0.42], lift: 0.05, tongue: S.pink }); // prettier-ignore
    },
  },
  macaque: {
    size: 0.087,
    head: [0, 1.94, 0.08],
    armAt: [0.5, 1.28, 0.1],
    foreAt: [0, -0.38, 0],
    legAt: [0.27, 0.56, 0.02],
    tailAt: [0, 0.66, -0.44],
    body(s, h) {
      const f = melt(0.26, egg(0, 0.86, 0, 0.66, 0.56, 0.56), egg(0, 1.28, 0.02, 0.54, 0.42, 0.44));
      s.net(f, [-0.9, 0.15, -0.75, 0.9, 1.85, 0.75], h, S.fur, belly(0.98, 0.42, 0.62));
      // the end of the beard, over a chest it is proud of
      for (const [x, L] of [[-0.2, 0.24], [0, 0.34], [0.2, 0.24]]) tuft(s, [x, 1.36, 0.42], [x * 1.3, 1.36 - L, 0.56], 0.16, S.pale, 0.02); // prettier-ignore
    },
    arm: (s, h) => limb(s, h, 0.38, 0.18, 0.14, S.fur),
    fore(s, h) {
      limb(s, h, 0.26, 0.16, 0.12, S.fur);
      hand(s, h, -0.38, 1.1, S.x1);
    },
    leg(s, h) {
      limb(s, h, 0.3, 0.22, 0.15, S.fur);
      foot(s, h, -0.44, -0.56, [0.19, 0.14, 0.31], S.x1);
    },
    tail: (s) => tuft(s, [0, 0, 0.1], [0, 0.12, -0.34], 0.2, S.fur, 0.06),
    mouthAt: [0, -0.4, 0.92],
    mouth(s) {
      shout(s, HEADS.macaque.chops(), this.mouthAt, 0.29, 0.21, { from: [0, -0.2, 0.55], way: [0, -0.24, 0.42], lift: 0.05, tongue: S.pink }); // prettier-ignore
    },
  },
  panda: {
    size: 0.092,
    head: [0, 1.76, 0.1],
    armAt: [0.6, 1.16, 0.12],
    foreAt: [0, -0.3, 0],
    legAt: [0.36, 0.42, 0.1],
    body(s, h) {
      // white with a dark shawl. Mostly belly
      const f = melt(0.28, egg(0, 0.78, 0.02, 0.8, 0.66, 0.68), egg(0, 1.2, 0, 0.6, 0.42, 0.48));
      s.net(f, [-1.05, 0, -0.85, 1.05, 1.8, 0.9], h * 1.05, S.fur, [S.mark, (x, y, z) => y - 1.12 + (z > 0 ? -0.34 * z : 0) + 0.12 * abs(x)]); // prettier-ignore
    },
    arm: (s, h) => limb(s, h, 0.3, 0.23, 0.2, S.mark),
    fore(s, h) {
      s.net(melt(0.1, rod([0, 0, 0], [0, -0.2, 0], 0.2, 0.19), egg(0, -0.28, 0.03, 0.21, 0.19, 0.19)), [-0.4, -0.65, -0.4, 0.4, 0.35, 0.4], h, S.mark); // prettier-ignore
    },
    leg(s, h) {
      s.net(both(0.05, melt(0.1, rod([0, 0.02, 0], [0, -0.16, 0.04], 0.27, 0.22), egg(0, -0.26, 0.12, 0.26, 0.19, 0.34)), (x, y) => -0.42 - y), [-0.45, -0.58, -0.45, 0.45, 0.45, 0.62], h, S.mark); // prettier-ignore
    },
    mouthAt: [0, -0.44, 0.96],
    mouth(s) {
      shout(s, HEADS.panda.chops(), this.mouthAt, 0.25, 0.18, { from: [0, -0.2, 0.62], way: [0, -0.24, 0.4], lift: 0.05, tongue: S.pink }); // prettier-ignore
    },
  },
  hippo: {
    size: 0.088,
    head: [0, 1.82, 0.08],
    armAt: [0.66, 1.08, 0.14],
    foreAt: [0, -0.24, 0],
    legAt: [0.4, 0.44, 0.04],
    tailAt: [0, 0.8, -0.66],
    body(s, h) {
      const f = melt(0.28, egg(0, 0.8, 0, 0.88, 0.68, 0.74), egg(0, 1.24, 0.02, 0.64, 0.42, 0.5));
      s.net(f, [-1.1, 0, -0.95, 1.1, 1.85, 0.95], h * 1.1, S.fur, belly(0.86, 0.58, 0.8));
    },
    arm: (s, h) => limb(s, h, 0.24, 0.22, 0.19, S.fur),
    fore(s, h) {
      limb(s, h, 0.22, 0.19, 0.2, S.fur);
      toes(s, 0, -0.34, 0.15, 1.2, S.pale);
    },
    leg(s, h) {
      s.net(both(0.05, melt(0.1, rod([0, 0.04, 0], [0, -0.24, 0], 0.27, 0.24), egg(0, -0.32, 0.06, 0.28, 0.16, 0.3)), (x, y) => -0.44 - y), [-0.45, -0.58, -0.45, 0.45, 0.45, 0.52], h, S.fur); // prettier-ignore
      toes(s, 0, -0.34, 0.34, 1.3, S.pale);
    },
    tail: (s) => s.tube(smooth([[0, 0, 0.1], [0.06, -0.06, -0.14], [0.2, 0.02, -0.26]], 2), (t) => 0.08 - 0.03 * t, S.mark, 6), // prettier-ignore
    mouthAt: [0, -0.42, 1.02],
    mouth(s) {
      // there is more of it than one thought
      const f = HEADS.hippo.skull(),
        o = { from: [0, -0.24, 0.3], lift: 0.05 };
      shout(s, f, this.mouthAt, 0.8, 0.38, { ...o, way: [0, -0.12, 0.6], tongue: S.pink });
      s.push(T().move(...this.mouthAt.map((v) => -v)));
      for (const e of [-1, 1]) s.decal(f, { ...o, way: [e * 0.34, -0.36, 0.6], out: poly([[-0.7, -0.9], [0.7, -0.9], [0.62, 0.8, 0.5], [-0.62, 0.8, 0.5]]), size: [0.11, 0.11], slot: S.white, lift: 0.1, rings: 2 }); // prettier-ignore
      s.pop();
    },
  },
  elephant: {
    size: 0.084,
    head: [0, 1.98, 0.1],
    armAt: [0.62, 1.24, 0.14],
    foreAt: [0, -0.3, 0],
    legAt: [0.36, 0.58, 0],
    tailAt: [0, 0.86, -0.62],
    body(s, h) {
      const f = melt(0.28, egg(0, 0.96, 0, 0.8, 0.64, 0.68), egg(0, 1.38, 0.02, 0.6, 0.42, 0.48));
      s.net(f, [-1.05, 0.15, -0.9, 1.05, 2, 0.9], h * 1.05, S.fur, belly(1.0, 0.5, 0.72));
    },
    arm: (s, h) => limb(s, h, 0.3, 0.22, 0.19, S.fur),
    fore(s, h) {
      s.net(both(0.04, rod([0, 0, 0], [0, -0.34, 0], 0.19, 0.21), (x, y) => -0.46 - y), [-0.4, -0.62, -0.4, 0.4, 0.35, 0.4], h, S.fur); // prettier-ignore
      nails(s, -0.4, 0.2, 0.85);
    },
    leg(s, h) {
      s.net(both(0.05, rod([0, 0.04, 0], [0, -0.44, 0.02], 0.28, 0.27), (x, y) => -0.58 - y), [-0.45, -0.74, -0.45, 0.45, 0.45, 0.45], h, S.fur); // prettier-ignore
      nails(s, -0.52, 0.27, 1);
    },
    tail(s) {
      s.tube(smooth([[0, 0, 0.1], [0.05, -0.2, -0.12], [0.16, -0.4, -0.18]], 2), 0.045, S.fur, 6); // prettier-ignore
      tuft(s, [0.15, -0.36, -0.18], [0.24, -0.62, -0.2], 0.1, S.mark, 0);
    },
    mouthAt: [0, -0.52, 0.58],
    mouth(s) {
      // under the trunk, where nobody looks, it has been smiling all along
      shout(s, melt(0.2, egg(0, -0.1, 0, 0.8, 0.66, 0.68), egg(0, -0.34, 0.3, 0.6, 0.32, 0.4)), this.mouthAt, 0.42, 0.2, { way: [0, -0.52, 0.7], lift: 0.04, tongue: S.pink }); // prettier-ignore
    },
  },
  cicada: {
    size: 0.09,
    head: [0, 1.74, 0.08],
    armAt: [0.46, 1.12, 0.16],
    foreAt: [0, -0.26, 0],
    legAt: [0.24, 0.48, 0.04],
    wingAt: [0.24, 1.26, -0.42],
    body(s, h) {
      // drums from here down, and a waistcoat over them
      const f = melt(0.18, egg(0, 1.1, 0.02, 0.56, 0.42, 0.46), egg(0, 0.7, -0.02, 0.56, 0.52, 0.52));
      s.net(f, [-0.8, 0, -0.7, 0.8, 1.7, 0.7], h, S.fur, [S.mark, (x, y, z) => (y > 0.96 ? 0.9 * abs(x) - 0.22 + (z < 0 ? 1 : 0) : 0.055 - abs(((y + 0.08 * abs(x)) % 0.24) - 0.12))]); // prettier-ignore
      for (const y of [1.2, 1.02]) {
        s.push(T().move(0, y, 0.47));
        s.ball(0.05, 0.05, 0.035, S.x2, 8, 5);
        s.pop();
      }
    },
    arm: (s, h) => limb(s, h, 0.26, 0.11, 0.09, S.mark),
    fore(s, h) {
      limb(s, h, 0.2, 0.09, 0.1, S.mark);
      hand(s, h, -0.28, 0.8, S.fur);
    },
    leg(s, h) {
      limb(s, h, 0.22, 0.12, 0.1, S.mark);
      foot(s, h, -0.36, -0.48, [0.17, 0.14, 0.26], S.fur);
    },
    wing(s) {
      s.push(T().turn('z', -0.5).turn('x', -0.12).scale(1.2));
      glassWing(s);
      s.pop();
    },
    mouthAt: [0, -0.38, 0.74],
    mouth(s) {
      shout(s, HEADS.cicada.skull(), this.mouthAt, 0.38, 0.23, { way: [0, -0.34, 0.8], lift: 0.05, tongue: S.pink });
    },
  },
  sardine: {
    size: 0.086,
    head: [0, 2.0, 0.08],
    armAt: [0.52, 1.36, 0.14],
    legAt: [0.1, 0.42, 0],
    body(s, h) {
      // one metre ninety, it says
      const f = melt(0.2, rod([0, 1.6, 0], [0, 1.0, 0.04], 0.56, 0.6), rod([0, 1.0, 0.04], [0, 0.36, -0.04], 0.56, 0.2)); // prettier-ignore
      s.net(f, [-0.8, 0.05, -0.75, 0.8, 1.9, 0.8], h, S.pale, [S.fur, (x, y, z) => -z - 0.02 + 0.1 * abs(x)]);
      s.both(() => {
        for (const [y, r] of [[1.22, 0.085], [0.98, 0.08], [0.76, 0.07]]) mark(s, f, [0.86, 0, 0.42], [r, r], 0, S.mark, { from: [0, y, 0], out: ROUND, lift: 0.014 }); // prettier-ignore
      });
      s.push(T().move(0, 1.1, -0.5).turn('y', -PI / 2 + 0.4).turn('z', -0.9));
      fin(s, 0.6);
      s.pop();
      rope(s, 0.69, 1.44, 1);
    },
    arm(s) {
      s.push(T().turn('z', PI).turn('y', -0.25).scale(1.15));
      fin(s, 0.66);
      s.pop();
    },
    leg(s) {
      // stands on its tail, straight as a mast
      s.push(T().turn('z', PI));
      upright(s, poly([[-0.14, -0.1, 0.04], [-0.12, 0.3, 0.06], [-0.24, 0.42, 0.04], [-0.72, 0.42, 0.05], [-0.4, 0.26, 0.08], [-0.02, -0.02, 0.1], [0.06, -0.1, 0.04]], 0.5), S.mark, { y0: -0.1, y1: 0.1, b: 0.05, bl: 0.05 }); // prettier-ignore
      s.pop();
    },
    mouthAt: [0, -0.12, 0.98],
    mouth(s) {
      shout(s, HEADS.sardine.skull(), this.mouthAt, 0.38, 0.26, { from: [0, 0, 0.3], way: [0, -0.12, 0.66], lift: 0.05, tongue: S.pink }); // prettier-ignore
    },
  },
  otter: {
    size: 0.086,
    head: [0, 1.98, 0.08],
    armAt: [0.44, 1.3, 0.18],
    foreAt: [0, -0.28, 0],
    legAt: [0.26, 0.4, 0.04],
    tailAt: [0, 0.42, -0.36],
    body(s, h) {
      const f = melt(0.26, egg(0, 0.76, 0, 0.6, 0.58, 0.52), rod([0, 1.0, 0], [0, 1.5, 0.04], 0.46, 0.4));
      s.net(f, [-0.8, 0.05, -0.7, 0.8, 2, 0.7], h, S.fur, belly(1.06, 0.4, 0.5));
      // it has been held since Tuesday, and likes it
      s.push(T().move(0.02, 1.08, 0.6).turn('x', -0.12).turn('z', 0.16));
      star(s, 0.42);
      s.pop();
    },
    arm: (s, h) => limb(s, h, 0.28, 0.14, 0.12, S.fur),
    fore(s, h) {
      limb(s, h, 0.2, 0.12, 0.11, S.fur);
      hand(s, h, -0.29, 1, S.mark);
    },
    leg(s, h) {
      limb(s, h, 0.14, 0.18, 0.14, S.fur);
      // made for water, a little too large for stairs
      foot(s, h, -0.29, -0.4, [0.24, 0.13, 0.32], S.mark, 0.12);
    },
    tail(s) {
      const line = smooth([[0, 0, 0.16], [0.08, -0.2, -0.24], [0.4, -0.24, -0.6], [0.86, -0.06, -0.72], [1.22, 0.3, -0.66]], 3); // prettier-ignore
      s.tube(line, (t) => 0.26 * (1 - t) ** 0.7 + 0.05, S.fur, 9);
    },
    mouthAt: [0, -0.4, 0.8],
    mouth(s) {
      shout(s, HEADS.otter.chops(), this.mouthAt, 0.28, 0.2, { way: [0, -0.4, 0.84], lift: 0.05, tongue: S.pink });
    },
  },
  orca: {
    size: 0.09,
    head: [0, 1.72, 0.12],
    armAt: [0.62, 1.12, 0.12],
    legAt: [0.16, 0.22, -0.2],
    body(s, h) {
      const f = melt(0.3, egg(0, 0.74, -0.04, 0.76, 0.66, 0.68), egg(0, 1.2, 0.02, 0.64, 0.46, 0.54));
      s.net(both(0.05, f, (x, y) => 0.03 - y), [-1, -0.1, -0.9, 1, 1.85, 0.85], h * 1.05, S.fur, belly(0.8, 0.5, 0.56)); // prettier-ignore
      // the grey saddle: no two are alike
      mark(s, f, [0, 0.16, -1], [0.42, 0.26], 0, S.x3, { from: [0, 1.0, 0], out: ROUND, lift: 0.02 });
      s.push(T().move(0.03, 1.72, -0.44).turn('x', -0.3).turn('y', -0.45));
      sail(s, 1.2);
      s.pop();
    },
    arm(s) {
      s.push(T().turn('z', PI).turn('y', 0.2));
      paddle(s, 0.94);
      s.pop();
    },
    leg(s) {
      // half a tail each
      s.push(T().move(0, -0.08, -0.1).turn('x', PI / 2 - 0.16).turn('z', 2.2));
      upright(s, curve([[-0.16, -0.12], [-0.2, 0.3], [-0.3, 0.74], [-0.1, 0.9], [0.18, 0.62], [0.24, 0.2], [0.16, -0.12]], 3), S.fur, { y0: -0.08, y1: 0.08, b: 0.05, bl: 0.05 }); // prettier-ignore
      s.pop();
    },
    mouthAt: [0, -0.36, 0.92],
    mouth(s) {
      shout(s, HEADS.orca.skull(), this.mouthAt, 0.5, 0.25, { from: [0, -0.1, 0.2], way: [0, -0.26, 0.7], lift: 0.05, tongue: S.pink }); // prettier-ignore
    },
  },
  // the museum
  faience: MET_BODIES.faience,
  unicorn: MET_BODIES.unicorn,
};
/** three pale nails round a foot like a drum */
function nails(s, y, r, k) {
  for (const a of [-0.55, 0, 0.55]) {
    s.push(T().move(sin(a) * r, y, cos(a) * r).turn('y', a));
    s.ball(0.075 * k, 0.08 * k, 0.045 * k, S.white, 8, 5);
    s.pop();
  }
}
