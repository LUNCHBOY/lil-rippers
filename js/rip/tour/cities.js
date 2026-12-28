// The cities as data. Plain, runs in node. Their places are in rip/cities/<id>/, their people in rip/cities/<id>/people.js.
//
//   PLACE[id]   name      as it is written on the map          line    the corner of it you walk about in
//               hello     what they say there                  own     its name as people there write it, for the stamp
//               at        [longitude, latitude]                arena   the ground of its bowl, see words.js
//               find hero the two creatures                    colour  of its page and its ink
//   STANDS      the ids whose place is finished. The others are pencil drawings that say "Soon"
import { CITIES, FINAL } from '../screens.js';
export { CITIES, FINAL };
export const PLACE = {
  mexico: { name: 'Mexico City', line: 'Roma & Condesa', hello: '¡Hola!', own: 'Ciudad de México', at: [-99.17, 19.41], arena: 'hill', find: 'axolotl', clue: 'Somebody smiles in the water', hero: 'colibri', colour: '#e8447a' }, // prettier-ignore
  orem: { name: 'Orem', line: 'University Mall, 2000s', hello: 'Hi there!', own: 'Orem, Utah', at: [-111.68, 40.27], arena: 'track', find: 'bee', clue: 'Something hums in a hollow log', hero: 'raptor', colour: '#3f4bd1' }, // prettier-ignore
  malibu: { name: 'Malibu', line: 'Zuma Beach', hello: 'Hey!', own: 'Malibu, California', at: [-118.82, 34.02], arena: 'twin', find: 'sealion', clue: 'Somebody rests between the rocks', hero: 'pelican', colour: '#1f8fa8' }, // prettier-ignore
  anatolia: { name: 'Cappadocia', line: 'Göreme cave hotels', hello: 'Merhaba!', own: 'Kapadokya', at: [34.83, 38.64], arena: 'deep', find: 'tortoise', clue: 'Slow feet under the vine', hero: 'horse', colour: '#c4513a' }, // prettier-ignore
  timp: { name: 'Timpanogos', line: 'Emerald Lake & summit', hello: 'Evening!', own: 'Mount Timpanogos', at: [-111.64, 40.39], arena: 'hill', find: 'marmot', clue: 'A whistle among the rocks', hero: 'goat', colour: '#7a4fb8' }, // prettier-ignore
  leshan: { name: 'Leshan', line: 'Leshan Giant Buddha', hello: '你好！', own: '乐山', at: [103.77, 29.55], arena: 'round', find: 'macaque', clue: 'Somebody likes what others leave on the table', hero: 'panda', colour: '#a8691c' }, // prettier-ignore
  cuando: { name: 'Namibia / Angola', line: 'Kavango River crossing', hello: 'Welcome!', own: 'Kavango', at: [19.78, -17.9], arena: 'twin', find: 'hippo', clue: 'Two ears just above the water', hero: 'elephant', colour: '#d9701f' }, // prettier-ignore
  marseille: { name: 'Marseille', line: 'The old port', hello: 'Bonjour !', own: 'Marseille', at: [5.4, 43.3], arena: 'gaps', find: 'cicada', clue: 'It sings, and stops when you come near', hero: 'sardine', colour: '#2467c9' }, // prettier-ignore
  seattle: { name: 'Seattle', line: 'Bainbridge & Seattle', hello: 'Hey there!', own: 'Seattle, Washington', at: [-122.34, 47.61], arena: 'track', find: 'otter', clue: 'Somebody naps on their back in the kelp', hero: 'orca', colour: '#2f7d5a' }, // prettier-ignore
  cincinnati: { name:'Cincinnati Zoo', line:'Zoo Blooms in Ohio', hello:'Come on in!', own:'Cincinnati, Ohio', at:[-84.51,39.14], arena:'hill', find:'redpanda', clue:'A striped tail curls over a crate by the train', hero:'giraffe', colour:'#167967' }, // prettier-ignore
  met: { name: 'New York', line: 'The Met Fifth Avenue', hello: 'Come on in!', own: 'New York, New York', at: [-73.96, 40.78], arena: 'gaps', find: 'faience', clue: 'Blue as the river, and it does not blink', hero: 'unicorn', colour: '#b3782a' }, // prettier-ignore
};
PLACE[FINAL] = {
  name: 'Sailport', line: 'Hall of Rippers', hello: 'G’day!', own: 'Sailport, Australia',
  at: [151.21, -33.86], colour: '#126988', arena: 'round',
};
PLACE[FINAL] = {
  name: 'Sailport', line: 'Hall of Rippers', hello: 'G’day!', own: 'Sailport, Australia',
  at: [151.21, -33.86], colour: '#126988', arena: 'round',
};
/** where the alley is */
export const HOME = { name: 'Home', at: [136, 35.5] };
/** the first ticket is for this one */
export const FIRST = 'mexico';
export const STANDS = new Set(['mexico', 'orem', 'malibu', 'anatolia', 'marseille', 'cuando', 'seattle', 'leshan', 'timp', 'met', 'cincinnati']);
/** for whoever tests: app.go('tour', { test: 'mexico' }) opens a city until the page is loaded again, with a ticket for it. No player sees it */
/** all: the server says that every finished city is open, for a round of testing (serve.mjs --all-cities) */
export const TEST = {
  ticket: false,
  /** regions whose Riplord waits at the bowl although nothing has been done */
  riplord: new Set(),
  all: !!globalThis.document?.querySelector?.('meta[name="cities"][content="open"]'),
};
export function test(id, { riplord = false } = {}) {
  if (riplord && isRegion(id)) TEST.riplord.add(id);
  if (!isCity(id)) return;
  STANDS.add(id);
  TEST.ticket = true;
}
/** nobody who is asked for a city that does not exist gets an error */
export const isCity = (id) => Object.hasOwn(PLACE, id);
// ---- the journal and the Riplords
/** every region with a page of its own: the alley first, then the cities. Not the house, that is where one learns */
export const REGIONS = ['alley', ...CITIES];
export const isRegion = (id) => REGIONS.includes(id);
/** how good the Riplord of a region is with a Lil Ripper, 0 to 1 */
export const LORD = { alley: 0.62, mexico: 0.64, orem: 0.66, malibu: 0.68, anatolia: 0.7, timp: 0.72, leshan: 0.74, cuando: 0.76, marseille: 0.79, seattle: 0.82, met: 0.84, cincinnati: 0.86 }; // prettier-ignore
/** name, line and colour of a region, the alley too */
export const region = (id) => (id === 'alley' ? { name: 'The alley', line: 'Where it all began', own: 'Yokocho', colour: '#d8452f', arena: 'round' } : PLACE[id]); // prettier-ignore
