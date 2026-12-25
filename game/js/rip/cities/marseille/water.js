// The water of the old port: one flat skin and one draw from the quays to the horizon. Its picture is cut out of flat shapes for every pixel: tones of
// blue green in calm patches, the fronts of the houses upside down in it, wobbling, dark under every hull, and glitter where the sun lies on it.
// What is mirrored is no second picture of the scene: a sheet with the fronts as flat shapes (drawn once from plan.js) and a line of sight that is
// thrown back into the box of the harbour. On a phone (paint/ease.js) there is one pattern less.
//
//   const S = water()   S.mesh   S.tick(t)   S.me(x, z, k) somebody wades there   S.ferry(x, z, speed)   S.high(x, z, t) how high it floats
import { THREE } from '../../../render.js';
import { paint } from '../../../paint.js';
import { lin } from '../../../map/shape.js';
import { tone, mix } from '../kit/draw.js';
import { EASY } from '../../../paint/ease.js';
import { C, SKY } from './look.js';
import { G, SEA, N, S as SOUTH, E, BOATS, YACHTS, SHIP, JETTY, PONTOON, RAFT, FERRY } from './plan.js';
const { sin, cos, PI, hypot, round } = Math,
  v3 = (h) =>
    `vec3(${lin(h)
      .map((v) => v.toFixed(4))
      .join()})`,
  SUN = (([a, e]) => [
    sin((a * PI) / 180) * cos((e * PI) / 180),
    sin((e * PI) / 180),
    cos((a * PI) / 180) * cos((e * PI) / 180),
  ])(SKY.sun),
  /** the box of the harbour as its sheet knows it: metres, x0..x1 along the north and the south side, z0..z1 along the east, h high */
  BOX = { x0: -37, x1: 23, z0: -15, z1: 17, h: 12 },
  K = 16; // pixels in a metre
/** 128 by 128 numbers between 0 and 1, always the same */
function grain() {
  const n = 128,
    d = new Uint16Array(n * n);
  let s = 11;
  for (let i = 0; i < d.length; i++) (s = (Math.imul(s, 1103515245) + 12345) >>> 0), (d[i] = THREE.DataUtils.toHalfFloat((s >>> 8) / 16777216)); // prettier-ignore
  const t = new THREE.DataTexture(d, n, n, THREE.RedFormat, THREE.HalfFloatType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
const canvas = (w, h, draw) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.flipY = false;
  t.colorSpace = THREE.SRGBColorSpace;
  t.generateMipmaps = true;
  return t;
};
/** the three sides of the harbour, one over the other: north, south, east. Heights grow downwards on the sheet */
const sides = () =>
  canvas(1024, 640, (x) => {
    const front = (row, x0, x1, h, c, o = {}) => {
      const y = row * 208,
        a = x0 * K,
        w = (x1 - x0) * K,
        r = (u, v, p, q, k) => ((x.fillStyle = k), x.fillRect(a + u * w, y + v * K, p * w, q * K));
      r(0, 0, 1, h, c);
      r(0, 0, 1, o.low || 3.2, o.dark || tone(c, -0.3));
      const n = round((x1 - x0) / 1.9);
      if (o.arches) for (let i = 0; i < 5; i++) r((i + 0.14) / 5, 0, 0.72 / 5, 2.9, '#c47a5a');
      for (let j = 0; j < Math.floor((h - 3.6) / 2.1); j++) for (let i = 0; i < n; i++) r((i + 0.3) / n, 4.3 + j * 2.1, 0.4 / n, 1.4, tone(c, -0.42));
      if (o.lamp) for (let i = 0; i < n; i += 2) r((i + 0.2) / n, 0.6, 0.7 / n, 2, '#ffd08a');
      if (o.roof) r(-0.01, h, 1.02, 0.9, o.roof);
    }; // prettier-ignore
    const at = (id) => {
      const g = G[id], w = g.size[0], h = g.size[1]; // prettier-ignore
      return { a: g.at[0] - w / 2, b: g.at[0] + w / 2, h, z: g.at[2], w };
    };
    const X = (v) => v - BOX.x0,
      Z = (v) => v - BOX.z0;
    for (const [id, c, o] of [['long2', C.stone, { arches: 1, low: 0.5 }], ['hall', '#f1cdb0', { low: 0.5, roof: C.slate }], ['long', C.stone, { arches: 1, low: 0.5 }], ['bar', C.butter, { roof: C.tile, lamp: 1 }]]) { const q = at(id); front(0, X(q.a), X(q.b), q.h, c, o); } // prettier-ignore
    front(0, 0, X(-27), 5.4, C.fort, { low: 0.4 }), front(0, 0, 5, 12, C.fort, { low: 0.2 });
    front(0, X(-1), X(2), 3.4, '#e9ceb2', { low: 0.1 }), front(0, X(13.2), X(16.2), 3.4, '#e9ceb2', { low: 0.1 });
    for (const [id, c] of [['sud1', C.ochre], ['sud2', C.rose], ['sud3', C.sky], ['sud4', C.butter], ['sud5', C.brick]]) { const q = at(id); front(1, X(q.a), X(q.b), q.h, mix(c, '#6f7fc0', 0.45), { lamp: 1, roof: C.tile2 }); } // prettier-ignore
    front(1, X(-33), X(-20), 8, mix('#f1d9b8', '#6f7fc0', 0.4), { low: 0.4 }),
      front(1, X(-12), X(-5), 3, mix(C.cream, '#6f7fc0', 0.4));
    front(2, Z(-15), Z(-3.4), 10.4, mix(C.rose, '#6f7fc0', 0.35), { lamp: 1, roof: C.tile }), front(2, Z(6.2), Z(17), 9.6, mix(C.peach, '#6f7fc0', 0.35), { lamp: 1, roof: C.tile }), front(2, Z(-3.4), Z(6.2), 3, '#dfe8f2', { low: 1.1, dark: '#2467c9' }); // prettier-ignore
  });
/** the water from above: what lies on it throws its colour down. 41 by 22 metres */
const FLOOR = [-36, -9, 41, 22],
  under = () =>
    canvas(1024, 550, (x) => {
      const k = 1024 / FLOOR[2];
      x.scale(k, k);
      x.translate(-FLOOR[0], -FLOOR[1]);
      const hull = (a, b, deg, l, w, c, c2) => {
        x.save();
        x.translate(a, b);
        x.rotate((-deg * PI) / 180);
        for (const [s, q] of [[1.24, c2], [1.1, c]]) (x.fillStyle = q), x.beginPath(), x.ellipse(0, 0, (w / 2) * s * 1.12, (l / 2) * s, 0, 0, 2 * PI), x.fill(); // prettier-ignore
        x.restore();
      };
      for (const [, a, b, deg, c] of BOATS)
        hull(a, b, deg, 4.5, 1.78, mix(C.hull[c], '#103a66', 0.45), mix(C.hull[c], '#1c6f98', 0.35));
      for (const [a, b, deg, l] of YACHTS) hull(a, b, 90 + deg, l, l * 0.32, '#8fb8cc', '#c4dde4');
      hull(SHIP.x, SHIP.z, 90, SHIP.l, SHIP.w, '#141c4c', '#a88a3f');
      x.fillStyle = '#0f3f62';
      for (const [a, b, c, d] of [[JETTY.x0, JETTY.z0, JETTY.x1, JETTY.z1], [PONTOON.x0, PONTOON.z0, PONTOON.x1, PONTOON.z1], [RAFT.x - RAFT.w / 2, RAFT.z - RAFT.d / 2, RAFT.x + RAFT.w / 2, RAFT.z + RAFT.d / 2]]) x.fillRect(a - 0.16, b - 0.16, c - a + 0.32, d - b + 0.32); // prettier-ignore
    });
const HELP = /* glsl */ `
uniform float uSea; uniform vec3 uMe, uFerry; uniform sampler2D uNoise, uSides, uUnder;
float sNoise(vec2 p) { vec2 i = floor(p), f = p - i; return textureLod(uNoise, (i + f * f * (3. - 2. * f) + .5) / 128., 0.).r; }
// a clean edge where k is 0. w: how wide one pixel is there
float sCut(float k, float w) { return clamp(k / w + .5, 0., 1.); }
// long shapes that keep about the same size in the picture, however far off they are
float sLens(vec2 p, float far) { float l = log2(max(far, 11.) / 11.), i = floor(l), m = smoothstep(.25, .75, l - i), a = exp2(-i);
  ${EASY ? 'a = exp2(-floor(l + .5)); return sNoise(p * a + a * 7.3);' : ''}
  return mix(sNoise(p * a + i * 7.3), sNoise(p * a * .5 + i * 7.3 + 7.3), m); }
`; // prettier-ignore
export function water() {
  const X = [-900, -560, -340, -220, -150, -100, -72, -54, -42],
    Z = [-900, -400, -180, -90, -50, -28, -16],
    P = [],
    Q = [],
    I = [];
  for (let x = -36; x <= E + 0.1; x += 4.1) X.push(x);
  X[X.length - 1] = E + 0.05;
  for (let z = N - 0.05; z < SOUTH; z += 3.68) Z.push(z);
  Z.push(SOUTH + 0.05, 26, 36, 60, 100, 180, 400, 900);
  for (const z of Z) for (const x of X) P.push(x, SEA, z), Q.push(0, 1, 0);
  for (let j = 0; j < Z.length - 1; j++)
    for (let i = 0; i < X.length - 1; i++) {
      const a = j * X.length + i;
      I.push(a, a + X.length, a + X.length + 1, a, a + X.length + 1, a + 1);
    }
  const g = new THREE.BufferGeometry(),
    noise = grain(),
    side = sides(),
    low = under(),
    U = { uSea: { value: 0 }, uMe: { value: new THREE.Vector3(0, 99, 0) }, uFerry: { value: new THREE.Vector3(FERRY.x, FERRY.z0, 0) }, uNoise: { value: noise }, uSides: { value: side }, uUnder: { value: low } }, // prettier-ignore
    m = paint({ kind: 'ground', drift: 0, color: '#ffffff' });
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(Q, 3));
  g.setIndex(I);
  const f = (v) => v.toFixed(3);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 sP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n sP = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 sP;\n' + HELP)
      .replace(
        '#include <color_fragment>',
        `
      {
        vec2 p = sP.xz; vec3 d = sP - cameraPosition; float far = length(d); d /= far;
        float px = max(length(fwidth(p)) * .8, 1e-5), lw = clamp(px * exp2(-floor(log2(max(far, 11.) / 11.) + .5)), .004, .3);
        // ---- its own colours: green over the stones by the wall, then deeper and deeper. Outside the harbour: the sea
        float in0 = step(-35.5, p.x) * step(${f(N - 0.2)}, p.y) * step(p.y, ${f(SOUTH + 0.2)});
        float wall = mix(30., min(${f(E)} - p.x, min(p.y - ${f(N)}, p.x > -20. ? ${f(SOUTH)} - p.y : ${f(SOUTH)} - p.y)), in0);
        float e = (sNoise(p * vec2(.22, .3) + vec2(uSea * .03, uSea * .02)) - .5) * 2., e2 = sNoise(p * vec2(.06, .1) + 9.) - .5;
        vec3 w = ${v3(C.sea[0])};
        w = mix(w, ${v3(C.sea[1])}, sCut(wall - .45 + e * .5, px));
        w = mix(w, ${v3(C.sea[2])}, sCut(wall - 2.1 + e * 1.7, px));
        w = mix(w, ${v3(C.sea[3])}, sCut(e2 + .04 + .02 * min(wall - 4., 6.), px * .1));
        w = mix(w, ${v3(C.sea[4])}, (1. - in0) * sCut(sNoise(p * vec2(.012, .03)) - .5 + min(.3, far * .0012), px * .03));
        // ---- small waves tip the mirror this way and that: long flat lenses, all in the same light wind
        float n1 = sNoise(p * vec2(.9, 1.7) + vec2(uSea * .55, uSea * .3)) - .5, n2 = sNoise(p * vec2(2.1, 1.1) + vec2(-uSea * .4, uSea * .5) + 31.) - .5;
        float calm = 1. - smoothstep(.12, .6, px);
        vec3 r = normalize(vec3(d.x + (n1 * .30 + n2 * .10) * calm, -d.y, d.z + (n2 * .30 - n1 * .10) * calm));
        // ---- the fronts of the houses upside down in it
        if (in0 > .5) {
          vec3 q = vec3(abs(r.x) < 1e-3 ? 1e-3 : r.x, max(r.y, 1e-3), abs(r.z) < 1e-3 ? 1e-3 : r.z);
          float tx = q.x > 0. ? (${f(BOX.x1)} - p.x) / q.x : 1e3, tz = ((q.z > 0. ? ${f(BOX.z1)} : ${f(BOX.z0)}) - p.y) / (q.z > 0. ? max(q.z, 1e-3) : min(q.z, -1e-3)), t = min(tx, tz);
          vec3 h = sP + q * t; float row = tz < tx ? (q.z > 0. ? 1. : 0.) : 2.;
          float u = row > 1.5 ? h.z - (${f(BOX.z0)}) : h.x - (${f(BOX.x0)});
          if (h.y > 0. && h.y < ${f(BOX.h)} && u > 0. && u < ${f(BOX.x1 - BOX.x0)}) {
            vec4 m = textureLod(uSides, vec2(u * ${f(K)} / 1024., (row * 208. + h.y * ${f(K)}) / 640.), clamp(log2(px * 9. + .3) + 1., 0., 4.));
            // looking down one sees into the water, looking along it one sees the houses
            float k = m.a * (.2 + .62 * pow(1. - clamp(-d.y, 0., 1.), 2.2));
            // broken into stripes: between them the water itself
            k *= sCut(sNoise(vec2(p.x * .5, p.y * 2.3) + vec2(uSea * .2, uSea * .35)) - .3, px * 2.);
            w = mix(w, m.rgb / max(m.a, .01), k);
          }
          // ---- under the hulls
          vec2 v = (p + vec2(n1, n2) * .34 * calm - vec2(${f(FLOOR[0])}, ${f(FLOOR[1])})) / vec2(${f(FLOOR[2])}, ${f(FLOOR[3])});
          vec4 b = textureLod(uUnder, v, clamp(log2(px * 25.), 0., 5.));
          w = mix(w, b.rgb / max(b.a, .01), sCut(b.a - .5, .2) * .82);
        } else w = mix(w, ${v3('#8fd0ea')}, sCut(sLens(p * vec2(.1, .5) + uSea * .06, far) - .66, lw) * .5 * smoothstep(20., 120., far));
        // the dark side of small waves, the light one
        float s1 = sLens(p * vec2(.75, .42) + vec2(uSea * .10, uSea * .07), far), s2 = sLens(p * vec2(.8, 1.9) + vec2(uSea * .13, -uSea * .09) + 40., far);
        w = mix(w, w * vec3(.68, .84, .94), sCut(s1 - .69, lw * .6) * .7);
        w = mix(w, ${v3('#8fdde2')}, sCut(.014 - abs(s2 - .66), lw * .5) * smoothstep(.35, .7, s1) * .55);
        // ---- glitter: where a small wave could throw the sun at you there are many of them, elsewhere a few
        float sun = max(0., dot(normalize(vec3(d.x, -d.y * .8 + .12, d.z)), vec3(${SUN.map(f).join()}))), gl = .07 + .23 * pow(sun, 5.);
        float s3 = sLens(p * vec2(2.2, 5.6) + vec2(-uSea * .5, uSea * .42) + 90., far), blink = sNoise(p * .8 + vec2(uSea * 1.3, -uSea));
        w = mix(w, ${v3('#fffbe6')}, sCut(s3 + blink * .16 - (1.06 - gl), lw * 1.3));
        // ---- the seam at the walls, and round the ferry: a thin moving line of light
        w = mix(w, ${v3('#dff6f2')}, in0 * sCut(.05 + .04 * sin(p.x * 3. + p.y * 3. + uSea * 1.6) - wall, px) * .9);
        vec2 fq = abs(p - uFerry.xy) - vec2(${f(FERRY.w / 2)}, ${f(FERRY.l / 2 - 0.3)}); float fr = max(fq.x, fq.y);
        float wake = abs(uFerry.z), be = (uFerry.y - p.y) * sign(uFerry.z);
        w = mix(w, vec3(1.), sCut(.07 + wake * (.10 + .12 * n1) - abs(fr - .08 - n2 * .1), px) * step(-.4, fr) * .9);
        // what it leaves behind: two lines that open, and foam between them
        if (wake > .1 && be > 2.6 && be < 12.) { float o = abs(p.x - uFerry.x), a = 1.0 + (be - 2.6) * .32; w = mix(w, vec3(1.), max(sCut(.1 - abs(o - a - n1 * .3), px), sCut(sNoise(p * vec2(2.4, 1.5)) - .56 - (be - 2.6) * .045, px * 2.) * step(o, a)) * (1. - smoothstep(6., 12., be)) * min(1., wake)); }
        // rings round whoever wades
        float rr = distance(p, uMe.xy); if (rr < 1.8) w = mix(w, vec3(1.), uMe.z * sCut(.05 * (1.9 - rr) - abs(fract(rr * 1.5 - uSea * .9) - .5) * .5, px) * step(.24, rr));
        diffuseColor.rgb = w;
      }`,
      );
  };
  m.customProgramCacheKey = () => 'marseille water';
  const mesh = new THREE.Mesh(g, m);
  mesh.name = 'water';
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  return {
    mesh,
    sides: side,
    tick: (t) => (U.uSea.value = t),
    me: (x, z, k) => U.uMe.value.set(x, z, k),
    ferry: (x, z, v) => U.uFerry.value.set(x, z, v),
    high: (x, z, t) => SEA + 0.035 * sin(x * 0.7 + t * 1.1) + 0.025 * sin(z * 0.9 - t * 0.8),
    drop: () => (g.dispose(), m.dispose(), noise.dispose(), side.dispose(), low.dispose()),
  };
}
export { hypot, BOX, K };
