// How the ten of the Riplords stand, and how they celebrate. The same rules as in dances.js: 8 beats, a clean loop of 4 s.
// They have won before. None of them needs to shout about it, and each of them shows what is done for a living where it is from
import { ZOO_OWN, ZOO_DANCE } from './zoo.js';
import { I, wave, bump, ease, arms } from './poses.js';
import { MET_OWN, MET_DANCE } from './met-dances.js';
const { sin, abs, floor, PI } = Math;
/** there and back: 0, up to 1 within r, stays, and down to 0 again at the end of len */
const hold = (b, from, len, r = 0.4) => ease(b, from, r) - ease(b, from + len - r, r);
export const BOSS_OWN = {
  tiger: ZOO_OWN.tiger,

  fox: {
    idle: { aLz: 0.2, aRz: 0.2, aLx: -0.5, aRx: -0.5, fLz: -0.8, fRz: -0.8, fLx: -0.5, fRx: -0.5, tip: 0.1, turn: 0.12, roll: 0.02 }, // prettier-ignore
    happy: { aLz: 1.3, aRz: 1.3, fLz: 0.6, fRz: 0.6 },
    attack: { aRx: -1.7, aRz: 0.5, aLx: -0.5, aLz: 1.1, lean: 0.36, nod: -0.3, up: 0.3 },
  },
  xolo: {
    idle: { aLz: 0.26, aRz: 0.26, aLx: -0.3, aRx: -0.3, fLz: -0.5, fRz: -0.5, fLx: -0.5, fRx: -0.5, tip: -0.16, turn: 0.08 }, // prettier-ignore
    happy: { aLz: 1.5, aRz: 1.5, fLz: 0.5, fRz: 0.5 },
    attack: { aRx: -1.5, aLx: -1.3, aRz: 0.6, aLz: 0.6, lean: 0.34, nod: -0.3, up: 0.4, legL: 0.5, legR: -0.5 },
  },
  cougar: {
    idle: { aLz: 0.24, aRz: 0.24, aLx: -0.3, aRx: -0.3, fLz: -0.35, fRz: -0.35, fLx: -0.45, fRx: -0.45, lean: 0.03, tip: 0.07, turn: 0.14 }, // prettier-ignore
    happy: { aLz: 1.5, aRz: 1.5, fLz: 0.5, fRz: 0.5 },
    attack: { aLx: -1.55, aRx: -1.75, aLz: 0.5, aRz: 0.5, lean: 0.36, nod: -0.32, up: 0.36, ahead: 0.3, twist: 0, turn: 0, legL: 0.55, legR: 0.4 }, // prettier-ignore
  },
  garibaldi: {
    idle: { aLz: 0.9, aRz: 0.9, aLx: 0.1, aRx: 0.1, tip: 0.08, turn: 0.16, legL: 0.2, legR: 0.2 },
    happy: { aLz: 1.9, aRz: 1.9, up: 0.2 },
    angry: { aLz: 1.1, aRz: 1.1, lean: 0.14 },
    attack: { aLz: 1.6, aRz: 1.6, aLx: 0.6, aRx: 0.6, lean: 0.34, nod: -0.24, up: 0.35, twist: 0, turn: 0, legL: 0.8, legR: 0.8 }, // prettier-ignore
  },
  kangal: {
    idle: { aLz: 0.24, aRz: 0.24, aLx: -0.15, aRx: -0.15, fLz: -0.2, fRz: -0.2, lean: -0.03, nod: 0.02, turn: 0.1 },
    happy: { aLz: 1.3, aRz: 1.3 },
    attack: { aRx: -1.6, aRz: 0.5, aLx: -1.0, aLz: 0.6, lean: 0.38, nod: -0.32, ahead: 0.35 },
  },
  elk: {
    idle: { aLz: 0.18, aRz: 0.18, aLx: -0.08, aRx: -0.08, fLz: -0.1, fRz: -0.1, lean: -0.05, turn: 0.18, tip: 0.05 },
    happy: { aLz: 1.2, aRz: 1.2, fLz: 0.4, fRz: 0.4 },
    attack: { lean: 0.4, nod: 0.04, ahead: 0.3, aLx: 0.7, aRx: 0.7, aLz: 0.3, aRz: 0.3, twist: 0, turn: 0, legL: 0.7, legR: -0.6 }, // prettier-ignore
  },
  pheasant: {
    idle: { aLz: 0.14, aRz: 0.14, aLx: 0.12, aRx: -0.5, tip: -0.08, turn: 0.2, lean: -0.05, roll: 0.02 },
    happy: { aLz: 1.9, aRz: 1.9 },
    angry: { aLz: 0.7, aRz: 0.7, lean: 0.12 },
    attack: { aLz: 1.8, aRz: 1.8, aLx: 0.4, aRx: 0.4, lean: 0.4, nod: -0.32, twist: 0, turn: 0, up: 0.4, legL: -0.4, legR: -0.6 }, // prettier-ignore
  },
  crocodile: {
    idle: { aLz: 0.4, aRz: 0.4, aLx: -0.6, aRx: -0.6, fLz: -0.7, fRz: -0.7, fLx: -0.6, fRx: -0.6, lean: -0.05, nod: 0.06, roll: 0.02 }, // prettier-ignore
    happy: { aLz: 1.4, aRz: 1.4, nod: -0.1 },
    attack: { lean: 0.32, nod: -0.24, ahead: 0.4, twist: 0, turn: 0, aRx: -1.1, aLx: -1.1, aRz: 0.9, aLz: 0.9 },
  },
  rascasse: {
    idle: { aLz: 0.8, aRz: 0.8, aLx: 0, aRx: 0, tip: 0.05, turn: 0.1, roll: 0.03 },
    happy: { aLz: 2.0, aRz: 2.0 },
    angry: { aLz: 1.1, aRz: 1.1, lean: 0.1 },
    attack: { aLz: 1.8, aRz: 1.8, lean: 0.24, nod: -0.2, up: 0.35, twist: 0, turn: 0, legL: 0.4, legR: -0.4 },
  },
  heron: {
    idle: { aLz: 0.1, aRz: 0.1, aLx: 0.12, aRx: 0.12, tip: 0.12, turn: 0.2, roll: 0.02 },
    happy: { aLz: 1.9, aRz: 1.9 },
    angry: { aLz: 0.5, aRz: 0.5, lean: 0.12 },
    attack: { aLz: 1.9, aRz: 1.9, aLx: 0.4, aRx: 0.4, lean: 0.4, nod: -0.3, twist: 0, turn: 0, up: 0.5, legL: -0.7, legR: -0.9 }, // prettier-ignore
  },
  griffin: MET_OWN.griffin,
};
export const BOSS_DANCE = {
  tiger: ZOO_DANCE.tiger,

  // the dance of the summer night: three steps, hands above the head, hands to the side, and round with the light behind it
  fox(b, p, o) {
    if (b < 6) {
      const s = b < 3 ? 1 : -1,
        q = b % 3,
        k = bump(q, 0, 3);
      arms(p, s, -0.5, 1.2 + 1.3 * k, -0.2, 0.5);
      arms(p, -s, -0.5, 1.0 + 0.5 * k, -0.2, 1.0 * k);
      o.aside = s * 0.6 * k;
      o.up = abs(wave(b, 2)) * 0.1;
      p[I.roll] = -s * 0.12 * k;
      p[I.tip] = s * 0.18 * k;
      p[I.legL] = s * 0.4 * wave(q, 3);
      p[I.legR] = -s * 0.4 * wave(q, 3);
      o.face = 'smug';
    } else {
      const k = hold(b, 6, 2, 0.5);
      arms(p, 1, -0.5, 1.2 + k, -0.2, 0.5);
      arms(p, -1, -0.5, 1.0 + k, -0.2, 0.3);
      o.yaw = ease(b, 6.1, 1.6) * PI * 2;
      o.up = bump(b, 6.1, 1.6) * 0.3;
      p[I.mouth] = 0.7 * k;
      o.face = 'happy';
    }
    p[I.tail] = 0.4;
  },
  // digs for something, throws the earth over its shoulder, and holds up what it has found: nothing. It does not mind
  xolo(b, p, o) {
    if (b < 4) {
      const w = wave(b, 0.5),
        k = hold(b, 0, 4, 0.5);
      p[I.lean] = 0.4 * k;
      p[I.nod] = 0.16 * k;
      arms(p, 1, -0.7 + w * 0.6 * k, 0.4, -0.6, 0);
      arms(p, -1, -0.7 - w * 0.6 * k, 0.4, -0.6, 0);
      p[I.legL] = 0.3 * k;
      p[I.legR] = -0.3 * k;
      o.aside = -0.4 * k;
      o.up = abs(w) * 0.06 * k;
      o.face = 'happy';
    } else {
      const k = hold(b, 4, 4, 0.5),
        s = wave(b, 2);
      arms(p, 1, -0.6, 0.4 + 2.0 * k, -0.3, 0.4 * k);
      arms(p, -1, -0.6, 0.4 + 1.7 * k, -0.3, 0.4 * k);
      p[I.roll] = 0.16 * s * k;
      p[I.tip] = -0.2 * s * k;
      p[I.nod] = -0.16 * k;
      o.up = abs(wave(b, 2)) * 0.5 * k;
      o.squash = bump(b, 3.8, 0.4) * 0.1;
      p[I.mouth] = k;
      o.face = b < 5 ? 'wide' : 'happy';
    }
    p[I.tail] = 0.7;
  },
  // a good long stretch, two leaps, and then a shake so that everybody hears the keys
  cougar(b, p, o) {
    if (b < 3) {
      const k = hold(b, 0, 3, 0.8);
      p[I.lean] = 0.42 * k;
      p[I.nod] = -0.3 * k;
      arms(p, 1, -0.3 - 1.5 * k, 0.24 + 0.16 * k, -0.3 * k, 0);
      arms(p, -1, -0.3 - 1.5 * k, 0.24 + 0.16 * k, -0.3 * k, 0);
      o.squash = 0.07 * k;
      p[I.tail] = 0.8 * k;
      o.face = 'smug';
    } else if (b < 6) {
      const s = b < 4.5 ? 1 : -1,
        q = (b - 3) % 1.5,
        k = bump(q, 0.2, 1.1);
      o.up = 0.62 * k;
      o.aside = s * 0.5 * bump(q, 0, 1.5);
      o.squash = bump(q, 0, 0.26) * 0.12 + bump(q, 1.26, 0.24) * 0.12;
      p[I.lean] = 0.24 * k;
      p[I.roll] = -s * 0.14 * k;
      p[I.legL] = 0.6 * k;
      p[I.legR] = 0.45 * k;
      arms(p, 1, -1.5 * k, 0.45, -0.5, 0);
      arms(p, -1, -1.5 * k, 0.45, -0.5, 0);
      p[I.mouth] = 0.6 * k;
      o.face = 'wide';
    } else {
      const k = hold(b, 6, 2, 0.4),
        w = wave(b, 0.5);
      p[I.tip] = 0.2 * w * k;
      p[I.twist] = 0.16 * w * k;
      p[I.nod] = -0.14 * k;
      arms(p, 1, -0.3, 0.4 + 1.5 * k, -0.2, 0.5 * k);
      arms(p, -1, -0.3, 0.4 + 1.5 * k, -0.2, 0.5 * k);
      o.up = abs(wave(b, 1)) * 0.12 * k;
      p[I.mouth] = 0.8 * k;
      p[I.tail] = 0.5;
      o.face = 'happy';
    }
  },
  // one wave after the other, and on the last of them all the way in
  garibaldi(b, p, o) {
    const f = wave(b, 0.5) * 0.3;
    if (b < 5) {
      const k = hold(b, 0, 5, 0.6),
        w = wave(b, 2.5);
      arms(p, 1, 0.1, 1.2 + f + w * 0.5 * k, 0, 0);
      arms(p, -1, 0.1, 1.2 + f - w * 0.5 * k, 0, 0);
      p[I.roll] = -w * 0.34 * k;
      p[I.lean] = 0.14 * k;
      p[I.twist] = 0.35 * k;
      o.aside = w * 0.8 * k;
      o.up = 0.2 * k + 0.24 * abs(wave(b, 2.5)) * k;
      o.face = 'smug';
    } else {
      const k = ease(b, 5.1, 1.9);
      arms(p, 1, 0.1, 1.2 + f, 0, 0);
      arms(p, -1, 0.1, 1.2 + f, 0, 0);
      o.flip = -k * PI * 2;
      o.up = bump(b, 5, 2.1) * 1.3;
      p[I.mouth] = hold(b, 5.2, 2.6);
      o.face = b < 7 ? 'wide' : 'happy';
    }
    p[I.legL] = p[I.legR] = 0.2 + wave(b, 1) * 0.3;
    p[I.tail] = 0.7;
  },
  // sits up straight, looks left, looks right: all sheep are here. Then it lies on its back in front of everybody
  kangal(b, p, o) {
    if (b < 4) {
      const k = hold(b, 0, 2, 0.5) - hold(b, 2, 2, 0.5);
      p[I.turn] = 0.6 * k;
      p[I.nod] = -0.08;
      p[I.lean] = -0.06;
      arms(p, 1, -0.2, 0.4, -0.2, -0.2);
      arms(p, -1, -0.2, 0.4, -0.2, -0.2);
      o.face = 'smug';
    } else {
      const k = hold(b, 4, 4, 0.7),
        w = wave(b, 0.5);
      // down on its back, all fours in the air. It looks up at you over its own belly
      o.flip = -1.15 * k;
      p[I.lean] = -0.06 * (1 - k);
      p[I.nod] = -0.08 + 0.72 * k;
      p[I.roll] = wave(b, 2) * 0.22 * k;
      p[I.legL] = -(0.9 + w * 0.3) * k;
      p[I.legR] = -(0.9 - w * 0.3) * k;
      arms(p, 1, -0.2 - (0.8 + w * 0.2) * k, 0.4 + 0.7 * k, -0.2 - 0.5 * k, -0.2 + 0.5 * k);
      arms(p, -1, -0.2 - (0.8 - w * 0.2) * k, 0.4 + 0.7 * k, -0.2 - 0.5 * k, -0.2 + 0.5 * k);
      o.up = -0.62 * k + bump(b, 4, 0.7) * 0.2;
      p[I.mouth] = k;
      o.face = 'happy';
    }
    p[I.tail] = b < 4 ? 0.2 : 0.9;
  },
  // climbs, one leg after the other, stands on the top, and calls. The mountain answers
  elk(b, p, o) {
    if (b < 4) {
      const w = wave(b, 1),
        k = hold(b, 0, 4.4, 0.4);
      p[I.legL] = w * 0.8 * k;
      p[I.legR] = -w * 0.8 * k;
      arms(p, 1, -0.2 - w * 0.6 * k, 0.3, -0.3, 0);
      arms(p, -1, -0.2 + w * 0.6 * k, 0.3, -0.3, 0);
      p[I.lean] = 0.12 * k;
      p[I.twist] = 0.5 * k;
      o.aside = -0.7 * bump(b, 0, 8);
      o.up = 0.5 * ease(b, 0, 4) + abs(w) * 0.08 * k;
      o.face = 'smug';
    } else {
      const k = hold(b, 4.4, 3, 0.6);
      o.up = 0.5 * (1 - ease(b, 7, 0.9));
      o.aside = -0.7 * bump(b, 0, 8);
      p[I.nod] = -0.4 * k;
      p[I.lean] = -0.12 * k + 0.12 * (1 - ease(b, 4, 0.4));
      p[I.twist] = 0.5 * (1 - ease(b, 4, 0.4));
      arms(p, 1, -0.2, 0.3 + 0.9 * k, -0.3, 0.3 * k);
      arms(p, -1, -0.2, 0.3 + 0.9 * k, -0.3, 0.3 * k);
      p[I.mouth] = k;
      o.face = 'happy';
    }
  },
  // pours the tea: from behind the back, over the shoulder, from very high up. Not one drop beside the cup
  pheasant(b, p, o) {
    if (b < 3) {
      const k = ease(b, 0.2, 1);
      arms(p, 1, 0.2 + 0.4 * k, 0.4 + 2.1 * k, 0, 0);
      arms(p, -1, -0.5 - 0.5 * k, 0.3 + 0.1 * k, 0, 0);
      p[I.twist] = 0.5 * k;
      p[I.roll] = -0.24 * k;
      p[I.tip] = 0.24 * k;
      p[I.nod] = 0.1 * k;
      o.face = 'smug';
    } else if (b < 5.4) {
      const k = 1 - ease(b, 3, 0.9);
      arms(p, 1, 0.2 + 0.4 * k, 1.3 + 1.2 * k, 0, 0);
      arms(p, -1, -0.5 - 0.5 * k, 1.3 - 0.9 * k, 0, 0);
      p[I.twist] = 0.5 * k;
      p[I.roll] = -0.24 * k;
      p[I.tip] = 0.24 * k;
      p[I.nod] = 0.1 * k;
      o.yaw = ease(b, 3.2, 2) * PI * 2;
      o.up = bump(b, 3.2, 2) * 0.4;
      o.face = 'smug';
    } else {
      // and a bow
      const k = hold(b, 5.6, 1.8, 0.6),
        q = 1 - ease(b, 7, 0.9);
      arms(p, 1, 0.2 + 0.3 * k, 0.4 + 0.9 * q, 0, 0);
      arms(p, -1, -0.5 + 1.0 * k, 0.3 + 1.0 * q, 0, 0);
      p[I.lean] = 0.36 * k;
      p[I.nod] = 0.14 * k;
      p[I.mouth] = b > 7 ? 0.5 * bump(b, 7, 1) : 0;
      o.face = 'happy';
    }
    p[I.tail] = 0.3;
  },
  // rows home: long, slow strokes, first the one side, then the other. There is time
  crocodile(b, p, o) {
    const s = b < 4 ? 1 : -1,
      q = b % 4,
      k = hold(q, 0, 4, 0.7),
      w = wave(q, 2);
    arms(p, s, -0.9 + w * 0.5 * k, 0.4 + 0.5 * k, -0.6, 0.1 * k);
    arms(p, -s, -0.9 + w * 0.5 * k, 0.4 + 0.1 * k, -0.6, -0.8 * k);
    p[I.twist] = s * (0.3 + 0.16 * w) * k;
    p[I.lean] = (0.08 - 0.1 * w) * k;
    p[I.roll] = -s * 0.1 * k;
    p[I.nod] = -0.08 * k;
    o.aside = s * 0.6 * bump(q, 0, 4);
    o.up = 0.05 * k * (1 + w);
    p[I.mouth] = b > 6 ? 0.8 * hold(b, 6, 2) : 0;
    p[I.tail] = 0.25;
    o.face = b > 6 ? 'happy' : 'smug';
  },
  // calls out what there is today, to the left, to the right, and everything else as well
  rascasse(b, p, o) {
    const f = wave(b, 0.25) * 0.16;
    if (b < 5) {
      const s = floor(b / 1.25) % 2 ? 1 : -1,
        q = (b % 1.25) / 1.25,
        k = hold(q, 0, 1, 0.3);
      arms(p, s, -0.2, 0.9 + 1.5 * k + f, 0, 0);
      arms(p, -s, -0.2, 0.9 - 0.2 * k + f, 0, 0);
      p[I.twist] = s * 0.5 * k;
      p[I.roll] = -s * 0.14 * k;
      p[I.lean] = 0.1 * k;
      p[I.mouth] = k * (0.8 + f);
      o.aside = s * 0.3 * k;
      o.up = bump(q, 0, 0.6) * 0.16;
      o.face = 'happy';
    } else {
      const k = hold(b, 5, 3, 0.5),
        w = wave(b, 0.75);
      arms(p, 1, -0.2, 0.9 + 1.3 * k + f, 0, 0);
      arms(p, -1, -0.2, 0.9 + 1.3 * k + f, 0, 0);
      p[I.legL] = w * 0.6 * k;
      p[I.legR] = -w * 0.6 * k;
      p[I.nod] = -0.16 * k;
      p[I.roll] = w * 0.12 * k;
      o.yaw = ease(b, 5.2, 2.4) * PI * 2;
      o.up = abs(w) * 0.34 * k;
      p[I.mouth] = k;
      o.face = 'wide';
    }
    p[I.tail] = 0.6;
  },
  // stands on one leg. Stands on one leg. Stands on one leg. And then it flies, once, round the lake
  heron(b, p, o) {
    if (b < 4.4) {
      const k = hold(b, 0, 4.4, 0.7);
      p[I.legL] = -1.3 * k;
      p[I.roll] = 0.05 * k + 0.02 * wave(b, 2.2) * k;
      p[I.tip] = 0.16 * k - 0.4 * hold(b, 2.2, 1.6, 0.5);
      arms(p, 1, 0.1, 0.16, 0, 0);
      arms(p, -1, 0.1, 0.16, 0, 0);
      o.face = b > 1 && b < 1.5 ? 'happy' : 'smug';
    } else {
      const k = hold(b, 4.4, 3.6, 0.7),
        f = wave(b, 0.9);
      arms(p, 1, 0.1 + 0.2 * k, 0.16 + (1.6 + f * 0.55) * k, 0, 0);
      arms(p, -1, 0.1 + 0.2 * k, 0.16 + (1.6 + f * 0.55) * k, 0, 0);
      p[I.lean] = 0.3 * k;
      p[I.nod] = -0.22 * k;
      p[I.legL] = p[I.legR] = 0.9 * k;
      o.yaw = ease(b, 4.6, 3.1) * PI * 2;
      o.aside = 0.7 * sin(ease(b, 4.6, 3.1) * PI * 2);
      o.up = (0.8 - f * 0.14) * k;
      p[I.mouth] = 0.6 * k;
      o.face = 'happy';
    }
  },
  // the museum
  griffin: MET_DANCE.griffin,
};
