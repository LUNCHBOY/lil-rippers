// Mount Timpanogos. (R, app) => place, see WORLD.md and docs/notes/cities.md, timp.md.
import { city } from '../kit/place.js';
import { CITY } from './map.js';
import { SIGNS } from './signs.js';
import { life } from './life.js';
import { dress } from './paint.js';
/** the graphics driver needs a while for the program that paints the ground: it works on it while the rest is being built */
const ahead = (R, mesh) => {
  R.r.setRenderTarget(R.rt);
  const p = R.r.compileAsync(mesh, R.cam, R.scene).catch(() => {});
  R.r.setRenderTarget(null);
  return Promise.race([p, new Promise((r) => setTimeout(r, 6000))]);
};
export default async (R, app) => {
  const place = await city(CITY, { signs: SIGNS, life })(R, app);
  let paint = null;
  for (const m of place.group.children) {
    // what stands far off is painted with its shade, and nobody is meant to walk in the shade of a whole mountain: neither need be drawn again for the shadows
    if (/\|far$|^near\|(metal|ground)/.test(m.name)) m.castShadow = false;
    if (m.name === 'near|ground') (paint = dress(m)), await ahead(R, m);
  }
  const drop = place.drop;
  place.drop = () => (paint?.drop(), drop());
  return place;
};
