// Match water balloons to their baskets. The cursor and hit test live on
// the same plane. Take a balloon and tap again to set it down in its basket.
import { tapPlane } from '../roam/secrets/tap.js';
import { HIDDEN } from './plan.js';
import { C } from './look.js';
import { THREE } from '../../render.js';
const { tub: T, at: A } = HIDDEN['alley.yoyo'],
  { sin, cos, hypot, min, max, PI } = Math,
  N = 7, WANT = 5, LEVEL = 0.255, RING = 0.205, SPEED = 0.94,
  Y = LEVEL + 0.095, SIDE = 0.535, PICK = 0.087, DROP = 0.154,
  COL = [C.red, '#4d5ae0', C.butter, C.pink, C.mint, '#ff8f3e', '#8f6fd8'];
/** one balloon with its stripes and the loop of rubber that stands up from it. Its middle is at 0 */
export function balloon(out, i) {
  const c = COL[i % COL.length],
    w = (k) => ({ m: 'wall', c: k, s: null, seg: 16 }),
    r = 0.068,
    R = Array.from({ length: 11 }, (_, k) => {
      const a = (k / 10) * PI;
      return [r * sin(a) * (k === 9 ? 1.05 : 1), -r * cos(a), k === 4 || k === 6 ? C.cream : k === 5 ? C.navy : c];
    });
  out.lathe([0, 0, 0], R, w(c));
  out.lathe(
    [0, r - 0.006, 0],
    [
      [0.012, 0],
      [0.007, 0.012],
      [0.014, 0.02],
      [0, 0.02],
    ],
    w(c),
  );
  // the loop, thick enough to be seen from where you squat
  const p = (a) => [0.026 * sin(a), r + 0.04 - 0.028 * cos(a), 0];
  for (let k = 0; k < 10; k++) out.rod(p((k / 10) * 2 * PI), p(((k + 1) / 10) * 2 * PI), 0.0045, w(C.cream));
}
const spin = (m, i, t) => {
  const a = (i / N) * 2 * PI + t * SPEED,
    r = RING + 0.06 * sin(i * 2.4 + t * 0.35);
  m.position.set(T[0] + cos(a) * r, LEVEL + 0.012 + 0.006 * sin(t * 2 + i), T[2] + sin(a) * r);
  m.rotation.set(0.12 * sin(t * 1.3 + i), i * 1.7 - t * 0.3, 0.12 * cos(t * 1.1 + i));
};
/** the balloons as they lie there when nobody plays */
export function tub(L) {
  const all = Array.from({ length: N }, (_, i) => L.thing(balloon, i, T));
  all.forEach((m, i) => spin(m, i, 0));
  let t = 0;
  const o = {
    all,
    busy: false,
    step(dt) {
      if (o.busy) return;
      t += dt;
      for (let i = 0; i < N; i++) spin(all[i], i, t);
    },
  };
  L.list.push(o);
  return o;
}
export const balloons = o => api => {
  const { all } = o, { root, screen } = api, saved = new Map(), taps = [],
    target = WANT,
    tints = [], paint = color => {
      const m = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
      tints.push(m);
      return m;
    },
    dark = paint('#262045'), pink = paint('#ff5272'), sun = paint('#ffd537'),
    white = paint('#fff8de'), reed = paint('#b97143'),
    mesh = (geo, mat, x, y, z) => {
      const m = new THREE.Mesh(geo, mat);
      root.add(m);
      m.position.set(T[0] + x, y, T[2] + z);
      return m;
    },
    disc = (r, mat, x, y, z) => mesh(new THREE.CircleGeometry(r, 32).rotateX(-PI / 2), mat, x, y, z),
    icon = (heart, size, x, y, z) => {
      const path = new THREE.Shape();
      if (heart) {
        path.moveTo(0, -1);
        path.bezierCurveTo(-2, 0.45, -0.58, 1.45, 0, 0.55);
        path.bezierCurveTo(0.58, 1.45, 2, 0.45, 0, -1);
      } else for (let i = 0; i < 10; i++) {
        const a = PI * i / 5, r = i % 2 ? 0.47 : 1;
        path[i ? 'lineTo' : 'moveTo'](r * sin(a), r * cos(a));
      }
      path.closePath();
      const m = mesh(new THREE.ShapeGeometry(path).rotateX(-PI / 2), heart ? pink : sun, x, y, z);
      m.scale.setScalar(size);
      return m;
    },
    pads = [-SIDE, SIDE].map((x, i) => {
      mesh(new THREE.CylinderGeometry(DROP, 0.117, 0.29, 24), reed, x, 0.15, 0);
      disc(DROP, white, x, 0.3, 0);
      disc(0.136, dark, x, 0.306, 0);
      icon(i, 0.1, x, 0.311, 0.004);
      return mesh(new THREE.TorusGeometry(DROP, 0.011, 6, 32).rotateX(-PI / 2), i ? pink : sun, x, 0.303, 0);
    }),
    tags = all.map((_, i) => [disc(0.045, dark, 0, 0, 0), icon(i % 2, 0.037, 0, 0, 0)]),
    cursor = mesh(new THREE.RingGeometry(0.063, 0.075, 36).rotateX(-PI / 2), white, 0, Y, 0),
    shadow = mesh(new THREE.RingGeometry(0.058, 0.08, 36).rotateX(-PI / 2), dark, 0, Y, 0),
    pos = { x: 0, z: 0 }, side = i => i % 2 ? SIDE : -SIDE,
    detach = tapPlane(api, Y, (x, z) => {
      if (Math.abs(z - T[2]) > 0.39 || Math.abs(x - T[0]) > 0.72) return false;
      taps.push([x - T[0], z - T[2]]);
      return true;
    });
  let t = 0, load = -1, started = false, misses = 0, notice = 0;
  o.busy = true;
  screen.body.put(A[0], api.me.y, A[2], PI);
  api.camera([T[0], 1.74, T[2] + 0.25], [T[0], Y, T[2]], 43, 0.34);
  api.goal('Sort ' + target + ' · Stars left, hearts right', 'Tap a balloon, then its basket');
  api.move('Aim');
  api.score(0, '0/' + target);
  api.say('Pick up');
  const finish = () => api.done(saved.size >= target, saved.size, saved.size + ' sorted · ' + misses + ' dropped');
  function near() {
    if (load >= 0) return { load, to: [side(load) - pos.x, pos.z], near: hypot(side(load) - pos.x, pos.z) };
    let d = 9, index = -1, to;
    all.forEach(({ position: p }, i) => {
      if (saved.has(i)) return;
      const x = p.x - T[0] - pos.x, z = p.z - T[2] - pos.z;
      if (hypot(x, z) < d) { d = hypot(x, z); index = i; to = [x, -z]; }
    });
    return { index, near: d, to, load };
  }
  o.near = near;
  function use() {
    if (api.over) return;
    const n = near();
    notice = 0.7;
    if (load < 0) {
      if (n.near > PICK) {
        api.note('Center the ring over a badge');
        api.play('drip', T);
        return;
      }
      if (!started) {
        started = true;
        api.time(16, finish);
      }
      load = n.index;
      api.note(load % 2 ? 'Heart · right basket' : 'Star · left basket');
      api.play('drip', T);
      api.say('Drop');
    } else {
      if (n.near <= DROP) {
        saved.set(load, { t, at: [...saved.keys()].filter(i => i % 2 === load % 2).length });
        api.score(saved.size, saved.size + '/' + WANT);
        api.sound('piece', { n: saved.size });
        api.note('Sorted!');
        if (saved.size === target) finish();
      } else {
        misses++;
        api.sound('late');
        api.note('Back in the water');
      }
      load = -1;
      api.say('Pick up');
    }
  }
  return {
    step(dt) {
      if (api.over) return;
      const h = api.hands;
      pos.x = max(-0.67, min(0.67, pos.x + dt * h.mx * 0.84 + h.dx * 0.59));
      pos.z = max(-0.31, min(0.31, pos.z - dt * h.mz * 0.84 + h.dy * 0.59));
      if (h.hit) use();
      for (const [x,z] of taps) { pos.x = x; pos.z = z; use(); }
      taps.length = 0;
      t += dt;
      if ((notice -= dt) <= 0 && started) api.note(load < 0 ? 'Pick another balloon' : load % 2 ? 'Heart · right basket' : 'Star · left basket');
      for (const [i, m] of all.entries()) {
        const q = saved.get(i);
        if (q) {
          const k = min(1, (t - q.t) * 4.5);
          m.position.set(T[0] + side(i), Y + sin(k * PI) * 0.069 - 0.22 * k, T[2] - k * (0.204 + q.at * 0.101));
          m.scale.setScalar(1 - 0.22 * k);
        } else if (load === i) m.position.set(T[0] + pos.x, Y + 0.052, T[2] + pos.z);
        else spin(m, i, t);
        tags[i].forEach((tag, k) => {
          tag.visible = !q;
          tag.position.copy(m.position);
          tag.position.y += 0.153 + 0.004 * k;
        });
      }
      const n = near();
      pads.forEach((m, i) => m.scale.setScalar(load >= 0 && load % 2 === i ? 1.08 + sin(t * 12) * 0.045 : 1));
      cursor.material = n.near <= (load < 0 ? PICK : DROP) ? sun : white;
      cursor.position.set(T[0] + pos.x, load < 0 ? Y + 0.096 : Y + 0.224, T[2] + pos.z);
      shadow.position.copy(cursor.position);
      shadow.position.y -= 0.004;
    },
    end() {
      o.busy = false;
      delete o.near;
      for (const m of all) m.scale.setScalar(1);
      for (const m of tints) m.dispose();
      detach();
    },
  };
};
