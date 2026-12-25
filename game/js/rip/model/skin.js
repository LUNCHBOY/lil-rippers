// The paint on a Lil Ripper: one material for the whole thing. Which colour a face has is a number on its corners, so another paint job is
// twelve numbers and nothing is built again. Patterns, sticker and eyes are drawn per pixel from their formulas: crisp at any size.
//
//   const s = new Skin(paint, coreId);  s.solid, s.sweep: materials;  s.set(paint, coreId);  s.u: what changes every frame
import { THREE } from '../../render.js';
import { paint as painted } from '../../paint.js';
import { PATTERNS, STICKERS, RIPPER } from '../words.js';
import { S, SLOT_N, COATS, shades } from './colours.js';

const V2 = (x = 0, y = 0) => new THREE.Vector2(x, y),
  V4 = (x = 0, y = 0, z = 0, w = 0) => new THREE.Vector4(x, y, z, w);
const lin = (h) => { const c = new THREE.Color().setStyle(h, THREE.SRGBColorSpace); return `vec3(${[c.r, c.g, c.b].map((v) => v.toFixed(4))})`; }, // prettier-ignore
  BELLY = [lin('#fff3d8'), lin('#ff4b6b')];
const VERT = /* glsl */ `
attribute vec4 look;
flat varying vec2 rlS; varying vec2 rlU; varying vec3 rlP; varying float rlDown;
`;
const FRAG = /* glsl */ `
flat varying vec2 rlS; varying vec2 rlU; varying vec3 rlP; varying float rlDown;
uniform vec3 uPal[${SLOT_N}]; uniform vec4 uFlash; uniform float uPattern; uniform vec4 uStick; uniform vec2 uStick2; uniform sampler2D uStickers;
uniform vec4 uEye, uEye2; uniform vec4 uPupil;
uniform vec4 uSweep; uniform vec3 uCut[5];
float rlA(float d) { return clamp(.5 - d / max(fwidth(d), 1e-5), 0., 1.); } // 1 where d < 0
float rlHash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
vec3 rlPattern(vec3 a, vec3 b, vec3 c, vec2 p) {
  float r = length(p), t = atan(p.y, p.x), d = 1.;
  int k = int(uPattern + .5);
  if (k == 1) d = p.x * .94 + p.y * .34;
  else if (k == 2) d = sin(3. * t + 5.2 * r) - .12;
  else if (k == 3) { vec2 q = p / .36; q.x += .5 * floor(q.y + .5); q = q - floor(q + .5); d = length(q) - .31; }
  else if (k == 4) d = abs(fract((p.x * .8 + p.y * .6) * 2.1 + .25) - .5) - .25;
  else if (k == 5) { vec2 q = mat2(.924, .383, -.383, .924) * p * 5.6; d = sin(q.x) * sin(q.y); }
  else if (k == 6) d = sin(9. * t + .4);
  else if (k == 7) {
    vec2 q = p - vec2(.12, -.05); float s = atan(q.y, q.x);
    d = length(q) - (.64 + .15 * sin(s * 5. + .6) + .10 * sin(s * 3. + 2.) + .05 * sin(s * 11.));
    d = min(d, length(p - vec2(-.62, .62)) - .1); d = min(d, length(p - vec2(-.80, -.30)) - .13); d = min(d, length(p - vec2(.42, .85)) - .08);
  }
  return mix(a, b, rlA(d));
}
vec3 rlEye(vec3 fur) {
  vec2 e = rlU; float side = rlS.y > 2.5 ? -1. : 1.;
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
  if (uPupil.w > .5) c = mix(c, uPal[${S.x1}], rlA(abs(length(g / (uPupil.xy * uEye.w)) - .78) - .055) * step(g.y, .05));
  // dizzy: a ring in a ring
  if (uEye2.w > .5) { float q = length(e) * 3.2 - atan(e.y, e.x) / 6.2832; c = mix(uPupil.w > .5 ? uPal[${S.cream}] : white, dark, rlA(abs(fract(q) - .5) - .2)); }
  float top = 1.08 - 2.16 * uEye.x + uEye.y * (e.x + .1) - .1 * e.x * e.x, low = -1.08 + 1.1 * uEye.z - .35 * e.x * e.x * uEye.z;
  float lid = rlA(top - e.y);
  c = mix(c, lash, rlA(top - .17 - e.y)); c = mix(c, fur, lid);
  c = mix(c, fur, rlA(e.y - low));
  // shut: a happy arc, a sleepy one, or squeezed: > <
  // on dark fur in a light colour, or there would be no eyes at all
  lash = mix(white, lash, step(.1, dot(fur, vec3(.21, .72, .07))));
  float w = clamp((uEye.x + uEye.z * .5 - .82) * 9., 0., 1.);
  vec3 s = mix(fur, lash, rlA(max(abs(e.y - uEye2.z * (.28 - .75 * e.x * e.x)) - .135, abs(e.x) - .82)));
  if (uEye2.z < -.9) s = mix(fur, lash, rlA(max(abs(abs(e.y) - .62 * (e.x + .62)) * .85 - .17, abs(e.x + .02) - .74)));
  return mix(c, s, step(.5, w));
}
vec3 rlColour() {
  int i = int(rlS.x + .5), k = int(rlS.y + .5);
  vec3 c = uPal[i];
  vec2 p = vec2(rlP.x, -rlP.z) / ${RIPPER.r.toFixed(3)};
  vec2 sp = p - uStick.xy; sp = vec2(sp.x * uStick.z + sp.y * uStick.w, sp.x * uStick.w - sp.y * uStick.z) * uStick2.x;
  if (k == 1 || k == 5) {
    if (k == 1) c = rlPattern(c, i == ${S.b} ? uPal[${S.a}] : uPal[${S.b}], uPal[${S.c}], p);
    vec2 q = clamp(sp * .5 + .5, 0., 1.); q = (vec2(mod(uStick2.y, 4.), floor(uStick2.y / 4.)) + q * .98 + .01) / vec2(4., 2.);
    vec4 m = texture(uStickers, vec2(q.x, q.y));
    if (uStick2.y >= 0. && max(abs(sp.x), abs(sp.y)) < 1.) {
      vec3 s = mix(uPal[${S.cream}], uPal[${S.c}], smoothstep(.35, .65, m.g)); s = mix(s, uPal[${S.ink}], smoothstep(.35, .65, m.b));
      c = mix(c, s, smoothstep(.35, .65, m.r));
    }
  }
  if (k == 2 || k == 3) c = rlEye(c);
  if (k == 4) c = mix(c, uPal[int(rlU.y + .5)], rlA(-rlU.x));
  return c;
}
// the belly: whatever looks at the floor, on every Lil Ripper the same, whoever painted it. Rings like a target, and bright even in its own shade:
// a toy that is rocked back cannot be missed
vec4 rlBelly() {
  float r = length(rlP.xz) / ${RIPPER.r.toFixed(3)};
  vec3 c = mix(${BELLY[0]}, ${BELLY[1]}, max(rlA(abs(r - .8) - .1), rlA(r - .42)));
  return vec4(c, rlA(.45 - rlDown) * step(rlP.y, .085));
}
// where a piece broke out: the pale inside, and a dark line round it
vec3 rlRaw(vec3 c) {
  float d = -1.;
  for (int i = 0; i < 5; i++) d = max(d, dot(rlP.xz, uCut[i].xy) - uCut[i].z);
  c = mix(c, uPal[${S.ink}], rlA(-d - .003));
  return mix(c, mix(c, uPal[${S.cream}], .72), rlA(-d));
}
#ifdef SWEEP
// at speed a crown is a few long strokes, each trailing behind the tooth that made it. uSweep: how long they are, how many, how far they fade in
vec3 rlSweep() {
  float t = atan(-rlP.z, rlP.x), v = rlU.x, n = uSweep.y, s = fract(-t * n / 6.28318531), L = uSweep.x;
  if (L < .985 && s > L + .12 * v * (1. - L)) discard; // it closes like a fan, in a few pictures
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
/** the drawings on the stickers: red says where paper is, green where the colour goes, blue where the ink */
let sheet = null;
function stickers() {
  if (sheet) return sheet;
  const N = 256,
    cv = document.createElement('canvas'),
    x = cv.getContext('2d');
  cv.width = N * 4;
  cv.height = N * 2;
  x.fillStyle = '#000';
  x.fillRect(0, 0, cv.width, cv.height);
  const star = (n, R, r, a0 = -Math.PI / 2) => {
      const p = new Path2D();
      for (let i = 0; i < n * 2; i++) {
        const a = a0 + (i * Math.PI) / n,
          k = i % 2 ? r : R;
        p.lineTo(Math.cos(a) * k, Math.sin(a) * k);
      }
      p.closePath();
      return p;
    },
    dots = (...l) => {
      const p = new Path2D();
      for (const [a, b, r, ry = r, t = 0] of l) {
        p.moveTo(a + r * Math.cos(t), b + r * Math.sin(t));
        p.ellipse(a, b, r, ry, t, 0, 7);
      }
      return p;
    },
    P = (d) => new Path2D(d);
  // each: [shape in colour, shape in ink]
  const ART = {
    star: [star(5, 88, 42), null],
    bolt: [P('M18 -92 L-58 14 L-10 14 L-26 92 L60 -26 L10 -26 Z'), null],
    heart: [P('M0 78 C-118 4 -88 -78 -40 -78 C-16 -78 0 -58 0 -46 C0 -58 16 -78 40 -78 C88 -78 118 4 0 78 Z'), null],
    eye: [P('M-94 4 C-50 -66 50 -66 94 4 C50 66 -50 66 -94 4 Z'), dots([0, 0, 36, 42])],
    paw: [
      dots(
        [0, 34, 50, 40],
        [-60, -14, 20, 27, -0.4],
        [-24, -52, 21, 29, -0.12],
        [24, -52, 21, 29, 0.12],
        [60, -14, 20, 27, 0.4],
      ),
      null,
    ],
    flame: [
      P(
        'M4 -94 C22 -44 66 -30 66 26 C66 66 36 88 0 88 C-38 88 -66 64 -66 24 C-66 -2 -48 -18 -40 -42 C-28 -30 -22 -22 -18 -8 C2 -30 8 -58 4 -94 Z',
      ),
      P('M2 70 C-22 70 -34 54 -34 36 C-34 16 -14 8 -4 -14 C14 8 34 18 34 40 C34 56 22 70 2 70 Z'),
    ],
    skull: [
      P(
        'M0 -80 C-58 -80 -84 -44 -80 -2 C-78 24 -60 30 -52 38 L-48 66 C-46 80 46 80 48 66 L52 38 C60 30 78 24 80 -2 C84 -44 58 -80 0 -80 Z',
      ),
      dots([-34, -6, 21, 25, 0.2], [34, -6, 21, 25, -0.2], [0, 32, 8, 11], [-17, 66, 4, 12], [17, 66, 4, 12]),
    ],
    one: [P('M-44 -46 L4 -90 L36 -90 L36 58 L60 58 L60 88 L-50 88 L-50 58 L-8 58 L-8 -38 L-28 -20 Z'), null],
  };
  STICKERS.slice(1).forEach((id, i) => {
    const [shape, ink] = ART[id] || ART.star;
    x.save();
    x.beginPath();
    x.rect((i % 4) * N, Math.floor(i / 4) * N, N, N);
    x.clip();
    x.translate((i % 4) * N + N / 2, Math.floor(i / 4) * N + N / 2);
    x.scale(1.02, 1.02);
    x.globalCompositeOperation = 'lighter';
    x.lineJoin = 'round';
    x.strokeStyle = x.fillStyle = '#f00';
    x.lineWidth = 34;
    x.stroke(shape);
    x.fill(shape);
    x.fillStyle = '#0f0';
    x.fill(shape);
    if (ink) {
      x.fillStyle = '#00f';
      x.fill(ink);
    }
    x.restore();
  });
  sheet = new THREE.CanvasTexture(cv);
  sheet.flipY = false;
  sheet.colorSpace = THREE.NoColorSpace;
  sheet.anisotropy = 8;
  return sheet;
}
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
};
/** the crown has a material of its own: pieces break out of its rim. uCut: which way, and how far out the break is */
const CUT = /* glsl */ `
for (int i = 0; i < 5; i++) transformed.xz -= uCut[i].xy * max(0., dot(position.xz, uCut[i].xy) - uCut[i].z);`;
function material(u, sweep, worn = sweep) {
  const m = painted({
      kind: 'prop',
      gloss: 0.12,
      rim: 0.6,
      alone: true,
      side: sweep ? THREE.DoubleSide : THREE.FrontSide,
    }),
    key = sweep ? 'rip-sweep' : worn ? 'rip-worn' : 'rip-skin';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', VERT + '#include <common>').replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
rlS = look.xy; rlU = look.zw; rlP = position; rlDown = -normal.y;` +
        (sweep
          ? `
{ // every stroke has a nose: the rim falls back behind it
  float n = uSweep.y, q = fract(-atan(-position.z, position.x) * n / 6.28318531 + .0001), k = look.z;
  transformed.xz *= 1. - uSweep.z * smoothstep(.55, 1., k) * q * q;
}`
          : '') +
        (worn ? CUT : ''),
    );
    if (worn) s.vertexShader = 'uniform vec3 uCut[5];\n' + s.vertexShader;
    if (sweep) s.vertexShader = 'uniform vec4 uSweep;\n' + s.vertexShader;
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', (sweep ? '#define SWEEP\n' : '') + '#include <common>\n' + FRAG)
      .replace(
        '#include <color_fragment>',
        `diffuseColor.rgb = ${sweep ? 'rlSweep()' : 'rlColour()'};${worn ? ' diffuseColor.rgb = rlRaw(diffuseColor.rgb);' : ''}`,
      )
      .replace(
        '#include <opaque_fragment>',
        '#include <opaque_fragment>\nvec4 rlB = rlBelly(); gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(rlB.rgb, gl_FragColor.rgb * rlB.rgb, .15), rlB.a);\ngl_FragColor.rgb = mix(gl_FragColor.rgb, uFlash.rgb, uFlash.a);',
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
      uStick: { value: V4(0, 0, 1, 0) },
      uStick2: { value: V2(4, -1) },
      uStickers: { value: stickers() },
      uEye: { value: V4(0.12, 0.1, 0, 1) }, // lid, how it leans, lower lid, pupil
      uEye2: { value: V4(0, 0, 1, 0) }, // look x y, which way a shut eye bends, dizzy
      uPupil: { value: V4(0.5, 0.62, 0.3, 0) }, // wide, high, its light, ring
      uSweep: { value: V4(0, 3, 0.07, 0) },
    };
    this.solid = material(this.u, false);
    this.worn = material(this.u, false, true);
    this.sweep = material(this.u, true);
    this.set(paint, core);
  }
  /** paint: { a, b, c, pattern, sticker }, crown: where the sticker goes */
  set(paint, core, crown = 'trio') {
    const P = this.u.uPal.value;
    [...shades(paint), ...(COATS[core] || COATS.cat)].forEach((h, i) => {
      tint.setStyle(h, THREE.SRGBColorSpace);
      P[i].set(tint.r, tint.g, tint.b);
    });
    this.u.uPattern.value = Math.max(0, PATTERNS.indexOf(paint.pattern || 'plain'));
    const [out, x, a, k] = STICK_AT[crown] || STICK_AT.trio;
    this.u.uStick.value.set(x, -out, Math.cos(a), Math.sin(a));
    this.u.uStick2.value.set(1 / k, STICKERS.indexOf(paint.sticker || 'none') - 1);
  }
  dispose() {
    if (last === this) return;
    last?.free();
    last = this;
  }
  free() {
    this.worn.dispose();
    this.solid.dispose();
    this.sweep.dispose();
  }
}
