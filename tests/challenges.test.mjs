// Exercise actual course state without a renderer, including early restarts and
// delayed starts. The browser counterpart is tools/scenes/routes.mjs.
import assert from 'node:assert/strict';
import { Course } from '../game/js/rip/roam/secrets/course.js';
import { Shots } from '../game/js/rip/cities/cuando/football.js';
import { dice } from '../game/js/map/shape.js';

const me = { vx: 0, vz: 0 }, noop = () => {};
let best, count = 0, card;
const screen = {
  me,
  take(c) { this.held = c; },
  free(c) { assert.equal(this.held, c); this.held = null; },
  body: { put(x, y, z) { Object.assign(me, { x, y, z }); } },
  view: { snap: noop },
};
const kit = {
  screen, app: {}, thing: noop, offer: noop, sound: noop,
  moment: { small: noop }, won() { count++; return true; },
  store: { best(id, n) { if (n && (!best || n < best)) best = n; return best; } },
  tally(o) {
    return card = {
      ...o, time(n) { this.secs = n; }, controls(s) { this.keys = s; },
      note(s) { this.tip = s; }, goal(s) { this.aim = s; }, score(n) { this.points = n; },
      end(won) { this.won = won; }, close() { this.closed = true; },
    };
  },
};
const options = {
  from: [0, 0, 0], gates: [[0, 0, 4], [0, 0, 8]], secs: 10, tips: ['Over', 'Under'], slideAt: 1,
};
const c = new Course(kit, 'alley.run', options);
c.begin();
c.step(11, me, screen);
assert.equal(c.state, 'set');
assert.equal(card.secs, 10);
me.z = 8;
c.step(1, me, screen);
assert.equal(c.i, 0, 'out-of-order gate');
me.z = 4;
me.y = -2;
c.step(1, me, screen);
assert.equal(c.i, 0, 'cannot pass underneath a gate');
me.y = 0;
c.step(1, me, screen);
assert.equal(card.aim, 'Under');
c.hands({ device: 'touch' });
assert.match(card.keys, /Slide/);
me.z = 8;
c.step(7.01, me, screen);
assert.equal(card.won, false, 'crossing after timeout does not count');
assert.equal(count, 0);
for (const time of [6, 8, 5]) {
  const previous = card;
  c.press('use');
  assert.ok(previous.closed);
  assert.equal(card.points, '0 / 2');
  assert.equal(me.z, 0);
  for (const z of [4, 8]) {
    me.z = z;
    c.step(time / 2, me, screen);
  }
  assert.equal(card.won, true);
  assert.equal(c.fastest[1], best);
}
assert.equal(best, 5);
assert.equal(count, 3);
c.press('use');
c.press('pause');
assert.ok(card.closed && !screen.held);

// The Met keeps progress when a fall reaches the lower floor. Recovery
// needs a safe, properly oriented landing and costs three seconds once.
const upper = new Course(kit, 'met.run', {
  from: [0, 4.6, 0, 0], gates: [[0, 4.6, 4, 1.4, 1.57], [7, 4.6, 4, 1.4, 0]], secs: 12, recoverBelow: 2.3,
});
upper.begin();
me.z = 4;
upper.step(1, me, screen);
me.y = 2.7;
upper.step(1, me, screen);
assert.equal(upper.t, 2);
me.y = 1;
upper.step(0.5, me, screen);
assert.deepEqual([upper.i, upper.t, me.y, me.z, screen.view.yaw], [1, 5.5, 4.6, 4, 1.57]);
upper.step(0.5, me, screen);
assert.equal(upper.t, 6);
upper.press('pause');

// A boat's seat is well behind its centre. Only its hull starts the clock.
const ride = { s: { vx: 0, vz: 0, spin: 4, boost: 2 }, board() { this.on = true; },
  to(x, y, z) { Object.assign(this.s, { x, y, z }); } };
const boat = new Course(kit, 'cuando.reeds', { ...options, ride: 'test', available: () => ride });
boat.begin();
me.z = -1.3;
boat.step(5, me, screen);
assert.equal(boat.state, 'set');
assert.equal(ride.s.spin + ride.s.boost, 0);
for (const z of [4, 8]) {
  ride.s.z = z;
  boat.step(3, me, screen);
}
assert.ok(card.won && !screen.held && ride.on, 'the winner can dock immediately');

// Track both axes. Waiting a quarter second after entering the circle or
// using a fixed release time should lose even with good lateral tracking.
const wins = { aim: 0, late: 0, repeat: 0, fixed: 0, hold: 0, idle: 0 };
for (const hz of [24, 60, 120]) for (let seed = 1; seed <= 60; seed++) {
  for (const mode of Object.keys(wins)) {
    const g = new Shots(dice(seed * 13591));
    let seen = 0, last = false;
    for (let i = 0; i < hz * 16 && !g.over; i++) {
      const dx = g.tx - g.x;
      seen = g.inside && !g.flight ? seen + 1 / hz : 0;
      const track = ['aim', 'late', 'repeat'].includes(mode);
      const held = mode === 'hold' || (mode === 'fixed' ? i % hz < hz * 0.55 :
        track && !g.flight && g.age > 0.58 && (mode === 'aim' ? g.y < g.ty : mode === 'late' ? seen < 0.25 : g.age < 0.96));
      g.step(1 / hz, { mx: track && Math.abs(dx) > 0.05 ? Math.sign(dx) : 0, held, let: last && !held });
      last = held;
    }
    if (g.goals >= 4) wins[mode]++;
    if (!['aim', 'late', 'repeat'].includes(mode)) assert.equal(g.goals, 0);
  }
}
console.log('Penalty wins in 180 attempts per strategy', wins);
assert.equal(wins.aim, 180);
assert.ok(wins.late < 18 && wins.repeat < 18);
console.log('Course, boat and penalty checks passed');
