// The winner and those who clap, alive: the bodies themselves, drawn anew for every picture of the screen, and behind them the ground with its rays
// and the paper that falls. It all goes onto the canvas under the page, so the page over it lets that through.
//
//   const L = live(app, [{ box, person, act, mid, tall, turn, start, mood }], { ground, rays })
//     box: the element they stand in. Its place on the screen is theirs, wherever the page puts it, and an arm may reach out of it
//     act: 'big' for the winner, 'clap'.   mid, tall, turn, start: as in people.js
//   L.step(dt) every frame instead of the room.   L.dispose()
import { THREE, G } from '../../render.js';
import { newActor } from '../../anim/pick.js';
import { bodyReady } from '../../body/body.js';
import { heightOf } from '../../net/cast.js';
import { lookOf } from '../../ui/figure.js';
import { HIGH } from './people.js';
const PAPER = ['#f2552c', '#ffd56b', '#fff1d6', '#e8447a', '#8fe3cf', '#3f4bd1'],
  MANY = 64,
  TAU = Math.PI * 2;
const flat = (geometry, more) => {
  const m = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, depthTest: false, depthWrite: false, ...more })); // prettier-ignore
  m.frustumCulled = false;
  return m;
};
/** nine rays out of the middle, once round in a minute */
function sun(colour) {
  const at = [];
  for (let i = 0; i < 9; i++) for (const a of [null, (i / 9) * TAU, (i / 9) * TAU + 0.34]) at.push(a === null ? 0 : Math.cos(a) * 3, a === null ? 0 : Math.sin(a) * 3, 0); // prettier-ignore
  return flat(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at, 3)), { color: colour }); // prettier-ignore
}
/** a few big pieces of paper that turn as they fall. Nothing small, nothing that glitters */
function paper() {
  const r = (i, k) => (Math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1,
    P = Array.from({ length: MANY }, (_, i) => ({ x: Math.abs(r(i, 1)), y: -Math.abs(r(i, 2)) * 1.5 - 0.05, v: 0.16 + Math.abs(r(i, 3)) * 0.12, s: 0.032 + Math.abs(r(i, 4)) * 0.028, a: r(i, 5) * 6, w: 1.6 + Math.abs(r(i, 6)) * 2 })), // prettier-ignore
    m = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 1.24), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, depthTest: false, depthWrite: false }), MANY), // prettier-ignore
    o = new THREE.Object3D(),
    c = new THREE.Color();
  m.frustumCulled = false;
  P.forEach((_, i) => m.setColorAt(i, c.set(PAPER[i % PAPER.length])));
  // the picture is two high and 2 * wide across
  m.fall = (t, wide) => {
    P.forEach((p, i) => {
      const down = p.y + p.v * t,
        f = Math.cos(t * p.w + p.a);
      o.position.set(((p.x + Math.sin(t * 0.7 + p.a) * 0.018) * 2 - 1) * wide, 1.2 - ((down + 1.6) % 1.75) * 2, 0);
      o.rotation.z = -(p.a + t * 0.5);
      o.scale.set(p.s, p.s * (0.25 + 0.75 * Math.abs(f)), 1);
      if (down < -0.1) o.scale.setScalar(0);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  };
  return m;
}
/** 'big' ends with the arms up and still. The winner sways on between the same two sides, and every few seconds bounces twice, arms up all the time */
const SWAY = { from: 1.4, back: 0.84 },
  HOPS = { every: 2.4, first: 1.5, long: 0.34, high: 0.065 };
const hop = (t) => {
  const u = ((t - HOPS.first) % HOPS.every) / HOPS.long;
  return t < HOPS.first || u > 2 ? 0 : 4 * (u % 1) * (1 - (u % 1)) * HOPS.high;
};
class Player {
  constructor(o, i) {
    const p = o.person,
      a = (this.a = newActor(null, p.id, null, { ...p, look: lookOf(p) })),
      tall = Math.max(0.8, heightOf(p));
    Object.assign(this, o, { t: 0, pace: 1 - (i % 3) * 0.06 }); // nobody claps in step with the others
    // the light comes from the side they look to, so the face is always lit
    const from = (this.from = Math.atan2(G.sun.value.x, G.sun.value.z) + (o.turn > 0 ? -0.5 : 0.5)),
      // everybody the same way in the picture: a child is a little smaller, never lost
      see = o.tall * (Math.max(tall, 1.35) * 0.35 + tall * 0.65);
    this.y = HIGH + tall * o.mid + (see - o.tall * tall) * 0.36;
    this.see = see / 2;
    a.hold = 0;
    a.gy = HIGH;
    a.pos.set(0, HIGH, 0);
    a.yaw = a.face = from + o.turn;
    this.move(0.5);
    a.emote(o.act, 1e9);
    this.on = true;
    this.move(o.start + i * 0.13);
  }
  move(secs) {
    const { a } = this;
    for (let left = secs * this.pace; left > 1e-5; left -= 1 / 60) {
      const dt = Math.min(left, 1 / 60),
        act = a.an.act;
      if (this.on) this.t += dt;
      a.mood = this.mood;
      if (this.on && this.act === 'big' && act?.t > SWAY.from) act.t -= SWAY.back;
      a.update(dt, HIGH);
    }
    this.up = this.act === 'big' ? hop(this.t) : 0; // their feet are out of the picture
  }
}
export function live(app, people, { ground, rays }) {
  const { R } = app,
    r = R.r,
    back = new THREE.Scene(),
    side = new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1),
    stars = sun(rays),
    bits = paper(),
    scene = new THREE.Scene(),
    light = new THREE.DirectionalLight('#fff0d8', 2.4),
    cam = new THREE.PerspectiveCamera(16, 1, 0.1, 40),
    clear = new THREE.Color(ground),
    old = new THREE.Color(),
    out = new THREE.Scene(),
    // the picture is kept in plain numbers of light: here they become what a screen shows
    copy = flat(new THREE.PlaneGeometry(2, 2), {});
  copy.material.dispose();
  copy.material = new THREE.ShaderMaterial({
    uniforms: { tA: { value: null } },
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: 'uniform sampler2D tA;varying vec2 v;void main(){vec3 c=clamp(texture2D(tA,v).rgb,0.,1.);gl_FragColor=vec4(mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)),1.);}', // prettier-ignore
    depthTest: false,
    depthWrite: false,
  });
  out.add(copy);
  bits.renderOrder = 1;
  back.add(stars, bits);
  light.position.copy(G.sun.value);
  scene.add(light, new THREE.AmbientLight('#e6c9dc', 1.9));
  const here = [];
  let time = 0,
    gone = false;
  (async () => {
    await bodyReady;
    for (const [i, p] of people.entries()) {
      if (gone) return;
      try {
        here[i] = new Player(p, i);
      } catch (e) {
        console.warn('cup: no picture of them', e);
      }
      await new Promise((ok) => setTimeout(ok));
    }
  })();
  return {
    step(dt) {
      time += dt;
      for (const p of here) p?.move(dt);
      if (document.hidden) return;
      if (R.stale) R.size();
      const page = R.canvas.getBoundingClientRect(),
        was = [r.getRenderTarget(), r.getClearColor(old), r.getClearAlpha(), r.autoClear, r.shadowMap.needsUpdate],
        wide = page.width / page.height;
      r.shadowMap.needsUpdate = false;
      r.autoClear = false;
      r.setRenderTarget(R.rt);
      r.setClearColor(clear, 1);
      r.clear();
      side.left = -wide;
      side.right = wide;
      side.updateProjectionMatrix();
      stars.scale.setScalar(Math.max(1, wide));
      stars.rotation.z = (-time / 60) * TAU;
      bits.fall(time, wide);
      r.render(back, side);
      for (const p of here) {
        const b = p?.box.getBoundingClientRect();
        if (!b?.height) continue;
        const far = p.see / Math.tan((cam.fov * Math.PI) / 360);
        cam.aspect = b.width / b.height;
        // their box is the picture, and the page is so much more of the same picture
        cam.setViewOffset(b.width, b.height, page.left - b.left, page.top - b.top, page.width, page.height);
        cam.position.set(Math.sin(p.from) * far, p.y + 0.04 - p.up, Math.cos(p.from) * far);
        cam.lookAt(0, p.y - p.up, 0);
        r.clearDepth();
        scene.add(p.a.root);
        r.render(scene, cam);
        p.a.root.removeFromParent();
      }
      copy.material.uniforms.tA.value = R.rt.texture;
      r.setRenderTarget(null);
      r.render(out, side);
      r.setRenderTarget(was[0]);
      r.setClearColor(was[1], was[2]);
      r.autoClear = was[3];
      r.shadowMap.needsUpdate = was[4];
    },
    dispose() {
      if (gone) return;
      gone = true;
      for (const p of here) p?.a.body.dispose?.();
      for (const m of [stars, bits, copy]) m.geometry.dispose(), m.material.dispose();
      bits.dispose();
      R.render(1e-4, app.focus); // the room is what lies under the next page
    },
  };
}
