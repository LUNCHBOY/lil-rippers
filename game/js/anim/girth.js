// How thick somebody is, with their clothes on: what clear.js keeps arms and legs out of. Put together from the measured pieces of the
// wardrobe (girths.js, written by tools/anim/clear.mjs) by what they wear and how they are built, so it holds for everybody, made up or not.
//
// Cloth gives way: of what hangs loose over the skin one half counts. Metres, on the body the poses are drawn on.
import { GIRTHS } from './girths.js';
import { BUILDS } from '../body/rig.js';
const read = new Map(),
  nums = (kind, id) => {
    const t = GIRTHS[kind][id];
    if (!t) return null;
    if (!read.has(t)) read.set(t, Float64Array.from(t.split(' '), (x) => x / 1000));
    return read.get(t);
  },
  N = 5, // places down each bone
  /** no more than this, however wide the clothes: two legs in wide trousers touch as soon as anybody stands */
  MOST = { uparm: 0.05, forearm: 0.055, thigh: 0.085, shin: 0.07 };
export const SLICES = 10, // of the trunk, from 10 cm below the joint of the hips to the neck
  RINGS = 16, // of the head, each so high, from so far below its joint
  RING = 0.04,
  BELOW = 0.28;
const BARE = { arm: nums('bare', 'arm'), leg: nums('bare', 'leg'), trunk: nums('bare', 'trunk'), head: nums('bare', 'head') };
/** look: a complete one (fill() in body/wardrobe.js), or nothing at all: the plain body */
export function girthOf(look) {
  const { weight: w = 0, shoulders = 0, limbs } = look || {},
    { fat = 0, plump = 0, hand = 1, out = 0 } = (typeof limbs === 'string' ? BUILDS[limbs] : limbs) || {},
    top = nums('top', look?.top?.id),
    bottom = nums('bottom', look?.bottom?.id === 'none' ? look.top.id : look?.bottom?.id),
    shoe = nums('shoes', look?.shoes?.id) || nums('shoes', 'fat'),
    limb = (name, skin, cloth, at, wide, bare = 0) => {
      const r = new Float64Array(N);
      for (let i = 0; i < N; i++) {
        const s = Math.max(skin[at + i] * wide, bare * (name === 'uparm' ? 0.64 + 0.09 * i : 1)), // plump: thickest at the elbow
          c = Math.max(s, (cloth?.[at + i] || 0) * wide);
        r[i] = Math.min(s + (c - s) / 2, Math.max(s, MOST[name]));
      }
      return { r };
    },
    arm = (1 + 0.13 * w) * (1 + fat),
    leg = 1 + 0.12 * w,
    o = {
      uparm: limb('uparm', BARE.arm, top, 0, arm, plump),
      forearm: limb('forearm', BARE.arm, top, N, arm, plump),
      thigh: limb('thigh', BARE.leg, bottom, 0, leg),
      shin: limb('shin', BARE.leg, bottom, N, leg),
      trunk: new Float64Array(SLICES * 3),
      head: Float64Array.from(BARE.head),
      foot: shoe, // how far it goes inwards and outwards, back and ahead of the ankle
      hand,
      long: false, // hair down onto the shoulders
    };
  // the middle of a leg is not its bone: how far beside and ahead of it, at either end
  for (const [name, at] of [['thigh', 2 * N], ['shin', 2 * N + 4]])
    o[name].off = Float64Array.from({ length: 4 }, (_, i) => (BARE.leg[at + i] + (bottom && bottom[i % N] ? bottom[at + i] : BARE.leg[at + i])) / 2); // prettier-ignore
  // broad shoulders push the whole arm outwards, its bones only so far (shape() and build() in body/rig.js). At the wrist it is itself again
  const aside = (0.016 * shoulders - out) * Math.SQRT1_2;
  o.uparm.off = Float64Array.of(aside, 0, aside, 0);
  o.forearm.off = Float64Array.of(aside, 0, 0, 0);
  const pack = look?.extra?.some((e) => e.id === 'backpack') && nums('extra', 'backpack');
  for (let i = 0; i < SLICES; i++) {
    const broad = 0.016 * shoulders * Math.max(0, Math.min(1, (i - 4) / 3)) * (i > 8 ? 0.5 : 1),
      belly = Math.max(0, w) * 0.026 * Math.exp(-(((i - 3) / 2.4) ** 2));
    for (let k = 0; k < 3; k++) {
      const at = i * 3 + k,
        s = BARE.trunk[at],
        t = top?.[2 * N + at] || 0,
        b = i < 4 && bottom ? bottom[2 * N + 8 + at] : 0,
        bag = pack && k === 1 ? pack[at] : 0,
        over = t && b ? 0.008 : 0, // a shirt hangs over the trousers, or is stuffed into them
        c = k === 1 ? Math.min(s, t, b) - over : Math.max(s, t, b) + over,
        thick = 1 + 0.1 * w * (k === 2 && w > 0 ? 1.5 : 1);
      o.trunk[at] = Math.min(((s + c) / 2) * thick, k === 1 ? bag : 9) + (k === 0 ? broad : k === 2 ? belly : 0);
    }
  }
  for (const l of [nums('hair', look?.hair?.style), look?.hat && nums('hat', look.hat.id)])
    if (l) for (let i = 0; i < l.length; i++) o.head[i] = i % 3 === 1 ? Math.min(o.head[i], l[i]) : Math.max(o.head[i], l[i]);
  for (let i = 0; i < 12; i++) if (o.head[i]) o.long = true;
  return o;
}
