// Only the hand of a body, upright behind the thing it holds: the same skin on the same bones, everything else left out, and a piece of the arm
// that runs out of the picture, with a sleeve when they wear a long one. For a look so close that the rest of them would hang before the lens.
//   const h = hand(actor, model)   model: (draw) => Group      h.root   put it into the world, unturned
//   h.behind(at, tip)              behind what it holds at `at`, its palm to whoever looks along -z. tip: radians it leans to the side
//   h.free()                       what it made is given back. The bones and the paint belong to the body
import { THREE } from '../../../render.js';
const PARTS = ['hand', 'thumb1', 'thumb2', 'index1', 'index2', 'fing1', 'fing2'],
  LONG = 0.4, // of the way from the elbow to the wrist: what does not come this far is a short sleeve
  SCRAP = 80, // triangles
  LARGE = 1.45, // as the stone, which is larger than life
  LEAN = -0.48; // radians. The fingers are a little further away than the wrist
/** how much of corner v hangs on these bones */
const share = ({ skinIndex, skinWeight }, own, v) => {
  let w = 0;
  for (let k = 0; k < 4; k++) if (own.has(skinIndex.getComponent(v, k))) w += skinWeight.getComponent(v, k);
  return w;
};
export function hand(actor, model) {
  const root = new THREE.Group(),
    skin = new THREE.Group(),
    side = actor.an.fit.m < 0 ? 'L' : 'R', // some throw with the left
    made = [],
    tone = {},
    p = new THREE.Vector3(),
    is = new THREE.Matrix4();
  actor.root.traverse((o) => {
    if (!o.isSkinnedMesh || o.userData.veil || !o.geometry.index) return;
    const g = o.geometry,
      a = g.attributes,
      bones = (l) => new Set(l.map((n) => o.skeleton.bones.indexOf(actor.B[n + side])).filter((i) => i >= 0)),
      own = bones(PARTS),
      arm = bones(['forearm']),
      [E, D] = ['forearm', 'hand'].map((n) => new THREE.Vector3().setFromMatrixPosition(is.copy(o.skeleton.boneInverses[o.skeleton.bones.indexOf(actor.B[n + side])]).invert())), // prettier-ignore
      far = (v) => p.fromBufferAttribute(a.position, v).applyMatrix4(o.bindMatrix).sub(E).dot(D) / D.lengthSq() > LONG,
      all = g.index.array,
      ix = [];
    for (let i = 0; i < all.length; i += 3) if ([0, 1, 2].every((k) => share(a, own, all[i + k]) > 0.5)) ix.push(all[i], all[i + 1], all[i + 2]);
    D.sub(E);
    // the lower arm has this colour, or what it wears
    const c = new THREE.Color(0, 0, 0);
    let n = 0;
    for (let v = 0; v < a.position.count; v++) if (share(a, arm, v) > 0.5 && far(v)) (c.r += a.color.getX(v)), (c.g += a.color.getY(v)), (c.b += a.color.getZ(v)), n++; // prettier-ignore
    if (n) tone[o.name] = '#' + c.multiplyScalar(1 / n).getHexString();
    if (ix.length < SCRAP * 3) return; // no glove, only the hem of what the arm wears
    const few = new THREE.BufferGeometry();
    for (const k in a) few.setAttribute(k, a[k]);
    few.setIndex(ix);
    const m = new THREE.SkinnedMesh(few, o.material);
    m.bindMode = 'detached'; // the bones say where it is in the world, skin turns it from there
    m.bind(o.skeleton, o.bindMatrix);
    m.matrix.copy(o.bindMatrix);
    m.matrixAutoUpdate = false;
    m.frustumCulled = false;
    m.userData.keep = true; // its corners are the body's
    skin.add(m);
    made.push(few);
  });
  const c = tone.cloth || tone.skin,
    round = tone.cloth
      ? [[0.062, -0.38], [0.053, -0.135], [0.045, -0.067], [0.047, -0.055], [0.039, -0.04], [0.041, -0.034], [0.039, -0.008], [0.033, -0.002], [0, -0.01]]
      : [[0.052, -0.38], [0.04, -0.125], [0.031, -0.06], [0.028, -0.01], [0.027, 0.012], [0, 0.02]],
    sleeve = model((out) => {
      out.lathe([0, 0, 0], round, { m: 'wall', c, s: null, seg: 16 });
      if (tone.cloth) {
        // The turned-back cuff sits below the joint, with a little wrist showing.
        const edge = '#' + new THREE.Color(c).multiplyScalar(0.64).getHexString();
        out.lathe([0, 0, 0], [[0.042, -0.032], [0.0415, -0.025]], { m: 'wall', c: edge, s: null, seg: 16 });
        out.lathe([0, 0, 0], [[0.03, -0.016], [0.027, 0.014], [0, 0.02]], { m: 'wall', c: tone.skin || c, s: null, seg: 16 });
      }
    });
  sleeve.scale.setScalar(LARGE);
  skin.matrixAutoUpdate = false;
  root.add(skin, sleeve);
  const [w, f] = ['hand', 'fing1'].map((n) => actor.B[n + side]),
    [O, X, Y, Z] = [0, 1, 2, 3].map(() => new THREE.Vector3()),
    to = new THREE.Matrix4(),
    turn = new THREE.Matrix4();
  return {
    root,
    behind(at, tip) {
      O.setFromMatrixPosition(w.matrixWorld);
      Y.setFromMatrixPosition(f.matrixWorld);
      Z.copy(at).sub(X.copy(O).add(Y).multiplyScalar(0.5)); // out of the palm
      Y.sub(O).normalize(); // along the fingers
      Z.addScaledVector(Y, -Z.dot(Y)).normalize();
      is.makeBasis(X.crossVectors(Y, Z), Y, Z).transpose();
      to.makeRotationZ(tip).multiply(turn.makeRotationX(LEAN));
      sleeve.quaternion.setFromRotationMatrix(to);
      to.scale(X.setScalar(LARGE)).multiply(is);
      // Cup the disc under the fingertips, following the same roll as the stone.
      skin.matrix.makeTranslation(at.x + Math.sin(tip) * 0.034, at.y - Math.cos(tip) * 0.034, at.z + 0.024).multiply(to).multiply(turn.makeTranslation(-at.x, -at.y, -at.z));
      skin.matrixWorldNeedsUpdate = true;
      sleeve.position.copy(O.applyMatrix4(skin.matrix));
    },
    free() {
      root.removeFromParent();
      for (const g of made) g.setIndex(null), (g.attributes = {}), g.dispose();
    },
  };
}
