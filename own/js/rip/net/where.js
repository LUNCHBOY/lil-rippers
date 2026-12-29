// Where somebody is and what they do there, in a few words. It goes to everybody in the room, and only when it changes: friends in other places
// cost nothing else. No page in here: tests run it.
//
//   { at: 'malibu' | '', do: 'walk' | 'ride' | 'battle' | 'watch' | 'shop' | 'box' | 'bench' | 'cup' | 'online' | 'menu',
//     ride, seat                   with 'ride': which one, and which seat of it (0 steers)
//     foe: { id, name, ripper }    with 'battle', when it is against somebody of the place and nobody of the room }
import { check, cleanName } from '../parts/catalogue.js';
import { PLACES } from '../screens.js';
export const DOES = ['walk', 'ride', 'battle', 'watch', 'shop', 'box', 'bench', 'cup', 'online', 'menu'];
/** out in the place, where others can see them walk */
export const OUT = new Set(['walk', 'ride']);
/** a question may be put to them: nothing is on their screen that it could lie over, and they have both hands free */
const FREE = new Set(['walk', 'online']);
export const free = (w) => !w || FREE.has(w.do);
const word = (s, most = 24) => (typeof s === 'string' && s.length <= most && /^[\w.-]+$/.test(s) ? s : '');
export function cleanWhere(o) {
  if (!o || typeof o !== 'object' || !DOES.includes(o.do)) return null;
  const w = { at: typeof o.at === 'string' && Object.hasOwn(PLACES, o.at) ? o.at : '', do: o.do };
  if (w.do === 'ride') Object.assign(w, { ride: word(o.ride), seat: o.seat === 1 ? 1 : 0 });
  if (w.do === 'battle' && o.foe) {
    const ripper = check(o.foe.ripper),
      id = word(o.foe.id);
    if (ripper && id) w.foe = { id, name: cleanName(o.foe.name) || '', ripper };
  }
  return w;
}
