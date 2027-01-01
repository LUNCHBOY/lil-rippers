// Rendering: the frame. Shadows, one painted scene, a little glow, a fisheye "filmer" lens. How things are painted is in paint.js.
import * as THREE from 'three';
import { growTwigs } from './twigs.js';
import { T, define } from './tuning.js';
import { filesOf } from './local.js';
import { photo } from './paint.js';
import { hex } from './paint/palette.js';
import { L, refresh } from './paint/light.js';
import { Shadows } from './paint/shadows.js';
import { Sky, PLACE_SKY } from './paint/sky.js';
import { gather } from './paint/foliage.js';
import { slim } from './paint/slim.js';
import { OWN, drawn } from './paint/drawn.js';
import { clearTracks } from './paint/snow.js';
import { fsv, blurF, finalF, smoothF } from './paint/post.js';
import { EASY, SIZE, Pace, ease, clampSamples } from './paint/ease.js';
import { SAVE } from './rip/edition.js';
export { THREE };
const V3 = new THREE.Vector3(),
  srgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const LIN = new Uint16Array(256);
for (let i = 0; i < 256; i++) {
  const c = i / 255;
  LIN[i] = Math.round((c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4) * 65535);
}
let noiseCache = null;
export const G = {
  // shared uniforms
  time: { value: 0 },
  noise: {
    get value() {
      return (noiseCache ||= noiseTex());
    },
    set value(v) {
      noiseCache = v;
    },
  },
  sun: { value: new THREE.Vector3(0, 1, 0) },
  sunCol: { value: new THREE.Color(1, 0.94, 0.84) },
  /* what has been done to the snow on the ground: see tracks.js */
  track: [{ value: null }, { value: null }],
  trackAt: [{ value: new THREE.Vector4(1e6, 1e6, 0, 0) }, { value: new THREE.Vector4(1e6, 1e6, 0, 0) }],
  trackOf: [{ value: new THREE.Vector3() }, { value: new THREE.Vector3() }],
};
function raw(b64, T) {
  const s = atob(b64),
    u = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  return new T(u.buffer);
}
export function decodeGeo(d) {
  const g = new THREE.BufferGeometry(),
    q = raw(d.p, Uint16Array),
    n = d.n,
    P = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) P[i * 3 + k] = (q[i * 3 + k] / 65535) * d.ext[k] + d.min[k];
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  const nr = raw(d.nr, Int8Array),
    N = new Int8Array(n * 4);
  for (let i = 0; i < n; i++) {
    N[i * 4] = nr[i * 3];
    N[i * 4 + 1] = nr[i * 3 + 1];
    N[i * 4 + 2] = nr[i * 3 + 2];
  }
  g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true));
  g.attributes.normal.itemSize = 4;
  const c = raw(d.c, Uint8Array),
    st = c.length / n,
    C = new Uint16Array(n * 4);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) C[i * 4 + k] = LIN[c[i * st + k]];
    C[i * 4 + 3] = 65535;
  }
  g.setAttribute('color', new THREE.BufferAttribute(C, 4, true));
  g.glow = st === 4 ? c.filter((v, i) => i % 4 === 3) : null;
  if (d.uv) g.setAttribute('uv', new THREE.BufferAttribute(raw(d.uv, Float32Array), 2));
  if (d.uv1) g.setAttribute('uv1', new THREE.BufferAttribute(raw(d.uv1, Uint16Array), 2, true));
  if (d.j) {
    g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(raw(d.j, Uint8Array)), 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(raw(d.w, Uint8Array), 4, true));
  }
  g.setIndex(new THREE.BufferAttribute(raw(d.i, d.wide ? Uint32Array : Uint16Array), 1));
  return g;
}
function noiseTex() {
  // tileable fbm in r,g; grain in b; white in a
  const n = 256,
    d = new Uint8Array(n * n * 4),
    lat = (s, p) => {
      const r = new Float32Array(p * p);
      let x = s;
      for (let i = 0; i < r.length; i++) {
        x = (x * 16807) % 2147483647;
        r[i] = x / 2147483647;
      }
      return r;
    };
  const fb = (s, p0, oct) => {
    const o = new Float32Array(n * n);
    let a = 0.5,
      p = p0,
      tot = 0;
    for (let k = 0; k < oct; k++) {
      const L = lat(s + k * 97, p);
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          const u = (x / n) * p,
            v = (y / n) * p,
            i = u | 0,
            j = v | 0;
          let f = u - i,
            h = v - j;
          f = f * f * (3 - 2 * f);
          h = h * h * (3 - 2 * h);
          const I = (i + 1) % p,
            J = (j + 1) % p;
          o[y * n + x] +=
            a *
            ((L[j * p + i] * (1 - f) + L[j * p + I] * f) * (1 - h) + (L[J * p + i] * (1 - f) + L[J * p + I] * f) * h);
        }
      tot += a;
      a *= 0.5;
      p *= 2;
    }
    let mn = 9,
      mx = 0;
    for (const q of o) {
      mn = Math.min(mn, q);
      mx = Math.max(mx, q);
    }
    return o.map((q) => (q - mn) / (mx - mn));
  };
  const a = fb(11, 4, 5),
    b = fb(37, 8, 5),
    c = fb(71, 64, 2);
  for (let i = 0; i < n * n; i++) {
    d[i * 4] = a[i] * 255;
    d[i * 4 + 1] = b[i] * 255;
    d[i * 4 + 2] = c[i] * 255;
    d[i * 4 + 3] = Math.random() * 255;
  }
  const t = new THREE.DataTexture(d, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
/** what setGrade() may hold, and what each goes back to */
const REST = { sat: 1, contrast: 0, lift: 0, exposure: 1, tint: '#ffffff', vignette: 0, streaks: 0, streakColor: '#fff3d8', impact: 0, impactAt: 0.42, impactColors: ['#1e1b45', '#ff7a59'], center: [0, 0] }; // prettier-ignore
define(
  'grade',
  'Finish',
  {
    contrast: [0.24, 0, 1, 'Contrast'],
    sat: [1.12, 0, 1.6, 'Colour strength'],
    lift: [0, -1, 1, 'Lift the darks'],
    ink: ['#0d0a1c', 'color', 'Darkest colour'],
    touch: [0.85, 0, 1, 'Dark line where forms overlap'],
    bloom: [0.5, 0, 2, 'Glow on highlights'],
    vignette: [0.22, 0, 1, 'Darker corners'],
    sharp: [1.0, 0.5, 1.6, 'Picture size (1 = screen)'],
  },
  { note: 'After everything is drawn.' },
);
/** points of the screen for one of the page. The picture always has every one of them: a slow computer never gets a coarser one */
const SHARP_SET = new Set([0.5, 0.75, 1, 1.25]);
const savedSharp = () => {
  try {
    const v = JSON.parse((globalThis.window?.desktop?.saveStore || localStorage).getItem(SAVE))?.data?.settings?.sharp;
    return SHARP_SET.has(v) ? v : 1;
  } catch {
    return 1;
  }
};
const density = () => Math.min(devicePixelRatio || 1, 2);
const gradeN = { sat: 1, contrast: 0, lift: 0, exposure: 1, bloom: 0.5, vignette: 0, streaks: 0, impact: 0 };
export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    const r = (this.r = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      depth: false,
      powerPreference: 'high-performance',
      stencil: false,
    }));
    ease(r, () => this.rt);
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.NoToneMapping;
    r.outputColorSpace = THREE.LinearSRGBColorSpace;
    r.info.autoReset = false;
    r.shadowMap.autoUpdate = false;
    this.scene = new THREE.Scene();
    // the scene itself never moves. three.js does not know that, and worked out everything in it again for every picture: people who are hidden with all
    // their bones, every place one has been to. See rip/lean.js
    this.scene.matrixAutoUpdate = false;
    this.cam = new THREE.PerspectiveCamera(60, 1, 0.05, 1200);
    this.pace = EASY ? new Pace() : null; // on a phone: how many pictures a second
    this.lens = { fov: 62, fish: 0.35 };
    this.skipPost = false;
    this.lost = false;
    const gl = r.getContext?.(),
      hasHalfFloatRT =
        typeof gl?.getExtension !== 'function'
          ? true
          : !!(r.capabilities?.isWebGL2
              ? gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')
              : gl.getExtension('EXT_color_buffer_half_float')),
      rtType = hasHalfFloatRT ? THREE.HalfFloatType : THREE.UnsignedByteType,
      opt = { type: rtType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.rt = new THREE.WebGLRenderTarget(4, 4, { ...opt, samples: clampSamples(SIZE.samples(density()), r.capabilities?.maxSamples), depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }); // prettier-ignore
    this.b1 = new THREE.WebGLRenderTarget(4, 4, { ...opt, depthBuffer: false });
    this.b2 = this.b1.clone();
    this.last = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }); // prettier-ignore
    this.fsScene = new THREE.Scene();
    this.fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.quad.frustumCulled = false;
    this.fsScene.add(this.quad);
    const m = (f, u) =>
        new THREE.ShaderMaterial({
          glslVersion: THREE.GLSL3,
          vertexShader: fsv,
          fragmentShader: f,
          uniforms: u,
          depthTest: false,
          depthWrite: false,
        }),
      f = (v) => ({ value: v }),
      col = () => f(new THREE.Vector3(1, 1, 1));
    this.blur = m(blurF, { tA: f(null), uD: f(new THREE.Vector2()), uT: f(0) });
    this.fin = m(finalF, {
      tA: f(this.rt.texture),
      tB: f(this.b1.texture),
      tD: f(this.rt.depthTexture),
      uCam: f(new THREE.Vector4()),
      uTouch: L.uTouch,
      uRes: f(new THREE.Vector2()),
      uTime: G.time,
      uTape: f(0),
      uSlow: f(0),
      uExpo: f(1),
      uBase: f(1),
      uSat: f(1.12),
      uFish: f(0.35),
      uAsp: f(1),
      uFade: f(0),
      uFadeC: f(new THREE.Color(0, 0, 0)),
      uFocus: f(0),
      uPunch: f(0),
      uBloom: f(0.5),
      uCon: f(0),
      uLift: f(0),
      uVig: f(0),
      uStreak: f(0),
      uStreakC: col(),
      uImp: f(0),
      uImpT: f(0.42),
      uImpA: col(),
      uImpB: col(),
      uInk: col(),
      uTint: col(),
      uMid: f(new THREE.Vector2()),
      uScale: f(1),
    });
    this.u = this.fin.uniforms;
    this.smooth = m(smoothF, { tA: f(this.last.texture), uPx: f(new THREE.Vector2()) });
    this.shadows = new Shadows(this.scene, r.capabilities?.maxTextureSize);
    this.sun = this.shadows.sun;
    this.scene.add(this.sun, this.sun.target);
    this.dome = new Sky();
    this.env = { texture: null, dispose() {} }; // older code asks for it; painted things don't mirror a photograph
    this.rich = 0;
    this.inks = new Map();
    this.grades = [];
    this.at = new THREE.Vector3();
    canvas.addEventListener?.('webglcontextlost', (e) => {
      e?.preventDefault?.();
      this.lost = true;
      globalThis.window?.desktop?.logError?.('webgl: context lost');
    });
    canvas.addEventListener?.('webglcontextrestored', () => {
      this.lost = false;
      this.stale = true;
      this.size();
      if (this.r?.shadowMap) this.r.shadowMap.needsUpdate = true;
      globalThis.window?.desktop?.logError?.('webgl: context restored');
    });
    const again = () => (this.stale = true);
    addEventListener('resize', again);
    // the picture has the shape of its canvas, whether or not anybody says that the window has changed
    if (globalThis.ResizeObserver) new ResizeObserver(again).observe(canvas);
    T.grade.sharp = savedSharp();
    this.size();
  }
  /** somebody stands close, to be looked at: painted larger than it is shown on a coarse screen, until sharpen(false) */
  sharpen(on) {
    if (on === !!this.full) return;
    this.full = on;
    this.stale = true;
  }
  size() {
    const w = this.canvas.clientWidth || innerWidth || 1280,
      h = this.canvas.clientHeight || innerHeight || 720,
      maxDim = Math.min(
        3840,
        this.r.capabilities?.maxTextureSize || 4096,
        this.r.capabilities?.maxRenderbufferSize || 4096,
      ),
      maxH = Math.min(2160, maxDim),
      d = Math.min(density(), maxDim / Math.max(1, w), maxH / Math.max(1, h)),
      s = this.full ? Math.max(T.grade.sharp, 1.5) : T.grade.sharp,
      k = d > 1.4 ? Math.min(1, s) : Math.max(0.5, s);
    this.r.setPixelRatio(1);
    this.W = Math.max(2, Math.min(maxDim, Math.round(w * d)));
    this.H = Math.max(2, Math.min(maxH, Math.round(h * d)));
    this.r.setSize(this.W, this.H, false);
    this.sharp = T.grade.sharp;
    this.stale = false;
    this.rt.samples = clampSamples(SIZE.samples(d), this.r.capabilities?.maxSamples);
    const rk = Math.min(k, maxDim / Math.max(1, this.W), maxDim / Math.max(1, this.H));
    this.rt.setSize(Math.max(2, Math.round(this.W * rk)), Math.max(2, Math.round(this.H * rk)));
    this.u.uScale.value = this.rt.width / this.W;
    this.last.setSize(this.W, this.H);
    this.smooth.uniforms.uPx.value.set(1 / this.W, 1 / this.H);
    this.b1.setSize(this.W >> 3 || 1, this.H >> 3 || 1);
    this.b2.setSize(this.W >> 3 || 1, this.H >> 3 || 1);
    this.u.uRes.value.set(this.W, this.H);
    this.asp = w / h;
    this.u.uAsp.value = this.asp;
  }
  /** Sky, sun, light and haze of a place, from plain JSON (see paint/sky.js). sun: only for the old places, a direction */
  setSky(json, sun) {
    const d = this.dome.set(json, sun);
    this.scene.background = null;
    this.scene.environment = null;
    if (!this.dome.mesh.parent) this.scene.add(this.dome.mesh);
    this.rich = d.rich ?? 0;
    this.u.uBase.value = d.expo || this.u.uExpo.value;
    this.skyExpo = json === 'winter' ? d.expo : 0;
    this.pace?.place(JSON.stringify(json));
    this.shadows.reach(d.reach); // `reach` in a sky: metres of shadow round the player, 60 if it says nothing
    this.shadows.attach(); // before anything is compiled: materials are built for the number of lights they meet
    G.sunCol.value.setRGB(1.3, 1.22, 1.06);
    refresh(G.time.value, G.sun.value);
    return d;
  }
  /** How bright a place is. A place made from photographs also brings numbers for developing its picture like the phone did (white, punch, sat,
   *  ambient, snowlight). They belong to the older, realistic picture: here the sky decides, and a snowy place gets the winter one */
  look({ expo }) {
    this.u.uExpo.value = this.skyExpo || expo || 1.75;
  }
  /** A look for a moment: { sat, contrast, lift, exposure, bloom, tint, vignette 0..1, streaks 0..1, streakColor, impact 0..1,
   *  impactColors: [dark, light], impactAt 0..1, center: [x, y] -1..1, in: seconds, hold: seconds, out: seconds }.
   *  It comes in, holds and fades by itself. Returns { stop() }. Several can run at once */
  setGrade(o = {}) {
    const g = { in: 0.06, hold: 0.25, out: 0.4, ...o, t: 0, stop: () => (g.t = Math.max(g.t, g.in + g.hold)) };
    this.grades.push(g);
    if (this.grades.length > 12) this.grades.shift();
    return g;
  }
  grade(dt) {
    const u = this.u,
      q = T.grade,
      n = gradeN;
    n.sat = q.sat;
    n.contrast = q.contrast;
    n.lift = q.lift - this.rich;
    n.exposure = 1;
    n.bloom = q.bloom;
    n.vignette = q.vignette;
    n.streaks = 0;
    n.impact = 0;
    let tint = 0;
    u.uTint.value.set(1, 1, 1);
    for (let i = this.grades.length - 1; i >= 0; i--) {
      const g = this.grades[i];
      g.t += dt;
      const k = g.t < g.in ? g.t / Math.max(g.in, 1e-3) : 1 - (g.t - g.in - g.hold) / Math.max(g.out, 1e-3),
        m = Math.min(1, k),
        a = m * m * (3 - 2 * m);
      if (k <= 0) {
        this.grades.splice(i, 1);
        continue;
      }
      if (g.sat !== undefined) n.sat *= 1 + (g.sat - 1) * a;
      if (g.exposure !== undefined) n.exposure *= 1 + (g.exposure - 1) * a;
      if (g.bloom !== undefined) n.bloom *= 1 + (g.bloom - 1) * a;
      if (g.contrast !== undefined) n.contrast += g.contrast * a;
      if (g.lift !== undefined) n.lift += g.lift * a;
      if (g.vignette) n.vignette = Math.max(n.vignette, g.vignette * a);
      if (g.streaks) n.streaks = Math.max(n.streaks, g.streaks * a);
      if (g.impact) n.impact = Math.max(n.impact, g.impact * a);
      if (g.tint) {
        tint = Math.max(tint, a);
        V3.set(...hex(g.tint));
        u.uTint.value.lerp(V3, a);
      }
      if (g.streaks) u.uStreakC.value.set(...srgb(g.streakColor || REST.streakColor));
      if (g.impact) {
        const c = g.impactColors || REST.impactColors;
        u.uImpA.value.set(...srgb(c[0]));
        u.uImpB.value.set(...srgb(c[1]));
        u.uImpT.value = g.impactAt ?? REST.impactAt;
      }
      if (g.streaks || g.impact) u.uMid.value.set(...(g.center || REST.center));
    }
    u.uCon.value = n.contrast;
    u.uLift.value = n.lift;
    u.uVig.value = n.vignette;
    u.uStreak.value = n.streaks;
    u.uImp.value = n.impact;
    u.uBloom.value = n.bloom;
    u.uTint.value.multiplyScalar(n.exposure);
    // a picture that broke off half way never put the colours back: every one after it would be stronger than the last
    if (this.midway) u.uSat.value = this.satWas;
    this.midway = true;
    this.satWas = u.uSat.value;
    u.uSat.value *= n.sat;
    const lift = q.lift - this.rich;
    if (
      q.contrast !== this.inkContrast ||
      q.sat !== this.inkSat ||
      q.ink !== this.inkColor ||
      lift !== this.inkLift
    ) {
      this.inkContrast = q.contrast;
      this.inkSat = q.sat;
      this.inkColor = q.ink;
      this.inkLift = lift;
      u.uInk.value.set(...srgb(q.ink));
      for (const [h, c] of this.inks) this.mix(h, c);
    }
  }
  /** What to draw in the scene so that it is seen as this colour (#rrggbb): the last touch of paint/post.js, backwards, without
   *  looks from setGrade(). The very brightest come out a little softer. Shared, and kept right when the place changes: don't change it */
  ink(h) {
    let c = this.inks.get(h);
    if (!c) this.inks.set(h, this.mix(h, (c = new THREE.Color())));
    return c;
  }
  mix(h, c) {
    const q = T.grade,
      rich = this.rich - q.lift,
      dark = srgb(q.ink),
      tone = (v) => {
        v += (v * v * (3 - 2 * v) - v) * q.contrast;
        return v + (v * Math.sqrt(v) - v) * rich;
      };
    let p = srgb(h).map((v, i) => {
      const to = (v - dark[i]) / (1 - dark[i]);
      let lo = 0,
        hi = 1;
      for (let n = 0; n < 24; n++) tone((lo + hi) / 2) < to ? (lo = (lo + hi) / 2) : (hi = (lo + hi) / 2);
      return (lo + hi) / 2;
    });
    const l = p[0] * 0.3 + p[1] * 0.55 + p[2] * 0.15;
    p = p.map((v) => Math.min(1, Math.max(0, l + (v - l) / Math.max(q.sat, 0.1))));
    p = p.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    const m = Math.max(...p),
      up = m > 0.92 ? Math.min(1.3, 0.92 - Math.log(Math.max(1e-3, 1 - (m - 0.92) / 0.08)) / 2.2) / m : 1;
    return c.setRGB(...p.map((v) => v * up));
  }
  /** Screen position (0..1) of a world point, accounting for the fisheye. z<0 when behind. */
  project(p, out = new THREE.Vector3()) {
    out.copy(p).project(this.cam);
    const beh = out.z > 1 ? -1 : 1,
      f = this.u.uFish.value;
    if (f > 0.01) {
      const m = Math.hypot(this.asp, 1),
        x = (out.x * this.asp) / m,
        y = out.y / m,
        r = Math.hypot(x, y) || 1e-5,
        s = Math.atan(r * Math.tan(f)) / f / r;
      out.x = (x * s * m) / this.asp;
      out.y = y * s * m;
    }
    out.set(out.x * 0.5 + 0.5, 0.5 - out.y * 0.5, beh);
    return out;
  }
  /** older code: photograph the street to light people with. Painted people take their light from the sky and the lamps */
  captureEnv() {}
  setLens(fov, fish) {
    this.lens.fov = fov;
    this.lens.fish = fish;
  }
  render(dt, ball) {
    if (this.lost) return;
    const { r, u, cam } = this,
      f = Math.max(this.lens.fish, 0.0101);
    // a new size wipes the canvas, so it only ever happens here, just before drawing: done after, it shows one black frame
    if (this.stale || this.sharp !== T.grade.sharp) this.size();
    r.info.reset();
    // the scene is drawn wide and flat, then bent; fov is what you see top to bottom through the middle
    const m = Math.hypot(this.asp, 1),
      half = Math.tan((this.lens.fov * Math.PI) / 360),
      grow = 1 / ((Math.tan(f / m) / Math.tan(f)) * m);
    cam.fov = (Math.atan(half * (this.lens.fish > 0.01 ? grow : 1)) * 360) / Math.PI;
    cam.fov = Math.min(cam.fov, 135);
    cam.aspect = this.asp;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    u.uFish.value = this.lens.fish;
    L.uPix.value = (2 * half) / this.H;
    G.time.value += dt;
    refresh(G.time.value, G.sun.value);
    this.grade(dt);
    u.uCam.value.set(1 / cam.near, 1 / cam.near - 1 / cam.far, Math.tan((cam.fov * Math.PI) / 360), T.grade.touch);
    const dirty = this.shadows.update(this.at.copy(ball ? ball.position : cam.position), cam);
    r.shadowMap.needsUpdate = dirty.length > 0;
    r.setRenderTarget(this.rt);
    r.render(this.scene, cam);
    this.shadows.show();
    if (this.skipPost) {
      u.uSat.value = this.satWas;
      if (dt > 0 && dt < 0.2 && document.visibilityState === 'visible') this.pace?.took(dt);
      return;
    }
    const q = this.quad,
      B = this.blur.uniforms;
    q.material = this.blur;
    B.tA.value = this.rt.texture;
    B.uD.value.set(1.6 / this.b1.width, 0);
    B.uT.value = 1.02;
    r.setRenderTarget(this.b2);
    r.render(this.fsScene, this.fsCam);
    B.tA.value = this.b2.texture;
    B.uD.value.set(0, 1.6 / this.b1.height);
    B.uT.value = 0;
    r.setRenderTarget(this.b1);
    r.render(this.fsScene, this.fsCam);
    q.material = this.fin;
    r.setRenderTarget(this.last);
    r.render(this.fsScene, this.fsCam);
    q.material = this.smooth;
    r.setRenderTarget(null);
    r.render(this.fsScene, this.fsCam);
    u.uSat.value = this.satWas;
    this.midway = false;
    if (dt > 0 && dt < 0.2 && document.visibilityState === 'visible') this.pace?.took(dt);
  }
}
const pack = new Map(); // small textures arrive together in one file
/** nothing is fetched before somebody wants one of them: painted places never do, and it is thirteen megabytes */
export const loadTextures = async () => {};
let packed;
const unpack = async () => {
  const r = await fetch('data/textures.json');
  if (!r.ok) throw new Error('could not load textures');
  for (const t of await r.json()) {
    const s = atob(t.jpg),
      u = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    pack.set(t.name, URL.createObjectURL(new Blob([u], { type: 'image/jpeg' })));
  }
};
export const loadImage = async (url) => {
  if (url.startsWith('data/')) await (packed ||= unpack());
  return new Promise((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => no(new Error('could not load ' + url));
    i.src = pack.get(url) || url;
  });
};
const texCache = new Map(),
  DOT = document.createElement('canvas');
DOT.width = DOT.height = 1;
let maxAni = 8;
export function tex(url, srgb = false) {
  if (texCache.has(url)) return texCache.get(url);
  const t = new THREE.Texture();
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = maxAni;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  // every file is a photograph, and photographs only lend their average colour. The pictures themselves never reach the graphics card
  const flat = srgb && photo(t, url);
  t.ready = !srgb
    ? Promise.resolve()
    : loadImage(url).then((i) => {
        flat(i);
        t.image = DOT;
        t.needsUpdate = true;
      });
  texCache.set(url, t);
  return t;
}
/** a picture that is missing leaves its thing grey; it never stops the game */
export const texturesReady = () => Promise.allSettled([...texCache.values()].map((t) => t.ready));

/** what the old streets are made of, in paint: [kind, more] */
const STREET = {
  metal: ['metal', { metal: 0.35, gloss: 0.5 }],
  chrome: ['metal', { metal: 0.95 }],
  chain: ['metal', { metal: 0.2, gloss: 0 }],
  glass: ['prop', { gloss: 0.9, drift: 0.5, stroke: 2.2 }],
  leaf: ['leaf', {}],
  glow: ['prop', {}],
  plastic: ['prop', { gloss: 0.5 }],
  paint: ['wall', { gloss: 0.15, stroke: 2.4 }],
  matte: ['wall', {}],
  linen: ['wall', { gloss: 0 }],
  snow: ['ground', { gloss: 0 }],
  vault: ['wall', { drift: 0 }],
  wet: ['ground', { wet: true }],
  marble: ['ground', { gloss: 0.4 }],
  wood: ['prop', { gloss: 0, drift: 0.5 }],
  snow: ['snow', {}],
  linen: ['prop', { gloss: 0 }],
  banner: ['prop', { gloss: 0 }],
};
const GROUND = /asphalt|floor|pave|cobble|slabs|cotto|conc$|marble|wet/;
/** small painted things: signs, flags. The second number of uv says how freely a corner moves in the wind (0 = nailed down). A few
 *  centimetres at most, so the still shape that balls bounce off stays true */
function sway(s) {
  s.vertexShader = s.vertexShader
    .replace(
      '#include <common>',
      '#include <common>\nuniform vec4 uWind; vec2 swayAt(){ float a=uWind.y*2.3+position.y*3.2-position.x*5.5, b=uWind.y*3.7+position.x*9.; return vec2(sin(a)*.7+sin(b)*.3, cos(a))*uv.y*uWind.z; }',
    )
    .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n objectNormal.x += swayAt().y*.55;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += vec3(.35,0.,1.)*(swayAt().x*.045);');
}
/** where pictures called own:<name> come from: the folder of the place that is being loaded */
let ownDir = 'local/';
/** One material of an old street: its photograph becomes a flat colour, its baked light says where it is closed in or lit by lamps */
export function streetMat(name, lm, lmRange, thin) {
  if (name === 'neon') {
    const m = new THREE.MeshBasicMaterial({ vertexColors: true });
    m.color.setScalar(1.5);
    return m;
  }
  if (OWN[name.slice(4)] && name.startsWith('own:')) return ownMat(name.slice(4), lm, lmRange, thin);
  const ph = name.startsWith('ph:'),
    own = name.startsWith('own:'),
    base = ph ? name.slice(3).split('/')[1] : name,
    [kind, more] = STREET[name] || [ph ? 'prop' : GROUND.test(name) ? 'ground' : 'wall', ph ? { gloss: 0.1 } : {}],
    o = { vertexColors: true };
  if (ph) o.map = tex(`data/ph/${base}_c.jpg`, true);
  else if (own) o.map = tex(`${ownDir}tex/${name.slice(4)}_c.jpg`, true);
  else if (!STREET[name] || /wood|wet|marble/.test(name))
    o.map = tex(`data/tex/${{ marble: 'plaster', wet: 'asphalt', wet2: 'asphalt' }[name] || name}_c.jpg`, true);
  o.map?.ready?.catch(() => console.warn('no picture for ' + name));
  if (name === 'leaf' || name === 'linen' || name === 'banner') o.side = THREE.DoubleSide;
  if (name === 'chain') {
    o.alphaTest = 0.4;
    o.side = THREE.DoubleSide;
  }
  const m = new THREE.MeshLambertMaterial(o);
  m.userData = { kind, brush: 1, ...more };
  if (thin) m.userData.thin = m.transparent = true;
  if (name === 'glow') m.emissive.set(0xffd58a);
  if (name === 'banner') m.onBeforeCompile = sway;
  if (lm) {
    m.lightMap = lm;
    lm.channel = 1;
    m.lightMapIntensity = lmRange;
  }
  return m;
}
/** What a place brought its own photograph for (own:<name>): a flat colour, and lines where they say what it is. The photographs stay unused */
function ownMat(name, lm, lmRange, thin) {
  const [color, lines] = OWN[name] || ['#c9c0c4'],
    m = new THREE.MeshLambertMaterial({ vertexColors: true, map: drawn(lines), color });
  m.userData = { kind: 'wall', brush: 1, drift: name === 'stucco' ? 0 : 0.5, stucco: name === 'stucco' };
  if (thin) m.userData.thin = m.transparent = true;
  if (lm) {
    m.lightMap = lm;
    lm.channel = 1;
    m.lightMapIntensity = lmRange;
  }
  return m;
}
/** without the faces of one exact colour: the dark cones that stood inside the older firs would show through the new ones */
function without(geo, [r, g, b]) {
  const c = geo.attributes.color.array,
    k = geo.attributes.color.itemSize,
    I = geo.index.array,
    q = [LIN[r], LIN[g], LIN[b]],
    on = (i) => q.every((v, j) => c[i * k + j] === v);
  const keep = [];
  for (let i = 0; i < I.length; i += 3) if (!on(I[i])) keep.push(I[i], I[i + 1], I[i + 2]);
  geo.setIndex(keep);
  return geo;
}
/** pale plaster with dirt baked into its corners (the birches of the snow house): one flat tone */
function flat(geo) {
  const c = geo.attributes.color;
  for (let i = 0; i < c.count; i++) if (Math.min(c.getX(i), c.getY(i), c.getZ(i)) > 0.4) c.setXYZ(i, 0.86, 0.81, 0.76);
}
/** look: another set of files for the same place, such as data/perugia_blocks.json. The sky is shared */
export async function loadPlace(R, id, look = '', onProgress = () => {}) {
  const file = look ? `${id}_${look}` : id;
  const get = async (u, k) => {
    const r = await fetch(u);
    if (!r.ok) throw new Error('could not load ' + u);
    const j = await r.json();
    onProgress(k);
    return j;
  };
  ownDir = filesOf(id);
  const d = await get(`${filesOf(id)}${file}.json`, 0.3);
  /* where hands can hold on. A place without the file has no holds, and is otherwise the same */
  d.holds = await get(`${filesOf(id)}holds_${id}.json`, 0.3).catch(() => null);
  const g = new THREE.Group();
  const lm = d.lm ? new THREE.Texture(await loadImage(`${filesOf(id)}lm_${file}.jpg`)) : null;
  if (lm) {
    lm.colorSpace = THREE.SRGBColorSpace;
    lm.flipY = true;
    lm.anisotropy = 4;
    lm.needsUpdate = true;
  }
  onProgress(0.5);
  R.setSky(d.look || PLACE_SKY[d.name] || (d.mesh.snow ? 'winter' : 'gold'), d.sun);
  clearTracks();
  onProgress(0.65);
  for (const [k, m] of Object.entries(d.mesh)) {
    const far = k.startsWith('far:'),
      name = far ? k.slice(4) : k,
      geo = name === 'matte' && d.cards ? without(decodeGeo(m), [34, 48, 29]) : decodeGeo(m),
      light = far || !m.uv1 ? null : lm,
      fine = /^(ph:|neon|glow|leaf|chain|glass|snow|banner)/.test(name) ? null : slim(geo);
    if (d.cards && name === 'plaster') flat(geo);
    const bush = name === 'leaf' && gather(geo);
    if (bush) g.add(bush);
    if (fine) {
      const w = new THREE.Mesh(fine, streetMat(name, light, d.lm, true));
      w.name = k + ' lines';
      w.matrixAutoUpdate = false;
      g.add(w);
    }
    const o = new THREE.Mesh(geo, streetMat(name, light, d.lm));
    if (name === 'neon') o.castShadow = o.receiveShadow = false;
    o.castShadow = !far && name !== 'leaf';
    o.receiveShadow = !far;
    o.name = k;
    o.matrixAutoUpdate = false;
    if (name === 'chain') o.castShadow = false;
    g.add(o);
  }
  if (d.cards) growTwigs(d.cards, g);
  g.userData.staticPlace = true;
  R.scene.add(g);
  d.group = g;
  return d;
}
