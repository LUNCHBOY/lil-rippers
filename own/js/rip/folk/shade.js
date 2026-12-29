// The shadows of everybody a little further off, in one draw. A shadow of their own costs a body six more; from five metres nobody can tell
// the plain figure that casts this one. It has no colour and no depth, only a shadow.
//
//   const s = new Shade(24)   root.add(s.mesh)
//   s.begin()   s.add(x, y, z, yaw, tall, wide)   ..   s.end()        every frame
import { THREE } from '../../render.js';
import { crowdDepth } from '../../paint/shadows.js';
import * as shadows from '../../paint/shadows.js';
let ghost = null;
const M = new THREE.Matrix4(),
  P = new THREE.Vector3(),
  Q = new THREE.Quaternion(),
  S = new THREE.Vector3(),
  UP = new THREE.Vector3(0, 1, 0),
  // half as wide as it is high up: feet, legs, hips, shoulders, neck, head. As tall as 1
  LINE = [[0.02, 0], [0.09, 0.01], [0.075, 0.3], [0.105, 0.52], [0.125, 0.78], [0.05, 0.84], [0.075, 0.88], [0.075, 0.95], [0.01, 1]].map(([x, y]) => new THREE.Vector2(x, y)); // prettier-ignore
export class Shade {
  constructor(most) {
    ghost ||= new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide });
    this.mesh = new THREE.InstancedMesh(new THREE.LatheGeometry(LINE, 9), ghost, most);
    this.mesh.castShadow = true;
    this.mesh.customDepthMaterial = crowdDepth();
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.count = 0;
    this.most = most;
    this.n = 0;
    this._active = false;
  }
  begin() {
    this.n = 0;
  }
  add(x, y, z, yaw, tall, wide = tall) {
    if (this.n >= this.most) return;
    M.compose(P.set(x, y, z), Q.setFromAxisAngle(UP, yaw), S.set(wide * 1.15, tall, wide * 0.8));
    this.mesh.setMatrixAt(this.n++, M);
  }
  end() {
    this.mesh.count = this.n;
    const active = this.n > 0;
    if (active !== this._active) {
      this._active = active;
      if (shadows.shadowProxy) shadows.shadowProxy(this.mesh, active);
      else this.mesh.visible = active;
    }
    if (active) this.mesh.instanceMatrix.needsUpdate = true;
  }
  dispose() {
    if (this._active) {
      this._active = false;
      shadows.shadowProxy?.(this.mesh, false);
    }
    this.mesh.geometry.dispose();
    this.mesh.customDepthMaterial.dispose();
    this.mesh.dispose();
  }
}
