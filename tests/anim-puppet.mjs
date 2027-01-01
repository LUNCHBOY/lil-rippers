// People without a page: the game's own Actor, Walker, Person and the people round the bowl, moved in node. No picture, no browser.
//
//   import { person, walker, big, step, PEOPLE } from './anim-puppet.mjs'
//   const p = person('p06');  p.act('sit', { t: 0, seat: 0.42 });  step(p, 1 / 60)
//
// three.js is not on this computer, and nothing here draws: what is imported from it, and the few files that only make meshes, are
// replaced by hollow ones below. Everything that moves is the real thing.
import { registerHooks } from 'node:module';
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
const JS = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'game', 'js'),
  js = (f) => pathToFileURL(path.join(JS, f)).href,
  text = (s) => 'data:text/javascript,' + encodeURIComponent(s);
// every name anybody asks three.js for
const names = new Set();
for (const f of fs.readdirSync(JS, { recursive: true }))
  if (f.endsWith('.js')) for (const m of fs.readFileSync(path.join(JS, f), 'utf8').matchAll(/THREE\.([A-Za-z]\w*)/g)) names.add(m[1]); // prettier-ignore
for (const n of ['Vector3', 'Object3D', 'Group', 'Bone']) names.delete(n);
const HOLLOW = `
const any = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === 'prototype' ? t.prototype : k === 'then' ? undefined : (t[k] ??= any()), apply: () => any(), construct: () => any(), set: (t, k, v) => ((t[k] = v), true) });
export class Vector3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  setY(y) { this.y = y; return this; }
  copy(v) { return this.set(v.x, v.y, v.z); }
  clone() { return new Vector3(this.x, this.y, this.z); }
  sub(v) { return this.set(this.x - v.x, this.y - v.y, this.z - v.z); }
  add(v) { return this.set(this.x + v.x, this.y + v.y, this.z + v.z); }
  addScaledVector(v, k) { return this.set(this.x + v.x * k, this.y + v.y * k, this.z + v.z * k); }
  divideScalar(k) { return this.set(this.x / k, this.y / k, this.z / k); }
  length() { return Math.hypot(this.x, this.y, this.z); }
  multiplyScalar(k) { return this.set(this.x * k, this.y * k, this.z * k); }
  normalize() { return this.divideScalar(this.length() || 1); }
  lerp(v, k) { return this.set(this.x + (v.x - this.x) * k, this.y + (v.y - this.y) * k, this.z + (v.z - this.z) * k); }
  setFromMatrixPosition() { return this; }
}
export class Object3D {
  constructor() { this.position = new Vector3(); this.scale = any(); this.children = []; this.userData = {}; this.visible = true; this.parent = null;
    this.rotation = { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } };
    this.quaternion = { x: 0, y: 0, z: 0, w: 1, copy() { return this; }, set(x, y, z, w) { this.x = x; this.y = y; this.z = z; this.w = w; } };
    this.matrixWorld = { elements: new Float64Array(16) }; }
  add(...l) { this.children.push(...l); return this; }
  updateMatrixWorld() {} updateWorldMatrix() {} removeFromParent() {} traverse() {} worldToLocal(v) { return v; }
}
export class Group extends Object3D {}
export class Bone extends Object3D {}
`;
const THREE_ = text(HOLLOW + [...names].map((n) => `export const ${n} = any();`).join('\n').replace(/export const (SkinnedMesh|InstancedMesh|Mesh|Object3D) = any\(\);/g, 'export class $1 extends Object3D {}')), // prettier-ignore
  FAKE = {
    [js('render.js')]: `import * as THREE from ${JSON.stringify(THREE_)}; export { THREE }; export const G = {};`,
    [js('anim/whichbody.js')]: `
      import { THREE } from ${JSON.stringify(js('render.js'))};
      import { makeBones } from ${JSON.stringify(js('anim/skeleton.js'))};
      import { LOOKS, fill, sizeOf } from ${JSON.stringify(js('body/wardrobe.js'))};
      import { build } from ${JSON.stringify(js('body/rig.js'))};
      export const makeBody = (l) => {
        const look = fill(LOOKS[l.id] || l), bones = makeBones(THREE), root = new THREE.Group(), no = () => {};
        const face = { mood: 'neutral', set(n) { this.mood = n; }, look: no, blend: no, blink: no, talk: no, update: no, low: 0 };
        return { look, bones, root, face, rig: {}, size: sizeOf(look), rest: build(look)?.rest, dispose: no };
      };`,
    [js('rip/folk/wears.js')]: 'export const sew = () => {};',
    [js('rip/folk/props.js')]: 'export class Held { take(n) { this.name = n; } swap() {} palm(s, o) { return o; } cast() {} update() {} dispose() {} } export const cat = () => {};', // prettier-ignore
    [js('rip/folk/joined.js')]: 'export const ready = () => false; export class Joined {}',
    [js('rip/folk/shade.js')]: 'const no = () => {}; export class Shade { constructor() { return new Proxy(this, { get: (o, k) => (k in o ? o[k] : no) }); } }',
    [js('rip/stage/shade.js')]: 'export class Shade { on() {} dispose() {} }',
    [js('rip/stage/faces.js')]:
      'export const friendly = (l) => l; export class Face { constructor() { this.low = 0; } see() {} dispose() {} }',
    [js('rip/arena/bowl.js')]:
      `import { THREE } from ${JSON.stringify(js('render.js'))}; export const crate = () => new THREE.Mesh();`,
    [js('rip/lean.js')]: 'export const idle = (o) => o;',
  };
registerHooks({
  resolve(what, ctx, next) {
    if (what === 'three') return { url: THREE_, shortCircuit: true };
    const r = next(what, ctx);
    return FAKE[r.url] ? { url: text(FAKE[r.url]), shortCircuit: true } : r;
  },
});
// chance is the same every time
let seed = 1;
export const dice = (n) => (seed = n);
Math.random = () => {
  seed = (seed * 48271) % 2147483647;
  return seed / 2147483647;
};
const load = (f) => import(js(f));
const { Person } = await load('rip/folk/person.js'),
  { Walker } = await load('rip/roam/walker.js'),
  { BigRipper, Watcher } = await load('rip/stage/people.js'),
  { CAST } = await load('cast/index.js'),
  { NEIGHBOURS } = await load('rip/folk/neighbours.js');
export const { ACTS, HOLDS } = await load('rip/folk/acts.js'),
  { EMOTES, IDLES } = await load('anim/poses.js'),
  { C, STAND } = await load('anim/pose.js'),
  { INDEX, BONES } = await load('anim/skeleton.js'),
  M = await load('anim/math.js'),
  { DOINGS, SEATS } = await load('rip/folk/doings.js'),
  { Doing } = await load('rip/folk/doing.js'),
  { CHEERS, FRIENDS } = await load('rip/stage/cheers.js');
Object.assign(ACTS, DOINGS);
export const PEOPLE = [...CAST, ...NEIGHBOURS];
export const who = (id) => PEOPLE.find((p) => p.id === id);
const FLAT = { ground: () => 0, near: () => ({ d: 9, nx: 0, ny: 1, nz: 0 }), now: 0 };
export const person = (id) => {
  dice(id.charCodeAt(1) * 77 + id.length * 13 + 5);
  return new Person({}, who(id), FLAT);
};
export const walker = (id) => {
  dice(id.charCodeAt(1) * 91 + 7);
  const w = new Walker(who(id), FLAT);
  w.s = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0 };
  return w;
};
export const big = (id, seat = 0) => {
  dice(id.charCodeAt(1) * 31 + 3);
  const { Group, Vector3 } = Object3D_();
  void Vector3;
  return new BigRipper({ person: who(id), seat, colour: '#fff', launcher: new Group() });
};
export const watcher = (id, crouch = 0) => {
  dice(id.charCodeAt(1) * 17 + 3);
  return new Watcher({ person: who(id), x: 0, z: 1.9, crouch, colour: '#fff', likes: 0 });
};
const three = await import(THREE_),
  Object3D_ = () => three;
/** the animator inside any of them */
export const anOf = (p) => (p.actor || p.a).an;
/** one tick. o: { x z yaw vx vz look } for those who walk */
export function step(p, dt, o) {
  if (o) Object.assign(p.s, o);
  if (p.held) p.t += dt;
  if (p.draw) p.draw(dt, null);
  else if (p.s) p.update(dt, p.s, null);
}
