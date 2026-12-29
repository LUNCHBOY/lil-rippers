// Progress by memory: the old address is gone, and with it the old saves. A player says what they had (ui/past.js), this makes a save out of it.
// Plain functions, run in node. Nothing can check whether it is true.
//
//   ask(data)               what a save has now, as answers. The form starts with these, so whatever was won since stays
//   build(data, a)          a new, whole save: that one with the answers in it. Pays for nothing: what must have been reached for it counts as reached
//
//   answers: { who, coins, battles, wins,
//              rippers: [{ id?, name, core, bond: 0..4, crown, weight, tip }],      with an id: one they have now
//              have: { 'crown.saw': level },     every part they own, and how good it is: 0 Common .. 4 Legendary
//              looks: { 'pattern.zigzag': 1 },
//              places: { mexico: n } }           0 not yet, 1 been there, 2.. one person beaten.., last(id) finished: the Riplord too
import { BOND, IDS, LOOK_IDS, blank, bondLevel } from '../words.js';
import { GEAR, cleanName, part } from '../parts/catalogue.js';
import { TOP, tierAt } from '../parts/strength.js';
import { REGIONS } from '../tour/cities.js';
import { beatRiplord } from '../tour/state.js';
import { SECRETS } from '../secrets/index.js';
import { ACHIEVEMENTS } from './achievements.js';
import { DEEDS } from './deeds.js';
import { MAX_RIPPERS, tidy } from './save.js';

export const MOST = { coins: 99999, battles: 9999 };
/** who one can beat there before the Riplord, not counting the hero */
export const folk = (id) => (id === 'alley' ? Array.from({ length: 8 }, (_, i) => `n${i + 1}`) : Array.from({ length: 5 }, (_, i) => `${id}-${i + 1}`));
export const last = (id) => folk(id).length + 2;
/** what a part is when it is bought */
export const plain = (slot, id) => tierAt(part(slot, id).step);
const SLOTS = Object.keys(IDS).filter((s) => s !== 'core'),
  split = (k) => k.split('.'),
  copy = (v) => JSON.parse(JSON.stringify(v)),
  upTo = (v, max) => Math.max(0, Math.min(max, Math.floor(+v || 0)));

const been = (data, id) => {
  const c = data.tour.cities[id];
  if (beatRiplord(c, id)) return last(id);
  const n = folk(id).filter((who) => c?.beat[who]).length;
  return n ? n + 1 : c && id !== 'alley' ? 1 : 0;
};
export function ask(data) {
  const have = {},
    looks = {};
  for (const s of SLOTS) for (const id in data.owned[s]) have[`${s}.${id}`] = Math.min(TOP, plain(s, id) + (data.steps[s]?.[id] || 0));
  for (const s in LOOK_IDS) for (const id in data.owned[s]) looks[`${s}.${id}`] = 1;
  return {
    who: data.who,
    coins: data.coins,
    battles: data.stats.battles,
    wins: data.stats.wins,
    rippers: data.rippers.map((r) => ({ id: r.id, name: r.name, core: r.core, bond: bondLevel(r.bond), crown: r.crown, weight: r.weight, tip: r.tip })),
    have,
    looks,
    places: Object.fromEntries(REGIONS.map((id) => [id, been(data, id)])),
  };
}
/** one more of these, as it comes out of the shop */
export const one = (core) => {
  const c = part('core', core),
    g = { ...GEAR, ...c.brings };
  return { name: c.names?.[0] || c.name, core, bond: 1, crown: g.crown, weight: g.weight, tip: g.tip };
};

export function build(data, a, now = Date.now()) {
  const d = copy(data),
    t = now;
  d.who = a.who || d.who || 'p02';
  // ---- the Lil Rippers. One they have now keeps its paint, its wins and its diary
  const was = new Map(d.rippers.map((r) => [r.id, r]));
  d.rippers = a.rippers.slice(0, MAX_RIPPERS).map((q, i) => {
    const c = part('core', q.core),
      r = was.get(q.id) || { ...blank(), id: 'r' + (t % 1e9).toString(36) + 'p' + i, core: q.core, bond: 0, paint: { ...blank().paint, ...c.paint } };
    r.name = cleanName(q.name) || c.names?.[0] || c.name;
    for (const s in GEAR) r[s] = q[s];
    if (bondLevel(r.bond) !== q.bond) r.bond = BOND[q.bond].at;
    const p = (d.diary[r.id] ||= { polish: 0, firsts: { battle: 1, win: 1 }, dream: { n: 0, seen: [], done: 0 }, extra: 0 });
    if (q.bond === 4) p.dream.done = 1; // Family needs the dream
    return r;
  });
  if (!d.rippers.some((r) => r.id === d.active)) d.active = d.rippers[0]?.id || '';
  // ---- parts: as many as are worn, and one of everything else
  for (const s of SLOTS) {
    const worn = {};
    if (s in GEAR) for (const r of d.rippers) worn[r[s]] = (worn[r[s]] || 0) + 1;
    const own = {};
    for (const id of IDS[s]) {
      const n = Math.max(worn[id] || 0, `${s}.${id}` in a.have ? d.owned[s][id] || 1 : 0);
      if (!n) continue;
      own[id] = n;
      if (s in d.steps) d.steps[s][id] = upTo((a.have[`${s}.${id}`] ?? 0) - plain(s, id), TOP);
    }
    d.owned[s] = own;
  }
  for (const s in LOOK_IDS) for (const id of LOOK_IDS[s]) if (a.looks[`${s}.${id}`]) d.owned[s][id] = 1;
  // ---- where they have been. Never less than now
  for (const id of REGIONS) {
    const n = upTo(a.places[id], last(id)),
      done = n === last(id);
    if (n <= been(d, id) && !done) continue;
    const c = (d.tour.cities[id] ||= { been: 1, beat: {}, found: 0, done: 0 }),
      beat = (who) => ((c.beat[who] ||= 1), (d.prized[`${id}.${who}`] = 1), (d.met[who] ||= 1));
    c.been ||= 1;
    if (id !== 'alley') c.ticket = 1;
    // whom they have beaten already counts
    for (const who of [...folk(id)].sort((x, y) => !!c.beat[y] - !!c.beat[x]).slice(0, Math.max(0, n - 1))) beat(who);
    if (!done) continue;
    if (id !== 'alley') beat(`${id}-hero`);
    c.beat[`${id}-riplord`] ||= 1;
    d.prized[`${id}.${id}-riplord`] = 1;
    c.found = 1;
    c.done ||= id === 'alley' ? 0 : t;
    c.paid = 1; // or the page would be paid now
    for (const q of SECRETS) if (q.place === id) d.finds[q.id] ||= t;
    if (part('sticker', `crest_${id}`)) d.owned.sticker[`crest_${id}`] = 1;
  }
  // ---- how much they have played
  d.stats.battles = Math.max(upTo(a.battles, 1e6), upTo(a.wins, 1e6), Object.keys(d.prized).length);
  d.stats.wins = Math.max(Math.min(upTo(a.wins, 1e6), d.stats.battles), Object.keys(d.prized).length);
  d.stats.losses = d.stats.battles - d.stats.wins;
  // they know how it is played
  Object.assign((d.settings.learned ||= {}), { opening: 1, battle: 1, lesson: 1, house: 1, journal: 1, door: 1 });
  d.settings.whole = true;
  d.settings.past = 1;
  const o = tidy(d),
    ok = (q) => {
      try {
        return !!q.test(o, null, null);
      } catch {
        return false;
      }
    };
  // one can open the next: until nothing new comes
  for (let i = 0; i < 3; i++) {
    for (const q of DEEDS) if (ok(q)) o.deeds.done[q.id] ||= t;
    for (const q of ACHIEVEMENTS) if (ok(q)) o.achievements[q.id] ||= t;
  }
  o.coins = upTo(a.coins, 1e9);
  return o;
}
