// The skin of the land and the water: one paint for the forest floor, the trail, the bluff, the beach, the creek and the sound. The shapes come from
// ground.js; here every point of the picture finds out what lies there and gets one flat colour with a clean edge. After rain: puddles in the trail with
// the sky and the trunks in them, wet pebbles, light that lies on the sound in long lenses.
// What is where (how far from the trail, how far from the creek, where puddles stand) is worked out once and kept in a small picture, `MAP`.
import { THREE } from '../../../render.js';
import { lin, dice } from '../../../map/shape.js';
import { EASY } from '../../../paint/ease.js';
import { WAY, STREAM, PADS, SEA, step, X0, X1, Z0, Z1 } from './ground.js';
import { C } from './look.js';
const { sin, cos, min, max } = Math,
  v3 = (h) => `vec3(${lin(h).map((v) => v.toFixed(4))})`,
  half = THREE.DataUtils.toHalfFloat;
/** puddles: [x, z, half length, half width, turn] */
export const PUDDLES = [[24.6, 24.0, 1.1, 0.6, 0.3], [19.2, 22.3, 0.8, 0.42, -0.4], [6.6, 20.5, 0.9, 0.45, 0.1], [-0.6, 18.5, 0.6, 0.34, -0.5], [-9.4, 15.7, 0.8, 0.5, 0.9], [-13.2, 7.4, 0.5, 0.7, 0.1], [-8.0, 2.6, 0.9, 0.5, 0.4], [-7.2, -4.6, 0.7, 0.36, 0.5], [-15.6, -5.3, 0.8, 0.4, 0], [28.6, 2.6, 0.45, 0.8, 0], [29.6, 12.4, 0.42, 0.8, 0.2], [5.9, 1.9, 0.9, 0.55, 0.8], [-13.6, 14.4, 1.0, 0.6, 0.7], [-2, -20.0, 2.2, 0.6, 0.1], [11, -20.9, 1.8, 0.5, -0.1], [-12, -21.4, 1.6, 0.55, 0.2]]; // prettier-ignore
/** the beds of the bluff from the top: how high each begins, its colour */
const BEDS = [[9, '#96705c'], [-2.0, '#ead2a6'], [-4.5, '#ab8c7c'], [-5.0, '#d8b498'], [-7.3, '#92767a'], [-7.7, '#dcc4a0'], [-9.9, '#c6a98c'], [-11.9, '#b8957c']];
const N = [384, 320],
  FAR = 9.5;
/** r: metres to the edge of the trail, below 0 on it. g: the depth of a puddle, above 0 inside. b: metres to the water of the creek. a: one of the level rounds */
function chart() {
  const n = N[0] * N[1],
    d = new Uint16Array(n * 4),
    sx = (X1 - X0) / N[0],
    sz = (Z1 - Z0) / N[1],
    /** f(x, z, k) for every dot of the picture that lies within r metres of a place */
    round = (u, v, r, f) => {
      const i1 = min(N[0] - 1, Math.floor((u + r - X0) / sx)),
        j1 = min(N[1] - 1, Math.floor((v + r - Z0) / sz));
      for (let j = max(0, Math.floor((v - r - Z0) / sz)); j <= j1; j++)
        for (let i = max(0, Math.floor((u - r - X0) / sx)); i <= i1; i++) f(X0 + sx * (i + 0.5) - u, Z0 + sz * (j + 0.5) - v, j * N[0] + i); // prettier-ignore
    },
    /** metres to the edge of the nearest of these, FAR where there is none */
    way = (L) => {
      const q = new Float32Array(n).fill(FAR);
      for (const [u, v, , w = 0] of L) round(u, v, FAR + w, (x, z, k) => { const e = Math.sqrt(x * x + z * z) - w; if (e < q[k]) q[k] = e; }); // prettier-ignore
      return q;
    },
    g = new Float32Array(n).fill(-1);
  for (const [u, v, l, w, t] of PUDDLES)
    round(u, v, 2.4 * max(l, w), (x, z, k) => {
      const p = (x * cos(t) + z * sin(t)) / l,
        q = (z * cos(t) - x * sin(t)) / w,
        e = Math.sqrt(p * p + q * q) + 0.14 * sin(Math.atan2(q, p) * 3 + u) + 0.07 * sin(Math.atan2(q, p) * 5 - v);
      g[k] = max(g[k], 1 - e);
    });
  const T = [way(WAY), g, way(STREAM), way(PADS.map(([u, v, r]) => [u, v, 0, r]))];
  for (let k = 0; k < n; k++) for (let c = 0; c < 4; c++) d[k * 4 + c] = half(T[c][k]);
  const t = new THREE.DataTexture(d, N[0], N[1], THREE.RGBAFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
/** 128 by 128 numbers between 0 and 1, the same every time */
function grain() {
  const n = 128,
    d = new Uint16Array(n * n),
    r = dice(7);
  for (let i = 0; i < d.length; i++) d[i] = half(r());
  const t = new THREE.DataTexture(d, n, n, THREE.RedFormat, THREE.HalfFloatType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
const PARS = /* glsl */ `
varying vec3 sP; varying vec3 sN;
uniform float uT; uniform vec4 uMe; uniform sampler2D uMap, uNoise;
float sNoise(vec2 p) { vec2 i = floor(p), f = p - i; return textureLod(uNoise, (i + f * f * (3. - 2. * f) + .5) / 128., 0.).r; }
float sHash(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float sCut(float k, float w) { return clamp(k / max(w, 1e-5) + .5, 0., 1.); }
// long lens shapes that keep about the same size in the picture, however far off
float sLens(vec2 p, float far) { float l = log2(max(far, 14.) / 14.), i = floor(l), m = smoothstep(.25, .75, l - i), a = exp2(-i);
  return mix(sNoise(p * a + i * 7.3), sNoise(p * a * .5 + i * 7.3 + 7.3), m); }
// what lies in still water: the sky, and trunks that stand round it, by the direction one looks in
vec3 sMirror(vec3 v, float px) {
  float a = atan(v.x, -v.z), y = -v.y / max(length(v), .01), t = sNoise(vec2(a * 7., 3.)) * .7 + sNoise(vec2(a * 19., 9.)) * .3;
  vec3 c = mix(${v3('#e8f1ea')}, ${v3('#a9d2e4')}, smoothstep(.2, .8, y));
  return mix(c, ${v3('#4e6a5c')}, sCut(t - .56 - y * .22, .03));
}
// a puddle: the blue of the sky over you, a cloud in it, the firs along its far edge
vec3 sPool(vec3 v) {
  float a = atan(v.x, -v.z), y = -v.y / max(length(v), .01), t = sNoise(vec2(a * 9., 3.)) * .6 + sNoise(vec2(a * 31., 9.)) * .4, k = sNoise(vec2(a * 5. + 2., y * 11.)) * .7 + sNoise(vec2(a * 13., y * 24. + 5.)) * .3;
  vec3 c = mix(${v3('#86bfd6')}, ${v3('#4d8fb6')}, smoothstep(.12, .6, y));
  c = mix(c, ${v3('#dfeef0')}, sCut(k - .6, .02));
  return mix(c, ${v3('#3f5d5a')}, sCut(t - .47 - y * .9, .02));
}`;
const PAINT = /* glsl */ `
{
  vec2 p = sP.xz; vec3 V = sP - cameraPosition; float far = length(V), px = max(length(fwidth(p)) * .8, 1e-5);
  float id = vColor.r; vec3 c = vColor.rgb;
  if (id > 3.5) {
    // ---- the sound: grey-green at the pebbles, blue further out, light on it in long lenses
    float d = -23.6 - p.y + (sNoise(vec2(p.x * .13, 2.)) - .5) * 3. + .35 * sin(uT * .5 + p.x * .12), far0 = smoothstep(5., 30., d);
    float e = (sNoise(p * vec2(.07, .15) + vec2(uT * .02, 0.)) - .5) * 2.;
    c = mix(${v3(C.sea[0])}, ${v3(C.sea[1])}, sCut(d - 1.6 + e * .8, px));
    c = mix(c, ${v3(C.sea[2])}, sCut(d - 5. + e * 2.5, px * 1.2));
    c = mix(c, ${v3(C.sea[3])}, sCut(d - 16. + e * 7., px * 1.5));
    c = mix(c, ${v3(C.sea[4])}, sCut(d - 60. + (sNoise(p * vec2(.012, .04)) - .5) * 60., px * 1.6));
    c = mix(c, ${v3(C.sea[5])}, sCut(d - 200. + (sNoise(p * vec2(.003, .01)) - .5) * 220., px * 1.6));
    float lw = clamp(px * exp2(-floor(log2(max(far, 14.) / 14.) + .5)), .004, .3);
    float s1 = sLens(p * vec2(.10, .5) + vec2(uT * .04, uT * .07), far), s2 = sLens(p * vec2(.16, .95) + vec2(-uT * .05, uT * .06) + 40., far);
    c = mix(c, c * vec3(.78, .88, .94), sCut(s1 - .66, lw * .7) * far0 * .8);
    c = mix(c, ${v3(C.shine)}, sCut(s2 - .8, lw) * far0 * .8);
    // the low sun lies on it on the right
    float glad = smoothstep(.55, .95, dot(normalize(V.xz), normalize(uSunDir.xz) * vec2(1., -1.)));
    c = mix(c, ${v3('#fff3cf')}, sCut(s2 - .8 + glad * .22, lw) * glad * .9);
    // small waves come in and leave a thin white line
    for (int k = 0; k < 2; k++) { float q = fract(uT * .11 + float(k) * .5), a = 1.1 - 2.6 * q + .45 * sin(p.x * .3 + float(k) * 2.) + .2 * sin(p.x * .9 + uT * .4);
      c = mix(c, vec3(.96, .99, .97), sCut(.07 + .16 * sin(q * 3.14) * sNoise(vec2(p.x * 1.4, uT * .3)) - abs(-d + .4 - a) * .55, px) * sin(q * 3.14)); }
    float r = distance(p, uMe.xy); if (r < 1.8) c = mix(c, vec3(.93, .98, .97), uMe.z * sCut(.035 * (1.8 - r) - abs(fract(r * 1.5 - uT * .8) - .5) * .5, px) * step(.24, r));
  } else if (id > 2.5) {
    // ---- the creek: clear brown over its stones, white where it falls
    float s = vColor.g, k = vColor.b, fall = smoothstep(.93, .72, sN.y);
    float edge = .86 + .16 * sNoise(vec2(s * 1.7, k > 0. ? 3. : 8.)) - abs(k);
    c = mix(${v3('#6f8f86')}, ${v3('#8fb5a8')}, sCut(sNoise(p * 2.1) - .55, .04 + px));
    c = mix(c, sMirror(V, px), sCut(sNoise(vec2(k * 2.2, s * .5 - uT * .16) + 7.) - .5, .03 + px) * .75);
    float run = sNoise(vec2(k * 7. + sin(s * .8) * .6, s * .9 - uT * (1.1 + 1.2 * fall)));
    c = mix(c, ${v3('#eef8f2')}, sCut(run - mix(.77, .36, fall), .05 + px * .6));
    c = mix(c, ${v3('#f8fcf6')}, sCut(.1 - edge + .08 * run, px));
    if (edge < 0.) discard;
  } else if (id > 1.5) {
    vec4 m = texture2D(uMap, (p - vec2(${X0.toFixed(1)}, ${Z0.toFixed(1)})) / vec2(${(X1 - X0).toFixed(1)}, ${(Z1 - Z0).toFixed(1)}));
    float n1 = sNoise(p * .23 + 3.), n2 = sNoise(p * .9 + 17.), n3 = sNoise(p * 3.1 + 5.), up = sN.y, wob = (n2 - .5) * .7 + (n3 - .5) * .22, calm = 1. - smoothstep(.04, .16, px);
    float on = -(m.r + wob * .55); // above 0 on the trail
    // ---- the forest floor: needles, and moss in large soft-cornered sheets on them
    // on a slope the needles have slid into long drifts, dry and pale on top, and the moss comes down over them in tongues
    float b = n1 * .62 + n2 * .38, side = smoothstep(.985, .955, up), slid = sin(sP.y * 4.4 + n2 * 4.2 + n1 * 5.), sw = max(fwidth(slid), 1e-4) * 1.4;
    c = mix(${v3(C.duff)}, ${v3(C.duff2)}, sCut(n2 - .56, max(fwidth(n2), 1e-4) * 1.4));
    c = mix(c, c * vec3(.8, .74, .84), sCut(slid - .1, sw) * side); c = mix(c, ${v3('#a9714f')}, sCut(slid - .45, sw) * side);
    float ms = b - .43 + .1 * side * smoothstep(.62, .3, abs(sNoise(vec2(p.x * .55 + 3., p.y * .16)) - .72) * 2.) + .1 * smoothstep(3., 0., m.b) - .16 * smoothstep(.8, 0., m.r) + .1 * smoothstep(5., 9., m.r) + .13 * smoothstep(.96, .84, up);
    float mw = max(fwidth(ms), 1e-4) * 1.4; // the edge is as sharp up close as further off
    c = mix(c, ${v3(C.moss3)}, sCut(ms + .035, mw));
    c = mix(c, ${v3(C.moss)}, sCut(ms, mw));
    c = mix(c, ${v3(C.moss2)}, sCut(ms - .11 + (n3 - .5) * .05, mw * 1.3));
    // clover leaves and small stars, close by only
    if (px < .03) { vec2 q = p * 4.2, i = floor(q), f = fract(q) - .5; float h = sHash(i), a = atan(f.y, f.x) + h * 6.3, r = length(f);
      float leaf = .3 * (.55 + .45 * cos(a * 3.)) * step(.5, h) - r; vec3 lc = h > .93 ? ${v3('#fff6e4')} : h > .72 ? ${v3('#b9cc5c')} : ${v3('#6a9440')};
      c = mix(c, lc, sCut(leaf, px * 4.) * step(0., ms + .02) * (1. - smoothstep(.018, .03, px))); }
    // ---- the trail: packed earth, lighter where feet go, dark and wet at its edge, roots and small stones pressed into it
    float t = sCut(on, px), mid = sCut(on - .36 - (n2 - .5) * .5, px);
    vec3 e = mix(${v3(C.path3)}, ${v3(C.path)}, sCut(on - .12, px)); e = mix(e, ${v3(C.path2)}, mid * .85);
    if (px < .05) { vec2 q = p * 2.6; q += .5 * vec2(sNoise(p * 1.3), sNoise(p * 1.3 + 5.)); vec2 i = floor(q), f = fract(q) - .5; float h = sHash(i + 9.);
      f += (vec2(sHash(i + 7.), h) - .5) * .5; float r = length(f * vec2(1., 1.5));
      e = mix(e, h > .8 ? ${v3('#c9b0a4')} : ${v3(C.path3)}, sCut(.1 + .1 * h - r, px * 3.) * step(.55, h) * (1. - smoothstep(.03, .05, px))); }
    // needles and yellow leaves have blown on it
    if (px < .05) { vec2 q = p * 1.45 + 3.; vec2 i = floor(q), f = fract(q) - .5; float h = sHash(i + 31.); f += (vec2(sHash(i + 17.), sHash(i + 23.)) - .5) * .6;
      float a = atan(f.y, f.x) + h * 40., r = length(f), star = .17 * (.62 + .38 * abs(cos(a * 2.5))) - r;
      vec3 y = h > .86 ? ${v3(C.maple)} : h > .74 ? ${v3(C.maple3)} : ${v3('#d98a4a')};
      float w = step(.62, h) * (1. - smoothstep(.03, .05, px)) * sCut(star, px * 1.6);
      e = mix(e, y, w); c = mix(c, y, w * step(.84, h)); }
    c = mix(c, e, t);
    // ---- the bluff: soil, sand, pink clay and blue clay in beds of unequal height. Rain has cut flutes into it and the beds bend down in them; grass hangs over the lip
    float al = p.x + p.y * .55, dh = max(fwidth(sP.y), 1e-4) * .8, tuft = sNoise(vec2(al * 1.4, 6.));
    float cliff = sCut(.7 - up + (n1 - .5) * .22 - .2 * tuft * smoothstep(-3.6, -.8, sP.y), max(fwidth(up - n1 * .22), 1e-4) * 1.4) * step(sP.y, -.6) * step(p.y, 2.);
    float cut = sNoise(vec2(al * .6, sP.y * .06 + 4.)), deep = .16 + .16 * smoothstep(-1., -11., sP.y), h = sP.y + (n2 - .5) * .3 + (n3 - .5) * .08 + .4 * sin(al * .21) - .6 * smoothstep(deep + .12, deep - .05, cut);
    vec3 k0 = ${v3(BEDS[0][1])};
${BEDS.slice(1).map(([y, c], i) => `    { float q = ${y.toFixed(2)} - h, w = .1 + .5 * sNoise(vec2(al * .45, ${(i * 7 + 2).toFixed(1)}));
      k0 = mix(k0, k0 * 1.13, sCut(q + .1, dh)); k0 = mix(k0, ${v3(c)}, sCut(q, dh)); k0 = mix(k0, ${v3(c)} * vec3(.72, .64, .74), sCut(q, dh) * sCut(w - q, dh));
      k0 = mix(k0, ${v3(C.moss)}, sCut(q + .5 * sNoise(vec2(al * 2.1, 3.)), dh) * sCut(-q, dh) * sCut(sNoise(vec2(al * .4, ${(i * 5 + 31).toFixed(1)})) - .7, .02)); }`).join('\n')}
    float cw = max(fwidth(cut), 1e-4) * 1.2; k0 = mix(k0, k0 * 1.12, sCut(deep + .05 - cut, cw)); k0 = mix(k0, k0 * vec3(.8, .73, .82), sCut(deep - cut, cw));
    float rill = sNoise(vec2(al * 2.3, sP.y * .16 + 50.)), dab = sNoise(vec2(al * .5, h * 3.6)); k0 = mix(k0, k0 * vec3(.84, .78, .86), sCut(.12 + .16 * smoothstep(-6., -12., sP.y) - rill, max(fwidth(rill), 1e-4) * 1.2));
    float dw = max(fwidth(dab), 1e-4) * 1.2; k0 = mix(k0, k0 * 1.1, sCut(dab - .8, dw)); k0 = mix(k0, k0 * vec3(.88, .82, .88), sCut(.17 - dab, dw));
    c = mix(c, k0, cliff);
    // banks of earth further in: the same flutes, paler where a layer comes out, moss that has slid down
    float bank = sCut(.62 - up + (n2 - .5) * .1, max(fwidth(up - n2 * .1), 1e-4) * 1.4) * (1. - step(p.y, 2.)), lay = sP.y * 1.5 + n2 * 1.1 + .5 * sin(al * .5);
    vec3 b0 = mix(${v3('#85604f')}, ${v3('#a98163')}, sCut(sin(lay * 2.1) - .55, max(fwidth(lay), 1e-4) * 2.4)); b0 = mix(b0, b0 * vec3(.74, .68, .8), sCut(.3 - cut, cw)); b0 = mix(b0, b0 * 1.14, sCut(dab - .74, dw));
    c = mix(c, mix(c * vec3(.8, .74, .84), c * 1.13, step(.5, dab)), sCut(abs(dab - .5) - .27, dw) * sCut(.93 - up, .02) * (1. - t) * step(-8., sP.y));
    c = mix(c, mix(b0, ${v3(C.moss3)}, sCut(n2 - .5, .04 + px)), bank * .94);
    // ---- the beach: pebbles, a line of weed, the wet strip where the sky lies
    float low = sCut(-12.75 - sP.y + (n2 - .5) * .5, px * .5) * step(p.y, -11.);
    if (low > 0.) {
      vec3 s = mix(${v3(C.pebble)}, ${v3(C.pebble2)}, sCut(n1 * .6 + n2 * .4 - .5, .02 + px * .4));
      if (px < .09) { vec2 q = p * vec2(3.4, 4.2); vec2 i = floor(q); float best = 9., hh = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)); float h = sHash(i + g); vec2 o = g + .5 + .34 * (vec2(sHash(i + g + 5.), h) - .5) * 2. - fract(q); float l = dot(o, o); if (l < best) best = l, hh = h; }
        float a = 1. - smoothstep(.045, .09, px); s = mix(s, mix(hh > .85 ? ${v3('#e6dcd2')} : hh > .6 ? ${v3(C.pebble3)} : hh > .3 ? ${v3('#a39bab')} : ${v3('#c4aea6')}, s, .25), sCut(.4 - sqrt(best), px * 3.) * a * .85); }
      float wet = -14.25 - sP.y + .1 * sin(uT * .22 + p.x * .1) + (n2 - .5) * .12;
      s = mix(s, s * vec3(.62, .62, .72), sCut(wet, px * .1));
      s = mix(s, sMirror(V, px), sCut(wet - .12 + (sNoise(p * vec2(.5, 1.6)) - .62) * .5, px * .15 + .01) * .6);
      s = mix(s, ${v3('#8f8450')}, sCut(sNoise(p * vec2(1.6, 6.)) - .7, px * 5.) * sCut(.07 - abs(sP.y + 14.22 - (n1 - .5) * .1), .02));
      c = mix(c, s, low);
    }
    // along the creek it is wet and stony
    float bk = -(m.b - .62) + (n3 - .5) * .5; c = mix(c, mix(${v3(C.stone2)}, ${v3(C.stone)}, sCut(n3 - .5, .05 + px)), sCut(bk, px) * (1. - low) * (1. - t));
    // ---- puddles, a dark rim round each
    float pu = m.g + (n3 - .5) * .1; c = mix(c, ${v3('#5a4450')}, sCut(pu + .12, .03 + px * 1.4) * (1. - low * .6));
    if (pu > -.1) { vec3 w = sPool(V); vec2 dr = p * 1.1; vec2 i = floor(dr), f = fract(dr) - .5; float h = sHash(i), q = fract(uT * .35 + h * 7.), r = length(f);
      w = mix(w, vec3(.95, .98, .97), step(.55, h) * sCut(.016 - abs(r - q * .42), px * .9) * (1. - q)); // a drop falls from the trees
      c = mix(c, w, sCut(pu, .02 + px * 1.2)); }
  }
  diffuseColor.rgb = c;
}`;
/** takes over the paint of everything that is `ground` in this place. Gives { tick(t), me(x, z, wet), drop() } */
export function dressLand(mesh) {
  const m = mesh.material,
    U = {
      uT: { value: 0 },
      uMe: { value: new THREE.Vector4(0, 99, 0, 0) },
      uMap: { value: chart() },
      uNoise: { value: grain() },
    };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 sP; varying vec3 sN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n sP = position; sN = normal;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + PARS)
      .replace('#include <color_fragment>', PAINT);
  };
  m.customProgramCacheKey = () => 'seattle land';
  m.needsUpdate = true;
  return {
    tick: (t) => (U.uT.value = t),
    me: (x, z, k) => U.uMe.value.set(x, z, k, 0),
    drop: () => (U.uMap.value.dispose(), U.uNoise.value.dispose()),
  };
}
export { SEA, step, EASY };
