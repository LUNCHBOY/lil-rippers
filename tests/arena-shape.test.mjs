// The ground of the arenas: the plain bowl is the old one to the last bit, slopes belong to their heights, nothing has a step in it.
import assert from 'node:assert/strict';
import { ARENAS, BOWL } from '../game/js/rip/words.js';
import { shapeOf, R } from '../game/js/rip/arena/shape.js';
import { heights } from '../game/js/rip/arena/shape.js';
// the plain bowl as it was before there were arenas, copied here for good
const FOOT = 0.84 * BOWL.r,
  A = BOWL.deep / (FOOT * FOOT),
  S0 = 2 * A * FOOT,
  W = BOWL.r - FOOT,
  K = (BOWL.lip - S0 * W) / (W * W),
  TOP = BOWL.deep + BOWL.lip,
  bowlY = (r) => (r <= FOOT ? A * r * r : r <= R ? BOWL.deep + (r - FOOT) * (S0 + K * (r - FOOT)) : -0.9),
  bowlSlope = (r) => (r <= FOOT ? 2 * A * r : S0 + 2 * K * ((r > R ? R : r) - FOOT));
const g = {},
  p = {},
  q = {},
  rnd = (
    (s) => () =>
      (s = (s * 48271) % 2147483647) / 2147483647
  )(5),
  spot = (k = 1) => {
    const t = rnd() * 6.2831853,
      r = Math.sqrt(rnd()) * R * k;
    return [Math.cos(t) * r, Math.sin(t) * r];
  };
// round: bit for bit
const O = shapeOf('round');
assert.equal(O.foot, FOOT);
assert.equal(O.top, TOP);
assert.equal(shapeOf('nonsense'), O);
for (let i = 0; i < 200000; i++) {
  const [x, z] = spot(1.1),
    d = Math.sqrt(x * x + z * z);
  if (!Object.is(O.y(x, z), bowlY(d))) assert.fail(`y at ${d}`);
  O.slope(x, z, g);
  if (g.gx !== (x / d) * bowlSlope(d) || g.gz !== (z / d) * bowlSlope(d)) assert.fail(`slope at ${d}`);
}
for (const id of ARENAS) {
  const S = shapeOf(id);
  assert.equal(S.id, id);
  assert.equal(ARENAS[S.n], id);
  assert.equal(S.R, BOWL.r);
  let worst = 0,
    kink = 0,
    bad = 0;
  for (let i = 0; i < 40000; i++) {
    const [x, z] = spot(0.998),
      h = 1e-5;
    S.slope(x, z, g);
    // the slope is the slope of the height
    const gx = (S.y(x + h, z) - S.y(x - h, z)) / (2 * h),
      gz = (S.y(x, z + h) - S.y(x, z - h)) / (2 * h);
    worst = Math.max(worst, Math.abs(gx - g.gx), Math.abs(gz - g.gz));
    // and it never jumps: over half a millimetre it changes by little (a step would be 0.1 and more)
    S.slope(x + 5e-4, z, p);
    S.slope(x, z + 5e-4, q);
    kink = Math.max(kink, Math.abs(p.gx - g.gx), Math.abs(p.gz - g.gz), Math.abs(q.gx - g.gx), Math.abs(q.gz - g.gz));
    // nobody is better off on one side: seat 0 and seat 1 have the same ground
    if (Math.abs(S.y(x, z) - S.y(x, -z)) > 1e-12) bad++;
    const w = S.wall(x, z),
      e = S.edge(x, z);
    if (!(w >= 0 && w <= 1 && e >= 0 && e <= w && S.out(x, z) === 0)) bad++;
    S.push(x, z, 2, 1, p);
    if (!Number.isFinite(p.ax + p.az) || (!S.boost && (p.ax || p.az))) bad++;
  }
  assert.equal(bad, 0, id);
  assert.ok(worst < 1e-3, `${id}: slope is off by ${worst}`);
  assert.ok(kink < 0.03, `${id}: slope jumps by ${kink}`);
  S.slope(0, 0, g);
  assert.ok(Math.abs(g.gx) + Math.abs(g.gz) < 1e-9, `${id}: the middle leans`);
  assert.ok(S.out(R + 0.1, 0) > 0.09 && S.y(R + 0.01, 0) === -0.9);
  for (const s of S.spots)
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        assert.equal(S.wall(s.x + a * s.dx, s.z + b * s.dz), 0, `${id}: a rip lands on the wall`);
}
const map = heights('hill', 33);
assert.ok(map.length === 33 * 33 && Math.abs(map[16 * 33 + 16] - shapeOf('hill').y(0, 0)) < 1e-6);
// cheap: a tick asks about ten times
const T = shapeOf('track'),
  t0 = performance.now();
let sum = 0;
for (let i = 0; i < 1e6; i++) {
  const x = ((i % 997) / 997 - 0.5) * 1.6,
    z = ((i % 991) / 991 - 0.5) * 1.6;
  sum += T.y(x, z) + T.slope(x, z, g).gx;
}
const ns = performance.now() - t0;
assert.ok(ns < 1500 && Number.isFinite(sum), `a height and a slope take ${ns.toFixed(0)} ns`);
console.log(`arena shapes: fine, ${ns.toFixed(0)} ns for a height and a slope`);
