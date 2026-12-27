// How the caves look, and how the eye gets used to them. The sun has no say in there: this paint has its own lamps, low beside the way, and what
// daylight comes in at the mouths. Everything falls on the stone in a few clean steps, as outside, and its darkest is a warm violet, never black.
//   caves(L)   puts them into the place. { k: 0 outside .. 1 in the dark, depth }
import { THREE } from '../../../render.js';
import { L as LIGHT, lampRoom, relight } from '../../../paint/light.js';
import { lin } from '../../../map/shape.js';
import { MOUTHS, POOL, depth, pool, floorAt, air } from './cave.js';
import { shapes, LAMPS } from './cavern.js';
import { smooth } from './beds.js';
const { hypot, min, max, sin, cos, exp, sqrt, PI, abs } = Math,
  MANY = 8,
  V3 = (a) => new THREE.Vector3(...a),
  V4 = (a) => new THREE.Vector4(...a),
  vec = (h) => `vec3(${lin(h).map((v) => v.toFixed(4)).join(', ')})`;
/** the lamps each part is lit by, by their number */
const LIT = [[0, 1, 2, 3], [3, 4, 5], [5, 6, 7, 8, 9], [8, 9, 10, 11, 12, 13]]; // prettier-ignore
/** what shines through the heart: the light of the lamp behind it, thrown up by the pale wall */
const BEHIND = [-7.9, 13.2, -46.9, 2.6];
const NOISE = /* glsl */ `
float h1(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float noise(vec3 p) { vec3 i = floor(p), f = p - i; f = f * f * (3. - 2. * f);
  return mix(mix(mix(h1(i), h1(i + vec3(1, 0, 0)), f.x), mix(h1(i + vec3(0, 1, 0)), h1(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h1(i + vec3(0, 0, 1)), h1(i + vec3(1, 0, 1)), f.x), mix(h1(i + vec3(0, 1, 1)), h1(i + 1.), f.x), f.y), f.z); }
float cut(float k, float w) { return clamp(k / max(w, 1e-4) + .5, 0., 1.); }`;
const VERT = /* glsl */ `
attribute vec4 a, b; varying vec3 vP, vN, vA, vB; varying vec2 vK;
void main() { vP = position; vN = normal; vA = a.rgb * a.rgb; vB = b.rgb * b.rgb; vK = vec2(a.a * 255. / 40., b.a); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
const FRAG = /* glsl */ `
uniform vec4 uLamp[${MANY}]; uniform vec4 uMouth[2]; uniform vec3 uWay[2]; uniform float uT, uEye; varying vec3 vP, vN, vA, vB; varying vec2 vK;
${NOISE}
void main() {
  float kind = floor(vK.x + .5), e = vK.y; vec3 V = normalize(cameraPosition - vP), N = normalize(vN);
  if (!gl_FrontFacing) { if (kind == 0.) discard; N = -N; }
  float px = length(fwidth(vP));
  // what is thin makes room for the lens
  if (kind == 1. || kind == 2.) { float l = distance(vP, cameraPosition); if (l < (kind == 2. ? 1.1 : .7)) discard; }
  if (kind == 3.) { gl_FragColor = vec4(mix(vec3(1.5, 1.02, .46), vec3(1.7, 1.45, .95), pow(max(dot(N, V), 0.), 2.)), 1.);
    #include <colorspace_fragment>
    return; }
  vec3 al = vA; float wet = 0.;
  if (kind == 0.) {
    // broken planes in it, and over them what the water has laid down: bands on the walls, a crust on the floor
    vec3 F = normalize(cross(dFdx(vP), dFdy(vP))); N = normalize(mix(N, F, .45));
    float n1 = noise(vP * .55 + 3.), n2 = noise(vP * 2.3), n3 = noise(vP * vec3(6.5, .9, 6.5)), wall = 1. - smoothstep(.55, .8, abs(N.y));
    al = mix(vA, mix(vA, vB, .8), smoothstep(.0, .05 + px, n1 * .8 + n2 * .2 - .53));
    al = mix(al, vB * .8, cut(n3 - .68, .04 + px * 2.) * wall * .45);
    al = mix(al, min(vA * 1.22, vec3(.92, .86, .76)), cut(noise(vP * vec3(4.1, .6, 4.1) + 40.) - .7, .05 + px * 2.) * wall * .55);
    float bed = abs(fract(vP.y * .9 + (n1 - .5) * .8) - .5); al = mix(al, vB * .78, cut(.03 * smoothstep(.45, .6, noise(vP * 1.1 + 20.)) - bed, px * 1.4) * wall * .4);
    if (N.y > .6) { al = mix(al, vA * .9, .5); al = mix(al, vB * .8, cut(noise(vP * 2.9) - .7, .03 + px * 2.) * .4); wet = .5 * cut(n1 - .56, .05); }
    
  } else if (kind == 1.) { float n = noise(vP * vec3(4., 2.2, 4.)); al = mix(vA, vB, cut(sin(vP.y * 9. + n * 5.) * .5 - .1, .1 + px * 8.) * .55); wet = .7; }
  else if (kind == 2.) { float n = noise(vP * vec3(2.4, 1.2, 2.4)); al = mix(vA, vB, cut(sin((vP.y * 1.6 + vP.x + vP.z) * 7. + n * 6.) - .35, .3 + px * 9.) * .6); wet = .6; }
  else if (kind == 5.) { float n = noise(vP * vec3(6., .8, 6.)); al = mix(vA, vB, cut(n - .52, .16) * .7); al = mix(al, vB * .8, cut(n - .72, .08) * .35); wet = .9; }
  else if (kind == 6.) { float b = e * 9. + noise(vP * 2.) * .8; al = mix(vA, vB, .7 * smoothstep(.35, .75, noise(vP * vec3(3.2, .35, 3.2))) + .13 * cut(abs(fract(b) - .5) - .36, .05 + px * 4.) * smoothstep(.55, .8, e)); wet = .4; }
  float s = 0., thin = 0., sp = 0.;
  for (int i = 0; i < ${MANY}; i++) { if (uLamp[i].w <= 0.) break;
    vec3 d = uLamp[i].xyz - vP; float r = length(d), q = dot(N, d / r), f = uLamp[i].w * smoothstep(9., 2.5, r) / (.42 + .2 * r * r);
    f *= 1. + .035 * sin(uT * 7. + float(i) * 2.) + .025 * sin(uT * 12.3 + float(i) * 5.);
    s += f * clamp(q * .62 + .38, 0., 1.); thin += f * clamp(.62 - q * .5, 0., 1.);
    sp += f * smoothstep(.93, .985, dot(N, normalize(d / r + V))); }
  // daylight, as far as it gets round the corner
  float day = 0.;
  for (int i = 0; i < 2; i++) { vec3 d = uMouth[i].xyz - vP; float r = length(d), in0 = dot(vP - uMouth[i].xyz, -uWay[i]); day += smoothstep(8.5, .5, r) * clamp(dot(N, d / r) * .6 + .5, 0., 1.) * smoothstep(-2.5, .5, in0 + 2.) ; }
  float w = .02 + px * .5, j = (noise(vP * 3.4 + 9.) - .5) * .1, x = 1. - exp(-1.15 * s); x += j * (.4 + x);
  // four steps of lamplight
  vec3 c = al * vec3(.42, .315, .37) + vec3(.010, .007, .014);
  c = mix(c, al * vec3(.50, .355, .36), smoothstep(.10 - w, .10 + w + .05, x));
  c = mix(c, al * vec3(.80, .57, .42), smoothstep(.27 - w, .27 + w + .05, x));
  c = mix(c, al * vec3(1.08, .84, .56), smoothstep(.50 - w, .50 + w + .06, x));
  c = mix(c, al * vec3(1.30, 1.10, .78) + .02, smoothstep(.74 - w, .74 + w + .06, x));
  float dd = day + j; c = mix(c, max(c, al * vec3(.52, .56, .66)), smoothstep(.22 - w, .30 + w, dd)); c = mix(c, max(c, al * vec3(.86, .90, .96)), smoothstep(.55 - w, .63 + w, dd));
  // light goes into thin stone, and comes out of its edges
  if (kind == 1.) c += al * vec3(.62, .45, .34) * (1. - exp(-1.1 * thin));
  if (kind == 5.) { float g = 1. - exp(-1.25 * thin), rim = pow(1. - abs(dot(N, V)), 1.3); c = mix(c, al * vec3(1.22, .86, .54), g * .7) + vec3(1.05, .69, .27) * g * (rim * .8 + .16 * e); }
  if (kind == 6.) { float g = 1. - exp(-1.3 * thin); c = mix(c, al * vec3(1.3, .80, .42), g * (.35 + .45 * e)) + vec3(.4, .17, .04) * g * smoothstep(.75, 1., e) * .6; }
  if (kind == 2.) { float g = 1. - exp(-.95 * thin), rim = pow(1. - max(dot(N, V), 0.), 1.6);
    c += al * vec3(1.25, .72, .34) * g * (.20 + .55 * rim) * (.35 + .75 * e) + vec3(.55, .26, .08) * g * g * rim * .5; }
  c += vec3(1., .82, .55) * step(.62, sp * wet) * .2 * (1. - step(.6, N.y));
  gl_FragColor = vec4(c * uEye, 1.);
  #include <colorspace_fragment>
}`;
/** drops: [x, z, seconds between two, when]. Those over the pool make rings */
const DROPS = [[-5.0, -44.9, 3.4, 0], [-6.9, -43.6, 4.7, 1.3], [-7.0, -45.4, 6.1, 2.2], [-3.2, -45.8, 5.3, 0.7], [2.4, -28.9, 4.4, 1.9], [-0.9, -36.9, 5.9, 3.1], [-7.9, -30.0, 3.9, 0.4], [-9.4, -41.7, 7.1, 2.7]]; // prettier-ignore
export function caves(L) {
  const { app } = L,
    all = L.map.visual,
    G = new THREE.Group(),
    T = { value: 0 },
    eye = { value: 0.6 },
    out = { k: 0, depth: -9, group: G },
    drop = [];
  G.name = 'caves';
  all.add(G);
  const mouth = { value: MOUTHS.map((m) => V4([m.x + m.out[0] * 0.4, m.y + 1.2, m.z + m.out[1] * 0.4, 1])) },
    way = { value: MOUTHS.map((m) => V3([m.out[0], 0, m.out[1]])) };
  // ---- the stone, once shapes() is done with it
  const parts = [],
    mesh = (b, k) => {
      const g = new THREE.BufferGeometry(),
        lamps = LIT[k].map((i) => LAMPS[i]);
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
      g.setAttribute('a', new THREE.BufferAttribute(new Uint8Array(b.a), 4, true));
      g.setAttribute('b', new THREE.BufferAttribute(new Uint8Array(b.b), 4, true));
      g.setIndex(b.i);
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: VERT, fragmentShader: FRAG, uniforms: { uT: T, uEye: eye, uMouth: mouth, uWay: way, uLamp: { value: Array.from({ length: MANY }, (_, i) => V4(lamps[i] ? [lamps[i][0], lamps[i][1] + 0.3, lamps[i][2], lamps[i][3]] : k === 2 && i === lamps.length ? BEHIND : [0, 0, 0, 0])) } } })); // prettier-ignore
      m.name = 'cave ' + k;
      m.matrixAutoUpdate = false;
      G.add(m);
      drop.push(() => (g.dispose(), m.material.dispose()));
      return (parts[k] = m);
    };
  const build = shapes();
  let left = 1;
  // ---- the pool: it shows what is over it the wrong way up, really that, you as well
  const water = still(L, T, eye, drop);
  G.add(water.mesh);
  // ---- daylight that stands in a mouth like a cloth, as long as the eyes are used to the dark
  const sheets = MOUTHS.map((m) => {
    const g = new THREE.PlaneGeometry(2.7, 3.2),
      s = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, uniforms: { uA: { value: 0 } }, vertexShader: 'varying vec2 q; void main() { q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform float uA; varying vec2 q; void main() { vec3 c = mix(${vec('#ffe9bf')}, ${vec('#fffaf0')}, smoothstep(.1, .8, q.y)); gl_FragColor = vec4(c * 1.12, uA);
      #include <colorspace_fragment>
      }` })); // prettier-ignore
    s.position.set(m.x + m.out[0] * 0.75, m.y + 1.35, m.z + m.out[1] * 0.75);
    s.rotation.y = Math.atan2(m.out[0], m.out[1]);
    s.name = 'daylight';
    s.renderOrder = 3;
    G.add(s);
    drop.push(() => (g.dispose(), s.material.dispose()));
    return s;
  });
  const fall = drops(L, T, eye, drop, G);
  // ---- the eye
  const base = {}, OF = ['uLit', 'uDim', 'uHalf', 'uRimC', 'uBounce'], // prettier-ignore
    DARK = { uLit: [0.86, 0.7, 0.5], uDim: [0.6, 0.5, 0.58], uHalf: [0.86, 0.72, 0.6], uRimC: [0.8, 0.56, 0.34], uBounce: [0.5, 0.42, 0.36] },
    room = [0, 0, 0, 0], fill = LIGHT.uRoomC.value.clone(), F = new THREE.Frustum(), PV = new THREE.Matrix4(), B = MOUTHS.map((m) => new THREE.Box3(V3([m.x - 2, m.y - 0.6, m.z - 2]), V3([m.x + 2, m.y + 3.4, m.z + 2]))); // prettier-ignore
  let dark = false, hidden = false, k = -1; // prettier-ignore
  const shown = new Map();
  // the cloth stays: in a battle and in a menu it is what keeps the place going (kit/place.js), and without it nobody would notice that the lens is out again
  const CLOTH = 'cloth and signs',
    things = () => all.children.flatMap((c) => (c === G ? [] : c.children.some((q) => q.name === CLOTH) ? c.children.filter((q) => q.name !== CLOTH) : [c]));
  const outside = (on) => {
    if (hidden === !on) return;
    hidden = !on;
    if (hidden) for (const c of things()) shown.set(c, c.visible), (c.visible = false); // prettier-ignore
    else for (const [c, v] of shown) c.visible = v; // prettier-ignore
    if (!hidden) shown.clear();
  };
  const light = (q) => {
    if (q < 0.004) {
      if (dark) (dark = false), relight(), lampRoom(), LIGHT.uRoomC.value.copy(fill);
      return;
    }
    if (!dark) for (const n of OF) base[n] = LIGHT[n].value.clone();
    dark = true;
    for (const n of OF) { const v = LIGHT[n].value, b = base[n], d = DARK[n]; v.set(b.x * (1 + (d[0] - 1) * q), b.y * (1 + (d[1] - 1) * q), b.z * (1 + (d[2] - 1) * q)); } // prettier-ignore
  };
  L.each((dt, t) => {
    T.value = t % 900;
    const me = L.me(), cam = app?.cam?.position || L.eye; // prettier-ignore
    if (!cam) return;
    const near = me ? min(...MOUTHS.map((m) => hypot(me.x - m.x, me.y - m.y, me.z - m.z))) : 99;
    if (left) {
      if (t > 1.5 || near < 40) {
        const end = performance.now() + (near < 14 ? 30 : near < 30 ? 9 : 4);
        while (left && performance.now() < end) {
          const q = build.next();
          if (q.done) (left = 0), q.value.forEach(mesh);
        }
      }
    }
    const [d, at] = depth(cam.x, cam.y, cam.z),
      to = smooth((d - 0.6) / 4.6);
    out.depth = d;
    k = k < 0 || abs(to - k) > 0.8 ? to : k + (to - k) * (1 - exp(-5 * dt));
    if (k < 0.002) k = 0;
    if (k > 0.996) k = 1;
    out.k = k;
    out.mouth = at;
    eye.value = 0.62 + 0.38 * k;
    light(k);
    // the lamp nearest to you lights you
    if (k > 0.05 && me) {
      let b = null, l = 99; // prettier-ignore
      for (const q of LAMPS) { const e = hypot(q[0] - me.x, (q[1] - me.y) * 1.5, q[2] - me.z) / sqrt(q[3]); if (e < l) (l = e), (b = q); } // prettier-ignore
      const s = room[3] ? 1 - exp(-3 * dt) : 1;
      for (let i = 0; i < 3; i++) room[i] += (b[i] + (i === 1 ? 0.9 : 0) - room[i]) * s;
      room[3] = 1;
      lampRoom({ from: [-12, 9.4, -50.5], to: [k > 0.9 ? 11 : -99, 20, -14], at: room });
      const g = 1.25 / (1 + 0.05 * l * l);
      LIGHT.uRoomC.value.set(0.62 + 0.42 * g, 0.5 + 0.3 * g, 0.42 + 0.14 * g);
    } else room[3] = 0;
    sheets.forEach((s) => ((s.material.uniforms.uA.value = smooth((k - 0.12) / 0.8)), (s.visible = k > 0.13)));
    // only what can be seen: the mountain not from inside, and the caves only through their mouths
    outside(k < 0.985);
    const c = app?.cam;
    if (!c) return;
    F.setFromProjectionMatrix(PV.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse));
    const see = d > -0.4 || MOUTHS.some((m, i) => (cam.x - m.x) * m.out[0] + (cam.z - m.z) * m.out[1] > -0.5 && F.intersectsBox(B[i]));
    for (const m of parts) m.visible = see;
    water.mesh.visible = fall.visible = d > -0.4;
  });
  L.done.push(() => {
    outside(true);
    light(0);
    for (const f of drop) f();
    all.remove(G);
  });
  return out;
}
/** water nobody has touched for a long time */
function still(L, T, eye, drop) {
  const g = new THREE.BufferGeometry(), p = [POOL.x, POOL.y, POOL.z], ix = [], n = 56; // prettier-ignore
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * PI;
    let r = 0.5;
    while (r < 4 && pool(POOL.x + sin(a) * r, POOL.z + cos(a) * r) < 0.3) r += 0.05;
    p.push(POOL.x + sin(a) * r, POOL.y, POOL.z + cos(a) * r);
    ix.push(0, 1 + i, 1 + ((i + 1) % n));
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  const over = DROPS.filter(([x, z]) => pool(x, z) < 0),
    U = { uT: T, uEye: eye, uMap: { value: null }, uVP: { value: new THREE.Matrix4() }, uOn: { value: 0 }, uDrop: { value: over.map((d) => V4([...d.slice(0, 4)])) }, uFall: { value: over.map(([x, z]) => falling(x, z)[1]) } }, // prettier-ignore
    m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', fragmentShader: `uniform sampler2D uMap; uniform mat4 uVP; uniform float uT, uOn, uEye; uniform vec4 uDrop[${over.length}]; uniform float uFall[${over.length}]; varying vec3 vP;
      void main() { vec2 o = vec2(0.); float line = 0.;
        for (int i = 0; i < ${over.length}; i++) { vec4 d = uDrop[i]; float t = mod(uT + d.w, d.z) - uFall[i]; if (t < 0.) t += d.z; vec2 q = vP.xz - d.xy; float r = length(q), a = exp(-1.1 * t) * smoothstep(.0, .06, t), f = r - t * .62;
          float w = sin(f * 21.) * exp(-f * f * 16.) * a; o += q / max(r, .05) * w; line += smoothstep(.55, .9, cos(f * 21.) * exp(-f * f * 22.)) * a; }
        o += .03 * vec2(sin(vP.x * 2.1 + uT * .5), cos(vP.z * 2.4 - uT * .4));
        vec3 V = cameraPosition - vP; float far = length(V); V /= far;
        vec4 c = uVP * vec4(vP + vec3(o.x, 0., o.y) * .13, 1.); vec3 r = uOn > .5 ? texture2D(uMap, c.xy / c.w * .5 + .5).rgb : vec3(.2, .12, .07);
        float f = .42 + .58 * pow(1. - max(V.y, 0.), 2.2);
        vec3 k = mix(${vec('#2d6f70')}, ${vec('#6fae9a')}, smoothstep(1.4, .1, length((vP.xz - vec2(${POOL.x.toFixed(2)}, ${POOL.z.toFixed(2)})) / vec2(${POOL.rx.toFixed(2)}, ${POOL.rz.toFixed(2)})) * -1. + 1.2)) * .42 * uEye;
        gl_FragColor = vec4(mix(k, r * vec3(.93, .97, 1.), f) + vec3(1., .85, .6) * line * .28, 1.);
        #include <colorspace_fragment>
      }` })); // prettier-ignore
  m.name = 'cave pool';
  m.matrixAutoUpdate = false;
  const C = new THREE.PerspectiveCamera(), at = new THREE.Vector3(), to = new THREE.Vector3(), up = new THREE.Vector3(), Q = new THREE.Vector2(), old = new THREE.Vector4(); // prettier-ignore
  let rt = null, busy = false; // prettier-ignore
  m.onBeforeRender = (r, scene, cam) => {
    const main = r.getRenderTarget();
    if (busy || !cam.isPerspectiveCamera || !main || main !== L.app?.R?.rt) return;
    busy = true;
    Q.set(Math.max(1, main.width >> 1), Math.max(1, main.height >> 1));
    if (!rt) (rt = new THREE.WebGLRenderTarget(Q.x, Q.y, { type: THREE.HalfFloatType, samples: 0 })), drop.push(() => rt.dispose());
    if (rt.width !== Q.x || rt.height !== Q.y) rt.setSize(Q.x, Q.y);
    U.uMap.value = null;
    const flip = (v, y) => ((v.y = y - v.y), v);
    at.setFromMatrixPosition(cam.matrixWorld), to.set(0, 0, -1).transformDirection(cam.matrixWorld), up.set(0, 1, 0).transformDirection(cam.matrixWorld);
    flip(at, 2 * POOL.y), flip(to, 0), flip(up, 0);
    C.up.copy(up), C.position.copy(at), C.lookAt(to.add(at)), C.updateMatrixWorld();
    C.projectionMatrix.copy(cam.projectionMatrix), C.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
    U.uVP.value.multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse);
    r.getViewport(old);
    const smAuto = r.shadowMap.autoUpdate,
      smNeeds = r.shadowMap.needsUpdate;
    r.shadowMap.autoUpdate = false;
    r.shadowMap.needsUpdate = false;
    m.visible = false;
    r.setRenderTarget(rt), r.clear(), r.render(scene, C);
    r.setRenderTarget(main);
    r.shadowMap.autoUpdate = smAuto;
    r.shadowMap.needsUpdate = smNeeds;
    m.visible = true;
    U.uMap.value = rt.texture;
    U.uOn.value = 1;
    busy = false;
  };
  drop.push(() => (g.dispose(), m.material.dispose()));
  return { mesh: m };
}
/** from where a drop falls, and how long */
function falling(x, z) {
  const f = pool(x, z) < 0 ? POOL.y : floorAt(x, z);
  let y = floorAt(x, z) + 1.5;
  while (y < 19.5 && air(x, y, z) < 0) y += 0.1;
  return [y - 0.35, sqrt((2 * (y - 0.35 - f)) / 9.8), f];
}
/** the drops: they hang, let go, and ring where they land */
function drops(L, T, eye, drop, G) {
  const g = new THREE.BufferGeometry(), p = [], w = [], ix = [], F = DROPS.map(([x, z]) => falling(x, z)); // prettier-ignore
  DROPS.forEach(([x, z, every, when], i) => {
    const n = p.length / 3;
    for (const v of [[0, 0.07, 0], [0.018, 0, 0], [0, 0, 0.018], [-0.018, 0, 0], [0, 0, -0.018], [0, -0.03, 0]]) p.push(...v), w.push(x, F[i][0], z, every, when, F[i][1]); // prettier-ignore
    for (let e = 0; e < 4; e++) ix.push(n, n + 1 + e, n + 1 + ((e + 1) % 4), n + 5, n + 1 + ((e + 1) % 4), n + 1 + e);
  });
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  const I = new THREE.InterleavedBuffer(new Float32Array(w), 6);
  g.setAttribute('w', new THREE.InterleavedBufferAttribute(I, 3, 0));
  g.setAttribute('q', new THREE.InterleavedBufferAttribute(I, 3, 3));
  g.setIndex(ix);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT: T, uEye: eye }, vertexShader: 'uniform float uT; attribute vec3 w, q; varying float vY; void main() { float t = mod(uT + q.y, q.x); vec3 p = position; float on = t < q.z ? 1. : smoothstep(q.x - 1.2, q.x, t); vY = p.y; p *= on; p += w; if (t < q.z) p.y -= 4.9 * t * t; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }', fragmentShader: `uniform float uEye; varying float vY; void main() { gl_FragColor = vec4(mix(vec3(.85, .72, .5), vec3(1.2, 1.05, .8), step(.0, vY)) * uEye, 1.);
    #include <colorspace_fragment>
    }` })); // prettier-ignore
  m.frustumCulled = false;
  m.name = 'cave drops';
  G.add(m);
  drop.push(() => (g.dispose(), m.material.dispose()));
  // one hears each as it lands
  const was = DROPS.map(() => 0);
  L.each((dt, t) => {
    if (!m.visible) return;
    const e = L.eye;
    DROPS.forEach(([x, z, every, when], i) => {
      const u = (T.value + when) % every;
      if (was[i] < F[i][1] && u >= F[i][1] && e && hypot(e.x - x, e.z - z) < 9) L.play(pool(x, z) < 0 ? 'drip' : 'drop', [x, F[i][2], z], 9, 0.5); // prettier-ignore
      was[i] = u;
    });
  });
  return m;
}
