// What the screens use from the other areas, in one place.
// The app is window.rip: importing main.js from a screen would wait for main.js, which is waiting for the screen.
import { open } from '../progress/save.js';
import * as sound from '../fx/sound.js';
import * as cup from '../cup/rivals.js';
export { PARTS, STARTERS, WORN, part, statsOf, strengthAt, strengthOf } from '../parts/catalogue.js';
export { ACHIEVEMENTS, wayTo } from '../progress/achievements.js';
export { RipperMesh, part as partMesh, thumb, shellThumb, partThumb, creature } from '../model/ripper.js';
export const rivals = cup;
/** a sound of the interface: tick pick back buy deny coin open equip name polish, as loud as Settings says.
 *  A sound that fails never stops a button. Returns what plays, or null when there is no such sound */
export const play = (name, o = {}) => {
  const loud = window.rip?.save?.data?.settings?.sound ?? 1;
  if (!loud) return;
  try {
    return sound.play(name, o);
  } catch (e) {
    console.warn(e.message);
  }
};
/** the save. Without one, a new one in memory, so that every screen still works */
export function save(app = window.rip) {
  if (app.save) return app.save;
  const m = new Map();
  return (app.save = open({
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  }));
}
