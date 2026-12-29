// How those of the World Tour stand, and how they celebrate. The same rules as in dances.js: 8 beats, a clean loop of 4 s
import { I, wave, bump, ease, arms } from './poses.js';
const { sin, abs, floor, min, PI } = Math;
export const TOUR_OWN = {
  axolotl: {
    idle: { aLz: 0.75, aRz: 0.75, aLx: -0.1, aRx: -0.1, fLz: 0.35, fRz: 0.35, fLx: -0.3, fRx: -0.3, roll: 0.04, tip: -0.1 }, // prettier-ignore
    attack: { aRx: -1.5, aLx: -1.3, aRz: 0.9, aLz: 0.9, twist: 0.1, turn: 0, lean: 0.24, up: 0.2 },
  },
  colibri: {
    idle: { aLz: 1.35, aRz: 1.35, aLx: 0.2, aRx: 0.2, tip: 0.14, turn: 0.2, roll: 0.03 },
    happy: { aLz: 2.1, aRz: 2.1, up: 0.2 },
    angry: { aLz: 1.1, aRz: 1.1, aLx: 0.6, aRx: 0.6, lean: 0.3, nod: -0.2 },
    attack: { aLz: 1.7, aRz: 1.7, aLx: 0.8, aRx: 0.8, lean: 0.6, nod: -0.5, twist: 0, turn: 0, up: 0.3, ahead: 0.6, legL: 0.6, legR: 0.8 }, // prettier-ignore
  },
  bee: {
    idle: { aLz: 0.5, aRz: 0.9, aLx: -0.3, aRx: 0, fRz: -1.5, tip: -0.1, roll: 0.05 },
    attack: { up: 0.4, aRx: -1.5, aLx: -1.5, aRz: 0.4, aLz: 0.4, twist: 0, turn: 0, lean: 0.34, nod: -0.3, legL: 0.5, legR: 0.7 }, // prettier-ignore
  },
  sealion: {
    idle: { aLz: 0.6, aRz: 0.6, aLx: 0.1, aRx: 0.1, tip: 0, turn: 0.08, roll: 0.05 },
    happy: { aLz: 1.8, aRz: 1.8, nod: 0 },
    angry: { aLz: 0.8, aRz: 0.8, lean: 0.08 },
    attack: { aRx: -1.3, aLx: -1.3, aRz: 0.5, aLz: 0.5, twist: 0, turn: 0, lean: 0.16, nod: -0.1, legL: 0, legR: 0, up: 0.1 }, // prettier-ignore
  },
  pelican: {
    idle: { aLz: 0.2, aRz: 0.2, aLx: 0.15, aRx: 0.15, tip: -0.08, turn: 0.18, roll: 0.05 },
    happy: { aLz: 2.1, aRz: 2.1 },
    angry: { aLz: 0.7, aRz: 0.7, aLx: 0.5, aRx: 0.5, lean: 0.2, mouth: 0.3 },
    attack: { aLz: 1.9, aRz: 1.9, aLx: 0.5, aRx: 0.5, lean: 0.4, nod: -0.36, twist: 0, turn: 0, up: 0.4, legL: -0.5, legR: -0.7 }, // prettier-ignore
  },
  horse: {
    idle: { aLz: 0.24, aRz: 0.95, tip: 0.1, turn: -0.12 },
    attack: { aRx: -1.9, aLx: -1.4, aRz: 0.3, aLz: 0.3, fRx: -0.6, fLx: -0.6, lean: -0.12, nod: 0.02, twist: 0.1, turn: 0, up: 0.45, legL: -0.5, legR: 0.4 }, // prettier-ignore
  },
  raptor: {
    idle: { aLz: 0.3, aRz: 0.3, aLx: -0.7, aRx: -0.7, fLx: -0.7, fRx: -0.7, fRz: 0, tip: -0.1, turn: 0.2, roll: 0.02 },
    happy: { aLz: 1.3, aRz: 1.3, aLx: -0.8, aRx: -0.8, fLz: 0.6, fRz: 0.6 },
    angry: { aLx: -0.9, aRx: -0.9, lean: 0.3, nod: -0.16, tail: 0.3 },
    attack: { aLx: -1.4, aRx: -1.4, aRz: 0.6, aLz: 0.6, fLx: -0.3, fRx: -0.3, lean: 0.42, nod: -0.36, twist: 0.1, turn: 0, up: 0.35, legL: 0.9, legR: -0.9 }, // prettier-ignore
  },
  tortoise: {
    idle: { aLz: 0.4, aRz: 0.4, aLx: 0, aRx: 0, fLx: -0.3, fRx: -0.3, fRz: 0.1, roll: 0.02, tip: 0.08, turn: 0.06 },
    happy: { aLz: 1.5, aRz: 1.5, fLz: 0.7, fRz: 0.7 },
    angry: { lean: 0.12, nod: 0 },
    attack: { aRx: -1.4, aRz: 0.5, lean: 0.34, nod: -0.3, ahead: 0.5, legL: 0.5, legR: -0.5 },
  },
};
export const TOUR_DANCE = {
  // waves with every finger it has, falls flat on its back, and is up again as if nothing had been
  axolotl(b, p, o) {
    if (b < 4) {
      const w = wave(b, 1);
      arms(p, 1, -0.2, 1.7 + w * 0.3, -0.2, 0.7 - w * 0.5);
      arms(p, -1, -0.2, 1.7 - w * 0.3, -0.2, 0.7 + w * 0.5);
      p[I.roll] = w * 0.14;
      p[I.tip] = -w * 0.2;
      p[I.mouth] = 0.9;
      o.aside = w * 0.12;
      o.face = 'attack';
    } else if (b < 6) {
      const down = ease(b, 4.1, 0.5) - ease(b, 5.3, 0.5);
      arms(p, 1, -0.2, 1.9, 0, 0.3);
      arms(p, -1, -0.2, 1.9, 0, 0.3);
      o.flip = -down * PI * 0.5;
      o.up = down * -0.75 + bump(b, 5.2, 0.7) * 0.7;
      o.squash = bump(b, 4.5, 0.4) * 0.12;
      p[I.legL] = p[I.legR] = down * -0.4;
      o.face = b < 5.2 && b > 4.5 ? 'happy' : 'wide';
    } else {
      arms(p, 1, -0.3, 2.3, 0, 0.3);
      arms(p, -1, -0.3, 2.3, 0, 0.3);
      o.up = abs(wave(b, 1)) * 0.45;
      p[I.mouth] = 1;
      p[I.nod] = -0.12;
      o.face = 'happy';
    }
    p[I.tail] = 0.4;
  },
  // darts to a place, stands in the air there as if nailed on, darts to the next. Then a spin with the beak held high
  colibri(b, p, o) {
    if (b < 4.6) {
      const at = [[-0.75, 0.1], [0.7, 0.75], [-0.5, 0.95], [0.55, 0.0], [0, 0.3]], // prettier-ignore
        i = min(4, floor(b)),
        k = ease(b % 1, 0, 0.28),
        a = at[(i + 4) % 5],
        c = at[i];
      o.aside = a[0] + (c[0] - a[0]) * k;
      o.up = a[1] + (c[1] - a[1]) * k;
      p[I.roll] = -(c[0] - a[0]) * bump(b % 1, 0, 0.4) * 0.45;
      p[I.tip] = i % 2 ? 0.22 : -0.22;
      arms(p, 1, 0.1, 1.5, 0, 0);
      arms(p, -1, 0.1, 1.5, 0, 0);
      o.face = b % 1 < 0.35 ? 'wide' : 'smug';
    } else {
      const k = ease(b, 4.7, 2);
      o.yaw = k * PI * 6;
      o.up = 0.3 + bump(b, 4.7, 2.4) * 0.7 - ease(b, 7.2, 0.8) * 0.2;
      o.aside = -0.75 * ease(b, 7.4, 0.6);
      p[I.nod] = -0.3;
      arms(p, 1, 0, 2.1, 0, 0);
      arms(p, -1, 0, 2.1, 0, 0);
      p[I.mouth] = b < 7.3 ? 1 : 0;
      o.face = 'happy';
    }
    p[I.tail] = 0.4;
  },
  // the dance with which bees tell each other where the flowers are: an eight, and a great deal of wiggling
  bee(b, p, o) {
    const a = (b / 8) * PI * 2,
      w = wave(b, 0.25);
    o.aside = sin(a) * 0.8;
    o.up = 0.25 + sin(a * 2) * 0.3;
    p[I.twist] = b % 4 < 2 ? 0.75 * wave(b, 8, -0.4) : 0;
    p[I.roll] = w * 0.22;
    p[I.tip] = -w * 0.2;
    const point = b % 4 > 2.2 ? 1 : 0,
      s = b < 4 ? 1 : -1;
    // there! over there! flowers!
    arms(p, s, -0.4, point ? 1.7 : 0.8, -0.2, point ? 0 : 1.4);
    arms(p, -s, -0.5, 0.8, -0.2, 1.4);
    p[I.legL] = w * 0.4;
    p[I.legR] = -w * 0.4;
    p[I.wing] = 0.6;
    p[I.mouth] = point ? 1 : 0;
    o.face = point ? 'attack' : 'happy';
  },
  // applauds itself, turns once with the ball staying where it is, and takes a very careful bow
  sealion(b, p, o) {
    if (b < 3.8) {
      const c = abs(wave(b, 1));
      arms(p, 1, -1.35, 0.95 * c - 0.3, 0, 0);
      arms(p, -1, -1.35, 0.95 * c - 0.3, 0, 0);
      p[I.roll] = wave(b, 2) * 0.14;
      p[I.tip] = -wave(b, 2) * 0.14;
      p[I.mouth] = c > 0.35 ? 1 : 0;
      o.up = c * 0.14;
      o.squash = bump(b % 0.5, 0, 0.25) * 0.05;
      o.face = 'happy';
    } else if (b < 6) {
      o.yaw = ease(b, 3.9, 1.9) * PI * 4;
      o.up = bump(b, 3.9, 1.9) * 0.4;
      arms(p, 1, 0, 1.7, 0, 0);
      arms(p, -1, 0, 1.7, 0, 0);
      p[I.mouth] = 1;
      o.face = 'wide';
    } else {
      const k = bump(b, 6.1, 1.6);
      arms(p, 1, 0.2, 0.7 + k * 0.7, 0, 0);
      arms(p, -1, -1.2 * k, 0.4, 0, 0);
      p[I.lean] = k * 0.34;
      p[I.nod] = -k * 0.3; // the ball stays level
      o.face = b < 7 ? 'smug' : 'happy';
    }
  },
  // a very long run-up, a very short flight, and lands on its belly. That was on purpose
  pelican(b, p, o) {
    if (b < 3.4) {
      const s = wave(b, 0.5),
        f = wave(b, 0.5);
      p[I.legL] = s * 0.8;
      p[I.legR] = -s * 0.8;
      p[I.lean] = 0.22;
      arms(p, 1, 0.1, 1.5 + f * 0.6, 0, 0);
      arms(p, -1, 0.1, 1.5 + f * 0.6, 0, 0);
      o.aside = -0.7 * ease(b, 0, 3.2);
      o.up = abs(s) * 0.12;
      p[I.mouth] = 0.8;
      o.face = 'attack';
    } else if (b < 5.8) {
      const q = ease(b, 3.5, 1.1),
        back = ease(b, 5.2, 0.6);
      o.aside = -0.7 + q * 0.7;
      o.flip = (q - back) * PI * 0.42;
      o.up = bump(b, 3.5, 1.1) * 1.5 - (q - back) * 0.5;
      o.squash = bump(b, 4.5, 0.4) * 0.24;
      arms(p, 1, 0, 1.6, 0, 0);
      arms(p, -1, 0, 1.6, 0, 0);
      p[I.mouth] = 1;
      p[I.nod] = -0.4;
      o.face = b > 4.55 ? 'happy' : 'wide';
    } else {
      const g = abs(wave(b, 1));
      arms(p, 1, 0.1, 0.5 + g * 1.4, 0, 0);
      arms(p, -1, 0.1, 0.5 + g * 1.4, 0, 0);
      p[I.mouth] = g > 0.4 ? 1 : 0.1;
      p[I.nod] = -0.16;
      p[I.roll] = wave(b, 1) * 0.12;
      o.up = g * 0.25;
      o.face = b > 7.3 ? 'smug' : 'happy';
    }
    p[I.tail] = 0.4;
  },
  // gallops, rears up, and then: the hair. Slowly, to one side, and back. It knows
  horse(b, p, o) {
    if (b < 3) {
      const s = wave(b, 0.75);
      p[I.legL] = s * 0.8;
      p[I.legR] = -s * 0.5;
      arms(p, 1, -1.1 - s * 0.5, 0.25, -0.7, 0);
      arms(p, -1, -1.1 + s * 0.5, 0.25, -0.7, 0);
      p[I.lean] = 0.16 + s * 0.1;
      p[I.nod] = -s * 0.16;
      o.up = abs(s) * 0.34;
      p[I.mouth] = 0.8;
      o.face = 'attack';
    } else if (b < 4.4) {
      const k = bump(b, 3, 1.4);
      p[I.lean] = -0.36 * k;
      arms(p, 1, -1.8 + wave(b, 0.35) * 0.3, 0.3, -0.7, 0);
      arms(p, -1, -1.8 - wave(b, 0.35) * 0.3, 0.3, -0.7, 0);
      o.up = k * 0.7;
      p[I.mouth] = 1;
      p[I.legL] = -0.3 * k;
      o.face = 'wide';
    } else {
      const k = ease(b, 4.6, 1.3) - ease(b, 6.3, 0.8);
      arms(p, 1, 0, 0.35, -0.2, 0);
      arms(p, -1, 0.15, 0.95, -0.2, -1.75);
      p[I.tip] = 0.3 - k * 0.7;
      p[I.turn] = 0.35 - k * 0.8;
      p[I.nod] = 0.1 - k * 0.34;
      p[I.roll] = 0.08 - k * 0.16;
      o.face = b > 6.6 && b < 7.2 ? 'happy' : 'smug';
    }
    p[I.tail] = 0.4;
  },
  // sprints on the spot, one enormous leap with a turn in it, and a bow to a crowd only it can see
  raptor(b, p, o) {
    if (b < 3.6) {
      const s = wave(b, 0.5);
      p[I.legL] = s * 0.95;
      p[I.legR] = -s * 0.95;
      p[I.lean] = 0.3;
      p[I.nod] = -0.24;
      arms(p, 1, -0.8 + s * 0.4, 0.4, -0.8, 0);
      arms(p, -1, -0.8 - s * 0.4, 0.4, -0.8, 0);
      o.up = abs(s) * 0.16;
      o.aside = wave(b, 3.6) * 0.3;
      p[I.twist] = wave(b, 3.6, -0.9) * 0.4;
      p[I.mouth] = 0.9;
      o.face = 'attack';
    } else if (b < 5.6) {
      o.squash = 0.2 * bump(b, 3.5, 0.5) + 0.2 * bump(b, 5.3, 0.5);
      o.up = bump(b, 3.9, 1.4) * 1.7;
      o.yaw = ease(b, 3.9, 1.4) * PI * 2;
      arms(p, 1, -0.8, 1.5, 0, 0.5);
      arms(p, -1, -0.8, 1.5, 0, 0.5);
      p[I.legL] = -0.8;
      p[I.legR] = 0.7;
      p[I.mouth] = 1;
      o.face = 'wide';
    } else {
      const k = bump(b, 5.9, 1.7);
      arms(p, 1, -0.9 * k, 1.2, -0.4, 0.2);
      arms(p, -1, -1.2 * k, 0.5, -1.0, 0);
      p[I.lean] = k * 0.6;
      p[I.nod] = k * 0.35;
      p[I.legL] = -k * 0.3;
      o.face = b < 7.5 ? 'happy' : 'smug';
    }
    p[I.tail] = 0.4;
  },
  // three beats to lift one arm. Then it spins on its head
  tortoise(b, p, o) {
    if (b < 3.4) {
      const k = ease(b, 0.2, 2.8);
      arms(p, 1, -0.1, 0.4 + k * 1.9, -0.2, 0.1 + k * 0.4);
      arms(p, -1, 0, 0.4, -0.3, 0.1);
      p[I.tip] = -0.1 + k * 0.24;
      p[I.nod] = -k * 0.1;
      p[I.roll] = k * -0.06;
      o.face = 'smug';
    } else if (b < 7.2) {
      const over = ease(b, 3.5, 0.7) + ease(b, 6.4, 0.7),
        up = ease(b, 3.5, 0.7) - ease(b, 6.4, 0.7);
      o.flip = over * PI;
      o.up = up * 0.42 + bump(b, 3.4, 0.9) * 0.6 + bump(b, 6.3, 0.9) * 0.6;
      o.yaw = ease(b, 3.9, 2.8) * PI * 8;
      arms(p, 1, 0, 1.7, 0, 0.2);
      arms(p, -1, 0, 1.7, 0, 0.2);
      p[I.legL] = 0.5;
      p[I.legR] = -0.5;
      p[I.mouth] = 1;
      o.face = 'happy';
    } else {
      arms(p, 1, -0.1, 0.5, -0.3, 0.1);
      arms(p, -1, -0.1, 0.5, -0.3, 0.1);
      o.squash = bump(b, 7.15, 0.5) * 0.12;
      o.face = 'smug';
    }
  },
};
