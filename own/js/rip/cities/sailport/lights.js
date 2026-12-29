// What moves in the night over Sailport: pictures of light that wander over the sails, searchlights, and fireworks round the harbour.
// Three draws, and nothing in them for the processor to do but the time. All of it goes slowly: nothing here flashes.
import { THREE } from '../../../render.js';
import { SHELLS, shell } from './hall.js';
import { NEON } from './festival.js';
import { calm } from '../../ui/shell.js';

const COLS = `vec3 neon(float k) { k = mod(k, 6.); vec3 c = uC[0];
    for (int i = 1; i < 6; i++) c = mix(c, uC[i], smoothstep(float(i) - .22, float(i) + .22, k)); return mix(c, uC[0], smoothstep(5.78, 6., k)); }`;

/** the sails: every one a sheet that somebody paints with light */
function sails(T, R) {
  const P = [],
    U = [],
    I = [],
    N = 7;
  for (const i of SHELLS) {
    const p = shell(i),
      a = (i / 32) * Math.PI * 2,
      out = ([x, y, z]) => [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)];
    for (let j = 0; j <= N; j++) for (const s of [-1, 1]) P.push(...out(p(s, j / N))), U.push(i + s * 0.5, j / N);
    const e = P.length / 3 - (N + 1) * 2;
    for (let j = 0; j < N; j++) I.push(e + j * 2, e + j * 2 + 1, e + j * 2 + 2, e + j * 2 + 1, e + j * 2 + 3, e + j * 2 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('at', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  const m = new THREE.ShaderMaterial({
      uniforms: { uT: T, uC: { value: NEON.map((c) => R.ink(c)) } },
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
      vertexShader:
        'attribute vec2 at; varying vec2 vA; void main() { vA = at; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform float uT; uniform vec3 uC[6]; varying vec2 vA; ${COLS}
        void main() {
          float u = vA.x, v = vA.y, t = uT * .11;
          float w = u * .32 + v * 1.1 + .55 * sin(u * .59 + t * 2.1) + .4 * sin(v * 4.2 - t * 3. + u * .8);
          vec3 c = neon(w - t * 1.6);
          // a second picture over it: broad ribbons, one tone lighter
          float r = abs(fract(v * 1.6 - u * .22 + t * .8 + .12 * sin(u * 1.7 + t)) - .5), k = 1. - smoothstep(.13, .13 + max(fwidth(r) * 1.5, .004), r);
          c = mix(c * .78, mix(c, vec3(1.), .28), k);
          c *= gl_FrontFacing ? 1. : .8;
          gl_FragColor = vec4(c, .84 - .2 * v);
          #include <colorspace_fragment>
        }`,
    }),
    mesh = new THREE.Mesh(g, m);
  mesh.name = 'light on the sails';
  mesh.renderOrder = 2;
  return mesh;
}

/** searchlights from the rim of the hall. They swing, each at a pace of its own */
const BEAMS = 8,
  LONG = 62;
function beams(T, R) {
  const g = new THREE.InstancedBufferGeometry().copy(new THREE.CylinderGeometry(3.1, 0.24, LONG, 14, 1, true).translate(0, LONG / 2, 0)); // prettier-ignore
  g.setAttribute('id', new THREE.InstancedBufferAttribute(Float32Array.from({ length: BEAMS }, (_, i) => i), 1));
  g.instanceCount = BEAMS;
  const m = new THREE.ShaderMaterial({
      uniforms: { uT: T, uC: { value: NEON.map((c) => R.ink(c)) } },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: `uniform float uT; uniform vec3 uC[6]; attribute float id; varying vec3 vC; varying float vH, vE;
        mat3 rx(float a) { float s = sin(a), c = cos(a); return mat3(1., 0., 0., 0., c, s, 0., -s, c); }
        mat3 ry(float a) { float s = sin(a), c = cos(a); return mat3(c, 0., -s, 0., 1., 0., s, 0., c); }
        void main() {
          float a = (id + .5) / ${BEAMS}. * 6.28318, k = mod(id, 6.);
          mat3 q = ry(a) * rx(.42 + .3 * sin(uT * (.17 + .02 * id) + id * 2.1));
          q = ry(.5 * sin(uT * .13 + id * 1.3)) * q;
          vec3 p = q * position + vec3(sin(a) * 15.6, 8.1, cos(a) * 15.6), n = normalize(q * normal);
          vC = uC[int(k)]; vH = position.y / ${LONG}.; vE = abs(dot(n, normalize(cameraPosition - p)));
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
        }`,
      fragmentShader: `varying vec3 vC; varying float vH, vE;
        void main() { float k = pow(clamp(vE, 0., 1.), 1.6) * pow(clamp(1. - vH, 0., 1.), 1.4) * .3; gl_FragColor = vec4(mix(vC, vec3(1.), .25), k);
          #include <colorspace_fragment>
        }`,
    }),
    mesh = new THREE.Mesh(g, m);
  mesh.name = 'searchlights';
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  return mesh;
}

/** fireworks far out over the water: [x, z, height, how long until the next one, when, colour]. A rocket, then a flower that sinks */
const BURSTS = [
  [-26, -92, 40, 8.6, 0, 0],
  [18, -98, 47, 7.4, 3.1, 4],
  [58, -84, 36, 9.8, 5.7, 2],
  [-94, -8, 42, 8.1, 2.2, 5],
  [-88, 40, 38, 10.4, 6.6, 3],
  [92, 34, 42, 9.1, 1.3, 1],
  [-34, 98, 40, 8.8, 4.4, 4],
  [30, 104, 46, 7.9, 0.8, 0],
];
const RAYS = 64,
  TAIL = 5;
function fireworks(T, R) {
  const A = [],
    B = [],
    D = [],
    gold = Math.PI * (3 - Math.sqrt(5));
  BURSTS.forEach(([x, z, h, long, when, c], b) => {
    for (let i = 0; i < RAYS; i++) {
      const y = 1 - ((i + 0.5) / RAYS) * 2,
        q = Math.sqrt(1 - y * y),
        s = 0.86 + 0.28 * ((i * 0.618) % 1);
      for (let k = 0; k < TAIL; k++) A.push(x, h, z), B.push(long, when, c, k / TAIL), D.push(Math.cos(i * gold) * q * s, y * s, Math.sin(i * gold) * q * s, b); // prettier-ignore
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(A, 3));
  g.setAttribute('beat', new THREE.Float32BufferAttribute(B, 4));
  g.setAttribute('way', new THREE.Float32BufferAttribute(D, 4));
  const size = { value: 900 },
    m = new THREE.ShaderMaterial({
      uniforms: { uT: T, uC: { value: NEON.map((c) => R.ink(c)) }, uH: size },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `uniform float uT, uH; uniform vec3 uC[6]; attribute vec4 beat, way; varying vec4 vC;
        float h1(float n) { return fract(sin(n * 91.7) * 4375.5); }
        void main() {
          float n = floor((uT + beat.y) / beat.x), t = mod(uT + beat.y, beat.x), r = h1(n + way.w * 7.), up = 1.25, s = t - up - beat.w * .34;
          vec3 o = position + vec3((r - .5) * 26., (h1(n * 3. + way.w) - .5) * 12., (h1(n * 5. + way.w) - .5) * 14.), p; float a, k = 1.;
          if (t - up < 0.) { // the rocket: only a few of them show it
            float q = clamp((t - beat.w * .2) / up, 0., 1.); q = 1. - (1. - q) * (1. - q);
            p = vec3(o.x, mix(-1., o.y, q), o.z); a = step(abs(way.y), .05) * (1. - beat.w) * .5 * step(.02, q); k = .7;
          } else {
            s = max(s, 0.); float far = (11. + 6. * r) * (1. - exp(-2.1 * s));
            p = o + way.xyz * far; p.y -= 1.5 * s * s; a = exp(-1.15 * s) * (1. - beat.w * .8) * smoothstep(3.4, 2., s); k = 1. + .4 * beat.w;
          }
          float c = mod(beat.z + floor(r * 6.) + step(.9, fract(length(way.xyz) * 4.)) * 2., 6.);
          vC = vec4(mix(uC[int(c)], vec3(1.), .5 * exp(-3. * max(t - up, 0.))), a);
          vec4 e = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * e;
          gl_PointSize = a > .01 ? clamp(uH * .62 * k / max(-e.z, 1.), 2., 26.) : 0.;
        }`,
      fragmentShader: `varying vec4 vC; void main() { float d = length(gl_PointCoord - .5); float k = smoothstep(.5, .18, d); if (k * vC.a < .01) discard; gl_FragColor = vec4(vC.rgb, k * vC.a);
          #include <colorspace_fragment>
        }`,
    }),
    mesh = new THREE.Points(g, m);
  mesh.name = 'fireworks';
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  const Q = new THREE.Vector2();
  mesh.onBeforeRender = (r) => (size.value = r.getDrawingBufferSize(Q).y);
  return mesh;
}

export function nightLights(L) {
  // whoever asked their device for less movement gets the colours, and they stand still
  const T = { value: 40 },
    still = calm(),
    all = (still ? [sails, beams] : [sails, beams, fireworks]).map((f) => f(T, L.app.R));
  for (const m of all) {
    m.castShadow = m.receiveShadow = false;
    L.group.add(m);
    L.done.push(() => (m.geometry.dispose(), m.material.dispose()));
  }
  if (!still) L.each((dt) => (T.value += dt));
}
