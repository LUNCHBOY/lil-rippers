// A person: one skeleton, four skinned meshes (skin, cloth, hair, face; a fifth, beard, on whoever has one) built from a look, which is plain JSON.
//
//   const b = makeBody(LOOKS.juno); scene.add(b.root);
//   b.bones.by.head.rotation.y = .3; b.face.set('happy', .8); b.face.look(.5, 0); b.set({ ...b.look, hat: { id: 'cap' } });
//
// makeBody never waits. The sculpted pieces come from data/body/people.bin (loaded once, `bodyReady`); until they are here the
// person has bones and no meshes, and everything asked of the face is remembered.
import * as THREE from 'three';
import { makeBones, BONES, INDEX } from '../anim/skeleton.js';
import { paint } from '../paint.js';
import { build, HELPERS, JOINT, level, PARTS, share } from './rig.js';
import { HEAD } from './face.js';
import { fabricOf, drawFabric } from './fabrics.js';
import { drawPrint, SIZE } from './prints.js';
import { small } from '../paint/ease.js';
import { assemble, makeFace } from './assemble.js';
import { open, unzip } from './store.js';
import { fill, sizeOf } from './wardrobe.js';

let store = null;
export const bodyReady = (async () => {
  const r = await fetch(new URL('../../data/body/people.bin', import.meta.url));
  if (!r.ok) throw new Error('people.bin: ' + r.status);
  store = open(await unzip(await r.arrayBuffer()));
  return true;
})().catch((e) => (console.warn('No people today:', e.message), false));

// ---- bones
const SHARED = BONES.map((b) => b.at),
  /** undoes the rest pose: one matrix per joint, from where the bones are at rest */
  undo = (rest) =>
    [...rest, ...HELPERS.map((h) => rest[INDEX[h.child]])].map((at) =>
      new THREE.Matrix4().makeTranslation(-at[0], -at[1], -at[2]),
    ),
  restInverse = undo(SHARED);
const q0 = new THREE.Quaternion(),
  turn = [0, 0, 0, 1, 1], // and how much of its size is left
  own = [0, 0, 0, 1],
  one = new THREE.Vector3(1, 1, 1),
  local = new THREE.Matrix4();
  /** the shared skeleton plus the half-way bones, which are worked out here from the real ones each time it is drawn */
class Rig extends THREE.Skeleton {
  constructor(bones, before) {
    const half = HELPERS.map((h) => ({
      matrixWorld: new THREE.Matrix4(),
      local: new THREE.Matrix4(),
      h,
      parent: bones.by[h.parent],
      child: bones.by[h.child],
      was: {},
    }));
    super([...bones.list, ...half], restInverse);
    this.half = half;
    this.rootBone = bones.root;
    this.before = before;
    this.dirty = true;
    this._boot = 2;
    this.managed = false;
    this.lastM = new Float32Array(16);
    this.lastM[0] = NaN;
  }
  update() {
    if (this.still && !this.behind) return;
    this.behind = false;
    this.before();
    const e = this.rootBone.matrixWorld.elements,
      lm = this.lastM;
    const moved =
      e[12] !== lm[12] ||
      e[13] !== lm[13] ||
      e[14] !== lm[14] ||
      e[0] !== lm[0] ||
      e[1] !== lm[1] ||
      e[2] !== lm[2] ||
      e[4] !== lm[4] ||
      e[5] !== lm[5] ||
      e[6] !== lm[6] ||
      e[8] !== lm[8] ||
      e[9] !== lm[9] ||
      e[10] !== lm[10];
    const full = !this.managed || this.dirty || this._boot > 0 || !this.boneTexture;
    if (!full && !moved) return;
    if (this._boot > 0) this._boot--;
    this.dirty = false;
    if (full) {
      for (let i = 0; i < this.half.length; i++) {
        const hb = this.half[i],
          { matrixWorld, local: loc, h, parent, child, was } = hb;
        turn[4] = 1;
        turn[5] = 0;
        share(turn, child.quaternion.toArray(turn), h, was);
        if (h.level) level(turn, parent.quaternion.toArray(own), h.level);
        q0.fromArray(turn);
        loc.compose(child.position, q0, one.setScalar(turn[4]));
        loc.elements[13] += turn[5];
        matrixWorld.multiplyMatrices(parent.matrixWorld, loc);
      }
    } else {
      for (let i = 0; i < this.half.length; i++) {
        const hb = this.half[i];
        hb.matrixWorld.multiplyMatrices(hb.parent.matrixWorld, hb.local);
      }
    }
    lm.set(e);
    super.update();
  }
}

// ---- materials: one each for everybody, except cloth with a drawing on it
const mats = [];
/** own: 1 for the people of a town, whose colours must be known again out of the sun too */
function materials(own = 0) {
  if (mats[own]) return mats[own];
  const turn = [JOINT.neck, JOINT.nk, JOINT.head]; // the bones that say whether a face is seen from the front or from the side
  const face = paint({ vertexColors: true, kind: 'skin', brush: 0, own, turn });
  face.side = THREE.DoubleSide;
  face.depthWrite = false; // features lie on the skin in the order they are drawn
  face.polygonOffset = true;
  face.polygonOffsetFactor = -2;
  face.polygonOffsetUnits = -4;
  return (mats[own] = {
    skin: paint({ vertexColors: true, kind: 'skin', brush: 0, own, turn }),
    cloth: paint({ vertexColors: true, kind: 'cloth', brush: 0, own, ...(own && { rim: 0 }) }),
    // every haircut has its shine drawn on already: the paint's own on top of it is ragged pale patches
    hair: paint({ vertexColors: true, kind: 'hair', brush: 0, gloss: 0, own }),
    face,
  });
}
/**
 * The shadow the skin throws comes from a head without a nose: on a face this clean a nose's own shadow reads as a stain. Chin,
 * fringe, hat and ears still throw theirs
 */
let shade = null;
function plainShadow() {
  if (shade) return shade;
  shade = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  shade.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nif (position.y > 1.475 && abs(position.x) < .05) transformed.z = min(transformed.z, .058);',
    );
  };
  shade.customProgramCacheKey = () => 'plain-face';
  return shade;
}
/** the drawing on a top, both sides on one sheet */
function art({ boxes, print: { top, look } }) {
  const fabric = fabricOf(look.top.fabric),
    [w, h] = (fabric ? [700, Math.round(fabric.height * 0.625)] : SIZE).map(small),
    c = document.createElement('canvas'),
    g = c.getContext('2d');
  c.width = w;
  c.height = h;
  g.fillStyle = '#fff';
  g.fillRect(0, 0, w, h);
  const any = fabric ? drawFabric(g, fabric, w, h) : drawPrint(top, look.top, boxes, (side, hw, hh, base) => {
    const back = side === 'back',
      cx = (back ? 0.75 : 0.25) * w,
      sx = (0.24 * w) / hw,
      sy = (0.48 * h) / hh,
      x0 = back ? w / 2 : 6;
    const inside = (color, draw) => {
      g.save();
      g.beginPath();
      g.rect(x0, 0, (back ? w : w / 2) - x0, h);
      g.clip();
      g.fillStyle = color;
      g.beginPath();
      draw();
      g.fill();
      g.restore();
    };
    inside(base, () => g.rect(x0, 0, w, h));
    return {
      poly: (color, p) =>
        inside(color, () => p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](cx + x * sx, h / 2 - y * sy))),
      disc: (color, x, y, rx, ry = rx, t = 0) =>
        inside(color, () => {
          for (let i = 0; i < 48; i++) {
            const a = (i / 48) * Math.PI * 2,
              u = Math.cos(a) * rx,
              v = Math.sin(a) * ry;
            g[i ? 'lineTo' : 'moveTo'](
              cx + (x + u * Math.cos(t) - v * Math.sin(t)) * sx,
              h / 2 - (y + u * Math.sin(t) + v * Math.cos(t)) * sy,
            );
          }
        }),
    };
  });
  if (!any) return null;
  const t = new THREE.CanvasTexture(c);
  t.flipY = false;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---- finished outfits, shared by everybody who wears exactly the same
const outfits = new Map();
const u16 = (a) => Uint16Array.from(a, (v) => Math.max(0, Math.min(1, v)) * 65535),
  ball = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.7);
function geometry(m) {
  const g = new THREE.BufferGeometry(),
    set = (n, a, size, norm) => g.setAttribute(n, new THREE.BufferAttribute(a, size, norm));
  set('position', m.P, 3);
  set('normal', m.N, 3);
  set('color', u16(m.C), 3, true);
  set('ao', m.AO, 1);
  set('skinIndex', m.J, 4);
  set('skinWeight', m.K, 4);
  if (m.UV) set('uv', m.UV, 2);
  g.setIndex(new THREE.BufferAttribute(m.F, 1));
  g.boundingSphere = ball;
  return g;
}
function wear(look) {
  // height is a scale and the face is drawn per person: neither makes a different outfit, except that the jaw shapes the head
  const key = JSON.stringify({
    ...look,
    seed: 0,
    height: 0,
    face: Object.fromEntries(
      ['shape', 'nose', 'noseSize', 'blush', 'beard', 'glasses', ...PARTS].map((k) => [k, look.face[k]]),
    ),
  });
  let o = outfits.get(key);
  if (!o) {
    const a = assemble(store, look),
      map = art(a);
    o = {
      key,
      users: 0,
      map,
      geo: { skin: geometry(a.skin), cloth: geometry(a.cloth), hair: a.hair && geometry(a.hair) },
      cloth: map ? paint({ vertexColors: true, kind: 'cloth', brush: 0, map }) : materials(look.light ? 1 : 0).cloth,
    };
    outfits.set(key, o);
  }
  o.users++;
  return o;
}
function drop(o) {
  if (!o || --o.users) return;
  outfits.delete(o.key);
  for (const k in o.geo) o.geo[k]?.dispose();
  o.map?.dispose();
  if (o.map) o.cloth.dispose();
}

/** a mesh that follows the head and changes its shape: of the drawn face, of a beard */
function onHead({ count: n, P, N, C, F }, AO) {
  const J = new Uint8Array(n * 4),
    K = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) (J[i * 4] = HEAD), (K[i * 4] = 1);
  const g = geometry({ P, N, C, AO, J, K, F });
  g.attributes.position.setUsage(THREE.DynamicDrawUsage);
  return g;
}

export function makeBody(look = {}) {
  const bones = makeBones(THREE),
    root = new THREE.Group(),
    said = { mood: ['neutral', 1], gaze: [0, 0], blink: 0, talk: 0 };
  let F = null, // the drawn face
    outfit = null,
    gone = false;
  root.name = 'person';
  root.add(bones.root);
  const rig = new Rig(bones, () => {
    if (parts.face.visible && F?.update()) {
      const attr = parts.face.geometry.attributes.position;
      if (attr.addUpdateRange && F.uploadCount) {
        const rs = attr.updateRanges;
        if (rs && rs.length > 0) {
          let lo = rs[0].start,
            hi = lo + rs[0].count;
          for (let i = 1; i < rs.length; i++) {
            const s = rs[i].start,
              e = s + rs[i].count;
            if (s < lo) lo = s;
            if (e > hi) hi = e;
          }
          for (let i = 0; i < F.uploadCount; i++) {
            const s = F.uploadRanges[i * 2],
              e = s + F.uploadRanges[i * 2 + 1];
            if (s < lo) lo = s;
            if (e > hi) hi = e;
          }
          attr.clearUpdateRanges();
          attr.addUpdateRange(lo, hi - lo);
        } else {
          for (let i = 0; i < F.uploadCount; i++)
            attr.addUpdateRange(F.uploadRanges[i * 2], F.uploadRanges[i * 2 + 1]);
        }
      }
      attr.needsUpdate = true;
      if (F.combed) {
        F.combed = false;
        parts.beard.geometry.attributes.position.needsUpdate = true;
      }
    }
  });
  rig.still = false; // the pose is the one of the picture before: all of the body moves as one piece
  rig.behind = true; // the bones have moved since the last time they were handed to the graphics card
  const plain = THREE.Object3D.prototype.updateMatrixWorld;
  // Between two poses only the place of a body changes. Then no bone is worked out again: each mesh keeps what the bones were for the
  // place it had (bindMatrixInverse), and is moved with all of it. The picture is the same to the last bit that can be seen
  root.updateMatrixWorld = function (force) {
    if (!rig.still || rig.behind) return (rig.behind = true), plain.call(this, force);
    this.updateMatrix();
    this.matrixWorldNeedsUpdate = false;
    this.parent ? this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix) : this.matrixWorld.copy(this.matrix);
    for (const c of this.children) if (c !== bones.root) c.isSkinnedMesh ? plain.call(c, true) : c.updateMatrixWorld(true);
  };
  // nothing yet, but with normals: without them three builds another, flat kind of the paint, and whoever has hair of that paint loses it
  const none = () => new THREE.Float32BufferAttribute([], 3),
    empty = new THREE.BufferGeometry().setAttribute('position', none()).setAttribute('normal', none()),
    parts = {},
    I = new THREE.Matrix4();
  for (const k of ['skin', 'cloth', 'hair', 'beard', 'face']) {
    const m = (parts[k] = new THREE.SkinnedMesh(empty, materials()[k === 'beard' ? 'hair' : k]));
    m.name = k;
    m.visible = false;
    m.castShadow = k !== 'face';
    m.receiveShadow = true;
    if (k === 'skin') m.customDepthMaterial = plainShadow();
    m.bind(rig, I);
    m.boundingSphere = ball; // three would measure every corner to find it
    root.add(m);
  }
  parts.face.renderOrder = 1;

  function drawFace(l) {
    parts.face.geometry.dispose();
    F = makeFace(store, l);
    recall();
    F.update();
    parts.face.geometry = onHead(F, new Float32Array(F.count).fill(1));
    // the beard is bent together with the mouth, so it is nobody else's either
    if (parts.beard.geometry !== empty) parts.beard.geometry.dispose();
    const w = F.whiskers;
    parts.beard.geometry = w ? onHead(w, w.AO) : empty;
    parts.beard.visible = !!w;
    parts.beard.material = materials(l.light ? 1 : 0)[w?.shade ? 'skin' : 'hair'];
  }
  function recall() {
    Array.isArray(said.mood) ? F.set(...said.mood) : F.blend(said.mood);
    F.look(...said.gaze);
    F.blink(said.blink);
    F.talk(said.talk);
  }
  const body = {
    root,
    bones,
    rig,
    look: fill(look),
    /** where each bone is at rest, [x, y, z] in the order of BONES, before scaling. Only for somebody with other proportions */
    rest: undefined,
    /** a new look, complete or partial: what is left out goes back to the look of `you` */
    set(l) {
      body.look = fill(l);
      body.size = sizeOf(body.look);
      bones.root.scale.setScalar(body.size);
      bones.by.head.scale.setScalar(body.look.head);
      const own = build(body.look),
        rest = own?.rest || SHARED;
      body.rest = own?.rest;
      BONES.forEach((b, i) => {
        const p = b.parent && rest[INDEX[b.parent]];
        bones.list[i].position.set(...rest[i].map((v, k) => v - (p ? p[k] : 0)));
      });
      rig.behind = true;
      rig.boneInverses = own ? undo(rest) : restInverse;
      rig.dirty = true;
      rig._boot = 2;
      // the face is drawn where the head is on the shared body
      for (const k of ['beard', 'face']) parts[k].bindMatrix.makeTranslation(0, -(own?.drop || 0), 0);
      if (!store || gone) return;
      const old = outfit;
      outfit = wear(body.look);
      drop(old);
      for (const k of ['skin', 'cloth', 'hair']) {
        parts[k].geometry = outfit.geo[k] || empty;
        parts[k].visible = !!outfit.geo[k];
      }
      const mat = materials(body.look.light ? 1 : 0);
      for (const k of ['skin', 'hair', 'face']) parts[k].material = mat[k];
      parts.cloth.material = outfit.cloth;
      drawFace(body.look);
      parts.face.visible = true;
    },
    face: {
      /** what is smaller than this in a face is not drawn anew (face.js, moved) */
      set rough(v) {
        if (F) F.rough = v;
      },
      set(name, amount = 1) {
        if (said.mood[0] === name && said.mood[1] === amount) return;
        said.mood = [name, amount];
        F?.set(name, amount);
      },
      /** several moods at once: { happy: .6, wow: .4 } */
      blend(o) {
        said.mood = { ...o };
        F?.blend(o);
      },
      look(x, y) {
        said.gaze[0] = x;
        said.gaze[1] = y;
        F?.look(x, y);
      },
      blink(k) {
        said.blink = k;
        F?.blink(k);
      },
      talk(k) {
        said.talk = k;
        F?.talk(k);
      },
    },
    dispose() {
      gone = true;
      drop(outfit);
      outfit = null;
      parts.face.geometry.dispose();
      if (parts.beard.geometry !== empty) parts.beard.geometry.dispose();
      rig.dispose();
      root.removeFromParent();
    },
  };
  body.set(look);
  if (!store) bodyReady.then((ok) => ok && !gone && body.set(body.look));
  return body;
}
