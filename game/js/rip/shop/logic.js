// What the shop works out before it shows anything. Plain functions, no page and no pictures: tests/shop.test.mjs
export const SLOTS = ['crown', 'core', 'weight', 'tip', 'cord'];
export const RARE = ['rare', 'epic', 'legendary'];
export const keyOf = (p) => p.slot + ' ' + p.id;

/** what one part is to this player: 'locked', 'owned' (cords: one is enough), 'full', 'coins' or '' for: buy it */
export const stateOf = (save, p) => (save.why ? save.why(p.slot, p.id) : '');

/** the numbers of your Lil Ripper with this part in it, and without. A core brings its own ordinary gear, so there is nothing to compare */
export function compare(statsOf, active, p, blank) {
  if (p.slot === 'cord') return null;
  if (p.slot === 'core' || !active) return { now: statsOf({ ...blank, [p.slot]: p.id }), was: null };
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
/** parts that were opened and that nobody has shown you yet, the rarest first */
export function news(PARTS, data, rarity) {
  const seen = new Set(data.settings?.shop?.seen || []);
  return SLOTS.flatMap((s) => PARTS[s])
    .filter((p) => p.lock && data.achievements[p.lock] && !data.owned[p.slot]?.[p.id] && !seen.has(keyOf(p)))
    .sort((a, b) => rarity.indexOf(b.rarity) - rarity.indexOf(a.rarity));
}
/** remembers that they were shown */
export function shown(data, list) {
  const s = (data.settings.shop ||= {});
  s.seen = [...new Set([...(s.seen || []), ...list.map(keyOf)])];
}
/** what opens a locked part: one line, and how far along you are */
export function opens(p, ACHIEVEMENTS, data) {
  const a = ACHIEVEMENTS.find((q) => q.id === p.lock);
  // creatures of the World Tour: a riddle says where they live
  if (!a || p.where) return { line: p.where || 'Not here yet', at: null };
  const at = a.at ? a.at(data) : null;
  return { line: a.line, at: at && at[1] > 1 ? at : null };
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
