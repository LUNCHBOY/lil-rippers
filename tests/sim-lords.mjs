// The ten Riplords as they sit down at the bowl: how often each wins against good computer players of the same skill with parts of all kinds, against
// ones of skill .6 (does it get harder along the way?), the same Lil Ripper played without the habit, and against the same players once they have
// understood the habit (ANSWER): it is fair when the Riplord then wins clearly less often. A measurement, checks nothing.
// Both are equally strong here (fair: true), whatever their region gives them: this is about parts, hands and habits.
// What they play with is read from where the game keeps it (people.js of their place): parts, cord, shout, trust, skill of the first meeting.
//   node tests/sim-lords.mjs [battles 120] [only one id, or some: mexico,leshan [weight,tip to try instead]]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { ARENAS, BOND, BTN, PHASE } from '../game/js/rip/words.js';
import { hash } from '../game/js/sim/dmath.js';
import { Bot } from '../game/js/rip/cup/bot.js';
import { REGIONS } from '../game/js/rip/tour/cities.js';
import { stronger } from '../game/js/rip/tour/rules.js';
const STYLES = ['rusher', 'waiter', 'dancer', 'gambler', 'mirror'];
/** the ten as they sit down for the first time */
const LORDS = {};
for (const id of new Set([...REGIONS, 'met'])) {
  const { RIPLORD } = await import(id === 'alley' ? '../game/js/rip/folk/neighbours.js' : `../game/js/rip/cities/${id}/people.js`);
  if (RIPLORD) LORDS[id] = { ...stronger(RIPLORD), shout: RIPLORD.rival.shout };
}
// ---- somebody who has understood the habit: the same computer player, the same eyes and hands, and one more thought.
// see: the Riplord a moment ago, d metres away, nx nz towards it. o: the buttons it was going to press. k: its memory
const lean = (o, x, z, much = 1) => {
    const l = Math.sqrt(x * x + z * z) || 1;
    o.x = Math.round((x / l) * 127 * much);
    o.z = Math.round((z / l) * 127 * much);
  },
  ANSWER = {
    // it dashes straight back after a hit: a block, just then
    xolo(o, k) {
      if (k.gone === 27 + k.slip) o.b = BTN.GUARD;
      else if (k.gone < 27 + k.slip) o.b &= ~BTN.DASH;
    },
    // straight on and from the side, in turn: after one from the side it comes straight, so stand against it with the edge, the stick in, in time.
    // (Leaning in on the other turns instead is worth nothing: 56 against 57)
    pheasant(o, k, see) {
      if (k.gone === 0) (k.straight = !k.ran), (k.ran = false);
      if (see.dash) k.ran = true;
      if (k.straight && k.gone > 8) lean(o, see.nx, see.nz);
    },
    // it blocks whoever comes, and then it has no block for a moment: come close, let go, and in when the block is gone
    heron(o, k, see) {
      if (see.guard) k.used = 0;
      else k.used++;
      if (k.used > 58 && !see.open) {
        o.b &= ~BTN.DASH;
        if (see.d < 0.62) lean(o, -see.nx + see.nz * 0.6, -see.nz - see.nx * 0.6);
      } else if (!see.guard && see.d < 0.9) lean(o, see.nx, see.nz);
    },
  };
// two blocks, then a dash: the same answer, a block that meets nothing leaves it without one
ANSWER.griffin = ANSWER.heron;
class Knows extends Bot {
  constructor(o, habit) {
    super(o);
    Object.assign(this, { habit, past: [], k: { gone: 99, slip: 0, used: 99 } });
  }
  think(b) {
    const o = super.think(b),
      { past, k, skill } = this,
      me = b.rippers[this.seat],
      it = b.rippers[1 - this.seat];
    if (b.phase !== PHASE.FIGHT) return (past.length = 0), Object.assign(k, { gone: 99, used: 99, straight: false, ran: false }), o;
    past.push([it.x, it.z, it.vx, it.vz, it.guardT > 0, it.open > 4 || it.stun > 4, it.dashW > 0 || it.dashT > 0]);
    if (past.length > Math.round(19 - 9 * skill)) past.shift();
    if (!b.freeze) k.gone++;
    if (b.bag.quiet < 2 && k.gone > 3) (k.gone = 0), (k.slip = Math.round((hash(this.seed, b.tick, 7) * 2 - 1) * (13 - 9 * skill)));
    if (b.bag.lock || b.bag.sudden || !me.alive) return o;
    const [x, z, vx, vz, guard, open, dash] = past[0],
      t = (past.length / 60) * 0.9,
      dx = x + vx * t - me.x,
      dz = z + vz * t - me.z,
      d = Math.sqrt(dx * dx + dz * dz) || 1e-6;
    ANSWER[this.habit](o, k, { d, nx: dx / d, nz: dz / d, guard, open, dash });
    return o;
  }
}
if (!isMainThread) {
  const { from, by, n, only, gear } = workerData,
    { Battle } = await import('../game/js/rip/sim/battle.js'),
    { specOf } = await import('../game/js/rip/parts/catalogue.js'),
    { anybody } = await import('./sim-field.mjs'),
    out = [];
  for (let i = from; i < n; i += by)
    for (const id of Object.keys(LORDS))
      if (!only || only.split(',').includes(id))
        for (const [kind, skill] of [
          ['same', LORDS[id].skill],
          ['mid', 0.6],
          ['plain', LORDS[id].skill],
          ['knows', LORDS[id].skill],
        ]) {
          if (kind === 'knows' && !ANSWER[LORDS[id].style]) continue;
          // plain: the same Lil Ripper with a style that has no habit, to see what the habit costs
          const pick = (l, k) => l[Math.floor(hash(i + 1, k, 91) * l.length)],
            { ripper, shout, cord, style, skill: hands } = LORDS[id],
            own = specOf({ ...ripper, ...(gear && { weight: gear[0], tip: gear[1] }) }, { person: shout, cord, fair: true }),
            any = anybody(i + 500, 1, 3),
            foe = { seat: 1, seed: i * 13 + 5, skill, style: pick(STYLES, 4) },
            b = new Battle({ arena: ARENAS[i % ARENAS.length], seed: i * 11 + 3, specs: [own, specOf({ ...any, bond: BOND[any.level].at }, { person: any.shout, cord: any.cord, fair: true })] }),
            p = [
              new Bot({ seat: 0, seed: i * 7 + 1, skill: hands, style: kind === 'plain' ? 'mirror' : style }),
              kind === 'knows' ? new Knows(foe, style) : new Bot(foe),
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
    'battles/rounds won in %   same skill  skill .6  no habit  they know it | in ten seconds: dashes blocks (met nothing) hits',
  );
  for (const id of Object.keys(LORDS)) {
    const l = of(id, 'same');
    if (!l.length) continue;
    const s = l.reduce((q, x) => q + x.did.secs, 0),
      per = (k) => ((10 * l.reduce((q, x) => q + x.did[k], 0)) / s).toFixed(1).padStart(6);
    console.log(`${id.padEnd(10)} ${LORDS[id].ripper.weight}+${LORDS[id].ripper.tip}`.padEnd(26) + ` ${LORDS[id].skill}`.padEnd(6), pc(l), '  ', pc(of(id, 'mid')), '  ', pc(of(id, 'plain')), '  ', ANSWER[LORDS[id].style] ? pc(of(id, 'knows')) : '      -', '      |', per('dash'), per('raise'), per('whiff'), per('hits')); // prettier-ignore
  }
  console.log(`one standard error of the battles about ${(50 / Math.sqrt(n)).toFixed(0)}`);
}
