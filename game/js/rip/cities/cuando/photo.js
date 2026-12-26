// Frame several species at once. The bright corners match the exposure.
import { THREE } from '../../../render.js';
import { HOLD, Album } from './focus.js';
export { HOLD, compose, sight } from './focus.js';
const { sin, cos, tan, PI, max } = Math;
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
    n = h * 0.11,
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
  const marks = dots.map(() => new THREE.Mesh(new THREE.RingGeometry(h * 0.031, h * 0.042, 16), mat('#82ffe8')));
  g.add(dark, corners, ...dots, ...marks, flash);
  g.traverse((m) => ((m.frustumCulled = false), (m.renderOrder = 50)));
  flash.renderOrder = 52;
  for (const d of dots) d.renderOrder = 51;
  return { g, marks, dots, flash, line };
}
export const shoot = (L, H) => (api) => {
  const cam = L.app.cam,
    { eye, fov } = HOLD,
    F = finder(cam.aspect || 16 / 9, fov),
    album = new Album(),
    to = [0, 0, 0],
    aim = () => {
      to[0] = eye[0] + sin(album.yaw) * cos(album.pitch) * 0.5;
      to[1] = eye[1] + sin(album.pitch) * 0.5;
      to[2] = eye[2] + cos(album.yaw) * cos(album.pitch) * 0.5;
      return to;
    };
  api.root.userData.album = album;
  api.root.add(F.g);
  api.camera(eye, aim(), fov, 0.1);
  let flash = 0, message = 0;
  const goal = () => api.goal('5 species · ' + album.left + (album.left === 1 ? ' photo left' : ' photos left'), 'Fit several animals inside the corners');
  goal();
  api.move('pan');
  api.say('Take photo');
  api.score(0, '0 / 5');
  api.time(HOLD.secs, () => api.done(false, album.got.size, 'Time up · look for pairs'));
  return {
    step(dt) {
      if (api.over) return;
      const shot = album.step(dt, H.all, api.hands);
      aim();
      flash = max(0, flash - dt * 5);
      message = max(0, message - dt);
      const count = album.got.size, fresh = shot ? [] : album.fresh;
      if (shot) {
        flash = 0.62;
        message = 0.6;
        L.play('shutter', [eye[0], 1.2, eye[2]], 9, 1);
        if (shot.length) api.sound('gate', { n: count });
        else api.sound('late');
        goal();
        api.score(count, count + ' / 5');
        api.note(shot.length ? '+' + shot.length + ' · ' + shot.join(' + ') : album.frame.length ? 'Already in the album' : 'Empty frame');
        if (album.won) api.done(true, count, count + ' species in ' + (HOLD.film - album.left) + ' photos!');
        else if (!album.left) api.done(false, count, count + ' of 5 · frame pairs together');
      }
      if (fresh.length || !message) {
        if (fresh.length) api.note('+' + fresh.length + ' · ' + fresh.join(' + '));
        else if (album.frame.length) api.note('Already in the album');
        else api.note('Frame pairs · birds count too');
      }
      F.line.color.set(fresh.length > 1 ? '#ffd23e' : fresh.length ? '#82ffe8' : '#fff3dc');
      F.marks.forEach((m, i) => {
        const mark = album.marks[i];
        m.visible = !!mark && fresh.includes(mark.name);
        if (m.visible) m.position.set(mark.x, mark.y, 0);
      });
      F.dots.forEach((d, i) => d.material.color.set(i < count ? '#ffd23e' : i < count + fresh.length ? '#82ffe8' : '#5a5078'));
      F.flash.material.opacity = flash;
      cam.updateMatrixWorld();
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
