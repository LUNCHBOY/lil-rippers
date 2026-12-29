// How does somebody fare who has never played? Simple hands against everybody they can meet. Prints a table, checks nothing.
//   node tests/novice.mjs [battles each 60] [hand ...] [group.key=value ...]      COLS=2: only the first two kinds of opponents
const B = '../game/js/rip/';
const { PHASE, SAMPLES, BTN } = await import(B + 'words.js');
const { specOf } = await import(B + 'parts/catalogue.js');
const { Battle } = await import(B + 'sim/battle.js');
const { Bot } = await import(B + 'cup/bot.js');
const { casual, forFun, rival, dressed } = await import(B + 'cup/rivals.js');
const { hash } = await import('../game/js/sim/dmath.js');
const { set } = await import('../game/js/tuning.js');
for (const q of process.argv.slice(3)) if (q.includes('=')) set(q.split('=')[0], +q.split('=')[1]);
const N = +process.argv[2] || 60,
  only = process.argv.slice(3).filter((q) => !q.includes('=')),
  LATE = +(process.env.LATE || 24); // 0.4 s: a person who is new to it, on a phone
/** what new hands do. d: how far it is, a: which way, b: battle, t: ticks. Returns [buttons, stick along a, stick across] */
const HANDS = {
  nothing: () => [0, 0, 0],
  'lean at it': () => [0, 1, 0],
  // lets go a third of a second after it begins to scrape, and for half a second
  'lean, let go': (q) => [0, q.drag ? 0 : 1, 0],
  'mash dash, no stick': (q) => [q.t % 14 < 3 ? BTN.DASH : 0, 0, 0],
  'lean + mash dash': (q) => [q.t % 14 < 3 ? BTN.DASH : 0, 1, 0],
  'lean + dash when near': (q) => [q.d < 0.75 && q.t % 10 < 3 ? BTN.DASH : 0, 1, 0],
  'wild stick + mash': (q) => [q.t % 14 < 3 ? BTN.DASH : 0, Math.cos(q.w), Math.sin(q.w)],
  'lean, near: guard or dash': (q) => [q.d < 0.75 && q.t % 40 < 3 ? (q.w > 3 ? BTN.GUARD : BTN.DASH) : 0, 1, 0],
  'everything': (q) => [q.t % 14 < 3 ? BTN.DASH | (q.can(1) ? BTN.SPECIAL : 0) | (q.can(3) ? BTN.SHOUT : 0) : 0, 1, 0],
  // and what somebody does who has understood it
  'lean, guard when it comes': (q) => [q.coming > 1.2 && q.d < 0.9 && q.t % 40 < 3 ? BTN.GUARD : 0, 1, 0],
  'lean, dash when it is caught': (q) => [q.caught && q.t % 10 < 3 ? BTN.DASH : 0, 1, 0],
  'guard, then dash': (q) => [q.caught ? (q.t % 10 < 3 ? BTN.DASH : 0) : q.coming > 1.2 && q.d < 0.9 && q.t % 40 < 3 ? BTN.GUARD : 0, 1, 0],
};
const me = { ...SAMPLES[0], bond: 0 };
function battle(hand, foe, arena, seed, gentle = foe.gentle || 0) {
  const seat = dressed(foe, arena),
    b = new Battle({ seed, arena, specs: [specOf(me, { person: 'p02', cord: 'string' }), specOf(seat.ripper, seat)] }),
    bot = new Bot({ seat: 1, seed: seed + 1, skill: foe.skill, style: foe.style, gentle }),
    past = [],
    seen = [0, 0, 0, 0];
  let drag = null;
  for (let t = 0; t < 60 * 240 && !(b.winner === 0 || b.winner === 1); t++) {
    const r = b.rippers[0],
      o = b.rippers[1],
      i = { b: 0, x: 0, z: 0 };
    past.push([o.x, o.z, o.vx, o.vz, o.thrown || o.stun || o.open]);
    if (r.scrape > 0.15) (drag ??= t);
    if (drag != null && t > drag + 50) drag = null;
    const [x, z, vx, vz, caught] = past[Math.max(0, past.length - LATE)],
      off = (hash(seed, b.round, 5) + hash(seed, b.round, 6) - 1) * 40; // the cord: up to 40 ticks early or late
    if (b.phase === PHASE.RIP) i.b = b.phaseT < b.beat + off ? BTN.RIP : 0;
    else if (b.phase === PHASE.FIGHT) {
      const dx = x - r.x,
        dz = z - r.z,
        d = Math.hypot(dx, dz) || 1,
        [bt, a, c] = HANDS[hand]({ t, d, drag: drag != null && t > drag + 20, caught, coming: -(vx * dx + vz * dz) / d, w: hash(seed, Math.floor(t / 30), 7) * 6.28, can: (k) => b.can(0, k) }),
        l = Math.max(1, Math.hypot(a, c));
      i.b = bt;
      i.x = Math.round((127 * (dx * a - dz * c)) / d / l);
      i.z = Math.round((127 * (dz * a + dx * c)) / d / l);
    }
    const dashed = r.dashT > 0;
    b.step([i, bot.think(b)]);
    // health lost a round: mine and theirs in hits where I dash, mine and theirs in all others
    for (const e of b.events || []) if (e.type === 'hit') { const k = dashed ? 0 : 2, m = e.to === 0; seen[k] += m ? e.hurt : e.back; seen[k + 1] += m ? e.back : e.hurt; }
  }
  b.seen = seen;
  return b;
}
const soft = (p) => forFun(casual(p), 0);
const foes = [
  // what somebody who has just lost a few really meets
  ['new, easiest', ['p04', 'p10', 'p08', 'p06'].map(soft)],
  ['new, middle', ['p02', 'p16', 'p11', 'p12', 'p01', 'p13', 'p15', 'p05', 'p17', 'p18', 'luke', 'p19', 'p20', 'p21', 'p22', 'p23', 'p24', 'p25', 'p26', 'lucien', 'shen', 'yiming', 'alex', 'jason'].map(soft)],
  ['fun, easiest', ['p04', 'p10', 'p08', 'p06'].map(casual)],
  ['fun, middle', ['p02', 'p16', 'p11', 'p12', 'p01', 'p13', 'p15', 'p05', 'p17', 'p18', 'luke', 'p19', 'p20', 'p21', 'p22', 'p23', 'p24', 'p25', 'p26', 'lucien', 'shen', 'yiming', 'alex', 'jason'].map(casual)],
  ['fun, hard', ['p09', 'p07', 'p03', 'p14'].map(casual)],
  ['First Cup, round 1', ['p10', 'p02', 'p04', 'p12'].map((p) => rival(p, 'alley')), 0.4],
].slice(0, +(process.env.COLS || 9));
console.log('won battles in % / rounds in %'.padEnd(30), foes.map((f) => f[0].padStart(20)).join(''));
for (const hand of only.length ? only : Object.keys(HANDS)) {
  let line = hand.padEnd(30);
  for (const [, who, gentle] of foes) {
    let w = 0, p = 0, q = 0, h = [0, 0, 0, 0]; // prettier-ignore
    for (let i = 0; i < N; i++) {
      const b = battle(hand, who[i % who.length], ['round', 'deep', 'hill'][i % 3], 1000 + i * 37, gentle);
      w += b.winner === 0;
      if (process.env.HITS) for (const k of [0, 1, 2, 3]) h[k] += b.seen[k];
      p += b.points[0];
      q += b.points[0] + b.points[1];
    }
    if (process.env.HITS) line += ` [${h.map((v) => (v / q).toFixed(2))}]`;
    line += `${Math.round((100 * w) / N)} / ${Math.round((100 * p) / q)}`.padStart(20);
  }
  console.log(line);
}
