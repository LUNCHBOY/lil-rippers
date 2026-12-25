// Nobody in the alley ever looks evil: no slanted brows, no narrowed eyes, no smirk, at rest or in any mood they can show
import assert from 'node:assert';
import { MOODS, RESTS } from '../game/js/body/face.js';
import { kindly, kind } from '../game/js/rip/folk/faces.js';
import { NEIGHBOURS } from '../game/js/rip/folk/neighbours.js';
import { CAST } from '../game/js/cast/index.js';
const hard = (f, who) => {
  assert(!(f.ba < 0) && !(f.tilt < 0), who + ': slanted brows');
  assert(!(f.skew > 0.4) && !(f.one > 0.4), who + ': a smirk');
  // shut is fine (laughing, asleep). Half shut and awake is not
  assert(!(f.open > 0.35 && f.open < 0.7), who + ': narrowed eyes');
};
for (const p of [...CAST, ...NEIGHBOURS]) {
  const before = JSON.stringify(p.look),
    f = RESTS[kindly(p.look).face.rest];
  assert(f?.open >= 0.9 && f.mc >= 0.7, p.id + ' has no friendly face at rest');
  hard(f, p.id);
  assert.equal(JSON.stringify(p.look), before, 'the look handed in was changed');
}
for (const m of ['happy', 'grin', 'focus', 'wow', 'sad', 'smug', 'wince', 'sleepy']) hard(MOODS[kind(m)], m);
// a bent head: the brows go up against it
for (const m in MOODS) if (m.startsWith('bow-')) (hard(MOODS[m], m), assert(MOODS[m].by > 1.1 && MOODS[m].ba > 0.5, m)); // prettier-ignore
console.log('friendly:', CAST.length + NEIGHBOURS.length);
