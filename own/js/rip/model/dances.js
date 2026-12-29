// How each of the first eight stands, and how it celebrates
import { I, wave, bump, ease, arms } from './poses.js';
import { TOUR_OWN, TOUR_DANCE } from './tour-dances.js';
import { DEED_OWN, DEED_DANCE } from './deed-dances.js';
import { WORLD_OWN, WORLD_DANCE } from './world-dances.js';
import { BOSS_OWN, BOSS_DANCE } from './boss-dances.js';
import { SCHNAUZER } from './schnauzer.js';
import { over } from './new/index.js';
const { sin, abs, PI } = Math;
/** where one differs from the pose they all share (POSE in poses.js) */
export const OWN = {
  cat: { attack: { aRx: -2.0, aRz: 0.95, aLx: -1.0, aLz: 0.6, fLx: -0.9 } },
  crab: {
    idle: { aLz: 1.0, aRz: 1.0, aLx: -0.4, aRx: -0.4, fLz: 1.5, fRz: 1.5, fLx: 0, fRx: 0, roll: 0.03 },
    happy: { aLz: 1.7, aRz: 1.7, fLz: 1.2, fRz: 1.2 },
    angry: { aLz: 0.9, aRz: 0.9, aLx: -0.9, aRx: -0.9, fLz: 0.7, fRz: 0.7, fLx: -0.9, fRx: -0.9, lean: 0.1 },
    attack: { aRx: -1.5, aRz: 0.5, fRx: -0.2, aLx: -0.2, aLz: 1.5, fLz: 1.3, fLx: 0, twist: 0.3, lean: 0.12 },
  },
  gull: {
    idle: { aLz: 0.16, aRz: 0.16, aLx: 0.2, aRx: 0.2, tip: 0.12, turn: 0.3, roll: 0.03 },
    happy: { aLz: 2.3, aRz: 2.3 },
    angry: { aLz: 0.75, aRz: 0.75, aLx: 0.5, aRx: 0.5, lean: 0.34, nod: -0.1, mouth: 0.4 },
    attack: { aLz: 2.0, aRz: 2.0, aLx: 0.55, aRx: 0.55, lean: 0.5, nod: -0.42, twist: 0, turn: 0, up: 0.4, legL: -0.5, legR: -0.7 }, // prettier-ignore
  },
  puffer: {
    idle: { aLz: 1.0, aRz: 1.0, tip: 0, turn: 0 },
    happy: { aLz: 2.2, aRz: 2.2, fat: 0.05 },
    angry: { aLz: 1.0, aRz: 1.0, fat: 0.16, lean: 0.12 },
    attack: { aLz: 1.7, aRz: 1.7, fat: 0.34, twist: 0, turn: 0, lean: 0.08, up: 0.2 },
  },
  bulldog: {
    idle: { aLz: 0.42, aRz: 0.42, aRx: 0, fRz: -0.35, fLz: -0.35, fLx: -0.3, fRx: -0.3, roll: 0.02, turn: 0.05 },
    attack: { aRx: -1.55, aLx: 0.7, lean: 0.42, nod: -0.36, ahead: 0.45 },
  },
  moth: {
    idle: { aLz: 0.35, aRz: 0.35, aRx: -0.5, aLx: -0.5, fRz: -1.2, fLz: -1.2, tip: 0.14 },
    happy: { up: 0.35 },
    angry: { aLz: 0.5, aRz: 0.5, mouth: 0.4 },
    attack: { up: 0.55, aLz: 1.4, aRz: 1.4, aRx: -0.6, aLx: -0.6, twist: 0, turn: 0, legL: 0.5, legR: 0.8 },
  },
  chili: {
    idle: { roll: 0.1, tip: -0.14 },
    happy: { aLz: 1.7, aRz: 1.7 },
    attack: { aRx: -1.6, aRz: 0.35, lean: 0.24, nod: -0.2 },
  },
  octopus: {
    idle: { aLz: 0.7, aRz: 0.7, aRx: -0.4, aLx: -0.4, fLz: 0.9, fRz: 0.9, fRx: 0, fLx: 0, roll: 0.04 },
    happy: { aLz: 1.9, aRz: 1.9, fLz: 0.6, fRz: 0.6 },
    angry: { aLz: 1.0, aRz: 1.0, fLz: 0.7, fRz: 0.7, fLx: -0.4, fRx: -0.4 },
    attack: { aRx: -0.9, aRz: 1.35, fRx: -0.35, aLx: -0.9, aLz: 1.5, fLz: 0.6, lean: 0.2 },
  },
};
export const DANCE = {
  // too cool for this: snaps its paws from side to side, one spin on its toes, and strikes the pose
  cat(b, p, o) {
    if (b < 4) {
      const s = Math.floor(b) % 2 ? 1 : -1;
      arms(p, s, -0.5, 1.5, -0.2, 1.1);
      arms(p, -s, 0.1, 0.8, -0.2, -1.6);
      p[I.roll] = -s * 0.16;
      p[I.tip] = s * 0.2;
      o.aside = s * 0.16;
      o.squash = bump(b % 1, 0, 0.5) * 0.08;
      o.face = 'smug';
    } else if (b < 5.6) {
      arms(p, 1, -0.4, 2.6, 0, 0.2);
      arms(p, -1, -0.4, 2.6, 0, 0.2);
      o.yaw = ease(b, 4.1, 1.4) * PI * 4;
      o.up = bump(b, 4.1, 1.4) * 0.5;
      o.face = 'happy';
    } else {
      arms(p, 1, -1.1, 1.0, -0.2, 0.5); // points at you
      arms(p, -1, 0.15, 0.95, -0.2, -1.75);
      p[I.roll] = 0.14;
      p[I.tip] = -0.16;
      p[I.legL] = -0.25;
      p[I.mouth] = b > 6 ? 0.7 : 0;
      o.face = b > 6.8 && b < 7.4 ? 'happy' : 'smug';
    }
    p[I.tail] = 0.5;
  },
  // claws up, claws down, two steps to the left, two to the right
  crab(b, p, o) {
    const s = b < 4 ? 1 : -1,
      q = b % 1,
      up = Math.floor(b) % 2 ? 1 : -1;
    arms(p, up, -0.2, 2.1, 0, 0.75);
    arms(p, -up, -0.5, 0.9, 0, 1.6);
    p[I.fLz] += wave(b, 0.25) * 0.14;
    p[I.fRz] += wave(b, 0.25) * 0.14;
    o.aside = s * ((b % 4) / 4 - 0.5) * 1.3;
    o.up = abs(wave(b, 1)) * 0.22;
    p[I.roll] = up * 0.13;
    p[I.mouth] = 0.5 + 0.5 * abs(wave(b, 1));
    o.squash = q < 0.2 ? 0.1 : 0;
    o.face = 'happy';
  },
  // the bluebird hops from foot to foot and waves with one wing, then the other. Then head back, and it sings
  gull(b, p, o) {
    if (b < 4) {
      const s = Math.floor(b) % 2 ? 1 : -1;
      arms(p, s, 0.1, 2.1 + wave(b, 0.25) * 0.4, 0, 0);
      arms(p, -s, 0.3, 0.4, 0, 0);
      p[I.legL] = s * 0.35;
      p[I.legR] = -s * 0.35;
      p[I.roll] = -s * 0.14;
      p[I.tip] = s * 0.22;
      o.aside = s * 0.2;
      o.up = abs(wave(b, 1)) * 0.34;
      o.squash = b % 1 < 0.2 ? 0.1 : 0;
      o.face = 'happy';
    } else {
      const f = wave(b, 0.25);
      arms(p, 1, 0.1, 1.9 + f * 0.5, 0, 0);
      arms(p, -1, 0.1, 1.9 + f * 0.5, 0, 0);
      p[I.nod] = -0.4 + 0.1 * f;
      p[I.lean] = -0.1;
      p[I.roll] = wave(b, 2) * 0.12;
      p[I.mouth] = 0.8 + 0.35 * f;
      o.up = abs(wave(b, 1)) * 0.5;
      o.face = 'happy';
    }
  },
  // blows itself up, bigger with every beat, lets go, and shoots round in a circle like a balloon
  puffer(b, p, o) {
    const f = wave(b, 0.25) * 0.4;
    arms(p, 1, 0, 1.5 + f, 0, 0);
    arms(p, -1, 0, 1.5 + f, 0, 0);
    if (b < 4) {
      p[I.fat] = 0.1 + Math.floor(b) * 0.13;
      p[I.tip] = wave(b, 2) * 0.12;
      p[I.mouth] = b % 1 < 0.4 ? 0 : 0.9;
      o.squash = bump(b % 1, 0, 0.4) * 0.1;
      o.face = b > 3 ? 'attack' : 'idle';
    } else if (b < 7) {
      const k = ease(b, 4, 3);
      p[I.fat] = 0.45 - k * 0.5;
      p[I.mouth] = 1.1;
      o.yaw = k * PI * 6;
      o.aside = sin(k * PI * 4) * 1.0;
      o.up = sin(k * PI) * 1.3 + sin(k * PI * 6) * 0.2;
      p[I.roll] = sin(k * PI * 4) * 0.5;
      o.face = 'wide';
    } else {
      o.face = 'happy';
      p[I.mouth] = 0.7;
      o.up = bump(b, 7, 0.9) * 0.3;
    }
  },
  // shows one arm, shows the other, shows both, and jumps so that the table shakes
  bulldog(b, p, o) {
    if (b < 4) {
      const s = b < 2 ? 1 : -1,
        pump = abs(wave(b, 1)) * 0.25;
      arms(p, s, -0.2, 1.5, 0, 1.75 + pump);
      arms(p, -s, 0.1, 0.6, -0.3, -1.4);
      p[I.roll] = s * 0.1;
      p[I.turn] = s * 0.5;
      p[I.twist] = s * 0.25;
      o.squash = -pump * 0.15;
      o.face = 'smug';
    } else if (b < 6) {
      const pump = abs(wave(b, 1)) * 0.3;
      arms(p, 1, -0.2, 1.5, 0, 1.75 + pump);
      arms(p, -1, -0.2, 1.5, 0, 1.75 + pump);
      o.squash = -pump * 0.2;
      p[I.nod] = -0.14;
      p[I.mouth] = 0.8;
      o.face = 'attack';
    } else {
      arms(p, 1, -0.3, 2.0, 0, 0.6);
      arms(p, -1, -0.3, 2.0, 0, 0.6);
      o.up = bump(b, 6.3, 0.9) * 1.3;
      o.squash = b < 6.3 ? 0.2 * ease(b, 6, 0.3) : b > 7.2 ? 0.34 * (1 - ease(b, 7.2, 0.6)) : -0.1;
      p[I.mouth] = 0.9;
      o.face = 'happy';
    }
  },
  // too shy to look, then up into the air and a loop, and a bow
  moth(b, p, o) {
    if (b < 2) {
      arms(p, 1, -1.5, 0.25, -1.1, -0.7);
      arms(p, -1, -1.5, 0.25, -1.1, -0.7);
      p[I.roll] = wave(b, 1) * 0.09;
      p[I.nod] = 0.2;
      o.face = 'happy';
    } else if (b < 6) {
      const k = ease(b, 2.2, 3.6);
      arms(p, 1, -0.3, 1.7, 0, 0.3);
      arms(p, -1, -0.3, 1.7, 0, 0.3);
      o.up = sin(k * PI) * 1.7;
      o.aside = sin(k * PI * 2) * 0.7;
      o.flip = -ease(b, 2.8, 2) * PI * 2;
      p[I.wing] = 0.9;
      p[I.legL] = p[I.legR] = 0.5;
      o.face = b > 2.6 && b < 5 ? 'happy' : 'wide';
    } else {
      const k = bump(b, 6.2, 1.5);
      arms(p, 1, 0.3, 1.0, -0.4, -0.6);
      arms(p, -1, -0.9 * k, 0.7, -0.6, -1.2);
      p[I.lean] = k * 0.5;
      p[I.nod] = k * 0.2;
      o.face = 'happy';
    }
  },
  // disco: up there, down there, up there, down there, and once round with a kick
  chili(b, p, o) {
    if (b < 5) {
      const up = Math.floor(b) % 2 === 0;
      if (up) arms(p, -1, -0.5, 2.45, 0, 0.15);
      else arms(p, -1, -0.9, 0.05, -0.1, -0.75);
      arms(p, 1, 0.15, 0.95, -0.2, -1.75);
      p[I.roll] = up ? -0.18 : 0.12;
      p[I.tip] = up ? 0.16 : -0.1;
      p[I.legL] = up ? 0 : -0.35;
      o.aside = up ? -0.12 : 0.12;
      o.squash = bump(b % 1, 0, 0.45) * 0.09;
      p[I.mouth] = up ? 0.8 : 0;
      o.face = up ? 'attack' : 'smug';
    } else {
      arms(p, 1, -0.2, 1.5, 0, 0.1);
      arms(p, -1, -0.2, 1.5, 0, 0.1);
      o.yaw = ease(b, 5, 1.6) * PI * 2;
      p[I.legR] = -bump(b, 5.2, 2.4) * 1.3;
      p[I.lean] = -bump(b, 5.2, 2.4) * 0.2;
      o.up = bump(b, 5.1, 1.2) * 0.4;
      p[I.mouth] = 1;
      o.face = 'happy';
    }
  },
  // a wave goes through it from one arm to the other, then all of it bounces like a jelly
  octopus(b, p, o) {
    if (b < 5) {
      const w = (at) => wave(b, 1, at);
      arms(p, 1, -0.3, 1.5 + w(0) * 0.5, 0, 0.5 + w(0.2) * 0.8);
      arms(p, -1, -0.3, 1.5 + w(0.5) * 0.5, 0, 0.5 + w(0.7) * 0.8);
      p[I.roll] = w(0.1) * 0.16;
      p[I.tip] = w(0.3) * 0.16;
      p[I.mouth] = 0.9;
      o.aside = w(0.05) * 0.12;
      o.face = 'smug';
    } else {
      const j = abs(wave(b, 1.5, 5));
      arms(p, 1, -0.3, 2.2, 0, 0.5);
      arms(p, -1, -0.3, 2.2, 0, 0.5);
      o.up = j * 0.75;
      o.squash = 0.24 - j * 0.42;
      o.yaw = ease(b, 5, 2.8) * PI * 2;
      p[I.mouth] = 1;
      o.face = 'happy';
    }
  },
};
Object.assign(OWN, TOUR_OWN, DEED_OWN, WORLD_OWN, BOSS_OWN, { schnauzer: SCHNAUZER.own });
over(OWN, 'own');
Object.assign(DANCE, TOUR_DANCE, DEED_DANCE, WORLD_DANCE, BOSS_DANCE, { schnauzer: SCHNAUZER.dance });
over(DANCE, 'dance');
