// The marmot, drawn again in the people's style. Somebody has to keep watch. Big shape: a bollard: straight up, no neck, cheeks wider than
// the hat it seems to wear. It was going to give you the flower. Now it stands there with it between its teeth.
import { T, poly, curve, melt, both, carve, egg, rod, twin, smooth } from '../geo.js';
import { S } from '../colours.js';
import { BOX, stroke } from '../face.js';
import { shout } from '../limbs.js';
import { inkEyes, brows, BROWS, blush, blade, scarf, bone, cut } from '../ink.js';
import { sheet } from './panda.js';
const { PI, abs, max, min, sin, cos } = Math;
const skull = () => melt(0.24, egg(0, 0.2, -0.06, 0.7, 0.68, 0.66), twin(egg(0.46, -0.32, 0.14, 0.6, 0.46, 0.52))),
  chops = () => melt(0.1, twin(egg(0.18, -0.28, 0.68, 0.26, 0.2, 0.25)), egg(0, -0.12, 0.74, 0.18, 0.14, 0.2)),
  BLAZE = [[-0.1, -0.2], [-0.13, 0.12, 0.05], [0, 0.3], [0.13, 0.12, 0.05], [0.1, -0.2]];
/** the front teeth: two boards, one a little longer */
const teeth = (s, y, z) => {
  s.push(T().move(0, y, z).turn('x', -0.12));
  sheet(s, poly([[-0.135, 0.07], [-0.14, -0.2, 0.045], [-0.008, -0.2, 0.03], [-0.008, 0.07]], 0.6), S.white, { y0: -0.05, y1: 0.05, b: 0.015 }); // prettier-ignore
  sheet(s, poly([[0.008, 0.07], [0.008, -0.23, 0.03], [0.14, -0.22, 0.045], [0.135, 0.07]], 0.6), S.white, { y0: -0.05, y1: 0.04, b: 0.015 }); // prettier-ignore
  s.pop();
};
/** five petals like cut paper, each with one straight side */
const flower = (s, r) => {
  for (let i = 0; i < 5; i++) {
    s.push(T().turn('z', (i / 5) * PI * 2 + 0.1).turn('x', -0.16));
    sheet(s, poly([[-0.06, 0.08], [-0.2, 0.62, 0.1], [-0.02, 0.98, 0.14], [0.27, 0.82, 0.16], [0.24, 0.4, 0.1], [0.06, 0.08]].map(([x, y, q]) => [x * r * 1.25, y * r, (q || 0) * r]), 0.6), S.x1, { y0: -0.025, y1: 0.03, b: 0.01, bl: 0.01 }); // prettier-ignore
    s.pop();
  }
  s.push(T().move(0, 0, 0.05));
  s.ball(r * 0.3, r * 0.3, 0.07, S.x3, 10, 6);
  s.pop();
};
const trunk = () => melt(0.34, egg(0, 0.86, 0, 0.76, 0.66, 0.64), egg(0, 1.46, 0.02, 0.6, 0.5, 0.48));
export const MARMOT = {
  head: {
    pupil: [0.5, 0.68, 1.9, 3],
    rest: [-0.04, -0.06],
    skull,
    chops,
    draw(s, h, bare = false) {
      const f = skull(),
        m = chops(),
        e = bare ? 1 : -1;
      // the dark cap comes down in a point
      s.net(f, BOX(1.2, -0.88, 0.98, -0.85, 0.85), h * (bare ? 1 : 1.1), S.fur, [S.mark, (x, y, z) => y - 0.74 + 0.16 * max(0, z) + 0.34 * abs(abs(x) - 0.3)]); // prettier-ignore
      s.net(m, BOX(0.55, -0.6, 0.2, 0.25, 1.1), h * (bare ? 0.7 : 0.85), S.pale);
      s.decal(f, { way: [0, 0.2, 0.8], out: cut(BLAZE, 0.14), slot: S.pale, lift: 0.018, rings: 3, size: [1.1, 1.25] });
      s.both((q) => {
        s.push(T().move(0.55, 0.52, -0.1).turn('z', q > 0 ? -0.7 : -0.55));
        sheet(s, poly([[-0.18, 0], [-0.2, 0.24, 0.1], [0.02, 0.34, 0.14], [0.22, 0.2, 0.12], [0.2, 0]], 0.5), S.fur, { y0: -0.08, y1: 0.06, b: 0.03 }); // prettier-ignore
        sheet(s, poly([[-0.09, 0.03], [-0.1, 0.17, 0.06], [0.02, 0.23, 0.07], [0.12, 0.14, 0.06], [0.1, 0.03]], 0.6), S.pink, { y0: 0, y1: 0.08, b: 0.01, bl: 0 }); // prettier-ignore
        s.pop();
        // cheeks that have been eating since May: fat locks, all of them down
        blade(s, [[0.6, -0.04, 0.1], [1.04, -0.12, 0.08], [1.3, -0.34, 0.0]], 0.26, S.fur, 0.65, [0, 0, 1], bare);
        blade(s, [[0.6, -0.3, 0.16], [1.04, -0.46, 0.12], [1.24, -0.76, 0.04]], 0.28, S.fur, 0.65, [0, 0, 1], bare);
      });
      s.push(T().move(0, -0.06, 0.93).turn('x', -0.25));
      s.ball(0.15, 0.1, 0.08, S.pupil, bare ? 14 : 10, 7);
      s.pop();
      blush(s, f, [0.86, -0.2, 0.6], [0.24, 0.13], { snout: true });
      // it whistles past what it holds: one lip up on the free side
      stroke(s, m, [[-0.34, -0.2], [-0.27, -0.29], [-0.15, -0.32], [0, -0.3], [0.12, -0.32]].map(([x, y]) => [x * e, y]), 0.036, S.pupil); // prettier-ignore
      s.shut(() => teeth(s, -0.35, 0.93));
      brows(s, f, [0.46, 0.58, 0.66], [0.15, 0.06], 0.02, S.mark, { out: BROWS.heavy, rings: 2 });
      inkEyes(s, f, [0.47, 0.19, 0.7], [0.215, 0.24], { n: bare ? 28 : 22 });
      s.push(T().scale(e, 1, 1));
      s.tube(smooth([[0.02, -0.34, 1.0], [0.34, -0.38, 1.04], [0.76, -0.28, 0.98], [1.08, 0.04, 0.86], [1.2, 0.38, 0.8]], bare ? 3 : 2), 0.045, S.x2, 6); // prettier-ignore
      s.push(T().move(0.72, -0.28, 0.98).turn('z', -2.2));
      sheet(s, poly([[0, -0.02], [0.13, 0.2, 0.08], [0.02, 0.46], [-0.1, 0.16, 0.06]]), S.x2, { y0: -0.025, y1: 0.025, b: 0.01 }); // prettier-ignore
      s.pop();
      s.push(T().move(1.22, 0.48, 0.8).turn('y', 0.15).turn('x', -0.28).turn('z', 0.2));
      flower(s, 0.52);
      s.pop();
      s.pop();
      if (!bare) scarf(s, [0, -0.7, 0], [0.84, 0.82], 0.15, 0.02);
    },
  },
  seat: [0.053, 0.132, 0.4],
  hat: [0, 0.84, -0.1, 0.82, 0.1, 0],
  coat: ['#d9964a', '#fff0cc', '#6b3a38', '#ff6f7d', '#ffffff', '#2a1838', '#7d86f0', '#4e9e4a', '#ffd04a'],
  factory: { a: '#3f4bd1', b: '#fff1d6', c: '#3f4bd1' },
  body: {
    size: 0.085,
    head: [0, 2.26, 0.08],
    armAt: [0.58, 1.56, 0.08],
    foreAt: [0.02, -0.36, 0],
    legAt: [0.34, 0.5, 0.04],
    tailAt: [0, 0.6, -0.5],
    body(s, h) {
      const f = trunk();
      s.net(f, [-0.95, 0.1, -0.8, 0.95, 2.1, 0.8], h * 1.15, S.fur, [S.x3, (x, y, z) => (z < 0 ? -1 : 0.44 - Math.hypot(x, (y - 1.4) * 0.8))]); // prettier-ignore
      // dungarees: up to here, and a bib that only holds on one side
      const waist = (x, z) => 0.98 + (z > 0 ? 0.04 : 0.1),
        pants = both(0.05, (x, y, z) => f(x, y, z) - 0.055, (x, y, z) => y - waist(x, z));
      s.net(pants, [-1, 0.05, -0.85, 1, 1.25, 0.85], h * 1.1, S.c, [S.cL, (x, y, z) => y - waist(x, z) + 0.1]);
      s.decal(f, { from: [0, 1.22, 0], way: [0, 0, 1], out: cut([[-0.42, -0.3], [-0.31, 0.26, 0.05], [0.31, 0.26, 0.05], [0.42, -0.3]], 0.16), slot: S.c, lift: 0.07, rings: 4 }); // prettier-ignore
      s.decal(f, { from: [0, 1.2, 0], way: [0, 0, 1], out: poly([[-0.17, 0.11], [-0.17, -0.12, 0.06], [0.17, -0.12, 0.06], [0.17, 0.11]]), slot: S.cD, lift: 0.095, rings: 2 }); // prettier-ignore
      const strap = (e, y0, z0) => {
        const p = [];
        for (let i = 0; i <= 10; i++) {
          const a = -0.12 + (i / 10) * 3.1;
          let t = 1.6;
          const d = [0, sin(a), cos(a)],
            c = [e * 0.3, 1.36, 0];
          for (let j = 0; j < 40; j++) t -= f(c[0], c[1] + d[1] * t, c[2] + d[2] * t) * 0.6;
          p.push([c[0], c[1] + d[1] * (t + 0.02), c[2] + d[2] * (t + 0.02)]);
        }
        return p;
      };
      s.tube(strap(1), 0.035, S.c, 6, { flat: 2.6, up: [1, 0, 0] });
      s.tube(strap(-1), 0.035, S.c, 6, { flat: 2.6, up: [1, 0, 0] });
      s.both(() => {
        s.push(T().move(0.29, 1.44, 0.6));
        s.ball(0.07, 0.07, 0.04, S.cream, 8, 5);
        s.pop();
      });
    },
    arm: (s, h) => s.net(bone([[0, 0, 0], [0.04, -0.36, 0]], [0.21, 0.15]), [-0.35, -0.62, -0.35, 0.35, 0.35, 0.35], h * 0.85, S.fur), // prettier-ignore
    fore(s, h) {
      s.net(bone([[0, 0, 0], [0, -0.26, 0.02]], [0.15, 0.16]), [-0.3, -0.55, -0.3, 0.3, 0.25, 0.3], h * 0.85, S.fur); // prettier-ignore
      s.net(melt(0.05, egg(0, -0.36, 0.03, 0.18, 0.15, 0.14), ...[-0.45, 0.05, 0.55].map((a) => rod([sin(a) * 0.08, -0.4, 0.04], [sin(a) * 0.3, -0.42 - cos(a) * 0.17, 0.07], 0.07, 0.06))), [-0.35, -0.75, -0.25, 0.35, -0.12, 0.3], h * 0.75, S.mark); // prettier-ignore
    },
    leg(s, h) {
      s.net(both(0.03, rod([0, 0.05, 0], [0.02, -0.4, 0.02], 0.3, 0.3), (x, y) => -0.3 - y), [-0.45, -0.45, -0.45, 0.45, 0.45, 0.45], h, S.c, [S.cL, (x, y) => -0.19 - y]); // prettier-ignore
      s.net(both(0.03, melt(0.08, egg(0.02, -0.38, 0.06, 0.22, 0.17, 0.26), egg(0.05, -0.4, 0.28, 0.27, 0.17, 0.24)), (x, y) => -0.5 - y), [-0.4, -0.6, -0.35, 0.45, -0.12, 0.65], h * 0.85, S.mark); // prettier-ignore
    },
    tail: (s) => {
      blade(s, [[0, 0, 0.1], [-0.3, -0.12, -0.24], [-0.7, 0.0, -0.4], [-0.98, 0.34, -0.36]], 0.24, S.fur, 0.8);
      blade(s, [[-0.62, -0.04, -0.38], [-0.86, 0.14, -0.4], [-1.04, 0.44, -0.34]], 0.23, S.mark, 0.85);
    },
    mouthAt: [0, -0.42, 0.86],
    mouth(s) {
      shout(s, chops(), this.mouthAt, 0.24, 0.2, { from: [0, -0.1, 0.1], way: [0, -0.32, 0.8], lift: 0.03, tongue: S.pink });
      s.push(T().move(0, 0.42, -0.86));
      teeth(s, -0.31, 0.95);
      s.pop();
    },
  },
  own: {
    // on watch: straight as a post, both thumbs behind the straps
    idle: { roll: 0.02, lean: -0.06, tip: -0.07, turn: 0.22, twist: -0.06, nod: -0.04, aLz: 0.72, aLx: -0.3, fLz: -1.35, fLx: -1.0, aRz: 0.72, aRx: -0.3, fRz: -1.35, fRx: -1.0 }, // prettier-ignore
    happy: { aLz: 1.3, aRz: 1.3, aLx: -0.4, aRx: -0.4, fLz: 0.6, fRz: 0.6 },
    attack: { aRx: -1.4, aLx: -1.4, aRz: 0.5, aLz: 0.5, twist: 0.1, turn: 0, lean: 0.36, nod: -0.32, up: 0.3 },
  },
};
