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
import { ROOF, G, BOWL_AT, E, N, S } from './plan.js';
import { C, SKY } from './look.js';
const { sin, cos, PI, hypot } = Math,
  H = ROOF.h - 0.012,
  X0 = ROOF.x - ROOF.w / 2, X1 = ROOF.x + ROOF.w / 2, Z0 = ROOF.z - ROOF.l / 2, Z1 = ROOF.z + ROOF.l / 2, // prettier-ignore
  f = (v) => v.toFixed(3),
  v3 = (h) => `vec3(${lin(h).map((v) => v.toFixed(4)).join()})`,
  SUN = (([a, e]) => [sin((a * PI) / 180) * cos((e * PI) / 180), sin((e * PI) / 180), cos((a * PI) / 180) * cos((e * PI) / 180)])(SKY.sun),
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
/** the sheet: where the thrown back line meets the ground there are flags, the edge of the quay, water, and further off the pale houses */
const sheet = () =>
  new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 } },
    vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uT; varying vec3 vP;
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
        float wave = sin(p.x * 2.1 + uT * 1.1 + sin(p.y * 1.3 + uT * .7) * 1.6) * sin(p.y * 2.7 - uT * .9 + sin(p.x * .9) * 1.4);
        vec3 sea = mix(${v3(C.sea[2])}, ${v3(C.sea[1])}, cut(wave - .35, px * 3.)); sea = mix(sea, ${v3('#fffbe6')}, cut(wave - .9, px * 3.) * (1. - smoothstep(.2, .8, px)));
        c = mix(c, sea, cut(w, px));
        // the fronts all round, far away in it
        vec3 far = p.y < -15. ? ${v3('#f4e4cf')} : p.y > 17. ? ${v3('#8f96c8')} : ${v3('#dfe6f0')};
        float o = max(max(-15. - p.y, p.y - 17.), max(p.x - 23., -36. - p.x));
        c = mix(c, far, cut(o, px));
        c = mix(c, ${v3('#cfe6f2')}, .07 + .3 * min(1., t / 40.));
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  }); // prettier-ignore
/** a bowl, simple, as it looks from above */
const bowl = (out) => {
  const w = (c) => ({ m: 'prop', c, s: null, seg: 32 });
  out.lathe([0, 0, 0], [[1.52, 0, C.navy], [1.6, 0.5, C.navy], [1.58, 0.62, '#ffc53a'], [1.4, 0.62, '#ffc53a'], [1.36, 0.56, '#fff1d6'], [1.0, 0.36, '#fff1d6'], [0.95, 0.35, '#f2552c'], [0.6, 0.3, '#fff1d6'], [0, 0.27, '#fff1d6']], w('#fff1d6')); // prettier-ignore
};
/** one mesh out of the drawings of some pieces. list: [[draw, at, degrees], ..] */
function merged(list) {
  const P = [], Q = [], K = [], I = []; // prettier-ignore
  for (const [draw, at, rot] of list) {
    const o = make({ id: 'm', kind: 'c.piece', at, rot, draw });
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
export function mirror(draws) {
  const group = new THREE.Group(),
    q = new THREE.BufferGeometry(),
    top = new THREE.Mesh(q, sheet()),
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
  for (const m of [top, things]) (m.frustumCulled = m.castShadow = m.receiveShadow = false), group.add(m);
  things.renderOrder = 1;
  let wait = 0;
  /** the joined skins of people that stand near the roof, the nearest first */
  const look = (scene) => {
    near.length = 0;
    scene.traverseVisible((m) => {
      if (!m.isSkinnedMesh || m.name !== 'joined' || m.userData.mirrored) return;
      const e = m.matrixWorld.elements,
        d = hypot(e[12] - ROOF.x, (e[14] - ROOF.z) * 0.6);
      if (d < 9) near.push([d, m]);
    });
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
      q.dispose(), top.material.dispose(), things.geometry.dispose(), things.material.dispose(), skin.dispose();
    },
  };
}
