// Whoever stands at the bowl: one of the cast, or anybody else in the same form ({ id, name, look, moves, hand, wears?, shout? }).
//   whole(p)     an id or a person -> the person
// Somebody made in the game (cast/made.js) says whose ways they have (`way`), and which move by its name (`sig`).
//   wayOf(p)     whose cheer and whose way to lose they have: a cast id. Somebody else gets one of theirs, always the same
//   shoutOf(p)   whose own move, once a match: a cast id. Theirs says so with `shout: 'p05'`, or it goes by the id
//   moveOf(p)    and what it is called, as the strip says it
// Plain data, so node can test it.
import { CAST, SIGS, personOf } from '../../cast/index.js';
/** only the first fourteen lend theirs to strangers: whoever joins the cast later changes nobody who is already known */
const LEND = 14;
const known = (id) => CAST.some((p) => p.id === id),
  hash = (id, n) => [...String(id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, n) % LEND;
export const whole = (p) => (p && typeof p === 'object' ? p : personOf(p));
export const wayOf = (p) => {
  if (known(p.id)) return p.id;
  if (known(p.way)) return p.way;
  const i = hash(p.id, 7);
  return CAST[i].id === 'p14' ? 'p01' : CAST[i].id; // the baby's way only fits a baby
};
export const shoutOf = (p) => (known(p.id) ? p.id : known(p.shout) ? p.shout : p.made ? CAST.find((q) => q.sig === p.sig).id : CAST[hash(p.id, 3)].id);
export const moveOf = (p) => SIGS[personOf(shoutOf(whole(p))).sig];
