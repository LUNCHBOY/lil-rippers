// What a save remembers of the World Tour. Small, plain, no imports: progress/save.js keeps it as `data.tour`, everything else is worked
// out from it in rules.js.
//
//   { v: 1, at: 'mexico' | '',  cities: { mexico: City } }     at: the city you were in last, '' at home. A city is in there once its ticket is used
//   City: been    how often you went there
//         beat    { person: how often you have beaten them }. 0: you have met, and not won yet
//         found   1: its first creature has been found
//         done    when the stamp came, in ms. 0: not yet
export const TOUR = 1;
export const blankTour = () => ({ v: TOUR, at: '', cities: {} });
export const blankCity = () => ({ been: 0, beat: {}, found: 0, done: 0 });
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
  each(s.cities, 40, (id, c) => {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return;
    const q = (d.cities[id] = blankCity());
    if (id === 'alley' && Array.isArray(c.quests))
      q.quests = [...new Set(c.quests.filter(k => typeof k === 'string' && /^[a-zA-Z0-9-]{1,24}$/.test(k)))].slice(0, 64);
    q.been = num(c.been, 1e6);
    q.found = c.found ? 1 : 0;
    q.done = num(c.done, 1e14);
    each(c.beat, 60, (who, n) => (q.beat[who] = num(n, 1e6)));
  });
  d.at = typeof s.at === 'string' && Object.hasOwn(d.cities, s.at) ? s.at : '';
  return d;
}
