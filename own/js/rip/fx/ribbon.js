// The painted stroke a Lil Ripper leaves behind when it dashes. Both of them in one mesh, one draw call, nothing made while it runs.
import { THREE } from '../../render.js';
import { bristles, ink } from '../../throwfx/ink.js';
import { BRUSH, LAYER } from '../../throwfx/marks.js';
import { EYE } from './motion.js';
import { BEHIND, behind } from './marks.js';
const N = 30, // places each remembers
  LIFE = 0.46; // seconds until a place is dry
const vert = /* glsl */ `in vec4 iD; in vec3 iA,iE; out vec4 vD; out vec3 vA,vE; void main(){ vD=iD; vA=iA; vE=iE; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
// iD: across -1..1, age 0..1, how long it is so far in metres, seed. Clean ones: across is in metres and seed is how wide it is there, under 0
const frag = /* glsl */ `precision highp float; in vec4 vD; in vec3 vA,vE; out vec4 o; ${BRUSH}
void main(){ float y=vD.x,a=vD.y;
 if(vD.w<0.){ float q=abs(y/vD.w),al=edge(1.-q)*(1.-smoothstep(.72,1.,a)); if(al<.01) discard;
  // broad V-shaped bands inside it, all pointing the way it goes, and brightest right behind the one that dashes
  float v=abs(fract((vD.z+q*-.13)/.19)-.5)*2.; vec3 c=mix(vA,mix(vA,vE,.85-a*.7),edge(v-.5)*step(q,.8)); o=vec4(mix(c,vE,edge(.2-q-a*.5)),al); return; }
 float st=texture(tN,vec2(vD.z*.35+vD.w,y*.21+vD.w*3.)).g;
 float d=1.-abs(y)-a*(st*1.5+.05)-smoothstep(.75,1.,a); float al=edge(d); if(al<.01) discard; o=vec4(mix(vA,vE,edge(.42-abs(y-.12)-a*.7-st*.18)),al); }`;
const D = new THREE.Vector3(),
  S = new THREE.Vector3(),
  T = new THREE.Vector3();
export class Ribbons {
  constructor(n = 2) {
    this.lines = Array.from({ length: n }, () => ({ p: new Float32Array(N * 5), head: 0, n: 0, len: 0, wait: 0, seed: 0, clean: false, a: '#fff1d6', e: '#fff1d6' })); // prettier-ignore
    const g = new THREE.BufferGeometry(),
      V = n * N * 2,
      ix = [];
    for (let l = 0; l < n; l++)
      for (let i = 0; i < N - 1; i++) {
        const q = (l * N + i) * 2;
        ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2);
      }
    const at = (k, s) => {
      const a = new THREE.BufferAttribute(new Float32Array(V * s), s);
      a.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute(k, a);
      return a;
    };
    this.at = [at('position', 3), at('iD', 4), at('iA', 3), at('iE', 3)];
    g.setIndex(ix);
    this.mesh = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3,
        vertexShader: vert,
        fragmentShader: frag,
        uniforms: { tN: { value: bristles() } },
        ...behind,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = BEHIND + 0.1;
    this.mesh.layers.set(LAYER);
  }
  /** begins a new stroke: the old one is forgotten */
  start(i, a, e, clean = false) {
    const l = this.lines[i];
    l.a = a;
    l.e = e;
    l.clean = clean;
    l.n = l.len = 0;
    l.seed = (l.seed + 0.37) % 1;
  }
  /** the tip of the stroke is here now, w wide to each side */
  add(i, x, y, z, w) {
    const l = this.lines[i],
      h = ((l.head - 1 + N) % N) * 5;
    if (l.n) {
      const d = Math.hypot(x - l.p[h], y - l.p[h + 1], z - l.p[h + 2]);
      if (d < 0.012) return;
      // put somewhere else at once: no stroke across the bowl
      if (d > 0.6) l.n = 0;
      l.len += d;
    }
    const q = l.head * 5;
    l.p[q] = x;
    l.p[q + 1] = y;
    l.p[q + 2] = z;
    l.p[q + 3] = w;
    l.p[q + 4] = 0;
    l.head = (l.head + 1) % N;
    l.n = Math.min(N, l.n + 1);
  }
  update(dt) {
    const [P, I, A, E] = this.at;
    let any = false;
    this.lines.forEach((l, i) => {
      const at = (k) => ((l.head - 1 - k + N * 2) % N) * 5;
      for (let k = 0; k < l.n; k++) l.p[at(k) + 4] += dt;
      while (l.n && l.p[at(l.n - 1) + 4] > LIFE) l.n--;
      const a = ink(l.a),
        e = ink(l.e);
      let len = l.len;
      for (let k = 0; k < N; k++) {
        const j = Math.min(k, l.n - 1),
          v = (i * N + k) * 2;
        if (l.n < 2) {
          for (let s = 0; s < 2; s++) P.setXYZ(v + s, 0, -9, 0);
          continue;
        }
        any = true;
        const q = at(j),
          b = at(Math.max(0, j - 1)),
          c = at(Math.min(l.n - 1, j + 1));
        T.set(l.p[q], l.p[q + 1], l.p[q + 2]);
        D.set(l.p[b] - l.p[c], l.p[b + 1] - l.p[c + 1], l.p[b + 2] - l.p[c + 2]);
        S.subVectors(EYE, T);
        // a clean one leans back towards the floor, it is no wall
        if (l.clean) S.normalize(), (S.y += 1.1);
        S.cross(D);
        const age = l.p[q + 4] / LIFE,
          // pointed at the very front, where the Lil Ripper is, and thinner where it is old
          w =
            (l.p[q + 3] * (l.clean ? (1 - age) ** 0.8 * Math.min(1, 0.6 + j * 0.2) : (1 - age * 0.6) * Math.min(1, 0.35 + j * 0.3)) * Math.min(1, 0.06 + (l.n - 1 - j) * 0.22)) /
            (S.length() || 1);
        const w1 = Math.max(1e-4, w * S.length());
        S.multiplyScalar(w);
        if (j) len -= Math.hypot(T.x - l.p[b], T.y - l.p[b + 1], T.z - l.p[b + 2]);
        for (let s = 0; s < 2; s++) {
          const f = s ? 1 : -1;
          P.setXYZ(v + s, T.x + S.x * f, T.y + S.y * f, T.z + S.z * f);
          I.setXYZW(v + s, l.clean ? f * w1 : f, Math.max(age, k >= l.n ? 1 : 0), len, l.clean ? -w1 : l.seed);
          A.setXYZ(v + s, a.r, a.g, a.b);
          E.setXYZ(v + s, e.r, e.g, e.b);
        }
      }
    });
    this.mesh.visible = any;
    if (any) for (const a of this.at) a.needsUpdate = true;
  }
  clear() {
    for (const l of this.lines) l.n = 0;
  }
  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
