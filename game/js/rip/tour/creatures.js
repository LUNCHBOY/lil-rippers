// All creatures, in the order they stand on their page: those of the alley, those you meet on the tour, those for great deeds.
// What a creature is and can do is in parts/catalogue.js. Here is only how you come to meet it.
//
//   CREATURES                     [{ id, name, from: 'start' | 'shop' | 'find' | 'hero' | 'deed' | 'lord', city?, line }]
//   entryOf(id)                   one of them   reachable(it)   can it be won today   sofar(id, save data)   '2 of 7'
import { IDS, RIPLORDS } from '../words.js';
import { DEEDS } from '../progress/deeds.js';
import { CITIES, PLACE, REGIONS, STANDS } from './cities.js';
import { part } from '../parts/catalogue.js';
const of = (from, l) => l.map(([id, name, line]) => ({ id, name, from, line })),
  tour = { axolotl: 'Axolotl', colibri: 'Hummingbird', bee: 'Bee', raptor: 'Raptor', sealion: 'Sea lion', pelican: 'Pelican', tortoise: 'Tortoise', horse: 'Wild horse',
    marmot: 'Marmot', goat: 'Mountain goat', macaque: 'Macaque', panda: 'Panda', hippo: 'Hippo', elephant: 'Elephant', cicada: 'Cicada', sardine: 'Sardine', otter: 'Sea otter', orca: 'Orca', faience: 'Blue hippo', unicorn: 'Unicorn', redpanda: 'Red panda', giraffe: 'Giraffe' }, // prettier-ignore
  // whoever lives in a city is met there, also when a great deed brought them once
  local = new Set(CITIES.flatMap((id) => [PLACE[id].find, PLACE[id].hero]));
export const CREATURES = [
  ...of('start', [['cat', 'Cat', 'One of the first three'], ['frog', 'Frog', 'One of the first three'], ['gull', 'Bluebird', 'One of the first three']]), // prettier-ignore
  ...of('shop', ['schnauzer', 'puffer', 'bulldog', 'moth', 'chili', 'octopus'].map((id) => [id, id[0].toUpperCase() + id.slice(1), 'In the toy shop'])), // prettier-ignore
  ...CITIES.flatMap((city) => {
    const { find, hero, name } = PLACE[city];
    return [
      { id: find, name: tour[find], from: 'find', city, line: `Hides in ${name}` },
      { id: hero, name: tour[hero], from: 'hero', city, line: `Beat the hero in ${name}` },
    ];
  }),
  // the words of a great deed are where the deed is
  ...of(
    'deed',
    DEEDS.filter((d) => d.creature !== false && !local.has(d.id)).map((d) => {
      const id = d.creature || d.id;
      return [id, part('core', id).name, d.line];
    }),
  ),
  // whoever beats a Riplord can have one like theirs
  ...REGIONS.map((id) => ({ id: RIPLORDS[id].core, name: part('core', RIPLORDS[id].core).name, from: 'lord', ...(id !== 'alley' && { city: id }), line: `Beat the Riplord ${id === 'alley' ? 'of the alley' : 'in ' + PLACE[id].name}` })), // prettier-ignore
];
/** can it be won today? Not what the game cannot give yet, what lives in a city that is not built, or what needs all of them */
export const reachable = (c, stands = STANDS) =>
  IDS.core.includes(c.id) && (c.city ? stands.has(c.city) : c.id !== 'dragon' || CITIES.every((id) => stands.has(id)));
/** how far one is with a great deed, where it counts: '2 of 7', or '' */
export function sofar(id, data) {
  const at = DEEDS.find((d) => (d.creature ?? d.id) === id)?.at?.(data);
  return at ? `${at[0]} of ${at[1]}` : '';
}
export function entryOf(id) {
  const c = CREATURES.find((q) => q.id === id);
  // the tour's own lines stay: the catalogue does not know where somebody lives
  return c && { ...c };
}
