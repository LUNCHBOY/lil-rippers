// Leaves as big clean clumps: a few smooth lumps in flat tones, light on top and dark below, and round the rim a handful of leaf shapes
// in exactly the same tones, so the outline says 'leaves' and the inside stays quiet. From far off only the clumps are left.
//
//   const g = plant([{ kind: 'bush', at: [2, 0, 5], size: [1.8, 1.2, 1.4], color: '#7f9a3c', seed: 3 }, ...])
//   kind: 'bush' | 'tree' | 'pine' | 'grass' | 'vine' | 'clump'
//   bush   size [w, h, d]
//   tree   size [crown width, whole height, crown depth], trunk: '#6d4a3a'
//   pine   size [w, h, d]
//   grass  size [w, blade height, d] covers a patch; n tufts (default: by area)
//   clump  r: one round mass of that radius, for pots and borders; flat, taper, rag, bloom: the colour of its flowers (map/shape.js leaves())
//   vine   size [w, h, thickness] hangs flat on a wall that faces `yaw` (degrees); at = middle of its foot
//   all    foot: how high the earth lies that hides the lowest part. far: 1 for plants nobody walks up to (a quarter of the triangles)
//          color, color2 with share 0..1 (flowers, dry leaves), dab: size of one dab in metres, seed
//          tint: the colour of every other lump, for crowns whose own colour turns into one flat shape in the shade (blossom)
// Things close together are put in one draw, 24 m squares (o.chunk). Returns a Group; g.dispose() frees it.
import * as THREE from 'three';
import { L, LUT_N, NEAR_N, FAR_N, OVER_N, OVER_FAR, dabTex } from './light.js';
import { LIGHT } from './glsl.js';
import { dice } from './brush.js';
import { hex, toHex } from './palette.js';
import { clumpOf, treeOf, inside } from '../map/plants.js';

const TOP = /* glsl */ `
attribute vec4 iPos, iRot, iNor, iCol; attribute vec2 iTip;
uniform vec4 uWind; uniform float uPix;
vec3 rq(vec4 q, vec3 v) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
// from: where it is looked at from. A leaf seen from its edge is a sliver and a leaf far away is a speck: both shrink into the clump.
// So does one right before the eye: with a hedge at your back the picture is not three leaves
vec3 dabAt(vec2 c, vec3 from) {
  vec3 o = iPos.xyz, V = from - o; float d = length(V), k = iPos.w * smoothstep(.7, 1.9, d), big = k / max(d * uPix, 1e-5);
  k *= iTip.y > 0. ? smoothstep(4., 10., big) : smoothstep(8., 18., big) * smoothstep(.25, .5, abs(dot(rq(iRot, vec3(0., 0., 1.)), V / d)));
  vec3 p = rq(iRot, vec3(c.x, c.y, 0.) * k);
  float g = sin(uWind.y * 1.9 + o.x * .55 + o.z * .4) * .5 + sin(uWind.y * 3.1 + o.x * 1.7 + iNor.w * 6.) * .3 + .35;
  float hang = iTip.y > 0. ? clamp(c.y + .5, 0., 1.) * iTip.y : .6 + (c.y + .5) * .4;
  return o + p + vec3(.8, -.15, .45) * g * uWind.z * hang * .045 * (iTip.y > 0. ? 2.2 : 1.);
}
`;
const HEAD = `
#define LUT_N ${LUT_N}
#define NEAR_N ${NEAR_N}
#define FAR_N ${FAR_N}
#define OVER_N ${OVER_N}
#define OVER_FAR ${OVER_FAR}.
${LIGHT}
// the light on a clump, the same for its body and for the leaves on it, so the two become one shape: sun, glancing sun, shade, deep shade.
// open: 0 at the foot of a lump .. 1 on its top, and 2 more for each step of its belly (see bellies())
vec3 leafTone(vec3 base, vec3 n, float open, vec3 p) {
  float k = floor(open * .5 + .02); open -= k * 2.;
  float ndl = dot(n, uSunDir) * .8 + n.y * .22, sun = smoothstep(.35, .65, rbSun(p + n * .45, n)), under = n.y * .6 + open;
  vec3 S = rbShade(base), D = rbShade(S);
  S = mix(S, base * uThrow.rgb * .8, uThrow.w * .8); D = mix(D, base * uThrow.rgb * .45, uThrow.w * .8); // snow all round, see paint/glsl.js
  vec3 lit = base * uLit * mix(vec3(1.), vec3(1.14, 1.07, .86), CUT(ndl - .66));
  vec3 low = mix(S, D, .7);
  if (k > .5) { // over your head: three flat tones, one step lighter where a lump turns to the bright side of the sky, and the sun comes through the highest leaves
    vec3 through = mix(S, base * uLit * vec3(1.06, 1.02, .74), .42), A = mix(S, D, .7), B = mix(S, D, .15);
    low = mix(k < 1.5 ? A : k < 2.5 ? B : through, k < 1.5 ? B : through, CUT(dot(n, normalize(vec3(uSunDir.x, -.45, uSunDir.z))) - .32 - .2 * abs(sin(dot(p, vec3(2.1, 1.1, -1.7))))));
  }
  return mix(mix(low, S, CUT(under - .42)) * uDim, lit, CUT(ndl - .24) * sun);
}
`;
const vert = /* glsl */ `
#define CUT(k) step(0., k)
${HEAD}${TOP}
varying vec2 vU; varying vec3 vC;
void main() {
  vec3 p = dabAt(position.xy, cameraPosition), o = iPos.xyz, n = normalize(iNor.xyz); float r = iNor.w;
  vec3 base = r < .16 ? iCol.rgb * vec3(1.12, .98, .8) : iCol.rgb;
  vec3 c = leafTone(base, iTip.y > 0. ? vec3(0., 1., 0.) : normalize(n + (r - .5) * .16), iCol.a, o);
  vC = rbHaze(c, o); vU = vec2((position.x + .5 + iTip.x) * .25, position.y + .5);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;
const frag = /* glsl */ `
uniform sampler2D uDab; varying vec2 vU; varying vec3 vC;
void main() {
  float a = texture2D(uDab, vU).a; a = (a - .5) / max(fwidth(a), .02) + .5;
  if (a < .04) discard;
  gl_FragColor = vec4(vC, clamp(a, 0., 1.));
}`;
// the clump itself
const bodyV =
    'attribute vec4 color; varying vec3 vN, vP; varying vec4 vK; void main(){ vN = normal; vP = position; vK = color; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
  bodyF = `#define CUT(k) clamp((k) / max(fwidth(k), 1e-5) + .5, 0., 1.)
${HEAD}
varying vec3 vN, vP; varying vec4 vK;
void main() { gl_FragColor = vec4(rbHaze(leafTone(vK.rgb, normalize(vN), vK.a, vP), vP), 1.); }`;
let mats;
const materials = () =>
  (mats ||= (() => {
    const u = { ...L, uDab: { value: dabTex() } };
    return [
      new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: u, side: THREE.DoubleSide, alphaToCoverage: true }), // prettier-ignore
      new THREE.ShaderMaterial({ vertexShader: bodyV, fragmentShader: bodyF, uniforms: u }),
    ];
  })());
const X = new THREE.Vector3(),
  Y = new THREE.Vector3(),
  Z = new THREE.Vector3(),
  M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  ICOS = [];
const icoPos = (d) => (ICOS[d] ||= new THREE.IcosahedronGeometry(1, d).attributes.position);
/** which way a spot on a clump faces, for the light: half its own lump, half the whole plant */
const unit = (v) => {
  const l = Math.hypot(...v) || 1;
  return v.map((q) => q / l);
};
const lean = (n, p, mid) => {
  const a = unit(n),
    b = unit(p.map((v, j) => v - mid[j])),
    k = 0.5 + 0.3 * Math.max(0, -a[1]); // from below each lump is a shape of its own
  return unit(a.map((v, j) => v * k + b[j] * (1 - k)));
};
/** how light the belly of each lump is, 1 to 3: the low ones in the middle are dark, the higher ones between them lighter, so a crown has a shape from below too */
const bellies = (lumps) => {
  const by = lumps.map((l, i) => i).sort((a, b) => lumps[a][0][1] - lumps[b][0][1]),
    k = [];
  by.forEach((i, j) => (k[i] = 1 + Math.min(2, Math.floor((j / lumps.length) * 3))));
  return k;
};
class Bed {
  constructor() {
    this.pos = [];
    this.rot = [];
    this.nor = [];
    this.col = [];
    this.tip = [];
    this.P = [];
    this.N = [];
    this.C = [];
    this.plain = { P: [], N: [], C: [] }; // the same boughs with fewer corners
    this.foot = -Infinity; // the earth the plant at hand stands in: what lies below it is left out
  }
  /** face: which way the dab's flat side looks. up: where its tip points. open 0..1: 0 deep inside */
  dab(p, size, face, up, n, r, c, open, cell, blade = 0) {
    if (p[1] + size < this.foot) return;
    Z.set(...face).normalize();
    Y.set(...up);
    Y.addScaledVector(Z, -Y.dot(Z));
    if (Y.lengthSq() < 1e-4) Y.set(Z.y, -Z.x, 0.01);
    Y.normalize();
    X.crossVectors(Y, Z);
    Q.setFromRotationMatrix(M.makeBasis(X, Y, Z));
    this.pos.push(...p, size);
    this.rot.push(Q.x, Q.y, Q.z, Q.w);
    this.nor.push(...n, r);
    this.col.push(...c, open);
    this.tip.push(cell, blade);
  }
  /** a solid lump, a little uneven. mid: the heart of the whole plant. Its light follows the plant more than the lump.
   * others: the lumps it is stuck into. What lies inside one of those is never seen and is left out, about a third of a bush */
  lump(c, rad, color, r, mid = c, far = false, others = [], belly = 0) {
    const s = r() * 9,
      fine = !far && Math.max(...rad) >= 0.34;
    this.skin(this, fine ? 2 : 1, s, c, rad, color, mid, others, belly);
    this.skin(this.plain, 1, s, c, rad, color, mid, others, belly); // the same for when it is far away
  }
  skin(to, detail, s, c, rad, color, mid, others, belly) {
    const p = icoPos(detail),
      near = others.filter(([e]) => e !== c);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i),
        k = 1 + 0.07 * Math.sin(x * 3.1 + s) * Math.cos(z * 2.7 - s) + 0.05 * Math.sin(y * 4 + s) + (belly ? 0.055 * Math.sin(x * 6.5 + z * 2 - s) * Math.sin(z * 6.5 - x * 2 + s) : 0), // a crown is a cloud and not a ball
        q = [c[0] + x * rad[0] * k, c[1] + y * rad[1] * k, c[2] + z * rad[2] * k];
      to.P.push(...q);
      to.N.push(...lean([x / rad[0], y / rad[1], z / rad[2]], q, mid));
      to.C.push(...color, 0.5 + 0.5 * y + belly * 2);
      if (i % 3 === 2 && (Math.max(to.P.at(-8), to.P.at(-5), to.P.at(-2)) < this.foot || near.some((l) => inside(l, [to.P.slice(-9, -6), to.P.slice(-6, -3), to.P.slice(-3)])))) (to.P.length -= 9), (to.N.length -= 9), (to.C.length -= 12); // prettier-ignore
    }
  }
  /** a tapering limb */
  limb(a, b, ra, rb, color) {
    const n = 7;
    Z.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    X.set(1, 0, 0.2).cross(Z).normalize();
    Y.crossVectors(Z, X);
    const at = (e, r, i) => {
      const t = (i / n) * Math.PI * 2,
        u = X.clone().multiplyScalar(Math.cos(t)).addScaledVector(Y, Math.sin(t));
      return [
        [e[0] + u.x * r, e[1] + u.y * r, e[2] + u.z * r],
        [u.x, u.y, u.z],
      ];
    };
    for (let i = 0; i < n; i++)
      for (const [e, r, k] of [
        [a, ra, i],
        [a, ra, i + 1],
        [b, rb, i],
        [b, rb, i],
        [a, ra, i + 1],
        [b, rb, i + 1],
      ]) {
        // prettier-ignore
        const [p, q] = at(e, r, k);
        for (const to of [this, this.plain]) to.P.push(...p), to.N.push(...q), to.C.push(...color, 0.6);
      }
  }
}
const pick = (o, r) => (o.color2 && r() < (o.share ?? 0.3) ? hex(o.color2) : hex(o.color || '#7f9a3c'));
/** a clump: a few smooth lumps, and leaves standing out round their rim. lumps: [[x, y, z], [rx, ry, rz]] */
function crown(b, o, lumps, dab, r, mid, belly = []) {
  const main = hex(o.color || '#7f9a3c');
  b.foot = o.foot ?? -Infinity;
  for (const [m, [c, q]] of lumps.entries()) {
    const low = belly[m] || 0;
    b.lump(c, q, o.tint && m % 2 ? hex(o.tint) : main, r, mid, o.far, lumps, low);
    const area = 4 * Math.PI * ((q[0] * q[1] + q[1] * q[2] + q[0] * q[2]) / 3),
      n = Math.max(8, Math.round((area / (dab * dab)) * 0.62 * (o.thick || 1)));
    for (let i = 0; i < n; i++) {
      const y = 1 - ((i + 0.5) / n) * 1.86,
        a = i * 2.39996 + r() * 0.5,
        s = Math.sqrt(Math.max(0, 1 - y * y)),
        d = [Math.cos(a) * s, y, Math.sin(a) * s],
        rim = r() < 0.72,
        p = c.map((v, j) => v + d[j] * q[j] * (rim ? 1 + (dab * 0.18) / q[j] : 1));
      if (lumps.some(([e, w]) => e !== c && p.reduce((t, v, j) => t + ((v - e[j]) / w[j]) ** 2, 0) < 0.95)) continue;
      const w = () => r() - 0.5,
        t = r() * 6.283,
        // a leaf at the rim stands on the clump with its flat side to one side; the others lie on it
        side = unit([
          d[1] * Math.cos(t) - d[2] * Math.sin(t),
          d[2] * 0.3 + w(),
          -d[0] * Math.sin(t) - d[1] * 0.3 + w(),
        ]),
        face = rim ? side : d.map((v) => v + w() * 0.5),
        up = rim ? [d[0] + w() * 0.9, d[1] + w() * 0.9 - 0.25, d[2] + w() * 0.9] : [d[0] + w(), -0.6, d[2] + w()];
      if (o.bloom && y > -0.45 && r() < (o.share ?? 0.4)) {
        // a blossom stays as big as a hand: a large bush has more of them, not larger ones
        const B = Math.min(dab, 0.13);
        for (let k = dab > 0.19 ? 3 : 1; k > 0; k--) {
          const u = k > 1 ? unit(d.map((v) => v + (w() * dab * 2.4) / Math.max(...q))) : d,
            e = c.map((v, j) => v + u[j] * q[j] * (1 + (B * 0.12) / q[j]));
          b.dab(e, B * (0.75 + r() * 0.35), u.map((v) => v + w() * 0.3), [w(), 1, w()], lean(u.map((v, j) => v / q[j]), e, mid), 0.5, hex(o.bloom), 0.6 + 0.4 * y, 2); // prettier-ignore
        }
        continue;
      }
      b.dab(p, dab * (0.8 + r() * 0.45), face, up, lean(d.map((v, j) => v / q[j]), p, mid), r(), pick(o, r), 0.5 + 0.5 * y + low * 2, r() < 0.7 ? 0 : 1); // prettier-ignore
    }
  }
}
/** the leaves of a clump grow with it. On hills nobody walks up to they are as large as on the trees there, or a wood would be 60 thousand specks */
const dabOf = ({ r, far }) => Math.max(0.06, Math.min(far ? 1 : r > 2 ? 0.55 : 0.32, 0.075 + 0.24 * r));
const GROW = {
  bush(b, o, r) {
    const [w, h, d] = o.size || [1.4, 1, 1.2],
      [x, y, z] = o.at,
      L_ = [];
    const n = Math.max(3, Math.min(9, Math.round((w * d) ** 0.5 * 2.6)));
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + r(),
        q = Math.sqrt(i / n) * 0.62,
        s = 0.62 + r() * 0.3 - q * 0.2,
        hh = h * (0.5 + 0.16 * r()) * (1 - q * 0.45);
      L_.push([[x + Math.cos(a) * q * w * 0.5, y + hh * 0.86, z + Math.sin(a) * q * d * 0.5], [w * 0.36 * s * 1.3, hh, d * 0.36 * s * 1.3]]); // prettier-ignore
    }
    crown(b, o, L_, o.dab || 0.17 + 0.09 * Math.min(w, h, 2), r, [x, y + h * 0.2, z], bellies(L_));
  },
  clump(b, o, r) {
    const [x, y, z] = o.at;
    crown(b, o, clumpOf(o), o.dab || dabOf(o), r, [x, y - o.r * 0.3 * (o.flat || 1), z]);
  },
  tree(b, o, r) {
    const { lumps, limbs, low, mid } = treeOf(o),
      belly = lumps.map((_, i) => (i < low ? 1 + (i % 2) : 3)),
      dab = o.dab || 0.2 + 0.045 * (o.size?.[0] ?? 3.2);
    for (const l of limbs) b.limb(...l, hex(o.trunk || '#6d4a3a'));
    crown(b, o, lumps, dab, r, mid, belly);
    // where a bough goes into its leaves a few hang over it, or it looks sawn off there
    for (let i = 0; i < low; i++) {
      const [c, q] = lumps[i],
        P = [limbs[1 + i * 2][0], limbs[1 + i * 2][1], c],
        at = (t) => [0, 1, 2].map((j) => P[t | 0][j] + (P[(t | 0) + 1][j] - P[t | 0][j]) * (t % 1));
      let t = 0;
      while (t < 1.9 && at(t).reduce((s, v, j) => s + ((v - c[j]) / q[j]) ** 2, 0) > 1.02) t += 0.05;
      const e = at(t),
        way = unit(P[1].map((v, j) => v - P[0][j]));
      for (let k = 0; k < 4; k++) {
        const a = k * 1.57 + r(),
          out = [Math.cos(a) * way[1], -0.35 - 0.3 * r(), Math.sin(a) * way[1]],
          p = e.map((v, j) => v + out[j] * dab * 0.3);
        b.dab(p, dab * (0.8 + r() * 0.3), [way[0] * 0.6 + out[0] * 0.5, -1, way[2] * 0.6 + out[2] * 0.5], [out[0], -0.2, out[2]], [0, -1, 0], 0.3 + r() * 0.6, hex(o.color), 0.1 + belly[i] * 2, 0); // prettier-ignore
      }
    }
  },
  pine(b, o, r) {
    // skirts of branches, each one shape, with a few fingers sticking out below
    const [w, H, d] = o.size || [2, 6, 2],
      [x, y, z] = o.at,
      q = { color: '#3f6b52', ...o },
      n = Math.max(4, Math.min(8, Math.round((H / w) * 1.9))),
      dab = o.dab || 0.2 + w * 0.12,
      mid = [x, y + H * 0.35, z];
    b.limb([x, y - 0.1, z], [x, y + H * 0.8, z], H * 0.024, H * 0.006, hex(o.trunk || '#4a3430'));
    for (let i = 0; i < n; i++) {
      const v = i / n,
        k = (1 - v) ** 0.9 * (0.92 + 0.16 * ((i * 0.618) % 1)) + 0.06,
        h = (H / n) * 0.78,
        c = [x + (r() - 0.5) * w * 0.05, y + H * (0.16 + v * 0.8), z + (r() - 0.5) * d * 0.05];
      b.lump(c, [w * 0.5 * k, h, d * 0.5 * k], hex(q.color), r, mid, o.far);
      const m = Math.max(4, Math.round(((w + d) * 1.3 * k) / dab));
      for (let j = 0; j < m; j++) {
        const a = (j / m) * 6.283 + i + r() * 0.3,
          e = [Math.cos(a), -0.35, Math.sin(a)],
          p = [c[0] + e[0] * w * 0.48 * k, c[1] - h * 0.32, c[2] + e[2] * d * 0.48 * k];
        b.dab(p, dab * (0.8 + r() * 0.4), [-e[2] + (r() - 0.5), (r() - 0.5) * 1.4, e[0] + (r() - 0.5)], e, lean([e[0], 0.1, e[2]], p, mid), r(), pick(q, r), 0.4, 0); // prettier-ignore
      }
    }
  },
  grass(b, o, r) {
    const [w, h, d] = o.size || [2, 0.3, 2],
      n = o.n || Math.round(w * d * 5),
      hh = h || 0.3;
    for (let i = 0; i < n; i++) {
      const p = [o.at[0] + (r() - 0.5) * w, 0, o.at[2] + (r() - 0.5) * d],
        s = hh * (0.6 + r() * 0.8),
        a = r() * 6.28;
      p[1] = o.at[1] + s * 0.46;
      const c = pick(o, r);
      for (let k = 0; k < 2; k++) {
        const t = a + k * 1.5;
        b.dab(
          p,
          s,
          [Math.cos(t), 0.15, Math.sin(t)],
          [(r() - 0.5) * 0.4, 1, (r() - 0.5) * 0.4],
          [0, 1, 0],
          r(),
          c,
          1,
          3,
          1,
        );
      }
    }
  },
  vine(b, o, r) {
    const [w, h, t] = o.size || [1.5, 2, 0.25],
      yw = ((o.yaw || 0) * Math.PI) / 180,
      F = [Math.sin(yw), 0, Math.cos(yw)],
      S = [Math.cos(yw), 0, -Math.sin(yw)],
      dab = o.dab || 0.2,
      R = Math.min(0.42, Math.max(0.2, Math.min(w, h) * 0.3)),
      nx = Math.max(1, Math.round(w / (R * 1.25))),
      ny = Math.max(1, Math.round(h / (R * 1.25))),
      L_ = [];
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < ny; j++) {
        const u = nx > 1 ? (i / (nx - 1)) * 2 - 1 : 0,
          v = (j + 0.5) / ny,
          edge = 0.16 + Math.sin(u * 5 + (o.seed || 0)) * 0.2 + Math.abs(u) * 0.2;
        if (v < edge) continue; // hangs down unevenly
        const s = R * (0.85 + r() * 0.35),
          out = t * (0.7 + 0.5 * r()) - s * 0.75, // most of each lump is inside the wall
          a = u * (w * 0.5 - R * 0.7) + (r() - 0.5) * R * 0.5;
        L_.push([[0, 1, 2].map((k) => o.at[k] + S[k] * a + F[k] * out + (k === 1 ? v * h : 0)), [s, s, s]]);
      }
    crown(b, o, L_, dab, r, [0, 1, 2].map((k) => o.at[k] - F[k] * 1.2 + (k === 1 ? h * 0.35 : 0))); // prettier-ignore
  },
};
export const PLANTS = Object.keys(GROW);
/** Old plants, made of hundreds of loose leaf cards: takes the small cards out of a geometry and gives back the clumps they stood for */
export function gather(geo) {
  const P = geo.attributes.position,
    C = geo.attributes.color,
    ix = geo.index.array,
    keep = [],
    cells = new Map(),
    v = [0, 1, 2].map(() => new THREE.Vector3());
  for (let t = 0; t < ix.length; t += 3) {
    v.forEach((q, j) => q.fromBufferAttribute(P, ix[t + j]));
    const area = X.subVectors(v[1], v[0]).cross(Y.subVectors(v[2], v[0])).length() / 2;
    if (Math.max(v[0].distanceTo(v[1]), v[1].distanceTo(v[2]), v[2].distanceTo(v[0])) > 0.75) {
      keep.push(ix[t], ix[t + 1], ix[t + 2]);
      continue;
    }
    const k = v[0].toArray().map(Math.floor).join(),
      c = cells.get(k) || cells.set(k, { box: new THREE.Box3(), area: 0, col: [0, 0, 0] }).get(k);
    for (const q of v) c.box.expandByPoint(q);
    c.area += area;
    for (let j = 0; j < 3; j++) c.col[j] += [C.getX(ix[t]), C.getY(ix[t]), C.getZ(ix[t])][j] * area;
  }
  if (!cells.size) return null;
  geo.setIndex(P.count > 65535 ? new THREE.Uint32BufferAttribute(keep, 1) : new THREE.Uint16BufferAttribute(keep, 1));
  const beds = new Map(),
    r = dice(5);
  for (const c of cells.values()) {
    if (c.area < 0.06) continue; // a leaf or two on its own is a speck
    const mid = c.box.getCenter(new THREE.Vector3()).toArray(),
      rad = c.box
        .getSize(new THREE.Vector3())
        .toArray()
        .map((q) => Math.max(0.14, Math.min(0.75, q * 0.52))),
      k = mid.map((q) => Math.floor(q / 24)).join();
    if (!beds.has(k)) beds.set(k, new Bed());
    const w = () => (r() - 0.5) * 1.1,
      some = [0, 1, 2].map((i) => [mid.map((q, j) => q + w() * rad[j]), rad.map((q) => q * (0.78 - i * 0.12))]),
      color = toHex(c.col.map((q) => q / c.area));
    crown(beds.get(k), { color, thick: 0.8, far: 1 }, some, 0.24, r, [mid[0], mid[1] - 0.6, mid[2]]);
  }
  return grown(beds);
}
export function plant(list, o = {}) {
  const size = o.chunk || 24,
    beds = new Map();
  list.forEach((q, i) => {
    const k = Math.floor(q.at[0] / size) + ',' + Math.floor(q.at[2] / size);
    if (!beds.has(k)) beds.set(k, new Bed());
    GROW[q.kind || 'bush'](beds.get(k), q, dice((q.seed ?? i) * 131 + 17));
  });
  return grown(beds, o.one);
}
const FINE = 40;
function grown(beds, one) {
  const g = new THREE.Group(),
    [leaf, solid] = materials();
  for (const b of beds.values()) {
    if (b.pos.length) {
      const q = new THREE.InstancedBufferGeometry(),
        a = (n, v, s) => q.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(v), s));
      q.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3)); // prettier-ignore
      q.setIndex([0, 1, 2, 0, 2, 3]);
      a('iPos', b.pos, 4);
      a('iRot', b.rot, 4);
      a('iNor', b.nor, 4);
      a('iCol', b.col, 4);
      a('iTip', b.tip, 2);
      q.instanceCount = b.pos.length / 4;
      const box = new THREE.Box3(),
        v = new THREE.Vector3();
      for (let i = 0; i < b.pos.length; i += 4) box.expandByPoint(v.set(b.pos[i], b.pos[i + 1], b.pos[i + 2]));
      box.expandByScalar(0.6);
      q.boundingBox = box;
      q.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
      const m = new THREE.Mesh(q, leaf);
      m.castShadow = false; // the clumps cast: one round shadow, not a frayed one
      m.name = 'leaves';
      g.add(m);
    }
    if (b.P.length) {
      const q = new THREE.BufferGeometry(),
        a = (n, v, s) => q.setAttribute(n, new THREE.BufferAttribute(new Float32Array(v), s));
      // both ways of drawing them lie in one geometry, first the fine one. From FINE metres on the plain one is drawn: there its corners are under a pixel
      const n = b.P.length / 3,
        less = !one && b.plain.P.length / 3 < n;
      a('position', less ? b.P.concat(b.plain.P) : b.P, 3);
      a('normal', less ? b.N.concat(b.plain.N) : b.N, 3);
      a('color', less ? b.C.concat(b.plain.C) : b.C, 4);
      const m = new THREE.Mesh(q, solid);
      if (less) {
        const box = new THREE.Box3().setFromBufferAttribute(q.attributes.position);
        q.setDrawRange(0, n);
        m.onBeforeRender = (_, s, cam) => (box.distanceToPoint(X.setFromMatrixPosition(cam.matrixWorld)) > FINE ? q.setDrawRange(n, b.plain.P.length / 3) : q.setDrawRange(0, n)); // prettier-ignore
      }
      m.castShadow = m.receiveShadow = true;
      m.name = 'boughs';
      g.add(m);
    }
  }
  g.dispose = () => g.traverse((m) => m.geometry?.dispose());
  return g;
}
