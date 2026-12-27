// Every flat painted shape of a battle, drawn in one go per layer. The idea and some of the shapes come from throwfx/marks.js; the
// rest are made for spinning tops: claws, flames, guards, blots, chips, sparks, and the drawn shapes of shapes.js.
//
//   new Marks({ cap, now })                  in the air, in bowl coordinates (its mesh hangs in the bowl's group)
//   new Marks({ cap, now, floor: true })     lies on the bowl and follows its curve: rings, patches, burns
//   new Marks({ cap, now, flat: true })      in pixels, over the finished picture
//   behind: true                             painted after the bowl and before the two Lil Rippers, so nothing of it can ever lie over them
//   spawn(kind, life, key, seat)  something with a life of its own      put(kind)  something for this frame only
// Nothing is made after the constructor. A mark spawned while the bowl is frozen stays at the start of its life until the bowl moves
// again (update gets dt = 0), so every shape here has to look right in its very first moment.
import { THREE } from '../../render.js';
import { bristles, ink, flat } from '../../throwfx/ink.js';
import { BRUSH, LAYER } from '../../throwfx/marks.js';
import { BOWL } from '../words.js';
import { shapeOf, heights } from '../arena/shape.js';
import { atlas, cell } from './shapes.js';
export { LAYER };
/**
 * STROKE one brush stroke along u. k0, k1: how thick at both ends       DISC a disc, or a ring k0 wide. k1: broken in so many pieces
 * STAR k0 points, k1 how deep between them                              PUFF dust. dry: eaten from one side
 * FLAME a tongue of fire along v. k0: phase of its bend, k1: how much   SLASH a crescent along u. k0: how fat, k1: how bent
 * ARC a piece of a ring round +v. k0: how fat, k1: half its angle       SPLAT a blot with drops thrown off it
 * SHAPE a drawing from shapes.js, by name in .cell                      CHIP a flat broken-off piece with two sides
 * NEEDLE a spark, its thick end at +u                                   SWIRL arms going round. k0: how many, k1: how wound up
 * colours: a the main one, b its shade, e the small light one (or the drawn details of a SHAPE)
 */
export const K = {
  STROKE: 0,
  DISC: 1,
  STAR: 2,
  PUFF: 3,
  FLAME: 4,
  SLASH: 5,
  ARC: 6,
  SPLAT: 7,
  SHAPE: 8,
  CHIP: 9,
  NEEDLE: 10,
  SWIRL: 11,
};
const NET = 65; // the ground as so many heights along each side
let land = shapeOf('round');
const net = new Float32Array(NET * NET),
  ground = new THREE.DataTexture(net, NET, NET, THREE.RedFormat, THREE.FloatType);
/** the arena they fight in: everything on the floor follows its hills and dips */
export function setLand(shape) {
  land = shape;
  heights(shape.id, NET, net);
  ground.needsUpdate = true;
}
setLand(land);
export const floorAt = (x, z) => land.y(x, z);
/** paint that goes on before the Lil Rippers do: three.js draws whatever is not `transparent` first, and in this order */
export const BEHIND = 12;
export const behind = {
  transparent: false,
  blending: THREE.CustomBlending,
  blendSrc: THREE.SrcAlphaFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
  blendSrcAlpha: THREE.OneFactor,
  blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
};
const vert = /* glsl */ `
in vec3 iP,iU,iV,iA,iB,iE; in vec4 iS,iT,iC;
out vec2 vP; flat out vec3 vA,vB,vE; flat out vec4 vS,vT,vC; flat out float vAsp;
uniform highp sampler2D tH;
#ifdef FLOOR
float up(ivec2 i){ return texelFetch(tH,min(i,ivec2(${NET - 1})),0).r; }
float ground(vec2 p){ vec2 t=clamp((p/${BOWL.r.toFixed(3)}*.5+.5)*${NET - 1}.,0.,${NET - 1}.); ivec2 i=ivec2(t); vec2 f=t-vec2(i); return mix(mix(up(i),up(i+ivec2(1,0)),f.x),mix(up(i+ivec2(0,1)),up(i+ivec2(1,1)),f.x),f.y); }
#endif
void main(){ vP=position.xy; vA=iA; vB=iB; vE=iE; vS=iS; vT=iT; vC=iC; vAsp=length(iU)/max(length(iV),1e-6);
 vec3 w=iP+iU*position.x+iV*position.y;
#ifdef FLAT
 gl_Position=projectionMatrix*vec4(w,1.);
#else
#ifdef FLOOR
 w.y=iP.y+ground(w.xz);
#endif
 vec4 m=modelViewMatrix*vec4(w,1.); gl_Position=projectionMatrix*m;
 // sit a little nearer than what it lies on
 vec4 q=projectionMatrix*(m+vec4(0.,0.,min(iT.y,-m.z*.5),0.)); if(q.w>.06&&gl_Position.w>.06) gl_Position.z=q.z/q.w*gl_Position.w;
#endif
}`;
const frag = /* glsl */ `precision highp float;
in vec2 vP; flat in vec3 vA,vB,vE; flat in vec4 vS,vT,vC; flat in float vAsp; out vec4 o; uniform sampler2D tG; ${BRUSH}
void main(){ int k=int(vS.x+.5); vec2 p=vP; float grow=vS.y,tail=min(vS.z,1.),gone=max(vS.z-1.,0.),sd=vS.w,k0=vT.z,k1=vT.w,d=1.,al=vT.x; vec3 c=vA;
 float r=length(p),an=atan(p.y,p.x)/6.2831853;
 if(k==0){ float x=p.x*.5+.5,y=p.y; y+=(texture(tN,vec2(x*vAsp*.05+sd*.37,sd)).r-.5)*.22;
  float st=texture(tN,vec2(x*vAsp*.045+sd,y*.21+sd*3.1)).g,en=min(x,1.-x)*vAsp*2.,w=mix(k0,k1,x)*sqrt(clamp(en*.8,0.,1.));
  d=w*.9-abs(y)+(st-.5)*.3*min(w*2.,1.); d-=smoothstep(1.-tail*.8,1.15,1.-x)*(st*1.5+.1)*tail*w*1.4; d=min(d,(grow-x)*vAsp+(st-.5)*.8); d-=gone*(st*1.3+.25);
  c=mix(vB,vA,edge(y+w*.38+(st-.5)*.7)); }
 else if(k==1){ float st=texture(tN,vec2(an*2.+sd,r*.45+sd*2.3)).g,b=texture(tN,p*.16+sd).r-.5;
  d=grow*.9-r+b*.05; if(k0>0.) d=min(d,r-(grow*.9-k0)+b*.03);
  if(k1>0.) d=min(d,.26-abs(fract(an*k1+sd)-.5)+(st-.5)*.1); d-=gone*(st*1.1+.25)+tail*smoothstep(-.2,.9,sin((an+sd)*6.2831853))*st*.8;
  c=mix(vB,vA,edge(dot(p,vec2(-.35,.8))/max(grow,.01)+.42+(st-.5)*.2)); }
 else if(k==2){ float q=(an+.5)*k0,i=floor(q),f=abs(fract(q)-.5)*2.,h=h1(mod(i,k0)+sd*13.);
  float R=mix(mix(.6,1.,h),k1*(.85+.3*h1(i+sd*7.)),pow(f,.6))*grow,st=texture(tN,vec2(r*.3+sd,an*4.)).g; d=(R-r)*.9; d=min(d,r-tail*R*1.04+(st-.5)*.08*step(.01,tail)+step(tail,.005)); d-=gone*(st+.2);
  c=mix(vE,mix(vB,vA,edge(r-R*.72)),edge(r-R*.46)); }
 else if(k==3){ float q=9.; for(int i=0;i<6;i++){ float f=float(i),a=f*1.0472+h1(sd+f)*.9; vec2 u=vec2(cos(a),sin(a))*(.34+.16*h1(sd+f*3.)); q=min(q,length(p-u)-(.27+.2*h1(sd+f*5.))); } q=min(q,r-.4);
  float b=texture(tN,p*.2+sd).r-.5; d=-q*1.2+b*.16-(1.-grow)*.5; float a0=sd*6.283; vec2 off=vec2(cos(a0),sin(a0))*.35; d=min(d,length(p-off*(1.-tail*.6))-tail*1.35+step(tail,.005)*9.);
  c=mix(vB,vA,edge(dot(p,vec2(-.4,.75))+.12+b*.9)); }
 else if(k==4){ float t=(p.y*.5+.5)/max(grow,.05),x=p.x-sin(t*3.4-k0)*k1*t; float w=1.45*pow(clamp(t,0.,1.),.42)*pow(clamp(1.-t,0.,1.),.85)*.62;
  d=min(w-abs(x),min(t,1.-t)); float y=t*1.7+.02,v=1.45*pow(clamp(y,0.,1.),.42)*pow(clamp(1.-y,0.,1.),.85)*.40; float in1=min(v-abs(x-.02),min(y,1.-y));
  c=mix(mix(vB,vA,edge(x*.9+.18-t*.25)),vE,edge(in1)); d-=gone; }
 else if(k==5){ float x=p.x,t=x*.5+.5,m=1.-x*x,y=p.y-k1*(m-.5),w=k0*pow(max(m,0.),.8); float e0=y+w*.75,e1=w*.45-y; d=min(e0,e1); d=min(d,(grow-t)*vAsp*.8+(y*.6)); if(tail>.001) d=min(d,(t-tail)*vAsp*.8-abs(y)*.6);
  c=mix(vA,vB,edge(w*-.18-y)); c=mix(c,vE,edge(y-w*.12)); }
 else if(k==6){ float a=atan(p.x,p.y),q=abs(a)/max(k1,.01),w=k0*sqrt(max(1.-q*q,0.)); d=min(w*.5-abs(r-(grow*.92-k0*.5)),(1.-q)*k1*r); c=mix(vA,vE,edge(r-(grow*.92-k0*.5)-w*.06)); d-=gone; }
 else if(k==7){ float n=9.,q=(an+.5)*n,i=floor(q),f=fract(q),R=mix(h1(mod(i,n)+sd*17.),h1(mod(i+1.,n)+sd*17.),f*f*(3.-2.*f)); R=(.44+.34*R*R)*grow; d=R-r;
  for(int j=0;j<4;j++){ float g=float(j),a=6.283*h1(g+sd*5.),s=.05+.07*h1(g*3.+sd); d=max(d,s*grow-length(p-vec2(cos(a),sin(a))*(.72+.18*h1(g*7.+sd))*grow)); } d-=tail*.55*h1(i+sd)+tail*.35;
  vec2 h=p-vec2(-.17,.2)*grow; c=mix(mix(vB,vA,edge(dot(p,vec2(-.3,.8))+.22*grow)),vE,edge(.05*grow-abs(length(h*vec2(.7,1.5))-.06*grow))*step(h.y,.2)); }
 else if(k==8){ vec3 e=texture(tG,vC.xy+(p*vec2(.5,-.5)+.5)*vC.zw).rgb; float w=.02+fwidth(e.g)*.6,m=1.-gone; al*=smoothstep(.5-w,.5+w,e.g*m);
  if(grow<1.) al*=edge(grow*2.2-1.1-p.y+(texture(tN,vec2(p.x*.3+sd,sd)).g-.5)*.3); c=mix(mix(vB,vA,smoothstep(.4,.6,e.r)),vE,smoothstep(.4,.6,e.b)); if(al<.01) discard; o=vec4(c,al); return; }
 else if(k==9){ d=9.; for(int i=0;i<4;i++){ float a=1.5708*float(i)+(h1(sd*9.+float(i))-.5)*1.1; d=min(d,.42+.42*h1(sd*5.+float(i)*2.)-dot(p,vec2(cos(a),sin(a)))); } c=mix(vB,vA,edge(dot(p,vec2(cos(sd*20.),sin(sd*20.))))); }
 else if(k==10){ float x=p.x,w=x>.55?(1.-x)/.45:(x+1.)/1.55; d=w*.92-abs(p.y); d=min(d,(x+1.-tail*2.)*vAsp*.4); c=mix(vA,vE,edge(w*.5-abs(p.y)-.06)*step(-.35,x)); }
 else { float q=(an+.5)*k0+r*k1+sd,f=abs(fract(q)-.5),w=.30*(1.-r)*1.1+.07; d=(w-f)*r*2.2; d=min(d,min(grow-r,r-.16*grow)); c=mix(vB,vA,edge(f-w*.42)); d-=gone; }
 al*=edge(d); if(al<.01) discard; o=vec4(c,al); }`;
const KEYS = { iP: 3, iU: 3, iV: 3, iA: 3, iB: 3, iE: 3, iS: 4, iT: 4, iC: 4 };
const X = new THREE.Vector3(),
  Y = new THREE.Vector3(),
  UP = new THREE.Vector3(0, 1, 0);
/** one shape. Everything about it may be changed by its owner while it lives */
class Mark {
  constructor() {
    this.p = new THREE.Vector3();
    this.u = new THREE.Vector3();
    this.v = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.on = false;
    this.clear();
  }
  clear() {
    this.k = 0;
    this.a = this.b = this.e = '#fff1d6';
    this.grow = 1;
    this.dry = 0; // 0..1 it is eaten away in its own way, 1..2 the rest goes
    this.sd = 0;
    this.alpha = 1; // nothing fades: a ring gets thinner, everything else smaller
    this.bias = 0.05;
    this.k0 = this.k1 = 0;
    this.cell = '';
    this.t = this.wait = 0;
    this.life = 1;
    this.move = null;
    this.key = '';
    this.seat = 0;
    this.x0 = this.x1 = this.x2 = 0; // free numbers for whoever moves it
    this.size = this.size0 = 1;
    this.flip = 1; // -1: upside down
    this.flipX = 1; // -1: looks the other way
    this.wide = 1;
    this.turn = 0;
    this.face = false; // always turned to the camera, using size, wide and turn
    this.jit = 0; // trembles by so much of its size while the bowl is held
    this.vel.set(0, 0, 0);
    return this;
  }
  col(a, b = a, e = b) {
    this.a = a;
    this.b = b;
    this.e = e;
    return this;
  }
  /** turned to the camera */
  look(size, turn = 0, wide = 1) {
    this.face = true;
    this.size = size;
    this.turn = turn;
    this.wide = wide;
    return this;
  }
  /** on the bowl, r metres big, turned: +v points along the angle (x = sin, z = cos) */
  lie(r, turn = 0, wide = 1) {
    const s = Math.sin(turn),
      c = Math.cos(turn);
    this.u.set(c * r * wide, 0, -s * r * wide);
    this.v.set(s * r, 0, c * r);
    return this;
  }
  /** on a surface. n: its normal, up: which way is up on it */
  on_(n, w, h = w, up = UP, turn = 0) {
    Y.copy(up).addScaledVector(n, -up.dot(n));
    if (Y.lengthSq() < 1e-4) Y.set(n.y, 0, 0.001);
    Y.normalize();
    X.crossVectors(Y, n);
    const c = Math.cos(turn),
      s = Math.sin(turn);
    this.u.copy(X).multiplyScalar(c).addScaledVector(Y, s).multiplyScalar(w);
    this.v.copy(Y).multiplyScalar(c).addScaledVector(X, -s).multiplyScalar(h);
    return this;
  }
  /** from a to b, w half wide, its flat side to the eye */
  span(a, b, w, eye) {
    this.p.addVectors(a, b).multiplyScalar(0.5);
    this.u.subVectors(b, a).multiplyScalar(0.5);
    X.subVectors(eye, this.p);
    this.v.crossVectors(this.u, X);
    this.v.multiplyScalar(-w / (this.v.length() || 1));
    return this;
  }
  /** flat layer: pixels */
  at(x, y, w, h = w, turn = 0) {
    const c = Math.cos(turn),
      s = Math.sin(turn);
    this.p.set(x, y, 0);
    this.u.set(c * w, s * w, 0);
    this.v.set(-s * h, c * h, 0);
    return this;
  }
}
const quad = (n) => {
  const g = new THREE.InstancedBufferGeometry(),
    p = [],
    ix = [];
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) p.push((i / n) * 2 - 1, (j / n) * 2 - 1, 0);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const a = j * (n + 1) + i;
      ix.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1);
    }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  return g;
};
export class Marks {
  constructor({ cap = 200, now = 60, flat: f = false, floor = false, behind: b = false, order = 6 } = {}) {
    this.flat = f;
    this.pool = Array.from({ length: cap }, () => new Mark());
    this.tmp = Array.from({ length: now }, () => new Mark());
    this.nt = this.i = this.n = 0;
    const N = cap + now,
      g = quad(floor ? 14 : 1);
    this.at = {};
    this.list = [];
    for (const k in KEYS) {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(N * KEYS[k]), KEYS[k]);
      a.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute(k, (this.at[k] = a));
      this.list.push(a);
    }
    g.instanceCount = 0;
    this.mesh = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3,
        defines: f ? { FLAT: 1 } : floor ? { FLOOR: 1 } : {},
        vertexShader: vert,
        fragmentShader: frag,
        uniforms: { tN: { value: bristles() }, tG: { value: atlas() }, tH: { value: ground } },
        ...(b ? behind : { transparent: true }),
        depthWrite: false,
        depthTest: !f,
        side: THREE.DoubleSide,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = order;
    if (!f) this.mesh.layers.set(LAYER);
  }
  /** something with a life. move(mark, 0..1, dt) runs every frame until it ends: pass a shared function, not a new one */
  spawn(k, life, key = '', seat = 0) {
    const L = this.pool.length;
    let m = null;
    for (let n = L; n-- && !m; ) {
      const q = this.pool[this.i++ % L];
      if (!q.on) m = q;
    }
    m ||= this.pool[this.i++ % L];
    m.clear();
    m.on = true;
    m.k = k;
    m.life = life;
    m.key = key;
    m.seat = seat;
    m.sd = (this.i * 0.618) % 1;
    return m;
  }
  /** something for this frame only */
  put(k) {
    const m = this.tmp[Math.min(this.nt++, this.tmp.length - 1)].clear();
    m.k = k;
    return m;
  }
  /** online: it never happened. Gone in four frames */
  drop(key) {
    for (const m of this.pool) {
      if (!m.on || m.key !== key) continue;
      if (m.wait > 0) m.on = false;
      else m.life = Math.min(m.life, m.t + 0.066);
    }
  }
  /** something bigger comes: what is left of the last thing goes, at once */
  sweep() {
    for (const m of this.pool) m.on = false;
  }
  clear() {
    this.sweep();
    this.nt = 0;
  }
  write(m, i, axes, held) {
    const A = this.at,
      col = this.flat ? flat : ink,
      a = col(m.a),
      b = col(m.b),
      e = col(m.e),
      ring = m.k === K.DISC && m.k0 > 0,
      al = m.alpha < 0 ? 0 : m.alpha > 1 ? 1 : m.alpha;
    let z = ring ? 1 : Math.sqrt(al);
    if (held && m.jit) z *= 1 + m.jit * (held % 2 ? 1 : -1);
    if (m.face) {
      const c = Math.cos(m.turn) * m.size,
        s = Math.sin(m.turn) * m.size,
        { x, y } = axes;
      m.u.set(x.x * c + y.x * s, x.y * c + y.y * s, x.z * c + y.z * s).multiplyScalar(m.wide);
      m.v.set(y.x * c - x.x * s, y.y * c - x.y * s, y.z * c - x.z * s);
    }
    const P = A.iP.array,
      U = A.iU.array,
      W = A.iV.array,
      j = i * 3,
      q = i * 4;
    P[j] = m.p.x;
    P[j + 1] = m.p.y;
    P[j + 2] = m.p.z;
    U[j] = m.u.x * z;
    U[j + 1] = m.u.y * z;
    U[j + 2] = m.u.z * z;
    W[j] = m.v.x * z;
    W[j + 1] = m.v.y * z;
    W[j + 2] = m.v.z * z;
    put3(A.iA.array, j, a);
    put3(A.iB.array, j, b);
    put3(A.iE.array, j, e);
    const s = A.iS.array,
      t = A.iT.array;
    s[q] = m.k;
    s[q + 1] = m.grow;
    s[q + 2] = m.dry;
    s[q + 3] = m.sd;
    t[q] = al > 0.01 ? 1 : 0;
    t[q + 1] = m.bias;
    t[q + 2] = ring ? m.k0 * al : m.k0;
    t[q + 3] = m.k1;
    if (m.k === K.SHAPE) A.iC.array.set(cell(m.cell), q);
  }
  /** dt: seconds of the bowl's time, 0 while it is held. held: 0, or a number that goes up while it is */
  update(dt, axes, held = 0) {
    let n = 0;
    for (const m of this.pool) {
      if (!m.on) continue;
      if (m.wait > 0) {
        m.wait -= dt;
        continue;
      }
      m.t += dt;
      const a = m.t / m.life;
      if (a >= 1) {
        m.on = false;
        continue;
      }
      if (m.move) m.move(m, a, dt);
      this.write(m, n++, axes, held);
    }
    for (let i = 0, l = Math.min(this.nt, this.tmp.length); i < l; i++) this.write(this.tmp[i], n++, axes, held);
    this.nt = 0;
    this.n = this.mesh.geometry.instanceCount = n;
    this.mesh.visible = n > 0;
    if (n)
      for (const a of this.list) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, n * a.itemSize);
        a.needsUpdate = true;
      }
  }
  /** the next picture draws one of them, with nothing to see: only then does the driver finish the shader. false: as before */
  show(on) {
    this.mesh.visible = on;
    this.mesh.geometry.instanceCount = on ? 1 : 0;
  }
  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
const put3 = (a, i, c) => {
  a[i] = c.r;
  a[i + 1] = c.g;
  a[i + 2] = c.b;
};
