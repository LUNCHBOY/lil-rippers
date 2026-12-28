// What a ripper weighs, in triangles, and whether every piece of it is whole. A second or two, no browser.
//   node tools/ripper-weigh.mjs cat,raccoon      without names: everybody
import { Soup } from '../game/js/rip/model/geo.js';
import { HEADS, SEAT } from '../game/js/rip/model/heads.js';
import { BODIES } from '../game/js/rip/model/bodies.js';
import { SLOT_N } from '../game/js/rip/model/colours.js';
import { FIT } from '../game/js/rip/model/toppers.js';
import { DANCE } from '../game/js/rip/model/dances.js';
import { BOSSES } from '../game/js/rip/model/boss-heads.js';
/** the head in the toy (with the crown, weight and tip that are heaviest it has to stay under 12,000), and the whole figure */
const TOY = 5000,
  FIGURE = 22000;
const ids = process.argv[2]?.split(',') || Object.keys(HEADS);
let bad = 0;
for (const id of ids) {
  const say = [],
    weigh = (f) => {
      const s = new Soup();
      f(s);
      const g = s.finish(50);
      if (![...g.position, ...g.normal].every(Number.isFinite)) say.push('a number that is none');
      for (let i = 0; i < g.look.length; i += 4) if (!(g.look[i] >= 0 && g.look[i] < SLOT_N)) { say.push('a face with no colour'); break; } // prettier-ignore
      return g.count;
    };
  if (!HEADS[id] || !BODIES[id] || !SEAT[id] || !DANCE[id]) {
    console.log(`BAD ${id}: something is missing`);
    bad++;
    continue;
  }
  const B = BODIES[id],
    toy = weigh((s) => HEADS[id].draw(s, 0.16, false, true)),
    parts = { head: weigh((s) => HEADS[id].draw(s, 0.095, true)) };
  for (const k of ['body', 'arm', 'fore', 'leg', 'tail', 'wing', 'mouth'])
    if (B[k]) parts[k] = weigh((s) => B[k](s, 0.076)) * (['arm', 'fore', 'leg', 'wing'].includes(k) ? 2 : 1);
  const all = Object.values(parts).reduce((a, b) => a + b);
  // a Riplord's may weigh more, and wears no hat
  const boss = BOSSES.includes(id),
    most = boss ? 7000 : TOY;
  if (toy > most) say.push(`the head in the toy is ${toy - most} too heavy`);
  if (all > FIGURE) say.push(`the figure is ${all - FIGURE} too heavy`);
  if (!FIT[id] && !boss) say.push('no place for a hat');
  if (say.length) bad++;
  console.log(`${say.length ? 'BAD ' : 'ok  '}${id}: toy ${toy}/${most}, figure ${all}/${FIGURE} (${Object.entries(parts).map((p) => p.join(' ')).join(', ')}) ${[...new Set(say)].join('; ')}`); // prettier-ignore
}
process.exit(bad ? 1 : 0);
