// The beams of light under the domes: see-through, so they are not made of the clay everything else is made of.
import { THREE } from '../../../render.js';
import { DOMES, NILE, ROOMS, U, SLAB } from './plan.js';
import { FALL } from './light.js';
import { WINDOWS, cast } from './knights.js';
const { PI, cos, sin } = Math;
/** three beams that stand in the hall. L.group has them, they are see-through and throw no shadow */
export function beams(L) {
  const N = 20,
    P = [],
    K = [],
    I = [],
    col = new THREE.Color('#ffe9b4'),
    H = 5;
  for (const d of DOMES) {
    const e = P.length / 3;
    for (let h = 0; h <= H; h++) {
      // from the eye down: a little wider, a little fainter
      const t = h / H, y = d.top * (1 - t) + 0.03 * t, r = d.eye + (FALL.r - d.eye) * t; // prettier-ignore
      for (let i = 0; i < N; i++) {
        const a = (i / N) * 2 * PI;
        P.push(d.x + FALL.x * t + cos(a) * r, y, d.z + FALL.z * t + sin(a) * r);
        K.push(col.r, col.g, col.b, 0.3 - 0.17 * t);
      }
    }
    for (let h = 0; h < H; h++) for (let i = 0; i < N; i++) { const j = (i + 1) % N, a = e + h * N; I.push(a + i, a + j, a + N + i, a + j, a + N + j, a + N + i); } // prettier-ignore
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(K, 4));
  g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }));
  m.name = 'beams';
  m.renderOrder = 4;
  L.group.add(m);
  L.zones.things('hall', m);
  L.done.push(() => (g.dispose(), m.material.dispose()));
}
/** light off the pool: thin bright shapes that wander over the underside of the gallery and the foot of the temple */
export function ripples(L) {
  const { pool: p, base: b, gallery } = NILE,
    x0 = ROOMS.egypt.x0,
    y = U - SLAB - 0.05,
    A = [], // x y z of its middle, which way it lies (0 overhead, 1 on a wall that looks to -x), length, own time
    r = (i, k) => (Math.sin(i * 91.7 + k * 37.3) * 0.5 + 0.5) % 1;
  for (let i = 0; i < 34; i++) A.push([x0 + 0.5 + r(i, 1) * (gallery - 1), y, (i % 2 ? 1 : -1) * (2.2 + r(i, 2) * 7.6), 0, 0.5 + r(i, 3) * 0.6, r(i, 4) * 6.28]); // prettier-ignore
  for (let i = 0; i < 16; i++) A.push([b.x0 - 0.012, 0.22 + r(i, 5) * 0.52, (i % 2 ? 1 : -1) * (5.6 + r(i, 6) * 2.0), 1, 0.36 + r(i, 7) * 0.3, r(i, 8) * 6.28]); // prettier-ignore
  const S = [[-1, 0], [-0.45, 0.13], [0.3, 0.16], [1, 0.02], [0.4, -0.05], [-0.4, -0.08]], // prettier-ignore
    g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(S.flatMap(([u, v]) => [u, 0, v]), 3)); // prettier-ignore
  g.setIndex([0, 1, 5, 1, 4, 5, 1, 2, 4, 2, 3, 4]);
  const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: '#d8f4e0', transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide }), A.length), // prettier-ignore
    M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    E = new THREE.Euler(),
    P = new THREE.Vector3(),
    K = new THREE.Vector3();
  m.name = 'light off the water';
  m.frustumCulled = false;
  L.group.add(m);
  L.zones.things('egypt', m);
  const move = (t) => {
    for (let i = 0; i < A.length; i++) {
      const [x, h, z, wall, l, a] = A[i],
        k = 0.55 + 0.45 * sin(t * 0.9 + a),
        d = sin(t * 0.37 + a * 2) * 0.22;
      if (wall) E.set(0, PI / 2, PI / 2, 'YXZ'), P.set(x, h + d * 0.2, z + d);
      else E.set(0, PI / 2 + sin(t * 0.3 + a) * 0.25, 0, 'YXZ'), P.set(x + d * 0.6, h, z + d);
      K.set(l * (0.6 + 0.4 * k), 1, wall ? k * 0.45 : k);
      m.setMatrixAt(i, M.compose(P, Q.setFromEuler(E), K));
    }
    m.instanceMatrix.needsUpdate = true;
  };
  move(0);
  L.each((dt, t) => L.zones.has('egypt') && move(t));
  L.done.push(() => (g.dispose(), m.material.dispose(), m.dispose()));
}
/** coloured light in the knights' hall: from each window to where it lies on the floor */
export function colours(L) {
  const P = [], K = [], I = [], r = ROOMS.knights, C = ['#ffd070', '#ff7ab0', '#6ac8c0', '#ffb83a', '#7ad0b0', '#7ab0ff', '#7ab0ff', '#ff8a9a', '#7ad0b0']; // prettier-ignore
  WINDOWS.forEach((V, i) => {
    const [side, u, y, w, h] = V, f = cast(V), c = new THREE.Color(C[i]), e = P.length / 3, z0 = r.z0 + 0.1, x0 = side === 'w' ? r.x0 + 0.1 : r.x1 - 0.1; // prettier-ignore
    const up = [[-1, 0.12], [1, 0.12], [1, 0.72], [0, 0.98], [-1, 0.72]].map(([a, b]) => (side === 'n' ? [u + (a * w) / 2, y + b * h, z0] : [x0, y + b * h, u + (a * w) / 2])), // prettier-ignore
      on = [[-1, -0.5], [1, -0.5], [1, 0.25], [0, 0.48], [-1, 0.25]].map(([a, b]) => [f.x + f.a[0] * a * f.w + f.b[0] * b * f.l, 0.03, f.z + f.a[1] * a * f.w + f.b[1] * b * f.l]); // prettier-ignore
    for (const [Q, a] of [[up, 0.3], [on, 0.1]]) for (const p of Q) P.push(...p), K.push(c.r, c.g, c.b, a); // prettier-ignore
    // its sides look outwards: with the eye inside it nothing lies over the picture
    const v = (n) => new THREE.Vector3(...P.slice((e + n) * 3, (e + n) * 3 + 3)), mid = Array.from({ length: 10 }, (_, n) => v(n)).reduce((a, b) => a.add(b)).multiplyScalar(0.1); // prettier-ignore
    for (let k = 0; k < 5; k++) { const j = (k + 1) % 5, a = v(k), n = v(j).sub(a).cross(v(5 + k).sub(a)), T = [e + k, e + j, e + 5 + k, e + j, e + 5 + j, e + 5 + k]; if (n.dot(mid.clone().sub(a)) > 0) [T[1], T[2], T[4], T[5]] = [T[2], T[1], T[5], T[4]]; I.push(...T); } // prettier-ignore
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(K, 4));
  g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false })); // prettier-ignore
  m.name = 'coloured light';
  m.renderOrder = 4;
  L.group.add(m);
  L.zones.things('knights', m);
  // up on the ledges the eye is beside the windows: thinner there, or it would lie over the picture
  L.each(() => (m.material.opacity = L.eye && L.eye.y > 5 ? 0.4 : 1));
  L.done.push(() => (g.dispose(), m.material.dispose()));
}
