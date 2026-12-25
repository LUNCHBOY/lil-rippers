// Many battles between test players, counted. For tests/sim-fight.test.mjs, and by hand:
//   node tests/sim-field.mjs [matches 600] [ripHit.smash=0.1 ...]    everybody random against everybody random: what each part wins
import { Battle } from '../game/js/rip/sim/battle.js';
import { SHOUTS } from '../game/js/rip/sim/rules.js';
import { IDS } from '../game/js/rip/words.js';
import { specOf } from '../game/js/rip/parts/catalogue.js';
import { hash } from '../game/js/sim/dmath.js';
import { play } from './sim-bot.mjs';
const BONDS = [0, 10, 30, 70, 140];
export const build = (o) => specOf({ crown: 'trio', core: 'cat', weight: 'washer', tip: 'marble', bond: 0, ...o, ...(o.level !== undefined ? { bond: BONDS[o.level] } : null) }, { person: o.shout || 'swap', cord: o.cord || 'string' }); // prettier-ignore
export const anybody = (n, k, level) => {
  const pick = (l, q) => l[Math.floor(hash(n, k, q) * l.length)];
  return { core: pick(IDS.core, 1), crown: pick(IDS.crown, 2), weight: pick(IDS.weight, 3), tip: pick(IDS.tip, 4), cord: pick(IDS.cord, 5), shout: pick(SHOUTS, 6), level: level ?? 4 }; // prettier-ignore
};
export function field({ n = 300, seed = 1, level, a, b, botA = {}, botB = {}, bots, arena, toWin = 3 }) {
  const out = { n: 0, won: 0, how: {}, len: [], part: {}, events: {}, ticks: 0, froze: 0, force: [] };
  for (let i = 0; i < n; i++) {
    const x = { ...anybody(seed * 1000 + i, 1, level), ...a },
      y = { ...anybody(seed * 1000 + i, 2, level), ...b },
      swap = i % 2,
      pair = swap ? [y, x] : [x, y],
      brains = bots ? bots(i) : [botA, botB],
      l = play(Battle, {
        seed: seed * 7919 + i,
        specs: pair.map(build),
        bots: swap ? [brains[1], brains[0]] : brains,
        arena,
        toWin,
      }),
      w = l.winner < 0 ? 0.5 : l.winner === swap ? 1 : 0;
    out.n++;
    out.won += w;
    out.ticks += l.b.tick;
    out.froze += l.froze;
    for (const f of l.force) out.force.push(f);
    for (const r of l.rounds) {
      out.how[r.how] = (out.how[r.how] || 0) + 1;
      out.len.push(r.s);
    }
    for (const k in l.events) out.events[k] = (out.events[k] || 0) + l.events[k];
    for (const [o, s] of [[x, w], [y, 1 - w]]) // prettier-ignore
      for (const k in o) {
        const q = (out.part[k + ' ' + o[k]] ||= [0, 0]);
        q[0] += s;
        q[1]++;
      }
  }
  out.len.sort((p, q) => p - q);
  out.force.sort((p, q) => p - q);
  out.hard = (p) => +(out.force[Math.floor(p * (out.force.length - 1))] || 0).toFixed(2);
  out.at = (p) => +(out.len[Math.floor(p * (out.len.length - 1))] || 0).toFixed(1);
  out.rate = out.won / out.n;
  return out;
}
export const show = (r) => {
  const m = r.len.length,
    line = {};
  for (const k in r.how) line[k] = Math.round((100 * r.how[k]) / m) + '%';
  return `rounds ${m} ${JSON.stringify(line)} seconds 10% ${r.at(0.1)} 25% ${r.at(0.25)} half ${r.at(0.5)} 75% ${r.at(0.75)} 90% ${r.at(0.9)} · force half ${r.hard(0.5)} 80% ${r.hard(0.8)} 95% ${r.hard(0.95)} · stopped ${Math.round((100 * r.froze) / r.ticks)}% of the time`;
};
if (process.argv[1]?.endsWith('sim-field.mjs')) {
  const { set } = await import('../game/js/tuning.js');
  let n = 600;
  for (const a of process.argv.slice(2)) {
    const [k, v] = a.split('=');
    if (v === undefined) n = +k;
    else set(k, v);
  }
  const t = Date.now(),
    r = field({ n, bots: (i) => [0, 1].map((s) => ({ skill: 0.7, style: hash(i, s, 9) })) });
  console.log(show(r), ((Date.now() - t) / 1000).toFixed(1) + 's');
  const groups = {};
  for (const [k, [w, c]] of Object.entries(r.part))
    (groups[k.split(' ')[0]] ||= []).push([k.split(' ')[1], Math.round((100 * w) / c)]);
  for (const g in groups) console.log(g.padEnd(7), groups[g].sort((p, q) => q[1] - p[1]).map((x) => x.join(' ')).join(' · ')); // prettier-ignore
  console.log(Object.entries(r.events).map(([k, v]) => k + ' ' + (v / r.len.length).toFixed(2)).join(' · ')); // prettier-ignore
}
