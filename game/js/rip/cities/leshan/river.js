// The river before the Buddha, and the mist of the morning on it. Two draws. The water is one skin: deep jade, the red of the cliff lying in it upside
// down, long pale shapes where the sky does, white where it runs along a wall. It flows to the west, the stream from the hill runs into it.
//
//   const W = river()    W.root    W.tick(dt, eye)    W.me(x, z, k)  somebody wades there, k 0..1    W.mist  0..1 how thick, it thins out by itself
import { THREE } from '../../../render.js';
import { paint } from '../../../paint.js';
import { lin } from '../../../map/shape.js';
import { NOISE, U, grain, v3 } from '../cuando/grain.js';
import { L as LIGHT } from '../../../paint/light.js';
const { min, max, abs, hypot, exp, sin, cos } = Math,
  step = (a, b, v) => ((v = max(0, min(1, (v - a) / (b - a)))), v * v * (3 - 2 * v));
/** how far it is from x, z to the nearest wall the water runs along */
const WALLS = [[-60, 15.6, 11.4, 15.6], [11.4, 15.6, 12.4, 12], [12.4, 13.6, 17.6, 12.6], [17.6, 8.4, 24.4, 6], [24.4, 6, 24.4, -26], [36, 12, 36, -26], [36, 12, 68, 12]], // prettier-ignore
  shore = (x, z) => {
    let d = 99;
    for (const [a, b, c, e] of WALLS) {
      const t = max(0, min(1, ((x - a) * (c - a) + (z - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2)));
      d = min(d, hypot(x - a - (c - a) * t, z - b - (e - b) * t));
    }
    return d;
  };
function water() {
  const X = [-230, -150, -100, -72],
    Z = [],
    P = [],
    N = [],
    A = [],
    I = [];
  for (let x = -58; x <= 72; x += 1.6) X.push(x);
  X.push(84, 104, 140, 200, 280);
  for (let z = -26; z <= 34; z += 1.5) Z.push(z);
  Z.push(40, 50, 64, 84, 112, 150);
  for (const z of Z)
    for (const x of X) {
      P.push(x, 0, z);
      N.push(0, 1, 0);
      // how far from a wall · how much of the red cliff lies in it · stream 0, river 1
      const red = x < 24 ? 1 - step(3, 26, z - 13 + max(0, -x - 40)) : (1 - step(3, 13, x - 24)) * (1 - step(6, 16, z)) * 0.8;
      A.push(min(9, shore(x, z)), red, step(4, 17, z));
    }
  const nx = X.length;
  for (let j = 0; j < Z.length - 1; j++)
    for (let i = 0; i < nx - 1; i++) {
      const x = X[i + 1],
        z = Z[j + 1];
      if ((x < 11 && z < 14.5) || (X[i] > 37.7 && z < 11.4) || (x < 23 && z < 4)) continue; // under the land
      const a = j * nx + i;
      I.push(a, a + nx + 1, a + 1, a, a + nx, a + nx + 1);
    }
  const g = new THREE.BufferGeometry(),
    uMe = { value: new THREE.Vector3(0, 0, 0) };
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('lie', new THREE.Float32BufferAttribute(A, 3));
  g.setIndex(I);
  const m = paint({ kind: 'ground', drift: 0, color: '#ffffff' });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, { uRs: LIGHT.uSunDir, uMe });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 lie; varying vec3 rP, rB;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n rP = position; rB = lie;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 rP, rB; uniform vec3 uRs, uMe;\n' + NOISE)
      .replace('#include <color_fragment>', `
      {
        vec2 p = rP.xz; vec3 see = rP - cameraPosition; float far = length(see), px = max(length(fwidth(p)) * .8, 1e-5);
        see /= far; float flat0 = 1. - clamp(-see.y * 2.2, 0., 1.);
        float lw = clamp(px * exp2(-floor(log2(max(far, 12.) / 12.) + .5)), .004, .3), k = rB.z;
        // along the way it flows, and across it
        vec2 q = mix(vec2(p.y, p.x), vec2(-p.x, p.y), k); float run = uRt * mix(.9, .55, k);
        float a = rN(vec2(q.x * .5 - run * .5, q.y * .9)), b = rN(vec2(q.x * .16 - run * .16, q.y * .3) + 9.), e = (a - .5) * .5 + (b - .5);
        vec3 w = ${v3('#3f8078')};
        w = mix(w, ${v3('#2f6a6b')}, rC(rB.x + e * 5. - 3.4, px + .1));
        w = mix(w, ${v3('#5a9a88')}, rC(1.1 - rB.x + e * 1.6, px + .05) * .9);
        // the cliff stands in it upside down, in upright pieces that the current pulls apart
        float up = rL(vec2(p.x * .7 + .3 * sin(p.y * 1.4 + uRt), p.y * .1 - uRt * .05), far);
        w = mix(w, ${v3('#8a5550')}, rC(rB.y - .3 + (up - .5) * .9, px * .3 + .015) * .62);
        w = mix(w, ${v3('#6b4450')}, rC(rB.y - .62 + (up - .5) * 1.1, px * .3 + .015) * .5);
        // the sky on it: long shapes along the current
        float s2 = rL(vec2(q.x * .16 - run * .16, q.y * .72), far), s3 = rL(vec2(q.x * .3 - run * .34, q.y * 1.5) + 40., far);
        float to = clamp(dot(normalize(see.xz), normalize(uRs.xz)), -1., 1.), warm = smoothstep(.2, .95, to);
        w = mix(w, mix(${v3('#9cc7bd')}, ${v3('#f2d9ae')}, warm), rC(s2 - .74 + flat0 * .3, lw * .8) * (.4 + .4 * flat0));
        w = mix(w, mix(${v3('#dcefe2')}, ${v3('#fff0c8')}, warm), rC(s3 - .87 + flat0 * .1, lw) * .85);
        vec3 back = reflect(see, normalize(vec3((a - .5) * .16, 1., (s3 - .5) * .22))); float hot = dot(back, uRs);
        w = mix(w, ${v3('#fff2cc')}, rC(s3 + smoothstep(.9, 1., hot) * .5 - .98, lw * 1.4) * step(.9, hot));
        // white along the walls and stones, torn into pieces
        float rim = rB.x - .12 - .28 * rN(vec2(q.x * .9 - run * .9, 3.)) - .1 * sin(uRt * 1.3 + p.x);
        w = mix(w, ${v3('#e4f4ea')}, rC(.1 - abs(rim) - .16 * rN(q * vec2(1.6, .4) - vec2(run * 1.6, 0.)), px * .5 + .02) * .9);
        // rings round whoever wades
        float r = distance(p, uMe.xy); if (r < 1.7) w = mix(w, ${v3('#eefaf0')}, uMe.z * rC(.05 * (1.8 - r) - abs(fract(r * 1.6 - uRt * 1.1) - .5) * .5, px * 1.5) * step(.2, r));
        diffuseColor.rgb = w;
      }`); // prettier-ignore
  };
  m.customProgramCacheKey = () => 'leshan water';
  const mesh = new THREE.Mesh(g, m);
  mesh.name = 'river';
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  mesh.frustumCulled = false;
  return { mesh, uMe };
}
/** banks of mist: [x, y, z, half its width, half its height]. They drift with the river and turn towards you. None close to a wall: it would cut them */
const BANKS = [
  [-8, 2.4, 36, 15, 2.6], [14, 1.9, 33, 12, 2.0], [32, 2.6, 38, 14, 2.6], [-30, 3.2, 42, 15, 3.0], [52, 2.8, 42, 14, 2.6], [2, 5.0, 52, 22, 4.2], [38, 5.4, 56, 22, 4.4],
  [-40, 5.8, 58, 22, 4.6], [70, 5.6, 50, 20, 4.4], [10, 9.0, 76, 34, 6.6], [-36, 9.6, 84, 34, 7], [58, 9.4, 80, 34, 7], [30.5, 1.5, 16, 4.6, 1.3], [30.4, 2.6, -14, 4.4, 2.2],
  [30.5, 7.5, -17, 4.8, 3.0], [0, 27, 24, 13, 2.4], [-24, 33, 26, 14, 2.8], [26, 30, 26, 13, 2.4], [6, 1.4, 25, 8, 1.2], [44, 1.3, 27, 8, 1.2],
]; // prettier-ignore
function mist() {
  const g = new THREE.InstancedBufferGeometry(),
    n = BANKS.length;
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(BANKS.flatMap((b) => b.slice(0, 3))), 3));
  g.setAttribute('big', new THREE.InstancedBufferAttribute(new Float32Array(BANKS.flatMap((b, i) => [b[3], b[4], i * 2.7])), 3));
  g.instanceCount = n;
  const u = { ...U, uK: { value: 1 }, uSun: { value: new THREE.Color('#fff0d2') }, uAir: { value: new THREE.Color('#d9dfe0') } },
    m = new THREE.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute vec3 at, big; uniform float uRt; varying vec2 vP; varying float vS, vF;
        void main() { vec3 c = at; c.x -= sin(uRt * .021 + big.z) * 4.; vec3 to = cameraPosition - c; float l = length(to.xz) + 1e-4; vec2 d = to.xz / l; vP = position.xy; vS = big.z;
          vF = smoothstep(3., 13., l); vec3 w = c + vec3(d.y, 0., -d.x) * position.x * big.x + vec3(0., position.y * big.y, 0.); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
      fragmentShader: `uniform float uK; uniform vec3 uSun, uAir; varying vec2 vP; varying float vS, vF;
        ${NOISE}
        void main() { vec2 p = vP; float t = uRt * .03;
          // a soft body with a wavy crown, its lower edge lying flat
          float crown = .5 + .42 * (rN(vec2(p.x * 2.1 + vS + t, vS)) - .5) * 2. * .7 + .2 * (rN(vec2(p.x * 5.3 + vS - t * 1.6, vS + 5.)) - .5);
          float side = 1. - smoothstep(.45, 1., abs(p.x)), top = 1. - smoothstep(crown - .5, crown + .12, p.y), low = smoothstep(-1., -.35, p.y);
          float a = side * top * low * vF * uK * .62; if (a < .006) discard;
          gl_FragColor = vec4(mix(uAir, uSun, smoothstep(-.4, .7, p.y + .3 * (rN(p * 2. + vS) - .5))), a);
          #include <colorspace_fragment>
        }`,
    }),
    mesh = new THREE.Mesh(g, m);
  mesh.name = 'mist';
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  return { mesh, u };
}
export function river() {
  U.uRn.value ||= grain();
  const root = new THREE.Group(),
    w = water(),
    f = mist();
  root.name = 'the river';
  root.add(w.mesh, f.mesh);
  let t = 0;
  return {
    root,
    mist: f.u.uK,
    water: w.mesh,
    /** the sun gets through: within three minutes most of it is gone, a little always stays over the water */
    tick(dt) {
      t += dt;
      U.uRt.value += dt;
      f.u.uK.value = 0.3 + 0.7 * (1 - step(12, 170, t));
    },
    me: (x, z, k) => w.uMe.value.set(x, z, k),
    drop() {
      for (const m of [w.mesh, f.mesh]) m.geometry.dispose(), m.material.dispose();
    },
  };
}
