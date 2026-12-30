// The paint on a Lil Ripper: one material for the whole thing. Which colour a face has is a number on its corners, so another paint job is
// twelve numbers and nothing is built again. The eyes are drawn per pixel from their formulas; patterns and stickers are pictures.
//
//   const s = new Skin(paint, coreId);  s.solid, s.sweep: materials;  s.set(paint, coreId);  s.u: what changes every frame
import { THREE } from '../../render.js';
import { paint as painted } from '../../paint.js';
import { RIPPER } from '../words.js';
import { S, SLOT_N, COATS, shades } from './colours.js';
import { DRAWN, FORMULA, drawPattern } from './drawn.js';
import { FINISHES, drawShine } from './finishes.js';
import { TOPS } from './toppers.js';
import { PLACE_STICK } from './place-gear.js';
import { BOSS_STICK } from './boss-gear.js';
import { ART } from '../ui/stickers.js';
const V2 = (x = 0, y = 0) => new THREE.Vector2(x, y),
  V4 = (x = 0, y = 0, z = 0, w = 0) => new THREE.Vector4(x, y, z, w);
const lin = (h) => { const c = new THREE.Color().setStyle(h, THREE.SRGBColorSpace); return `vec3(${[c.r, c.g, c.b].map((v) => v.toFixed(4))})`; }, // prettier-ignore
  BELLY = [lin('#fff3d8'), lin('#ff4b6b')];
const VERT = /* glsl */ `
attribute vec4 look;
flat varying vec2 rlS; varying vec2 rlU; varying vec3 rlP; varying float rlDown; varying vec3 rlR;
`;
// Windows turns this into another language and gave up the whole page over it once: a `discard` first and fwidth (so rlA) after it does not build.
// So points are thrown away at the very end (rlGone). Pictures are read at the top level, never in an if. tools/scenes/model-battle.mjs asks
const FRAG = /* glsl */ `
flat varying vec2 rlS; varying vec2 rlU; varying vec3 rlP; varying float rlDown; varying vec3 rlR;
uniform vec3 uPal[${SLOT_N}]; uniform vec4 uFlash; uniform float uPattern, uHasShine; uniform vec4 uStick; uniform vec2 uStick2; uniform sampler2D uSticker, uDrawn, uShine;
uniform vec4 uFinA; uniform vec2 uFinB;
uniform vec4 uEye, uEye2; uniform vec4 uPupil;
uniform vec4 uSweep; uniform vec3 uCut[5];
float rlA(float d) { return clamp(.5 - d / max(fwidth(d), 1e-5), 0., 1.); } // 1 where d < 0
// a pattern is a picture (drawn.js): red says where the second colour is, green the third, blue a darker first
vec3 rlPattern(vec3 a, vec3 b, vec3 c, vec2 p) {
  vec3 m = smoothstep(vec3(.36), vec3(.64), texture(uDrawn, vec2(.5 + .5 * p.x, .5 - .5 * p.y)).rgb) * uPattern;
  return mix(mix(mix(a, uPal[${S.aD}], m.b), b, m.r), c, m.g);
}
// An eye in ink, as the people have them (body/eyes.js): a tall solid dark oval right on the fur, white on both sides, more of it outside, a heavy
// upper lid that ends in a flick. No ball, no sparkle. e.x goes outwards on both sides. uPupil: wide, high, how much white, 2 with a flick or 3 without
vec3 rlInk(vec3 fur, vec2 e, float side) {
  vec3 white = uPal[${S.white}], dark = uPal[${S.pupil}];
  vec2 r = uPupil.xy, m = vec2(-.12, -.06), g = e - m - vec2(uEye2.x * side * .5, uEye2.y * .4);
  float off = r.x * .12 * uPupil.z, wide = r.x * (1. + .2 * uPupil.z); // the white: its middle, half its width
  float flick = step(uPupil.w, 2.5), X = (e.x - m.x - off) / (wide * 1.12), xc = clamp(X, -.93, mix(.95, .74, flick));
  float arch = m.y + r.y * 1.03 * sqrt(1. - xc * xc), lid = m.y + r.y * (1.06 - 2.1 * max(uEye.x, 0.)) + uEye.y * (e.x + .1);
  float edge = min(arch, lid) + max(0., X - .74) * r.x * .5 * flick, low = m.y - r.y * (1.1 - 1.15 * uEye.z) - .4 * e.x * e.x * uEye.z;
  vec3 c = mix(fur, white, rlA(length((e - m - vec2(off, -.01)) / vec2(wide * 1.02, r.y * .97)) - 1.));
  c = mix(c, dark, rlA(length(g / (r * min(uEye.w, 1.04))) - 1.));
  if (uEye2.w > .5) { float q = length(e - m) * 3.4 - atan(e.y - m.y, e.x - m.x) / 6.2832; c = mix(fur, dark, rlA(max(abs(fract(q) - .5) - .23, length((e - m) / (r * 1.25)) - 1.))); }
  c = mix(c, fur, rlA(edge - e.y)); c = mix(c, fur, rlA(e.y - low));
  float t = .15 * smoothstep(-.8, .1, X) * (1. - smoothstep(mix(.45, .8, flick), mix(1., 1.42, flick), X));
  return mix(c, dark, rlA(max(abs(e.y - edge - t * .25) - t * .5, -1. - X)) * step(uEye2.w, .5) * step(.004, t));
}
vec3 rlEye(vec3 fur) {  vec2 e = rlU; float side = rlS.y > 2.5 ? -1. : 1.;
  vec3 white = uPal[${S.white}], dark = uPal[${S.pupil}], lash = mix(dark, uPal[${S.mark}], .25);
  vec2 g = e - vec2(uEye2.x * side - .06, uEye2.y);
  float pd = length(g / (uPupil.xy * uEye.w)) - 1.;
  vec3 c = mix(white, dark, rlA(pd));
  // its light: one dot, on the same side in both eyes
  vec2 h = g - vec2(-.42 * side, .46) * uPupil.xy * uEye.w;
  c = mix(c, vec3(1., .96, .86), rlA(length(h / (uPupil.xy * uPupil.z)) - 1.));
  // and a small one across from it
  h = g - vec2(.4 * side, -.46) * uPupil.xy * uEye.w;
  c = mix(c, vec3(1., .96, .86), rlA(length(h / (uPupil.xy * uPupil.z * .5)) - 1.));
  if (abs(uPupil.w - 1.) < .5) c = mix(c, uPal[${S.x1}], rlA(abs(length(g / (uPupil.xy * uEye.w)) - .78) - .055) * step(g.y, .05));
  // dizzy: a ring in a ring
  if (uEye2.w > .5) { float q = length(e) * 3.2 - atan(e.y, e.x) / 6.2832; c = mix(abs(uPupil.w - 1.) < .5 ? uPal[${S.cream}] : white, dark, rlA(abs(fract(q) - .5) - .2)); }
  float top = 1.08 - 2.16 * uEye.x + uEye.y * (e.x + .1) - .1 * e.x * e.x, low = -1.08 + 1.1 * uEye.z - .35 * e.x * e.x * uEye.z;
  float lid = rlA(top - e.y);
  c = mix(c, lash, rlA(top - .17 - e.y)); c = mix(c, fur, lid);
  c = mix(c, fur, rlA(e.y - low));
  if (uPupil.w > 1.5) c = rlInk(fur, e, side);
  // shut: a happy arc, a sleepy one, or squeezed: > <
  // on dark fur in a light colour, or there would be no eyes at all
  float pale = step(.1, dot(fur, vec3(.21, .72, .07)));
  lash = mix(white, lash, pale);
  float w = clamp((uEye.x + uEye.z * .5 - .82) * 9., 0., 1.);
  vec3 s = mix(fur, lash, rlA(max(abs(e.y - uEye2.z * (.26 - .75 * e.x * e.x)) - .1, abs(e.x) - .74)));
  if (uEye2.z < -.9) s = mix(fur, lash, rlA(max(abs(abs(e.y) - .6 * (e.x + .5)) * .85 - .115, abs(e.x + .02) - .6)));
  else if (uPupil.w > 1.5) { float q = e.x + .06; s = mix(fur, mix(white, dark, pale), rlA(max(abs(e.y - uEye2.z * (.24 - .8 * q * q)) - .15 * (1. - .75 * q * q), abs(q) - .8))); } // a thick stroke, thin at both ends
  return mix(c, s, step(.5, w));
}
float rlHole = 0.; // where an eye or a blush has nothing to show the fur itself is seen, so neither has an edge
vec3 rlColour() {
  int i = int(rlS.x + .5), k = int(rlS.y + .5);
  vec3 c = uPal[i];
  vec2 p = vec2(rlP.x, -rlP.z) / ${RIPPER.r.toFixed(3)};
  if (uPattern > .5) {
    vec3 pat = rlPattern(c, i == ${S.b} ? uPal[${S.a}] : uPal[${S.b}], uPal[${S.c}], p);
    c = mix(c, pat, k == 1 ? 1. : 0.);
  }
  if (uStick2.y >= 0.) {
    vec2 sp = p - uStick.xy; sp = vec2(sp.x * uStick.z + sp.y * uStick.w, sp.x * uStick.w - sp.y * uStick.z) * uStick2.x;
    vec4 m = texture(uSticker, clamp(sp * .5 + .5, 0., 1.));
    vec3 st = mix(uPal[${S.cream}], uPal[${S.c}], smoothstep(.35, .65, m.g)); st = mix(st, uPal[${S.ink}], smoothstep(.35, .65, m.b));
    float on = (k == 1 || k == 5) && max(abs(sp.x), abs(sp.y)) < 1. ? 1. : 0.;
    c = mix(c, st, smoothstep(.35, .65, m.r) * on);
  }
  if (k == 2 || k == 3) { vec3 q = rlEye(c); rlHole = step(distance(q, c), .004); c = q; }
  if (k == 4) c = mix(c, uPal[int(rlU.y + .5)], rlA(-rlU.x));
  if (k == 9) { float q = 1. - smoothstep(.38, .97, length(rlU)); rlHole = step(q, .01); c = mix(c, uPal[${S.pink}], q); } // blush runs out into the fur
  return c;
}
// the belly: whatever looks at the floor, on every Lil Ripper the same, whoever painted it. Rings like a target, and bright even in its own shade:
// a toy that is rocked back cannot be missed. Only on the toy: a creature on its own feet turns it off (uBelly), its chin is just a chin
uniform float uBelly;
vec4 rlBelly() {
  float r = length(rlP.xz) / ${RIPPER.r.toFixed(3)};
  vec3 c = mix(${BELLY[0]}, ${BELLY[1]}, max(rlA(abs(r - .8) - .1), rlA(r - .42)));
  return vec4(c, rlA(.45 - rlDown) * step(rlP.y, .085) * step(rlS.y, 6.5) * uBelly);
}
// ---- the finish (finishes.js): uFinA a colour that lies over the paint, and how much of it. uFinB how much it turns with the angle, and how much
// light comes from inside. uShine: a picture of where light and shade lie, seen from above, you at its lower edge. Never over the creature
float rlToy() {
#ifdef SWEEP
  return 1.;
#else
  return step(rlS.x, 11.5) * (1. - step(1.5, rlS.y) * step(rlS.y, 3.5));
#endif
}
vec3 rlCoat(vec3 c) { return mix(c, uFinA.rgb * (.34 + 1.05 * sqrt(dot(c, vec3(.3, .55, .15)))), uFinA.w * rlToy()); }
vec3 rlShine(vec3 c, vec3 own, vec3 n, vec3 v) {
  // the whole toy is taken as one round thing, its small edges and teeth do not count: a top that is gently rounded, and flanks. So the light is calm
  float far = length(rlR.xz);
  vec2 q = mix(rlR.xz / max(far, .1) * .8, rlR.xz * min(1., 1. / max(far, .1)) * .53, smoothstep(.35, .65, n.y));
  vec3 white = vec3(1., .97, .88);
  vec2 f = normalize(v.xz + vec2(1e-4, 0.)), p = vec2(q.x * f.y - q.y * f.x, -dot(q, f));
  vec3 m = smoothstep(vec3(.3), vec3(.7), texture(uShine, vec2(.5 + .48 * p.x, .5 - .48 * p.y)).rgb);
  vec3 o = mix(c, max(c, own * vec3(.86, 1., .92) * 1.05), uFinB.y);
  if (uFinB.x > 0.) {
    vec3 pearl = .5 + .5 * cos(6.28318 * (p.x * .9 + p.y * .5 + vec3(0., .30, .58)));
    o = mix(o, o * .55 + pearl * .5, uFinB.x);
  }
  o = mix(o, c * .62, m.b);
  o = mix(o, mix(own * 1.5 + .06, white, .3), m.r);
  return mix(c, mix(o, white, m.g), rlToy());
}
// where a piece broke out: the pale inside, and a dark line round it
vec3 rlRaw(vec3 c) {
  float d = -1.;
  for (int i = 0; i < 5; i++) d = max(d, dot(rlP.xz, uCut[i].xy) - uCut[i].z);
  c = mix(c, uPal[${S.ink}], rlA(-d - .003));
  return mix(c, mix(c, uPal[${S.cream}], .72), rlA(-d));
}
#ifdef SWEEP
float rlGone = 0.;
// at speed a crown is a few long strokes, each trailing behind the tooth that made it. uSweep: how long they are, how many, how far they fade in
vec3 rlSweep() {
  float t = atan(-rlP.z, rlP.x), v = rlU.x, n = uSweep.y, s = fract(-t * n / 6.28318531), L = uSweep.x;
  rlGone = L < .985 && s > L + .12 * v * (1. - L) ? 1. : 0.; // it closes like a fan, in a few pictures
  vec3 a = uPal[${S.a}], b = uPal[${S.b}], c = uPal[${S.c}];
  // three bands whose borders wind inwards, so that the whole wheel is a pinwheel of a few large shapes
  float in1 = .20 - .05 * s, out1 = .78 - .26 * s * s;
  vec3 o = mix(a, b, rlA(out1 - v)); o = mix(o, c, rlA(v - in1)); o = mix(o, uPal[${S.aD}], rlA(.955 - v));
  // in each of them one stroke of shade and one of light, both running out behind
  float q = 1. - s;
  o = mix(o, uPal[${S.aD}], rlA(abs(v - .34 - .02 * s) - .085 * q * q * smoothstep(0., .1, s)));
  o = mix(o, uPal[${S.cream}], rlA(abs(v - .875 + .03 * s) - .042 * (1. - s * 1.7) * step(.015, s)));
  return o;
}
#endif
`;
/** one drawing as a texture. Each is made when somebody first wears it; those nobody has worn for longest are let go. draw(x, px) */
const sheets = new Map(),
  KEEP = 48;
function sheet(key, px, draw) {
  let t = sheets.get(key);
  if (!t) {
    const cv = document.createElement('canvas'),
      x = cv.getContext('2d');
    cv.width = cv.height = px;
    x.fillStyle = '#000';
    x.fillRect(0, 0, px, px);
    draw(x, px);
    t = new THREE.CanvasTexture(cv);
    t.flipY = false;
    t.colorSpace = THREE.NoColorSpace;
    t.anisotropy = 8;
  }
  sheets.delete(key);
  sheets.set(key, t);
  // whoever still wears one that was let go gets it back by itself: the picture stays, only the copy on the graphics card goes
  if (sheets.size > KEEP) {
    const [k, old] = sheets.entries().next().value;
    sheets.delete(k);
    old.dispose();
  }
  return t;
}
/** a sticker (ui/stickers.js): a paper rim, the shape in colour, paper on it, ink on top. Red says paper, green colour, blue ink */
const sticker = (id) =>
  sheet('s' + id, 256, (x) => {
    const o = ART[id];
    if (!o) return;
    const [c, p, i] = [o.c, o.p, o.i].map((d) => d && new Path2D(d));
    x.translate(128, 128);
    x.scale(1.02, 1.02);
    x.lineJoin = 'round';
    x.lineWidth = 34;
    x.strokeStyle = '#f00';
    for (const q of [c, p]) if (q) x.stroke(q);
    for (const [q, f] of [
      [c, '#ff0'],
      [p, '#f00'],
      [i, '#f0f'],
    ])
      if (q) (x.fillStyle = f), x.fill(q);
  });
/** the oldest seven are formulas: half as large does, with an edge three points soft that the shader makes crisp again at any size */
const pattern = (id) => {
  const f = FORMULA[id];
  if (!f)
    return sheet('p' + id, 512, (x, px) => drawPattern(x, id, px, { a: '#000', b: '#f00', c: '#0f0', d: '#00f' }));
  return sheet('p' + id, 512, (x, px) => {
    const im = x.createImageData(px, px),
      e = 2 / px,
      n = px + 1,
      d = new Float32Array(n * n);
    for (let j = 0, i = 0; j < n; j++) for (let k = 0; k < n; k++) d[i++] = f((k + 0.5) * e - 1, 1 - (j + 0.5) * e);
    for (let j = 0, i = 0; j < px; j++)
      for (let k = 0; k < px; k++, i += 4) {
        const q = j * n + k,
          w = Math.hypot(d[q + 1] - d[q], d[q + n] - d[q]) * 3 + 1e-6;
        im.data[i] = 255 * Math.min(1, Math.max(0, 0.5 - d[q] / w));
        im.data[i + 3] = 255;
      }
    x.putImageData(im, 0, 0);
  });
};
const shine = (id) => sheet('f' + id, 256, (x, px) => drawShine(x, id, px));
/** where a sticker sits on the arm in front: how far out, how far to the right, its turn, its size, in shares of the radius */
export const STICK_AT = {
  trio: [0.66, 0.02, 0.14, 0.23],
  petal: [0.65, 0.01, 0.12, 0.14],
  ring: [0.79, 0, 0.1, 0.15],
  saw: [0.56, 0, 0.12, 0.15],
  hook: [0.6, -0.21, 0.3, 0.15],
  hammer: [0.8, 0, 0.1, 0.24],
  wing: [0.7, 0.05, 0.14, 0.15],
  bramble: [0.76, 0.07, 0.1, 0.12],
  ...PLACE_STICK,
  ...BOSS_STICK,
};
/** the crown has a material of its own: pieces break out of its rim. uCut: which way, and how far out the break is */
const CUT = /* glsl */ `
for (int i = 0; i < 5; i++) transformed.xz -= uCut[i].xy * max(0., dot(position.xz, uCut[i].xy) - uCut[i].z);`;
function material(u, sweep, worn = sweep, fur = false) {
  const m = painted({
      // fur and skin take the light as people do: one soft border, a slab of butter on the sunny edge, and nothing that shines like plastic
      kind: fur ? 'cloth' : 'prop',
      gloss: fur ? 0 : 0.12,
      rim: fur ? 0.9 : 0.6,
      alone: true,
      side: sweep ? THREE.DoubleSide : THREE.FrontSide,
    }),
    key = sweep ? 'rip-sweep' : worn ? 'rip-worn' : fur ? 'rip-fur' : 'rip-skin';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', VERT + '#include <common>').replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
rlS = look.xy; rlU = look.zw; rlP = position; rlDown = -normal.y; rlR = mat3(modelMatrix) * vec3(position.x, 0., position.z) / (${RIPPER.r.toFixed(3)} * length(modelMatrix[1].xyz));
if (abs(look.y - 6.) < .5 && uOpen > .5) transformed = vec3(0.); // the smile of a shut mouth, while it is open
if (abs(look.y - 8.) < .5) transformed.y += uBrow.x - uBrow.y * look.z; // a brow: up and down, and its end at the nose higher than the other` +
        (sweep
          ? `
{ // every stroke has a nose: the rim falls back behind it
  float n = uSweep.y, q = fract(-atan(-position.z, position.x) * n / 6.28318531 + .0001), k = look.z;
  transformed.xz *= 1. - uSweep.z * smoothstep(.55, 1., k) * q * q;
}`
          : '') +
        (worn ? CUT : ''),
    );
    s.vertexShader = 'uniform float uOpen; uniform vec2 uBrow;\n' + s.vertexShader;
    if (worn) s.vertexShader = 'uniform vec3 uCut[5];\n' + s.vertexShader;
    if (sweep) s.vertexShader = 'uniform vec4 uSweep;\n' + s.vertexShader;
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', (sweep ? '#define SWEEP\n' : '') + '#include <common>\n' + FRAG)
      .replace(
        '#include <color_fragment>',
        `diffuseColor.rgb = rlCoat(${sweep ? 'rlSweep()' : 'rlColour()'});${worn ? ' diffuseColor.rgb = rlRaw(diffuseColor.rgb);' : ''}`,
      )
      .replace(
        '#include <opaque_fragment>',
        '#include <opaque_fragment>\nif (uHasShine > .5) gl_FragColor.rgb = rlShine(gl_FragColor.rgb, diffuseColor.rgb, rbN, cameraPosition - rbVw);\nvec4 rlB = rlBelly(); gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(rlB.rgb, gl_FragColor.rgb * rlB.rgb, .15), rlB.a);\ngl_FragColor.rgb = mix(gl_FragColor.rgb, uFlash.rgb, uFlash.a);',
      )
      .replace(
        '#include <dithering_fragment>',
        '#include <dithering_fragment>' + (sweep ? '\nif (rlGone > .5) discard;' : '') + (fur ? '\nif (rlHole > .5) discard;' : ''),
      );
  };
  m.customProgramCacheKey = () => key;
  return m;
}
const tint = new THREE.Color();
let last = null; // the paints thrown away last stay until the next ones are: so there is always one of each kind that is ready
export class Skin {
  constructor(paint, core = 'cat') {
    this.u = {
      uPal: { value: Array.from({ length: SLOT_N }, () => new THREE.Vector3(1, 1, 1)) },
      uCut: { value: Array.from({ length: 5 }, () => new THREE.Vector3(1, 0, 9)) },
      uFlash: { value: V4(1, 1, 1, 0) },
      uPattern: { value: 0 },
      uHasShine: { value: 0 },
      uStick: { value: V4(0, 0, 1, 0) },
      uStick2: { value: V2(4, -1) },
      uSticker: { value: sticker('none') },
      uDrawn: { value: sticker('none') },
      uFinA: { value: V4() },
      uFinB: { value: V2() },
      uShine: { value: sticker('none') },
      uEye: { value: V4(0.12, 0.1, 0, 1) }, // lid, how it leans, lower lid, pupil
      uEye2: { value: V4(0, 0, 1, 0) }, // look x y, which way a shut eye bends, dizzy
      uBelly: { value: 1 }, // the target on whatever looks at the floor: 1 on a toy, 0 on a creature that stands
      uOpen: { value: 0 }, // 1 while the mouth is open
      uBrow: { value: V2() }, // how much higher, and how much higher at the nose, in metres (ink.js, browOf)
      uPupil: { value: V4(0.5, 0.62, 0.3, 0) }, // wide, high, its light, ring
      uSweep: { value: V4(0, 3, 0.07, 0) },
    };
    this._solid = material(this.u, false);
    this._worn = null;
    this._sweep = null;
    this.set(paint, core);
  }
  get solid() {
    return this._solid;
  }
  /** what a creature is covered with: head is its entry of HEADS. Those with eyes in ink take the light as people do */
  fur(head) {
    return head?.pupil[3] > 1.5 ? (this._fur ||= material(this.u, false, false, true)) : this._solid;
  }
  get worn() {
    return (this._worn ||= material(this.u, false, true));
  }
  get sweep() {
    return (this._sweep ||= material(this.u, true));
  }
  /** paint: { a, b, c, pattern, sticker, finish, topper }, crown: where the sticker goes */
  set(paint, core, crown = 'trio') {
    const P = this.u.uPal.value;
    const colours = [...shades(paint), ...(COATS[core] || COATS.cat)];
    TOPS[paint.topper]?.paint.forEach((h, i) => (colours[S.t1 + i] = h));
    colours.forEach((h, i) => {
      tint.setStyle(h, THREE.SRGBColorSpace);
      P[i].set(tint.r, tint.g, tint.b);
    });
    const on = DRAWN.includes(paint.pattern) || !!FORMULA[paint.pattern];
    this.u.uPattern.value = on ? 1 : 0;
    if (on) this.u.uDrawn.value = pattern(paint.pattern);
    const [out, x, a, k] = STICK_AT[crown] || STICK_AT.trio;
    this.u.uStick.value.set(x, -out, Math.cos(a), Math.sin(a));
    this.u.uStick2.value.set(1 / k, ART[paint.sticker] ? 0 : -1);
    if (ART[paint.sticker]) this.u.uSticker.value = sticker(paint.sticker);
    const f = FINISHES[paint.finish] ? paint.finish : 'clay',
      fin = FINISHES[f],
      hasShine = fin.shine || fin.more[0] > 0 || fin.more[1] > 0 ? 1 : 0;
    this.u.uFinA.value.set(...fin.over);
    this.u.uFinB.value.set(...fin.more);
    this.u.uHasShine.value = hasShine;
    if (hasShine) this.u.uShine.value = shine(f);
  }
  dispose() {
    if (last === this) return;
    last?.free();
    last = this;
  }
  free() {
    this._worn?.dispose();
    this._fur?.dispose();
    this._solid?.dispose();
    this._sweep?.dispose();
  }
}
