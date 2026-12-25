// One mesh for a whole person: skin, clothes, hair and hat together, on the same bones. For two things:
//   seen from further off it is the person themselves: one draw, or two while the face still moves
//   close by it is only their shadow: one draw a shadow picture, not three. It has no colour then
//
//   const j = new Joined(actor.body)       once the body is there (ready(body))
//   j.show('off' | 'shadow' | 'body' | 'all', shade)      all: with a face that no longer moves. shade: it throws a shadow
import { THREE } from '../../render.js';
import { paint } from '../../paint.js';
import { BONES, INDEX } from '../../anim/skeleton.js';
const PARTS = ['skin', 'cloth', 'hair', 'face'],
  mats = new Map(),
  ball = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.7);
let ghost = null;
/** the paint of clothes for all of it: from that far nobody can tell. One for everybody without a print on their shirt */
function material(own, map) {
  const key = map || own;
  let m = mats.get(key);
  if (!m) {
    m = paint({ vertexColors: true, kind: 'cloth', brush: 0, own, side: THREE.DoubleSide, ...(own && { rim: 0 }), ...(map && { map }) }); // prettier-ignore
    mats.set(key, m);
  }
  return m;
}
const partsOf = (body) => Object.fromEntries(body.root.children.filter((m) => PARTS.includes(m.name)).map((m) => [m.name, m])); // prettier-ignore
/** the paints of something new, before anybody looks: what has never been drawn stays solid when the rest of them turns see-through (veil.js) */
export function paints({ r, rt, cam, scene }, o) {
  const was = r.getRenderTarget();
  r.setRenderTarget(rt);
  try {
    r.compile(o, cam, scene);
  } catch (e) {
    console.warn('folk, paints:', e.message);
  }
  r.setRenderTarget(was);
}
export function ready(body) {
  const p = partsOf(body);
  return !!p.skin?.visible && !!p.face?.visible && p.skin.geometry.attributes.position?.count > 0;
}
/** everything as one geometry. The face comes last, so it can be left out */
function join(body, parts) {
  const list = [],
    rest = body.rest || BONES.map((b) => b.at);
  for (const k of ['skin', 'cloth', 'hair']) if (parts[k].visible) list.push({ k, g: parts[k].geometry });
  // what is sewn onto a bone goes where that bone is at rest
  for (const b of body.bones.list)
    for (const m of b.children) if (m.isMesh) list.push({ k: 'worn', g: m.geometry, bone: INDEX[b.name], at: rest[INDEX[b.name]] }); // prettier-ignore
  list.push({ k: 'face', g: parts.face.geometry, down: parts.face.bindMatrix.elements[13] });
  let n = 0,
    t = 0;
  for (const { g } of list) (n += g.attributes.position.count), (t += g.index ? g.index.count : g.attributes.position.count); // prettier-ignore
  const P = new Float32Array(n * 3),
    N = new Float32Array(n * 3),
    C = new Uint16Array(n * 3),
    A = new Uint8Array(n),
    J = new Uint8Array(n * 4),
    K = new Uint8Array(n * 4),
    U = parts.cloth.material.map ? new Float32Array(n * 2) : null,
    F = new Uint32Array(t);
  let v = 0,
    f = 0,
    noFace = 0;
  for (const { k, g, bone, at, down } of list) {
    const { position: p, normal: o, color: c, ao, skinIndex: j, skinWeight: w, uv } = g.attributes,
      m = p.count;
    if (k === 'face') noFace = f;
    for (let i = 0; i < m; i++) {
      let x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      // no nose in the shadow on their own face, as in body.js
      if (k === 'skin' && y > 1.475 && Math.abs(x) < 0.05) z = Math.min(z, 0.058);
      if (at) (x += at[0]), (y += at[1]), (z += at[2]);
      if (k === 'face') {
        // it lies on the skin, and what is drawn later lies on top
        const up = 0.002 + (0.004 * i) / m;
        x += o.getX(i) * up;
        y += o.getY(i) * up + down;
        z += o.getZ(i) * up;
      }
      const q = v + i;
      P[q * 3] = x;
      P[q * 3 + 1] = y;
      P[q * 3 + 2] = z;
      N[q * 3] = o.getX(i);
      N[q * 3 + 1] = o.getY(i);
      N[q * 3 + 2] = o.getZ(i);
      C[q * 3] = c.getX(i) * 65535;
      C[q * 3 + 1] = c.getY(i) * 65535;
      C[q * 3 + 2] = c.getZ(i) * 65535;
      A[q] = ao ? Math.min(1, ao.getX(i)) * 255 : 255;
      if (at) (J[q * 4] = bone), (K[q * 4] = 255);
      else {
        // a byte is enough for a weight, if the biggest one takes what is left over
        let sum = 0,
          big = 0;
        for (let e = 0; e < 4; e++) {
          J[q * 4 + e] = j.getComponent(i, e);
          sum += K[q * 4 + e] = Math.round(w.getComponent(i, e) * 255);
          if (K[q * 4 + e] > K[q * 4 + big]) big = e;
        }
        K[q * 4 + big] += 255 - sum;
      }
      // whatever has no drawing on it takes its colour from a white spot of the drawing
      if (U) (U[q * 2] = k === 'cloth' && uv ? uv.getX(i) : 0.002), (U[q * 2 + 1] = k === 'cloth' && uv ? uv.getY(i) : 0.5); // prettier-ignore
    }
    const l = g.index ? g.index.count : m;
    for (let i = 0; i < l; i++) F[f + i] = v + (g.index ? g.index.getX(i) : i);
    v += m;
    f += l;
  }
  const g = new THREE.BufferGeometry(),
    set = (name, a, size, norm) => g.setAttribute(name, new THREE.BufferAttribute(a, size, norm));
  set('position', P, 3);
  set('normal', N, 3);
  set('color', C, 3, true);
  set('ao', A, 1, true);
  set('skinIndex', J, 4);
  set('skinWeight', K, 4, true);
  if (U) set('uv', U, 2);
  g.setIndex(new THREE.BufferAttribute(F, 1));
  g.boundingSphere = ball;
  return { g, noFace, all: f };
}
export class Joined {
  constructor(body) {
    this.body = body;
    this.parts = partsOf(body);
    this.has = PARTS.filter((k) => this.parts[k].visible);
    this.worn = [];
    for (const b of body.bones.list) for (const m of b.children) if (m.isMesh) this.worn.push(m);
    const { g, noFace, all } = join(body, this.parts);
    this.n = [noFace, all];
    this.paint = material(body.look.light ? 1 : 0, this.parts.cloth.material.map);
    ghost ||= new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide });
    const m = (this.mesh = new THREE.SkinnedMesh(g, this.paint));
    m.name = 'joined';
    m.bind(this.parts.skin.skeleton, new THREE.Matrix4());
    m.boundingSphere = ball;
    m.computeBoundingSphere = () => {};
    m.receiveShadow = true;
    m.visible = false;
    body.root.add(m);
    this.now = 'off';
    // from now on the parts themselves throw no shadow
    for (const k of this.has) this.parts[k].castShadow = false;
    for (const w of this.worn) w.castShadow = false;
  }
  /** f is called once with each of its two materials in place: to have them ready before they are needed */
  each(f) {
    const m = this.mesh,
      was = m.material;
    for (m.material of [this.paint, ghost]) f();
    m.material = was;
  }
  show(how, shade) {
    const { mesh: m, parts } = this;
    m.castShadow = shade;
    if (how === this.now) return;
    this.now = how;
    const far = how === 'body' || how === 'all';
    m.visible = how !== 'off';
    m.userData.veil = !far; // a shadow does not turn see-through with them
    m.material = far ? this.paint : ghost;
    m.geometry.setDrawRange(0, this.n[how === 'all' ? 1 : 0]);
    for (const k of this.has) parts[k].visible = k === 'face' ? how !== 'all' : !far;
    for (const w of this.worn) w.visible = !far;
  }
  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.removeFromParent();
  }
}
