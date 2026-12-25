// The old port of Marseille. (R, app) => place, see WORLD.md and docs/notes/marseille.md.
import { city } from '../kit/place.js';
import { CITY } from './map.js';
import { SIGNS } from './signs.js';
import { life } from './life.js';
import { water } from './water.js';
/** the graphics driver works on the water's program beside us while the rest is being built: the first picture must not stand still */
const ahead = (R, mesh) => {
  R.r.setRenderTarget(R.rt);
  const p = R.r.compileAsync(mesh, R.cam, R.scene).catch(() => {});
  R.r.setRenderTarget(null);
  return Promise.race([p, new Promise((r) => setTimeout(r, 6000))]);
};
export default async (R, app) => {
  const sea = water(),
    paints = ahead(R, sea.mesh),
    place = await city(CITY, { signs: SIGNS, life: (L) => life(L, sea) })(R, app);
  await paints;
  // what stands far off is painted with its shade, it need not be drawn a second time for the shadows
  for (const m of place.group.children) if (m.name.endsWith('|far')) m.castShadow = false;
  return place;
};
