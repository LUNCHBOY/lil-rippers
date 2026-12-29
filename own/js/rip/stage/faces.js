// The faces round the bowl. Nobody ever looks evil. The expressions are the ones of the strips (fx/booth.js), so whoever is on a strip and
// whoever stands at the bowl are the same friendly person.
//
//   friendly(look) -> look        the same person, brows a little higher off the eyes. The look handed in is not touched
//   const f = new Face(body, look, light)     from now on this body shows only what is in SHOW, whoever asks for it: the animator does, too
//   f.see(eye)                    once a frame, eye: the camera in the world. A bent head pulls the brows down over the eyes, and the kindest face
//                                 glares: the more we look down on it, the higher the brows go, their inner ends first
//   f.dispose()
import { THREE } from '../../render.js';
import { MOODS } from '../../body/face.js';
import { INDEX } from '../../anim/skeleton.js';
import { kindly } from '../folk/faces.js';
import '../fx/booth.js'; // brings MOODS.rip...
const { min, max, abs, asin, cos, sin, sqrt } = Math,
  clamp = (v) => min(1, max(0, v));
// Close to people we see them from all sides and with the head bent, not from the best one as on a strip: brows a bit more open here, and even
const open = (m) => ({ ...m, one: 0, tilt: max(m.tilt ?? 0, 0.26), ba: max(m.ba ?? 0, 0.5), by: max(m.by ?? 0, 0.75) }),
  up = (m) => ({ ...m, tilt: m.tilt + 0.35, ba: m.ba + 0.8, by: m.by + 0.7, open: m.open > 0.3 ? max(m.open, 1.12) : m.open, low: min(m.low, 0.03) }); // prettier-ignore
for (const n of ['Dealt', 'Took', 'Cool', 'Edge', 'Saved', 'Spent', 'Lock', 'Breath', 'Call']) {
  MOODS['bowl' + n] = open(MOODS['rip' + n]);
  MOODS['bent' + n] = up(MOODS['bowl' + n]);
}
/** what is shown: how much of which. Ours first, then what the engine asks for by itself */
const SHOW = {
  joy: { Dealt: 1 },
  laugh: { Saved: 1 },
  glad: { Cool: 0.9 },
  eager: { Cool: 0.45, Dealt: 0.4 },
  effort: { Lock: 1 },
  wow: { Edge: 0.9 },
  ouch: { Took: 1 },
  aw: { Spent: 1 },
  neutral: { Cool: 0.75 },
  happy: { Cool: 1 },
  grin: { Dealt: 1 },
  smug: { Cool: 1 },
  focus: { Cool: 0.45, Dealt: 0.4 },
  wince: { Took: 1 },
  sad: { Spent: 1 },
  sleepy: { Breath: 0.8 },
  hidden: { Saved: 0.8 }, // the head hangs so low that open eyes would look up from under the hair
};
export function friendly(look) {
  const l = kindly(look),
    f = l.face;
  // heavy brows need more room
  return { ...l, face: { ...f, browY: max(f.browY ?? 0, (f.browSize ?? 1) > 1.1 ? 0.1 : -0.15) } };
}
const BLOBS = 4,
  RIM = 14,
  EYE_BALL = new THREE.Sphere(new THREE.Vector3(0, 1.47, 0.09), 0.25);
let born = 0;
export class Face {
  far = false; // somebody who watches comes here only every second picture
  /** a face is drawn anew at most every third picture, and they take turns: to draw one takes most of a millisecond */
  static each = 3;
  constructor(body, look, light) {
    const f = (this.f = body.face);
    this.body = body;
    this.much = look.face?.rest === 'deadpan' ? 0.75 : 1; // half of what the others show
    this.now = 'neutral';
    this.k = 0;
    this.low = 0; // how far we look down on the face, radians
    this.shut = false;
    this.blend = f.blend.bind(f);
    f.set = (name) => {
      name = SHOW[name] ? name : 'neutral';
      if (name !== this.now) (this.now = name), this.show();
    };
    f.blend = (o) => {
      let best,
        top = -Infinity;
      for (const k in o) if (o[k] > top) (top = o[k]), (best = k);
      f.set(best);
    };
    this.show();
    this.lights(light);
    this.n = born++;
    // drawn here and not on the way to the screen, so that the lights are always those of the same eye
    const rig = this.face.skeleton;
    this.draw = rig.before;
    rig.before = () => {};
  }
  show() {
    const o = {},
      m = SHOW[this.shut ? 'hidden' : this.now],
      k = this.k;
    for (const n in m) {
      o['bowl' + n] = m[n] * this.much * (1 - k);
      o['bent' + n] = m[n] * this.much * k;
    }
    this.blend(o);
  }
  see(eye) {
    const e = this.body.bones.list[INDEX.head].matrixWorld.elements,
      l = sqrt(e[8] * e[8] + e[9] * e[9] + e[10] * e[10]) || 1,
      x = eye.x - e[12],
      y = eye.y - e[13],
      z = eye.z - e[14],
      low = (this.low = asin(y / (sqrt(x * x + y * y + z * z) || 1)) - asin(e[9] / l)),
      k = clamp((low - 0.02) / 0.5),
      shut = low > (this.shut ? 0.55 : 0.68);
    if (shut !== this.shut) (this.shut = shut), this.show();
    // drawn anew only when it can be seen
    if (abs(k - this.k) > 0.07 || (k === 0 && this.k > 0)) (this.k = k), this.show();
    if (++this.n % (this.far ? min(2, Face.each) : Face.each) === 0) this.draw(), this.shine();
  }
  /** a big light and a small one in each eye. They sit in the corners of the drawn eye itself (the order of layout() in body/face.js) */
  lights(material) {
    const f = this.body.look.face,
      lid = f.shadow ? 48 : 0,
      eye = 803 + (f.ring ? 24 : 0) + (f.freckles ? 180 : 0) + lid + 84,
      ix = [];
    this.eyes = [eye, eye + 300 + lid]; // where the dark of the left and the right eye begins: 30 columns of 3
    for (let k = 0; k < BLOBS; k++) for (let i = 1; i < RIM - 1; i++) ix.push(k * RIM, k * RIM + i, k * RIM + i + 1);
    const g = (this.g = new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(BLOBS * RIM * 3), 3).setUsage(THREE.DynamicDrawUsage)); // prettier-ignore
    g.setIndex(ix);
    g.boundingSphere = EYE_BALL;
    this.face = this.body.root.getObjectByName('face');
    this.mesh = new THREE.Mesh(g, material);
    this.mesh.renderOrder = 2;
    this.mesh.boundingSphere = EYE_BALL;
    this.mesh.computeBoundingSphere = () => {};
    this.mesh.matrixAutoUpdate = false;
    this.seen = -1;
    this.body.bones.list[INDEX.head].add(this.mesh);
  }
  shine() {
    const at = this.face.geometry.attributes.position;
    if (this.seen === at.version) return;
    this.seen = at.version;
    const P = at.array;
    this.mesh.matrix.multiplyMatrices(this.face.skeleton.boneInverses[INDEX.head], this.face.bindMatrix);
    for (let e = 0; e < 2; e++) {
      const s = e ? -1 : 1,
        at = this.eyes[e] * 3,
        // how far the eye is open: its height in the middle against its width. A closed one has no light
        k = clamp(((P[at + 127] - P[at + 133]) / (abs(P[at + 261] - P[at]) || 1) - 0.25) / 0.3);
      this.blob(e * 2, P, this.eyes[e], 0.5 - 0.17 * s, 0.3, 0.17 * k, 0.15 * k);
      this.blob(e * 2 + 1, P, this.eyes[e], 0.5 + 0.17 * s, 0.7, 0.08 * k, 0.075 * k);
    }
    this.g.attributes.position.needsUpdate = true;
  }
  blob(k, P, at, u, v, du, dv) {
    const Q = this.g.attributes.position.array;
    for (let i = 0; i < RIM; i++) {
      const a = (i / RIM) * 6.2832,
        c = min(28.99, max(0, (u + cos(a) * du) * 29)),
        r = min(1.99, max(0, (v + sin(a) * dv) * 2)),
        c0 = c | 0,
        r0 = r | 0,
        p = (at + c0 * 3 + r0) * 3;
      for (let q = 0; q < 3; q++) {
        const top = P[p + q] + (P[p + 9 + q] - P[p + q]) * (c - c0),
          low = P[p + 3 + q] + (P[p + 12 + q] - P[p + 3 + q]) * (c - c0);
        Q[(k * RIM + i) * 3 + q] = top + (low - top) * (r - r0) + (q === 2 ? 0.0016 : 0);
      }
    }
  }
  dispose() {
    this.mesh.removeFromParent();
    this.g.dispose();
  }
}
