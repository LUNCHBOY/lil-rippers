// The skin of the land: sand where many feet go, straw where they do not, mud at the water, and the plain out to the horizon. One material, one draw. The
// shapes are cut for every pixel; where people have worn the grass away is a small picture, drawn once from the ways of plan.js.
import { THREE } from '../../../render.js';
import { paint } from '../../../paint.js';
import { NOISE, U, v3 } from './grain.js';
import { C } from './look.js';
import { WATER } from './ground.js';
import * as P from './plan.js';
const BOXES = { x: -80, z: -28, w: 112, d: 56 };
/** red: trodden. green: soft dark earth and ash. 10 pixels a metre is plenty, the shader makes the edge */
function worn() {
  const k = 8,
    c = document.createElement('canvas');
  c.width = BOXES.w * k;
  c.height = BOXES.d * k;
  const x = c.getContext('2d');
  x.fillStyle = '#000';
  x.fillRect(0, 0, c.width, c.height);
  x.translate(-BOXES.x * k, -BOXES.z * k);
  x.scale(k, k);
  x.lineCap = x.lineJoin = 'round';
  x.globalCompositeOperation = 'lighter';
  x.filter = 'blur(7px)';
  const { points, links } = P.PATHS;
  for (const [w, a] of [[2.6, 0.34], [1.5, 0.4]]) // prettier-ignore
    for (const [i, j] of links) {
      if (points[i][1] < -0.05 && points[j][1] < -0.05) continue;
      x.strokeStyle = `rgba(255,0,0,${a})`;
      x.lineWidth = w;
      x.beginPath();
      x.moveTo(points[i][0], points[i][2]);
      x.lineTo(points[j][0], points[j][2]);
      x.stroke();
    }
  const spot = (a, b, r, s, col = '255,0,0', q = 0.8) => {
    x.fillStyle = `rgba(${col},${q})`;
    x.beginPath();
    x.ellipse(a, b, r, s, 0, 0, 7);
    x.fill();
  };
  spot(P.BOWL_AT.x, P.BOWL_AT.z, 4.6, 4.4);
  spot(P.FIRE.x + 0.4, P.FIRE.z, 3.6, 3.2);
  spot(12.8, 10, 4.4, 2.2);
  spot(13.8, -8.2, 3, 2.6);
  spot(2, -7, 4.6, 3);
  spot(19, 9.2, 2.6, 2.2);
  spot(0.6, 1.5, 2.6, 2.6);
  spot(-61.4, -1.4, 3.4, 8.4);
  spot(-64.4, 7.8, 2.6, 2.6);
  spot(-65.4, -10.4, 3.4, 2.4);
  spot(22.4, -4.8, 3.6, 2.8);
  // two ruts, by which the truck has come
  x.filter = 'blur(3px)';
  for (const s of [-0.75, 0.75]) {
    x.strokeStyle = 'rgba(255,0,0,.9)';
    x.lineWidth = 0.5;
    x.beginPath();
    x.moveTo(24 + s * 0.2, -5.6 + s);
    x.quadraticCurveTo(27, -7 + s, 33, -5.2 + s);
    x.stroke();
  }
  x.filter = 'blur(4px)';
  spot(P.FIRE.x, P.FIRE.z, 1.3, 1.25, '0,255,0', 1);
  spot(3.4, -9.4, 2.7, 1.5, '0,255,0', 0.55);
  spot(P.TREE.x, P.TREE.z, 2.2, 2, '0,255,0', 0.7);
  spot(P.SAUSAGE.x, P.SAUSAGE.z, 1.2, 1.2, '0,255,0', 0.7);
  spot(P.MANGO.x, P.MANGO.z, 1.7, 1.6, '0,255,0', 0.7);
  spot(17.6, 18.2, 2.2, 1.5, '0,255,0', 0.7);
  const t = new THREE.CanvasTexture(c);
  t.flipY = false;
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  return t;
}
export function land() {
  const m = paint({ kind: 'ground', drift: 0, color: '#ffffff' }),
    map = worn();
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, { uWorn: { value: map } });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 rP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n rP = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 rP; uniform sampler2D uWorn;\n' + NOISE)
      .replace('#include <color_fragment>', `
      {
        vec2 p = rP.xz; float far = distance(cameraPosition, rP), px = max(length(fwidth(p)) * .8, 1e-5);
        vec2 q = (p - vec2(${BOXES.x.toFixed(1)}, ${BOXES.z.toFixed(1)})) / vec2(${BOXES.w.toFixed(1)}, ${BOXES.d.toFixed(1)});
        vec2 w = q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1. ? textureLod(uWorn, q, 0.).rg : vec2(0.);
        float n1 = rN(p * .23 + 3.), n2 = rN(p * vec2(.7, .8) + 11.), n3 = rN(p * vec2(2.1, 2.3) + 23.);
        // ---- straw: three calm tones, and short strokes of it close by
        vec3 c = ${v3(C.turf)};
        c = mix(c, ${v3(C.turf2)}, rC(n1 * .7 + n2 * .3 - .55, px * .5));
        c = mix(c, ${v3(C.green)}, rC(n2 * .6 + n1 * .4 - .68, px * .5) * .7);
        float st = rN(vec2(p.x * 6.5 + p.y * 1.3, p.y * 1.4)) * .62 + n3 * .38;
        c = mix(c, ${v3(C.straw)}, rC(st - .66, px * 5.) * (1. - smoothstep(.02, .06, px)) * .85);
        c = mix(c, ${v3(C.turf3)}, rC(.27 - st, px * 5.) * (1. - smoothstep(.02, .06, px)) * .6);
        // ---- where feet go: sand, darker first, then pale
        float t = w.r + (n2 - .5) * .34 + (n3 - .5) * .12;
        vec3 sand = mix(${v3(C.sand)}, ${v3(C.path)}, rC(t - .8 + (n1 - .5) * .5, px * .8));
        sand = mix(sand, ${v3(C.sand2)}, rC(n1 * .55 + n3 * .45 - .62, px * 1.2) * .7);
        // hollows of steps: a darker side and a lighter one
        if (px < .04) { vec2 f = p * vec2(2.2, 1.9) + .5 * vec2(n2, n3); vec2 i = floor(f), u = fract(f) - .5; float h = fract(sin(dot(i, vec2(12.9, 78.2))) * 437.5), a = h * 6.28;
          u = mat2(cos(a), -sin(a), sin(a), cos(a)) * (u + (h - .5) * .3); float on = step(.55, h) * (1. - smoothstep(.018, .04, px)), r = length(u * vec2(1., 1.9));
          sand = mix(sand, ${v3(C.sand3)}, rC(.22 - r, px * 3.) * on * .4); sand = mix(sand, ${v3('#f8e4bd')}, rC(.17 - length((u - vec2(.04, .09)) * vec2(1., 2.)), px * 3.) * on * .6); }
        c = mix(c, ${v3(C.sand3)}, rC(t - .27, px * .8) * .55);
        c = mix(c, sand, rC(t - .36, px * .8));
        // ---- leaf mould under the trees, ash round the fire
        float g = w.g + (n2 - .5) * .3 + (n3 - .5) * .15;
        c = mix(c, mix(${v3(C.sand3)}, ${v3(C.ash)}, step(distance(p, vec2(${P.FIRE.x.toFixed(1)}, ${P.FIRE.z.toFixed(1)})), 2.4)), rC(g - .4, px) * .8);
        // ---- the bank: damp sand, then mud with the light on it
        float up = rP.y - (${WATER.toFixed(2)}) + (n2 - .5) * .1 + (n3 - .5) * .035;
        if (abs(p.y) < 60. && p.x > -78. && p.x < 32.) {
          c = mix(c, ${v3(C.sand3)}, rC(.27 - up, .02 + px * .1)); c = mix(c, ${v3(C.mud)}, rC(.17 - up, .012 + px * .1)); c = mix(c, ${v3(C.mud2)}, rC(.075 - up, .008 + px * .1));
          c = mix(c, ${v3('#c9a08a')}, rC(n3 * .5 + n2 * .5 - .64, px) * rC(.15 - up, .02) * .7);
        }
        // ---- the plain: long bands of straw and green, and standing water that has the sky in it
        float out0 = max(max(-73.5 - p.x, p.x - 27.5), max(-22. - p.y, p.y - 22.));
        if (out0 > 0.) {
          float b = rL(p * vec2(.05, .16) + 5., far), d = rL(p * vec2(.028, .2) + 31., far), on = rC(out0 - 1.5 + n2 * 2., px);
          vec3 f = mix(${v3(C.turf)}, ${v3(C.straw)}, rC(b - .55, .012)); f = mix(f, ${v3(C.green)}, rC(.36 - b, .012) * .8); f = mix(f, ${v3(C.turf3)}, rC(d - .7, .01) * .7);
          float pool = rC(rN(p * vec2(.021, .085) + 60.) - .69, .012) * step(p.x, -84.);
          f = mix(f, ${v3('#f6d9a4')}, pool); c = mix(c, f, on);
        }
        diffuseColor.rgb = c;
      }`); // prettier-ignore
  };
  m.customProgramCacheKey = () => 'cuando land';
  return { m, drop: () => (m.dispose(), map.dispose()) };
}
