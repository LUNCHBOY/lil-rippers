// The ten Riplords as they sit down at the bowl: how often each wins against good computer players of the same skill with parts of all kinds, against
// ones of skill .6 (does it get harder along the way?), and the same Lil Ripper played without the habit. A measurement, checks nothing.
//   node tests/sim-lords.mjs [battles 120] [only one id [weight,tip]]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { IDS, PHASE, ARENAS } from '../game/js/rip/words.js';
import { hash } from '../game/js/sim/dmath.js';
import { LORD } from '../game/js/rip/tour/cities.js';
const CORE = { alley: 'fox', mexico: 'xolo', orem: 'bison', malibu: 'garibaldi', anatolia: 'kangal', timp: 'elk', leshan: 'pheasant', cuando: 'crocodile', marseille: 'rascasse', seattle: 'heron' }, // prettier-ignore
  // what the places gave them. malibu and anatolia have none yet: a proposal
  GEAR = { alley: ['halo', 'flat'], mexico: ['washer', 'wheel'], orem: ['brick', 'rubber'], malibu: ['buoy', 'cone'], anatolia: ['washer', 'chimney'], timp: ['boulder', 'tentpeg'], leshan: ['teacup', 'flat'], cuando: ['buoy', 'paddle'], marseille: ['brick', 'boule'], seattle: ['feather', 'needle'] }, // prettier-ignore
  STYLES = ['rusher', 'waiter', 'dancer', 'gambler', 'mirror'];
if (!isMainThread) {
  const { from, by, n, only, gear } = workerData,
    { Battle } = await import('../game/js/rip/sim/battle.js'),
    { Bot } = await import('../game/js/rip/cup/bot.js'),
    { build, anybody } = await import('./sim-field.mjs'),
    out = [];
  for (let i = from; i < n; i += by)
    for (const id of Object.keys(CORE))
      if (!only || only === id)
        for (const [kind, skill] of [
          ['same', LORD[id]],
          ['mid', 0.6],
          ['plain', LORD[id]],
        ]) {
          // plain: the same Lil Ripper with a style that has no habit, to see what the habit costs
          const pick = (l, k) => l[Math.floor(hash(i + 1, k, 91) * l.length)],
            own = build({ core: CORE[id], crown: 'boss_' + id, weight: (gear || GEAR[id])[0], tip: (gear || GEAR[id])[1], level: 4, shout: pick(['zip', 'volley', 'wall'], 3) }), // prettier-ignore
            b = new Battle({ arena: ARENAS[i % 6], seed: i * 11 + 3, specs: [own, build(anybody(i + 500, 1, 3))] }),
            p = [
              new Bot({ seat: 0, seed: i * 7 + 1, skill: LORD[id], style: kind === 'plain' ? 'mirror' : CORE[id] }),
              new Bot({ seat: 1, seed: i * 13 + 5, skill, style: pick(STYLES, 4) }),
            ],
            did = { dash: 0, raise: 0, whiff: 0, back: 0, hits: 0, secs: 0 };
          while (b.phase !== PHASE.END && b.tick < 24000) {
            b.step(p.map((q) => q.think(b)));
            for (const e of b.events) {
              if (e.seat === 0 && e.type in did) did[e.type]++;
              if (e.type === 'guard' && e.seat === 0 && e.back) did.back++;
              if (e.type === 'hit') did.hits++;
              if (e.type === 'finish') did.secs += b.bag.fightT / 60;
            }
          }
          out.push({ id, kind, won: +(b.points[0] > b.points[1]), r: [...b.points], did });
        }
  parentPort.postMessage(out);
} else {
  const n = +(process.argv[2] || 120),
    only = process.argv[3],
    all = (await Promise.all([0, 1].map((from) => new Promise((yes, no) => new Worker(fileURLToPath(import.meta.url), { workerData: { from, by: 2, n, only, gear: process.argv[4]?.split(',') } }).on('message', yes).on('error', no))))).flat(), // prettier-ignore
    of = (id, kind) => all.filter((x) => x.id === id && x.kind === kind),
    pc = (l) => `${Math.round((100 * l.reduce((q, x) => q + x.won, 0)) / l.length)}/${Math.round((100 * l.reduce((q, x) => q + x.r[0], 0)) / l.reduce((q, x) => q + x.r[0] + x.r[1], 0))}`.padStart(7); // prettier-ignore
  console.log(
    'battles/rounds won in %   same skill  skill .6  no habit   | in ten seconds: dashes blocks (met nothing) hits',
  );
  for (const id of Object.keys(CORE)) {
    const l = of(id, 'same');
    if (!l.length) continue;
    const s = l.reduce((q, x) => q + x.did.secs, 0),
      per = (k) => ((10 * l.reduce((q, x) => q + x.did[k], 0)) / s).toFixed(1).padStart(6);
    console.log(`${id.padEnd(10)} ${CORE[id].padEnd(10)} ${LORD[id]}`.padEnd(28), pc(l), '  ', pc(of(id, 'mid')), '  ', pc(of(id, 'plain')), '   |', per('dash'), per('raise'), per('whiff'), per('hits')); // prettier-ignore
  }
  console.log(`one standard error of the battles about ${(50 / Math.sqrt(n)).toFixed(0)}`);
}
