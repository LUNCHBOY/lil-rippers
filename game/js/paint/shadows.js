// Three shadow pictures, all taken along the sun or straight down, never from the camera, so nothing shimmers when you look around:
//   near   crisp, 34 m around the player, every frame, moved in whole texels
//   far    the rest of the town, retaken only when you have walked a while
//   over   from straight above: how close is the thing on top of me? That is the dark under a car, a bench or a shoe
// On a phone (ease.js) they are smaller, with half the depth, and take turns: near every second frame, over every fourth
import * as THREE from 'three';
import { L, NEAR_N, FAR_N, OVER_N, OVER_FAR } from './light.js';
import { EASY, clampShadow } from './ease.js';

// Seen from above a person is a head 1.7 m up, and that is no longer "close on top of" the floor: nobody would have anything dark at their feet. So in
// the picture from above everybody is pressed flat, a little over the ground they stand on. It looks straight down, that is how the shader knows
const flat = (at) => `
#include <project_vertex>
#if ${at === 'instanceMatrix' ? 'defined(USE_INSTANCING)' : 'defined(USE_SKINNING)'}
  if (viewMatrix[1].z > .9999) {
    vec4 fw = ${at === 'instanceMatrix' ? 'modelMatrix * (instanceMatrix * vec4(transformed, 1.))' : 'modelMatrix * vec4(transformed, 1.)'};
    fw.y = (${at === 'instanceMatrix' ? 'modelMatrix * instanceMatrix' : 'modelMatrix'})[3].y + .2;
    gl_Position = projectionMatrix * viewMatrix * fw;
  }
#endif`;
/** for the plain figures that stand in for a crowd (folk/shade.js): one mesh, many people */
export const crowdDepth = () => {
  const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => (s.vertexShader = s.vertexShader.replace('#include <project_vertex>', flat('instanceMatrix')));
  m.customProgramCacheKey = () => 'crowd depth';
  return m;
};
const NEAR = 17,
  FAR = 60,
  OVER = 17;
const map = (n) => {
  const t = new THREE.WebGLRenderTarget(n, n, { format: THREE.RedFormat, depthTexture: new THREE.DepthTexture(n, n, EASY ? THREE.UnsignedShortType : THREE.UnsignedIntType) }), // prettier-ignore
    d = t.depthTexture;
  d.format = THREE.DepthFormat;
  d.compareFunction = THREE.LessEqualCompare;
  d.minFilter = d.magFilter = THREE.LinearFilter;
  return t;
};
const lamp = (n, half, far) => {
  const l = new THREE.DirectionalLight(0xffffff, 0),
    s = l.shadow;
  l.castShadow = true;
  s.mapSize.set(n, n);
  s.map = map(n);
  Object.assign(s.camera, { left: -half, right: half, top: half, bottom: -half, near: 0.1, far });
  s.camera.updateProjectionMatrix();
  s.autoUpdate = false;
  l.matrixAutoUpdate = true;
  return l;
};
const SHADOW_LAYER = 1;
/** register or unregister a shadow-only proxy mesh: layer 1 renders in near/over shadow passes only, never in the main pass or far shadow */
export function shadowProxy(mesh, active) {
  if (!mesh) return;
  if (active) {
    mesh.layers.set(SHADOW_LAYER);
    mesh.visible = true;
  } else {
    mesh.layers.set(0);
    mesh.visible = false;
  }
}
const cleanStatic = new WeakMap();
function hasSkinned(o) {
  if (!o.visible || o.isLight || o.isCamera) return false;
  if (o.isSkinnedMesh) return true;
  const ch = o.children;
  for (let i = 0, n = ch.length; i < n; i++) {
    const c = ch[i];
    if (!c.visible) continue;
    if (c.isSkinnedMesh) return true;
    if (c.children.length && hasSkinned(c)) return true;
  }
  return false;
}
const R = new THREE.Vector3(),
  U = new THREE.Vector3(),
  C = new THREE.Vector3(),
  Z = new THREE.Vector3(),
  UP = new THREE.Vector3(0, 1, 0),
  _f = new Float32Array(1),
  _u = new Uint32Array(_f.buffer);
const mixU = (h, v) => Math.imul(h ^ (v >>> 0), 16777619) >>> 0;
const mixF = (h, x) => ((_f[0] = x), mixU(h, _u[0]));
const mixM = (h, e, n = 16) => {
  for (let i = 0; i < n; i++) h = mixF(h, e[i]);
  return h;
};
/** hash all visible shadow-casters; returns -1 if any visible skinned mesh casts shadows (must always redraw) */
function casterSig(o, h) {
  if (!o.visible || o.isLight || o.isCamera || o.name === 'sky') return h;
  if (o.castShadow) {
    if (o.isSkinnedMesh) return -1;
    if (o.isInstancedMesh) {
      if (o.count > 0) {
        h = mixU(mixU(h, o.id), o.count);
        h = mixM(h, o.matrixWorld.elements);
        if (o.count <= 32) h = mixM(h, o.instanceMatrix.array, o.count * 16);
        else h = mixU(h, o.instanceMatrix.version);
      }
    } else if (o.isMesh) {
      h = mixU(h, o.id);
      h = mixM(h, o.matrixWorld.elements);
    }
  }
  const ch = o.children;
  for (let i = 0, n = ch.length; i < n; i++) {
    h = casterSig(ch[i], h);
    if (h < 0) return -1;
  }
  return h;
}
export class Shadows {
  constructor(scene, maxTex) {
    const D = THREE.ShaderLib.depth; // done once: after that there is nothing left to replace
    if (!D.vertexShader.includes('vec4 fw')) D.vertexShader = D.vertexShader.replace('#include <project_vertex>', flat('modelMatrix'));
    this.scene = scene;
    this.nearN = clampShadow(NEAR_N, maxTex);
    this.farN = clampShadow(FAR_N, maxTex);
    this.overN = clampShadow(OVER_N, maxTex);
    this.sun = lamp(this.nearN, NEAR, 120);
    this.farSun = lamp(this.farN, FAR, 420);
    this.over = lamp(this.overN, OVER, OVER_FAR + 0.1);
    // near and over shadow cameras also draw layer-1 shadow-only proxies; main camera & farSun stay on layer 0
    this.sun.shadow.camera.layers.enable(SHADOW_LAYER);
    this.over.shadow.camera.layers.enable(SHADOW_LAYER);
    this.all = [this.sun, this.farSun, this.over];
    L.uNear.value = this.sun.shadow.map.depthTexture;
    L.uFar.value = this.farSun.shadow.map.depthTexture;
    L.uOver.value = this.over.shadow.map.depthTexture;
    L.uNearM.value = this.sun.shadow.matrix;
    L.uFarM.value = this.farSun.shadow.matrix;
    L.uOverM.value = this.over.shadow.matrix;
    L.uShBox.value.set((NEAR * 2) / this.nearN, (FAR * 2) / this.farN, 0, OVER * 2);
    this.n = 0;
    this.farAt = new THREE.Vector3(1e9, 0, 0);
    this.farDir = new THREE.Vector3();
    this.far = FAR;
    this.fresh = 0;
    this.nearValid = false;
    this.nearSig = 0;
    this.nearAt = new THREE.Vector3(1e9, 0, 0);
    this.nearDir = new THREE.Vector3();
    this.nearCam = new Float32Array(16);
    // people stay out of the far picture: it is kept for minutes, and they would leave their shadow behind
    const matrices = this.farSun.shadow.updateMatrices;
    this.farSun.shadow.updateMatrices = (...q) => {
      this.hide();
      matrices.apply(this.farSun.shadow, q);
    };
    const back = this.over.shadow.updateMatrices;
    this.over.shadow.updateMatrices = (...q) => {
      this.show();
      back.apply(this.over.shadow, q);
    };
    this.hidden = [];
    this.dirty = [];
  }
  beforeShadows() {}
  afterShadows() {}
  hide() {
    const ch = this.scene.children,
      walk = THREE.Object3D.prototype.updateMatrixWorld;
    for (let i = 0, n = ch.length; i < n; i++) {
      const o = ch[i];
      if (!o.visible || o.isLight || o.isCamera || o.name === 'sky') continue;
      if (o.isMesh && !o.isSkinnedMesh && !o.children.length) continue;
      const isStaticPlace = o.userData?.staticPlace || o.updateMatrixWorld !== walk;
      if (isStaticPlace && cleanStatic.get(o) === o.children.length) continue;
      if (hasSkinned(o)) this.hidden.push(o);
      else if (isStaticPlace) cleanStatic.set(o, o.children.length);
    }
    for (const o of this.hidden) o.visible = false;
  }
  /** also called after every frame, for when nothing came after the far picture */
  show() {
    for (const o of this.hidden) o.visible = true;
    this.hidden.length = 0;
  }
  /** another place: things still arrive for a moment, so the far picture is taken a few times, not on every frame */
  again() {
    this.fresh = 40;
    this.farAt.setX(1e9);
    this.nearValid = false;
  }
  /** how far round the player the far picture goes, in metres. A wide town needs more, and its outlines get as much coarser */
  reach(half = FAR) {
    this.far = half;
    Object.assign(this.farSun.shadow.camera, { left: -half, right: half, top: half, bottom: -half });
    this.farSun.shadow.camera.updateProjectionMatrix();
    L.uShBox.value.y = (half * 2) / this.farN;
    this.again();
  }
  /** put the middle of a picture on a whole texel of itself */
  aim(l, at, dir, dist, texel) {
    Z.copy(dir);
    R.crossVectors(Math.abs(Z.y) > 0.999 ? U.set(0, 0, 1) : UP, Z).normalize();
    U.crossVectors(Z, R);
    const a = Math.round(at.dot(R) / texel) * texel,
      b = Math.round(at.dot(U) / texel) * texel,
      c = Math.round(at.dot(Z));
    C.set(0, 0, 0).addScaledVector(R, a).addScaledVector(U, b).addScaledVector(Z, c);
    l.target.position.copy(C);
    l.position.copy(C).addScaledVector(Z, dist);
    l.updateMatrixWorld();
    l.target.updateMatrixWorld();
    l.shadow.needsUpdate = true;
  }
  attach() {
    for (const l of this.all) if (!l.parent) this.scene.add(l, l.target);
  }
  /** at: the player. cam: looks where the picture is needed most. Returns the array of dirty shadow lights */
  update(at, cam) {
    this.attach();
    const d = L.uSunDir.value;
    cam.getWorldDirection(R);
    const m = Math.hypot(R.x, R.z) || 1;
    this.mid ||= new THREE.Vector3();
    this.mid.set(at.x + (R.x / m) * 9, at.y, at.z + (R.z / m) * 9);
    const turn = EASY ? this.n++ % 4 : -1;
    const dirty = this.dirty;
    dirty.length = 0;
    if (!this.taken || turn < 0 || turn % 2 === 0) {
      const ce = cam.matrixWorld.elements;
      let camSame = this.nearValid;
      if (camSame)
        for (let i = 0; i < 16; i++)
          if (this.nearCam[i] !== ce[i]) {
            camSame = false;
            break;
          }
      const sig = casterSig(this.scene, 2166136261);
      const still =
        camSame &&
        sig >= 0 &&
        sig === this.nearSig &&
        this.nearAt.distanceToSquared(this.mid) < 1e-6 &&
        this.nearDir.dot(d) >= 0.999999;
      if (!still) {
        this.nearValid = sig >= 0;
        this.nearSig = sig;
        this.nearAt.copy(this.mid);
        this.nearDir.copy(d);
        this.nearCam.set(ce);
        this.aim(this.sun, this.mid, d, 60, (NEAR * 2) / this.nearN);
        dirty.push(this.sun);
      }
    }
    const late = this.fresh > 0 && this.fresh-- % 8 === 1,
      far = late || this.farAt.distanceTo(at) > 24 || this.farDir.dot(d) < 0.99999;
    // never all three in one frame: the one from above waits (every 4th frame when stationary, every 2nd when moving)
    this.overAt ||= new THREE.Vector3(1e9, 0, 0);
    const overMoved = this.overAt.distanceToSquared(this.mid) > 0.04,
      overTick = this.n++,
      above = !this.taken || (!far && (EASY ? turn === 1 : overTick % (overMoved ? 2 : 4) === 0));
    if (above) {
      this.overAt.copy(this.mid);
      this.aim(this.over, this.mid, UP, 40, (OVER * 2) / this.overN);
      dirty.push(this.over);
    }
    this.taken = true;
    if (far) {
      this.farAt.copy(at);
      this.farDir.copy(d);
      this.aim(this.farSun, at, d, 200, (this.far * 2) / this.farN);
      dirty.push(this.farSun);
    }
    return dirty;
  }
}
