// What a save remembers of the World Tour. Small, plain, no imports: progress/save.js keeps it as `data.tour`, everything else is worked
// out from it in rules.js.
//
//   { v: 1, at: 'mexico' | '',  cities: { mexico: City } }     at: the city you were in last, '' at home. A city is in there once its ticket is used
//   City: been    how often you went there
//         beat    { person: how often you have beaten them }. 0: you have met, and not won yet
//         ticket  1 if opening this city spent a passport ticket
//         found   1: its first creature has been found
//         paid    1 once the journal bonus has been credited
//         done    when the stamp came, in ms. 0: not yet
export const TOUR = 1;
export const blankTour = () => ({ v: TOUR, at: '', cities: {} });
export const blankCity = () => ({ been: 0, beat: {}, found: 0, done: 0 });
// The saved win is available even before a region's roster loads.
export const beatRiplord = (city, id) => city?.beat?.[`${id}-riplord`] > 0;
const obj = (v) => (v !== null && typeof v === 'object' && !Array.isArray(v) ? v : {}),
  num = (v, max) => (typeof v === 'number' && v > 0 ? Math.floor(Math.min(v, max)) : 0),
  each = (o, most, f) => {
    for (const k of Object.keys(obj(o)).slice(0, most))
      if (/^[\w-]{1,32}$/.test(k) && !/^(__proto__|constructor|prototype)$/.test(k)) f(k, o[k]);
  };
/** a whole, sensible one out of anything. Cities and people this version does not know stay: somebody earned them */
export function tidyTour(raw) {
  const s = obj(raw),
    d = blankTour();
  // Total matches won at the Hall, including earlier title runs.
  if (num(s.finals, 1e6)) d.finals = num(s.finals, 1e6);
  each(s.cities, 40, (id, c) => {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return;
    const q = (d.cities[id] = blankCity());
    if (c.ticket === 1) q.ticket = 1;
    q.been = num(c.been, 1e6);
    if (c.free) q.free = 1; // it was only open because every place is for now (everywhere.js)
    q.found = c.found ? 1 : 0;
    q.done = num(c.done, 1e14);
    each(c.beat, 60, (who, n) => (q.beat[who] = num(n, 1e6)));
    if (c.paid === 1 && beatRiplord(q, id)) q.paid = 1;
    // Old saves stamped the page for the local hero. Keep that win and its shop unlock.
    if (q.done && !beatRiplord(q, id)) {
      q.beat[`${id}-hero`] ||= 1;
      q.done = 0;
    }
  });
  d.at = typeof s.at === 'string' && Object.hasOwn(d.cities, s.at) ? s.at : '';
  return d;
}
