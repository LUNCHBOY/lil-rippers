// The marks on the bowl itself: under each Lil Ripper a ring in its seat's colour that empties with its health, the ring that closes for the rip and the band it
// has to be in, and the way your shot will go. In the fight a mark round the other one while a dash would
// reach them. One sheet lying on the surface, one draw call, sharp at any size.
import { THREE } from '../../render.js';
import { R } from '../arena/shape.js';
import { RIPPER } from '../words.js';
const VERT = /* glsl */ `
out vec2 vP;
void main(){ vP=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const FRAG = /* glsl */ `precision highp float;
in vec2 vP; out vec4 o;
uniform vec4 uA,uB,uRing,uBand,uShot,uGo,uHp,uMark; uniform vec3 cA,cB,cRing,cAim,cMe; uniform vec2 uLow,uEye;
// width in metres, but never thinner than two pixels
float line(float d,float w){ float p=fwidth(d)+1e-6; return clamp((max(w*.5,p)-abs(d))/p+.5,0.,1.); }
void put(vec3 c,float a){ o.rgb=mix(o.rgb,c,a/(max(a+o.a*(1.-a),1e-4))); o.a=a+o.a*(1.-a); }
// bold and flat: a dark disc with a pale edge that parts it from the floor, and on it a broad ring: the health. It empties from the side that is
// nearest to the eye, once round, and what is left always ends there. h: what is left, and up to where the white rest of the last hit goes
void ring(vec4 q,vec3 c,vec2 h,float low){ if(q.w<=0.) return; vec2 d=vP-q.xy; float r=length(d),p=fwidth(r)+1e-6;
  float t=fract(atan(dot(d,vec2(-uEye.y,uEye.x)),dot(d,uEye))/6.28318+1.),k=6.28318*r/p; // no fwidth of t: it has a seam
  float on=clamp((q.z-.012-r)/p+.5,0.,1.)*clamp((r-q.z+.072)/p+.5,0.,1.)*q.w;
  put(mix(c,vec3(1.,.97,.9),.62),clamp((q.z+.012-r)/p+.5,0.,1.)*q.w); put(mix(c*.16,vec3(.012,.01,.06),.6),clamp((q.z-r)/p+.5,0.,1.)*q.w);
  put(vec3(1.,.98,.92),on*clamp((h.y-t)*k+.5,0.,1.)*step(.001,h.y)); put(c*(1.-low),on*clamp((h.x-t)*k+.5,0.,1.)*step(.001,h.x)); }
// four strong corners round it, open between them
void mark(vec4 q){ vec2 d=vP-q.xy; float r=length(d),e=length(fwidth(vP))*.55+1e-6; vec2 k=abs(d); float t=min(k.x,k.y)*1.414; // 0 on the axes, r in the corners
  float s=min(.017-abs(r-q.z),(t-r*.62)*.8);
  put(vec3(1.,.97,.9),clamp((s+max(.013,e))/e+.5,0.,1.)*q.w); put(cMe,clamp(s/e+.5,0.,1.)*q.w); }
void main(){
  o=vec4(0.);
  ring(uA,cA,uHp.xy,uLow.x); ring(uB,cB,uHp.zw,uLow.y);
  if(uMark.w>0.) mark(uMark);
  float r=length(vP);
  // perfect is as wide as this. It lights up while the ring is in it
  if(uBand.z>0.){ float p=fwidth(r)+1e-6,in_=clamp((r-uBand.x)/p+.5,0.,1.)*clamp((uBand.y-r)/p+.5,0.,1.);
    put(mix(vec3(1.,.95,.85),vec3(1.,.74,.22),step(.01,uBand.w)),in_*uBand.z*mix(.24,.92,uBand.w));
    put(vec3(1.,.95,.85),max(line(r-uBand.x,.008),line(r-uBand.y,.008))*uBand.z*.9); }
  if(uRing.z>0.) put(cRing,line(r-uRing.x,uRing.y)*uRing.z);
  // your shot: from the hand to where it lands, a small ring there, and on the way it will go, with a point
  if(uGo.z>0.){ vec2 a=uShot.xy,b=uShot.zw,ab=b-a,g=uGo.xy-b; float l=max(length(g),1e-4),e=fwidth(r)*.7+length(fwidth(vP))*.35+1e-6; vec2 d=g/l;
    float n=length(vP-b),s=max(.013,e*.8)-length(vP-a-ab*clamp(dot(vP-a,ab)/max(dot(ab,ab),1e-6),0.,1.));
    s=min(s,n-.062); s=max(s,.013-abs(n-.06));
    vec2 q=vP-b; float x=dot(q,d),y=abs(dot(q,vec2(-d.y,d.x)));
    s=max(s,min(min(x-.06,l-.12-x),.026-y)); s=max(s,min((l-x)*.64-y,x-l+.17));
    put(vec3(1.,.97,.9),clamp((s+.011)/e+.5,0.,1.)*uGo.z); put(cAim,clamp(s/e+.5,0.,1.)*uGo.z); }
  if(o.a<.01) discard;
}`;
/** how big a mark is before it has been put anywhere: it is drawn once like that, to have it ready, and nobody may see it */
const SPECK = 1e-4;
/** a thin sickle of light in the seat's colour on the side of a Lil Ripper that you see. Whose is whose, whatever they are painted like */
export class Edge {
  constructor(R, colour) {
    const n = 28,
      p = [],
      ix = [];
    for (let i = 0; i <= n; i++) {
      const u = (i / n) * 2 - 1,
        a = u * 1.25,
        w = 0.0105 * Math.sqrt(1 - u * u),
        r = RIPPER.r * 1.16;
      p.push(Math.sin(a) * r, -w, Math.cos(a) * r, Math.sin(a) * r, w, Math.cos(a) * r);
      if (i) ix.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setIndex(ix);
    this.mesh = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3,
        vertexShader: 'void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader:
          'precision highp float; out vec4 o; uniform vec3 c; uniform float g; void main(){ o=vec4(mix(c,vec3(1.,.97,.9),.28+.72*g),1.); }',
        uniforms: { c: { value: R.ink(colour) }, g: { value: 0 } },
        side: THREE.DoubleSide,
      }),
    );
    this.mesh.scale.setScalar(SPECK);
  }
  /** root: of the Lil Ripper, tip: what tilts in it. eye: the camera in the bowl's coordinates. guard: 0..1, it is up: the sickle is white and broad, a shield */
  put(root, tip, eye, on, guard = 0) {
    const m = this.mesh;
    if (!(m.visible = on)) return;
    m.material.uniforms.g.value = guard;
    m.scale.copy(root.scale);
    m.scale.y *= 1 + 1.3 * guard;
    m.quaternion
      .copy(tip.quaternion)
      .multiply(Q.setFromAxisAngle(UP, Math.atan2(eye.x - root.position.x, eye.z - root.position.z)));
    m.position
      .copy(UP)
      .multiplyScalar(RIPPER.h * 0.36 * root.scale.y)
      .applyQuaternion(tip.quaternion)
      .add(tip.position)
      .add(root.position);
  }
  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
/** the stick, as an arrow from your Lil Ripper: its way and how far, in the same picture. It fills up as the top tips over; all of it bright: a hit
 * now meets the hard edge; grey: too late for that, this side is dull; red, ragged and shaking: too far, the crown drags on the floor. It lies level round the toy, so that the toy hides little of it,
 * and climbs over the wall and the edge, so that it is seen everywhere */
export class Push {
  constructor(R, land) {
    this.land = land;
    this.p = new Float32Array((SEG + 1) * 6);
    this.q = new Float32Array((SEG + 1) * 4);
    const ix = [],
      g = (this.g = new THREE.BufferGeometry());
    for (let i = 1; i <= SEG; i++) ix.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(this.q, 2));
    g.setIndex(ix);
    this.u = {
      l: { value: 0 },
      a: { value: 0 },
      s: { value: new THREE.Vector4() },
    };
    for (const [k, h] of [['ink', '#1e1b45'], ['now', '#ffd83a'], ['hot', '#d3122b']]) this.u[k] = { value: R.ink(h) }; // prettier-ignore
    this.mesh = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3,
        vertexShader:
          'out vec2 q; void main(){ q=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        // q: metres along it and across. A smaller push, a smaller head
        fragmentShader: `precision highp float; in vec2 q; out vec4 o; uniform vec3 ink,now,hot; uniform float l,a; uniform vec4 s;
// s: how far it is tipped, at its best, dragging, and the time
void main(){ float saw=abs(fract(q.x*17.-s.w*5.)-.5)*2.,y=abs(q.y)*(1.-.24*s.y)-.007*smoothstep(0.,.2,s.z)-s.z*.016*saw,e=length(fwidth(q))*.6+1e-6,h=min(.15,(l-${FROM})*.62),t=clamp((q.x-${FROM})/(l-${FROM}),0.,1.);
  float m=max(min(min(q.x-${FROM},l-h*.8-q.x),.02+.012*t-y),min((l-q.x)*.6-y,q.x-l+h)*.85),k=clamp((m+max(.014+.004*s.y,e))/e+.5,0.,1.);
  if(k*a<.01) discard;
  vec3 pale=vec3(1.,.97,.9),fill=mix(ink,pale,step(t,min(1.,s.x*3.))),rim=mix(pale,ink,s.y);
  fill=mix(fill,now,s.y); fill=mix(fill,mix(hot,vec3(1.,.55,.2),(1.-t)*.55),smoothstep(.04,.2,s.z));
  o=vec4(mix(rim,fill,clamp(m/e+.5,0.,1.)),k*a); }`,
        uniforms: this.u,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    this.mesh.renderOrder = 2;
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }
  /** at: the root of the Lil Ripper, to: of the other one. dx dz: the stick, up to one long. a: 0 gone, less than 1 while it does nothing.
   *  lean: 0..1 how far it has tipped over, best: 0..1 the hard edge is towards them, drag: 0..1 the crown is on the floor. t: seconds */
  put(at, to, dx, dz, a, lean = 1, best = 0, drag = 0, t = 0) {
    const n = Math.hypot(dx, dz);
    if (!(this.mesh.visible = a > 0 && n > 0.08)) return;
    this.u.s.value.set(lean, best * (1 - Math.min(1, drag * 4)), drag, t);
    // it shakes with the crown
    const turn = drag > 0.05 ? (Math.floor(t * 30) % 2 ? 1 : -1) * 0.07 * Math.min(1, drag * 1.6) : 0,
      x = dx / n - (dz / n) * turn,
      z = dz / n + (dx / n) * turn,
      wide = 0.15,
      on = (to.x - at.x) * x + (to.z - at.z) * z,
      by = Math.abs((to.x - at.x) * z - (to.z - at.z) * x);
    let l = FROM + 0.12 + 0.26 * Math.min(1, n) + 0.07 * best;
    // it ends in front of the other one, never on them
    if (on > 0 && by < 0.24) l = Math.min(l, on - 0.22);
    if (l < FROM + 0.09) return void (this.mesh.visible = false);
    this.u.l.value = l;
    this.u.a.value = a;
    for (let i = 0; i <= SEG; i++) {
      const t = FROM - 0.03 + ((l - FROM + 0.06) * i) / SEG;
      for (let k = 0; k < 2; k++) {
        const w = k ? wide : -wide,
          px = at.x + x * t - z * w,
          pz = at.z + z * t + x * w,
          r = Math.hypot(px, pz),
          s = Math.min(1, (R - 0.01) / (r || 1)),
          j = i * 2 + k;
        this.p[j * 3] = px;
        this.p[j * 3 + 1] = Math.max(at.y + 0.05, this.land.y(px * s, pz * s) + 0.025);
        this.p[j * 3 + 2] = pz;
        this.q[j * 2] = t;
        this.q[j * 2 + 1] = w;
      }
    }
    this.g.attributes.position.needsUpdate = this.g.attributes.uv.needsUpdate = true;
  }
  dispose() {
    this.mesh.removeFromParent();
    this.g.dispose();
    this.mesh.material.dispose();
  }
}
/** no hands: three stars go round its head, for as long as that lasts */
export class Stars {
  constructor(R) {
    const p = [0, 0, 0],
      ix = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2,
        r = i % 2 ? 0.45 : 1;
      p.push(Math.cos(a) * r, Math.sin(a) * r, 0);
      ix.push(0, i + 1, ((i + 1) % 10) + 1);
    }
    this.g = new THREE.BufferGeometry();
    this.g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    this.g.setIndex(ix);
    this.m = ['#1e1b45', '#ffd56b'].map((c) => new THREE.MeshBasicMaterial({ color: R.ink(c), side: THREE.DoubleSide, fog: false })); // prettier-ignore
    this.root = new THREE.Group();
    this.root.visible = false;
    this.all = [0, 1, 2].map(() => {
      const s = new THREE.Group(),
        back = new THREE.Mesh(this.g, this.m[0]),
        star = new THREE.Mesh(this.g, this.m[1]);
      back.scale.setScalar(1.45);
      star.position.z = 0.15;
      s.add(back, star);
      s.scale.setScalar(SPECK);
      this.root.add(s);
      return s;
    });
  }
  /** at: the root of the Lil Ripper. eye: the camera, in the same coordinates. k: 0 none .. 1 just begun. t: seconds */
  put(at, eye, k, t) {
    if (!(this.root.visible = k > 0)) return;
    this.root.position.copy(at);
    this.all.forEach((s, i) => {
      const a = t * 7 + (i * Math.PI * 2) / 3;
      s.position.set(Math.cos(a) * 0.17, 0.27 + 0.015 * Math.sin(t * 11 + i), Math.sin(a) * 0.17);
      s.scale.setScalar(0.042 * Math.min(1, k * 5));
      s.rotation.set(0, Math.atan2(eye.x - at.x, eye.z - at.z), Math.sin(t * 9 + i * 2) * 0.4, 'YXZ');
    });
  }
  dispose() {
    this.root.removeFromParent();
    this.g.dispose();
    for (const m of this.m) m.dispose();
  }
}
const SEG = 12,
  FROM = 0.27; // from here on it is outside the ring
const Q = new THREE.Quaternion(),
  UP = new THREE.Vector3(0, 1, 0);
export class Cues {
  constructor(R, colours, land, me = 0) {
    this.ink = (c) => R.ink(c);
    const v4 = () => ({ value: new THREE.Vector4() });
    this.u = {
      uA: v4(),
      uB: v4(),
      uRing: v4(),
      uBand: v4(),
      uShot: v4(),
      uGo: v4(),
      uMark: v4(),
      cMe: { value: R.ink(colours[me === 1 ? 1 : 0]) },
      uHp: { value: new THREE.Vector4(1, 1, 1, 1) },
      uLow: { value: new THREE.Vector2() },
      uEye: { value: new THREE.Vector2(1, 0) },
      cA: { value: R.ink(colours[0]) },
      cB: { value: R.ink(colours[1]) },
      cRing: { value: R.ink('#fff8e8') },
      cAim: { value: R.ink('#fff8e8') },
    };
    this.mesh = new THREE.Mesh(
      disc(land),
      new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3,
        vertexShader: VERT,
        fragmentShader: FRAG,
        uniforms: this.u,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
        side: THREE.DoubleSide,
      }),
    );
    this.mesh.renderOrder = 1;
  }
  /** v: { x, y, z }, h: how far it is over the surface. The ring widens and fades with height, so a jump can be read */
  under(seat, v, h, on = 1) {
    const q = seat ? this.u.uB.value : this.u.uA.value;
    q.set(v.x, v.z, 0.228 + Math.min(0.1, h * 0.2), on * Math.max(0.3, 1 - h * 1.2));
  }
  /** what is left of its health, the same as the bar shows: { now, was, low } of the HUD. t: seconds, for the blinking */
  health(seat, h, t) {
    const q = this.u.uHp.value;
    if (seat) (q.z = h.now), (q.w = h.was);
    else (q.x = h.now), (q.y = h.was);
    this.u.uLow.value.setComponent(seat, h.low && (t * 4.8) % 2 < 1 ? 0.6 : 0);
  }
  /** where the eye is, in the bowl's coordinates: the rings begin on that side */
  from(x, z) {
    const l = Math.hypot(x, z) || 1;
    this.u.uEye.value.set(x / l, z / l);
  }
  /** r: how far out, w: how thick, a: 0 gone. colour: a hex */
  ring(r, w = 0.02, a = 1, colour) {
    this.u.uRing.value.set(r, w, a, 0);
    if (colour) this.u.cRing.value = this.ink(colour);
  }
  /** between r0 and r1 letting go is perfect. lit: 0..1 the ring is in it. a: 0 gone */
  band(r0, r1, a, lit = 0) {
    this.u.uBand.value.set(r0, r1, a, lit);
  }
  /** from x, z over where it lands to the tip of the arrow, in a seat's colour */
  shot(x, z, lx, lz, tx, tz, a, colour) {
    this.u.uShot.value.set(x, z, lx, lz);
    this.u.uGo.value.set(tx, tz, a, 0);
    if (colour) this.u.cAim.value = this.ink(colour);
  }
  /** a dash that is pressed now meets the one at x z. on: how clearly, 0 gone */
  mark(x, z, on) {
    this.u.uMark.value.set(x, z, 0.3 + 0.07 * (1 - on), on);
  }
  /** the shot is on its way: its line goes */
  shotGone(a) {
    this.u.uGo.value.z = Math.max(0, a);
  }
  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
/** a fine net that lies on the ground of this arena, whatever its hills and dips */
function disc(land) {
  const p = [],
    ix = [],
    N = 72,
    M = 26;
  for (let j = 0; j <= M; j++)
    for (let i = 0; i <= N; i++) {
      const t = (i / N) * Math.PI * 2,
        r = (j / M) ** 0.8 * (R - 0.004),
        x = Math.cos(t) * r,
        z = Math.sin(t) * r;
      p.push(x, land.y(x, z) + 0.005, z);
      if (i && j) {
        const a = j * (N + 1) + i;
        ix.push(a - N - 2, a - 1, a, a - N - 2, a, a - N - 1);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  return g;
}
