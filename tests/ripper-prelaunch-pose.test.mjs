import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { registerHooks } from 'node:module';

const jsDir = new URL('../game/js/', import.meta.url);
const names = new Set(['Vector2', 'Vector3', 'Vector4', 'Quaternion', 'Euler', 'Matrix4', 'Color', 'Object3D', 'Group', 'Mesh']);
for (const f of fs.readdirSync(jsDir, { recursive: true })) {
  if (!f.endsWith('.js')) continue;
  for (const [, n] of fs.readFileSync(new URL(f.replaceAll('\\', '/'), jsDir), 'utf8').matchAll(/THREE\.([A-Z]\w*)/g)) {
    names.add(n);
  }
}

const realMath = `
const any = () => new Proxy(function () {}, {
  get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? function* () {} : k === 'then' ? undefined : k === 'prototype' ? t.prototype : any(),
  apply: () => any(),
  construct: () => any(),
  set: () => true,
});
export class Vector2 {
  constructor(x = 0, y = 0) { this.x = x; this.y = y; }
  set(x, y) { this.x = x; this.y = y; return this; }
  copy(v) { this.x = v.x; this.y = v.y; return this; }
}
export class Vector3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  setScalar(s) { this.x = this.y = this.z = s; return this; }
  copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }
  add(v) { this.x += v.x; this.y += v.y; this.z += v.z; return this; }
  sub(v) { this.x -= v.x; this.y -= v.y; this.z -= v.z; return this; }
  multiply(v) { this.x *= v.x; this.y *= v.y; this.z *= v.z; return this; }
  multiplyScalar(s) { this.x *= s; this.y *= s; this.z *= s; return this; }
  length() { return Math.hypot(this.x, this.y, this.z); }
  normalize() { const l = this.length() || 1; this.x /= l; this.y /= l; this.z /= l; return this; }
  applyQuaternion(q) {
    const x = this.x, y = this.y, z = this.z;
    const qx = q.x, qy = q.y, qz = q.z, qw = q.w;
    const ix = qw * x + qy * z - qz * y;
    const iy = qw * y + qz * x - qx * z;
    const iz = qw * z + qx * y - qy * x;
    const iw = -qx * x - qy * y - qz * z;
    this.x = ix * qw + iw * -qx + iy * -qz - iz * -qy;
    this.y = iy * qw + iw * -qy + iz * -qx - ix * -qz;
    this.z = iz * qw + iw * -qz + ix * -qy - iy * -qx;
    return this;
  }
  applyMatrix4() { return this; }
  setFromMatrixPosition(m) {
    const e = m?.elements;
    this.x = e ? e[12] : 0; this.y = e ? e[13] : 0; this.z = e ? e[14] : 0;
    return this;
  }
  fromBufferAttribute() { return this; }
  clone() { return new Vector3(this.x, this.y, this.z); }
}
export class Vector4 {
  constructor(x = 0, y = 0, z = 0, w = 0) { this.x = x; this.y = y; this.z = z; this.w = w; }
  set(x, y, z, w) { this.x = x; this.y = y; this.z = z; this.w = w; return this; }
  copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; this.w = v.w; return this; }
}
export class Euler {
  constructor(x = 0, y = 0, z = 0, order = 'XYZ') { this.x = x; this.y = y; this.z = z; this.order = order; }
  set(x, y, z, order = this.order) { this.x = x; this.y = y; this.z = z; this.order = order; return this; }
}
export class Quaternion {
  constructor(x = 0, y = 0, z = 0, w = 1) { this.x = x; this.y = y; this.z = z; this.w = w; }
  identity() { this.x = 0; this.y = 0; this.z = 0; this.w = 1; return this; }
  set(x, y, z, w) { this.x = x; this.y = y; this.z = z; this.w = w; return this; }
  copy(q) { this.x = q.x; this.y = q.y; this.z = q.z; this.w = q.w; return this; }
  setFromAxisAngle(axis, angle) {
    const half = angle / 2, s = Math.sin(half);
    this.x = axis.x * s; this.y = axis.y * s; this.z = axis.z * s; this.w = Math.cos(half);
    return this;
  }
  setFromEuler(e) {
    const c1 = Math.cos(e.x / 2), c2 = Math.cos(e.y / 2), c3 = Math.cos(e.z / 2);
    const s1 = Math.sin(e.x / 2), s2 = Math.sin(e.y / 2), s3 = Math.sin(e.z / 2);
    this.x = s1 * c2 * c3 + c1 * s2 * s3;
    this.y = c1 * s2 * c3 - s1 * c2 * s3;
    this.z = c1 * c2 * s3 + s1 * s2 * c3;
    this.w = c1 * c2 * c3 - s1 * s2 * s3;
    return this;
  }
  multiply(b) {
    const qax = this.x, qay = this.y, qaz = this.z, qaw = this.w;
    const qbx = b.x, qby = b.y, qbz = b.z, qbw = b.w;
    this.x = qax * qbw + qaw * qbx + qay * qbz - qaz * qby;
    this.y = qay * qbw + qaw * qby + qaz * qbx - qax * qbz;
    this.z = qaz * qbw + qaw * qbz + qax * qby - qay * qbx;
    this.w = qaw * qbw - qax * qbx - qay * qby - qaz * qbz;
    return this;
  }
}
export class Matrix4 {
  constructor() { this.elements = [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]; }
  copy(m) { this.elements = [...m.elements]; return this; }
  invert() { return this; }
}
export class Color {
  constructor(r = 1, g = 1, b = 1) { this.r = r; this.g = g; this.b = b; }
  set() { this.r = 1; this.g = 1; this.b = 1; return this; }
  setStyle() { this.r = 1; this.g = 1; this.b = 1; return this; }
  copy(c) { this.r = c.r; this.g = c.g; this.b = c.b; return this; }
  clone() { return new Color(this.r, this.g, this.b); }
  multiplyScalar() { return this; }
  lerp() { return this; }
  convertSRGBToLinear() { return this; }
  getHexString() { return 'ffffff'; }
}
export class Object3D {
  constructor() {
    this.position = new Vector3();
    this.rotation = new Euler();
    this.quaternion = new Quaternion();
    this.scale = new Vector3(1, 1, 1);
    this.matrixWorld = new Matrix4();
    this.visible = true;
    this.children = [];
    this.parent = null;
    this.userData = {};
    this.name = '';
    this.castShadow = false;
    this.frustumCulled = true;
  }
  add(child) {
    if (child) {
      child.parent = this;
      this.children.push(child);
    }
    return this;
  }
  removeFromParent() { this.parent = null; return this; }
  updateWorldMatrix() {}
  updateMatrixWorld() {}
  traverse(fn) { fn(this); for (const c of this.children) c.traverse?.(fn); }
}
export class Group extends Object3D {}
export class Mesh extends Object3D {
  constructor(geometry, material) {
    super();
    this.isMesh = true;
    this.geometry = geometry;
    this.material = material;
  }
}
`;

const realNames = new Set(['Vector2', 'Vector3', 'Vector4', 'Quaternion', 'Euler', 'Matrix4', 'Color', 'Object3D', 'Group', 'Mesh']);
const hollow =
  realMath +
  [...names]
    .filter((n) => !realNames.has(n))
    .map(
      (n) =>
        `export const ${n} = ${
          /^[A-Z][A-Z0-9_]+$/.test(n) || /(Filter|Type|Format|Wrapping|Side|Usage|Blending|ColorSpace|Factor|Equation|Depth)$/.test(n)
            ? 0
            : 'class { constructor() { return any(); } }'
        };`,
    )
    .join('\n');

registerHooks({
  resolve(specifier, context, next) {
    if (specifier === 'three') {
      return { url: 'data:text/javascript,' + encodeURIComponent(hollow), shortCircuit: true };
    }
    return next(specifier, context);
  },
});

const nothing = () => {};
const canvas = () =>
  new Proxy(
    {},
    {
      get: (t, k) =>
        k === 'getContext'
          ? () => canvas()
          : k === 'getImageData' || k === 'createImageData'
            ? (a, b, w, h) => ({ data: new Uint8ClampedArray((w || a || 1) * (h || b || 1) * 4) })
            : (t[k] ?? (() => canvas())),
      set: (t, k, v) => ((t[k] = v), true),
    },
  );
Object.assign(globalThis, {
  addEventListener: nothing,
  removeEventListener: nothing,
  innerWidth: 1280,
  innerHeight: 720,
  location: new URL('http://localhost/'),
  localStorage: { getItem: () => null, setItem: nothing },
  matchMedia: () => ({ matches: false, addEventListener: nothing }),
  Path2D: class Path2D {},
  document: {
    createElement: canvas,
    addEventListener: nothing,
    querySelector: () => null,
    documentElement: { style: {} },
  },
});

const { RipperMesh } = await import('../game/js/rip/model/ripper.js');
const { blank } = await import('../game/js/rip/words.js');

const quatAngle = (q) => 2 * Math.acos(Math.min(1, Math.abs(q.w)));

test('RipperMesh.whole() + pre-launch pose clears steep slope, wobble, crown tilt, arms, and faces into arena', () => {
  const R = {
    cam: { matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 2, 1] } },
    ink: (c) => c,
  };
  const m = new RipperMesh(R, blank());
  m.fresh = false;

  // Simulate dirty end-of-round state: steep bowl-wall slope, dazed wobble, damage, fast spin, squash/puff.
  m.ground(1.2, -0.9, 0, 1);
  m.stand(0.1, 1, 0, true, 1);
  m.puff(0.8);
  m.land(1);
  m.pose({ angle: 1.23, spin: 0.9, tilt: 0.9, tiltX: 0.7, tiltZ: -0.6, whole: 0.2 });
  for (let i = 0; i < 12; i++) m.update(1 / 60);

  assert.ok(quatAngle(m.tilted.quaternion) > 0.3, 'dirty end-of-round ripper should be heavily tilted');
  assert.ok(m.arms.some((a) => a.visible), 'dirty off-balance ripper should have flailing arms visible');
  assert.ok(Math.abs(m.parts.crown.rotation.x) > 0.01, 'damaged ripper should have crooked crown');

  // Reset between rounds via whole().
  m.whole();
  assert.equal(m.gx, 0);
  assert.equal(m.gz, 0);
  assert.equal(m.k, -1);
  assert.equal(m.firm, 0);
  assert.equal(m.loose, 0);
  assert.equal(m.daze, 0);
  assert.equal(m.out, 0);
  assert.equal(m.outv, 0);
  assert.equal(m.near, 0);
  assert.equal(m.close, 0);
  assert.equal(m.bear, 0);
  assert.equal(m.crook, 0);
  assert.equal(m.crookv, 0);
  assert.equal(m.fallen, false);
  assert.equal(m.long, 0);
  assert.equal(m.fast, false);
  assert.equal(m.sweep.visible, false);
  assert.equal(m.parts.crown.rotation.x, 0);
  assert.equal(m.sweep.rotation.x, 0);
  assert.equal(m.parts.crown.position.y, 0);
  assert.equal(m.sweep.position.y, 0);
  assert.equal(m.sq, 0);
  assert.equal(m.sqv, 0);
  assert.equal(m.big, 0);
  assert.equal(m.toBig, 0);
  assert.deepEqual([m.body.scale.x, m.body.scale.y, m.body.scale.z], [1, 1, 1]);
  assert.equal(m.spin, 0);
  assert.equal(m.moved, false);
  assert.ok(m.arms.every((a) => a.visible === false));
  assert.ok(quatAngle(m.tilted.quaternion) < 1e-6);
  assert.equal(Math.hypot(m.tilted.position.x, m.tilted.position.y, m.tilted.position.z), 0);

  // Apply pre-launch launcher pose for Seat 1 (facing -z => Math.PI) and step a frame.
  m.ground(0, 0, 0, 0);
  m.stand();
  m.pose({ angle: Math.PI, spin: 0, tilt: 0, tiltX: 0, tiltZ: 0 });
  m.update(0.016);

  assert.ok(quatAngle(m.tilted.quaternion) < 1e-6, 'tilted.quaternion must be strictly identity (zero groundward tilt)');
  assert.equal(Math.hypot(m.tilted.position.x, m.tilted.position.y, m.tilted.position.z), 0);
  assert.equal(m.parts.crown.rotation.x, 0);
  assert.equal(m.sweep.rotation.x, 0);
  assert.equal(m.parts.crown.position.y, 0);
  assert.equal(m.sweep.position.y, 0);
  assert.ok(m.arms.every((a) => a.visible === false), 'all arms must remain hidden while hanging in launcher');
  assert.equal(m.shown, Math.PI, 'Seat 1 ripper must face straight into arena (Math.PI)');
  assert.equal(m.yaw, Math.PI, 'Seat 1 creature yaw must face straight into arena (Math.PI)');

  // Also verify Seat 0 (facing +z => 0) stays strictly upright and faces 0.
  m.ground(0, 0, 0, 0);
  m.stand();
  m.pose({ angle: 0, spin: 0, tilt: 0, tiltX: 0, tiltZ: 0 });
  m.update(0.016);

  assert.ok(quatAngle(m.tilted.quaternion) < 1e-6);
  assert.equal(Math.hypot(m.tilted.position.x, m.tilted.position.y, m.tilted.position.z), 0);
  assert.equal(m.shown, 0);
  assert.equal(m.yaw, 0);
});

test('battle.js pre-launch hung & fresh paths reset ground, stand, yaw, and people.js resets pulled & world matrix', () => {
  const battleSrc = fs.readFileSync(new URL('../game/js/rip/stage/battle.js', import.meta.url), 'utf8');
  const peopleSrc = fs.readFileSync(new URL('../game/js/rip/stage/people.js', import.meta.url), 'utf8');

  // Verify if (hung) block in battle.js
  const hungMatch = battleSrc.match(/if\s*\(hung\)\s*\{([\s\S]*?)\}\s*else\s*\{/);
  assert.ok(hungMatch, 'expected if (hung) block in battle.js');
  const hungBody = hungMatch[1];
  assert.match(hungBody, /m\.ground\(\s*0\s*,\s*0\s*,\s*0\s*,\s*0\s*\)/, 'if (hung) must clear ground slope');
  assert.match(hungBody, /m\.stand\(\s*\)/, 'if (hung) must clear stand/wobble');
  assert.match(hungBody, /angle:\s*s\.people\[i\]\.a\.yaw/, 'if (hung) must face into arena using s.people[i].a.yaw');
  assert.match(hungBody, /m\.parts\.crown\.rotation\.x\s*=\s*m\.sweep\.rotation\.x\s*=\s*0/, 'if (hung) must zero crown tilt');

  // Verify fresh(s) block in battle.js
  const freshMatch = battleSrc.match(/function\s+fresh\(s\)\s*\{([\s\S]*?)\n  \}/);
  assert.ok(freshMatch, 'expected fresh(s) function in battle.js');
  const freshBody = freshMatch[1];
  assert.match(freshBody, /m\.ground\(\s*0\s*,\s*0\s*,\s*0\s*,\s*0\s*\)/, 'fresh(s) must clear ground slope');
  assert.match(freshBody, /m\.stand\(\s*\)/, 'fresh(s) must clear stand');
  assert.match(freshBody, /s\.people\[i\]\.update\(\s*1e-4/, 'fresh(s) must refresh launcher hand pose immediately');

  // Verify BigRipper.ready() in people.js resets this.pulled = 0
  const readyMatch = peopleSrc.match(/class\s+BigRipper[\s\S]*?ready\(\)\s*\{([\s\S]*?)\n  \}/);
  assert.ok(readyMatch, 'expected BigRipper.ready() in people.js');
  assert.match(readyMatch[1], /this\.pulled\s*=\s*0/, 'BigRipper.ready() must reset this.pulled = 0');

  // Verify Somebody.move(dt) updates root world matrix before a.update(dt, this.step)
  const moveMatch = peopleSrc.match(/move\(dt\)\s*\{([\s\S]*?)\n  \}/);
  assert.ok(moveMatch, 'expected Somebody.move(dt) in people.js');
  const moveBody = moveMatch[1];
  const updateMatrixIdx = moveBody.indexOf('this.root.updateWorldMatrix(true, false)');
  const actorUpdateIdx = moveBody.indexOf('a.update(dt, this.step)');
  assert.ok(updateMatrixIdx >= 0, 'Somebody.move() must call this.root.updateWorldMatrix(true, false)');
  assert.ok(actorUpdateIdx >= 0, 'Somebody.move() must call a.update(dt, this.step)');
  assert.ok(
    updateMatrixIdx < actorUpdateIdx,
    'this.root.updateWorldMatrix(true, false) must run BEFORE a.update(dt, this.step)',
  );
});
