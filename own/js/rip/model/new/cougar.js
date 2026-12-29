// The mountain lion, drawn again in the people's style. It was at the top before breakfast, and it comes when it hears keys, for it has them all.
// Big shape: a long back, short legs, and a tail as thick as an arm that goes up behind it. A straw in its mouth.
import { T, melt, egg, twin, both, rod, curve, smooth } from '../geo.js';
import { S } from '../colours.js';
import { BOX, stroke } from '../face.js';
import { shout } from '../limbs.js';
import { upright, keys } from '../boss-heads.js';
import { torn } from './fox.js';
import { inkEyes, brows, blush, blade, bone, cut } from '../ink.js';
const { sin, abs, min, max, PI, hypot } = Math;
const skull = () => melt(0.22, egg(0, 0.12, -0.08, 0.86, 0.54, 0.68), twin(rod([0.44, -0.14, 0.08], [0.8, -0.2, -0.04], 0.38, 0.2)), rod([0, 0.12, 0.42], [0, -0.1, 0.98], 0.15, 0.16)), // prettier-ignore
  chops = () => melt(0.15, twin(egg(0.24, -0.29, 0.88, 0.32, 0.2, 0.28)), egg(0, -0.5, 0.8, 0.32, 0.19, 0.27));
const EAR = (k) => curve([[-0.34, -0.12], [-0.3, 0.16], [-0.1, 0.45], [0.06, 0.48], [0.27, 0.18], [0.32, -0.12]], 3).map(([x, y]) => [x * k, y * k]);
/** brows of somebody who is in no hurry: light, high and round */
const EASY = cut([[-1, -0.5, 0.3], [-0.7, 0.55, 0.4], [0.05, 1, 0.5], [0.75, 0.4, 0.4], [1.05, -0.8, 0.2], [0.4, -0.2, 0.3], [-0.4, -0.25, 0.3]], 0.3);
/** what other cats have as a dark patch is one slim lick of the brush here */
const LICK = cut([[-0.3, 1, 0.3], [0.5, 0.6, 0.4], [0.9, -0.2, 0.4], [0.3, -1, 0.2], [0.2, -0.1, 0.4]], 0.3);
const tailOf = (s, line, r, sides) => torn(s, line, (t) => r * (0.72 + 0.6 * t) * (t > 0.985 ? 0.45 : t > 0.94 ? 0.85 : 1), [S.fur, S.mark], Math.round(line.length * 0.78), sides, { deep: 0.08 }); // prettier-ignore
export const COUGAR = {
  head: {
    pupil: [0.45, 0.77, 1.9, 3],
    rest: [-0.02, -0.14],
    skull,
    chops,
    draw(s, h, bare = false) {
      const f = skull(),
        g = chops(),
        e = bare ? 1 : -1;
      s.net(f, BOX(1.2, -0.75, 0.78, -0.85, 1.2), h * (bare ? 0.92 : 1.05), S.fur, [S.pale, (x, y, z) => -0.42 - y + 0.12 * z]);
      // a broad muzzle, and at its edge the mark that no other cat has
      s.net(g, BOX(0.62, -0.75, 0.05, 0.3, 1.2), h * (bare ? 0.68 : 0.85), S.pale);
      s.both(() => {
        s.decal(g, { from: [0.25, -0.31, 0.88], way: [0.93, 0.12, 0.42], size: [0.08, 0.13], spin: 0.25, out: LICK, slot: S.mark, lift: 0.022, rings: 2 });
        // small round ears, low at the sides
        s.push(T().move(0.73, 0.36, -0.14).turn('z', -0.9).turn('y', 0.3));
        upright(s, EAR(0.8), S.fur, { y0: -0.09, y1: 0.04, b: 0.03, low: S.mark, side: S.mark });
        upright(s, EAR(0.52), S.pink, { y0: 0, y1: 0.055, b: 0.01, bl: 0 });
        s.pop();
      });
      s.push(T().move(0, -0.1, 1.16).turn('x', -0.35));
      s.ball(0.17, 0.105, 0.1, S.pink, 14, 7);
      s.pop();
      blush(s, f, [0.86, -0.16, 0.55], [0.22, 0.11], { snout: true, spin: 0.05 });
      s.both(() => blade(s, [[0.56, -0.2, 0.16], [0.92, -0.3, 0.06], [1.22, -0.2, -0.12]], 0.26, S.fur, 0.5, [0, 0, 1], bare)); // a cat's cheeks: one point each
      // the shortest smile there is, on one side. On the other there is a straw
      stroke(s, g, [[-0.4, -0.2], [-0.32, -0.32], [-0.2, -0.39], [-0.06, -0.41], [0.08, -0.4], [0.18, -0.37]], 0.032, S.pupil); // prettier-ignore
      stroke(s, g, [[0, -0.18], [0.0, -0.28], [-0.01, -0.4]], 0.024, S.pupil);
      s.shut(() => {
        s.push(T().move(0.15, -0.38, 1.1).turn('y', -0.35).turn('z', 0.14));
        s.tube([[-0.04, 0, -0.06], [0.4, 0.05, 0.04], [0.98, 0.02, 0.06]], 0.026, S.x2, 5);
        for (const [x, y, a] of [[0.66, 0.03, 0.85], [0.66, 0.03, -0.85], [0.84, 0.03, 0.75], [0.84, 0.03, -0.75], [0.98, 0.02, 0.02]]) blade(s, [[x, y, 0.06], [x + 0.12 * Math.cos(a), y + 0.14 * sin(a), 0.06], [x + 0.25 * Math.cos(a), y + 0.2 * sin(a), 0.05]], 0.065, S.x2, 0.6, [0, 0, 1], false); // prettier-ignore
        s.pop();
      });
      brows(s, f, [0.54, 0.74, 0.62], [0.2, 0.1], -0.3, S.pale, { out: EASY, rings: 2 });
      inkEyes(s, f, [0.56, 0.21, 0.8], [0.25, 0.3], { n: bare ? 26 : 22 });
      if (bare) return;
      // its shoulders, and the cord round its neck
      s.net(egg(0, -0.96, -0.04, 0.94, 0.4, 0.88), BOX(1.05, -1.2, -0.45, -1, 0.95), h * 1.25, S.fur, [S.pale, (x, y, z) => min(z * 2, 0.34 - abs(x))]);
      s.push(T().move(0, -0.64, 0).turn('x', 0.06));
      s.lathe([[0.62, -0.08, S.x3], [0.77, -0.06, S.x3], [0.77, 0.05, S.x3], [0.62, 0.07, S.x3]], 20);
      s.pop();
      // the tail comes along, and it carries the keys
      s.push(T().scale(e, 1, 1));
      tailOf(s, smooth([[-0.1, -0.35, -0.7], [0.55, -0.24, -0.96], [1.06, 0.16, -0.9], [1.1, 0.74, -0.76], [1.02, 1.16, -0.62], [1.24, 1.46, -0.5], [1.58, 1.36, -0.42]], 3), 0.17, 10); // prettier-ignore
      s.push(T().move(1.44, 1.3, -0.36).turn('z', 0.08).scale(1.1));
      keys(s);
      s.pop();
      s.pop();
    },
  },
  seat: [0.054, 0.131, 0.34],
  coat: ['#e0a355', '#fff1d6', '#7a4235', '#ff6f7d', '#ffffff', '#2a1838', '#f0dcb8', '#ffc845', '#2f62b8'],
  factory: { a: '#1f4c97', b: '#fbfcff', c: '#2f78d0' },
  body: {
    size: 0.086,
    head: [0, 2.6, 0.2],
    armAt: [0.52, 1.84, 0.04],
    foreAt: [0.02, -0.56, 0],
    legAt: [0.26, 0.62, 0],
    tailAt: [0, 0.76, -0.32],
    body(s, h) {
      // long and heavy, broad in the shoulders, pale from the chin to the belly
      const f = melt(0.34, egg(0, 0.92, 0, 0.52, 0.5, 0.45), egg(0, 1.66, 0.03, 0.57, 0.5, 0.43));
      s.net(f, [-0.75, 0.3, -0.6, 0.75, 2.3, 0.65], h, S.fur, [S.pale, (x, y, z) => (z < 0 ? -1 : 0.37 - hypot(x, (y - 1.32) * 0.46))]); // prettier-ignore
      // a blue cord, and on it a key for every door in the building
      s.tube(Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * PI * 2; return [sin(a) * 0.47, 2.07 - 0.29 * max(0, Math.cos(a)), 0.05 + Math.cos(a) * 0.42]; }), 0.06, S.x3, 6, { loop: true }); // prettier-ignore
      s.push(T().move(0.02, 1.76, 0.52).turn('x', -0.05).scale(0.9));
      keys(s);
      s.pop();
    },
    arm: (s, h) => s.net(bone([[0, 0, 0], [0.04, -0.24, 0], [0.02, -0.56, 0]], [0.21, 0.19, 0.14]), [-0.35, -0.8, -0.35, 0.4, 0.3, 0.35], h * 0.85, S.fur), // prettier-ignore
    fore(s, h) {
      s.net(melt(0.05, bone([[0, 0, 0], [0, -0.44, 0.02]], [0.145, 0.17]), egg(0, -0.54, 0.04, 0.23, 0.2, 0.2), ...[-0.13, 0, 0.13].map((x) => egg(x, -0.68, 0.1, 0.085, 0.11, 0.12))), [-0.4, -0.9, -0.35, 0.4, 0.25, 0.4], h * 0.78, S.fur, [S.pale, (x, y, z) => -0.62 - y + 0.7 * (z - 0.05) - 0.5 * abs(x)]); // prettier-ignore
    },
    leg(s, h) {
      s.net(melt(0.07, bone([[0, 0, 0], [0.06, -0.24, 0.05], [0.04, -0.46, 0]], [0.28, 0.2, 0.16]), both(0.03, melt(0.05, egg(0.04, -0.48, 0.05, 0.22, 0.17, 0.26), egg(0.07, -0.45, 0.24, 0.26, 0.21, 0.22), ...[-0.09, 0.07, 0.23].map((x) => egg(x, -0.48, 0.44, 0.095, 0.17, 0.12))), (x, y) => -0.62 - y)), [-0.4, -0.72, -0.4, 0.5, 0.35, 0.7], h * 0.8, S.fur, [S.pale, (x, y, z) => z - 0.28 - 0.5 * (y + 0.5) - 0.6 * abs(x - 0.07)]); // prettier-ignore
    },
    tail: (s) => tailOf(s, smooth([[0, 0, 0.12], [-0.2, -0.24, -0.26], [-0.72, -0.4, -0.5], [-1.24, -0.12, -0.56], [-1.36, 0.5, -0.48], [-1.16, 1.06, -0.4], [-1.3, 1.6, -0.34], [-1.66, 1.74, -0.3]], 4), 0.2, 12), // prettier-ignore
    mouthAt: [0, -0.42, 0.98],
    mouth(s) {
      shout(s, chops(), this.mouthAt, 0.25, 0.16, { from: [0, -0.3, 0.5], way: [0, -0.14, 0.6], lift: 0.06, tongue: S.pink });
    },
  },
  own: {
    // leans back on nothing at all, one hand on its hip
    idle: { up: 0.02, roll: 0.06, lean: -0.1, twist: -0.1, turn: 0.18, tip: -0.12, nod: 0.02, aLz: 0.18, aLx: 0.12, fLz: -0.1, fLx: -0.3, aRz: 0.86, aRx: 0.05, fRz: -1.4, fRx: -0.45, legL: -0.04, legR: -0.02 }, // prettier-ignore
    happy: { aLz: 1.5, aRz: 1.5, fLz: 0.5, fRz: 0.5 },
    attack: { aLx: -1.55, aRx: -1.75, aLz: 0.5, aRz: 0.5, lean: 0.36, nod: -0.32, up: 0.36, ahead: 0.3, twist: 0, turn: 0, legL: 0.55, legR: 0.4 }, // prettier-ignore
  },
};
