// Who lives in a place, and how. The alley's own people are here. Any other place brings its own as `place.folk`; what it leaves out is empty.
//
//   place.folk = {
//     spot      name of the spot in place.spots where the public bowl stands. Left out: no battles to watch
//     bowl      true: the place draws that bowl itself
//     cast      true: everybody of the cast but you. Or a list of ids: ['p02', 'p08']
//     people    their own, in the form of neighbours.js: [{ id, name, hand, moves, look, wears? }]. Ids are used once in the whole game
//               and do not begin with p. Who can battle you has `rival`: { ripper, cord, skill, style, says: { hi, won, lost } }
//     rounds chats duelists kids minders pace      as in habits.js, for these ids. `any` is for whoever has none
//     words     as LINES in words.js, for whoever only talks
//     cat       id of the child who is after the grey cat     cats  { place: how far round from where it faces the cat sits }
//     stands    more stands, besides place.stands      ring    the tag of the two where a battle is, if it is not `bowl`
//     every     a battle only in every n-th slot of 75 s        gather  tags of places where everybody comes to watch one
//     climbs    ways up to a deck or a roof, as CLIMBS in habits.js. Without one nobody goes up there
//     tight     indoors: narrow ways, no wide corners           front   { tag or id: [side, ahead] } where they get up from a seat
//     skip      ids of stands of the place nobody uses
//     riplord   the one of this region, RIPLORD of people.js: like one of `people`, and
//                 at      [[id of a seat or stand, act, seconds, { with }?], ..]  their place, all day. Nobody else uses it
//                 early   three lines for who comes too soon      ready  at the bowl      beaten  afterwards      card { line }
//               Nothing else is written down for them. When they are ready everybody comes to the bowl (gather.js)
//     mindAt    the seat of whoever looks after the baby        dogs    true: the two dogs live here (dogs.js)
//   }
//
// The home only says `folk: true`: who is there changes every quarter of an hour (house.js).
import * as H from './habits.js';
import * as N from './neighbours.js';
import { LINES } from './words.js';
import { casual, says } from '../cup/rivals.js';
import { among } from '../parts/strength.js';
import { homeTown } from './house.js';
const own = {
  rounds: H.ROUNDS,
  chats: H.CHATS,
  duelists: H.DUELISTS,
  kids: H.KIDS,
  minders: H.MINDERS,
  pace: H.PACE,
  cats: H.CATS,
  climbs: H.CLIMBS,
};
export const ALLEY = {
  ...own,
  front: { noodles: [0.4, -0.3] },
  spot: 'yard',
  bowl: true,
  cast: [],
  people: N.NEIGHBOURS,
  riplord: N.RIPLORD, // Tomoe
  words: LINES,
  cat: 'n7',
  every: 2, // give the three local players time to leave the bowl between matches
};
const EMPTY = { spot: null, bowl: false, cast: [], people: [], rounds: {}, chats: [], duelists: [], kids: [], minders: H.MINDERS, pace: {}, words: {}, cat: null }; // prettier-ignore
export function townOf(place, me, now = 0) {
  const f = place.name === 'home' ? homeTown(me, now) : place.folk;
  // a bare place to try things in gets the alley's people, and a bowl of ours
  if (!f) return lorded({ ...ALLEY, bowl: place.name === 'alley' });
  return lorded({ ...EMPTY, ...f, rounds: { any: H.ROUNDS.any, ...f.rounds }, pace: { any: H.PACE.any, ...f.pace } });
}
/** the Riplord is one of the people, and has a round of their own */
function lorded(town) {
  const l = town.riplord;
  if (!l) return town;
  return { ...town, people: [...town.people.filter((p) => p.id !== l.id), l], rounds: { ...town.rounds, [l.id]: l.at }, duelists: town.duelists.filter((id) => id !== l.id) }; // prettier-ignore
}
/** what somebody battles with, or null for who only talks. who: an entry of cast/ or of people */
export function seatOf(who) {
  const r = who.rival,
    // they are at home in the alley: the better they are, the stronger what they have, within what the alley has
    as = (skill) => ({ strength: among('alley', (skill - 0.1) * 100, 71), region: 'alley' });
  if (who.id[0] === 'p') {
    const q = casual(who.id);
    return { ...q, ...as(q.skill), name: who.name };
  }
  return r ? { ...as(r.skill ?? 0.2), person: who, ripper: r.ripper, cord: r.cord || 'string', skill: r.skill ?? 0.2, style: r.style || 'rusher', name: who.name } : null; // prettier-ignore
}
/** a line of theirs. when: hi won lost */
export function lineOf(who, when, n = 0) {
  const l = who.rival?.says?.[when];
  return l?.length ? l[Math.abs(n | 0) % l.length] : says(who.id, when, n);
}
