// What the screens know without a screen: colours, drawings as text, words. Plain, runs in node (tests/ui.test.mjs).
import { LOOK_IDS } from '../words.js';
import { region } from '../tour/cities.js';
import { ready, secret } from '../secrets/index.js';
import * as catalogue from '../parts/catalogue.js';
/** twelve that go together: warm, cool, light and dark */
export const COLOURS = ['#f2552c', '#ff7a59', '#e8447a', '#ffd56b', '#fff1d6', '#8fe3cf', '#1f8a5f', '#8fd0ee', '#3f4bd1', '#b9a5e8', '#4a2747', '#1e1b45']; // prettier-ignore
/** what they are called, for whoever cannot see them */
export const COLOUR_NAMES = [
  'Red',
  'Coral',
  'Pink',
  'Yellow',
  'Cream',
  'Mint',
  'Green',
  'Sky',
  'Blue',
  'Lilac',
  'Plum',
  'Ink',
];
/** what looks good together: [large, second, small] */
const SETS = [
  [0, 4, 8],
  [8, 3, 2],
  [5, 4, 10],
  [2, 4, 11],
  [3, 0, 11],
  [9, 11, 3],
  [6, 4, 0],
  [7, 11, 1],
  [11, 1, 4],
  [10, 2, 3],
  [1, 11, 5],
  [4, 0, 6],
];
let last = -1;
/** how many of a list everybody has from the start */
export const FREE = { pattern: 8, sticker: 9, finish: 1, trail: 1, topper: 1 };
/** a whole new paint job: three colours, and a pattern and a sticker of those that are yours. What else it wears stays */
export function surprise({
  patterns = LOOK_IDS.pattern.slice(0, FREE.pattern),
  stickers = LOOK_IDS.sticker.slice(0, FREE.sticker),
} = {}) {
  // prettier-ignore
  let i;
  do i = Math.floor(Math.random() * SETS.length);
  while (i === last);
  last = i;
  const any = (l) => l[Math.floor(Math.random() * l.length)],
    [a, b, c] = SETS[i].map((k) => COLOURS[k]);
  return { a, b, c, pattern: any(patterns.filter((p) => p !== 'plain')), sticker: any(stickers.filter((p) => p !== 'none')) }; // prettier-ignore
}
/** every pattern, sticker .. there is, as the catalogue knows them */
export const lookList = (slot) =>
  catalogue.LOOKS?.[slot] ||
  LOOK_IDS[slot].map((id, i) => ({
    id,
    slot,
    name: id[0].toUpperCase() + id.slice(1),
    price: 0,
    free: i < FREE[slot],
  }));
/** what is yours, in the order of the list; what can be bought, the cheap ones first; what is not found yet. What is only ever given is not shown
 *  before one has it, and nothing whose secret lies in a place that is not finished */
export function sortLooks(list, S, open = (id) => ready(secret(id)?.place)) {
  const mine = [],
    sale = [],
    dark = [];
  for (const p of list)
    if (p.free || S.owned(p.slot, p.id)) mine.push(p);
    else if (S.unlocked(p.slot, p.id)) sale.push(p);
    else if (!p.given && (!p.secret || open(p.secret))) dark.push(p);
  sale.sort((a, b) => a.price - b.price);
  return { mine, sale, dark };
}
/** where a secret is, for the end of its hint */
export const placeName = (id) => (id === 'home' ? 'At home' : region(id)?.name || '');
/** what a person's own move does in the bowl, in a few words (rip/sim/moves.js) */
export const SHOUTS = {
  swap: 'Trade places',
  freeze: 'Stop the other one dead',
  steer: 'Go exactly where you point',
  giant: 'Grow, for a while',
  rewind: 'Back four seconds',
  volley: 'Kick it, wherever it is',
  ghost: 'Nothing can touch you',
  roller: 'Hold on to the wall',
  pinball: 'Three bumpers',
  zip: 'Fly straight at it',
  bubble: 'The other one floats',
  wall: 'A springy wall',
  portal: 'Drop it out at the rim',
  anchor: 'Tie it to the spot',
  corner: 'Turn sharp, hit from the side',
  echo: 'Bounce again, off thin air',
};
/** what the hands do in a battle: [what, keys, controller]. A mouse aims while you rip */
export const CONTROLS = [
  ['Aim, steer', 'W A S D', 'Left stick'],
  ['Rip, dash', 'Space', 'A'],
  ['Block', 'Shift', 'B'],
  ['Special', 'E', 'X'],
  ['Your own move', 'F', 'R'],
];
/** what is wrong with the save, in a few words, or ''. A save that could not be read is only told once by save.js, so we remember it */
export const TROUBLE = {
  broken: 'Your save could not be read. It was put aside.',
  newer: 'A newer game is open in another tab. This one does not save.',
  full: 'No room to save. Your progress will be lost.',
};
let broke = false;
export function trouble(save) {
  const t = save.trouble;
  broke ||= t === 'broken';
  return TROUBLE[t && t !== 'broken' ? t : broke ? 'broken' : ''] || '';
}
