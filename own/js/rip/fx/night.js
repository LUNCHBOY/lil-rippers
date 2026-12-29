// Sudden death: the dark closes in round the bowl like the eye of an old camera, its edge lights up and beats, and with the hit that
// decides everything opens again. It lasts two to four seconds and comes once in thirty rounds, so nothing else in the game looks like it.
//
// Only the room gets dark, and nobody has to cut anything out: what is not transparent is drawn in the order of renderOrder, so first the
// room and everybody in it, then this sheet of dark over all of that, then the bowl, the paint and the two Lil Rippers (raise() in index.js).
// The few things in a room that are transparent, patches of sun and pools of lamplight, would be drawn on top: they are put out.
//
// All of it follows battle.bag.sudden. Nothing is remembered that online would have to be taken back.
import { THREE } from '../../render.js';
import { T } from '../../tuning.js';
import { P } from '../../throwfx/ink.js';
import { BOWL } from '../words.js';
import { ringOn } from '../arena/bowl.js';
import { LAYER, BEHIND, behind } from './marks.js';
const u = (v) => ({ value: v }),
  CLOSE = 0.17, // seconds
  OPEN = 0.3,
  FAR = 1.35, // of the picture's height: a circle with nothing outside it
  DARK = 0.74,
  SOFT = 0.42,
  WIDE = 0.13; // of the bowl: the light on its edge at its widest
const A = new THREE.Vector3();
export const breath = () => T.ripSudden?.breath ?? 30;
/** 0: no sudden death. 1: the breath before it. 2: it is on. 3: the hit has come */
export const stageOf = (b) => {
  const g = b?.bag?.sudden,
    phase = b?.phase ?? 2;
  if (!g || phase < 2) return 0;
  // the hit, `gone` and the end of the round all come in one tick
  if (phase > 2 || b.rippers?.some((r) => r.gone)) return 3;
  return g <= breath() ? 1 : 2;
};
export class Night {
  constructor(fx) {
    this.fx = fx;
    this.k = 0; // 0 a bright room .. 1 dark
    this.now = 0;
    this.since = 0; // seconds since the hit that decided it
    this.out = [];
    this.u = { uAt: u(new THREE.Vector2(0.5, 0.5)), uAsp: u(1.78), uR: u(FAR), uA: u(0), uC: u(fx.R.ink(P.ink)) };
    this.sheet = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3,
        vertexShader: 'out vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
        fragmentShader: `precision highp float; in vec2 v; out vec4 o; uniform vec2 uAt; uniform float uAsp,uR,uA; uniform vec3 uC;
void main(){ float d=length((v-uAt)*vec2(uAsp,1.))-uR,w=fwidth(d)+1e-5; o=vec4(uC,uA*smoothstep(-w,w,d)); if(o.a<.004) discard; }`,
        uniforms: this.u,
        ...behind,
        depthTest: false,
        depthWrite: false,
      }),
    );
    this.sheet.renderOrder = BEHIND - 2; // under the bowl, over everything else
    this.e = { uFrom: u(1), uC: u(fx.R.ink(P.butter)) };
    this.edge = new THREE.Mesh(
      new THREE.BufferGeometry(),
      new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3,
        vertexShader:
          'out vec2 p; void main(){ p=position.xz; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; vec4 q=projectionMatrix*(m+vec4(0.,0.,.02,0.)); gl_Position.z=q.z/q.w*gl_Position.w; }',
        fragmentShader:
          'precision highp float; in vec2 p; out vec4 o; uniform float uFrom; uniform vec3 uC; void main(){ float d=length(p)-uFrom,w=fwidth(d)+1e-5; if(d<-w) discard; o=vec4(uC,smoothstep(-w,w,d)); }',
        uniforms: this.e,
        ...behind,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    this.edge.renderOrder = BEHIND - 0.5;
    for (const m of [this.sheet, this.edge]) {
      m.frustumCulled = false;
      m.visible = false;
      m.layers.set(LAYER);
    }
    this.colours = [fx.R.ink(P.butter), fx.R.ink(P.white)];
  }
  /** the edge of this arena */
  land(id) {
    this.edge.geometry.dispose();
    this.edge.geometry = ringOn(BOWL.r * (1 - WIDE), BOWL.r * 0.999, 96, 0.003, id);
  }
  /** how strong the heart beats right now, 0..1: twice in the breath, then with the music */
  beat(g) {
    const n = breath(),
      t = g <= n ? (g - 2) % 16 : (g - n) % 21;
    return t < 0 ? 0 : Math.max(0, 1 - t / 9);
  }
  update(dt) {
    const fx = this.fx,
      b = fx.battle,
      s = stageOf(b),
      lord = fx.entrance, // a Riplord comes: the same dark, and an edge in the colour of their region that stays
      on = s === 1 || s === 2 || (!!lord?.on && !lord.wait), // wait: first a look round the hall, with all its lights on
      soft = !fx.bright;
    this.now = s;
    this.since = s === 3 ? this.since + dt : 0;
    if (on) this.k = Math.min(1, this.k + dt / (soft ? 0.4 : CLOSE));
    // it opens when the hit has been seen, not while the picture still stands
    else if (!fx.stop) this.k = Math.max(0, this.k - dt / (soft ? 0.5 : OPEN));
    this.lamps(!on || this.k < 1);
    const k = this.k,
      q = this.u;
    this.sheet.visible = k > 0;
    this.edge.visible = k > 0 || !!lord;
    if (lord && !s) {
      this.e.uFrom.value = BOWL.r * (1 - WIDE * (0.3 + 0.35 * k));
      this.e.uC.value = lord.ink;
    }
    if (!k) return;
    q.uAsp.value = innerWidth / innerHeight;
    if (on) {
      const p = fx.spot(A.set(0, 0, 0), A);
      q.uAt.value.set(p.x, 1 - p.y);
    }
    // softened: no eye that shuts, the light is only turned down
    q.uR.value = soft ? -1 : k >= 1 ? -1 : FAR * (on ? (1 - k) ** 1.6 : 1 - k * k);
    q.uA.value = soft ? SOFT * k : DARK;
    if (lord && !s) return;
    const h = on && !soft && !fx.calm ? this.beat(b.bag.sudden) : 0;
    this.e.uFrom.value = BOWL.r * (1 - WIDE * k * (0.42 + 0.58 * h));
    this.e.uC.value = this.colours[h > 0.45 ? 1 : 0];
  }
  /** the transparent things of the room: off while it is dark */
  lamps(on) {
    if (on === !this.dark) return;
    this.dark = !on;
    if (on) {
      for (const [m, l] of this.out) m.layers.mask = l;
      this.out.length = 0;
      return;
    }
    const bowl = this.fx.bowl;
    const look = (o) => {
      if (o === bowl) return;
      if (o.isMesh && o.visible && o.material?.transparent && o.layers.mask) {
        this.out.push([o, o.layers.mask]);
        o.layers.mask = 0;
      }
      for (const c of o.children) look(c);
    };
    look(this.fx.R.scene);
  }
  clear() {
    this.k = 0;
    this.now = 0;
    this.lamps(true);
    this.sheet.visible = this.edge.visible = false;
  }
  dispose() {
    this.lamps(true);
    for (const m of [this.sheet, this.edge]) {
      m.geometry.dispose();
      m.material.dispose();
    }
  }
}
