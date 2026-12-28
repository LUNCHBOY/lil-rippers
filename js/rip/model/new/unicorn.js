// The unicorn out of the tapestry, drawn again in the people's style. It has been standing in a garden for five hundred years and still likes it.
// Big shape: a horn, and one long mane that falls like a river down one side. It took the garden along: a wide coat, green, with flowers.
import { T, TAU, melt, egg, rod, smooth, slope } from '../geo.js';
import { S } from '../colours.js';
import { BOX, DROP, mark, stroke } from '../face.js';
import { shout } from '../limbs.js';
import { inkEyes, brows, BROWS, blush, blade, bone, cloth, scarf } from '../ink.js';
const { PI, sin, cos, hypot, max } = Math;
/** a fine face: a round forehead, a slim nose with a soft end */
const skull = () => melt(0.2, egg(0, 0.24, -0.1, 0.72, 0.6, 0.62), egg(0, -0.1, 0.12, 0.56, 0.42, 0.52), rod([0, -0.08, 0.3], [0, -0.36, 0.66], 0.34, 0.26)),
  chops = () => egg(0, -0.4, 0.7, 0.33, 0.24, 0.27);
/** a horn of three sheets twisted round each other */
function horn(s, a, b, r, n) {
  s.g++;
  const d = b.map((v, i) => v - a[i]),
    l = hypot(...d),
    at = (i, j) => {
      const t = i / n,
        q = (j / 6) * TAU + t * TAU * 0.95,
        k = r * (1 - t) * (j % 2 ? 0.72 : 1.08) + 0.004;
      return [cos(q) * k, t * l, -sin(q) * k];
    };
  s.push(T().move(...a).turn('x', Math.atan2(d[2], d[1])));
  for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) s.quad(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), j % 2 ? S.x3 : S.white);
  s.pop();
}
/** a flower cut out of paper, flat: five petals, a gold middle */
const PETALS = Array.from({ length: 30 }, (_, i) => {
  const a = (i / 30) * TAU,
    r = 0.52 + 0.5 * Math.abs(cos(a * 2.5)) ** 0.7;
  return [cos(a) * r, sin(a) * r];
});
const flower = (s, t, k, slot = S.x2) => {
  s.push(t.scale(k).turn('x', PI / 2));
  s.plate(PETALS, { y0: -0.1, y1: 0.12, b: 0.03, top: slot, side: slot, edge: slot });
  s.lathe([[0.32, 0.1, S.x3], [0.26, 0.26, S.x3], [0, 0.3, S.x3]], 8);
  s.pop();
};
const hair = (s, pts, r, fine, flip = false, flat = 0.5) => blade(s, pts, r, (i, j) => (j < (fine ? 4 : 3) !== flip ? S.pink : S.x1), flat, [0, 0, 1], fine);
/** a lock that lies flat on the head f, under the eyes. dirs: where it runs, seen from the middle of the head. e: which side */
function lock(s, f, dirs, wide, e, fine) {
  s.g++;
  const line = smooth(dirs, fine ? 4 : 3),
    n = line.length - 1,
    on = (d, lift) => {
      const l = hypot(...d);
      let t = 1.6;
      for (let i = 0; i < 40; i++) t -= f(...d.map((v) => (v / l) * t)) * 0.7;
      const p = d.map((v) => (v / l) * t),
        g = slope(f, p, 0.02);
      return p.map((v, i) => v + g[i] * lift);
    },
    rows = line.map((c, i) => {
      const t = i / n,
        a = line[max(0, i - 1)],
        b = line[Math.min(n, i + 1)],
        d = b.map((v, k) => v - a[k]),
        x = [d[1] * c[2] - d[2] * c[1], d[2] * c[0] - d[0] * c[2], d[0] * c[1] - d[1] * c[0]],
        w = (wide * (t < 0.4 ? 0.6 + 0.4 * sin((t / 0.4) * PI * 0.5) : 1 - ((t - 0.4) / 0.6) ** 2.2)) / hypot(...x),
        at = (k, lift) => on(c.map((v, q) => v + x[q] * w * k), lift);
      return [at(-1, -0.04), at(-1, 0.01), at(-0.35, 0.013), at(0.3, 0.013), at(1, 0.01), at(1, -0.04)];
    });
  for (let i = 0; i < n; i++)
    for (let j = 0; j < 5; j++) {
      const [a, b, c, d] = [rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]],
        slot = (e > 0 ? j > 1 : j < 3) ? S.pink : S.x1;
      s.quad(a, b, c, d, slot);
    }
}
export const UNICORN = {
  head: {
    pupil: [0.4, 0.7, 2.7, 2],
    rest: [0, -0.1],
    skull,
    draw(s, h, bare = false) {
      const f = skull(),
        m = chops();
      s.net(f, BOX(1, -0.8, 1.0, -0.9, 1.05), h * (bare ? 0.92 : 1.12), S.fur);
      s.net(m, BOX(0.45, -0.75, -0.1, 0.35, 1.1), h * (bare ? 0.66 : 0.85), S.mark);
      s.both(() => {
        blade(s, [[0.42, 0.5, -0.16], [0.6, 0.84, -0.16], [0.82, 1.1, -0.16], [0.98, 1.2, -0.18]], 0.22, S.fur, 0.4, [0, 0, 1], bare);
        blade(s, [[0.56, 0.74, -0.06], [0.7, 0.92, -0.07], [0.88, 1.09, -0.1]], 0.11, S.pink, 0.25, [0, 0, 1], false);
        mark(s, m, [0.13, -0.3, 0.98], [0.035, 0.06], -0.5, S.pale, { out: DROP, lift: 0.014, rings: 2 });
      });
      blush(s, f, [0.5, -0.19, 0.64], [0.16, 0.095], { snout: true, spin: 0.12 });
      stroke(s, m, [[-0.11, -0.44], [-0.04, -0.5], [0.05, -0.495], [0.14, -0.41]], 0.034, S.pale);
      brows(s, f, [0.4, 0.62, 0.64], [0.17, 0.08], -0.22, S.pale, { out: BROWS.thin, rings: 2 });
      inkEyes(s, f, [0.4, 0.16, 0.7], [0.27, 0.33], bare ? {} : { n: 22 });
      // two locks from under the forelock, flat on the head like curtains, right behind the outer corners of the eyes: white fur, white eyes, and pink between them
      lock(s, f, [[0.1, 1.0, 0.36], [0.4, 0.86, 0.44], [0.68, 0.5, 0.46], [0.74, 0.18, 0.49], [0.82, -0.06, 0.38], [0.94, -0.16, 0.16]], 0.2, 1, bare);
      lock(s, f, [[-0.1, 1.0, 0.36], [-0.4, 0.86, 0.44], [-0.68, 0.5, 0.46], [-0.75, 0.16, 0.48], [-0.86, -0.16, 0.34], [-0.88, -0.5, 0.2], [-0.74, -0.8, 0.2]], 0.21, -1, bare);
      horn(s, [0, 0.66, 0.36], [0, 1.78, 0.86], 0.17, bare ? 16 : 10);
      // the beard of a goat, as the old weavers knew it
      if (bare) hair(s, [[0, -0.5, 0.6], [0.0, -0.76, 0.7], [-0.1, -1.0, 0.8], [-0.06, -1.16, 0.92]], 0.15, true, false, 0.7);
      // the mane: it parts at the horn, and all the rest falls down one side
      hair(s, [[0.06, 0.74, 0.1], [0.3, 0.92, 0.34], [0.6, 0.72, 0.5], [0.78, 0.36, 0.42]], 0.2, bare, true);
      hair(s, [[0.04, 0.72, 0.16], [-0.26, 0.98, 0.32], [-0.68, 0.8, 0.4], [-0.92, 0.3, 0.3], [-0.86, -0.2, 0.26], [-1.06, -0.62, 0.3]], 0.25, bare);
      hair(s, [[0, 0.66, -0.3], [-0.5, 0.9, -0.2], [-0.98, 0.56, -0.1], [-1.08, 0.0, -0.06], [-1.0, -0.5, 0.0], [-1.3, bare ? -1.16 : -0.8, 0.12]], 0.34, bare);
      hair(s, [[0, 0.5, -0.5], [-0.6, 0.5, -0.52], [-1.2, 0.2, -0.4], [-1.3, -0.3, -0.3], [-1.62, -0.66, -0.16]], 0.3, bare);
      if (bare) hair(s, [[-0.2, 0.1, -0.56], [-0.8, -0.2, -0.5], [-0.9, -0.8, -0.3], [-0.72, -1.3, -0.1], [-0.86, -1.8, 0.1]], 0.32, bare);
      flower(s, T().move(-0.74, 0.76, 0.52).turn('y', -0.5).turn('x', -0.3), 0.23);
      if (bare) flower(s, T().move(-1.14, 0.08, 0.16).turn('y', -0.4), 0.17, S.white);
      if (!bare) {
        scarf(s, [0, -0.72, 0], [0.84, 0.82], 0.18, 0.02);
        s.tube(Array.from({ length: 14 }, (_, i) => [sin((i / 14) * TAU) * 0.56, -0.72, cos((i / 14) * TAU) * 0.56]), 0.12, S.x2, 6, { loop: true });
      }
    },
  },
  seat: [0.054, 0.136, 0.36],
  hat: [0.04, 1.06, -0.36, 0.76, 0.3, 0.14],
  coat: ['#f9eff3', '#a04a80', '#efc4d4', '#ff7d9f', '#ffffff', '#2a1838', '#ffb3c4', '#d8385a', '#ffc23a'],
  factory: { a: '#2f8a63', b: '#fff1d6', c: '#2f8a63' },
  body: {
    size: 0.066,
    head: [0, 3.0, 0.12],
    armAt: [0.42, 2.06, 0.02],
    foreAt: [0.02, -0.5, 0],
    legAt: [0.18, 1.2, 0],
    tailAt: [0, 1.2, -0.4],
    body(s, h) {
      s.net(melt(0.24, egg(0, 1.36, 0, 0.42, 0.42, 0.36), egg(0, 1.84, 0.02, 0.38, 0.4, 0.31), rod([0, 1.9, 0.02], [0, 2.64, 0.06], 0.27, 0.27)), [-0.6, 0.85, -0.5, 0.6, 2.95, 0.6], h * 0.9, S.fur); // prettier-ignore
      // the garden
      const rows = [[0.66, 0.92, 0.76, 0.5, S.c], [0.8, 0.88, 0.73, 0.48, S.c], [1.4, 0.66, 0.56, 0.42, S.c], [1.95, 0.55, 0.45, 0.4, S.c], [2.2, 0.38, 0.36, 0.4, S.c]]; // prettier-ignore
      cloth(s, rows, 22, 0.06, S.cD);
      s.both(() => s.tube([[0.4, 0.68, 0.68], [0.3, 1.4, 0.53], [0.24, 1.94, 0.43], [0.18, 2.2, 0.32], [0.24, 2.36, 0.0]], (t) => 0.075, S.cL, 6, { flat: 0.45, up: [0, 0, 1] }));
      flower(s, T().move(0.62, 0.98, 0.52).turn('y', 0.75).turn('x', -0.15), 0.19, S.x1);
      flower(s, T().move(-0.56, 1.3, 0.44).turn('y', -0.75).turn('x', -0.15), 0.15, S.white);
      flower(s, T().move(-0.74, 0.86, 0.46).turn('y', -0.85).turn('x', -0.15), 0.17, S.x2);
      // the collar in the picture, and its golden buckle
      s.push(T().move(0, 2.42, 0.05).turn('x', 0.12));
      s.lathe([[0.26, -0.08, S.x2], [0.34, -0.08, S.x2], [0.35, 0.08, S.x2], [0.26, 0.09, S.x2]], 18);
      s.pop();
      s.push(T().move(0, 2.36, 0.42));
      s.ball(0.12, 0.13, 0.06, S.x3, 10, 6);
      s.pop();
    },
    arm: (s) => s.tube([[-0.06, 0.1, 0], [0, -0.1, 0], [0.03, -0.34, 0], [0.02, -0.54, 0]], (t, i) => [0.15, 0.19, 0.2, 0.2][i], S.c, 10),
    fore(s, h) {
      s.net(bone([[0, 0, 0], [0, -0.48, 0.02]], [0.12, 0.1]), [-0.25, -0.65, -0.25, 0.25, 0.2, 0.25], h * 0.8, S.fur);
      // a sleeve that is wide at the hand, and hangs
      s.tube([[0, 0.06, 0], [0, -0.12, 0], [0, -0.3, -0.03], [0, -0.36, -0.03]], (t, i) => [0.19, 0.21, 0.29, 0.3][i], (i) => (i > 2 ? S.cD : i > 1 ? S.cL : S.c), 10);
      hoof(s, [0, -0.52, 0.02], 0.78);
    },
    leg(s, h) {
      s.net(bone([[0, 0, 0], [0.02, -0.44, 0.05], [0.02, -0.98, -0.03]], [0.22, 0.14, 0.095]), [-0.35, -1.15, -0.35, 0.35, 0.3, 0.35], h * 0.8, S.fur);
      hoof(s, [0.02, -0.94, 0.02], 1.08);
    },
    tail(s) {
      // a lion's, with a tuft: nobody ever told the weavers otherwise
      s.tube(smooth([[0, 0, 0.1], [0.4, -0.5, -0.4], [1.14, -0.52, -0.46], [1.5, -0.1, -0.4]], 4), (t) => 0.09 - 0.03 * t, S.fur, 8);
      hair(s, [[1.45, -0.2, -0.4], [1.66, 0.14, -0.38], [1.5, 0.56, -0.36]], 0.24, true);
    },
    mouthAt: [0, -0.46, 0.94],
    mouth(s) {
      shout(s, chops(), this.mouthAt, 0.2, 0.15, { from: [0, -0.4, 0.55], way: [0, -0.08, 0.5], lift: 0.03, tongue: S.pink });
    },
  },
  own: {
    // one hoof on its heart, chin up a little, somewhere else in its thoughts
    idle: { roll: 0.05, lean: -0.05, tip: -0.14, twist: 0.12, turn: 0.02, nod: -0.08, aLz: 0.5, aLx: 0.16, fLz: 0.35, fLx: -0.15, aRz: 0.42, aRx: -0.5, fRz: -0.7, fRx: -1.5, legL: -0.22, legR: 0.04 }, // prettier-ignore
    attack: { aRx: -1.5, aLx: -1.1, aRz: 0.3, aLz: 0.3, fRx: -0.9, fLx: -0.7, lean: 0.4, nod: 0.12, twist: 0.1, turn: 0, up: 0.3, legL: 0.7, legR: -0.7 }, // prettier-ignore
  },
};
/** small, golden, its top at `at` */
function hoof(s, at, k) {
  s.push(T().move(...at).scale(k));
  s.lathe([[0, -0.24, S.x3], [0.19, -0.24, S.x3], [0.2, -0.18, S.x3], [0.13, 0.04, S.x3], [0, 0.05, S.x3]], 11);
  s.pop();
}
