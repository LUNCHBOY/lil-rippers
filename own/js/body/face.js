// The drawn face. Eyes, brows, mouth and blush are flat coloured shapes laid on the head, redrawn as geometry each time they
// change: razor sharp at any distance, no texture to upload, and they take the same light as the skin around them.
//
// The drawing: a tall solid dark eye with at most a sliver of white, a heavy lid with a flick, a short fat brow that does the acting,
// one hot band of blush across nose and cheeks, and a mouth that is one clear shape. No irises, no sparkles.
//
// Every shape is a strip: a row of columns, each with a few points from top to bottom. The number of points never changes, so an
// expression only moves them. The strips are listed back to front and painted in that order.
import { INDEX, settle } from '../anim/skeleton.js';
import { eyeCurves, eyeExtras, ownEyes } from './eyes.js';
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v),
  mix = (a, b, t) => a + (b - a) * t,
  smooth = (a, b, v) => ((v = clamp((v - a) / (b - a))), v * v * (3 - 2 * v));
// What a face can do.
// open: upper lid, 1 = a relaxed eye. low: lower lid pushed up by the cheek. arc: how a shut eye curves (+ happy).
// tilt: slant of the upper lid (+ worried, - fierce). by, ba, bc: brow height, slant (+ worried, - fierce), bend. one: the brow and
// lid on their left lift, the other side drops. mw: half width of the mouth against normal. mc: corners up. mo: how far it opens.
// mr: round instead of a wedge. teeth: 0 none, 1 a white block that fills the wedge, 2 clenched. tg: tongue.
// skew: one-sided. mx: the mouth slides to one side. red: blush. w: two arcs, like a cat. lick: the tongue is out
const REST = {
  open: 0.86,
  low: 0.04,
  arc: 0.3,
  tilt: 0.04,
  by: 0.32,
  ba: 0.12,
  bc: 0.2,
  one: 0.3,
  mw: 1.4,
  mc: 0.62,
  mo: 0,
  mr: 0,
  teeth: 0,
  tg: 0,
  skew: 0.3,
  mx: 0,
  my: 0,
  red: 0.8,
  puff: 0,
  w: 0,
  lick: 0,
};
export const MOODS = {
  neutral: {},
  happy: {
    open: 0.92,
    low: 0.16,
    tilt: 0.12,
    by: 0.45,
    ba: 0.2,
    bc: 0.3,
    one: 0.2,
    mw: 1.8,
    mc: 0.95,
    mo: 0.62,
    teeth: 1,
    skew: 0.35,
    mx: 0,
    red: 1,
  },
  grin: {
    open: 0,
    low: 0,
    arc: 1,
    tilt: 0,
    by: 0.7,
    ba: 0.1,
    bc: 0.5,
    one: 0.1,
    mw: 2.02,
    mc: 1.05,
    mo: 1.12,
    teeth: 0.62,
    tg: 0.75,
    skew: 0.2,
    mx: 0.05,
    red: 1.15,
  },
  focus: {
    open: 0.6,
    low: 0.2,
    tilt: -0.75,
    by: -0.75,
    ba: -0.95,
    bc: -0.1,
    one: 0.25,
    mw: 1.15,
    mc: -0.35,
    mo: 0,
    skew: 0.5,
    mx: 0.15,
    red: 0.6,
  },
  wow: {
    open: 1.22,
    low: -0.1,
    tilt: 0,
    by: 1.3,
    ba: 0.25,
    bc: 0.55,
    one: 0,
    mw: 1.12,
    mc: 0.1,
    mo: 1.35,
    mr: 1,
    teeth: 0.24,
    tg: 0.5,
    skew: 0,
    mx: 0,
    red: 0.9,
  },
  sad: {
    open: 0.74,
    low: 0.1,
    tilt: 0.75,
    by: 0.25,
    ba: 1.25,
    bc: -0.1,
    one: 0,
    mw: 1.25,
    mc: -0.95,
    mo: 0,
    skew: 0.15,
    mx: 0,
    red: 0.9,
  },
  smug: {
    open: 0.52,
    low: 0.14,
    tilt: -0.12,
    by: 0.25,
    ba: -0.25,
    bc: 0.45,
    one: 1.1,
    mw: 1.7,
    mc: 0.75,
    mo: 0.2,
    teeth: 1,
    skew: 1.15,
    mx: 0.15,
    red: 0.8,
  },
  wince: {
    open: 0,
    low: 0,
    arc: -0.7,
    tilt: 0.2,
    by: -0.7,
    ba: 0.75,
    bc: -0.4,
    one: 0.35,
    mw: 1.75,
    mc: -0.1,
    mo: 0.5,
    teeth: 2,
    skew: 0.3,
    mx: 0,
    red: 1,
  },
  sleepy: {
    open: 0.3,
    low: 0.02,
    tilt: 0.45,
    by: 0.35,
    ba: 0.55,
    bc: 0.1,
    one: 0.35,
    mw: 0.95,
    mc: 0.05,
    mo: 0.32,
    mr: 0.8,
    skew: 0,
    mx: 0,
    red: 0.8,
  },
};
const KEYS = Object.keys(REST);
/** what a face does when nothing is happening: look.face.rest. Every other expression starts from here */
export const RESTS = {
  smirk: {},
  smile: {
    open: 0.68,
    low: 0.34,
    tilt: 0.05,
    by: 0.4,
    ba: 0.08,
    bc: 0.35,
    one: 0.12,
    mw: 1.95,
    mc: 0.95,
    mo: 0.62,
    teeth: 1,
    skew: 0.2,
    mx: 0.05,
    red: 0.95,
  },
  grin: {
    open: 0.62,
    low: 0.4,
    tilt: 0.05,
    by: 0.45,
    ba: 0.1,
    bc: 0.4,
    one: 0.08,
    mw: 2.15,
    mc: 1,
    mo: 0.86,
    teeth: 0.86,
    skew: 0.1,
    mx: 0,
    red: 1,
  },
  level: {
    open: 0.82,
    low: 0.14,
    tilt: 0,
    by: 0,
    ba: 0,
    bc: 0.1,
    one: 0.04,
    mw: 1.75,
    mc: 0.42,
    skew: 0.08,
    mx: 0,
    red: 0.7,
  },
  // friendly and calm: open eyes, high flat brows, a small closed smile
  kind: {
    open: 1,
    low: 0.02,
    tilt: 0.04,
    by: 0.6,
    ba: 0.3,
    bc: 0.3,
    one: 0,
    mw: 1.35,
    mc: 0.55,
    skew: 0.04,
    mx: 0,
    red: 0.45,
  },
  // the same, a little more of it
  warm: {
    open: 0.98,
    low: 0.08,
    tilt: 0.04,
    by: 0.65,
    ba: 0.3,
    bc: 0.4,
    one: 0,
    mw: 1.6,
    mc: 0.8,
    skew: 0.04,
    mx: 0,
    red: 0.6,
  },
  // at ease, no smile
  easy: {
    open: 0.74,
    low: 0.06,
    tilt: -0.04,
    by: 0.02,
    ba: 0,
    bc: 0.05,
    one: 0.05,
    mw: 1.5,
    mc: 0.02,
    skew: 0.12,
    mx: 0.05,
    red: 0.6,
  },
  // a baby taking everything in
  coo: {
    open: 0.98,
    low: 0.04,
    tilt: 0.04,
    by: 0.55,
    ba: 0.12,
    bc: 0.5,
    one: 0,
    mw: 1.05,
    mc: 0.4,
    skew: 0.1,
    mx: 0,
    red: 1,
  },
  deadpan: {
    open: 0.7,
    low: 0.02,
    tilt: 0,
    by: 0.1,
    ba: 0,
    bc: 0.25,
    one: 0,
    mw: 1.2,
    mc: 0,
    skew: 0,
    mx: 0,
    red: 0.7,
  },
};
/**
 * The mouths to choose from for somebody made in the game (cast/made.js): each one to be told from all others at a glance, and none of them
 * unkind. The eyes are the same in all: it is the mouth that is chosen. trait: what stays whatever they feel, a gap between the teeth.
 * They are called folk-..., so nobody puts another face on them (rip/folk/faces.js)
 */
const AT_EASE = { open: 0.98, low: 0.06, tilt: 0.06, by: 0.6, ba: 0.25, bc: 0.35, one: 0, skew: 0, mx: 0, red: 0.75 };
export const OWN_MOUTHS = {
  calm: { mw: 1.35, mc: 0.25 },
  little: { mw: 0.95, mc: 1.35 },
  beam: { mw: 2.05, mc: 1.75, red: 1 },
  cat: { mw: 1.3, mc: 0.35, w: 1 },
  fang: { mw: 1.75, mc: 1.05, trait: { fang: 1 } },
  bunny: { mw: 1.6, mc: 1.25, trait: { bunny: 1 } },
  pout: { mw: 0.72, mc: 0.12, trait: { lips: 1.7 } },
  ooh: { mw: 0.8, mc: 0.3, mo: 0.6, mr: 1, tg: 0.4 },
  teeth: { mw: 1.9, mc: 0.95, mo: 0.62, teeth: 1, red: 0.95 },
  gap: { mw: 1.9, mc: 1, mo: 0.85, teeth: 1, red: 0.95, trait: { gapt: 1 } },
  cheese: { mw: 1.75, mc: 0.75, mo: 0.9, teeth: 2, red: 0.95 },
  laugh: { mw: 1.8, mc: 1.15, mo: 1.4, teeth: 0.36, tg: 1, red: 1 },
  lick: { mw: 1.75, mc: 1.3, lick: 1, red: 1 },
};
for (const n in OWN_MOUTHS) RESTS['folk-' + n] = { ...AT_EASE, ...OWN_MOUTHS[n], chosen: true };
/** the ball at the end of each nose, seen from the front: [half width, half height, height on the face] */
const TIPS = {
  button: [0.0128, 0.0094, 1.4335],
  baby: [0.0092, 0.0068, 1.4358],
  child: [0.0116, 0.0086, 1.4345],
  soft: [0.0128, 0.0088, 1.432],
  long: [0.0102, 0.0082, 1.4295],
  straight: [0.0116, 0.0088, 1.4315],
  broad: [0.0134, 0.0092, 1.43],
  hook: [0.0104, 0.0096, 1.4285],
};
/** face options: what each number in look.face means. The wardrobe lists the choices */
export const EYES = {
  // w, h: size of the dark oval. sq: how square its ends are. white: how much shows. slant: outer corner up. lid, wing: line and flick
  tall: { w: 1, h: 1, sq: 2, white: 0.75, slant: 0.1, lid: 1, wing: 1 },
  almond: { w: 1.12, h: 0.86, sq: 2.0, white: 1.1, slant: 0.26, lid: 1.05, wing: 1.5 },
  bean: { w: 0.95, h: 0.84, sq: 2.5, white: 0.5, slant: -0.12, lid: 1, wing: 0.5 },
  small: { w: 0.8, h: 0.74, sq: 2.2, white: 0, slant: 0, lid: 0.8, wing: 0.2 },
  // drawn from life: lower and wider, the lid resting on the dark
  natural: { w: 1.02, h: 0.7, sq: 2.1, white: 1.15, slant: 0.1, lid: 0.85, wing: 0.5 },
  gentle: { w: 1.06, h: 0.66, sq: 2.05, white: 1.0, slant: 0.2, lid: 1.05, wing: 1 },
  // set back under the brow, small and level
  deep: { w: 0.92, h: 0.64, sq: 2.2, white: 1.15, slant: 0.02, lid: 1.15, wing: 0.15 },
  // long, the lower lid pushed up into an arch when they smile
  crescent: { w: 1.24, h: 0.84, sq: 2, white: 0.85, slant: 0.12, lid: 1.05, wing: 1, up: 0.2 },
  // wide awake
  round: { w: 1.22, h: 0.9, sq: 2, white: 1, slant: 0.04, lid: 0.8, wing: 0.7 },
  // a fold of the upper lid lies over the eye
  hooded: { w: 1.14, h: 0.7, sq: 2.1, white: 0.95, slant: -0.1, lid: 1.05, wing: 0.1, hood: 1 },
  // From here on the upper lid is a bow with a highest point of its own, not a nearly straight edge across the dark: that bow is what
  // tells one pair of eyes from another. peak: where it is highest, -1 inner corner, 1 outer. bow: how far it falls from there to
  // the corners. turn: both lids tipped, outer corner up (+) or down (-). arch: in a smile the lower lid becomes a bow as well, this
  // high. fan: short lashes at the outer corner
  upswept: { w: 1.1, h: 0.8, sq: 2, white: 0.9, lid: 1.2, wing: 1.4, up: 0.12, peak: 0.25, bow: 0.6, turn: 0.17 },
  snug: { w: 0.92, h: 0.68, sq: 2.1, white: 1, lid: 0.9, wing: 0.1, up: 0.1, peak: -0.15, bow: 0.55, turn: -0.03 },
  drooping: { w: 1, h: 0.8, sq: 2, white: 1, lid: 0.85, wing: 0.2, arch: 0.24, peak: -0.25, bow: 0.75, turn: -0.22 },
  slim: { w: 1.2, h: 0.74, sq: 2, white: 0.85, lid: 0.95, wing: 0.3, arch: 0.18, peak: -0.1, bow: 0.55, turn: -0.06 },
  rainbow: { w: 1.12, h: 0.92, sq: 2, white: 0.7, lid: 0.9, wing: 0.2, arch: 0.38, peak: 0, bow: 0.9, turn: -0.04 },
  domed: { w: 1.04, h: 0.84, sq: 2, white: 0.9, lid: 1.15, wing: 0.9, up: 0.1, peak: 0.1, bow: 0.75, turn: 0.06 },
  level: { w: 1.04, h: 0.64, sq: 2.1, white: 1, lid: 1, wing: 0.1, up: 0.12, peak: 0.2, bow: 0.45, turn: 0 },
  open: {
    w: 1.18,
    h: 0.88,
    sq: 2,
    white: 1.1,
    lid: 0.95,
    wing: 0.8,
    up: 0.04,
    peak: 0,
    bow: 0.75,
    turn: 0.08,
    fan: 0.95,
  },
  inset: { w: 1.06, h: 0.72, sq: 2.1, white: 1, lid: 1.05, wing: 0.3, up: 0.1, peak: -0.3, bow: 0.6, turn: 0.08 },
  swept: {
    w: 1.2,
    h: 0.78,
    sq: 2,
    white: 0.8,
    lid: 1.15,
    wing: 1.1,
    up: 0.1,
    peak: 0.2,
    bow: 0.65,
    turn: 0.07,
    fan: 0.75,
  },
  bead: { w: 0.88, h: 0.72, sq: 2, white: 0.8, lid: 0.75, wing: 0, up: 0.16, peak: 0, bow: 0.75, turn: -0.1 },
  // p01 to p08
  upright: { w: 1, h: 1, sq: 2, white: 0.75, lid: 1, wing: 1, up: 0.06, peak: -0.1, bow: 0.5, turn: 0.04 },
  still: { w: 1.2, h: 0.9, sq: 2, white: 1, lid: 0.8, wing: 0.7, up: 0.05, peak: 0.1, bow: 0.4, turn: 0.05 },
  leaf: { w: 1.12, h: 0.86, sq: 2, white: 1.05, lid: 1.05, wing: 1.5, up: 0.1, peak: 0.2, bow: 0.65, turn: 0.13 },
  pip: { w: 0.8, h: 0.76, sq: 2.1, white: 0, lid: 0.8, wing: 0.2, up: 0.12, peak: 0, bow: 0.6, turn: -0.04 },
  // p09 to p16
  // the outer half of the lid hangs a little, where a fold lay over it
  folded: { w: 1.14, h: 0.72, sq: 2.1, white: 0.95, lid: 1.05, wing: 0.1, up: 0.1, peak: -0.35, bow: 0.5, turn: -0.1 },
  // long and calm
  mellow: { w: 1.12, h: 0.73, sq: 2, white: 0.95, lid: 0.95, wing: 0.6, peak: -0.05, bow: 0.6, turn: -0.05, up: 0.14 },
  // round, for behind glasses
  moon: { w: 1.22, h: 0.9, sq: 2, white: 1, lid: 0.85, wing: 0.7, up: 0.05, peak: 0.05, bow: 0.7, turn: 0.02 },
  // tall ovals, the lid only just bowed
  oblong: { w: 1, h: 1, sq: 2, white: 0.75, lid: 1, wing: 1, up: 0.08, peak: -0.2, bow: 0.4, turn: -0.04 },
  // the flick leads, and the lid climbs towards it
  winged: { w: 1.12, h: 0.86, sq: 2, white: 1.05, lid: 1.05, wing: 1.5, up: 0.12, peak: 0.3, bow: 0.6, turn: 0.14 },
  // long and dark, level
  warm: { w: 1.12, h: 0.84, sq: 2, white: 1.05, lid: 1.05, wing: 1, up: 0.12, peak: 0.12, bow: 0.6, turn: 0.02 },
  // the lower lid laughs first
  merry: { w: 1.04, h: 0.735, sq: 2.05, white: 1.1, lid: 1, wing: 1, arch: 0.22, peak: 0.05, bow: 0.7, turn: -0.02 },
  // a long almond, the upper lid smooth and without a fold (the shopkeeper)
  smooth: { w: 1.21, h: 0.745, sq: 2, white: 1.1, lid: 1.15, wing: 0.85, up: 0.13, peak: 0, bow: 0.45, turn: 0.08 },
};
export const BROWS = {
  soft: { w: 1, t: 1, bend: 0.35, tilt: 0.05, taper: 0.4 },
  thick: { w: 1.08, t: 1.3, bend: 0.2, tilt: 0.02, taper: 0.5 },
  straight: { w: 1.05, t: 1.05, bend: 0, tilt: -0.02, taper: 0.55 },
  bar: { w: 1.16, t: 1.35, bend: 0.12, tilt: 0.02, taper: 1.3 },
  arch: { w: 1.1, t: 0.85, bend: 0.75, tilt: 0.02, taper: 0.7 },
  thin: { w: 1, t: 0.62, bend: 0.7, tilt: 0.1, taper: 0.35 },
  // with a highest point of their own (peak: -1 inner end, 1 outer end), where the ones above are an even bow
  wing: { w: 1.16, t: 0.85, bend: 0.75, tilt: 0.06, taper: 0.5, peak: 0.4 },
  corner: { w: 1.14, t: 0.95, bend: 0.9, tilt: 0.04, taper: 0.45, peak: 0.3 },
  roof: { w: 1.1, t: 1.05, bend: 0.4, tilt: 0.03, taper: 0.7, peak: 0.35 },
  slope: { w: 1.08, t: 0.95, bend: 0.5, tilt: -0.03, taper: 0.6, peak: -0.25 },
  long: { w: 1.26, t: 1, bend: 0.25, tilt: 0.02, taper: 0.7, peak: 0.3 },
  bold: { w: 1.14, t: 1.35, bend: 0.45, tilt: 0.06, taper: 0.8, peak: 0.4 },
};
export const MOUTHS = {
  plain: { w: 1, lip: 0.6 },
  wide: { w: 1.14, lip: 0.5 },
  small: { w: 0.82, lip: 0.8 },
  full: { w: 0.95, lip: 1.4 },
};
export const EX = 0.0405, // the middle of an eye
  EY = 1.4685,
  RX = 0.0136, // the dark oval
  RY = 0.0232,
  MY = 1.3925;

function read(t, x, y) {
  const a = clamp((x - t.x0) / t.step, 0, t.nx - 1.001),
    b = clamp((y - t.y0) / t.step, 0, t.ny - 1.001),
    i = a | 0,
    j = b | 0,
    u = a - i,
    v = b - j,
    Z = t.data,
    k = j * t.nx + i;
  return ((Z[k] * (1 - u) + Z[k + 1] * u) * (1 - v) + (Z[k + t.nx] * (1 - u) + Z[k + t.nx + 1] * u) * v) * 1e-5;
}
/** the head's surface seen from the front: a small table of depths. d: { x0, y0, step, nx, ny, z: Int16Array (0.01 mm) } */
export class Relief {
  constructor(d) {
    Object.assign(this, d);
  }
  z(x, y) {
    const n = this.nose;
    if (n && x > n.x0 && y > n.y0 && x < n.x0 + n.step * (n.nx - 1) && y < n.y0 + n.step * (n.ny - 1))
      return read(n, x, y);
    return read(this, x, y);
  }
  /** the same face with that nose */
  wearing(id) {
    const r = Object.create(this);
    r.nose = this.noses?.[id] || this.noses?.button;
    return r;
  }
  /** the direction the light sees there: the whole front of the face is one plane, barely bent. Same as headLight in tools/body.
   *  Always the same array: hundreds of points a picture ask, use it before you ask again */
  normal(x) {
    const l = Math.sqrt(1 + 4.84 * x * x);
    NORMAL[0] = (2.2 * x) / l;
    NORMAL[2] = 1 / l;
    return NORMAL;
  }
}
const NORMAL = [0, 0, 0],
  SLOPE = [0, 0, 0],
  D_STATIC = 1,
  D_BLUSH = 2,
  D_EYES = 4,
  D_GAZE = 8,
  D_MOUTH = 16,
  D_ALL = 31,
  SIDES = [
    ['l', 1],
    ['r', -1],
  ],
  FRECKLES = [
    [0.03, 1.437],
    [0.04, 1.431],
    [0.05, 1.438],
    [0.035, 1.425],
    [0.046, 1.424],
    [0.057, 1.43],
  ],
  CROWS = [
    ['crow', 0.002, 0.35],
    ['crowb', -0.0075, -0.25],
  ],
  X = (u) => -1 + 2 * u,
  V = (u, a) => -1 + 2 * (a + (1 - 2 * a) * u),
  oval = (v, n) => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(v), n)), 1 / n),
  cupid = (v) => 1 - 0.3 * Math.exp((-v * v) / 0.012) + 0.12 * Math.exp(-((Math.abs(v) - 0.24) ** 2) / 0.02);

// Scratch scalars shared by module-level face curve evaluators (zero per-frame closures)
let _o, _f, _e, _b, _m;
let _red, _s, _cx, _rx, _ry, _wx, _ox, _k, _z, _cheek, _gx, _gy, _tk, _out, _ang, _bw, _bend, _byy, _browSize;
let _mw, _open, _mcx, _vis, _round, _y0, _full, _th, _ck, _x1, _y1, _deep, _cdy, _ca;

const _blushFx = (u) => {
    const x = X(u);
    return (0.5 * x + 0.5 * x * x * x) * 0.087;
  },
  _blushMid = (v) => 1.4395 - 0.0085 * smooth(0.05, 0.75, Math.abs(v)) + 0.004 * _o.low,
  _blushFat = (v) =>
    _red * (0.0095 + 0.0075 * smooth(0.12, 0.6, Math.abs(v))) * Math.sqrt(Math.max(0, 1 - Math.abs(v) ** 3.2)),
  _blushTop = (u, x) => _blushMid(x / 0.087) + _blushFat(x / 0.087),
  _blushBot = (u, x) => _blushMid(x / 0.087) - _blushFat(x / 0.087);

const _slant = (v) => (_e.slant - _o.tilt * 0.62 * (v > 0 ? 1 : 0.95)) * v * _rx,
  _lidY = (v) => EY + _ry * (2 * _k - 1) - 0.0035 * v * v + _slant(v),
  _base = (v) =>
    EY -
    _ry * mix(1, _e.up ? 0.6 : 0.1, _cheek) * oval(v, _e.sq) +
    (_e.up || 0) * _ry * (1 - v * v) * smooth(0.15, 0.4, _o.mc),
  _shutY = (v) => EY - _ry * 0.24 + (_o.arc * (1 - v * v) - 0.45 * _o.arc) * _ry * 0.72 + _slant(v) * 0.4,
  _lo = (v) => mix(_shutY(v), _base(v), _z),
  _up = (v) => Math.max(_lo(v), mix(_shutY(v), Math.min(_lidY(v), EY + _ry * oval(v, _e.sq)), _z)),
  _lx = (u) => mix(-1.04, _out, u),
  _ly = (v) => (v <= 0.9 ? _up(clamp(v, -1, 0.9)) : _up(0.9) + (v - 0.9) * _rx * mix(0.25, 0.62, _z)),
  _lidFx = (u) => _s * (_cx + X(u) * _wx * 1.05),
  _lidFy = (u) => _up(X(u) * 0.9) + 0.0035,
  _lidFw = (u) => 0.009 * Math.sin(Math.PI * mix(0.05, 0.95, u)) * (0.4 + 0.6 * _z),
  _whiteFx = (u) => _s * (_cx + _ox + X(u) * _wx),
  _whiteTop = (u) => _up(X(u)) - 0.0004,
  _whiteBot = (u) => mix(_shutY(X(u)), EY + (_base(X(u)) - EY) * 0.93, _z),
  _eyeFx = (u) => _s * (_cx + clamp(_gx + X(u) * _rx, _ox - _wx, _ox + _wx)),
  _eyeTop = (u) => {
    const v = X(u),
      w = clamp((_gx + v * _rx - _ox) / _wx, -1, 1);
    return Math.min(_up(w), Math.max(_lo(w), EY + _gy + _ry * 1.02 * oval(v, _e.sq)));
  },
  _eyeBot = (u) => {
    const v = X(u),
      w = clamp((_gx + v * _rx - _ox) / _wx, -1, 1);
    return Math.min(
      _up(w),
      Math.max(_lo(w) - 0.0006, EY + _gy - _ry * mix(1.02, _e.up ? 0.6 : 0.1, _cheek) * oval(v, _e.sq)),
    );
  },
  _lashFx = (u) => _s * (_cx + _ox + _lx(u) * _wx),
  _lashFy = (u) => _ly(_lx(u)) + _tk * 0.3,
  _lashFw = (u) => _tk * smooth(0, 0.3, u) * (0.55 + 0.45 * smooth(0.2, 0.62, u)) * (1 - smooth(0.74, 1, u) * 0.97),
  _lashLift = (u, r) => (1 - r) * 0.0008,
  _creaseFx = (u) => _s * (_cx + _ox + mix(-0.55, 1.0, u) * _wx),
  _creaseFy = (u) => _up(mix(-0.5, 0.8, u)) + 0.0075 + 0.001 * Math.sin(Math.PI * u),
  _creaseFw = (u) =>
    Math.sin(Math.PI * u) * (_e.hood ? 0.0021 * _z : 0.0013 * smooth(0.72, 0.5, _k) * smooth(0.08, 0.3, _k)),
  _browFx = (u) => _s * (_cx + 0.0025 + X(u) * _bw),
  _browFy = (u) => _byy + _ang * X(u) * _bw + _bend * (1 - X(u) ** 2) - 0.002 * smooth(0.55, 1, u),
  _browFw = (u) =>
    0.0092 * _b.t * _browSize * mix(1, _b.taper * 0.4, smooth(0.3, 1, u)) * (0.62 + 0.38 * smooth(0, 0.16, u));

const _corner = (v) => _o.mc * 0.0088 * Math.pow(Math.abs(v), 1.8) * (1 + _o.skew * 0.8 * v) - _o.mc * 0.0035 - _o.w * 0.0085 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.abs(v))), 0.85),
  _mEase = (v) =>
    _o.teeth > 1.5
      ? Math.pow(Math.max(0, 1 - Math.pow(Math.abs(v), 7)), 0.5)
      : mix(Math.pow(Math.max(0, 1 - Math.pow(Math.abs(v), 1.9)), 0.8), Math.sqrt(Math.max(0, 1 - v * v)), _round),
  _upper = (v) => _y0 + _corner(v) + _open * _mEase(v) * (0.0085 * _round + 0.002),
  _lower = (v) => _y0 + _corner(v) - _open * _mEase(v) * (_o.teeth > 1.5 ? 0.02 : mix(0.0225, 0.0165, _round)),
  _lipupFx = (u) => _mcx + V(u, 0.03) * _mw,
  _lipupTop = (u) => {
    const v = V(u, 0.03);
    return _upper(v) + 0.0046 * _full * cupid(v) * Math.pow(Math.max(0, 1 - Math.abs(v) ** 1.6), 0.8);
  },
  _lipupBot = (u) => _upper(V(u, 0.03)) - 0.0004,
  _lipFx = (u) => _mcx + V(u, 0.04) * _mw,
  _lipTop = (u) => _lower(V(u, 0.04)) + 0.001 * _vis,
  _lipBot = (u) =>
    _lower(V(u, 0.04)) -
    Math.max(_vis, _full ? 0.94 : 0) *
      (0.0042 * _m.lip + 0.0008 + 0.0036 * _full) *
      Math.pow(Math.sin(Math.PI * mix(0.04, 0.96, u)), 0.7) *
      (1 - 0.5 * (_o.teeth > 1.5)),
  _holeFx = (u) => _mcx + X(u) * _mw,
  _holeTop = (u) => _upper(X(u)),
  _holeBot = (u) => (_vis ? _lower(X(u)) : _upper(X(u))),
  _tongueFx = (u) => _mcx + V(u, 0.17) * _mw,
  _tongueTop = (u) => {
    const v = V(u, 0.17);
    return _o.tg ? mix(_lower(v), _upper(v), 0.42 * Math.sin(Math.PI * u) ** 0.6 * _o.tg) : _lower(v);
  },
  _tongueBot = (u) => _lower(V(u, 0.17)) + 0.0002,
  _teethFx = (u) => _mcx + V(u, 0.045) * _mw,
  _teethTop = (u) => _upper(V(u, 0.045)) - 0.0004 * _vis,
  _teethBot = (u) => mix(_upper(V(u, 0.045)), _lower(V(u, 0.045)), _th * _vis * 0.97),
  // what only some have: a tooth that peeps out, a gap in the middle, the tongue in the corner of the mouth
  _fangFx = (u) => _mcx + 0.46 * _mw + X(u) * 0.0036,
  _fangTop = (u) => _upper(0.46 + (X(u) * 0.0036) / _mw),
  _fangBot = (u) => _fangTop(u) - 0.0098 * (1 - Math.abs(X(u)) ** 1.4),
  _bunnyFx = (u) => _mcx + X(u) * 0.0092,
  _bunnyTop = (u) => _upper((X(u) * 0.0092) / _mw),
  _bunnyBot = (u) => _bunnyTop(u) - 0.0108 * Math.pow(Math.max(0, 1 - Math.abs(Math.abs(X(u)) * 2 - 1) ** 5), 0.5) * (Math.abs(X(u)) < 0.02 ? 0.3 : 1),
  _gaptFx = (u) => _mcx + X(u) * 0.0027,
  _gaptTop = () => _upper(0) - 0.0004,
  _gaptBot = (u) => mix(_upper(0), _lower(0), _th * _vis * (0.62 - 0.16 * Math.abs(X(u)))),
  _lickFx = (u) => _mcx + 0.3 * _mw + X(u) * 0.0088,
  _lickTop = (u) => _upper(0.3 + (X(u) * 0.0088) / _mw),
  _lickBot = (u) => _lickTop(u) - 0.0172 * _o.lick * Math.pow(Math.max(0, 1 - Math.abs(X(u)) ** 2.6), 0.5),
  _gapFx = (u) => _mcx + V(u, 0.1) * _mw,
  _gapFy = (u) => mix(_upper(V(u, 0.1)), _lower(V(u, 0.1)), 0.52),
  _gapFw = () => (_o.teeth > 1.5 ? 0.0014 * _vis : 0),
  _lineFx = (u) => _mcx + X(mix(-0.04, 1.04, u)) * _mw,
  _lineFy = (u) => _upper(X(mix(-0.04, 1.04, u))) + 0.0003,
  _lineFw = (u) => mix(0.0054, 0.0028, _vis) * (0.3 + 0.7 * Math.pow(Math.sin(Math.PI * mix(0.04, 0.96, u)), 0.7)),
  _foldFx = (u) => _s * (mix(0.0185, _x1, smooth(0, 0.85, u)) + 0.002 * Math.sin(Math.PI * u)),
  _foldFy = (u) => mix(1.4245, _y1, u),
  _foldFw = (u) => 0.0026 * _ck * Math.sin(Math.PI * mix(0.12, 0.97, u)),
  _crowFx = (u) => _s * ((_f.gap ?? 1) * EX + 0.0255 + 0.0085 * u),
  _crowFy = (u) => EY - 0.002 + _cdy + _ca * 0.0085 * u,
  _crowFw = (u) => 0.0018 * _ck * clamp(_o.low * 3) * Math.sin(Math.PI * mix(0.15, 0.97, u)),
  _dimpleFx = (u) => _mcx + _mw * 1.05 + 0.0028 * Math.sin(Math.PI * u),
  _dimpleFy = (u) => _upper(1) + mix(0.0062, -0.0042, u),
  _dimpleFw = (u) => 0.0024 * Math.sin(Math.PI * u) * _deep,
  _underFx = (u) => _mcx + mix(-0.0075, 0.0075, u),
  _underFy = (u) => _lower(0) - 0.0105 - 0.0008 * Math.sin(Math.PI * u) + 0.002 * _vis,
  _underFw = (u) => 0.0021 * Math.sin(Math.PI * u) * (1 - 0.8 * _vis);
/** the mouth just drawn, for what grows around it (whiskers.js) */
const _gap = {
  half: 0,
  mid: 0,
  round: 0,
  up: _upper,
  low: (v) => {
    const u = (v / 0.92 + 1) / 2;
    return _vis ? Math.min(_lower(v), u > 0 && u < 1 ? _lipBot(u) : 9) : _upper(v);
  },
  rise: (v) => _y0 - MY + _corner(v),
};
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
/** a colour between two, k 0..1, as '#rrggbb' */
export const blendHex = (a, b, k) =>
  '#' +
  [1, 3, 5]
    .map((i) =>
      Math.round(mix(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), k))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
export const rgb = (h) => [1, 3, 5].map((i) => lin(parseInt(h.slice(i, i + 2), 16) / 255));

export class Face {
  /**
   * relief: Relief. light(x, y, z) -> normal: how the skin there is shaded. warp(p): the same change of shape the head got.
   * The arrays P, N, C, F belong to one mesh; `changed` says that P must be uploaded again
   */
  constructor(relief, normalAt, look, skin, warp) {
    this.relief = relief;
    this.normalAt = normalAt;
    this.warp = warp;
    this.rest = { ...REST, ...RESTS[look.rest] };
    this.now = { ...this.rest };
    this.gx = this.gy = this.shut = this.say = 0;
    this.strips = [];
    this.restyle(look, skin);
  }
  restyle(look = {}, skin = {}) {
    this.f = look;
    this.rest = { ...REST, ...RESTS[look.rest] };
    this.trait = RESTS[look.rest]?.trait || {};
    this.skin = skin;
    this.e = EYES[look.eyes] || EYES.tall;
    this.b = BROWS[look.brows] || BROWS.soft;
    this.m = MOUTHS[look.mouth] || MOUTHS.plain;
    this.layout();
    this.own = ownEyes(this);
    this.redraw();
  }
  set(name, amount = 1) {
    const m = MOODS[name] || MOODS.neutral,
      r = this.rest,
      own = !name || name === 'neutral' || !MOODS[name];
    for (let i = 0; i < KEYS.length; i++) {
      const k = KEYS[i];
      this.now[k] = own ? r[k] : mix(r[k], m[k] ?? REST[k], amount);
    }
    this.mask |= D_BLUSH | D_EYES | D_MOUTH;
    this.dirty = true;
  }
  /** a mix of several at once: { happy: .6, wow: .4 } */
  blend(o) {
    for (let i = 0; i < KEYS.length; i++) {
      const k = KEYS[i],
        r = this.rest[k];
      let v = r;
      for (const n in o) if (n !== 'neutral') v += ((MOODS[n]?.[k] ?? REST[k]) - r) * o[n];
      this.now[k] = v;
    }
    this.mask |= D_BLUSH | D_EYES | D_MOUTH;
    this.dirty = true;
  }
  look(x, y) {
    x = clamp(x, -1, 1);
    y = clamp(y, -1, 1);
    if (Math.abs(x - this.gx) + Math.abs(y - this.gy) < 0.004) return;
    this.gx = x;
    this.gy = y;
    this.mask |= D_GAZE;
    this.dirty = true;
  }
  blink(k) {
    k = clamp(k);
    if (k === this.shut) return;
    this.shut = k;
    this.mask |= D_EYES;
    this.dirty = true;
  }
  talk(k) {
    k = clamp(k);
    if (Math.abs(k - this.say) < 0.004) return;
    this.say = k;
    this.mask |= D_MOUTH;
    this.dirty = true;
  }
  redraw() {
    this.mask = D_ALL;
    this.dirty = true;
  }
  /** has anything moved far enough to be seen since it was last drawn? rough: how far that is. From some metres away it may be more */
  moved() {
    const { was, now, rough = 0.004 } = this;
    let far = was?.f !== this.f || Math.max(Math.abs(was.gx - this.gx), Math.abs(was.gy - this.gy), Math.abs(was.shut - this.shut), Math.abs(was.say - this.say)) > rough; // prettier-ignore
    if (!far) for (const k of KEYS) if (Math.abs(was.now[k] - now[k]) > rough) far = true;
    if (!far) return false;
    const w = (this.was ||= { now: {} });
    w.f = this.f;
    for (const k of KEYS) w.now[k] = now[k];
    w.gx = this.gx;
    w.gy = this.gy;
    w.shut = this.shut;
    w.say = this.say;
    return true;
  }
  layout() {
    // [id, columns, rows, colour, how far off the skin]
    const f = this.f,
      s = this.skin,
      ink = f.lash || '#2a1420',
      L = [];
    const add = (id, n, m, color, off = 0.0005) => L.push({ id, n, m, color: rgb(color), off });
    add('blush', 81, 9, s.flushed || s.blush, 0.0012);
    add('nose', 12, 5, s.nose || s.tip || s.blush, 0.0014);
    add('noselit', 7, 2, s.nail, 0.0018);
    if (f.ring) add('ring', 12, 2, f.ring, 0.0022);
    if (f.freckles) for (const q of ['l', 'r']) for (let i = 0; i < 6; i++) add('freck' + i + q, 5, 3, s.line, 0.0006);
    for (const q of ['l', 'r']) {
      if (f.shadow) add('lid' + q, 16, 3, f.shadow);
      add('white' + q, 28, 3, '#fff6ee', 0.0006);
      add('eye' + q, 30, 3, f.eye || ink, 0.0008);
      if (f.pupil) add('pupil' + q, 18, 3, ink, 0.0009);
      add('lash' + q, 32, 2, ink, 0.001);
      if (this.e.fan) for (const i of [0, 1]) add('fan' + i + q, 6, 2, ink, 0.0011);
      add('crease' + q, 10, 2, s.line, 0.0006);
      add('brow' + q, 14, 3, f.brow || ink, 0.0014);
    }
    const soft = f.lipColor || blendHex(s.base || '#fbbf97', s.lip, RESTS[f.rest]?.chosen ? 0.55 + 0.32 * clamp((f.lips || 0) - 0.4) : 0.55);
    if (f.lips) add('lipup', 22, 3, soft, 0.0005);
    add('lip', 20, 3, f.lips ? soft : s.lip, 0.0005);
    if (f.creases)
      for (const q of ['l', 'r']) {
        add('fold' + q, 12, 2, s.line, 0.0007);
        add('crow' + q, 7, 2, s.line, 0.0007);
        add('crowb' + q, 7, 2, s.line, 0.0007);
      }
    add('hole', 24, 4, s.mouth || '#6b1530', 0.0006);
    add('tongue', 16, 3, '#f2566a', 0.0007);
    add('teeth', 22, 3, '#fffaf0', 0.0008);
    add('gap', 12, 2, '#e2a9b6', 0.0009);
    add('line', 26, 2, s.edge || '#7a1f34', 0.001);
    if (this.trait.fang) add('fang', 7, 2, '#fffaf0', 0.0012);
    if (this.trait.bunny) add('bunny', 21, 2, '#fffaf0', 0.0012);
    if (this.trait.gapt) add('gapt', 5, 2, s.mouth || '#6b1530', 0.0011);
    if (this.rest.lick) add('lick', 13, 3, '#f2566a', 0.0012);
    add('dimple', 8, 2, s.edge || s.line, 0.001);
    add('under', 8, 2, s.line, 0.0006);
    (f.moles || []).forEach((_, i) => add('mole' + i, 6, 3, '#6a2f2a', 0.0008));
    if (f.plaster) {
      add('plasterdark', 14, 3, s.line, 0.0008);
      add('plaster', 14, 5, '#ffe2b4', 0.0013);
      add('pad', 5, 5, '#f7a878', 0.0016);
      add('holes', 2, 2, '#e08f6c', 0.0017);
    }
    let v = 0,
      t = 0;
    for (const q of L) {
      q.at = v;
      v += q.n * q.m;
      t += (q.n - 1) * (q.m - 1) * 6;
    }
    this.steep = f.nose === 'baby' || f.nose === 'child';
    this.strips = L;
    this.by = Object.fromEntries(L.map((q) => [q.id, q]));
    this.count = v;
    this.P = new Float32Array(v * 3);
    this.N = new Float32Array(v * 3);
    this.C = new Float32Array(v * 3);
    this.F = new Uint16Array(t);
    let i = 0;
    for (const q of L) {
      for (let k = 0; k < q.n * q.m; k++) this.C.set(q.color, (q.at + k) * 3);
      if (q.id === 'blush' && s.base) {
        // round a small nose the rim melts away: seen from the side a hard one breaks the band into pieces
        const b = rgb(s.base),
          rim = this.steep ? 1.9 : 0.9,
          end = this.steep ? 18 : 12;
        for (let k = 0; k < q.n * q.m; k++) {
          const e = Math.min(
            (k % q.m) / rim,
            (q.m - 1 - (k % q.m)) / rim,
            ((k / q.m) | 0) / end,
            (q.n - 1 - ((k / q.m) | 0)) / end,
            1,
          );
          for (let c = 0; c < 3; c++) this.C[(q.at + k) * 3 + c] = b[c] + (q.color[c] - b[c]) * e;
        }
      }
      for (let a = 0; a < q.n - 1; a++)
        for (let b = 0; b < q.m - 1; b++) {
          const o = q.at + a * q.m + b;
          this.F.set([o, o + 1, o + q.m, o + q.m, o + 1, o + q.m + 1], i);
          i += 6;
        }
    }
    this.blushEnd = this.by.blush.at + this.by.blush.n * this.by.blush.m;
    this.eyesStart = (this.by.lidl || this.by.whitel).at;
    this.eyesEnd = this.by.browr.at + this.by.browr.n * this.by.browr.m;
    this.mouthStart = (this.by.lipup || this.by.lip).at;
    this.mouthEnd = this.by.under.at + this.by.under.n * this.by.under.m;
    this.eyeL = this.by.eyel;
    this.eyeR = this.by.eyer;
    this.uploadRanges = new Int32Array(8);
    this.uploadCount = 0;
    this.lastRed = NaN;
    this.lastLow = NaN;
    this.mask = D_ALL;
    this.fresh = true;
  }
  /** put one point of a strip on the skin */
  put(q, c, r, x, y, lift = 0) {
    const i = (q.at + c * q.m + r) * 3,
      p = this.pt || (this.pt = [0, 0, 0]);
    p[0] = x;
    p[1] = y;
    p[2] = this.relief.z(x, y);
    const n = this.normalAt(p[0], p[1], p[2]);
    this.warp?.(p);
    settle(p, 0, 1);
    // an open mouth is a wide flat shape on a rounded one: any closer and the skin comes through between the teeth
    const o = q.off + lift + (q.at >= this.mouthStart && q.at < this.mouthEnd ? 0.0017 : 0);
    let m = n;
    if (this.steep) {
      // off the skin along its own slope: lifted only forwards, a band would sink into the sides of a small round nose
      const e = 0.0012,
        a = (this.relief.z(x - e, y) - this.relief.z(x + e, y)) / (2 * e),
        b = (this.relief.z(x, y - e) - this.relief.z(x, y + e)) / (2 * e),
        l = Math.sqrt(a * a + b * b + 1);
      m = SLOPE;
      m[0] = a / l;
      m[1] = b / l;
      m[2] = 1 / l;
    }
    this.P[i] = p[0] + m[0] * o;
    this.P[i + 1] = p[1] + m[1] * o;
    this.P[i + 2] = p[2] + m[2] * o;
    this.N[i] = n[0];
    this.N[i + 1] = n[1];
    this.N[i + 2] = n[2];
  }
  /** fill a strip from x(u), top(u), bottom(u), u 0..1 */
  area(id, fx, top, bot, lift) {
    const q = this.by[id];
    if (!q) return;
    // eyes with a cut of their own bring their own curves (eyes.js)
    const own = this.own && eyeCurves(this, id);
    if (own) [fx, top, bot] = own;
    for (let c = 0; c < q.n; c++) {
      const u = c / (q.n - 1),
        x = fx(u),
        a = top(u, x),
        b = Math.min(a, bot(u, x));
      for (let r = 0; r < q.m; r++) this.put(q, c, r, x, mix(a, b, r / (q.m - 1)), lift ? lift(u, r / (q.m - 1)) : 0);
    }
    if (own) eyeExtras(this, id);
  }
  /** a brush stroke through (x(u), y(u)) with width w(u), cut square to its direction */
  stroke(id, fx, fy, fw, lift) {
    const q = this.by[id];
    if (!q) return;
    const own = this.own && eyeCurves(this, id);
    if (own) [fx, fy, fw] = own;
    for (let c = 0; c < q.n; c++) {
      const u = c / (q.n - 1),
        e = 0.02,
        a = clamp(u - e),
        b = clamp(u + e),
        dx = fx(b) - fx(a),
        dy = fy(b) - fy(a),
        l = Math.sqrt(dx * dx + dy * dy) || 1,
        s = Math.sign(dx) || 1,
        w = fw(u) / 2;
      for (let r = 0; r < q.m; r++) {
        const k = (1 - (2 * r) / (q.m - 1)) * w * s;
        this.put(q, c, r, fx(u) - (dy / l) * k, fy(u) + (dx / l) * k, lift ? lift(u, r / (q.m - 1)) : 0);
      }
    }
    if (own) eyeExtras(this, id);
  }
  blob(id, cx, cy, rx, ry, turn = 0) {
    const q = this.by[id];
    if (!q) return;
    const co = Math.cos(turn),
      si = Math.sin(turn);
    for (let c = 0; c < q.n; c++) {
      const a = -Math.cos((c / (q.n - 1)) * Math.PI),
        h = Math.sqrt(Math.max(0, 1 - a * a));
      for (let r = 0; r < q.m; r++) {
        const X = a * rx,
          Y = (1 - (2 * r) / (q.m - 1)) * h * ry;
        this.put(q, c, r, cx + X * co - Y * si, cy + X * si + Y * co);
      }
    }
  }
  /** work the shapes out again if anything changed. Returns true if P must be uploaded */
  update() {
    if (!this.dirty || !this.moved()) return false;
    this.dirty = false;
    const mask = this.mask;
    this.mask = 0;
    const f = this.f,
      o = this.now,
      init = !!(mask & D_STATIC);
    _f = f;
    _o = o;
    let blushDone = false;
    // ---- blush: one soft band over the nose and both cheeks, highest on the nose. Its rim fades into the skin (see layout)
    if (mask & (D_STATIC | D_BLUSH)) {
      const red = clamp(o.red * (f.blush ?? 1), 0, 1.3);
      if (init || red !== this.lastRed || o.low !== this.lastLow) {
        this.lastRed = red;
        this.lastLow = o.low;
        _red = red;
        this.area('blush', _blushFx, _blushTop, _blushBot);
        blushDone = true;
      }
    }
    // ---- static facial features: built once at init/restyle, never touched on blink/gaze/talk/mood
    if (init) {
      const [nw, nh, ny] = TIPS[f.nose] || TIPS.button;
      this.blob('nose', 0, ny, nw, nh);
      this.stroke(
        'noselit',
        (u) => mix(0.05, 0.66, u) * nw,
        (u) => ny + nh * 0.6 - 0.0016 * u * u,
        (u) => 0.0024 * Math.sin(Math.PI * u),
      );
      if (f.ring)
        this.stroke(
          'ring',
          (u) => -Math.cos(Math.PI * u) * 0.0046,
          (u) => ny - nh * 0.78 - Math.sin(Math.PI * u) * 0.0058,
          () => 0.0021,
        );
      if (f.freckles)
        for (let si = 0; si < 2; si++) {
          const q = SIDES[si][0],
            s = SIDES[si][1];
          for (let i = 0; i < 6; i++) this.blob('freck' + i + q, s * FRECKLES[i][0], FRECKLES[i][1], 0.0013, 0.0012);
        }
      if (f.moles) for (let i = 0; i < f.moles.length; i++) {
        const ml = f.moles[i],
          r = ml[2] ?? 0.0016;
        this.blob('mole' + i, ml[0], ml[1], r, r);
      }
      if (f.plaster) {
        const px = -0.0625,
          py = 1.4215,
          co = Math.cos(-0.32),
          si = Math.sin(-0.32),
          rect = (id, w, h, r, dx = 0, dy = 0) => {
            const q = this.by[id];
            for (let c = 0; c < q.n; c++) {
              const a = X(c / (q.n - 1)),
                e = Math.max(0, Math.abs(a) * w - (w - r)) / r,
                hh = h - r + r * Math.sqrt(Math.max(0, 1 - e * e));
              for (let i = 0; i < q.m; i++) {
                const x = a * w + dx,
                  y = (1 - (2 * i) / (q.m - 1)) * hh + dy;
                this.put(q, c, i, px + x * co - y * si, py + x * si + y * co);
              }
            }
          };
        rect('plasterdark', 0.0193, 0.0077, 0.0055, 0.0004, -0.0011);
        rect('plaster', 0.0188, 0.0075, 0.0055);
        rect('pad', 0.0062, 0.0073, 0.0004);
        rect('holes', 0.0001, 0.0001, 0.0001);
      }
    }
    const fullEyes = !!(mask & (D_STATIC | D_EYES)),
      gazeOnly = !fullEyes && !!(mask & D_GAZE);
    if (fullEyes || gazeOnly) {
      const e = this.e,
        b = this.b,
        size = f.eyeSize ?? 1;
      _e = e;
      _b = b;
      _rx = RX * e.w * size;
      _ry = RY * e.h * size;
      _cx = EX * (f.gap ?? 1);
      _wx = _rx * (1.12 + 0.3 * e.white);
      _ox = 0.06 * _rx;
      _tk = 0.0098 * e.lid * (f.lashes ?? 1);
      _out = 1.02 + 0.42 * e.wing * (f.wing ?? 1);
      _bw = 0.0195 * b.w;
      _bend = (b.bend + o.bc) * 0.0055;
      _browSize = f.browSize ?? 1;
      _gy = this.gy * _ry * 0.12;
      for (let si = 0; si < 2; si++) {
        const q = SIDES[si][0],
          s = SIDES[si][1];
        _s = s;
        _k = clamp(o.open * (f.lid ?? 1) * (1 + (s > 0 ? 0.13 : -0.16) * o.one) * (1 - this.shut), 0, 1.3);
        _z = smooth(0.02, 0.26, _k);
        _cheek = clamp(o.low * (1 + (s > 0 ? -0.3 : 0.4) * o.one), -0.2, 0.8);
        _gx = this.gx * s * _rx * 0.34 - _rx * 0.1;
        if (fullEyes) {
          if (f.shadow) this.stroke('lid' + q, _lidFx, _lidFy, _lidFw);
          this.area('white' + q, _whiteFx, _whiteTop, _whiteBot);
        }
        this.area('eye' + q, _eyeFx, _eyeTop, _eyeBot);
        if (fullEyes) {
          this.stroke('lash' + q, _lashFx, _lashFy, _lashFw, _lashLift);
          this.stroke('crease' + q, _creaseFx, _creaseFy, _creaseFw);
          _ang = b.tilt - o.ba * 0.52 + (s > 0 ? 0.16 : -0.05) * o.one;
          _byy =
            EY +
            RY +
            0.0155 +
            (o.by * 0.0078 + (s > 0 ? 0.0066 : -0.003) * o.one - this.shut * 0.001) +
            (f.browY ?? 0) * 0.006;
          this.stroke('brow' + q, _browFx, _browFy, _browFw);
        }
      }
    }
    const mouthDone = !!(mask & (D_STATIC | D_MOUTH));
    if (mouthDone) this.mouth(o);
    // Record minimal GPU upload ranges (in float elements)
    const ur = this.uploadRanges;
    let uc = 0;
    if (init) {
      ur[0] = 0;
      ur[1] = this.count * 3;
      uc = 1;
    } else {
      if (blushDone) {
        ur[uc * 2] = 0;
        ur[uc * 2 + 1] = this.blushEnd * 3;
        uc++;
      }
      if (fullEyes && mouthDone) {
        ur[uc * 2] = this.eyesStart * 3;
        ur[uc * 2 + 1] = (this.mouthEnd - this.eyesStart) * 3;
        uc++;
      } else if (fullEyes) {
        ur[uc * 2] = this.eyesStart * 3;
        ur[uc * 2 + 1] = (this.eyesEnd - this.eyesStart) * 3;
        uc++;
      } else if (gazeOnly) {
        ur[uc * 2] = this.eyeL.at * 3;
        ur[uc * 2 + 1] = this.eyeL.n * this.eyeL.m * 3;
        uc++;
        ur[uc * 2] = this.eyeR.at * 3;
        ur[uc * 2 + 1] = this.eyeR.n * this.eyeR.m * 3;
        uc++;
        if (mouthDone) {
          ur[uc * 2] = this.mouthStart * 3;
          ur[uc * 2 + 1] = (this.mouthEnd - this.mouthStart) * 3;
          uc++;
        }
      } else if (mouthDone) {
        ur[uc * 2] = this.mouthStart * 3;
        ur[uc * 2 + 1] = (this.mouthEnd - this.mouthStart) * 3;
        uc++;
      }
    }
    this.uploadCount = uc;
    return uc > 0;
  }
  mouth(o) {
    const m = this.m,
      f = this.f,
      say = this.say;
    _o = o;
    _f = f;
    _m = m;
    _mw = 0.0205 * m.w * (f.mouthW ?? 1) * o.mw * (1 - 0.32 * o.mr) * (1 - 0.14 * say);
    _open = o.mo + say * 0.6 * (1 - 0.5 * o.mo);
    _mcx = o.mx * 0.011;
    _vis = smooth(0.02, 0.12, _open);
    _round = clamp(o.mr);
    _y0 = MY + (f.mouthY || 0) * 0.005 + o.my * 0.004 + 0.0045 * _vis;
    _full = Math.max(f.lips || 0, o.mr < 0.5 ? this.trait.lips || 0 : 0);
    this.area('lipup', _lipupFx, _lipupTop, _lipupBot);
    // the red under edge of an open mouth, or a soft lower lip when shut
    this.area('lip', _lipFx, _lipTop, _lipBot);
    this.area('hole', _holeFx, _holeTop, _holeBot);
    this.area('tongue', _tongueFx, _tongueTop, _tongueBot);
    _th = clamp(o.teeth + say * 0.3 * (o.teeth < 0.5));
    this.area('teeth', _teethFx, _teethTop, _teethBot);
    this.stroke('gap', _gapFx, _gapFy, _gapFw);
    // the line of the mouth, running a little past the corners
    this.stroke('line', _lineFx, _lineFy, _lineFw);
    this.area('fang', _fangFx, _fangTop, _fangBot);
    this.area('bunny', _bunnyFx, _bunnyTop, _bunnyBot);
    this.area('gapt', _gaptFx, _gaptTop, _gaptBot);
    this.area('lick', _lickFx, _lickTop, _lickBot);
    // smile lines from the nose past the corners of the mouth, and two short ones by each eye
    if (f.creases) {
      _ck = f.creases * mix(0.55, 1, smooth(0.3, 0.9, o.mc));
      _x1 = Math.max(0.035, _mw + 0.0055);
      _y1 = _y0 + o.mc * 0.006 - 0.004;
      for (let si = 0; si < 2; si++) {
        const q = SIDES[si][0];
        _s = SIDES[si][1];
        this.stroke('fold' + q, _foldFx, _foldFy, _foldFw);
        for (let ci = 0; ci < 2; ci++) {
          const cr = CROWS[ci];
          _cdy = cr[1];
          _ca = cr[2];
          this.stroke(cr[0] + q, _crowFx, _crowFy, _crowFw);
        }
      }
    }
    // a short hook where the smile folds the cheek
    _deep = smooth(0.35, 0.7, o.mc) * clamp(0.4 + 0.5 * o.skew) * (1 - _vis);
    this.stroke('dimple', _dimpleFx, _dimpleFy, _dimpleFw);
    this.stroke('under', _underFx, _underFy, _underFw);
    if (this.whiskers) {
      _gap.half = _mw;
      _gap.mid = _mcx;
      _gap.round = _round;
      this.whiskers.fit(_gap);
      this.combed = true;
    }
  }
}
/** every point of a face follows the head bone */
export const HEAD = INDEX.head;
