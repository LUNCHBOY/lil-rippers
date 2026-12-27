// What the three of the museum have below the chin. The same measures and names as in bodies.js
import { T, TAU, poly, curve, smooth, melt, both, egg, rod } from './geo.js';
import { S } from './colours.js';
import { MET_HEADS as HEADS, lotus, seam } from './met-heads.js';
import { limb, toes, ring, shout, feathers } from './limbs.js';
const { PI, sin, hypot, abs } = Math;
const belly = (y, r, k = 0.7) => [S.pale, (x, q, z) => (z < 0 ? -1 : r - hypot(x, (q - y) * k))],
  hoof = (s, y, z, k = 1) => {
    s.push(T().move(0, y, z).scale(k));
    s.lathe([[0, -0.265, S.x3], [0.1, -0.265, S.x3], [0.2, -0.255, S.x3], [0.16, -0.02, S.x3], [0.1, 0.0, S.x3]].reverse(), 12); // prettier-ignore
    s.pop();
  };
export const MET_BODIES = {
  faience: {
    size: 0.088,
    head: [0, 1.74, 0.08],
    armAt: [0.6, 1.02, 0.14],
    foreAt: [0, -0.22, 0],
    legAt: [0.38, 0.42, 0.04],
    tailAt: [0, 0.76, -0.62],
    body(s, h) {
      const f = melt(0.28, egg(0, 0.78, 0, 0.82, 0.66, 0.72), egg(0, 1.18, 0.02, 0.6, 0.4, 0.5));
      s.net(f, [-1.05, 0, -0.95, 1.05, 1.8, 0.95], h * 1.1, S.fur);
      // painted all round with what grows where it stands
      lotus(s, f, [0, -0.04, 1], 0.62, 0, { from: [0, 0.82, 0] });
      for (const e of [-1, 1]) {
        lotus(s, f, [e * 0.86, 0.02, 0.5], 0.44, e * 0.3, { from: [0, 0.82, 0] });
        lotus(s, f, [e * 0.62, 0.06, -0.8], 0.5, e * -0.2, { from: [0, 0.82, 0] });
      }
    },
    arm: (s, h) => limb(s, h, 0.22, 0.21, 0.18, S.fur),
    fore(s, h) {
      limb(s, h, 0.2, 0.18, 0.19, S.fur);
      toes(s, 0, -0.32, 0.14, 1.15, S.x1);
    },
    leg(s, h) {
      s.net(both(0.05, melt(0.1, rod([0, 0.04, 0], [0, -0.24, 0], 0.26, 0.23), egg(0, -0.3, 0.05, 0.26, 0.16, 0.28)), (x, y) => -0.42 - y), [-0.45, -0.56, -0.45, 0.45, 0.45, 0.5], h, S.fur); // prettier-ignore
      toes(s, 0, -0.32, 0.31, 1.2, S.x1);
    },
    tail: (s) => s.tube(smooth([[0, 0, 0.1], [0.05, -0.05, -0.12], [0.16, 0.03, -0.22]], 2), (t) => 0.08 - 0.03 * t, S.mark, 6), // prettier-ignore
    mouthAt: [0, -0.42, 0.98],
    mouth(s) {
      const f = HEADS.faience.skull();
      shout(s, f, this.mouthAt, 0.64, 0.32, { from: [0, -0.24, 0.28], way: [0, -0.16, 0.6], lift: 0.05, tongue: S.pink });
    },
  },
  unicorn: {
    size: 0.082,
    head: [0, 2.24, 0.12],
    armAt: [0.46, 1.42, 0.12],
    foreAt: [0, -0.38, 0],
    legAt: [0.27, 0.78, 0],
    tailAt: [0, 0.96, -0.42],
    body(s, h) {
      const f = melt(0.26, egg(0, 1.06, -0.02, 0.55, 0.52, 0.48), rod([0, 1.3, 0.02], [0, 1.86, 0.1], 0.45, 0.36));
      s.net(f, [-0.8, 0.3, -0.7, 0.8, 2.25, 0.75], h, S.fur, belly(1.04, 0.32));
      // a collar like the one in the picture, with its buckle
      s.push(T().move(0, 0, 0.05).turn('x', 0.1));
      ring(s, 1.62, 0.42, 0.1, S.x2, S.x2, S.x2);
      s.push(T().move(0, 1.6, 0.47));
      s.ball(0.1, 0.1, 0.05, S.x3, 10, 6);
      s.pop();
      s.pop();
    },
    arm: (s, h) => limb(s, h, 0.36, 0.17, 0.13, S.fur),
    fore(s, h) {
      limb(s, h, 0.24, 0.13, 0.12, S.fur);
      hoof(s, -0.24, 0);
    },
    leg(s, h) {
      limb(s, h, 0.42, 0.22, 0.14, S.fur);
      hoof(s, -0.46, 0.03, 1.18);
    },
    tail(s, h) {
      // a lion's, with a tuft: nobody ever told the weavers otherwise
      s.tube(smooth([[0, 0, 0.1], [0.14, 0.02, -0.3], [0.46, 0.26, -0.46], [0.6, 0.66, -0.42]], 4), (t) => 0.1 - 0.045 * t, S.fur, 8); // prettier-ignore
      s.net(melt(0.08, egg(0.62, 0.78, -0.42, 0.19, 0.24, 0.17), rod([0.64, 0.9, -0.42], [0.52, 1.2, -0.4], 0.14, 0.03)), [0.2, 0.4, -0.75, 1, 1.3, -0.1], h * 1.1, S.x1); // prettier-ignore
    },
    mouthAt: [0, -0.48, 1.02],
    mouth(s) {
      shout(s, HEADS.unicorn.skull(), this.mouthAt, 0.31, 0.22, { from: [0, -0.3, 0.44], way: [0, -0.24, 0.62], lift: 0.05, tongue: S.pink, tooth: true }); // prettier-ignore
    },
  },
  griffin: {
    size: 0.086,
    head: [0, 2.0, 0.12],
    armAt: [0.54, 1.3, -0.06],
    legAt: [0.32, 0.62, 0.04],
    tailAt: [0, 0.8, -0.44],
    body(s, h) {
      const f = melt(0.26, egg(0, 0.94, -0.04, 0.6, 0.54, 0.54), rod([0, 1.2, 0.04], [0, 1.66, 0.08], 0.46, 0.38));
      s.net(f, [-0.85, 0.25, -0.8, 0.85, 2.1, 0.78], h, S.fur, belly(0.92, 0.36));
      // a breast of carved feathers, three rows
      for (const [y, r, n, at] of [[1.36, 0.53, 9, 0], [1.54, 0.47, 8, 0.5], [1.7, 0.41, 7, 0]]) // prettier-ignore
        for (let i = 0; i < n; i++) {
          const a = ((i + at - (n - 1 + at) / 2) / n) * TAU * 0.86;
          s.push(T().turn('y', a).move(0, y, r + 0.02).turn('x', -0.18));
          upright(s, 0.15, 0.26, i % 3 === 1 ? S.pale : S.fur);
          s.pop();
        }
      // and one long seam, from its shoulder to its hip
      seam(s, f, [[-0.44, 1.12], [-0.28, 1.0], [-0.32, 0.86], [-0.08, 0.76], [0.02, 0.62]], 0.036);
      seam(s, f, [[-0.28, 1.0], [-0.1, 1.04]], 0.028);
    },
    arm(s) {
      // wings: long feathers, the last ones a little gilded
      s.push(T().turn('y', 0.35));
      feathers(s, [[0.92, 0.17, -0.46, -0.1], [1.16, 0.19, -0.2, -0.04], [1.2, 0.2, 0.08, 0.03]], S.fur, S.x1); // prettier-ignore
      feathers(s, [[0.62, 0.17, -0.3, 0.08], [0.66, 0.18, 0.02, 0.12]], S.pale, S.mark);
      s.pop();
      s.push(T().move(0, -0.08, 0.04));
      s.ball(0.23, 0.27, 0.18, S.fur, 14, 9);
      s.pop();
    },
    leg(s, h) {
      s.net(both(0.04, melt(0.1, rod([0, 0.06, 0], [0, -0.34, 0], 0.25, 0.17), egg(0, -0.44, 0.1, 0.21, 0.16, 0.3)), (x, y) => -0.58 - y), [-0.42, -0.72, -0.42, 0.42, 0.45, 0.55], h, S.fur); // prettier-ignore
      toes(s, 0, -0.46, 0.38, 1.05, S.mark);
    },
    tail(s, h) {
      s.tube(smooth([[0, 0, 0.12], [0.1, -0.12, -0.3], [0.46, 0.02, -0.56], [0.68, 0.44, -0.54], [0.62, 0.78, -0.44]], 4), (t) => 0.1 - 0.04 * t, (i) => (i === 9 ? S.x1 : S.fur), 8); // prettier-ignore
      s.net(melt(0.08, egg(0.6, 0.9, -0.42, 0.2, 0.25, 0.18), rod([0.6, 1.0, -0.42], [0.46, 1.32, -0.38], 0.15, 0.03)), [0.15, 0.5, -0.75, 1, 1.42, -0.1], h * 1.1, S.mark); // prettier-ignore
    },
    mouthAt: [0, -0.32, 0.68],
    mouth(s) {
      shout(s, HEADS.griffin.skull(), this.mouthAt, 0.28, 0.21, { way: [0, -0.36, 0.8], lift: 0.05, tongue: S.pink });
    },
  },
};
/** one feather of stone, hanging: w half wide, l long */
function upright(s, w, l, c) {
  s.push(T().turn('x', PI / 2));
  s.plate(poly([[-w * 0.7, 0.08], [-w, -l * 0.62, 0.06], [0, -l, 0.05], [w, -l * 0.62, 0.06], [w * 0.7, 0.08]], 0.7), { y0: -0.03, y1: 0.035, b: 0.018, bl: 0, top: c, side: S.mark, edge: c, low: c, lift: (x) => -abs(x) * 0.28 }); // prettier-ignore
  s.pop();
}
