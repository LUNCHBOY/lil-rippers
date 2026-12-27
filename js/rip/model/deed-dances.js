// How those of the great deeds stand, and how they celebrate. The same rules as in dances.js: 8 beats, a clean loop of 4 s
import { I, wave, bump, ease, arms } from './poses.js';
const { sin, abs, floor, PI } = Math;
export const DEED_OWN = {
  frog: {
    happy: { aLz: 1.15, aRz: 1.15, aLx: -0.2, aRx: -0.2, fLz: 0.4, fRz: 0.4 },
    idle: { aLz: 0.5, aRz: 0.5, aLx: -0.4, aRx: -0.4, fLx: -0.2, fRx: -0.2, fRz: 0.1, roll: 0.02, tip: 0.08 },
    attack: { aLx: -1.2, aRx: -1.2, aLz: 1.1, aRz: 1.1, lean: 0.34, nod: -0.3, up: 0.55, twist: 0, turn: 0, legL: 1.0, legR: 1.0 }, // prettier-ignore
  },
  hedgehog: {
    idle: { aLz: 0.3, aRz: 0.3, aLx: -0.6, aRx: -0.6, fLz: -0.5, fRz: -0.5, fLx: -0.6, fRx: -0.6, roll: 0.03, tip: 0.1 }, // prettier-ignore
    attack: { lean: 0.4, nod: -0.34, twist: 0.1, turn: 0, aRx: -1.3, aLx: -1.3, aLz: 0.6, aRz: 0.6 },
  },
  raccoon: {
    happy: { aLz: 1.45, aRz: 1.45, fLz: 0.5, fRz: 0.5 },
    idle: { aLz: 0.24, aRz: 0.24, aLx: -0.75, aRx: -0.75, fLz: -0.75, fRz: -0.75, fLx: -0.8, fRx: -0.8, turn: 0.24, tip: -0.06, roll: 0.04 }, // prettier-ignore
    attack: { aRx: -1.6, aLx: -1.4, aRz: 0.6, aLz: 0.7, twist: 0.14, turn: -0.1, lean: 0.34, up: 0.25 },
  },
  snail: {
    idle: { aLz: 0.6, aRz: 0.6, aLx: -0.3, aRx: -0.3, fRz: 0, fLz: 0, fLx: -0.3, fRx: -0.3, roll: 0.03, tip: 0.1 },
    happy: { aLz: 1.4, aRz: 1.4 },
    attack: { lean: 0.26, nod: -0.24, ahead: 0.5, twist: 0, turn: 0, aRx: -1.4, aLx: -1.2, aRz: 0.7, aLz: 0.7 },
  },
  bat: {
    idle: { aLz: 0.34, aRz: 0.34, aLx: -0.2, aRx: -0.2, tip: 0.16, nod: 0.06, roll: 0.05, turn: 0.04 },
    happy: { aLz: 1.9, aRz: 1.9, up: 0.25 },
    angry: { aLz: 0.8, aRz: 0.8 },
    attack: { aLz: 1.9, aRz: 1.9, aLx: 0.3, aRx: 0.3, up: 0.6, lean: 0.34, nod: -0.3, twist: 0, turn: 0, legL: 0.5, legR: 0.7 }, // prettier-ignore
  },
  goat: {
    idle: { aLz: 0.24, aRz: 0.24, aLx: -0.1, aRx: -0.1, fRz: 0, fLx: -0.2, tip: 0.1, turn: 0.16 },
    attack: { lean: 0.5, nod: -0.24, ahead: 0.4, aLx: 0.8, aRx: 0.8, aLz: 0.3, aRz: 0.3, twist: 0, turn: 0, legL: 0.7, legR: -0.7 }, // prettier-ignore
  },
  dumpling: {
    idle: { aLz: 0.9, aRz: 0.9, aLx: -0.2, aRx: -0.2, tip: 0.05, turn: 0.04, roll: 0.03 },
    happy: { aLz: 2.1, aRz: 2.1, fat: 0.04 },
    angry: { aLz: 1.0, aRz: 1.0, fat: 0.08, lean: 0.1 },
    attack: { aLz: 1.8, aRz: 1.8, fat: 0.14, twist: 0, turn: 0, lean: 0.12, up: 0.35, legL: 0.4, legR: -0.4 },
  },
  dragon: {
    idle: { aLz: 0.75, aRz: 0.75, aLx: 0.1, aRx: 0.1, fLz: -1.1, fRz: -1.1, fLx: -0.5, fRx: -0.5, nod: -0.1, lean: -0.05, turn: 0.1, tip: -0.05 }, // prettier-ignore
    attack: { aLz: 1.5, aRz: 1.5, aLx: -0.4, aRx: -0.4, fLz: 0.5, fRz: 0.5, lean: 0.24, nod: -0.26, twist: 0, turn: 0, up: 0.45, legL: 0.3, legR: -0.4 }, // prettier-ignore
  },
};
export const DEED_DANCE = {
  // three leaps that get higher, then it sits there with its cheeks full and waits for applause
  frog(b, p, o) {
    if (b < 5.4) {
      const i = floor(b / 1.8),
        q = (b % 1.8) / 1.8,
        fly = bump(q, 0.22, 0.6),
        x = [-0.6, 0.6, 0][i],
        x0 = [0, -0.6, 0.6][i];
      o.aside = x0 + (x - x0) * ease(q, 0.22, 0.6);
      o.up = fly * (0.8 + i * 0.4);
      o.squash = bump(q, 0, 0.24) * 0.16 + bump(q, 0.82, 0.18) * 0.12 - fly * 0.08;
      p[I.legL] = p[I.legR] = fly * 1.2;
      p[I.roll] = (x0 - x) * fly * 0.16;
      arms(p, 1, -0.3, 0.5 + fly * 1.4, -0.2, 0.3);
      arms(p, -1, -0.3, 0.5 + fly * 1.4, -0.2, 0.3);
      if (i === 2) o.yaw = ease(q, 0.22, 0.6) * PI * 2;
      p[I.mouth] = fly > 0.2 ? 1 : 0;
      o.face = fly > 0.2 ? 'wide' : 'happy';
    } else {
      const k = abs(wave(b - 5.4, 1.3));
      p[I.fat] = k * 0.09;
      p[I.nod] = -0.14;
      arms(p, 1, -0.4, 0.6, -0.2, 0.2);
      arms(p, -1, -0.4, 0.6, -0.2, 0.2);
      o.face = 'smug';
    }
  },
  // rolls to one side and back like a dropped coin, stops, and remembers the apple
  hedgehog(b, p, o) {
    if (b < 4.8) {
      const k = b < 2.4 ? ease(b, 0.2, 2) : 1 - ease(b, 2.6, 2);
      o.flip = k * PI * 4;
      o.yaw = b < 2.4 ? 0.7 * bump(b, 0, 2.4) : -0.7 * bump(b, 2.4, 2.4);
      o.aside = 0.9 * bump(b, 0, 4.8) * (b < 2.4 ? 1 : 1);
      o.up = 0.12;
      arms(p, 1, -1.4, 0.2, -1.2, 0);
      arms(p, -1, -1.4, 0.2, -1.2, 0);
      p[I.legL] = p[I.legR] = -0.9;
      p[I.nod] = 0.5;
      o.face = 'happy';
    } else {
      const k = ease(b, 5, 0.5) - ease(b, 7.5, 0.5);
      arms(p, 1, -0.4, 0.4 + k * 2.2, 0, 0.6 * k);
      arms(p, -1, -0.4, 0.4 + k * 0.5, -0.5, 0);
      p[I.nod] = -0.24 * k;
      p[I.tip] = 0.24 * k;
      p[I.mouth] = b < 6.4 && b > 5.2 ? 1 : 0;
      o.up = bump(b, 5, 0.6) * 0.5;
      o.squash = bump(b, 4.7, 0.4) * 0.12;
      o.face = b < 6.4 ? 'wide' : 'happy';
    }
  },
  // tiptoes off with something, sees that everybody is looking, and makes a show of it
  raccoon(b, p, o) {
    if (b < 4) {
      const s = b < 2 ? 1 : -1,
        w = wave(b, 0.5);
      p[I.twist] = 0.95 * s;
      p[I.turn] = -0.9 * s;
      o.aside = 0.75 * bump(b, 0, 4) * (b < 2 ? 1 : 1) - 0.3;
      o.up = abs(w) * 0.14;
      p[I.lean] = 0.16;
      p[I.legL] = w * 0.7;
      p[I.legR] = -w * 0.7;
      arms(p, 1, -1.2 + w * 0.2, 0.3, -1.1, 0);
      arms(p, -1, -1.2 - w * 0.2, 0.3, -1.1, 0);
      o.face = 'smug';
    } else if (b < 5) {
      arms(p, 1, -0.4, 1.0, -0.2, 1.4);
      arms(p, -1, -0.4, 1.0, -0.2, 1.4);
      o.aside = -0.3;
      o.up = bump(b, 4, 0.7) * 0.5;
      o.face = 'wide';
    } else {
      const s = floor(b * 1.0) % 2 ? 1 : -1;
      arms(p, s, -0.3, 2.3, 0, 0.3);
      arms(p, -s, -0.3, 1.3, -0.2, 1.1);
      p[I.roll] = -s * 0.2;
      p[I.tip] = s * 0.2;
      o.yaw = ease(b, 6.6, 1.2) * PI * 2;
      o.aside = -0.3;
      o.up = abs(wave(b, 1)) * 0.34;
      p[I.mouth] = 1;
      o.face = 'happy';
    }
    p[I.tail] = 0.4;
  },
  // here is the front of the house. And now, please, no hurry: the back
  snail(b, p, o) {
    if (b < 6) {
      o.yaw = ease(b, 0.6, 4.8) * PI * 2;
      p[I.roll] = wave(b, 3) * 0.08;
      p[I.nod] = -0.12;
      arms(p, 1, -0.2, 1.5, 0, 0.3);
      arms(p, -1, 0.1, 0.8, -0.2, -0.6);
      o.up = 0.04 + 0.04 * wave(b, 1.5);
      o.face = 'smug';
    } else {
      // and for one beat it cannot help itself
      const k = abs(wave(b, 1));
      arms(p, 1, -0.2, 1.4 + k * 0.9, 0, 0.4);
      arms(p, -1, -0.2, 1.4 + k * 0.9, 0, 0.4);
      o.up = k * 0.5;
      o.squash = (0.3 - k) * 0.1;
      p[I.mouth] = 1;
      o.face = 'happy';
    }
  },
  // turns over, hangs there by nothing at all, and sleeps through its own party. Then it wakes up
  bat(b, p, o) {
    if (b < 5) {
      const k = ease(b, 0.3, 0.7) - ease(b, 4.2, 0.7);
      o.flip = k * PI;
      o.yaw = k * PI; // over backwards, but its face stays with you
      o.up = k * 1.42 + bump(b, 0.2, 0.9) * 0.2 + bump(b, 4.1, 0.9) * 0.2;
      arms(p, 1, -0.7 * k, 0.6 - k * 0.5, 0, 0);
      arms(p, -1, -0.7 * k, 0.6 - k * 0.5, 0, 0);
      p[I.roll] = k * wave(b, 2) * 0.1;
      p[I.fat] = k * wave(b, 1.3) * 0.03;
      o.face = b > 1 && b < 4 ? 'happy' : 'wide';
    } else {
      const f = wave(b, 0.5);
      arms(p, 1, 0, 1.5 + f * 0.6, 0, 0);
      arms(p, -1, 0, 1.5 + f * 0.6, 0, 0);
      o.yaw = ease(b, 5.2, 2) * PI * 4;
      o.up = 0.3 + 0.15 * f - 0.3 * ease(b, 7.3, 0.7);
      p[I.mouth] = b < 7.2 ? 1 : 0;
      o.face = 'happy';
    }
  },
  // bucks for joy, then goes stiff as a board, tips over, and gets up as if that were how one does it
  goat(b, p, o) {
    if (b < 4) {
      const i = floor(b),
        k = bump(b % 1, 0.1, 0.8),
        s = i % 2 ? 1 : -1;
      o.up = k * 0.8;
      o.aside = s * 0.3 * (1 - (b % 1)) * 0.6;
      p[I.lean] = (b % 1 < 0.5 ? 0.45 : -0.3) * k;
      p[I.twist] = s * 0.5;
      p[I.legL] = k * 0.9;
      p[I.legR] = k * 0.6;
      arms(p, 1, -0.9 * k, 0.4, -0.3, 0);
      arms(p, -1, -0.9 * k, 0.4, -0.3, 0);
      p[I.mouth] = 0.9;
      o.squash = bump(b % 1, 0.86, 0.14) * 0.1;
      o.face = 'attack';
    } else if (b < 6.8) {
      const down = ease(b, 4.5, 0.45) - ease(b, 6.2, 0.5);
      o.roll = -down * PI * 0.47;
      o.up = -down * 0.62 + bump(b, 6.1, 0.6) * 0.4;
      arms(p, 1, -1.55, 0.12, 0, 0);
      arms(p, -1, -1.55, 0.12, 0, 0);
      p[I.legL] = p[I.legR] = -0.1;
      o.squash = bump(b, 4.92, 0.3) * 0.1;
      o.face = 'wide';
    } else {
      p[I.tip] = 0.16;
      p[I.nod] = wave(b, 0.4) * 0.06;
      arms(p, 1, 0, 0.3, -0.1, 0);
      arms(p, -1, 0.15, 0.95, -0.2, -1.7);
      o.face = 'smug';
    }
    p[I.tail] = 0.4;
  },
  // boils over: wobbles faster and faster in its basket, and up it goes
  dumpling(b, p, o) {
    if (b < 4) {
      const w = wave(b * b * 0.36 + b * 0.5, 1);
      p[I.roll] = w * 0.22;
      p[I.tip] = -w * 0.16;
      o.squash = 0.05 + 0.05 * wave(b, 0.5);
      p[I.fat] = b * 0.02;
      o.aside = w * 0.12;
      arms(p, 1, -0.2, 1.1 + w * 0.5, 0, 0);
      arms(p, -1, -0.2, 1.1 - w * 0.5, 0, 0);
      p[I.legL] = w * 0.4;
      p[I.legR] = -w * 0.4;
      o.face = b > 2.6 ? 'wide' : 'happy';
    } else if (b < 5.8) {
      o.up = bump(b, 4.1, 1.5) * 1.6;
      o.yaw = ease(b, 4.1, 1.5) * PI * 4;
      o.squash = bump(b, 3.9, 0.4) * 0.2 + bump(b, 5.5, 0.4) * 0.2;
      arms(p, 1, 0, 2.2, 0, 0);
      arms(p, -1, 0, 2.2, 0, 0);
      p[I.mouth] = 1;
      o.face = 'attack';
    } else {
      const k = abs(wave(b, 1));
      arms(p, 1, -0.2, 1.2 + k * 0.6, 0, 0);
      arms(p, -1, -0.2, 1.2 + k * 0.6, 0, 0);
      o.squash = k * 0.09;
      p[I.mouth] = k > 0.4 ? 1 : 0;
      o.face = 'happy';
    }
  },
  // enter: the dragon. Unfolds, rises, and then: hic! And again. It lets itself be admired all the same
  dragon(b, p, o) {
    const f = wave(b, 0.33);
    if (b < 2) {
      const k = ease(b, 0.1, 1.6);
      arms(p, 1, -0.6 + k * 0.5, 0.3 + k * 1.3, -1.0 + k, 0.3 * k);
      arms(p, -1, -0.6 + k * 0.5, 0.3 + k * 1.3, -1.0 + k, 0.3 * k);
      p[I.nod] = 0.4 - k * 0.6;
      p[I.lean] = 0.24 - k * 0.34;
      p[I.wing] = -0.6 + k * 1.6;
      o.face = b < 1 ? 'smug' : 'wide';
    } else if (b < 5.6) {
      const k = ease(b, 2, 0.8) - ease(b, 5, 0.6);
      p[I.wing] = 0.6 + f * 0.8;
      const say = bump(b, 2.7, 0.7) + bump(b, 3.9, 0.7);
      o.up = k * (0.7 + 0.1 * f) + say * 0.3;
      arms(p, 1, -0.3, 1.6 + say * 0.4, 0, 0.4);
      arms(p, -1, -0.3, 1.6 + say * 0.4, 0, 0.4);
      p[I.mouth] = say > 0.15 ? 1 : 0;
      p[I.nod] = -0.3 * say;
      p[I.lean] = 0.2 * say;
      p[I.legL] = 0.3;
      p[I.legR] = 0.1;
      o.face = 'attack';
    } else {
      const s = b < 6.8 ? 1 : -1;
      arms(p, 1, 0.1, 0.9, -0.4, -1.3);
      arms(p, -1, 0.1, 0.9, -0.4, -1.3);
      p[I.turn] = s * 0.55;
      p[I.nod] = -0.26;
      p[I.tip] = -s * 0.1;
      p[I.wing] = 0.8;
      o.squash = bump(b, 5.5, 0.4) * 0.12;
      o.face = 'smug';
    }
    p[I.tail] = 0.5 * sin(b);
  },
};
