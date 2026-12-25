// Every way to meet a clash against every other one, with simple hands whose eyes are late. docs/BATTLE.md 00 says how it should come out.
//   node tests/ways.mjs [rounds a cell 60] [late=15,24] [arena=round] [only=dash,guard] [group.key=value ...]    a table, checks nothing
//   node tests/ways.mjs list [rounds 60]       what BATTLE.md asks for, yes or no
//   node tests/ways.mjs swing [rounds] [of=ripHit.per,...]    each number 15% up and down
//   node tests/ways.mjs parts [rounds]         what each stat and part is worth
//   node tests/ways.mjs tell mix mix 3         one round told hit by hit, with seed 3. all=1: a line every quarter of a second too
import { Battle } from '../game/js/rip/sim/battle.js';
import { T } from '../game/js/rip/sim/rules.js';
import { set } from '../game/js/tuning.js';
import { PHASE, BTN, IDS } from '../game/js/rip/words.js';
import { build } from './sim-field.mjs';
import { Hand, SMALL, TAPS } from './sim-hands.mjs';
import { Bot } from '../game/js/rip/cup/bot.js';
import { casual, dressed } from '../game/js/rip/cup/rivals.js';
import { specOf } from '../game/js/rip/parts/catalogue.js';
const O = {}, words = []; // prettier-ignore
for (const a of process.argv.slice(2)) {
  const [k, v] = a.split('=');
  if (v === undefined) words.push(a);
  else if (k.includes('.')) set(k, +v);
  else O[k] = v;
}
const LATES = (O.late || '15,24').split(',').map(Number),
  ARENA = O.arena || 'round',
  N = +words[0] || 60;
const spec = build({ core: 'cat', crown: 'trio', weight: 'washer', tip: 'marble', cord: 'string', level: 0 });
const fresh = () => ({ n: 0, won: 0, how: {}, len: [], gap: [], sizes: [0, 0, 0, 0], real: 0, again: [0, 0], seen: [], hurt: { edge: [], side: [], under: [], back: [] }, pays: [], far: [], miss: 0, dashes: 0, sudden: 0, one: 0 }); // prettier-ignore
/** rounds of one way against another */
function meet(x, y, n, late, s = fresh(), arena = ARENA, specs = [spec, spec], other = null) {
  for (let i = 0; s.n < n; i++) {
    const b = new Battle({ seed: 77 + i * 13, arena, specs, rules: { toWin: 4 } }),
      hands = [new Hand(x, 0, i * 31 + 5, late), other ? other(i) : new Hand(y, 1, i * 57 + 11, late)];
    let last = 0, prev = -1, far = 0, at = [0, 0]; // prettier-ignore
    for (let t = 0; t < 60 * 400 && b.winner < 0; t++) {
      b.step(hands.map((h) => h.think(b)));
      const [p, q] = b.rippers;
      if (b.phase === PHASE.FIGHT) far = Math.max(far, Math.hypot(p.x - q.x, p.z - q.z));
      for (const e of b.events) {
        if (e.type === 'round' || e.type === 'fight') (last = 0), (prev = -1);
        if (e.type === 'dash') s.dashes++, (at[e.seat] = b.bag.fightT);
        if (e.type === 'whiff') s.miss++;
        if (e.type === 'hit') {
          if (last) s.gap.push((b.tick - last) / 60), s.far.push(far); // as it is seen, stops and all
          last = b.tick;
          far = 0;
          s.sizes[e.size]++;
          if (e.size > 1) {
            s.real++;
            s.pays.push(e.share);
            s.hurt[e.why === 'back' ? 'back' : e.at || 'under'].push(e.hurt);
            if (e.why === 'dash' && b.bag.fightT - at[e.by] < 60) s.seen.push((b.bag.fightT - at[e.by]) / 60);
            if (e.share > T.ripHit.even) {
              if (prev >= 0) (s.again[0] += prev === e.by), s.again[1]++;
              prev = e.by;
            }
          }
        }
        if (e.type === 'finish') {
          s.n++;
          s.won += e.seat === 1;
          s.how[e.how] = (s.how[e.how] || 0) + 1;
          s.len.push(b.bag.allT / 60);
          s.sudden += e.sudden;
        }
      }
    }
  }
  return s;
}
/** alone in the bowl, let go, then the stick straight out for 4 s: how far out does it get? */
function holds(i) {
  const b = new Battle({ seed: 5 + i, arena: ARENA, specs: [spec, spec], rules: { toWin: 1 } });
  let far = 0;
  for (let t = 0; t < 900 && b.bag.fightT < 300 && b.winner < 0; t++) {
    const [p, q] = b.rippers,
      l = Math.hypot(p.x, p.z) || 1,
      on = b.phase === PHASE.FIGHT && b.bag.fightT > 60 ? 127 : 0,
      c = b.phase === PHASE.RIP && b.phaseT < b.beat ? BTN.RIP : 0;
    if (b.phase === PHASE.FIGHT) q.ghost = 2;
    b.step([
      { b: c, x: Math.round((on * p.x) / l), z: Math.round((on * p.z) / l) },
      { b: c, x: 0, z: 0 },
    ]);
    if (on) far = Math.max(far, Math.hypot(p.x, p.z));
  }
  return far;
}
const mid = (l, q = 0.5) => (l.length ? [...l].sort((a, b) => a - b)[Math.floor(q * (l.length - 1))] : 0),
  pc = (a, b) => Math.round((100 * a) / (b || 1));
const line = (s) =>
  `KO/out/spent ${pc(s.how.broke || 0, s.n)}/${pc(s.how.out || 0, s.n)}/${pc(s.how.spent || 0, s.n)} · half ${mid(s.len).toFixed(1)} s, sudden ${pc(s.sudden, s.n)}% · clash every ${mid(s.gap, 0.25).toFixed(1)} ${mid(s.gap).toFixed(1)} ${mid(s.gap, 0.75).toFixed(1)} s, apart ${mid(s.far).toFixed(2)} m · a round ${(s.sizes[1] / s.n).toFixed(1)} clinks ${(s.sizes[2] / s.n).toFixed(1)} solid ${(s.sizes[3] / s.n).toFixed(1)} heavy, one pays 3/4 in ${pc(s.pays.filter((v) => v >= 0.75).length, s.pays.length)}% · takes ${Object.entries(s.hurt).map(([k, v]) => (k || 'plain') + ' ' + mid(v).toFixed(2) + '×' + v.length).join(' ')} · dash seen ${mid(s.seen, 0.2).toFixed(2)} ${mid(s.seen).toFixed(2)} s, blocks for nothing ${(s.miss / s.n).toFixed(1)} · wins the next ${pc(s.again[0], s.again[1])}%`; // prettier-ignore
if (words[0] === 'tell') {
  const [, x = 'mix', y = 'mix', seed = 1] = words,
    b = new Battle({ seed: +seed, arena: ARENA, specs: [spec, spec], rules: { toWin: 1 } }),
    hands = [new Hand(x, 0, +seed * 31 + 5, LATES[0]), new Hand(y, 1, +seed * 57 + 11, LATES[0])];
  for (let t = 0; t < 6000 && b.phase < PHASE.POINT; t++) {
    b.step(hands.map((h) => h.think(b)));
    const [p, q] = b.rippers,
      d = Math.hypot(p.x - q.x, p.z - q.z).toFixed(2);
    for (const e of b.events)
      if (!['scrape', 'count', 'rim', 'wobble', 'tell'].includes(e.type))
        console.log((b.bag.fightT / 60).toFixed(2).padStart(6), 's', d, 'm', (e.seat < 0 ? '  ' : 'AB'[e.seat]) + ' ' + e.type, e.type === 'hit' ? `${['', 'clink', 'solid', 'heavy'][e.size]} ${e.at} ${e.why} -> ${'AB'[e.to]} -${Math.round(100 * e.hurt)}, ${'AB'[e.by]} -${Math.round(100 * e.back)}   left A ${Math.round(100 * p.whole)} B ${Math.round(100 * q.whole)}` : e.type === 'finish' ? e.how : ''); // prettier-ignore
    if (b.phase === PHASE.FIGHT && b.bag.fightT % 15 === 0 && O.all) console.log((b.bag.fightT / 60).toFixed(2).padStart(6), 's', d, 'm', [p, q].map((r) => `${Math.hypot(r.x, r.z).toFixed(2)} out ${Math.hypot(r.vx, r.vz).toFixed(1)} m/s lean ${Math.hypot(r.leanX, r.leanZ).toFixed(1)}${r.scrape ? ' scrapes ' + r.scrape.toFixed(1) : ''} shows ${b.brace(r.seat).toFixed(2)} spin ${r.spin.toFixed(2)}${r.guardT ? ' BLOCK' : ''}${r.open ? ' helpless' : ''}${r.thrown ? ' thrown' : ''}`).join(' | ')); // prettier-ignore
  }
} else if (words[0] === 'list') {
  // docs/BATTLE.md 00, "it is right when", one line each
  const n = +words[1] || 60,
    say = (ok, what, is) => console.log(ok ? ' yes ' : ' NO  ', what.padEnd(66), is),
    rate = (x, y, late) => { const s = meet(x, y, n, late); return pc(s.won, s.n); }, // prettier-ignore
    // the easiest four people for fun, as a beginner meets them
    easy = (x) => {
      const s = fresh();
      let k = 0;
      for (const id of ['p04', 'p10', 'p08', 'p06']) {
        const seat = dressed(casual(id), ARENA);
        meet(x, 'nothing', (k += n / 4), 24, s, ARENA, [spec, specOf(seat.ripper, seat)], (i) => new Bot({ seat: 1, seed: i * 57 + 3, skill: seat.skill, style: seat.style, gentle: 0 })); // prettier-ignore
      }
      return pc(s.won, s.n);
    };
  for (const late of [15, 24])
    for (const [x, name] of [
      ['lean', 'leaning in'],
      ['block', 'blocking'],
      ['dash', 'mashing Dash'],
    ]) {
      const v = rate(x, 'mix', late);
      say(v < 35, `${name} all the time against who mixes, eyes ${late}: under 35%`, v + '%');
    }
  // the lazy ones: never far in, or tapping in time, or by feel. The best of each
  for (const [ways, name] of [
    [SMALL, 'a stick held a little in'],
    [TAPS, 'tapping at one rhythm'],
    [['feel'], 'tapping by feel, never to scraping'],
  ])
    for (const [y, who] of [
      ['late', 'who leans in late'],
      ['mix', 'who mixes'],
    ]) {
      const all = ways.map((x) => [rate(x, y, 15), x]).sort((p, q) => q[0] - p[0]);
      say(all[0][0] < 40, `${name} against ${who}, the best of ${all.length}: under 40%`, `${all[0][0]}% ${all[0][1]}`);
    }
  for (const [x, name, most] of [
    ['lean', 'leaning in', 50],
    ['block', 'blocking', 50],
    ['dash', 'mashing Dash', 50],
    ['nothing', 'nothing', 10],
  ]) {
    const v = easy(x);
    say(v <= most, `${name} all the time against the easiest: at most ${most}%`, v + '%');
  }
  for (const late of [15, 24]) {
    const v = rate('late', 'lean', late);
    say(v >= 60, `leaning in late against leaning in all the time, eyes ${late}: 60%`, v + '%');
  }
  const o = meet('nothing', 'nothing', n, 15),
    m = meet('mix', 'mix', n * 2, 15),
    how = (k) => pc(m.how[k] || 0, m.n);
  say(pc(o.sudden, o.n) >= 90, 'two who do nothing get to sudden death: 90%', pc(o.sudden, o.n) + '%');
  say(mid(m.gap, 0.25) >= 0.75 && mid(m.gap, 0.75) <= 1.9, 'between two hits, middle half: 0.8 to 1.8 s', [0.1, 0.25, 0.5, 0.75, 0.9].map((q) => mid(m.gap, q).toFixed(2)).join(' ')); // prettier-ignore
  const sure = pc(m.pays.filter((v) => v >= 0.75).length, m.pays.length);
  say(sure >= 70, 'one pays three quarters of a hit that counts: 70%', sure + '%');
  say(
    how('broke') >= 65 && how('out') <= 30,
    'knocked out about 75, out of the ring 20, spent 5',
    ['broke', 'out', 'spent'].map(how).join(' / '),
  );
  say(
    mid(m.len) >= 7.5 && mid(m.len) <= 10.5,
    'a round is about 8 to 10 s',
    `${mid(m.len).toFixed(1)} s, ${pc(m.sudden, m.n)}% reach sudden death`,
  );
  const best = meet('mix', 'mix', n * 2, 15, fresh(), ARENA, [
      build({ crown: 'hammer', weight: 'halo', tip: 'flat', level: 4 }),
      spec,
    ]),
    b = pc(best.won, best.n);
  say(b <= 60, 'strong parts against the starter, played the same: at most 60%', b + '%');
  let far = 0;
  for (let i = 0; i < 12; i++) far = Math.max(far, holds(i));
  say(far < 0.95, 'holding straight out from the middle gets nowhere near the edge', far.toFixed(2) + ' m of 1.15');
} else if (words[0] === 'swing') {
  // one number 15% up, then down: how far does anything move?
  const n = +words[1] || 60,
    see = () => [['lean', 'mix'], ['block', 'mix'], ['late', 'lean'], ['late', 'mix']].map(([x, y]) => { const s = meet(x, y, n, 15); return pc(s.won, s.n); }), // prettier-ignore
    was = see();
  console.log('as it is'.padEnd(28), 'lean-mix block-mix late-lean late-mix', was.join(' '));
  for (const k of (
    O.of ||
    'ripMove.lean,ripMove.tip,ripMove.g,ripMove.scrub,ripEdge.full,ripSpin.scrub,ripHit.per,ripHit.flingPer,ripHit.held,ripVerb.guard,ripVerb.guardCd,ripVerb.open,ripVerb.dash'
  ).split(',')) {
    const [g, f] = k.split('.'),
      v = T[g][f],
      l = [1.15, 0.85].map((q) => (set(k, /Verb.(guard|open)|fly/.test(k) ? Math.round(v * q) : v * q), see()));
    set(k, v);
    const most = Math.max(...l.flat().map((v, i) => Math.abs(v - was[i % was.length])));
    console.log(k.padEnd(28), l.map((r) => r.join(' ')).join('   '), '  moves', most, most > 10 ? '  NO' : '');
  }
} else if (words[0] === 'parts') {
  // what a stat, or a part, is worth against the starter, everything else the same. Won rounds in %, both leaning in late / both mixing
  const one = (name, sp) => {
    const n = +words[1] || 80;
    console.log(name.padEnd(28), ['late', 'mix'].map((w) => { const s = meet(w, w, n, 15, fresh(), ARENA, [sp, spec]); return String(pc(s.won, s.n)).padStart(4) + ' (KO/out/spent ' + ['broke', 'out', 'spent'].map((h) => pc(s.how[h] || 0, s.n)).join('/') + ')'; }).join('  ')); // prettier-ignore
  };
  for (const k of ['power', 'stamina', 'speed', 'weight']) one(k + ' +25', { ...spec, [k]: spec[k] + 25 });
  const base = { core: 'cat', crown: 'trio', weight: 'washer', tip: 'marble', cord: 'string', level: 0 };
  for (const slot of ['crown', 'weight', 'tip'])
    for (const id of IDS[slot]) one(slot + ' ' + id, build({ ...base, [slot]: id }));
} else {
  const W = (O.only || 'lean,late,dash,block,mix').split(',');
  console.log('rounds won in %, row against column. ' + ARENA);
  for (const late of LATES) {
    console.log(`eyes ${late} ticks late`.padEnd(20), W.map((w) => w.padStart(8)).join(''));
    for (const x of W) {
      const all = fresh();
      const row = W.map((y) => {
        const s = meet(x, y, N, late);
        for (const k in s) if (Array.isArray(s[k]) && k !== 'sizes' && k !== 'again') all[k].push(...s[k]);
        return x === y ? '·' : pc(s.won, s.n);
      });
      console.log(x.padEnd(20), row.map((v) => String(v).padStart(8)).join(''));
    }
  }
  for (const [x, y] of [['nothing', 'nothing'], ['lean', 'lean'], ['late', 'late'], ['late', 'lean'], ['mix', 'mix'], ['out', 'mix']]) console.log(`${x} - ${y}: ${line(meet(x, y, N, LATES[0]))}`); // prettier-ignore
}
