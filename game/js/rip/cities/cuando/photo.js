// Hold still: the game in the hide. The picture is the view through the camera on its three legs. One turns it with stick, mouse or thumb and presses when an
// animal is in the middle. Five different kinds. Whoever swings it about makes the reeds rustle: all heads go up, the birds fly, and for a moment
// nothing holds still. shoot(L, H) -> start(api)
import { THREE } from '../../../render.js';
import { WATER, landAt, reedAt } from './ground.js';
const { sin, cos, tan, PI, max, min, abs, exp, hypot, atan2 } = Math,
  clamp = (v, a, b) => max(a, min(b, v)),
  wrap = (a) => a - 2 * PI * Math.round(a / (2 * PI));
export const HOLD = {
  eye: [-1.35, 1.24, 16.8], // before the lens
  yaw: [-2.95, -1.78], // how far it turns: from the ford in the north to the end of the papyrus
  pitch: [-0.24, 0.26],
  fov: 24,
  secs: 60,
  kinds: 5,
  turn: 0.62, // radians a second with the stick
  rush: 0.62, // faster than that rustles
  nerve: 0.75, // seconds of rustling they put up with
};
/** what to aim at: how high its middle is, how much of the picture it needs */
const SIZE = { elephant: [1.5, 1.5], hippo: [1.0, 0.8], lechwe: [0.75, 0.6], zebra: [0.9, 0.7], giraffe: [2.6, 1.8], croc: [0.15, 0.9], egret: [0.35, 0.28], eagle: [0.3, 0.35] }; // prettier-ignore
SIZE.ram = SIZE.lechwe;
const KIND = (a) => (a.kind === 'ram' ? 'lechwe' : a.kind);
/** can it be seen from there? Over the reeds and the land, step by step */
export function sight([ex, ey, ez], x, y, z) {
  const d = hypot(x - ex, z - ez),
    n = Math.ceil(d / 0.4);
  for (let i = 2; i < n - 1; i++) {
    const t = i / n,
      a = ex + (x - ex) * t,
      b = ez + (z - ez) * t,
      h = ey + (y - ey) * t,
      r = reedAt(a, b);
    if ((r && WATER + r * 0.9 > h) || landAt(a, b) > h) return false;
  }
  return true;
}
/** the animal nearest to the middle of the picture, and big enough in it. all: herd.js */
export function aim(all, eye, yaw, pitch, fov) {
  let best = null,
    near = 1;
  for (const a of all) {
    const s = SIZE[a.kind];
    if (!s) continue;
    const y = a.y + s[0] * a.k,
      dx = a.x - eye[0],
      dz = a.z - eye[2],
      d = hypot(dx, dz);
    if (d > 62 || (a.kind === 'hippo' && a.up !== undefined && a.up < 0.55 && a.act !== 'asleep' && a.act !== 'go')) continue;
    const u = abs(wrap(atan2(dx, dz) - yaw)),
      v = abs(atan2(y - eye[1], d) - pitch),
      room = ((fov * PI) / 180) * 0.24 + s[1] / d,
      q = max(u / room, v / room);
    if (q < near && sight(eye, a.x, y, a.z)) (near = q), (best = a);
  }
  return best;
}
/** the frame one looks through: dark round the edge, four corners, a dot for every kind there still is to find */
function finder(aspect, fov) {
  const g = new THREE.Group(),
    h = tan((fov * PI) / 360),
    w = h * aspect,
    mat = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthTest: false, depthWrite: false, toneMapped: false }), // prettier-ignore
    round = (p, x, y, r, back) => {
      const k = r;
      p.moveTo(-x + k, -y);
      p.lineTo(x - k, -y), p.quadraticCurveTo(x, -y, x, -y + k), p.lineTo(x, y - k), p.quadraticCurveTo(x, y, x - k, y);
      p.lineTo(-x + k, y), p.quadraticCurveTo(-x, y, -x, y - k), p.lineTo(-x, -y + k), p.quadraticCurveTo(-x, -y, -x + k, -y);
      return p;
    },
    out = new THREE.Shape();
  out.moveTo(-w * 1.4, -h * 1.4), out.lineTo(w * 1.4, -h * 1.4), out.lineTo(w * 1.4, h * 1.4), out.lineTo(-w * 1.4, h * 1.4), out.lineTo(-w * 1.4, -h * 1.4);
  out.holes.push(round(new THREE.Path(), w * 0.86, h * 0.84, h * 0.16));
  const dark = new THREE.Mesh(new THREE.ShapeGeometry(out, 8), mat('#1b1636', 0.94)),
    S = new THREE.Shape(),
    n = h * 0.16,
    t = h * 0.018;
  S.moveTo(0, 0), S.lineTo(n, 0), S.lineTo(n, t), S.lineTo(t, t), S.lineTo(t, n), S.lineTo(0, n), S.lineTo(0, 0);
  const corner = new THREE.ShapeGeometry(S),
    line = mat('#fff3dc', 0.95),
    corners = new THREE.Group();
  line.side = THREE.DoubleSide;
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { // prettier-ignore
    const m = new THREE.Mesh(corner, line);
    m.scale.set(-a, -b, 1);
    m.position.set(a * h * 0.42, b * h * 0.32, 0);
    corners.add(m);
  }
  const dots = Array.from({ length: HOLD.kinds }, (_, i) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(h * 0.032, 18), mat('#5a5078'));
    m.position.set((i - (HOLD.kinds - 1) / 2) * h * 0.115, -h * 0.925, 0.0);
    return m;
  });
  const flash = new THREE.Mesh(new THREE.PlaneGeometry(w * 2.8, h * 2.8), mat('#fffdf4', 0));
  g.add(dark, corners, ...dots, flash);
  g.traverse((m) => ((m.frustumCulled = false), (m.renderOrder = 50)));
  flash.renderOrder = 52;
  for (const d of dots) d.renderOrder = 51;
  return { g, corners, dots, flash, line };
}
export const shoot = (L, H) => (api) => {
  const cam = L.app.cam,
    { eye, fov } = HOLD,
    F = finder(cam.aspect || 16 / 9, fov),
    got = new Set(),
    s = { yaw: -2.35, pitch: -0.03, vy: 0, vp: 0, rush: 0, away: 0, flash: 0, wait: 0.6, find: null, n: 0 },
    to = [0, 0, 0],
    aimAt = () => {
      to[0] = eye[0] + sin(s.yaw) * cos(s.pitch) * 0.5; // near: nothing may stand between it and the lens
      to[1] = eye[1] + sin(s.pitch) * 0.5;
      to[2] = eye[2] + cos(s.yaw) * cos(s.pitch) * 0.5;
      return to;
    };
  api.root.add(F.g);
  F.g.visible = false;
  const view = { from: eye, look: aimAt(), fov };
  api.camera(view.from, view.look, fov, 0.45);
  api.say('Turn slowly, then press');
  api.time(HOLD.secs, () => api.done(got.size >= HOLD.kinds, got.size));
  return {
    step(dt) {
      const h = api.hands;
      // it is heavy and follows a little late
      const wy = -h.mx * HOLD.turn - (h.dx || 0) / max(dt, 0.008) * 0.32,
        wp = h.mz * HOLD.turn * 0.6 - (h.dy || 0) / max(dt, 0.008) * 0.32; // prettier-ignore
      s.vy += (clamp(wy, -1.6, 1.6) - s.vy) * (1 - exp(-9 * dt));
      s.vp += (clamp(wp, -1.1, 1.1) - s.vp) * (1 - exp(-9 * dt));
      s.yaw = clamp(s.yaw + s.vy * dt, ...HOLD.yaw);
      s.pitch = clamp(s.pitch + s.vp * dt, ...HOLD.pitch);
      aimAt();
      // ---- too fast
      s.rush = hypot(s.vy, s.vp) > HOLD.rush ? s.rush + dt : max(0, s.rush - dt * 1.5);
      if (s.rush > HOLD.nerve && !(s.away > 0)) {
        s.away = 3;
        s.rush = 0;
        H.startle(eye[0], eye[2]);
        L.play('rustle', [eye[0], 1, eye[2]], 14, 1);
        L.play('wings', [eye[0] - 3, 1, eye[2] - 3], 16, 1);
        api.say('Slowly!');
      }
      if (s.away > 0 && (s.away -= dt) <= 0) api.say(null);
      if (api.t > 6 && api.t < 6 + dt * 1.5) api.say(null);
      // ---- is somebody in the middle?
      s.find = s.away > 0 ? null : aim(H.all, eye, s.yaw, s.pitch, fov);
      const fresh = s.find && !got.has(KIND(s.find));
      F.line.color.set(fresh ? '#ffd23e' : s.find ? '#9fe0c4' : '#fff3dc');
      F.corners.scale.setScalar(fresh ? 0.88 + 0.03 * sin(api.t * 9) : 1);
      s.wait = max(0, s.wait - dt);
      if (h.hit && !s.wait && !api.over) {
        s.wait = 0.45;
        s.flash = 1;
        L.play('shutter', [eye[0], 1.2, eye[2]], 9, 1);
        if (fresh) {
          got.add(KIND(s.find));
          F.dots[got.size - 1]?.material.color.set('#ffd23e');
          api.score(got.size);
          api.sound('gate', { n: got.size });
          if (got.size >= HOLD.kinds) api.done(true, got.size);
        }
      }
      s.flash = max(0, s.flash - dt * 4.5);
      F.flash.material.opacity = s.flash * 0.85;
      // ---- the frame hangs before the eye
      cam.updateMatrixWorld();
      F.g.visible = api.t > 0.35;
      F.g.position.copy(cam.position);
      F.g.quaternion.copy(cam.quaternion);
      F.g.translateZ(-1);
      const k = tan((cam.fov * PI) / 360) / tan((fov * PI) / 360);
      F.g.scale.set(k, k, 1);
    },
    end() {
      F.g.traverse((m) => m.material?.dispose?.());
    },
  };
};
