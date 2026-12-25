// Every part weighed: whole, the right way out, in its place, and light enough
import assert from 'node:assert/strict';
import { Soup } from '../game/js/rip/model/geo.js';
import { GEAR } from '../game/js/rip/model/gear.js';
import { HEADS, SEAT } from '../game/js/rip/model/heads.js';
import { BODIES } from '../game/js/rip/model/bodies.js';
import { shades, SLOT_N, COATS, FACTORY } from '../game/js/rip/model/colours.js';
import { TOUR } from '../game/js/rip/model/tour-heads.js';
import { DEEDS } from '../game/js/rip/model/deed-heads.js';
import { WORLD } from '../game/js/rip/model/world-heads.js';
import { BOSSES } from '../game/js/rip/model/boss-heads.js';
import { TOPS, FIT, crownOf } from '../game/js/rip/model/toppers.js';
import { DRAWN, FORMULA } from '../game/js/rip/model/drawn.js';
import { FINISHES as FINISH } from '../game/js/rip/model/finishes.js';
import { DANCE } from '../game/js/rip/model/dances.js';
import { N, EYES } from '../game/js/rip/model/poses.js';
import { IDS, PATTERNS, FINISHES, TOPPERS } from '../game/js/rip/words.js';
const BOX = {
    crown: [0.152, 0.06, 0.125],
    weight: [0.142, 0.024, 0.086],
    tip: [0.05, -0.001, 0.045],
    cord: [0.14, -0.16, 0.14],
  },
  MOST = { crown: 4200, weight: 1700, tip: 1300, cord: 3000 };
let bad = 0;
const heaviest = {};
for (const slot of ['crown', 'weight', 'tip', 'cord'])
  for (const id of IDS[slot]) {
    if (id.startsWith('boss_')) continue; // tests/model-boss.test.mjs
    const s = new Soup();
    assert.ok(GEAR[slot][id], `${slot} ${id} is missing`);
    GEAR[slot][id](s);
    const g = s.finish(),
      p = g.position;
    let far = 0,
      lo = 9,
      hi = -9,
      vol = 0,
      nan = 0,
      back = 0;
    for (let i = 0; i < p.length; i += 9) {
      const [a, b, c, d, e, f, h, j, k] = p.subarray(i, i + 9);
      vol += (a * (e * k - f * j) - b * (d * k - f * h) + c * (d * j - e * h)) / 6;
      const n = [
        (e - b) * (k - c) - (f - c) * (j - b),
        (f - c) * (h - a) - (d - a) * (k - c),
        (d - a) * (j - b) - (e - b) * (h - a),
      ];
      for (let q = 0; q < 3; q++)
        if (n[0] * g.normal[i + q * 3] + n[1] * g.normal[i + q * 3 + 1] + n[2] * g.normal[i + q * 3 + 2] < -1e-9)
          back++;
    }
    for (let i = 0; i < p.length; i += 3) {
      far = Math.max(far, Math.hypot(p[i], p[i + 2]));
      lo = Math.min(lo, p[i + 1]);
      hi = Math.max(hi, p[i + 1]);
      if (!(p[i] + p[i + 1] + p[i + 2] + g.normal[i] < 99)) nan++;
    }
    for (let i = 0; i < g.look.length; i += 4)
      assert.ok(g.look[i] >= 0 && g.look[i] < SLOT_N, `${id} has a face with no colour`);
    const [R, a, b] = BOX[slot],
      ok = !nan && vol > 0 && back === 0 && far <= R && lo >= a - 1e-6 && hi <= b && g.count <= MOST[slot];
    if (!ok || process.argv.includes('-v'))
      console.log(`${ok ? '    ' : 'BAD '}${slot} ${id}: ${g.count} triangles, r ${far.toFixed(4)}, y ${lo.toFixed(4)}..${hi.toFixed(4)}, volume ${(vol * 1e6).toFixed(0)} cm3, nan ${nan}, inside out ${back}`); // prettier-ignore
    if (!ok) bad++;
    heaviest[slot] = Math.max(heaviest[slot] || 0, g.count);
  }
// the creatures: every piece can be built, has numbers in it and a colour
const weigh = (draw) => {
  const s = new Soup();
  draw(s);
  const g = s.finish(50);
  assert.ok(g.count > 0, 'an empty piece');
  for (const v of [g.position, g.normal]) assert.ok(v.every(Number.isFinite), 'a number that is none');
  for (let i = 0; i < g.look.length; i += 4) assert.ok(g.look[i] >= 0 && g.look[i] < SLOT_N, 'a face with no colour');
  return g.count;
};
// also those the rules do not know yet
for (const id of new Set([...IDS.core, ...TOUR, ...DEEDS, ...WORLD])) {
  if (BOSSES.includes(id)) continue; // tests/model-boss.test.mjs
  assert.ok(HEADS[id] && SEAT[id] && BODIES[id] && COATS[id] && FACTORY.core[id], `${id} is missing`);
  // its dance ends where it begins, and never asks for anything but numbers and faces there are
  for (let b = 0; b < 8; b += 0.05) {
    const p = new Float32Array(N),
      o = { yaw: 0, flip: 0, up: 0, aside: 0, squash: 0, face: 'happy' };
    DANCE[id](b, p, o);
    assert.ok(p.every(Number.isFinite) && EYES[o.face], `${id} trips at ${b}`);
    for (const k of ['yaw', 'flip', 'up', 'aside', 'squash'])
      assert.ok(Number.isFinite(o[k]), `${id} trips at ${b}: ${k}`);
    assert.ok(Math.abs(o.aside) < 1.2 && o.up < 2 && o.up > -1, `${id} leaves the picture at ${b}`);
  }
  // one point that missed the head is a line right across the screen
  const h = new Soup();
  HEADS[id].draw(h, 0.16);
  assert.ok(
    h.finish(50).position.every((v) => Math.abs(v) < 2.4),
    `${id} has a point far away`,
  );
  const head = weigh((s) => HEADS[id].draw(s, 0.16)),
    B = BODIES[id];
  heaviest.core = Math.max(heaviest.core || 0, head + 400); // and the seat it sits in
  let figure = weigh((s) => HEADS[id].draw(s, 0.095, true));
  for (const k of ['body', 'arm', 'fore', 'leg', 'tail', 'wing', 'mouth'])
    if (B[k]) figure += weigh((s) => B[k](s, 0.076)) * (['arm', 'fore', 'leg', 'wing'].includes(k) ? 2 : 1);
  if (process.argv.includes('-v')) console.log(`     ${id}: head ${head} triangles, on its feet ${figure}`);
  assert.ok(figure < 40000, `${id} is too heavy: ${figure}`);
}
// what it can wear, on its head and on its crown
let most = 0;
for (const id of TOPPERS.slice(1)) {
  assert.ok(TOPS[id], `no topper ${id}`);
  const n = weigh((s) => TOPS[id].draw(s));
  assert.ok(n <= 400, `${id} is too heavy: ${n}`);
  most = Math.max(most, n);
}
for (const id of IDS.core) if (!BOSSES.includes(id)) assert.ok(FIT[id], `no place for a hat on ${id}`);
crownOf(new Soup(), 'nobody', 'nothing');
for (const id of PATTERNS.slice(1)) assert.ok(DRAWN.includes?.(id) || id in DRAWN || id in FORMULA, `no pattern ${id}`);
for (const id of FINISHES) assert.ok(FINISH[id], `no finish ${id}`);
heaviest.core += most;
const all = heaviest.crown + heaviest.core + heaviest.weight + heaviest.tip;
if (process.argv.includes('-v')) console.log('     the heaviest Lil Ripper there can be:', all);
assert.ok(all < 12000, `a Lil Ripper of ${all} triangles`);
for (const c of [
  ['#000000', '#000000', '#000000'],
  ['#ffffff', '#ffffff', '#ffff00'],
  ['#808080', '#808080', '#00ff00'],
  ['x', '', undefined],
]) {
  const p = shades({ a: c[0], b: c[1], c: c[2] });
  assert.equal(p.length, 12);
  for (const h of p) assert.match(h, /^#[0-9a-f]{6}$/);
  assert.ok(new Set(p.slice(0, 3)).size === 3, 'three colours stay three colours');
}
assert.equal(bad, 0);
console.log('ok');
