import { FINAL } from '../screens.js';
import { championship } from './championship.js';

// The rules of the World Tour: tickets, who has been beaten, when the hero comes, stamps, creatures. Plain functions, run in node.
// Discoveries and hero wins unlock creatures at Top Shelf. Riplord crests are cosmetic gifts.
// Everything is worked out from the save's `tour` (state.js) and a few counts it has anyway, so nothing can ever disagree.
//
//   const T = rules(save, people)       save: progress/save.js. people(id) -> { locals: [entry], hero: entry } or null while they are not loaded
//   T.city(id)      -> { id, open, locals, hero, beaten, left, all, stamp, found, creatures, been }
//                      locals: [{ id, name, who: entry, met, beaten }]      hero: the same, and `here`: they are at the bowl
//   T.status(id)    -> 'open' | 'ticket' (one is waiting for it) | 'shut' | 'soon' (its place is not finished)
//   T.why(id)       -> { line, n, need } what a shut one waits for, or null
//   T.finals        World Championship eligibility, wins and the current match
//   T.tickets       tickets in your pocket           T.full     all stamps           T.crests    regions whose Riplord is beaten
//   T.go(id)        -> { ok, why, first }            you travel there. The first time that takes a ticket
//   T.next(id)      -> where the journey goes on once the page of `id` is complete: the next region without a stamp, then the first one that was
//                      left out, 'home' for the alley. null: every page is complete
//   T.home()        you are back in the alley
//   T.meet(city, who)     you have talked with them
//   T.seat(city, who)     what they sit down with, as strong as their region: { ..seat, strength, region }. Better every time you have beaten them
//   T.find(city)    -> { creature } or null          its first creature has been found
//   T.after(result, city) -> null | News             after every battle in a city, and in the alley
//     News { city, who, won, first, left, hero, stamp, creature, tickets, charm, full }     hero: they are on their way. first: beaten for the first time.
//                                                                                 riplord: now they wait. crest: just beaten for the first time
//   T.page(region)  -> { id, entries: [{ id, kind, name, hint, done, .. }], left, riplord: 'early' | 'ready' | 'beaten' | '' }     the journal
//                      kind: 'local' | 'hero' | 'creature' | 'secret' | 'riplord', who: the person, opens: what a secret puts up for sale.
//                      left: how many are missing before the Riplord battles you. riplord '': nobody there yet.
//                      soon: its secrets are not built (secrets/index.js, READY), then it has neither secrets nor Riplord. For the alley too
import { beatRiplord } from './state.js';
import { among, part, strengthAt } from '../parts/catalogue.js';
import { BOND, LOOK_IDS, RIPLORDS, bondLevel } from '../words.js';
import { at as secretsOf, ready as isReady } from '../secrets/index.js';
import { CITIES, FIRST, LORD, PLACE, REGIONS, STANDS, TEST, isCity, isRegion } from './cities.js';
import { blankCity, blankTour } from './state.js';
/** Locals to beat before the hero arrives. */
export const NEED = 3;
const { min, max } = Math,
  has = (o, k) => Object.hasOwn(o, k),
  /** how many bits are set */
  ones = (m) => (Array.isArray(m) ? m.filter(Boolean).length : (Number(m) || 0).toString(2).replace(/0/g, '').length);
export function rules(save, people = () => null, { stands = STANDS, now = Date.now, ready = isReady } = {}) {
  const tour = () => (save.data.tour ||= blankTour()),
    own = (id) => (has(tour().cities, id) ? tour().cities[id] : null),
    stamped = (id) => isCity(id) && beatRiplord(own(id), id),
    // one is always in the alley: its page needs no ticket
    here = (id) => own(id) || (id === 'alley' ? (tour().cities.alley = blankCity()) : null);
  const T = {
    get finals() {
      return championship(tour());
    },
    get tickets() {
      if (TEST.all) return 0;
      // The Riplord is the final passport entry. Read the saved win even before the roster loads.
      const earned = REGIONS.filter(id => own(id)?.beat[id + '-riplord'] > 0).length,
        spent = CITIES.filter(id => own(id)?.ticket).length,
        left = CITIES.filter(id => stands.has(id) && !own(id)).length;
      return min(left, max(0, earned - spent, TEST.ticket && !own(FIRST) ? 1 : 0));
    },
    get full() {
      return CITIES.every(stamped);
    },
    get stamps() {
      return CITIES.filter(stamped);
    },
    /** regions whose Riplord has been beaten, of those that are loaded */
    get crests() {
      return REGIONS.filter((id) => T.page(id).riplord === 'beaten');
    },
    get at() {
      return tour().at;
    },
    status(id) {
      if (id === FINAL) return T.finals.open ? 'open' : 'shut';
      if (!isCity(id) || !stands.has(id)) return 'soon';
      if (own(id) || TEST.all) return 'open';
      // the first ticket has a name on it
      return T.tickets && (id === FIRST || own(FIRST)) ? 'ticket' : 'shut';
    },
    why(id) {
      if (id === FINAL) {
        const { open, crests, required } = T.finals;
        return open ? null : { line: 'Riplords', n: crests, need: required };
      }
      if (T.status(id) !== 'shut') return null;
      const line = !own(FIRST)
        ? id === FIRST ? 'Beat the alley Riplord' : 'Mexico City first'
        : 'Finish a passport page by beating its Riplord';
      return { line, n: 0, need: 1 };
    },
    go(id) {
      const s = T.status(id);
      if (s !== 'open' && s !== 'ticket') return { ok: false, why: s };
      const first = !own(id);
      const c = (tour().cities[id] ||= blankCity());
      // Visits from older saves stay open without charging future passport completions.
      if (first && s === 'ticket') c.ticket = 1;
      c.been++;
      tour().at = id;
      save.touch('tour');
      return { ok: true, why: '', first };
    },
    next(id) {
      const i = CITIES.indexOf(id),
        left = CITIES.filter((c) => c !== id && !stamped(c) && ['open', 'ticket'].includes(T.status(c)));
      return left.find((c) => CITIES.indexOf(c) > i) || left[0] || (id !== 'alley' && !beatRiplord(own('alley'), 'alley') ? 'home' : null); // prettier-ignore
    },
    home() {
      if (!tour().at) return;
      tour().at = '';
      save.touch('tour');
    },
    city(id) {
      if (id === FINAL) {
        const { open, round, size, titles } = T.finals;
        return {
          id, open, been: own(id)?.been || 0, locals: [], hero: null, creatures: [], stamp: 0,
          beaten: round, need: size, left: size - round, all: !!titles,
        };
      }
      const c = own(id),
        q = people(id) || { locals: [], hero: null },
        beat = c?.beat || {},
        heroWon = !!beat[q.hero?.id || `${id}-hero`],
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
        // A beaten hero stays available even if the roster changes.
        hero: q.hero && { ...one(q.hero), here: beaten >= need || heroWon },
        stamp: stamped(id) ? c.done || 1 : 0,
        found: !!c?.found,
        heroWon,
        creatures: isCity(id) ? [{ id: PLACE[id].find, open: !!c?.found }, { id: PLACE[id].hero, open: heroWon }] : [],
      };
    },
    meet(id, who) {
      const c = here(id);
      if (!c || has(c.beat, who)) return false;
      c.beat[who] = 0;
      save.touch('tour');
      return true;
    },
    seat(id, who) {
      const q = people(id),
        all = q ? [...q.locals, ...(q.hero ? [q.hero] : [])] : [],
        k = all.findIndex((l) => l.id === who),
        n = own(id)?.beat[who] || 0,
        // how strong the region is, the first of them a little less, the last a little more (parts/strength.js)
        as = (seat, strength) => ({ ...seat, strength, region: id });
      if (k < 0 && q?.riplord?.id === who) return as(lordly(id, stronger(q.riplord, n, LORD[id])), strengthAt(id).lord);
      return k < 0 ? null : as(stronger(all[k], n), among(id, k, all.length));
    },
    /** the alley's own battles are counted by folk: whoever you have beaten there once stays beaten here */
    beat(id, who) {
      const c = here(id);
      if (!c || c.beat[who]) return false;
      c.beat[who] = 1;
      save.touch('tour');
      return true;
    },
    page(id) {
      if (!isRegion(id)) return null;
      const c = T.city(id),
        lord = people(id)?.riplord || null,
        entries = c.locals.map((l) => {
          const fights = !!l.who.rival;
          return { id: l.id, kind: 'local', name: l.name, who: l.who, met: l.met, fights, hint: fights ? 'Beat them once' : 'Say hello', done: fights ? !!l.beaten : l.met }; // prettier-ignore
        });
      if (isCity(id)) {
        const h = c.hero;
        entries.push({ id: h?.id || `${id}-hero`, kind: 'hero', name: h?.name || 'The best one here', who: h?.who || null, met: !!h?.met, hint: h?.here ? 'Waits at the bowl' : `Comes when ${c.need} others are beaten`, done: c.heroWon }); // prettier-ignore
        entries.push({ id: PLACE[id].find, kind: 'creature', name: '', hint: PLACE[id].clue, done: c.found });
      }
      const { finds, bits } = save.data;
      // a region whose secrets are not built yet promises none, and nobody there waits for you to find them
      const kept = ready(id);
      for (const s of kept ? secretsOf(id) : []) {
        const mask = bits?.[s.id]?.mask ?? bits?.[s.id] ?? 0;
        entries.push({ id: s.id, kind: 'secret', of: s.kind, name: s.name, hint: s.hint, opens: s.opens, have: ones(mask), done: !!finds?.[s.id] }); // prettier-ignore
      }
      const left = entries.filter((e) => !e.done).length,
        won = !!lord && !!own(id)?.beat[lord.id],
        shown = lord && (kept || won || TEST.riplord?.has(id));
      // nobody has moved in yet: then nothing can be complete
      const state = !shown
        ? ''
        : won
          ? 'beaten'
          : (!left && c.locals.length) || TEST.riplord?.has(id)
            ? 'ready'
            : 'early';
      if (shown) entries.push({ id: lord.id, kind: 'riplord', name: lord.name, who: lord, hint: left ? `${left} still missing` : 'Waits at the bowl', done: won }); // prettier-ignore
      return { id, entries, left, riplord: state, soon: !kept };
    },
    find(id) {
      const c = own(id);
      if (!c || c.found || id === FINAL) return null;
      c.found = 1;
      save.touch('tour');
      return { creature: PLACE[id].find };
    },
    after(result, id = tour().at) {
      const r = result || {},
        q = people(id),
        c = q && here(id);
      if (!c || !(r.me === 0 || r.me === 1) || r.quit) return null;
      const p = r.seats?.[1 - r.me]?.person,
        who = p?.id || p,
        isHero = !!who && q.hero?.id === who,
        isLord = !!who && q.riplord?.id === who;
      if (!isHero && !isLord && !q.locals.some((l) => l.id === who)) return null;
      const won = r.won ?? r.winner === r.me,
        was = T.city(id),
        before = T.page(id)?.riplord,
        full = T.full,
        had = T.tickets,
        first = won && !c.beat[who];
      c.beat[who] = (c.beat[who] || 0) + (won ? 1 : 0);
      const creature = isHero && first ? PLACE[id].hero : null,
        crest = isLord && first,
        stamp = crest && isCity(id);
      if (stamp) c.done = now();
      const coins = crest ? save.finishPage?.(id) || 0 : 0;
      save.touch('tour');
      if (crest) T.settle();
      const is = T.city(id);
      return {
        city: id,
        who,
        won,
        first,
        left: is.left,
        hero: !was.hero?.here && !!is.hero?.here,
        stamp,
        creature,
        tickets: T.tickets - had,
        charm: isCity(id) && !was.all && is.all,
        riplord: before === 'early' && T.page(id).riplord === 'ready',
        crest,
        coins,
        full: !full && T.full,
      };
    },
    /** Restore missing cosmetic crests, including those earned in older saves. */
    settle() {
      for (const id of REGIONS) {
        const crest = `crest_${id}`,
          lord = people(id)?.riplord;
        if (lord && own(id)?.beat[lord.id] && LOOK_IDS?.sticker?.includes(crest) && !save.owned('sticker', crest)) save.gift?.('sticker', crest); // prettier-ignore
      }
    },
    /** sticker: with the stamp. charm: all five locals beaten */
    gifts: (id) => ({ sticker: stamped(id), charm: T.city(id).all }),
  };
  return T;
}
/** the Lil Ripper of a Riplord: creature, crown, name and colours are in the catalogue, whatever else their people.js says of it stays */
function lordly(id, seat) {
  const { core, crown } = RIPLORDS[id],
    { ripper: name, paint } = part('core', core);
  return { ...seat, ripper: { ...seat.ripper, name, core, crown, paint: { ...seat.ripper.paint, ...paint } } };
}
/** for a rematch: quicker with their hands, and their Lil Ripper trusts them more, so that it may do more. Never perfect */
export function stronger(who, n = 0, skill = who.rival.skill ?? 0.2) {
  const r = who.rival,
    k = min(5, n),
    level = min(4, bondLevel(r.ripper.bond) + min(2, k));
  return {
    person: who,
    name: who.name,
    cord: r.cord || 'string',
    style: r.style || 'rusher',
    skill: max(skill, min(0.92, skill + k * 0.06)),
    ripper: { ...r.ripper, paint: { ...r.ripper.paint }, bond: max(r.ripper.bond || 0, k ? BOND[level].at : 0) },
  };
}
