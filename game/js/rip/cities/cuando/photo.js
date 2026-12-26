// Hold still: the game in the hide. The picture is the view through the camera on its three legs. One turns it with stick, mouse or thumb and presses when an
// animal is in the middle. Five different kinds. Whoever swings it about makes the reeds rustle: all heads go up, the birds fly, and for a moment
// nothing holds still. shoot(L, H) -> start(api)
import { THREE } from '../../../render.js';
import { HOLD, aim, Focus, species, nearby } from './focus.js';
export { HOLD, aim, sight } from './focus.js';
const { sin, cos, tan, PI, max, min, exp, hypot } = Math,
  clamp = (v, a, b) => max(a, min(b, v));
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
    n = h * 0.08,
    t = h * 0.018;
  S.moveTo(0, 0), S.lineTo(n, 0), S.lineTo(n, t), S.lineTo(t, t), S.lineTo(t, n), S.lineTo(0, n), S.lineTo(0, 0);
  const corner = new THREE.ShapeGeometry(S),
    line = mat('#fff3dc', 0.95),
    corners = new THREE.Group();
  line.side = THREE.DoubleSide;
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { // prettier-ignore
    const m = new THREE.Mesh(corner, line);
    m.scale.set(-a, -b, 1);
    m.position.set(a * h * HOLD.frame[0], b * h * HOLD.frame[1], 0);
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
    focus = new Focus(),
    { got } = focus,
    s = { yaw: -2.1, pitch: 0.03, vy: 0, vp: 0, rush: 0, away: 0, flash: 0, wait: 0.5, find: null },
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
  let search = 0, clue = '';
  const goal = () => api.goal('Photograph ' + HOLD.kinds + ' species · ' + focus.left + (focus.left === 1 ? ' shot left' : ' shots left'), 'Center each animal and hold still');
  goal();
  api.move('aim');
  api.say('Tap on gold to shoot');
  api.score(0, '0 / ' + HOLD.kinds);
  api.time(HOLD.secs, () => {
    api.note('Wait for the gold frame');
    api.done(false, got.size, 'The light faded');
  });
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
        s.away = 2;
        s.rush = 0;
        H.startle(eye[0], eye[2]);
        L.play('rustle', [eye[0], 1, eye[2]], 14, 1);
        L.play('wings', [eye[0] - 3, 1, eye[2] - 3], 16, 1);
      }
      s.away = max(0, s.away - dt);
      s.wait = max(0, s.wait - dt);
      // ---- is somebody in the middle?
      s.find = s.away || s.wait || api.over ? null : aim(H.all, eye, s.yaw, s.pitch, fov);
      const left = focus.left,
        snapped = focus.step(dt, s.find, hypot(s.vy, s.vp), h, !!(s.wait || s.away || api.over)),
        name = s.find && species(s.find),
        repeat = name && got.has(name);
      F.line.color.set(repeat ? '#9fe0c4' : focus.ready ? '#ffd23e' : '#fff3dc');
      F.corners.scale.setScalar(s.find ? 1.15 - 0.15 * focus.steady / HOLD.focus : 1.15);
      search += dt;
      if (focus.left < left) {
        s.wait = 0.65;
        s.flash = 1;
        L.play('shutter', [eye[0], 1.2, eye[2]], 9, 1);
        goal();
        if (snapped) {
          F.dots[got.size - 1].material.color.set('#ffd23e');
          api.score(got.size, got.size + ' / ' + HOLD.kinds);
          api.sound('gate', { n: got.size });
          api.note(snapped + ' captured!');
          search = 0;
          clue = '';
        } else api.note(repeat ? 'Duplicate · try another species' : 'Blurred · wait for gold');
        if (got.size === HOLD.kinds) api.done(true, got.size, 'Five species photographed!');
        else if (focus.short) api.done(false, got.size, 'Too few shots left');
      } else if (!s.wait) {
        if (search > 7) {
          clue = nearby(H.all, got, s.yaw, s.pitch);
          search = 5;
        }
        if (s.away) api.note('Startled! Pan more slowly');
        else if (s.rush > HOLD.nerve * 0.5) api.note('Slow down · the reeds rustle');
        else if (name && !repeat) api.note(name + (focus.ready ? ' · in focus' : ' · hold still'));
        else if (clue) api.note(clue);
        else if (repeat) api.note(name + ' · already captured');
        else api.note('Pan slowly · steady for gold');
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
