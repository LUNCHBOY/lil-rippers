// A creature's head for a page, or only its shape while you do not have it.
import { from } from '../../ui/el.js';
import { HEADS } from '../model/heads.js';
import { partThumb } from '../ui/deps.js';
const DARK = '#6d5f96';
/** only the outline of somebody, in one colour */
export function shade(c, colour = DARK) {
  const g = c.getContext('2d');
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = colour;
  g.fillRect(0, 0, c.width, c.height);
  g.restore();
  return c;
}
const BAG = `<svg viewBox="0 0 100 100"><path fill="${DARK}" d="M50 14C74 14 86 34 86 56C86 78 72 90 50 90C28 90 14 78 14 56C14 34 26 14 50 14Z"/><path fill="#f3dfc4" d="M36 44C36 30 64 28 65 44C65 54 55 54 55 63H45C45 50 54 50 54 44C54 39 46 40 46 46Z"/><path fill="#f3dfc4" d="M45 68H55V78H45Z"/></svg>`; // prettier-ignore
/** those nobody has made yet are a closed bag */
export function headOf(app, id, yours, px = 160) {
  if (!HEADS[id]) return from(BAG);
  const c = partThumb(app.R, 'core', id, px);
  return yours ? c : shade(c);
}
