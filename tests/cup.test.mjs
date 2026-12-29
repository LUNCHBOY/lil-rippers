// The bracket: who sits where, who goes on, people leaving, the same on every computer
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  makeCup,
  act,
  next,
  nextFor,
  report,
  leave,
  back,
  join,
  settle,
  settler,
  setup,
  arenaOf,
  shown,
  seatOf,
  place,
  meet,
  done,
} from '../game/js/rip/cup/bracket.js';
import { LIKES } from '../game/js/rip/cup/cups.js';
import { RIVALS, GROUND, HARD, rival, casual, forFun, learnt, says } from '../game/js/rip/cup/rivals.js';
import { CAST } from '../game/js/cast/index.js';
import { ARENAS, IDS, PATTERNS, STICKERS, blank } from '../game/js/rip/words.js';
const H = (n) =>
  Array.from({ length: n }, (_, i) => ({
    id: 'h' + i,
    person: CAST[(i * 5) % CAST.length].id,
    ripper: blank(),
    cord: 'zip',
    name: 'N' + i,
  }));
// the rivals: everybody once, only real parts
assert.deepEqual(RIVALS.map((r) => r.id).sort(), CAST.map((p) => p.id).sort());
assert.equal(new Set(RIVALS.map((r) => r.ripper.name)).size, CAST.length);
for (const r of RIVALS)
  for (const c of ['alley', 'harbour', 'summit']) {
    const q = rival(r.id, c);
    for (const s of ['core', 'crown', 'weight', 'tip'])
      assert(IDS[s].includes(q.ripper[s]), `${r.id} ${c} ${s} ${q.ripper[s]}`);
    assert(
      IDS.cord.includes(q.cord) &&
        PATTERNS.includes(q.ripper.paint.pattern) &&
        STICKERS.includes(q.ripper.paint.sticker),
    );
  }
// a different arena in every round, the First Cup begins on the plain one; other parts count from then on
for (const id of ['alley', 'harbour', 'summit'])
  for (let seed = 1; seed < 20; seed++) {
    const c = makeCup({ id, seed, humans: H(1) }),
      a = [0, 1, 2].map((r) => arenaOf(c, r));
    assert(new Set(a).size === 3 && a.every((q) => ARENAS.includes(q)));
    if (id === 'alley') assert.deepEqual(a, ['round', 'hill', 'twin']);
    for (const m of c.matches.slice(0, 4)) for (const s of setup(c, m.id).seats) assert(IDS.tip.includes(s.ripper.tip));
    const d = act(c, { type: 'change', human: 'h0', ripper: { ...blank(), tip: 'cone' }, cord: 'chain' }),
      s = d.seats[seatOf(d, 'h0')];
    assert(s.ripper.tip === 'cone' && s.cord === 'chain' && c.seats[seatOf(c, 'h0')].ripper.tip === 'marble');
  }
// the First Cup: whoever lost it meets gentler people, in the whole cup, and nobody else does. The board never recommends a bad tip
{
  const on = (id, kind, round) => {
    let c = makeCup({ id, seed: 5, humans: H(1), kind });
    for (let r = 0; r < round; r++) {
      const m = nextFor(settle(c), 'h0');
      c = report(settle(c), m.id, m.a === seatOf(c, 'h0') ? 0 : 1, [3, 0]);
    }
    c = settle(c);
    return setup(c, nextFor(c, 'h0').id);
  };
  const soft = (q) => q.bots.find(Boolean).gentle;
  for (const r of [0, 1, 2]) {
    assert(soft(on('alley', 1, r)) > soft(on('alley', 0, r)) && soft(on('alley', 3, r)) <= 1);
    assert.equal(soft(on('alley', 99, r)), soft(on('alley', 3, r)));
    assert.equal(soft(on('harbour', 3, r)), 0);
  }
  // the wrong tip: in round two always, in the final only for whoever has lost the cup before
  const tip = (kind, r) => on('alley', kind, r).seats.find((s) => s.cpu).ripper.tip;
  assert(GROUND.hill.not.includes(tip(0, 1)) && GROUND.twin.not.includes(tip(1, 2)));
  for (const a of ARENAS) for (const t of LIKES[a]) assert(IDS.tip.includes(t) && !GROUND[a].not.includes(t), a + t);
}
// outside a cup: everybody different, from very easy to hard
// for fun: whoever is new meets somebody who lets them win. Every loss in a row makes the next one easier, every win a little harder, and nobody
// gets better than they are. The hard ones stay hard
{
  const all = RIVALS.map((r) => casual(r.id)),
    hard = all.filter((q) => q.skill >= HARD),
    much = (hand) => all.filter((q) => q.skill < HARD).map((q) => forFun(q, hand)), // prettier-ignore
    sum = (hand) => much(hand).reduce((n, q) => n + q.skill - q.gentle, 0);
  assert(much(0).every((q) => q.skill < 0.22 && q.gentle > 0.4) && much().every((q) => q.gentle > 0.4), 'new');
  // the very first one is the easiest there is
  assert(much(0).every((q) => q.skill >= forFun(casual('p04'), 0).skill && q.gentle <= forFun(casual('p04'), 0).gentle));
  assert.equal(hard.length, 4);
  // and say so before a battle for fun, not in a cup
  for (const q of all) assert.equal(says(q.person, 'hi', 0) !== says(q.person, 'cup', 0), q.skill >= HARD);
  for (const h of [0, 50, 100]) assert(hard.every((q) => forFun(q, h).skill === q.skill && !forFun(q, h).gentle));
  let h = 0,
    was = sum(0);
  for (let i = 0; i < 20; i++) {
    h = learnt(h, true);
    assert(sum(h) >= was, 'harder with every win');
    was = sum(h);
  }
  assert.equal(h, 100);
  all.forEach((q) =>
    assert(Math.abs(forFun(q, h).skill - q.skill) < 1e-9 && !forFun(q, h).gentle, 'themselves in the end'),
  );
  for (let i = 0; i < 9; i++) {
    h = learnt(h, false);
    assert(sum(h) < was, 'easier with every loss');
    was = sum(h);
  }
  // whoever keeps losing meets people who now and then only watch. Nobody else does, and somebody new neither
  assert(much(0).every((q) => !q.dozy) && much(h).every((q) => q.dozy > 0));
  assert.equal(learnt(learnt(h, false), false), learnt(-24, false));
  assert(hard.every((q) => !forFun(q, -24).dozy));
  assert.equal(learnt(undefined, true), learnt(0, true)); // an old save
  assert.equal(forFun(casual('p10'), 30).ripper.name, casual('p10').ripper.name);
}
assert.equal(new Set(RIVALS.map((r) => casual(r.id).skill)).size, CAST.length);
assert(RIVALS.every((r) => casual(r.id).ripper.name === r.ripper.name));
// no names of people outside their own files
for (const f of fs.readdirSync('game/js/rip/cup')) {
  const t = fs.readFileSync('game/js/rip/cup/' + f, 'utf8');
  for (const p of CAST) assert(!new RegExp(`\\b${p.name}\\b`).test(t), `a name in ${f}`);
}
for (let n = 1; n <= 8; n++)
  for (let seed = 1; seed <= 12; seed++) {
    const cup = makeCup({ id: 'alley', seed, humans: H(n) });
    assert.equal(JSON.stringify(cup), JSON.stringify(makeCup({ id: 'alley', seed, humans: H(n) })));
    assert.equal(cup.seats.filter((s) => !s.cpu).length, n);
    assert.equal(new Set(cup.seats.map((s) => s.person)).size, 8, 'nobody twice');
    const at = cup.seats.filter((s) => !s.cpu).map((s) => s.i);
    const first = Math.min(9, ...at.flatMap((a) => at.filter((b) => b !== a).map((b) => meet(a, b))));
    assert(first >= (n <= 1 ? 9 : n === 2 ? 2 : n <= 4 ? 1 : 0), 'people meet late');
  }
// one person, right through: they win everything
{
  let cup = makeCup({ id: 'alley', seed: 7, humans: H(1) });
  for (let r = 0; r < 3; r++) {
    const keep = JSON.stringify(cup),
      other = settle(cup);
    assert.equal(JSON.stringify(cup), keep, 'nothing given is changed');
    const m = nextFor(other, 'h0');
    assert.equal(m.round, r);
    // rounds go in step: before your battle nothing of this round or a later one shows, after it the round does
    const before = shown(other, 'h0'),
      after = shown(report(other, m.id, m.a === 0 ? 0 : 1, [3, 1]), 'h0');
    assert(before.matches.every((q) => (q.winner !== null) === q.round < r));
    assert(after.matches.every((q) => (q.winner !== null) === q.round <= r));
    cup = report(other, m.id, m.a === seatOf(cup, 'h0') ? 0 : 1, [3, 1]);
    assert.equal(cup, report(cup, m.id, 1), 'the first result counts');
  }
  assert(done(cup) && place(cup, seatOf(cup, 'h0')) === 3 && !next(cup).length);
}
// leaving, coming back, coming late, and the same answer in slices as at once
{
  let cup = makeCup({ id: 'harbour', seed: 99, humans: H(3) });
  cup = join(cup, { id: 'late', name: 'L' });
  assert.equal(cup.watchers.length, 1);
  assert.equal(seatOf(cup, 'late'), -1);
  const name = cup.seats[seatOf(cup, 'h1')].ripper.name;
  let gone = leave(cup, 'h1');
  assert(gone.seats[seatOf(gone, 'h1')].cpu && gone.seats[seatOf(gone, 'h1')].ripper.name === name);
  assert(!back(gone, 'h1').seats[seatOf(gone, 'h1')].cpu);
  for (const h of ['h0', 'h2']) gone = act(gone, { type: 'leave', human: h });
  const a = settle(gone),
    s = settler(JSON.parse(JSON.stringify(gone)));
  while (!s.step(1));
  assert(done(a));
  assert.equal(JSON.stringify(a), JSON.stringify(s.cup));
}
console.log('cup ok');
