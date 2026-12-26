// What moves in the house, and what answers when you touch it. The moving pieces are groups of their own: `live` in rooms.js.
//   const life = new Life(house, app)     life.touch   life.update(dt, eye)
// A room is only made when somebody sees it for the first time, so every piece may still be missing.
import { F } from './plan.js';
import { THREE } from '../../render.js';
import { Out } from '../../map/shape.js';
import { hand as throwingHand } from './hand.js';
import { Sounds } from './sound.js';
import { HIGH, MARBLES, SOCK, sock } from './hidden.js';
const { sin, cos, min, max, abs, hypot, PI } = Math;
/** swings on a thread: [room, piece, stiffness, how fast it comes to rest, how much air moves it] */
const SWING = [
  ['porch', 'charm', 30, 0.7, 0.05],
  ['den', 'brass', 14, 0.35, 0.035],
  ['den', 'lantern', 16, 0.4, 0.03],
  ['den', 'beads', 22, 0.6, 0.06],
  ['den', 'puppet0', 26, 0.9, 0.02],
  ['den', 'puppet1', 28, 0.9, 0.02],
  ['dining', 'chandelier', 9, 0.4, 0.008],
  ['bath', 'petals', 12, 0.5, 0.012],
  ['piano', 'rocker', 9, 0.55, 0.0],
  ['piano', 'bears', 13, 0.5, 0.0],
];
/** our own little tune, one line for each touch. [note over middle C, beat, length] */
const TUNE = [
  [[0, 0, 1], [4, 0.5, 1], [7, 1, 1], [12, 1.5, 2], [-12, 0, 2]],
  [[9, 0, 1], [7, 0.5, 1], [4, 1, 1], [7, 1.5, 2], [-7, 0, 2]],
  [[5, 0, 1], [9, 0.5, 1], [12, 1, 1], [9, 1.5, 1], [5, 2, 1], [-7, 0, 2]],
  [[7, 0, 0.5], [5, 0.5, 0.5], [4, 1, 0.5], [2, 1.5, 0.5], [0, 2, 3], [-12, 2, 3], [4, 2, 3]],
]; // prettier-ignore
export class Life {
  constructor(house, app) {
    this.house = house;
    this.app = app;
    this.night = 0; // seconds the stars of the small moon still shine
    this.up = 0; // somebody stands on the highest place: 0..1
    this.t = 0;
    this.swings = SWING.map(([room, name, k, c, air], i) => ({ room, name, k, c, air, i, a: 0, v: 0 }));
    this.line = 0;
    this.ribbon = 0; // seconds it still hangs down
    this.note = 0; // seconds since somebody answered from the DIRECTORS ROOM
    this.spin = 0.25; // of the golden star
    this.duck = 0;
    this.sweet = 0;
    this.wait = []; // [seconds, what then]
    const say = (this.say = (kind, at, reach = 11, o) => this.sounds.play(kind, at, app?.cam?.position, reach, 1, o)),
      push = (name, v) => (this.swings.find((s) => s.name === name).v += v),
      touch = (id, words, x, y, z, r, act) => ({ id, words, x, y, z, r, act: () => act([x, y, z]) });
    this.touch = [
      touch('piano', 'Play the piano', -4.78, 0.85, 5.35, 1.35, (at) => (say('piano', at, 16, TUNE[this.line]), (this.line = (this.line + 1) % TUNE.length))), // prettier-ignore
      touch('fire', 'Warm your hands', 1.42, 0.7, -3.75, 1.3, (at) => say('blaze', at)),
      touch('charm', 'Touch the blue glass', -6.8, 1.3, 11.3, 0.9, (at) => (push('charm', 5), say('glass', at))),
      touch('rocker', 'Rock the chair', -5.95, 0.7, 9.05, 1.1, (at) => (push('rocker', 1.1), say('creak', at))),
      touch('bears', 'Rock the bears', -2.62, 0.6, 9.55, 1.0, (at) => (push('bears', 1.5), say('creak', at))),
      touch('sweets', 'Take a sweet', 3.3, 1.0, 12.35, 1.2, (at) => ((this.sweet = 0.6), say('pop', at))),
      touch('director', 'Knock', -1.25, F + 1.2, 13.11, 0.95, (at) => this.knock(at, say)),
      touch('puppets', 'Make them dance', -5.07, F + 1.3, 14.05, 1.0, (at) => (push('puppet0', 5), push('puppet1', -6), say('beads', at))), // prettier-ignore
      touch('star', 'Spin the star', -5.7, F + 1.2, 12.07, 0.85, (at) => ((this.spin = 9), say('glass', at))),
      touch('ribbon', 'Pull the ribbon', 5.45, F + 1.1, 9.95, 0.9, (at) => ((this.ribbon = 6), say('swish', at))),
      touch('duck', 'Squeeze the duck', 1.9, F + 0.6, 21.3, 1.25, (at) => ((this.duck = 1), say('squeak', at))),
      touch('lamp', 'Push the lantern', -7.3, F + 1.2, 12.7, 0.85, (at) => (push('brass', 2.4), push('beads', 2), say('beads', at))), // prettier-ignore
    ];
    this.sounds = new Sounds([
      { kind: 'fire', at: [1.42, 0.4, -4], r: 7, vol: 0.4 },
      { kind: 'fire', at: [5.2, F + 0.4, 12.4], r: 5, vol: 0.3 },
      { kind: 'tick', at: [-6.7, F + 2, 14.05], r: 4.5, vol: 0.3 },
      { kind: 'tick', at: [5.7, F + 1.7, 13.1], r: 3.5, vol: 0.22 },
      { kind: 'bird', at: [9, 3, 7], r: 15, vol: 0.2 },
    ]);
  }
  /** somebody in there knocks back, and pushes a picture under the door */
  knock(at, say) {
    if (this.wait.length) return;
    say('knock', at);
    this.wait.push(
      [1.1, () => say('answer', at)],
      [1.9, () => (say('swish', at), (this.note = this.note || 1e-3))],
      [2.6, () => 0],
    );
  }
  /** the small moon in the corner: its stars come out */
  shine() {
    this.say('stars', [-4, 1, 14]);
    this.night = 14;
  }
  /** n socks that can fly. Made when somebody plays for the first time, and kept */
  socks(n) {
    if (!this.knit) {
      const root = new THREE.Group();
      root.name = 'socks';
      this.house.group.add(root);
      root.add((this.none = new THREE.Object3D())); // for a hand that has none left
      this.knit = Array.from({ length: n }, (_, i) => {
        const g = new THREE.Group(),
          out = new Out({ id: 'sock', at: [0, 0, 0], surf: 'soft' });
        sock(out, i, 1.15);
        this.house.build(g, 'sock', [out], true);
        g.visible = false;
        root.add(g);
        return g;
      });
    }
    return this.knit;
  }
  // The exact hand and sleeve of the selected character. Put the wrist
  // below the sock and swing the palm through, even on back-to-back shots.
  tossHand(root, actor, pose) {
    const arm = throwingHand(actor, draw => {
      const g = new THREE.Group(), out = new Out({ id: 'cuff', at: [0, 0, 0], surf: 'soft' });
      draw(out);
      this.house.build(g, 'cuff', [out], false);
      return g;
    });
    const palm = new THREE.Vector3(), aim = new THREE.Vector3();
    root.add(arm.root);
    const draw = (side, age) => {
      const kick = Math.max(0, 1 - age / 0.29), spring = sin(PI * kick);
      pose.at('R', palm);
      arm.behind(palm, 0.65 - 0.24 * spring);
      arm.root.quaternion.copy(this.app.cam.quaternion);
      arm.root.position.set(SOCK.from[0] - 0.24 * side, SOCK.from[1] + 0.84 + 0.09 * spring, SOCK.from[2] + 0.69 + 0.1 * spring)
        .sub(aim.copy(palm).applyQuaternion(arm.root.quaternion));
    };
    draw.free = arm.free;
    return draw;
  }
  /** Aiming ring at rim height, plus the rise and fall of the throw. No hit prediction. */
  arc(root, x, y, z) {
    const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.015, 8, 6), new THREE.MeshBasicMaterial({color: '#fff5cc'}), 4),
      m = new THREE.Matrix4(), point = {},
      ring = (a, b, color, renderOrder) => {
        const mesh = new THREE.Mesh(new THREE.RingGeometry(a, b, 36).rotateX(-PI / 2),
          new THREE.MeshBasicMaterial({ color, depthTest: false, depthWrite: false, transparent: true }));
        mesh.renderOrder = renderOrder;
        root.add(mesh);
        return mesh;
      },
      border = ring(0.064, 0.104, '#331f4c', 3),
      aim = ring(0.074, 0.094, '#ffcf40', 4);
    // The basket rides a little red dolly between two stops on the mat.
    const dolly = new THREE.Group(),
      frame = new THREE.MeshBasicMaterial({ color: '#cd453b' }),
      rubber = new THREE.MeshBasicMaterial({ color: '#362544' }),
      wheel = new THREE.CylinderGeometry(0.042, 0.042, 0.035, 12).rotateX(PI / 2);
    const piece = (group, geo, mat, a, b, c) => {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(a, b, c);
      group.add(mesh);
    };
    root.add(dolly);
    piece(dolly, new THREE.BoxGeometry(0.405, 0.037, 0.33), frame, 0, 0.057, 0);
    for (const sign of [-1, 1]) {
      piece(root, new THREE.BoxGeometry(0.044, 0.12, 0.36), frame, x + sign * 0.99, y + 0.06, SOCK.basket[2]);
      for (const end of [-1, 1]) piece(dolly, wheel, rubber, sign * 0.132, 0.052, end * 0.17);
    }
    dots.frustumCulled = false;
    root.add(dots);
    const draw = (toss) => {
      dolly.position.set(x - toss.basket, y, z + toss.dist);
      border.visible = aim.visible = dots.visible = !toss.closed && !!toss.left && !toss.over;
      if (!aim.visible) return;
      aim.position.set(x - toss.side, y + toss.rim, z + toss.dist);
      border.position.copy(aim.position);
      for (let i = 0; i < dots.count; i++) {
        toss.point(point, toss.side, toss.air * (i + 1) / 14);
        dots.setMatrixAt(i, m.makeTranslation(x - point.x, y + point.y, z + point.z));
      }
      dots.instanceMatrix.needsUpdate = true;
    };
    draw.dispose = () => {
      frame.dispose();
      rubber.dispose();
      for (const mesh of [dots, border, aim]) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      dots.dispose();
    };
    return draw;
  }
  /** puts whoever plays there */
  place(x, y, z, yaw) {
    this.app?.screen?.body?.put(x, y, z, yaw);
  }
  get(room, name) {
    return this.house.rooms[room].live?.[name];
  }
  update(dt, eye) {
    if (!(dt > 0)) return;
    const t = (this.t += dt),
      h = min(dt, 0.04);
    for (const w of this.wait) w[0] -= dt;
    while (this.wait.length && this.wait[0][0] <= 0) this.wait.shift()[1]();
    for (const s of this.swings) {
      s.v += (-s.k * s.a - s.c * s.v) * h;
      s.a += s.v * h;
      const g = this.get(s.room, s.name);
      if (!g) continue;
      const a = s.a * 0.5 + s.air * sin(t * 1.1 + s.i * 1.7);
      if (s.name === 'rocker' || s.name === 'bears') {
        // it rolls on its runners
        const R = s.name === 'rocker' ? 1.05 : 0.756;
        g.rotation.x = a * 0.7;
        g.position.y = R * (1 - cos(a * 0.7));
      } else if (s.name[0] === 'p' && s.room === 'den') {
        // puppets hop on their strings and turn to and fro
        g.rotation.z = a * 0.7;
        g.userData.y ??= g.position.y;
        g.position.y = g.userData.y + min(0.07, abs(s.a) * 0.12);
      } else if (s.name === 'charm') g.rotation.z = a;
      else g.rotation.set(a, g.rotation.y, 0.4 * a + s.air * 0.6 * sin(t * 0.8 + s.i));
    }
    for (let i = 0; i < 4; i++) {
      const g = this.get('den', 'tick' + i);
      if (g) g.rotation.z = hand(t + i * 0.2);
    }
    let g = this.get('bedroom', 'tick');
    if (g) g.rotation.z = hand(t + 0.5);
    // somebody stands up there beside them: the paper birds fly round, and the nightcap swings
    const me = this.app?.screen?.me,
      [hx, hy, hz] = HIGH.at;
    this.up += ((me && abs(me.x - hx) < 0.5 && abs(me.z - hz) < 0.5 && abs(me.y - hy) < 0.15 ? 1 : 0) - this.up) * (1 - Math.exp(-1.6 * dt)); // prettier-ignore
    if ((g = this.get('craft', 'birds'))) g.rotation.set((0.02 + 0.1 * this.up) * sin(t * (0.9 + 2 * this.up)), g.rotation.y + (0.16 + 0.12 * sin(t * 0.23) + 2.6 * this.up) * dt, 0.02 * sin(t * 0.7)); // prettier-ignore
    if ((g = this.get('craft', 'cap'))) g.rotation.z = 0.02 * sin(t * 0.8) + 0.16 * this.up * sin(t * 5);
    // from further away than this a marble is a few points on the screen, and would cost as much as a sofa: it grows out of nothing before one sees it
    MARBLES.forEach(({ room, at: [x, y, z] }, i) => {
      const q = this.get(room, 'marble' + i),
        m = q?.children[0];
      if (!m || !eye) return;
      const d = hypot(eye.x - x, eye.y - y, eye.z - z);
      q.scale.setScalar(min(1, max(0.01, 8.5 - d)));
      m.layers.mask = d < 8.5 ? 1 : 0;
      m.userData.cast = false; // its shadow is ours, not the room's
      m.castShadow = d < 3.5;
    });
    this.night = max(0, this.night - dt);
    if ((g = this.get('loft', 'stars'))) {
      const to = this.night > 0 ? 1 : 0;
      this.far = (this.far || 0) + (to - (this.far || 0)) * (1 - Math.exp(-(to ? 2.6 : 3.4) * dt));
      g.children[0].visible = this.far > 0.02;
      g.scale.setScalar(max(0.01, this.far));
    }
    this.spin += (0.25 - this.spin) * (1 - Math.exp(-0.7 * dt));
    if ((g = this.get('den', 'star'))) g.rotation.y += this.spin * dt;
    if ((g = this.get('corridor', 'butterfly'))) g.scale.x = 0.72 + 0.28 * cos(t * 1.4 + 0.8 * sin(t * 0.6));
    if ((g = this.get('craft', 'ribbon'))) {
      this.ribbon = max(0, this.ribbon - dt);
      const to = this.ribbon > 0 ? 1 : 0.18;
      g.scale.y += (to - g.scale.y) * (1 - Math.exp(-(to === 1 ? 9 : 2.4) * dt));
      g.rotation.x = 0.03 * sin(t * 1.3) + (this.ribbon > 5 ? 0.12 * sin(t * 14) * (this.ribbon - 5) : 0);
    }
    if (this.note) this.note += dt;
    if ((g = this.get('hall', 'note'))) {
      const k = min(1, this.note / 0.5);
      g.visible = k > 0;
      g.userData.z ??= g.position.z;
      g.position.z = g.userData.z - 0.62 * (1 - (1 - k) ** 3);
      g.rotation.y = PI + 0.3 * k;
    }
    this.duck = max(0, this.duck - dt * 1.4);
    if ((g = this.get('bath', 'duck'))) {
      g.userData.y ??= g.position.y;
      g.position.y = g.userData.y + 0.008 * sin(t * 1.7) + 0.02 * sin(this.duck * 12) * this.duck;
      g.scale.set(1 + 0.25 * this.duck * abs(sin(this.duck * 9)), 1 - 0.3 * this.duck * abs(sin(this.duck * 9)), 1);
      g.rotation.z = 0.06 * sin(t * 1.3);
      g.rotation.y += 0.07 * dt;
    }
    this.sweet = max(0, this.sweet - dt);
    if ((g = this.get('kitchen', 'sweets'))) g.rotation.set(0.05 * sin(this.sweet * 40) * this.sweet, g.rotation.y, 0.09 * sin(this.sweet * 31) * this.sweet); // prettier-ignore
    this.sounds.update(dt, eye);
  }
}
/** a hand that jumps from second to second and shakes a little when it lands */
const hand = (t) => {
  const s = Math.floor(t), u = t - s; // prettier-ignore
  return (
    (-PI / 30) * (s + (u < 0.12 ? (u / 0.12) * 1.25 : 1 + 0.25 * Math.exp(-(u - 0.12) * 22) * cos((u - 0.12) * 70)) - 1)
  );
};
