// The Kavango: slow dark water with the evening on it. One skin and one draw; its colours come from how deep it is, its brightness from the sky and the
// sun behind it. Whatever moves in it leaves something: rings (a paddle, a hippo, somebody wading) and the long wake of a boat. Both are pools of
// things made once: no new objects while one plays.
//
//   const W = river()   W.root   W.tick(dt)
//   W.ring(x, z, size, seconds)      W.wake(i)  -> { put(x, z, yaw, speed) }   for the boat i
import { THREE } from '../../../render.js';
import { paint } from '../../../paint.js';
import { NOISE, U, v3, grain } from './grain.js';
import { C } from './look.js';
import { WATER, landAt, shoreE, shoreW, reedAt } from './ground.js';
import { L as LIGHT } from '../../../paint/light.js';
const { min, max, sin, cos, hypot } = Math;
function water() {
  const X = [],
    Z = [],
    P = [],
    N = [],
    A = [],
    I = [];
  for (let x = -60; x <= 1.6; x += 0.55) X.push(x);
  for (const z of [-420, -200, -110, -64, -42, -32]) Z.push(z);
  for (let z = -26; z <= 27; z += 0.6) Z.push(z);
  for (const z of [32, 42, 64, 110, 200, 420]) Z.push(z);
  const thick = (x, z) => {
    let h = 0;
    for (const [a, b] of [[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8], [-1.6, -0.6], [1.4, 0.8]]) h = max(h, reedAt(x + a, z + b)); // prettier-ignore
    return min(1, h / 2.2);
  };
  for (const z of Z)
    for (const x of X) {
      P.push(x, WATER, z);
      N.push(0, 1, 0);
      const e = min(shoreE(z) - x, x - shoreW(z));
      A.push(WATER - landAt(x, z), max(thick(x, z), 0), min(9, e));
    }
  for (let j = 0; j < Z.length - 1; j++)
    for (let i = 0; i < X.length - 1; i++) {
      const a = j * X.length + i,
        b = a + X.length;
      // nothing where all four corners are well under the land
      if ([a, a + 1, b, b + 1].every((k) => A[k * 3] < -0.16)) continue;
      I.push(a, b + 1, a + 1, a, b, b + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('bed', new THREE.Float32BufferAttribute(A, 3));
  g.setIndex(I);
  const m = paint({ kind: 'ground', drift: 0, color: '#ffffff' });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, { uRs: LIGHT.uSunDir });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 bed; varying vec3 rP, rB;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n rP = position; rB = bed;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 rP, rB; uniform vec3 uRs;\n' + NOISE)
      .replace('#include <color_fragment>', `
      {
        vec2 p = rP.xz; vec3 see = rP - cameraPosition; float far = length(see), px = max(length(fwidth(p)) * .8, 1e-5);
        see /= far; float flat0 = 1. - clamp(-see.y * 2.6, 0., 1.); // 0 looked down on, 1 along the water
        float lw = clamp(px * exp2(-floor(log2(max(far, 12.) / 12.) + .5)), .004, .3);
        vec2 go = vec2(sin(p.y * .16) * .12, uRt * .2); // downstream is east (-z)
        float a = rN(p * vec2(.8, .5) + go * .8), b = rN(p * vec2(.26, .17) + go * .26 + 9.), e = (a - .5) * .5 + (b - .5);
        float d = rB.x + e * .16;
        vec3 w = ${v3(C.water[0])};
        w = mix(w, ${v3(C.water[1])}, rC(d - .09, px * .06 + .006));
        w = mix(w, ${v3(C.water[2])}, rC(d - .27, px * .06 + .008));
        w = mix(w, ${v3(C.water[3])}, rC(d - .5, px * .06 + .01));
        w = mix(w, ${v3(C.water[4])}, rC(d + (b - .5) * .3 - .72, px * .06 + .012));
        // what stands in it stands in it upside down: dark green under the reeds, with a ragged edge that sways
        float s1 = rL(vec2(p.x * 1.6 + .25 * sin(p.y * 2. + uRt * .9), p.y * .42) + go, far);
        w = mix(w, ${v3('#33513f')}, rC(rB.y + (s1 - .5) * .7 - .36, px * .4 + .02) * .8);
        // the sky lies on it in long shapes, more of it the flatter one looks: lilac blue overhead, gold towards the evening
        float to = clamp(dot(normalize(see.xz), normalize(uRs.xz)), -1., 1.), warm = smoothstep(.1, .95, to);
        // small waves cut their edges into strokes
        float cut = (rN(p * vec2(1.1, 4.6) + go * 3.) - .5) * .30 * (1. - smoothstep(18., 46., far));
        float s2 = rL(p * vec2(.42, .13) + go * .6 + vec2(uRt * .02, 0.), far) + cut, s3 = rL(p * vec2(1.35, .3) + go * 1.6 + 40., far) + cut * .5, clear = 1. - rB.y * .8;
        vec3 sky = mix(${v3('#7f9fb4')}, ${v3('#c3a7b0')}, warm);
        w = mix(w, sky, rC(s2 - .78 + flat0 * .27, lw * .8) * (.32 + .36 * flat0) * clear);
        w = mix(w, mix(${v3('#c3d6cf')}, ${v3('#f6d3ae')}, warm), rC(s3 - .9 + flat0 * .12 + warm * .05, lw) * clear * .85);
        // the way of the sun on the water
        vec3 back = reflect(see, normalize(vec3((a - .5) * .16, 1., (s3 - .5) * .22))); float hot = dot(back, uRs);
        w = mix(w, ${v3('#e6b9a0')}, rC(s3 + smoothstep(.88, .995, hot) * .34 - .9, lw * 1.4) * step(.88, hot) * .7);
        w = mix(w, ${v3('#fff0d6')}, rC(s3 + smoothstep(.95, 1., hot) * .36 - .98, lw * 1.4) * step(.95, hot));
        // a thin bright line where it touches the land, coming and going
        float rim = rB.x - .018 - .012 * sin(uRt * .8 + p.y * .7 + p.x) - (a - .5) * .03;
        w = mix(w, ${v3('#f3e2bd')}, rC(.013 - abs(rim), .006 + px * .05) * .8);
        diffuseColor.rgb = w;
      }`); // prettier-ignore
  };
  m.customProgramCacheKey = () => 'cuando water';
  const mesh = new THREE.Mesh(g, m);
  mesh.name = 'river';
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  mesh.frustumCulled = false;
  return mesh;
}
const flat = (vertex, fragment, uniforms, o = {}) =>
  new THREE.ShaderMaterial({
    uniforms,
    vertexShader: vertex,
    fragmentShader: fragment.replace('// out', '#include <colorspace_fragment>'),
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -4,
    ...o,
  });
/** rings that widen and thin out */
function rings(n = 64) {
  const g = new THREE.InstancedBufferGeometry(),
    at = new THREE.InstancedBufferAttribute(new Float32Array(n * 4).fill(-99), 4),
    how = new THREE.InstancedBufferAttribute(new Float32Array(n * 2).fill(1), 2),
    T = { value: 0 };
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('at', at);
  g.setAttribute('how', how);
  g.instanceCount = n;
  const m = flat(
      `attribute vec4 at; attribute vec2 how; uniform float uT; varying vec2 vP; varying vec2 vA;
       void main() { float t = (uT - at.w) / how.y; vA = vec2(t, how.x); vP = position.xz; float r = t < 0. || t > 1. ? 0. : how.x;
         gl_Position = projectionMatrix * viewMatrix * vec4(at.xyz + position * r, 1.); }`,
      `varying vec2 vP; varying vec2 vA;
       void main() { float r = length(vP), t = vA.x, k = 0.; float w = fwidth(r) * 1.2 + .004;
         for (int i = 0; i < 2; i++) { float q = sqrt(t) * (1. - float(i) * .34), h = (.012 + .05 * (1. - t)) / max(vA.y, .3) * .7; k = max(k, clamp((h - abs(r - q)) / w + .5, 0., 1.) * step(.02, q)); }
         float a = k * (1. - t) * .8; if (a < .02) discard; gl_FragColor = vec4(${v3('#fdebc4')}, a);
         // out
       }`,
      { uT: T },
    ),
    mesh = new THREE.Mesh(g, m);
  mesh.name = 'rings';
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  let i = 0;
  return {
    mesh,
    tick: (t) => (T.value = t),
    put(x, z, size = 1, secs = 1.8, y = WATER + 0.008) {
      at.setXYZW(i, x, y, z, T.value);
      how.setXY(i, size, secs);
      at.needsUpdate = how.needsUpdate = true;
      i = (i + 1) % n;
    },
  };
}
/** wakes of up to `boats` boats: ribbons along the way each has come. They lie on the water, widen and fade */
function wakes(boats) {
  const M = 40, // places remembered for each
    n = boats * M * 2,
    pos = new THREE.BufferAttribute(new Float32Array(n * 3), 3),
    uv = new THREE.BufferAttribute(new Float32Array(n * 3), 3),
    ix = [],
    T = { value: 0 },
    g = new THREE.BufferGeometry();
  for (let b = 0; b < boats; b++)
    for (let i = 0; i < M - 1; i++) {
      const a = (b * M + i) * 2;
      ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  g.setAttribute('position', pos);
  g.setAttribute('how', uv); // across -1..1, age 0..1, how strong
  g.setIndex(ix);
  const m = flat(
      `attribute vec3 how; varying vec3 vH; varying vec2 vP; void main() { vH = how; vP = position.xz; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
      `varying vec3 vH; varying vec2 vP;
       ${NOISE}
       void main() { float v = abs(vH.x), n = rN(vP * vec2(2.6, 2.2)), w = fwidth(vH.x) + .01, age = vH.y;
         // two lines that run apart, a soft trail of the stroke between them, lace right behind the boat
         float line = clamp((.075 * (1. - age) + .02 - abs(v - .86 + (n - .5) * .12)) / w + .5, 0., 1.) * step(age * .8, n + .25);
         float in0 = clamp((n - .5 - age * 1.5) / .06 + .5, 0., 1.) * step(v, .34) * .8;
         float a = max(line, in0) * vH.z * (1. - age); if (a < .02) discard; gl_FragColor = vec4(${v3('#fff0cc')}, a * .9);
         // out
       }`,
      { ...U },
    ),
    mesh = new THREE.Mesh(g, m),
    list = Array.from({ length: boats }, (_, b) => {
      const T0 = Array.from({ length: M }, () => ({ x: 0, z: 0, nx: 0, nz: 1, t: -99, k: 0 }));
      let last = { x: 1e9, z: 0 },
        live = 0;
      return {
        /** the stern of the boat */
        put(x, z, yaw, speed) {
          const jump = hypot(x - last.x, z - last.z);
          if (jump > 3) for (const q of T0) ((q.x = x), (q.z = z), (q.t = -99), (q.k = 0));
          // the first place is where the boat is, the others stay behind
          if (jump > 0.3 || jump > 3) {
            const q = T0.pop();
            T0.unshift(q);
            last.x = x;
            last.z = z;
            q.t = T.value;
          }
          const q = T0[0];
          q.x = x;
          q.z = z;
          q.nx = cos(yaw);
          q.nz = -sin(yaw);
          q.k = min(1, max(0, (speed - 0.35) / 1.6));
          q.t = T.value;
          live = 1;
        },
        tick() {
          if (!live) return;
          let on = 0;
          for (let i = 0; i < M; i++) {
            const q = T0[i],
              age = min(1, (T.value - q.t) / 6.5),
              w = 0.42 + age * 1.9;
            if (age < 1) on = 1;
            for (const s of [0, 1]) {
              const k = (b * M + i) * 2 + s,
                v = s ? 1 : -1;
              pos.setXYZ(k, q.x + q.nx * w * v, WATER + 0.006, q.z + q.nz * w * v);
              uv.setXYZ(k, v, age, q.k);
            }
          }
          live = on;
          pos.needsUpdate = uv.needsUpdate = true;
        },
      };
    });
  mesh.name = 'wakes';
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  return { mesh, list, tick: (t) => ((T.value = t), list.forEach((q) => q.tick())) };
}
export function river(boats = 7) {
  U.uRn.value ||= grain();
  const root = new THREE.Group(),
    w = water(),
    r = rings(),
    k = wakes(boats);
  root.name = 'the river';
  root.add(w, r.mesh, k.mesh);
  let t = 0;
  return {
    root,
    mesh: w,
    ring: r.put,
    wake: (i) => k.list[i],
    tick(dt) {
      t += dt;
      U.uRt.value = t;
      r.tick(t);
      k.tick(t);
    },
    drop: () => root.traverse((m) => m.isMesh && (m.geometry.dispose(), m.material.dispose())),
  };
}
