// Things that look exactly alike are drawn together. Seven penguins were seven orders to the graphics card for the picture and seven more for their
// shadows, and giving orders is what a town spends most of its time on. Nobody who builds a town has to think of it: L.put() things as before, move,
// turn, hide them. After life() has run, herd(group) looks for equals and draws each kind with one order.
//
//   const H = herd(group)      group: where the things are
//   H.gather()                 after their places are worked out: calm() in lean.js calls it
//   H.drop()
//
// What is given a paint, a shape or a parent of its own later on must not be in here: see `odd`.
import { THREE } from '../../../render.js';
const MOST = 30000; // triangles in one order: all of a herd is drawn as soon as one of it is in sight
const { onBeforeRender, onBeforeShadow } = THREE.Object3D.prototype;
const odd = (m) => {
  const g = m.geometry,
    q = m.material;
  return (
    m.isInstancedMesh || m.isSkinnedMesh || m.customDepthMaterial || m.layers.mask !== 1 || !m.matrixAutoUpdate ||
    m.onBeforeRender !== onBeforeRender || m.onBeforeShadow !== onBeforeShadow ||
    Array.isArray(q) || q.isShaderMaterial || q.transparent ||
    !g.index || g.isInstancedBufferGeometry || g.morphAttributes.position || g.drawRange.start !== 0 || g.drawRange.count !== Infinity
  ); // prettier-ignore
};
/** the same words for the same shape in the same colours */
const print = (g) => {
  let h = 2166136261;
  const eat = (a) => {
    const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength),
      w = a.byteOffset % 4 || a.byteLength % 4 ? b : new Int32Array(a.buffer, a.byteOffset, a.byteLength / 4);
    for (let i = 0; i < w.length; i++) h = Math.imul(h ^ w[i], 16777619);
  };
  const names = Object.keys(g.attributes).sort();
  for (const k of names) eat(g.attributes[k].array);
  eat(g.index.array);
  return [h, g.attributes.position.count, g.index.count, names].join();
};
/**
 * The same paint once more, for herds. three.js sets a paint up anew each time it goes from a single thing to a herd and back, so the two must not
 * share one. It reads through to the first: whoever changes that changes both
 */
const again = (q) => {
  const p = Object.create(q);
  Object.defineProperty(p, 'id', { value: new THREE.Material().id });
  p._listeners = undefined;
  return p;
};
export function herd(group) {
  const kinds = new Map(),
    paints = new Map(),
    herds = [],
    C = new THREE.Vector3(),
    P = new THREE.Vector3();
  group.traverse((m) => {
    if (!m.isMesh || odd(m)) return;
    const k = [m.material.uuid, m.receiveShadow, m.renderOrder, m.castShadow, print(m.geometry)].join(' ');
    (kinds.get(k) || kinds.set(k, []).get(k)).push(m);
  });
  for (const l of kinds.values()) {
    const [a] = l,
      g = a.geometry,
      q = a.material;
    if (l.length < 2 || (g.index.count / 3) * l.length > MOST) continue;
    if (!g.boundingSphere) g.computeBoundingSphere();
    if (!paints.has(q)) paints.set(q, again(q));
    const all = new THREE.InstancedMesh(g, paints.get(q), l.length);
    all.name = 'herd';
    all.receiveShadow = a.receiveShadow;
    all.renderOrder = a.renderOrder;
    all.matrixAutoUpdate = all.matrixWorldAutoUpdate = false; // each of them brings its place in the world
    all.boundingSphere = new THREE.Sphere();
    all.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    all.instanceMatrix.array.fill(0);
    all.visible = false;
    for (const m of l) m.layers.mask = 0; // it is still there, moves and can be hidden, only no camera sees it by itself
    herds.push({ all, l });
  }
  for (const { all } of herds) group.add(all);
  /** is it there, with everything it belongs to? */
  const there = (m) => {
    for (; m; m = m.parent) {
      if (m === group) return true;
      if (!m.visible) return false;
    }
    return false;
  };
  const gather = () => {
    for (const { all, l } of herds) {
      const to = all.instanceMatrix.array;
      let n = 0,
        moved = false,
        shade = false;
      C.set(0, 0, 0);
      for (let j = 0; j < l.length; j++) {
        const m = l[j],
          at = j * 16;
        // One that is hidden keeps its number and has no size: the strokes of the paint hang on the number, and would jump on all the others
        if (!there(m)) {
          if (to[at + 15]) to.fill(0, at, at + 16), (moved = true);
          continue;
        }
        n++;
        shade ||= m.castShadow;
        const e = m.matrixWorld.elements;
        for (let i = 0; i < 16; i++) if (to[at + i] !== Math.fround(e[i])) (to[at + i] = e[i]), (moved = true);
        (C.x += e[12]), (C.y += e[13]), (C.z += e[14]);
      }
      all.visible = n > 0;
      all.castShadow = shade;
      if (!moved) continue;
      all.instanceMatrix.needsUpdate = true;
      if (!n) continue;
      // one ball round all of them
      const own = all.geometry.boundingSphere,
        reach = own.center.length() + own.radius;
      C.divideScalar(n);
      let r = 0;
      for (let o = 0; o < to.length; o += 16) {
        if (!to[o + 15]) continue;
        const k = Math.max(Math.hypot(to[o], to[o + 1], to[o + 2]), Math.hypot(to[o + 4], to[o + 5], to[o + 6]), Math.hypot(to[o + 8], to[o + 9], to[o + 10])); // prettier-ignore
        r = Math.max(r, P.set(to[o + 12], to[o + 13], to[o + 14]).distanceTo(C) + k * reach);
      }
      all.boundingSphere.center.copy(C);
      all.boundingSphere.radius = r;
    }
  };
  return {
    gather,
    drop() {
      for (const { all } of herds) all.dispose();
      for (const p of paints.values()) p.dispose();
    },
  };
}
