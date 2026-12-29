// What a ripper in the people's style is drawn with: ink eyes, brows that act, a band of blush, a grin that is one shape, locks of fur cut like
// paper. A head asks for the ink eyes and the soft light with the fourth number of `pupil`: [wide, high, white, 2], or 3: without the flick. Runs in node.
import { T, FLAG, poly, curve, circle, smooth, rod, slope } from './geo.js';
import { S } from './colours.js';
import { eyes, mark } from './face.js';
const { sin, cos, min, max, PI, hypot } = Math;
/** two eyes. way: where the one on their left is. size: of the field an eye is drawn in, the dark of it is `pupil` times that */
export const inkEyes = (s, f, way, size, o = {}) => eyes(s, f, way, size, { bulge: 0.02, n: 30, ...o });
/** short, fat, thick towards the nose, thin outside. They move with the mood by themselves. spin: minus lifts the end at the nose, plus lowers it: that looks mean */
const BROW = curve([[-1, 0.1], [-0.82, 0.82], [-0.2, 1], [0.5, 0.62], [1, -0.35], [0.4, -0.3], [-0.3, -0.35], [-0.85, -0.6]], 4); // prettier-ignore
/** other brows, for `out`: no two rippers have the same face. dab: a round spot. heavy: a thick block, lower outside. thin: a fine high arch.
 *  tuft: a torn feather or lock that points outwards */
export const BROWS = {
  dab: circle(1, 14),
  heavy: curve([[-1, -0.2], [-0.92, 0.85], [-0.3, 1], [0.5, 0.75], [1, -0.1], [0.85, -0.85], [0.1, -0.6], [-0.6, -0.8]], 3), // prettier-ignore
  thin: curve([[-1, -0.5], [-0.6, 0.5], [0, 0.95], [0.6, 0.5], [1, -0.7], [0.5, 0.05], [0, 0.4], [-0.5, 0]], 3), // prettier-ignore
  tuft: poly([[-1, -0.35, 0.2], [-0.7, 0.8, 0.2], [0.1, 0.7, 0.2], [1.1, 0.9], [0.45, 0.05, 0.1], [0.8, -0.5], [-0.2, -0.65, 0.2]]), // prettier-ignore
};
export const brows = (s, f, way, size = [0.2, 0.075], spin = -0.1, slot = S.pupil, o = {}) =>
  s.both(() => s.decal(f, { way, size, spin, slot, out: BROW, lift: 0.042, sink: 0.085, rings: 3, flag: FLAG.brow, ...o }));
/** what the brows do in a mood, out of the numbers the lids have anyway. e: lid, lean, lower lid. unit: metres in one unit of the head
 *  Never lower at the nose than outside: nobody looks mean */
export function browOf(u, e, unit) {
  const shut = e[0] > 0.45 ? 1 : 0,
    up = (shut ? 0.07 : max(-0.05, min(0.15, -e[0] * 0.4))) + (e[4] < -0.9 ? -0.13 : 0),
    slant = max(0, min(0.09, -e[1] * 0.2 + (e[4] < -0.9 ? 0.06 : 0)));
  u.uBrow.value.set(up * unit, slant * unit);
}
/** one band of hot pink over nose and cheeks. On a face with a snout it is two, one on each cheek (snout: true) */
const FIELD = Array.from({ length: 20 }, (_, i) => {
  const [x, y] = [cos((i / 20) * PI * 2), sin((i / 20) * PI * 2)];
  return [Math.sign(x) * Math.abs(x) ** 0.7, Math.sign(y) * Math.abs(y) ** 0.7];
});
/** it runs out softly into what is under it (skin.js). on: the colour that is, S.fur, or (e) => colour if the two sides differ */
export const blush = (s, f, way, size, { snout, on = S.fur, ...o } = {}) => {
  const lay = (e) => s.decal(f, { way, size: size.map((v) => v * 1.3), slot: typeof on === 'function' ? on(e) : on, out: FIELD, lift: 0.016, rings: 3, flag: FLAG.blush, wrap: !snout, ...o }); // prettier-ignore
  snout ? s.both(lay) : lay(1);
};
/** a grin that is one shape: a wide wedge, higher on one side, one white block of teeth, and a tongue. It belongs to the shut mouth and goes when
 *  the mouth opens. No line around it, none beside it */
export function grin(s, f, way, [w, t], o = {}) {
  const lift = o.lift ?? 0.02,
    from = o.from || [0, 0, 0],
    k = o.skew ?? 0.22,
    top = (x) => 0.42 * x * x + k * x,
    edge = [-1, -0.5, 0, 0.5, 1].map((x) => [x, top(x) + 0.2]),
    out = curve([...edge, [0.72, -0.35 + k * 0.4], [0.1, -0.95], [-0.62, -0.55]], 4),
    teeth = poly([...[-0.88, -0.45, 0, 0.45, 0.9].map((x) => [x, top(x) + 0.17]), [0.7, top(0.7) - 0.42, 0.1], [0.06, -0.68, 0.2], [-0.62, top(-0.62) - 0.46, 0.1]]); // prettier-ignore
  s.shut(() => {
    s.decal(f, { from, way, size: [w, t], out, slot: o.dark ?? S.mark, lift, rings: 3, wrap: o.wrap });
    if (o.teeth !== false) s.decal(f, { from, way, size: [w, t], out: teeth, slot: S.white, lift: lift + 0.016, rings: 2, wrap: o.wrap });
    if (o.tongue) s.decal(f, { from, way: [way[0], way[1] - t * 0.6, way[2]], size: [w * 0.42, t * 0.26], out: circle(1, 16), slot: S.pink, lift: lift + 0.016, rings: 2, wrap: o.wrap }); // prettier-ignore
  });
}
/** the same as a thing of its own, in another colour, laid on. flat: how much thinner than wide. fine: false in the toy, where every triangle counts */
export const blade = (s, pts, r, slot, flat = 0.45, up, fine = true) =>
  s.tube(smooth(pts, fine ? 4 : 3), (t) => r * (t < 0.3 ? 0.62 + 0.38 * sin((t / 0.3) * PI * 0.5) : (1 - ((t - 0.3) / 0.7) ** 1.7) * 0.985 + 0.015), slot, fine ? 8 : 6, { flat, up }); // prettier-ignore
/** a limb that tapers and bends as if it had a bone: thick at a, thin at the joint b, full again at the end c */
export const bone = (pts, r) => {
  const f = pts.slice(1).map((p, i) => rod(pts[i], p, r[i], r[i + 1]));
  return (x, y, z) => f.reduce((d, q) => min(d, q(x, y, z)), Infinity);
};
/** straight through to the skin from in front: where to put something on a shape */
export const onSkin = (f, [x, y], z = 2) => {
  for (let i = 0; i < 60; i++) z -= f(x, y, z) * 0.6;
  const n = slope(f, [x, y, z], 0.02);
  return { at: [x, y, z], out: [n[0], n[1], n[2]], T: () => T().move(x, y, z).turn('y', Math.atan2(n[0], n[2])).turn('x', -Math.asin(n[1] / hypot(n[0], n[1], n[2]))) }; // prettier-ignore
};
/** an outline with points added along its long sides, so that a large flat plane follows a round head. c: as for poly */
export const cut = (c, step = 0.12) => {
  const p = poly(c, 0.6);
  return p.flatMap((a, i) => {
    const b = p[(i + 1) % p.length],
      n = max(1, Math.round(hypot(a[0] - b[0], a[1] - b[1]) / step));
    return Array.from({ length: n }, (_, k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  });
};
