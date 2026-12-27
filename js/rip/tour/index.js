// The tour of the save that is open, with the people of the cities that have been loaded.
//
//   import { tour, load } from '../tour/index.js'
//   tour()            the rules of rules.js on app.save: tour().city('mexico'), tour().after(result), tour().tickets ...
//   await load(id)    -> { locals, hero, riplord } of a city or the alley, or null when it has none yet
import { save } from '../ui/deps.js';
import { STANDS, isCity } from './cities.js';
import { rules } from './rules.js';
import { everywhere } from './everywhere.js'; // for now
const known = {},
  made = new WeakMap();
export const people = (id) => known[id] || null;
/** for scenes: people for a city that is not built yet */
export function lend(id, them) {
  known[id] = them;
  STANDS.add(id);
}
export function tour(app = window.rip) {
  const s = save(app);
  let t = made.get(s);
  if (!t) made.set(s, (t = everywhere(rules(s, people), s)));
  return t;
}
export async function load(id) {
  if (known[id]) return known[id];
  try {
    if (id === 'alley') {
      const m = await import('../folk/neighbours.js');
      return (known[id] = {
        locals: m.NEIGHBOURS.filter((n) => n.id !== m.RIPLORD?.id),
        hero: null,
        riplord: m.RIPLORD || null,
      });
    }
    if (!isCity(id) || !STANDS.has(id)) return null;
    const m = await import(`../cities/${id}/people.js`);
    return (known[id] = { locals: m.LOCALS || [], hero: m.HERO || null, riplord: m.RIPLORD || null });
  } catch (e) {
    console.warn(`nobody in ${id}:`, e.message);
    return null;
  }
}
