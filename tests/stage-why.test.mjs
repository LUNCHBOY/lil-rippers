// The one line after a round: does it say what really happened?
import assert from 'node:assert/strict';
import { Why, LOST, WON, lost, won, most } from '../game/js/rip/stage/why.js';
const at = (seat, o = {}) => ({
  seat,
  guardT: 0,
  open: 0,
  thrown: 0,
  stun: 0,
  scrape: 0,
  stickX: 0,
  stickZ: 0,
  whole: 1,
  ...o,
});
// you are seat 0
const hit = (o = {}) => ({ type: 'hit', tick: 100, seat: 1, by: 1, to: 0, hurtHp: 30, backHp: 5, size: 2, nx: 1, nz: 0, why: '', at: 'side', lean: 0, ...o }); // prettier-ignore
const under = { at: 'under', lean: -0.8 };
for (const [id, e, me, past] of [
  ['side', {}, {}],
  ['under', under, { scrape: 0.6 }],
  ['side', { lean: 0.9 }, { scrape: 0.5, stickX: -1 }],
  ['side', { lean: 0.7 }, { stickX: -1 }],
  ['side', { lean: 0.7 }, {}], // it was coming up again
  ['under', under, {}],
  ['', { ...under, lean: 0.3 }, {}], // it wobbled by itself: nobody leaned away
  ['', { at: 'edge', lean: 0.9 }, {}], // that was well done
  ['blocked', { why: 'back' }, {}],
  ['early', {}, { open: 12 }],
  ['early', under, { open: 12, scrape: 0.5 }],
  ['first', { why: 'dash' }, {}],
  ['past', {}, {}, true],
  ['thrown', {}, { thrown: 5 }],
  ['special', { why: 'move', at: '' }, {}],
  ['small', { size: 1, at: '' }, {}],
  ['', { at: '' }, {}],
  ['', { to: 1, by: 0 }, {}], // came off better: no mistake to talk about
])
  assert.equal(lost(hit(e), at(0, me), past), id, `${id} ${JSON.stringify([e, me])}`);
for (const [id, e, them] of [
  ['back', { why: 'back' }, {}],
  ['side', {}, {}],
  ['first', { why: 'dash' }, {}],
  ['under', under, { scrape: 1 }],
  ['edge', { at: 'edge' }, {}],
  ['open', under, { open: 8 }],
  ['thrown', {}, { stun: 8 }],
  ['small', { size: 1, at: '' }, {}],
  ['', { to: 0 }, {}],
])
  assert.equal(won(hit({ by: 0, to: 1, ...e }), at(1, them)), id, id);
assert.equal(most({ a: 30, b: 20 }, 60), 'a');
assert.equal(most({ a: 10 }, 10), '', 'too little to talk about');
assert.equal(most({ a: 20, b: 20, c: 20, d: 20, e: 20 }, 100), '', 'a bit of everything');
// a whole round, and what was seen is looked up by its tick, however late the event comes
const y = new Why(0),
  see = (from, to, me, them) => { for (let t = from; t <= to; t++) y.see(t, at(0, me), at(1, them)); }; // prettier-ignore
see(0, 90, {}, {});
see(91, 120, { scrape: 0.7 }, {});
see(121, 200, { whole: 0.4 }, {});
y.on(hit({ tick: 110, ...under, hurtHp: 60 }));
y.on(hit({ tick: 150, size: 1, at: '', hurtHp: 10 }));
y.on(hit({ tick: 160, by: 0, to: 1, hurtHp: 20, backHp: 5 }));
y.on({ type: 'finish', tick: 170, seat: 0, how: 'broke', sudden: 0 });
assert.deepEqual(y.round, { won: false, id: 'under', line: LOST.under });
assert.ok(y.lost === 75 && y.dealt === 30);
// the next one: over the edge, all alone
y.on({ type: 'round', tick: 171 });
see(201, 300, { whole: 0.9 }, {});
y.on({ type: 'finish', tick: 290, seat: 0, how: 'out' });
assert.equal(y.round.id, 'ranout');
assert.equal(y.all(false).id, 'ranout'); // it cost more than the hits did
// and thrown out by a hit, or by your own dash
for (const [e, id] of [
  [hit({ tick: 380 }), 'knocked'],
  [{ type: 'dash', seat: 0, tick: 380 }, 'dashout'],
]) {
  // prettier-ignore
  y.on({ type: 'round' });
  see(370, 400, {}, {});
  y.on(e);
  y.on({ type: 'finish', tick: 400, seat: 0, how: 'out' });
  assert.equal(y.round.id, id);
}
// ground on and on until nothing was left
y.on({ type: 'round' });
see(401, 520, { scrape: 0.7 }, {});
y.on({ type: 'finish', tick: 520, seat: 0, how: 'spent' });
assert.equal(y.round.id, 'scraped');
// nothing known: nothing said
const q = new Why(1);
q.on(hit({ by: 0, to: 1 }));
q.on({ type: 'finish', tick: 120, seat: 1, how: 'broke' });
assert.equal(q.round, null);
assert.equal(q.all(false), null);
// short enough for a telephone, and nobody is told off
for (const s of [...Object.values(LOST), ...Object.values(WON)]) assert.ok(s.length <= 54 && !/bad|wrong|fail|should|!/i.test(s), s); // prettier-ignore
