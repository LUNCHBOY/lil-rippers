// Makes game/data/beach.bin: people far down the beach at Malibu, each caught in one moment, as small still shapes (cities/malibu/crowd.js).
//   node tools/look.mjs tools/scenes/bake-beach.mjs --out previews/bake-beach
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
const S = ['#f6d0b0', '#efc29b', '#e2b088', '#cd9468', '#9a6a4c'];
/** height, age, skin, hair, top and its colours, trousers and their colour */
const P = [
  [1.72, 30, 0, { style: 'lob', color: '#b98a52', color2: '#e0b878' }, 'tee', '#e8543c', 'shorts', '#fff1d6'],
  [1.8, 40, 1, { style: 'crew', color: '#3a2a34', color2: '#5e4650' }, 'short', '#2f8fa0', 'midshorts', '#ffc93f'],
  [1.66, 24, 2, { style: 'bun', color: '#2b2338', color2: '#4c4060' }, 'tee', '#ffc93f', 'hotpants', '#3f5fa8'],
  [1.78, 35, 4, { style: 'fuzz', color: '#201a2a', color2: '#3a3048' }, 'jersey', '#f4efe2', 'shorts', '#e8543c'],
  [1.3, 9, 1, { style: 'mop', color: '#6b4636', color2: '#94684f' }, 'tee', '#5fae7f', 'shorts', '#2f4a80'],
  [1.7, 61, 0, { style: 'short', color: '#c9c2c8', color2: '#efe9ee' }, 'short', '#ec7f9a', 'shorts', '#28304f'],
  [1.74, 28, 3, { style: 'braid', color: '#2a1c26', color2: '#574352', tie: '#ffc93f' }, 'tee', '#f08a4a', 'shorts', '#2f6f7f'],
];
/** name, who, what they do, for how long until the picture is taken */
const F = [
  ['stand', 0, 'idle', 2], ['stand', 3, 'idle', 5], ['stand', 5, 'idle', 8],
  ['walk', 1, 'walk', 1.95], ['walk', 2, 'walk', 2.2], ['walk', 4, 'walk', 1.7],
  ['sit', 0, 'floor', 3], ['sit', 6, 'floor', 5], ['sit', 1, 'floor', 8],
  ['reach', 3, 'smash', 1.5], ['reach', 6, 'smash', 1.5],
  ['float', 7, 'astride', 3], ['float', 8, 'astride', 7],
]; // prettier-ignore
const wet = (h, skin, hair, a, b) => ({ body: { skin, height: h, weight: 0, shoulders: 0.4, age: 28 }, hair, wear: { top: { id: 'close', colors: { main: a, trim: b, band: b } }, bottom: { id: 'panel', colors: { main: a, side: b, seam: a } }, shoes: { id: 'bootie', colors: { main: a } } } }); // prettier-ignore
const who = P.map(([height, age, s, hair, top, c, bottom, d]) => ({
  body: { skin: S[s], height, weight: 0, shoulders: 0.2, age },
  hair,
  wear: { top: { id: top, colors: { main: c } }, bottom: { id: bottom, colors: { main: d, seam: d } }, shoes: { id: 'bootie', colors: { main: S[s], sole: S[s], cuff: S[s] } } }, // prettier-ignore
}));
who.push(wet(1.8, S[1], P[1][3], '#2b3154', '#e8543c'), wet(1.7, S[0], P[0][3], '#23545f', '#ffc93f'));
export default async ({ page, log }) => {
  await page.play('title');
  const got = await page.eval(async (who, F) => {
    const { Person } = await import('/js/rip/folk/person.js'),
      { ACTS } = await import('/js/rip/folk/acts.js'),
      { DOINGS } = await import('/js/rip/folk/doings.js'),
      { doingOf } = await import('/js/rip/roam/walker.js'),
      { C, pose } = await import('/js/anim/pose.js'),
      { bodyReady } = await import('/js/body/body.js');
    await import('/js/rip/folk/doing.js');
    await import('/js/rip/cities/malibu/prone.js');
    await bodyReady;
    const UP = pose({ hips: { up: 6, tilt: -4 }, chest: { bend: -8 }, head: { down: -18 }, feet: { out: 14, up: 10, heel: 26 }, L: { fwd: 158, out: 24, elbow: 22 }, R: { fwd: 172, out: 10, elbow: 12 } }); // prettier-ignore
    ACTS.smash = (o) => (o.set(UP), 'grin');
    const all = [];
    for (const [name, i, what, secs] of F) {
      const q = who[i],
        w = new Person(rip.R, { id: 'beach' + all.length, hand: 'right', moves: 'loose', look: { face: { shape: 'oval', rest: 'easy', eyes: 'natural', eyeSize: 1, brows: 'soft', browSize: 1, nose: 'button', noseSize: 0.3, mouth: 'plain', lashes: 0.5, blush: 0.4, brow: q.hair.color }, ...q, wear: { hat: null, extra: [], ...q.wear } } }, null); // prettier-ignore
      rip.scene.add(w.root);
      const s = w.s;
      if (what === 'walk') s.vz = 1.25;
      else if (DOINGS[what]) (w.doing = doingOf(rip.R, w.actor, w.root)).start(what, { seat: 0.44, back: 0.1 }), (s.y = -0.41);
      else if (what !== 'idle') w.act(what);
      for (let t = 0; t < secs; t += 1 / 60) (s.z += s.vz / 60), (w.t += 1 / 60), w.draw(1 / 60, null, null);
      const one = w.join(),
        m = one.mesh;
      m.visible = true;
      w.root.updateMatrixWorld(true);
      const k = m.skeleton;
      k.still = false;
      k.dirty = true;
      k.update();
      const M = k.boneMatrices,
        g = m.geometry.attributes,
        F2 = one.rough.tiny.array,
        to = new Map(),
        pos = [], nor = [], col = [], ao = [], tri = [], box = [9, 9, 9, -9, -9, -9]; // prettier-ignore
      for (const v of F2) {
        if (!to.has(v)) {
          to.set(v, to.size);
          const p = [0, 0, 0], n = [0, 0, 0]; // prettier-ignore
          for (let e = 0; e < 4; e++) {
            const a = g.skinWeight.getComponent(v, e),
              b = g.skinIndex.getComponent(v, e) * 16;
            if (!a) continue;
            const [x, y, z] = [g.position.getX(v), g.position.getY(v), g.position.getZ(v)], [u, q, r] = [g.normal.getX(v), g.normal.getY(v), g.normal.getZ(v)]; // prettier-ignore
            for (let c = 0; c < 3; c++) (p[c] += a * (M[b + c] * x + M[b + 4 + c] * y + M[b + 8 + c] * z + M[b + 12 + c])), (n[c] += a * (M[b + c] * u + M[b + 4 + c] * q + M[b + 8 + c] * r)); // prettier-ignore
          }
          p[0] -= s.x;
          p[2] -= s.z;
          p.forEach((c, j) => ((box[j] = Math.min(box[j], c)), (box[j + 3] = Math.max(box[j + 3], c)), pos.push(Math.round(c * 1000))));
          const l = Math.hypot(...n) || 1;
          for (const c of n) nor.push(Math.round((c / l) * 127));
          for (const c of [g.color.getX(v), g.color.getY(v), g.color.getZ(v)]) col.push(Math.round(c * 65535));
          ao.push(Math.round(g.ao.getX(v) * 255));
        }
        tri.push(to.get(v));
      }
      // still finer than anybody can see from there: all corners in one little cube that have the same colour become one
      const met = new Map(),
        keep = [],
        now = [],
        few = [];
      for (let v = 0; v < ao.length; v++) {
        const key = [0, 1, 2].map((j) => Math.round(pos[v * 3 + j] / 62)).join() + '|' + [0, 1, 2].map((j) => col[v * 3 + j] >> 13).join() + (nor[v * 3 + 2] > 0); // prettier-ignore
        if (!met.has(key)) met.set(key, keep.length), keep.push(v);
        now.push(met.get(key));
      }
      const seen = new Set();
      for (let i = 0; i < tri.length; i += 3) {
        const [a, b, c] = [now[tri[i]], now[tri[i + 1]], now[tri[i + 2]]],
          k = [a, b, c].sort((x, y) => x - y).join();
        if (a !== b && b !== c && c !== a && !seen.has(k)) seen.add(k), few.push(a, b, c);
      }
      const of = (a, w) => keep.flatMap((v) => a.slice(v * w, v * w + w));
      all.push({ name, pos: of(pos, 3), nor: of(nor, 3), col: of(col, 3), ao: of(ao, 1), tri: few, box: box.map((c) => +c.toFixed(2)) });
      w.dispose();
    }
    return all;
  }, who, F); // prettier-ignore
  const parts = [],
    bytes = (A) => parts.push(Buffer.from(A.buffer, A.byteOffset, A.byteLength)),
    head = Buffer.from(JSON.stringify({ figures: got.map((f) => ({ name: f.name, n: f.ao.length, t: f.tri.length / 3 })) })),
    l = Buffer.alloc(4);
  l.writeUInt32LE(head.length);
  for (const f of got) {
    log(f.name, f.ao.length, 'corners', f.tri.length / 3, 'triangles', JSON.stringify(f.box));
    bytes(Int16Array.from(f.pos)), bytes(Int8Array.from(f.nor)), bytes(Uint16Array.from(f.col)), bytes(Uint8Array.from(f.ao)), bytes(Uint16Array.from(f.tri));
  }
  const file = zlib.deflateRawSync(Buffer.concat([l, head, ...parts]), { level: 9 });
  fs.writeFileSync(path.resolve('game/data/beach.bin'), file);
  log('beach.bin', (file.length / 1024).toFixed(0), 'KB');
  log('errors:', JSON.stringify(page.errors.slice(0, 6)));
};
