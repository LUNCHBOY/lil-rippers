// What throws the shadow of a friend at the bowl. A body has 27 000 triangles, and the light takes up to two pictures of every one of them, every
// frame, for a soft dark shape on the floor. So a plain figure of tubes on the same bones does that: 500 triangles, one call.
//   const s = new Shade(body, look)    the body itself throws no shadow any more.   s.on(false): it does again.   s.dispose()
import { THREE } from '../../render.js';
import { BONES, INDEX } from '../../anim/skeleton.js';
import * as shadows from '../../paint/shadows.js';
let ghost = null;
const BALL = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.7);
const { cos, sin, PI } = Math,
  SIDES = 8,
  // each ring: [bone it goes with, dx, dy, dz from where that bone rests, how wide, how deep]
  trunk = [['hips', 0, -0.09, 0, 0.13, 0.1], ['hips', 0, 0, 0, 0.155, 0.115], ['spine', 0, 0.04, 0, 0.14, 0.105], ['chest', 0, 0.09, 0, 0.16, 0.11], ['chest', 0, 0.16, 0, 0.1, 0.08], ['neck', 0, 0.03, 0, 0.045, 0.045]], // prettier-ignore
  head = [['head', 0, 0.0, 0, 0.06, 0.07], ['head', 0, 0.05, 0, 0.115, 0.125], ['head', 0, 0.12, 0, 0.135, 0.145], ['head', 0, 0.2, 0, 0.12, 0.13], ['head', 0, 0.26, 0, 0.05, 0.06]], // prettier-ignore
  leg = (s) => [
    ['thigh' + s, 0, 0.02, 0, 0.09, 0.09],
    ['shin' + s, 0, 0, 0, 0.075, 0.075],
    ['foot' + s, 0, 0.02, 0, 0.09, 0.09],
  ],
  foot = (s) => [['foot' + s, 0, -0.03, -0.05, 0.045, 0.04], ['foot' + s, 0, -0.03, 0.04, 0.05, 0.045], ['toe' + s, 0, 0, 0.06, 0.035, 0.025]], // prettier-ignore
  arm = (s) => [['uparm' + s, 0, 0, 0, 0.062, 0.062], ['forearm' + s, 0, 0, 0, 0.055, 0.055], ['hand' + s, 0, 0, 0, 0.036, 0.036], ['fing1' + s, 0, 0, 0, 0.044, 0.03], ['fing2' + s, 0, 0, 0, 0.025, 0.02]], // prettier-ignore
  TUBES = [trunk, head, leg('L'), leg('R'), foot('L'), foot('R'), arm('L'), arm('R')];
const D = new THREE.Vector3(),
  A = new THREE.Vector3(),
  B = new THREE.Vector3(),
  Z = new THREE.Vector3(0, 0, 1),
  Y = new THREE.Vector3(0, 1, 0);
export class Shade {
  constructor(body, look) {
    const rest = body.rest || BONES.map((b) => b.at),
      fat = 1 + 0.3 * (look.body?.weight || 0),
      p = [],
      bone = [],
      ix = [];
    for (const t of TUBES) {
      const at = t.map(([n, x, y, z]) => new THREE.Vector3(...rest[INDEX[n]]).add(A.set(x, y, z))),
        first = p.length / 3,
        k = t === head ? 1 : fat;
      t.forEach(([n, , , , wide, deep], i) => {
        // the ring stands across the way the tube goes
        D.subVectors(at[Math.min(i + 1, at.length - 1)], at[Math.max(i - 1, 0)]).normalize();
        A.crossVectors(Math.abs(D.z) > 0.8 ? Y : Z, D).normalize();
        B.crossVectors(D, A);
        for (let j = 0; j < SIDES; j++) {
          const a = (j / SIDES) * 2 * PI,
            c = cos(a) * wide * k,
            d = sin(a) * deep * k;
          p.push(at[i].x + A.x * c + B.x * d, at[i].y + A.y * c + B.y * d, at[i].z + A.z * c + B.z * d);
          bone.push(INDEX[n]);
          const v = first + i * SIDES + j,
            w = first + i * SIDES + ((j + 1) % SIDES);
          if (i) ix.push(v - SIDES, w - SIDES, w, v - SIDES, w, v);
          if (j > 1 && (i === 0 || i === t.length - 1)) ix.push(first + i * SIDES, v - 1, v);
        }
      });
    }
    const n = bone.length,
      J = new Uint8Array(n * 4),
      W = new Float32Array(n * 4),
      g = (this.g = new THREE.BufferGeometry());
    bone.forEach((b, i) => ((J[i * 4] = b), (W[i * 4] = 1)));
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(J, 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4));
    g.setIndex(ix);
    g.boundingSphere = BALL;
    this.parts = body.root.children.filter((m) => m.isSkinnedMesh);
    // in the picture itself there is nothing to see of it (shadowProxy keeps it hidden in the main pass)
    ghost ||= new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide });
    this.mesh = new THREE.SkinnedMesh(g, ghost);
    this.mesh.name = 'shade';
    this.mesh.bind(this.parts[0].skeleton, new THREE.Matrix4());
    this.mesh.boundingSphere = BALL;
    this.mesh.computeBoundingSphere = () => {};
    this.mesh.castShadow = true;
    body.root.add(this.mesh);
    this.on(true);
  }
  on(yes) {
    const active = !!yes;
    if (shadows.shadowProxy) shadows.shadowProxy(this.mesh, active);
    else this.mesh.visible = active;
    for (const m of this.parts) m.castShadow = !active && m.name !== 'face';
  }
  dispose() {
    shadows.shadowProxy?.(this.mesh, false);
    this.mesh.removeFromParent();
    this.g.dispose();
  }
}
