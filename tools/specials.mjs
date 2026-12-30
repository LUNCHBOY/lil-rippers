// What happens in the little scenes of the specials (game/js/rip/maker/scenes.js), in words: who hits whom, when, and whether anybody falls out.
//   node tools/specials.mjs [special]
import { Scene, SCENES } from '../game/js/rip/maker/scenes.js';
import { specOf } from '../game/js/rip/parts/catalogue.js';
import { SAMPLES } from '../game/js/rip/words.js';
const only = process.argv[2],
  specs = { mine: specOf(SAMPLES[0], { person: 'p01', fair: true }), theirs: specOf(SAMPLES[1], { person: 'p01', fair: true }) },
  n = (v) => v.toFixed(2);
for (const id of Object.keys(SCENES)) {
  if (only && only !== id) continue;
  const s = new Scene(id, specs),
    said = [];
  let bad = '';
  while (!s.over) {
    s.step((e) => {
      const b = s.battle;
      if (e.type === 'shout') said.push(`${s.t} CALLED`);
      if (e.type === 'hit') said.push(`${s.t} ${e.even ? 'even' : (e.to ?? 1 - e.seat) ? 'HIT IT' : 'hit you'} ${e.size ?? ''} ${n(e.force)}`);
      if (/^(act|lock|dash|wobble|edge|saved)$/.test(e.type)) said.push(`${s.t} ${e.type}${e.id ? ' ' + e.id : ''} ${e.seat}`);
      if (/^(finish|point|sudden)$/.test(e.type)) bad += ` ${e.type} ${e.how || ''} seat ${e.seat} at ${s.t}`;
      if (e.type === 'hurt' && e.k > 0.03) said.push(`${s.t} -${Math.round(e.k * 100)}% of ${e.seat}`);
    });
    if (only && s.t % 6 === 0) console.log(s.t, s.battle.rippers.map((r) => `x ${n(r.x)} z ${n(r.z)} y ${n(r.y)} v ${n(Math.hypot(r.vx, r.vz))} whole ${n(r.whole)}`).join('   |   '), s.battle.freeze || '');
  }
  const [a, b] = s.battle.rippers;
  console.log(`${bad ? 'BAD ' : 'ok  '}${id.padEnd(8)} you ${n(a.whole)} it ${n(b.whole)} end ${n(a.x)},${n(a.z)} ${n(b.x)},${n(b.z)}${bad}\n     ${said.join(' · ')}`);
}
