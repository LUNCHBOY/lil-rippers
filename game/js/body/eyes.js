// Eyes and brows with a cut of their own: a bowed upper lid with a highest point, tipped lids, a lower lid that becomes a bow in a smile,
// short lashes at the corner, a coloured eye with a dark middle, a brow with a highest point. What the numbers mean stands at EYES in
// face.js. Face.area() and Face.stroke() ask here for the curves of those strips; everybody else keeps the curves face.js draws itself.
import { EX, EY, RX, RY, DARK, ASIDE, whole } from './face.js';
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v),
  mix = (a, b, k) => a + (b - a) * k,
  smooth = (a, b, v) => {
    const t = clamp((v - a) / (b - a));
    return t * t * (3 - 2 * t);
  },
  X = (u) => mix(-1, 1, u),
  oval = (v, n) => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(v), n)), 1 / n),
  /** 0 at the highest point p, 1 at both ends (-1 and 1): a bow that need not be highest in the middle */
  fall = (v, p) => ((v - p) / (v < p ? 1 + p : 1 - p)) ** 2;

// the eye being drawn: set by look() for one side, read by the curves below, so that no picture makes new functions
let f, e, b, o, shut;
let s, rx, ry, cx, k, z, cheek, wx, ox, smile, tilt, v0, v1, gx, gy, tk, out, ang, bw, bend, byy, pin, len, px, py, lean;

const slant = (v) => ((e.slant || 0) - tilt * 0.62 * (v > 0 ? 1 : 0.95)) * v * rx,
  // both lids tipped together, and the bow of the upper one
  tip = (v) => (e.turn || 0) * v * rx,
  bow = (v) => (e.bow ? e.bow * ry * fall(v, e.peak) : 0.0035 * v * v),
  lidY = (v) => EY + ry * (2 * k - 1) - bow(v) + slant(v) + tip(v),
  under = (v) =>
    EY - ry * mix(1, e.up ? 0.6 : 0.1, cheek) * oval(v, e.sq) + (e.up || 0) * ry * (1 - v * v) * smile + tip(v),
  base = (v) =>
    e.arch
      ? mix(under(v), EY + ry * (e.arch * (1 - v * v) - 0.5 * oval(v, 5)) + tip(v), smile * smooth(0.35, 0.75, k))
      : under(v),
  shutY = (v) => EY - ry * 0.24 + (o.arc * (1 - v * v) - 0.45 * o.arc) * ry * 0.72 + slant(v) * 0.4 + tip(v),
  lo = (v) => mix(shutY(v), base(v), z),
  up = (v) => Math.max(lo(v), mix(shutY(v), Math.min(lidY(v), EY + ry * oval(v, e.sq) + tip(v)), z)),
  open = (v) => lidY(v) > base(v) + 0.0004,
  across = (x) => clamp((x - ox) / wx, -1, 1),
  lx = (u) => mix(v0 - 0.04, out, u),
  ly = (v) => (v <= v1 ? up(clamp(v, v0, v1)) : up(v1) + (v - v1) * rx * mix(0.25, 0.62, z)),
  crown = (v) => ly(v) + tk * 0.3;

/** strip -> its curves: x, top, bottom for a filled one; x, y, width (and lift) for a stroke */
const CURVES = {
  lid: [
    (u) => s * (cx + X(u) * wx * 1.05),
    (u) => up(X(u) * 0.9) + 0.0035,
    (u) => 0.009 * Math.sin(Math.PI * mix(0.05, 0.95, u)) * (0.4 + 0.6 * z),
  ],
  white: [
    (u) => s * (cx + ox + X(u) * wx),
    (u) => up(X(u)) - 0.0004,
    (u) => mix(shutY(X(u)), EY + (base(X(u)) - EY) * 0.93, z),
  ],
  eye: [
    (u) => s * (cx + clamp(gx + X(u) * rx * DARK, ox - wx, ox + wx)),
    (u) => {
      const v = X(u),
        w = across(gx + v * rx * DARK);
      return Math.min(up(w), Math.max(lo(w), EY + gy + ry * 1.02 * oval(v, e.sq)));
    },
    (u) => {
      const v = X(u),
        w = across(gx + v * rx * DARK);
      return Math.min(
        up(w),
        Math.max(lo(w) - 0.0006, EY + gy - ry * mix(1.02, e.up || e.arch ? 0.6 : 0.1, cheek) * oval(v, e.sq)),
      );
    },
  ],
  // light eyes: the dark in the middle hangs from the lid and leaves the colour below and beside it
  pupil: [
    (u) => s * (cx + clamp(gx + X(u) * rx * f.pupil, ox - wx, ox + wx)),
    (u) => up(across(gx + X(u) * rx * f.pupil)),
    (u) => {
      const w = across(gx + X(u) * rx * f.pupil);
      return Math.min(up(w), Math.max(lo(w), EY + gy + ry * (0.3 - f.pupil * oval(X(u), 2))));
    },
  ],
  // the lid line: heavy, thickest past the middle, ending in a flick
  lash: [
    (u) => s * (cx + ox + lx(u) * wx),
    (u) => crown(lx(u)),
    (u) => tk * smooth(0, 0.3, u) * (0.55 + 0.45 * smooth(0.2, 0.62, u)) * (1 - smooth(0.74, 1, u) * 0.97),
  ],
  // two short lashes above the flick
  fan: [
    (u) => px + s * len * lean * u,
    (u) => py + len * (0.55 * u + 0.35 * u * u) * mix(0.3, 1, z),
    (u) => tk * 0.62 * (1 - u * 0.96),
  ],
  // one short fold above the lid, only when it hangs
  crease: [
    (u) => s * (cx + ox + mix(-0.55, 1.0, u) * wx),
    (u) => up(mix(-0.5, 0.8, u)) + 0.0075 + 0.001 * Math.sin(Math.PI * u),
    (u) =>
      Math.sin(Math.PI * u) *
      (e.bow ? 0 : e.hood ? 0.0021 * z : 0.0013 * smooth(0.72, 0.5, k) * smooth(0.08, 0.3, k)),
  ],
  brow: [
    (u) => s * (cx + 0.0025 + X(u) * bw),
    (u) => byy + ang * X(u) * bw + bend * (1 - (b.peak ? fall(X(u), b.peak) : X(u) ** 2)) - 0.002 * smooth(0.55, 1, u),
    (u) =>
      0.0092 *
      b.t *
      (f.browSize ?? 1) *
      mix(1, b.taper * 0.4, smooth(0.3, 1, u)) *
      (0.62 + 0.38 * smooth(0, 0.16, u)),
  ],
};

/** work out one side of a face: q 'l' or 'r' */
function look(face, q) {
  f = face.f;
  e = face.e;
  b = face.b;
  o = face.now;
  shut = face.shut;
  s = q === 'l' ? 1 : -1;
  // look.face.mild: that much of a scowl or a smirk is left out, for somebody whose lids and brows would make a glare of it
  const m = f.mild || 0,
    less = (v) => (v < 0 ? v * (1 - m) : v),
    one = o.one * (1 - 0.6 * m),
    size = f.eyeSize ?? 1;
  tilt = less(o.tilt);
  rx = RX * e.w * size;
  ry = RY * e.h * size;
  cx = EX * (f.gap ?? 1);
  k = clamp(o.open * (f.lid ?? 1) * (1 + (s > 0 ? 0.13 : -0.16) * one) * (1 - shut), 0, 1.3);
  z = smooth(0.02, 0.26, k);
  cheek = clamp(o.low * (1 + (s > 0 ? -0.3 : 0.4) * one), -0.2, 0.8);
  // the whole eye: a little wider than the dark, more on the outside and below
  wx = rx * whole(e);
  ox = 0.06 * rx;
  smile = smooth(0.15, 0.4, o.mc);
  // a bowed lid meets the lower one before the end of the oval: that is where its line starts, and where the flick leaves it
  v0 = -1;
  v1 = 0.9;
  if (e.bow && z > 0) {
    while (v0 < e.peak - 0.1 && !open(v0)) v0 += 0.03;
    while (v1 > e.peak + 0.1 && !open(v1)) v1 -= 0.03;
    v0 = mix(-1, v0, z);
    v1 = mix(0.9, v1, z);
  }
  // the dark slides inside the white when they look aside
  gx = face.gx * s * rx * 0.34 - rx * ASIDE;
  gy = face.gy * ry * 0.12;
  tk = 0.0098 * e.lid * (f.lashes ?? 1);
  out = 1.02 + 0.42 * e.wing * (f.wing ?? 1);
  ang = b.tilt - less(o.ba) * 0.52 + (s > 0 ? 0.16 : -0.05) * one;
  bw = 0.0195 * b.w;
  bend = (b.bend + o.bc) * 0.0055;
  byy =
    EY + RY + 0.0155 + (less(o.by) * 0.0078 + (s > 0 ? 0.0066 : -0.003) * one - shut * 0.001) + (f.browY ?? 0) * 0.006;
}

/** after the strips of a face are laid out: does it need the curves here? */
export function ownEyes(face) {
  const { f, e, b, by } = face;
  // a glance uploads only the dark of each eye, where the face keeps those ranges (eyeL, eyeR): the pupil lies right behind it
  if (f.pupil && face.eyeL)
    for (const [key, q] of [['eyeL', 'l'], ['eyeR', 'r']]) // prettier-ignore
      face[key] = { at: by['eye' + q].at, n: 1, m: by['eye' + q].n * by['eye' + q].m + by['pupil' + q].n * by['pupil' + q].m };
  return !!(e.bow || e.arch || e.turn || e.fan || b.peak || f.pupil || f.mild);
}
const PART = /^(lid|white|eye|pupil|lash|fan|crease|brow)([01]?)([lr])$/,
  parts = new Map();
/** the curves of that strip, or nothing if it is not part of an eye */
export function eyeCurves(face, id) {
  let p = parts.get(id);
  if (p === undefined) parts.set(id, (p = PART.exec(id)));
  if (!p) return null;
  // every eye begins with one of these three; the strips after it use the same numbers
  if (p[1] === 'lid' || p[1] === 'white' || p[1] === 'eye') look(face, p[3]);
  if (p[1] === 'fan') {
    pin = +p[2];
    const v = v1 - (pin ? 0.36 : 0.02);
    len = tk * (pin ? 0.75 : 0.95) * e.fan;
    lean = pin ? 0.85 : 1.25;
    px = s * (cx + ox + v * wx);
    py = crown(v);
  }
  return CURVES[p[1]];
}
/** strips only these eyes have: drawn right after the one they belong to */
export function eyeExtras(face, id) {
  const q = id.slice(-1);
  if (id === 'eye' + q && face.f.pupil) face.area('pupil' + q);
  if (id === 'lash' + q && face.e.fan) for (const i of [0, 1]) face.stroke('fan' + i + q);
}
