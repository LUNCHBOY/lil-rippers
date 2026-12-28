// What happens to the finished picture: the held impact picture, and the layer over it for the strips that cut in (cutin.js).
//
// It draws on the canvas after the renderer is done, and costs nothing while nothing is going on. The impact picture shows three things:
// both Lil Rippers, half as large again and in their own colours, each with a rim in the colour of its seat; one star behind them; and
// ink with a few wedges that point at them. It does not need to know the room.
import { THREE } from '../../render.js';
import { bristles, flat, P } from '../../throwfx/ink.js';
import { BRUSH } from '../../throwfx/marks.js';
import { RIPPER } from '../words.js';
import { FILM } from './strip.js';
const u = (v) => ({ value: v });
const NEAR = 1.5, // how much larger they are in it
  LAST = 2; // and in the one that ends sudden death
const W = new THREE.Vector3(),
  L = new THREE.Vector3(),
  X = new THREE.Vector3(),
  Z = new THREE.Vector3();
const frag = /* glsl */ `precision highp float; in vec2 v; out vec4 o; uniform sampler2D tC,tM; ${BRUSH}
uniform vec2 uAt,uStar,uHit; uniform float uAsp,uSeed,uNear,uBig,uEx,uCon,uLift; uniform vec3 uGold,uInk,uLight,uHot,uOne,uTwo; ${FILM}
vec2 who(vec2 t){ return texture(tM,t).rg; }
void main(){ vec2 q=(v-uStar)*vec2(uAsp,1.); float r=length(q),a=atan(q.y,q.x)/6.2831853+.5;
 // ink, with wedges that point at them
 float n2=44.,s2=a*n2+uSeed*3.,i2=floor(s2),h2=h1(mod(i2,n2)+uSeed*57.),w=(r-mix(.42,.5,uBig))*mix(.12,.5,h2)*(1.+uBig*.5); vec3 c=mix(uInk,h2>.8?uLight:uHot,edge(w-abs(fract(s2)-.5))*step(mix(.48,.3,uBig),h2));
 // the star behind them
 float n=15.,s=a*n,i=floor(s),f=abs(fract(s)-.5)*2.,h=h1(mod(i,n)+uSeed*31.),R=mix(.40,.62,uBig)*mix(.72,1.2,h)*mix(1.,.5,f); c=mix(c,uGold,edge(R*1.16-r)*uBig); c=mix(c,uHot,edge(R-r)); c=mix(c,uLight,edge(R*.7-r));
 // and the two of them
 vec2 t=uAt+(v-uAt)/uNear,e=vec2(1./uAsp,1.); vec2 m=who(t),b=m,d=m; for(int k=0;k<16;k++){ float g=float(k)*.3927; vec2 z=vec2(cos(g),sin(g))*e; b=max(b,who(t+z*.0075)); d=max(d,who(t+z*.0045)); }
 c=mix(c,uInk,smoothstep(.4,.6,max(b.r,b.g))); c=mix(c,uOne,smoothstep(.4,.6,d.r)); c=mix(c,uTwo,smoothstep(.4,.6,d.g)*(1.-m.r));
 c=mix(c,mix(film(texture(tC,t).rgb),uLight,.6*step(.5,dot(m,uHit))),smoothstep(.4,.6,max(m.r,m.g))); o=vec4(c,1.); }`;
/** where each of them is on the screen, one in red and one in green. Only drawn while the impact picture is on */
class Mask {
  constructor(R, { rippers = [], cam }) {
    this.R = R;
    this.roots = rippers.map((r) => r?.root).filter(Boolean);
    this.cam = cam;
    // a scene that only borrows them: they stay where they are in theirs
    this.scene = new THREE.Scene();
    this.scene.matrixWorldAutoUpdate = false;
    this.flat = ['#f00', '#0f0'].map((color) => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
    this.rt = new THREE.WebGLRenderTarget(2, 2, { samples: 4 });
    this.clear = new THREE.Color();
  }
  draw() {
    const r = this.R.r,
      width = this.R.W || this.R.rt.width,
      height = this.R.H || this.R.rt.height,
      was = r.getClearColor(this.clear).getHex(),
      alpha = r.getClearAlpha(),
      shadows = r.shadowMap.needsUpdate,
      auto = r.autoClear;
    if (this.rt.width !== width || this.rt.height !== height) this.rt.setSize(width, height);
    r.shadowMap.needsUpdate = false;
    r.setRenderTarget(this.rt);
    r.setClearColor(0, 1);
    r.clear();
    r.autoClear = false; // the second is drawn beside the first
    this.roots.forEach((root, i) => {
      this.scene.children[0] = root;
      this.scene.overrideMaterial = this.flat[i & 1];
      r.render(this.scene, this.cam);
    });
    this.scene.children.length = 0;
    r.autoClear = auto;
    r.setRenderTarget(null);
    r.setClearColor(was, alpha);
    r.shadowMap.needsUpdate = shadows;
  }
  dispose() {
    this.rt.dispose();
    for (const m of this.flat) m.dispose();
  }
}
export class Screen {
  /** who: { rippers, cam, colours } */
  constructor(R, who = {}) {
    this.R = R;
    this.mask = new Mask(R, who);
    this.colours = who.colours || [];
    this.u = { tC: u(null), tM: u(this.mask.rt.texture), tN: u(bristles()), uAt: u(new THREE.Vector2(0.5, 0.5)), uStar: u(new THREE.Vector2(0.5, 0.5)), uHit: u(new THREE.Vector2()), uAsp: u(1.78), uSeed: u(0), uNear: u(NEAR), uBig: u(0), uGold: u(null), uEx: u(1), uCon: u(0), uLift: u(0), uInk: u(null), uLight: u(null), uHot: u(null), uOne: u(null), uTwo: u(null) }; // prettier-ignore
    this.quad = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3,
        vertexShader: 'out vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
        fragmentShader: frag,
        uniforms: this.u,
        depthTest: false,
        depthWrite: false,
      }),
    );
    this.quad.frustumCulled = false;
    this.scene = new THREE.Scene();
    this.scene.add(this.quad);
    /** drawn over everything, in pixels from the bottom left */
    this.top = new THREE.Scene();
    this.cam = new THREE.OrthographicCamera(0, 1, 1, 0, -1, 1);
    this.left = 0; // frames of the impact picture still to show
    this.hit = -1; // whose picture it is
    this.home = new THREE.Vector3(); // where the other one really is, see aside
    this.times = [-9, -9]; // when the last two flashes were
    // after whatever the renderer makes, without needing to know how it makes it
    if (!R.ripRender) {
      R.ripRender = R.render;
      R.render = function (dt, ball) {
        const s = this.ripScreen,
          impact = s?.left > 0,
          moved = impact ? s.aside() : null;
        if (impact) this.skipPost = true;
        try {
          this.ripRender(dt, ball);
          if (impact) this.skipPost = false;
          s?.draw();
        } finally {
          if (impact) this.skipPost = false;
          moved?.position.copy(s.home);
        }
      };
    }
    R.ripScreen = this;
  }
  /** may the whole picture jump now? Never more than twice in any second: one jump there and back is one flash, and three is the most
   *  that is safe */
  may(t) {
    if (t - this.times[0] < 1.02 || t - this.times[1] < 0.22) return false;
    this.times[0] = this.times[1];
    this.times[1] = t;
    return true;
  }
  /** x, y: 0..1 from the top left: where they clash. hot: the colour of the star. last: the one that ends the round.
   *  hit: { seat, x, y } the one that pays more and where it is: white, and the star is behind it. Without it both keep their colours */
  impact(x, y, frames, hot, last = false, hit = null) {
    const q = this.u,
      [a, b] = this.colours;
    this.left = frames;
    this.hit = hit?.seat ?? -1;
    q.uNear.value = last ? LAST : NEAR;
    q.uBig.value = last ? 1 : 0;
    q.uGold.value = flat(P.butter);
    // far enough from the edges that both of them are in it
    q.uAt.value.set(Math.min(0.8, Math.max(0.2, x)), Math.min(0.72, Math.max(0.28, 1 - y)));
    const near = q.uNear.value,
      { x: ax, y: ay } = q.uAt.value;
    if (hit) q.uStar.value.set(ax + (hit.x - ax) * near * 0.8, ay + (1 - hit.y - ay) * near * 0.8);
    else q.uStar.value.copy(q.uAt.value);
    q.uHit.value.set(hit?.seat === 0 ? 1 : 0, hit?.seat === 1 ? 1 : 0);
    q.uSeed.value = (q.uSeed.value + 0.37) % 1;
    q.uInk.value = flat(P.ink);
    q.uLight.value = flat(P.white);
    q.uHot.value = flat(hot);
    q.uOne.value = flat(a?.main || P.white);
    q.uTwo.value = flat(b?.main || P.white);
  }
  /** in the held picture nobody stands in front of the one that was hit: the other one is drawn beside it. Only drawn there: its place is
   *  given back as soon as the picture is made. Returns what was moved */
  aside() {
    const [a, b] = this.mask.roots,
      it = this.hit ? b : a,
      by = this.hit ? a : b;
    if (this.hit < 0 || !it?.parent || !by?.parent) return null;
    const c = this.mask.cam;
    c.updateMatrixWorld();
    X.setFromMatrixColumn(c.matrixWorld, 0);
    Z.setFromMatrixColumn(c.matrixWorld, 2);
    by.getWorldPosition(W);
    it.getWorldPosition(L);
    L.subVectors(W, L);
    const side = L.dot(X),
      need = RIPPER.r * 2.1;
    if (L.dot(Z) <= 0 || Math.abs(side) >= need) return null; // behind it, or beside it already
    const way = Math.abs(side) > 0.04 ? Math.sign(side) : this.u.uAt.value.x < 0.5 ? 1 : -1;
    this.home.copy(by.position);
    by.position.copy(by.parent.worldToLocal(W.addScaledVector(X, way * need - side)));
    return by;
  }
  draw() {
    const r = this.R.r,
      show = this.top.children.some(seen);
    this.on = this.left > 0; // the impact picture is what you see
    if (!this.left && !show) return;
    const auto = r.autoClear;
    r.setRenderTarget(null);
    r.autoClear = false;
    if (this.left > 0) {
      const q = this.R.u;
      this.left--;
      r.autoClear = auto;
      this.mask.draw();
      r.autoClear = false;
      this.u.tC.value = this.R.rt.texture;
      this.u.uAsp.value = innerWidth / innerHeight;
      this.u.uEx.value = q.uExpo.value / (q.uBase.value || 1);
      this.u.uCon.value = q.uCon.value;
      this.u.uLift.value = q.uLift.value;
      r.render(this.scene, this.cam);
    }
    if (show) {
      this.cam.right = innerWidth;
      this.cam.top = innerHeight;
      this.cam.updateProjectionMatrix();
      r.render(this.top, this.cam);
    }
    r.autoClear = auto;
  }
  /** builds everything while nobody is looking */
  async warm() {
    const r = this.R.r;
    this.impact(0.5, 0.5, 0, P.vermilion);
    this.u.tC.value = this.R.rt.texture;
    this.mask.draw(); // the plain colours are built too
    await Promise.all([r.compileAsync(this.scene, this.cam), r.compileAsync(this.top, this.cam)]);
    // built is not enough: the driver finishes a shader when it is drawn for the first time, and for a strip that takes 0.15 s. So all of it is
    // drawn once now, into one pixel, whatever is hidden included
    const auto = r.autoClear,
      were = this.top.children.map((m) => m.visible);
    r.setRenderTarget(null);
    r.autoClear = false;
    r.setScissor(0, 0, 1, 1);
    r.setScissorTest(true);
    for (const m of this.top.children) {
      m.visible = true;
      if (m.geometry.isInstancedBufferGeometry) m.geometry.instanceCount = 1;
    }
    r.render(this.scene, this.cam);
    r.render(this.top, this.cam);
    this.top.children.forEach((m, i) => {
      m.visible = were[i];
      if (m.geometry.isInstancedBufferGeometry) m.geometry.instanceCount = 0;
    });
    r.setScissorTest(false);
    r.autoClear = auto;
    this.left = 0;
  }
  dispose() {
    if (this.R.ripScreen === this) this.R.ripScreen = null;
    this.mask.dispose();
    this.quad.geometry.dispose();
    this.quad.material.dispose();
  }
}
const seen = (m) => m.visible;
