// The light way of painting, for phones: the same picture with less of everything it is made from. A phone closes a page that takes too much memory.
// It is decided once, when the page is loaded: a finger instead of a mouse and a small screen, or what was chosen in Settings:
//   save.data.settings.picture    'auto' (or missing), 'light', 'full'. A new choice counts from the next load
//
//   EASY       true: the light way                 SIZE     numbers that depend on it, for whoever makes pictures
//   small(n)   a side of a picture that is made by itself: half of it on the light way
//   Pace       finds what this phone can keep up, see below
//   ease(r)    (render.js) from here on nothing beside the scene gets more than two samples, and drawings larger than a million points are halved
import { SAVE } from '../rip/edition.js';
import * as THREE from 'three';
export const chosen = () => {
  try {
    return JSON.parse((globalThis.window?.desktop?.saveStore || localStorage).getItem(SAVE))?.data?.settings?.picture;
  } catch {
    return null;
  }
};
/** clamp MSAA sample count against GPU capabilities.maxSamples */
export const clampSamples = (want, maxSamples) =>
  Math.max(0, Math.min(want | 0, Number.isFinite(maxSamples) ? maxSamples | 0 : want | 0));
/** clamp shadow map resolution against GPU capabilities.maxTextureSize */
export const clampShadow = (want, maxTex) => {
  const w = Math.max(1, want | 0);
  if (!Number.isFinite(maxTex) || maxTex <= 0) return w;
  const m = maxTex | 0;
  return m >= 512 ? Math.max(512, Math.min(w, m)) : Math.min(w, m);
};
/** want: what was chosen, coarse: a finger, side: the shorter side of the screen in points, desktop: never treat touch PCs as mobile */
export const decide = (want, coarse, side, desktop = false) =>
  want === 'light' ? true : want === 'full' ? false : !desktop && coarse && side < 900;
export const EASY =
  typeof window !== 'undefined' &&
  decide(
    chosen(),
    !!globalThis.matchMedia?.('(pointer:coarse)').matches,
    Math.min(globalThis.screen?.width, globalThis.screen?.height),
    !!globalThis.window?.desktop?.isDesktop,
  );
/** near, far, over: the shadows' pictures, in points a side. samples(d): the scene, on a screen with d points for one of the page. Four, because with two thin
 *  lines flicker when the view turns (tools/scenes/roam-calm.mjs); where the points are that small, two do, and a phone has the memory for them.
 *  aside: every other picture, such as a face that is cut in */
export const SIZE = EASY
  ? { near: 1024, far: 1536, over: 512, samples: (d) => (d > 2.4 ? 2 : 4), aside: 2 }
  : { near: 1536, far: 3072, over: 1024, samples: () => 4, aside: 4 };
export const small = (n) => (EASY ? Math.round(n / 2) : n);

const MOST = 1024 * 1024,
  from = new WeakMap(); // texture -> the large drawing, as long as somebody else keeps it
const large = (c) => c instanceof HTMLCanvasElement && c.width * c.height > MOST;
function halve(t) {
  let c = t.image;
  if (!large(c)) c = from.get(t)?.deref();
  if (!c || !large(c)) return;
  let k = 1;
  while (c.width * c.height * k * k > MOST) k /= 2;
  const o = document.createElement('canvas'),
    x = ((o.width = c.width * k), (o.height = c.height * k), o.getContext('2d'));
  x.imageSmoothingQuality = 'high';
  x.drawImage(c, 0, 0, o.width, o.height);
  from.set(t, new WeakRef(c));
  t.dispose(); // if it is on the graphics card already, it is there in the old size
  t.image = o;
  bump.call(t, true);
}
let bump; // the real needsUpdate. Asked for in ease(), so that this file loads without a whole three.js
/** Steady is better than fast: pictures a second, from the best to the least. How sharp they are never changes. Too slow for two seconds: one step down. Well
 *  for a while: one step up, and each time that turns out wrong the while is twice as long. Every place keeps its own step */
const STEPS = [60, 30];
export class Pace {
  constructor() {
    this.at = this.owed = this.t = this.n = this.well = 0;
    this.wait = 25;
    this.tried = false;
    this.places = new Map();
  }
  get rate() {
    return STEPS[this.at];
  }
  /** a screen may be faster than we want to be: the time for the next picture, or 0 for not yet */
  due(dt) {
    this.owed += dt;
    if (this.owed < 0.9 / this.rate) return 0;
    dt = Math.min(0.05, this.owed);
    this.owed = 0;
    return dt;
  }
  /** another place. The first second there says nothing */
  place(key) {
    this.places.set(this.key, this.at);
    this.key = key;
    this.at = this.places.get(key) ?? this.at;
    this.t = -1;
    this.n = this.well = 0;
  }
  /** one picture took dt. True: the step has changed */
  took(dt) {
    this.t += dt;
    if (this.t <= dt) return (this.n = 0), false;
    this.n++;
    if (this.t < 2) return false;
    const good = this.n / this.t > this.rate * 0.88,
      was = this.at;
    this.well = good ? this.well + this.t : 0;
    this.t = this.n = 0;
    if (!good && this.at < STEPS.length - 1) {
      this.at++;
      if (this.tried) this.wait *= 2;
      this.tried = false;
    } else if (this.well > this.wait && this.at) {
      this.at--;
      this.well = 0;
      this.tried = true;
    } else if (this.well > 10) this.tried = false;
    if (was !== this.at) this.t = -0.5;
    return was !== this.at;
  }
}
/** scene: gives the one target that keeps its samples */
export function ease(r, scene) {
  if (!EASY) return;
  bump ||= Object.getOwnPropertyDescriptor(THREE.Texture.prototype, 'needsUpdate').set;
  Object.defineProperty(THREE.Texture.prototype, 'needsUpdate', {
    configurable: true,
    set(v) {
      bump.call(this, v);
      // whoever draws it says so before or after the last stroke, but in one go: afterwards it is finished
      if (v === true && this.isCanvasTexture && (from.has(this) || large(this.image)))
        queueMicrotask(() => halve(this));
    },
  });
  const to = r.setRenderTarget;
  r.setRenderTarget = function (t, ...o) {
    if (t && t !== scene?.() && t.samples > SIZE.aside) t.samples = SIZE.aside;
    return to.call(this, t, ...o);
  };
}
