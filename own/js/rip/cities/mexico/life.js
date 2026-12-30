// What moves and answers in the café quarter: the water, a dog, a cat, pigeons, the whistle of the sweet potato cart, a wooden top to spin, and
// whoever lives in the basin behind the arch.
import { THREE } from '../../../render.js';
import { HUE, flat } from '../kit/draw.js';
import { whole, lump, soft, patch } from '../kit/pets.js';
import { some, real, steady, SOUNDS } from '../kit/sound.js';
import { trompo, PAINT } from './stands.js';
import { windClock } from './reloj.js';
import { JETS } from './park.js';
import { G, BASIN, BENCHES } from './plan.js';
import { rings } from './rings.js';
import { secrets } from './secrets.js';
const { sin, cos, PI, min, max, exp } = Math;
export const MAKE = {
  // the cry of the cart: steam through a pipe, up at once, then slowly down until the steam is gone. Everybody here knows it
  camote: real('mexico/camote-whistle', -27, { wait: [28, 55], play: k => k.sample('cart', .14) }, { wide: 0.01 }),
  street: steady('mexico/street', -38, { wait: [5, 14], play: k => k.sample('rub', .055, some(.46, .66)) }),
  jets: steady('mexico/park-fountain', -37, SOUNDS.water),
}; // prettier-ignore
/** Water that jumps out of the basin: five ropes of it at every spout, whole where they rise, torn into drops where they fall. One draw for all of them */
function jets(L) {
  const R = 5, // ropes, rings along each, corners of a ring
    N = 44,
    K = 6,
    T = { value: 0 },
    up = { value: 1 },
    g = new THREE.InstancedBufferGeometry(),
    P = [],
    I = [];
  for (let r = 0; r < R; r++)
    for (let i = 0; i <= N; i++)
      for (let k = 0; k < K; k++) {
        // most of the rings where it is drops
        P.push(i < 10 ? i * 0.042 : 0.42 + ((i - 10) / (N - 10)) * 0.58, k / K, r);
        const [a, b] = [(r * (N + 1) + i) * K + k, (r * (N + 1) + i) * K + ((k + 1) % K)];
        if (i < N) I.push(a, b, a + K, b, b + K, a + K);
      }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  g.setAttribute('at', new THREE.InstancedBufferAttribute(Float32Array.from(JETS.flatMap(([x, z]) => [x, z])), 2));
  g.instanceCount = JETS.length;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { uT: T, uUp: up },
    vertexShader: `uniform float uT, uUp; attribute vec2 at; varying vec3 vN;
      void main() { float t = position.x, r = position.z, a = r * 1.2566 + at.x * 3.1 + .12 * sin(uT * .8 + r);
        float mid = step(3.5, r), s = .94 + .07 * sin(uT * 1.7 + at.y * 2. + r * 1.9), H = uUp * s * mix(.6, .84, mid), far = mix(.27, .09, mid);
        vec3 d = vec3(cos(a), 0., sin(a)), side = vec3(-d.z, 0., d.x);
        vec3 c = vec3(at.x, .25, at.y) + d * far * t + vec3(0., 4. * H * t * (1. - t), 0.);
        vec3 f = normalize(d * far + vec3(0., 4. * H * (1. - 2. * t), 0.)), n = normalize(cross(side, f));
        // thick at the spout, swelling as it runs; past the top it lets go and only drops are left
        // a drop is round in front and thin behind, and they get smaller on the way down
        float run = t * 12. - uT * 3.9 + r * .37, fall = fract(run), bead = sin(fall * 3.1416), torn = smoothstep(.42, .74, t);
        float w = mix(.0165 + .004 * bead, .0165 * smoothstep(.1, .72, fall) * sqrt(max(0., 1. - pow(max(0., fall - .7) / .3, 2.))) * (1.25 - .75 * t), torn) * (.45 + .55 * min(1., uUp));
        float q = position.y * 6.2832; vN = cos(q) * n + sin(q) * side;
        gl_Position = projectionMatrix * viewMatrix * vec4(c + vN * w, 1.); }`,
    fragmentShader: `varying vec3 vN; void main() { float k = dot(normalize(vN), vec3(.36, .8, .48));
      gl_FragColor = vec4(k > .3 ? vec3(.95, .99, 1.) : k > -.35 ? vec3(.68, .88, .94) : vec3(.42, .72, .84), 1.);
      #include <colorspace_fragment>
    }`,
  })); // prettier-ignore
  m.name = 'jets';
  m.frustumCulled = false;
  L.group.add(m);
  let high = 0;
  L.each((dt, t) => {
    T.value = t;
    // during a battle they keep low: nothing between you and the bowl
    const battle = L.app?.bowl?.children.length;
    high = max(0, high - dt * 0.6);
    const to = battle ? 0.22 : 1 + high * 1.1;
    up.value += (to - up.value) * (1 - exp(-3 * dt));
  });
  L.done.push(() => (g.dispose(), m.material.dispose()));
  return { jump: () => (high = 1) };
}
/** pale pink, six frilly gills, the smile. It is glad that somebody came */
function axolotl(out) {
  const P = '#ffc4d0',
    H = lump([0, 0.2, 0.02], [0.165, 0.115, 0.13], 0.92);
  whole(out, lump([0, 0.06, -0.06], [0.105, 0.17, 0.1]), P, 14, 10);
  whole(out, H, P, 22, 14);
  // the belly and the cheeks
  for (const s of [-1, 1]) {
    patch(out, H, s * 0.72, 1.72, 0.2, 0.13, '#ff93ad');
    patch(out, H, s * 0.62, 1.36, 0.1, 0.145, '#2b2547', 0.004);
    patch(out, H, s * 0.62 - 0.03, 1.29, 0.034, 0.05, '#ffffff', 0.008);
    // gills: three soft plumes on each side
    for (const [a, l] of [
      [0.95, 0.17],
      [0.42, 0.2],
      [-0.12, 0.17],
    ]) {
      const q = [s * 0.13, 0.22 + a * 0.05, -0.03],
        e = [s * (0.13 + cos(a) * l), 0.22 + a * 0.05 + sin(a) * l, -0.07];
      soft(out, [q, q.map((v, i) => (v + e[i]) / 2 + (i === 1 ? 0.012 : 0)), e], [0.022, 0.009], '#e0447a', 7, 6);
      for (let i = 1; i < 6; i++) {
        const t = i / 6, p = q.map((v, k) => v + (e[k] - v) * t); // prettier-ignore
        for (const d of [-1, 1]) out.ball([p[0] - s * sin(a) * d * 0.026, p[1] + cos(a) * d * 0.026, p[2]], 0.02 - t * 0.006, { m: 'prop', c: i % 2 ? '#f0608f' : '#e0447a', s: null, seg: 7, rings: 5 }); // prettier-ignore
      }
    }
    // a hand on the rim
    soft(
      out,
      [
        [s * 0.09, 0.1, 0.02],
        [s * 0.15, 0.09, 0.09],
        [s * 0.15, 0.1, 0.13],
      ],
      [0.026, 0.024],
      P,
      7,
      6,
    );
    for (const f of [-1, 0, 1])
      out.ball([s * 0.15 + f * 0.022, 0.1, 0.15], 0.014, { m: 'prop', c: P, s: null, seg: 7, rings: 5 });
  }
  // the smile goes almost all the way round
  const S = Array.from({ length: 9 }, (_, i) => {
    const t = -0.5 + i / 8;
    return H(t * 1.0, 1.83 - (t * 2) ** 2 * 0.13, 0.003);
  });
  soft(out, S, [0.0065, 0.0065], '#a83a5e', 6, 16);
}
export function life(L) {
  windClock(L);
  const water = jets(L),
    at = (id, r, o, y = 0) => G.at(id, r, o, y);
  // ---- the fountain
  const [bx, bz] = [2.75, 2.75];
  L.touch('fountain', 'Splash', [bx, 0.5, bz], 0.95, () => (water.jump(), L.play('splash', [bx, 0.4, bz], 14, 1)));
  // ---- the whistle of the sweet potato cart, with a cloud of steam
  const cart = at('camotes', 0.2, -0.05, 1.75),
    puff = L.put((out) => { for (let i = 0; i < 5; i++) out.ball([cos(i * 2.4) * 0.09, i * 0.09, sin(i * 2.4) * 0.09], 0.11 + (i % 3) * 0.03, { m: 'glow', c: i % 2 ? '#ffffff' : '#e9eefa', s: null, seg: 10, rings: 7 }); }, cart); // prettier-ignore
  let blow = 0,
    next = 24;
  puff.visible = false;
  const whistle = () => ((blow = 3), (next = some(28, 50)), L.play('camote', cart, 26, 1));
  L.touch('whistle', 'Pull the whistle', at('camotes', 0.7, 0.35, 1.1), 0.95, whistle);
  L.each((dt, t) => {
    if ((next -= dt) < 0) whistle();
    blow = max(0, blow - dt);
    puff.visible = blow > 0;
    if (!blow) return;
    const k = min(1, (3 - blow) * 3) * min(1, blow * 1.4);
    puff.scale.set(k * (0.9 + 0.1 * sin(t * 31)), k * (1.6 + 0.2 * sin(t * 23)), k * (0.9 + 0.1 * cos(t * 27)));
    puff.position.y = cart[1] + 0.02 * sin(t * 40);
  });
  // ---- a wooden top on the counter: pull the cord
  const T = at('juguetes', 0.86, 0.26, 0.99),
    top = L.put((out) => trompo(out, 0, 0, 0, 0.1, PAINT[0], { seg: 18 }), T);
  for (const m of [L.put((out) => { for (let i = 0; i < 3; i++) flat(out, [[0.02, 0.1 + i * 0.02], [0.093, 0.128], [0.093, 0.142], [0.02, 0.12 + i * 0.02]], 0, HUE.cream, { two: 1 }); })]) top.add(m); // prettier-ignore
  let spin = 0,
    turn = 0;
  L.touch(
    'trompo',
    'Spin the trompo',
    at('juguetes', 0.95, 0.5, 1.0),
    1.0,
    () => ((spin = 9), L.play('tops', T, 10, 1)),
  );
  L.each((dt, t) => {
    spin = max(0, spin - dt);
    const w = min(1, spin / 5);
    turn += dt * 26 * w;
    const lean = spin > 0 ? 0.05 + 0.34 * (1 - w) ** 2 : 0.98,
      p = spin > 0 ? t * (3 + 5 * w) : 0.7;
    top.rotation.order = 'YXZ';
    top.rotation.set(0, 0, 0);
    top.rotateOnAxis(AX.set(cos(p), 0, sin(p)), lean);
    top.rotateOnAxis(AX.set(0, 1, 0), turn);
    top.position.set(
      T[0] + (spin > 0 ? 0.05 * sin(t * 1.7) : 0),
      T[1] + (spin > 0 ? 0 : 0.035),
      T[2] + (spin > 0 ? 0.05 * cos(t * 1.3) : 0),
    );
  });
  // ---- the bell over the bakery's door
  const B = at('pan', 1.72, 0.14, 2.55),
    bell = L.put((out) => { out.lathe([0, -0.17, 0], [[0.085, 0], [0.06, 0.05], [0.04, 0.12], [0, 0.14]], { m: 'metal', c: '#e2b04a', s: null, seg: 12 }); out.rod([0, -0.03, 0], [0, 0.03, 0], 0.01, { m: 'metal', c: '#e2b04a', s: null }); out.ball([0, -0.18, 0], 0.022, { m: 'metal', c: '#c98a34', s: null, seg: 7, rings: 5 }); }, B, (G.pan.rot * PI) / 180), // prettier-ignore
    s = { a: 0, v: 0 };
  L.touch(
    'bakery',
    'Ring for the baker',
    at('pan', 1.72, 0.3, 1.4),
    1.2,
    () => ((s.v = 7), L.play('shopbell', B, 12, 1)),
  );
  L.each((dt) => (bell.rotation.z = L.swing(s, dt, 60, 1.6)));
  // ---- animals: a yellow street dog that belongs to everybody, a cat in the sun on a roof, a dog that looks down from its roof
  const [dx, , dz] = at('libros', 0.1, 1.55),
    dog = L.dog({ at: [dx, 0, dz], yaw: (G.libros.rot * PI) / 180 - 0.35, c: '#dba05c', c2: '#fff1d6', c3: '#9a5a3a', collar: '#3f6fc0' }); // prettier-ignore
  L.touch('dog', 'Stroke the dog', [dx, 0.5, dz], 1.3, () => ((dog.happy = 3), L.play('pant', [dx, 0.4, dz], 9, 1)));
  const guard = L.dog({
    at: [-22.75, 4.0, 1.7],
    yaw: PI / 2,
    c: '#f3e3cf',
    c2: '#ffffff',
    c3: '#7a4a3c',
    collar: HUE.red,
    look: 0.35,
    sees: 9,
  });
  const cat = L.cat({
    at: [-13.9, 3.98, 2.5],
    yaw: 1.3,
    c: '#5f5a7a',
    c2: '#ffffff',
    dark: '#3a3560',
    loaf: 1,
    collar: HUE.butter,
  });
  L.touch(
    'cat',
    'Stroke the cat',
    [-13.9, 4.1, 2.5],
    1.2,
    () => ((cat.happy = 3), L.play('purr', [-13.9, 4.1, 2.5], 7, 1)),
  );
  L.flock({ at: [-7.9, 1.5], r: 0.9, n: 9, perch: [[-11.25, 4.03, 3.1, 2.6, 0.05], [-11.25, 4.03, -3.2, 2.0, 0.05]].map(([x, y, z, a, b]) => [x, y, z, b, a]) }); // prettier-ignore
  L.sky({ n: 5, r: 30, y: 22, c: '#6a6f9c' });
  // ---- who lives in the basin
  const X = [BASIN.x + 0.22, 0.12, BASIN.z + 0.2],
    ax = L.put(axolotl, X, 0.5);
  const ripple = L.put((out) => { for (let i = 0; i < 24; i++) { const [a, b] = [(i / 24) * 2 * PI, ((i + 1) / 24) * 2 * PI]; out.poly([[cos(b) * 0.2, 0, sin(b) * 0.2], [cos(a) * 0.2, 0, sin(a) * 0.2], [cos(a) * 0.17, 0, sin(a) * 0.17], [cos(b) * 0.17, 0, sin(b) * 0.17]], { m: 'glow', c: '#d8f6f0', s: null, two: 1 }); } }, [X[0], 0.408, X[2]]); // prettier-ignore
  let out = 0,
    y = 0,
    ring = 0;
  L.hide(() => ((out = 7), (ring = 1.4), L.play('splash', [X[0], 0.5, X[2]], 9, 0.7)));
  L.each((dt, t) => {
    out = max(0, out - dt);
    // now and then only the tips of its gills come up, and a ring runs over the water
    const peep = max(0, sin(t * 0.7) - 0.86) * 7;
    const to = out > 0 ? 0.3 : peep * 0.075;
    y += (to - y) * (1 - exp(-(out > 0 ? 7 : 3) * dt));
    ax.position.y = X[1] - 0.06 + y + (out > 0 ? 0.012 * sin(t * 3) : 0);
    ax.rotation.set(0, 0.5 + (out > 0 ? 0.25 * sin(t * 1.6) : 0), out > 0 ? 0.13 * sin(t * 3.2) : 0);
    if (peep > 0.2 && ring <= 0) ring = 1.4;
    ring -= dt;
    ripple.visible = ring > 0;
    if (ring > 0) ripple.scale.setScalar(0.5 + (1.4 - ring) * 1.1);
  });
  secrets(L, [[top, T[0], T[2], 14], [bell, B[0], B[2], 16], [ax, X[0], X[2], 11]], [[dog.m, dx, dz, 30, 14, true], [guard.m, -22.75, 1.7, 26, 9, true], [cat.m, -13.9, 2.5, 22, 9, true]]); // prettier-ignore
  rings(L);
  // ---- what you hear
  const J = JETS.filter((_, i) => i % 3 === 1).map(([x, z]) => ({ kind: 'jets', at: [x, 0.4, z], r: 9, vol: 0.8 }));
  L.hear([
    ...J,
    { kind: 'jets', at: [BASIN.x, 0.6, BASIN.z], r: 6, vol: 0.7 },
    ...BENCHES.slice(1).map((b) => ({ kind: 'chirp', at: [b.x * 1.2, 7, b.z * 1.2], r: 16, vol: 0.8 })),
    { kind: 'chirp', at: [5.0, 6, 15.6], r: 13, vol: 0.8 },
    { kind: 'coo', at: [-8, 1, 1.5], r: 9, vol: 0.7 },
    { kind: 'cups', at: [9.6, 1, 0], r: 9 },
    { kind: 'cups', at: [9.6, 1, -3], r: 8, vol: 0.8 },
    { kind: 'leaves', at: [-4.5, 7, -4.5], r: 14 },
    { kind: 'bark', at: [-22, 4.5, 1.7], r: 22, vol: 0.5 },
    { kind: 'street', at: [0, 1, 24], r: 26, vol: 0.8 },
  ], MAKE); // prettier-ignore
}
const AX = new THREE.Vector3();
