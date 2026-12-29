// A person at the keyboard against everybody the game really puts opposite: eight directions, eyes a quarter of a second late, a finger that changes its
// mind eight times a second. (stage-real.mjs does the same with real keys in a real browser.) Prints how the rounds end, checks nothing.
//   node tests/person.mjs [battles 24] [hold|let|dash|block ...] [group.key=value ...]
import { T, set } from '../game/js/tuning.js';
import { PHASE, SAMPLES, BTN } from '../game/js/rip/words.js';
import { specOf } from '../game/js/rip/parts/catalogue.js';
import { Battle } from '../game/js/rip/sim/battle.js';
import { Bot } from '../game/js/rip/cup/bot.js';
import { casual, forFun, rival, dressed } from '../game/js/rip/cup/rivals.js';
import { hash } from '../game/js/sim/dmath.js';
const args = process.argv.slice(3), N = +process.argv[2] || 24;
for (const q of args) if (q.includes('=')) set(...((p) => [p[0], +p[1]])(q.split('=')));
const ways = args.filter((q) => !q.includes('=')), LATE = 15;
const fun = (ids, hand) => ids.map((p) => forFun(casual(p), hand)), easy = ['p04', 'p10', 'p08', 'p06'], mid = ['p02', 'p16', 'p11', 'p12', 'p01', 'p13', 'p15', 'p05', 'p17', 'p18', 'luke', 'p19', 'p20', 'p21', 'p22', 'p23', 'p24', 'p25', 'p26', 'lucien', 'shen', 'yiming', 'alex', 'jason'];
const foes = {
  'fun easy, new': fun(easy, 0), 'fun middle, new': fun(mid, 0), 'fun easy, hand 50': fun(easy, 50), 'fun middle, hand 50': fun(mid, 50),
  'fun hard': fun(['p09', 'p07', 'p03', 'p14'], 0), 'First Cup': ['p10', 'p02', 'p04', 'p12'].map((p, i) => ({ ...rival(p, 'alley'), gentle: [0.6, 0.35, 0.2][i % 3] })),
  'later cup': ['p10', 'p02', 'p04', 'p12'].map((p) => ({ ...rival(p, 'harbour'), gentle: 0 })), 'online room, computer': ['p10', 'p02', 'p04', 'p12'].map((p) => ({ ...rival(p, 'alley'), skill: 0.5, gentle: 0 })),
};
for (const way of ways.length ? ways : ['hold', 'let', 'dash', 'block'])
  for (const name in foes) {
    let won = 0, scrape = 0, n = 0, secs = 0, rounds = 0; const end = {}, hp = [0, 0];
    for (let g = 0; g < N; g++) {
      const foe = foes[name][g % foes[name].length], arena = ['round', 'deep', 'hill'][g % 3], seat = dressed(foe, arena), past = [];
      const b = new Battle({ seed: 500 + g * 41, arena, specs: [specOf({ ...SAMPLES[0], bond: 0 }, { person: 'p02', cord: 'string' }), specOf(seat.ripper, seat)] }),
        bot = new Bot({ seat: 1, seed: 7 + g, skill: foe.skill, style: foe.style, gentle: foe.gentle || 0 });
      let rest = 0, wait = 0, x = 0, z = 0;
      for (let t = 0; t < 60 * 240 && b.winner < 0; t++) {
        const [r, o] = b.rippers, i = { b: 0, x: 0, z: 0 };
        past.push([o.x, o.z, r.scrape, o.dashT]);
        const [ox, oz, drag, runs] = past[Math.max(0, past.length - 1 - LATE)];
        if (b.phase === PHASE.RIP) i.b = b.phaseT < b.beat + (hash(g, b.round, 3) - 0.5) * 24 ? BTN.RIP : 0;
        else if (b.phase === PHASE.FIGHT) {
          if (t % 8 === 0) {
            const turn = (g % 5) * 0.31, a = Math.round((Math.atan2(oz - r.z, ox - r.x) - turn) / (Math.PI / 4)) * (Math.PI / 4) + turn;
            x = Math.cos(a) * 127; z = Math.sin(a) * 127;
          }
          if (way !== 'hold' && drag > 0.2 && t > wait) (rest = t + 28), (wait = t + 45);
          if (t >= rest) (i.x = Math.round(x)), (i.z = Math.round(z));
          if (way === 'dash' && t % 50 < 4) i.b = BTN.DASH;
          if (way === 'block' && runs && t % 30 < 4) i.b = BTN.GUARD;
          scrape += r.scrape > 0.2; n++;
        }
        b.step([i, bot.think(b)]);
        for (const e of b.events) {
          if (e.type === 'hit') (hp[0] += e.to === 0 ? e.hurtHp : e.backHp), (hp[1] += e.to === 0 ? e.backHp : e.hurtHp);
          if (e.type === 'finish') { rounds++; const k = (e.seat === 0 ? 'I ' : 'they ') + e.how; end[k] = (end[k] || 0) + 1; }
        }
      }
      won += b.winner === 0;
    }
    console.log(way.padEnd(6), name.padEnd(22), `won ${Math.round((100 * won) / N)}%`.padEnd(10), `scraping ${Math.round((100 * scrape) / n)}%`.padEnd(14), `health a round lost ${Math.round(hp[0] / rounds)} dealt ${Math.round(hp[1] / rounds)}`.padEnd(38), Object.entries(end).sort().map(([k, v]) => `${k} ${Math.round((100 * v) / rounds)}%`).join(', '));
  }
