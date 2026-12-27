// The plain bowl, for whoever draws only that one. The ground of every arena is in rip/arena/shape.js, and the battle rolls on battle.land.
import { shapeOf } from '../arena/shape.js';
const S = shapeOf('round'),
  o = { gx: 0, gz: 0 };
export const R = S.R,
  FOOT = S.foot,
  TOP = S.top;
/** height of the surface at this distance from the middle, and how steep it is there (rise per metre outwards) */
export const bowlY = (r) => S.y(r, 0);
export const bowlSlope = (r) => S.slope(r, 0, o).gx;
