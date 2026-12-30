// The photo booth for faces that cut in: one person's own head, the one that kneels at the bowl, photographed in nine feelings, and a tenth
// for the card with a Riplord's name.
//
//   const b = new Booth(R)
//   b.step(list)            one small step towards having everybody in the list, [look, flip, wears?, temper?]. true: there is more to do
//   b.sheet(look, flip)     their sheet: a texture of COLS x ROWS pictures, or null. flip 1 looks to the right, -1 to the left
//   FEELS                   the feelings, in order. Each has two pictures: how it begins, and all of it. cell(feel, 0 | 1) -> [column, row]
//
// temper: a Riplord's own pictures (folk/tempers.js). Whatever is not in there is as with everybody else.
// What each of them shows is kind: read the note over the expressions before changing one.
//
// Colours are kept the way throwfx/portrait.js keeps them (root of the light, halved), so the strips can finish them like the picture.
import { THREE, G } from '../../render.js';
import { sew } from '../folk/wears.js';
import { makeBody, bodyReady } from '../../body/body.js';
import { fabricOf } from '../../body/fabrics.js';
import { MOODS } from '../../body/face.js';
import { clamp } from '../../util.js';
import { BONES, INDEX, settle } from '../../anim/skeleton.js';
export const FEELS = ['dealt', 'took', 'cool', 'edge', 'saved', 'spent', 'lock', 'call', 'sudden', 'card'];
export const COLS = 4,
  ROWS = 5,
  WIDE = 1.6; // how much wider than high a picture is
const H = 360,
  W = H * WIDE,
  HIGH = 320, // metres up, where nothing throws a shadow on them
  TALL = 0.31, // metres of a grown-up's head in the picture
  SUN = 0.12; // the sun stands behind us: the whole face is in the light
export const cell = (feel, k) => {
  const i = FEELS.indexOf(feel) * 2 + k;
  return [i % COLS, (i / COLS) | 0];
};
// Our own expressions, in the words of body/face.js. These are friends playing with toys: big open eyes, brows up or level, open happy
// mouths. No slanted brows, no narrowed eyes, no smirks, no bared teeth, not even for a joke. Every one still has another outline from
// far away: round eyes, a wink, shut and laughing; a wide open mouth, a small round one, a tongue at the corner
Object.assign(MOODS, {
  ripDealt: { open: 1.06, low: 0.12, tilt: 0.12, by: 1.05, ba: 0.22, bc: 0.55, one: 0, mw: 2.05, mc: 1.15, mo: 1.35, teeth: 0.4, tg: 0.85, skew: 0.05, mx: 0, red: 1.2 }, // prettier-ignore
  ripTook: { open: 1.1, low: 0.05, arc: -0.95, tilt: 0.2, by: 0.7, ba: 0.75, bc: 0.1, one: 0, mw: 1.45, mc: 0.1, mo: 0.95, mr: 0.75, teeth: 0.2, tg: 0.6, skew: 0.3, mx: 0.25, red: 1.3 }, // prettier-ignore
  ripCool: { open: 1.02, low: 0.1, arc: 1, tilt: 0.08, by: 0.85, ba: 0.15, bc: 0.55, one: 0, mw: 1.95, mc: 1.15, mo: 0.6, teeth: 1, tg: 0, skew: 0.12, mx: 0.05, red: 1.1 }, // prettier-ignore
  ripEdge: { open: 1.4, low: -0.2, tilt: 0.1, by: 1.75, ba: 0.75, bc: 0.5, one: 0, mw: 1.3, mc: -0.1, mo: 1.55, mr: 1, teeth: 0, tg: 0.45, skew: 0, mx: 0, red: 0.7 }, // prettier-ignore
  ripSaved: { open: 0, low: 0, arc: 1.05, tilt: 0.1, by: 0.95, ba: 0.55, bc: 0.5, one: 0, mw: 1.85, mc: 1.05, mo: 1.05, teeth: 0.45, tg: 0.7, skew: 0.1, mx: 0, red: 1.3 }, // prettier-ignore
  ripSpent: { open: 1.16, low: 0.02, tilt: 0.35, by: 1.05, ba: 1.05, bc: 0.2, one: 0, mw: 1.5, mc: 0.55, mo: 0.85, mr: 0.3, teeth: 0.4, tg: 0.5, skew: 0, mx: 0, red: 1.2 }, // prettier-ignore
  ripLock: { open: 1, low: 0.16, tilt: 0.1, by: 0.45, ba: 0.05, bc: 0.35, one: 0, mw: 1.45, mc: 0.75, mo: 0, teeth: 0, tg: 0, skew: 0.35, mx: 0.15, red: 1.3 }, // prettier-ignore
  ripBreath: { open: 0, low: 0, arc: 0.7, tilt: 0.1, by: 0.9, ba: 0.35, bc: 0.4, one: 0, mw: 0.75, mc: 0.3, mo: 0.35, mr: 1, teeth: 0, tg: 0, skew: 0, mx: 0, red: 1.2 }, // prettier-ignore
  ripAwake: { open: 1.42, low: -0.12, tilt: 0.08, by: 1.7, ba: 0.3, bc: 0.6, one: 0, mw: 2.1, mc: 1.2, mo: 1.55, teeth: 0.4, tg: 0.8, skew: 0, mx: 0, red: 1.3 }, // prettier-ignore
  ripCall: { open: 1.12, low: 0.05, tilt: 0.1, by: 1.25, ba: 0.25, bc: 0.55, one: 0, mw: 1.95, mc: 0.95, mo: 1.75, mr: 0.3, teeth: 0.3, tg: 0.85, skew: 0, mx: 0, red: 1.2 }, // prettier-ignore
});
// [moods, how shut the eyes are: 1 both, 'near' or 'far' only that one, where they look, the head: down, away, over, tongue out]
const DO = {
  dealt: [
    [{ wow: 0.7 }, 0, [0.3, 0], [0.12, 0, -0.03]],
    [{ ripDealt: 1 }, 0, [0.25, 0.1], [-0.06, 0, 0.1]],
  ],
  took: [
    [{ wow: 0.8 }, 0, [0.3, 0], [-0.04, 0, 0]],
    [{ ripTook: 1 }, 'far', [0.1, 0], [-0.04, -0.08, -0.2]],
  ],
  cool: [
    [{ happy: 0.7 }, 0, [0.1, 0], [0.1, 0, 0]],
    [{ ripCool: 1 }, 'near', [0.1, 0], [-0.05, -0.04, 0.13]],
  ],
  edge: [
    [{ wow: 0.5 }, 0, [0.2, 0.2], [0, 0, 0]],
    [{ ripEdge: 1 }, 0, [0.3, -0.25], [-0.07, 0, -0.03]],
  ],
  saved: [
    [{ ripEdge: 0.6 }, 0, [0.2, -0.3], [-0.04, 0, 0]],
    [{ ripSaved: 1 }, 1, [0, 0], [-0.05, 0.03, 0.14]],
  ],
  spent: [
    [{ wow: 0.4 }, 0, [0.2, -0.1], [0.06, 0, 0]],
    [{ ripSpent: 1 }, 0, [0.3, -0.15], [-0.08, 0, -0.1]],
  ],
  lock: [
    [{ happy: 0.6 }, 0, [0.5, 0], [0.06, 0, 0]],
    [{ ripLock: 1 }, 0, [0.5, 0], [-0.06, 0, 0.07], 1],
  ],
  // sudden death: it could be over any moment, and there is nowhere they would rather be
  sudden: [
    [{ wow: 0.9 }, 0, [0.4, 0], [0, 0, 0]],
    [{ ripAwake: 1 }, 0, [0.42, 0], [-0.07, 0, 0.05]],
  ],
  // the card with their name
  card: [
    [{ wow: 0.7 }, 0, [0.3, 0], [0.12, 0, -0.03]],
    [{ ripDealt: 1 }, 0, [0.25, 0.1], [-0.06, 0, 0.1]],
  ],
  // a shout: a deep breath, and out with it
  call: [
    [{ ripBreath: 1 }, 1, [0, 0], [-0.03, 0, -0.04]],
    [{ ripCall: 1 }, 0, [0.25, 0.05], [-0.07, 0, 0.05]],
  ],
};
// Nobody feels it the way somebody else does. By the face they have at rest
const OWN = {
  // half of what the others show, and a rare small smile
  deadpan: { dealt: { ripDealt: 0.6, ripCool: 0.15 }, took: { ripTook: 0.75 }, edge: { ripEdge: 0.7 }, saved: { ripSaved: 0.7 }, call: { ripCall: 0.75 }, sudden: { ripAwake: 0.7, ripCool: 0.1 } }, // prettier-ignore
};
const TURN = { lock: 0.62, took: 0.34, edge: 0.28, spent: 0.32, cool: 0.34, call: 0.36, sudden: 0.5 };
/** one picture of somebody: their own, or the one everybody has. What a Riplord looks like when all goes well is the face of their card */
function pose(f, k, own, temper) {
  const p = temper?.[f]?.[k] || (f === 'cool' && k && temper?.card?.[1]);
  if (p) return ((MOODS.ripOwn = p.face), { ...p, mood: { ripOwn: 1 }, turn: p.turn ?? TURN[f] ?? 0.4 });
  const [mood, shut, gaze, head, tongue] = DO[f][k];
  return { mood: (k && own[f]) || mood, shut, gaze, head, tongue, turn: TURN[f] ?? 0.4 };
}
const EYES = [0, 1.4685, 0.09];
settle(EYES, 0, 1);
EYES[1] -= BONES[INDEX.head].at[1];
/**
 * What the engine's drawn face does not have: one eye shut, a light in each open eye, and the tip of a tongue. It works on the corners of
 * the face's own strips (the order they are made in: layout() in body/face.js), so the lights sit in the eyes whatever those do
 */
class Lights {
  constructor(body) {
    const f = body.look.face,
      lid = f.shadow ? 48 : 0,
      eye = 803 + (f.ring ? 24 : 0) + (f.freckles ? 180 : 0) + lid + 84;
    this.body = body;
    this.eye = [eye, eye + 300 + lid]; // where the dark of the left and the right eye begins: 30 columns of 3
    this.mesh = body.root.getObjectByName('face');
    const g = (this.g = new THREE.BufferGeometry()),
      ix = [];
    this.n = 5; // blobs: two in each eye, one tongue
    for (let k = 0; k < this.n; k++) for (let i = 1; i < 15; i++) ix.push(k * 16, k * 16 + i, k * 16 + i + 1);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.n * 48), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.n * 48), 3));
    g.setIndex(ix);
    const c = g.attributes.color.array,
      pink = new THREE.Color('#f2566a');
    for (let i = 0; i < this.n * 16; i++) i < 64 ? c.fill(1.7, i * 3, i * 3 + 3) : c.set([pink.r * 1.5, pink.g * 1.5, pink.b * 1.5], i * 3); // prettier-ignore
    this.own = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide })); // prettier-ignore
    this.own.renderOrder = 2;
    this.own.frustumCulled = false;
    this.own.matrixAutoUpdate = false;
    this.own.matrixWorldAutoUpdate = false;
  }
  show(shut, flip, tongue) {
    const { mesh, body } = this;
    if (!mesh.visible) return;
    const one = shut === 'near' || shut === 'far',
      side = (shut === 'near' ? -1 : 1) * flip; // the shut one: + is their own left
    body.face.blink(one || shut === 1 ? 1 : 0);
    mesh.skeleton.update();
    const P = mesh.geometry.attributes.position.array;
    if (one) {
      const half = P.slice();
      body.face.blink(0);
      mesh.skeleton.update();
      for (let i = 0; i < P.length; i += 3) if (half[i] * side > 0) P.set(half.subarray(i, i + 3), i);
    }
    mesh.geometry.attributes.position.needsUpdate = true;
    // the lights: a big one towards the sun and a small one across from it
    const Q = this.g.attributes.position.array;
    Q.fill(0);
    for (let e = 0; e < 2; e++) {
      const s = e ? -1 : 1;
      if (shut === 1 || (one && s === side)) continue;
      const u = 0.5 - 0.17 * s * flip;
      this.blob(e * 2, P, this.eye[e], u, 0.3, 0.17, 0.15);
      this.blob(e * 2 + 1, P, this.eye[e], 1 - u, 0.7, 0.08, 0.075);
    }
    if (tongue) this.lick(P, Q, flip);
    this.g.attributes.position.needsUpdate = true;
    body.root.add(this.own);
    const h = INDEX.head;
    this.own.matrixWorld.multiplyMatrices(body.bones.list[h].matrixWorld, mesh.skeleton.boneInverses[h]).multiply(mesh.bindMatrix); // prettier-ignore
  }
  /** a round spot in an eye, in its own columns and rows */
  blob(k, P, at, u, v, du, dv) {
    const Q = this.g.attributes.position.array;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 6.2832,
        c = clamp((u + Math.cos(a) * du) * 29, 0, 28.99),
        r = clamp((v + Math.sin(a) * dv) * 2, 0, 1.99),
        c0 = c | 0,
        r0 = r | 0;
      for (let q = 0; q < 3; q++) {
        const p = (x, y) => P[(at + x * 3 + y) * 3 + q],
          top = p(c0, r0) + (p(c0 + 1, r0) - p(c0, r0)) * (c - c0),
          low = p(c0, r0 + 1) + (p(c0 + 1, r0 + 1) - p(c0, r0 + 1)) * (c - c0);
        Q[(k * 16 + i) * 3 + q] = top + (low - top) * (r - r0) + (q === 2 ? 0.0016 : 0);
      }
    }
  }
  /** the tip of the tongue, out at the corner of the mouth that is nearer to us */
  lick(P, Q, flip) {
    const f = this.body.look.face,
      // the line of the mouth: 26 columns of 2, after the lips, the folds and what is in the mouth
      line = this.eye[1] + 90 + 64 + 20 + 42 + (f.lips ? 66 : 0) + 60 + (f.creases ? 104 : 0) + 96 + 48 + 66 + 24,
      c = flip > 0 ? 6 : 19,
      p = (x, y, q) => P[(line + x * 2 + y) * 3 + q];
    const [x, y, z] = [0, 1, 2].map((q) => (p(c, 0, q) + p(c, 1, q)) / 2);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 6.2832,
        s = Math.sin(a);
      Q[(64 + i) * 3] = x + Math.cos(a) * 0.0105;
      Q[(64 + i) * 3 + 1] = y + (s > 0 ? s * 0.0015 : s * 0.016);
      Q[(64 + i) * 3 + 2] = z + 0.0022 - Math.abs(s) * 0.0004;
    }
  }
  dispose() {
    this.own.removeFromParent();
    this.g.dispose();
    this.own.material.dispose();
  }
}
let studio = null;
function build() {
  const scene = new THREE.Scene(),
    flat = new THREE.Scene(),
    u = { tC: { value: null }, tM: { value: null } };
  scene.add(new THREE.DirectionalLight('#fff', 2));
  const quad = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      uniforms: u,
      depthTest: false,
      depthWrite: false,
      vertexShader: 'out vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `precision highp float; in vec2 v; out vec4 o; uniform sampler2D tC,tM;
void main(){ float a=texture(tM,v).r; o=vec4(sqrt(clamp(texture(tC,v).rgb/max(a,.004)*.5,0.,1.)),a); }`,
    }),
  );
  quad.frustumCulled = false;
  flat.add(quad);
  return {
    scene,
    flat,
    u,
    cam: new THREE.PerspectiveCamera(12, WIDE, 0.1, 12),
    lens: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    mask: new THREE.MeshBasicMaterial({ color: '#fff', side: THREE.DoubleSide }),
    clear: new THREE.Color(),
  };
}
const at = new THREE.Vector3(),
  turn = new THREE.Quaternion(),
  angles = new THREE.Euler();
/** all pictures of one person, one more with every step */
function* shoot(r, look, flip, wears, temper) {
  const { scene, flat, u, cam, lens, mask, clear } = (studio ||= build()),
    rt = (type, w = W, h = H, samples = 4) =>
      new THREE.WebGLRenderTarget(w, h, { type, samples, depthBuffer: samples > 0 }),
    colour = rt(THREE.HalfFloatType),
    white = rt(THREE.UnsignedByteType),
    sheet = rt(THREE.UnsignedByteType, W * COLS, H * ROWS, 0),
    body = makeBody(look),
    by = body.bones.by,
    size = body.size * body.look.head,
    // Leave room for the Riplords' headwear and collars in the battle strip. showCollar: down to the chest, or how many metres of them. close: nothing there that needs it.
    fabric = fabricOf(look.wear?.top?.fabric),
    tall = (fabric?.showCollar ? (fabric.showCollar === true ? 0.72 : fabric.showCollar) : fabric && !fabric.close ? 0.56 : TALL) * size,
    face = Math.atan2(G.sun.value.x, G.sun.value.z) - flip * SUN,
    far = 3.2 * size,
    own = OWN[body.look.face?.rest] || {},
    lit = new Lights(body),
    rest = [by.neck, by.head].map((b) => b.quaternion.clone());
  const sewn = sew(body, wears);
  let done = false;
  try {
    sheet.texture.generateMipmaps = false;
    body.root.position.set(0, HIGH, 0);
    body.root.rotation.y = face;
    for (const f of FEELS)
      for (let k = 0; k < 2; k++) {
        yield;
        const { mood, shut, gaze, head, tongue, turn: aside } = pose(f, k, own, temper),
          [down, away, over] = head,
          from = face - flip * aside,
          old = [r.getRenderTarget(), r.getClearAlpha(), r.shadowMap.needsUpdate, r.autoClear],
          was = r.getClearColor(clear).getHex();
        by.neck.quaternion.copy(rest[0]).multiply(turn.setFromEuler(angles.set(down * 0.5, 0, 0)));
        by.head.quaternion.copy(rest[1]);
        scene.add(body.root);
        scene.updateMatrixWorld(true);
        // where the eyes are while they look straight ahead: what the head does then is seen as moving
        by.head.getWorldPosition(at);
        at.y += EYES[1] * size + tall * (fabric?.showCollar ? (fabric.showCollar === true ? -0.13 : -0.17) : 0.03);
        by.head.quaternion.multiply(turn.setFromEuler(angles.set(down * 0.6, flip * away, flip * over)));
        body.root.updateMatrixWorld(true);
        cam.fov = (Math.atan(tall / 2 / far) * 360) / Math.PI;
        cam.position.set(at.x + Math.sin(from) * far, at.y + 0.05 * far, at.z + Math.cos(from) * far);
        cam.up.set(0, 1, 0);
        cam.lookAt(at);
        cam.updateProjectionMatrix();
        body.face.blend(mood);
        body.face.look(flip * gaze[0], gaze[1]);
        lit.show(shut, flip, !!tongue);
        r.setClearColor(0, 0);
        r.shadowMap.needsUpdate = false;
        r.autoClear = false;
        for (const [t, m] of [
          [colour, null],
          [white, mask],
        ]) {
          scene.overrideMaterial = m;
          r.setRenderTarget(t);
          r.clear();
          r.render(scene, cam);
        }
        scene.overrideMaterial = null;
        u.tC.value = colour.texture;
        u.tM.value = white.texture;
        const [x, y] = cell(f, k);
        sheet.viewport.set(x * W, y * H, W, H);
        r.setRenderTarget(sheet);
        r.render(flat, lens);
        body.root.removeFromParent();
        r.setRenderTarget(old[0]);
        r.setClearColor(was, old[1]);
        r.shadowMap.needsUpdate = old[2];
        r.autoClear = old[3];
      }
    done = true;
    return sheet;
  } finally {
    for (const m of sewn) m.geometry.dispose();
    lit.dispose();
    body.dispose();
    colour.dispose();
    white.dispose();
    if (!done) sheet.dispose();
  }
}
export class Booth {
  constructor(R) {
    this.R = R;
    this.sheets = new Map();
    this.names = new WeakMap();
    this.job = null;
    this.open = false;
    bodyReady.then((ok) => (this.open = ok));
  }
  id(look, flip) {
    let n = this.names.get(look);
    if (!n) this.names.set(look, (n = JSON.stringify(look)));
    return flip + n;
  }
  step(list) {
    if (!this.open) return true;
    for (const [look, flip, wears, temper] of list) {
      const id = this.id(look, flip);
      if (this.sheets.has(id)) continue;
      if (this.job?.id !== id) {
        this.job?.it.return();
        this.job = { id, it: shoot(this.R.r, look, flip, wears, temper) };
      }
      const q = this.job.it.next();
      if (q.done) {
        this.job = null;
        this.sheets.set(id, q.value);
      }
      return true;
    }
    return false;
  }
  sheet(look, flip) {
    return (look && this.sheets.get(this.id(look, flip))?.texture) || null;
  }
  dispose() {
    this.job?.it.return();
    this.job = null;
    for (const s of this.sheets.values()) s.dispose();
    this.sheets.clear();
  }
}
