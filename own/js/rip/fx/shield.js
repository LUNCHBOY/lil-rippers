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
const frag = /* glsl */ `precision highp float; in vec2 vP; out vec4 o; uniform vec3 uA,uW; uniform float uHalf,uK,uHot,uT;
float hex(vec2 p){ p=abs(p); return max(p.x*.5+p.y*.866,p.x); }
void main(){ vec2 q=vec2(vP.x*uHalf*3.4,vP.y*1.9),s=vec2(1.,1.732),a=mod(q,s)-s*.5,b=mod(q-s*.5,s)-s*.5; float h=hex(dot(a,a)<dot(b,b)?a:b);
 float side=(1.-abs(vP.x))*uHalf*3.2,top=(1.-vP.y)*.62,rim=side<.4&&top<.4?.4-length(vec2(.4-side,.4-top)):min(side,top),line=smoothstep(.4,.45,h),run=step(abs(vP.y-fract(uT*2.6)*1.3),.09);
 float edge=1.-smoothstep(.1,.13,rim); if(rim<0.) discard; vec3 lit=mix(uA,uW,.38+.1*uHot),c=mix(uA,lit,max(line,run*.6)); c=mix(c,mix(uA,uW,.3+.15*uHot),edge); float al=mix(.72+.2*line+.08*uHot,1.,edge)*uK; if(al<.02) discard; o=vec4(c,min(al,1.)); }`;
export class Shield {
  constructor() {
    const g = new THREE.PlaneGeometry(2, 1, N, 8).translate(0, 0.5, 0);
    this.mesh = new THREE.Group();
    this.walls = [0, 1].map(() => {
      const u = { uA: new THREE.Color(), uW: ink(P.white), uHalf: 1, uUp: 1, uK: 0, uHot: 0, uT: 0 };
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
      m.renderOrder = 20;
      m.layers.set(LAYER);
      this.mesh.add(m);
      return m;
    });
  }
  /** k: how far it is up, 0..1. hot: 1 while the block would be perfect. x z: the way it faces */
  put(i, k, hot, at, x, z, size, col, t) {
    const m = this.walls[i],
      u = m.material.uniforms;
    if (!(m.visible = k > 0.02)) return;
    m.position.copy(at);
    m.rotation.y = -Math.atan2(z, x);
    m.scale.setScalar(R * size * (0.7 + 0.3 * k));
    u.uUp.value = k;
    u.uHalf.value = (T.ripVerb.guardArc * Math.PI) / 360;
    u.uA.value.copy(ink(col.main));
    u.uK.value = k;
    u.uHot.value = hot;
    u.uT.value = t;
  }
  show(on) {
    for (const m of this.walls) m.visible = on;
  }
  clear() {
    this.show(false);
  }
  dispose() {
    this.mesh.removeFromParent();
    this.walls[0].geometry.dispose();
    for (const m of this.walls) m.material.dispose();
  }
}
