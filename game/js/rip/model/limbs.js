// What the bodies are put together from: limbs, toes, a collar, an open mouth, feathers. Used by bodies.js and tour-bodies.js
import { T, poly, curve, circle, rod } from './geo.js';
import { S } from './colours.js';
const { PI, abs } = Math;
/** a limb: a rod, skinned. Where two of them meet in different colours the lower one begins a little thinner, or they flicker through each other */
export const limb = (s, h, L, r0, r1, slot) => {
  const R = 0.62;
  s.net(rod([0, 0, 0], [0, -L, 0], r0, r1), [-R, -L - 0.62, -R, R, r0 + 0.2, R], h, slot);
};
export const toes = (s, x, y, z, k, slot = S.mark) => {
  for (const e of [-1, 1]) {
    s.push(
      T()
        .move(x + e * 0.075 * k, y, z)
        .turn('x', 0.2),
    );
    s.ball(0.016 * k, 0.075 * k, 0.05 * k, slot, 6, 4);
    s.pop();
  }
};
export const ring = (s, y, r, tall, slot, light, dark) =>
    s.lathe([[r - 0.08, y - tall, dark], [r - 0.01, y - tall, dark], [r + 0.03, y - tall * 0.6, slot], [r + 0.03, y + tall * 0.4, light], [r - 0.02, y + tall, slot], [r - 0.1, y + tall, slot]], 26); // prettier-ignore
/** a wide open mouth on a skin: dark, a tongue, two teeth. w and t are half sizes */
export function shout(s, f, at, w, t, o = {}) {
  const [x, y, z] = at,
    way = o.way || [0, y, z],
    lift = o.lift ?? 0.05,
    // on a long snout: from where in it the mouth is thrown on the skin
    from = o.from || [0, 0, 0],
    D = curve([[-1, 0.86], [-0.5, 0.66], [0, 0.6], [0.5, 0.66], [1, 0.86], [0.88, -0.2], [0, -1], [-0.88, -0.2]], 4); // prettier-ignore
  s.push(T().move(-x, -y, -z));
  s.decal(f, { from, way, out: D, size: [w, t], slot: S.pupil, lift, rings: 4, wrap: true });
  s.decal(f, { from, way: [way[0], way[1] - t * 0.42, way[2]], out: circle(1, 18), size: [w * 0.55, t * 0.4], slot: o.tongue ?? S.x2, lift: lift + 0.018, bulge: 0.03, rings: 3, wrap: true }); // prettier-ignore
  // one funny little tooth, never two
  if (o.tooth) s.decal(f, { from, way: [way[0] + w * 0.42, way[1] + t * 0.5, way[2]], out: poly([[-0.8, 0.9], [0.8, 0.9], [0.62, -0.8, 0.4], [-0.62, -0.8, 0.4]]), size: [w * 0.17, t * 0.24], slot: S.white, lift: lift + 0.03, rings: 2, wrap: true }); // prettier-ignore
  s.pop();
}
/** broad feathers and their tips: [length, half width, turn, how far forward] */
export const feathers = (s, list, slot, tip) => {
  for (const [L, w, a, y] of list) {
    s.push(
      T()
        .turn('z', a)
        .move(0, 0, y)
        .turn('x', PI / 2),
    );
    const out = (l0, l1) => poly([[-w * 0.55, -l0], [-w, -l0 - (l1 - l0) * 0.45, 0.2], [-w * 0.8, -l1, w * 0.7], [w * 0.8, -l1, w * 0.7], [w, -l0 - (l1 - l0) * 0.45, 0.2], [w * 0.55, -l0]]), // prettier-ignore
      side = (c) => ({ b: 0.03, bl: 0.03, top: c, side: c, edge: c, low: c, lift: (x) => -abs(x) * 0.15, cuts: [[0, 0, 0, 1]] }); // prettier-ignore
    s.plate(out(-0.05, L), { y0: -0.045, y1: 0.045, ...side(slot) });
    s.plate(out(L * 0.66, L * 1.02), { y0: -0.05, y1: 0.06, ...side(tip) });
    s.pop();
  }
};
