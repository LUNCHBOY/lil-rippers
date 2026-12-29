// The dream of each core: how a battle or a polish brings it closer. The words and `need` are in the catalogue. Counting starts at bond
// level 2, when the dream is told. Plain functions, run in node.
//   DREAMS[id](d, { ripper, other, result, mine, theirs, polish }) -> the new count      d.n so far, d.seen for lists
//   outs, broke: its ring outs and breaks in this battle
//   other: the Lil Ripper it met. mine, theirs: their numbers from statsOf. polish: true when it was polished, then there is no result
const blue = (h) => {
  const n = parseInt(String(h).slice(1), 16),
    r = n >> 16,
    g = (n >> 8) & 255,
    b = n & 255;
  return b > r * 1.15 && b >= g;
};
/** warm and bright: yellow, coral, red */
const sunny = (h) => {
  const n = parseInt(String(h).slice(1), 16);
  return n >> 16 > 220 && (n & 255) < 135;
};
const see = (d, ...what) => {
  for (const w of what) if (w && !d.seen.includes(w)) d.seen.push(w);
  return d.seen.length;
};
/** a battle that was won with something special about it */
const win = (f) => (d, q) => (!q.polish && q.result.won && f(q.result, q) ? d.n + 1 : d.n);
export const DREAMS = {
  edge: (d, { outs }) => d.n + (outs || 0),
  slow: (d, { result, polish }) => (!polish && result.won && result.stats.dashes === 0 ? 1 : d.n),
  chips: win(({ stats: s }) => s.seconds > 0 && s.seconds <= 25),
  giant: (d, { result, polish, mine, theirs }) =>
    !polish && result.won && theirs && theirs.weight >= mine.weight * 2 ? 1 : d.n,
  cuddle: (d, { polish }) => d.n + (polish ? 1 : 0),
  flame: (d, { polish, other }) =>
    !polish && other && (other.paint.sticker === 'flame' || other.core === 'chili') ? 1 : d.n,
  cool: (d, { result, polish, ripper: { paint: p } }) =>
    !polish && result.won && [p.a, p.b, p.c].every(blue) ? 1 : d.n,
  hats: (d, { polish, ripper }) => see(d, !polish && ripper.crown),
  // the tour
  stage: (d, { result, polish }) => (!polish && result.cup?.round === 2 ? 1 : d.n),
  peace: win(({ stats: s }) => !s.shouts && !s.specials && !s.sigs),
  list: (d, { result, polish }) =>
    !polish && ['perfectRips', 'perfectGuards', 'specials', 'shouts'].every((k) => result.stats[k] > 0) ? 1 : d.n,
  film: win((r, { outs, broke }) => outs > 0 && broke > 0 && r.stats.bestHit >= 0.99),
  balls: (d, { outs }) => (outs >= 2 ? 1 : d.n),
  soup: win((r) => r.arena === 'round'),
  century: (d, { result, polish }) =>
    d.n + (polish ? 0 : result.finishes.filter((f) => f.seat === result.me && f.how === 'spent').length),
  mirror: win((r, { ripper, other }) => other?.crown === ripper.crown && other.tip === ripper.tip),
  // the five new places
  awake: (d, { result, polish }) => (!polish && result.stats.seconds >= 50 ? 1 : d.n),
  costume: win((r, { ripper }) => ripper.paint.topper !== 'none'),
  row: (d, { result, polish }) => (polish ? d.n : result.won ? d.n + 1 : 0),
  crunch: (d, { broke }) => (broke >= 2 ? 1 : d.n),
  again: (d, { result, polish }) => {
    const p = !polish && result.won && result.seats[1 - result.me]?.person,
      who = p && String(p.id ?? p).replace(/\W/g, '_').slice(0, 24); // prettier-ignore
    if (!who || !d.seen.includes(who)) return see(d, who), d.n;
    return 1;
  },
  concert: (d, { result, polish }) => d.n + (!polish && result.stats.shouts > 0 ? 1 : 0),
  inway: (d, { result, polish }) => d.n + (polish ? 0 : result.stats.perfectGuards),
  stones: (d, { result, polish, ripper }) => see(d, !polish && result.won && ripper.weight),
  highjump: win((r) => r.stats.bestHit >= 0.99),
  // the museum
  outing: (d, { result, polish }) => see(d, !polish && result.won && result.arena),
  fairplay: win(({ stats: s }) => !s.shouts),
  // the zoo
  treetop: win(({ stats }) => stats.perfectGuards > 0),
  canopy: (d, { result, polish, ripper }) => see(d, !polish && result.won && ripper.crown),
  // the great deeds, and the goat
  bounce: win((r, { ripper }) => ripper.tip === 'spring'),
  flower: win((r, { ripper }) => ripper.crown === 'petal'),
  pockets: (d, { polish, ripper: r }) => see(d, ...(polish ? [] : [r.crown, r.weight, r.tip])),
  fast: win(({ stats: s }) => s.seconds > 0 && s.seconds <= 20),
  sunny: win((r, { ripper: { paint: p } }) => [p.a, p.b, p.c].every(sunny)),
  top: win((r) => r.arena === 'hill'),
  sauce: (d, { polish, other }) => (!polish && other?.core === 'chili' ? 1 : d.n),
  friends: (d, { polish, other }) => see(d, !polish && other?.core),
};
