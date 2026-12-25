// Fewer draws for plants. The engine puts them into squares of 26 m, right for a town; here they stand up to a hundred metres out, two or three to a
// square, and every square is a draw. Three beds instead: this bank, that bank, and everything far away. What is far throws no shadow anybody sees.
import { THREE } from '../../../render.js';
const NEAR = { x: -7, z: 0, w: 36, d: 32, mid: -12 };
const zone = (m) => {
  const b = m.geometry.boundingSphere || (m.geometry.computeBoundingSphere(), m.geometry.boundingSphere),
    { x, z } = b.center;
  return Math.abs(x - NEAR.x) > NEAR.w || Math.abs(z - NEAR.z) > NEAR.d ? 'far' : x > NEAR.mid ? 'here' : 'there';
};
/** several geometries of the same kind in one: corners one after the other, or, for leaves, the copies one after the other */
function join(list) {
  const first = list[0],
    leaf = first.isInstancedBufferGeometry,
    g = leaf ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(first.attributes)) {
    if (leaf && !a.isInstancedBufferAttribute) {
      g.setAttribute(name, a.clone());
      continue;
    }
    const n = list.reduce((s, q) => s + q.attributes[name].array.length, 0),
      all = new a.array.constructor(n);
    let at = 0;
    for (const q of list) (all.set(q.attributes[name].array, at), (at += q.attributes[name].array.length));
    g.setAttribute(
      name,
      leaf
        ? new THREE.InstancedBufferAttribute(all, a.itemSize)
        : new THREE.BufferAttribute(all, a.itemSize, a.normalized),
    );
  }
  if (leaf) {
    g.setIndex(first.index.clone());
    g.instanceCount = list.reduce((s, q) => s + q.instanceCount, 0);
  } else if (first.index) {
    const I = [];
    let at = 0;
    for (const q of list) {
      for (const i of q.index.array) I.push(i + at);
      at += q.attributes.position.count;
    }
    g.setIndex(I);
  }
  const box = new THREE.Box3();
  for (const q of list) (q.boundingBox || q.computeBoundingBox(), box.union(q.boundingBox));
  g.boundingBox = box;
  g.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
  return g;
}
/** group: the place as it was built. Gives back a function that frees what this made */
export function fewer(group) {
  const made = [],
    sets = new Map();
  group.traverse((m) => {
    if (!m.isMesh || !['leaves', 'boughs', 'plant shadows'].includes(m.name)) return;
    const k = m.name + ' ' + zone(m);
    (sets.get(k) || sets.set(k, []).get(k)).push(m);
  });
  for (const [k, list] of sets) {
    const [a] = list,
      shade = a.name === 'plant shadows',
      far = k.endsWith('far');
    if (!(shade && far)) {
      const g = join(list.map((m) => m.geometry)),
        m = new THREE.Mesh(g, a.material);
      m.name = a.name;
      m.receiveShadow = a.receiveShadow;
      m.castShadow = shade;
      if (shade) {
        // nothing for the eye, everything for the shadow pictures, as in map/build.js
        g.setDrawRange(0, -1);
        m.onBeforeShadow = () => g.setDrawRange(0, Infinity);
        m.onAfterShadow = () => g.setDrawRange(0, -1);
      }
      a.parent.add(m);
      made.push(g);
    }
    for (const m of list) (m.removeFromParent(), m.geometry.dispose());
  }
  return () => made.forEach((g) => g.dispose());
}
