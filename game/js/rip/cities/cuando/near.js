// Fine up close, plain from afar. What is far away has fewer corners: papyrus, reeds and straw stand in two beds each, one of the full shape and one of a
// plain one, and every plant is in one of them. The herd does the same with its triangles. Who stands where is looked at again when the camera has gone a
// step or its lens has changed: a long lens (the photo game) brings near what is far.
import { THREE } from '../../../render.js';
import { EASY } from '../../../paint/ease.js';
const { tan, PI } = Math,
  K = EASY ? 0.7 : 1;
/** how much larger or smaller this lens shows things than one of 55 degrees */
export const lens = (cam) => tan((cam.fov * PI) / 360) / tan((55 * PI) / 360);
/** calls f(x, z, k) when the camera is somewhere else than last time. k: by how much a distance has to be taken for shorter */
export const mover = (f, step = 1.2) => {
  let x = 1e9,
    z = 1e9,
    k = 1;
  return (cam) => {
    const q = lens(cam) / K,
      { x: a, z: b } = cam.position;
    if ((a - x) ** 2 + (b - z) ** 2 < step * step && q / k < 1.12 && k / q < 1.12) return;
    f((x = a), (z = b), (k = q));
  };
};
/** what is sent to the graphics card counts from the picture in which it arrives there: before, it would be drawn with the old corners */
export const arrives = (attr, f) => {
  attr.usage = THREE.DynamicDrawUsage;
  attr.onUpload(f);
};
/**
 * Two beds of the same plants. list: [x, y, z, wide, high, turned, light] each. far: from how many metres on the plain shape will do.
 * Gives [full, plain, look(x, z, k)]
 */
export function beds(name, full, plain, mat, list, far) {
  const n = list.length,
    all = new Float32Array(n * 16),
    tint = new Float32Array(n * 3),
    M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    UP = new THREE.Vector3(0, 1, 0),
    P = new THREE.Vector3(),
    S = new THREE.Vector3();
  list.forEach(([x, y, z, w, h, a, k = 1], i) => {
    M.compose(P.set(x, y, z), Q.setFromAxisAngle(UP, a), S.set(w, h, w)).toArray(all, i * 16);
    tint.set([k, k * (0.97 + 0.03 * k), k * 0.98], i * 3);
  });
  const two = [full, plain].map((g, i) => {
    const m = new THREE.InstancedMesh(g, mat, n);
    m.instanceMatrix.array.set(all);
    m.instanceColor = new THREE.InstancedBufferAttribute(tint.slice(), 3);
    m.name = i ? name + ' far' : name;
    m.castShadow = false;
    m.receiveShadow = true;
    m.computeBoundingSphere(); // of all of them, for good: who is in which bed changes
    m.want = i ? 0 : n;
    m.count = m.want;
    arrives(m.instanceMatrix, () => (m.count = m.want));
    m.instanceColor.usage = THREE.DynamicDrawUsage;
    return m;
  });
  const look = (x, z, k) => {
    const r = (far / k) ** 2,
      to = [0, 0];
    for (let i = 0; i < n; i++) {
      const o = i * 16,
        w = (all[o + 12] - x) ** 2 + (all[o + 14] - z) ** 2 < r ? 0 : 1,
        A = two[w].instanceMatrix.array,
        C = two[w].instanceColor.array,
        j = to[w]++;
      for (let q = 0; q < 16; q++) A[j * 16 + q] = all[o + q];
      for (let q = 0; q < 3; q++) C[j * 3 + q] = tint[i * 3 + q];
    }
    two.forEach((m, w) => {
      m.want = to[w];
      for (const [a, size] of [[m.instanceMatrix, 16], [m.instanceColor, 3]]) { // prettier-ignore
        a.clearUpdateRanges();
        a.addUpdateRange(0, Math.max(1, to[w]) * size);
        a.needsUpdate = true;
      }
    });
  };
  return [...two, look];
}
