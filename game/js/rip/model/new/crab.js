// The crab, drawn again in the people's style. Three rounds, never been hit: nobody gets past that claw. Big shape: a wide low shell with two eyes
// on stalks, and one claw as large as all the rest of it, worn like a boxer's glove. The other one is for holding a drink.
import { T, melt, egg, twin, both, rod, curve } from '../geo.js';
import { S } from '../colours.js';
import { BOX, mark, stroke } from '../face.js';
import { shout } from '../limbs.js';
import { inkEyes, brows, BROWS, blush, blade, bone, cloth } from '../ink.js';
import { wave, arms, I } from '../poses.js';
const { hypot, abs, max, min, PI } = Math;
/** flat on top, full below, and wider than it is high */
const skull = () => both(0.14, melt(0.2, egg(0, -0.1, -0.06, 1.16, 0.62, 0.74), twin(egg(0.56, -0.26, 0.06, 0.54, 0.42, 0.6))), (x, y, z) => (y - 0.36 - 0.1 * z) * 0.98), // prettier-ignore
  BALL = [0.4, 0.86, 0.3],
  ball = egg(...BALL, 0.35, 0.43, 0.33),
  SPOT = curve([[-0.95, 0.1], [-0.5, 0.86], [0.35, 0.92], [0.98, 0.3], [0.72, -0.62], [-0.1, -0.9], [-0.8, -0.66]], 3); // prettier-ignore
/** a claw in one piece: a fat palm that runs out into a hook, and a thumb. Its wrist at 0, along +y, the gap open to +x */
const PINCER = melt(
    0.09,
    rod([-0.02, 0.36, 0], [-0.04, 0.5, 0], 0.4, 0.44),
    rod([-0.24, 0.62, 0], [-0.46, 1.04, 0], 0.3, 0.24),
    rod([-0.46, 1.04, 0], [-0.1, 1.5, 0], 0.24, 0.065),
    rod([0.24, 0.58, 0], [0.52, 0.94, 0], 0.22, 0.17),
    rod([0.52, 0.94, 0], [0.38, 1.3, 0], 0.17, 0.06),
  ),
  CLAW = (x, y, z) => PINCER(x, y, z * 1.3) * 0.85,
  TIPS = (x, y) => max(0.24 - hypot(x + 0.06, y - 1.54), 0.2 - hypot(x - 0.35, y - 1.36));
/** k: how large. The tips are pale: two crisp points */
const claw = (s, k, h) => {
  s.push(T().scale(k));
  s.net(CLAW, [-0.85, -0.12, -0.45, 0.85, 1.66, 0.45], h / k, S.x2, [S.pale, TIPS]);
  s.pop();
};
/** what it wears round the wrist of the large one: a fat cuff with a light band */
const cuff = (s, r, n) => s.lathe([[0, -0.2, S.cD], [r * 1.0, -0.2, S.c], [r * 1.16, -0.13, S.c], [r * 1.12, 0.0, S.cL], [r * 1.08, 0.1, S.c], [r * 1.02, 0.2, S.c], [0, 0.24, S.c]], n); // prettier-ignore
export const CRAB = {
  head: {
    pupil: [0.48, 0.72, 1.9, 3],
    rest: [-0.03, -0.05],
    skull,
    draw(s, h, bare = false) {
      const f = skull(),
        e0 = bare ? 1 : -1; // the side with the large claw
      s.net(f, BOX(1.3, -0.85, 0.65, -0.95, 0.85), h * (bare ? 0.95 : 1.1), S.fur, [S.pale, (x, y, z) => min(z * 3, 0.05 - y - 0.1 * x * x - 0.12 * max(0, 0.3 - abs(x)))]); // prettier-ignore
      s.both(() => {
        // the corners of the shell, cut like paper
        blade(s, [[0.8, 0.12, -0.06], [1.2, 0.26, -0.08], [1.56, 0.5, -0.14]], 0.26, S.fur, 0.5, [0, 0, 1], bare);
        if (bare) blade(s, [[0.86, -0.14, 0], [1.2, -0.1, -0.02], [1.44, 0.04, -0.06]], 0.22, S.mark, 0.5, [0, 0, 1], bare);
        // eyes on stalks
        s.tube([[0.26, 0.2, 0.2], [0.34, 0.5, 0.26]], (t) => 0.2 - 0.06 * t, S.fur, bare ? 10 : 7);
        s.net(ball, [0, 0.35, -0.12, 0.85, 1.4, 0.75], h * (bare ? 0.8 : 1), S.fur);
        brows(s, ball, [0.03, 1.02, 0.5], [0.2, 0.055], -0.16, S.mark, { from: BALL, out: BROWS.heavy, rings: 2 });
        inkEyes(s, ball, [-0.04, -0.08, 1], [0.31, 0.34], { from: BALL, ...(bare ? {} : { n: 20 }) });
      });
      // three flecks, far behind, all on one side: never two, and never where eyes could be
      for (const [x, z, r] of [[0.5, -0.5, 0.1], [0.74, -0.42, 0.075], [0.93, -0.3, 0.055]]) mark(s, f, [-x * e0, 0.36, z], [r, r * 0.8], 0.4, S.mark, { out: SPOT, lift: 0.014, rings: 1 }); // prettier-ignore
      blush(s, f, [0.66, -0.2, 0.66], [0.2, 0.09], { snout: true, spin: 0.08, on: S.pale });
      // a smile, and one end of it is a good deal happier than the other
      stroke(s, f, [[-0.37, -0.2], [-0.28, -0.27], [-0.14, -0.33], [0.03, -0.35], [0.19, -0.29], [0.31, -0.17], [0.36, -0.03]].map(([x, y]) => [x * e0, y]), 0.05, S.pupil, { out: 0.012 }); // prettier-ignore
      if (bare) return;
      // up on the rim: the large one, and the small one beside it
      s.push(T().move(e0 * 1.36, -0.42, 0.34).turn('y', e0 * 0.1).turn('z', e0 * -0.42).turn('x', 0.16).scale(-e0, 1, 1));
      claw(s, 0.9, h * 0.72);
      cuff(s, 0.36, 12);
      s.pop();
      s.push(T().move(e0 * -1.14, -0.36, 0.42).turn('z', e0 * 0.5).turn('x', 0.3).scale(e0, 1, 1));
      claw(s, 0.44, h * 0.6);
      s.pop();
    },
  },
  seat: [0.05, 0.124, 0.34],
  hat: [0, 1.16, 0.18, 0.9, 0.08, 0, 0.42],
  coat: ['#4fc6ea', '#dff6ea', '#2558b4', '#ff6f7d', '#ffffff', '#2a1838', '#fff1d6', '#ff5a3c', '#d93a34'],
  factory: { a: '#8fe3cf', b: '#fff1d6', c: '#ffd23e' },
  body: {
    size: 0.092,
    head: [0, 1.9, 0.04],
    armAt: [1.02, 1.62, 0.16],
    foreAt: [0.02, -0.3, 0],
    legAt: [0.33, 0.94, 0],
    /** the large claw is on one side only, so it is a part of its own */
    tailAt: [1.02, 1.74, 0.12],
    body(s) {
      // boxing shorts: high waist, light band
      cloth(s, [[0.8, 0.68, 0.5, 0, S.c], [1.14, 0.6, 0.46, 0, S.cream], [1.32, 0.62, 0.48, 0, S.cream]], 18, 0.07, S.cD);
      // and the legs that it does not need for boxing
      s.both(() => {
        blade(s, [[0.5, 1.3, -0.1], [1.02, 1.24, -0.12], [1.3, 0.86, -0.12], [1.36, 0.3, -0.1]], 0.16, (i) => (i > 7 ? S.mark : S.fur), 0.8, [0, 0, 1]);
        blade(s, [[0.4, 1.24, -0.2], [0.82, 1.1, -0.3], [1.0, 0.7, -0.34], [0.98, 0.12, -0.34]], 0.16, (i) => (i > 7 ? S.mark : S.fur), 0.8, [0, 0, 1]);
      });
    },
    arm: (s, h) => s.net(bone([[0, 0, 0], [0.02, -0.3, 0]], [0.15, 0.11]), [-0.25, -0.5, -0.25, 0.25, 0.2, 0.25], h * 0.8, S.fur),
    fore(s, h) {
      s.net(bone([[0, 0, 0], [0, -0.24, 0.02]], [0.11, 0.1]), [-0.2, -0.4, -0.2, 0.2, 0.15, 0.2], h * 0.8, S.fur);
      s.push(T().move(0, -0.22, 0.02).turn('z', PI).turn('y', PI));
      claw(s, 0.42, h * 0.6);
      s.pop();
    },
    leg(s, h) {
      s.push(T().turn('z', 0.1));
      s.tube([[0, 0.1, 0], [0.02, -0.14, 0], [0.04, -0.36, 0]], (t) => 0.3 + 0.07 * t, (i, j) => (j === 0 ? S.cream : S.c), 12, { up: [1, 0, 0], half: true }); // prettier-ignore
      s.pop();
      blade(s, [[0.02, -0.2, 0], [0.08, -0.5, 0.04], [0.1, -0.9, 0]], 0.2, (i) => (i > 5 ? S.mark : S.fur), 0.9, [0, 0, 1]);
      void h;
    },
    tail(s, h) {
      s.push(T().turn('z', -0.5));
      s.net(bone([[-0.06, -0.06, 0], [0.12, 0.3, 0.04]], [0.25, 0.23]), [-0.35, -0.35, -0.3, 0.4, 0.6, 0.3], h, S.fur);
      s.push(T().move(0.14, 0.42, 0.04).turn('z', 0.42).scale(-1, 1, 1));
      cuff(s, 0.4, 20);
      s.push(T().move(0, 0.06, 0));
      claw(s, 0.98, h * 0.8);
      s.pop();
      s.pop();
      s.pop();
    },
    mouthAt: [0, -0.28, 0.72],
    mouth(s) {
      shout(s, skull(), this.mouthAt, 0.3, 0.2, { way: [0, -0.3, 0.8], lift: 0.04, tongue: S.pink });
    },
  },
};
/** the arm inside the large claw stays where that is, whatever the rest of it does */
const HELD = { aLz: 2.76, aLx: 0, fLz: 0, fLx: 0 };
CRAB.own = {
  // the bell has gone and it is still standing: glove up, the other one on its hip
  idle: { roll: -0.13, tip: 0.1, twist: -0.2, turn: 0.16, nod: -0.06, ...HELD, aRz: 0.75, aRx: -0.1, fRz: -1.3, fRx: -0.3, legL: 0.1, legR: -0.26 }, // prettier-ignore
  happy: { ...HELD, aLx: -0.05, aRz: 1.9, fRz: 0.7, tail: 0.1 },
  angry: { ...HELD, aLx: 0.25, tail: -0.5, aRz: 0.9, aRx: -0.9, fRz: 0.7, fRx: -0.9, lean: 0.1 },
  attack: { ...HELD, aLx: 1, tail: -2.0, aRz: 1.3, aRx: 0.4, fRz: 1.0, twist: -0.4, turn: 0.2, lean: 0.24 },
};
// two steps to the left, two to the right, and the glove goes up on every beat
CRAB.dance = (b, p, o) => {
  const s = b < 4 ? 1 : -1,
    up = Math.floor(b) % 2 ? 1 : -1;
  arms(p, 1, up > 0 ? -0.05 : 0.4, HELD.aLz, 0, 0);
  arms(p, -1, -0.3, up > 0 ? 0.9 : 2.0, 0, 0.8 + wave(b, 0.25) * 0.14);
  p[I.tail] = up > 0 ? 0.1 : -0.8;
  o.aside = s * ((b % 4) / 4 - 0.5) * 1.3;
  o.up = abs(wave(b, 1)) * 0.22;
  p[I.roll] = up * 0.13;
  p[I.mouth] = 0.5 + 0.5 * abs(wave(b, 1));
  o.squash = b % 1 < 0.2 ? 0.1 : 0;
  o.face = 'happy';
};
