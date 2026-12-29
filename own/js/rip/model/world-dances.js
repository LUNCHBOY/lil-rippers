// How those of the five new places stand, and how they celebrate. The same rules as in dances.js: 8 beats, a clean loop of 4 s
import { ZOO_OWN, ZOO_DANCE } from './zoo.js';
import { I, wave, bump, ease, arms } from './poses.js';
import { MET_OWN, MET_DANCE } from './met-dances.js';
const { abs, floor, max, PI } = Math;
export const WORLD_OWN = {
  redpanda: ZOO_OWN.redpanda,
  giraffe: ZOO_OWN.giraffe,

  marmot: {
    idle: { aLz: 0.24, aRz: 0.24, aLx: -0.7, aRx: -0.7, fLz: -0.55, fRz: -0.55, fLx: -0.5, fRx: -0.5, roll: 0.02, tip: -0.06, turn: 0.2 }, // prettier-ignore
    attack: { aRx: -1.4, aLx: -1.4, aRz: 0.5, aLz: 0.5, twist: 0.1, turn: 0, lean: 0.36, nod: -0.32, up: 0.3 },
  },
  macaque: {
    idle: { aLz: 0.3, aRz: 1.7, aLx: -0.1, aRx: -0.3, fLx: -0.3, fRz: 1.5, fRx: 0, tip: 0.2, turn: -0.12, roll: 0.03 },
    happy: { aLz: 2.0, aRz: 2.0 },
    attack: { aRx: -1.7, aLx: -1.2, aRz: 0.6, aLz: 0.8, twist: 0.14, turn: -0.1, lean: 0.34, up: 0.4 },
  },
  panda: {
    idle: { aLz: 0.26, aRz: 0.26, aLx: -0.4, aRx: -0.4, fLz: -0.6, fRz: -0.6, fLx: -0.5, fRx: -0.5, roll: 0.03, tip: 0.08, turn: 0.05 }, // prettier-ignore
    happy: { aLz: 1.7, aRz: 1.7, fLz: 0.5, fRz: 0.5 },
    angry: { aLz: 0.5, aRz: 0.5, lean: 0.1, fat: 0.03 },
    attack: { aRx: -1.4, aLx: -1.4, aRz: 0.5, aLz: 0.5, twist: 0, turn: 0, lean: 0.3, nod: -0.26, legL: 0.3, legR: -0.4 },
  },
  hippo: {
    idle: { aLz: 0.4, aRz: 0.4, aLx: -0.2, aRx: -0.2, fLz: -0.4, fRz: -0.4, fRx: -0.3, fLx: -0.3, roll: 0.03, tip: -0.05, turn: 0.06 }, // prettier-ignore
    happy: { aLz: 1.8, aRz: 1.8, fLz: 0.4, fRz: 0.4, nod: -0.24 },
    angry: { aLz: 0.6, aRz: 0.6, lean: 0.12, nod: 0 },
    attack: { aRx: -0.9, aLx: -0.9, aRz: 1.0, aLz: 1.0, twist: 0, turn: 0, lean: 0.26, nod: -0.36, up: 0.15, legL: 0.3, legR: -0.3 }, // prettier-ignore
  },
  elephant: {
    idle: { aLz: 0.2, aRz: 0.2, aLx: -0.05, aRx: -0.05, fRz: 0, fLx: -0.1, fRx: -0.1, tip: 0.06, turn: 0.1, roll: 0.05 },
    happy: { aLz: 1.5, aRz: 1.5, nod: -0.26 },
    attack: { aRx: -1.5, aLx: -1.2, aRz: 0.3, aLz: 0.4, twist: 0.1, turn: 0, lean: 0.3, nod: -0.36, legL: 0.5, legR: -0.5 }, // prettier-ignore
  },
  cicada: {
    idle: { aLz: 0.6, aRz: 0.6, aLx: -0.4, aRx: -0.4, fLz: -1.2, fRz: -1.2, fLx: -0.4, fRx: -0.4, tip: 0.08, roll: 0.03, turn: 0.08 }, // prettier-ignore
    happy: { aLz: 1.7, aRz: 1.7 },
    attack: { aRx: -1.5, aLx: -1.5, aRz: 0.5, aLz: 0.5, twist: 0, turn: 0, lean: 0.36, nod: -0.32, up: 0.45, legL: 0.5, legR: 0.7 }, // prettier-ignore
  },
  sardine: {
    // chin up, chest out, both fins on what would be its hips
    idle: { aLz: 0.5, aRz: 0.5, aLx: 0.12, aRx: 0.12, nod: -0.1, lean: -0.06, tip: 0.05, turn: 0.16, roll: 0.02 },
    happy: { aLz: 1.9, aRz: 1.9 },
    angry: { aLz: 0.9, aRz: 0.9, lean: 0.08, fat: 0.03 },
    attack: { aLz: 1.5, aRz: 1.5, aLx: 0.4, aRx: 0.4, twist: 0, turn: 0, lean: 0.46, nod: -0.4, up: 0.4, legL: 0.5, legR: 0.5 }, // prettier-ignore
  },
  otter: {
    idle: { aLz: 0.28, aRz: 0.28, aLx: -0.85, aRx: -0.85, fLz: -0.8, fRz: -0.8, fLx: -0.35, fRx: -0.35, tip: 0.12, roll: 0.03, turn: 0.06 }, // prettier-ignore
    attack: { aRx: -1.7, aLx: -1.7, aRz: 0.4, aLz: 0.4, twist: 0, turn: 0, lean: 0.46, nod: -0.4, up: 0.35, legL: 0.6, legR: 0.8 }, // prettier-ignore
  },
  orca: {
    idle: { aLz: 0.55, aRz: 0.55, aLx: 0, aRx: 0, tip: -0.06, turn: 0.1, roll: 0.06 },
    happy: { aLz: 1.7, aRz: 1.7 },
    angry: { aLz: 0.8, aRz: 0.8, lean: 0.1 },
    attack: { aLz: 1.3, aRz: 1.3, aLx: 0.3, aRx: 0.3, twist: 0, turn: 0, lean: 0.4, nod: -0.36, up: 0.55, legL: 0, legR: 0 },
  },
  faience: MET_OWN.faience,
  unicorn: MET_OWN.unicorn,
};
/** both the same */
const pair = (p, x, z, fx = 0, fz = 0) => (arms(p, 1, x, z, fx, fz), arms(p, -1, x, z, fx, fz));
export const WORLD_DANCE = {
  redpanda: ZOO_DANCE.redpanda,
  giraffe: ZOO_DANCE.giraffe,

  // stands guard: left? right? Whistles so that the whole valley hears it. All well. So it lies down on its side in the sun
  marmot(b, p, o) {
    if (b < 2) {
      p[I.turn] = b < 1 ? 0.75 : -0.75;
      o.up = bump(b, 0, 0.4) * 0.12 + bump(b, 1, 0.4) * 0.12;
      pair(p, -0.6, 0.24, -0.7, -0.5);
      o.squash = -0.04;
      o.face = 'wide';
    } else if (b < 4) {
      const k = bump(b, 2, 0.9) + bump(b, 3, 0.9);
      o.up = k * 0.42;
      o.squash = -k * 0.06;
      p[I.nod] = -0.3 * k;
      p[I.mouth] = k > 0.2 ? 1 : 0;
      pair(p, -1.1, 0.7 + k * 0.4, -1.5, -0.5);
      o.face = 'wide';
    } else {
      const k = ease(b, 4.1, 0.6) - ease(b, 7.2, 0.6);
      o.roll = -k * 1.3;
      o.up = -k * 0.34 + bump(b, 4.0, 0.7) * 0.3 + bump(b, 7.15, 0.6) * 0.3;
      o.squash = bump(b, 4.65, 0.35) * 0.1;
      p[I.tip] = k * 0.75;
      arms(p, 1, -0.3, 0.3 + k * 2.2, -0.3, k * 0.7);
      arms(p, -1, -0.5, 0.35, -0.4, -0.4 * k);
      p[I.legL] = k * wave(b, 1) * 0.3;
      o.face = b > 4.8 && b < 7.2 ? 'happy' : 'smug';
    }
    p[I.tail] = 0.3;
  },
  // a wheel there, a wheel back, and then its nose nearly in the lens: what is that?
  macaque(b, p, o) {
    if (b < 4.4) {
      const k = b < 2.2 ? ease(b, 0.2, 1.7) : 1 - ease(b, 2.5, 1.7);
      o.roll = -k * PI * 2;
      o.aside = (k * 2 - 1) * 0.8 * ease(b, 0, 0.3) * (1 - ease(b, 4.1, 0.3));
      o.up = bump(k, 0, 1) * 0.35;
      pair(p, 0, 2.3, 0, 0.2);
      p[I.legL] = p[I.legR] = 0.2;
      p[I.mouth] = 0.9;
      o.face = 'happy';
    } else {
      const k = ease(b, 4.6, 0.7) - ease(b, 7.4, 0.6),
        s = floor(b * 1.0) % 2 ? 1 : -1;
      p[I.lean] = 0.34 * k;
      p[I.nod] = -0.36 * k;
      p[I.ahead] = 0.6 * k;
      p[I.tip] = s * 0.34 * k;
      p[I.turn] = s * 0.14 * k;
      arms(p, 1, -0.9 * k, 0.5, -1.2 * k, 0);
      arms(p, -1, -0.2, 0.3 + 1.4 * k, 0, 1.5 * k);
      o.face = 'wide';
    }
  },
  // stands on its hands, without hurry, and stays there for a while. Then sits down with a thump, and that is enough for today
  panda(b, p, o) {
    if (b < 5.2) {
      const k = ease(b, 0.4, 1.3) - ease(b, 3.8, 1.2);
      o.flip = k * PI;
      o.yaw = k * PI;
      o.up = k * 0.42;
      pair(p, -0.2, 0.3 + k * 2.4, 0, k * 0.1);
      p[I.legL] = k * wave(b, 1) * 0.6;
      p[I.legR] = -k * wave(b, 1) * 0.6;
      p[I.roll] = k * wave(b, 2) * 0.07;
      o.face = k > 0.4 ? 'smug' : 'happy';
    } else {
      const k = ease(b, 5.2, 0.35) - ease(b, 7.4, 0.5),
        pat = abs(wave(b, 1));
      p[I.legL] = p[I.legR] = -1.35 * k;
      o.up = -0.36 * k;
      o.squash = bump(b, 5.45, 0.45) * 0.16;
      p[I.lean] = -0.08 * k;
      pair(p, -0.5, 0.5 + pat * 0.4, -0.5, -0.8);
      p[I.fat] = bump(b, 5.5, 0.7) * 0.05;
      p[I.tip] = wave(b, 2) * 0.12;
      o.face = 'happy';
    }
  },
  // weighs nothing at all, as it does in the river: on tiptoe, once round, once more. Then the yawn, all of it
  hippo(b, p, o) {
    if (b < 5) {
      const up = ease(b, 0.1, 0.7) - ease(b, 4.4, 0.5);
      o.yaw = ease(b, 0.9, 3.2) * PI * 4;
      o.up = up * 0.3 + abs(wave(b, 1)) * 0.07;
      o.squash = -up * 0.07;
      o.aside = wave(b, 5) * 0.3 * up;
      pair(p, -0.2, 0.5 + up * 1.9, 0, up * 0.7);
      p[I.legR] = -up * 0.5;
      p[I.nod] = -0.12;
      p[I.roll] = wave(b, 2.5) * 0.06;
      o.face = 'happy';
    } else {
      const k = ease(b, 5.2, 0.8) - ease(b, 7.3, 0.5);
      o.squash = bump(b, 4.9, 0.4) * 0.16;
      p[I.mouth] = k;
      p[I.nod] = -0.42 * k;
      p[I.lean] = 0.12 * k;
      pair(p, 0.1, 0.5 + k * 1.2, 0, k * 0.5);
      p[I.roll] = wave(b, 0.25) * 0.02 * k;
      o.face = k > 0.5 ? 'happy' : 'smug';
    }
    p[I.tail] = 0.4;
  },
  // sways from foot to foot, throws its trunk up for a shower, and shakes itself until all the others are wet too
  elephant(b, p, o) {
    if (b < 4) {
      const w = wave(b, 2);
      p[I.roll] = w * 0.16;
      p[I.tip] = -w * 0.24;
      p[I.turn] = w * 0.2;
      o.aside = -w * 0.25;
      o.up = abs(wave(b, 2)) * 0.12;
      p[I.legL] = w > 0 ? -w * 0.5 : 0;
      p[I.legR] = w < 0 ? w * 0.5 : 0;
      arms(p, 1, w * 0.4, 0.3, -0.2, 0);
      arms(p, -1, -w * 0.4, 0.3, -0.2, 0);
      o.face = 'smug';
    } else if (b < 5.8) {
      const k = ease(b, 4, 0.5) - ease(b, 5.4, 0.4);
      p[I.nod] = -0.62 * k;
      p[I.lean] = -0.1 * k;
      p[I.mouth] = k;
      pair(p, -0.2, 0.3 + k * 1.4, 0, 0.4 * k);
      o.up = bump(b, 4, 0.7) * 0.3;
      o.face = 'happy';
    } else {
      const k = 1 - ease(b, 7.2, 0.6),
        w = wave(b, 0.34) * k;
      p[I.turn] = w * 0.5;
      p[I.roll] = -w * 0.12;
      p[I.tip] = w * 0.16;
      p[I.twist] = -w * 0.24;
      pair(p, -0.1, 0.3 + k * 0.5, 0, 0.2);
      p[I.mouth] = k * 0.9;
      o.face = 'happy';
    }
    p[I.tail] = 0.5;
  },
  // begins to sing, louder, all of it hums ... stops: was that too loud? No? Then with everything it has
  cicada(b, p, o) {
    const buzz = wave(b, 0.16);
    if (b < 3.4) {
      const k = ease(b, 0.1, 3);
      p[I.fat] = k * 0.05 + buzz * 0.02 * k;
      p[I.wing] = k * (0.7 + buzz * 0.7);
      p[I.roll] = buzz * 0.03 * k;
      p[I.nod] = -0.2 * k;
      p[I.mouth] = k;
      pair(p, -0.5, 0.4 + k * 0.7, -0.5, -0.9);
      o.up = k * 0.1;
      o.face = 'happy';
    } else if (b < 5) {
      p[I.turn] = b < 4.2 ? 0.7 : -0.7;
      pair(p, -1.0, 0.3, -1.5, -0.6);
      p[I.nod] = 0.06;
      o.squash = bump(b, 3.4, 0.5) * 0.1;
      o.face = 'wide';
    } else {
      const k = ease(b, 5, 0.4) - ease(b, 7.5, 0.5);
      p[I.wing] = k * (1 + buzz);
      p[I.fat] = k * (0.06 + buzz * 0.03);
      o.up = k * (0.5 + 0.12 * wave(b, 1));
      p[I.roll] = wave(b, 1) * 0.16 * k;
      p[I.nod] = -0.24 * k;
      p[I.mouth] = k;
      pair(p, -0.2, 0.5 + 1.7 * k, 0, 0.3);
      o.face = 'happy';
    }
  },
  // and then, my friends, it was THIS big. Bigger. And nothing got past it: not there, not there either
  sardine(b, p, o) {
    if (b < 4.2) {
      const i = floor(b / 1.4),
        q = (b % 1.4) / 1.4,
        k = (i + ease(q, 0, 0.45)) / 3;
      pair(p, -0.5 + k * 0.5, 0.4 + k * 1.25);
      p[I.fat] = k * 0.12;
      o.up = bump(q, 0, 0.45) * (0.2 + i * 0.16);
      p[I.nod] = -0.14 - k * 0.12;
      p[I.tip] = i % 2 ? 0.14 : -0.14;
      p[I.mouth] = q < 0.6 ? 0.9 : 0;
      o.face = q < 0.6 ? 'attack' : 'smug';
    } else if (b < 6.8) {
      // the harbour is shut
      const at = [0.75, -0.75][floor((b - 4.2) / 1.3)] ?? 0,
        q = (b - 4.2) % 1.3;
      o.aside = at * ease(q, 0, 0.35);
      p[I.roll] = -at * bump(q, 0, 0.5) * 0.4;
      pair(p, 0, 1.6);
      p[I.fat] = 0.1;
      p[I.turn] = wave(q, 0.6) * 0.3 * (q > 0.4 ? 1 : 0);
      p[I.tip] = 0.05;
      o.squash = bump(q, 0.3, 0.3) * 0.1;
      o.face = 'smug';
    } else {
      p[I.lean] = bump(b, 6.9, 0.9) * 0.4;
      pair(p, 0.2, 0.6 + bump(b, 6.9, 0.9) * 0.6);
      o.face = 'happy';
    }
  },
  // floats by on its side with the star on its belly, floats back because it was so good, and shows it to everybody
  otter(b, p, o) {
    if (b < 5) {
      const i = b < 2.5 ? 0 : 1,
        q = (b % 2.5) / 2.5,
        s = i ? -1 : 1,
        k = ease(q, 0.02, 0.2) - ease(q, 0.8, 0.18);
      o.roll = -s * k * 1.4;
      p[I.tip] = s * k * 0.6;
      o.aside = s * (-0.95 + 1.9 * ease(q, 0.16, 0.7)) * ease(b, 0, 0.4) * (1 - ease(b, 4.6, 0.4));
      o.up = -k * 0.38 + k * wave(b, 0.8) * 0.05 + bump(q, 0.02, 0.2) * 0.4 + bump(q, 0.8, 0.18) * 0.4;
      pair(p, -0.85, 0.28, -0.35, -0.8);
      p[I.legL] = k * (0.4 + 0.3 * wave(b, 0.4));
      p[I.legR] = k * (0.4 - 0.3 * wave(b, 0.4));
      o.face = q > 0.24 && q < 0.8 ? 'happy' : 'wide';
    } else {
      const k = abs(wave(b, 1));
      o.up = k * 0.4;
      o.yaw = ease(b, 5.3, 1.4) * PI * 2;
      pair(p, -0.85, 0.28 + k * 0.1, -0.5, -0.8);
      p[I.tip] = wave(b, 2) * 0.2;
      p[I.mouth] = 1;
      o.face = 'happy';
    }
    p[I.tail] = 0.6;
  },
  // breathes in, goes down, and comes up all at once, turning, higher than one thought. Lands on its side. Then waves to the family
  orca(b, p, o) {
    if (b < 1.4) {
      const k = ease(b, 0, 1.2);
      o.squash = k * 0.16;
      p[I.fat] = k * 0.05;
      p[I.nod] = 0.16 * k;
      pair(p, 0.4 * k, 0.5);
      o.face = 'smug';
    } else if (b < 4.4) {
      const fly = bump(b, 1.4, 2),
        down = ease(b, 2.5, 0.8) - ease(b, 3.9, 0.5);
      o.up = fly * 1.45 - down * 0.2;
      o.yaw = ease(b, 1.5, 1.5) * PI * 2;
      o.roll = down * 1.25;
      o.squash = -fly * 0.1 + bump(b, 3.3, 0.45) * 0.2;
      p[I.tip] = -down * 0.5;
      arms(p, 1, 0, 0.6 + max(0, fly) * 1.3 + down * 0.9, 0, 0);
      arms(p, -1, 0, 0.6 + max(0, fly) * 1.3 * (1 - down) - down * 0.45, 0, 0);
      p[I.mouth] = b < 3.9 ? 1 : 0;
      o.face = b < 3.3 ? 'attack' : 'happy';
    } else {
      const k = ease(b, 4.6, 0.4) - ease(b, 7.4, 0.5);
      arms(p, 1, -0.2, 0.55 + k * (1.7 + wave(b, 0.7) * 0.35), 0, 0);
      arms(p, -1, 0, 0.55, 0, 0);
      p[I.roll] = 0.08 * k;
      p[I.tip] = -0.16 * k + wave(b, 1.4) * 0.06;
      p[I.mouth] = b < 6.6 && b > 4.8 ? 0.9 : 0;
      o.face = 'happy';
    }
  },
  // the museum
  faience: MET_DANCE.faience,
  unicorn: MET_DANCE.unicorn,
};
