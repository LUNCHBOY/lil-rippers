// The ten Lil Rippers of the Riplords, weighed: the same questions as model-gear.test.mjs, half as much again allowed. -v prints all of it
import assert from 'node:assert/strict';
import { Soup } from '../game/js/rip/model/geo.js';
import { BOSS_CROWNS, BOSS_TURNS, BOSS_STROKES, BOSS_STICK } from '../game/js/rip/model/boss-gear.js';
import { BOSS_COATS, BOSS_PAINT, BOSS_CROWN, BOSS_FACTORY } from '../game/js/rip/model/boss-coats.js';
import { shades, SLOT_N } from '../game/js/rip/model/colours.js';
const v = process.argv.includes('-v'),
  only = process.argv.includes('--crowns');
let bad = 0;
const crowns = {};
for (const [id, draw] of Object.entries(BOSS_CROWNS)) {
  const s = new Soup();
  draw(s);
  const g = s.finish(),
    p = g.position,
    n = g.normal;
  let [far, lo, hi, vol, nan, back] = [0, 9, -9, 0, 0, 0];
  for (let i = 0; i < p.length; i += 9) {
    const [a, b, c, d, e, f, h, j, k] = p.subarray(i, i + 9);
    vol += (a * (e * k - f * j) - b * (d * k - f * h) + c * (d * j - e * h)) / 6;
    const w = [(e - b) * (k - c) - (f - c) * (j - b), (f - c) * (h - a) - (d - a) * (k - c), (d - a) * (j - b) - (e - b) * (h - a)]; // prettier-ignore
    for (let q = 0; q < 9; q += 3) if (w[0] * n[i + q] + w[1] * n[i + q + 1] + w[2] * n[i + q + 2] < -1e-9) back++;
  }
  // how much of the circle it hits with is really there: its outermost point in each of 36 directions
  const rim = new Float32Array(36);
  for (let i = 0; i < p.length; i += 3) {
    const r = Math.hypot(p[i], p[i + 2]),
      q = Math.floor(((Math.atan2(p[i + 2], p[i]) / Math.PI / 2 + 1) % 1) * 36);
    far = Math.max(far, r);
    rim[q] = Math.max(rim[q], r);
    lo = Math.min(lo, p[i + 1]);
    hi = Math.max(hi, p[i + 1]);
    if (!Number.isFinite(p[i] + p[i + 1] + p[i + 2] + n[i])) nan++;
  }
  for (let i = 0; i < g.look.length; i += 4) assert.ok(g.look[i] >= 0 && g.look[i] < SLOT_N, `${id}: a face with no colour`); // prettier-ignore
  const ok = !nan && vol > 0 && !back && far > 0.1455 && far <= 0.152 && lo >= 0.06 - 1e-6 && hi <= 0.125 && g.count <= 6300; // prettier-ignore
  if (v || !ok) console.log(`${ok ? '    ' : 'BAD '}${id}: ${g.count} triangles, r ${far.toFixed(4)} (least ${Math.min(...rim).toFixed(3)}), y ${lo.toFixed(4)}..${hi.toFixed(4)}, volume ${(vol * 1e6).toFixed(0)} cm3, nan ${nan}, inside out ${back}`); // prettier-ignore
  if (!ok) bad++;
  crowns[id] = g.count;
  assert.ok(BOSS_TURNS[id] && BOSS_STROKES[id] && BOSS_STICK[id] && BOSS_FACTORY.crown[id], `${id}: something is missing`);
}
assert.equal(Object.keys(crowns).length, 12);
for (const [id, paint] of Object.entries(BOSS_PAINT)) {
  assert.ok(BOSS_CROWNS[BOSS_CROWN[id]] && BOSS_COATS[id].length === 9, `${id}: something is missing`);
  assert.equal(new Set(shades(paint).slice(0, 3)).size, 3);
}
if (!only) {
  // from where the game takes them, so that whoever has been drawn again is weighed as he looks now
  const { BOSSES } = await import('../game/js/rip/model/boss-heads.js'),
    { HEADS, SEAT } = await import('../game/js/rip/model/heads.js'),
    { BODIES } = await import('../game/js/rip/model/bodies.js'),
    { DANCE, OWN } = await import('../game/js/rip/model/dances.js'),
    { N, EYES } = await import('../game/js/rip/model/poses.js');
  const weigh = (id, draw, crease = 50) => {
    const s = new Soup();
    draw(s);
    const g = s.finish(crease);
    assert.ok(g.count > 0, `${id}: an empty piece`);
    for (const q of [g.position, g.normal]) assert.ok(q.every(Number.isFinite), `${id}: a number that is none`);
    for (let i = 0; i < g.look.length; i += 4) assert.ok(g.look[i] >= 0 && g.look[i] < SLOT_N, `${id}: no colour`);
    return g;
  };
  assert.equal(BOSSES.length, 12);
  for (const id of BOSSES) {
    const H = HEADS[id],
      B = BODIES[id];
    assert.ok(H && B && SEAT[id] && BOSS_COATS[id] && DANCE[id] && OWN[id], `${id} is missing`);
    // nobody looks mean: no lid ever goes down towards the nose
    assert.ok(H.rest[1] <= 0, `${id} frowns`);
    let still = null;
    for (let b = 0; b < 8; b += 0.05) {
      const p = new Float32Array(N),
        o = { yaw: 0, flip: 0, roll: 0, up: 0, aside: 0, squash: 0, face: 'happy' };
      DANCE[id](b, p, o);
      assert.ok(p.every(Number.isFinite) && EYES[o.face], `${id} trips at ${b}`);
      for (const k of ['yaw', 'flip', 'roll', 'up', 'aside', 'squash']) {
        assert.ok(Number.isFinite(o[k]), `${id} trips at ${b}: ${k}`);
        // nothing jumps from one picture to the next. A whole turn more or less is the same picture
        const step = still ? o[k] - still[k] : 0,
          turn = ['yaw', 'flip', 'roll'].includes(k) ? Math.PI * 2 : 0;
        if (still) assert.ok(Math.abs(turn ? step - Math.round(step / turn) * turn : step) < 0.62, `${id} jumps at ${b.toFixed(2)}: ${k}`);
      }
      assert.ok(Math.abs(o.aside) < 1.2 && o.up < 2 && o.up > -1, `${id} leaves the picture at ${b}`);
      still = o;
    }
    const head = weigh(id, (s) => H.draw(s, 0.16)),
      k = SEAT[id][0];
    let [w, hi] = [0, 0];
    for (let i = 0; i < head.position.length; i += 3) (w = Math.max(w, Math.abs(head.position[i]))), (hi = Math.max(hi, head.position[i + 1])); // prettier-ignore
    let figure = weigh(id, (s) => H.draw(s, 0.095, true)).count;
    for (const q of ['body', 'arm', 'fore', 'leg', 'tail', 'wing', 'mouth'])
      if (B[q]) figure += weigh(id, (s) => B[q](s, 0.076)).count * (['arm', 'fore', 'leg', 'wing'].includes(q) ? 2 : 1); // prettier-ignore
    const all = head.count + 400 + crowns[BOSS_CROWN[id]] + 1700 + 1300;
    if (v) console.log(`     ${id}: head ${head.count}, ${(w * k * 100).toFixed(1)} cm to the side, ${(hi * k * 100).toFixed(1)} up; on its feet ${figure}; whole toy at most ${all}`); // prettier-ignore
    assert.ok(head.count <= 7400, `${id}: a head of ${head.count}`);
    assert.ok(figure < 29000, `${id} is too heavy: ${figure}`);
    assert.ok(all < 18000, `${id}: a Lil Ripper of ${all} triangles`);
    assert.ok(w * k < 0.125, `${id} reaches ${w * k}`);
  }
}
assert.equal(bad, 0);
console.log('ok');
