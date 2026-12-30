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
/** what a person's own move is for, in one sentence that makes you want to press it (rip/sim/moves.js). Like the moves in parts/: say what you do
 *  to your rival. Never "it", "the other one", "only" */
export const SHOUTS = {
  swap: 'Switch places and leave your rival dizzy.',
  freeze: 'Freeze your rival solid for a free hit.',
  steer: 'Carve tight turns and hit from any angle.',
  giant: 'Grow huge and shove your rival around.',
  rewind: 'Turn back time and undo damage.',
  volley: 'Punt your rival from across the bowl.',
  ghost: 'Haunt your rival and drain their health.',
  roller: 'Race along the wall without falling out.',
  pinball: 'Drop three bumpers and launch your rival.',
  zip: 'Shoot straight at your rival like an arrow.',
  bubble: 'Shrug off hits inside a giant bubble.',
  wall: 'Bounce your rival off a springy wall.',
  portal: 'Warp across the bowl for a surprise attack.',
  anchor: 'Chain your rival down and close in.',
  corner: 'Cut sharply and find an angle to attack.',
  echo: 'Bounce off thin air and crash down hard.',
};
/** what the hands do in a battle: [what, keys, controller]. A mouse aims while you rip */
export const CONTROLS = [
  ['Aim, steer', 'W A S D', 'Left stick'],
  ['Rip, dash', 'Space', 'A'],
  ['Block', 'Shift', 'B'],
  ['Special', 'E', 'X'],
  ['Your own move', 'F', 'R'],
];
/** what the hands do while walking around: [what, keys, controller] */
export const ROAM_CONTROLS = [
  ['Move', 'W A S D', 'Left stick'],
  ['Look', 'Click', 'Right stick'],
  ['Jump', 'Space', 'A R'],
  ['Sprint', 'Shift', 'ZL'],
  ['Slide', 'Q', 'B'],
  ['Talk, use', 'E', 'X'],
  ['Your Ripper', 'F', 'Y'],
  ['Friends', 'Tab', '−'],
  ['Pause', 'Esc', '+'],
];
/** what is wrong with the save, in a few words, or ''. A save that could not be read is only told once by save.js, so we remember it */
export const TROUBLE = {
  broken: 'Unreadable save backed up.',
  newer: 'Saving paused. Use your newer tab.',
  full: 'Storage full. Progress won’t save.',
};
let broke = false;
export function trouble(save) {
  const t = save.trouble;
  broke ||= t === 'broken';
  return TROUBLE[t && t !== 'broken' ? t : broke ? 'broken' : ''] || '';
}
