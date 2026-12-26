// Six journal entries and a bonus memory game. Judge the notes from the lights and mallets shown to the player.
import assert from 'node:assert/strict';
import { solid } from '../game/js/rip/cities/kit/check.js';
import { CITY } from '../game/js/rip/cities/met/map.js';
import { PATHS } from '../game/js/rip/cities/met/plan.js';
import { LINES } from '../game/js/rip/cities/met/lines.js';
import { runLine } from '../game/js/rip/cities/kit/line.js';
import { PLACES } from '../game/js/rip/cities/met/secrets.js';
import { game, Tune, BARS, LONG, PLACE } from '../game/js/rip/cities/met/tune.js';
import { TICK } from '../game/js/sim/sim.js';
import { pack } from '../game/js/sim/input.js';
import { simOf } from '../game/js/rip/roam/sim.js';
import { dice, Out } from '../game/js/map/shape.js';
import { at } from '../game/js/rip/secrets/index.js';
const { hypot, atan2, abs, min, max } = Math,
  show = (...a) => process.env.SHOW && console.log(...a);
assert.deepEqual(at('met').map((s) => s.id).sort(), ['met.crayon', 'met.ledge', 'met.run', 'met.scarab', 'met.shards', 'met.whistle']); // prettier-ignore
// ---- one gets there on foot, from the next points of the ways
const { place, phys } = solid(CITY),
  walk = (x, y, z, r) =>
    PATHS.points
      .filter((q) => abs(q[1] - y) < 0.3)
      .sort((a, b) => hypot(a[0] - x, a[2] - z) - hypot(b[0] - x, b[2] - z))
      .slice(0, 3)
      .some((q) => {
        const sim = simOf(place, phys, { person: 'p01' }), p = sim.players[0]; // prettier-ignore
        Object.assign(p, { x: q[0], y: q[1], z: q[2], gy: q[1] });
        for (let t = 0; t < 7; t += TICK) {
          if (hypot(x - p.x, z - p.z) < r && abs(p.y - y) < 0.5) return true;
          sim.step([pack({ b: 0, mx: 0, mz: 0.8, yaw: atan2(x - p.x, z - p.z), pitch: 0 })]);
        }
        show('from', q, 'ends', p.x.toFixed(2), p.y.toFixed(2), p.z.toFixed(2));
        return false;
      });
for (const [k, l] of Object.entries({ shard: PLACES.shards, scarab: [PLACES.scarab], crayon: [PLACES.crayon], whistle: [PLACES.whistle] }))
  for (const [i, [x, y, z]] of l.entries()) {
    assert.ok(abs(phys.ground(x, y + 0.6, z, 0, 'crew') - y) < 0.03, `${k} ${i} lies on the floor, not at ${phys.ground(x, y + 0.6, z, 0, 'crew')}`); // prettier-ignore
    assert.ok(walk(x, y, z, 0.9), `one gets to ${k} ${i}`);
  }
// ---- the line: every wreath hangs in its way, and there is time
{
  const { from, gates, secs } = PLACES.run, line = LINES['over all five wings']; // prettier-ignore
  assert.ok(hypot(line.from[0] - from[0], line.from[1] - from[2]) < 0.1);
  assert.equal(PLACES.run.tips.length, gates.length);
  for (const [x, y, z] of gates) {
    const floor = phys.ground(x, y + 0.25, z, 0, 'crew');
    assert.ok(abs(y - floor) <= 0.15, `unsafe restart at ${x},${y},${z} · floor ${floor}`);
  }
  let sim = simOf(place, phys, { person: 'p01' }), n = 0, t = 0, last = 0; // prettier-ignore
  const step = sim.step.bind(sim);
  sim.step = (q) => {
    const r = step(q), p = sim.players[0], g = gates[n]; // prettier-ignore
    t += TICK;
    if (g && hypot(p.x - g[0], p.z - g[2]) < 1.4 && abs(p.y - g[1]) < 1.7) show('wreath', n++, (last = t).toFixed(1)), process.env.SHOW || n;
    return r;
  };
  const r = runLine(sim, line, {});
  assert.ok(!r.ok, r.ok);
  assert.equal(n, gates.length, `all wreaths, not ${n}`);
  show('the line takes', last.toFixed(1), 's of', secs);
  assert.ok(last * 1.27 < secs && last * 1.55 > secs, `${last} s of ${secs}`);
}
// ---- the tune, with its picture
/** the real game on a stage without a screen: every thing it puts there keeps its place and size */
function stage(seed = 1) {
  const things = [], each = [], calls = {}; // prettier-ignore
  let made;
  const vec = (l = [0, 0, 0]) => ({ x: l[0], y: l[1], z: l[2], set(x, y, z) { Object.assign(this, { x, y, z }); }, setScalar(k) { this.x = this.y = this.z = k; } }), // prettier-ignore
    L = {
      zones: { things() {} },
      put(draw, p) {
        const o = new Out({ id: 'x', at: [0, 0, 0], yaw: 0 }), g = { position: vec(p), scale: vec([1, 1, 1]), rotation: vec() }; // prettier-ignore
        draw(o);
        things.push(g);
        return g;
      },
      swing(s, dt, a, b) { const d = min(dt, 0.04); s.v += (-a * s.a - b * s.v) * d; return (s.a += s.v * d); }, // prettier-ignore
      each: (f) => each.push(f),
      play: (k) => (calls[k] = (calls[k] || 0) + 1),
      game: (id, o) => (made = o),
    }; // prettier-ignore
  game(L, dice(seed));
  const [bars, glow] = [things.slice(0, BARS), things.slice(BARS, BARS * 2)], [teacher, own] = things.slice(BARS * 2); // prettier-ignore
  const api = { hands: { mx: 0, hit: false }, over: false, camera() {}, goal() {}, score() {}, move() {}, say: (t) => (api.said = t), sound: (k) => (api.last = k), done: (won, n) => ((api.over = true), (api.won = won), (api.n = n)) }; // prettier-ignore
  const run = made.start(api);
  return { bars, glow, teacher, own, api, step(dt) { run.step(dt); each.forEach((f) => f(dt)); } }; // prettier-ignore
}
/** which bar a thing hangs over, by the picture alone */
const over = (S, g) => S.bars.reduce((b, q, i) => (abs(q.position.x - g.position.x) < abs(S.bars[b].position.x - g.position.x) ? i : b), 0);
const lit = (S) => S.glow.findIndex((g) => g.scale.x > 0.5);
/** first time, 0.3 s +- 0.1, remembers what lit up and now and then gets one note wrong. keys: taps. touch: a stick that is pushed and let go */
function person(seed, fps, { keys = true, forget = 0.05 } = {}) {
  const r = dice(seed), S = stage(seed + 71), dt = 1 / fps; // prettier-ignore
  let heard = [], was = -1, wait = 0, i = 0, tap = 0, dir = 0, t = 0, hit = 0, seen = null, presses = 0, answers = 0, mind = null; // prettier-ignore
  for (; t < 180 && !S.api.over; t += dt) {
    const h = S.api.hands;
    h.hit = false;
    wait -= dt;
    if (S.api.said === 'Strike') {
      if (!mind && lit(S) >= 0 && lit(S) !== was) heard.push(lit(S)); // the last one sounds as it becomes one's turn
      if (!mind) (mind = heard.map((b) => (r() < forget ? max(0, min(BARS - 1, b + (r() < 0.5 ? 1 : -1))) : b))), (i = 0), (wait = 0.2 + r() * 0.2); // prettier-ignore
      if (tap > 0) (tap -= dt), (h.mx = tap > 0 ? dir : 0), tap <= 0 && (wait = 0.07 + r() * 0.08);
      else if (wait <= 0 && i < mind.length) {
        const d = mind[i] - over(S, S.own);
        if (d) (dir = Math.sign(d) * (keys ? 1 : 0.6 + r() * 0.4)), (tap = 0.06 + r() * 0.08), (h.mx = dir);
        else (h.hit = true), presses++, i++, (seen = over(S, S.own)), (wait = 0.2 + r() * 0.2);
      }
    } else {
      if (mind) (mind = null), (heard = []), (was = lit(S)); // what still glows is one's own last note
      h.mx = 0;
      tap = 0;
    }
    S.step(dt);
    if (h.hit) {
      // what counts is what one saw: the head lies on that bar, that bar lights up
      answers++;
      assert.equal(over(S, S.own), seen, 'the head falls where it hung');
      assert.equal(lit(S), seen, 'the bar under the head sounds');
      hit++;
    } else if (S.api.said !== 'Strike') {
      const b = lit(S);
      if (b >= 0 && b !== was) heard.push(b);
      was = b;
    }
  }
  assert.equal(presses, answers);
  return { won: S.api.won, t, hit, n: S.api.n };
}
// the bar that lights up is the note of the tune, always, and the golden mallet hangs over it
for (const fps of [30, 60, 144])
  for (let n = 0; n < 12; n++) {
    const S = stage(n + 15), T = []; // prettier-ignore
    for (let t = 0, w = -1; t < 4 && S.api.said !== 'Strike'; t += 1 / fps) {
      S.step(1 / fps);
      const b = lit(S);
      if (b >= 0 && b !== w) T.push([b, over(S, S.teacher)]);
      w = b;
    }
    assert.equal(T.length, LONG[0], 'three notes are seen');
    for (const [a, b] of T) assert.equal(a, b, 'the mallet is on the bar that lights up');
  }
// every bar can be reached and struck from every other, at any speed of the screen, also with both at once
for (const fps of [30, 60, 144])
  for (let a = 0; a < BARS; a++)
    for (let b = 0; b < BARS; b++) {
      const T = new Tune(dice(a * 7 + b + 1));
      // Let the teacher finish so this test starts with a real answer clock.
      for (let i = 0; i < fps * 5 && T.state === 'show'; i++) T.step(1 / fps, {});
      assert.ok(T.state === 'play' && T.remaining > 0);
      Object.assign(T, { x: a, to: a });
      for (let i = 0; i < abs(b - a); i++) T.step(1 / fps, { mx: Math.sign(b - a) }), i < abs(b - a) - 1 && T.step(1 / fps, {});
      T.step(1 / fps, { hit: true });
      assert.equal(T.struck.bar, b, `${a} to ${b} at ${fps}`);
    }
// The clock only runs on the player's turn. Waiting out all three attempts spends three hearts.
{
  const T = new Tune(dice(42));
  for (let i = 0; i < 60 * 35 && !T.over; i++) T.step(1 / 60, {});
  assert.ok(T.over && !T.won && T.slips === 3 && T.points === 0);
}
// Neither mashing one bar nor sweeping across the keyboard can clear all four patterns.
for (const sweep of [false, true]) for (let i = 1; i <= 50; i++) {
  const T = new Tune(dice(i));
  for (let tick = 0; tick < 60 * 70 && !T.over; tick++) {
    T.step(1 / 60, { hit: tick % 13 === 0, mx: sweep ? (tick % 150 < 75 ? -1 : 1) : 0 });
  }
  assert.ok(T.over && !T.won);
}
const sum = {};
for (const [name, o] of [['keys', {}], ['touch', { keys: false }], ['forgetful', { forget: 0.12 }]])
  for (const fps of [30, 60, 144]) {
    const R = Array.from({ length: 60 }, (_, i) => person(i * 13 + fps, fps, o)),
      won = R.filter((q) => q.won).length / R.length;
    sum[`${name} ${fps}`] = [won.toFixed(2), Math.round(R.reduce((s, q) => s + q.t, 0) / R.length) + ' s'];
    // within three tries nearly everybody has it
    assert.ok(1 - (1 - won) ** 3 > (name === 'forgetful' ? 0.8 : 0.97), `${name} at ${fps}: ${won}`);
  }
show(sum);
console.log('met-secrets ok', PLACE.x);
