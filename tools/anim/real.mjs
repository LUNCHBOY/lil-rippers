// The real bodies in their real clothes, in node and without three.js: dressed, and their corners carried along by the bones. For show.mjs and deep.mjs.
import fs from 'node:fs';
import { who, BONES, INDEX as I } from '../../tests/anim-puppet.mjs';
import { clips, more, every } from '../../tests/anim-clips.mjs';
import { open, unzip } from '../../game/js/body/store.js';
import { assemble } from '../../game/js/body/assemble.js';
import { LOOKS, fill } from '../../game/js/body/wardrobe.js';
import { build, HELPERS, JOINTS, level, share } from '../../game/js/body/rig.js';
const S = open(await unzip(fs.readFileSync(new URL('../../game/data/body/people.bin', import.meta.url))));
/** a dressed body: its meshes, and its corners where the bones carry them (as Rig.update in body/body.js) */
export function dress(id) {
  const p = who(id),
    look = fill(p.look || LOOKS[id] || p),
    o = assemble(S, look),
    rest = build(look)?.rest || BONES.map((b) => b.at);
  o.inv = [...rest, ...HELPERS.map((h) => rest[I[h.child]])];
  o.was = HELPERS.map(() => ({}));
  o.M = new Float64Array(JOINTS * 12);
  return o;
}
const L = new Float64Array(12),
  t4 = [0, 0, 0, 1, 1];
function turn([a, b, c, d], x, y, z) {
  L.set([1 - 2 * (b * b + c * c), 2 * (a * b - c * d), 2 * (a * c + b * d), x, 2 * (a * b + c * d), 1 - 2 * (a * a + c * c), 2 * (b * c - a * d), y, 2 * (a * c - b * d), 2 * (b * c + a * d), 1 - 2 * (a * a + b * b), z]); // prettier-ignore
}
function onto(M, o, p) {
  for (let r = 0; r < 12; r += 4)
    for (let c = 0; c < 4; c++)
      M[o * 12 + r + c] = M[p * 12 + r] * L[c] + M[p * 12 + r + 1] * L[c + 4] + M[p * 12 + r + 2] * L[c + 8] + (c === 3 ? M[p * 12 + r + 3] : 0); // prettier-ignore
}
export function pose(o, bones) {
  const { M } = o,
    q4 = ({ quaternion: q }) => [q.x, q.y, q.z, q.w];
  BONES.forEach((b, i) => {
    const p = bones[i].position;
    turn(q4(bones[i]), p.x, p.y, p.z);
    if (b.parent) onto(M, i, I[b.parent]);
    else M.set(L, i * 12);
  });
  HELPERS.forEach((h, i) => {
    const c = bones[I[h.child]];
    t4[4] = 1;
    t4[5] = 0;
    share(t4, q4(c), h, o.was[i]);
    if (h.level) level(t4, q4(bones[I[h.parent]]), h.level);
    turn(t4, c.position.x, c.position.y + t4[5], c.position.z);
    for (const r of [0, 1, 2, 4, 5, 6, 8, 9, 10]) L[r] *= t4[4];
    onto(M, BONES.length + i, I[h.parent]);
  });
  for (let i = 0; i < JOINTS; i++)
    for (let r = 0, k = i * 12; r < 12; r += 4)
      M[k + r + 3] -= M[k + r] * o.inv[i][0] + M[k + r + 1] * o.inv[i][1] + M[k + r + 2] * o.inv[i][2];
}
export function carry(m, M) {
  const n = m.P.length / 3;
  for (const [to, from, one] of [[(m.O ||= new Float32Array(n * 3)), m.P, 1], [(m.ON ||= new Float32Array(n * 3)), m.N, 0]])
    for (let i = 0; i < n; i++) {
      let x = 0,
        y = 0,
        z = 0;
      const a = from[i * 3],
        b = from[i * 3 + 1],
        c = from[i * 3 + 2];
      for (let q = i * 4; q < i * 4 + 4; q++) {
        const w = m.K[q],
          k = m.J[q] * 12;
        if (!w) continue;
        x += w * (M[k] * a + M[k + 1] * b + M[k + 2] * c + M[k + 3] * one);
        y += w * (M[k + 4] * a + M[k + 5] * b + M[k + 6] * c + M[k + 7] * one);
        z += w * (M[k + 8] * a + M[k + 9] * b + M[k + 10] * c + M[k + 11] * one);
      }
      to.set([x, y, z], i * 3);
    }
}
/** "sit p03@1,2": the clip with that name, who is in it, and the seconds */
export function find(job) {
  const [name, ts] = job.split('@'),
    x = [...clips, ...more, ...every].find((q) => q.name === name),
    words = name.split(' ');
  if (!x) throw new Error('no clip ' + name);
  return { x, id: /^(squatting|kneeling)$/.test(words.at(-1)) ? words[1] : words.at(-1), at: ts.split(',').map(Number).sort((a, b) => a - b) };
}
