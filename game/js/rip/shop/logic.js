// What the shop works out before it shows anything. Plain functions, no page and no pictures: tests/shop.test.mjs
import { ready, secret } from '../secrets/index.js';
export const SLOTS = ['crown', 'core', 'weight', 'tip', 'cord'];
/** what it looks like. Nothing of this changes a battle */
export const LOOK_SLOTS = ['pattern', 'sticker', 'finish', 'trail', 'topper'];
export const isLook = (p) => LOOK_SLOTS.includes(p?.slot);
export const RARE = ['rare', 'epic', 'legendary', 'mythic'];
export const keyOf = (p) => p.slot + ' ' + p.id;

/** what one part is to this player: 'locked', 'owned' (cords: one is enough), 'full', 'coins' or '' for: buy it */
export const stateOf = (save, p) => (save.why ? save.why(p.slot, p.id) : '');

/** the numbers of your Lil Ripper with this part in it, and without. A core brings its own ordinary gear, so there is nothing to compare */
export function compare(statsOf, active, p, blank) {
  if (p.slot === 'cord') return null;
  if (p.slot === 'core' || !active) return { now: statsOf({ ...blank, [p.slot]: p.id, ...p.brings }), was: null };
  return { now: statsOf({ ...active, [p.slot]: p.id }), was: statsOf(active) };
}
/** cords have no stats: how hard they pull and how easy they are to time, 0 to 1, against the one in your pocket */
export function cords(all, p, mine) {
  const old = all.find((c) => c.id === mine) || all[0],
    span = (k) => {
      const v = all.map((c) => c[k] ?? 1),
        a = Math.min(...v),
        b = Math.max(...v);
      return (c) => (b > a ? 0.15 + (0.85 * ((c[k] ?? 1) - a)) / (b - a) : 0.5);
    },
    pull = span('power'),
    time = span('window');
  return [
    { id: 'pull', name: 'Pull', now: pull(p), was: pull(old) },
    { id: 'timing', name: 'Timing', now: time(p), was: time(old) },
  ];
}
/** everything Top Shelf has, by shelf. Left out: what everybody has from the start, what is won and never sold, the gear of a city, which is sold
    there, and whatever belongs to a place that is not finished. cities: a Set of the finished ones */
export const stocked = (PARTS, LOOKS, cities) => {
  const ok = (p) => (!p.city || cities.has(p.city)) && (!p.place || p.place === 'alley' || cities.has(p.place)) && (!p.secret || ready(secret(p.secret).place));
  return {
    ...Object.fromEntries(
      SLOTS.map((s) => [s, PARTS[s].filter((p) => ok(p) && !p.given && (s === 'core' || !p.city))]),
    ),
    ...Object.fromEntries(LOOK_SLOTS.map((s) => [s, (LOOKS[s] || []).filter((p) => ok(p) && !p.free && !p.given)])),
  };
};
/** open: what you can buy, new things first. rest: what is yours already, then what is still hidden */
export function sorted(list, save, fresh = []) {
  const at = (p) => {
    const st = stateOf(save, p);
    return st === 'locked' ? 3 : st === 'owned' ? 2 : fresh.includes(p) ? 0 : 1;
  };
  const by = [[], [], [], []];
  for (const p of list) by[at(p)].push(p);
  return { open: [...by[0], ...by[1]], rest: [...by[2], ...by[3]] };
}
/** things that something has opened and that nobody has shown you yet, the rarest first */
export function news(goods, save, rarity) {
  const seen = new Set(save.data.settings?.shop?.seen || []);
  return Object.values(goods)
    .flat()
    .filter((p) => (p.lock || p.secret || p.hidden) && !p.given && !seen.has(keyOf(p)))
    .filter((p) => save.unlocked(p.slot, p.id) && !save.owned(p.slot, p.id))
    .sort((a, b) => rarity.indexOf(b.rarity) - rarity.indexOf(a.rarity));
}
/** a Lil Ripper with this on it */
export const wearing = (ripper, p) =>
  isLook(p) ? { ...ripper, paint: { ...ripper.paint, [p.slot]: p.id } } : { ...ripper, [p.slot]: p.id };
/** what is there when nothing is on */
export const BARE = { pattern: 'plain', sticker: 'none', finish: 'clay', trail: 'none', topper: 'none' };
/** remembers that they were shown */
export function shown(data, list) {
  const s = (data.settings.shop ||= {});
  s.seen = [...new Set([...(s.seen || []), ...list.map(keyOf)])];
}
/** what Pom says. Never the same twice running, never more than six words */
export const LINES = {
  first: ['Welcome to Top Shelf!'],
  hello: ['You came back!', 'Come in, come in!', 'Hello, hello!'],
  look: ['Good eye.', 'I like that one.', 'Turn it round.', 'That one is popular.'],
  rare: ['Ooh! That one!', 'My favourite!', 'You found it!'],
  locked: ['Not yet.', 'Soon.', 'That one is earned.'],
  sold: ['Yes! All yours!', 'Good choice!', 'Oh, lovely!'],
  short: ['It will wait for you.', 'Next time.', 'I will keep it here.'],
  kept: ['I kept this for you!'],
  found: ['Look what you found!', 'You found it! Look!'],
  worn: ['Oh, that is so you!', 'Look at you two!', 'It suits you!'],
  born: ['Say hello!', 'Look at that face!'],
  fit: ['Perfect.', 'Looks great on.'],
  bye: ['Bye! Rip well!', 'See you soon!', 'Come back soon!'],
};
export function talker(random = Math.random) {
  const last = {};
  return (what) => {
    const l = LINES[what],
      i = Math.floor(random() * l.length);
    return l[(last[what] = l.length > 1 && i === last[what] ? (i + 1) % l.length : i)];
  };
}
