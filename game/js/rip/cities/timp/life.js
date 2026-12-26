// What moves on the mountain, and what answers when one touches it.
import { THREE } from '../../../render.js';
import { lin } from '../../../map/shape.js';
import { FALLS, sheetOf } from './water.js';
import { goatBody, goatHead, goatTail, GOAT, marmotBody, marmotHead } from './beasts.js';
import { hidden } from './secrets.js';
import { AT, HIDE, Y } from './plan.js';
import { H, LAKE, WASHED, ground } from './beds.js';
import { under, HEARD } from './under.js';
import { WAY, HIGH } from './cave.js';
import { real, steady, SOUNDS } from '../kit/sound.js';
const { sin, cos, abs, max, min, exp, floor, atan2, PI } = Math;
const MAKE = {
  falls: steady('timp/falls', -32, SOUNDS.water),
  creek: steady('timp/creek', -35, SOUNDS.water),
  wind: steady('timp/ridge-wind', -35),
  air: steady('timp/cave-air', -36),
  fire: steady('timp/campfire', -36),
  bird: real('timp/mountain-bird', -33, SOUNDS.chirp, { wait: [5, 13] }),
  aspen: real('timp/aspen', -35, SOUNDS.leaves, { wait: [5, 13] }),
  drip: real('timp/cave-drop', -31, HEARD.drip),
  drop: real('timp/cave-drop', -37, SOUNDS.cups),
  scree: real('timp/scree', -33),
  mallow: real('timp/marshmallow', -30),
};
const attr = (g, name, a, n) => g.setAttribute(name, new THREE.Float32BufferAttribute(a, n));
/** a mesh of its own with its own paint. T.value: the time */
const own = (L, name, g, o) => {
  const T = { value: 0 },
    m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, ...o, uniforms: { uT: T, ...o.uniforms } }));
  m.name = name;
  L.group.add(m);
  L.done.push(() => m.material.dispose());
  L.each((dt, t) => (T.value = t % 600));
  return m;
};
/** water that falls: one mesh for both, long strokes that run down it, ragged at the sides and torn at the foot */
function falls(L) {
  const p = [], uv = [], ix = []; // prettier-ignore
  FALLS.forEach((F, k) => {
    const q = sheetOf(F),
      n = p.length / 3;
    p.push(...q.p);
    for (let i = 0; i < q.uv.length; i += 2) uv.push(q.uv[i], q.uv[i + 1] * F.down, k * 3.1 + 1, q.uv[i + 1]);
    ix.push(...q.i.map((v) => v + n));
  });
  const g = new THREE.BufferGeometry(),
    c = (h) => ({ value: new THREE.Vector3(...lin(h)) });
  attr(g, 'position', p, 3), attr(g, 'q', uv, 4);
  g.setIndex(ix);
  own(L, 'falls', g, {
    uniforms: { a: c('#5fbcc8'), b: c('#a5e0e2'), w: c('#ffffff'), d: c('#3b92a8') },
    vertexShader: 'attribute vec4 q; varying vec4 vQ; void main() { vQ = q; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uT; uniform vec3 a, b, w, d; varying vec4 vQ;
      float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1)), f.x), f.y); }
      void main() { float y = vQ.y - uT * (3.2 + 1.4 * vQ.w), x = vQ.x + vQ.z, s = n(vec2(x * 6.5, y * .55)), f = n(vec2(x * 13. + 7., y * 1.25)), e = abs(vQ.x);
        if (e > .8 + .22 * n(vec2(vQ.z, y * 1.6)) || (vQ.w > .9 && f < (vQ.w - .9) * 6.)) discard;
        vec3 c = mix(a, b, step(.42, s)); c = mix(c, d, step(s, .2)); c = mix(c, w, step(.64, s * .55 + f * .45 + .16 * vQ.w + .1 * step(.72, e)));
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  }); // prettier-ignore
  // white where it lands
  FALLS.forEach((F, k) => {
    const at = [F.lip[0] + F.out + 0.05, F.lip[1] - F.down + 0.06, F.lip[2]],
      foam = L.put((out) => { for (let i = 0; i < 13; i++) { const a = i * 2.4, r = 0.13 * Math.sqrt(i) * (1.9 + F.w1); out.ball([cos(a) * r * 0.62, 0.02 + (i % 3) * 0.05, sin(a) * r], 0.17 + (i % 4) * 0.05, { m: 'glow', c: i % 3 ? '#ffffff' : '#d5f2ee', s: null, seg: 7, rings: 5 }); } }, at); // prettier-ignore
    L.each((dt, t) => foam.scale.set(1 + 0.07 * sin(t * 5.1 + k), 0.85 + 0.3 * abs(sin(t * 3.7 + k * 2)), 1 + 0.06 * cos(t * 4.3))); // prettier-ignore
  });
}
/** butterflies over the flowers, all in one mesh: only wings, each where its flowers are */
function butterflies(L, list) {
  const p = [], b = [], c = [], ix = []; // prettier-ignore
  list.forEach(([x, y, z, col], i) => {
    for (const s of [-1, 1]) {
      const n = p.length / 3;
      for (const [u, v] of [[0, -0.05], [0, 0.06], [0.11, 0.09], [0.1, -0.06]]) p.push(s * u, 0, v), b.push(x, y, z, i * 1.7), c.push(...lin(col)); // prettier-ignore
      ix.push(n, n + 1, n + 2, n, n + 2, n + 3);
    }
  });
  const g = new THREE.BufferGeometry();
  attr(g, 'position', p, 3), attr(g, 'b', b, 4), attr(g, 'color', c, 3);
  g.setIndex(ix);
  own(L, 'butterflies', g, {
    vertexShader: `uniform float uT; attribute vec4 b; attribute vec3 color; varying vec3 vC;
      void main() { float s = b.w, t = uT * .5 + s, f = sin(uT * 17. + s * 5.) * (.55 + .45 * sin(uT * 1.3 + s)); vec3 q = vec3(position.x * cos(f), abs(position.x) * sin(f), position.z);
        float a = t * 1.3 + sin(t * 2.1); q.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * q.xz;
        q += b.xyz + vec3(sin(t) * 1.3 + sin(t * 2.7) * .4, .35 * sin(t * 1.9) + .12 * sin(t * 6.1), cos(t * .8) * 1.4); vC = color; if (distance(q, cameraPosition) < 1.6) q = b.xyz - vec3(0., 9., 0.); gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.); }` /* (none right before the lens) */,
    fragmentShader: 'varying vec3 vC; void main() { gl_FragColor = vec4(vC, 1.);\n#include <colorspace_fragment>\n}',
  }).frustumCulled = false; // prettier-ignore
}
const flame = (out) => {
  for (const [x, z, r, h, c] of [[0, 0, 0.23, 0.72, '#ff8a2e'], [0.1, 0.05, 0.15, 0.5, '#ffb03e'], [-0.08, 0.04, 0.14, 0.44, '#ffb03e'], [0.01, 0.06, 0.1, 0.32, '#ffe9a0']]) out.lathe([x, 0.05, z], [[r * 0.55, 0], [r, h * 0.2], [r * 0.74, h * 0.5], [r * 0.28, h * 0.82], [0, h]], { m: 'glow', c, s: null, seg: 8 }); // prettier-ignore
};
export function life(L) {
  /** small things far away are not drawn */
  const near = (o, r) => L.each(() => { const e = L.me(); o.visible = !e || (e.x - o.position.x) ** 2 + (e.y - o.position.y) ** 2 + (e.z - o.position.z) ** 2 < (o.visible ? r + 1 : r) ** 2; }); // prettier-ignore
  falls(L);
  under(L);
  butterflies(L, [[9, H[2] + 0.9, 3.4, '#ffd23e'], [14.2, H[2] + 1.0, 0.4, '#fff1d6'], [13.8, H[2] + 0.9, 7.6, '#7fb0ff'], [8.2, H[2] + 0.8, -6.6, '#ff9a4a'], [14.4, H[2] + 1.1, -8.8, '#ffd23e'], [-2.0, H[4] + 0.9, -7.2, '#fff1d6'], [-7.4, H[4] + 0.9, 13.4, '#7fb0ff'], [-26.8, H[9] + 0.8, -9.0, '#ff9a4a'], [34, 0.9, -2.6, '#ffd23e']]); // prettier-ignore
  L.sky({ n: 3, r: 26, y: 44, at: [-14, 0], c: '#6b4a52', size: 1.7 });
  // ---- the fire: it breathes, and in the game with the marshmallows it does as it is told
  const F = AT.fire.at,
    look = { up: 0, burnt: null },
    A = L.put(flame, F),
    B = L.put(flame, F, 2.2),
    spark = L.put((out) => { for (let i = 0; i < 8; i++) out.ball([cos(i * 2.4) * 0.12 * (1 + (i % 3)), 0.5 + i * 0.13, sin(i * 2.4) * 0.12 * (1 + (i % 2))], 0.014, { m: 'glow', c: '#ffd27a', s: null, seg: 4, rings: 3 }); }, F), // prettier-ignore
    small = L.put((out) => out.lathe([0, 0, 0], [[0.03, 0], [0.06, 0.05], [0.03, 0.15], [0, 0.22]], { m: 'glow', c: '#ff9a3e', s: null, seg: 7 })); // prettier-ignore
  hidden(L, look);
  let up = 0;
  for (const m of [A, B, spark]) near(m, 60);
  L.each((dt, t) => {
    up += (look.up - up) * (1 - exp(-dt * 11));
    A.scale.set(0.85 + 0.08 * sin(t * 9) + up * 0.35, 0.72 + 0.16 * sin(t * 11) + 0.08 * sin(t * 23) + up * 1.15, 0.85 + 0.08 * cos(t * 8) + up * 0.35); // prettier-ignore
    B.scale.set(0.7 + 0.1 * cos(t * 10), 0.6 + 0.2 * sin(t * 13 + 2) + up * 0.9, 0.7 + 0.1 * sin(t * 9));
    B.rotation.y = 2.2 + 0.3 * sin(t * 3);
    const k = (t * 0.55) % 1;
    spark.position.y = F[1] + k * 0.9;
    spark.scale.setScalar(1 - k * 0.7);
    spark.rotation.y = t * 0.7;
    small.visible = !!look.burnt;
    if (look.burnt) small.position.copy(look.burnt), small.scale.setScalar(1 + 0.3 * sin(t * 31));
  });
  // ---- goats. One looks at you as if you were the one on the ledge, two graze, one is up where nobody gets, a small one cannot stand still
  const on = (x, z) => [x, ground(x, z), z],
    goat = (at, yaw, k, o = {}) => {
      const [m, head, tail] = [goatBody, goatHead, goatTail].map((f) => L.put(f));
      head.position.set(...GOAT.head), tail.position.set(...GOAT.tail), m.add(head, tail);
      tail.traverse((o) => (o.castShadow = false));
      const s = L.animal({ at, yaw, sees: 9, ...o }, m, head, tail, { fast: 15, glad: 7, wide: 0.5, tilt: 0.14 });
      L.each(() => m.scale.set(k, k * m.scale.y, k));
      near(m, 44);
      // the camera swings round behind whoever walks here: a goat that it would go through steps out of the picture
      L.each(() => { const eye = L.eye; if (eye && m.visible && (eye.x - at[0]) ** 2 + (eye.y - at[1] - 0.6) ** 2 + (eye.z - at[2]) ** 2 < 1.7) m.visible = false; }); // prettier-ignore
      return s;
    },
    host = goat(on(-7.3, -28.9), 0.6, 1.12);
  goat(on(-10.6, -24.6), 0.6, 1.0, { look: 0.75 });
  goat(on(-27.4, -22.4), 1.2, 1.06, { look: 0.5 });
  goat(on(-24.2, 9.4), 1.7, 1.02);
  goat(on(-17.5, -6.4), 1.9, 1.1); // in the middle of the great wall, and quite content
  goat(on(-19.0, 5.4), 1.4, 1.0, { look: 0.6 });
  L.touch('goat', 'Say good morning', [-6.6, H[6] + 0.8, -28.0], 1.7, () => ((host.happy = 3), L.play('bell', [-7, H[6] + 1, -28.6], 9, 0.5))); // prettier-ignore
  // the kid goes from ledge to ledge and back, and thinks about it in between
  const kid = goat(on(-8.4, -23.4), 0, 0.56),
    P = [[-8.4, -23.4], [-6.0, -21.9], [-9.8, -20.6]].map(([x, z]) => on(x, z)); // prettier-ignore
  let leg = 0, wait = 2, go = 0; // prettier-ignore
  L.each((dt) => {
    const a = P[leg], b = P[(leg + 1) % P.length], m = kid.m; // prettier-ignore
    if (wait > 0) {
      wait -= dt;
      const w = atan2(b[0] - a[0], b[2] - a[2]) - m.rotation.y;
      m.rotation.y += (w - 2 * PI * Math.round(w / (2 * PI))) * (1 - exp(-4 * dt));
      m.position.set(a[0], a[1], a[2]);
      m.rotation.x = 0;
      return;
    }
    go = min(1, go + dt / 0.62);
    m.position.set(a[0] + (b[0] - a[0]) * go, a[1] + (b[1] - a[1]) * go + 1.15 * 4 * go * (1 - go), a[2] + (b[2] - a[2]) * go); // prettier-ignore
    m.rotation.x = -0.5 * cos(go * PI);
    if (go === 1) (go = 0), (leg = (leg + 1) % P.length), (wait = 1.4 + 2.6 * abs(sin(leg * 2.3 + m.position.x)));
  });
  // ---- who whistles among the rocks
  const M = L.put(marmotBody, [HIDE.x, HIDE.y - 0.4, HIDE.z], -0.5),
    mh = L.put(marmotHead);
  M.add(mh);
  mh.position.set(0, 0.32, 0.02);
  M.scale.setScalar(1.25);
  near(M, 20);
  let out = 0, rise = 0, call = 6; // prettier-ignore
  L.hide(() => ((out = 9), L.play('chirp', [HIDE.x, HIDE.y + 0.4, HIDE.z], 16, 1)));
  L.each((dt, t) => {
    out = max(0, out - dt);
    // left alone it only shows its forehead, and whistles when somebody comes by
    if ((call -= dt) < 0) (call = 9 + 5 * abs(sin(t))), L.play('chirp', [HIDE.x, HIDE.y + 0.4, HIDE.z], 13, 0.6);
    const peep = out > 0 ? 1 : 0.28 + 0.2 * max(0, sin(t * 0.7));
    rise += (peep - rise) * (1 - exp(-dt * (out > 0 ? 9 : 2)));
    M.position.y = HIDE.y - 0.4 - 0.42 * (1 - rise) + (out > 7.6 ? 0.1 * abs(sin(t * 12)) : 0);
    mh.rotation.set(out > 0 ? -0.15 + 0.1 * sin(t * 6) : 0, 0.55 * sin(t * (out > 0 ? 1.7 : 0.6)), 0);
  });
  // ---- things that answer. Coffee
  const pot = [F[0] - 0.4, 0.7, F[2] - 0.05],
    puff = L.put((q) => { for (let i = 0; i < 4; i++) q.ball([cos(i * 2.4) * 0.05, i * 0.11, sin(i * 2.4) * 0.05], 0.07 + (i % 3) * 0.02, { m: 'glow', c: i % 2 ? '#ffffff' : '#fff1e4', s: null, seg: 8, rings: 6 }); }, pot); // prettier-ignore
  let hot = 0;
  L.touch('coffee', 'Pour some coffee', [28.95, 0.6, 9.5], 1.0, () => ((hot = 2.4), L.play('cups', pot, 9, 1)));
  L.each((dt) => {
    hot = max(0, hot - dt);
    puff.visible = hot > 0;
    if (hot) puff.scale.setScalar(min(1, (2.4 - hot) * 3) * min(1, hot * 1.2)), (puff.position.y = 0.95 + (2.4 - hot) * 0.14); // prettier-ignore
  });
  // a bell beside the ranger's tent: breakfast, or somebody has been to the top
  const bellAt = [27.0, 1.95, 14.9],
    bell = L.put((q) => { q.lathe([0, -0.2, 0], [[0.11, 0], [0.08, 0.07], [0.055, 0.16], [0, 0.2]], { m: 'metal', c: '#e2b04a', s: null, seg: 12 }); q.ball([0, -0.21, 0], 0.028, { m: 'metal', c: '#c98a34', s: null, seg: 7, rings: 5 }); }, bellAt), // prettier-ignore
    bs = { a: 0, v: 0 };
  L.touch('bell', 'Ring the bell', [bellAt[0], 1.3, bellAt[2]], 1.2, () => ((bs.v = 7), L.play('bell', bellAt, 26, 0.9))); // prettier-ignore
  L.each((dt) => (bell.rotation.x = L.swing(bs, dt, 60, 1.3)));
  // a flat stone for the lake
  const ring = L.put((q) => q.lathe([0, 0, 0], [[0.9, 0], [0.8, 0.012], [0.74, 0]], { m: 'glow', c: '#eafaf2', s: null, seg: 22 })), // prettier-ignore
    pebble = L.put((q) => q.lathe([0, 0, 0], [[0.05, 0], [0.055, 0.015], [0, 0.03]], { m: 'prop', c: '#6f5570', s: null, seg: 7 })); // prettier-ignore
  let skip = 99;
  L.touch('skip', 'Skip a stone', [-3.4, Y.lake + 0.5, -2.4], 1.3, () => ((skip = 0), L.play('splash', [-6, Y.lake, -3], 14, 0.8))); // prettier-ignore
  L.each((dt) => {
    skip += dt;
    const n = floor(skip / 0.34), u = (skip / 0.34) % 1, x = (k) => -4.4 - k * 1.35, z = (k) => -2.8 - k * 0.22; // prettier-ignore
    pebble.visible = skip < 0.34 * 6;
    ring.visible = skip > 0.34 && skip < 0.34 * 7;
    if (!ring.visible && !pebble.visible) return;
    pebble.position.set(x(n + u), LAKE.y + 0.03 + 0.55 * exp(-n * 0.45) * 4 * u * (1 - u), z(n + u));
    ring.position.set(x(n), LAKE.y + 0.02, z(n));
    ring.scale.set(0.2 + u * 0.8, 1, 0.2 + u * 0.8);
  });
  // whoever was up here has put a stone on the pile. So may you. The seventh brings it down to two
  const C = [-26.0, Y.top, 4.9],
    stones = Array.from({ length: 6 }, (_, i) => L.put((q) => q.lathe([0, 0, 0], [[0.25 - i * 0.034, 0], [0.29 - i * 0.036, 0.06], [0.24 - i * 0.034, 0.14], [0, 0.14]], { m: 'prop', c: ['#d2b99c', '#c99b78', '#dcc8ae', '#b9a08e', '#efe0c4', '#c98a6a'][i], s: null, seg: 7, flat: 1, turn: i * 2 }), [C[0] + 0.02 * sin(i * 3), C[1] + i * 0.138, C[2] + 0.02 * cos(i * 2)])); // prettier-ignore
  let pile = 2, laid = 9; // prettier-ignore
  L.touch('cairn', 'Add a stone', [C[0], C[1] + 0.5, C[2]], 1.3, () => ((pile = pile === 6 ? 2 : pile + 1), (laid = 0), L.play('cups', C, 9, 0.8))); // prettier-ignore
  L.each((dt) => {
    laid += dt;
    const e = L.me(), far = e && (e.x - C[0]) ** 2 + (e.y - C[1]) ** 2 + (e.z - C[2]) ** 2 > 700; // prettier-ignore
    for (let i = 0; i < 6; i++) (stones[i].visible = i < pile && !far), (stones[i].position.y = C[1] + i * 0.138 + (i === pile - 1 ? 0.7 * max(0, 1 - laid * 4) ** 2 : 0)); // prettier-ignore
  });
  // ---- small birds that wait for crumbs, and jays by the lake
  L.flock({ at: [36.4, 7.6], r: 0.9, n: 6, k: 0.8, c: '#7f9fd0', perch: [[36.2, 0.77, 5.4, 1.2, 0.4], [32.7, 0.4, 12.4, 1.6, 0.2]] }); // prettier-ignore
  L.flock({ at: [-1.6, -9.4], r: 0.8, n: 5, y: H[4], k: 0.9, c: '#4f86c8', perch: [[-13.2, H[4] + 0.8, -13.2, 0.2, 0.2], [2.0, H[4] + 1.0, -9.6, 0.4, 0.3]] }); // prettier-ignore
  // ---- what one hears. High up it is the wind
  const head = [0, 0, 0],
    trod = { x: 0, z: 0 };
  // where the trail is washed out, stones slip at every other step
  L.each(() => {
    const e = L.app?.screen?.me;
    if (!e || (e.x - trod.x) ** 2 + (e.z - trod.z) ** 2 < 1.4) return;
    (trod.x = e.x), (trod.z = e.z);
    for (const [x, z, r] of WASHED) if ((e.x - x) ** 2 + (e.z - z) ** 2 < r * r * 1.4) L.play('scree', [e.x, e.y, e.z], 10);
  });
  L.each(() => {
    const e = L.eye;
    if (!e || e.y < 15) return;
    (head[0] = e.x), (head[1] = e.y), (head[2] = e.z);
    L.hold('wind', head, 9, min(1, (e.y - 15) / 11));
  });
  const inside = (way) => way.slice(1).map(([x, z, y], i) => ({ kind: 'air', at: [way[i][0], way[i][2] + 1, way[i][1]], to: [x, y + 1, z], r: 6.5 }));
  L.hear([
    ...inside(WAY.slice(1)),
    ...inside(HIGH.slice(0, -1)),
    { kind: 'fire', at: [30.4, 0.3, 9.6], r: 9 },
    { kind: 'falls', at: [22.4, 0.5, -6.2], r: 17, vol: 1 },
    { kind: 'creek', at: [31, 0, -6.4], r: 11, vol: 0.7 },
    { kind: 'falls', at: [5.2, H[2] + 0.4, -4.9], r: 14, vol: 0.8 },
    { kind: 'bird', at: [34.8, 5, 1.2], r: 14, vol: 0.8 },
    { kind: 'bird', at: [41, 5, -9], r: 14, vol: 0.7 },
    { kind: 'bird', at: [27, 5, 16], r: 13, vol: 0.7 },
    { kind: 'bird', at: [11, H[2] + 2, 4], r: 13, vol: 0.6 },
    { kind: 'aspen', at: [44.6, 5, 5], r: 13, vol: 0.9 },
    { kind: 'aspen', at: [36, 5, -1.8], r: 11, vol: 0.8 },
    { kind: 'aspen', at: [32, 5, 18.6], r: 12, vol: 0.8 },
    { kind: 'leaves', at: [-26, H[9] + 1, -8], r: 14, vol: 0.5 },
    { kind: 'leaves', at: [-26, H[10] + 1, 3], r: 12, vol: 0.5 },
    { kind: 'cups', at: [30.4, 0.6, 9.6], r: 7, vol: 0.4 },
  ], MAKE);
}
