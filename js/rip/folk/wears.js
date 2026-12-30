// Sews what a neighbour wears besides the wardrobe onto their bones: hats, a towel, bunches, a cloak. One small mesh a bone.
//   wears: ({ head, chest, clavL, forearmR, hips, .. }) => { head.ball(..) }      any bone of anim/skeleton.js, metres from its joint, at rest
import { THREE } from '../../render.js';
import { Build, place } from '../shop/kit.js';
const at3 = (a) => new THREE.Vector3(...a),
  /** the number at t, 0..1, of a list that is spread evenly over it */
  along = (list, t) => {
    const x = t * (list.length - 1),
      i = Math.min(list.length - 2, Math.floor(x));
    return list[i] + (list[i + 1] - list[i]) * (x - i);
  };
class Tailor extends Build {
  /** a skin through points [x, y, z], with its own soft light */
  sheet(P, I, c) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3));
    g.setIndex(I);
    g.computeVertexNormals();
    return this.add(g, c);
  }
  /** Rows of points, smooth as one piece and each square in a colour of its own. at(i, j): [x, y, z], i along, j across. c: a colour, or
   *  (i, j) => colour, nothing for a hole. round: the last column meets the first. back: the colour of the other side, if one can see it */
  weave(ni, nj, at, c, { round, back } = {}) {
    const w = round ? nj : nj + 1,
      P = [],
      all = [],
      by = new Map();
    for (let i = 0; i <= ni; i++) for (let j = 0; j < w; j++) P.push(...at(i, j));
    for (let i = 0; i < ni; i++)
      for (let j = 0; j < nj; j++) {
        const a = i * w + j,
          b = i * w + ((j + 1) % w),
          q = [a, b, a + w, b, b + w, a + w],
          ink = typeof c === 'function' ? c(i, j) : c;
        if (!ink) continue;
        all.push(...q);
        by.has(ink) ? by.get(ink).push(...q) : by.set(ink, q);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setIndex(all);
    g.computeVertexNormals();
    const N = g.attributes.normal.array,
      some = (list, ink, turn) => {
        // only the corners this colour needs
        const to = new Map(),
          p = [],
          n = [],
          I = list.map((v) => {
            if (!to.has(v)) {
              to.set(v, to.size);
              for (let k = 0; k < 3; k++) {
                p.push(P[v * 3 + k] - (turn ? N[v * 3 + k] * 0.006 : 0));
                n.push(N[v * 3 + k] * (turn ? -1 : 1));
              }
            }
            return to.get(v);
          });
        if (turn) for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]];
        const h = new THREE.BufferGeometry();
        h.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
        h.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
        h.setIndex(I);
        this.add(h, ink);
      };
    for (const [ink, list] of by) some(list, ink);
    if (back) some(all, back, true);
    return this;
  }
  /** something long that swells and runs out into a point: a lock of hair, a horn, a feather. pts: the way it goes. r: how thick along it, a
   *  list. flat: how much thinner the other way, and face: which way its broad side looks. tip: another colour from `from` (0..1) on */
  lock(pts, r, c, { flat = 1, face, n = pts.length * 5, m = 8, tip, from = 0.7 } = {}) {
    const k = new THREE.CatmullRomCurve3(pts.map(at3)),
      f = k.computeFrenetFrames(n),
      on = Array.from({ length: n + 1 }, (_, i) => k.getPointAt(i / n));
    if (face)
      for (let i = 0; i <= n; i++) {
        const t = f.tangents[i];
        f.normals[i].crossVectors(at3(face), t).normalize();
        f.binormals[i].crossVectors(t, f.normals[i]);
      }
    return this.weave(n, m, (i, j) => {
      const a = (j / m) * Math.PI * 2,
        q = Math.max(0.0004, along(r, i / n)),
        [x, y] = [Math.cos(a) * q, Math.sin(a) * q * flat],
        [N, B, o] = [f.normals[i], f.binormals[i], on[i]];
      return [o.x + N.x * x + B.x * y, o.y + N.y * x + B.y * y, o.z + N.z * x + B.z * y];
    }, tip ? (i) => (i / n < from ? c : tip) : c, { round: true }); // prettier-ignore
  }
  /** a point with its foot at `at`, pointing along `to` */
  spike(at, to, long, r, c, n = 8) {
    const g = new THREE.ConeGeometry(r, long, n);
    g.translate(0, long / 2, 0);
    return this.add(g, c, new THREE.Matrix4().compose(at3(at), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), at3(to).normalize()), new THREE.Vector3(1, 1, 1))); // prettier-ignore
  }
  /** what f adds is built somewhere else, turned */
  turned(at, rot, f) {
    return this.in(place(at, rot), f);
  }
  /** what f adds is built along an arm: down is towards the hand, 0 the joint. s: 1 their left, -1 their right */
  sleeve(s, f) {
    return this.in(new THREE.Matrix4().makeRotationZ((s * Math.PI) / 4), f);
  }
}
export function sew(body, wears) {
  if (!wears) return [];
  const b = {};
  wears(new Proxy(b, { get: (_, k) => (b[k] ||= new Tailor()) }));
  const sewn = [];
  for (const k in b) {
    if (!b[k].P.length) continue;
    const part = b[k].mesh({ kind: k === 'head' ? 'hair' : 'cloth', brush: 0 });
    body.bones.by[k].add(part);
    sewn.push(part);
  }
  // something on their back: no hand has a place there (roam/rest.js)
  sewn.laden = !!b.chest?.P.some((v, i) => i % 3 === 2 && v < -0.14);
  return sewn;
}
