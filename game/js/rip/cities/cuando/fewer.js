// Fewer draws for plants. The engine puts them into squares of 26 m, right for a town; here they stand up to a hundred metres out, two or three to a
// square, and every square is a draw. Three beds instead: this bank, that bank, and everything far away. What is far throws no shadow anybody sees. And of
// all that stands outside the place the backs are left out: nobody ever gets round it.
import { THREE } from '../../../render.js';
const NEAR = { x: -23, z: 0, w: 52, d: 32, mid: -28 };
const zone = (m) => {
  const b = m.geometry.boundingSphere || (m.geometry.computeBoundingSphere(), m.geometry.boundingSphere),
    { x, z } = b.center;
  return Math.abs(x - NEAR.x) > NEAR.w || Math.abs(z - NEAR.z) > NEAR.d ? 'far' : x > NEAR.mid ? 'here' : 'there';
};
/** all that a camera can be in, with room to spare */
const HERE = [-77, 31].flatMap((x) => [-2, 14].flatMap((y) => [-26, 26].map((z) => [x, y, z])));
/** the triangles of boughs that look towards the place, from any corner of it */
function fronts(g) {
  const P = g.attributes.position.array,
    keep = [];
  for (let i = 0; i < P.length; i += 9) {
    const [ax, ay, az] = [P[i], P[i + 1], P[i + 2]],
      [ux, uy, uz] = [P[i + 3] - ax, P[i + 4] - ay, P[i + 5] - az],
      [vx, vy, vz] = [P[i + 6] - ax, P[i + 7] - ay, P[i + 8] - az],
      [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    if (HERE.some(([x, y, z]) => nx * (x - ax) + ny * (y - ay) + nz * (z - az) > 0)) keep.push(i / 3, i / 3 + 1, i / 3 + 2);
  }
  g.setIndex(keep);
}
/** leaves whose spot on the plant is turned well away from the place stand behind it */
function before(g) {
  const { iPos: P, iNor: N } = g.attributes,
    keep = [];
  for (let i = 0; i < P.count; i++) {
    const [a, b, c] = [P.getX(i), P.getY(i), P.getZ(i)];
    if (HERE.some(([x, y, z]) => N.getX(i) * (x - a) + N.getY(i) * (y - b) + N.getZ(i) * (z - c) > -0.4 * Math.hypot(x - a, y - b, z - c))) keep.push(i);
  }
  for (const q of Object.values(g.attributes)) {
    if (!q.isInstancedBufferAttribute) continue;
    const w = q.itemSize;
    keep.forEach((i, j) => q.array.copyWithin(j * w, i * w, i * w + w));
    q.array = q.array.slice(0, keep.length * w);
    q.count = keep.length;
  }
  g.instanceCount = keep.length;
}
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
      if (!shade) (a.name === 'leaves' ? before : fronts)(g);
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
