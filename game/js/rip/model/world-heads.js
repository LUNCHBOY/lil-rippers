// The heads of those who live in the five new places: Timpanogos, Leshan, the Kavango, Marseille and Seattle. Same bench and same measures
// as heads.js. Nothing of their own sits on the very top of a head: that is where a topper goes.
import { ZOO_HEADS } from './zoo.js';
import { T, TAU, poly, curve, smooth, melt, egg, rod, twin, unit } from './geo.js';
import { S } from './colours.js';
import { BOX, ROUND, stroke, eyes, mark } from './face.js';
import { MET_HEADS, MET_SEAT, MET_TOP } from './met-heads.js';
const { PI, sin, cos, abs, max, min, hypot } = Math;
/** something flat that stands up with its broad side to you: base at 0, tip at +y */
export const upright = (s, out, c, o = {}) => {
  s.push(T().turn('x', PI / 2));
  s.plate(out, { y0: -0.05, y1: 0.05, b: 0.03, bl: 0.02, top: c, side: c, edge: c, low: c, ...o });
  s.pop();
};
const blush = (s, f, way, size = [0.14, 0.09], o = {}) => mark(s, f, way, size, 0, S.pink, { out: ROUND, lift: 0.02, ...o }); // prettier-ignore
/** eyes that lie on a patch: a little higher than the patch is thick */
const over = (s, f, way, size, slot, lift = 0.03) =>
  s.both((e) => s.decal(f, { way, out: ROUND, size, rings: 4, lift, bulge: 0.09, slot, flag: e > 0 ? 2 : 3 }));
/** where a skin is, seen from a point inside it */
export const skinAt = (f, from, way) => {
  const w = unit(way);
  let t = 2.4;
  for (let j = 0; j < 50; j++) t -= f(from[0] + w[0] * t, from[1] + w[1] * t, from[2] + w[2] * t) * 0.6;
  return from.map((v, q) => v + w[q] * t);
};
/** a tuft of fur: from a to b, bending a little */
export const tuft = (s, a, b, r, slot, sag = 0.06) =>
  s.tube([a, a.map((v, i) => v + (b[i] - v) * 0.5 + (i === 1 ? sag : 0)), b], (t) => r * (1 - t) ** 0.8 + 0.014, slot, 6); // prettier-ignore
/** a plump lock of thick fur: round almost to its end */
const lock = (s, a, b, r, slot, sag = 0.06) =>
  s.tube([0, 0.42, 0.78, 1].map((t) => a.map((v, i) => v + (b[i] - v) * t + (i === 1 ? sag * 4 * t * (1 - t) : 0))), (t) => r * (t < 0.1 ? 0.9 : t < 0.5 ? 1 : t < 0.9 ? 0.72 : 0.2), slot, 7); // prettier-ignore
/** a dark nose with a light on it */
const nose = (s, at, r, slot = S.pupil) => {
  s.push(T().move(...at));
  s.ball(...r, slot, 12, 7);
  s.push(T().move(r[0] * 0.25, r[1] * 0.45, r[2] * 0.62));
  s.ball(r[0] * 0.28, r[1] * 0.2, r[2] * 0.3, S.white, 6, 4);
  s.pop();
  s.pop();
};
export const WORLD_HEADS = {
  redpanda: ZOO_HEADS.redpanda,
  giraffe: ZOO_HEADS.giraffe,

  marmot: {
    pupil: [0.62, 0.7, 0.34, 0],
    rest: [0.02, -0.08],
    skull: () => melt(0.24, egg(0, 0.12, -0.04, 0.76, 0.68, 0.7), twin(egg(0.52, -0.3, 0.2, 0.56, 0.44, 0.5))),
    chops: () => melt(0.1, twin(egg(0.19, -0.24, 0.74, 0.27, 0.22, 0.25)), rod([0, 0, 0.6], [0, -0.04, 0.88], 0.22, 0.13)), // prettier-ignore
    draw(s, h, bare = false) {
      const f = this.skull(),
        g = this.chops(),
        e = bare ? 1 : -1;
      s.net(f, BOX(1.2, -0.9, 0.95, -0.9, 0.9), h, S.fur, [S.mark, (x, y, z) => y - 0.36 + 0.3 * max(0, z) - 0.2 * abs(x)]); // prettier-ignore
      s.net(g, BOX(0.55, -0.6, 0.3, 0.3, 1.15), h * 0.8, S.pale);
      // frost on the nose, all summer
      mark(s, f, [0, 0.36, 0.72], [0.12, 0.2], 0, S.pale, { out: ROUND, lift: 0.02 });
      nose(s, [0, -0.02, 1.0], [0.13, 0.1, 0.09]);
      s.both(() => {
        s.push(T().move(0.56, 0.5, -0.08).turn('z', -0.62));
        upright(s, curve([[-0.15, 0], [-0.18, 0.14], [0, 0.25], [0.18, 0.14], [0.15, 0]], 3), S.fur, { y0: -0.07, y1: 0.05 }); // prettier-ignore
        upright(s, curve([[-0.08, 0.03], [-0.1, 0.12], [0, 0.18], [0.1, 0.12], [0.08, 0.03]], 3), S.pink, { y0: 0, y1: 0.075, b: 0.01, bl: 0 }); // prettier-ignore
        s.pop();
        // cheeks that have been eating since May
        for (const [w, L, dy] of [[[0.96, 0.06, 0.16], 0.24, 0.02], [[1, -0.24, 0.2], 0.28, -0.08], [[0.94, -0.56, 0.24], 0.22, -0.14]]) { // prettier-ignore
          const p = skinAt(f, [0.4, -0.2, 0.1], w);
          lock(s, [p[0] - 0.12, p[1], p[2]], [p[0] + L, p[1] + dy, p[2] - 0.12], 0.12, S.fur, 0.03);
        }
        blush(s, f, [0.78, -0.24, 0.62], [0.16, 0.11]);
      });
      stroke(s, g, [[-0.25, -0.24], [-0.18, -0.33], [-0.07, -0.35], [0, -0.26], [0.07, -0.35], [0.18, -0.33], [0.25, -0.24]], 0.03, S.pupil); // prettier-ignore
      // the front teeth, always a little in the way
      s.push(T().move(0, -0.32, 0.93).turn('x', -0.16));
      upright(s, poly([[-0.12, 0.05], [-0.13, -0.19, 0.05], [-0.01, -0.2, 0.04], [0, -0.15], [0.01, -0.2, 0.04], [0.13, -0.19, 0.05], [0.12, 0.05]], 0.6), S.white, { y0: -0.05, y1: 0.045 }); // prettier-ignore
      s.pop();
      eyes(s, f, [0.44, 0.16, 0.78], [0.28, 0.31]);
      // it was going to give you this one
      s.push(T().scale(e, 1, 1));
      s.tube(smooth([[-0.5, -0.3, 0.84], [-0.1, -0.3, 1.02], [0.34, -0.28, 1.02], [0.8, -0.12, 0.92], [1.08, 0.12, 0.84]], 3), 0.042, S.x2, 6); // prettier-ignore
      s.push(T().move(-0.48, -0.3, 0.85).turn('z', 1.2));
      upright(s, curve([[0, -0.02], [0.13, 0.18], [0, 0.44], [-0.13, 0.18]], 3), S.x2, { y0: -0.03, y1: 0.03 });
      s.pop();
      s.push(T().move(1.12, 0.2, 0.86).turn('y', 0.12).turn('x', -0.3).turn('z', 0.2));
      blossom(s, 5, 0.44, S.x1, S.x3);
      s.pop();
      s.pop();
    },
  },
  macaque: {
    pupil: [0.62, 0.7, 0.34, 0],
    rest: [-0.04, -0.12],
    skull: () => melt(0.22, egg(0, 0.14, -0.04, 0.82, 0.72, 0.72), egg(0, -0.28, 0.08, 0.72, 0.46, 0.62)),
    chops: () => melt(0.12, egg(0, -0.28, 0.66, 0.42, 0.3, 0.32), rod([0, 0.04, 0.62], [0, -0.1, 0.84], 0.14, 0.12)),
    draw(s, h, bare = false) {
      const f = this.skull(),
        g = this.chops(),
        e = bare ? 1 : -1;
      // a face like a heart, in a coat for the snow
      s.net(f, BOX(1, -0.9, 1, -0.95, 0.9), h, S.fur, [S.x1, (x, y, z) => min(4 * (z - 0.05), max(0.42 - hypot(abs(x) - 0.34, (y - 0.12) * 0.95), 0.44 - hypot(x, y + 0.26)))]); // prettier-ignore
      s.net(g, BOX(0.6, -0.7, 0.3, 0.25, 1.15), h * 0.85, S.x1);
      s.both(() => {
        s.push(T().move(0.84, 0.22, -0.02).turn('y', -0.35).turn('z', -1.2));
        upright(s, curve([[-0.17, 0], [-0.21, 0.18], [-0.02, 0.32], [0.19, 0.2], [0.17, 0]], 3), S.x1, { y0: -0.06, y1: 0.05 }); // prettier-ignore
        upright(s, curve([[-0.08, 0.05], [-0.11, 0.17], [0, 0.23], [0.1, 0.17], [0.08, 0.05]], 3), S.pink, { y0: 0, y1: 0.07, b: 0.01, bl: 0 }); // prettier-ignore
        s.pop();
        // the ruff: combed by the wind, outwards
        for (const [x, y, z, L, dy, c] of [
          [0.6, 0.6, 0.0, 0.26, 0.16, S.fur], [0.8, -0.04, -0.06, 0.46, 0.08, S.fur], [0.8, -0.2, 0.12, 0.46, -0.02, S.pale], [0.72, -0.4, 0.22, 0.42, -0.14, S.pale],
          [0.54, -0.52, 0.4, 0.26, -0.24, S.pale], [0.74, -0.3, -0.18, 0.56, -0.06, S.fur],
        ]) lock(s, [x - 0.16, y, z], [x + L, y + dy, z - 0.06], 0.18, c, 0.04); // prettier-ignore
        mark(s, g, [0.12, 0.0, 0.9], [0.05, 0.035], 0.6, S.mark, { from: [0, -0.1, 0.3], lift: 0.012 });
        blush(s, f, [0.62, -0.12, 0.7], [0.13, 0.085]);
        // brows: up, always. What is that? And that?
        mark(s, f, [0.36, 0.62, 0.7], [0.2, 0.06], -0.2, S.mark, { lift: 0.02 });
      });
      // a parting that will not stay down
      for (const [x, a, L] of [[-0.1, 0.5, 0.24], [0.0, 0.05, 0.3], [0.1, -0.45, 0.24]]) tuft(s, [x, 0.74, 0.12], [x - sin(a) * L, 0.78 + cos(a) * L, 0.16], 0.12, S.fur, 0.02); // prettier-ignore
      stroke(s, g, [[-0.32, -0.24], [-0.22, -0.36], [-0.07, -0.41], [0.08, -0.41], [0.23, -0.35], [0.33, -0.22]], 0.034, S.pupil); // prettier-ignore
      eyes(s, f, [0.4, 0.14, 0.8], [0.29, 0.32], { lid: S.x1 });
      // it came to look, and stayed
      s.push(
        T()
          .move(e * 1.0, 0.6, 0.14)
          .scale(e, 1, 1)
          .turn('z', -0.42)
          .turn('y', -0.2),
      );
      butterfly(s);
      s.pop();
    },
  },
  panda: {
    pupil: [0.6, 0.68, 0.34, 0],
    rest: [0.16, -0.1],
    skull: () => melt(0.26, egg(0, 0.08, -0.02, 0.94, 0.76, 0.78), twin(egg(0.56, -0.26, 0.18, 0.54, 0.44, 0.5))),
    chops: () => melt(0.12, egg(0, -0.26, 0.74, 0.34, 0.24, 0.28), twin(egg(0.13, -0.32, 0.8, 0.2, 0.16, 0.2))),
    draw(s, h, bare = false) {
      const f = this.skull(),
        g = this.chops(),
        e = bare ? 1 : -1;
      s.net(f, BOX(1.2, -0.9, 1, -0.95, 1), h, S.fur);
      s.net(g, BOX(0.5, -0.65, 0.15, 0.3, 1.15), h * 0.8, S.pale);
      nose(s, [0, -0.13, 1.03], [0.15, 0.1, 0.09]);
      s.both(() => {
        s.push(T().move(0.7, 0.68, -0.1).turn('z', -0.55));
        s.ball(0.34, 0.33, 0.2, S.mark, 16, 10);
        s.pop();
        // it slept well. It always does
        mark(s, f, [0.46, 0.05, 0.8], [0.35, 0.42], 0.5, S.mark, { out: ROUND, lift: 0.022 });
        blush(s, f, [0.86, -0.3, 0.56], [0.16, 0.1]);
      });
      stroke(s, g, [[-0.24, -0.29], [-0.17, -0.38], [-0.07, -0.4], [0, -0.33], [0.07, -0.4], [0.17, -0.38], [0.24, -0.29]], 0.03, S.pupil); // prettier-ignore
      over(s, f, [0.43, 0.1, 0.82], [0.26, 0.29], S.mark);
      // where a carpenter keeps the pencil
      s.push(T().scale(e, 1, 1));
      bamboo(s, [1.0, 0.04, 0.5], [1.18, 1.14, -0.42]);
      s.pop();
    },
  },
  hippo: {
    pupil: [0.62, 0.68, 0.34, 0],
    rest: [0.08, -0.12],
    skull: () => melt(0.24, egg(0, 0.2, -0.2, 0.7, 0.62, 0.6), egg(0, -0.3, 0.44, 1.18, 0.54, 0.72), twin(egg(0.46, -0.04, 0.88, 0.36, 0.27, 0.28)), twin(egg(0.36, 0.52, 0.1, 0.28, 0.28, 0.27))), // prettier-ignore
    draw(s, h, bare = false) {
      const f = this.skull(),
        e = bare ? 1 : -1;
      s.net(f, BOX(1.35, -0.98, 0.95, -0.95, 1.35), h, S.fur, [S.pale, (x, y, z) => 0.3 * z - y - 0.66 + 0.1 * abs(x)]);
      s.both(() => {
        // one half of what one sees of it all day
        s.push(T().move(0.6, 0.6, -0.26).turn('z', -0.84).turn('x', -0.1).scale(1.25));
        upright(s, curve([[-0.1, 0], [-0.21, 0.2], [-0.12, 0.4], [0.08, 0.42], [0.21, 0.22], [0.1, 0]], 3), S.fur, { y0: -0.08, y1: 0.06 }); // prettier-ignore
        upright(s, curve([[-0.05, 0.08], [-0.12, 0.2], [-0.06, 0.32], [0.05, 0.33], [0.12, 0.21], [0.05, 0.08]], 3), S.pink, { y0: 0, y1: 0.08, b: 0.01, bl: 0 }); // prettier-ignore
        s.pop();
        // nostrils close together at the tip. Under the eyes they were a second pair of eyes, closed
        mark(s, f, [0.2, 0.2, 1], [0.07, 0.05], 0.5, S.mark, { from: [0, -0.2, 0.55], out: ROUND, lift: 0.014 });
        blush(s, f, [0.94, 0.05, 0.2], [0.17, 0.12], { from: [0, -0.2, 0.45] });
      });
      // and the other half
      stroke(s, f, [[-1.02, -0.14], [-0.92, -0.32], [-0.56, -0.44], [-0.2, -0.49], [0, -0.5], [0.2, -0.49], [0.56, -0.44], [0.92, -0.32], [1.02, -0.14]], 0.042, S.pupil); // prettier-ignore
      eyes(s, f, [0.2, 0.08, 1], [0.26, 0.28], { from: [0.35, 0.5, 0.04] });
      // tells it everything
      s.push(
        T()
          .move(e * 0.92, 0.05, 0.42)
          .turn('z', e * -0.3)
          .scale(e * 1.15, 1.15, 1.15),
      );
      bird(s);
      s.pop();
    },
  },
  elephant: {
    pupil: [0.62, 0.7, 0.34, 0],
    rest: [0.06, -0.12],
    skull: () => melt(0.24, egg(0, 0.18, -0.06, 0.8, 0.72, 0.7), twin(egg(0.36, -0.28, 0.26, 0.42, 0.36, 0.42)), rod([0, 0.1, 0.4], [0, -0.14, 0.7], 0.36, 0.3)), // prettier-ignore
    draw(s, h, bare = false) {
      const f = this.skull(),
        e = bare ? 1 : -1;
      s.net(f, BOX(0.95, -0.85, 1, -0.95, 1.15), h, S.fur);
      const big = [[-0.05, 0.42, 0.1], [0.3, 0.72, 0.25], [0.86, 0.7, 0.3], [1.16, 0.3, 0.3], [1.06, -0.2, 0.25], [0.74, -0.66, 0.16], [0.4, -0.62, 0.2], [0.02, -0.28, 0.1]], // prettier-ignore
        // the guides know every one of them by such a corner
        nick = [...big.slice(0, 4), [1.13, 0.02], [0.92, -0.02, 0.02], [1.06, -0.16, 0.05], ...big.slice(5)];
      s.both((q) => {
        s.push(T().move(0.6, 0.16, -0.24).turn('y', 0.34).turn('z', 0.1));
        const bend = { lift: (x) => -0.16 * x * x, under: (x) => -0.16 * x * x };
        upright(s, poly(q === e ? nick : big, 0.45), S.fur, { y0: -0.06, y1: 0.05, ...bend });
        s.push(T().move(0.17, 0.04, 0).scale(0.74, 0.72, 1));
        upright(s, poly(big, 0.45), S.x1, { y0: 0, y1: 0.075, b: 0.02, bl: 0, lift: (x) => -0.16 * (x * 0.74 + 0.17) ** 2 }); // prettier-ignore
        s.pop();
        s.pop();
        s.tube(smooth([[0.27, -0.26, 0.62], [0.31, -0.42, 0.84], [0.35, -0.44, 0.98]], 2), (t) => 0.1 - 0.03 * t, S.white, 8); // prettier-ignore
        blush(s, f, [0.82, 0.0, 0.56], [0.15, 0.1]);
        stroke(s, f, [[0.3, -0.42], [0.46, -0.38], [0.6, -0.27], [0.68, -0.12]], 0.04, S.pupil); // prettier-ignore
      });
      // a nose that says hello before the rest of it
      const line = smooth([[0, 0.04, 0.6], [e * 0.02, -0.14, 0.94], [e * 0.2, -0.32, 1.18], [e * 0.56, -0.36, 1.28], [e * 0.94, -0.18, 1.24], [e * 1.12, 0.18, 1.14], [e * 1.02, 0.52, 1.08], [e * 0.8, 0.62, 1.1]], 3); // prettier-ignore
      s.tube(line, (t) => 0.31 - 0.18 * t ** 0.75, (i) => (i > 3 && i % 3 === 0 ? S.mark : S.fur), 10); // prettier-ignore
      s.push(T().move(...line[line.length - 1]));
      s.ball(0.08, 0.13, 0.13, S.pink, 8, 6);
      s.pop();
      for (const [x, a, L] of [[-0.08, 0.6, 0.2], [0.02, 0.1, 0.26], [0.1, -0.5, 0.2]]) s.tube([[x, 0.84, 0.06], [x - sin(a) * L, 0.86 + cos(a) * L, 0.08]], (t) => 0.045 * (1 - t) + 0.014, S.mark, 5); // prettier-ignore
      eyes(s, f, [0.5, 0.24, 0.74], [0.28, 0.32]);
    },
  },
  cicada: {
    pupil: [0.62, 0.68, 0.34, 0],
    rest: [0.02, -0.1],
    skull: () => melt(0.2, egg(0, 0.04, 0, 0.88, 0.64, 0.66), twin(egg(0.7, 0.2, 0.18, 0.36, 0.36, 0.34)), egg(0, -0.2, 0.34, 0.5, 0.42, 0.46)), // prettier-ignore
    draw(s, h, bare = false) {
      const f = this.skull(),
        // the drum of its shoulders
        q = egg(0, -0.5, -0.1, 0.9, 0.3, 0.76);
      s.net(f, BOX(1.2, -0.75, 0.85, -0.85, 1), h, S.fur, [S.mark, (x, y, z) => 0.1 - abs(y - 0.5 + 0.35 * abs(x)) * 1.2 - 0.3 * max(0, 0.3 - z)]); // prettier-ignore
      if (!bare) s.net(q, BOX(1.02, -0.9, -0.1, -0.98, 0.78), h * 1.1, S.mark);
      // striped where others have a nose
      mark(s, f, [0, 0.0, 0.9], [0.17, 0.19], 0, S.pale, { out: ROUND, lift: 0.024, bulge: 0.05 });
      for (const [y, w] of [[0.12, 0.09], [0.03, 0.12], [-0.06, 0.1]]) stroke(s, f, [[-w, y], [0, y], [w, y]], 0.02, S.mark, { out: 0.07, smile: false }); // prettier-ignore
      // three rubies on the forehead: it was born with them
      for (const [x, y, r] of [[0, 0.4, 0.1], [-0.16, 0.56, 0.08], [0.16, 0.56, 0.08]]) {
        s.push(T().move(...skinAt(f, [0, 0, 0], [x, y, 0.62])));
        s.ball(r, r, r * 0.8, S.x2, 9, 6);
        s.pop();
      }
      s.both(() => {
        s.tube(smooth([[0.3, 0.52, 0.42], [0.36, 0.78, 0.56], [0.52, 0.98, 0.66]], 2), (t) => 0.034 * (1 - t) + 0.014, S.mark, 5); // prettier-ignore
        blush(s, f, [0.62, -0.18, 0.72], [0.14, 0.09]);
        if (bare) return;
        // windows, more than wings
        s.push(T().move(0.42, -0.1, -0.62).turn('z', -0.5).turn('x', -0.3).turn('y', 0.25).scale(1.12));
        glassWing(s);
        s.pop();
      });
      stroke(s, f, [[-0.38, -0.2], [-0.28, -0.32], [-0.1, -0.38], [0.1, -0.38], [0.28, -0.32], [0.38, -0.2]], 0.034, S.pupil); // prettier-ignore
      eyes(s, f, [0.3, 0.06, 1], [0.3, 0.32], { from: [0.6, 0.2, 0.1], bulge: 0.11 });
    },
  },
  sardine: {
    pupil: [0.62, 0.7, 0.34, 0],
    rest: [0.1, -0.06],
    skull: () => melt(0.24, rod([0, -0.7, -0.08], [0, 0.32, -0.02], 0.72, 0.64), rod([0, 0.06, 0.3], [0, 0.04, 0.66], 0.52, 0.36), twin(egg(0.34, 0.36, 0.3, 0.34, 0.36, 0.34)), egg(0, -0.18, 0.7, 0.38, 0.2, 0.34)), // prettier-ignore
    draw(s, h, bare = false) {
      const f = this.skull(),
        e = bare ? 1 : -1;
      // blue above, so the gulls do not see it, silver below, so nobody else does. It would rather be seen
      s.net(f, BOX(0.95, -1, 1.1, -0.95, 1.2), h, S.pale, [S.fur, (x, y, z) => y - 0.42 + 0.3 * z + 0.6 * max(0, -z - 0.1)]); // prettier-ignore
      s.both(() => {
        // the lid of the gills
        s.tube(smooth([[1, 0.36, 0.42], [1, 0.12, 0.12], [1, -0.16, 0.1], [1, -0.46, 0.4]].map((w) => skinAt(f, [0, 0.02, 0.1], w)), 2), 0.032, S.mark, 5); // prettier-ignore
        for (const [y, z, r] of [[0.14, -0.3, 0.085], [-0.08, -0.26, 0.075], [-0.3, -0.2, 0.065]]) mark(s, f, [0.8, y, z], [r, r], 0, S.mark, { out: ROUND, lift: 0.014 }); // prettier-ignore
        blush(s, f, [0.52, -0.1, 0.74], [0.12, 0.08]);
        if (bare) return;
        s.push(T().move(0.72, -0.2, 0.1).turn('y', 0.3).turn('z', -1.15));
        fin(s, 0.62);
        s.pop();
      });
      // a chin that has stopped ships
      stroke(s, f, [[-0.38, 0.02], [-0.27, -0.1], [-0.1, -0.15], [0.1, -0.15], [0.27, -0.1], [0.38, 0.02]], 0.036, S.pupil); // prettier-ignore
      eyes(s, f, [0.26, 0.06, 1], [0.27, 0.31], { from: [0.3, 0.36, 0], bulge: 0.11 });
      if (bare) return;
      // the rest of it did not fit in
      s.tube(smooth([[e * 0.2, -0.4, -0.7], [e * 0.5, 0.1, -1.0], [e * 0.72, 0.52, -0.92]], 3), (t) => 0.42 - 0.26 * t, S.fur, 9); // prettier-ignore
      s.push(T().move(e * 0.74, 0.5, -0.9).turn('z', e * -0.32));
      fork(s, 1);
      s.pop();
      rope(s, 0.9, -0.4, e);
    },
  },
  otter: {
    pupil: [0.66, 0.72, 0.34, 0],
    rest: [0, -0.12],
    skull: () => melt(0.24, egg(0, 0.1, -0.04, 0.86, 0.64, 0.7), twin(egg(0.44, -0.24, 0.2, 0.5, 0.4, 0.48))),
    chops: () => melt(0.1, twin(egg(0.23, -0.2, 0.72, 0.31, 0.24, 0.27)), egg(0, -0.38, 0.6, 0.26, 0.17, 0.24)),
    draw(s, h, bare = false) {
      const f = this.skull(),
        g = this.chops(),
        e = bare ? 1 : -1;
      s.net(f, BOX(1.1, -0.85, 0.9, -0.9, 0.95), h, S.fur, [S.pale, (x, y, z) => min(4 * z, -0.2 - y + 0.12 * z)]);
      s.net(g, BOX(0.68, -0.65, 0.2, 0.25, 1.15), h * 0.8, S.pale);
      // the nose of somebody who smells rain
      nose(s, [0, -0.02, 0.96], [0.2, 0.13, 0.1]);
      stroke(s, g, [[-0.25, -0.22], [-0.18, -0.31], [-0.07, -0.33], [0, -0.24], [0.07, -0.33], [0.18, -0.31], [0.25, -0.22]], 0.032, S.pupil); // prettier-ignore
      s.both(() => {
        s.push(T().move(0.72, 0.42, -0.1).turn('z', -0.95));
        upright(s, curve([[-0.13, 0], [-0.16, 0.12], [0, 0.22], [0.16, 0.12], [0.13, 0]], 3), S.fur, { y0: -0.07, y1: 0.05 }); // prettier-ignore
        upright(s, curve([[-0.07, 0.03], [-0.09, 0.1], [0, 0.15], [0.09, 0.1], [0.07, 0.03]], 3), S.pink, { y0: 0, y1: 0.075, b: 0.01, bl: 0 }); // prettier-ignore
        s.pop();
        for (const [y, b] of [[-0.14, 0.12], [-0.26, -0.06]]) s.tube(smooth([[0.42, y, 0.86], [0.7, y + b * 0.5 + 0.03, 0.8], [0.96, y + b - 0.05, 0.64]], 2), (t) => 0.026 * (1 - t * 0.55), S.white, 4); // prettier-ignore
        blush(s, f, [0.78, -0.06, 0.62], [0.15, 0.1]);
      });
      eyes(s, f, [0.44, 0.2, 0.82], [0.29, 0.32]);
      if (bare) return;
      // look what it has. It does not mind
      s.push(T().move(e * 1.12, 0.08, 0.66).turn('x', -0.2).turn('z', e * -0.16));
      star(s, 0.54);
      s.pop();
      s.tube([[e * 0.42, -0.4, 0.42], [e * 0.82, -0.47, 0.62], [e * 1.03, -0.38, 0.74]], 0.12, S.fur, 7); // prettier-ignore
      for (const [x, y, z] of [[e * 1.04, -0.36, 0.76], [e * -0.72, -0.48, 0.96]]) {
        s.push(T().move(x, y, z));
        s.ball(0.17, 0.15, 0.15, S.fur, 12, 8);
        s.pop();
      }
    },
  },
  orca: {
    pupil: [0.62, 0.68, 0.34, 0],
    rest: [0.02, -0.12],
    skull: () => melt(0.3, egg(0, 0.02, -0.08, 0.98, 0.8, 0.84), egg(0, -0.18, 0.52, 0.66, 0.42, 0.48)),
    draw(s, h, bare = false) {
      const f = this.skull(),
        e = bare ? 1 : -1;
      s.net(f, BOX(1.15, -0.95, 0.95, -1.05, 1.15), h, S.fur, [S.pale, (x, y, z) => -0.12 - y + 0.06 * z - 0.2 * abs(x)]);
      s.both(() => {
        // two white patches that everybody takes for its eyes
        mark(s, f, [0.86, 0.44, 0.24], [0.3, 0.17], 0.5, S.pale, { out: ROUND, lift: 0.02 });
        blush(s, f, [0.76, -0.1, 0.7], [0.14, 0.09]);
        if (bare) return;
        s.push(T().move(0.9, -0.22, 0.0).turn('y', 0.35).turn('z', -1.35));
        paddle(s, 0.9);
        s.pop();
      });
      stroke(s, f, [[-0.54, -0.2], [-0.44, -0.33], [-0.22, -0.4], [0, -0.41], [0.22, -0.4], [0.44, -0.33], [0.54, -0.2]], 0.036, S.pupil); // prettier-ignore
      eyes(s, f, [0.42, 0.14, 0.86], [0.27, 0.3]);
      // the fin comes first, wherever it goes
      if (!bare) {
        s.push(T().move(0, 0.5, -0.5).turn('y', -0.5));
        sail(s, 1.25);
        s.pop();
      }
      // it was the fashion here one summer, and it looked good in it
      s.push(T().scale(e, 1, 1).move(0.78, 0.68, 0.16).turn('z', -0.92).turn('y', 0.3).scale(1.06));
      salmon(s);
      s.pop();
    },
  },
  // the museum
  faience: MET_HEADS.faience,
  unicorn: MET_HEADS.unicorn,
};
/** a flower with n round petals, its face to you */
export const blossom = (s, n, r, slot, heart) => {
  const k = r / 0.44,
    out = Array.from({ length: n * 6 }, (_, i) => {
      const a = (i / (n * 6)) * TAU,
        q = (0.19 + 0.25 * abs(sin((a * n) / 2)) ** 0.6) * k;
      return [cos(a) * q, sin(a) * q];
    });
  upright(s, out, slot, { y0: -0.05, y1: 0.05, b: 0.025, bl: 0.02 });
  s.push(T().move(0, 0, 0.06));
  s.ball(0.13 * k, 0.13 * k, 0.08, heart, 10, 6);
  s.pop();
};
/** sits, wings half open, its body upwards */
const butterfly = (s) => {
  s.both(() => {
    s.push(T().turn('y', -0.35));
    upright(s, curve([[0.03, 0.02], [0.2, 0.42], [0.5, 0.54], [0.58, 0.3], [0.36, 0.04]], 3), S.x2, { y0: -0.03, y1: 0.03 }); // prettier-ignore
    upright(s, curve([[0.03, 0], [0.32, 0.0], [0.42, -0.2], [0.24, -0.36], [0.06, -0.16]], 3), S.x2, { y0: -0.03, y1: 0.03 }); // prettier-ignore
    for (const [x, y, r] of [[0.38, 0.32, 0.1], [0.25, -0.16, 0.07]]) {
      s.push(T().move(x, y, 0.03));
      s.ball(r, r, 0.025, S.x3, 8, 4);
      s.pop();
    }
    s.pop();
    s.tube([[0.02, 0.2, 0.02], [0.08, 0.36, 0.06], [0.15, 0.44, 0.08]], 0.018, S.mark, 4); // prettier-ignore
  });
  s.tube([[0, -0.2, 0.02], [0, 0, 0.04], [0, 0.22, 0.02]], (t) => 0.03 + 0.03 * sin(PI * t), S.mark, 6); // prettier-ignore
};
/** a stalk of bamboo from a to b, leaves at its end */
const bamboo = (s, a, b) => {
  const at = (t) => a.map((v, i) => v + (b[i] - v) * t),
    line = [0, 0.3, 0.32, 0.36, 0.38, 0.7, 0.72, 0.76, 0.78, 1].map(at);
  s.tube(line, (t, i) => ((i > 1 && i < 4) || (i > 5 && i < 8) ? 0.115 : 0.09), S.x1, 8);
  for (const [t, z, L] of [[0.96, -0.5, 0.62], [0.98, 0.35, 0.54], [0.84, -1.35, 0.5]]) {
    s.push(T().move(...at(t)).turn('z', z).turn('x', 0.15)); // prettier-ignore
    upright(s, curve([[0, -0.02], [0.13, L * 0.36], [0, L], [-0.13, L * 0.36]], 3), S.x2, { y0: -0.03, y1: 0.03, lift: (x) => -abs(x) * 0.3 }); // prettier-ignore
    s.pop();
  }
};
/** a very small bird with a yellow and red bill, looking the way its big friend looks */
const bird = (s) => {
  s.net(melt(0.08, egg(0, 0.2, 0, 0.19, 0.17, 0.24), egg(0, 0.42, 0.1, 0.16, 0.15, 0.16)), [-0.3, -0.05, -0.4, 0.3, 0.65, 0.4], 0.11, S.mark, [S.x3, (x, y, z) => 0.24 - y + 0.4 * (z - 0.1)]); // prettier-ignore
  s.tube([[0, 0.4, 0.2], [0, 0.38, 0.31], [0, 0.36, 0.42]], (t) => 0.075 * (1 - t) + 0.016, (i) => (i ? S.x2 : S.x1), 7); // prettier-ignore
  s.push(T().move(0, 0.2, -0.16).turn('x', -2.1));
  upright(s, curve([[-0.05, 0], [-0.09, 0.3], [0.09, 0.3], [0.05, 0]], 3), S.mark, { y0: -0.03, y1: 0.03 });
  s.pop();
  s.both(() => {
    s.push(T().move(0.1, 0.47, 0.22));
    s.ball(0.045, 0.05, 0.03, S.white, 8, 5);
    s.push(T().move(0.005, 0, 0.018));
    s.ball(0.026, 0.03, 0.02, S.pupil, 6, 4);
    s.pop();
    s.pop();
    s.tube([[0.07, 0.08, 0.02], [0.08, -0.06, 0.05]], 0.022, S.x1, 5); // prettier-ignore
  });
};
/** one long wing one can see the sky through: from its root upwards */
export const glassWing = (s) => {
  const out = [[-0.06, 0], [-0.22, 0.4], [-0.2, 0.95], [0.02, 1.5], [0.24, 1.62], [0.42, 1.3], [0.46, 0.8], [0.32, 0.3], [0.08, 0]], // prettier-ignore
    bend = (x) => -x * x * 0.3;
  upright(s, curve(out, 3), S.x1, { y0: -0.025, y1: 0.025, b: 0.02, bl: 0.015, edge: S.white, lift: bend, under: bend });
  const vein = (p, r = 0.024) => s.tube(p.map(([x, y]) => [x, y, 0.035 + bend(x)]), r, S.mark, 5); // prettier-ignore
  s.tube(smooth(out.slice(0, 5).map(([x, y]) => [x, y, bend(x)]), 2), (t) => 0.055 - 0.025 * t, S.mark, 6); // prettier-ignore
  vein([[0.02, 0.05], [0.08, 0.62], [0.24, 1.56]]); // prettier-ignore
  vein([[0.05, 0.05], [0.24, 0.66], [0.38, 1.3]]); // prettier-ignore
  vein([[-0.18, 0.78], [0.1, 0.72], [0.43, 0.7]]); // prettier-ignore
  vein([[-0.08, 1.2], [0.16, 1.14], [0.42, 1.16]]); // prettier-ignore
};
/** a fin with three rays, its root at 0 */
export const fin = (s, L) =>
  upright(s, poly([[-0.1, -0.05], [-0.22, L * 0.7, 0.06], [-0.1, L, 0.05], [0.0, L * 0.86, 0.02], [0.1, L * 0.92, 0.05], [0.16, L * 0.74, 0.02], [0.26, L * 0.66, 0.05], [0.12, -0.05]], 0.5), S.mark, { y0: -0.04, y1: 0.04 }); // prettier-ignore
/** the tail of a fish, a swallow's: root at 0, up */
export const fork = (s, k) => {
  s.push(T().scale(k));
  upright(s, poly([[-0.12, -0.08, 0.04], [-0.2, 0.2, 0.1], [-0.6, 0.86, 0.05], [-0.36, 0.78, 0.1], [0, 0.32, 0.06], [0.36, 0.78, 0.1], [0.6, 0.86, 0.05], [0.2, 0.2, 0.1], [0.12, -0.08, 0.04]], 0.45), S.mark, { y0: -0.06, y1: 0.06 }); // prettier-ignore
  s.pop();
};
/** a mooring rope round the neck and the float it took along with it. e: to which side it hangs */
export const rope = (s, r, y, e) => {
  const n = 30;
  s.tube(Array.from({ length: n }, (_, i) => [cos((i / n) * TAU) * r, y + 0.03 * sin((i / n) * TAU * 2), sin((i / n) * TAU) * r]), 0.105, (i, j) => ((i + j) % 4 < 2 ? S.x1 : S.x3), 8, { loop: true }); // prettier-ignore
  s.push(T().move(e * 0.52, y - 0.06, r * 0.98).turn('z', e * 0.3).turn('x', -0.2)); // prettier-ignore
  s.lathe([[0, -0.27, S.x2], [0.12, -0.25, S.x2], [0.2, -0.13, S.white], [0.215, 0, S.white], [0.2, 0.1, S.x2], [0.12, 0.23, S.x2], [0.05, 0.26, S.mark], [0.05, 0.33, S.mark], [0, 0.33, S.mark]], 14); // prettier-ignore
  s.pop();
};
/** a sea star with small dots, r wide, its middle at 0 */
export const star = (s, r) => {
  const arm = (i, q) => [cos((i / 10) * TAU + PI / 2) * q * r, sin((i / 10) * TAU + PI / 2) * q * r],
    out = poly(Array.from({ length: 10 }, (_, i) => [...arm(i, i % 2 ? 0.46 : 1), (i % 2 ? 0.06 : 0.17) * r]), 0.6); // prettier-ignore
  upright(s, out, S.x1, { y0: -0.07, y1: 0.07, b: 0.06, bl: 0.05 });
  for (let i = 0; i < 10; i += 2)
    for (const q of [0.3, 0.6]) {
      s.push(T().move(...arm(i, q), 0.07));
      s.ball(0.05 * (1.3 - q), 0.05 * (1.3 - q), 0.03, S.x2, 6, 4);
      s.pop();
    }
};
/** the arm of a whale: an oar, root at 0, up */
export const paddle = (s, L) =>
  upright(s, curve([[-0.13, -0.05], [-0.24, L * 0.5], [-0.14, L * 0.9], [0.06, L], [0.24, L * 0.72], [0.2, L * 0.3], [0.13, -0.05]], 3), S.fur, { y0: -0.07, y1: 0.07, b: 0.05, bl: 0.05 }); // prettier-ignore
/** the fin on its back, edge on to +x */
export const sail = (s, L) =>
  upright(s, poly([[-0.38, -0.1], [-0.2, L * 0.55, 0.4], [0.04, L, 0.08], [0.24, L * 0.97, 0.08], [0.17, L * 0.5, 0.4], [0.36, -0.1]], 0.3), S.fur, { y0: -0.09, y1: 0.09, b: 0.045, bl: 0.045 }); // prettier-ignore
/** worn like a cap, over one side */
const salmon = (s) => {
  const line = [[-0.62, 0.03, 0.0], [-0.44, 0.08, 0.02], [-0.1, 0.13, 0.04], [0.24, 0.08, 0.04], [0.5, -0.04, 0.0]]; // prettier-ignore
  s.tube(smooth(line, 3), (t) => 0.05 + 0.19 * sin(PI * min(1, t * 0.86 + 0.09)) ** 0.8, (i, j) => (j > 0 && j < 4 ? S.x2 : S.x1), 9, { up: [0, 0, 1] }); // prettier-ignore
  s.push(T().move(0.48, -0.04, 0.02).turn('z', -1.75));
  upright(s, poly([[-0.06, -0.04], [-0.26, 0.32, 0.05], [0, 0.2, 0.03], [0.26, 0.32, 0.05], [0.06, -0.04]], 0.5), S.x1, { y0: -0.04, y1: 0.04 }); // prettier-ignore
  s.pop();
  s.push(T().move(-0.46, 0.12, 0.17));
  s.ball(0.06, 0.06, 0.03, S.white, 8, 5);
  s.push(T().move(0, 0, 0.02));
  s.ball(0.032, 0.032, 0.02, S.pupil, 6, 4);
  s.pop();
  s.pop();
};
export const WORLD_SEAT = {
  marmot: [0.053, 0.128, 0.36],
  macaque: [0.054, 0.13, 0.34],
  panda: [0.054, 0.128, 0.36],
  hippo: [0.053, 0.143, 0.3],
  elephant: [0.052, 0.134, 0.3],
  cicada: [0.054, 0.13, 0.36],
  sardine: [0.055, 0.132, 0.3],
  otter: [0.055, 0.13, 0.36],
  orca: [0.053, 0.13, 0.36],
  faience: MET_SEAT.faience,
  redpanda: [0.054, 0.135, 0.32],
  giraffe: [0.054, 0.133, 0.31],
  unicorn: MET_SEAT.unicorn,
};
/** where a topper rests: x y z on the skin, size, how far it leans back, how far it tips towards +x */
export const WORLD_TOP = {
  marmot: [0, 0.79, -0.1, 0.9, 0.12, 0],
  macaque: [0, 0.85, -0.12, 0.9, 0.12, 0],
  panda: [0, 0.83, -0.08, 0.85, 0.1, 0],
  hippo: [0, 0.82, -0.24, 0.8, 0.2, 0],
  elephant: [0, 0.89, -0.12, 0.9, 0.12, 0],
  cicada: [0, 0.67, -0.12, 0.9, 0.14, 0],
  sardine: [0, 0.96, -0.06, 0.9, 0.06, 0],
  otter: [0, 0.73, -0.1, 0.95, 0.12, 0],
  orca: [0, 0.82, 0.04, 0.8, 0.04, 0],
  redpanda: [0, 0.845, -0.12, 0.83, 0.16, 0],
  giraffe: [0, 0.89, -0.13, 0.72, 0.15, 0],
  ...MET_TOP,
};
/** place by place: first the one who hides there, then the one of the local hero */
export const WORLD = ['marmot', 'macaque', 'panda', 'hippo', 'elephant', 'cicada', 'sardine', 'otter', 'orca', 'faience', 'unicorn', 'redpanda', 'giraffe']; // prettier-ignore
