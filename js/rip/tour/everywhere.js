// FOR NOW: everybody may travel to every finished place, tickets or not. Only travel: no win, creature, crest or title comes with it.
// To take it out: delete this file, its two lines in index.js, the `free` line in state.js, and `--all-cities` in the Game Host's deploy.mjs.
// A place somebody first came to meanwhile has `free: 1` in the save. rules.js calls every place in the save open: decide then what becomes of those.
import { TEST } from './cities.js';
export function everywhere(T, save) {
  const { status, why, go } = T,
    finals = Object.getOwnPropertyDescriptor(T, 'finals')?.get;
  // the World Championship still wants every Riplord beaten, except where the server has opened it for a round of testing
  if (finals && !TEST.all) Object.defineProperty(T, 'finals', { get: () => { const q = finals.call(T); return { ...q, open: q.crests === q.required }; }, configurable: true, enumerable: true }); // prettier-ignore
  TEST.all = true; // rules.js and net/friends.js look at this one
  const shut = (id) => status(id) === 'shut';
  // the hall in Sailport too: one may walk about in it
  T.status = (id) => (shut(id) ? 'open' : status(id));
  T.why = (id) => (shut(id) ? null : why(id));
  T.go = (id) => {
    const free = !Object.hasOwn(save.data.tour?.cities || {}, id),
      r = go(id);
    if (r.ok && free) save.data.tour.cities[id].free = 1;
    return r;
  };
  return T;
}
