// The eight great deeds unlock seven creatures and one gold finish in the shop.
// A deed that is done is remembered in data.deeds.done.
//
//   DEEDS                         [{ id: that of the creature, creature?: another one it opens, or false, name, line, reward, test(data, result, cup), at?(data) -> [so far, needed] }]
//   note(data, result, mine)      after every battle: counts what the deeds need. result as save.js reads it, mine: the Lil Ripper
//   noteCup(data, cup)            after every cup: cup { id, place 0..3, ripper }
import { ARENAS } from '../words.js';
import { beatRiplord } from '../tour/state.js';
import { CITIES } from '../tour/cities.js';
import { CUPS } from '../cup/cups.js';

/** done: { id: when }. clean: { id of a Lil Ripper: the grounds it won on without giving a point }. sudden: battles won in sudden death.
 *  rounds: rounds won in it. cup: the creatures of the cup that is
 *  running, one for each round */
export const blankDeeds = () => ({ done: {}, clean: {}, sudden: 0, rounds: 0, cup: [] });
const BAD = /^(__proto__|constructor|prototype)$/;
export function tidyDeeds(raw) {
  const s = raw !== null && typeof raw === 'object' ? raw : {},
    d = blankDeeds(),
    obj = (v) => (v !== null && typeof v === 'object' && !Array.isArray(v) ? v : {}),
    done = obj(s.done),
    ok = (v) => typeof v === 'string' && /^[\w-]{1,32}$/.test(v);
  for (const k of Object.keys(done).slice(0, 60))
    if (ok(k) && !BAD.test(k) && typeof done[k] === 'number' && done[k] > 0) d.done[k] = Math.min(1e14, done[k]);
  const clean = obj(s.clean);
  for (const k of Object.keys(clean).slice(0, 100))
    if (ok(k) && !BAD.test(k) && Array.isArray(clean[k])) d.clean[k] = ARENAS.filter((a) => clean[k].includes(a));
  d.sudden = typeof s.sudden === 'number' && s.sudden > 0 ? Math.min(1e6, Math.floor(s.sudden)) : 0;
  d.rounds = typeof s.rounds === 'number' && s.rounds > 0 ? Math.min(1e6, Math.floor(s.rounds)) : 0;
  d.cup = (Array.isArray(s.cup) ? s.cup : []).slice(0, 3).filter(ok);
  return d;
}
const spotless = (r) => r.won && r.points[1 - r.me] === 0,
  grounds = (d) => Math.max(0, ...Object.values(d.deeds.clean).map((l) => l.length)),
  stamps = (d) => CITIES.filter((c) => beatRiplord(d.tour?.cities?.[c], c)).length,
  cups = (d) => CUPS.filter((c) => d.cups[c.id]?.wins).length;
/** battles a Lil Ripper may have behind it and still count as new */
const NEW = 15;

export function note(d, r, mine) {
  const q = d.deeds;
  if (spotless(r) && ARENAS.includes(r.arena)) q.clean[mine.id] = [...new Set([...(q.clean[mine.id] || []), r.arena])];
  if (r.won && r.finishes.at(-1)?.sudden) q.sudden++;
  q.rounds += r.finishes.filter((f) => f.sudden && f.seat === r.me).length;
  if (r.cup) {
    if (r.cup.round === 0) q.cup = [];
    q.cup = [...q.cup.slice(0, r.cup.round), mine.core];
  }
}
export const noteCup = (d) => void (d.deeds.cup = []);

export const DEEDS = [
  {
    id: 'frog', // it opened the frog until that was one of the first three. Saves know it by this
    creature: 'crab',
    name: 'Close call',
    line: 'Win a cup final with 2 saves at the edge',
    reward: 100,
    test: (d, r) => !!r && r.won && r.cup?.round === 2 && r.stats.saves >= 2,
  },
  {
    id: 'hedgehog',
    name: 'Prickly',
    line: 'Win with 3 perfect blocks in one battle',
    reward: 100,
    test: (d, r) => !!r && r.won && r.stats.perfectGuards >= 3,
  },
  {
    id: 'raccoon',
    name: 'Three coats',
    line: 'Win a cup with another creature each round',
    reward: 100,
    test: (d, r, c) => c?.place === 3 && new Set(d.deeds.cup).size === 3,
  },
  {
    id: 'snail',
    name: 'No hurry',
    line: 'Win 3 rounds in sudden death',
    reward: 100,
    test: (d) => d.deeds.rounds >= 3,
    at: (d) => [Math.min(3, d.deeds.rounds), 3],
  },
  {
    id: 'bat',
    name: 'Night flight',
    line: 'Win 7 battles in sudden death',
    reward: 100,
    test: (d) => d.deeds.sudden >= 7,
    at: (d) => [Math.min(7, d.deeds.sudden), 7],
  },
  {
    id: 'anywhere',
    creature: false, // the finish `gold`
    name: 'Anywhere',
    line: 'One Lil Ripper: 3 to 0 on six different grounds',
    reward: 100,
    test: (d) => grounds(d) >= 6,
    at: (d) => [Math.min(6, grounds(d)), 6],
  },
  {
    id: 'dumpling',
    name: 'Who is that?',
    line: 'Win the Big or Top Cup with a new Lil Ripper',
    reward: 100,
    test: (d, r, c) => c?.place === 3 && c.id !== CUPS[0].id && c.ripper.wins + c.ripper.losses <= NEW,
  },
  {
    id: 'dragon',
    name: 'The last one',
    line: 'Fill the passport and win all three cups',
    reward: 300,
    test: (d) => stamps(d) === CITIES.length && cups(d) === CUPS.length,
    at: (d) => [stamps(d) + cups(d), CITIES.length + CUPS.length],
  },
];
