// The later creatures (sim/wild.js): each has a trait, a special and a signature of its own, made of what was there. And whatever they do to
// each other, a battle that is saved, loaded and played again gives the same bits.
import test from 'node:test';
import assert from 'node:assert/strict';
import { IDS, ARENAS, PHASE, BTN } from '../game/js/rip/words.js';
import { Battle, SIZE } from '../game/js/rip/sim/battle.js';
import { SPECIAL, SIGNATURE, moveOf, numberOf, lender } from '../game/js/rip/sim/moves.js';
import { T, TRAIT, SHOUTS } from '../game/js/rip/sim/rules.js';
import { hash } from '../game/js/sim/dmath.js';
import { build } from './sim-field.mjs';
const LATER = IDS.core.slice(16),
  bytes = (b) => Buffer.from(b.save().buffer).toString('latin1');
/** two who do everything they can, all the time */
const hands = (b, seed) =>
  [0, 1].map((s) => {
    const r = b.rippers[s],
      o = b.rippers[1 - s],
      q = (k) => hash(seed, (b.tick / 12) | 0, k + s * 50),
      d = Math.hypot(o.x - r.x, o.z - r.z) || 1,
      a = b.phase === PHASE.RIP ? (b.phaseT < b.beat ? BTN.RIP : 0) : b.tick % 12 < 3 ? [BTN.SPECIAL, BTN.DASH, BTN.GUARD, BTN.SHOUT, 0][Math.floor(q(1) * 5)] : 0; // prettier-ignore
    return { b: a, x: Math.round(((o.x - r.x) / d) * 127 * q(2)), z: Math.round(((o.z - r.z) / d) * 127 * q(2)) };
  });
test('every later creature has moves and a trait of its own', () => {
  assert.equal(new Set(IDS.core.map((c) => SPECIAL[c].id)).size, IDS.core.length);
  assert.equal(new Set(IDS.core.map((c) => SIGNATURE[c].id)).size, IDS.core.length);
  for (const c of LATER) {
    assert.ok(IDS.core.indexOf(TRAIT[c]) >= 0 && IDS.core.indexOf(TRAIT[c]) < 16, `${c} has no trait`);
    // the schnauzer took the cat's place among the first three: on purpose it is exactly as strong
    if (c === 'schnauzer') {
      assert.deepEqual([T.ripTrait[c], T.ripMoves.squirrel, T.ripMoves.doorbell], [T.ripTrait.cat, T.ripMoves.pounce, T.ripMoves.claws]);
      assert.deepEqual([SPECIAL[c].for, SIGNATURE[c].for], [SPECIAL.cat.for, SIGNATURE.cat.for]);
    } else assert.ok(T.ripTrait[c] > 0 && T.ripTrait[c] !== T.ripTrait[TRAIT[c]], `${c} has the number of the ${TRAIT[c]}`);
    for (const big of [false, true]) {
      const m = moveOf(numberOf(IDS.core.indexOf(c), big));
      assert.equal(m, (big ? SIGNATURE : SPECIAL)[c]);
      assert.ok(T.ripMoves[m.id] > 0 && m.for > 0, m.id);
    }
  }
});
test('the raccoon does the special of the other one, whoever it is', () => {
  for (const c of IDS.core) {
    assert.ok(SPECIAL[lender('raccoon', c)].for <= SPECIAL.raccoon.for, `${c}: its special is cut short`);
    assert.equal(lender('raccoon', c), c === 'raccoon' ? 'cat' : c);
    assert.equal(lender(c, 'cat'), c === 'raccoon' ? 'cat' : c);
  }
});
test('saved, loaded and played again: the same bits, with everything they do', () => {
  const seen = new Set();
  IDS.core.forEach((core, i) => {
    for (const other of [LATER[(i * 7 + 3) % LATER.length], IDS.core[(i * 5 + 1) % 16]]) {
      const specs = [core, other].map((c, k) =>
          build({ core: c, level: 4, shout: SHOUTS[(i + k * 3) % SHOUTS.length] }),
        ),
        make = () => new Battle({ seed: i + 1, specs, arena: ARENAS[i % ARENAS.length] }),
        b = make(),
        c = make();
      while (b.phase !== PHASE.END && b.tick < 1500) {
        if (b.phase === PHASE.FIGHT) for (const r of b.rippers) r.heat = (b.tick >> 7) & 1 ? 1 : 0.6;
        const from = b.save(),
          keep = [];
        for (let n = 0; n < 9; n++) {
          const h = hands(b, i);
          keep.push(h);
          b.step(h);
          for (const e of b.events) if (e.type === 'special' || e.type === 'sig') seen.add(e.id);
        }
        // c has seen none of it, except for what is in the state
        c.load(from);
        for (const h of keep) c.step(h);
        assert.equal(c.hash(), b.hash(), `${core} ${other} tick ${b.tick}`);
        assert.ok(bytes(c) === bytes(b));
        assert.ok(b.save().every(Number.isFinite), `${core} ${other}: a number is broken at ${b.tick}`);
      }
    }
  });
  assert.equal(b64(), SIZE);
  const all = IDS.core.flatMap((c) => [SPECIAL[c].id, SIGNATURE[c].id]);
  assert.deepEqual(
    all.filter((id) => !seen.has(id)),
    [],
    'never seen',
  );
});
const b64 = () => new Battle({ specs: [build({}), build({})] }).save().length;
