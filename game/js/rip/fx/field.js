// The power field of a dash: the Lil Ripper pushes forward inside a shell of light, blunt and bright at the front, with flames that stream off behind it.
import { THREE } from '../../render.js';
import { ink, P } from '../../throwfx/ink.js';
import { LAYER } from '../../throwfx/marks.js';
const R = 0.142;
// a sheet along the way it goes that always shows its full side, as in a cartoon, pulled a little nearer so that the floor does not cut it
const vert = /* glsl */ `uniform vec3 uD; uniform float uR; out vec2 vP;
void main(){ vP=vec2(mix(-4.6,1.6,position.x),position.y*1.7); vec3 c=(modelViewMatrix*vec4(0.,0.,0.,1.)).xyz,d=normalize(mat3(modelViewMatrix)*uD),e=normalize(-c),u=d-e*dot(d,e);
 float l=max(length(u),1e-3); vec3 m=c+uR*(u/l*max(l,.85)*vP.x+cross(e,u/l)*vP.y); gl_Position=projectionMatrix*vec4(m*(1.-.3/length(m)),1.); }`;
const frag = /* glsl */ `precision highp float; in vec2 vP; out vec4 o; uniform vec3 uA,uW; uniform float uK,uT,uFar;
float edge(float d){ float w=fwidth(d)*.75+1e-5; return smoothstep(-w,w,d); }
// half as wide as the shell is at x: round in front, then narrower and narrower, with tongues that run back along it
float wide(vec2 p,float side,float far){ float x=p.x; if(x>0.) return sqrt(max(0.,1.-x*x/1.7));
 float q=clamp(-x/far,0.,1.),s=x*.8+p.y*1.25+uT*6.+side*.43,t=x*1.7+p.y*1.7+uT*9.+side*.21; return (1.-pow(q,1.25))*(1.+.1*q)+(.42*(1.-fract(s))+.14*(1.-fract(t))-.14)*smoothstep(0.,.4,q)*(1.-q*.8); }
void main(){ vec2 p=vec2(vP.x,abs(vP.y)); float x=p.x,y=p.y,side=step(0.,vP.y); if(x<-uFar) discard;
 float d=x>0.?1.-length(vec2(x/1.304,y)):wide(p,side,uFar)-y,al=edge(d); if(al<.01) discard;
 float hot=edge(wide(vec2(x*1.12-.1,y*1.3),side,uFar)*.56-y),rim=1.-edge(d-.09),bow=1.-edge(d-.2*smoothstep(.05,1.05,x));
 // see-through where the Lil Ripper is, closed behind it, with a ragged border between
 float back=edge(-x-.95-.5*fract(y*2.2+side*.5+uT*5.)*(1.-y)); vec3 c=mix(uA,mix(uA,uW,.36),hot*back); float a=mix(.2,.92,back);
 a=mix(a,.95,max(rim,bow)); c=mix(c,uA,rim); c=mix(c,mix(uA,uW,.5),bow);
 o=vec4(c,al*a*smoothstep(0.,.35,uK)); }`;
export class Field {
  constructor() {
    const g = new THREE.PlaneGeometry(1, 2).translate(0.5, 0, 0);
    this.mesh = new THREE.Group();
    this.shells = [0, 1].map(() => {
      const u = { uA: new THREE.Color(), uW: ink(P.white), uD: new THREE.Vector3(1, 0, 0), uR: R, uK: 0, uT: 0, uFar: 1 };
      const m = new THREE.Mesh(
        g,
        new THREE.ShaderMaterial({
          glslVersion: THREE.GLSL3,
          vertexShader: vert,
          fragmentShader: frag,
          uniforms: Object.fromEntries(Object.entries(u).map(([k, value]) => [k, { value }])),
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      m.frustumCulled = m.visible = false;
      m.renderOrder = 19;
      m.layers.set(LAYER);
      this.mesh.add(m);
      return m;
    });
  }
  /** k: how far it is up, 0..1. x z: the way it goes. gone: metres since it set off, the tail is never longer */
  put(i, k, at, x, z, gone, size, col, t) {
    const m = this.shells[i],
      u = m.material.uniforms;
    if (!(m.visible = k > 0.02)) return;
    m.position.copy(at).y -= 0.025 * size;
    u.uD.value.set(x, 0, z);
    u.uR.value = R * size;
    u.uA.value.copy(ink(col.main));
    u.uK.value = k;
    u.uFar.value = (1.3 + Math.min(3, gone / R / size)) * (0.45 + 0.55 * k);
    u.uT.value = t;
  }
  show(on) {
    for (const m of this.shells) m.visible = on;
  }
  clear() {
    this.show(false);
  }
  dispose() {
    this.mesh.removeFromParent();
    this.shells[0].geometry.dispose();
    for (const m of this.shells) m.material.dispose();
  }
}
