// What the ground of the mountain looks like: grass, scrub, scree, the trail, whitewash, snow, and the rock. The shapes come from land.js; here
// every point of the picture finds out what lies there and gets one flat colour with a clean edge. That is quicker to load than cutting the ground
// into coloured pieces, and the edges stay sharp when one stands on them.
// What is where (how far from the trail, the water, the snow) is worked out once and kept in a small picture, chart().
import { THREE } from '../../../render.js';
import { lin, dice } from '../../../map/shape.js';
import { LAND, trodden, wet, snowAt, slopeAt, SLOPE, BARE, WASHED, smooth } from './beds.js';
import { white } from './letter.js';
import { C } from './look.js';
const { min, max, hypot } = Math,
  v3 = (h) => `vec3(${lin(h).map((v) => v.toFixed(4)).join(', ')})`,
  DOT = 0.25,
  W = Math.ceil((LAND.x1 - LAND.x0) / DOT),
  D = Math.ceil((LAND.z1 - LAND.z0) / DOT);
/** r: metres outside the trodden line, -1..3. g: metres inside the snow or the whitewash, -1..1. b: metres outside the water, -1..3. a: up to 0.42 washed out, over it bare rock */
export function chart() {
  const d = new Uint8Array(W * D * 4),
    byte = (v) => max(0, min(255, Math.round(v * 255)));
  for (let j = 0; j < D; j++)
    for (let i = 0; i < W; i++) {
      const x = LAND.x0 + (i + 0.5) * DOT, z = LAND.z0 + (j + 0.5) * DOT, k = (j * W + i) * 4; // prettier-ignore
      let g = -1,
        a = 0;
      if (z > 2) g = -snowAt(x, z)[0];
      else if (z < -30 && x > -16 && x < 6) g = white(...slopeAt(x, z).slice(0, 2));
      for (const [u, v, r] of BARE) if (Math.abs(x - u) < r + 1 && Math.abs(z - v) < r + 1) a = max(a, smooth((r + 0.8 - hypot(x - u, z - v)) / 1.2)); // prettier-ignore
      for (const [u, v, r] of WASHED) if (Math.abs(x - u) < r + 1 && Math.abs(z - v) < r + 1) a = max(a, 0.42 * smooth((r + 0.4 - hypot(x - u, z - v)) / 0.9)); // prettier-ignore
      d[k] = byte((trodden(x, z) + 1) / 4);
      d[k + 1] = byte((g + 1) / 2);
      d[k + 2] = byte((wet(x, z)[0] + 1) / 4);
      d[k + 3] = byte(a);
    }
  return d;
}
const picture = (d, w, h, f, wrap) => {
  const t = new THREE.DataTexture(d, w, h, f, THREE.UnsignedByteType);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.needsUpdate = true;
  return t;
};
/** 128 by 128 numbers between 0 and 1, the same every time */
const grain = () => {
  const r = dice(7);
  return picture(Uint8Array.from({ length: 128 * 128 }, () => r() * 255), 128, 128, THREE.RedFormat, 1);
};
const PARS = /* glsl */ `
varying vec3 sP; varying vec3 sN;
uniform sampler2D uMap, uNoise;
float sNoise(vec2 p) { vec2 i = floor(p), f = p - i; return textureLod(uNoise, (i + f * f * (3. - 2. * f) + .5) / 128., 0.).r; }
float sHash(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float sCut(float k, float w) { return clamp(k / max(w, 1e-5) + .5, 0., 1.); }
// stones lying close: x how far inside the nearest one, y its number
vec2 sStones(vec2 q) { vec2 i = floor(q), f = q - i; float a = 9., b = 9., h = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)); float k = sHash(i + g); vec2 o = g + .5 + .7 * (vec2(sHash(i + g + 5.), k) - .5) - f; float l = dot(o, o); if (l < a) { b = a; a = l; h = k; } else if (l < b) b = l; }
  return vec2(sqrt(b) - sqrt(a), h); }`;
const PAINT = /* glsl */ `
if (vColor.r > 1.5) {
  vec2 p = sP.xz; float px = max(length(fwidth(sP)) * .7, 1e-5), y = sP.y, up = normalize(sN).y; vec3 c;
  float n1 = sNoise(p * .19 + 3.), n2 = sNoise(p * .8 + 17.), n3 = sNoise(p * 3.1 + 5.), close = 1. - smoothstep(.02, .06, px);
  if (vColor.r > 2.5) {
    // ---- rock: large quiet planes, grey with a little warmth in it, here and there a bed line that breaks off, a crack, a dark streak where water comes down
    float t = vColor.g, h = vColor.b * 8., u = p.x * .72 + p.y * .92, w1 = sNoise(vec2(u * .13 + 4., y * .2)), w2 = sNoise(vec2(u * .55, y * .42 + 9.)), w3 = sNoise(vec2(u * 2.3, y * 1.9 + 3.));
    float g = w1 * .55 + w2 * .45;
    c = mix(${v3(C.rock.mid)}, ${v3(C.rock.low)}, sCut(.45 - g, .012 + px * .3));
    c = mix(c, ${v3(C.rock.top)}, sCut(g - .6 + (w3 - .5) * .05, .012 + px * .3));
    c = mix(c, ${v3(C.rock.warm)}, sCut(sNoise(vec2(u * .09 + 31., y * .16)) - .7, .012 + px * .3) * .75);
    { float q = h * (1. - t), v = u * 1.5 + (sNoise(vec2(3., y * .9)) - .5) * .5, r = sNoise(vec2(v, 40.)), l = r - .66 - q * .05 - .1 * sNoise(vec2(u * 4., y * 1.3)); // from the lip down, thinner and thinner
      c = mix(c, ${v3(C.rock.stain)}, sCut(l, .015 + px * .9) * .55 * step(1.6, h)); }
    float s = (y + (sNoise(vec2(u * .16, 2.)) - .5) * 1.3 + u * .03) * .55, sl = abs(fract(s) - .5), at = sNoise(vec2(u * .32, floor(s) * 7.3 + 1.));
    c = mix(c, ${v3(C.rock.line)}, sCut((at - .58) * .16 - sl, px * .55) * .72 * step(.9, h));
    float cr = u * .21 + (sNoise(vec2(9., y * .55)) - .5) * .3 + (sNoise(vec2(5., y * 2.1)) - .5) * .06, cl = abs(fract(cr) - .5) / .21, ch = sHash(vec2(floor(cr), 3.));
    c = mix(c, ${v3(C.rock.line)}, sCut((.05 + .05 * w3) * smoothstep(.1, .5, sNoise(vec2(floor(cr) * 3.7, y * .4)) - .2) - cl, px) * step(.55, ch) * .8 * step(1.6, h));
    // its lip catches the light, grass hangs over it; at its foot it is dusty
    c = mix(c, ${v3(C.rock.lip)}, sCut(t * h - h + .5 * (w2 - .42), px) * .7);
    c = mix(c, ${v3(C.alp.c[0])}, sCut(t * h - h + 1.1 * (w2 - .4) + .4 * (w3 - .4), px));
    c = mix(c, ${v3(C.rock.talus)}, sCut(.22 + .5 * (w2 - .5) - t * h, px) * .8);
  } else {
    vec4 m = texture2D(uMap, (p - vec2(${LAND.x0.toFixed(1)}, ${LAND.z0.toFixed(1)})) / vec2(${(W * DOT).toFixed(2)}, ${(D * DOT).toFixed(2)}));
    float way = m.r * 4. - 1., sn = m.g * 2. - 1., wt = m.b * 4. - 1., b = n1 * .6 + n2 * .4, wob = (n2 - .5) * .22 + (n3 - .5) * .22, steep = 1. - up;
    float bw = max(fwidth(b), 1e-4) * 1.3;
    // ---- what grows: dry gold and litter in the camp, a green meadow, thin yellow grass up high
    float hi = y + (n1 - .5) * 4.;
    vec3 a0 = ${v3(C.forest.c[0])}, a1 = ${v3(C.forest.c[1])}, a2 = ${v3(C.forest.c[2])}, a3 = ${v3(C.forest.c[3])};
    float k = sCut(hi - 1.7, .1 + px); a0 = mix(a0, ${v3(C.turf.c[0])}, k); a1 = mix(a1, ${v3(C.turf.c[1])}, k); a2 = mix(a2, ${v3(C.turf.c[2])}, k); a3 = mix(a3, ${v3(C.turf.c[3])}, k);
    k = step(6.2, y) * step(y, 8.6) * step(-16., p.y) * step(4., p.x); a0 = mix(a0, ${v3(C.meadow.c[0])}, k); a1 = mix(a1, ${v3(C.meadow.c[1])}, k); a2 = mix(a2, ${v3(C.meadow.c[2])}, k); a3 = mix(a3, ${v3(C.meadow.c[3])}, k);
    k = sCut(hi - 17., .1 + px); a0 = mix(a0, ${v3(C.alp.c[0])}, k); a1 = mix(a1, ${v3(C.alp.c[1])}, k); a2 = mix(a2, ${v3(C.alp.c[2])}, k); a3 = mix(a3, ${v3(C.alp.c[3])}, k);
    c = mix(a0, a1, sCut(.43 - b, bw)); c = mix(c, a2, sCut(b - .57 + (n3 - .5) * .06, bw * 1.3));
    c = mix(c, a3, sCut(n2 * .6 + n3 * .4 - .7, .02 + px * .6) * .8);
    // blades and dry stalks, close by only
    if (close > 0.) { vec2 q = p * vec2(9., 5.); float l = sNoise(q + n3 * 3.); c = mix(c, mix(a1, a2, step(.5, n3)), sCut(l - .72, .05 + px * 5.) * close * .7); }
    // scrub that the autumn has got at, in dabs, on the slopes
    { vec2 q = p * .95 + (n3 - .5) * .5, i = floor(q), f = fract(q) - .5; float h = sHash(i + 3.); f += (vec2(sHash(i + 7.), h) - .5) * .5; float r = .2 + .25 * h - length(f) - (n3 - .5) * .2;
      vec3 l = h > .82 ? ${v3('#b8703a')} : h > .62 ? ${v3('#c0923e')} : ${v3('#6f7f42')};
      float on = step(.3, h) * sCut(n1 - .4, .02) * smoothstep(.04, .12, steep) * smoothstep(.55, .42, steep) * step(.7, way);
      c = mix(c, l * .74, sCut(r, px * .9) * on); c = mix(c, l, sCut(r - .07 + f.x * .12 - f.y * .1, px * .9) * on); }
    // ---- scree: where it is steep and in the gullies. Grey, in stones of all sizes
    float sc = max((steep - .2) * 2.6, vColor.g * smoothstep(.03, .12, steep) * 1.1 - .25) + (n1 - .5) * .9 + (n2 - .5) * .3 - .12;
    vec3 g0 = mix(${v3(C.scree.c[0])}, ${v3(C.scree.c[1])}, sCut(n2 - .5, .03 + px));
    if (px < .16) { vec2 s = sStones(p * 1.15 + n3 * .3); vec3 st = s.y > .85 ? ${v3(C.scree.c[3])} : s.y > .68 ? ${v3(C.scree.c[1])} : ${v3(C.rock.low)};
      g0 = mix(g0, st, sCut(s.x - .16, px * 3.) * (1. - smoothstep(.08, .16, px)) * step(.55, s.y)); }
    c = mix(c, g0, sCut(sc, max(fwidth(sc), 1e-4) * 1.3));
    // and where nothing holds, the rock itself
    float ro = steep - .5 + (n2 - .5) * .16; c = mix(c, mix(${v3(C.rock.low)}, ${v3(C.rock.mid)}, sCut(n1 * .5 + n3 * .5 - .5, .03 + px)), sCut(ro, max(fwidth(ro), 1e-4) * 1.4));
    // ---- the bed of the creek and its wet banks
    c = mix(c, mix(${v3(C.mud[0])}, ${v3(C.mud[1])}, sCut(n3 - .5, .05 + px)), sCut(.34 + wob * 1.6 - wt, px) * .85);
    if (wt < .3) { vec2 s = sStones(p * 2.6); c = mix(c, mix(${v3(C.bed[0])}, ${v3(C.bed[1])}, s.y), sCut(.02 + wob * .5 - wt, px) * mix(.75, 1., sCut(s.x - .12, px * 3.))); }
    // ---- the trail: earth, and in its middle dust, stones trodden in, grass that reaches over its edge
    float on = -way + wob * .8 + (sNoise(p * 7.3) - .5) * .12, tw = px * 1.1;
    float near = sCut(on + .3 + (n2 - .5) * .5, .1 + px); c = mix(c, a3 * .92, near * .55); // the grass beside it is trampled
    vec3 e = mix(${v3(C.dirt[0])}, ${v3(C.dirt[1])}, sCut(n2 * .5 + n3 * .5 - .52, .03 + px));
    e = mix(e, ${v3(C.dust[0])}, sCut(on - .3 - (n2 - .5) * .7, .02 + px)); e = mix(e, ${v3(C.dust[1])}, sCut(n3 - .68, .04 + px) * .7);
    e = mix(e, ${v3(C.mud[0])}, sCut(.9 + (n2 - .5) * .9 - wt, .04 + px) * .85);
    if (px < .07) { vec2 s = sStones(p * 2.3 + n2); e = mix(e, s.y > .965 ? ${v3(C.rock.top)} : s.y > .93 ? ${v3(C.rock.low)} : ${v3(C.dirt[1])}, sCut(s.x - .3, px * 3.) * step(.88, s.y) * .8 * (1. - smoothstep(.035, .07, px))); }
    e = mix(e, mix(${v3(C.slab[0])}, ${v3(C.slab[1])}, sCut(n2 - .5, .02 + px)), sCut(m.a - .62 + wob * 1.1, .05 + px));
    c = mix(c, a1 * .82, sCut(on + .05, tw) * .9); c = mix(c, e, sCut(on, tw));
    c = mix(c, a2, sCut(on, tw) * sCut(n3 + n2 * .5 - 1.06 - on * .4, .03 + px) * .9); // a tuft in the middle of it
    // ---- bare rock and washed-out earth beside it
    float raw = m.a - .22 + wob * .8; c = mix(c, mix(${v3(C.dirt[1])}, g0, sCut(n3 - .46, .04 + px)), sCut(raw, .04 + px) * (1. - sCut(on, tw)) * smoothstep(.5, .38, steep));
    float br = m.a - .62 + wob * 1.1; c = mix(c, mix(${v3(C.slab[0])}, ${v3(C.slab[1])}, sCut(b - .5, bw)), sCut(br, .04 + px) * (1. - sCut(on, tw)));
    // ---- snow, or in the gully the whitewash: worn, with the ground showing where the rain has run
    float in0 = sn + wob * .35;
    if (p.y > 0. && sn > -.95) { // the summer has eaten into its sides: bays of all sizes
      float q = sNoise(p * vec2(.5, .8) + 21.), r = sNoise(p * 1.7 + 11.);
      in0 = sn - .62 * smoothstep(.35, .85, q) - .2 * (r - .3) + wob * .3;
    }
    if (in0 > -.2) {
      if (p.y > 0.) { float s = sNoise(p * vec2(.35, 1.1) + 8.); vec3 w = mix(${v3(C.snow[0])}, ${v3(C.snow[1])}, sCut(s - .55, .02 + px * .4)); w = mix(w, ${v3(C.snow[2])}, sCut(.16 + .2 * n2 - in0, px));
        c = mix(c, ${v3(C.snowCut)}, sCut(in0 + .02 + .06 * n2, px)); c = mix(c, w, sCut(in0 - .05 - .1 * n3, px)); }
      else { vec2 s = sStones(p * 2.7 + n3 * .4); float bare = n2 * .5 + n3 * .5; vec3 w = mix(${v3(C.wash[0])}, ${v3(C.wash[1])}, sCut(.13 - s.x, px * 2.5) * .9 + .1 * step(.6, s.y));
        float e1 = in0 - .5 * max(0., bare - .62) - .16 * sCut(.1 - s.x, px * 2.);
        c = mix(c, w, sCut(e1, px * 1.2) * mix(1., .35, sCut(bare - .74, .03 + px))); }
    }
  }
  diffuseColor.rgb = c;
}
`;
/** takes over the paint of everything that is `ground` here; ordinary colours stay as they are. Gives { drop() } */
export function dress(mesh) {
  const m = mesh.material,
    U = { uMap: { value: picture(chart(), W, D, THREE.RGBAFormat) }, uNoise: { value: grain() } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 sP; varying vec3 sN;').replace('#include <begin_vertex>', '#include <begin_vertex>\n sP = position; sN = normal;'); // prettier-ignore
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + PARS).replace('#include <color_fragment>', '#include <color_fragment>\n' + PAINT); // prettier-ignore
  };
  m.customProgramCacheKey = () => 'timp ground';
  m.needsUpdate = true;
  return { drop: () => (U.uMap.value.dispose(), U.uNoise.value.dispose()) };
}
