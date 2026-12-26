// Timing cues and scoring that can be verified without drawing the games.
import assert from 'node:assert/strict';
import { dice } from '../game/js/map/shape.js';
import { ALL, WIN, Toss } from '../game/js/rip/home/hidden.js';
import { Hop, SECS as HOP_LIMIT, MISSES, middle } from '../game/js/rip/cities/mexico/hop.js';
import { Dust, SECS as DIG_LIMIT, FREE, NX } from '../game/js/rip/cities/orem/dust.js';
import { cadence, MOST, NEED, STONES, skips, steer, tilt } from '../game/js/rip/cities/seattle/skip.js';
import { Field, FILL, DOT, reach } from '../game/js/rip/cities/marseille/field.js';
import { PLAY } from '../game/js/rip/cities/marseille/hidden.js';

// The guide and the actual throw meet the rim at the same point for every arm height.
// A basket that rolls underneath a short or wide sock later cannot score it.
for (const hz of [20, 60]) for (const height of [0.62, 1.16]) {
  const g = new Toss(), weights = new Set();
  for (let i = 0; i < ALL; i++) {
    weights.add(g.weight);
    g.press(true);
    while (g.aim < g.dist - 0.03) g.step(1 / hz);
    const miss = i % 3 === 2;
    g.side = -0.77 * Math.cos(g.phase + g.air * g.speed) + (miss ? 0.21 : 0);
    const point = g.point({}, g.air, g.hand, g.aim, g.side, g.air);
    assert.ok(Math.abs(point.y - g.rim) < 1e-6);
    const before = g.inside;
    g.press(false);
    g.go(0.3, height, 0.28);
    assert.equal(g.fly.to, point.x);
    assert.ok(Math.abs(g.fly.side - point.z) < 1e-8);
    for (let j = 0; j < hz * 2 && g.fly; j++) g.step(1 / hz);
    assert.equal(g.inside, before + (miss ? 0 : 1));
  }
  assert.equal(weights.size, 3);
}
// Repeating a timed throw with no steering fails even for the best cadence.
for (let ticks = 1; ticks <= 180; ticks++) {
  const g = new Toss();
  for (let i = 0; i < ALL; i++) {
    g.press(true);
    g.step(ticks / 60);
    if (!g.press(false)) break;
    while (g.fly) g.step(1 / 30);
  }
  assert.ok(g.inside < WIN, 'fixed sock wind-up at ' + ticks);
}

// Every throw of Mateo's stones leaves room for a perfect round.
const random = dice(124);
for (let n = 0; n < 120; n++) {
  const h = new Hop(random);
  for (let i = 0; i < 60 * HOP_LIMIT && !h.over; i++) {
    h.press(true);
    h.step(1 / 60);
    if (h.foot !== null && Math.abs(h.foot - middle(h.next)) < 0.04) h.press(false);
  }
  assert.ok(h.won);
  assert.equal(h.score, 32);
  assert.equal(h.miss, 0);
}
// Releasing as soon as the foot enters the square completes the crossings, but misses the stripe.
let chase = 0, aim = 0;
for (let n = 0; n < 80; n++) for (const careful of [false, true]) {
  const h = new Hop(dice(n + 500)), noise = dice(n + 66);
  let offset = noise() * 0.24 - 0.12;
  for (let i = 0; i < 60 * HOP_LIMIT && !h.over && !h.lost; i++) {
    h.press(true);
    h.step(1 / 60);
    if (h.good && (!careful || (h.foot - middle(h.next)) * h.way >= offset)) {
      h.press(false);
      offset = noise() * 0.24 - 0.12;
    }
  }
  if (h.won) careful ? aim++ : chase++;
}
console.log('Hopscotch wins out of 80 · entering yellow', chase, 'aiming at the stripe', aim);
assert.ok(!chase && aim > 70);
for (let ticks = 7; ticks <= 180; ticks++) {
  const h = new Hop(random);
  for (let i = 0; i < 20 && !h.lost && !h.over; i++) {
    h.press(true);
    h.step(ticks / 60);
    h.press(false);
    h.step(0.4);
    h.step(0.8);
  }
  assert.ok(h.lost);
}
{
  const h = new Hop();
  h.press(true);
  h.step(0.4);
  h.press(false);
  h.step(0.4);
  assert.equal(h.score, 2);
  for (let i = 0; i < MISSES; i++) {
    assert.equal(h.at, 0);
    h.press(true);
    h.step(1.3);
    h.press(false);
    assert.equal(h.step(0.4), 'miss');
    h.step(0.8);
    assert.equal(h.score, 2);
  }
  assert.ok(h.lost);
  assert.ok(!h.press(true));
}

// A dark patch locates a real bone, but it still takes work to earn the points.
for (const which of [0, 1, 2])
  for (const turn of [-1, 1]) {
    const d = new Dust(which, turn),
      k = d.sand.findIndex((s) => s < 1);
    assert.ok(k >= 0 && d.sand[k] > FREE && d.bone[k]);
    assert.equal(d.score, 0);
    d.brush(...d.mid(k % NX, Math.floor(k / NX)), 0.05);
    assert.equal(d.score, 0, 'a tap cannot clear a patch');
    d.brush(...d.mid(k % NX, Math.floor(k / NX)), 0.32);
    assert.ok(d.score > 0);
  }
{
  const d = new Dust(1);
  for (let i = 0; i < 60 && !d.sore; i++) d.brush(-0.32, 0.14, 1 / 60);
  assert.ok(d.sore > 0);
  d.lift(0.1);
  assert.equal(d.sore, 0);
  assert.ok(!d.marks.length);
}

// Keyboard-speed rows on every layout, once holding the button down and once lifting on red.
for (const which of [0, 1, 2])
  for (const turn of [-1, 1])
    for (const lift of [true, false]) {
      const d = new Dust(which, turn);
      for (let i = 0; i < 30 * DIG_LIMIT && !d.won && !d.lost; i++) {
        const u = (i / 30) * 0.62 / 1.2,
          row = Math.floor(u) % 5,
          x = (row % 2 ? 1 - 2 * (u % 1) : 2 * (u % 1) - 1) * 0.6,
          z = (row / 4 - 0.5) * 0.52;
        if (lift && d.bare(x, z)) d.lift(1 / 30);
        else d.brush(x, z, 1 / 30);
      }
      assert.ok(!d.won, 'sweeping rows cannot beat the clock, even lifting on every red cue');
    }

// Even with perfect timing a tilted wrist cannot qualify. A flat stone still misses 150 ms after peak.
for (let i = 0; i < 100; i++) {
  const round = cadence(dice(12131 * (i + 1)));
  for (let n = 0; n < STONES; n++) {
    const stone = round(n);
    assert.equal(skips(stone.back, stone, -tilt(stone.back, stone)), MOST);
    assert.ok(skips(stone.back + 0.15, stone, -tilt(stone.back + 0.15, stone)) < NEED);
    for (let t = 0; t < 5; t += 1 / 60) assert.ok(skips(t, stone) < NEED);
    for (const hz of [20, 60]) {
      let roll = 0, t = 0;
      while (t < stone.back - 0.025) {
        const off = tilt(t, stone, roll);
        roll = steer(roll, Math.abs(off) > 0.03 ? Math.sign(off) : 0, 1 / hz);
        t += 1 / hz;
      }
      assert.ok(skips(t, stone, roll) >= NEED);
    }
  }
}

// Same pitch for each strategy. Judge the runout, steer to an unoccupied half and release on a 60 Hz key frame.
// Blind variants get the same information, but either repeat a key input or release late.
const match = (style, i) => {
  const f = new Field(dice(i * 16991));
  let locked;
  for (let n = 0; n < 3 && f.points() < 2; n++) {
    const d = Math.hypot(f.small.x - PLAY.x, PLAY.z - f.small.z);
    let shot;
    for (const gap of [0.09, 0, 0.15, -0.1, 0.22]) for (const offset of [0.035, -0.035, 0.026, -0.026, 0.046, -0.046]) {
      if (shot || f.sides().has(Math.sign(offset))) continue;
      const a = Math.round((f.to + offset) * 60 / 0.35) * 0.35 / 60,
        p = Math.round((d - gap - f.dots * DOT - reach(0)) / (reach(1) - reach(0)) * 60 * FILL) / (60 * FILL);
      if (f.aim(p, a) === 'clear') shot = [p, a];
    }
    let [p, a] = shot || [(d - f.dots * DOT - reach(0)) / (reach(1) - reach(0)), f.to + (f.sides().has(1) ? -0.03 : 0.03)];
    if (style === 'late') p += 0.15 / FILL;
    if (style === 'gold') p += f.dots * DOT / (reach(1) - reach(0));
    if (style === 'same') a = locked ??= a;
    if (style === 'fixed') p = locked ??= p;
    f.throw(Math.min(1, p), a);
    while (f.step(1 / 20));
  }
  return f.points() === 2;
};
const wins = {};
for (const style of ['skilled', 'late', 'gold', 'same', 'fixed'])
  wins[style] = Array.from({ length: 100 }, (_, i) => match(style, i + 1)).filter(Boolean).length;
console.log('Boules wins per 100', wins);
assert.ok(wins.skilled >= 95 && Math.max(wins.late, wins.gold, wins.same, wins.fixed) < 15);
console.log('Precision games passed');
