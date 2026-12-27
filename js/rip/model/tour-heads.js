// The heads of those you meet on the World Tour. Same bench and same measures as heads.js: about 2 wide, the middle at 0, looking along +z.
import { T, TAU, poly, curve, smooth, melt, egg, rod, twin } from './geo.js';
import { S } from './colours.js';
import { BOX, ROUND, leaf, stroke, eyes, mark } from './face.js';
const { PI, sin, cos, abs, max, min, hypot } = Math;
/** something flat that stands up with its broad side to you: base at 0, tip at +y */
const upright = (s, out, o) => {
  s.push(T().turn('x', PI / 2));
  s.plate(out, o);
  s.pop();
};
export const TOUR_HEADS = {
  axolotl: {
    pupil: [0.6, 0.68, 0.34, 0],
    rest: [-0.02, -0.08],
    skull: () => melt(0.3, egg(0, 0.04, -0.05, 1.08, 0.68, 0.76), twin(egg(0.42, -0.24, 0.3, 0.62, 0.4, 0.5))),
    draw(s, h, bare = false) {
      const f = this.skull();
      s.net(f, BOX(1.3, -0.9, 0.95, -1, 1.1), h, S.fur, [S.pale, (x, y, z) => -0.28 - y + 0.12 * z]);
      // six gills, like the feathers of somebody who is on stage tonight
      const plume = poly([[-0.09, 0], [-0.13, 0.28, 0.05], [-0.31, 0.42, 0.1], [-0.17, 0.56, 0.03], [-0.33, 0.76, 0.1], [-0.15, 0.86, 0.03], [-0.2, 1.08, 0.1], [0.05, 1.2, 0.09], [0.21, 1.04, 0.1], [0.15, 0.84, 0.03], [0.33, 0.72, 0.1], [0.17, 0.54, 0.03], [0.31, 0.38, 0.1], [0.13, 0.26, 0.05], [0.09, 0]], 0.6); // prettier-ignore
      s.both(() => {
        for (const [y, z, a, k] of [
          [0.42, -0.22, -0.62, 0.94],
          [0.12, -0.3, -1.12, 1],
          [-0.18, -0.24, -1.62, 0.84],
        ]) {
          s.push(T().move(0.78, y, z).turn('z', a).turn('x', -0.16).scale(k));
          upright(s, plume, { y0: -0.05, y1: 0.07, b: 0.03, bl: 0.02, top: S.mark, side: S.mark, edge: S.mark, low: S.mark, lift: (x) => -abs(x) * 0.25, cuts: [[0, 0, 0, 1]] }); // prettier-ignore
          s.tube([[0, -0.12, 0], [0, 0.42, 0.04], [0, 0.94, 0.02]], (t) => 0.12 - 0.09 * t, S.x2, 6); // prettier-ignore
          s.pop();
        }
        mark(s, f, [0.86, -0.18, 0.66], [0.17, 0.1], 0.1, S.pink, { out: ROUND, lift: 0.02 });
      });
      // the widest and calmest smile there is
      stroke(s, f, [[-0.62, -0.1], [-0.52, -0.24], [-0.26, -0.33], [0, -0.35], [0.26, -0.33], [0.52, -0.24], [0.62, -0.1]], 0.036, S.pupil); // prettier-ignore
      eyes(s, f, [0.66, 0.24, 0.76], [0.3, 0.33], { bulge: 0.12 });
      if (!bare) return;
      for (const [x, y] of [[-0.2, 0.9], [0.24, 0.8]]) mark(s, f, [x, y, 0.4], [0.07, 0.06], 0, S.pink, { out: ROUND, lift: 0.014 }); // prettier-ignore
    },
  },
  colibri: {
    pupil: [0.6, 0.68, 0.34, 0],
    rest: [0, -0.08],
    skull: () => melt(0.2, egg(0, 0.08, 0, 0.84, 0.8, 0.8), egg(0, -0.4, 0, 0.76, 0.46, 0.7)),
    beak: () => rod([0, -0.02, 0.6], [0.04, -0.03, 0.95], 0.2, 0.13),
    draw(s, h, bare = false) {
      const f = this.skull();
      // a throat that shines
      s.net(f, BOX(1.05, -1, 1, -1, 1), h, S.fur, [S.x2, (x, y, z) => min(4 * (z + 0.1), -0.2 - y - 0.5 * abs(x))]);
      // a beak longer than all the rest of it
      s.net(this.beak(), BOX(0.34, -0.34, 0.34, 0.3, 1.2), 0.11, S.x1);
      // so long that it hangs a little, and to one side
      const e = bare ? 1 : -1, // to the side from which pictures of it are taken
        bill = smooth([[e * 0.03, -0.03, 0.8], [e * 0.13, -0.04, 1.22], [e * 0.36, -0.14, 1.62], [e * 0.7, -0.27, 1.92], [e * 1.02, -0.42, 2.04]], 3); // prettier-ignore
      s.tube(bill, (t) => 0.135 - 0.09 * t, S.x1, 8);
      // and the hair of somebody who got up two seconds ago
      for (const [x, a, L] of [[-0.12, 0.42, 0.5], [0.02, 0.02, 0.66], [0.15, -0.5, 0.48]]) s.tube([[x, 0.76, -0.08], [x - sin(a) * L * 0.55, 0.76 + cos(a) * L * 0.6, -0.14], [x - sin(a * 1.5) * L, 0.76 + cos(a * 1.5) * L, -0.3]], (t) => 0.13 * (1 - t) + 0.02, S.mark, 6); // prettier-ignore
      s.both(() => {
        stroke(
          s,
          f,
          [
            [0.2, -0.14],
            [0.32, -0.14],
            [0.42, -0.02],
          ],
          0.032,
          S.pupil,
        );
        mark(s, f, [0.68, -0.14, 0.72], [0.13, 0.085], 0, S.pink, { out: ROUND, lift: 0.02 });
        if (bare) return;
        // two narrow wings, up: it is never quite down
        for (const [a, L, y, z, c] of [
          [-0.62, 1.42, 0.02, -0.42, S.mark],
          [-1.08, 1.16, -0.02, -0.34, S.pale],
        ]) {
          s.push(T().move(0.52, y, z).turn('z', a).turn('x', -0.2));
          upright(s, curve([[-0.1, 0], [-0.2, L * 0.42], [-0.13, L * 0.8], [0.06, L], [0.14, L * 0.7], [0.12, L * 0.3], [0.08, 0]], 3), { y0: -0.045, y1: 0.05, b: 0.03, bl: 0.02, top: c, side: c, edge: c, low: c }); // prettier-ignore
          s.pop();
        }
      });
      eyes(s, f, [0.48, 0.2, 0.8], [0.31, 0.34]);
    },
  },
  bee: {
    pupil: [0.62, 0.7, 0.34, 0],
    rest: [-0.02, -0.08],
    skull: () => melt(0.2, egg(0, 0, 0, 0.94, 0.84, 0.86), twin(egg(0.42, -0.3, 0.32, 0.42, 0.34, 0.44))),
    draw(s, h, bare = false) {
      const f = this.skull(),
        // two dark hoops over the head, as if it had pulled on a striped hat
        hoop = (x, y, z) => {
          const t = y * 0.86 - z * 0.52;
          return Math.max(0.17 - abs(t - 0.34), t - 0.76);
        };
      s.net(f, BOX(1.1, -0.95, 1, -1, 1), h, S.fur, [S.mark, hoop]);
      s.both((e) => {
        // feelers. One ends in a ball of pollen, the other in a flower it has forgotten about
        const end = [0.74, 1.3, 0.24];
        s.tube(smooth([[0.26, 0.7, 0.24], [0.34, 1.02, 0.34], [0.56, 1.26, 0.32], end], 3), 0.05, S.mark, 6);
        s.push(T().move(...end));
        if (e > 0) s.ball(0.17, 0.17, 0.17, S.x1, 12, 8);
        else {
          s.push(T().turn('y', 0.2).turn('x', -0.25).turn('z', 0.2));
          // six round petals
          const petals = Array.from({ length: 36 }, (_, i) => {
            const a = (i / 36) * TAU,
              r = 0.2 + 0.24 * abs(sin(a * 3)) ** 0.6;
            return [cos(a) * r, sin(a) * r];
          });
          upright(s, petals, { y0: -0.05, y1: 0.05, b: 0.025, bl: 0.02, top: S.pink, side: S.pink, edge: S.pink, low: S.pink }); // prettier-ignore
          s.push(T().move(0, 0, 0.06));
          s.ball(0.13, 0.13, 0.08, S.x1, 10, 6);
          s.pop();
          s.pop();
        }
        s.pop();
        mark(s, f, [0.72, -0.24, 0.72], [0.17, 0.12], 0, S.x2, { out: ROUND, lift: 0.02 });
        if (bare) return;
        // wings much too small for it
        s.push(T().move(0.72, 0.28, -0.5).turn('z', -0.86).turn('x', -0.15));
        upright(s, curve([[-0.06, 0], [-0.26, 0.36], [-0.2, 0.72], [0.04, 0.84], [0.26, 0.66], [0.26, 0.32], [0.06, 0]], 3), { y0: -0.035, y1: 0.045, b: 0.03, bl: 0.02, top: S.pale, side: S.pale, edge: S.white, low: S.pale }); // prettier-ignore
        s.pop();
      });
      stroke(s, f, [[-0.27, -0.24], [-0.18, -0.35], [0, -0.41], [0.18, -0.35], [0.27, -0.24]], 0.036, S.pupil); // prettier-ignore
      eyes(s, f, [0.44, 0.06, 0.84], [0.31, 0.35]);
    },
  },
  sealion: {
    pupil: [0.68, 0.74, 0.34, 0],
    rest: [0, -0.14],
    skull: () => melt(0.26, egg(0, 0.12, 0, 0.82, 0.74, 0.8), egg(0, -0.55, -0.1, 0.92, 0.5, 0.78)),
    chops: () => melt(0.1, twin(egg(0.21, -0.2, 0.74, 0.3, 0.24, 0.27)), egg(0, -0.38, 0.62, 0.24, 0.17, 0.24)),
    draw(s, h, bare = false) {
      const f = this.skull(),
        g = this.chops();
      s.net(f, BOX(1.15, -1.1, 1, -1, 1), h, S.fur);
      s.net(g, BOX(0.65, -0.7, 0.2, 0.25, 1.15), h * 0.72, S.pale);
      s.push(T().move(0, 0, 0.98).turn('x', -0.25));
      s.ball(0.17, 0.11, 0.1, S.mark, 12, 7);
      s.push(T().move(0.04, 0.05, 0.07));
      s.ball(0.045, 0.022, 0.03, S.pale, 7, 4);
      s.pop();
      s.pop();
      stroke(s, g, [[-0.42, -0.18], [-0.32, -0.31], [-0.14, -0.33], [0, -0.23], [0.14, -0.33], [0.32, -0.31], [0.42, -0.18]], 0.028, S.mark); // prettier-ignore
      s.both(() => {
        // whiskers like the bow of a present, and ears one forgets
        for (const [y, b] of [[-0.12, 0.2], [-0.22, 0.0], [-0.31, -0.2]]) s.tube(smooth([[0.36, y, 0.88], [0.7, y + b * 0.5 + 0.05, 0.84], [1.06, y + b * 1.3 - 0.04, 0.66]], 2), (t) => 0.026 * (1 - t * 0.55), S.white, 4); // prettier-ignore
        s.tube(
          [
            [0.74, 0.22, -0.1],
            [0.96, 0.1, -0.16],
            [1.0, -0.08, -0.14],
          ],
          (t) => 0.1 * (1 - t) + 0.03,
          S.mark,
          6,
        );
      });
      eyes(s, f, [0.44, 0.24, 0.84], [0.3, 0.32], { bulge: 0.11 });
      // the ball. Nobody has ever seen it fall
      if (s.hat) return;
      s.push(T().move(0.05, 1.3, -0.02).turn('z', -0.3).turn('x', 0.5).turn('y', 0.9));
      beach(s, 0.47);
      s.pop();
    },
  },
  pelican: {
    pupil: [0.58, 0.66, 0.34, 0],
    rest: [0.02, -0.1],
    skull: () => melt(0.2, egg(0, 0.3, -0.1, 0.76, 0.7, 0.72), egg(0, -0.4, -0.2, 0.66, 0.5, 0.62)),
    /** the lid of the bill, and the bag under it */
    lid: () => {
      const f = melt(0.1, rod([0, 0.0, 0.5], [0, -0.06, 1.74], 0.3, 0.21), rod([0, -0.06, 1.74], [0, -0.24, 1.9], 0.19, 0.08)); // prettier-ignore
      return (x, y, z) => f(x * 0.72, y + 0.02, z) / 1.1;
    },
    bag: () => melt(0.14, egg(0, -0.4, 1.0, 0.5, 0.42, 0.72), rod([0, -0.2, 1.1], [0, -0.2, 1.68], 0.25, 0.12)),
    draw(s, h, bare = false, open = false) {
      const f = this.skull();
      s.net(f, BOX(1, -1, 1.1, -1.1, 0.9), h, S.fur, [
        S.pale,
        (x, y, z) => min(4 * z, 0.66 - hypot(x * 0.86, y - 0.34)),
      ]);
      s.net(this.lid(), BOX(0.65, -0.55, 0.45, 0.15, 2.1), h * 0.8, S.x1);
      if (!bare && !open) s.net(this.bag(), BOX(0.75, -1, 0.2, 0.1, 1.95), h * 0.9, S.x2);
      // three feathers, combed by the sea
      for (const [x, a, L] of [[-0.05, 0.75, 0.52], [0.0, 0.25, 0.6], [0.05, -0.28, 0.5]]) s.tube([[x, 0.92, -0.2], [x - sin(a) * L * 0.6, 0.92 + cos(a) * L * 0.6, -0.4], [x - sin(a) * L, 0.92 + cos(a) * L * 0.8, -0.66]], (t) => 0.1 * (1 - t) + 0.02, S.mark, 6); // prettier-ignore
      // lunch is still looking out
      const e = bare ? 1 : -1;
      s.push(
        T()
          .move(e * 0.42, -0.14, 1.1)
          .turn('z', e * -0.62)
          .turn('y', e * 0.2),
      );
      s.tube(
        [
          [0, -0.1, 0],
          [0, 0.24, 0],
        ],
        (t) => 0.17 - 0.1 * t,
        S.x3,
        7,
        { flat: 0.6 },
      );
      s.push(T().move(0, 0.2, 0));
      upright(s, poly([[-0.05, 0], [-0.36, 0.44, 0.05], [0, 0.24, 0.03], [0.36, 0.44, 0.05], [0.05, 0]], 0.5), { y0: -0.045, y1: 0.045, b: 0.03, bl: 0.02, top: S.x3, side: S.x3, edge: S.x3, low: S.x3 }); // prettier-ignore
      s.pop();
      s.pop();
      s.both(() => {
        stroke(
          s,
          f,
          [
            [0.42, -0.12],
            [0.54, -0.08],
            [0.6, 0.04],
          ],
          0.034,
          S.mark,
        );
        mark(s, f, [0.72, 0.1, 0.62], [0.11, 0.075], 0, S.pink, { out: ROUND, lift: 0.02 });
        if (bare) return;
        const w = melt(0.1, egg(0.84, -0.36, -0.2, 0.32, 0.42, 0.72), rod([0.9, -0.22, -0.6], [0.74, 0.0, -1.14], 0.24, 0.04)); // prettier-ignore
        s.net(w, [0.3, -0.9, -1.3, 1.3, 0.2, 0.7], h * 1.05, S.mark);
      });
      eyes(s, f, [0.44, 0.52, 0.72], [0.29, 0.32], { lid: S.pale });
    },
  },
  horse: {
    pupil: [0.6, 0.7, 0.34, 0],
    rest: [0, -0.1],
    skull: () => melt(0.22, egg(0, 0.28, -0.08, 0.76, 0.68, 0.72), rod([0, 0.0, 0.3], [0, -0.36, 0.72], 0.52, 0.46), egg(0, -0.42, 0.68, 0.56, 0.4, 0.46)), // prettier-ignore
    draw(s, h, bare = false) {
      const f = this.skull();
      s.net(f, BOX(1, -1.05, 1.15, -1, 1.35), h, S.fur, [S.pale, (x, y, z) => 0.62 * z - y - 0.62]);
      s.both(() => {
        s.push(T().move(0.46, 0.8, -0.02).turn('z', -0.36).turn('y', 0.2).turn('x', -0.1));
        upright(s, curve([[-0.16, 0], [-0.21, 0.28], [-0.05, 0.66], [0.02, 0.7], [0.17, 0.36], [0.16, 0]], 3), { y0: -0.1, y1: 0.08, b: 0.05, bl: 0.04, top: S.fur, side: S.fur, edge: S.fur, low: S.fur }); // prettier-ignore
        upright(s, curve([[-0.07, 0.06], [-0.1, 0.28], [0.0, 0.52], [0.08, 0.3], [0.07, 0.06]], 3), { y0: 0, y1: 0.1, b: 0.012, top: S.pink, side: S.pink, edge: S.pink }); // prettier-ignore
        s.pop();
        mark(s, f, [0.24, -0.28, 1.1], [0.075, 0.05], 0.6, S.mark, { out: leaf, lift: 0.012 });
        mark(s, f, [0.72, -0.1, 0.66], [0.13, 0.085], 0, S.pink, { out: ROUND, lift: 0.02 });
      });
      mark(s, f, [0, 0.42, 0.8], [0.12, 0.24], 0, S.white, { out: curve([[0, 1], [0.7, 0.3], [0.3, -0.5], [0, -1], [-0.3, -0.5], [-0.7, 0.3]], 4), lift: 0.016 }); // prettier-ignore
      stroke(s, f, [[-0.38, -0.44], [-0.28, -0.56], [-0.1, -0.63], [0.1, -0.63], [0.3, -0.54], [0.42, -0.38]], 0.034, S.pupil); // prettier-ignore
      // there is always wind where it stands
      const lock = (a, b, c, r) => [rod(a, b, r, r * 0.92), rod(b, c, r * 0.92, 0.035)],
        mane = melt(0.08, ...lock([-0.2, 0.92, 0.08], [0.32, 1.32, 0.06], [1.12, 1.44, -0.04], 0.21), ...lock([0.05, 0.94, 0.34], [0.5, 0.98, 0.42], [1.02, 1.16, 0.3], 0.16), ...lock([0.1, 0.9, -0.3], [0.7, 1.0, -0.42], [1.5, 0.98, -0.42], 0.22), ...lock([0.1, 0.5, -0.62], [0.8, 0.6, -0.72], [1.46, 0.46, -0.66], 0.22), ...lock([0.1, 0.1, -0.66], [0.7, 0.16, -0.7], [1.24, 0.0, -0.6], 0.2)); // prettier-ignore
      s.net(mane, [-0.5, -0.2, -1.05, 1.6, 1.65, 0.7], h * 0.98, S.x1);
      eyes(s, f, [0.52, 0.32, 0.72], [0.27, 0.31]);
    },
  },
  raptor: {
    pupil: [0.56, 0.68, 0.32, 0],
    rest: [0, -0.06],
    skull: () =>
      melt(
        0.24,
        egg(0, 0.2, -0.1, 0.8, 0.7, 0.78),
        egg(0, -0.22, 0.5, 0.64, 0.44, 0.62),
        rod([0, -0.1, 0.4], [0, -0.12, 0.92], 0.42, 0.36),
      ),
    draw(s, h, bare = false) {
      const f = this.skull();
      s.net(f, BOX(1.05, -0.95, 1.1, -1.05, 1.6), h, S.fur, [
        S.pale,
        (x, y, z) => min(4 * (z + 0.2), -0.3 - y + 0.1 * z),
      ]);
      // a quiff of three feathers, blown over to one side, and a ruff behind the cheeks
      const quill = (L, w) => poly([[-0.07, 0], [-w, L * 0.55, 0.16], [-w * 0.5, L * 0.9, 0.06], [0.03, L, 0.03], [w, L * 0.6, 0.16], [0.07, 0]], 0.5), // prettier-ignore
        put = (x, y, z, a, back, L, w, slot, tip) => {
          s.push(T().move(x, y, z).turn('z', a).turn('x', back));
          const o = (c, y1) => ({ y0: -0.05, y1, b: 0.03, bl: 0.02, top: c, side: c, edge: c, low: c, lift: (q) => -abs(q) * 0.2, cuts: [[0, 0, 0, 1]] }); // prettier-ignore
          upright(s, quill(L, w), o(slot, 0.06));
          s.push(T().move(0, L * 0.52, 0));
          upright(s, quill(L * 0.5, w * 0.62), o(tip, 0.085));
          s.pop();
          s.pop();
        };
      for (const [x, z, a, L] of [[0.1, 0.12, -0.5, 1.18], [0.02, -0.16, -0.12, 0.98], [-0.06, -0.42, 0.24, 0.74]]) put(x, 0.7, z, a, -0.2, L, 0.24, S.x1, S.x2); // prettier-ignore
      s.both(() => {
        for (const [y, a, L] of [[0.12, -1.35, 0.6], [-0.16, -1.75, 0.62]]) put(0.6, y, -0.34, a, -0.3, L, 0.17, S.mark, S.fur); // prettier-ignore
        mark(s, f, [0.17, 0.08, 1.2], [0.07, 0.045], 0.5, S.mark, { out: leaf, lift: 0.012 });
        mark(s, f, [0.8, -0.1, 0.55], [0.13, 0.09], 0, S.pink, { out: ROUND, lift: 0.02 });
      });
      stroke(s, f, [[-0.36, -0.2], [-0.29, -0.3], [-0.16, -0.36], [0, -0.38], [0.16, -0.36], [0.29, -0.3], [0.36, -0.2]], 0.034, S.pupil); // prettier-ignore
      eyes(s, f, [0.5, 0.34, 0.72], [0.29, 0.32]);
    },
  },
  tortoise: {
    pupil: [0.6, 0.66, 0.34, 0],
    rest: [0.06, -0.16],
    skull: () => melt(0.2, egg(0, 0.02, 0.24, 0.74, 0.62, 0.66), twin(egg(0.34, -0.2, 0.46, 0.4, 0.32, 0.42))),
    shell: () => egg(0, 0.06, -0.42, 1.2, 1.1, 0.82),
    draw(s, h, bare = false) {
      const f = this.skull(),
        q = this.shell();
      s.net(f, BOX(0.95, -0.8, 0.85, -0.5, 1.1), h, S.fur, [S.pale, (x, y, z) => -0.26 - y]);
      // a hundred years of eyebrows
      s.both((e) => {
        const brow = melt(0.07, egg(0.2, 0.52, 0.74, 0.16, 0.1, 0.13), egg(0.38, 0.55, 0.68, 0.17, 0.12, 0.14), rod([0.5, 0.5, 0.62], [0.72, 0.34, 0.58], 0.11, 0.04)); // prettier-ignore
        s.net(brow, [-0.02, 0.3, 0.4, 0.86, 0.75, 0.95], h * 0.62, S.white);
        mark(s, f, [0.7, -0.16, 0.86], [0.13, 0.085], 0, S.pink, { out: ROUND, lift: 0.02 });
      });
      stroke(s, f, [[-0.42, -0.1], [-0.32, -0.22], [-0.12, -0.29], [0.08, -0.29], [0.3, -0.21], [0.42, -0.06]], 0.034, S.pupil); // prettier-ignore
      eyes(s, f, [0.36, 0.1, 0.7], [0.25, 0.27], { bulge: 0.1 });
      if (bare) return;
      // in the toy its house comes along: a dome behind the face, its rim like a collar turned up
      s.net(q, BOX(1.4, -1, 1.35, -1.4, 0.55), h * 1.15, S.x1);
      s.tube(Array.from({ length: 22 }, (_, i) => [cos((i / 22) * TAU) * 1.13, 0.05 + sin((i / 22) * TAU) * 1.02, -0.06]), 0.13, S.mark, 7, { loop: true }); // prettier-ignore
      plates(s, q, [0, 0.06, -0.42]);
      sprout(s, [0.1, 1.12, -0.36]);
    },
  },
};
/** a beach ball: six panels and two caps */
export const beach = (s, r) => {
  const n = 12,
    m = 8,
    C = [S.x1, S.white, S.x2, S.white, S.x1, S.white],
    at = (i, j) => {
      const a = (i / n) * TAU,
        b = (j / m - 0.5) * PI;
      return [cos(b) * cos(a) * r, sin(b) * r, -cos(b) * sin(a) * r];
    };
  s.g++;
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)],
        slot = j === m - 1 || !j ? S.white : C[(i >> 1) % 6],
        nn = (...q) => q.map((v) => v.map((k) => k / r));
      if (j) s.tri(a, b, c, slot, 0, null, nn(a, b, c));
      if (j < m - 1) s.tri(a, c, d, slot, 0, null, nn(a, c, d));
    }
};
/** the plates of a tortoise shell, laid on a dome round `from` */
export const plates = (s, f, from, k = 1) => {
  const six = poly(Array.from({ length: 6 }, (_, i) => [cos((i / 6) * TAU), sin((i / 6) * TAU), 0.22]), 0.6); // prettier-ignore
  for (const [way, r] of [
    [[0, 0.72, 0.62], 0.34],
    [[-0.72, 0.55, 0.36], 0.3],
    [[0.72, 0.55, 0.36], 0.3],
    [[0, 0.95, -0.3], 0.34],
    [[-0.8, 0.5, -0.4], 0.3],
    [[0.8, 0.5, -0.4], 0.3],
    [[0, 0.35, -0.95], 0.34],
  ])
    s.decal(f, { from, way, up: way[1] > 0.9 ? [0, 0, -1] : [0, 1, 0], out: six, size: [r * k, r * k], slot: S.x2, lift: 0.03, bulge: 0.05, rings: 2 }); // prettier-ignore
};
/** something has begun to grow up there */
export const sprout = (s, [x, y, z], k = 1) => {
  s.push(T().move(x, y, z).scale(k));
  s.tube(smooth([[0, -0.1, 0], [0.02, 0.16, 0], [-0.03, 0.34, 0.02]], 3), 0.045, S.fur, 6); // prettier-ignore
  const blade = curve([[-0.02, 0], [0.12, 0.2], [0.1, 0.42], [0, 0.56], [-0.13, 0.36], [-0.12, 0.14]], 3); // prettier-ignore
  for (const [a, L] of [
    [1.0, 0.95],
    [-0.85, 1.15],
  ]) {
    s.push(T().move(-0.03, 0.3, 0.02).turn('z', a).turn('x', 0.25).scale(L));
    upright(s, blade, { y0: -0.03, y1: 0.05, b: 0.025, bl: 0.02, top: S.fur, side: S.fur, edge: S.fur, lift: (p) => -abs(p) * 0.2, cuts: [[0, 0, 0, 1]] }); // prettier-ignore
    s.pop();
  }
  s.pop();
};
export const TOUR_SEAT = {
  axolotl: [0.052, 0.126, 0.4],
  colibri: [0.056, 0.128, 0.34],
  bee: [0.055, 0.126, 0.4],
  sealion: [0.055, 0.13, 0.38],
  pelican: [0.055, 0.132, 0.3],
  horse: [0.054, 0.134, 0.3],
  raptor: [0.053, 0.128, 0.34],
  tortoise: [0.053, 0.13, 0.36],
};
/** the first wave, in the order in which they join the others */
export const TOUR = ['axolotl', 'colibri', 'bee', 'raptor', 'sealion', 'pelican', 'tortoise', 'horse'];
