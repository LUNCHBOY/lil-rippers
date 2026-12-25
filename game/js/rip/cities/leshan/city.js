import { city } from '../kit/place.js';
import { CITY } from './map.js';
import { SIGNS } from './signs.js';
import { river } from './river.js';
/** the graphics driver works on the river's program while everything else is being built, and you arrive when both are done */
const ahead = (R, mesh) => {
  R.r.setRenderTarget(R.rt);
  const p = R.r.compileAsync(mesh, R.cam, R.scene).catch(() => {});
  R.r.setRenderTarget(null);
  return Promise.race([p, new Promise((r) => setTimeout(r, 6000))]);
};
export default async (R, app) => {
  const water = river(),
    paints = ahead(R, water.root),
    place = await city(CITY, {
      signs: SIGNS,
      life(L) {
        L.group.add(water.root);
        L.each((dt) => water.tick(dt));
        L.done.push(() => water.drop());
      },
    })(R, app);
  await paints;
  // what stands far off is painted with its shade, it need not be drawn a second time for the shadows
  for (const m of place.group.children) if (m.name.endsWith('|far')) m.castShadow = false;
  return place;
};
