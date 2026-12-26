// What grows by the thousand: papyrus with its round heads, reeds, straw. Each kind is one shape, drawn many times in one draw and moved by the wind in
// its shader. The dark thick of the papyrus behind the first rows is clay (reeds() in wild.js): solid, and nobody sees through it.
import { THREE } from '../../../render.js';
import { paint } from '../../../paint.js';
import { lin, dice, tone, mix } from '../../../map/shape.js';
import { U, NOISE } from './grain.js';
import { C } from './look.js';
import { EASY } from '../../../paint/ease.js';
import { beds, mover } from './near.js';
import { landAt, reedAt, WATER, shoreE, shoreW, WAY } from './ground.js';
import * as PLAN from './plan.js';
const { sin, cos, PI, hypot, max, min, sqrt } = Math;
class Shape {
  constructor() {
    this.p = [];
    this.c = [];
    this.n = [];
  }
  /** three corners, a colour for each or one for all */
  tri(a, b, d, c, c2 = c, c3 = c2) {
    this.p.push(...a, ...b, ...d);
    this.c.push(...lin(c), ...lin(c2), ...lin(c3));
    for (let i = 0; i < 3; i++) this.n.push(0.0, 0.92, 0.39);
  }
  /** a blade that bows over: from its foot, that high, leaning that far towards a */
  blade(x, z, h, a, lean, w, c, c2, k = 3) {
    const sx = cos(a + PI / 2) * w,
      sz = sin(a + PI / 2) * w,
      at = (t) => [x + cos(a) * lean * t * t, h * (t - 0.18 * lean * t * t), z + sin(a) * lean * t * t];
    for (let i = 0; i < k; i++) {
      const [p, q] = [at(i / k), at((i + 1) / k)],
        [u, v] = [1 - (i / k) ** 1.6, 1 - ((i + 1) / k) ** 1.6],
        [e, f] = [mix(c, c2, i / k), mix(c, c2, (i + 1) / k)],
        A = [p[0] - sx * u, p[1], p[2] - sz * u],
        B = [p[0] + sx * u, p[1], p[2] + sz * u],
        D = [q[0] + sx * v, q[1], q[2] + sz * v];
      this.tri(A, B, D, e, e, f);
      if (v > 0.01) this.tri(A, D, [q[0] - sx * v, q[1], q[2] - sz * v], e, f, f);
    }
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    return g;
  }
}
/** five stalks, each with a head like a burst of fine rays. One metre high: the instance stretches it. plain: for afar, a third of the corners, the same
 *  stalks, and heads of the same size and colours out of fewer, broader rays */
function papyrus(plain) {
  const s = new Shape(),
    r = dice(5);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4 + r(),
      q = 0.1 + 0.13 * sqrt(i),
      x = cos(a) * q,
      z = sin(a) * q,
      h = 1 - i * 0.085 - r() * 0.07,
      l = 0.05 + r() * 0.09,
      tx = x + cos(a) * l,
      tz = z + sin(a) * l,
      b = r() * 3;
    // the stalk: one strip from each side
    for (const t of plain ? [b] : [b, b + 1.57]) {
      const w = plain ? 0.015 : 0.011,
        [u, v] = [cos(t) * w, sin(t) * w];
      s.tri([x - u, 0, z - v], [x + u, 0, z + v], [tx + u * 0.6, h, tz + v * 0.6], C.reed3, C.reed3, C.reed);
      s.tri([x - u, 0, z - v], [tx + u * 0.6, h, tz + v * 0.6], [tx - u * 0.6, h, tz - v * 0.6], C.reed3, C.reed, C.reed);
    }
    const R = 0.15 + r() * 0.04,
      n = plain ? 7 : 11;
    for (let j = 0; j < n; j++) {
      const e = (j / n) * 2 * PI + b,
        up = j % 3 === 0 ? 0.95 : j % 3 === 1 ? 0.35 : -0.12,
        k = R * (j % 3 === 0 ? 0.82 : 1),
        c = j % 3 === 2 ? tone(C.reed2, -0.18) : j % 3 ? C.reed2 : '#cfc268',
        p = [tx, h - 0.004, tz],
        o = [tx + cos(e) * k * cos(up), h + sin(up) * k * 0.75, tz + sin(e) * k * cos(up)],
        w = plain ? 0.046 : 0.034;
      s.tri(p, [o[0] - sin(e) * w, o[1], o[2] + cos(e) * w], [o[0] + sin(e) * w, o[1], o[2] - cos(e) * w], tone(C.reed, -0.1), c, c);
    }
  }
  return s.geo();
}
/** long blades from one foot, a feathery head on two of them */
function reeds(plain) {
  const s = new Shape(),
    r = dice(9);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4 + r();
    s.blade(cos(a) * 0.07, sin(a) * 0.07, 0.7 + r() * 0.35, a, 0.2 + r() * 0.32, plain ? 0.021 : 0.017, C.reed3, i % 3 ? C.reed : C.reed2, plain ? 1 : 3);
  }
  for (const [x, z, h] of [[0.03, 0.02, 1.14], [-0.06, 0.05, 1.04]]) { // prettier-ignore
    s.blade(x, z, h, 1, 0.05, 0.008, C.reed3, C.straw2, 1);
    s.tri([x + 0.01, h - 0.2, z], [x + 0.06, h - 0.06, z + 0.02], [x + 0.03, h + 0.06, z], '#a8785c', '#c99a72', '#e0b888');
    s.tri([x + 0.01, h - 0.2, z], [x + 0.03, h + 0.06, z], [x, h - 0.05, z - 0.04], '#a8785c', '#e0b888', '#c99a72');
  }
  return s.geo();
}
/** straw: a low bow of dry blades */
function straw(plain) {
  const s = new Shape(),
    r = dice(3);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4 + r() * 0.8,
      k = r() * 0.4;
    s.blade(cos(a) * 0.05, sin(a) * 0.05, 0.55 + r() * 0.45, a, 0.25 + k, plain ? 0.022 : 0.017, i % 3 ? C.straw2 : C.turf3, i % 4 ? C.straw : '#f2d48a', plain ? 1 : 2);
  }
  return s.geo();
}
/** a round leaf with its cut, and on some a flower that stands over the water */
function lily() {
  const s = new Shape(),
    put = (x, z, R, a, c) => {
      const n = 9;
      for (let i = 0; i < n; i++) {
        const p = (t) => [x + cos(a + 0.22 + t * 5.85) * R, 0.012 + (i % 2) * 0.002, z + sin(a + 0.22 + t * 5.85) * R];
        s.tri([x, 0.012, z], p((i + 1) / n), p(i / n), tone(c, 0.12), c, c);
      }
    };
  put(0, 0, 0.2, 1, C.reed);
  put(0.33, 0.12, 0.15, 3, C.leaf);
  put(0.1, 0.36, 0.17, 5, '#8a9a4e');
  put(-0.26, 0.24, 0.13, 0.5, C.leaf);
  for (const [k, h, c, R] of [[0, 0.1, '#f7d7ea', 0.085], [0.4, 0.13, '#fff1f6', 0.06]]) // prettier-ignore
    for (let i = 0; i < 7; i++) {
      const a = k + (i / 7) * 2 * PI;
      s.tri([0.12, h - 0.06, 0.14], [0.12 + cos(a - 0.3) * R * 0.8, h, 0.14 + sin(a - 0.3) * R * 0.8], [0.12 + cos(a) * R * 1.25, h + 0.035, 0.14 + sin(a) * R * 1.25], '#e58fb8', c, c); // prettier-ignore
    }
  return s.geo();
}
const wind = (key, amp) => {
  const m = paint({ vertexColors: true, kind: 'prop', drift: 0, gloss: 0, rim: 0.3, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\n uniform float uRt;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec3 o = instanceMatrix[3].xyz; float k = transformed.y * transformed.y * ${amp.toFixed(3)}, g = .6 + .4 * sin(uRt * .31 + o.x * .07 + o.z * .05);
          transformed.x += k * g * (sin(uRt * 1.3 + o.x * .5 + o.z * .35) + .4 * sin(uRt * 2.7 + o.z * 1.9)); transformed.z += k * g * .6 * sin(uRt * 1.05 + o.x * .8 + 2.); }`); // prettier-ignore
    // both sides of a blade are the same to the light
    s.fragmentShader = s.fragmentShader.replace('normal *= faceDirection;', '');
  };
  m.customProgramCacheKey = () => 'cuando ' + key;
  return m;
};
const field = (name, geo, mat, list) => {
  const mesh = new THREE.InstancedMesh(geo, mat, list.length),
    M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    UP = new THREE.Vector3(0, 1, 0),
    P = new THREE.Vector3(),
    S = new THREE.Vector3(),
    K = new THREE.Color();
  list.forEach(([x, y, z, w, h, a, k = 1], i) => {
    mesh.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromAxisAngle(UP, a), S.set(w, h, w)));
    mesh.setColorAt(i, K.setRGB(k, k * (0.97 + 0.03 * k), k * 0.98));
  });
  mesh.name = name;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  return mesh;
};
export function growth() {
  const root = new THREE.Group(),
    r = dice(17),
    pap = [],
    ree = [],
    str = [],
    lil = [],
    thin = EASY ? 0.6 : 1;
  // the reeds: thick where one can see them, thin behind
  for (let x = -61; x < 2; x += 0.5)
    for (let z = -26.5; z < 26; z += 0.5) {
      const h = reedAt(x + 0.25, z + 0.25);
      if (!h) continue;
      let open = 9;
      for (let k = 1; k < 5 && open > 8; k++) for (const [a, b] of [[k, 0], [-k, 0], [0, k], [0, -k]]) if (!reedAt(x + 0.25 + a * 0.5, z + 0.25 + b * 0.5)) open = min(open, k); // prettier-ignore
      if (r() > (open < 2 ? 0.95 : open < 3 ? 0.62 : open < 5 ? 0.34 : 0.2) * thin) continue;
      const px = x + r() * 0.5,
        pz = z + r() * 0.5,
        y = max(landAt(px, pz), WATER - 0.35),
        tall = h + (WATER - y);
      if (h > 2 || r() < 0.4) pap.push([px, y, pz, 1.05 + r() * 0.35, tall * (0.92 + r() * 0.26), r() * 6.3, 0.86 + r() * 0.22]);
      else ree.push([px, y, pz, 1.7 + r() * 0.5, tall * (0.8 + r() * 0.3), r() * 6.3, 0.86 + r() * 0.2]);
      if (open < 2 && r() < 0.5) ree.push([px + r() * 0.3, y, pz + r() * 0.3, 1.5 + r() * 0.5, tall * (0.45 + r() * 0.25), r() * 6.3, 0.8 + r() * 0.2]);
    }
  // the tall grass that closes Angola's side, and straw where nobody treads
  const { points, links } = PLAN.PATHS,
    way = (x, z) => {
      let d = 99;
      for (const [i, j] of links) {
        const [a, , b] = points[i],
          [c, , e] = points[j],
          t = max(0, min(1, ((x - a) * (c - a) + (z - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2 || 1)));
        d = min(d, hypot(x - a - (c - a) * t, z - b - (e - b) * t));
      }
      return d;
    },
    G = PLAN.G,
    built = Object.values({ ...G }).filter((o) => o.at && o.size),
    house = (x, z) =>
      built.some(({ at, rot, size }) => {
        const t = (rot * PI) / 180,
          u = (x - at[0]) * cos(t) - (z - at[2]) * sin(t),
          v = (x - at[0]) * sin(t) + (z - at[2]) * cos(t);
        return Math.abs(u) < size[0] / 2 + 0.5 && v < 1.4 && v > -size[2] - 0.5;
      }),
    B = PLAN.BOWL_AT,
    F = PLAN.FIRE;
  for (let i = 0, n = 0; i < 9000 && n < 900 * thin; i++) {
    const x = r.in(-73, 27),
      z = r.in(-21, 22);
    if (x > shoreW(z) - 1.3 && x < shoreE(z) + 1.1) continue;
    if (x > PLAN.GOAL[0] - 1.4 && x < PLAN.BALL[0] + 1 && Math.abs(z - PLAN.GOAL[2]) < 2.25) continue;
    if (way(x, z) < 1.15 || house(x, z) || hypot(x - B.x, z - B.z) < 5.2 || hypot(x - F.x, z - F.z) < 3.4) continue;
    const c = sin(x * 0.7 + 1) * cos(z * 0.6) + 0.4 * sin(x * 1.7 - z);
    if (c < r.in(-0.4, 0.7)) continue;
    n++;
    str.push([x, landAt(x, z) - 0.02, z, 0.9 + r() * 0.6, 0.35 + r() * 0.4, r() * 6.3, 0.85 + r() * 0.25]);
  }
  // round the place, and the first of the plain
  for (let i = 0; i < 900 * thin; i++) {
    const s = r(),
      west = s < 0.62,
      z = west ? r.in(-22, 19) : r.in(-23, 24),
      x = west ? -73.3 - r() ** 2 * 16 - Math.max(0, Math.abs(z) - 12) * -0.12 : s < 0.8 ? 27.4 + r() ** 2 * 7 : r.in(4, 28);
    str.push([x, -0.02, west || s < 0.8 ? z : r() < 0.5 ? 22.2 + r() * 5 : -21.6 - r() * 5, 1.5 + r() * 1.1, (west ? 0.8 : 0.9) + r() * 0.55, r() * 6.3, 0.8 + r() * 0.3]);
  }
  // lilies in the quiet corners
  for (const [x, z, a, b, n] of [[-4.4, 6.6, 1.5, 1.6, 16], [-4.6, -5.6, 1.2, 2.4, 18], [-54.0, 8.2, 1.2, 2.0, 16], [-54.4, -5.6, 1.1, 1.8, 12], [-5.4, 3.6, 1.6, 0.7, 7], [-12.6, 7.4, 1.6, 0.7, 7], [-16.6, 11.0, 2.0, 0.7, 8], [-9.0, 11.2, 1.2, 0.5, 5]]) // prettier-ignore
    for (let i = 0; i < n; i++) {
      const t = r() * 6.3,
        q = sqrt(r());
      if (WATER - landAt(x + cos(t) * a * q, z + sin(t) * b * q) > 0.1) lil.push([x + cos(t) * a * q, WATER, z + sin(t) * b * q, 1.0 + r() * 0.7, 1, r() * 6.3, 0.9 + r() * 0.15]); // prettier-ignore
    }
  const two = [
    beds('papyrus', papyrus(), papyrus(1), wind('papyrus', 0.05), pap, 13),
    beds('reeds', reeds(), reeds(1), wind('reeds', 0.09), ree, 11),
    beds('straw', straw(), straw(1), wind('straw', 0.09), str, 9),
  ];
  root.add(
    ...two.flatMap((b) => b.slice(0, 2)),
    field('lilies', lily(), wind('lilies', 0), lil),
  );
  root.name = 'growth';
  return { root, look: mover((x, z, k) => two.forEach((b) => b[2](x, z, k))), drop: () => root.traverse((m) => m.isMesh && (m.geometry.dispose(), m.material.dispose())) };
}
export { NOISE, WAY };
