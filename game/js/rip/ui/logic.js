// What the screens know without a screen: colours, drawings as text, words. Plain, runs in node (tests/ui.test.mjs).
import { PATTERNS, STICKERS } from '../words.js';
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
export function surprise() {
  let i;
  do i = Math.floor(Math.random() * SETS.length);
  while (i === last);
  last = i;
  const any = (l) => l[Math.floor(Math.random() * l.length)],
    [a, b, c] = SETS[i].map((k) => COLOURS[k]);
  return { a, b, c, pattern: any(PATTERNS.slice(1)), sticker: any(STICKERS.slice(1)) };
}
/** the patterns as they lie on a crown, seen from above */
export const PAT = {
  plain: '',
  halves: '<path d="M0 -30H30V30H0Z"/>',
  swirl: [0, 1, 2, 3].map((i) => `<path d="M0 0C8 -8 8 -20 0 -30L18 -26C22 -14 12 -2 0 0Z" transform="rotate(${i * 90})"/>`).join(''), // prettier-ignore
  dots: [0, 60, 120, 180, 240, 300].map((a) => `<circle cy="-13" r="4.300" transform="rotate(${a})"/>`).join('') + '<circle r="4"/>', // prettier-ignore
  stripes: '<path d="M-30 -17H30V-8H-30ZM-30 -1H30V8H-30ZM-30 15H30V24H-30Z" transform="rotate(-28)"/>',
  checks: '<path d="M-24 -24h12v12h-12ZM0 -24h12v12H0ZM-12 -12H0V0h-12ZM12 -12h12V0H12ZM-24 0h12v12h-12ZM0 0h12v12H0ZM-12 12H0v12h-12ZM12 12h12v12H12Z"/>', // prettier-ignore
  rays: [0, 1, 2, 3, 4, 5].map((i) => `<path d="M0 0 -7 -30H7Z" transform="rotate(${i * 60})"/>`).join(''),
  splash: '<path d="M-4 -30C-2 -14 -10 -14 -18 -16S-26 -4 -14 -2-12 10 -18 16-6 22 -2 12 8 8 12 18 24 12 16 4 18 -8 26 -12 12 -20 8 -12 2 -16 6 -30Z"/>', // prettier-ignore
};
/** the stickers, in ink on their own */
export const STICK = {
  none: '<path d="M-10 10 10 -10" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>',
  star: '<path d="M0 -15 4.500 -5 15 -4 7 3.500 9.500 14.500 0 8.500 -9.500 14.500 -7 3.500 -15 -4 -4.500 -5Z"/>',
  bolt: '<path d="M4 -16 -11 3H-2L-5 16 11 -4H2Z"/>',
  heart: '<path d="M0 14C-20 1 -15 -14 -6 -13 -2 -12.500 0 -8 0 -8S2 -12.500 6 -13C15 -14 20 1 0 14Z"/>',
  eye: '<path d="M-17 0C-9 -13 9 -13 17 0 9 13 -9 13 -17 0Z"/><circle r="6.500" fill="#fff8e8"/><circle r="3.200"/>',
  paw: '<path d="M0 0C6 0 10 6 9 11 7 16 -7 16 -9 11 -10 6 -6 0 0 0Z"/><circle cx="-11.500" cy="-2" r="3.600"/><circle cx="11.500" cy="-2" r="3.600"/><circle cx="-4.500" cy="-9.500" r="4"/><circle cx="4.500" cy="-9.500" r="4"/>', // prettier-ignore
  flame:
    '<path d="M1 -17C5 -8 13 -4 12 6 11 13 5 16 0 16S-12 13 -12 5C-12 -1 -7 -3 -7 -8 -3 -7 -2 -4 -1 -2 1 -6 2 -11 1 -17Z"/>',
  skull: '<path d="M0 -15C9 -15 14 -9 14 -1 14 4 11 6 9 7L8 13H-8L-9 7C-11 6 -14 4 -14 -1 -14 -9 -9 -15 0 -15Z"/><circle cx="-5.500" cy="-1" r="3.700" fill="#fff8e8"/><circle cx="5.500" cy="-1" r="3.700" fill="#fff8e8"/>', // prettier-ignore
  one: '<path d="M-7 -8 2 -15H7V14H-1V-4L-7 -1Z"/>',
};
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
