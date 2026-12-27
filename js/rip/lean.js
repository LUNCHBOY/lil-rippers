// Two savings in what three.js does for every picture. Neither changes a pixel.
//
//   idle(group)     while it is hidden, nobody works out where its parts are. Whoever asks for it by force (updateMatrixWorld(true)) still gets it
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
