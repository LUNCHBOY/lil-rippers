// What there is to achieve. test(data, result) is asked after every battle, polish, purchase and cup: data is the save with this one already
// counted in, result is the battle or null. reward: coins. opens: the parts and looks in the shop that wait for it (their `lock` names it).
// at(data) -> [so far, needed], for a small bar. Without it there is nothing to count.
import { BOND, IDS } from '../words.js';
import { LOOKS, PARTS } from '../parts/catalogue.js';
import { secret } from '../secrets/index.js';
import { CITIES, PLACE } from '../tour/cities.js';
import { championship } from '../tour/championship.js';
import { DEEDS } from './deeds.js';
import { wayOf } from './regions.js';

/** from this force on a hit is a really big one: as hard as they get. Three battles in four have one */
export const BIG = 0.99;
/** whoever wins with no more health than this, 0..1, won by a hair. One win in fourteen, measured with the hands of tests/sim-hands.mjs */
export const HAIR = 0.12;
const best = (d) => d.rippers.reduce((a, r) => Math.max(a, r.bond), 0),
  won = (d, id) => (d.cups[id]?.wins || 0) > 0,
  size = (o) => Object.keys(o || {}).length,
  /** different parts owned, cords and cores too, looks not */
  kinds = (d) => Object.keys(IDS).reduce((a, s) => a + size(d.owned[s]), 0);
/** counted: true when at() is full */
const count = (id, name, line, reward, need, f) => ({
    id,
    name,
    line,
    reward,
    at: (d) => [Math.min(need, f(d)), need],
    test: (d) => f(d) >= need,
  }),
  /** a thing that happens in one battle */
  once = (id, name, line, reward, f) => ({ id, name, line, reward, test: (d, r) => !!r && !!f(r, d) });
/** the points each round gave, in order, as [mine, theirs] after it */
const course = (r) => {
  let a = 0,
    b = 0;
  return r.finishes.map((f) => (f.seat === r.me ? (a += f.points) : (b += f.points), [a, b]));
};
export const comeback = (r) => r.won && course(r).some(([a, b]) => a === 0 && b >= 2);

const LIST = [
  // skill
  once('notoday', 'Not today', 'Make a perfect block', 30, (r) => r.stats.perfectGuards > 0),
  count('wall', 'Brick wall', 'Make 50 perfect blocks', 120, 50, (d) => d.stats.perfectGuards),
  count('bouncer', 'Bouncer', 'Win 40 rounds by ring out', 60, 40, (d) => d.stats.ringOuts),
  count('pieces', 'In pieces', 'Break 10 Lil Rippers', 60, 10, (d) => d.stats.broken),
  count('ouch', 'Ouch', 'Land a really big hit in 20 battles', 50, 20, (d) => d.stats.bigHits),
  once(
    'hair',
    'By a hair',
    'Win with hardly any health left',
    50,
    (r) => r.won && r.stats.healthLeft > 0 && r.stats.healthLeft <= HAIR,
  ),
  once('notover', 'Not over', 'Win from 0 to 2 behind', 80, comeback),
  once('clean', 'Clean sheet', 'Win without giving a point', 50, (r) => r.won && r.points[1 - r.me] === 0),
  // style
  count('beat', 'On the beat', 'Rip perfectly 60 times', 60, 60, (d) => d.stats.perfectRips),
  once('event', 'Main event', 'Use a full special', 60, (r) => r.stats.sigs > 0),
  count('loud', 'Loud', 'Use your own move in 10 battles', 40, 10, (d) => d.stats.shouts),
  // love
  count('buddies', 'Buddies', 'Become Buddies with a Lil Ripper', 40, BOND[2].at, best),
  count('best', 'Best friends', 'Become Best friends with a Lil Ripper', 100, BOND[3].at, best),
  count('family', 'Family', 'Become Family with a Lil Ripper', 250, BOND[4].at, best),
  count('shiny', 'Shiny', 'Polish after 36 battles', 50, 36, (d) => d.stats.polishes),
  count(
    'dream',
    'It came true',
    'Make a dream come true',
    150,
    1,
    (d) => Object.values(d.diary).filter((q) => q.dream.done).length,
  ),
  count('brave', 'Up again', 'Lose 10 battles', 50, 10, (d) => d.stats.losses),
  // collecting
  count('two', 'Company', 'Own two Lil Rippers', 40, 2, (d) => d.rippers.length),
  count('tinker', 'Tinkerer', 'Own 18 different parts', 80, 18, kinds),
  count(
    'zoo',
    'Full box',
    'Own twelve kinds of Lil Ripper',
    400,
    12,
    (d) => new Set(d.rippers.map((r) => r.core)).size,
  ),
  // people
  count('people', 'Well met', 'Beat 12 different Big Rippers', 80, 12, (d) => size(d.met)),
  // cups
  count('cup1', 'First Cup', 'Win the First Cup', 80, 1, (d) => +won(d, 'alley')),
  count('cup2', 'Big Cup', 'Win the Big Cup', 150, 1, (d) => +won(d, 'harbour')),
  count('cup3', 'Top Cup', 'Win the Top Cup', 300, 1, (d) => +won(d, 'summit')),
  count('champion', 'World Champion Ripper', 'Win the World Championship', 3000, 1, (d) => championship(d.tour).titles),
  // online
  count('hello', 'Hello', 'Finish an online battle', 60, 1, (d) => d.stats.online),
  count('regular', 'Regular', 'Finish 10 online battles', 120, 10, (d) => d.stats.online),
];
const ALL = PARTS.core.filter((p) => !p.city || CITIES.includes(p.city)).length; // without those of places that are not on the map yet
LIST.push(count('all', 'Everybody', `Own all ${ALL} kinds of Lil Ripper`, 1000, ALL, (d) => new Set(d.rippers.map((r) => r.core)).size)); // prettier-ignore
for (const { id, name, line, reward, at } of DEEDS)
  LIST.push({ id, name, line, reward, ...(at && { at }), test: (d) => !!d.deeds.done[id] });

export const ACHIEVEMENTS = Object.freeze(
  LIST.map((a) => Object.freeze({ ...a, opens: [PARTS, LOOKS].flatMap((o) => Object.values(o).flat()).filter((p) => p.lock === a.id) })),
); // prettier-ignore
export const achievement = (id) => ACHIEVEMENTS.find((a) => a.id === id);
const nameOf = (place) => PLACE[place]?.name || { home: 'At home', alley: 'The alley' }[place] || '';
/** How you come by something that cannot be bought yet, or never: { line, at: [so far, needed] or null, name, place, placeName }.
 *  For every locked part and look, on any screen. name, place and placeName are '' when it has nothing to do with a place */
export function wayTo(p, data) {
  const s = p?.secret && secret(p.secret);
  if (s) {
    const have = s.kind === 'gather' ? [0, 1, 2, 3, 4].filter((i) => (data?.bits?.[s.id] || 0) & (1 << i)).length : 0;
    return { line: s.hint, at: have ? [have, 5] : null, name: s.name, place: s.place, placeName: nameOf(s.place) };
  }
  if (p?.lock === 'riplord')
    return { line: 'Beat the Riplord there', at: null, name: '', place: p.place, placeName: nameOf(p.place) };
  if (p?.lock === 'ranked')
    return { line: `${{ 1: 'Come first', 3: 'Come in the top 3' }[p.most] || 'Battle'} in ${p.league === 'even' ? 'Even' : 'Full'} Power`, at: null, name: '', place: '', placeName: '' }; // prettier-ignore
  const w = wayOf(p, data || {});
  if (w) return { line: w.line, at: w.need > 1 ? [w.have, w.need] : null, name: '', place: w.region, placeName: nameOf(w.region) }; // prettier-ignore
  const a = p?.lock && achievement(p.lock),
    at = a?.at && data ? a.at(data) : null,
    place = p?.city || '';
  return { line: p?.where || a?.line || 'Not here yet', at: at && at[1] > 1 ? at : null, name: a?.name || '', place, placeName: nameOf(place) }; // prettier-ignore
}
