// The heads of those you win with great deeds, the dragon last of all. Same bench and same measures as heads.js.
import { T, TAU, poly, curve, smooth, melt, carve, egg, rod, twin, slope, unit } from './geo.js';
import { S } from './colours.js';
import { BOX, ROUND, leaf, stroke, eyes, mark } from './face.js';
const { PI, sin, cos, abs, max, min, hypot } = Math;
/** something flat that stands up with its broad side to you: base at 0, tip at +y */
const upright = (s, out, c, o = {}) => {
  s.push(T().turn('x', PI / 2));
  s.plate(out, { y0: -0.05, y1: 0.05, b: 0.03, bl: 0.02, top: c, side: c, edge: c, low: c, ...o });
  s.pop();
};
const blush = (s, f, way, size = [0.14, 0.09]) => mark(s, f, way, size, 0, S.pink, { out: ROUND, lift: 0.02 });
export const DEED_HEADS = {
  frog: {
    pupil: [0.62, 0.62, 0.34, 0],
    rest: [0.02, -0.08],
    skull: () => melt(0.2, egg(0, -0.12, 0, 1.0, 0.56, 0.78), twin(egg(0.46, 0.36, 0.2, 0.38, 0.4, 0.38))),
    draw(s, h) {
      const f = this.skull();
      s.net(f, BOX(1.15, -0.85, 0.95, -0.95, 1), h, S.fur, [S.pale, (x, y, z) => (z < 0 ? -1 : -0.24 - y + 0.06 * z)]);
      s.both((e) => {
        // cheeks full of a very loud word
        s.push(T().move(0.84, -0.22, 0.4));
        s.ball(0.44, 0.42, 0.42, S.x1, 18, 11);
        s.push(T().move(-0.02, 0.17, 0.36).turn('x', -0.4));
        s.ball(0.12, 0.05, 0.05, S.white, 8, 5);
        s.pop();
        s.pop();
        mark(s, f, [0.12, 0.06, 0.8], [0.045, 0.035], 0.4, S.mark, { lift: 0.012 });
        for (const [x, y, z, r] of [[0.16, 0.9, -0.2, 0.1], [0.55, 0.6, -0.7, 0.14], [0.2, 0.5, -0.9, 0.11]]) mark(s, f, [x * (e > 0 ? 1 : 1.2), y, z], [r, r * 0.85], 0, S.mark, { out: ROUND, lift: 0.014 }); // prettier-ignore
      });
      // from one cheek to the other
      stroke(s, f, [[-0.56, -0.14], [-0.44, -0.24], [-0.2, -0.31], [0, -0.32], [0.2, -0.31], [0.44, -0.24], [0.56, -0.14]], 0.038, S.pupil); // prettier-ignore
      eyes(s, f, [0.04, 0.16, 1], [0.29, 0.31], { from: [0.46, 0.38, 0.18], bulge: 0.07 });
    },
  },
  hedgehog: {
    pupil: [0.62, 0.7, 0.34, 0],
    rest: [0, -0.1],
    skull: () => melt(0.2, egg(0, -0.08, 0.14, 0.78, 0.66, 0.68), rod([0, -0.2, 0.5], [0, -0.12, 1.04], 0.32, 0.14)),
    coat: () => egg(0, 0.08, -0.22, 0.98, 0.9, 0.78),
    draw(s, h, bare = false) {
      const f = this.skull(),
        q = this.coat();
      s.net(f, BOX(0.95, -0.85, 0.75, -0.6, 1.3), h, S.fur, [S.pale, (x, y, z) => -0.28 - y + 0.12 * z]);
      s.net(q, BOX(1.1, -0.9, 1.1, -1.1, 0.7), h * 1.1, S.mark);
      // combed back, all of them, and none of them stays there
      quills(s, q, [0, 0.08, -0.22], [[0.12, 8, 0.6], [0.52, 7, 0.6], [0.95, 6, 0.52], [1.4, 5, 0.46]]); // prettier-ignore
      s.push(T().move(0, -0.08, 1.17));
      s.ball(0.13, 0.11, 0.1, S.pupil, 12, 7);
      s.push(T().move(0.03, 0.05, 0.06));
      s.ball(0.035, 0.02, 0.025, S.white, 6, 4);
      s.pop();
      s.pop();
      s.both(() => {
        // small round ears
        s.push(T().move(0.56, 0.44, 0.42).turn('z', -0.6).turn('x', -0.15));
        upright(s, curve([[-0.14, 0], [-0.17, 0.16], [0, 0.27], [0.17, 0.16], [0.14, 0]], 3), S.fur, { y0: -0.06, y1: 0.05 }); // prettier-ignore
        upright(s, curve([[-0.07, 0.04], [-0.09, 0.14], [0, 0.2], [0.09, 0.14], [0.07, 0.04]], 3), S.pink, { y0: 0, y1: 0.075, b: 0.01, bl: 0 }); // prettier-ignore
        s.pop();
        blush(s, f, [0.68, -0.2, 0.66]);
      });
      stroke(s, f, [[-0.32, -0.26], [-0.22, -0.38], [-0.08, -0.43], [0.08, -0.43], [0.24, -0.37], [0.34, -0.24]], 0.032, S.pupil); // prettier-ignore
      eyes(s, f, [0.44, 0.08, 0.74], [0.27, 0.3]);
      // how did that get there?
      s.push(
        T()
          .move(bare ? 0.52 : -0.52, 1.2, -0.12)
          .turn('z', bare ? -0.35 : 0.35)
          .scale(1.12),
      );
      apple(s);
      s.pop();
    },
  },
  raccoon: {
    pupil: [0.62, 0.72, 0.34, 0],
    rest: [0, -0.08],
    skull: () => melt(0.24, egg(0, 0.04, 0, 0.88, 0.72, 0.74), twin(egg(0.5, -0.24, 0.22, 0.48, 0.36, 0.44))),
    chops: () => melt(0.1, egg(0, -0.26, 0.72, 0.36, 0.26, 0.32), rod([0, -0.16, 0.7], [0, -0.14, 1.0], 0.2, 0.12)),
    draw(s, h, bare = false) {
      const f = this.skull(),
        g = this.chops();
      // the mask of somebody who has never stolen anything
      s.net(f, BOX(1.1, -0.85, 0.95, -0.95, 0.95), h * 0.9, S.fur, [S.mark, (x, y, z) => (z < 0.1 ? -1 : 0.42 - hypot((abs(x) - 0.44) * 0.8, (y + 0.02 + (abs(x) - 0.4) * 0.3) * 1.25))]); // prettier-ignore
      s.net(g, BOX(0.5, -0.65, 0.2, 0.25, 1.2), h * 0.8, S.pale);
      s.push(T().move(0, -0.09, 1.11));
      s.ball(0.12, 0.09, 0.08, S.pupil, 12, 7);
      s.push(T().move(0.03, 0.04, 0.05));
      s.ball(0.035, 0.018, 0.025, S.white, 6, 4);
      s.pop();
      s.pop();
      s.both(() => {
        s.push(T().move(0.56, 0.5, -0.1).turn('z', -0.42).turn('x', -0.1));
        upright(s, curve([[-0.27, 0], [-0.29, 0.26], [-0.1, 0.56], [0.12, 0.56], [0.29, 0.26], [0.26, 0]], 3), S.fur, { y0: -0.08, y1: 0.06 }); // prettier-ignore
        upright(s, curve([[-0.16, 0.1], [-0.17, 0.28], [-0.05, 0.43], [0.07, 0.43], [0.17, 0.28], [0.16, 0.1]], 3), S.mark, { y0: 0, y1: 0.08, b: 0.01, bl: 0 }); // prettier-ignore
        s.pop();
        // brows that are always a little surprised to see you
        mark(s, f, [0.42, 0.62, 0.72], [0.27, 0.1], -0.16, S.pale, { lift: 0.02 });
        blush(s, f, [0.78, -0.3, 0.56], [0.13, 0.08]);
      });
      stroke(s, g, [[-0.22, -0.3], [-0.15, -0.38], [-0.06, -0.41], [0.06, -0.41], [0.15, -0.38], [0.22, -0.3]], 0.03, S.pupil); // prettier-ignore
      eyes(s, f, [0.42, 0.06, 0.8], [0.29, 0.32], { lid: S.mark });
      // for later
      const e = bare ? 1 : -1;
      s.push(
        T()
          .move(e * 0.72, 0.86, -0.08)
          .turn('z', e * -0.5)
          .turn('x', 0.85),
      );
      donut(s, 0.32, 0.15);
      s.pop();
    },
  },
  snail: {
    pupil: [0.6, 0.68, 0.34, 0],
    rest: [0.03, -0.12],
    skull: () => melt(0.22, egg(0, -0.06, 0.3, 0.74, 0.58, 0.6), twin(egg(0.36, -0.24, 0.42, 0.4, 0.3, 0.42))),
    draw(s, h, bare = false) {
      const f = this.skull(),
        c = [0.76, 1.0, 0.52],
        ball = egg(...c, 0.33, 0.34, 0.31);
      s.net(f, BOX(0.95, -0.8, 0.7, -0.5, 1.1), h, S.fur, [S.pale, (x, y, z) => -0.26 - y]);
      s.both((e) => {
        s.tube(smooth([[0.26, 0.32, 0.4], [0.36, 0.56, 0.46], [0.62, 0.88, 0.5]], 3), (t) => 0.16 - 0.05 * t, S.fur, 8); // prettier-ignore
        s.net(ball, [0.32, 0.52, 0.1, 1.17, 1.48, 0.95], h, S.fur);
        blush(s, f, [0.64, -0.12, 0.72]);
      });
      stroke(s, f, [[-0.36, -0.2], [-0.27, -0.28], [-0.13, -0.33], [0, -0.34], [0.14, -0.33], [0.28, -0.27], [0.37, -0.18]], 0.036, S.pupil); // prettier-ignore
      s.both((e) => s.decal(ball, { from: c, way: [-0.04, 0.12, 1], out: ROUND, size: [0.29, 0.31], rings: 4, lift: 0.01, bulge: 0.05, slot: S.fur, flag: e > 0 ? 2 : 3 })); // prettier-ignore
      if (bare) return;
      s.push(T().move(0.3, 0.72, -0.5).turn('x', -0.2).scale(1.08));
      house(s);
      s.pop();
    },
  },
  bat: {
    pupil: [0.66, 0.72, 0.34, 0],
    rest: [0.13, -0.24],
    skull: () => melt(0.2, egg(0, 0, 0, 0.84, 0.72, 0.74), twin(egg(0.38, -0.28, 0.3, 0.42, 0.34, 0.42))),
    draw(s, h, bare = false) {
      const f = this.skull();
      s.net(f, BOX(1, -0.85, 0.9, -0.9, 0.95), h, S.fur, [S.pale, (x, y, z) => (z < 0 ? -1 : 0.5 - hypot(x * 0.8, (y + 0.34) * 1.5))]); // prettier-ignore
      s.both(() => {
        // ears for hearing a biscuit break three gardens away
        s.push(T().move(0.54, 0.32, -0.12).turn('z', -0.66).turn('x', -0.08).scale(1.1, 1, 1.12));
        upright(s, curve([[-0.22, 0], [-0.42, 0.46], [-0.26, 0.98], [0.06, 1.3], [0.36, 0.86], [0.42, 0.4], [0.24, 0]], 4), S.fur, { y0: -0.07, y1: 0.05 }); // prettier-ignore
        upright(s, curve([[-0.12, 0.2], [-0.26, 0.5], [-0.15, 0.88], [0.05, 1.08], [0.23, 0.78], [0.26, 0.46], [0.13, 0.2]], 4), S.x1, { y0: 0, y1: 0.075, b: 0.012, bl: 0 }); // prettier-ignore
        s.pop();
        blush(s, f, [0.68, -0.26, 0.7]);
        if (bare) return;
        // wings round itself, like a blanket
        s.push(T().move(0.92, -0.2, 0.05).turn('y', 0.55).turn('z', -0.5));
        upright(s, poly([[-0.3, 0.42, 0.12], [-0.42, -0.02, 0.05], [-0.3, -0.42, 0.03], [-0.12, -0.24, 0.05], [0.04, -0.46, 0.03], [0.18, -0.2, 0.05], [0.4, -0.3, 0.03], [0.34, 0.2, 0.1], [0.12, 0.5, 0.12]], 0.5), S.mark, { y0: -0.07, y1: 0.07, lift: (x) => -abs(x) * 0.25, under: (x) => -abs(x) * 0.25 }); // prettier-ignore
        s.pop();
      });
      s.push(T().move(0, -0.08, 0.79));
      s.ball(0.11, 0.08, 0.08, S.pink, 10, 6);
      s.pop();
      stroke(s, f, [[-0.3, -0.24], [-0.2, -0.36], [-0.06, -0.41], [0.08, -0.41], [0.22, -0.35], [0.32, -0.22]], 0.034, S.pupil); // prettier-ignore
      eyes(s, f, [0.42, 0.12, 0.8], [0.32, 0.35]);
      // it only got up for you
      const e = bare ? 1 : -1;
      s.push(
        T()
          .move(e * 0.03, 0.6, 0.16)
          .scale(e * 0.78, 0.78, 0.78)
          .turn('x', 0.1),
      );
      if (!s.hat) nightcap(s);
      s.pop();
    },
  },
  goat: {
    pupil: [0.64, 0.7, 0.34, 0],
    rest: [0, -0.08],
    skull: () => melt(0.22, egg(0, 0.2, -0.06, 0.74, 0.66, 0.68), rod([0, 0, 0.3], [0, -0.28, 0.72], 0.46, 0.38), egg(0, -0.36, 0.66, 0.48, 0.34, 0.4)), // prettier-ignore
    draw(s, h, bare = false) {
      const f = this.skull(),
        e = bare ? 1 : -1;
      s.net(f, BOX(0.95, -0.9, 1.05, -0.95, 1.25), h, S.fur, [S.pale, (x, y, z) => 0.62 * z - y - 0.56]);
      s.both(() => {
        // horns with two opinions
        s.tube(smooth([[0.24, 0.72, -0.06], [0.34, 1.08, -0.2], [0.68, 1.3, -0.3], [1.04, 1.16, -0.28], [1.14, 0.82, -0.12], [0.94, 0.62, 0.04], [0.78, 0.74, 0.1]], 3), (t) => 0.2 - 0.15 * t, (i) => (i % 4 === 3 ? S.white : S.x1), 8); // prettier-ignore
        s.push(T().move(0.66, 0.36, 0.0).turn('z', -1.95).turn('y', 0.3));
        upright(s, curve([[-0.1, 0], [-0.21, 0.3], [-0.12, 0.62], [0.02, 0.74], [0.17, 0.5], [0.18, 0.2], [0.1, 0]], 3), S.mark); // prettier-ignore
        s.pop();
        mark(s, f, [0.17, -0.18, 1.1], [0.06, 0.04], 0.6, S.mark, { lift: 0.012 });
        mark(s, f, [0.68, -0.16, 0.6], [0.13, 0.085], 0, S.pink, { out: ROUND, lift: 0.036 });
      });
      // one dark patch, round the eye that sees food
      mark(s, f, [e * 0.44, 0.34, 0.7], [0.42, 0.46], 0, S.mark, { out: ROUND, lift: 0.022 });
      s.net(melt(0.07, rod([-0.1, 0.8, 0.24], [0.02, 1.02, 0.4], 0.16, 0.05), rod([0.08, 0.82, 0.2], [0.2, 0.98, 0.38], 0.15, 0.04)), [-0.35, 0.55, 0, 0.4, 1.2, 0.6], h * 0.8, S.white); // prettier-ignore
      s.tube(smooth([[0, -0.6, 0.84], [0.02, -0.74, 0.96], [-0.03, -0.9, 1.0]], 2), (t) => 0.17 * (1 - t) + 0.03, S.white, 7); // prettier-ignore
      stroke(s, f, [[-0.34, -0.38], [-0.24, -0.5], [-0.08, -0.56], [0.1, -0.56], [0.26, -0.48], [0.36, -0.34]], 0.034, S.pupil); // prettier-ignore
      s.both((q) => s.decal(f, { way: [0.46, 0.32, 0.72], out: ROUND, size: [0.27, 0.31], rings: 4, lift: 0.03, bulge: 0.09, slot: q === e ? S.mark : S.fur, flag: q > 0 ? 2 : 3 })); // prettier-ignore
      // somebody is looking for this
      s.push(
        T()
          .move(e * 0.3, -0.46, 1.02)
          .scale(e, 1, 1),
      );
      sock(s);
      s.pop();
    },
  },
  dumpling: {
    pupil: [0.6, 0.7, 0.34, 0],
    rest: [-0.02, -0.1],
    skull: () => melt(0.3, egg(0, -0.12, 0, 0.98, 0.66, 0.9), egg(0, 0.42, -0.04, 0.46, 0.4, 0.44)),
    draw(s, h, bare = false) {
      const f = this.skull();
      s.net(f, BOX(1.1, -0.95, 1, -1.05, 1.05), h, S.fur);
      // pleats, folded by somebody with patience
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU + 0.35,
          line = [0.12, 0.3, 0.5, 0.72].map((r, k) => {
            const b = a + k * 0.22,
              w = unit([cos(b) * r, 1.05 - r * 0.95, sin(b) * r]);
            let t = 1.6;
            for (let j = 0; j < 40; j++) t -= f(w[0] * t, w[1] * t, w[2] * t) * 0.6;
            return w.map((v) => v * (t + 0.005));
          });
        s.tube(smooth(line, 2), (t) => 0.05 * (1 - t) + 0.012, S.mark, 5);
      }
      // the last two as a quiff
      const lobe = (a, k) => {
        s.push(T().move(0, 0.72, 0).turn('z', a).scale(k));
        s.net(melt(0.08, rod([0, 0, 0], [0.02, 0.3, 0.02], 0.2, 0.17), rod([0.02, 0.3, 0.02], [0.2, 0.52, 0.06], 0.16, 0.05)), [-0.3, -0.25, -0.3, 0.4, 0.7, 0.35], h * 0.9, S.fur); // prettier-ignore
        s.pop();
      };
      lobe(-0.45, 1);
      s.push(T().scale(-1, 1, 1));
      lobe(-0.35, 0.8);
      s.pop();
      s.both(() => blush(s, f, [0.62, -0.02, 0.7], [0.18, 0.12]));
      stroke(s, f, [[-0.2, -0.05], [-0.12, -0.15], [0, -0.18], [0.12, -0.15], [0.2, -0.05]], 0.036, S.pupil); // prettier-ignore
      eyes(s, f, [0.42, 0.24, 0.86], [0.27, 0.31]);
      // still hot
      for (const [x, y, z, k, m] of [[-0.62, 0.62, -0.1, 1, 1], [0.58, 0.7, -0.2, 1.15, -1], [0.02, 1.36, -0.2, 0.8, 1]]) s.tube(smooth([[x, y, z], [x + 0.13 * m * k, y + 0.18 * k, z], [x - 0.1 * m * k, y + 0.44 * k, z], [x + 0.1 * m * k, y + 0.7 * k, z], [x, y + 0.88 * k, z]], 3), (t) => 0.02 + 0.075 * k * sin(PI * min(1, t * 0.9 + 0.08)), S.white, 7); // prettier-ignore
      if (!bare) basket(s, 1.0, -0.74, -0.42, 1);
    },
  },
  // as it is carried through the streets at a festival: a long friendly snout, a mane like flames, whiskers, horns with a branch
  dragon: {
    pupil: [0.6, 0.72, 0.34, 0],
    rest: [0, -0.06],
    skull: () => melt(0.2, egg(0, 0.14, -0.08, 0.8, 0.68, 0.7), rod([0, -0.22, 0.3], [0, -0.24, 0.84], 0.5, 0.4), twin(egg(0.2, 0, 1.12, 0.17, 0.14, 0.15))), // prettier-ignore
    draw(s, h, bare = false) {
      const f = this.skull(),
        e = bare ? 1 : -1;
      s.net(f, BOX(1.05, -0.9, 1, -0.95, 1.4), h, S.fur, [S.pale, (x, y, z) => -0.36 - y + 0.08 * z]);
      s.both(() => {
        // horns: thick, round at the end, one branch
        s.tube(smooth([[0.34, 0.6, -0.16], [0.52, 0.98, -0.3], [0.78, 1.26, -0.46], [0.84, 1.52, -0.44]], 3), (t) => 0.15 - 0.06 * t, S.x1, 8); // prettier-ignore
        s.tube([[0.56, 1.0, -0.32], [0.46, 1.24, -0.2], [0.5, 1.4, -0.16]], (t) => 0.1 - 0.035 * t, S.x1, 7); // prettier-ignore
        // the mane: locks that all end in a curl, from the brow round the cheeks to the chin
        for (const [a, l, r] of [
          [1.12, 0.46, 0.2],
          [0.66, 0.62, 0.22],
          [0.2, 0.66, 0.23],
          [-0.26, 0.62, 0.22],
          [-0.72, 0.48, 0.2],
        ]) {
          // prettier-ignore
          const [u, v] = [cos(a), sin(a)],
            at = (k, turn, z) => [u * k - v * turn, 0.02 + v * k * 0.92 + u * turn, z];
          s.tube(smooth([at(0.62, 0, -0.1), at(0.62 + l * 0.5, 0.02, -0.3), at(0.62 + l * 0.86, 0.16, -0.42), at(0.62 + l * 0.8, 0.32, -0.42)], 2), (t) => r * (1 - t) ** 0.7 + 0.035, S.mark, 7); // prettier-ignore
        }
        // brows that are always a little surprised at how well it goes
        s.push(T().move(0.42, 0.62, 0.34).turn('z', 0.16).turn('x', -0.4));
        s.ball(0.2, 0.085, 0.09, S.mark, 10, 6);
        s.pop();
        mark(s, f, [0.18, 0.06, 1.3], [0.065, 0.045], 0.4, S.mark, { from: [0, 0, 0.3], out: leaf, lift: 0.012 });
        blush(s, f, [0.74, -0.1, 0.62]);
        // whiskers, longer than sensible
        s.tube(smooth([[0.3, -0.12, 1.08], [0.72, -0.2, 1.16], [1.12, 0.02, 1.0], [1.36, 0.36, 0.86], [1.24, 0.56, 0.84]], 3), (t) => 0.05 - 0.022 * t, S.x1, 5); // prettier-ignore
      });
      // the mane goes on over the head, low enough for a hat
      for (const [z, k] of [[-0.34, 1], [-0.62, 1.1]]) s.tube([[0, 0.6, z], [0, 0.92 * k ** 0.5, z - 0.14], [0, 0.9, z - 0.42]], (t) => 0.24 * (1 - t) + 0.03, S.mark, 7); // prettier-ignore
      s.tube(smooth([[0, -0.6, 0.72], [0.03, -0.8, 0.8], [0, -0.92, 0.94]], 2), (t) => 0.12 * (1 - t) + 0.02, S.mark, 6); // prettier-ignore
      stroke(s, f, [[-0.32, -0.28], [-0.24, -0.38], [-0.09, -0.43], [0.06, -0.43], [0.22, -0.38], [0.33, -0.26]], 0.034, S.pupil); // prettier-ignore
      eyes(s, f, [0.48, 0.26, 0.76], [0.28, 0.32]);
      // behold: fire
      s.push(
        T()
          .move(e * 0.5, -0.24, 1.26)
          .turn('z', e * -0.4)
          .scale(0.8),
      );
      flame(s);
      s.pop();
    },
  },
};
/** spines in rings round the forward axis of a coat: [how far from the front, how many, how long] */
export const quills = (s, f, from, rings, r = 0.17) => {
  for (const [k, [b, n, L]] of rings.entries())
    for (let i = 0; i < n; i++) {
      // over the top and down both sides, nothing below
      const a = ((i + (k % 2 ? 0.5 : 0.0)) / (n - (k % 2 ? 0 : 1)) - 0.5) * PI * 1.22,
        w = unit([sin(a) * cos(b), cos(a) * cos(b), -sin(b) + 0.0]);
      let t = 2;
      for (let j = 0; j < 40; j++) t -= f(from[0] + w[0] * t, from[1] + w[1] * t, from[2] + w[2] * t) * 0.6;
      const p = w.map((v, q) => from[q] + v * t),
        m = slope(f, p, 0.02),
        g = unit([m[0], m[1] + 0.1, m[2] - 0.35]),
        at = (d) => p.map((v, q) => v + g[q] * d);
      s.tube(
        [at(-0.12), at(L * 0.55), at(L)],
        (q) => r * (1 - q) + 0.012,
        (j) => (j ? S.x1 : S.mark),
        6,
      );
    }
};
export const apple = (s) => {
  s.lathe([[0, -0.24, S.x2], [0.13, -0.27, S.x2], [0.27, -0.16, S.x2], [0.33, 0.04, S.x2], [0.28, 0.22, S.x2], [0.14, 0.28, S.x2], [0, 0.2, S.x2]], 16); // prettier-ignore
  s.tube(
    [
      [0, 0.18, 0],
      [0.02, 0.32, 0],
      [0.07, 0.42, 0],
    ],
    0.032,
    S.mark,
    6,
  );
  s.push(T().move(0.05, 0.32, 0.02).turn('z', -1.05).turn('x', 0.3));
  upright(
    s,
    curve(
      [
        [-0.02, 0],
        [0.12, 0.16],
        [0.02, 0.4],
        [-0.12, 0.18],
      ],
      3,
    ),
    S.x3,
    { y0: -0.025, y1: 0.03 },
  );
  s.pop();
  s.push(T().move(-0.17, 0.1, 0.26).turn('z', 0.4));
  s.ball(0.045, 0.08, 0.03, S.white, 7, 5);
  s.pop();
};
const donut = (s, R, r) => {
  const ring = (k, a0, a1, n, slot, up) => Array.from({ length: n }, (_, i) => { const a = a0 + ((a1 - a0) * i) / (n - 1); return [R + cos(a) * r * k, sin(a) * r * k + up, slot]; }); // prettier-ignore
  s.lathe(ring(1, -PI, PI, 11, S.x1, 0), 20);
  s.lathe([...ring(1.12, -0.1, PI + 0.1, 8, S.x2, 0.015), [R - r * 1.1, -0.02, S.x2], [R + r * 1.1, -0.02, S.x2]], 20);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + (i % 2) * 0.2,
      q = R + (i % 3) * 0.07 - 0.07;
    s.push(
      T()
        .move(cos(a) * q, r * 1.12, sin(a) * q)
        .turn('y', i * 1.9),
    );
    s.tube([[-0.045, 0, 0], [0.045, 0, 0]], 0.024, i % 2 ? S.x3 : S.white, 5); // prettier-ignore
    s.pop();
  }
};
/** the house of a snail, its spiral to you: with a chimney, and a light in the window */
export const house = (s, k = 1) => {
  s.push(T().scale(k));
  const n = 44,
    line = Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n,
        a = -0.5 * PI - 0.35 + t * TAU * 2.05,
        r = 0.66 * (1 - t) ** 0.9;
      return [cos(a) * r, sin(a) * r, 0.34 * t ** 1.3];
    });
  s.tube(line, (t) => (0.37 * (1 - t) ** 0.72 + 0.07) * min(1, 0.3 + t * 9), (i) => (i % 6 === 5 ? S.x2 : S.x1), 9); // prettier-ignore
  s.push(T().move(0.42, 0.84, -0.04).turn('z', -0.24));
  s.lathe([[0, -0.2, S.x3], [0.13, -0.2, S.x3], [0.13, 0.24, S.x3], [0.18, 0.25, S.white], [0.18, 0.35, S.white], [0.09, 0.355, S.pupil], [0, 0.35, S.pupil]], 10); // prettier-ignore
  s.pop();
  s.pop();
};
const nightcap = (s) => {
  s.push(T().turn('z', -0.06));
  s.tube(Array.from({ length: 16 }, (_, i) => [cos((i / 16) * TAU) * 0.44, 0.04, sin((i / 16) * TAU) * 0.44]), 0.12, S.white, 7, { loop: true }); // prettier-ignore
  const line = smooth([[0, 0.02, 0], [0.02, 0.34, -0.02], [0.16, 0.7, 0.02], [0.48, 0.86, 0.14], [0.8, 0.66, 0.3], [0.92, 0.36, 0.38]], 2); // prettier-ignore
  s.tube(
    line,
    (t) => 0.44 * (1 - t) ** 0.8 + 0.06,
    (i) => (i % 4 > 1 ? S.white : S.x2),
    11,
  );
  s.push(T().move(0.94, 0.24, 0.4));
  s.ball(0.17, 0.17, 0.17, S.x3, 12, 8);
  s.pop();
  s.pop();
};
const sock = (s) => {
  // out of the corner of the mouth, over, down, and the foot of it dangles
  const line = smooth([[-0.12, 0.05, -0.1], [0.12, 0.02, 0.12], [0.34, -0.03, 0.2], [0.46, -0.22, 0.24], [0.48, -0.46, 0.24], [0.56, -0.62, 0.24], [0.76, -0.66, 0.24], [0.94, -0.63, 0.24]], 3); // prettier-ignore
  s.tube(line, (t) => (t > 0.97 ? 0.1 : 0.15 + 0.045 * sin(max(0, t - 0.45) * 5.5)), (i) => (i > 17 || (i > 11 && i < 15) ? S.x3 : i % 4 < 2 ? S.x2 : S.white), 8, { flat: 0.55, up: [0, 0, 1] }); // prettier-ignore
};
/** a bamboo steamer, open at the top: from y0 to y1 */
export const basket = (s, r, y0, y1, k = 1) => {
  const t = (y1 - y0) / 4;
  s.lathe([[r - 0.1, y0, S.x2], [r + 0.02, y0, S.x2], [r + 0.05, y0 + t, S.x1], [r + 0.04, y0 + t * 2.4, S.x2], [r + 0.05, y0 + t * 2.7, S.x1], [r + 0.05, y1, S.x1], [r - 0.06, y1, S.x2], [r - 0.08, y0 + 0.02, S.x2]], 30); // prettier-ignore
  for (const a of [0.5, 2.6, 4.7]) {
    s.push(
      T()
        .turn('y', a)
        .move(r + 0.05, (y0 + y1) / 2, 0),
    );
    s.ball(0.05, (y1 - y0) * 0.52, 0.08 * k, S.x2, 6, 6);
    s.pop();
  }
};
/** half of what one needs to fly */
export const flame = (s, k = 1) => {
  s.push(T().scale(k));
  const drop = (q, z) => curve([[-0.02, 0], [-0.17, 0.13], [-0.13, 0.3], [-0.02, 0.36], [0.03, 0.56], [0.15, 0.34], [0.18, 0.14], [0.02, 0]], 4).map(([x, y]) => [x * q, y * q + z]); // prettier-ignore
  upright(s, drop(1, 0), S.x2, { y0: -0.07, y1: 0.07, b: 0.05, bl: 0.05 });
  upright(s, drop(0.55, 0.04), S.x3, { y0: -0.09, y1: 0.09, b: 0.02, bl: 0.02 });
  s.pop();
};
export const DEED_SEAT = {
  frog: [0.053, 0.13, 0.34],
  hedgehog: [0.054, 0.128, 0.36],
  raccoon: [0.056, 0.128, 0.36],
  snail: [0.052, 0.13, 0.34],
  bat: [0.054, 0.13, 0.34],
  goat: [0.053, 0.135, 0.3],
  dumpling: [0.053, 0.142, 0.24],
  dragon: [0.054, 0.13, 0.32],
};
/** in the order in which they join the others. The dragon is the last one */
export const DEEDS = ['frog', 'hedgehog', 'raccoon', 'snail', 'bat', 'goat', 'dumpling', 'dragon'];
