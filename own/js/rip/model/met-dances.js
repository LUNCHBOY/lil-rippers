// How the three of the museum stand, and how they celebrate. The same rules as in dances.js: 8 beats, a clean loop of 4 s
import { I, wave, bump, ease, arms } from './poses.js';
const { sin, abs, floor, PI } = Math;
/** there and back: 0, up to 1 within r, stays, and down to 0 again at the end of len */
const hold = (b, from, len, r = 0.4) => ease(b, from, r) - ease(b, from + len - r, r);
export const MET_OWN = {
  faience: {
    idle: { aLz: 0.3, aRz: 0.3, aLx: -0.3, aRx: -0.3, fLx: -0.5, fRx: -0.5, fRz: 0, tip: 0.1, turn: 0.08, roll: 0.03 },
    happy: { aLz: 1.3, aRz: 1.3, fLz: 0.5, fRz: 0.5 },
    attack: { aRx: -1.2, aLx: -1.2, aRz: 0.7, aLz: 0.7, lean: 0.34, nod: -0.3, twist: 0.1, turn: 0 },
  },
  unicorn: {
    idle: { aLz: 0.2, aRz: 0.2, aLx: -0.15, aRx: -0.9, fLx: -0.2, fRx: -0.9, fRz: 0, tip: -0.1, turn: 0.14, nod: 0.05 },
    attack: { aRx: -1.5, aLx: -1.1, aRz: 0.3, aLz: 0.3, fRx: -0.9, fLx: -0.7, lean: 0.4, nod: 0.12, twist: 0.1, turn: 0, up: 0.3, legL: 0.7, legR: -0.7 }, // prettier-ignore
  },
  griffin: {
    idle: { aLz: 0.2, aRz: 0.2, aLx: 0.1, aRx: 0.1, fLx: 0, fRx: 0, fRz: 0, tip: 0.08, turn: 0.1, nod: -0.04, roll: 0.01 },
    happy: { aLz: 1.7, aRz: 1.7, fLz: 0, fRz: 0 },
    attack: { aRx: -0.3, aLx: -0.3, aRz: 1.8, aLz: 1.8, fRz: 0, fLz: 0, lean: 0.36, nod: -0.3, up: 0.4, twist: 0, turn: 0 },
  },
};
export const MET_DANCE = {
  // stands as on its shelf. Looks left, looks right: nobody there. Then it wiggles for all it is worth, and stands as on its shelf
  faience(b, p, o) {
    if (b < 2.6) {
      const k = ease(b, 0, 0.3);
      arms(p, 1, 0, 0.12, 0, 0);
      arms(p, -1, 0, 0.12, 0, 0);
      p[I.turn] = k * (0.5 * bump(b, 0.4, 1) - 0.5 * bump(b, 1.4, 1));
      o.face = b > 0.5 && b < 2.3 ? 'smug' : 'idle';
    } else if (b < 7.2) {
      const k = hold(b, 2.6, 4.6, 0.4),
        w = wave(b, 0.5);
      p[I.roll] = w * 0.2 * k;
      p[I.tip] = -w * 0.22 * k;
      p[I.twist] = wave(b, 1) * 0.3 * k;
      arms(p, 1, -0.4 * k, (1.2 + w * 0.5) * k, -0.4 * k, 0.4 * k);
      arms(p, -1, -0.4 * k, (1.2 - w * 0.5) * k, -0.4 * k, 0.4 * k);
      p[I.legL] = max0(w) * 0.5 * k;
      p[I.legR] = max0(-w) * 0.5 * k;
      o.up = abs(w) * 0.2 * k;
      o.yaw = ease(b, 4.4, 1.6) * PI * 2;
      p[I.mouth] = k;
      o.face = b > 4.4 ? 'happy' : 'wide';
    } else {
      arms(p, 1, 0, 0.12, 0, 0);
      arms(p, -1, 0, 0.12, 0, 0);
      o.squash = bump(b, 7.2, 0.4) * 0.12;
      o.face = 'smug';
    }
    p[I.tail] = 0.3;
  },
  // bows very low to everybody, first here, then there, the horn in a wide curve. Then once up on its hind legs, as on a flag
  unicorn(b, p, o) {
    if (b < 4) {
      const i = floor(b / 2),
        s = i ? -1 : 1,
        k = hold(b % 2, 0.1, 1.8, 0.6);
      p[I.lean] = 0.5 * k;
      p[I.nod] = 0.34 * k;
      p[I.turn] = s * 0.5 * k;
      p[I.twist] = s * 0.3 * k;
      arms(p, s, -1.2 * k, 0.3, -0.8 * k, 0);
      arms(p, -s, 0.7 * k, 0.5, 0, 0);
      p[I.legL] = -0.4 * k * s;
      o.face = k > 0.6 ? 'happy' : 'smug';
    } else {
      const k = hold(b, 4, 3.8, 0.6),
        w = wave(b, 0.6);
      p[I.lean] = -0.34 * k;
      arms(p, 1, (-1.8 + w * 0.35) * k, 0.3, -0.7 * k, 0);
      arms(p, -1, (-1.8 - w * 0.35) * k, 0.3, -0.7 * k, 0);
      p[I.legL] = 0.25 * k;
      p[I.legR] = -0.25 * k;
      p[I.nod] = -0.1 * k;
      o.up = (0.3 + 0.16 * abs(w)) * k;
      o.yaw = ease(b, 5.4, 1.8) * PI * 2;
      p[I.mouth] = 0.8 * k;
      o.face = 'wide';
    }
    p[I.tail] = 0.5;
  },
  // stands like a statue. Opens one wing, looks along it. Opens the other. All in one piece! And up it goes, turning
  griffin(b, p, o) {
    const one = hold(b, 0.8, 6.9, 0.6),
      two = hold(b, 2.2, 5.5, 0.6),
      fly = hold(b, 4, 3.6, 0.6),
      w = wave(b, 0.8);
    arms(p, 1, 0, 0.12 + one * (1.5 + fly * w * 0.6), 0, 0);
    arms(p, -1, 0, 0.12 + two * (1.5 + fly * w * 0.6), 0, 0);
    p[I.turn] = 0.55 * bump(b, 0.9, 1.3) - 0.55 * bump(b, 2.3, 1.4);
    p[I.nod] = -0.18 * fly;
    p[I.legL] = p[I.legR] = 0.5 * fly;
    o.up = (0.75 - w * 0.14) * fly;
    o.yaw = ease(b, 4.4, 2.8) * PI * 2;
    o.roll = 0.16 * sin(ease(b, 4.4, 2.8) * PI * 2) * fly;
    o.squash = bump(b, 7.5, 0.4) * 0.14;
    p[I.mouth] = 0.9 * fly;
    o.face = fly > 0.3 ? 'happy' : two > 0.3 ? 'wide' : 'smug';
    p[I.tail] = 0.5;
  },
};
const max0 = (v) => (v > 0 ? v : 0);
