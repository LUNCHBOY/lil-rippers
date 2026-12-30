// Pictures of the cast for the cup: the same bodies and the same movements as everywhere, cut out, as a strip of moments.
//
//   who(id)                                   the person behind an id, somebody made by hand too
//   reel(R, person, { act, n, fps, w, h, mid, tall, turn, start }) -> { w, h, n, fps, canvas }     cached. One frame is drawn per call of the
//                                             renderer, so ask early: reel(...) returns at once and fills in. .ready is a promise
//   film(reel, cls) -> <canvas> that plays it. It stops by itself when it leaves the page
//     pong: it plays there and back.   act: an emote of anim/poses.js: pump big clap wave comeon bow groove, or '' for standing about
//     mood: the face, cupGlad or cupJoy
//     mid, tall: which part of them, in shares of their height: the middle and how much
//     over: so many more rows of the picture above that part, for a hand that waves high. h counts them too
import { THREE, G } from '../../render.js';
import { newActor } from '../../anim/pick.js';
import { bodyReady } from '../../body/body.js';
import { MOODS } from '../../body/face.js';
import { CAST, personOf } from '../../cast/index.js';
import { all, use, find, heightOf } from '../../net/cast.js';
import { lookOf } from '../../ui/figure.js';
// Everybody here is a friend who is looking forward to this: round open eyes, high soft brows, a real smile. The emotes bring a sly face
// of their own, so the pictures never use it: no slanted brows, no narrowed eyes, no smirk
Object.assign(MOODS, {
  cupGlad: { open: 1.06, low: 0.06, tilt: 0.14, by: 0.95, ba: 0.3, bc: 0.5, one: 0, mw: 1.85, mc: 1.05, mo: 0.75, teeth: 0.7, tg: 0.4, skew: 0.05, mx: 0, red: 1.15 }, // prettier-ignore
  cupJoy: { open: 1.1, low: 0.08, tilt: 0.14, by: 1.2, ba: 0.32, bc: 0.55, one: 0, mw: 2, mc: 1.15, mo: 1.3, teeth: 0.4, tg: 0.8, skew: 0, mx: 0, red: 1.25 }, // prettier-ignore
});
const HIGH = 300; // metres over everything, where nothing throws a shadow on them
export function who(id) {
  if (!all().length) use(CAST);
  return find(id) || personOf(id);
}
let booth = null;
function setup() {
  const scene = new THREE.Scene(),
    sun = new THREE.DirectionalLight('#fff0d8', 2.4);
  scene.add(sun, new THREE.AmbientLight('#e6c9dc', 1.9));
  return { scene, sun, cam: new THREE.PerspectiveCamera(16, 1, 0.1, 40), mask: new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }) }; // prettier-ignore
}
/** one picture of what stands in the booth, in colour and in plain white: the second says where they are */
function shoot(R, w, h, x, at) {
  const r = R.r,
    { scene, cam, mask } = booth,
    rt = (booth.rt?.width === w && booth.rt.height === h && booth.rt) || new THREE.WebGLRenderTarget(w, h, { samples: 4, colorSpace: THREE.SRGBColorSpace }), // prettier-ignore
    old = [r.getRenderTarget(), r.getClearColor(new THREE.Color()), r.getClearAlpha(), r.shadowMap.needsUpdate];
  if (rt !== booth.rt) booth.rt?.dispose();
  booth.rt = rt;
  r.setClearColor(0, 0);
  r.shadowMap.needsUpdate = false;
  const [px, on] = [null, mask].map((m) => {
    scene.overrideMaterial = m;
    r.setRenderTarget(rt);
    r.clear();
    r.render(scene, cam);
    const b = new Uint8Array(w * h * 4);
    r.readRenderTargetPixels(rt, 0, 0, w, h, b);
    return b;
  });
  scene.overrideMaterial = null;
  r.setRenderTarget(old[0]);
  r.setClearColor(old[1], old[2]);
  r.shadowMap.needsUpdate = old[3];
  const im = x.createImageData(w, h),
    d = im.data;
  for (let y = 0; y < h; y++)
    for (let q = 0, a = (h - 1 - y) * w * 4, b = y * w * 4; q < w; q++, a += 4, b += 4) {
      const k = on[a];
      if (!k) continue;
      for (let i = 0; i < 3; i++) d[b + i] = (px[a + i] * 255) / k;
      d[b + 3] = k;
    }
  x.putImageData(im, at, 0);
}
const reels = new Map(),
  queue = [];
let busy = false;
export function reel(R, person, o = {}) {
  o = { act: '', n: 1, fps: 12, w: 480, h: 560, mid: 0.72, tall: 0.66, turn: 0, start: 0.6, mood: 'cupGlad', over: 0, ...o };
  const key = JSON.stringify([person.id, person.id.startsWith('me') && person.look, o]);
  let f = reels.get(key);
  if (f) return f;
  const canvas = Object.assign(document.createElement('canvas'), { width: o.w * o.n, height: o.h });
  f = { ...o, canvas, done: 0 };
  f.ready = new Promise((ok) => queue.push({ R, person, f, ok }));
  reels.set(key, f);
  // a strip is big: keep about a hundred megabytes of them
  for (
    let n = 0, all = [...reels.values()].reduce((s, q) => s + q.w * q.h * q.n, 0);
    all > 26e6 && n < reels.size - 2;

  ) {
    const [k, q] = reels.entries().next().value;
    all -= q.w * q.h * q.n;
    reels.delete(k);
  }
  if (!busy) work();
  return f;
}
async function work() {
  busy = true;
  await bodyReady;
  while (queue.length) {
    const { R, person: p, f, ok } = queue.shift();
    try {
      booth ||= setup();
      const a = newActor(null, p.id, null, { ...p, look: lookOf(p) }),
        tall = Math.max(0.8, heightOf(p)),
        // the sun comes from the side they look to, so the face is always lit
        from = Math.atan2(G.sun.value.x, G.sun.value.z) + (f.turn > 0 ? -0.5 : 0.5),
        { cam, scene, sun } = booth,
        x = f.canvas.getContext('2d'),
        tick = (s) => {
          for (let t = 0; t < s - 1e-6; t += 1 / 60) a.update(1 / 60, HIGH);
        };
      a.hold = 0;
      a.mood = f.mood;
      a.gy = HIGH;
      a.pos.set(0, HIGH, 0);
      a.yaw = a.face = from + f.turn;
      sun.position.copy(G.sun.value);
      // everybody the same way in the picture: a child is a little smaller, never lost
      const k = Math.max(tall, 1.35) * 0.35 + tall * 0.65,
        see = f.tall * k,
        y = HIGH + tall * f.mid + (see - f.tall * tall) * 0.36,
        far = see / 2 / Math.tan((cam.fov * Math.PI) / 360);
      const part = f.h - f.over;
      cam.aspect = f.w / part;
      cam.setViewOffset(f.w, part, 0, -f.over, f.w, f.h);
      cam.position.set(Math.sin(from) * far, y + 0.04, Math.cos(from) * far);
      cam.lookAt(0, y, 0);
      tick(0.5);
      if (f.act) a.emote(f.act, 9);
      tick(f.start);
      for (let i = 0; i < f.n; i++) {
        scene.add(a.root);
        shoot(R, f.w, f.h, x, i * f.w);
        a.root.removeFromParent();
        f.done = i + 1;
        tick(1 / f.fps);
        await new Promise((r) => setTimeout(r));
      }
      a.body.dispose?.();
    } catch (e) {
      console.warn('cup: no picture of them', e);
    }
    ok(f);
  }
  busy = false;
}
const turn = (i, n, pong) => (pong && n > 2 ? ((i %= 2 * n - 2) < n ? i : 2 * n - 2 - i) : i % n);
export function film(f, cls = '') {
  const c = Object.assign(document.createElement('canvas'), { width: f.w, height: f.h, className: cls }),
    x = c.getContext('2d');
  let was = -1,
    t0 = 0,
    seen = false,
    missed = 0,
    id = 0;
  const draw = (t) => {
    id = 0;
    if (seen && !c.isConnected) return;
    if (c.isConnected) seen = true;
    else if (++missed > 60) return;
    if (!document.hidden) {
      t0 ||= t;
      const i = f.done ? turn(Math.floor(((t - t0) / 1000) * f.fps), f.done, f.pong) : -1;
      if (i !== was && i >= 0) {
        was = i;
        x.clearRect(0, 0, f.w, f.h);
        x.drawImage(f.canvas, i * f.w, 0, f.w, f.h, 0, 0, f.w, f.h);
      }
    }
    if (f.n > 1 || f.done < f.n) id = requestAnimationFrame(draw);
  };
  id = requestAnimationFrame(draw);
  c.stop = () => id && (cancelAnimationFrame(id), (id = 0));
  return c;
}
