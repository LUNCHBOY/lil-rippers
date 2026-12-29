// What the shop uses from the other areas, in one place.
import { open } from '../progress/save.js';
export { LOOKS, PARTS, statsOf } from '../parts/catalogue.js';
export { STANDS } from '../tour/cities.js';
export { wayTo } from '../progress/achievements.js';
export { RipperMesh, part as partMesh, partThumb, creature } from '../model/ripper.js';
export { play } from '../ui/deps.js';
export { itemPic } from '../ui/looks.js';
/** the save. Without one, a new one in memory */
export function save(app) {
  if (app.save) return app.save;
  const m = new Map();
  return (app.save = open({
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  }));
}
/** what a trail is made with: { trail }. Fetched when somebody first turns to the trails */
export const trails = () => import('../fx/trails.js').catch(() => ({}));
