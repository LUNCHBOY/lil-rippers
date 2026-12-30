// The Kavango between Namibia and Angola. (R, app) => place, see WORLD.md and docs/notes/cuando.md.
import { city } from '../kit/place.js';
import { CITY } from './map.js';
import { SIGNS } from './signs.js';
import { life } from './life.js';
import { river } from './river.js';
import { land } from './land.js';
import { growth } from './growth.js';
import { fewer } from './fewer.js';
// Everything else this place needs, by name, so that it is all asked for at once. Otherwise a browser finds one file only after it has read the one before
// it, up to seven times one after the other, and each time costs the whole way to the server and back. tests/city-cuando.test.mjs keeps the list complete.
import './beasts.js';
import './boats.js';
import './camp.js';
import './far.js';
import './grain.js';
import './ground.js';
import './herd.js';
import './look.js';
import './more.js';
import './near.js';
import './people.js';
import './places.js';
import './plan.js';
import './quilt.js';
import './secrets.js';
import './tent.js';
import './thorn.js';
import './village.js';
import './wild.js';
import './yard.js';
import '../kit/build.js';
import '../kit/doc.js';
import '../kit/draw.js';
import '../kit/layer.js';
import '../kit/life.js';
import '../kit/pets.js';
import '../kit/plan.js';
import '../kit/herd.js';
import '../kit/shine.js';
import '../kit/signs.js';
import '../kit/soul.js';
import '../kit/sound.js';
import '../kit/things.js';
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
    place = await city(CITY, { signs: SIGNS, life: (L) => (life(L, W), L.each(() => L.app?.cam && plants.look(L.app.cam))) })(R, app);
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
  // Everything else has its programs made now, all at the same time, and unseen. The first picture is drawn as soon as we give the place back, and would
  // ask for them one after the other: a second in which nothing moves
  place.group.visible = false;
  await Promise.all([paints, ahead(R, place.group)]);
  return place;
};
