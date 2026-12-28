// Three savings in what three.js does for every picture. Neither changes a pixel.
//
//   idle(group)     while it is hidden, nobody works out where its parts are. Whoever asks for it by force (updateMatrixWorld(true)) still gets it
//   calm(group)     what stands where it stood in the picture before is not worked out again, nor is anything on it. For groups of many small things of
//                   which only a few move at a time. What was seen is kept on the walk itself, so asking one thing for its place in between is fine
//   (by itself)     one paint for the shadows was shared by still things, bodies and plants, and three.js set it up again each time it went from one
//                   kind to the other, some sixteen times a picture. Each kind has its own now
import { THREE } from '../render.js';
const walk = THREE.Object3D.prototype.updateMatrixWorld;
export function idle(o) {
  o.updateMatrixWorld = function (force) {
    if (this.visible || force) walk.call(this, force);
  };
  return o;
}
function look(o, force) {
  // a thing with a walk of its own (a body, something idle) knows best
  if (o.updateMatrixWorld !== walk && !o._seen?.root) return o.updateMatrixWorld(force);
  if (o.matrixAutoUpdate) {
    const p = o.position, q = o.quaternion, s = o.scale, w = (o._seen ||= { v: new Float64Array(10).fill(NaN), up: null, root: false }), v = w.v; // prettier-ignore
    if (force || w.up !== o.parent || v[0] !== p.x || v[1] !== p.y || v[2] !== p.z || v[3] !== q.x || v[4] !== q.y || v[5] !== q.z || v[6] !== q.w || v[7] !== s.x || v[8] !== s.y || v[9] !== s.z) {
      (v[0] = p.x), (v[1] = p.y), (v[2] = p.z), (v[3] = q.x), (v[4] = q.y), (v[5] = q.z), (v[6] = q.w), (v[7] = s.x), (v[8] = s.y), (v[9] = s.z);
      w.up = o.parent;
      o.updateMatrix();
    }
  } else if (!o._seen?.root) force = true; // somebody writes its matrix by hand, and may not say so
  if (o.matrixWorldNeedsUpdate || force) {
    if (o.matrixWorldAutoUpdate) o.parent ? o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix) : o.matrixWorld.copy(o.matrix);
    o.matrixWorldNeedsUpdate = false;
    force = true;
  }
  const c = o.children;
  for (let i = 0; i < c.length; i++) look(c[i], force);
}
/** then: called after each walk */
export function calm(o, then) {
  o._seen = { v: new Float64Array(10).fill(NaN), up: null, root: true };
  o.updateMatrixWorld = function (force) {
    look(this, force);
    then?.();
  };
  return o;
}
const paint = () => new THREE.MeshDepthMaterial(),
  SKIN = paint(),
  MANY = paint(),
  MANY_COLOURED = paint();
/** a paint with holes needs a shader of its own: three.js looks after those */
const plain = (m) => m && !Array.isArray(m) && !(m.alphaTest > 0) && !m.alphaToCoverage && !m.displacementMap;
const own = new WeakMap();
for (const [Kind, pick] of [
  [THREE.SkinnedMesh, () => SKIN],
  [THREE.InstancedMesh, (o) => (o.instanceColor ? MANY_COLOURED : MANY)],
])
  // Object3D's constructor writes undefined into it, which lands in set()
  Object.defineProperty(Kind.prototype, 'customDepthMaterial', {
    configurable: true,
    get() {
      return own.get(this) ?? (plain(this.material) && !this.morphTexture ? pick(this) : undefined);
    },
    set(m) {
      if (m) own.set(this, m);
      else own.delete(this);
    },
  });
