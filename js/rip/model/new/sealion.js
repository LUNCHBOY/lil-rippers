// The sea lion, drawn again in the people's style. The show has already begun: chest out, neck stretched, one flipper on the hip, the other one
// says ta-dah. Big shape: one long S from the tail to the ball, and the ball. The joke is still the ball, which has never fallen, and whiskers
// it is proud of. It stands there as somebody does who has won something. Nobody knows what.
import { T, melt, egg, both, twin, rod, poly, smooth } from '../geo.js';
import { S } from '../colours.js';
import { BOX, stroke } from '../face.js';
import { shout } from '../limbs.js';
import { beach } from '../tour-heads.js';
import { inkEyes, brows, blush, blade, bone } from '../ink.js';
const { max, hypot } = Math;
const skull = () => melt(0.24, egg(0, 0.16, -0.16, 0.74, 0.7, 0.8), egg(0, -0.26, 0.14, 0.64, 0.42, 0.62), egg(0, -0.2, 0.46, 0.26, 0.2, 0.36)),
  chops = () => melt(0.08, twin(egg(0.2, -0.2, 0.74, 0.29, 0.22, 0.28)), egg(0, -0.4, 0.58, 0.24, 0.16, 0.24)),
  /** all chest, and from there it runs down into its tail in one line */
  trunk = () => melt(0.3, egg(0, 1.36, 0.12, 0.66, 0.62, 0.57), rod([0, 1.1, 0.04], [0, 0.26, -0.12], 0.54, 0.38), rod([0, 1.6, 0.06], [0, 2.3, 0.06], 0.42, 0.36)); // prettier-ignore
/** a short fat dab, straight and paler than the fur: dark and curved it would be a second shut eye when it blinks */
const BROW = poly([[-1, -0.75, 0.6], [-1, 0.7, 0.6], [1, 0.9, 0.7], [1, -0.85, 0.7]], 0.4);
export const SEALION = {
  head: {
    // wide open: is everybody looking?
    pupil: [0.46, 0.68, 2.3, 2],
    rest: [0.02, -0.08],
    skull,
    chops,
    draw(s, h, bare = false) {
      const f = skull(),
        m = chops();
      s.net(f, BOX(0.95, -0.85, 1, -1.05, 1), h * (bare ? 0.95 : 1.1), S.fur);
      s.net(m, BOX(0.62, -0.7, 0.2, 0.3, 1.15), h * (bare ? 0.6 : 0.85), S.pale);
      s.push(T().move(0, 0.0, 0.97).turn('x', -0.3));
      s.ball(0.17, 0.11, 0.1, S.mark, 12, 7);
      s.pop();
      s.both(() => {
        // ears one forgets, combed back
        blade(s, [[0.66, 0.26, -0.16], [0.88, 0.2, -0.26], [1.04, 0.02, -0.38]], 0.13, S.mark, 0.5, [0, 0, 1], bare);
        // whiskers, combed: they curl up at the end
        blade(s, [[0.4, -0.22, 0.82], [0.6, -0.27, 0.84], [0.82, -0.22, 0.76], [0.94, -0.08, 0.7]], 0.04, S.white, 0.7, [0, 0, 1], bare);
        blade(s, [[0.38, -0.31, 0.8], [0.56, -0.4, 0.8], [0.74, -0.4, 0.72], [0.86, -0.32, 0.66]], 0.036, S.white, 0.7, [0, 0, 1], bare);
      });
      blush(s, f, [0.6, -0.1, 0.62], [0.2, 0.11], { snout: true, spin: 0.14 });
      // half a smile: you may clap now
      stroke(s, m, [[-0.06, -0.43], [0.04, -0.44], [0.15, -0.39], [0.25, -0.29], [0.31, -0.17]], 0.04, S.mark);
      brows(s, f, [0.35, 0.79, 0.6], [0.115, 0.066], -0.26, S.x3, { out: BROW, rings: 2, lift: 0.066 });
      inkEyes(s, f, [0.37, 0.24, 0.84], [0.31, 0.33], bare ? {} : { n: 22 });
      if (!bare) {
        // the chest it is so proud of
        s.push(T().move(0, -0.78, -0.02));
        s.ball(0.62, 0.42, 0.6, S.fur, 14, 6);
        s.pop();
      }
      // the ball. Nobody has ever seen it fall
      if (s.hat) return;
      s.push(T().move(0.06, 1.33, -0.06).turn('z', -0.42).turn('x', 0.45).turn('y', 0.9));
      beach(s, 0.5);
      s.pop();
    },
  },
  seat: [0.055, 0.13, 0.36],
  hat: [0, 0.8, -0.1, 0.88, 0.08, 0],
  coat: ['#6f8fc4', '#eef0f4', '#33336e', '#ff6f7d', '#ffffff', '#2a1838', '#ffc94d', '#f2552c', '#bcd6f7'],
  factory: { a: '#3f4bd1', b: '#fff1d6', c: '#ffc233' },
  body: {
    size: 0.08,
    head: [0, 2.74, 0.14],
    armAt: [0.5, 1.62, 0.12],
    foreAt: [0.02, -0.4, 0],
    legAt: [0.24, 0.144, 0.06],
    tailAt: [0, 0.4, -0.5],
    body(s, h) {
      const f = both(0.04, trunk(), (x, y) => 0.05 - y);
      s.net(f, [-0.85, -0.1, -0.85, 0.85, 2.6, 0.85], h, S.fur, [S.pale, (x, y, z) => 0.45 - hypot(x, y > 1.4 ? (y - 1.4) * 0.3 : (y - 1.4) * 0.34) - max(0, 0.2 - z) * 2]); // prettier-ignore
    },
    arm: (s, h) => s.net(bone([[0, 0, 0], [0.02, -0.42, 0]], [0.19, 0.15]), [-0.35, -0.65, -0.35, 0.35, 0.3, 0.35], h * 0.8, S.fur), // prettier-ignore
    fore(s) {
      // a flipper: straight in front, round behind, dipped in ink
      const p = [[0, 0.1, 0], [0.02, -0.22, 0.01], [0.05, -0.6, 0.02], [0.18, -0.98, 0.04]];
      blade(s, p, 0.24, S.fur, 0.5, [0, 0, 1]);
      blade(s, smooth(p, 4).slice(6), 0.245, S.mark, 0.52, [0, 0, 1]);
    },
    leg(s) {
      blade(s, [[-0.02, 0.06, -0.3], [0.06, 0.0, 0.1], [0.22, -0.05, 0.44], [0.42, -0.06, 0.74]], 0.27, S.fur, 0.42, [0, 1, 0]);
      blade(s, [[0.16, -0.03, 0.34], [0.26, -0.04, 0.52], [0.44, -0.05, 0.78]], 0.26, S.mark, 0.42, [0, 1, 0]);
    },
    mouthAt: [0, -0.4, 0.8],
    mouth(s) {
      shout(s, chops(), this.mouthAt, 0.24, 0.2, { way: [0, -0.36, 0.84], lift: 0.035, tongue: S.pink });
    },
  },
  own: {
    // thank you, thank you
    idle: { up: 0.006, roll: -0.07, lean: -0.1, nod: -0.1, tip: 0.16, turn: 0.2, twist: -0.1, aLz: 1.5, aLx: -0.15, fLz: 0.5, fLx: -0.2, aRz: 1.1, aRx: 0.1, fRz: -1.7, fRx: -0.2, legR: 0.05 }, // prettier-ignore
    happy: { aLz: 1.9, aRz: 1.9, fLz: 0.4, fRz: 0.4, nod: 0 },
    angry: { aLz: 0.9, aRz: 0.9, fLz: -0.4, fRz: -0.4, fLx: 0, fRx: 0, lean: 0.08 },
    attack: { aRx: -1.3, aLx: -1.3, aRz: 0.5, aLz: 0.5, fLx: -0.2, fRx: -0.2, twist: 0, turn: 0, lean: 0.16, nod: -0.1, legL: 0, legR: 0, up: 0.1 }, // prettier-ignore
  },
};
