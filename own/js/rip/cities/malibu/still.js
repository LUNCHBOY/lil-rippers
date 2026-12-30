// Draws the people far down the beach (crowd.js) from game/data/beach.bin. Whoever stands the same way is drawn together.
import { THREE } from '../../../render.js';
import { paint } from '../../../paint.js';
import { unzip } from '../../../body/store.js';
/** the file: length of the head, the head as JSON { figures: [{ name, n, t }] }, then for each of them its corners (x y z in mm, normal, colour, shade)
 *  and its triangles */
let kept = null;
const figures = () =>
  (kept ||= (async () => {
    const r = await fetch(new URL('../../../../data/beach.bin', import.meta.url));
    if (!r.ok) throw new Error('beach.bin: ' + r.status);
    const raw = await unzip(await r.arrayBuffer()),
      dv = new DataView(raw.buffer, raw.byteOffset),
      l = dv.getUint32(0, true),
      head = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + l)));
    let o = 4 + l;
    const take = (Kind, n) => {
      const a = new Kind(raw.slice(o, (o += n * Kind.BYTES_PER_ELEMENT)).buffer);
      return a;
    };
    return head.figures.map(({ name, n, t }) => {
      const g = new THREE.BufferGeometry(),
        set = (k, a, size) => g.setAttribute(k, new THREE.BufferAttribute(a, size, true));
      g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(take(Int16Array, n * 3), (v) => v / 1000), 3));
      set('normal', take(Int8Array, n * 3), 3);
      set('color', take(Uint16Array, n * 3), 3);
      set('ao', take(Uint8Array, n), 1);
      g.setIndex(new THREE.BufferAttribute(take(Uint16Array, t * 3), 1));
      return { name, g };
    });
  })().catch((e) => ((kept = null), console.warn('nobody far down the beach:', e.message), [])));
/** they come as soon as the file is here. to: what they stand on, when that is not the place itself */
export function people(L, list, to = L.group) {
  let gone = false;
  const all = [];
  L.done.push(() => {
    gone = true;
    for (const m of all) m.dispose(), m.material.dispose();
  });
  figures().then((F) => {
    if (gone) return;
    const by = new Map(),
      o = new THREE.Object3D(),
      p = paint({ vertexColors: true, kind: 'cloth', brush: 0, side: THREE.DoubleSide });
    for (const q of list) {
      const fit = F.filter((f) => f.name === q[4]),
        f = fit[q[6] % fit.length];
      if (f) (by.get(f) || by.set(f, []).get(f)).push(q);
    }
    for (const [f, l] of by) {
      const m = new THREE.InstancedMesh(f.g, p, l.length);
      l.forEach(([x, y, z, yaw, , k], i) => {
        o.position.set(x, y, z);
        o.rotation.y = yaw;
        o.scale.setScalar(k);
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
      });
      m.computeBoundingSphere();
      m.name = 'far people';
      m.castShadow = m.receiveShadow = false;
      to.add(m);
      all.push(m);
    }
  });
}
