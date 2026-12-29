// The mirror roof. One looks up and sees the market, the bowl and oneself upside down. The scene is not drawn a second time:
//   · the sheet itself works out where the ground, the water and the houses would be (one quad)
//   · the market and the bowl are one small mesh of their own, turned over by its shader
//   · the nearest people are drawn again with the bones they already have, turned over in the same way
// What is turned over is only painted where the line from the eye goes through the sheet, and its depth lies a hair in front of the sheet: so a post or
// somebody's head still stands before it. From above, and in a battle seen from above, nothing of it is drawn.
import { THREE } from '../../../render.js';
import { make } from '../../../map/core.js';
import { lin } from '../../../map/shape.js';
import { EASY } from '../../../paint/ease.js';
import { ROOF, G, BOWL_AT, E, N, S, BOATS, YACHTS, SHIP, JETTY, PONTOON, RAFT, TABLES } from './plan.js';
import { BOX, K } from './water.js';
import { C, SKY } from './look.js';
const { sin, cos, PI, hypot } = Math,
  H = ROOF.h - 0.012,
  X0 = ROOF.x - ROOF.w / 2,
  X1 = ROOF.x + ROOF.w / 2,
  Z0 = ROOF.z - ROOF.l / 2,
  Z1 = ROOF.z + ROOF.l / 2, // prettier-ignore
  f = (v) => v.toFixed(3),
  v3 = (h) =>
    `vec3(${lin(h)
      .map((v) => v.toFixed(4))
      .join()})`,
  SUN = (([a, e]) => [
    sin((a * PI) / 180) * cos((e * PI) / 180),
    sin((e * PI) / 180),
    cos((a * PI) / 180) * cos((e * PI) / 180),
  ])(SKY.sun),
  MANY = EASY ? 2 : 5; // people at once
/** the rest of a fragment that is turned over: only through the sheet, a little bluer, just before it */
const THROUGH = `
  vec3 d = vW - cameraPosition; float t = (${f(H)} - cameraPosition.y) / d.y; vec3 q = cameraPosition + d * t;
  if (t <= 0. || t >= 1. || q.x < ${f(X0)} || q.x > ${f(X1)} || q.z < ${f(Z0)} || q.z > ${f(Z1)}) discard;
  float away = length(d) * (1. - t); q -= normalize(d) * (.09 * (1. - min(1., away / 40.)) + .004);
  vec4 cl = projectionMatrix * viewMatrix * vec4(q, 1.); gl_FragDepth = clamp(cl.z / cl.w * .5 + .5, 0., 1.);`;
const shade = (skin) =>
  new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexShader: `${skin ? '#include <common>\n#include <skinning_pars_vertex>\n attribute vec3 color;' : 'attribute vec3 color;'}
      varying vec3 vW, vC; varying float vL;
      void main() {
        ${skin ? '#include <skinbase_vertex>\n#include <beginnormal_vertex>\n#include <skinnormal_vertex>\n#include <begin_vertex>\n#include <skinning_vertex>' : 'vec3 transformed = position, objectNormal = normal;'}
        vec4 w = modelMatrix * vec4(transformed, 1.); vec3 n = normalize(mat3(modelMatrix) * objectNormal);
        vL = dot(n, vec3(${SUN.map(f).join()})); vC = color;
        w.y = ${f(2 * H)} - w.y; vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    // under the roof everything is in shade: light comes from the side and from the bright ground
    fragmentShader: `uniform mat4 projectionMatrix; varying vec3 vW, vC; varying float vL;
      void main() { ${THROUGH}
        vec3 c = vC * mix(vec3(.50, .55, .74), vec3(.92, .90, .92), smoothstep(-.12, .12, vL));
        gl_FragColor = vec4(mix(c, ${v3('#cfe6f2')}, .07 + .3 * min(1., away / 40.)), 1.);
        #include <colorspace_fragment>
      }`,
  }); // prettier-ignore
/** the harbour from above, drawn once: boats with their boards, jetties, what stands about on the quay. Metres: x, z, how wide, how long */
const MAP = [-28, -15, 51, 32],
  above = () => {
    const c = document.createElement('canvas'),
      x = c.getContext('2d'),
      k = 1024 / MAP[2];
    c.width = 1024;
    c.height = Math.round(MAP[3] * k);
    x.scale(k, k);
    x.translate(-MAP[0], -MAP[1]);
    const oval = (w, l, col, z = 0) => (
        (x.fillStyle = col), x.beginPath(), x.ellipse(0, z, w / 2, l / 2, 0, 0, 2 * PI), x.fill()
      ),
      box = (a, b, w, d, col) => ((x.fillStyle = col), x.fillRect(a - w / 2, b - d / 2, w, d)),
      put = (a, b, deg, f) => (x.save(), x.translate(a, b), x.rotate((-deg * PI) / 180), f(), x.restore());
    for (const [a, b, c1, d] of [
      [JETTY.x0, JETTY.z0, JETTY.x1, JETTY.z1],
      [PONTOON.x0, PONTOON.z0, PONTOON.x1, PONTOON.z1],
      [RAFT.x - RAFT.w / 2, RAFT.z - RAFT.d / 2, RAFT.x + RAFT.w / 2, RAFT.z + RAFT.d / 2],
    ]) {
      box((a + c1) / 2, (b + d) / 2, c1 - a, d - b, C.plank);
      if (c1 - a > d - b) for (let i = a + 0.4; i < c1; i += 0.4) box(i, (b + d) / 2, 0.05, d - b, C.wood);
      else for (let i = b + 0.4; i < d; i += 0.4) box((a + c1) / 2, i, c1 - a, 0.05, C.wood);
    }
    for (const [, a, b, deg, c1, c2] of BOATS) put(a, b, deg, () => (oval(1.86, 4.6, C.hull[c1]), oval(1.66, 4.3, C.hull[c2]), oval(1.5, 4.0, '#c98f78'), box(0, -0.1, 1.05, 2.1, C.wood), box(0, -0.1, 0.92, 1.95, C.hull[c2]), box(0, 0.3, 0.6, 0.5, C.hull[c1]))); // prettier-ignore
    for (const [a, b, deg, l, , c1] of YACHTS) put(a, b, 90 + deg, () => (oval(l * 0.33, l, '#ffffff'), oval(l * 0.28, l * 0.92, '#f3d9c4'), box(0, 0, l * 0.17, l * 0.4, '#ffffff'), box(0, 0, 0.3, l * 0.5, C.hull[c1 % 7]))); // prettier-ignore
    put(
      SHIP.x,
      SHIP.z,
      90,
      () => (
        oval(SHIP.w, SHIP.l, '#ffc53a'), oval(SHIP.w * 0.9, SHIP.l * 0.96, '#d9a56a'), box(0, 2.8, 2.1, 2.4, '#dcb888')
      ),
    );
    for (const id of ['kiosk', 'papers', 'stall3']) put(G[id].at[0], G[id].at[2], G[id].rot, () => box(0, 0, G[id].size[0] + 0.2, G[id].size[2] + 0.4, id === 'papers' ? C.green2 : id === 'kiosk' ? '#f0dcbc' : '#ff9a5a')); // prettier-ignore
    box(24, 1.4, 2.5, 9.2, '#dfe8f2');
    for (const [a, b] of TABLES) put(a, b, 0, () => oval(0.75, 0.75, '#f3ede2'));
    for (const [a, b, r, c1] of [[18.2, 5.5, 1.5, '#4f9fd0'], [18.1, -1.05, 1.3, '#ffc53a'], [6.35, 3.0, 1.2, '#3aa79c'], [6.4, 9.3, 1.1, '#ffc53a'], [5.7, -4.4, 0.45, C.iron], [5.7, 0.2, 0.45, C.iron], [5.7, 5.2, 0.45, C.iron], [5.7, 10.4, 0.45, C.iron], [7.4, 14.7, 1.1, '#ff7a3a']]) put(a, b, 0, () => oval(r, r, c1)); // prettier-ignore
    const t = new THREE.CanvasTexture(c);
    t.flipY = false;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
/** the sheet: where the thrown back line meets the ground there are flags, the edge of the quay, water, and further off the pale houses */
const sheet = (sides) =>
  new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uAbove: { value: above() }, uSides: { value: sides } },
    vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uT; uniform sampler2D uAbove, uSides; varying vec3 vP;
      float cut(float k, float w) { return clamp(k / w + .5, 0., 1.); }
      void main() {
        vec3 d = normalize(vP - cameraPosition); d.y = -max(d.y, .012);
        float t = ${f(H)} / -d.y; vec3 g = vP + d * t; vec2 p = g.xz; float px = max(length(fwidth(p)) * .8, 1e-4);
        // the flags: rows of long stones, every other row moved
        float row = floor(p.y / .9), a = p.x / 1.5 + .5 * mod(row, 2.), i = floor(a); vec2 u = vec2(fract(a) * 1.5, fract(p.y / .9) * .9);
        float k = fract(sin(i * 12.99 + row * 78.23) * 43758.5);
        vec3 c = mix(${v3(C.quay)}, ${v3(C.quay3)}, step(.5, k)); c = mix(c, ${v3(C.quay2)}, step(.8, k));
        c = mix(c, ${v3(C.joint)}, (1. - min(cut(u.x - .02, px), cut(u.y - .02, px))) * (1. - smoothstep(.1, .5, px)));
        // the shadow of the roof itself lies on the ground, thrown to the north west
        vec2 s = p + vec2(${f((SUN[0] / SUN[1]) * H)}, ${f((SUN[2] / SUN[1]) * H)});
        float in0 = min(min(s.x - ${f(X0)}, ${f(X1)} - s.x), min(s.y - ${f(Z0)}, ${f(Z1)} - s.y));
        c *= mix(vec3(1.02, 1.0, .95), vec3(.52, .56, .78), cut(in0, px));
        float w = min(${f(E)} - p.x, min(p.y - ${f(N)}, ${f(S)} - p.y));
        c = mix(c, vec3(.95, .9, .8), cut(w + .42, px));
        // the water: broad calm bands, thin lines of light that wander along them
        float bend = sin(p.x * .7 + uT * .35) * .5 + sin(p.x * 1.9 - uT * .5 + p.y * .4) * .16, far0 = 1. - smoothstep(.15, .7, px);
        vec3 sea = mix(${v3(C.sea[2])}, ${v3(C.sea[1])}, cut(sin(p.y * .9 + bend * 2.) - .25, px * 1.4) * .75);
        float l1 = fract(p.y * .62 + bend * .5), l2 = sin(p.x * 1.3 + floor(p.y * .62 + bend * .5) * 2.4 + uT * .4);
        sea = mix(sea, ${v3('#dff6f2')}, cut(.035 - abs(l1 - .5), px * .7) * cut(l2 - .45, px * 1.3) * far0);
        c = mix(c, sea, cut(w, px));
        // boats, jetties and what stands about, from above
        vec2 v = (p - vec2(${f(MAP[0])}, ${f(MAP[1])})) / vec2(${f(MAP[2])}, ${f(MAP[3])});
        vec4 m = texture2D(uAbove, v); c = mix(c, m.rgb / max(m.a, .01) * mix(1., .72, cut(in0, px)), cut(m.a - .5, .3));
        // the fronts all round, far away in it
        vec3 far = p.y < -15. ? ${v3('#f4e4cf')} : p.y > 17. ? ${v3('#8f96c8')} : ${v3('#dfe6f0')};
        float o = max(max(-15. - p.y, p.y - 17.), max(p.x - 23., -36. - p.x));
        c = mix(c, far, cut(o, px));
        // the line may meet a front before it meets the ground: then it is that house one sees, head down
        float tx = d.x > 0. ? (${f(BOX.x1)} - vP.x) / d.x : 1e3, tz = ((d.z > 0. ? ${f(BOX.z1)} : ${f(BOX.z0)}) - vP.z) / (d.z > 0. ? max(d.z, 1e-3) : min(d.z, -1e-3)), ts = min(tx, tz);
        vec3 h = vP + d * ts;
        if (ts < t) {
          float row = tz < tx ? (d.z > 0. ? 1. : 0.) : 2., a = row > 1.5 ? h.z - (${f(BOX.z0)}) : h.x - (${f(BOX.x0)});
          vec4 s4 = textureLod(uSides, vec2(a * ${f(K)} / 1024., (row * 208. + h.y * ${f(K)}) / 640.), 1.);
          c = mix(c, s4.rgb / max(s4.a, .01), step(0., a) * step(a, ${f(BOX.x1 - BOX.x0)}) * cut(s4.a - .5, .3)); t = ts;
        }
        c = mix(c, ${v3('#cfe6f2')}, .07 + .3 * min(1., t / 40.));
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  }); // prettier-ignore
/** a bowl, simple, as it looks from above */
const bowl = (out) => {
  const w = (c) => ({ m: 'prop', c, s: null, seg: 32 });
  out.lathe([0, 0, 0], [[1.52, 0, '#a5603c'], [1.6, 0.5, '#a5603c'], [1.58, 0.62, '#b9774a'], [1.42, 0.62, '#b9774a'], [1.4, 0.61, '#2f6fd0'], [1.33, 0.57, '#2f6fd0'], [1.3, 0.55, '#5c4350'], [0.95, 0.36, '#5c4350'], [0.92, 0.35, '#4a3548'], [0.55, 0.3, '#3d2b40'], [0, 0.27, '#3d2b40']], w('#4a3548')); // prettier-ignore
};
/** one mesh out of the drawings of some pieces. list: [[draw, at, degrees], ..] */
function merged(list) {
  const P = [], Q = [], K = [], I = []; // prettier-ignore
  for (const [draw, at, rot] of list) {
    const o = make({ id: 'm', kind: 'c.piece', at, rot, draw, moves: 1 });
    for (const [k, g] of Object.entries(o.geo)) {
      if (/thin|mark/.test(k) && EASY) continue;
      const n = P.length / 3,
        c = g.c || g.col;
      for (let i = 0; i < g.p.length; i++) P.push(g.p[i]), Q.push(g.n[i]);
      for (let i = 0; i < (g.p.length / 3) * 3; i++) K.push(c[i]);
      for (const i of g.i) I.push(i + n);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(Q, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
  g.setIndex(I);
  return g;
}
export function mirror(draws, sides) {
  const group = new THREE.Group(),
    q = new THREE.BufferGeometry(),
    top = new THREE.Mesh(q, sheet(sides)),
    things = new THREE.Mesh(
      merged([
        ...draws.map(([id, draw]) => [(o) => draw(o, G[id].size), G[id].at, G[id].rot]),
        [bowl, [BOWL_AT.x, 0, BOWL_AT.z], 0],
      ]),
      shade(false),
    ),
    skin = shade(true),
    crew = [],
    near = [];
  q.setAttribute('position', new THREE.Float32BufferAttribute([X0, H, Z0, X1, H, Z0, X1, H, Z1, X0, H, Z1], 3));
  q.setIndex([0, 1, 2, 0, 2, 3]);
  group.name = 'mirror';
  group.matrixAutoUpdate = false;
  group.updateMatrix();
  for (const m of [top, things]) {
    m.frustumCulled = m.castShadow = m.receiveShadow = false;
    m.matrixAutoUpdate = false;
    m.updateMatrix();
    group.add(m);
  }
  things.renderOrder = 1;
  let wait = 0;
  /** scan only visible non-place, non-bone branches for 'joined' SkinnedMeshes */
  const scan = (node, skipRoot) => {
    if (!node.visible || node === skipRoot || node.isBone || node.isLight || node.isCamera || node.isSprite) return;
    if (node.isSkinnedMesh) {
      if (node.name === 'joined' && !node.userData.mirrored) {
        const e = node.matrixWorld.elements,
          d = hypot(e[12] - ROOF.x, (e[14] - ROOF.z) * 0.6);
        if (d < 9) near.push([d, node]);
      }
      return;
    }
    if (node.isMesh) return;
    const ch = node.children;
    for (let i = 0; i < ch.length; i++) scan(ch[i], skipRoot);
  };
  /** the joined skins of people that stand near the roof, the nearest first */
  const look = (scene) => {
    if (!scene) return;
    near.length = 0;
    const placeRoot = group.parent?.parent || group;
    const topKids = scene.children;
    for (let i = 0; i < topKids.length; i++) scan(topKids[i], placeRoot);
    near.sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < MANY; i++) {
      const src = near[i]?.[1];
      let m = crew[i];
      if (src && (!m || m.geometry !== src.geometry || m.skeleton !== src.skeleton)) {
        m?.removeFromParent();
        m = crew[i] = new THREE.SkinnedMesh(src.geometry, skin);
        m.userData.mirrored = m.userData.keep = true;
        m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false;
        m.frustumCulled = m.castShadow = m.receiveShadow = false;
        m.renderOrder = 1;
        m.bindMode = 'detached';
        m.bind(src.skeleton, src.bindMatrix);
        group.add(m);
      }
      if (m) (m.visible = !!src), (m.from = src);
    }
  };
  return {
    group,
    /** eye: where the camera is */
    tick(dt, t, eye, scene) {
      const on = eye && eye.y < H - 0.05 && hypot(eye.x - ROOF.x, eye.z - ROOF.z) < 60;
      group.visible = on;
      if (!on) return;
      top.material.uniforms.uT.value = t;
      if ((wait -= dt) < 0) (wait = 0.4), look(scene);
      for (const m of crew) if (m.visible && m.from) m.visible = !!m.from.parent, m.matrixWorld.copy(m.from.matrixWorld), m.bindMatrixInverse.copy(m.from.bindMatrixInverse); // prettier-ignore
    },
    drop() {
      for (const m of crew) m.removeFromParent();
      q.dispose(),
        top.material.uniforms.uAbove.value.dispose(),
        top.material.dispose(),
        things.geometry.dispose(),
        things.material.dispose(),
        skin.dispose();
    },
  };
}
