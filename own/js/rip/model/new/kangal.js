// The shepherd dog of Anatolia, drawn again in the people's style. As large as a hill, and lambs sleep on it. Big shape: the hill: a deep chest
// on four short pillars, a mane at the shoulders, and a square dark face on top. Somebody with clay on the hand has patted it on the head.
import { T, melt, egg, twin, both, rod, curve, smooth } from '../geo.js';
import { S } from '../colours.js';
import { BOX, stroke } from '../face.js';
import { shout, toes } from '../limbs.js';
import { hand } from '../boss-heads.js';
import { inkEyes, brows, blush, blade, bone } from '../ink.js';
const { sin, min, PI, hypot, abs } = Math;
const skull = () => melt(0.24, egg(0, 0.18, -0.08, 0.94, 0.72, 0.74), twin(egg(0.46, -0.24, -0.02, 0.56, 0.46, 0.54)), rod([0, 0, 0.4], [0, -0.16, 0.8], 0.42, 0.38)), // prettier-ignore
  /** a muzzle like a loaf, with lips that hang */
  chops = () => melt(0.1, twin(rod([0.2, -0.16, 0.96], [0.36, -0.42, 0.84], 0.27, 0.25)), egg(0, -0.1, 1.0, 0.3, 0.2, 0.26), egg(0, -0.52, 0.76, 0.28, 0.16, 0.28)); // prettier-ignore
/** soft, short and high: it is glad about everybody */
const SOFT = curve([[-1, 0.1], [-0.7, 0.95], [0.1, 0.9], [0.9, 0.0], [0.95, -0.7], [0.2, -0.45], [-0.6, -0.6]], 3);
export const KANGAL = {
  head: {
    pupil: [0.49, 0.72, 1.9, 3],
    rest: [0, -0.08],
    skull,
    chops,
    draw(s, h, bare = false) {
      const f = skull(),
        g = chops(),
        e = bare ? 1 : -1;
      // dark up to the eyes, and between them, and no further
      s.net(f, BOX(1.2, -0.85, 1.02, -0.95, 1.25), h * (bare ? 1 : 1.12), S.fur, [S.mark, (x, y, z) => min(4 * (z - 0.2), 0.43 - hypot(x * 0.72, y + 0.36))]); // prettier-ignore
      s.net(g, BOX(0.75, -0.8, 0.22, 0.3, 1.4), h * (bare ? 0.8 : 0.8), S.mark);
      s.both(() => {
        // ears that hang like two flaps of a tent
        blade(s, [[0.52, 0.66, -0.12], [0.9, 0.62, -0.04], [1.16, 0.2, 0.08], [1.24, -0.46, 0.16]], 0.33, S.mark, 0.28, [0.2, 0, 1], bare);
      });
      s.push(T().move(0, 0.0, 1.27).turn('x', -0.1));
      s.ball(0.2, 0.135, 0.11, S.pupil, 14, 8);
      s.pop();
      blush(s, f, [0.86, -0.18, 0.5], [0.19, 0.11], { snout: true });
      stroke(s, g, [[-0.42, -0.3], [-0.32, -0.42], [-0.16, -0.42], [0, -0.28], [0.16, -0.42], [0.32, -0.42], [0.42, -0.3]], 0.032, S.pale); // prettier-ignore
      // warm work, guarding
      s.shut(() => s.tube(smooth([[e * 0.14, -0.4, 1.0], [e * 0.16, -0.46, 1.2], [e * 0.18, -0.62, 1.27], [e * 0.2, -0.84, 1.22]], 2), (t) => (t > 0.95 ? 0.09 : 0.14), S.x2, 8, { flat: 0.32 })); // prettier-ignore
      brows(s, f, [0.52, 0.75, 0.64], [0.17, 0.08], -0.22, S.mark, { out: SOFT, rings: 2 });
      inkEyes(s, f, [0.45, 0.31, 0.8], [0.255, 0.3], { n: bare ? 26 : 22 });
      // somebody at the wheel has said well done
      hand(s, f, [e * 0.03, 0.88, 0.55], e * 0.2, 0.85);
      if (bare) return;
      ruff(s, -0.62, 0.86, true);
      // the tail, rolled up as it should be
      s.push(T().scale(-e, 1, 1));
      s.tube(smooth([[0.3, -0.4, -0.72], [1.0, -0.2, -0.98], [1.66, 0.26, -0.92], [1.91, 0.9, -0.8], [1.72, 1.36, -0.7], [1.38, 1.26, -0.64], [1.4, 0.94, -0.62]], 3), (t) => 0.13 + 0.17 * sin(PI * min(1, t * 0.95 + 0.05)), (i, j) => (i + (j % 2) > 14 ? S.mark : S.pale), 8); // prettier-ignore
      s.pop();
    },
  },
  seat: [0.055, 0.13, 0.36],
  coat: ['#f0cf94', '#fff1d6', '#5b3c4d', '#ff6f7d', '#ffffff', '#2a1838', '#d0573a', '#ff6f86', '#20a59a'],
  factory: { a: '#666a8c', b: '#c65a34', c: '#20a59a' },
  body: {
    size: 0.088,
    head: [0, 2.44, 0.26],
    armAt: [0.7, 1.52, 0.12],
    foreAt: [0.02, -0.44, 0],
    legAt: [0.37, 0.66, 0.02],
    tailAt: [0, 0.98, -0.5],
    body(s, h) {
      // the hill, brushed smooth
      const f = melt(0.32, egg(0, 1.5, 0.05, 0.74, 0.6, 0.62), egg(0, 0.94, 0, 0.7, 0.54, 0.56));
      s.net(f, [-1, 0.25, -0.8, 1, 2.25, 0.85], h * 1.2, S.fur, [S.pale, (x, y, z) => (z < 0 ? -1 : 0.5 - hypot(x * 0.95, (y - 1.12) * 0.66))]); // prettier-ignore
      // a strong mane, only where the neck meets the shoulders
      s.both(() => {
        blade(s, [[0.5, 1.7, 0.02], [0.86, 1.62, 0.04], [1.07, 1.24, 0.08]], 0.27, S.fur, 0.6, [0, 0.4, 1]);
        blade(s, [[0.34, 1.76, -0.3], [0.7, 1.62, -0.44], [0.9, 1.18, -0.44]], 0.28, S.fur, 0.6, [0, 0.4, 1], false);
      });
      blade(s, [[0, 1.78, -0.36], [0, 1.6, -0.6], [0, 1.18, -0.74]], 0.34, S.fur, 0.6, [0, 0.4, 1], false);
      s.push(T().scale(1.08, 1, 1));
      ruff(s, 1.82, 0.63);
      s.pop();
    },
    arm: (s, h) => s.net(bone([[-0.04, 0.02, 0], [0.04, -0.22, 0], [0.02, -0.48, 0]], [0.29, 0.26, 0.19]), [-0.45, -0.8, -0.4, 0.45, 0.4, 0.4], h * 0.95, S.fur), // prettier-ignore
    fore(s, h) {
      s.net(melt(0.05, bone([[0, 0, 0], [0, -0.34, 0.02]], [0.195, 0.22]), egg(0, -0.44, 0.03, 0.27, 0.22, 0.24), ...[-0.15, 0, 0.15].map((x) => egg(x, -0.57, 0.1, 0.1, 0.13, 0.15))), [-0.45, -0.85, -0.4, 0.45, 0.3, 0.45], h * 0.9, S.fur, [S.pale, (x, y, z) => -0.44 - y + 0.8 * z - 0.5 * abs(x)]); // prettier-ignore
    },
    leg(s, h) {
      s.net(both(0.03, melt(0.1, rod([0, 0, 0], [0.02, -0.5, 0], 0.32, 0.24), egg(0.04, -0.47, 0.22, 0.33, 0.27, 0.32)), (x, y) => -0.66 - y), [-0.45, -0.76, -0.45, 0.5, 0.4, 0.7], h, S.fur, [S.pale, (x, y, z) => z - 0.16 - 0.6 * (y + 0.5) - 0.5 * abs(x - 0.04)]); // prettier-ignore
      toes(s, 0.04, -0.45, 0.505, 1.5);
    },
    tail(s) {
      s.tube(smooth([[0, -0.1, 0.2], [0.1, 0.0, -0.2], [0.5, 0.36, -0.5], [0.98, 0.86, -0.5], [1.1, 1.36, -0.4], [0.78, 1.62, -0.34], [0.5, 1.36, -0.3], [0.66, 1.1, -0.28]], 4), (t) => 0.14 + 0.18 * sin(PI * min(1, t * 0.95 + 0.05)), (i, j) => (i + (j % 2) > 21 ? S.mark : S.pale), 10); // prettier-ignore
    },
    mouthAt: [0, -0.42, 1.08],
    mouth(s) {
      shout(s, chops(), this.mouthAt, 0.36, 0.24, { from: [0, -0.24, 0.6], way: [0, -0.22, 0.6], lift: 0.05, tongue: S.x2 });
    },
  },
  own: {
    // stands. That is what it does, and nobody has ever got past it, nor wanted to
    idle: { roll: 0.02, lean: 0.0, nod: 0.04, tip: -0.13, turn: 0.12, aLz: 0.34, aLx: -0.1, fLz: -0.35, fLx: -0.2, aRz: 0.34, aRx: -0.1, fRz: -0.35, fRx: -0.2, legL: 0, legR: 0 }, // prettier-ignore
    happy: { aLz: 1.3, aRz: 1.3 },
    attack: { aRx: -1.6, aRz: 0.5, aLx: -1.0, aLz: 0.6, lean: 0.38, nod: -0.32, ahead: 0.35 },
  },
};
/** the collar it has on at work. Iron, because of the wolves, and blunt, because of the sheep */
function ruff(s, y, r, toy) {
  s.push(T().move(0, y, 0.05).turn('x', toy ? 0.12 : 0.3));
  s.lathe([[r - 0.12, -0.14, S.bD], [r + 0.06, -0.14, S.aD], [r + 0.11, -0.08, S.a], [r + 0.1, 0.09, S.aL], [r + 0.04, 0.14, S.a], [r - 0.12, 0.14, S.a]], 22); // prettier-ignore
  for (let i = -3; i <= 3; i++)
    if (i) {
      s.push(T().turn('y', i * 0.5).move(0, 0, r + 0.1).turn('x', PI / 2)); // prettier-ignore
      s.lathe([[0.11, 0, S.cream], [0.09, 0.1, S.cream], [0.05, 0.15, S.cream], [0, 0.16, S.cream]], 8);
      s.pop();
    }
  // and the tag, round and green
  s.push(T().turn('y', toy ? 0.42 : 0).move(0, -0.1, r + (toy ? 0.14 : 0.18)));
  s.ball(0.13, 0.13, 0.1, S.x3, 14, 8);
  s.pop();
  s.pop();
}
