// The saved game: what you own, who you love, and what a battle brings. One record under one key, plain JSON.
//
//   const save = open(store = localStorage)    never throws, also without storage: then it lasts as long as the page (save.kept is false)
//   save.data        plain data, shape of fresh() below. It stays the same object. Change settings in it freely, then save.touch()
//   save.find(id), bit(id, i), best(id, value)      what the secrets of a place tell it (secrets/)
//   save.step(slot, id), improve(slot, id), wear(ripper, slot, id), better(ripper, slot), through(), wayOf(slot, id), news()
//                    getting stronger: the table at the end of docs/PROGRESSION.md
//   save.on(f)       f(data, what) after every change, also when another tab made it ('tab'). Returns off()
//   Everything below returns something plain. { ok: false, why } when it could not be done, never an error.
import { recordFinal } from '../tour/championship.js';
import { learnt } from '../cup/rivals.js';
import { BOND, IDS, LOOK_IDS, blank, bondLevel } from '../words.js';
import { secret, pastFind } from '../secrets/index.js';
import {
  GEAR,
  PARTS,
  STARTERS,
  check,
  checkPaint,
  checkPerson,
  cleanName,
  isId,
  isLook,
  ownable,
  part,
  statsOf,
  strengthOf,
} from '../parts/catalogue.js';
import { TOP, TIERS, tierAt, isRow, levelOf, prize, toImprove } from '../parts/strength.js';
import { isMade } from '../../cast/made.js';
import { WAYS, through, wayOf } from './regions.js';
import { ACHIEVEMENTS, BIG, comeback } from './achievements.js';
import { DREAMS } from './dreams.js';
import { SAVE } from '../edition.js';
import { benchOf } from './regions.js';
import { CUPS } from '../cup/cups.js';
import { REGIONS } from '../tour/cities.js';
import { beatRiplord, blankTour, tidyTour } from '../tour/state.js';
import { DEEDS, blankDeeds, note, noteCup, tidyDeeds } from './deeds.js';

export const KEY = SAVE,
  VERSION = 2,
  WAIT = 400, // ms from a change until it is written
  MAX_RIPPERS = 60;
/** What things bring. Plain numbers, looked at by tests/progress-pace.test.mjs: change them there and here together */
export const PAY = {
  start: 80,
  win: 40,
  lose: 25,
  page: 750,
  secret: 25,
  dream: 100,
  style: { guard: 2, guards: 5, rip: 1, finish: 3, big: 2, move: 2, comeback: 6 },
};
export const LOVE = {
  win: 3,
  brave: 2, // lost, but took a point, guarded well or held out long
  lose: 1,
  polish: 1,
  friends: 1, // from Best friends on every battle brings this, won or lost: Family is a long love
  firsts: { battle: 1, win: 1, guard: 1, out: 1, comeback: 1, special: 1, signature: 3, cup: 3 },
  dream: 5,
};
/** what each means: ui/settings.js. More may be kept in there, plain values */
const SETTINGS = { text: 1, sound: 1, music: 1, shake: true, calm: false };

const COUNTS = ['battles', 'wins', 'losses', 'hits', 'perfectGuards', 'perfectRips', 'dashes', 'ringOuts', 'broken', 'bigHits', 'saves', 'specials', 'sigs', 'shouts', 'seconds', 'polishes', 'online', 'onlineWins', 'earned', 'spent', 'streak', 'hand'], // prettier-ignore
  BESTS = ['bestHit', 'bestStreak'],
  num = (v, max = 1e9) => (typeof v === 'number' && v > 0 ? Math.min(max, v) : 0),
  whole = (v, max) => Math.floor(num(v, max)),
  obj = (v) => (v !== null && typeof v === 'object' && !Array.isArray(v) ? v : {}),
  has = (o, k) => Object.hasOwn(o, k),
  copy = (v) => JSON.parse(JSON.stringify(v)),
  BAD = /^(__proto__|constructor|prototype)$/,
  isReceipt = (r) =>
    r &&
    typeof r === 'object' &&
    !Array.isArray(r) &&
    (r.kind === 'riplord' || r.kind === 'battle') &&
    Number.isInteger(r.seed) &&
    Array.isArray(r.runs) &&
    r.runs.length === 2 &&
    JSON.stringify(r).length <= 49152,
  dedupeReceipts = (list) => {
    const out = [],
      seen = new Set();
    for (let i = list.length - 1; i >= 0; i--) {
      const r = list[i];
      if (!isReceipt(r)) continue;
      const k = `${r.kind}:${r.place}:${r.foeId}:${r.seed}`;
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(copy(r));
      if (out.length >= 32) break;
    }
    return out.reverse();
  };

/** so many people of your own fit */
export const MADE = 24;
/** an empty save */
export const fresh = () => ({
  who: '',
  made: [], // everybody made in this game, the newest first: ids of cast/made.js, and the whole person is in it
  coins: 0,
  rippers: [],
  active: '',
  owned: Object.fromEntries([...Object.keys(IDS), ...Object.keys(LOOK_IDS)].map((s) => [s, {}])), // looks too, but not the free ones
  tiered: true,
  steps: { crown: {}, weight: {}, tip: {} }, // how often each kind of part was improved: { crown: { trio: 2 } }
  told: {}, // the parts of a region that have opened and that somebody has been told about: { 'crown.saw': 1 }
  prized: {}, // whom one has beaten for the first time, by region: { 'mexico.mexico-1': 1 }. It pays once
  cord: 'string',
  achievements: {}, // id: when, ms
  cups: {}, // id: { wins, best: 0 out in round one .. 3 won, played }
  stats: Object.fromEntries([...COUNTS, ...BESTS].map((k) => [k, 0])),
  met: {}, // person beaten: how often
  diary: {}, // for each Lil Ripper: see page()
  tour: blankTour(), // the World Tour: tour/state.js says what is in it
  deeds: blankDeeds(), // what the great deeds count: deeds.js
  finds: {}, // secrets found: { 'alley.roof': when }
  bits: {}, // what was picked up of the five of a gather: { 'alley.caps': mask, 1 2 4 8 16 }. It stays after the fifth
  bests: {}, // the best time of a course, the best score of a game: { 'alley.run': 31.4 }
  settings: { ...SETTINGS },
});
/** of a course the lowest counts, of everything else the highest */
// Preserve previous records when the track or the scoring scale changes. Unlocks
// and journal entries keep their original ids. Only the record gets a new key.
const REVISED = new Set([
  'met.run', 'alley.run', 'malibu.run', 'orem.run', 'cuando.reeds', 'timp.slide', 'anatolia.run', 'marseille.run', 'leshan.run', 'seattle.run',
  'orem.dig', 'mexico.hop', 'seattle.stones', 'marseille.boules', 'malibu.wave', 'anatolia.fly', 'leshan.tea',
]);
const recordKey = (id) => REVISED.has(id) ? id + '@2' : id;
const recordFor = (key) => {
  const id = key.endsWith('@2') ? key.slice(0, -2) : key;
  return (id === key || recordKey(id) === key) && (secret(id) || pastFind(id));
};
const better = (key, a, b) => (recordFor(key)?.kind === 'course' ? Math.min(a, b) : Math.max(a, b));
/** paint with only those looks that are yours. The others stay as they were, or are the plain ones */
const mineOnly = (paint, owned, was = blank().paint) => {
  const o = { ...paint },
    has1 = (s, id) => part(s, id)?.free || owned[s][id];
  for (const s in LOOK_IDS) if (!has1(s, o[s])) o[s] = has1(s, was[s]) ? was[s] : LOOK_IDS[s][0];
  return o;
};
/** how often what each of them wears was improved. It is kept by kind of part, a Lil Ripper only carries a copy, for the net and for everybody who looks */
const carry = (r, steps) => {
  for (const s in GEAR) r.steps[s] = steps[s][r[s]] || 0;
  return r;
};
/** what is remembered about one Lil Ripper besides itself */
const page = () => ({
  polish: 0, // 1: it may be polished once
  firsts: {}, // the first time for each kind of thing
  dream: { n: 0, seen: [], done: 0 },
  extra: 0, // bond that waits for the dream
});

/** Makes a whole, sensible save out of anything, and keeps all that can be kept. This is also the migration: a field that a version adds
 *  gets its ordinary value here; one that changes its meaning is translated in MOVES first */
export function tidy(raw) {
  const s = obj(raw),
    d = fresh(),
    seen = new Set();
  d.coins = whole(s.coins);
  d.cord = isId('cord', s.cord) ? s.cord : 'string';
  for (const slot in LOOK_IDS)
    for (const id of LOOK_IDS[slot]) {
      const o = obj(obj(s.owned)[slot]);
      if (has(o, id) && o[id] && !part(slot, id).free) d.owned[slot][id] = 1;
    }
  for (const slot in IDS)
    for (const id of IDS[slot]) {
      if (!ownable(slot, id)) continue;
      const o = obj(obj(s.owned)[slot]),
        n = has(o, id) ? whole(o[id], 999) : 0;
      if (n) d.owned[slot][id] = n;
    }
  for (const q of Array.isArray(s.rippers) ? s.rippers.slice(0, 500) : []) {
    const r = check(q);
    if (!r || !ownable('core', r.core)) continue;
    r.paint = mineOnly(r.paint, d.owned, part('core', r.core).paint);
    while (seen.has(r.id)) r.id = newId();
    seen.add(r.id);
    d.rippers.push(r);
    const old = has(obj(s.diary), r.id) ? obj(s.diary[r.id]) : {},
      p = (d.diary[r.id] = page()),
      m = obj(old.dream);
    p.polish = old.polish ? 1 : 0;
    p.extra = whole(old.extra, 9999);
    for (const k in LOVE.firsts) if (has(obj(old.firsts), k) && old.firsts[k]) p.firsts[k] = 1;
    p.dream.n = whole(m.n, 9999);
    p.dream.done = m.done ? 1 : 0;
    if (!p.dream.done && r.bond >= BOND[4].at) {
      p.extra += r.bond - BOND[4].at + 1; // Family needs the dream
      r.bond = BOND[4].at - 1;
    }
    p.dream.seen = [...new Set(Array.isArray(m.seen) ? m.seen : [])].filter((v) => typeof v === 'string' && /^\w{1,24}$/.test(v)).slice(0, 60); // prettier-ignore
  }
  if (d.rippers.length) {
    d.who = checkPerson(s.who);
    d.active = seen.has(s.active) ? s.active : d.rippers[0].id;
    d.owned.cord.string ||= 1;
    if (!d.owned.cord[d.cord]) d.cord = 'string';
    // what is worn must be owned. Two tabs can both have fitted the only one: the later Lil Ripper gets ordinary gear
    for (const slot in GEAR) {
      const used = {};
      for (const r of d.rippers) {
        if ((used[r[slot]] || 0) >= (d.owned[slot][r[slot]] || 0) && r[slot] !== GEAR[slot]) r[slot] = GEAR[slot];
        used[r[slot]] = (used[r[slot]] || 0) + 1;
      }
      d.owned[slot][GEAR[slot]] = Math.max(d.owned[slot][GEAR[slot]] || 0, used[GEAR[slot]] || 0);
    }
    for (const slot in GEAR)
      for (const id in d.owned[slot]) {
        const base = part(slot, id).step,
          count = whole(obj(obj(s.steps)[slot])[id], 99),
          // Old saves counted one improvement per region. Keep at least one promotion if paid for.
          n = s.tiered === true || !count ? Math.min(TOP - tierAt(base), count)
            : Math.min(TOP - tierAt(base), Math.max(1, tierAt(base + count) - tierAt(base)));
        if (n > 0) d.steps[slot][id] = n;
      }
    for (const r of d.rippers) carry(r, d.steps);
    d.owned.core = {};
    for (const r of d.rippers) d.owned.core[r.core] = (d.owned.core[r.core] || 0) + 1;
  } else if (typeof s.who === 'string' && s.who) d.who = checkPerson(s.who);
  d.made = [...new Set((Array.isArray(s.made) ? s.made : []).filter(isMade).map(checkPerson))].slice(0, MADE);
  // achievements, cups and people of another version stay: they cost nothing and somebody earned them
  const word = (k) => /^[\w-]{1,32}$/.test(k),
    each = (o, f, ok = word) => {
      for (const k of Object.keys(obj(o)).slice(0, 300)) if (ok(k) && !BAD.test(k)) f(k, o[k]);
    };
  each(s.achievements, (k, v) => v && (d.achievements[k] = num(v, 1e14) || 1));
  each(
    s.cups,
    (k, v) =>
      (d.cups[k] = { wins: whole(obj(v).wins, 1e6), best: whole(obj(v).best, 3), played: whole(obj(v).played, 1e6) }),
  );
  each(s.met, (k, v) => whole(v) && (d.met[k] = whole(v, 1e6)));
  const key = (k) => /^[\w-]{1,32}\.[\w-]{1,32}$/.test(k);
  each(s.told, (k, v) => v && (d.told[k] = 1), key);
  each(s.prized, (k, v) => v && (d.prized[k] = 1), key);
  each(s.finds, (k, v) => v && (d.finds[k] = num(v, 1e14) || 1), (id) => secret(id) || pastFind(id));
  each(
    s.bits,
    (k, v) => whole(v) & 31 && (d.bits[k] = v & 31),
    (k) => secret(k)?.kind === 'gather',
  );
  each(s.bests, (k, v) => num(v) && (d.bests[k] = num(v)), recordFor);
  d.tour = tidyTour(s.tour);
  d.deeds = tidyDeeds(s.deeds);
  for (const k of COUNTS) d.stats[k] = whole(obj(s.stats)[k]);
  if (obj(s.stats).hand < 0) d.stats.hand = Math.max(-24, Math.floor(num(-s.stats.hand)) * -1); // who lost a lot lately: cup/rivals.js
  d.stats.bestHit = num(obj(s.stats).bestHit, 1);
  d.stats.bestStreak = whole(obj(s.stats).bestStreak);
  each(s.settings, (k, v) => {
    if (k === 'receipts' && Array.isArray(v)) {
      d.settings.receipts = dedupeReceipts(v);
      return;
    }
    if (typeof v === 'boolean' || Number.isFinite(v) || (typeof v === 'string' && v.length <= 200)) d.settings[k] = v;
    else if (v && typeof v === 'object' && JSON.stringify(v).length <= 4000) d.settings[k] = copy(v);
  });
  return d;
}
/** MOVES[n](data) turns the data of version n into version n + 1 */
const MOVES = {
  // Nobody loses anything. For a few hours on 26 December 2026 this step started the tour over: giveBack() is for those it happened to
  1: (d) => ({ ...d, settings: { ...obj(d.settings), whole: true } }),
};
/** What that restart took, out of the old save it had put aside, into a save of today. The higher number counts and what was found stays found:
 *  nothing earned since is lost, nothing counts twice, and doing it again changes nothing. Coins and gear were never taken */
export function giveBack(data, old) {
  const both = (now, was, bits) => {
    if (now === undefined) return was === undefined ? undefined : copy(was);
    if (typeof now === 'number' && typeof was === 'number') return bits ? now | was : Math.max(now, was);
    if (now && was && typeof now === 'object' && typeof was === 'object' && !Array.isArray(now) && !Array.isArray(was)) {
      const o = { ...now };
      for (const k of Object.keys(was)) o[k] = both(has(now, k) ? now[k] : undefined, was[k], bits);
      return o;
    }
    return was === 'w' ? was : now; // 'w': somebody of the alley who was beaten
  };
  for (const k of ['tour', 'finds', 'bits', 'prized', 'told']) data[k] = both(data[k], old[k], k === 'bits');
  const s = data.settings,
    was = obj(old.settings);
  if (was.folk) s.folk = both(s.folk, was.folk);
  for (const k of ['house', 'journal']) if (obj(was.learned)[k]) (s.learned ||= {})[k] ||= was.learned[k];
  s.whole = true;
  return data;
}

const newId = () => 'r' + (Date.now() % 1e9).toString(36) + Math.floor(Math.random() * 1679616).toString(36);

// ---- two tabs
/** what both did since `base`. Counters add up, records take the best, everything else goes to whoever changed it, `mine` first */
export function merge(base, mine, theirs, path = '') {
  if (JSON.stringify(mine) === JSON.stringify(base)) return theirs;
  if (JSON.stringify(theirs) === JSON.stringify(base)) return mine;
  if (path === '/deeds/cup') return mine;
  if (path === '/settings/receipts') {
    const merged = [...(Array.isArray(theirs) ? theirs : []), ...(Array.isArray(mine) ? mine : [])];
    return dedupeReceipts(merged);
  }
  if (path.startsWith('/settings') && path !== '/settings') return mine;
  if (typeof mine === 'number' && typeof theirs === 'number') {
    if (path === '/tour/finals') return Math.max(mine, theirs);
    if (path.startsWith('/bits/')) return mine | theirs;
    if (path.startsWith('/bests/')) return better(path.slice(7), mine, theirs);
    if (
      /^\/achievements\/|^\/finds\/|^\/told\/|^\/prized\/|^\/owned\/(pattern|sticker|finish|trail|topper)\/|^\/deeds\/done\/|\/firsts\/|\/(best\w*|done|polish|paid)$/.test(
        path,
      )
    )
      return Math.max(mine, theirs);
    if (path === '/stats/streak') return mine;
    if (/^\/tour\/.*\/(ticket|found)$/.test(path)) return Math.max(mine, theirs);
    return Math.max(0, theirs + mine - (typeof base === 'number' ? base : 0));
  }
  if (Array.isArray(mine) && Array.isArray(theirs)) {
    if (path !== '/rippers') return [...new Set([...theirs, ...mine])];
    const at = (l, id) => (Array.isArray(l) ? l.find((r) => r.id === id) : undefined),
      ids = [...new Set([...theirs, ...mine].map((r) => r.id))];
    return ids
      .map((id) => {
        const [b, m, t] = [at(base, id), at(mine, id), at(theirs, id)];
        return m && t ? merge(b, m, t, '/rippers/x') : b ? undefined : m || t; // in base and gone from one side: thrown away there
      })
      .filter(Boolean);
  }
  if (mine && theirs && typeof mine === 'object' && typeof theirs === 'object') {
    const o = {},
      b = obj(base);
    for (const k of new Set([...Object.keys(theirs), ...Object.keys(mine)])) {
      const v = !has(theirs, k) ? (has(b, k) ? undefined : mine[k]) : !has(mine, k) ? (has(b, k) ? undefined : theirs[k]) : merge(b[k], mine[k], theirs[k], path + '/' + k); // prettier-ignore
      if (v !== undefined) o[k] = v;
    }
    // Two tabs can finish the same page (including a catch-up on load), secret or dream.
    // The shared milestone pays once. Both tabs keep their ordinary battle income.
    if (!path && o.stats && o.tour) {
      let overlap = 0;
      const both = (get) => !get(b) && get(mine) && get(theirs);
      for (const id of REGIONS) if (both(d => d.tour?.cities[id]?.paid)) overlap += PAY.page;
      for (const a of ACHIEVEMENTS) if (both(d => d.achievements?.[a.id])) overlap += a.reward;
      for (const key in o.prized) if (both(d => d.prized?.[key])) overlap += prize(key.split('.')[0]);
      for (const id in o.finds) if (both(d => d.finds?.[id])) overlap += PAY.secret;
      for (const id in o.diary) if (both(d => d.diary?.[id]?.dream?.done)) overlap += PAY.dream;
      o.coins = Math.max(0, o.coins - overlap);
      o.stats.earned = Math.max(0, o.stats.earned - overlap);
    }
    return o;
  }
  return mine;
}
/** makes `to` equal to `from` without replacing the objects others may be holding */
function pour(to, from) {
  for (const k of Object.keys(to)) if (!has(from, k)) delete to[k];
  for (const k of Object.keys(from)) {
    const a = to[k],
      b = from[k];
    if (k === 'rippers' && Array.isArray(a)) {
      const old = new Map(a.map((r) => [r.id, r]));
      a.splice(0, a.length, ...b.map((r) => (old.has(r.id) ? pour(old.get(r.id), r) : r)));
    } else if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b))
      pour(a, b);
    else to[k] = b;
  }
  return to;
}

function memory() {
  const m = new Map();
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, String(v)),
    removeItem: (k) => void m.delete(k),
  };
}
const browser = () => {
  try {
    if (typeof window === 'undefined') return null;
    return window.desktop?.saveStore || window.localStorage; // asking alone can throw
  } catch {
    return null;
  }
};

/** Parse a serialized save envelope ({ v, at, by, data }) and migrate to VERSION, or null. */
function parseEnvelope(text) {
  try {
    const q = JSON.parse(text);
    if (!q || typeof q !== 'object' || !Number.isInteger(q.v) || q.v < 1 || !q.data || typeof q.data !== 'object')
      return null;
    let d = q.data;
    for (let v = q.v; v < VERSION; v++) d = MOVES[v] ? MOVES[v](d) : d;
    return {
      v: q.v,
      at: typeof q.at === 'number' && Number.isFinite(q.at) ? q.at : 0,
      by: typeof q.by === 'string' ? q.by : '',
      data: tidy(d),
    };
  } catch {
    return null;
  }
}

/** Merge two raw save envelope JSON strings (e.g. disk vs Steam Cloud) without losing progress or double-paying milestones. */
export function mergeEnvelopes(diskText, cloudText) {
  const a = typeof diskText === 'string' ? parseEnvelope(diskText) : null;
  const b = typeof cloudText === 'string' ? parseEnvelope(cloudText) : null;
  if (!a && !b) return null;
  if (!a) return JSON.stringify({ v: Math.max(VERSION, b.v), at: b.at, by: b.by || 'cloud', data: b.data });
  if (!b) return JSON.stringify({ v: Math.max(VERSION, a.v), at: a.at, by: a.by || 'disk', data: a.data });
  if (a.v > VERSION || b.v > VERSION) return a.v >= b.v ? diskText : cloudText;
  if (diskText === cloudText || JSON.stringify(a.data) === JSON.stringify(b.data))
    return (b.at || 0) > (a.at || 0) ? cloudText : diskText;
  const data = tidy(merge(fresh(), a.data, b.data));
  return JSON.stringify({
    v: VERSION,
    at: Math.max(a.at || 0, b.at || 0) || Date.now(),
    by: a.by || b.by || 'merge',
    data,
  });
}

export function open(store = browser(), { now = Date.now, random = Math.random } = {}) {
  const S = store || memory(),
    data = fresh(),
    ears = new Set(),
    paid = new WeakSet();
  let base = copy(data), // what the store held when we last looked
    seen = null, // its text then
    timer = 0,
    dirty = false,
    shut = false; // true: something is there that we must not write over
  const save = { data, kept: !!store, trouble: '' };

  // ---- reading and writing
  const get = (k) => S.getItem(k);
  /** puts a text we cannot use to one side. False when that failed: then nothing may be written over it */
  const aside = (text) => {
    try {
      for (let i = 1; i <= 9; i++) {
        const k = `${KEY}-aside-${i}`,
          t = get(k);
        if (t === text) return true;
        if (t === null) return S.setItem(k, text), get(k) === text;
      }
    } catch {}
    return false;
  };
  /** the record in a text: { v, data } or null */
  const parse = (text) => parseEnvelope(text);
  /** takes in what another tab wrote. Returns true when something changed here */
  const sync = () => {
    const text = get(KEY);
    if (text === seen) return false;
    if (text === null) return (seen = null), (base = fresh()), false; // somebody emptied the browser: what we have is all there is
    const q = parse(text);
    if (!q || q.v > VERSION) {
      // broken, or a newer game is open in the other tab. Never fight with that one
      if (q || !aside(text)) (shut = true), (save.trouble = q ? 'newer' : 'full');
      else seen = text;
      return false;
    }
    const all = tidy(merge(base, copy(data), q.data));
    base = q.data;
    seen = text;
    const changed = JSON.stringify(all) !== JSON.stringify(data);
    if (changed) pour(data, all);
    return changed;
  };
  save.flush = () => {
    clearTimeout(timer);
    timer = 0;
    if (!dirty || shut) return !dirty;
    try {
      if (sync()) tell('tab');
      if (shut) return false;
      const text = JSON.stringify({ v: VERSION, at: now(), by: tab, data });
      S.setItem(KEY, text);
      seen = text;
      base = copy(data);
      dirty = false;
      save.trouble = '';
      return true;
    } catch {
      save.trouble = 'full'; // no room or not allowed. It stays dirty, the next change tries again
      return false;
    }
  };
  const tab = Math.floor(random() * 1e9).toString(36),
    tell = (what) => {
      for (const f of [...ears])
        try {
          f(data, what);
        } catch (e) {
          console.error(e);
        }
    };
  save.on = (f) => (ears.add(f), () => ears.delete(f));
  /** something in data changed: write it soon */
  save.touch = (what = 'touch') => {
    dirty = true;
    if (!timer) {
      timer = setTimeout(save.flush, WAIT);
      timer.unref?.(); // in node: do not keep a test alive
    }
    tell(what);
  };
  save.close = () => {
    save.flush();
    for (const off of offs) off();
  };
  const offs = [];
  if (store && typeof window !== 'undefined' && window.addEventListener) {
    const hear = (on, k, f) => (on.addEventListener(k, f), offs.push(() => on.removeEventListener(k, f)));
    hear(window, 'pagehide', save.flush);
    hear(document, 'visibilitychange', () => document.visibilityState === 'hidden' && save.flush());
    hear(window, 'storage', (e) => {
      if (e.key !== KEY && e.key !== null) return;
      try {
        if (sync()) tell('tab');
      } catch {}
    });
  }
  try {
    const text = get(KEY);
    if (text !== null) {
      const q = parse(text);
      // broken or from a newer game: keep the text before anything else, then play on with what can be read
      if ((!q || q.v > VERSION) && !aside(text)) (shut = true), (save.trouble = 'full');
      else if (!q) save.trouble = 'broken';
      if (q) pour(data, q.data);
      seen = text;
      base = copy(data);
      // moved: the old text is kept aside, and the new one written at once, so that a tab with the old game stops writing
      if (q && q.v < VERSION) aside(text), save.touch('moved');
      else if (q && q.v === VERSION && !data.settings.whole) {
        const old = [];
        for (let i = 1; i <= 9; i++) {
          const o = parse(get(`${KEY}-aside-${i}`));
          if (o?.v === 1) old.push(o.data);
        }
        if (old.length) pour(data, tidy(old.reduce(giveBack, copy(data)))), save.touch('back');
      }
    }
  } catch {
    save.trouble = 'full';
    save.kept = false;
  }

  // ---- looking
  const of = (id) => data.rippers.find((r) => r.id === id);
  save.of = (id) => of(id) || null;
  save.active = () => of(data.active) || data.rippers[0] || null;
  save.use = (id) => {
    if (!of(id)) return { ok: false, why: 'unknown' };
    data.active = id;
    save.touch('use');
    return { ok: true };
  };
  /** how many you own, and how many of those are in no Lil Ripper */
  save.owned = (slot, id) => (part(slot, id)?.free ? 1 : (part(slot, id) && data.owned[slot][id]) || 0);
  save.free = (slot, id) => save.owned(slot, id) - (GEAR[slot] ? data.rippers.filter((r) => r[slot] === id).length : 0);
  const enough = (slot, id) => (slot === 'cord' || isLook(slot)) && save.owned(slot, id) > 0;
  /** may it be sold to you: found, earned, or nothing to earn. Never those that are `given`. The Lil Ripper of a Riplord: once they are beaten. Their crown comes with it, never alone */
  save.unlocked = (slot, id) => {
    const p = part(slot, id);
    if (!p || p.given || p.boss) return false;
    if (p.lord) return beatRiplord(data.tour.cities[p.place], p.place);
    if (p.secret) return !!data.finds[p.secret];
    if (p.way) return wayOf(p, data).open;
    if (p.hidden) return !!data.tour.cities[p.city]?.found;
    if (p.hero) return data.tour.cities[p.city]?.beat?.[`${p.city}-hero`] > 0;
    return !p.lock || !!data.achievements[p.lock];
  };
  /** what stops you from buying it: '' nothing, 'unknown' 'locked' 'owned' (cords and looks, one is enough) 'full' 'coins' */
  save.offer = p => {
    if (!GEAR[p.slot]) return p;
    const { rarity, price } = TIERS[levelOf(p.step, data.steps[p.slot][p.id])];
    return { ...p, rarity, price };
  };
  save.why = (slot, id) => {
    const p = part(slot, id);
    if (!p || p.boss) return 'unknown';
    if (enough(slot, id)) return 'owned';
    if (!save.unlocked(slot, id)) return 'locked';
    if (slot === 'core' && data.rippers.length >= MAX_RIPPERS) return 'full';
    return data.coins < save.offer(p).price ? 'coins' : '';
  };
  /** the dream of one of yours, or null while it does not trust you with it: { id, line, n, need, done } */
  save.dream = (id) => {
    const r = of(id);
    if (!r || bondLevel(r.bond) < 2) return null;
    const { id: dream, line, need } = part('core', r.core).dream,
      d = data.diary[id].dream;
    return { id: dream, line, need, n: d.done ? need : Math.min(need, d.n), done: !!d.done };
  };
  /** may it be polished now */
  save.canCare = (id) => !!data.diary[id]?.polish && !!of(id);

  // ---- how strong
  save.through = () => through(data);
  /** what opens a part of a region, or null */
  save.wayOf = (slot, id) => wayOf(part(slot, id), data);
  /** a copy with that part in it, as good as yours is. Without the improvements of the one it takes out */
  save.wear = (r, slot, id) => ({ ...r, [slot]: id, ...(GEAR[slot] && { steps: { ...r.steps, [slot]: data.steps[slot][id] || 0 } }) }); // prettier-ignore
  /** a copy with one more improvement there */
  save.better = (r, slot) => ({ ...r, steps: { ...r.steps, [slot]: (r.steps?.[slot] || 0) + 1 } });
  /** how far a part has been improved, and what stops the next time: '' nothing, 'missing' 'top' 'region' 'coins' */
  save.step = (slot, id) => {
    const p = GEAR[slot] && part(slot, id);
    if (!p) return { step: 0, of: 0, level: 0, price: 0, why: 'missing' };
    const step = data.steps[slot][id] || 0,
      level = levelOf(p.step, step),
      top = level >= TOP,
      price = top ? 0 : toImprove(level + 1),
      why = !save.owned(slot, id) ? 'missing' : top ? 'top' : data.coins < price ? 'coins' : ''; // prettier-ignore
    return { step, of: TOP - tierAt(p.step), level, price, why };
  };

  // ---- changing
  save.improve = (slot, id) => {
    const { why, price } = save.step(slot, id);
    if (!why) {
      data.coins -= price;
      data.stats.spent += price;
      data.steps[slot][id] = (data.steps[slot][id] || 0) + 1;
      for (const r of data.rippers) carry(r, data.steps);
      save.touch('improve');
    }
    const { step, level } = save.step(slot, id);
    return { ok: !why, why, step, level };
  };
  // Coins are not enough: the bench upgrades to a rarity once enough regions are finished. `why` is then 'region' and `line` says what to do.
  // What has been improved already stays as it is
  const priced = save.step;
  save.step = (slot, id) => {
    const q = priced(slot, id);
    if (q.why && q.why !== 'coins') return q;
    const { open, line } = benchOf(q.level + 1, data);
    return open ? q : { ...q, why: 'region', line };
  };
  /** the best rarity the bench has begun to upgrade to since somebody last asked, or 0. It is told once */
  save.benchNews = () => {
    const l = TIERS.map((_, i) => i).filter((i) => i && !data.told['bench.' + i] && benchOf(i, data).open);
    for (const i of l) data.told['bench.' + i] = 1;
    if (l.length) save.touch('news');
    return l.at(-1) || 0;
  };
  /** what has opened since somebody last asked, and is not yours. It is told once */
  save.news = () => {
    const l = WAYS.filter((p) => !data.told[p.slot + '.' + p.id] && save.unlocked(p.slot, p.id));
    for (const p of l) data.told[p.slot + '.' + p.id] = 1;
    if (l.length) save.touch('news');
    return l.filter((p) => !save.owned(p.slot, p.id));
  };
  const add = (slot, id, n = 1) => (data.owned[slot][id] = (data.owned[slot][id] || 0) + n);
  /** a new Lil Ripper with ordinary gear of its own. That of a Riplord has its crown on, and its name */
  function make(core, like = {}) {
    const p = part('core', core),
      gear = { ...GEAR, ...p.brings },
      used = new Set(data.rippers.map((r) => r.name)),
      names = p.names.filter((n) => !used.has(n)),
      r = {
        ...blank(),
        ...gear,
        id: newId(),
        core,
        name: cleanName(like.name) || (p.lord && names[0]) || names[Math.floor(random() * names.length)] || p.names[0],
        paint: mineOnly(checkPaint(like.paint, p.paint), data.owned, p.paint),
      };
    while (of(r.id)) r.id = newId();
    add('core', core);
    for (const s in gear) add(s, gear[s]);
    data.rippers.push(carry(r, data.steps));
    data.diary[r.id] = page();
    return of(r.id);
  }
  /** The very beginning: who you are, and your first Lil Ripper (core, name and paint count, gear is the ordinary set). Later it only changes who you are */
  save.first = (person, ripper) => {
    data.who = checkPerson(person?.id ?? person);
    if (!data.rippers.length) {
      const like = obj(ripper),
        r = make(STARTERS.includes(like.core) ? like.core : STARTERS[0], like);
      data.owned.cord.string ||= 1;
      data.coins += PAY.start;
      data.active = r.id;
    }
    save.touch('first');
    return save.active();
  };
  /** somebody new in the drawer of those made here, or the same one changed (was: their id until now). The id, or '' when it is full: nobody is
   *  ever thrown out to make room */
  save.keepMade = (id, was = '') => {
    if (!isMade(id)) return '';
    id = checkPerson(id);
    const rest = data.made.filter((q) => q !== id && q !== was);
    if (rest.length >= MADE) return '';
    data.made = [id, ...rest];
    if (was && data.who === was) data.who = id;
    save.touch('made');
    return id;
  };
  save.dropMade = (id) => {
    data.made = data.made.filter((q) => q !== id);
    save.touch('made');
  };
  /** everything from the beginning, settings and the people made here stay. The old game is put aside first */
  save.reset = () => {
    save.flush();
    const text = get(KEY);
    if (text !== null) aside(text); // with no room left for that it still starts over: it was asked to
    pour(data, { ...fresh(), settings: copy(data.settings), made: copy(data.made) });
    save.catchup = 0;
    save.touch('reset');
    return { ok: true };
  };
  /** another whole game instead of this one: progress/remember.js. What was here is put aside first. { ok }: false when there is no room for it */
  save.put = (whole) => {
    save.flush();
    const text = get(KEY);
    if (text !== null && !aside(text)) return { ok: false };
    pour(data, tidy(whole));
    save.catchup = 0;
    save.news(), save.benchNews(); // none of it is news to them
    save.touch('put');
    return { ok: save.flush() };
  };
  /** { ok, why, part, ripper: the new one when it was a core, achievements, unlocked } */
  save.buy = (slot, id) => {
    const why = save.why(slot, id);
    if (why) return { ok: false, why };
    const p = save.offer(part(slot, id));
    data.coins -= p.price;
    data.stats.spent += p.price;
    const ripper = slot === 'core' ? make(id) : (add(slot, id), null),
      won = award(null);
    save.touch('buy');
    return { ok: true, why: '', part: p, ripper, ...won };
  };
  /** Only cosmetic rewards, including Riplord crests, may bypass the shop. */
  save.gift = (slot, id) => {
    if (!isLook(slot) || !ownable(slot, id)) return { ok: false, why: 'unknown' };
    if (enough(slot, id)) return { ok: false, why: 'owned' };
    add(slot, id);
    save.touch('gift');
    return { ok: true, why: '', part: part(slot, id), ripper: null };
  };
  /** Puts an owned part in. When the only one sits in another Lil Ripper: { ok: false, why: 'used', by: its id }. With { swap: true } the two trade */
  save.fit = (ripperId, slot, partId, { swap = false } = {}) => {
    if (slot === 'cord') {
      if (!save.owned('cord', partId)) return { ok: false, why: 'missing' };
      data.cord = partId;
      save.touch('fit');
      return { ok: true, why: '' };
    }
    const r = of(ripperId);
    if (!r || !GEAR[slot] || !isId(slot, partId)) return { ok: false, why: 'unknown' };
    if (r[slot] === partId) return { ok: true, why: '' };
    if (!save.owned(slot, partId)) return { ok: false, why: 'missing' };
    if (save.free(slot, partId) < 1) {
      const by = data.rippers.find((q) => q[slot] === partId);
      if (!swap) return { ok: false, why: 'used', by: by.id };
      by[slot] = r[slot];
      carry(by, data.steps);
    }
    r[slot] = partId;
    carry(r, data.steps);
    save.touch('fit');
    return { ok: true, why: '' };
  };
  /** returns the name as it was kept */
  save.rename = (id, name) => {
    const r = of(id),
      n = cleanName(name);
    if (r && n) {
      r.name = n;
      save.touch('rename');
    }
    return r?.name || '';
  };
  /** any of { a, b, c, pattern, sticker, finish, trail, topper }. A look that is not yours stays as it was, the rest goes on */
  save.paint = (id, paint) => {
    const r = of(id);
    if (!r) return { ok: false, why: 'unknown' };
    r.paint = mineOnly(checkPaint({ ...r.paint, ...obj(paint) }, r.paint), data.owned, r.paint);
    save.touch('paint');
    return { ok: true, why: '' };
  };

  // ---- secrets. They give nothing, they open one thing in the shop
  /** { ok, first, item: [slot, id] }. first: true only the first time */
  save.find = (id) => {
    const s = secret(id);
    if (!s) return { ok: false, first: false, item: null };
    const first = !data.finds[id];
    if (first) {
      data.finds[id] = now() || 1;
      credit(PAY.secret);
      save.touch('find');
    }
    return { ok: true, first, item: [...s.opens] };
  };
  /** One of the five of a gather, i 0..4: { ok, have, n: 5, mask, first, item }. The fifth calls find by itself, `first` is what that said */
  save.bit = (id, i) => {
    const s = secret(id),
      old = data.bits[id] || 0,
      ok = s?.kind === 'gather' && Number.isInteger(i) && i >= 0 && i < 5,
      mask = ok ? old | (1 << i) : old;
    if (mask !== old) {
      data.bits[id] = mask;
      save.touch('bit');
    }
    const have = [0, 1, 2, 3, 4].filter((k) => mask & (1 << k)).length,
      f = ok && have === 5 ? save.find(id) : null;
    return { ok, have, n: 5, mask, first: !!f?.first, item: f?.item || null };
  };
  /** The best time of a course: { best, first, better }. Without a value it only reads, best: 0 when there is none */
  save.best = (id, value) => {
    const key = recordKey(id), old = data.bests[key] || 0,
      ok = !!secret(id) && Number.isFinite(value) && value > 0,
      best = ok ? (old ? better(id, old, value) : value) : old;
    if (best !== old) {
      data.bests[key] = best;
      save.touch('best');
    }
    return { best, first: ok && !old, better: best !== old };
  };

  // ---- rewards
  /** gives `n` bond, holds it at the last step until the dream is true */
  function love(r, n) {
    const p = data.diary[r.id],
      top = BOND[4].at - 1;
    n += p.extra;
    p.extra = 0;
    if (!p.dream.done && r.bond + n > top) {
      p.extra = r.bond + n - top;
      n = top - r.bond;
    }
    r.bond += n;
  }
  /** one step towards the dream. Returns it when it has just come true */
  function wish(r, what) {
    const { dream } = part('core', r.core),
      d = data.diary[r.id].dream;
    if (d.done || bondLevel(r.bond) < 2) return null;
    d.n = DREAMS[dream.id](d, { ripper: r, mine: statsOf(r), ...what });
    if (d.n < dream.need) return null;
    d.done = 1;
    credit(PAY.dream);
    return { reward: PAY.dream, id: dream.id, line: dream.line, n: dream.need, need: dream.need, done: true };
  }
  const bondOf = (r, from) => {
    const a = bondLevel(from),
      b = bondLevel(r.bond);
    return { from, to: r.bond, level: b, opened: b > a ? BOND[b].opens : null };
  };
  function credit(coins) {
    data.coins += coins;
    data.stats.earned += coins;
    return coins;
  }
  // The final entry is the Riplord win. A legacy stamp or a hero alone never pays.
  function payPage(id) {
    const city = data.tour.cities[id];
    if (!REGIONS.includes(id) || !beatRiplord(city, id) || city.paid) return 0;
    city.paid = 1;
    return credit(PAY.page);
  }
  save.finishPage = (id) => {
    const coins = payPage(id);
    if (!coins) return 0;
    // The battle card ran before this stamp. If this was the last city, settle
    // the passport deed now, even when the player goes straight to the shop.
    const bonus = sum(award(null, null, 'dragon'));
    save.touch('page');
    return coins + bonus;
  };

  /** Achievements award coins and unlock shop stock. Inventory changes only at purchase. */
  function award(result, cup = null, only = '') {
    const achievements = [];
    for (const q of DEEDS)
      if ((!only || only === q.id) && !data.deeds.done[q.id] && q.test(data, result, cup)) data.deeds.done[q.id] = now() || 1;
    for (const a of ACHIEVEMENTS) {
      if ((only && only !== a.id) || data.achievements[a.id] || !a.test(data, result)) continue;
      data.achievements[a.id] = now() || 1;
      credit(a.reward);
      achievements.push(a);
    }
    return { achievements, unlocked: achievements.flatMap((a) => a.opens).filter((p) => !p.given), gifts: [] };
  }
  const nothing = (r) => ({ coins: 0, total: 0, lines: [], bond: { from: r?.bond || 0, to: r?.bond || 0, level: bondLevel(r?.bond), opened: null }, strength: { from: strengthOf(r), to: strengthOf(r) }, achievements: [], unlocked: [], gifts: [], dream: null }); // prettier-ignore
  const sum = (won) => won.achievements.reduce((n, a) => n + a.reward, 0);

  /** polishing, once after each battle. Rewards like a battle, with { ok, why: 'clean' } */
  save.care = (id) => {
    const r = of(id);
    if (!r) return { ok: false, why: 'unknown', ...nothing() };
    if (!data.diary[id].polish) return { ok: false, why: 'clean', ...nothing(r) };
    const from = r.bond,
      was = strengthOf(r);
    data.diary[id].polish = 0;
    data.stats.polishes++;
    love(r, LOVE.polish);
    const dream = wish(r, { polish: true });
    if (dream) love(r, LOVE.dream);
    const won = award(null);
    save.touch('care');
    return { ok: true, why: '', coins: 0, total: sum(won) + (dream?.reward || 0), lines: [], bond: bondOf(r, from), strength: { from: was, to: strengthOf(r) }, ...won, dream }; // prettier-ignore
  };

  /** the result as stage gives it, with every field there and sensible */
  function read(result) {
    const q = obj(result),
      s = obj(q.stats),
      me = q.me === 1 ? 1 : 0,
      stats = {};
    for (const k of [
      'hits',
      'perfectGuards',
      'perfectRips',
      'dashes',
      'specials',
      'sigs',
      'shouts',
      'seconds',
      'saves',
    ])
      stats[k] = whole(s[k], 9999);
    if (typeof s.dashes !== 'number') stats.dashes = -1; // not told is not none
    stats.bestHit = num(s.bestHit, 1);
    stats.healthLeft = num(s.healthLeft, 1); // of whoever won. 0: not told
    const pts = Array.isArray(q.points) ? q.points : [],
      cup = obj(q.cup);
    return {
      me,
      won: q.won === true || (q.won === undefined && q.winner === me),
      points: [whole(pts[0], 99), whole(pts[1], 99)],
      stats,
      finishes: (Array.isArray(q.finishes) ? q.finishes : [])
        .slice(0, 50)
        .filter((f) => f && typeof f === 'object')
        .map((f) => ({
          how: f.how,
          seat: f.seat === 1 ? 1 : 0,
          points: whole(f.points, 9) || (f.how === 'spent' ? 1 : 2),
          sudden: !!f.sudden,
        })),
      seats: Array.isArray(q.seats) ? q.seats : [],
      online: !!q.online,
      arena: typeof q.arena === 'string' ? q.arena : '',
      cup: [0, 1, 2].includes(cup.round) ? { id: String(cup.id), round: cup.round } : null,
    };
  }
  /** After a battle: Rewards. Somebody who only watched (me: -1) or went away (quit: true) gets nothing. The same result twice counts once */
  save.battle = (result) => {
    const own = obj(result),
      mine = of(obj(obj(own.seats?.[own.me]).ripper).id) || save.active();
    if (own !== result || own.me === -1 || own.quit || !mine || paid.has(result)) return nothing(mine);
    paid.add(result);
    const r = read(result),
      { won, stats: s, me } = r,
      from = mine.bond,
      was = strengthOf(mine),
      diary = data.diary[mine.id],
      they = obj(r.seats[1 - me]),
      other = check(they.ripper),
      gave = r.finishes.filter((f) => f.seat === me),
      outs = gave.filter((f) => f.how === 'out').length,
      broke = gave.filter((f) => f.how === 'broke').length,
      S = data.stats;
    // what happened
    S.battles++;
    S[won ? 'wins' : 'losses']++;
    mine[won ? 'wins' : 'losses']++;
    if (!r.online && !they.soft) S.hand = learnt(S.hand, won); // who is easy on purpose does not count. How hard the next one for fun is: cup/rivals.js
    S.streak = won ? S.streak + 1 : 0;
    S.bestStreak = Math.max(S.bestStreak, S.streak);
    S.bestHit = Math.max(S.bestHit, s.bestHit);
    for (const k of ['hits', 'perfectGuards', 'perfectRips', 'specials', 'sigs', 'seconds', 'saves']) S[k] += s[k];
    S.dashes += Math.max(0, s.dashes);
    S.shouts += s.shouts ? 1 : 0;
    S.ringOuts += outs;
    S.broken += broke;
    S.bigHits += s.bestHit >= BIG ? 1 : 0;
    if (r.online) {
      S.online++;
      if (won) S.onlineWins++;
    }
    if (won && typeof they.person === 'string' && !isMade(they.person) && they.person === checkPerson(they.person)) data.met[they.person] = (data.met[they.person] || 0) + 1; // prettier-ignore
    diary.polish = 1;
    note(data, r, mine);
    // coins. The first time one beats somebody of a region it pays more, the further on the more
    const whom = obj(they.person).id ?? they.person,
      key = isRow(they.region) && /^[\w-]{1,32}$/.test(whom) ? `${they.region}.${whom}` : '',
      first = won && !r.online && !!key && !data.prized[key];
    if (first) data.prized[key] = 1;
    const P = PAY.style,
      back = comeback(r),
      lines = [
        [won ? 'Win' : 'Battle', won ? PAY.win : PAY.lose],
        ['First win', first ? prize(they.region) : 0],
        ['Perfect block', Math.min(P.guards, s.perfectGuards) * P.guard],
        ['Perfect rip', Math.min(5, s.perfectRips) * P.rip],
        ['Ring out', outs * P.finish],
        ['Knockout', broke * P.finish],
        ['Big hit', s.bestHit >= BIG ? P.big : 0],
        ['Full special', s.sigs ? P.move : 0],
        ['Comeback', back ? P.comeback : 0],
      ]
        .filter((l) => l[1])
        .map(([name, coins]) => ({ name, coins })),
      coins = lines.reduce((n, l) => n + l.coins, 0);
    credit(coins);
    // bond
    const brave = r.points[me] > 0 || s.perfectGuards >= 2 || s.seconds >= 35,
      F = LOVE.firsts,
      is = {
        battle: true,
        win: won,
        guard: s.perfectGuards,
        out: outs,
        comeback: back,
        special: s.specials,
        signature: s.sigs,
      };
    let n = won ? LOVE.win : brave ? LOVE.brave : LOVE.lose;
    if (from >= BOND[3].at) n = LOVE.friends;
    for (const k in is)
      if (is[k] && !diary.firsts[k]) {
        diary.firsts[k] = 1;
        n += F[k];
      }
    const dream = wish(mine, { result: r, other, theirs: other && statsOf(other), outs, broke });
    if (dream) n += LOVE.dream;
    love(mine, n);
    if (won && own.finals !== undefined) recordFinal(data.tour, own); // first: becoming champion is an achievement
    const got = award(r);
    // its dream is told the moment it trusts you, and again when only that is missing to be family
    const { dream: hope } = part('core', mine.core),
      last = BOND[4].at - 1,
      told = diary.dream.done ? null : from < BOND[2].at && mine.bond >= BOND[2].at ? { line: hope.line, last: false } : from < last && mine.bond === last ? { line: hope.line, last: true } : null; // prettier-ignore
    save.touch('battle');
    return { coins, total: coins + sum(got) + (dream?.reward || 0), lines, bond: bondOf(mine, from), strength: { from: was, to: strengthOf(mine) }, ...got, dream, told }; // prettier-ignore
  };
  /** When a cup is over for you. place: 0 out in round one, 1 out in the semi-final, 2 lost the final, 3 won. Rewards, and opens: ids of cups this opened */
  save.cup = (id, place, ripperId = data.active) => {
    const c = CUPS.find((q) => q.id === id),
      r = of(ripperId) || save.active();
    if (!c || ![0, 1, 2, 3].includes(place) || !r) return { ...nothing(r), opens: [] };
    const q = (data.cups[id] ||= { wins: 0, best: 0, played: 0 }),
      from = r.bond,
      was = strengthOf(r),
      coins = c.coins[place],
      firstWin = place === 3 && !q.wins;
    q.played++;
    q.best = Math.max(q.best, place);
    credit(coins);
    if (place === 3) {
      q.wins++;
      if (!data.diary[r.id].firsts.cup) {
        data.diary[r.id].firsts.cup = 1;
        love(r, LOVE.firsts.cup);
      }
    }
    const won = award(null, { id, place, ripper: r });
    noteCup(data);
    save.touch('cup');
    return { coins, total: coins + sum(won), lines: [{ name: c.name, coins }], bond: bondOf(r, from), strength: { from: was, to: strengthOf(r) }, ...won, dream: null, opens: firstWin ? CUPS.filter((k) => k.needs === id).map((k) => k.id) : [] }; // prettier-ignore
  };
  save.cupOpen = (id) => {
    const c = CUPS.find((q) => q.id === id);
    return !!c && (!c.needs || (data.cups[c.needs]?.wins || 0) > 0);
  };
  // Pay previously completed journals on the first open with this economy.
  save.catchup = REGIONS.reduce((sum, id) => sum + payPage(id), 0);
  if (save.catchup) {
    save.catchup += sum(award(null, null, 'dragon'));
    save.touch('page');
  }
  return save;
}
