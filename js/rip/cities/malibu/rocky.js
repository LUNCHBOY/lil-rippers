// Two things that belong to what is hidden here and never move: the hollow under the headland, and a seat on the roof of the tower.
import { disc, floorOn } from '../kit/draw.js';
import { boulder } from './rocks.js';
import { CAVE } from './hidden.js';
import { C } from './look.js';
import { G as PLAN } from './plan.js';
const { PI } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o });
/** a hollow in the foot of the headland. What lies in it opens now and then, and then the rock over it shines */
export function hollow(out) {
  const { x, z } = CAVE;
  // two shoulders and a lid that has slid down on them: what is dark lies well behind all three
  boulder(out, x - 0.12, -0.2, z + 0.98, [0.5, 0.42], 1.35, 41, { c: C.rock2 });
  boulder(out, x - 0.12, -0.2, z - 0.93, [0.48, 0.4], 1.5, 42, { c: C.rock });
  boulder(out, x - 0.16, 1.0, z + 0.03, [0.62, 1.3], 0.62, 43, { c: C.rock4 });
  // three skins of shade, one inside the other, no two with the same outline
  for (const [e, c, P] of [
    [0.34, '#6f5670', [[-0.98, -0.2], [0.98, -0.2], [0.95, 0.8], [0.7, 1.4], [-0.72, 1.4], [-0.98, 0.7]]],
    [0.32, '#43395e', [[-0.6, -0.2], [0.64, -0.2], [0.6, 0.55], [0.36, 0.98], [-0.2, 1.08], [-0.55, 0.72]]],
    [0.3, '#262a4c', [[-0.46, -0.2], [0.47, -0.2], [0.42, 0.42], [0.14, 0.8], [-0.24, 0.76], [-0.45, 0.4]]],
  ]) out.poly(P.map(([a, y]) => [x - e, y, z - a]), W(c, { two: 1 })); // prettier-ignore
  floorOn(out, disc(x - 0.05, z, 0.62, 12, 0.8), '#2f8fa8', 0.0);
}
/** what somebody has left up there: a cushion and a thermos, both look to the sea */
export function seat(out) {
  out.in(...PLAN.at('tower', 0.75, -0.75, 0), (PLAN.tower.rot * PI) / 180, (q) => {
    const y = PLAN.tower.size[1] + 2.37;
    (q.box([0, y + 0.06, 0], [0.62, 0.1, 0.5], W(C.red)), q.box([0, y + 0.115, 0], [0.62, 0.012, 0.12], W(C.white)));
    q.lathe([0.48, y, 0.1], [[0.055, 0], [0.055, 0.2], [0.04, 0.23], [0.045, 0.24], [0.045, 0.3], [0, 0.3]], W(C.teal, { seg: 10 })); // prettier-ignore
  });
}
