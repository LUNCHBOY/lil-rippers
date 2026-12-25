// The four cities as data. Plain, runs in node. Their places are in rip/cities/<id>/, their people in rip/cities/<id>/people.js.
//
//   PLACE[id]   name      as it is written on the map          line    the corner of it you walk about in
//               hello     what they say there                  own     its name as people there write it, for the stamp
//               at        [longitude, latitude]                arena   the ground of its bowl, see words.js
//               find hero the two creatures                    colour  of its page and its ink
//   STANDS      the ids whose place is finished. The others are pencil drawings that say "Soon"
import { CITIES } from '../screens.js';
export { CITIES };
export const PLACE = {
  mexico: { name: 'Mexico City', line: 'Café quarter', hello: '¡Hola!', own: 'Ciudad de México', at: [-99.1, 19.4], arena: 'hill', find: 'axolotl', hero: 'colibri', colour: '#e8447a' }, // prettier-ignore
  orem: { name: 'Orem', line: 'The mall', hello: 'Hi there!', own: 'Orem, Utah', at: [-111.7, 40.3], arena: 'track', find: 'bee', hero: 'raptor', colour: '#3f4bd1' }, // prettier-ignore
  malibu: { name: 'Malibu', line: 'Zuma Beach', hello: 'Hey!', own: 'Malibu, California', at: [-118.8, 34], arena: 'twin', find: 'sealion', hero: 'pelican', colour: '#1f8fa8' }, // prettier-ignore
  anatolia: { name: 'Cappadocia', line: 'Cave hotels', hello: 'Merhaba!', own: 'Kapadokya', at: [34.8, 38.6], arena: 'deep', find: 'tortoise', hero: 'horse', colour: '#c4513a' }, // prettier-ignore
};
/** where the alley is */
export const HOME = { name: 'Home', at: [136, 35.5] };
/** the first ticket is for this one */
export const FIRST = 'mexico';
export const STANDS = new Set(['mexico', 'orem', 'malibu', 'anatolia']);
/** for whoever tests: app.go('tour', { test: 'mexico' }) opens a city until the page is loaded again, with a ticket for it. No player sees it */
/** all: the server says that every finished city is open, for a round of testing (serve.mjs --all-cities) */
export const TEST = { ticket: false, all: !!globalThis.document?.querySelector?.('meta[name="cities"][content="open"]') };
export function test(id) {
  if (!isCity(id)) return;
  STANDS.add(id);
  TEST.ticket = true;
}
/** nobody who is asked for a city that does not exist gets an error */
export const isCity = (id) => Object.hasOwn(PLACE, id);
