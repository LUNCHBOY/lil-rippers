// Everything that is hidden in the world. A secret never gives anything: it opens one thing for sale (docs/SECRETS.md).
//
//   SECRETS          [{ id: 'alley.roof', place: 'alley', kind, opens: [slot, item], name, hint }]   plain data, runs in node
//   secret(id)       one, or undefined          at(place)   those of one place
//   openerOf(slot, item)   the secret that opens it for sale, or undefined: then it is for sale from the start
import home from './home.js';
import alley from './alley.js';
import mexico from './mexico.js';
import orem from './orem.js';
import malibu from './malibu.js';
import anatolia from './anatolia.js';
import timp from './timp.js';
import leshan from './leshan.js';
import cuando from './cuando.js';
import marseille from './marseille.js';
import seattle from './seattle.js';
import met from './met.js';
import cincinnati from './cincinnati.js';
const ALL = { home, alley, mexico, orem, malibu, anatolia, timp, leshan, cuando, marseille, seattle, met, cincinnati };
export const KINDS = ['climb', 'course', 'gather', 'find'];
export const SECRETS = Object.freeze(
  Object.entries(ALL).flatMap(([place, l]) => l.map((s) => Object.freeze({ ...s, place }))),
);
const BY = new Map(SECRETS.map((s) => [s.id, s])),
  OPENS = new Map(SECRETS.map((s) => [s.opens.join('.'), s]));
export const secret = (id) => BY.get(id);
export const at = (place) => SECRETS.filter((s) => s.place === place);
export const openerOf = (slot, item) => OPENS.get(`${slot}.${item}`);
/** the places whose secrets are built and can really be found. All others are "Soon": not in the journal, their looks not in the shop, no Riplord */
export const READY = new Set(['home', 'alley', 'orem', 'mexico', 'marseille', 'cuando', 'seattle', 'malibu', 'leshan', 'anatolia', 'timp', 'met', 'cincinnati']);
export const ready = (place) => READY.has(place);

// Old saves keep credit for completed activities. They can still qualify a
// regional part, but never appear as objectives in the current journal.
const retired = new Map([
  'home.sock', 'alley.yoyo', 'mexico.hop', 'orem.dig', 'malibu.wave', 'anatolia.fly',
  'timp.camp', 'leshan.tea', 'cuando.photo', 'marseille.boules', 'seattle.stones',
].map(id => [id.split('.')[0], id]));
export const pastFind = id => typeof id === 'string' && retired.get(id.split('.')[0]) === id;
export const pastCredit = (finds, place) => (retired.has(place) && finds?.[retired.get(place)] ? 1 : 0);
