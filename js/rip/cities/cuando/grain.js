// What land and water share: a small picture of noise, drawn once, and the few lines that cut clean shapes out of it. Nothing here is measured
// with fwidth inside a loop or an if: the compiler would work for seconds.
import { THREE } from '../../../render.js';
import { lin } from '../../../map/shape.js';
/** a colour for a shader */
export const v3 = (h) => `vec3(${lin(h).map((v) => v.toFixed(4))})`;
export const U = { uRt: { value: 0 }, uRn: { value: null } };
export const NOISE = /* glsl */ `
uniform float uRt; uniform sampler2D uRn;
float rN(vec2 p) { vec2 i = floor(p), f = p - i; return textureLod(uRn, (i + f * f * (3. - 2. * f) + .5) / 128., 0.).r; }
float rC(float k, float w) { return clamp(k / w + .5, 0., 1.); }
// long shapes that keep about their size in the picture, however far off they are
float rL(vec2 p, float far) { float l = log2(max(far, 12.) / 12.), i = floor(l), m = smoothstep(.25, .75, l - i), a = exp2(-i);
  return mix(rN(p * a + i * 7.3), rN(p * a * .5 + i * 7.3 + 7.3), m); }
`;
/** 128 by 128 numbers between 0 and 1, the same every time */
export function grain() {
  const n = 128,
    d = new Uint16Array(n * n);
  let s = 11;
  for (let i = 0; i < d.length; i++) (s = (Math.imul(s, 1103515245) + 12345) >>> 0), (d[i] = THREE.DataUtils.toHalfFloat((s >>> 8) / 16777216));
  const t = new THREE.DataTexture(d, n, n, THREE.RedFormat, THREE.HalfFloatType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
