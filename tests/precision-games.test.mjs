// Timing cues and scoring that can be verified without drawing the games.
import assert from 'node:assert/strict';
import { dice } from '../game/js/map/shape.js';
import { ALL, Toss } from '../game/js/rip/home/hidden.js';
import { Hop, AIR } from '../game/js/rip/cities/mexico/hop.js';
import { Dust, FREE, NX, CLAY } from '../game/js/rip/cities/orem/dust.js';
import { Run, NEED } from '../game/js/rip/cities/seattle/skip.js';
import { Field, BASE, BLUES } from '../game/js/rip/cities/marseille/field.js';

// A throw moves on its first frame. A second tap is independent of the first,
// even when two socks would cross the rim during the same coarse update.
for (const hz of [20, 30, 60, 144]) {
  const g = new Toss(), dt = 1 / hz;
  g.side = -0.38;
  const shot = g.press();
  g.step(dt);
  assert.equal(shot.age, dt);
  g.steer(1, dt);
  assert.ok(g.side > shot.side);
  const second = g.press();
  assert.ok(second && g.pending === 2);
  g.steer(1, 0.5);
  const at = {};
  g.point(at, shot.side, g.air);
  assert.ok(Math.abs(at.x - shot.side) < 1e-7 && Math.abs(at.y - g.rim) < 1e-7);
  for (let j = 0; j < hz; j++) g.step(dt);
  assert.equal(g.pending, 0);
  assert.equal(g.inside, 2);
  assert.equal(g.streak, 2);
  assert.equal(g.left, ALL - 2);
  g.closed = true;
  assert.ok(g.over && !g.press());
}
// Hit tests are evaluated at the instant a sock reaches the rim, including
// when the first rebound happens in the same frame.
for (const side of [0.77, 0.56, 0, -0.77]) {
  const scores = [20, 60, 144].map(hz => {
    const g = new Toss();
    g.step(1.13);
    g.side = side;
    g.press();
    for (let i = 0; i < hz; i++) g.step(1 / hz);
    return g.inside;
  });
  assert.deepEqual(scores, Array(3).fill(side === 0.77 ? 1 : 0));
}

// A short direction tap during a hop is buffered, and backsteps restore flowers.
{
  const h = new Hop();
  assert.equal(h.step(0.01, 1, 0), 'hop');
  h.step(0.02, 0, 1);
  h.step(AIR, 0, 0);
  h.step(0.01, 0, 0);
  h.step(AIR, 0, 0);
  assert.equal(h.at, 7);
  assert.equal(h.collected, 2);
  h.step(AIR, 0, 0, true);
  assert.equal(h.at, 3);
  assert.equal(h.collected, 1);
  assert.ok(!h.open(2), 'cannot step back over the used trail');
}

// Match the tool to the material. One continuous rake pass makes one scratch,
// regardless of frame rate. Moving the brush over dry sand does not excavate it.
for (const which of [0, 1, 2]) for (const turn of [-1, 1]) {
  const d = new Dust(which, turn);
  const k = d.sand.findIndex((s) => s < 1);
  const p = d.mid(k % NX, Math.floor(k / NX));
  d.stroke(...p, ...p, false);
  assert.ok(d.sand[k] > CLAY);
  d.stroke(...p, ...p, true);
  assert.ok(d.sand[k] <= CLAY && d.sand[k] >= FREE);
  d.stroke(...p, ...p, false);
  assert.ok(d.sand[k] < FREE && d.free > 0);
  for (let j = 0; j < 60; j++) d.stroke(...p, ...p, true);
  assert.equal(d.marks.length, 1);
  for (let j = 0; j < 2; j++) {
    d.stroke(...p, ...p, false);
    d.stroke(...p, ...p, true);
  }
  assert.ok(d.lost);
}

// Aiming through a blue instead of at it, and steering toward the double ripples, reward different choices.
const match = (seed, power, noise) => {
  const f = new Field(dice(seed)), rnd = dice(seed + 29);
  for (const b of [f.his[2], f.his[0], f.his[1]]) {
    if (f.over) break;
    const k = 1 + power / Math.hypot(b.x, b.z - BASE);
    f.x = b.x * k + noise * (rnd() * 2 - 1);
    f.z = BASE + (b.z - BASE) * k + noise * (rnd() * 2 - 1);
    f.throw();
    while (f.step(1 / 30));
  }
  return !f.out && f.points() === BLUES;
};
const wins = { through: 0, short: 0, blind: 0 };
for (let i = 1; i <= 100; i++) {
  wins.through += match(i * 87191, 1.33, 0.09);
  wins.short += match(i * 87191, 0, 0);
  for (const mode of ['gold', 'white', 'blind']) {
    const g = new Run(dice(i * 89231)),
      route = g.rings.filter(r => mode === 'white' ? r.value === 1 : r.value === 2 || !g.rings.some(b => b.d === r.d && b.value === 2));
    g.step(1 / 60, 0, true);
    let index = 0;
    for (let k = 0; k < 700 && !g.over; k++) {
      const r = route[index], off = r.x - g.x, tap = r.d - g.d < 0.08;
      g.step(1 / 60, mode === 'blind' || Math.abs(off) < 0.06 ? 0 : Math.sign(off), mode === 'blind' ? k % 57 === 0 : tap);
      if (tap && mode !== 'blind') index++;
    }
    if (mode === 'blind') wins.blind += g.score >= NEED;
    else assert.equal(g.score, mode === 'gold' ? 11 : 8);
  }
}
console.log('Wins per 100: boules through/short and blind stone taps', wins);
assert.ok(wins.through > 90 && !wins.short && !wins.blind);
console.log('Precision games passed');
