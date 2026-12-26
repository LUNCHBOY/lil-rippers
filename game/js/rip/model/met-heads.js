// The heads of the three who live in the museum: the little blue hippo that hides there, the white unicorn out of the tapestry (the hero's),
// and the marble griffin, broken once and mended with gold (the Riplord's). Same bench and same measures as heads.js: about 2 wide, the middle
// at 0, looking along +z. world-heads.js and boss-heads.js take them in. bare: on its own feet, seen a little from its left
import { T, TAU, poly, curve, smooth, melt, egg, rod, twin } from './geo.js';
import { S } from './colours.js';
import { BOX, ROUND, stroke, eyes, mark } from './face.js';
const { PI, sin, cos, abs, max, min } = Math;
/** something flat that stands up with its broad side to you: base at 0, tip at +y */
const upright = (s, out, c, o = {}) => {
  s.push(T().turn('x', PI / 2));
  s.plate(out, { y0: -0.05, y1: 0.05, b: 0.03, bl: 0.02, top: c, side: c, edge: c, low: c, ...o });
  s.pop();
};
const blush = (s, f, way, size = [0.14, 0.09], o = {}) => mark(s, f, way, size, 0, S.pink, { out: ROUND, lift: 0.02, ...o }); // prettier-ignore
/** a petal in one stroke of the brush */
const PETAL = [[-1, 0], [-0.3, -0.75], [0.5, -0.62], [1, 0], [0.5, 0.62], [-0.3, 0.75]]; // prettier-ignore
/** a lotus as it is painted on blue glaze: five petals out of one point, a stem. way: where on the skin, k: how large, tip: turned */
export const lotus = (s, f, way, k, tip = 0, o = {}) => {
  const at = (r, a) => [way[0] + sin(a + tip) * r * k, way[1] + cos(a + tip) * r * k, way[2]];
  for (const [a, l] of [[-1.15, 0.85], [-0.58, 0.95], [0, 1.05], [0.58, 0.95], [1.15, 0.85]]) mark(s, f, at(0.52 * l, a), [0.42 * l * k, 0.125 * k], PI / 2 - a - tip, S.x1, { out: PETAL, rings: 2, lift: 0.02, ...o }); // prettier-ignore
  mark(s, f, at(0.02, 0), [0.15 * k, 0.1 * k], -tip, S.x1, { out: PETAL, rings: 2, lift: 0.024, ...o });
};
/** a real one, picked this morning: two rows of petals and a yellow heart, its face up */
export const bloom = (s, k = 1) => {
  s.push(T().scale(k));
  const petal = [[0.03, 0], [0.11, 0.17], [0.07, 0.36], [0, 0.44], [-0.07, 0.36], [-0.11, 0.17], [-0.03, 0]]; // prettier-ignore
  for (const [n, lean, z, c] of [[8, 1.02, 1, S.x2], [6, 0.5, 0.86, S.white]]) // prettier-ignore
    for (let i = 0; i < n; i++) {
      s.push(T().turn('y', ((i + (n === 6 ? 0.5 : 0)) / n) * TAU).turn('x', lean).scale(z)); // prettier-ignore
      upright(s, petal, c, { y0: -0.02, y1: 0.02, b: 0.015, bl: 0, lift: (x) => -abs(x) * 0.3, cuts: [[0, 0, 0, 1]] });
      s.pop();
    }
  s.push(T().move(0, 0.09, 0));
  s.ball(0.1, 0.12, 0.1, S.x3, 10, 6);
  s.pop();
  s.pop();
};
/** the horn: a long cone, a gold band winding round it. From a to b, r thick at its root */
const horn = (s, a, b, r) => {
  const n = 9,
    way = b.map((v, i) => v - a[i]),
    line = Array.from({ length: n }, (_, i) => a.map((v, q) => v + (way[q] * i) / (n - 1)));
  s.tube(line, (t) => r * (1 - t) ** 0.9 + 0.012, S.pale, 8);
  const l = Math.hypot(...way),
    w = way.map((v) => v / l),
    u = [1, 0, 0],
    v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]],
    wind = Array.from({ length: 40 }, (_, i) => {
      const t = i / 39,
        q = t * TAU * 4.5,
        k = r * (1 - t * 0.97) ** 0.9 + 0.01;
      return a.map((c, j) => c + way[j] * t * 0.97 + (u[j] * cos(q) + v[j] * sin(q)) * k);
    });
  s.tube(wind, (t) => 0.036 * (1 - t * 0.62), S.x3, 5);
};
/** a seam of gold where it was broken: a crooked line on the skin */
export const seam = (s, f, pts, w = 0.034, o = {}) => stroke(s, f, pts, w, S.x1, o);
/** the fine brush of a restorer: a red handle, a gold neck, hair dipped in gold. Along +y, its hair up */
export const brush = (s) => {
  s.tube([[0, -0.62, 0], [0, -0.1, 0], [0, 0.26, 0]], (t) => 0.03 + 0.035 * sin(PI * min(1, 0.15 + t * 0.8)), S.x3, 8); // prettier-ignore
  s.push(T().move(0, 0.24, 0));
  s.lathe([[0.05, 0, S.white], [0.062, 0.02, S.white], [0.07, 0.17, S.white], [0.05, 0.19, S.white]], 10);
  s.pop();
  s.tube([[0, 0.4, 0], [0, 0.52, 0], [0, 0.63, 0.01], [0, 0.74, 0.03]], (t) => 0.075 * (1 - t) ** 0.7 + 0.01, S.x1, 8); // prettier-ignore
};
export const MET_HEADS = {
  faience: {
    pupil: [0.6, 0.66, 0.34, 0],
    rest: [0.05, -0.12],
    skull: () => melt(0.26, egg(0, 0.24, -0.14, 0.72, 0.6, 0.64), egg(0, -0.28, 0.42, 0.98, 0.54, 0.7), twin(egg(0.42, 0.02, 0.94, 0.25, 0.19, 0.2)), twin(egg(0.35, 0.54, 0.1, 0.26, 0.25, 0.25))), // prettier-ignore
    draw(s, h, bare = false) {
      const f = this.skull(),
        e = bare ? 1 : -1;
      s.net(f, BOX(1.2, -0.98, 0.95, -0.92, 1.3), h, S.fur, [S.pale, (x, y, z) => 0.3 * z - y - 0.72 + 0.1 * abs(x)]);
      s.both(() => {
        s.push(T().move(0.56, 0.62, -0.24).turn('z', -0.6).turn('x', -0.1).scale(1.05));
        upright(s, curve([[-0.1, 0], [-0.18, 0.18], [-0.1, 0.36], [0.08, 0.37], [0.18, 0.19], [0.1, 0]], 3), S.fur, { y0: -0.08, y1: 0.06 }); // prettier-ignore
        upright(s, curve([[-0.05, 0.07], [-0.1, 0.18], [-0.05, 0.28], [0.05, 0.29], [0.1, 0.19], [0.05, 0.07]], 3), S.mark, { y0: 0, y1: 0.08, b: 0.01, bl: 0 }); // prettier-ignore
        s.pop();
        mark(s, f, [0.42, 0.44, 0.5], [0.085, 0.055], 0.35, S.x1, { from: [0, -0.2, 0.55], out: ROUND, lift: 0.014 });
        blush(s, f, [0.9, 0.0, 0.32], [0.14, 0.1], { from: [0, -0.2, 0.4] });
        // the river it stands in is painted on it: a bud and its stem on each cheek
        lotus(s, f, [0.86, -0.32, 0.1], 0.36, 0.25, { from: [0, -0.24, 0.36] });
      });
      // and one open flower between its nostrils
      lotus(s, f, [0, -0.14, 1], 0.36, 0, { from: [0, -0.24, 0.36] });
      stroke(s, f, [[-0.86, -0.18], [-0.76, -0.38], [-0.46, -0.49], [-0.16, -0.48], [0, -0.44], [0.16, -0.48], [0.46, -0.49], [0.76, -0.38], [0.86, -0.18]], 0.04, S.x1); // prettier-ignore
      eyes(s, f, [0.2, 0.12, 1], [0.255, 0.275], { from: [0.34, 0.5, 0.0] });
      s.push(T().scale(e, 1, 1).move(0.66, 0.5, 0.2).turn('z', -0.85).turn('x', 0.35).scale(0.98));
      bloom(s);
      s.pop();
    },
  },
  unicorn: {
    pupil: [0.6, 0.74, 0.34, 0],
    rest: [0.02, -0.12],
    skull: () => melt(0.2, egg(0, 0.27, -0.08, 0.72, 0.66, 0.7), rod([0, 0.0, 0.3], [0, -0.32, 0.78], 0.47, 0.38), egg(0, -0.38, 0.8, 0.45, 0.33, 0.36)), // prettier-ignore
    draw(s, h, bare = false) {
      const f = this.skull(),
        e = bare ? 1 : -1;
      s.net(f, BOX(0.95, -0.95, 1.12, -0.95, 1.3), h, S.fur, [S.mark, (x, y, z) => 0.7 * z - y - 0.96]);
      s.both(() => {
        s.push(T().move(0.46, 0.76, -0.06).turn('z', -0.5).turn('y', 0.25));
        upright(s, curve([[-0.13, 0], [-0.18, 0.26], [-0.04, 0.62], [0.02, 0.64], [0.15, 0.34], [0.13, 0]], 3), S.fur, { y0: -0.09, y1: 0.07 }); // prettier-ignore
        upright(s, curve([[-0.06, 0.06], [-0.09, 0.26], [0.0, 0.48], [0.07, 0.3], [0.06, 0.06]], 3), S.pink, { y0: 0, y1: 0.09, b: 0.012, bl: 0 }); // prettier-ignore
        s.pop();
        mark(s, f, [0.2, -0.2, 1.1], [0.065, 0.042], 0.5, S.pupil, { lift: 0.014 });
        blush(s, f, [0.66, -0.06, 0.68], [0.13, 0.085]);
      });
      stroke(s, f, [[-0.32, -0.42], [-0.22, -0.52], [-0.08, -0.57], [0.08, -0.57], [0.22, -0.52], [0.32, -0.42]], 0.034, S.pupil); // prettier-ignore
      // the beard of a goat, as the old weavers knew it
      s.net(melt(0.08, rod([0, -0.6, 0.72], [0.0, -0.86, 0.86], 0.15, 0.1), rod([0, -0.86, 0.86], [e * 0.1, -1.04, 1.04], 0.1, 0.03)), BOX(0.35, -1.12, -0.4, 0.5, 1.12), h, S.x1); // prettier-ignore
      // curls, one below the other, as neat as a drawing
      s.push(T().scale(e, 1, 1));
      const curl = (x, y, z, r, up = 1) =>
        s.tube(Array.from({ length: 13 }, (_, i) => {
          const t = i / 12,
            a = PI * 0.9 - t * TAU * 1.05,
            q = r * (1 - 0.66 * t);
          return [x + cos(a) * q, y + sin(a) * q * up, z + 0.16 * r * t];
        }), (t) => r * (0.44 - 0.2 * t), S.x1, 6); // prettier-ignore
      s.net(melt(0.1, egg(0.02, 0.84, -0.08, 0.36, 0.22, 0.4), rod([0.1, 0.84, 0.26], [-0.3, 0.72, 0.52], 0.17, 0.06), rod([-0.3, 0.72, -0.36], [-0.74, 0.16, -0.5], 0.3, 0.26), rod([-0.74, 0.16, -0.5], [-0.78, -0.5, -0.4], 0.26, 0.16)), [-1.15, -0.8, -0.95, 0.5, 1.15, 0.75], h * 0.98, S.x1); // prettier-ignore
      curl(-0.76, 0.5, -0.3, 0.27);
      curl(-0.92, 0.04, -0.22, 0.27);
      curl(-0.9, -0.42, -0.14, 0.23);
      // small flowers of the meadow, still in it
      for (const [x, y, z, k] of [[-0.62, 0.78, -0.12, 1], [-1.02, 0.26, -0.08, 0.84]]) { // prettier-ignore
        s.push(T().move(x, y, z).turn('y', -0.3).turn('x', -0.1).scale(k));
        for (let i = 0; i < 5; i++) {
          s.push(T().turn('z', (i / 5) * TAU).move(0, 0.1, 0));
          s.ball(0.075, 0.09, 0.05, S.x2, 6, 4);
          s.pop();
        }
        s.push(T().move(0, 0, 0.04));
        s.ball(0.06, 0.06, 0.05, S.x3, 6, 4);
        s.pop();
        s.pop();
      }
      s.pop();
      eyes(s, f, [0.5, 0.3, 0.72], [0.27, 0.32]);
      horn(s, [0, 0.72, 0.5], [0, bare ? 1.72 : 1.56, bare ? 1.0 : 1.2], 0.15);
    },
  },
  griffin: {
    pupil: [0.6, 0.68, 0.34, 0],
    rest: [0.02, -0.08],
    skull: () => melt(0.22, egg(0, 0.2, -0.04, 0.8, 0.66, 0.72), egg(0, -0.36, -0.08, 0.72, 0.44, 0.62)),
    draw(s, h, bare = false) {
      const f = this.skull(),
        e = bare ? 1 : -1;
      s.net(f, BOX(1, -0.92, 1, -0.95, 0.92), h * 0.94, S.fur, [S.pale, (x, y, z) => (z < 0 ? -1 : 0.62 - Math.hypot(x * 0.9, (y + 0.02) * 1.05))]); // prettier-ignore
      // tall ears, cut from the same block
      s.both((q) => {
        s.push(T().move(0.5, 0.6, -0.14).turn('z', -0.46).turn('y', 0.3));
        upright(s, curve([[-0.16, 0], [-0.22, 0.3], [-0.06, 0.74], [0.02, 0.8], [0.17, 0.42], [0.17, 0]], 3), S.fur, { y0: -0.1, y1: 0.07 }); // prettier-ignore
        upright(s, curve([[-0.07, 0.06], [-0.11, 0.3], [0.0, 0.6], [0.09, 0.36], [0.08, 0.06]], 3), S.mark, { y0: 0, y1: 0.09, b: 0.012, bl: 0 }); // prettier-ignore
        // one of them came off once
        if (q === e) s.tube([[-0.21, 0.34, 0.09], [-0.09, 0.43, 0.105], [0.0, 0.36, 0.105], [0.17, 0.44, 0.09]], 0.03, S.x1, 6); // prettier-ignore
        s.pop();
        blush(s, f, [0.68, -0.12, 0.66], [0.13, 0.09]);
        stroke(s, f, [[0.2, -0.22], [0.31, -0.23], [0.42, -0.11]], 0.034, S.pupil); // prettier-ignore
      });
      // a ruff of carved feathers: two rows, none of them the same length
      if (!bare)
        for (const [n, r, y, l, c] of [[13, 0.7, -0.5, 0.42, S.mark], [12, 0.62, -0.38, 0.36, S.fur]]) // prettier-ignore
          for (let i = 0; i < n; i++) {
            const a = ((i + (n === 12 ? 0.5 : 0)) / n) * TAU;
            s.push(T().turn('y', a).move(0, y, r - 0.06).turn('x', 1.02 + 0.06 * sin(i * 2.3)));
            upright(s, poly([[-0.15, 0], [-0.17, l * 0.7, 0.06], [0, l * (1 + 0.1 * sin(i * 1.7)), 0.05], [0.17, l * 0.7, 0.06], [0.15, 0]], 0.7), c, { y0: -0.035, y1: 0.03, b: 0.02, bl: 0.01, lift: (x) => -abs(x) * 0.3 }); // prettier-ignore
            s.pop();
          }
      // the beak: gilded, for it was the first thing everybody touched
      const bill = melt(0.08, rod([0, 0.0, 0.52], [0, -0.06, 0.94], 0.25, 0.17), rod([0, -0.06, 0.94], [0, -0.3, 1.06], 0.16, 0.035)); // prettier-ignore
      s.net(bill, BOX(0.32, -0.42, 0.34, 0.3, 1.2), h * 0.72, S.x2);
      s.both(() => mark(s, bill, [0.5, 0.22, 0.42], [0.05, 0.03], 0.5, S.pupil, { from: [0, -0.02, 0.78], lift: 0.01 }));
      eyes(s, f, [0.46, 0.22, 0.76], [0.29, 0.32]);
      // where it was broken: from the brow over the crown, and down one cheek
      s.push(T().scale(e, 1, 1));
      seam(s, f, [[-0.06, 0.78], [-0.13, 0.63], [-0.04, 0.5], [-0.1, 0.36]], 0.036);
      seam(s, f, [[-0.13, 0.63], [-0.3, 0.68], [-0.42, 0.62]], 0.03);
      seam(s, f, [[0.7, 0.12], [0.62, -0.16], [0.7, -0.34], [0.56, -0.56]], 0.034);
      s.pop();
      // behind its ear, where it is always looked for
      s.push(T().scale(e, 1, 1).move(-0.78, 0.5, 0.1).turn('z', 1.05).turn('x', 0.25).scale(1.05));
      brush(s);
      s.pop();
    },
  },
};
/** how a head sits in the core: size in metres, how high, how far it leans back to look up at you */
export const MET_SEAT = {
  faience: [0.054, 0.137, 0.3],
  unicorn: [0.054, 0.132, 0.3],
  griffin: [0.054, 0.13, 0.34],
};
/** where a topper rests: x y z on the skin, size, how far it leans back, how far it tips towards +x */
export const MET_TOP = {
  faience: [0, 0.82, -0.2, 0.85, 0.18, 0],
  unicorn: [0, 0.98, -0.16, 0.85, 0.14, 0],
};
