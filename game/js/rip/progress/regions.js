// What a save says about the regions: which one has got through, what opens a part, how far one can improve. Plain functions of the data, they
// change nothing. The numbers are in parts/strength.js. Runs in node.
//
//   isThrough(data, id)     a city with its stamp, the alley when three of its people are beaten
//   through(data)           how many: the highest level one can improve a part to
//   nextOne(data)           the first region one has not got through, or ''
//   wayOf(part, data)       { region, by, have, need, line, open } or null: nothing has to be done for it
import { part } from '../parts/catalogue.js';
import { NEED, REGIONS } from '../parts/strength.js';
import { SECRETS, pastCredit } from '../secrets/index.js';

const city = (data, id) => data.tour?.cities?.[id],
  /** who of a region has been beaten: as the tour counts them, and as the battles themselves do. The cast is only in the second */
  won = (data, id) => {
    const beat = city(data, id)?.beat || {},
      l = new Set(Object.keys(beat).filter((who) => beat[who] > 0));
    for (const k in data.prized) if (k.startsWith(id + '.')) l.add(k.slice(id.length + 1));
    return l;
  },
  beaten = (data, id) => won(data, id).size;
export const isThrough = (data, id) => (id === 'alley' ? beaten(data, id) >= NEED.people : !!city(data, id)?.done);
export const through = (data) => REGIONS.filter((r) => isThrough(data, r.id)).length;
export const nextOne = (data) => REGIONS.find((r) => !isThrough(data, r.id))?.id || '';
const LINE = {
    people: `Beat ${NEED.people} people there`,
    secrets: `Find ${NEED.secrets} secrets there`,
    riplord: 'Beat the Riplord there',
  },
  HAVE = {
    people: beaten,
    secrets: (data, id) => SECRETS.filter((s) => s.place === id && data.finds?.[s.id]).length + pastCredit(data.finds, id),
    riplord: (data, id) => (won(data, id).has(`${id}-riplord`) ? 1 : 0),
  };
export function wayOf(p, data) {
  if (!p?.way) return null;
  const need = NEED[p.way],
    have = Math.min(need, HAVE[p.way](data, p.region));
  return { region: p.region, by: p.way, have, need, line: LINE[p.way], open: have >= need };
}
/** every part that something of a region opens */
export const WAYS = Object.freeze(REGIONS.flatMap((r) => Object.values(r.parts).flat().map(([slot, id]) => part(slot, id)))); // prettier-ignore
