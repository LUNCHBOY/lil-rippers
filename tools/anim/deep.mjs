// How deep the skin of a hand or a forearm really is inside the trousers, from the meshes themselves: to see whether tests/anim-through.mjs tells
// the truth about hands in thighs and shins. Slow, so only for single moments.   node tools/anim/deep.mjs "standing p11@4" "sit p03@2.5"
import { step, INDEX as I } from '../../tests/anim-puppet.mjs';
import { JOINT } from '../../game/js/body/rig.js';
import { dress, pose, carry, find } from './real.mjs';
const LEG = new Set(['thigh', 'hp', 'kn', 'shin', 'an', 'cuff'].flatMap((n) => [JOINT[n + 'L'], JOINT[n + 'R']])),
  HAND = (s) => new Set(['hand', 'index1', 'index2', 'fing1', 'fing2', 'thumb1', 'thumb2'].map((n) => JOINT[n + s])),
  on = (m, i, set) => [0, 1, 2, 3].reduce((w, q) => w + (set.has(m.J[i * 4 + q]) ? m.K[i * 4 + q] : 0), 0);
for (const j of process.argv.slice(2)) {
  const { x, id, at } = find(j),
    o = dress(id),
    p = x.make(),
    m = o.cloth,
    legs = [];
  for (let f = 0; f < m.F.length; f += 3) if ([0, 1, 2].every((k) => on(m, m.F[f + k], LEG) > 0.3)) legs.push(f);
  for (let i = 0, k = 0; k < at.length; i++) {
    x.each?.(p, i / 60, 1 / 60);
    if (!x.o.own && !p.rides?.what) step(p, 1 / 60);
    if (i / 60 < at[k] - 1 / 120) continue;
    k++;
    pose(o, (p.actor || p.a).bones);
    carry(o.skin, o.M);
    carry(m, o.M);
    const say = [];
    for (const s of 'LR') {
      const set = HAND(s),
        s_ = o.skin;
      let worst = 0;
      for (let v = 0; v < s_.P.length / 3; v += 7) {
        if (on(s_, v, set) < 0.9) continue;
        const P = [0, 1, 2].map((q) => s_.O[v * 3 + q]);
        let w = 0,
          near = 9;
        for (const f of legs) {
          const c = [0, 1, 2].map((q) => m.F[f + q] * 3),
            [A, B, C] = c.map((q) => [m.O[q] - P[0], m.O[q + 1] - P[1], m.O[q + 2] - P[2]]),
            a = Math.hypot(...A),
            b = Math.hypot(...B),
            d = Math.hypot(...C),
            dot = (u, t) => u[0] * t[0] + u[1] * t[1] + u[2] * t[2];
          near = Math.min(near, a, b, d);
          w += 2 * Math.atan2(A[0] * (B[1] * C[2] - B[2] * C[1]) + A[1] * (B[2] * C[0] - B[0] * C[2]) + A[2] * (B[0] * C[1] - B[1] * C[0]), a * b * d + dot(A, B) * d + dot(B, C) * a + dot(C, A) * b); // prettier-ignore
        }
        if (w / (4 * Math.PI) > 0.5) worst = Math.max(worst, near);
      }
      say.push(`hand${s} ${(worst * 100 * (p.actor || p.a).an.fit.size).toFixed(1)} cm`);
    }
    console.log(j.split('@')[0], (i / 60).toFixed(2), say.join('  '));
  }
}
void I;
