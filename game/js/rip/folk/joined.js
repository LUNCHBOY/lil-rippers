// One mesh for a whole person: skin, clothes, hair and hat together, on the same bones. For two things:
//   seen from further off it is the person themselves: one draw, or two while the face still moves
//   close by it is only their shadow: one draw a shadow picture, not three. It has no colour then
//
//   const j = new Joined(actor.body)       once the body is there (ready(body))
//   j.show('off' | 'shadow' | 'body' | 'all' | 'small' | 'tiny', shade)      all: with a face that no longer moves. shade: it throws a shadow
//          small, tiny: the same with far fewer triangles (30 000, 5 000, 1 500), for whoever is only as large as a thumb
import { THREE } from '../../render.js';
import { paint } from '../../paint.js';
import { BONES, INDEX } from '../../anim/skeleton.js';
const PARTS = ['skin', 'cloth', 'hair', 'beard', 'face'],
  mats = new Map(),
  ball = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.7);
let ghost = null,
  shade = null;
/** no nose in the shadow on their own face, as in body.js. Only in the shadow: pressed flat in the picture too, it folds up and looks like a stain */
function noseless() {
  if (shade) return shade;
  shade = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  shade.onBeforeCompile = (s) => {
    s.vertexShader =
      'attribute float nose;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nif (nose > .5) transformed.z = min(transformed.z, .058);');
  };
  shade.customProgramCacheKey = () => 'joined-noseless';
  return shade;
}
/** the paint of clothes for all of it: from that far nobody can tell. One for everybody without a print on their shirt */
function material(own, map) {
  const key = map || own;
  let m = mats.get(key);
  if (!m) {
    m = paint({ vertexColors: true, kind: 'cloth', brush: 0, own, side: THREE.DoubleSide, ...(own && { rim: 0 }), ...(map && { map }) }); // prettier-ignore
    mats.set(key, m);
    // A printed outfit owns its texture. Let its joined material go with the last wearer.
    map?.addEventListener('dispose', () => {
      mats.delete(key);
      m.dispose();
    });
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
/** everything as one geometry. Beard and face come last, so they can be left out: they move together for longer than the rest */
function join(body, parts) {
  const list = [],
    rest = body.rest || BONES.map((b) => b.at);
  for (const k of ['skin', 'cloth', 'hair']) if (parts[k].visible) list.push({ k, g: parts[k].geometry });
  // what is sewn onto a bone goes where that bone is at rest
  for (const b of body.bones.list)
    for (const m of b.children) if (m.isMesh) list.push({ k: 'worn', g: m.geometry, bone: INDEX[b.name], at: rest[INDEX[b.name]] }); // prettier-ignore
  const down = parts.face.bindMatrix.elements[13];
  if (parts.beard?.visible) list.push({ k: 'beard', g: parts.beard.geometry, down });
  list.push({ k: 'face', g: parts.face.geometry, down });
  let n = 0,
    t = 0;
  for (const { g } of list) (n += g.attributes.position.count), (t += g.index ? g.index.count : g.attributes.position.count); // prettier-ignore
  const P = new Float32Array(n * 3),
    N = new Float32Array(n * 3),
    C = new Uint16Array(n * 3),
    A = new Uint8Array(n),
    O = new Uint8Array(n),
    J = new Uint8Array(n * 4),
    K = new Uint8Array(n * 4),
    U = parts.cloth.material.map ? new Float32Array(n * 2) : null,
    F = new Uint32Array(t);
  let v = 0,
    f = 0,
    noFace = 0,
    bare = 0, // where the beard begins, if there is one
    skin = 0,
    face = 0;
  for (const { k, g, bone, at, down } of list) {
    const { position: p, normal: o, color: c, ao, skinIndex: j, skinWeight: w, uv } = g.attributes,
      m = p.count;
    if (k === 'beard') bare = f;
    if (k === 'face') (noFace = f), (face = v);
    for (let i = 0; i < m; i++) {
      let x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      if (k === 'skin' && y > 1.475 && Math.abs(x) < 0.05) O[v + i] = 255; // noseless()
      if (at) (x += at[0]), (y += at[1]), (z += at[2]);
      if (k === 'face') {
        // it lies on the skin, and what is drawn later lies on top
        const up = 0.002 + (0.004 * i) / m;
        x += o.getX(i) * up;
        y += o.getY(i) * up + down;
        z += o.getZ(i) * up;
      } else if (k === 'beard') y += down;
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
    if (k === 'skin') skin = v;
    f += l;
  }
  const g = new THREE.BufferGeometry(),
    set = (name, a, size, norm) => g.setAttribute(name, new THREE.BufferAttribute(a, size, norm));
  set('position', P, 3);
  set('normal', N, 3);
  set('color', C, 3, true);
  set('ao', A, 1, true);
  set('nose', O, 1, true);
  set('skinIndex', J, 4);
  set('skinWeight', K, 4, true);
  if (U) set('uv', U, 2);
  g.setIndex(new THREE.BufferAttribute(F, 1));
  g.boundingSphere = ball;
  return { g, bare: bare || noFace, noFace, all: f, skin, face };
}
/** the same skin with fewer corners: all that lie in one little cube become one of them. Nothing new is stored but the list of triangles, and
 *  the bones move it as before. size: of the cube, in metres */
function coarse({ g, skin, face }, whole) {
  let size = whole;
  const { array: F } = g.index,
    { array: P } = g.attributes.position,
    { array: N } = g.attributes.normal,
    { array: C } = g.attributes.color,
    worn = new Set(),
    n = P.length / 3,
    to = new Uint32Array(n),
    met = new Map(),
    out = [],
    cell = (v) => Math.round(v / size) + 256,
    at = (x, y, z) => (cell(x) * 512 + cell(y)) * 512 + cell(z);
  // skin under clothes and hair is left out, or it would come through where they became flatter
  for (let i = skin, p = skin * 3; i < face; i++, p += 3) worn.add(at(P[p], P[p + 1], P[p + 2]));
  const under = (i) => {
    size = whole;
    if (i >= skin) return false;
    const p = i * 3;
    for (let k = 0; k < 3; k++) if (worn.has(at(P[p] + N[p] * size * k * 0.6, P[p + 1] + N[p + 1] * size * k * 0.6, P[p + 2] + N[p + 2] * size * k * 0.6))) return true; // prettier-ignore
    return false;
  };
  for (let i = 0, p = 0; i < n; i++, p += 3) {
    // eyes, brows and a smile are small
    size = i < face ? whole : whole * 0.3;
    // front and back of a sleeve do not become one
    const side = (N[p] > 0) + 2 * (N[p + 2] > 0),
      // nor two colours: stripes stay stripes
      hue = ((C[p] >> 14) * 4 + (C[p + 1] >> 14)) * 4 + (C[p + 2] >> 14),
      key = (at(P[p], P[p + 1], P[p + 2]) * 4 + side) * 256 + hue * 4 + (i < skin ? 1 : i < face ? 0 : 2),
      one = met.get(key);
    if (one === undefined) met.set(key, (to[i] = i));
    else to[i] = one;
  }
  for (let i = 0; i < F.length; i += 3) {
    const a = to[F[i]],
      b = to[F[i + 1]],
      c = to[F[i + 2]];
    if (a !== b && b !== c && c !== a && !(under(a) && under(b) && under(c))) out.push(a, b, c);
  }
  return new THREE.BufferAttribute(new Uint32Array(out), 1);
}
import * as shadows from '../../paint/shadows.js';
export class Joined {
  constructor(body) {
    this.body = body;
    this.parts = partsOf(body);
    this.has = PARTS.filter((k) => this.parts[k].visible);
    this.worn = [];
    for (const b of body.bones.list) for (const m of b.children) if (m.isMesh) this.worn.push(m);
    const whole = join(body, this.parts),
      { g, bare, noFace, all } = whole;
    this.n = { body: bare, shadow: noFace, all };
    this.fine = g.index;
    this.rough = { small: coarse(whole, 0.026), tiny: coarse(whole, 0.058) };
    this.paint = material(body.look.light ? 1 : 0, this.parts.cloth.material.map);
    ghost ||= new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide });
    const m = (this.mesh = new THREE.SkinnedMesh(g, this.paint));
    m.name = 'joined';
    m.bind(this.parts.skin.skeleton, new THREE.Matrix4());
    m.customDepthMaterial = noseless();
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
    const rough = this.rough[how],
      far = how === 'body' || how === 'all' || !!rough;
    if (how === 'shadow') {
      if (shadows.shadowProxy) shadows.shadowProxy(m, true);
      else m.visible = true;
    } else {
      shadows.shadowProxy?.(m, false);
      m.visible = how !== 'off';
    }
    m.userData.veil = !far; // a shadow does not turn see-through with them
    m.material = far ? this.paint : ghost;
    if (m.geometry.index !== (rough || this.fine)) m.geometry.setIndex(rough || this.fine);
    m.geometry.setDrawRange(0, rough ? Infinity : (this.n[how] ?? this.n.shadow));
    for (const k of this.has) parts[k].visible = k === 'face' || k === 'beard' ? how !== 'all' && !rough : !far;
    for (const w of this.worn) w.visible = !far;
  }
  dispose() {
    shadows.shadowProxy?.(this.mesh, false);
    this.mesh.geometry.dispose();
    this.mesh.removeFromParent();
  }
}
