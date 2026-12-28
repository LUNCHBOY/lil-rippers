// What people in the alley have in their hands. Small painted things, one mesh each.
//
//   const h = new Held(R, person)        person: see person.js
//   h.take('broom' | null)               made the first time it is needed
//   h.update(dt, t)                      after the body has its pose. Puts the thing where the hands are
//   h.dispose()
import { THREE } from '../../render.js';
import { Build } from '../shop/kit.js';
import { RipperMesh, part } from '../model/ripper.js';
import { TOSS, PUSH } from './acts.js';
import { paints } from './joined.js';
import { DOING_THINGS } from './doings-held.js';
const { sin, cos, max, min, exp, floor, PI } = Math,
  R = new THREE.Vector3(),
  L = new THREE.Vector3(),
  A = new THREE.Vector3(),
  B = new THREE.Vector3(),
  UP = new THREE.Vector3(0, 1, 0),
  WOOD = '#c98a5c',
  DARK = '#3b3040',
  CREAM = '#fff1d6';
/** the thing hangs between two points: its own +y goes from a to b */
function between(m, a, b) {
  A.subVectors(b, a);
  m.position.copy(a);
  m.quaternion.setFromUnitVectors(UP, A.normalize());
}
/** it stays level whatever the hand does, and faces the way they face */
function level(m, at, yaw, up = 0, ahead = 0) {
  m.position.set(at.x + sin(yaw) * ahead, at.y + up, at.z + cos(yaw) * ahead);
  m.rotation.set(0, yaw, 0);
}
/** a Bone where a palm is, level, facing the way they face, tipped by x (forward) and z */
function lies(b, at, yaw, up, ahead, x = 0, z = 0) {
  b.position.set(at.x + sin(yaw) * ahead, at.y + up, at.z + cos(yaw) * ahead);
  b.rotation.set(x, yaw, z, 'YXZ');
}
// make(b): what it is made of. two(b1, b2): a piece for each hand. set(m, h, t): where it is
const THINGS = {
  // a small stuffed cake in paper
  cake: {
    make: (b) => b.cyl(0.046, 0.05, 0.034, '#e9a24c', [0, 0.012, 0], { n: 18 }).cyl(0.047, 0.047, 0.01, '#c9772f', [0, 0.034, 0], { n: 18 }).box([0.085, 0.055, 0.012], CREAM, [0, -0.012, 0.036], { rot: [-0.2, 0, 0] }).box([0.085, 0.055, 0.012], CREAM, [0, -0.012, -0.036], { rot: [0.2, 0, 0] }), // prettier-ignore
    // always on the inside of the hand: lying on it, and between hand and mouth for a bite
    set: (m, h) => {
      level(m, h.R, h.yaw);
      m.position.addScaledVector(h.n, 0.042);
    },
  },
  // the pad lies on the left arm, the pencil is in the right hand
  pad: {
    two: (a, b) => {
      a.box([0.2, 0.012, 0.27], '#2b4fd8', [0, 0, 0]).box([0.185, 0.012, 0.25], CREAM, [0, 0.007, 0]).rope([[-0.05, 0.015, 0.05], [0.01, 0.015, -0.03], [0.05, 0.015, 0.06], [0.03, 0.015, 0.09], [-0.05, 0.015, 0.05]], 0.0028, '#1e1b45', { m: 4, n: 14 }); // prettier-ignore
      b.cyl(0.0055, 0.0055, 0.12, '#ffd34e', [0, 0.035, 0], { n: 7 }).cyl(0.0055, 0.001, 0.02, CREAM, [0, -0.035, 0], { rot: [0, 0, 0], n: 7 }); // prettier-ignore
    },
    set: (m, h) => {
      const [a, b] = m.userData.bones,
        s = h.m;
      // under the pencil, in the crook of the arm
      A.copy(h.L);
      A.x -= cos(h.yaw) * 0.055 * s;
      A.z += sin(h.yaw) * 0.055 * s;
      lies(a, A, h.yaw, 0.025, 0.045, 0.32);
      lies(b, h.R, h.yaw, 0.01, 0.025, -0.35, -0.3 * s);
    },
  },
  // the bowl stands on the left hand, the chopsticks go to the mouth
  noodles: {
    two: (a, b) => {
      a.lathe([[0.03, 0], [0.036, 0.012], [0.075, 0.05], [0.084, 0.08], [0.077, 0.08], [0.066, 0.055], [0.0, 0.045]], '#d8472f', [0, 0, 0], { n: 22 }).cyl(0.074, 0.074, 0.008, '#f3cf7a', [0, 0.064, 0], { n: 18 }).cyl(0.02, 0.02, 0.01, '#fff6ee', [0.025, 0.07, 0.01], { n: 12 }); // prettier-ignore
      for (const s of [-1, 1])
        b.cyl(0.0045, 0.003, 0.21, WOOD, [s * 0.007, 0.02, 0.03], { rot: [1.95, 0, s * 0.05], n: 6 });
      b.rope(
        [
          [0, -0.012, 0.115],
          [0.012, -0.05, 0.12],
          [-0.006, -0.085, 0.118],
        ],
        0.007,
        '#f3cf7a',
        { m: 5, n: 8 },
      );
    },
    set: (m, h) => {
      const [a, b] = m.userData.bones;
      lies(a, h.L, h.yaw, 0.012, 0.03);
      lies(b, h.R, h.yaw, 0.01, 0.01);
    },
  },
  ladle: {
    make: (b) =>
      b.cyl(0.008, 0.008, 0.26, WOOD, [0, -0.11, 0], { n: 8 }).ball(0.036, '#8f8aa0', [0, -0.25, 0.016], { n: 12 }),
    // hangs into the pot, and goes level to the mouth when the hand is up there
    set: (m, h) => {
      const k = min(1, max(0, (h.R.y - h.y) / h.size - 1.12) * 5.5);
      level(m, h.R, h.yaw, 0.02 * (1 - k), 0.02);
      m.rotation.set(-0.45 * (1 - k), h.yaw, 1.75 * k * h.m, 'YXZ');
    },
  },
  cloth: {
    make: (b) => b.box([0.12, 0.02, 0.1], '#ffd34e', [0, -0.01, 0], { r: 0.008 }),
    set: (m, h) => level(m, h.R, h.yaw, -0.02, 0.03),
  },
  // two thin irons to turn the cakes, one in each hand
  irons: {
    two: (...l) => l.forEach((b) => b.cyl(0.011, 0.011, 0.1, WOOD, [0, 0, 0], { rot: [PI / 2, 0, 0], n: 8 }).cyl(0.004, 0.002, 0.19, '#c9c4d2', [0, 0, 0.14], { rot: [PI / 2, 0, 0], n: 6 })), // prettier-ignore
    set: (m, h) => {
      const bones = m.userData.bones;
      for (let i = 0; i < bones.length; i++) {
        const at = i ? h.R : h.L;
        // up by the face they point up, and never at it
        lies(bones[i], at, h.yaw, 0.005, 0.02, 0.55 - 1.9 * min(1, max(0, (at.y - h.y) / h.size - 1.25) * 4), (i ? -0.2 : 0.2) * h.m); // prettier-ignore
      }
    },
  },
  // a broom of twigs: from the upper hand past the lower one to the ground
  broom: {
    make: (b) => b.cyl(0.013, 0.013, 1.03, WOOD, [0, 0.685, 0], { n: 8 }).cyl(0.02, 0.026, 0.1, '#d8472f', [0, 1.14, 0], { n: 10 }).cyl(0.026, 0.1, 0.36, '#c99b4c', [0, 1.36, 0], { n: 10, s: [1, 1, 0.55] }), // prettier-ignore
    // both hands are on the pole, so it is where they are. Its lower end is always on the ground
    set: (m, h) => {
      B.subVectors(h.R, h.L);
      if (B.y > -0.05) B.y = -0.05;
      B.normalize();
      const k = (h.R.y - h.y - 0.02) / -B.y;
      B.multiplyScalar(min(k, 1.5)).add(h.R);
      // held upright for a rest it would end far out: no further than a step ahead
      const x = B.x - h.x,
        z = B.z - h.z,
        far = Math.hypot(x, z);
      if (far > 0.85 * h.size) (B.x = h.x + (x / far) * 0.85 * h.size), (B.z = h.z + (z / far) * 0.85 * h.size);
      B.y = h.y + 0.02;
      A.subVectors(h.L, B).normalize();
      R.copy(B).addScaledVector(A, 1.54 * h.size);
      between(m, R, B);
      m.scale.setScalar(h.size);
    },
  },
  can: {
    make: (b) => b.cyl(0.085, 0.075, 0.17, '#2f9e8f', [0, -0.2, 0], { n: 18 }).cyl(0.087, 0.087, 0.014, '#1f7f74', [0, -0.12, 0], { n: 18 }).ring(0.075, 0.009, '#1f7f74', [0, -0.1, 0], { arc: PI }).cyl(0.018, 0.011, 0.2, '#2f9e8f', [0, -0.17, 0.15], { rot: [0.95, 0, 0], n: 10 }).cyl(0.014, 0.036, 0.03, '#ffd34e', [0, -0.108, 0.24], { rot: [0.95, 0, 0], n: 12 }), // prettier-ignore
    set: (m, h) => {
      level(m, h.R, h.yaw, 0.0, 0);
      m.rotation.set(0.05 + 0.62 * h.tip, h.yaw, 0, 'YXZ');
    },
  },
  cane: {
    make: (b) => b.cyl(0.012, 0.014, 1, '#e8b67c', [0, 0.5, 0], { n: 8 }).rope([[0, 0.98, -0.03], [0, 1.02, 0], [0, 1.0, 0.045]], 0.017, '#8a5636', { m: 8, n: 10 }).cyl(0.018, 0.018, 0.03, DARK, [0, 0.015, 0], { n: 8 }), // prettier-ignore
    set: (m, h) => {
      R.lerpVectors(h.L, h.R, 0.5);
      // it stands a step to one side and ahead, clear of the legs
      B.set(R.x + sin(h.yaw) * 0.16 - cos(h.yaw) * 0.2 * h.m, h.y, R.z + cos(h.yaw) * 0.16 + sin(h.yaw) * 0.2 * h.m);
      between(m, B, R);
      m.scale.y = R.distanceTo(B) / 0.97;
    },
  },
  // the wheel stands between their knees, edge on, so that you see who mends it. A push of the hand turns it, and it runs out by itself
  wheel: {
    make: (b) => {
      b.ring(0.29, 0.02, DARK, [0, 0, 0], { n: 36 }).ring(0.262, 0.01, '#c9c4d2', [0, 0, 0], { n: 36, m: 6 }).cyl(0.026, 0.026, 0.09, '#c9c4d2', [0, 0, 0], { rot: [PI / 2, 0, 0], n: 12 }); // prettier-ignore
      for (let i = 0; i < 12; i++) b.cyl(0.0032, 0.0032, 0.25, '#e8e2ea', [cos((i * PI) / 6) * 0.137, sin((i * PI) / 6) * 0.137, 0], { rot: [0, 0, (i * PI) / 6 - PI / 2], n: 4 }); // prettier-ignore
      b.box([0.05, 0.028, 0.012], '#ffd34e', [0.2, 0.05, 0.004]);
      return b;
    },
    set: (m, h, t) => {
      const z = 0.5 - h.back,
        n = floor(t / PUSH.all),
        u = t - n * PUSH.all;
      let a = n * PUSH.at.length * 9;
      for (const at of PUSH.at) {
        const v = u - at,
          k = max(0, min(1, (v + 0.33) / 0.38));
        a += 0.8 * k * k * (3 - 2 * k) + (v > 0 ? 8.2 * (1 - exp(-1.3 * v)) : 0);
      }
      m.position.set(h.x + sin(h.yaw) * z, h.y + 0.33, h.z + cos(h.yaw) * z);
      m.rotation.set(0, h.yaw - PI / 2, -a, 'YXZ');
    },
  },
};
Object.assign(THINGS, DOING_THINGS);
export class Held {
  constructor(R3, person) {
    this.R3 = R3;
    this.p = person;
    this.made = {};
    this.name = null;
    this.now = null;
    this.h = {
      R: new THREE.Vector3(),
      L: new THREE.Vector3(),
      n: new THREE.Vector3(), // where the palm of R looks
      yaw: 0,
      x: 0,
      y: 0,
      z: 0,
      m: 1,
      size: 1,
      back: 0.45,
      tip: 0,
    };
    this.k = 0; // 0..1: how much of it is there. Things grow into a hand and shrink out of it
    this._toyPose = { angle: 0, spin: 1, tilt: 0.05, tiltX: 0, tiltZ: 0 };
  }
  take(name) {
    if (name === this.name) return;
    this.name = name;
    if (!this.now) this.swap();
  }
  swap() {
    if (this.now) this.now.visible = false;
    this.shown = this.name;
    this.now = this.name ? (this.made[this.name] ||= this.make(this.name)) : null;
    this.k = 0;
    if (this.now) this.now.visible = true;
  }
  make(name) {
    let g;
    if (name === 'ripper') {
      const m = new RipperMesh(this.R3, this.p.toy);
      g = m.root;
      g.userData.toy = m;
    } else if (name === 'cord') {
      g = new THREE.Group();
      const m = part(this.R3, 'cord', this.p.cord || 'string');
      g.add(m);
      g.userData.dispose = m.userData.dispose;
    } else {
      const T = THINGS[name],
        b = new Build();
      if (T.two) {
        const c = new Build(),
          bones = [new THREE.Bone(), new THREE.Bone()];
        T.two(b, c);
        g = oneOf(bones, [b.mesh({ brush: 0.4 }), c.mesh({ brush: 0.4 })]);
        g.frustumCulled = false; // its pieces go where the hands go
        g.userData.bones = bones;
      } else {
        T.make(b);
        g = b.mesh({ brush: 0.4 });
      }
    }
    this.p.root.add(g);
    paints(this.R3, g);
    return g;
  }
  /** only what is right before you throws a shadow of its own */
  cast(on) {
    if (!this.now || this.now.userData.casts === on) return;
    this.now.userData.casts = on;
    this.now.traverse((m) => m.isMesh && (m.castShadow = on));
  }
  /** the middle of a palm */
  palm(side, out) {
    const B0 = this.p.actor.B,
      a = B0['hand' + side],
      b = B0['fing1' + side];
    a.updateWorldMatrix(true, false);
    out.setFromMatrixPosition(a.matrixWorld);
    if (b) {
      b.updateWorldMatrix(false, false);
      out.lerp(A.setFromMatrixPosition(b.matrixWorld), 0.75);
    }
  }
  update(dt, t) {
    // a hand that lets go of one thing takes the next one a moment later
    if (this.now && this.shown !== this.name && (this.k -= dt * 7) <= 0) this.swap();
    else if (this.shown === this.name) this.k = min(1, this.k + dt * 4);
    const g = this.now;
    if (!g) return;
    const { h, p } = this,
      m = p.actor.an.fit.m;
    this.palm(m < 0 ? 'L' : 'R', h.R);
    this.palm(m < 0 ? 'R' : 'L', h.L);
    const i = m < 0 ? 0 : 1;
    h.n.fromArray(p.actor.an.rig.arms[i].palm).transformDirection(p.actor.B[i ? 'handR' : 'handL'].matrixWorld);
    h.yaw = p.s.yaw;
    h.x = p.s.x;
    h.y = p.s.y;
    h.z = p.s.z;
    h.m = m;
    h.size = p.actor.body.size;
    h.back = p.back;
    h.tip = p.tip || 0;
    g.scale.setScalar(1);
    if (this.shown === 'ripper') {
      // round and round on the palm, up into the air and back
      const u = ((((t - TOSS.at) % TOSS.all) + TOSS.all) % TOSS.all) / TOSS.up,
        up = u < 1 ? 4 * u * (1 - u) : 0;
      g.position.set(h.R.x + sin(h.yaw) * 0.02, h.R.y + 0.03 + up * 0.34, h.R.z + cos(h.yaw) * 0.02);
      g.scale.setScalar(0.5);
      const toy = g.userData.toy,
        tp = this._toyPose;
      tp.angle = t * 19;
      tp.tiltX = sin(t * 3) * 0.05;
      tp.tiltZ = cos(t * 3) * 0.05;
      toy.pose(tp);
      toy.mood('happy');
      toy.update(dt);
    } else if (this.shown === 'cord') {
      level(g, h.L, h.yaw, 0.01, 0.04);
      g.scale.setScalar(0.62);
    } else {
      THINGS[this.shown].set(g, h, t);
    }
    if (this.k < 1) {
      const k = max(0.02, this.k * this.k * (3 - 2 * this.k));
      if (g.userData.bones) for (const b of g.userData.bones) b.scale.setScalar(k);
      else g.scale.multiplyScalar(k);
      this.small = true;
    } else if (this.small) {
      this.small = false;
      if (g.userData.bones) for (const b of g.userData.bones) b.scale.setScalar(1);
    }
  }
  dispose() {
    for (const k in this.made) {
      const g = this.made[k];
      g.removeFromParent();
      if (g.userData.bones) g.skeleton.dispose();
      if (g.userData.toy) g.userData.toy.dispose();
      else if (g.userData.dispose) g.userData.dispose();
      else g.geometry?.dispose();
    }
    this.made = {};
    this.now = null;
  }
}
/** pieces that each move with a bone of their own, as one mesh: one draw */
function oneOf(bones, meshes) {
  const P = {},
    F = [];
  let n = 0;
  meshes.forEach(({ geometry: g }, k) => {
    const m = g.attributes.position.count;
    for (const name in g.attributes) {
      const a = g.attributes[name];
      P[name] ||= { size: a.itemSize, v: [] };
      for (let i = 0; i < m; i++) for (let c = 0; c < a.itemSize; c++) P[name].v.push(a.getComponent(i, c));
    }
    P.skinIndex ||= { size: 4, v: [] };
    P.skinWeight ||= { size: 4, v: [] };
    for (let i = 0; i < m; i++) P.skinIndex.v.push(k, 0, 0, 0), P.skinWeight.v.push(1, 0, 0, 0);
    for (let i = 0; i < (g.index ? g.index.count : m); i++) F.push(n + (g.index ? g.index.getX(i) : i));
    n += m;
    g.dispose();
  });
  const g = new THREE.BufferGeometry();
  for (const name in P)
    g.setAttribute(name, name === 'skinIndex' ? new THREE.Uint16BufferAttribute(P[name].v, 4) : new THREE.Float32BufferAttribute(P[name].v, P[name].size)); // prettier-ignore
  g.setIndex(F);
  const m = new THREE.SkinnedMesh(g, meshes[0].material),
    I = new THREE.Matrix4();
  m.add(...bones);
  // the pieces are made round their own bone: nothing to undo
  m.bind(
    new THREE.Skeleton(
      bones,
      bones.map(() => new THREE.Matrix4()),
    ),
    I,
  );
  m.castShadow = m.receiveShadow = true;
  m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.15, 0), 0.5);
  m.computeBoundingSphere = () => {};
  return m;
}
/** the alley's cat: grey and white, sits on the ground or trots. m.legs(k, t, d): k 0 sits, 1 runs, d metres on the way */
export function cat() {
  const root = new THREE.Group(),
    G = '#8a8496',
    W = '#fff1d6',
    body = new THREE.Bone(),
    head = new THREE.Bone(),
    trunk = new Build()
      .ball(0.085, G, [0, 0, -0.02], { s: [0.86, 0.92, 1.5], n: 16 })
      .ball(0.06, W, [0, -0.02, 0.075], { s: [0.9, 0.95, 0.8], n: 12 })
      .rope(
        [
          [0, 0.02, -0.13],
          [0, 0.07, -0.21],
          [0.01, 0.16, -0.23],
          [0.02, 0.22, -0.19],
        ],
        0.015,
        G,
        { m: 7 },
      ) // prettier-ignore
      .mesh({ brush: 0.4 }),
    face = new Build()
      .ball(0.066, G, [0, 0, 0], { s: [1.1, 0.95, 0.95], n: 16 })
      .ball(0.034, W, [0, -0.02, 0.043], { s: [1.1, 0.75, 0.9], n: 12 })
      .cyl(0.026, 0.001, 0.045, G, [-0.04, 0.062, 0], { n: 4, rot: [0, 0, 0.25] })
      .cyl(0.026, 0.001, 0.045, G, [0.04, 0.062, 0], { n: 4, rot: [0, 0, -0.25] })
      .ball(0.012, '#2a1420', [-0.026, 0.012, 0.056], { n: 8, s: [0.8, 1.1, 0.6] })
      .ball(0.012, '#2a1420', [0.026, 0.012, 0.056], { n: 8, s: [0.8, 1.1, 0.6] })
      .ball(0.007, '#e8747c', [0, -0.008, 0.074], { n: 6 })
      .mesh({ brush: 0.4 }),
    feet = [0, 1, 2, 3].map((i) => {
      const m = new Build().cyl(0.014, 0.017, 0.11, i < 2 ? W : G, [0, -0.05, 0], { n: 8 }).mesh({ brush: 0.4 }),
        b = new THREE.Bone();
      b.position.set(i % 2 ? 0.038 : -0.038, 0.1, i < 2 ? 0.075 : -0.09);
      return { b, m };
    }),
    all = oneOf([body, head, ...feet.map((f) => f.b)], [trunk, face, ...feet.map((f) => f.m)]);
  root.add(all);
  return {
    root,
    // leaps: both front paws, then both hind paws, half a metre each time, so that they stay where they come down
    legs(k, t, d = 0) {
      const s = 1 - k,
        ph = (d / 0.52) * 2 * PI,
        up = (0.5 + 0.5 * sin(ph + 0.6)) * 0.035 * k;
      body.rotation.x = -0.62 * s + sin(ph - 0.7) * 0.13 * k;
      body.position.set(0, 0.15 - 0.02 * s + up, 0);
      head.position.set(0, 0.215 + 0.055 * s + up * 0.6, 0.135 - 0.05 * s);
      head.rotation.set(sin(t * 1.1) * 0.1 * s, sin(t * 0.7) * 0.5 * s, 0);
      feet.forEach(({ b }, i) => {
        b.position.y = 0.1 + up;
        b.rotation.x = sin(ph + (i > 1 ? 2.5 : 0) + (i % 2 ? 0.35 : 0)) * 0.9 * k + (i > 1 ? -1.1 * s : 0);
      });
    },
    dispose() {
      root.removeFromParent();
      all.geometry.dispose();
      all.skeleton.dispose();
    },
  };
}
