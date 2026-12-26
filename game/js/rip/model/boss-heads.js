// The heads of the ten Lil Rippers that belong to the Riplords. Same bench and same measures as heads.js: about 2 wide, the middle at 0,
// looking along +z. Each of them carries one thing from the working day of its person. bare: on its own feet, seen a little from its left
import { ZOO_HEADS } from './zoo.js';
import { T, TAU, poly, curve, circle, smooth, melt, carve, egg, rod, twin } from './geo.js';
import { S } from './colours.js';
import { BOX, ROUND, leaf, stroke, eyes, mark } from './face.js';
import { MET_HEADS, MET_SEAT } from './met-heads.js';
const { PI, sin, cos, abs, max, min, hypot } = Math;
/** something flat that stands up with its broad side to you: base at 0, tip at +y */
export const upright = (s, out, c, o = {}) => {
  s.push(T().turn('x', PI / 2));
  s.plate(out, { y0: -0.05, y1: 0.05, b: 0.03, bl: 0.02, top: c, side: c, edge: c, low: c, ...o });
  s.pop();
};
const blush = (s, f, way, size = [0.14, 0.09]) => mark(s, f, way, size, 0, S.pink, { out: ROUND, lift: 0.02 }),
  /** a nose, and the light on it */
  nose = (s, y, z, r, slot = S.pupil, k = 0.74) => {
    s.push(T().move(0, y, z));
    s.ball(r, r * k, r * 0.66, slot, 12, 7);
    s.push(T().move(0.25 * r, 0.42 * r, 0.44 * r));
    s.ball(r * 0.28, r * 0.15, r * 0.2, S.white, 7, 4);
    s.pop();
    s.pop();
  },
  loop = (r, n, f) => Array.from({ length: n }, (_, i) => f(cos((i / n) * TAU) * r, sin((i / n) * TAU) * r)),
  /** the outline of an ear or a leaf, smaller, for what is inside it */
  within = (p, k, up = 0) => p.map(([x, y]) => [x * k, y * k + up]);

export const BOSS_HEADS = {
  tiger: ZOO_HEADS.tiger,

  // ---------------------------------------------------------------- the alley. Yoimatsuri: the evening before the feast
  fox: {
    pupil: [0.56, 0.74, 0.34, 0],
    rest: [0.03, -0.07],
    skull: () => melt(0.2, egg(0, 0.1, -0.02, 0.84, 0.7, 0.72), twin(egg(0.46, -0.16, 0.2, 0.44, 0.36, 0.44)), twin(rod([0.7, -0.14, 0.06], [1.14, -0.3, -0.04], 0.24, 0.03)), rod([0, -0.12, 0.5], [0, -0.17, 1.08], 0.32, 0.15)), // prettier-ignore
    draw(s, h, bare = false) {
      const f = this.skull(),
        e = bare ? 1 : -1;
      // cream from the cheeks to the chin, and rust red down to the tip of the nose
      s.net(f, BOX(1.25, -0.8, 0.95, -0.95, 1.35), h * 0.96, S.fur, [S.pale, (x, y, z) => min(4 * (z + 0.15), 0.34 * abs(x) - 0.13 - y - 0.12 * max(0, z - 0.6))]); // prettier-ignore
      const ear = curve([[-0.27, 0], [-0.28, 0.32], [-0.1, 0.84], [0.02, 1.02], [0.12, 0.84], [0.29, 0.32], [0.26, 0]], 3); // prettier-ignore
      s.both(() => {
        s.push(T().move(0.5, 0.52, -0.06).turn('z', -0.3).turn('y', 0.16).turn('x', -0.06));
        upright(s, ear, S.fur, { y0: -0.1, y1: 0.06, b: 0.04 });
        upright(s, within(ear, 0.62, 0.08), S.mark, { y0: 0, y1: 0.075, b: 0.012, bl: 0 });
        // ears dipped in ink
        upright(s, curve([[-0.16, 0.7], [-0.1, 0.9], [0.02, 1.07], [0.13, 0.9], [0.18, 0.7], [0.01, 0.6]], 3), S.mark, { y0: -0.13, y1: 0.088 }); // prettier-ignore
        s.pop();
        blush(s, f, [0.66, -0.16, 0.62], [0.12, 0.08]);
      });
      nose(s, -0.09, 1.2, 0.115, S.mark);
      stroke(s, f, [[-0.37, -0.2], [-0.27, -0.33], [-0.12, -0.39], [0, -0.4], [0.12, -0.39], [0.29, -0.33], [0.41, -0.17]], 0.034, S.mark); // prettier-ignore
      eyes(s, f, [0.42, 0.17, 0.78], [0.28, 0.32]);
      if (bare) return;
      // the tail comes along, and on the tip of it hangs the light one needs on the way home
      s.push(T().scale(e, 1, 1));
      brush(s, smooth([[-0.1, -0.35, -0.72], [0.5, -0.12, -0.96], [0.98, 0.4, -0.9], [1.02, 0.98, -0.72], [1.24, 1.34, -0.5], [1.5, 1.34, -0.36]], 4), 0.33); // prettier-ignore
      s.tube([[1.47, 1.34, -0.36], [1.48, 1.12, -0.32], [1.48, 0.98, -0.32]], 0.025, S.x3, 5); // prettier-ignore
      s.push(T().move(1.48, 0.64, -0.32).turn('z', 0.08));
      lantern(s, 0.92);
      s.pop();
      s.pop();
    },
  },
  // ---------------------------------------------------------------- Mexico City. Tizne: soot
  xolo: {
    pupil: [0.6, 0.72, 0.34, 0],
    rest: [0.02, -0.14],
    skull: () => melt(0.2, egg(0, 0.14, -0.05, 0.76, 0.68, 0.7), twin(egg(0.34, -0.12, 0.2, 0.42, 0.34, 0.42)), rod([0, -0.1, 0.4], [0, -0.2, 1.02], 0.36, 0.25)), // prettier-ignore
    draw(s, h, bare = false) {
      const f = this.skull(),
        e = bare ? 1 : -1;
      s.net(f, BOX(0.95, -0.75, 1, -0.95, 1.4), h * 0.94, S.fur, [S.pale, (x, y, z) => min(4 * (z - 0.1), -0.26 - y + 0.06 * z)]);
      const ear = curve([[-0.17, 0], [-0.33, 0.42], [-0.22, 0.94], [0.0, 1.24], [0.2, 0.98], [0.34, 0.46], [0.22, 0]], 4); // prettier-ignore
      s.both((q) => {
        // ears like two sails. One of them is listening to something else
        s.push(T().move(0.44, 0.54, -0.1).turn('z', q > 0 ? -0.36 : -0.52).turn('y', 0.12).turn('x', -0.06)); // prettier-ignore
        upright(s, ear, S.fur, { y0: -0.08, y1: 0.05, b: 0.035, lift: (x) => abs(x) * 0.12 });
        upright(s, within(ear, 0.7, 0.1), S.pink, { y0: 0, y1: 0.066, b: 0.012, bl: 0, lift: (x) => abs(x) * 0.12 }); // prettier-ignore
        s.pop();
        mark(s, f, [0.36, 0.56, 0.72], [0.15, 0.075], -0.2, S.pale, { out: ROUND, lift: 0.018 });
        mark(s, f, [0.15, -0.09, 1.1], [0.05, 0.035], 0.5, S.mark, { lift: 0.012 });
      });
      // a brow in folds, for it takes everything to heart
      for (const [y, w] of [[0.62, 0.17], [0.72, 0.23]]) stroke(s, f, [[-w, y - 0.03], [-w * 0.5, y + 0.03], [0, y - 0.01], [w * 0.5, y + 0.03], [w, y - 0.03]], 0.026, S.mark); // prettier-ignore
      // all the hair it has
      for (const [x, a, L] of [[-0.08, 0.35, 0.34], [0.0, -0.05, 0.46], [0.08, -0.5, 0.36]]) s.tube([[x, 0.76, 0], [x - sin(a) * L * 0.6, 0.76 + cos(a) * L * 0.6, 0.0], [x - sin(a * 1.6) * L, 0.76 + cos(a * 1.4) * L, -0.04]], (t) => 0.05 * (1 - t) + 0.014, S.mark, 5); // prettier-ignore
      nose(s, -0.1, 1.24, 0.13);
      stroke(s, f, [[-0.3, -0.24], [-0.21, -0.35], [-0.08, -0.39], [0.08, -0.39], [0.21, -0.35], [0.3, -0.24]], 0.032, S.pupil); // prettier-ignore
      eyes(s, f, [0.44, 0.22, 0.76], [0.28, 0.32]);
      // a petal it has not noticed
      s.push(T().move(e * 0.03, 0.1, 1.02).turn('z', e * -0.5).turn('x', -1.05));
      upright(s, curve([[0, -0.03], [-0.1, 0.1], [-0.07, 0.27], [0.0, 0.24], [0.08, 0.28], [0.1, 0.1]], 3), S.x3, { y0: -0.02, y1: 0.03, b: 0.015, bl: 0.01 }); // prettier-ignore
      s.pop();
      if (!bare) collar(s, 0.64, -0.46);
    },
  },
  // ---------------------------------------------------------------- Orem. Jingles, the mountain lion that comes when it hears keys
  cougar: {
    pupil: [0.58, 0.72, 0.34, 0],
    rest: [0, -0.11],
    skull: () => melt(0.2, egg(0, 0.1, -0.04, 0.86, 0.72, 0.74), twin(egg(0.46, -0.2, 0.12, 0.46, 0.38, 0.46)), rod([0, 0.06, 0.5], [0, -0.1, 0.86], 0.3, 0.2)), // prettier-ignore
    chops: () => melt(0.16, twin(egg(0.19, -0.3, 0.84, 0.28, 0.22, 0.27)), egg(0, -0.5, 0.74, 0.27, 0.18, 0.25)),
    draw(s, h, bare = false) {
      const f = this.skull(),
        g = this.chops(),
        e = bare ? 1 : -1;
      s.net(f, BOX(1.15, -0.85, 0.98, -0.95, 1.2), h * 0.96, S.fur, [S.pale, (x, y, z) => -0.4 - y + 0.2 * z]);
      // cream muzzle and chin, and the dark patch on either side that no other cat has
      s.net(g, BOX(0.62, -0.78, 0.05, 0.3, 1.25), h * 0.7, S.pale, [S.mark, (x, y) => min(abs(x) + 0.35 * (y + 0.3) - 0.36, y + 0.33)]); // prettier-ignore
      s.both(() => {
        // small round ears, dark behind
        s.push(T().move(0.57, 0.56, -0.08).turn('z', -0.5).turn('y', 0.2));
        s.net(carve(0.05, melt(0.14, egg(0, 0.1, 0, 0.29, 0.34, 0.17), egg(0.03, 0.36, -0.01, 0.13, 0.16, 0.1)), egg(0.01, 0.17, 0.17, 0.2, 0.27, 0.13)), [-0.4, -0.3, -0.25, 0.4, 0.62, 0.25], h * 0.8, S.fur, [S.mark, (x, y, z) => -0.02 - z]); // prettier-ignore
        s.push(T().move(0.01, 0.16, 0.03));
        s.ball(0.17, 0.24, 0.06, S.pink, 12, 7);
        s.pop();
        s.pop();
        mark(s, f, [0.38, 0.6, 0.7], [0.15, 0.07], -0.2, S.pale, { out: ROUND, lift: 0.02 });
        blush(s, f, [0.78, -0.14, 0.62], [0.12, 0.08]);
      });
      // whiskers, for it is a cat after all
      s.both(() => {
        for (const [y, up] of [[-0.27, 0.02], [-0.35, -0.08]]) s.tube([[0.4, y, 0.94], [0.66, y + up * 0.7, 0.98], [0.94, y + up, 0.84]], (t) => 0.02 - 0.013 * t, S.white, 5); // prettier-ignore
      });
      nose(s, -0.12, 1.08, 0.14, S.pink, 0.8);
      stroke(s, g, [[0, -0.2], [0, -0.26], [0, -0.33]], 0.026, S.pupil, { even: true }); // prettier-ignore
      stroke(s, g, [[-0.4, -0.24], [-0.3, -0.38], [-0.13, -0.42], [0, -0.32], [0.13, -0.42], [0.3, -0.38], [0.4, -0.24]], 0.032, S.pupil); // prettier-ignore
      eyes(s, f, [0.42, 0.17, 0.78], [0.28, 0.32]);
      if (bare) return;
      // the tail comes along, and it carries the keys
      s.push(T().scale(e, 1, 1));
      longTail(s, [[-0.1, -0.35, -0.7], [0.55, -0.24, -0.96], [1.0, 0.16, -0.9], [1.04, 0.72, -0.76], [0.98, 1.12, -0.62], [1.16, 1.4, -0.5], [1.42, 1.3, -0.42]], 0.13); // prettier-ignore
      s.push(T().move(1.36, 1.3, -0.4).turn('z', 0.08));
      keys(s);
      s.pop();
      s.pop();
    },
  },
  // ---------------------------------------------------------------- Malibu. Poppy
  garibaldi: {
    pupil: [0.6, 0.72, 0.34, 0],
    rest: [-0.02, -0.08],
    skull: () => melt(0.24, egg(0, 0.1, -0.2, 0.78, 0.86, 0.92), egg(0, -0.18, 0.28, 0.62, 0.5, 0.56)),
    draw(s, h, bare = false) {
      const f = this.skull(),
        e = bare ? 1 : -1;
      s.net(f, BOX(0.95, -0.95, 1.1, -1.25, 1.05), h, S.fur, [S.pale, (x, y, z) => -0.36 - y - 0.1 * z]);
      // fins on end, blue along the edge as they were when it was young
      s.push(T().move(0, 0.62, -0.08).turn('y', -PI / 2 + 0.55 * e));
      const crest = (k) => poly([[-0.46, -0.1], [-0.52, 0.3 * k, 0.05], [-0.26, 0.4 * k, 0.03], [-0.2, 0.66 * k, 0.05], [0.06, 0.6 * k, 0.03], [0.18, 0.82 * k, 0.05], [0.4, 0.62 * k, 0.03], [0.72, 0.72 * k, 0.06], [0.7, 0.1, 0.05], [0.5, -0.4]], 0.5); // prettier-ignore
      upright(s, crest(1), S.x1, { y0: -0.05, y1: 0.05 });
      upright(s, crest(0.8), S.mark, { y0: -0.08, y1: 0.08, b: 0.02 });
      s.pop();
      s.both((q) => {
        blush(s, f, [0.68, -0.22, 0.72], [0.12, 0.08]);
        if (bare) return;
        s.push(T().move(0.7, -0.16, 0.08).turn('z', q > 0 ? -1.05 : -1.3).turn('y', 0.3).turn('x', -0.2)); // prettier-ignore
        fin(s, 0.78);
        s.pop();
      });
      if (!bare) {
        // the tail looks round the corner
        s.push(T().move(e * 0.52, 0.12, -1.02).turn('z', e * -1.12).turn('x', -0.1).scale(1.18)); // prettier-ignore
        fork(s);
        s.pop();
      }
      for (const [x, y, k] of [[0.02, 0.66, 0.06], [-0.2, 0.74, 0.045], [0.22, 0.78, 0.05], [0.62, 0.52, 0.045], [-0.64, 0.5, 0.05]]) mark(s, f, [x, y, 0.62], [k, k], 0, S.x1, { out: circle(1, 12), lift: 0.014 }); // prettier-ignore
      // lips that have just come out of the cold water, and a smile between them
      const lip = [[-0.27, -0.24], [-0.19, -0.35], [-0.07, -0.4], [0.07, -0.4], [0.19, -0.35], [0.27, -0.24]]; // prettier-ignore
      stroke(s, f, lip.map(([x, y]) => [x * 1.08, y - 0.012]), 0.085, S.x2, { sides: 8 }); // prettier-ignore
      stroke(s, f, lip.map(([x, y]) => [x * 0.94, y]), 0.03, S.pupil, { out: 0.074 }); // prettier-ignore
      eyes(s, f, [0.46, 0.2, 0.7], [0.29, 0.33], { from: [0, 0, 0], bulge: 0.11 });
      // it is out all day, so: sun cream
      mark(s, f, [0, -0.015, 1], [0.21, 0.075], 0, S.x3, { out: poly([[-1, -0.8, 0.5], [0.94, -1, 0.5], [1, 0.8, 0.5], [-0.94, 1, 0.5]], 0.5), lift: 0.034, bulge: 0.02 }); // prettier-ignore
      s.both(() => mark(s, f, [0.5, -0.17, 0.78], [0.13, 0.05], -0.3, S.x3, { out: poly([[-1, -0.9, 0.5], [1, -0.9, 0.5], [1, 0.9, 0.5], [-1, 0.9, 0.5]], 0.5), lift: 0.034 })); // prettier-ignore
    },
  },
  // ---------------------------------------------------------------- Anatolia. Karabaş: black head
  kangal: {
    pupil: [0.6, 0.7, 0.34, 0],
    rest: [0.05, -0.16],
    skull: () => melt(0.24, egg(0, 0.2, -0.08, 0.88, 0.7, 0.74), twin(egg(0.42, -0.2, -0.02, 0.48, 0.42, 0.52)), rod([0, -0.06, 0.4], [0, -0.2, 0.8], 0.42, 0.36)), // prettier-ignore
    chops: () => melt(0.1, twin(egg(0.19, -0.26, 1.0, 0.27, 0.24, 0.32)), rod([0, 0.0, 0.62], [0, -0.06, 1.12], 0.2, 0.17), egg(0, -0.46, 0.84, 0.22, 0.15, 0.28)), // prettier-ignore
    draw(s, h, bare = false) {
      const f = this.skull(),
        g = this.chops(),
        e = bare ? 1 : -1;
      // dark up to the eyes, and no further
      s.net(f, BOX(1.18, -0.9, 1.05, -0.95, 1.3), h, S.fur, [S.mark, (x, y, z) => min(4 * (z - 0.05), 0.43 - hypot(x * 0.78, y + 0.26))]); // prettier-ignore
      s.net(g, BOX(0.6, -0.72, 0.32, 0.3, 1.45), h * 0.76, S.mark);
      s.both(() => {
        s.push(T().move(0.62, 0.66, -0.04).turn('z', -2.4).turn('y', 0.45).turn('x', 0.14).scale(1.16));
        upright(s, curve([[-0.24, -0.04], [-0.36, 0.26], [-0.26, 0.6], [0.0, 0.84], [0.17, 0.6], [0.27, 0.24], [0.22, -0.04]], 3), S.mark, { y0: -0.08, y1: 0.08, b: 0.04, bl: 0.03 }); // prettier-ignore
        s.pop();
        // two light spots over the eyes, so that one sees what it thinks
        mark(s, f, [0.44, 0.58, 0.7], [0.13, 0.065], -0.25, S.pale, { out: ROUND, lift: 0.02 });
      });
      nose(s, -0.04, 1.33, 0.165);
      stroke(s, g, [[-0.38, -0.22], [-0.3, -0.36], [-0.14, -0.39], [0, -0.28], [0.14, -0.39], [0.3, -0.36], [0.38, -0.22]], 0.03, S.pale); // prettier-ignore
      // warm work, guarding
      s.push(T().move(e * 0.13, -0.38, 1.22).turn('x', 0.35).turn('z', e * 0.1));
      upright(s, curve([[-0.11, 0.04], [-0.13, -0.18], [-0.08, -0.34], [0.03, -0.37], [0.12, -0.26], [0.12, 0.04]], 3), S.x2, { y0: -0.02, y1: 0.05, lift: (x) => abs(x) * 0.2 }); // prettier-ignore
      s.pop();
      eyes(s, f, [0.4, 0.17, 0.8], [0.27, 0.31], {});
      if (!bare) {
        // the tail, rolled up as it should be, dark at the tip
        s.push(T().scale(-e, 1, 1));
        s.tube(smooth([[0.3, -0.4, -0.72], [0.82, -0.16, -0.94], [1.24, 0.34, -0.86], [1.3, 0.92, -0.7], [0.98, 1.2, -0.58], [0.68, 0.98, -0.52], [0.8, 0.7, -0.5], [0.98, 0.76, -0.48]], 4), (t) => 0.13 + 0.12 * sin(PI * min(1, t * 0.95 + 0.05)), (i) => (i > 19 ? S.mark : S.fur), 9); // prettier-ignore
        s.pop();
      }
      // a thick neck, for the wind up there
      if (!bare) s.net(melt(0.12, egg(0, -0.5, -0.3, 0.82, 0.42, 0.66), twin(rod([0.6, -0.36, -0.1], [0.98, -0.44, 0.02], 0.24, 0.06)), twin(rod([0.56, -0.16, -0.4], [1.02, -0.14, -0.4], 0.24, 0.06))), BOX(1.2, -1, 0.2, -1.05, 0.6), h * 1.05, S.fur); // prettier-ignore
      // somebody at the wheel has said well done
      hand(s, f, [e * 0.04, 0.8, 0.62], e * 0.16, 0.9);
    },
  },
  // ---------------------------------------------------------------- Timpanogos. First Frost
  elk: {
    pupil: [0.6, 0.74, 0.34, 0],
    rest: [0.04, -0.14],
    skull: () => melt(0.2, egg(0, 0.28, -0.08, 0.7, 0.64, 0.68), rod([0, 0.02, 0.3], [0, -0.26, 0.82], 0.44, 0.33), egg(0, -0.32, 0.86, 0.4, 0.29, 0.3)), // prettier-ignore
    draw(s, h, bare = false) {
      const f = this.skull(),
        e = bare ? 1 : -1;
      s.net(f, BOX(0.9, -0.8, 1.1, -0.95, 1.35), h * 0.96, S.fur, [S.pale, (x, y, z) => 0.5 * z - y - 0.72]);
      const ear = curve([[-0.1, 0], [-0.23, 0.28], [-0.15, 0.68], [0.02, 0.92], [0.17, 0.62], [0.21, 0.26], [0.1, 0]], 3); // prettier-ignore
      s.both((q) => {
        s.push(T().move(0.56, 0.44, -0.12).turn('z', q > 0 ? -1.2 : -1.32).turn('y', 0.25)); // prettier-ignore
        upright(s, ear, S.fur, { y0: -0.07, y1: 0.05 });
        upright(s, within(ear, 0.66, 0.1), S.pale, { y0: 0, y1: 0.066, b: 0.012, bl: 0 });
        s.pop();
        // this year's, not long yet. Last year's are the crown
        antler(s, bare ? 1 : 0.86);
        mark(s, f, [0.19, -0.16, 1.2], [0.065, 0.042], 0.5, S.pupil, { lift: 0.034 });
        mark(s, f, [0.44, 0.34, 0.74], [0.37, 0.4], 0, S.pale, { out: ROUND, lift: 0.014 });
        blush(s, f, [0.62, -0.02, 0.68], [0.12, 0.08]);
      });
      mark(s, f, [0, -0.12, 1.1], [0.3, 0.13], 0, S.mark, { out: ROUND, lift: 0.024 });
      stroke(s, f, [[-0.3, -0.36], [-0.21, -0.45], [-0.08, -0.49], [0.08, -0.49], [0.21, -0.45], [0.3, -0.36]], 0.034, S.pupil); // prettier-ignore
      eyes(s, f, [0.46, 0.34, 0.72], [0.27, 0.32], { lid: S.pale });
      // the mane of its neck
      if (!bare) s.net(melt(0.12, egg(0, -0.42, -0.22, 0.76, 0.42, 0.62), twin(rod([0.5, -0.24, 0.1], [0.74, -0.52, 0.36], 0.22, 0.06)), twin(rod([0.62, -0.2, -0.24], [1.0, -0.46, -0.14], 0.22, 0.05))), BOX(1.15, -0.95, 0.15, -0.95, 0.65), h * 1.05, S.mark); // prettier-ignore
      // to sign the book on the summit with
      s.push(T().scale(e, 1, 1).move(0.66, 0.54, 0.05).turn('z', -0.98).turn('x', 0.3));
      pencil(s);
      s.pop();
    },
  },
  // ---------------------------------------------------------------- Leshan. Brocade
  pheasant: {
    pupil: [0.6, 0.68, 0.34, 0],
    rest: [0.02, -0.08],
    skull: () => melt(0.22, egg(0, 0.14, 0, 0.72, 0.68, 0.7), egg(0, -0.4, -0.06, 0.74, 0.46, 0.68)),
    draw(s, h, bare = false) {
      const f = this.skull(),
        e = bare ? 1 : -1;
      s.net(f, BOX(0.95, -0.95, 1, -0.95, 0.9), h * 0.94, S.pale, [S.x2, (x, y, z) => -0.32 - y - 0.1 * z]);
      // hair like a silk scarf in the wind
      const lock = (a, b, c, r) => [rod(a, b, r, r * 0.94), rod(b, c, r * 0.94, 0.03)];
      s.push(T().scale(e, 1, 1));
      s.net(melt(0.07, egg(0, 0.62, -0.1, 0.62, 0.36, 0.6), ...lock([0, 0.7, 0.42], [-0.3, 1.06, 0.1], [-0.98, 1.36, -0.24], 0.23), ...lock([-0.1, 0.8, 0.1], [-0.46, 0.92, -0.2], [-1.24, 1.02, -0.46], 0.25), ...lock([-0.2, 0.52, -0.2], [-0.56, 0.56, -0.4], [-1.2, 0.62, -0.62], 0.25), rod([0.05, 0.72, 0.48], [0.22, 0.62, 0.62], 0.15, 0.05)), [-1.4, 0.15, -0.95, 0.75, 1.55, 0.9], h * 0.92, S.fur); // prettier-ignore
      for (const l of [[[-0.2, 1.14, 0.34], [-0.44, 1.26, 0.1], [-0.76, 1.36, -0.08]], [[-0.42, 1.12, 0.1], [-0.72, 1.1, -0.12], [-1.0, 1.06, -0.26]]]) s.tube(smooth(l, 3), (t) => 0.034 * sin(PI * min(1, t * 0.9 + 0.08)) + 0.006, S.x1, 5); // prettier-ignore
      s.pop();
      if (!bare) {
        // two feathers of its tail, barred like bamboo
        for (const [d, k] of [[0, 1], [0.3, 0.86]]) { // prettier-ignore
          const line = smooth([[0.1, -0.3, -0.72], [0.68, 0.0, -0.98], [1.04 + d * 0.3, 0.52 - d * 0.7, -0.92], [1.3 + d * 0.6, 1.08 * k - d, -0.76], [1.74 + d * 0.5, 1.5 * k - d * 1.5, -0.52]], 5).map(([x, y, z]) => [x * e, y, z]); // prettier-ignore
          s.tube(line, (t) => 0.23 * (1 - t) ** 0.6 + 0.03, (i) => (i % 3 === 2 ? S.mark : S.fur), 8, { flat: 0.4, up: [0, 0, 1] }); // prettier-ignore
        }
      }
      s.both(() => {
        blush(s, f, [0.62, -0.1, 0.7], [0.12, 0.085]);
        stroke(s, f, [[0.17, -0.17], [0.28, -0.18], [0.38, -0.07]], 0.032, S.pupil); // prettier-ignore
      });
      const bill = rod([0, -0.02, 0.58], [0, -0.14, 0.98], 0.2, 0.055);
      s.net(bill, BOX(0.28, -0.32, 0.26, 0.4, 1.1), h * 0.7, S.x1);
      eyes(s, f, [0.44, 0.18, 0.76], [0.28, 0.31], { lid: S.pale });
      // two leaves and a bud, picked before breakfast
      s.push(T().move(0, -0.14, 0.9).scale(e, 1, 1).turn('y', -0.25).turn('z', -2.1).scale(1.05));
      tea(s);
      s.pop();
    },
  },
  // ---------------------------------------------------------------- the river. Quiet Water
  crocodile: {
    pupil: [0.56, 0.72, 0.34, 0],
    rest: [0.1, -0.2],
    // to: how far its snout points to one side. In the toy one looks down on it, and a snout that points at you is none
    skull: (to = 0) => {
      const f = melt(0.18, egg(0, -0.08, -0.1, 0.9, 0.62, 0.72), rod([0, -0.16, 0.25], [to, -0.22, 1.36], 0.54, 0.34), egg(to * 1.17 + 0.15, -0.04, 1.58, 0.16, 0.17, 0.17), egg(to * 1.17 - 0.15, -0.04, 1.58, 0.16, 0.17, 0.17)), // prettier-ignore
        lids = twin(egg(0.4, 0.34, 0.12, 0.32, 0.3, 0.32)),
        flat = (x, y, z) => f(x * 0.94, -0.18 + (y + 0.18) * 1.28, z) / 1.12;
      return melt(0.14, flat, lids);
    },
    draw(s, h, bare = false) {
      const e = bare ? 1 : -1,
        to = bare ? 0 : e * 0.74,
        f = this.skull(to),
        mid = (z) => (to * max(0, z - 0.25)) / 1.11 / 0.94,
        side = (q, z, y) => {
          let x = 1.3;
          for (let i = 0; i < 50; i++) x -= f(mid(z) + q * x, y, z) * 0.6;
          return mid(z) + q * x;
        },
        // the same from the front: where the snout ends, x beside its middle
        tip = (x, y) => {
          let z = 2;
          for (let i = 0; i < 60; i++) z -= f(mid(z) + x, y, z) * 0.6;
          return [mid(z) + x, y, z + 0.004];
        };
      s.net(f, [-1.1 + min(0, to) * 0.5, -0.8, -0.95, 1.1 + max(0, to) * 0.5, 0.85, 1.95], h, S.fur, [S.pale, (x, y, z) => -0.25 - y + 0.03 * z]); // prettier-ignore
      // the longest smile on the river: round the whole of its snout and up at both ends
      for (const q of [1, -1]) {
        const ys = [-0.1, -0.23, -0.27, -0.28, -0.29],
          line = [0.42, 0.66, 0.9, 1.14, 1.36].map((z, i) => [side(q, z, ys[i]) + q * 0.004, ys[i], z]);
        s.tube(smooth([...line, tip(q * 0.27, -0.295), tip(q * 0.14, -0.3), tip(0, -0.3)], 2), (t) => 0.036 * min(1, 0.35 + t * 3), S.pupil, 6); // prettier-ignore
        // small round teeth that never quite fit in
        for (const [z, k] of [[0.72, 0.8], [0.94, 1.1], [1.2, 0.85], [1.42, 1.1]]) { // prettier-ignore
          s.push(T().move(side(q, z, -0.24) + q * 0.02, -0.25, z).turn('z', q * 0.12).scale(k));
          s.tube([[0, -0.06, 0], [0, 0.05, 0], [0, 0.13, 0]], (t) => 0.062 * (1 - t) + 0.024, S.white, 6); // prettier-ignore
          s.pop();
        }
        for (const [x, y, z, r] of [[0.13 * q + mid(1.62), 0.09, 1.6, 0.05]]) { // prettier-ignore
          s.push(T().move(x, y, z));
          s.ball(r * 1.2, r * 0.7, r, S.pupil, 8, 5);
          s.pop();
        }
        // knobs on its head and down its nose
        for (const [x, y, z, r] of [[0.2, 0.4, -0.42, 0.14], [0.58, 0.28, -0.44, 0.14], [0.17, 0.24, 0.5, 0.085], [0.16, 0.17, 0.84, 0.075]]) { // prettier-ignore
          s.push(T().move(mid(z) + q * x, y, z));
          s.ball(r, r * 0.7, r * 1.2, S.mark, 8, 5);
          s.pop();
        }
      }
      s.both(() => blush(s, f, [0.92, -0.04, 0.3], [0.13, 0.08]));
      eyes(s, f, [0.02, 0.1, 1], [0.27, 0.29], { from: [0.4, 0.35, 0.12], bulge: 0.07 });
      // where boats are built, shavings fly
      s.push(T().move(e * -0.02, 0.46, -0.06).scale(e, 1, 1));
      shaving(s);
      s.pop();
      if (bare) return;
      // the tail looks round the other side, comb and all
      s.push(T().scale(-e, 1, 1));
      const line = smooth([[0.2, -0.45, -0.7], [0.8, -0.3, -0.98], [1.22, 0.12, -0.92], [1.36, 0.66, -0.74], [1.24, 1.12, -0.6]], 4), // prettier-ignore
        r = (t) => 0.34 * (1 - t) ** 0.8 + 0.045;
      s.tube(line, r, S.fur, 9);
      for (let i = 4; i < line.length - 1; i += 2) {
        const [x, y, z] = line[i],
          [u, v] = [line[i + 1][0] - line[i - 1][0], line[i + 1][1] - line[i - 1][1]],
          l = hypot(u, v),
          k = r(i / (line.length - 1));
        s.tube([[x + (v / l) * k * 0.7, y - (u / l) * k * 0.7, z], [x + (v / l) * (k + 0.17) + (u / l) * 0.05, y - (u / l) * (k + 0.17) + (v / l) * 0.05, z]], (t) => 0.11 * (1 - t) + 0.02, S.mark, 5); // prettier-ignore
      }
      s.pop();
    },
  },
  // ---------------------------------------------------------------- Marseille. Mistral
  rascasse: {
    pupil: [0.6, 0.66, 0.34, 0],
    rest: [-0.02, -0.1],
    skull: () => melt(0.16, egg(0, 0.0, -0.06, 0.94, 0.72, 0.8), twin(egg(0.5, -0.32, 0.24, 0.5, 0.36, 0.5)), twin(egg(0.44, 0.42, 0.34, 0.34, 0.24, 0.32)), egg(0, -0.42, 0.5, 0.46, 0.3, 0.42)), // prettier-ignore
    draw(s, h, bare = false) {
      const f = this.skull(),
        e = bare ? 1 : -1;
      s.net(f, BOX(1.2, -0.9, 0.95, -1, 1.1), h, S.fur, [S.pale, (x, y, z) => -0.5 - y + 0.06 * z]);
      // its spines, on end: it is laughing
      const n = 5,
        at = (i, k) => {
          const a = (i - (n - 1) / 2) * 0.36;
          return [sin(a) * k, 0.3 + cos(a) * k];
        },
        web = [at(-0.45, 0.42)];
      for (let i = 0; i < n; i++) web.push([...at(i, [0.92, 1.1, 1.2, 1.1, 0.92][i]), 0.02], i < n - 1 ? [...at(i + 0.5, 0.8), 0.08] : at(i + 0.45, 0.42)); // prettier-ignore
      s.push(T().move(0, 0.06, -0.16).turn('x', -0.12));
      upright(s, poly([...web, [0, 0.4]], 0.5), S.x1, { y0: -0.03, y1: 0.03, b: 0.015, bl: 0.01 });
      for (let i = 0; i < n; i++) {
        const [a, b, c] = [0.4, 0.8, [1.02, 1.22, 1.32, 1.22, 1.02][i]].map((k) => at(i, k));
        s.tube(smooth([[...a, 0], [...b, 0.01], [...c, 0]], 3), (t) => 0.085 * (1 - t) ** 0.7 + 0.014, (j) => (j === 1 || j === 4 ? S.x2 : S.mark), 7); // prettier-ignore
      }
      s.pop();
      s.both((q) => {
        if (!bare) {
          s.push(T().move(0.8, -0.2, 0.0).turn('z', q > 0 ? -1.2 : -1.32).turn('y', 0.35).turn('x', -0.18)); // prettier-ignore
          fan(s, 0.86);
          s.pop();
        }
        // brows with a life of their own
        s.push(T().move(0.5, 0.6, 0.42).turn('z', -0.34));
        upright(s, poly([[-0.05, -0.05], [-0.13, 0.13, 0.03], [-0.05, 0.16, 0.02], [-0.08, 0.34, 0.03], [0.03, 0.26, 0.02], [0.14, 0.36, 0.03], [0.1, 0.14, 0.02], [0.17, 0.08, 0.03], [0.05, -0.05]], 0.6), S.mark, { y0: -0.03, y1: 0.03, b: 0.015, bl: 0.01 }); // prettier-ignore
        s.pop();
        for (const [x, y, z, r] of [[0.16, 0.66, 0.5, 0.1], [0.74, 0.28, 0.4, 0.13], [0.9, -0.1, 0.44, 0.09], [0.3, -0.64, 0.7, 0.07]]) mark(s, f, [x * (q > 0 ? 1 : 1.12), y, z], [r, r * 0.8], q * 0.4, S.mark, { out: ROUND, lift: 0.014 }); // prettier-ignore
        blush(s, f, [0.72, -0.2, 0.72], [0.13, 0.085]);
        // little flags along the jaw
        for (const [x, y, z] of [[0.62, -0.62, 0.52], [0.34, -0.7, 0.68]]) s.tube([[x, y, z], [x * 1.12, y - 0.16, z + 0.06]], (t) => 0.06 * (1 - t) + 0.02, S.mark, 5); // prettier-ignore
      });
      // the widest mouth of the morning market
      const lip = [[-0.6, -0.14], [-0.5, -0.27], [-0.28, -0.37], [0, -0.41], [0.28, -0.37], [0.5, -0.27], [0.6, -0.14]]; // prettier-ignore
      stroke(s, f, lip.map(([x, y]) => [x, y - 0.03]), 0.075, S.x1, { sides: 8 }); // prettier-ignore
      stroke(s, f, lip, 0.034, S.pupil, { out: 0.05 });
      eyes(s, f, [0.42, 0.2, 0.84], [0.31, 0.32], { bulge: 0.12 });
      // everything on this stall has a slate stuck in it. This one says: not for sale
      s.push(T().scale(e, 1, 1).move(0.66, 1.12, 0.02).turn('z', -0.3).scale(1, 1, 1));
      slate(s, e);
      s.pop();
    },
  },
  // ---------------------------------------------------------------- Seattle. Slow Morning
  heron: {
    pupil: [0.58, 0.66, 0.34, 0],
    rest: [0.1, -0.12],
    skull: () => melt(0.2, egg(0, 0.46, 0, 0.7, 0.58, 0.66), rod([0, 0.3, -0.06], [0, -0.7, -0.14], 0.42, 0.5)),
    draw(s, h, bare = false) {
      const f = this.skull(),
        e = bare ? 1 : -1;
      // a white face, and over it a cap of ink that runs out into two feathers
      s.net(f, BOX(0.9, -1.0, 1.25, -0.9, 0.9), h * 0.94, S.pale, [S.mark, (x, y, z) => (y < 0.4 ? -1 : 0.3 * z + y - 0.82 - 0.16 * max(0, 0.3 - abs(x)) * 4 * (z > 0 ? 1 : 0))]); // prettier-ignore
      s.push(T().scale(e, 1, 1));
      for (const [y, z, k] of [[0.98, 0, 1], [0.78, -0.18, 0.84]]) s.tube(smooth([[-0.1, y - 0.12, -0.28], [-0.5, y + 0.1, -0.5], [-0.98 * k, y + 0.16, -0.62], [-1.5 * k, y + 0.02, -0.66 + z]], 3), (t) => 0.13 * (1 - t) ** 0.8 + 0.02, S.mark, 7); // prettier-ignore
      // a bill made for patience. It looks past you, politely
      const bill = [[0, 0.36, 0.5], [0.05, 0.34, 0.92], [0.2, 0.28, 1.34], [0.44, 0.18, 1.78], [0.62, 0.1, 2.02]]; // prettier-ignore
      s.tube(smooth(bill, 3), (t) => 0.185 * (1 - t) ** 0.8 + 0.02, S.x1, 9);
      s.tube(smooth(bill.slice(1).map(([x, y, z]) => [x + 0.11 * (1 - z / 2.1), y - 0.03, z + 0.05]), 2), 0.014, S.mark, 4); // prettier-ignore
      s.pop();
      s.both(() => {
        stroke(s, f, [[0.19, 0.24], [0.31, 0.21], [0.42, 0.32]], 0.034, S.pupil); // prettier-ignore
        blush(s, f, [0.6, 0.27, 0.66], [0.12, 0.08]);
        if (bare) return;
        // shoulders drawn up: it is early
        s.net(melt(0.12, egg(0.62, -0.5, -0.24, 0.42, 0.34, 0.62), rod([0.74, -0.36, -0.5], [0.98, -0.1, -1.0], 0.24, 0.04)), [0.05, -1, -1.15, 1.2, 0.05, 0.55], h * 1.05, S.fur); // prettier-ignore
      });
      eyes(s, f, [0.4, 0.62, 0.78], [0.27, 0.3], { from: [0, 0.0, 0], lid: S.pale });
      rope(s, bare ? 0.5 : 0.55, bare ? -0.42 : -0.3, e);
    },
  },
  // the museum
  griffin: MET_HEADS.griffin,
};

// ---------------------------------------------------------------- what they carry. Used on the bodies as well
/** a tail like the brush it is named after: cream at the tip */
export const brush = (s, line, r, sides = 10) =>
  s.tube(line, (t) => 0.07 + r * sin(PI * min(1, t * 0.9 + 0.04)) ** 0.85, (i) => (i > line.length * 0.66 ? S.pale : S.fur), sides); // prettier-ignore
/** a paper lantern, lit: hoops under the paper, a red band, black lacquer above and below. Its middle at 0 */
export const lantern = (s, k = 1) => {
  s.push(T().scale(k));
  const n = 6,
    line = [[0, -0.36, S.x3], [0.13, -0.36, S.x3], [0.13, -0.29, S.x3]]; // prettier-ignore
  for (let i = 0; i <= n; i++) {
    const y = -0.28 + (0.56 * i) / n,
      r = 0.16 + 0.15 * sin(PI * (0.08 + (0.84 * i) / n)),
      c = i === 2 || i === 3 ? S.x2 : S.x1;
    line.push([r, y, c]);
    if (i < n) line.push([r + 0.008, y + 0.045, c]);
  }
  line.push([0.13, 0.29, S.x3], [0.13, 0.36, S.x3], [0, 0.36, S.x3]);
  s.lathe(line, 14);
  // the tassel
  s.tube([[0, -0.36, 0], [0, -0.5, 0], [0, -0.6, 0]], (t) => 0.025 + 0.03 * t, S.x2, 5); // prettier-ignore
  s.pop();
};
/** a knitted collar, rolled over: ribs, and one light round */
export const collar = (s, r, y) => {
  const n = 40,
    rib = (a) => 1 + 0.022 * cos(a * (n / 2));
  s.lathe([[r - 0.16, y - 0.2, S.x1], [r + 0.02, y - 0.2, S.x1], [r + 0.09, y - 0.08, S.x1], [r + 0.09, y + 0.02, S.x2], [r + 0.065, y + 0.09, S.x1], [r - 0.02, y + 0.16, S.x1], [r - 0.14, y + 0.12, S.x1]], n, rib); // prettier-ignore
};
/** the long, thick tail of a mountain lion, dark at the tip */
export const longTail = (s, pts, r) => {
  const line = smooth(pts, 4),
    n = line.length;
  s.tube(line, (t) => r * (0.88 + 0.2 * t) * (t > 0.99 ? 0.45 : t > 0.95 ? 0.85 : 1), (i) => (i > n - 8 ? S.mark : S.fur), 10); // prettier-ignore
};
/** a ring with three keys and a red tag. It hangs from 0, 0, 0 */
export const keys = (s) => {
  s.push(T().move(0, -0.17, 0));
  s.tube(loop(0.2, 16, (x, y) => [x, y, 0]), 0.03, S.x2, 5, { loop: true, up: [0, 0, 1] });
  const key = (a, slot, kind) => {
    s.push(T().turn('z', a).move(0, -0.2, kind * 0.05 - 0.02));
    s.tube(loop(0.085, 10, (x, y) => [x, y - 0.07, 0]), 0.032, slot, 5, { loop: true, up: [0, 0, 1] });
    s.tube([[0, -0.15, 0], [0, -0.5, 0]], 0.034, slot, 5); // prettier-ignore
    for (const [y, w] of [[-0.38, 0.1], [-0.47, 0.13]]) s.tube([[0, y, 0], [w * (kind % 2 ? 1 : -1), y, 0]], 0.03, slot, 4); // prettier-ignore
    s.pop();
  };
  key(-0.42, S.x1, 0);
  key(0.06, S.x2, 1);
  s.push(T().turn('z', 0.62).move(0, -0.2, 0.06));
  upright(s, poly([[-0.03, 0.02], [-0.12, -0.1, 0.03], [-0.12, -0.36, 0.04], [0.12, -0.36, 0.04], [0.12, -0.1, 0.03], [0.03, 0.02]], 0.6), S.x3, { y0: -0.025, y1: 0.03, b: 0.015, bl: 0.01 }); // prettier-ignore
  s.pop();
  s.pop();
};
/** a fin at the side of a fish: orange, and a blue edge. Its root at 0, along +y */
export const fin = (s, L = 1) => {
  const out = curve([[-0.1, 0], [-0.32, 0.36], [-0.36, 0.78], [-0.1, 0.98], [0.2, 0.92], [0.4, 0.66], [0.28, 0.26], [0.1, 0]], 3).map(([x, y]) => [x * L, y * L]); // prettier-ignore
  upright(s, out, S.x1, { y0: -0.035, y1: 0.035, b: 0.02, bl: 0.015 });
  upright(s, out.map(([x, y]) => [x * 0.9, y * 0.87]), S.mark, { y0: -0.055, y1: 0.055, b: 0.02, bl: 0.015 }); // prettier-ignore
  for (const a of [-0.2, 0.05, 0.3]) s.tube([[0, 0.12 * L, 0.05], [sin(a) * 0.7 * L, cos(a) * 0.7 * L, 0.06]], (t) => 0.03 - 0.018 * t, S.fur, 4); // prettier-ignore
};
/** the tail of the garibaldi, like a heart. Its root at 0, along +y */
export const fork = (s) => {
  const out = (k) => curve([[-0.13, -0.16], [-0.24, 0.16], [-0.52, 0.46], [-0.48, 0.82], [-0.2, 0.86], [0, 0.62], [0.2, 0.86], [0.48, 0.82], [0.52, 0.46], [0.24, 0.16], [0.13, -0.16]], 3).map(([x, y]) => [x * k, y * (0.6 + 0.4 * k) - (1 - k) * 0.1]); // prettier-ignore
  upright(s, out(1), S.x1, { y0: -0.05, y1: 0.05 });
  upright(s, out(0.82), S.fur, { y0: -0.085, y1: 0.085, b: 0.03, bl: 0.03 });
};
/** the print of a hand in red clay, on a skin */
export const hand = (s, f, way, spin, k = 1, from = [0, 0, 0]) => {
  const w = way,
    c = cos(spin),
    q = sin(spin),
    put = (x, y, a, b, turn) => mark(s, f, [w[0] + (x * c - y * q) * k, w[1] - 0.12 * k * y * 4 * 0.3, w[2] - (x * q + y * c) * k], [a * k, b * k], spin + turn, S.x1, { from, up: [0, 0, -1], out: ROUND, lift: 0.02 }); // prettier-ignore
  put(0, 0, 0.17, 0.16, 0);
  for (const [x, y, L, t] of [[-0.17, 0.25, 0.105, 0.35], [-0.06, 0.32, 0.12, 0.1], [0.06, 0.32, 0.12, -0.1], [0.17, 0.25, 0.1, -0.35], [0.24, 0.0, 0.1, -1.05]]) put(x, y, 0.05, L, t); // prettier-ignore
};
/** an antler that has come far already. For the side it is on: from the top of the head, up and out */
export const antler = (s, k = 1) => {
  s.push(T().move(0.24, 0.8, -0.12).scale(k));
  const c = (n) => (i) => (i > n ? S.x2 : S.x1),
    p = [[0, -0.12, 0], [0.1, 0.18, -0.1], [0.32, 0.44, -0.2], [0.52, 0.7, -0.22], [0.56, 1.02, -0.16]]; // prettier-ignore
  s.tube(smooth(p, 3), (t) => 0.115 * (1 - t) ** 0.6 + 0.03, c(9), 8);
  for (const [a, b, d, r] of [
    [[0.04, 0.04, -0.04], [0.2, 0.12, 0.28], [0.26, 0.36, 0.44], 0.075],
    [[0.16, 0.28, -0.14], [0.1, 0.52, 0.02], [0.14, 0.76, 0.08], 0.075],
    [[0.44, 0.6, -0.21], [0.72, 0.68, -0.14], [0.92, 0.88, -0.08], 0.07],
  ])
    s.tube(smooth([a, b, d], 3), (t) => r * (1 - t) ** 0.6 + 0.026, c(3), 7);
  s.pop();
};
/** a yellow pencil, its point at +y */
export const pencil = (s) =>
  s.lathe([[0, -0.44, S.pink], [0.062, -0.44, S.pink], [0.062, -0.33, S.white], [0.066, -0.27, S.x3], [0.064, 0.36, S.pale], [0.022, 0.5, S.pupil], [0, 0.57, S.pupil]], 6); // prettier-ignore
/** two leaves and a bud, the stem at 0, along +y */
export const tea = (s) => {
  s.tube(smooth([[0, -0.1, 0], [0.02, 0.14, 0.01], [0, 0.34, 0]], 3), 0.028, S.x3, 5); // prettier-ignore
  const blade = curve([[0, 0], [-0.13, 0.17], [-0.11, 0.38], [0, 0.56], [0.12, 0.36], [0.12, 0.15]], 3);
  for (const [a, y, k] of [[0.85, 0.1, 1.0], [-0.8, 0.2, 0.92], [0.05, 0.3, 0.55]]) { // prettier-ignore
    s.push(T().move(0.01, y, 0.02).turn('z', a).scale(k));
    upright(s, blade, S.x3, { y0: -0.025, y1: 0.03, b: 0.015, bl: 0.01, lift: (x) => -abs(x) * 0.25, cuts: [[0, 0, 0, 1]] }); // prettier-ignore
    s.pop();
  }
};
/** a curl of planed wood, standing up like the best hair of its life */
export const shaving = (s, k = 1) => {
  s.push(T().scale(k));
  const n = 30,
    line = Array.from({ length: n }, (_, i) => {
      const t = i / (n - 1),
        a = -2.2 + t * TAU * 1.7,
        r = 0.31 * (1 - t * 0.72);
      return [cos(a) * r + 0.12, 0.34 + sin(a) * r, 0.02 + t * 0.1];
    });
  // broad and thin, as it comes from under the plane
  s.tube([[-0.16, -0.14, 0], [-0.13, -0.02, 0], ...line], (t) => 0.17 - 0.05 * t, (i) => (i % 2 ? S.x1 : S.x1), 6, { flat: 0.2, up: [1, 0, 0] }); // prettier-ignore
  s.pop();
};
/** the fin of a scorpionfish: rays, a skin between them, two light bands. Its root at 0, along +y */
export const fan = (s, L = 1) => {
  const n = 6,
    at = (i, k) => [sin((i - 2.5) * 0.27) * k * L, cos((i - 2.5) * 0.27) * k * L],
    out = [at(-0.3, 0.1)];
  for (let i = 0; i < n; i++) out.push([...at(i, 1), 0.03], i < n - 1 ? [...at(i + 0.5, 0.84), 0.05] : at(i + 0.3, 0.1)); // prettier-ignore
  upright(s, poly(out, 0.6), S.x1, { y0: -0.03, y1: 0.03, b: 0.015, bl: 0.01 });
  for (const [a, b] of [[0.36, 0.5], [0.66, 0.78]]) upright(s, [...Array.from({ length: 6 }, (_, i) => at(i, b)), ...Array.from({ length: 6 }, (_, i) => at(5 - i, a))].reverse(), S.x2, { y0: -0.034, y1: 0.036, b: 0, bl: 0 }); // prettier-ignore
  for (let i = 0; i < n; i++) s.tube([[...at(i, 0.06), 0.02], [...at(i, 0.6), 0.035], [...at(i, 1.04), 0.0]], (t) => 0.042 - 0.024 * t, S.mark, 5); // prettier-ignore
};
/** the little slate of a market stall, on its pin. e: which way round the heart is drawn */
export const slate = (s) => {
  const q = (w, h, r) => poly([[-w, -h, r], [w, -h, r], [w, h, r], [-w, h, r]], 0.8), // prettier-ignore
    heart = curve([[0, -0.13], [-0.16, 0.02], [-0.14, 0.14], [-0.05, 0.15], [0, 0.08], [0.05, 0.15], [0.14, 0.14], [0.16, 0.02]], 3); // prettier-ignore
  s.push(T().turn('x', -0.05));
  upright(s, q(0.36, 0.27, 0.05), S.white, { y0: -0.04, y1: 0.03 });
  upright(s, q(0.3, 0.21, 0.02), S.x3, { y0: 0, y1: 0.05, b: 0.008, bl: 0 });
  upright(s, heart, S.white, { y0: 0.03, y1: 0.066, b: 0.008, bl: 0 });
  s.pop();
};
/** three turns of climbing rope, and the hook on it */
export const rope = (s, r, y, e = 1, z = -0.1) => {
  const n = 54,
    line = Array.from({ length: n }, (_, i) => {
      const t = i / (n - 1),
        a = t * TAU * 2.6 + 0.6;
      return [cos(a) * r * (1 + 0.05 * sin(i * 2.1)), y + (t - 0.5) * 0.36 + 0.03 * sin(a), z + sin(a) * r * 1.02];
    });
  s.tube(line, 0.1, (i) => (i % 5 === 4 ? S.white : S.x2), 6, { up: [0, 1, 0] });
  s.push(T().move(e * r * 0.62, y - 0.02, z + r * 0.98).turn('y', e * 0.5).turn('z', e * 0.16));
  s.tube(smooth([[0, 0.17, 0], [0.13, 0.1, 0], [0.12, -0.16, 0], [0.0, -0.28, 0], [-0.1, -0.18, 0], [-0.08, 0.1, 0], [0, 0.17, 0]], 3).slice(0, -1), 0.042, S.x3, 6, { loop: true, up: [0, 0, 1] }); // prettier-ignore
  s.pop();
};

/** how a head sits in the core: size in metres, how high, how far it leans back to look up at you */
export const BOSS_SEAT = {
  fox: [0.053, 0.128, 0.36],
  xolo: [0.054, 0.13, 0.34],
  cougar: [0.054, 0.131, 0.34],
  garibaldi: [0.054, 0.131, 0.34],
  kangal: [0.055, 0.13, 0.36],
  elk: [0.053, 0.133, 0.28],
  pheasant: [0.055, 0.131, 0.34],
  crocodile: [0.053, 0.137, 0.2],
  rascasse: [0.053, 0.13, 0.36],
  heron: [0.055, 0.128, 0.24],
  tiger: [.054,.134,.32],
  griffin: MET_SEAT.griffin,
};
/** in the order of the map: the alley first, Seattle last */
export const BOSSES = ['fox', 'xolo', 'cougar', 'garibaldi', 'kangal', 'elk', 'pheasant', 'crocodile', 'rascasse', 'heron', 'griffin', 'tiger']; // prettier-ignore
