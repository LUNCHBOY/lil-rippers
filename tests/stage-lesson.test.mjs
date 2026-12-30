// The tutorial, played by hands of several kinds, in every arena: does everybody get through all of it, does it leave room to breathe, and is the
// round it was in played to its end and counted? It is all one battle: nobody may be thrown out of it, and nothing begins again.
//   PART=0/4 node tests/stage-lesson.test.mjs    only every fourth battle: four of these at once are done sooner
//   TRACE=1 node tests/stage-lesson.test.mjs     what one of them goes through, with the seconds
import assert from 'node:assert/strict';
import { Lesson, PLAN, fit } from '../game/js/rip/stage/lesson.js';
import { linesOf } from '../game/js/rip/stage/lines.js';
import { Battle } from '../game/js/rip/sim/battle.js';
import { Bot } from '../game/js/rip/cup/bot.js';
import { specOf } from '../game/js/rip/parts/catalogue.js';
import { ARENAS, BTN, PHASE, SAMPLES } from '../game/js/rip/words.js';
import { T } from '../game/js/tuning.js';
// it leans on the rules of the fight. While it is switched off they may change under it: FORCE=1 tries it all the same
if (!T.ripTeach.lesson && !process.env.FORCE) console.log('switched off'), process.exit(0);
const CORDS = ['string', 'zip', 'chain', 'crank'],
  // heavy and light ones, and every cord: the first battle may be with any of them
  pair = (n) => [0, 1].map((i) => specOf(SAMPLES[(n * (i + 1) + i) % SAMPLES.length], { person: 'p01', cord: CORDS[(n >> i) % 4] })),
  hz = 60,
  say = process.env.TRACE ? console.log : () => {};
/** late: seconds until the hand does what is asked. mouse: it points at the other one all the time. clumsy: does the first try of everything wrong. stubborn: does nothing right, ever. masher: runs at them and hammers every button all the time, whatever is said */
function play({ seed = 3, late = 0.4, me = 0, arena = 'round', mouse = false, clumsy = false, stubborn = false, masher = false, plan = PLAN, skip = 0, specs = pair(0), trace = say }) {
  const b = new Battle({ seed, specs, arena }),
    bot = new Bot({ seat: 1 - me, seed: seed + 1, skill: 0, gentle: 1, dozy: 0.85 }),
    l = Object.assign(new Lesson(me, bot, { plan }), { right: seed % 2 ? { x: 1, z: 0 } : { x: 0.6, z: -0.8 } }),
    at = { b: 0, x: 0, z: 0 },
    i = [at, at],
    steps = [],
    points = [],
    said = {},
    took = {};
  let real = 0,
    asked = 0,
    was = '',
    word = '',
    taught = 0,
    rounds = 1,
    lean = 0,
    lastHit = -9,
    aside = false,
    did = '';
  for (let t = 0; t < hz * 400 && b.phase !== PHASE.END; t++) {
    const r = b.rippers[me],
      o = b.rippers[1 - me],
      to = (x, z, k = 127) => {
        const d = Math.hypot(x - r.x, z - r.z) || 1;
        at.x = Math.round((k * (x - r.x)) / d);
        at.z = Math.round((k * (z - r.z)) / d);
      };
    const q = l.live ? `${l.r + 1} ${l.step} ${l.beat} ${l.done}${l.now ? ' now' : ''}` : '';
    if (q !== was) (was = q), (asked = real);
    const go = real - asked > late,
      wrong = stubborn || (clumsy && !l.miss && l.done === 0 && l.tries < 2);
    at.b = at.x = at.z = 0;
    if (l.beat !== 'do') lean = 0;
    if (b.phase === PHASE.RIP) at.b = real > 1 && b.phaseT < b.beat + (seed % 13) - 6 ? BTN.RIP : 0;
    else if (b.phase === PHASE.FIGHT) {
      if (mouse) to(o.x, o.z);
      if (!l.live) {
        to(o.x, o.z, t % 50 < 22 ? 127 : 0);
        if (t % 70 < 3) at.b = BTN.DASH;
      } else if (b.bag.lock) at.b = !stubborn && (clumsy && l.tries < 1 ? b.bag.lock > 20 : b.bag.lock - b.bag.lockAt > late * 30) && t % 2 ? BTN.DASH : 0;
      else if (l.beat === 'do') {
        if (l.step === 'steer' && l.goal && go) to(l.goal.x, l.goal.z);
        // a push is a third of a second long, whoever does it
        if (l.step === 'hit' && ((l.now && go && !wrong) || lean > 0)) (lean = lean > 0 ? lean - 1 : 20), to(o.x, o.z);
        if (l.step === 'sparks') l.hot ? (at.x = at.z = 0) : go && to(o.x, o.z);
        if (l.step === 'sparks' && l.hot && !go) to(o.x, o.z);
        if (l.step === 'block') {
          if (wrong && l.tell === 1 && did !== 'early') (at.b = BTN.GUARD), (did = 'early');
          if (l.now && go && !stubborn) at.b = BTN.GUARD;
        }
        if (l.step === 'dash' && clumsy && !l.done && !aside && l.now && go) to(o.x, o.z), (at.b = t % 8 < 3 ? BTN.DASH : 0);
        else if (l.step === 'dash' && ((l.now && go && !(stubborn && l.done)) || ((stubborn || (clumsy && l.tries < 2)) && l.done === 1 && o.guardT))) to(o.x, o.z), (at.b = t % 8 < 3 ? BTN.DASH : 0);
        if (l.step === 'lock' && l.now && go) to(o.x, o.z), (at.b = t % 8 < 3 ? BTN.DASH : 0);
        if (l.step === 'own' && real - asked > 1.5) at.b = BTN.SHOUT;
      }
    }
    if (masher && b.phase === PHASE.FIGHT) to(o.x, o.z), (at.b = t % 11 < 4 ? BTN.DASH : t % 11 > 6 && t % 11 < 9 ? BTN.GUARD : 0);
    // the first dash of a clumsy one goes past them
    if (wrong && !stubborn && l.live && l.beat === 'do' && /dash|lock/.test(l.step) && !b.bag.lock && at.b & BTN.DASH) (l.step === 'dash' && (aside = true)), ([at.x, at.z] = [-at.z, at.x]);
    if (skip && l.live && real > skip) l.skip(b);
    const live = l.live,
      mine = l.give(at, b),
      speed = l.pace(mine, b),
      step = l.step,
      beat = l.beat;
    assert.ok(speed > 0 && speed <= 1, 'time never stands still');
    i[me] = mine;
    i[1 - me] = l.think(b);
    b.step(i);
    const dt = 1 / hz / speed;
    real += dt;
    if (l.live) {
      taught += dt;
      took[l.step || '-'] = (took[l.step || '-'] || 0) + dt;
      if (steps.at(-1) !== l.step && l.step && l.step !== 'end') steps.push(l.step);
      assert.ok(r.whole > 0.05 && o.whole > 0.05, 'nobody is out of health while they learn');
      assert.ok(!b.bag.sudden && !b.bag.late, 'no clock');
    }
    // beats, no stream: they only touch when that is what is being tried, and once for each try
    const hits = live ? b.events.filter((e) => e.type === 'hit') : [];
    if (hits.length) {
      assert.ok(beat === 'do' && /^(hit|block|dash|lock|own)$/.test(step), `a hit nobody asked for in ${step} ${beat} (${arena})`);
      assert.ok(hits.length === 1 && !(real - lastHit < 1), `two hits in one try of ${step} (${arena})`);
      lastHit = real;
    }
    // a dash is the one of any battle: it goes where the stick points, not where the other one is
    for (const e of live ? b.events : [])
      if (e.type === 'dash' && e.seat === me && at.x | at.z) assert.ok(e.x * at.x + e.z * at.z > 0.98 * Math.hypot(at.x, at.z), `a dash that was aimed for you in ${step} (${arena})`);
    for (const e of b.events) {
      if (live && l.live) assert.ok(e.type !== 'finish' && e.type !== 'sudden', `${e.type} in ${l.step} (${arena})`);
      const had = l.done;
      l.on(e);
      if (step === 'dash' && e.type === 'hit' && had < l.done && !l.passed) assert.ok(l.aimed || l.tries > 3, `a dash that went past counts (${arena})`);
      if (e.type === 'point') points.push([b.round, e.seat]);
      if (e.type === 'round') assert.equal(e.n, ++rounds);
      if (/^(hit|guard|whiff|raise|lock|unlock|push|shout|point|finish|fight)$/.test(e.type)) trace(real.toFixed(1).padStart(6), '     ', e.type, e.seat, e.at || e.how || '');
    }
    const w = linesOf(l, b, mouse ? 'mouse' : 'keys', 'Echo'),
      now = w ? w.line + ' / ' + w.tip : '';
    if (now !== word) (word = now), trace(real.toFixed(1).padStart(6), (w?.name || '').padEnd(9), now, w?.state || '');
    if (w && b.phase === PHASE.FIGHT) said[w.line] = (said[w.line] || 0) + dt;
  }
  const how = `${arena}, seat ${me}, seed ${seed}, ${late} s late${mouse ? ', mouse' : ''}${clumsy ? ', clumsy' : ''}${stubborn ? ', stubborn' : ''}${masher ? ', masher' : ''}`;
  assert.equal(b.phase, PHASE.END, `stuck at ${l.step} ${l.beat}: ${how}`);
  // every round that was played gave its point, the first one too
  assert.equal(points.length, b.points[0] + b.points[1], how);
  assert.equal(points[0][0], 1, how);
  return { steps, taught, real, took, said, rounds: b.round, how };
}
if (process.env.TRACE) {
  const q = play({ late: +(process.env.LATE || 0.5), clumsy: !!process.env.CLUMSY, stubborn: !!process.env.STUBBORN, mouse: !!process.env.MOUSE, arena: process.env.ARENA || 'round' });
  console.log(q.took, q.taught.toFixed(0) + ' s of lesson,', q.rounds, 'rounds,', q.real.toFixed(0) + ' s in all');
  process.exit(0);
}
const every = PLAN.flat();
let n = 0;
const [part0, parts] = (process.env.PART || '0/1').split('/').map(Number);
const all = [];
for (const arena of ARENAS)
  for (const me of [0, 1])
    for (const late of [0.2, 0.5, 0.9])
      for (const kind of [{}, { mouse: true }, { clumsy: true }, { stubborn: true }, { masher: true }]) {
        const at = n++;
        // by fifteens: every part has all kinds of hands in it
        if (((at / 15) | 0) % parts !== part0) continue;
        const q = play({ arena, me, late, seed: 100 + 17 * at, specs: pair(at), ...kind });
        assert.deepEqual(q.steps, every, q.how);
        all.push({ ...q, stubborn: !!(kind.stubborn || kind.masher) });
      }
const part = (q) => every.slice(0, PLAN[0].length).reduce((s, k) => s + (q.took[k] || 0), 0);
for (const stubborn of [false, true]) {
  const t = all.filter((q) => q.stubborn === stubborn).map(part).sort((a, b) => a - b),
    mid = t[t.length >> 1];
  console.log(`${t.length} ${stubborn ? 'who do nothing right or hammer everything' : 'who try'}: the first round's part takes ${mid.toFixed(0)} s, ${t[0].toFixed(0)} to ${t.at(-1).toFixed(0)}`);
  assert.ok(mid > 40 && t.at(-1) < (stubborn ? 164 : 124), 'a good minute, and nobody for ever');
}
// all of it in one round, as How to play has it, and in a cup with two
assert.deepEqual(play({ plan: fit(1) }).steps, every.filter((s) => s !== 'aim'));
assert.deepEqual(play({ plan: fit(2) }).steps, every);
// skipped: the round goes on, and it stays quiet from then on
{
  const q = play({ skip: 12 });
  assert.ok(q.steps.length < 4 && q.taught < 14, 'skipped');
}
