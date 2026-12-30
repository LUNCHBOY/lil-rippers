// What moves and answers on the trail: the wet ground, light between the trunks, drops that still fall, ferries, the otter, a seal, a heron, crows, dogs,
// slugs, and what hands can start.
import { THREE } from '../../../render.js';
import { HUE, tone } from '../kit/draw.js';
import { some, real, steady, SOUNDS } from '../kit/sound.js';
import { SEA, groundAt as H } from './ground.js';
import { PUDDLES } from './land.js';
import { CEDAR, G, HIDE, LOGS, foot } from './plan.js';
import { SWING } from './things.js';
import { ferryRide } from './ferry.js';
import { pierLife } from './pier-life.js';
import { crowdLife } from './crowd-life.js';
import { hidden } from './secrets.js';
import * as A from './animals.js';
import { SUN_AT, C } from './look.js';
import { W } from './trees.js';
const { sin, cos, PI, min, max, exp, abs, hypot } = Math,
  D = PI / 180;
const MAKE = {
  horn: real('seattle/ferry-horn', -26, { play: (k) => SOUNDS.bell.play(k) }, { wide: 0 }),
  firs: steady('seattle/firs', -36, SOUNDS.leaves),
  pebbles: real('seattle/pebble-wave', -31, SOUNDS.water, { wait: [7, 14] }),
  drip: real('seattle/drip', -34, {}, { wide: 0.1 }),
  crow: real('seattle/crow', -32, {}, { wait: [28, 70] }),
  gull: real('seattle/gull', -31, {}, { wait: [22, 55] }),
};
/** a thing that moves is painted in one go: everything on it is `wall`, but for what shines by itself */
const whole =
  (draw) =>
  (out, ...a) => {
    const f = out.mesh;
    out.mesh = (o) => f.call(out, o.m === 'glow' ? o : { ...o, m: 'wall' });
    draw(out, ...a);
    delete out.mesh;
  };
export function life(L, land) {
  const put = L.put.bind(L);
  // only what is large enough to be missed throws a shadow
  L.put = (draw, at, yaw, o = {}) => { const g = put(whole(draw), at, yaw, o); if (!o.shadow) g.traverse((m) => (m.castShadow = false)); return g; }; // prettier-ignore
  L.each((dt, t) => {
    land.t?.tick(t);
    const e = L.me(),
      wet = e && (e.y ?? 9) < SEA + 0.35 ? 1 : 0;
    if (e) land.t?.me(e.x, e.z, wet);
  });
  const splash = drops(L);
  beams(L), rainbow(L);
  const ferry = water(L);
  otter(L, splash), hands(L), beasts(L);
  first(L, ferry);
  pierLife(L, splash);
  crowdLife(L);
  ferryRide(L);
  const n = L.group.children.length;
  hidden(L, { ferry, splash });
  // twelve gates would be twelve more pictures of shadows
  for (const g of L.group.children.slice(n)) g.traverse((m) => (m.castShadow = false));
  // ---- what you hear
  L.hear([
    ...[[13.2, 21], [15.2, 13], [18.4, 4]].map(([x, z]) => ({ kind: 'water', at: [x, H(x, z), z], r: 10, vol: 0.6 })), // prettier-ignore
    { kind: 'water', at: [20.4, -8, -4.6], r: 13, vol: 1 },
    ...[-22, -8, 6, 18].map((x) => ({ kind: 'pebbles', at: [x, SEA, -25], r: 15, vol: 0.9 })),
    { kind: 'firs', at: [-10, 7, 12], r: 26, vol: 0.9 },
    { kind: 'firs', at: [8, 6, -6], r: 20, vol: 0.8 },
    { kind: 'firs', at: [22, 8, 24], r: 24, vol: 0.8 },
    { kind: 'crow', at: [-16, 9, 14], r: 34 },
    { kind: 'pebbles', at: [0, SEA, -105], r: 36, vol: 0.88 },
    { kind: 'gull', at: [7.7, -9, -113], r: 27 },
    { kind: 'gull', at: [2, 0, -28], r: 50 },
    { kind: 'cups', at: [25, -12, -124], r: 11 },
    { kind: 'cups', at: [-7, -5.5, -127], r: 12 },
    { kind: 'chirp', at: [2, 8, 14], r: 18, vol: 0.7 },
    { kind: 'chirp', at: [-20, 9, 10], r: 20, vol: 0.7 },
    { kind: 'chirp', at: [28, 8, 12], r: 20, vol: 0.6 },
    { kind: 'cups', at: G.at('stand', 0, -0.3, 1.1), r: 9 },
  ], MAKE); // prettier-ignore
}
const flatPaint = (o) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, ...o }), // prettier-ignore
  mesh = (L, g, m, name, order = 4) => {
    const q = new THREE.Mesh(g, m);
    Object.assign(q, { name, renderOrder: order, frustumCulled: false });
    L.group.add(q);
    L.done.push(() => (g.dispose(), m.dispose()));
    return q;
  },
  quads = (n, f) => {
    const p = [], u = [], i = []; // prettier-ignore
    for (let k = 0; k < n; k++) { const { P, U } = f(k), b = p.length / 3; for (const v of P) p.push(...v); for (const v of U) u.push(...v); i.push(b, b + 1, b + 2, b, b + 2, b + 3); } // prettier-ignore
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)), g.setAttribute('q', new THREE.Float32BufferAttribute(u, 4)), g.setIndex(i); // prettier-ignore
    return g;
  };
/** the sun comes in low between the trunks: wide flat bands of light with a clean edge. Seldom, and only where there is a gap */
const BEAMS = [[24.2, 21.6, 1.5], [21.2, 23.4, 0.8], [5.2, 19.6, 1.3], [2.6, 20.6, 0.6], [-9.8, 15.0, 1.4], [-12.4, 16.6, 0.7], [-13.6, 9.4, 1.1], [-6.4, 3.8, 0.9], [26.8, 8.6, 1.0]]; // prettier-ignore
function beams(L) {
  const e = 35 * D,
    s = [sin(SUN_AT * D) * cos(e), sin(e), -cos(SUN_AT * D) * cos(e)],
    a = [-s[2], 0, s[0]],
    l = hypot(a[0], a[2]),
    g = quads(BEAMS.length, (k) => {
      const [x, z, w] = BEAMS[k],
        y = H(x, z),
        P = (u, t) => [x + (a[0] / l) * u * w + s[0] * t, y + s[1] * t + 0.02, z + (a[2] / l) * u * w + s[2] * t];
      return {
        P: [P(-1, 0), P(1, 0), P(1, 15), P(-1, 15)],
        U: [
          [-1, 0, k, w],
          [1, 0, k, w],
          [1, 1, k, w],
          [-1, 1, k, w],
        ],
      };
    }),
    T = { value: 0 },
    m = flatPaint({
      uniforms: { uT: T },
      blending: THREE.AdditiveBlending,
      vertexShader:
        'attribute vec4 q; varying vec4 vQ; varying float vD; void main() { vQ = q; vec4 p = viewMatrix * vec4(position, 1.); vD = -p.z; gl_Position = projectionMatrix * p; }',
      fragmentShader: `uniform float uT; varying vec4 vQ; varying float vD;
        void main() { float x = vQ.x * .5 + .5, k = vQ.z, w = max(fwidth(x), 1e-4);
          float a = .55 + .45 * step(.34 + .12 * sin(uT * .13 + k), x) * step(x, .8 + .1 * sin(uT * .09 + k * 2.));
          float edge = clamp(x / w, 0., 1.) * clamp((1. - x) / w, 0., 1.);
          float f = smoothstep(1., .45, vQ.y) * (.75 + .25 * sin(uT * .21 + k * 1.7)) * smoothstep(1.5, 4., vD);
          gl_FragColor = vec4(vec3(1., .9, .62) * .15 * a * edge * f, 1.); }`,
    });
  mesh(L, g, m, 'beams of light', 6);
  L.each((dt, t) => (T.value = t));
}
/** one rainbow, over the islands on the other side, where it still rains */
function rainbow(L) {
  const R = 620,
    A = -64 * D,
    c = [sin(A) * R, SEA - 95, -cos(A) * R],
    r = [cos(A), 0, sin(A)],
    n = 48,
    g = quads(n, (k) => {
      const [a, b] = [(k / n) * PI, ((k + 1) / n) * PI],
        P = (t, q) => [c[0] + r[0] * cos(t) * q, c[1] + sin(t) * q, c[2] + r[2] * cos(t) * q],
        [i, o] = [212, 238];
      return { P: [P(a, i), P(a, o), P(b, o), P(b, i)], U: [[0, a, 0, 0], [1, a, 0, 0], [1, b, 0, 0], [0, b, 0, 0]] }; // prettier-ignore
    });
  mesh(L, g, flatPaint({
    vertexShader: 'attribute vec4 q; varying vec2 vQ; void main() { vQ = q.xy; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 vQ; void main() { float k = floor(vQ.x * 6.);
      vec3 c = k < 1. ? vec3(.62, .5, .86) : k < 2. ? vec3(.36, .62, .92) : k < 3. ? vec3(.44, .82, .6) : k < 4. ? vec3(1., .88, .42) : k < 5. ? vec3(1., .66, .36) : vec3(.96, .42, .4);
      gl_FragColor = vec4(c, .42 * smoothstep(.0, .12, vQ.x) * smoothstep(1., .9, vQ.x) * smoothstep(3.05, 2.3, vQ.y)); }`,
  }), 'rainbow', 1); // prettier-ignore
}
/** drops that still fall from the boughs, and water that flies up where somebody runs through a puddle. Gives splash(at, k) */
function drops(L) {
  const n = 46,
    m = 40,
    P = Array.from({ length: n }, (_, i) => ({ x: 0, y: -99, z: 0, v: 0, w: some(0, 2) + i * 0.02, to: 0 })),
    S = Array.from({ length: m }, () => ({ t: 9 })),
    g = new THREE.InstancedBufferGeometry(),
    at = new THREE.InstancedBufferAttribute(new Float32Array((n + m) * 4), 4);
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 0, -0.5, 0, 0, 0.5, 0, 0, 0, -0.55, 0], 3)), g.setIndex([0, 1, 2, 2, 1, 3]), g.setAttribute('at', at); // prettier-ignore
  g.instanceCount = n + m;
  mesh(L, g, flatPaint({
    vertexShader: `attribute vec4 at; void main() { vec4 p = viewMatrix * vec4(at.xyz, 1.); float r = abs(at.w);
      p.xy += position.xy * vec2(r, at.w > 0. ? r * 7. : r * 1.6); gl_Position = projectionMatrix * p; }`,
    fragmentShader: 'void main() { gl_FragColor = vec4(.93, .98, 1., .85); }',
  }), 'drops', 5); // prettier-ignore
  let q = 0,
    was = null,
    last = 0;
  const splash = ([x, y, z], k = 1) => {
    for (let i = 0; i < 9; i++) { const a = some(0, 6.28), v = some(0.5, 1.5) * k; Object.assign(S[q++ % m], { t: 0, x, y, z, vx: sin(a) * v, vz: cos(a) * v, vy: some(1.4, 2.8) * k, r: some(0.018, 0.036) * k ** 0.5 }); } // prettier-ignore
  };
  L.each((dt, t) => {
    const e = L.me();
    for (let i = 0; i < n; i++) {
      const p = P[i];
      if (p.y < p.to) {
        // one hears some of them land, never in a beat
        if (p.y > -60 && p.to < 50 && Math.random() < 0.12) L.play('drip', [p.x, p.to, p.z], 12);
        if ((p.w -= dt) > 0 || !e) (p.y = -99), (p.to = 0);
        else {
          const a = some(0, 6.28), r = some(1.5, 11); // prettier-ignore
          (p.x = e.x + sin(a) * r),
            (p.z = e.z + cos(a) * r),
            (p.to = foot(p.x, p.z)),
            (p.y = p.to + some(4, 7)),
            (p.v = 2),
            (p.w = some(0.2, 2.6));
          // none out over the water, few over the bowl
          if (p.to < -9 || hypot(p.x, p.z) < 4.6) (p.y = -99), (p.to = 0);
        }
      } else (p.v += 9 * dt), (p.y -= p.v * dt);
      at.setXYZW(i, p.x, p.y, p.z, 0.008);
    }
    for (let i = 0; i < m; i++) {
      const s = S[i];
      if (s.t > 0.8) { at.setXYZW(n + i, 0, -99, 0, -0.01); continue; } // prettier-ignore
      s.t += dt;
      at.setXYZW(n + i, s.x + s.vx * s.t, s.y + s.vy * s.t - 4.9 * s.t * s.t, s.z + s.vz * s.t, -s.r);
    }
    at.needsUpdate = true;
    // through a puddle at a run
    if (e && was && e !== L.eye) {
      const go = hypot(e.x - was.x, e.z - was.z) / max(dt, 0.001),
        y = e.y ?? 9;
      if (go > 1.6 && go < 14 && t - last > 0.24)
        for (const [u, v, l, w, a] of PUDDLES) {
          const dx = e.x - u, dz = e.z - v, p = (dx * cos(a) + dz * sin(a)) / l, o = (dz * cos(a) - dx * sin(a)) / w; // prettier-ignore
          if (p * p + o * o < 1.1 && abs(y - H(e.x, e.z)) < 0.14) { (last = t), splash([e.x, y + 0.03, e.z], min(1.1, 0.4 + go * 0.11)), L.play('splash', [e.x, y, e.z], 9, 0.35); break; } // prettier-ignore
        }
    }
    if (e) was = { x: e.x, z: e.z };
  });
  return splash;
}
/** ferries, the backs of orcas, a seal on the logs. Gives ferry(): the 4:40 comes near and says hello */
function water(L) {
  const boat = (s, z, k) => { const m = L.put(A.ferry, [0, SEA, z]), w = L.put(A.wake, [0, SEA, z]); for (const q of [m, w]) q.scale.set(s * k, k, k), q.traverse((o) => ((o.castShadow = false), (o.frustumCulled = true))); return { m, w }; }, // prettier-ignore
    // A distant scheduled sailing west of Pier 62. Its lane ends north of
    // the playable ferry crossing and the lookout's passing orcas.
    near = boat(-1, -67, 0.18);
  let call = 0,
    x = -58;
  L.each((dt) => {
    const leg = call > 0;
    call -= dt;
    x -= dt * (leg ? 3.4 : 1.7);
    if (x < -155) x = -23;
    for (const g of [near.m, near.w]) g.position.set(x, SEA, -67);
  });
  const ferry = () => {
    call = 24;
    x = -23;
    L.play('horn', [0, 2, -9], 46);
  };
  // ---- three of them, seldom, one behind the other: a big fin, two smaller ones
  const F = [1.15, 0.75, 0.6].map((k) => L.put((out) => A.fin(out, k), [0, -99, 0]));
  let go = -1,
    next = 14;
  const pass = () => ((go = 0), (next = some(45, 90)));
  L.touch('view', 'Look for orcas', [0.9, 1.0, -5.1], 1.25, () => go < 0 && pass());
  L.each((dt) => {
    if (go < 0) { if ((next -= dt) < 0) pass(); return; } // prettier-ignore
    go += dt;
    F.forEach((m, i) => {
      const t = go - i * 1.3,
        n = Math.floor(t / 3.2),
        u = t / 3.2 - n,
        on = t > 0 && n < 5 && u < 0.62;
      m.visible = on;
      if (on) m.position.set(-32 + n * 13 + u * 10 + i * 2, SEA - 1.7 + 1.75 * sin((u / 0.62) * PI), -66 - i * 5), (m.rotation.z = 0.34 * cos((u / 0.62) * PI)); // prettier-ignore
    });
    if (go > 21) (go = -1), F.forEach((m) => (m.visible = false));
  });
  // ---- the seal has its place on the boom, and lifts its head when you come
  const S = L.put(A.seal, [4.6, SEA + 0.44, -29.35], 0.5),
    s = { up: 0 };
  L.each((dt, t) => {
    const e = L.me(),
      n = e && e.z < -13 && hypot(e.x - 4.6, e.z + 29) < 13 ? 1 : 0;
    s.up += (n - s.up) * (1 - exp(-2 * dt));
    S.rotation.set(-0.07 * s.up + 0.012 * sin(t * 0.9), 0.5 + 0.12 * sin(t * 0.23) + 0.1 * s.up, 0.03 * sin(t * 0.7));
    S.scale.y = 1 + 0.02 * sin(t * 1.6);
  });
  return Object.assign(ferry, { orcas: () => go < 0 && pass() });
}
/** the moment the wood opens on the way down and the waterfront comes into view: the ferry says hello, gulls go up out of the trees across the picture, and
 * a little later there are backs in the water. Once each time one comes here, and nobody is held */
function first(L, ferry) {
  const N = 7,
    G = Array.from({ length: N }, (_, i) => L.put((out) => gull(out), [0, -99, 0], 0)),
    wings = G.map((g) => [-1, 1].map((s) => { const w = L.put((out) => wing(out, s), [0, 0, 0], 0); g.add(w); return w; })); // prettier-ignore
  G.forEach((g) => (g.visible = false));
  let t = -1,
    was = null;
  L.each((dt) => {
    const e = L.me();
    if (!e) return void (was = null);
    if (t < 0) {
      // from above, through the gate of the two trunks
      if (e.z < 8.9 && e.z > 3 && hypot(e.x + 13.4, e.z - 6.4) < 3.4 && was > 8.9)
        (t = 0), ferry(), L.play('wings', [e.x, e.y + 2, e.z - 5], 22, 1);
      was = e.z;
      return;
    }
    if (t > 12) return;
    t += dt;
    if (t > 3.2 && t - dt <= 3.2) ferry.orcas();
    G.forEach((g, i) => {
      const u = t - i * 0.16,
        k = u / (5.2 + 0.3 * (i % 3));
      if (!(g.visible = u > 0 && k < 1)) return;
      const y = 1.6 + 0.35 * (i % 3) + 9.5 * k ** 0.8;
      g.position.set(-19.5 + 0.7 * i + 26 * k + 2 * sin(i * 2.1), y, -3.5 - 1.1 * (i % 4) - 26 * k * k);
      g.rotation.set(-0.25 * (1 - k), PI / 2 + 0.95 * k, 0.3 * sin(i + u * 1.3), 'YXZ');
      const f = sin(u * (13 - 5 * k) + i * 1.7) * (0.75 - 0.35 * k) + 0.12;
      (wings[i][0].rotation.z = f), (wings[i][1].rotation.z = -f);
    });
  });
}
const FEATHER = { m: 'wall', s: null };
/** a gull flies towards +z */
function gull(out) {
  out.lathe([0, 0, -0.26], [[0, 0], [0.07, 0.1], [0.095, 0.26], [0.07, 0.4], [0.055, 0.48], [0, 0.56]], { ...FEATHER, c: '#fffaf0', seg: 8, tilt: [0, PI / 2, 0] }); // prettier-ignore
  out.rod([0, 0.0, 0.28], [0, -0.015, 0.36], 0.018, { ...FEATHER, c: '#ffb03e', r2: 0.006, seg: 5 });
  out.poly([[-0.03, 0.01, -0.2], [0.03, 0.01, -0.2], [0.09, 0.01, -0.42], [-0.09, 0.01, -0.42]], { ...FEATHER, c: '#e9e6f0', two: 1 }); // prettier-ignore
}
function wing(out, s) {
  const q = (x, z) => [s * x, 0.03, z],
    p = (P, c) => out.poly(P, { ...FEATHER, c, two: 1 });
  p([q(0.03, 0.12), q(0.36, 0.17), q(0.36, -0.02), q(0.03, -0.1)], '#d7d8e6');
  p([q(0.36, 0.17), q(0.66, 0.02), q(0.62, -0.06), q(0.36, -0.02)], '#c4c6da');
  p([q(0.66, 0.02), q(0.84, -0.14), q(0.62, -0.06)], '#4a4660');
}
function otter(L, splash) {
  const { x, z } = HIDE,
    y = SEA + 0.02,
    bed = L.put(A.kelp, [x, y, z]),
    root = L.put(A.otter, [x, y, z], 0.5),
    paws = [-1, 1].map((s) => { const m = L.put((out) => A.paw(out, s)); root.add(m); return m; }), // prettier-ignore
    shell = L.put(A.shell);
  root.add(shell);
  let up = 0,
    k = 0,
    clap = 0;
  L.hide(() => ((up = 9), splash([x, y, z], 1), L.play('splash', [x, y, z], 12, 0.8)));
  L.each((dt, t) => {
    up = max(0, up - dt);
    k += ((up > 0 ? 1 : 0) - k) * (1 - exp(-3.5 * dt));
    // until somebody looks one only sees a nose and two feet
    root.position.set(x + 0.07 * sin(t * 0.5), y - 0.2 + 0.2 * k + 0.018 * sin(t * 1.5), z);
    root.rotation.set(0.02 * sin(t * 1.1), 0.5 + 0.35 * sin(t * 0.21) + k * 0.5 * sin(t * 0.8), 0.07 * sin(t * 0.9));
    bed.rotation.y = 0.05 * sin(t * 0.4);
    shell.visible = k > 0.3;
    const c = up > 0.6 && up < 7.8 ? 0.5 + 0.5 * sin(t * 11) : 0;
    if (c > 0.95 && clap <= 0.95) L.play('cups', [x, y, z], 9, 0.4);
    clap = c;
    paws.forEach((m, i) => (m.rotation.z = (i ? 1 : -1) * 0.22 * (1 - c) * k));
    shell.position.y = 0.02 * c;
  });
}
/** crows, gulls, two dogs, the heron that stands where the creek ends, and slugs, who are never in a hurry */
function beasts(L) {
  L.flock({ at: [4.6, -3.7], y: 0.1, r: 0.9, n: 4, k: 1.45, c: '#2e2c4a', head: '#2a2844', neck: '#38365a', beak: '#1f1d36', tips: '#1f1d36', perch: [[...G.at('stand', 0.2, -0.75, 3.02), 2.2, 0.15], [10.6, 3.6, 12.8, 1.2, 0.5]] }); // prettier-ignore
  L.flock({ at: [-7.4, -21.2], y: H(-7.4, -21.2), r: 1.2, n: 5, k: 1.35, c: '#e6e4ee', head: '#fffaf0', neck: '#fffaf0', beak: '#ffb03e', tips: '#4a4660', perch: [[-4, SEA + 0.5, -29.4, 9, 0.1]] }); // prettier-ignore
  L.sky({ n: 4, r: 30, y: 9, at: [4, -34], c: '#fff8ea', size: 1.3, speed: 0.08 });
  const a = L.dog({
      at: [-6.4, H(-6.4, -0.6), -0.6],
      yaw: 1.4,
      c: '#5a4a5c',
      c2: '#fff1d6',
      c3: '#3f3448',
      collar: '#e8452c',
    }),
    b = L.dog({
      at: [6.9, H(6.9, 5.9), 5.9],
      yaw: -2.2,
      c: '#e8a860',
      c2: '#fff1d6',
      c3: '#b06a45',
      collar: '#2f9fa0',
      lie: 1,
      k: 0.86,
    });
  for (const [d, id, p] of [[a, 'dog', [-6.4, 0.5, -0.6]], [b, 'pup', [6.9, 0.4, 5.9]]]) L.touch(id, 'Stroke the dog', p, 1.25, () => ((d.happy = 3), L.play('pant', p, 9, 1))); // prettier-ignore
  // ---- the heron: a step now and then. When you come too near it only looks at you
  const at = [23.4, -22.6],
    m = L.put(A.heron, [at[0], H(...at), at[1]], -2.4, { shadow: 1 }),
    neck = L.put(A.heronNeck, [0, 0.8, 0]);
  m.add(neck);
  let look = 0,
    dip = 0,
    w = 4;
  L.each((dt, t) => {
    const e = L.me(),
      near = e && hypot(e.x - at[0], e.z - at[1]) < 7 && (e.y ?? 0) < -9;
    if ((w -= dt) < 0) (w = some(6, 13)), (dip = near ? 0 : 1);
    dip = max(0, dip - dt * 0.8);
    let to = 0.35 * sin(t * 0.19);
    if (near) { const a = Math.atan2(e.x - at[0], e.z - at[1]) + 2.4; to = max(-1.5, min(1.5, a - 2 * PI * Math.round(a / (2 * PI)))); } // prettier-ignore
    look += (to - look) * (1 - exp(-2.2 * dt));
    neck.rotation.set(sin(min(1, dip * 1.6) * PI) * 1.5, look, 0, 'YXZ');
  });
  // ---- slugs
  const K = [
      [-0.6, 0, 0.34, 1.2],
      [0.3, 0, -0.1, -0.9],
    ],
    n = LOGS.nurse,
    P = [[2.4, null, 18.9, 1.9], [-10.2, null, 14.4, 0.6], [n.a[0] + 5.2, n.a[1] + 0.52, n.a[2] + 0.94, 1.6], [12.4, 'b', 20.6, 1.4], [-5.2, 't', 5.5, 2.2]].map(([x, y, z, a]) => [x, y === null ? H(x, z) : y === 'b' ? foot(x, z) : y === 't' ? H(-5.2, 5.85) + 0.605 : y, z, a]), // prettier-ignore
    S = P.map(([x, y, z, a]) => L.put(A.slug, [x, y, z], a)),
    glad = P.map(() => 0);
  P.forEach(([x, y, z], i) =>
    L.touch('slug-' + i, i ? 'Say hello' : 'Say hello to Kevin', [x, y + 0.2, z], 0.95, () => (glad[i] = 2.4)),
  );
  L.each((dt, t) => S.forEach((s, i) => {
    glad[i] = max(0, glad[i] - dt);
    const a = P[i][3], u = 0.16 * sin(t * 0.06 + i); // a hand's length in half a minute
    s.position.x = P[i][0] + sin(a) * u, s.position.z = P[i][2] + cos(a) * u;
    s.scale.set(1, 1 + 0.5 * abs(sin(glad[i] * 5)) * min(1, glad[i]), 1 + 0.09 * sin(t * 1.4 + i));
  })); // prettier-ignore
  return K;
}
function hands(L) {
  // ---- the bell on the counter
  const B = G.at('stand', 0.95, -0.02, 0.98);
  L.put((out) => (out.lathe([0, 0, 0], [[0.075, 0], [0.075, 0.012], [0.062, 0.03], [0.045, 0.06], [0, 0.075]], { m: 'metal', c: '#e2b04a', s: null, seg: 12 }), out.ball([0, 0.083, 0], 0.012, W('#33304f', { seg: 6, rings: 4 }))), B); // prettier-ignore
  L.touch('stand', 'Ring for Gus', G.at('stand', 0.95, 0.35, 1.1), 0.95, () => L.play('shopbell', B, 13, 1));
  // ---- the swing in the fir
  const s = { a: 0, v: 0 },
    y0 = H(SWING.x, SWING.z),
    seat = L.put((out) => {
      for (const q of [-1, 1]) out.rod([q * 0.27, 0, 0], [q * 0.24, -(SWING.y - 0.6), 0], 0.018, W(C.rope, { seg: 5, open: 1 }));
      out.box([0, -(SWING.y - 0.58), 0], [0.68, 0.05, 0.26], W(C.cut));
    }, [SWING.x, y0 + SWING.y, SWING.z], 0.6); // prettier-ignore
  L.put(
    (out) => out.rod([-1.5, 0, 0], [1.2, 0.12, 0], 0.11, W(C.fir, { seg: 7, r2: 0.07 })),
    [SWING.x, y0 + SWING.y + 0.02, SWING.z],
    0.6,
  );
  seat.rotation.order = 'YXZ';
  L.touch(
    'swing',
    'Push the swing',
    [SWING.x, y0 + 0.8, SWING.z],
    1.4,
    () => ((s.v += 1.7), L.play('leaves', [SWING.x, y0 + 5, SWING.z], 10, 0.8)),
  );
  L.each((dt, t) => (seat.rotation.x = L.swing(s, dt, 2.1, 0.16) + 0.02 * sin(t * 0.8)));
  // ---- a bird house on a post: knock, and see who is at home
  const [hx, hz] = [2.6, 20.9],
    hy = H(hx, hz),
    P = [hx, hy + 1.35, hz];
  L.put((out) => {
    out.rod([0, -0.2, 0], [0, 1.2, 0], 0.05, W(C.board, { seg: 7 })), out.box([0, 1.36, 0], [0.28, 0.34, 0.26], W('#2f9fa0'));
    for (const q of [-1, 1]) out.box([q * 0.09, 1.575, 0.02], [0.26, 0.03, 0.36], W(q > 0 ? C.moss : C.cut, { roll: -q * 0.62 }));
    out.poly([[-0.14, 1.53, 0.131], [0.14, 1.53, 0.131], [0, 1.63, 0.131]], W('#2f9fa0'));
    out.poly(Array.from({ length: 12 }, (_, i) => [cos((i / 12) * 2 * PI) * 0.055, 1.39 + sin((i / 12) * 2 * PI) * 0.055, 0.132]), { m: 'mark', c: C.crack, s: null });
    out.rod([0, 1.29, 0.13], [0, 1.29, 0.22], 0.011, W(C.cut, { seg: 5 }));
  }, [hx, hy, hz], PI); // prettier-ignore
  const wren = L.put((out) => {
      out.ball([0, 0, 0], 0.05, W('#b9783f', { seg: 10, rings: 7 })), out.ball([0, -0.012, 0.014], 0.042, W('#fff1d6', { seg: 9, rings: 6 }));
      out.rod([0, 0.0, 0.045], [0, 0.0, 0.085], 0.01, { m: 'prop', c: '#ffc24a', s: null, seg: 5, r2: 0.002 });
      for (const q of [-1, 1]) out.ball([q * 0.024, 0.014, 0.04], 0.009, { m: 'prop', c: '#2b2547', s: null, seg: 7, rings: 5 });
    }, [hx, hy + 1.39, hz], PI), // prettier-ignore
    w = { t: 0 };
  L.touch('wren', 'Knock', P, 1.15, () => ((w.t = 3), L.play('chirp', P, 12, 1.4)));
  L.each((dt, t) => {
    w.t = max(0, w.t - dt);
    const k = min(1, w.t * 3, (3 - w.t) * 4) * (w.t > 0);
    wren.position.z = hz - 0.06 - 0.13 * k;
    wren.rotation.set(0, PI + 0.5 * sin(t * 6) * k, 0.2 * sin(t * 9) * k);
  });
  // ---- the fire on the beach
  const fy = H(-1.6, -19.4) + 0.08,
    F = [0, 1, 2].map((i) => L.put((out) => { const c = ['#ff7a3c', '#ffb03e', '#fff0a8'][i], h = [0.62, 0.44, 0.24][i], w = [0.2, 0.14, 0.08][i]; for (const a of [0, PI / 3, (2 * PI) / 3]) out.poly([[-w, 0.08], [-w * 0.6, 0], [w * 0.6, 0], [w, 0.1], [w * 0.55, h * 0.55], [w * 0.12, h], [-w * 0.35, h * 0.6]].map(([u, v]) => [u * cos(a), v, u * sin(a)]), { m: 'glow', c, s: null, two: 1 }); }, [-1.6, fy, -19.4])); // prettier-ignore
  const f = { k: 1 };
  L.touch(
    'fire',
    'Put on a stick',
    [-1.6, fy + 0.3, -19.4],
    1.4,
    () => ((f.k = 1.9), L.play('leaves', [-1.6, fy, -19.4], 9, 1)),
  );
  L.each((dt, t) => {
    f.k += (1 - f.k) * (1 - exp(-0.6 * dt));
    F.forEach(
      (m, i) => (
        m.scale.set(1, f.k * (0.86 + 0.2 * sin(t * (7 + i * 2.3) + i)), 1), (m.rotation.y = 0.5 * sin(t * (2.1 + i)))
      ),
    );
  });
  // ---- up on the platform: Leif's bell for lunch, a branch and a rope
  const a = -3.2,
    U = [CEDAR.x + sin(a) * 4.0, CEDAR.deck + 1.5, CEDAR.z + cos(a) * 4.0],
    v = { a: 0, v: 0 },
    bell = L.put((out) => (out.rod([0, 0.5, 0], [0, 0, 0], 0.01, W(C.rope, { seg: 4, open: 1 })), out.lathe([0, -0.21, 0], [[0.115, 0], [0.1, 0.03], [0.07, 0.08], [0.055, 0.16], [0, 0.2]], { m: 'metal', c: '#e2b04a', s: null, seg: 12 }), out.ball([0, -0.22, 0], 0.024, W('#8a5a3c', { seg: 6, rings: 4 }))), U); // prettier-ignore
  L.touch('bell', 'Ring the tree bell', U, 1.3, () => ((v.v = 6), L.play('bell', U, 30, 0.9)));
  L.each((dt) => (bell.rotation.z = L.swing(v, dt, 45, 1.2)));
}
export { HUE, tone };
