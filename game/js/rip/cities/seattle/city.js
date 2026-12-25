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
/** the lumps that throw the shadow of the yellow trees: one picture of all of them instead of one for each square of the ground */
const oneShadow = (group) => {
  const L = [];
  group.traverse((m) => m.name === 'plant shadows' && L.push(m));
  if (L.length < 2) return;
  const p = [], ix = []; // prettier-ignore
  for (const { geometry: g } of L) {
    const n = p.length / 3;
    for (const v of g.attributes.position.array) p.push(v);
    for (const v of g.index.array) ix.push(v + n);
  }
  const [m, ...rest] = L,
    g = m.geometry;
  g.setIndex(ix);
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.computeBoundingSphere();
  for (const q of rest) q.removeFromParent(), q.geometry.dispose();
};
export default async (R, app) => {
  const land = {},
    place = await city(CITY, { signs: SIGNS, life: (L) => life(L, land) })(R, app);
  oneShadow(place.group);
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
