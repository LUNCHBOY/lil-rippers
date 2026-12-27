// The show when something has been found: a small top jumps out of it, spins high over it among flying bits of coloured paper, and comes to you.
// One set of bits for a whole place, made once.   m.big([x, y, z])   m.small([x, y, z])   m.step(dt, me)
import { THREE } from '../../../render.js';
import { paint } from '../../../paint.js';
const { sin, cos, exp, PI, random, min, max } = Math,
  N = 44,
  COL = ['#f2552c', '#ffd56b', '#e8447a', '#8fe3cf', '#fff1d6', '#3f4bd1', '#b9a5e8'].map((c) => new THREE.Color(c));
export class Moment {
  constructor(group) {
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.075, 0.05), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), N); // prettier-ignore
    for (let i = 0; i < N; i++) this.mesh.setColorAt(i, COL[i % COL.length]);
    this.mesh.name = 'paper of the found moment';
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.mesh.visible = false;
    this.bits = Array.from({ length: N }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 9, long: 1, a: 0, w: 0, k: 1 })); // prettier-ignore
    this.next = 0;
    this.live = 0;
    this.O = new THREE.Object3D();
    this.top = small();
    this.top.visible = false;
    this.fly = false;
    this.f = { t: 0, x: 0, y: 0, z: 0 };
    group?.add(this.mesh, this.top);
  }
  burst(x, y, z, n, speed, up) {
    for (let i = 0; i < n; i++) {
      const b = this.bits[this.next++ % N],
        a = random() * 2 * PI,
        v = speed * (0.35 + 0.65 * random());
      b.x = x;
      b.y = y;
      b.z = z;
      b.vx = sin(a) * v;
      b.vz = cos(a) * v;
      b.vy = up * (0.6 + 0.6 * random());
      b.t = 0;
      b.long = 0.8 + random() * 0.8;
      b.a = random() * 6;
      b.w = (random() - 0.5) * 22;
      b.k = 0.8 + random() * 0.6;
    }
    this.live = 2;
    this.mesh.visible = true;
  }
  small(at) {
    this.burst(at[0], at[1], at[2], 9, 1.1, 2.1);
  }
  big(at) {
    this.burst(at[0], at[1] + 0.3, at[2], 30, 1.7, 3.4);
    const f = this.f;
    f.t = 0;
    f.x = at[0];
    f.y = at[1];
    f.z = at[2];
    this.fly = this.top.visible = true;
  }
  step(dt, me) {
    if (this.fly) {
      // up out of it, a moment of spinning over it, then to you
      const { f, top } = this,
        up = 1 - (1 - min(1, f.t / 0.35)) ** 3,
        k = max(0, min(1, (f.t - 1.25) / 0.4)) ** 2,
        high = max(f.y + 0.75, me.y + 1.95); // over your head: what you have found is mostly behind you in the picture
      f.t += dt;
      top.position.set(
        f.x + (me.x - f.x) * k,
        f.y + 0.15 + (high - f.y) * up + 0.05 * sin(f.t * 5) + (me.y + 0.9 - high) * k,
        f.z + (me.z - f.z) * k,
      );
      top.rotation.y += dt * 19;
      top.scale.setScalar(max(0.001, min(1, f.t / 0.12) * (1 - 0.75 * k)));
      if (f.t > 1.65) {
        this.fly = top.visible = false;
        this.burst(me.x, me.y + 1, me.z, 8, 0.9, 1.5);
      }
    }
    if (!(this.live > 0)) return;
    this.live -= dt;
    const { O, mesh, bits } = this,
      drag = exp(-2.6 * dt);
    let n = 0;
    for (let i = 0; i < bits.length; i++) {
      const b = bits[i];
      b.t += dt;
      if (b.t > b.long) continue;
      b.vx *= drag;
      b.vz *= drag;
      b.vy = max(-0.9, b.vy - 7.5 * dt); // paper sails
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      O.position.set(b.x, b.y, b.z);
      O.rotation.set(b.a + b.w * b.t, b.a * 2, b.w * 0.6 * b.t);
      O.scale.setScalar(b.k * min(1, (b.long - b.t) * 5));
      O.updateMatrix();
      mesh.setMatrixAt(n, O.matrix);
      mesh.setColorAt(n++, COL[i % COL.length]);
    }
    mesh.count = n;
    mesh.visible = n > 0;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;
  }
  clear() {
    this.fly = this.top.visible = this.mesh.visible = false;
    this.live = 0;
    for (const b of this.bits) b.t = 9;
  }
  drop() {
    this.clear();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.mesh.dispose();
    this.mesh.removeFromParent();
    this.top.geometry.dispose();
    this.top.material.dispose();
    this.top.removeFromParent();
  }
  dispose() {
    this.drop();
  }
}
/** a toy top as big as a fist, red and butter, in the paint of everything else */
function small() {
  const rows = [[0, 0, '#1e1b45'], [0.035, 0.05, '#1e1b45'], [0.13, 0.1, '#f2552c'], [0.17, 0.135, '#f2552c'], [0.155, 0.165, '#ffd56b'], [0.07, 0.19, '#ffd56b'], [0.028, 0.2, '#fff1d6'], [0.024, 0.255, '#fff1d6'], [0, 0.262, '#fff1d6']], // prettier-ignore
    g = new THREE.LatheGeometry(rows.map(([r, y]) => new THREE.Vector2(r, y)), 21), // prettier-ignore
    n = g.attributes.position.count,
    c = new Float32Array(n * 3),
    col = new THREE.Color();
  for (let i = 0; i < n; i++) {
    // one wing in three is light: one sees that it turns
    const wing = Math.floor(i / rows.length) % 7 < 2,
      row = i % rows.length;
    col.set(wing && row > 1 && row < 5 ? '#fff1d6' : rows[row][2]);
    c.set([col.r, col.g, col.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(n).fill(1), 1));
  const m = new THREE.Mesh(g, paint({ vertexColors: true, kind: 'prop', gloss: 0.5, rim: 0.4 }));
  m.name = 'top of the found moment';
  m.castShadow = true;
  return m;
}
