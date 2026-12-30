// Makes game/data/stands.bin: the people in the stands of the Hall of Rippers (cities/sailport/stands.js). Real characters from the hips up, each of
// them in five moments between hands before the chest and arms in the air, and each with three meshes: front row, middle, back.
//   node tools/look.mjs tools/scenes/bake-stands.mjs --out previews/bake-stands
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
/** height, age, skin, hair, top, face, hat, how they cheer: 0 both arms, 1 one fist, 2 clapping over their head */
const P = [
  [1.7, 24, '#f6d0b0', { style: 'lob', color: '#8f5a3a', color2: '#b98a52' }, 'tee', 'happy', 0, 0],
  [1.8, 31, '#9a6a4c', { style: 'fuzz', color: '#201a2a', color2: '#3a3048' }, 'jersey', 'happy', 0, 1],
  [1.66, 27, '#efc29b', { style: 'bob', color: '#2b2338', color2: '#4c4060' }, 'tee', 'grin', 0, 2],
  [1.76, 45, '#cd9468', { style: 'crew', color: '#3a2a34', color2: '#5e4650' }, 'short', 'happy', 0, 0],
  [1.68, 22, '#6e4634', { style: 'bun', color: '#1f1826', color2: '#3a3048' }, 'tee', 'grin', 0, 1],
  [1.74, 63, '#f0c8a8', { style: 'short', color: '#c9c2c8', color2: '#efe9ee' }, 'short', 'happy', 0, 2],
  [1.42, 11, '#e2b088', { style: 'mop', color: '#5a3a30', color2: '#87604c' }, 'tee', 'happy', 0, 0],
  [1.78, 28, '#e8bd98', { style: 'gust', color: '#c8733a', color2: '#e8a05c' }, 'jersey', 'grin', ['#f4efe2', '#ffffff', '#d9cfc0', '#e8323c'], 1],
]; // prettier-ignore
const who = P.map(([height, age, skin, hair, top, face, hat, how]) => ({
  face,
  how,
  look: {
    body: { skin, height, weight: 0, shoulders: 0.2, age },
    hair,
    face: { shape: 'oval', rest: 'easy', eyes: 'natural', eyeSize: 1, brows: 'soft', browSize: 1, nose: 'button', noseSize: 0.3, mouth: 'plain', lashes: 0.5, blush: 0.4, brow: hair.color }, // prettier-ignore
    // white: everybody gets the colour of their own shirt in the stands
    wear: { top: { id: top, print: 'none', colors: { main: '#ffffff', trim: '#d8d4e4', under: '#e8e4f0' } }, bottom: { id: 'shorts', colors: { main: '#2b3154', seam: '#2b3154' } }, shoes: { id: 'bootie' }, hat: hat ? { id: 'fisher', colors: { main: hat[0], cuff: hat[1], rib: hat[2], tag: hat[3] } } : null, extra: [] }, // prettier-ignore
  },
}));
export default async ({ page, log }) => {
  await page.play('title');
  const got = await page.eval(async (who) => {
    const { Person } = await import('/js/rip/folk/person.js'),
      { ACTS } = await import('/js/rip/folk/acts.js'),
      { pose, mixPose } = await import('/js/anim/pose.js'),
      { INDEX } = await import('/js/anim/skeleton.js'),
      { bodyReady } = await import('/js/body/body.js');
    await bodyReady;
    const LOW = pose({ hips: { up: 0, tilt: -2 }, chest: { bend: 2 }, head: { down: -3 }, L: { fwd: 14, out: 12, elbow: 74, curl: 0.45 }, R: { fwd: 18, out: 10, elbow: 80, curl: 0.6 } }), // prettier-ignore
      UP = [
        pose({ hips: { up: 0, tilt: -4 }, chest: { bend: -7 }, head: { down: -9 }, L: { fwd: 158, out: 24, elbow: 26, curl: 0.2 }, R: { fwd: 168, out: 18, elbow: 18, curl: 0.6 } }),
        pose({ hips: { up: 0, tilt: -3, lean: -4 }, chest: { bend: -5, turn: 8 }, head: { down: -7, tilt: 5 }, L: { fwd: 24, out: 18, elbow: 96, curl: 0.9 }, R: { fwd: 172, out: 12, elbow: 14, curl: 0.95 } }),
        pose({ hips: { up: 0, tilt: -3 }, chest: { bend: -5 }, head: { down: -6 }, L: { fwd: 150, out: 4, elbow: 52, curl: 0.15 }, R: { fwd: 152, out: 4, elbow: 52, curl: 0.4 } }),
      ], // prettier-ignore
      all = [];
    let k = 0, now = null; // prettier-ignore
    ACTS.stands = (o) => (mixPose(o, LOW, UP[now.how], k), now.face);
    for (const q of who) {
      now = q;
      k = 0;
      const w = new Person(rip.R, { id: 'stands' + all.length, hand: 'right', moves: 'loose', look: q.look }, null);
      rip.scene.add(w.root);
      w.act('stands');
      const settle = (secs) => { for (let t = 0; t < secs; t += 1 / 60) (w.t += 1 / 60), w.draw(1 / 60, null, null); }; // prettier-ignore
      settle(3);
      // the mesh from their first moment still has a calm face: once more, now that they laugh
      w.one?.show('off'), w.one?.dispose(), (w.one = null);
      const mien = w.actor.body.face,
        bones = w.actor.body.root.children.find((c) => c.isSkinnedMesh).skeleton;
      mien.rough = 0;
      mien.blend({ [q.face]: 1 });
      mien.blink(0);
      mien.look(0, 0);
      bones.still = false;
      bones.dirty = true;
      bones.update();
      const one = w.join(),
        m = one.mesh,
        g = m.geometry.attributes,
        cloth = one.parts.skin.geometry.attributes.position.count,
        bare = cloth + one.parts.cloth.geometry.attributes.position.count,
        face = one.parts.face.geometry.attributes.position.count,
        first = g.position.count - face,
        n = g.position.count,
        film = [];
      m.visible = true;
      let cut = 0;
      for (let f = 0; f < 5; f++) {
        k = f / 4;
        settle(1.6);
        w.root.updateMatrixWorld(true);
        const s = m.skeleton;
        s.still = false;
        s.dirty = true;
        s.update();
        const M = s.boneMatrices,
          pos = new Float32Array(n * 3),
          nor = new Float32Array(n * 3);
        for (let v = 0; v < n; v++) {
          const p = [0, 0, 0], o = [0, 0, 0], x = g.position.getX(v), y = g.position.getY(v), z = g.position.getZ(v), a = g.normal.getX(v), b = g.normal.getY(v), c = g.normal.getZ(v); // prettier-ignore
          for (let e = 0; e < 4; e++) {
            const h = g.skinWeight.getComponent(v, e),
              i = g.skinIndex.getComponent(v, e) * 16;
            if (h) for (let j = 0; j < 3; j++) (p[j] += h * (M[i + j] * x + M[i + 4 + j] * y + M[i + 8 + j] * z + M[i + 12 + j])), (o[j] += h * (M[i + j] * a + M[i + 4 + j] * b + M[i + 8 + j] * c)); // prettier-ignore
          }
          const l = Math.hypot(...o) || 1;
          // they look towards -z, like everything in the stands
          pos.set([-(p[0] - w.s.x), p[1] - w.s.y, -(p[2] - w.s.z)], v * 3);
          nor.set([-o[0] / l, o[1] / l, -o[2] / l], v * 3);
        }
        const at = (name) => { const e = s.bones[INDEX[name]].matrixWorld.elements; return [-(e[12] - w.s.x), e[13] - w.s.y, -(e[14] - w.s.z)]; }; // prettier-ignore
        if (!f) cut = at('hips')[1] - 0.05;
        film.push({ pos, nor, hand: at('handR'), arm: at('forearmR'), grip: at('fing1R') });
      }
      const B = g.position.array, C = g.color.array, D = film[0].pos; // prettier-ignore
      // one mesh for every distance: corners in one little cube become one. size: of a cube on the body, and on the face
      for (const [lod, src, size, fine] of [[0, one.rough.small.array, 0.036, 0.006], [1, one.rough.tiny.array, 0.056, 0.012], [2, one.rough.tiny.array, 0.09, 0.026]]) {
        const met = new Map(), keep = [], tri = [], seen = new Set(); // prettier-ignore
        const to = (v) => {
          const c = v < first ? size : fine,
            part = v < cloth ? 0 : v < bare ? 1 : v < first ? 2 : 3,
            key = [0, 1, 2].map((j) => Math.round(B[v * 3 + j] / c)).join() + '|' + part + [0, 1, 2].map((j) => C[v * 3 + j] >> 13).join() + (B[v * 3 + 1] < 1.45 && g.normal.getZ(v) > 0); // prettier-ignore
          if (!met.has(key)) met.set(key, keep.length), keep.push(v);
          return met.get(key);
        };
        for (let i = 0; i < src.length; i += 3) {
          const v = [src[i], src[i + 1], src[i + 2]];
          if (v.every((e) => D[e * 3 + 1] < cut)) continue;
          const [a, b, c] = v.map(to),
            id = [a, b, c].sort((x, y) => x - y).join();
          if (a !== b && b !== c && c !== a && !seen.has(id)) seen.add(id), tri.push(a, b, c);
        }
        const mm = (v) => Math.round(v * 1000),
          pos = film.map((f) => keep.flatMap((v) => [mm(f.pos[v * 3]), mm(f.pos[v * 3 + 1] - cut), mm(f.pos[v * 3 + 2])])),
          nor = [film[0], film[4]].map((f) => keep.flatMap((v) => [0, 1, 2].map((j) => Math.round(f.nor[v * 3 + j] * 127)))),
          col = keep.flatMap((v) => [0, 1, 2].map((j) => C[v * 3 + j])),
          mark = keep.flatMap((v) => [Math.round(g.ao.getX(v) * 255), v >= cloth && v < bare ? 255 : 0, 0, 0]);
        // the stick of light in their right hand: upright while the hand is low, along the arm when it is up
        const base = keep.length, side = lod ? 3 : 5, r = 0.017; // prettier-ignore
        film.forEach((f, i) => {
          const h = f.hand.map((c, j) => (c + f.grip[j]) / 2), arm = f.hand.map((c, j) => c - f.arm[j]), l = Math.hypot(...arm) || 1; // prettier-ignore
          const d = [arm[0] / l * 0.5, 0.8, arm[2] / l * 0.5 - 0.15], e = Math.hypot(...d); // prettier-ignore
          for (const u of [-0.06, 0.4])
            for (let q = 0; q < side; q++) {
              const a = (q / side) * Math.PI * 2;
              pos[i].push(mm(h[0] + (d[0] / e) * u + Math.cos(a) * r), mm(h[1] + (d[1] / e) * u - cut), mm(h[2] + (d[2] / e) * u + Math.sin(a) * r));
            }
        });
        for (let q = 0; q < side * 2; q++) nor.forEach((a) => a.push(0, 127, 0)), col.push(65535, 65535, 65535), mark.push(255, 0, 255, 0);
        for (let q = 0; q < side; q++) {
          const a = base + q, b = base + ((q + 1) % side); // prettier-ignore
          tri.push(a, b, a + side, b, b + side, a + side);
          if (q > 1) tri.push(base + side, base + side + q - 1, base + side + q);
        }
        all.push({ lod, pos, nor, col, mark, tri, top: Math.max(...pos[4].filter((_, i) => i % 3 === 1)) });
      }
      w.dispose();
    }
    return all;
  }, who); // prettier-ignore
  const parts = [],
    bytes = (A) => parts.push(Buffer.from(A.buffer, A.byteOffset, A.byteLength)),
    head = Buffer.from(JSON.stringify({ figures: got.map((f) => ({ lod: f.lod, n: f.col.length / 3, t: f.tri.length / 3 })) })),
    l = Buffer.alloc(4);
  l.writeUInt32LE(head.length);
  for (const f of got) {
    log(f.lod, f.col.length / 3, 'corners', f.tri.length / 3, 'triangles, up to', f.top, 'mm');
    for (const p of f.pos) bytes(Int16Array.from(p));
    for (const p of f.nor) bytes(Int8Array.from(p));
    bytes(Uint16Array.from(f.col)), bytes(Uint8Array.from(f.mark)), bytes(Uint16Array.from(f.tri));
  }
  const file = zlib.deflateRawSync(Buffer.concat([l, head, ...parts]), { level: 9 });
  fs.writeFileSync(path.resolve('game/data/stands.bin'), file);
  log('stands.bin', (file.length / 1024).toFixed(0), 'KB');
  log('errors:', JSON.stringify(page.errors.slice(0, 6)));
};
