// The trail over the sound at Seattle. (R, app) => place, see WORLD.md and docs/notes/cities.md, seattle.md.
import { THREE } from '../../../render.js';
import { city } from '../kit/place.js';
import { CITY } from './map.js';
import { SIGNS } from './signs.js';
import { life } from './life.js';
import { dressLand } from './land.js';
/** the graphics driver needs a second or more for the program that paints the wet ground: it works on it while the rest is being built */
const ahead = (R, mesh) => {
  R.r.setRenderTarget(R.rt);
  const p = R.r.compileAsync(mesh, R.cam, R.scene).catch(() => {});
  R.r.setRenderTarget(null);
  return Promise.race([p, new Promise((r) => setTimeout(r, 6000))]);
};
export default async (R, app) => {
  const land = {},
    place = await city(CITY, { signs: SIGNS, life: (L) => life(L, land) })(R, app);
  for (const m of place.group.children) {
    // what stands far off is painted with its shade, it need not be drawn a second time for the shadows
    if (/\|far$|^near\|(metal|ground)/.test(m.name)) m.castShadow = false;
    // leaves are single sheets
    if (m.name.includes('|leaf') && m.material) m.material.side = THREE.DoubleSide;
    if (m.name === 'near|ground') (land.t = dressLand(m)), await ahead(R, m);
  }
  const drop = place.drop;
  place.drop = () => (land.t?.drop(), drop());
  return place;
};
