// How strong a Lil Ripper is, how strong everybody is in every region, and what it costs to become stronger. The one place for all of it
// (docs/PROGRESSION.md). Plain data and plain functions, whole numbers only: the same on every computer. Runs in node.
//
//   TABLE                [{ id, step, at, lord, parts }]   the regions in order. `at` is the strength of those who battle there, `lord` its Riplord's.
//                        parts: which parts of that strength come from there, by what opens them. A new region needs a row and nothing else
//   strengthAt(id)       { from, to, at, lord }            the first ones there, the last ones, the middle, the Riplord (null: none)
//   among(id, k, n)      the strength of number k of n people of a region, weakest first
//   reckon(o)            { strength, stats }               the one sum everything else asks for: see below
//   TOP                  the highest level there is, NEXT[id] the region after it
//   priceOf(step)        what a part of that step costs    toImprove(level)    what it costs to bring one up to that level
//
// Strength = power + stamina + speed + weight, always, to the last point. A part has a level: its step (where it comes from) + how often it
// was improved. Every level is worth 4, one on each stat. What a part is like (its own `stats` in the catalogue, they add up to 0) stays what
// it is at every level.
import { STATS } from '../words.js';
import { CITIES } from '../screens.js';

const FIRST = 160, // a new one: ordinary parts, just met
  LEVEL = 4, // of strength, for every level of crown, weight and tip
  BONDS = [0, 4, 8, 16, 24], // Just met, Friendly, Buddies, Best friends, Family
  EDGE = 5, // the first in a region are so much below, the last so much above
  LOW = 5, // a stat never goes below, nor above. It is what the battle can take
  HIGH = 95;
/** cups and battles against friends: everybody has this strength, and the bond of Best friends, which has all the moves */
export const FAIR = Object.freeze({ strength: 200, bond: 3 });
/** so much stronger than you counts: from OVER it is said, from FAR it is far. Between the two whoever plays for fun stops being kind (cup/rivals.js) */
export const OVER = 12,
  FAR = 40;
/** how many of its people one beats, and how many of its secrets one finds, until a part of a region is for sale */
export const NEED = Object.freeze({ people: 3, secrets: 2, riplord: 1 });

const row = (id, at, lord, people = '', secrets = '', riplord = '') => {
  const l = (s) =>
    s
      .split(' ')
      .filter(Boolean)
      .map((q) => q.split('.'));
  return { id, at, lord, parts: { people: l(people), secrets: l(secrets), riplord: l(riplord) } };
};
// prettier-ignore
export const TABLE = Object.freeze([
  row('home', 160, null),
  row('alley', 170, 180, 'crown.saw crown.hook', 'tip.rubber', 'weight.cog'),
  row('mexico', 185, 195, 'crown.churro', 'tip.whisk', 'weight.feather'),
  row('orem', 200, 210, 'weight.pretzel', 'tip.cart', 'crown.wing'),
  row('malibu', 215, 225, 'crown.fins', 'weight.buoy', 'tip.spring'),
  row('anatolia', 230, 240, 'weight.balloon', 'tip.chimney', 'crown.hammer'),
  row('timp', 245, 255, 'tip.tentpeg', 'weight.boulder', 'crown.bramble'),
  row('leshan', 260, 270, 'crown.lotus', 'weight.teacup', 'tip.needle'),
  row('cuando', 270, 280, 'crown.thorn', 'tip.paddle', 'weight.halo'),
  row('marseille', 280, 290, 'tip.boule', 'crown.anchor', 'weight.gyro'),
  row('seattle', 290, 300, 'weight.mug', 'crown.umbrella', 'tip.wheel'),
  row('met', 300, 310, 'crown.rose', 'tip.crayon', 'weight.drum'),
  row('cincinnati', 310, 320, 'crown.bloom', 'tip.hoof', 'weight.rail'),
].map((r, step) => Object.freeze({ ...r, step })));
const BY = new Map(TABLE.map((r) => [r.id, r])),
  FROM = new Map(TABLE.flatMap((r) => Object.entries(r.parts).flatMap(([way, l]) => l.map((q) => [q.join('.'), { step: r.step, region: r.id, way }])))); // prettier-ignore
/** those one can be in and get through. One that is not built yet does not hold anybody up */
export const REGIONS = Object.freeze(TABLE.filter((r) => r.id === 'alley' || CITIES.includes(r.id)));
export const TOP = REGIONS.length;
export const isRow = (id) => BY.has(id);
/** where a part comes from: { step, region, way }. Everything nobody has a row for is what one starts with */
export const origin = (slot, id) => FROM.get(`${slot}.${id}`) || { step: 0, region: 'home', way: '' };
const whole = (v, max) => (typeof v === 'number' && v > 0 ? Math.min(max, Math.floor(v)) : 0);

export function strengthAt(id) {
  const { at, lord } = BY.get(id) || TABLE[0];
  // at home they are all the same: everybody there is somebody to learn with
  const e = id === 'home' || !BY.has(id) ? 0 : EDGE;
  return { from: at - e, to: at + e, at, lord };
}
export function among(id, k = 0, n = 1) {
  const { from, to, at } = strengthAt(id);
  return n > 1 ? from + Math.round(((to - from) * Math.max(0, Math.min(n - 1, k))) / (n - 1)) : at;
}

// ---- the sum
const KEYS = STATS.map((s) => s.id);
/** parts: what it wears, crown core weight and tip, each { stats, step }. steps: how often three of them were improved. bond: its level, 0 to 4.
 *  strength: bring it to this instead, the shape stays. It is the difference between its stats that is its shape, so every stat goes up or down
 *  by the same, and what one of them cannot take goes to the others */
export function reckon({ parts = {}, steps = {}, bond = 0, strength = 0 }) {
  let sum = whole(strength, 4 * HIGH);
  if (sum) sum = Math.max(4 * LOW, sum);
  else {
    sum = FIRST + (BONDS[bond] || 0);
    for (const s of ['crown', 'weight', 'tip']) sum += LEVEL * levelOf(parts[s]?.step, steps?.[s]);
  }
  const v = KEYS.map((k) => {
    let n = Math.floor(sum / 4);
    for (const s in parts) n += parts[s]?.stats?.[k] || 0;
    return Math.max(LOW, Math.min(HIGH, n));
  });
  let left = sum - v[0] - v[1] - v[2] - v[3];
  while (left) {
    const by = left > 0 ? 1 : -1;
    for (let i = 0; i < 4 && left; i++) if (by > 0 ? v[i] < HIGH : v[i] > LOW) (v[i] += by), (left -= by);
  }
  return { strength: sum, stats: Object.fromEntries(KEYS.map((k, i) => [k, v[i]])) };
}
/** level of a part: never above the top, however often somebody says it was improved */
export const levelOf = (step = 0, improved = 0) => Math.min(Math.max(TOP, step), step + whole(improved, 99));

// ---- the prices, in coins
/** a part. The ones to choose from at the start keep their own small prices */
export const priceOf = (step) => 200 + 20 * step;
/** bringing a part up to this level, from the one before */
export const toImprove = (level) => 80 + 20 * level;
/** once for everybody one beats for the first time, by the step of the region. On top of what every battle pays */
export const prize = (id) => 20 + 15 * (BY.get(id)?.step || 0);
