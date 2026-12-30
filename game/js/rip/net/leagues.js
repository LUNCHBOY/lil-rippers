// The leagues of ranked play, lowest first: Clay, Wood, Brass, Steel, Diamond, Riplord. The server counts points (ladder.mjs), a hundred for each
// league. Only Riplords have a numbered place. The sign of a league is the shell of a Lil Ripper made of that, with nobody in it.
//   leagueOf(p) -> { i, name, at, need, next }    at: points in this league. need: how many more to the next one, 0 for a Riplord. next: its name
//   shell(R, i, px)                               its sign, a canvas of your own
import { shellThumb } from '../ui/deps.js';
import { STEP, TIERS } from '../words.js';
const LAST = TIERS.length - 1,
  /** crown, finish, and its three colours. Each one a little wilder than the one before */
  MADE = [
    ['ring', 'clay', '#c8694a', '#e39a73', '#96452f'],
    ['petal', 'wood', '#a86a3a', '#d09a62', '#6e4024'],
    ['trio', 'gold', '#b87a18', '#dda638', '#7a4a10'],
    ['hook', 'metal', '#5d7088', '#a9b9ca', '#333f52'],
    ['bramble', 'glass', '#35b6e6', '#a5ecff', '#1b76c4'],
    ['lotus', 'gloss', '#d9263a', '#ffcf45', '#2a1f4f'],
  ];
export const leagueOf = (points) => {
  const p = Math.max(0, Math.round(+points || 0)),
    i = Math.min(LAST, Math.floor(p / STEP)),
    at = p - i * STEP;
  return { i, name: TIERS[i], at, need: i < LAST ? STEP - at : 0, next: TIERS[i + 1] || '' };
};
export function shell(R, i, px = 160) {
  const [crown, finish, a, b, c] = MADE[i];
  return shellThumb(R, { core: 'cat', crown, weight: 'washer', tip: 'marble', paint: { a, b, c, pattern: 'plain', sticker: 'none', finish, trail: 'none', topper: 'none' } }, px); // prettier-ignore
}
