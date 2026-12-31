// The power shield of a block: a low shell of light that bends in over the side it covers, and nothing where it does not. As wide as the rule says.
import { THREE } from '../../render.js';
import { ink, P } from '../../throwfx/ink.js';
import { LAYER } from '../../throwfx/marks.js';
import { T } from '../sim/rules.js';
const N = 28,
  R = 0.245;
const vert = /* glsl */ `uniform float uHalf,uUp; out vec2 vP;
void main(){ float a=position.x*uHalf,b=mix(-.1,.85,position.y)*uUp,l=cos(b); vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(cos(a)*l,sin(b)*.44,sin(a)*l,1.); }`;
// panels like a honeycomb in the player's colour and no other, a solid rim, round corners, a little lighter while it is perfect, and a band of light that runs up it
const frag = /* glsl */ `precision highp float; in vec2 vP; out vec4 o; uniform vec3 uA,uW; uniform float uHalf,uK,uHot,uT,uGlow;
float hex(vec2 p){ p=abs(p); return max(p.x*.5+p.y*.866,p.x); }
void main(){ vec2 q=vec2(vP.x*uHalf*3.4,vP.y*1.9),s=vec2(1.,1.732),a=mod(q,s)-s*.5,b=mod(q-s*.5,s)-s*.5; float h=hex(dot(a,a)<dot(b,b)?a:b);
 float side=(1.-abs(vP.x))*uHalf*3.2,top=(1.-vP.y)*.62,rim=side<.4&&top<.4?.4-length(vec2(.4-side,.4-top)):min(side,top),line=smoothstep(.4,.45,h),run=step(abs(vP.y-fract(uT*2.6)*1.3),.09);
 float edge=1.-smoothstep(.1,.13,rim); if(rim<0.) discard;
 vec3 lit=mix(uA,uW,.34+.3*uGlow+.08*uHot),c=mix(mix(uA,uW,.16*uGlow),lit,max(line,run*.6)); c=mix(c,mix(uA,uW,.22+.34*uGlow+.08*uHot),edge); float al=mix(.66+.2*line+.14*uGlow,1.,edge)*uK; if(al<.02) discard; al=min(al,1.); o=vec4(c*al+mix(uA,uW,.3)*.45*uGlow*uK,al); }`;
// the glow: a round light round the middle of the shell, turned to the eye, that swells and sinks
const vertGlow = /* glsl */ `uniform float uR; out vec2 vP; void main(){ vP=position.xy; vec3 m=(modelViewMatrix*vec4(0.,0.,0.,1.)).xyz+vec3(position.xy*uR,0.); gl_Position=projectionMatrix*vec4(m*(1.-.04/length(m)),1.); }`;
const fragGlow = /* glsl */ `precision highp float; in vec2 vP; out vec4 o; uniform vec3 uA,uW; uniform float uK,uGlow; void main(){ float d=max(0.,1.-length(vP)),g=d*d*(.45+1.1*uGlow)*uK; o=vec4(mix(uA,uW,.25*d)*g,g*.12); }`;
export class Shield {
  constructor() {
    const g = new THREE.PlaneGeometry(2, 1, N, 8).translate(0, 0.5, 0);
    this.mesh = new THREE.Group();
    const make = (geometry, vertexShader, fragmentShader, order) => {
      const u = { uA: new THREE.Color(), uW: ink(P.white), uHalf: 1, uUp: 1, uK: 0, uHot: 0, uT: 0, uGlow: 0, uR: 1 };
      const m = new THREE.Mesh(
        geometry,
        new THREE.ShaderMaterial({
          glslVersion: THREE.GLSL3,
          vertexShader,
          fragmentShader,
          uniforms: Object.fromEntries(Object.entries(u).map(([k, value]) => [k, { value }])),
          transparent: true,
          // light: it adds to what lies behind it
          blending: THREE.CustomBlending,
          blendSrc: THREE.OneFactor,
          blendDst: THREE.OneMinusSrcAlphaFactor,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      m.frustumCulled = m.visible = false;
      m.renderOrder = order;
      m.layers.set(LAYER);
      this.mesh.add(m);
      return m;
    };
    const sheet = new THREE.PlaneGeometry(2, 2);
    this.walls = [0, 1].map(() => make(g, vert, frag, 20));
    this.glows = [0, 1].map(() => make(sheet, vertGlow, fragGlow, 18));
  }
  /** k: how far it is up, 0..1. hot: 1 while the block would be perfect. x z: the way it faces */
  put(i, k, hot, at, x, z, size, col, t, age) {
    const m = this.walls[i],
      u = m.material.uniforms,
      l = this.glows[i],
      v = l.material.uniforms;
    if (!(l.visible = m.visible = k > 0.02)) return;
    m.position.copy(at);
    m.rotation.y = -Math.atan2(z, x);
    // four pulses a second, and the first one at once
    const glow = 0.5 + 0.5 * Math.cos(age * 25);
    m.scale.setScalar(R * size * (0.7 + 0.3 * k) * (1 + 0.06 * glow));
    u.uUp.value = k;
    u.uHalf.value = (T.ripVerb.guardArc * Math.PI) / 360;
    u.uA.value.copy(ink(col.main));
    u.uK.value = k;
    u.uHot.value = hot;
    u.uT.value = t;
    u.uGlow.value = glow;
    const f = (0.12 * size) / (Math.hypot(x, z) || 1);
    l.position.set(at.x + x * f, at.y + 0.02, at.z + z * f);
    v.uA.value.copy(u.uA.value);
    v.uK.value = k;
    v.uGlow.value = glow;
    v.uR.value = size * (0.28 + 0.08 * glow);
  }
  show(on) {
    for (const m of [...this.walls, ...this.glows]) m.visible = on;
  }
  clear() {
    this.show(false);
  }
  dispose() {
    this.mesh.removeFromParent();
    this.walls[0].geometry.dispose();
    this.glows[0].geometry.dispose();
    for (const m of [...this.walls, ...this.glows]) m.material.dispose();
  }
}
