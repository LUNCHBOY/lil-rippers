// Zuma Beach in Malibu. (R, app) => place, see WORLD.md and docs/notes/cities.md.
import { city } from '../kit/place.js';
import { CITY } from './map.js';
import { SIGNS } from './signs.js';
import { life } from './life.js';
import { beach } from './sea.js';
// Everything else this place needs, by name, so that it is all asked for at once. Otherwise a browser finds one file only after it has read the one before
// it, up to seven times one after the other, and each time costs the whole way to the server and back. tests/city-malibu.test.mjs keeps the list complete.
import './animals.js';
import './beach.js';
import './camp.js';
import './cars.js';
import './corners.js';
import './crowd.js';
import './east.js';
import './far.js';
import './ground.js';
import './hidden.js';
import './hut.js';
import './left.js';
import './look.js';
import './lot.js';
import './paintings.js';
import './people.js';
import './plan.js';
import './rocks.js';
import './rocky.js';
import './secrets.js';
import './shack.js';
import './still.js';
import './prone.js';
import './surfers.js';
import './boards.js';
import './surf.js';
import './waves.js';
import './town.js';
import './van.js';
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
import '../kit/sound.js';
import '../kit/things.js';
/** the graphics driver needs a second or more for the program that paints the sea. It works on it beside us while everything else is being built, and
 *  you arrive when both are done: the first picture must not stand still */
const ahead = (R, mesh) => {
  R.r.setRenderTarget(R.rt);
  const p = R.r.compileAsync(mesh, R.cam, R.scene).catch(() => {});
  R.r.setRenderTarget(null);
  return Promise.race([p, new Promise((r) => setTimeout(r, 6000))]);
};
export default async (R, app) => {
  const sea = beach(),
    paints = ahead(R, sea.mesh),
    place = await city(CITY, { signs: SIGNS, life: (L) => life(L, sea) })(R, app);
  // Everything else has its programs made now, all at the same time, and unseen. The first picture is drawn as soon as we give the place back, and would
  // ask for them one after the other: a second in which nothing moves
  place.group.visible = false;
  await Promise.all([paints, ahead(R, place.group)]);
  // what stands far off is painted with its shade, it need not be drawn a second time for the shadows
  for (const m of place.group.children) if (m.name.endsWith('|far')) m.castShadow = false;
  return place;
};
