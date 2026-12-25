// The Cuando between Zambia and Angola. (R, app) => place, see WORLD.md and docs/notes/cuando.md.
import { city } from '../kit/place.js';
import { CITY } from './map.js';
import { SIGNS } from './signs.js';
import { life } from './life.js';
import { river } from './river.js';
import { land } from './land.js';
import { growth } from './growth.js';
import { fewer } from './fewer.js';
/** the graphics driver needs its time for the programs of land and water. It works on them beside us while everything else is being built */
const ahead = (R, mesh) => {
  R.r.setRenderTarget(R.rt);
  const p = R.r.compileAsync(mesh, R.cam, R.scene).catch(() => {});
  R.r.setRenderTarget(null);
  return Promise.race([p, new Promise((r) => setTimeout(r, 6000))]);
};
export default async (R, app) => {
  const W = river(),
    paints = ahead(R, W.root),
    plants = growth(),
    ground = land(),
    place = await city(CITY, { signs: SIGNS, life: (L) => life(L, W) })(R, app);
  for (const m of place.group.children) {
    if (!m.isMesh) continue;
    // the land has a paint of its own
    if (m.name.startsWith('near|land')) (m.material.dispose(), (m.material = ground.m), (m.castShadow = false)); // prettier-ignore
    // what stands far off is painted with its shade, it need not be drawn a second time for the shadows
    if (m.name.endsWith('|far')) m.castShadow = false;
  }
  const beds = fewer(place.group),
    drop = place.drop;
  place.group.add(W.root, plants.root);
  place.drop = () => (drop(), beds(), W.drop(), plants.drop(), ground.drop());
  await paints;
  return place;
};
