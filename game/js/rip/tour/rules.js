// The rules of the World Tour: tickets, who has been beaten, when the hero comes, stamps, creatures. Plain functions, run in node.
// Everything is worked out from the save's `tour` (state.js) and a few counts it has anyway, so nothing can ever disagree.
//
//   const T = rules(save, people)       save: progress/save.js. people(id) -> { locals: [entry], hero: entry } or null while they are not loaded
//   T.city(id)      -> { id, open, locals, hero, beaten, left, all, stamp, found, creatures, been }
//                      locals: [{ id, name, who: entry, met, beaten }]      hero: the same, and `here`: they are at the bowl
//   T.status(id)    -> 'open' | 'ticket' (one is waiting for it) | 'shut' | 'soon' (its place is not finished)
//   T.why(id)       -> { line, n, need } what a shut one waits for, or null
//   T.tickets       tickets in your pocket           T.full     all stamps
//   T.go(id)        -> { ok, why, first }            you travel there. The first time that takes a ticket
//   T.home()        you are back in the alley
//   T.meet(city, who)     you have talked with them
//   T.seat(city, who)     what they sit down with: a little stronger every time you have beaten them
//   T.find(city)    -> { creature } or null          its first creature has been found
//   T.after(result, city) -> null | News             after every battle in a city
//     News { city, who, won, first, left, hero, stamp, creature, tickets, charm, full }     hero: they are on their way. first: beaten for the first time
import { BOND, IDS, bondLevel } from '../words.js';
import { CITIES, FIRST, PLACE, STANDS, TEST, isCity } from './cities.js';
import { blankCity, blankTour } from './state.js';
/** wins that bring the first ticket. So many locals beaten, and the hero comes */
export const WINS = 3,
  NEED = 3;
const { min, max } = Math,
  has = (o, k) => Object.hasOwn(o, k);
export function rules(save, people = () => null, { stands = STANDS, now = Date.now } = {}) {
  const tour = () => (save.data.tour ||= blankTour()),
    own = (id) => (has(tour().cities, id) ? tour().cities[id] : null),
    stamped = (id) => !!own(id)?.done;
  const T = {
    get tickets() {
      if (TEST.all) return 0;
      const { cities } = tour(),
        got =
          ((save.data.stats?.wins || 0) >= WINS || own(FIRST) || TEST.ticket ? 1 : 0) + CITIES.filter(stamped).length;
      const used = CITIES.filter((id) => has(cities, id)).length;
      // nothing left to go to, or nothing that is built: no tickets either, they come when it is
      return max(0, min(got - used, CITIES.filter((id) => stands.has(id) && !has(cities, id)).length));
    },
    get full() {
      return CITIES.every(stamped);
    },
    get stamps() {
      return CITIES.filter(stamped);
    },
    get at() {
      return tour().at;
    },
    status(id) {
      if (!isCity(id) || !stands.has(id)) return 'soon';
      if (own(id) || TEST.all) return 'open';
      // the first ticket has a name on it
      return T.tickets && (id === FIRST || own(FIRST)) ? 'ticket' : 'shut';
    },
    why(id) {
      if (T.status(id) !== 'shut') return null;
      const n = min(WINS, save.data.stats?.wins || 0);
      return id === FIRST ? { line: `Win ${WINS} battles`, n, need: WINS } : { line: own(FIRST) ? 'Needs a stamp' : `After ${PLACE[FIRST].name}`, n: 0, need: 1 }; // prettier-ignore
    },
    go(id) {
      const s = T.status(id);
      if (s !== 'open' && s !== 'ticket') return { ok: false, why: s };
      const first = !own(id);
      const c = (tour().cities[id] ||= blankCity());
      c.been++;
      tour().at = id;
      save.touch('tour');
      return { ok: true, why: '', first };
    },
    home() {
      if (!tour().at) return;
      tour().at = '';
      save.touch('tour');
    },
    city(id) {
      const c = own(id),
        q = people(id) || { locals: [], hero: null },
        beat = c?.beat || {},
        one = (who) => ({ id: who.id, name: who.name, who, met: has(beat, who.id), beaten: beat[who.id] || 0 }),
        locals = (q.locals || []).map(one),
        beaten = locals.filter((l) => l.beaten).length,
        need = min(NEED, locals.length || NEED);
      return {
        id,
        open: !!c,
        been: c?.been || 0,
        locals,
        beaten,
        need,
        left: max(0, need - beaten),
        all: !!locals.length && beaten === locals.length,
        // whoever has the stamp has seen them: they stay, also when a later version has other locals
        hero: q.hero && { ...one(q.hero), here: beaten >= need || !!c?.done },
        stamp: c?.done || 0,
        found: !!c?.found,
        creatures: isCity(id) ? [[PLACE[id].find, !!c?.found], [PLACE[id].hero, !!c?.done]].map(([id, yours]) => ({ id, yours })) : [], // prettier-ignore
      };
    },
    meet(id, who) {
      const c = own(id);
      if (!c || has(c.beat, who)) return false;
      c.beat[who] = 0;
      save.touch('tour');
      return true;
    },
    seat(id, who) {
      const q = people(id),
        e = q && (q.hero?.id === who ? q.hero : q.locals.find((l) => l.id === who));
      return e ? stronger(e, own(id)?.beat[who] || 0) : null;
    },
    find(id) {
      const c = own(id);
      if (!c || c.found) return null;
      c.found = 1;
      save.touch('tour');
      T.settle();
      return { creature: PLACE[id].find };
    },
    after(result, id = tour().at) {
      const r = result || {},
        c = own(id),
        q = people(id);
      if (!c || !q || !(r.me === 0 || r.me === 1) || r.quit) return null;
      const p = r.seats?.[1 - r.me]?.person,
        who = p?.id || p,
        isHero = q.hero?.id === who;
      if (!isHero && !q.locals.some((l) => l.id === who)) return null;
      const won = r.won ?? r.winner === r.me,
        was = T.city(id),
        full = T.full,
        had = T.tickets,
        first = won && !c.beat[who];
      c.beat[who] = (c.beat[who] || 0) + (won ? 1 : 0);
      const stamp = won && isHero && !c.done;
      if (stamp) c.done = now();
      save.touch('tour');
      if (stamp) T.settle();
      const is = T.city(id);
      return {
        city: id,
        who,
        won,
        first,
        left: is.left,
        hero: !was.hero?.here && !!is.hero?.here,
        stamp,
        creature: stamp ? PLACE[id].hero : null,
        tickets: T.tickets - had,
        charm: !was.all && is.all,
        full: !full && T.full,
      };
    },
    /** creatures that were won and are not in the box yet: put them there. Those the catalogue does not know yet wait */
    settle() {
      const got = [];
      for (const id of CITIES)
        for (const { id: core, yours } of T.city(id).creatures)
          if (yours && save.gift && IDS.core.includes(core) && !save.owned('core', core) && save.gift('core', core).ok)
            got.push(core);
      return got;
    },
    /** sticker: with the stamp. charm: all five locals beaten */
    gifts: (id) => ({ sticker: stamped(id), charm: T.city(id).all }),
  };
  return T;
}
/** for a rematch: quicker with their hands, and their Lil Ripper trusts them more, so that it may do more. Never perfect */
export function stronger(who, n = 0) {
  const r = who.rival,
    k = min(5, n),
    level = min(4, bondLevel(r.ripper.bond) + min(2, k));
  return {
    person: who,
    name: who.name,
    cord: r.cord || 'string',
    style: r.style || 'rusher',
    skill: max(r.skill ?? 0.2, min(0.92, (r.skill ?? 0.2) + k * 0.06)),
    ripper: { ...r.ripper, paint: { ...r.ripper.paint }, bond: max(r.ripper.bond || 0, k ? BOND[level].at : 0) },
  };
}
