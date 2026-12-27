// The shop's own little carpentry: simple shapes in flat colours, gathered into as few draws as possible.
//
//   const b = new Build();  b.box([w, h, d], '#c96', [x, y, z], { r, rot });  scene.add(b.mesh({ gloss: 0 }))
//   art(w, h, draw)         a drawing on a canvas, as a texture (signs, labels, posters)
//   sign(...)               a flat board with such a drawing on it
import { THREE } from '../../render.js';
import { paint } from '../../paint.js';
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const E = new THREE.Euler(),
  Q = new THREE.Quaternion(),
  ONE = V(1, 1, 1),
  matCache = new Map();
export const place = (at = [0, 0, 0], rot = [0, 0, 0], s = 1) =>
  new THREE.Matrix4().compose(
    V(...at),
    Q.setFromEuler(E.set(...rot, 'YXZ')).clone(),
    s === 1 ? ONE : typeof s === 'number' ? V(s, s, s) : V(...s),
  );
/** a box whose edges are cut once and shaded round: 44 triangles */
export function chamfer(w, h, d, r = 0.012) {
  const H = [w / 2, h / 2, d / 2];
  r = Math.min(r, ...H.map((v) => v * 0.98));
  const P = [],
    N = [],
    I = [],
    id = {};
  for (let c = 0; c < 8; c++) {
    const s = [c & 1 ? 1 : -1, c & 2 ? 1 : -1, c & 4 ? 1 : -1];
    for (let a = 0; a < 3; a++) {
      id[c * 3 + a] = P.length / 3;
      P.push(...s.map((v, i) => v * (i === a ? H[i] : H[i] - r)));
      N.push(...s.map((v, i) => (i === a ? v : 0)));
    }
  }
  const p = (i) => V(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]),
    tri = (a, b, c) => {
      const A = p(a),
        n = p(b).sub(A).cross(p(c).sub(A)),
        m = A.add(p(b)).add(p(c));
      n.dot(m) >= 0 ? I.push(a, b, c) : I.push(a, c, b);
    },
    at = (c, a) => id[c * 3 + a];
  for (let a = 0; a < 3; a++) {
    const u = 1 << (a + 1) % 3,
      v = 1 << (a + 2) % 3;
    for (const s of [0, 1 << a]) {
      tri(at(s, a), at(s + u, a), at(s + u + v, a));
      tri(at(s, a), at(s + u + v, a), at(s + v, a));
    }
    // the four edges that run along a
    const b = (a + 1) % 3,
      c = (a + 2) % 3;
    for (const s of [0, u, v, u + v]) {
      const e = s + (1 << a);
      tri(at(s, b), at(e, b), at(e, c));
      tri(at(s, b), at(e, c), at(s, c));
    }
  }
  for (let c = 0; c < 8; c++) tri(at(c, 0), at(c, 1), at(c, 2));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setIndex(I);
  return g;
}
export class Build {
  constructor() {
    this.P = [];
    this.N = [];
    this.C = [];
    this.I = [];
    this.base = new THREE.Matrix4();
  }
  /** everything added inside f is moved by m */
  in(m, f) {
    const was = this.base;
    this.base = was.clone().multiply(m);
    f(this);
    this.base = was;
    return this;
  }
  add(geo, colour, m) {
    const M = this.base.clone().multiply(m || new THREE.Matrix4()),
      n3 = new THREE.Matrix3().getNormalMatrix(M),
      c = new THREE.Color(colour),
      p = geo.attributes.position,
      n = geo.attributes.normal,
      o = this.P.length / 3,
      a = V(),
      flip = M.determinant() < 0;
    for (let i = 0; i < p.count; i++) {
      a.fromBufferAttribute(p, i).applyMatrix4(M);
      this.P.push(a.x, a.y, a.z);
      a.fromBufferAttribute(n, i).applyMatrix3(n3).normalize();
      this.N.push(a.x, a.y, a.z);
      this.C.push(c.r, c.g, c.b);
    }
    const k = geo.index ? geo.index.array : Array.from({ length: p.count }, (_, i) => i);
    for (let i = 0; i < k.length; i += 3) this.I.push(o + k[i], o + k[i + (flip ? 2 : 1)], o + k[i + (flip ? 1 : 2)]);
    return this;
  }
  box([w, h, d], c, at, o = {}) {
    return this.add(chamfer(w, h, d, o.r), c, place(at, o.rot, o.s));
  }
  cyl(r0, r1, h, c, at, o = {}) {
    return this.add(new THREE.CylinderGeometry(r1, r0, h, o.n || 20, 1, !!o.open), c, place(at, o.rot, o.s));
  }
  ball(r, c, at, o = {}) {
    return this.add(new THREE.SphereGeometry(r, o.n || 18, Math.ceil((o.n || 18) * 0.6), 0, 7, 0, o.half ? Math.PI / 2 : Math.PI), c, place(at, o.rot, o.s)); // prettier-ignore
  }
  ring(r, t, c, at, o = {}) {
    return this.add(new THREE.TorusGeometry(r, t, o.m || 8, o.n || 28, o.arc || Math.PI * 2), c, place(at, o.rot, o.s));
  }
  /** turned on a lathe. pts: [radius, height] from the bottom up */
  lathe(pts, c, at, o = {}) {
    let line = pts.map(([r, y]) => new THREE.Vector2(r, y));
    if (o.smooth) line = new THREE.SplineCurve(line).getPoints(pts.length * 3).map((p) => p.setX(Math.max(0, p.x)));
    const g = new THREE.LatheGeometry(line, o.n || 28);
    return this.add(g, c, place(at, o.rot, o.s));
  }
  /** a rope or a wire through points */
  rope(pts, r, c, o = {}) {
    const k = new THREE.CatmullRomCurve3(
      pts.map((p) => V(...p)),
      !!o.closed,
    );
    return this.add(new THREE.TubeGeometry(k, o.n || pts.length * 5, r, o.m || 6, !!o.closed), c, place(o.at, o.rot));
  }
  /** a flat outline with some thickness. pts: [x, y], or a THREE.Shape */
  cut(pts, depth, c, at, o = {}) {
    const s = pts.isShape || pts.getPoints ? pts : new THREE.Shape(pts.map((p) => new THREE.Vector2(...p)));
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: !!o.bevel, bevelSize: o.bevel || 0, bevelThickness: o.bevel || 0, bevelSegments: 2, curveSegments: o.n || 10 }); // prettier-ignore
    g.translate(0, 0, -depth / 2);
    return this.add(g, c, place(at, o.rot, o.s));
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3));
    g.setIndex(this.I);
    return g;
  }
  /** o: as for paint(), and shadow: false for things that throw none */
  mesh({ shadow = true, ...o } = {}) {
    let mat;
    // goods.js Capsule mutates color/side on its two { gloss: 0.6 } halves; cache all immutable shared prop materials
    if (!o.map && !o.color && o.gloss !== 0.6) {
      const key = JSON.stringify(o);
      mat = matCache.get(key);
      if (!mat) {
        mat = paint({ vertexColors: true, kind: 'prop', gloss: 0, rim: 0.4, ...o });
        matCache.set(key, mat);
      }
    } else mat = paint({ vertexColors: true, kind: 'prop', gloss: 0, rim: 0.4, ...o });
    const m = new THREE.Mesh(this.geometry(), mat);
    m.castShadow = shadow;
    m.receiveShadow = true;
    return m;
  }
}
export function art(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
/** a sheet with a drawing on it, facing +z */
export function sheet([w, h], map, at, o = {}) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    paint({ map, kind: 'wall', drift: 0, rim: 0, transparent: !!o.cut, alphaTest: o.cut ? 0.5 : 0, ...o.paint }),
  );
  m.applyMatrix4(place(at, o.rot));
  m.receiveShadow = true;
  return m;
}
/** letters in our own face, as large as fits */
export function words(x, text, cx, cy, wide, size, colour, o = {}) {
  x.save();
  x.translate(cx, cy);
  x.rotate(((o.lean ?? -3) * Math.PI) / 180);
  x.font = `${size}px Risky, "Arial Black", sans-serif`;
  const k = Math.min(1, wide / x.measureText(text).width);
  x.scale(k, k);
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  if (o.side) {
    x.fillStyle = o.side;
    for (let i = 1; i <= 8; i++) x.fillText(text, size * 0.006 * i, size * 0.013 * i);
  }
  x.fillStyle = colour;
  x.fillText(text, 0, 0);
  x.restore();
}
