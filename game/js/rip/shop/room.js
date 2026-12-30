// The shop itself: a small warm room, built round one picture. Metres. The camera looks along -z, the counter runs along x.
//
//   const room = new Room(R, goods);  scene.add(room.root)
//   room.turn(i)         slide the shelves until shelf i stands behind the counter       room.at (0..5, moving)
//   room.side(looks)     the shelves go up into the ceiling, behind them is the wall with the looks. Built when it is first asked for
//   room.hang(sheet, way)   takes the sheet off that wall and brings the next one    room.pin(sheet, p, canvas) a picture on it
//   room.update(dt, t)   the fan, the cat's paw, the little top in its bowl, the lamps
//   room.stand           a group on the counter: what is being looked at goes in here     room.stock(slot, id) the thing on the shelf
//   room.spot(slot, id, out)   where one thing is in the room, on a shelf or on the sheet. false: nowhere to be seen
import { THREE } from '../../render.js';
import { paint } from '../../paint.js';
import { Build, V, art, sheet, words, place } from './kit.js';
import { isLook } from './logic.js';
const T2 = Math.PI * 2;
export const SHELVES = [
  { slot: 'crown', name: 'Crowns', back: '#f0a878', tone: '#f2552c' },
  { slot: 'core', name: 'Cores', back: '#7cc4b8', tone: '#8fe3cf' },
  { slot: 'weight', name: 'Weights', back: '#a596dc', tone: '#b9a5e8' },
  { slot: 'tip', name: 'Tips', back: '#efc56c', tone: '#ffd56b' },
  { slot: 'cord', name: 'Cords', back: '#ee96ab', tone: '#e8447a' },
];
/** the other side of the shop: one wall, and a sheet for each kind of look */
export const RACKS = [
  { slot: 'pattern', name: 'Patterns', back: '#f3b3a0', tone: '#ff7a59' },
  { slot: 'sticker', name: 'Stickers', back: '#f6d58c', tone: '#ffd56b' },
  { slot: 'finish', name: 'Finishes', back: '#a9dccf', tone: '#8fe3cf' },
  { slot: 'trail', name: 'Trails', back: '#a9cdec', tone: '#8fd0ee' },
  { slot: 'topper', name: 'Toppers', back: '#c9bbea', tone: '#b9a5e8' },
];
/** what a shelf of real things holds. The rest is only in the row below */
const FULL = 10,
  /** the sheet: middle, width, height in metres, its picture in px, how far it goes to be out of sight, and how high the shelves go */
  SHEET = { x: -0.12, y: 1.62, w: 1.66, h: 1.1, px: 1024, py: 680, off: 3.4 },
  HIGH = 2.4;
export const SIZE = { x: 2.45, back: -1.72, front: 4.3, h: 2.85, bay: 1.72, top: 0.94 };
const WOOD = '#a4552f',
  WOOD2 = '#c9723c',
  DARK = '#5a2a2c',
  CREAM = '#fff1d6',
  WALL = '#2c6f6b',
  LOW = '#7d3a35';
/** the same crowded shelf every time */
const dice = (s) => () => ((s = (s * 48271) % 2147483647) & 0xfffff) / 0x100000;
const TOYS = ['#f2552c', '#ffd56b', '#8fe3cf', '#e8447a', '#3f4bd1', '#fff1d6', '#b9a5e8', '#ff7a59', '#8fd0ee'];

// ---------- small things a shop is full of. Each stands on y = 0 ----------
const capsule = (b, r, c, at, rot = [0, 0, 0.16], c2 = CREAM) =>
  b.in(place([at[0], at[1] + r, at[2]], rot), () => {
    b.add(new THREE.SphereGeometry(r, 18, 7, 0, T2, 0, Math.PI / 2), c, place([0, 0.002, 0]));
    b.add(new THREE.SphereGeometry(r, 18, 7, 0, T2, Math.PI / 2, Math.PI / 2), c2, place([0, -0.002, 0]));
    b.cyl(r * 1.04, r * 1.04, r * 0.16, c, [0, r * 0.05, 0], { n: 20 });
  });
/** a box with a printed band and a round window */
const packet = (b, w, h, d, c, c2, at, ry = 0) =>
  b.in(place(at, [0, ry, 0]), () => {
    b.box([w, h, d], c, [0, h / 2, 0], { r: 0.006 });
    b.box([w * 1.01, h * 0.24, d * 1.01], c2, [0, h * 0.3, 0], { r: 0.004 });
    b.cyl(w * 0.26, w * 0.26, 0.006, c2, [0, h * 0.68, d / 2 + 0.002], { rot: [Math.PI / 2, 0, 0], n: 18 });
    b.cyl(w * 0.13, w * 0.13, 0.008, c, [0, h * 0.68, d / 2 + 0.004], { rot: [Math.PI / 2, 0, 0], n: 14 });
  });
const tin = (b, r, h, c, c2, at) =>
  b.in(place(at), () => {
    b.cyl(r, r, h, c, [0, h / 2, 0]);
    b.cyl(r * 1.02, r * 1.02, h * 0.34, c2, [0, h * 0.46, 0]);
    b.cyl(r * 1.05, r * 1.05, h * 0.14, CREAM, [0, h * 0.98, 0]);
  });
const jar = (b, glass, r, h, at, rnd) => {
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4,
      k = i % 3 ? 0.55 : 0.12;
    b.ball(r * 0.36, TOYS[(i * 5 + ((rnd() * 9) | 0)) % 9], [at[0] + Math.cos(a) * r * k, at[1] + r * 0.36 + Math.floor(i / 3.4) * r * 0.56, at[2] + Math.sin(a) * r * k], { n: 10 }); // prettier-ignore
  }
  b.cyl(r * 0.8, r * 0.74, h * 0.16, '#f2552c', [at[0], at[1] + h * 1.02, at[2]]);
  glass.lathe([[0, 0], [r, 0.004], [r, h * 0.82], [r * 0.78, h * 0.95]], '#dff3ee', at, { n: 20 }); // prettier-ignore
};
const books = (b, w, h, d, at, rnd) => {
  for (let x = 0; x < w - 0.02; ) {
    const t = 0.02 + rnd() * 0.025,
      k = h * (0.78 + rnd() * 0.22);
    b.box([t, k, d], TOYS[(rnd() * 9) | 0], [at[0] + x + t / 2, at[1] + k / 2, at[2]], { r: 0.003 });
    x += t + 0.002;
  }
};
/** a tiny top, for toys on the shelf and for the bowl */
export const toyTop = (b, r, c, c2, at, rot) =>
  b.in(place(at, rot), () => {
    b.lathe([[0, 0], [r * 0.12, r * 0.1], [r * 0.9, r * 0.62], [r, r * 0.74], [r * 0.92, r * 0.9]], c, [0, 0, 0], { n: 22 }); // prettier-ignore
    b.lathe([[r * 0.93, r * 0.88], [r * 0.4, r * 1.02], [r * 0.16, r * 1.06], [r * 0.13, r * 1.5], [0, r * 1.55]], c2, [0, 0, 0], { n: 22 }); // prettier-ignore
  });

// ---------- pictures ----------
const poster = (kind) =>
  art(384, 540, (x, w, h) => {
    const fill = (c, ...p) => {
        x.fillStyle = c;
        x.beginPath();
        p.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a, b));
        x.fill();
      },
      disc = (c, a, b, rx, ry = rx, t = 0) => {
        x.fillStyle = c;
        x.beginPath();
        x.ellipse(a, b, rx, ry, t, 0, 7);
        x.fill();
      },
      rays = (c, cx, cy, n, o = 0) => {
        for (let i = 0; i < n; i++) {
          const a = (i / n) * T2 + o,
            s = (T2 / n) * 0.27;
          fill(c, [cx, cy], [cx + Math.cos(a - s) * 900, cy + Math.sin(a - s) * 900], [cx + Math.cos(a + s) * 900, cy + Math.sin(a + s) * 900]); // prettier-ignore
        }
      },
      top = (cx, cy, r, c, c2, c3, t = 0.12) => {
        x.save();
        x.translate(cx, cy);
        x.rotate(t);
        fill(c3, [-r * 0.12, r * 0.2], [r * 0.12, r * 0.2], [0, r * 0.72]);
        disc(c3, 0, r * 0.18, r * 0.62, r * 0.2);
        disc(c2, 0, 0.02 * r, r, r * 0.33);
        disc(c, 0, -0.06 * r, r, r * 0.33);
        disc(c2, 0, -0.1 * r, r * 0.6, r * 0.19);
        disc(c3, 0, -0.16 * r, r * 0.34, r * 0.13);
        fill(c, [-r * 0.09, -r * 0.18], [r * 0.09, -r * 0.18], [r * 0.07, -r * 0.42], [-r * 0.07, -r * 0.42]);
        x.restore();
      };
    x.fillStyle = CREAM;
    x.fillRect(0, 0, w, h);
    x.save();
    x.beginPath();
    x.rect(20, 20, w - 40, h - 40);
    x.clip();
    if (kind === 'rip') {
      x.fillStyle = '#f2552c';
      x.fillRect(0, 0, w, h);
      rays('#d13048', w / 2, 330, 14);
      disc('#ffd56b', w / 2, 330, 130);
      top(w / 2, 335, 150, '#3f4bd1', '#fff1d6', '#1e1b45');
      words(x, 'RIP!', w / 2, 118, 300, 150, '#fff8e8', { side: '#1e1b45' });
    } else if (kind === 'cat') {
      x.fillStyle = '#8fe3cf';
      x.fillRect(0, 0, w, h);
      disc('#59bdbb', w / 2, 560, 330, 210);
      disc('#fff1d6', w / 2, 270, 120, 104);
      fill('#fff1d6', [88, 230], [94, 110], [176, 190]);
      fill('#f7a63f', [296, 230], [290, 110], [208, 190]);
      disc('#f7a63f', 262, 232, 52, 44, 0.4);
      disc('#1e1b45', 150, 262, 13, 20);
      disc('#1e1b45', 234, 262, 13, 20);
      disc('#e8447a', 192, 294, 12, 8);
      top(w / 2, 440, 112, '#f2552c', '#ffd56b', '#1e1b45', -0.1);
      disc('#fff1d6', 104, 398, 34, 28);
      disc('#fff1d6', 280, 398, 34, 28);
    } else if (kind === 'cup') {
      x.fillStyle = '#3f4bd1';
      x.fillRect(0, 0, w, h);
      rays('#2f2c9c', w / 2, 250, 12, 0.2);
      fill('#ffd56b', [104, 130], [280, 130], [262, 260], [218, 312], [166, 312], [122, 260]);
      fill('#f7a63f', [232, 130], [280, 130], [262, 260], [218, 312], [200, 312]);
      x.lineWidth = 20;
      x.strokeStyle = '#ffd56b';
      for (const s of [-1, 1]) {
        x.beginPath();
        x.ellipse(w / 2 + s * 96, 190, 34, 44, 0, 0, 7);
        x.stroke();
      }
      fill('#f7a63f', [180, 308], [204, 308], [208, 362], [176, 362]);
      fill('#ffd56b', [132, 360], [252, 360], [262, 396], [122, 396]);
      words(x, 'CUP', w / 2, 462, 280, 110, '#fff8e8', { side: '#1e1b45' });
    } else {
      x.fillStyle = '#ffd56b';
      x.fillRect(0, 0, w, h);
      for (let i = 0; i < 5; i++) disc(['#e8447a', '#f2552c', '#8fe3cf', '#3f4bd1', '#b9a5e8'][i], 90 + (i % 2) * 200, 90 + i * 92, 66 - i * 3); // prettier-ignore
      top(w / 2, 270, 150, '#e8447a', '#fff1d6', '#4a2747', -0.2);
      words(x, 'NEW', w / 2, 462, 260, 104, '#1e1b45');
    }
    x.restore();
  });
/** a painted evening: bands of colour, one low sun, two clouds. No place in it */
const evening = () =>
  art(512, 512, (x, w, h) => {
    const band = (c, y, d = 0) => {
      x.fillStyle = c;
      x.beginPath();
      x.moveTo(0, y);
      x.bezierCurveTo(w * 0.3, y - 26 + d, w * 0.6, y + 26 + d, w, y - 6);
      x.lineTo(w, h);
      x.lineTo(0, h);
      x.fill();
    };
    x.fillStyle = '#4c4a9c';
    x.fillRect(0, 0, w, h);
    band('#8a5fae', 90);
    band('#d9689a', 180, 10);
    band('#f7885c', 270, -10);
    band('#ffb35c', 350, 8);
    band('#ffd98a', 430);
    x.fillStyle = '#fff3cf';
    x.beginPath();
    x.arc(330, 352, 46, 0, 7);
    x.fill();
    const cloud = (cx, cy, s, c) => {
      x.fillStyle = c;
      x.beginPath();
      for (const [a, b, r] of [[-70, 0, 26], [-34, -16, 36], [10, -22, 44], [54, -6, 32], [84, 4, 20]]) x.ellipse(cx + a * s, cy + b * s, r * s * 1.2, r * s * 0.8, 0, 0, 7); // prettier-ignore
      x.fill();
    };
    cloud(150, 150, 1, '#f3a0b4');
    cloud(390, 236, 0.8, '#ffc79c');
  });

// ---------- the room ----------
export class Room {
  constructor(R, goods) {
    this.R = R;
    this.root = new THREE.Group();
    this.root.name = 'shop';
    this.at = 0;
    this.want = 0;
    this.speed = 0;
    this.t = 0;
    this.up = this.rise = 0;
    this.racks = null;
    this.shell();
    this.counter();
    this.bits();
    this.shelves(goods);
  }
  shell() {
    const { x, back, front, h } = SIZE,
      g = this.root,
      mid = (back + front) / 2,
      deep = front - back,
      wall = (c, o) => paint({ color: c, kind: 'prop', gloss: 0, rim: 0, drift: 0, ...o });
    const flat = (w, k, m, at, rx, ry) => {
      const q = new THREE.Mesh(new THREE.PlaneGeometry(w, k), m);
      q.applyMatrix4(place(at, [rx, ry, 0]));
      q.receiveShadow = true;
      g.add(q);
      return q;
    };
    flat(x * 2, h, wall('#1f4f52'), [0, h / 2, back], 0, 0);
    // these two never see the sun: one flat colour each, or the paint would cut its edges into them
    const dim = (color) => paint({ color, kind: 'glow' });
    flat(x * 2, deep, dim('#6b2b30'), [0, h, mid], Math.PI / 2, 0);
    flat(deep, h, dim('#1d4c50'), [-x, h / 2, mid], 0, Math.PI / 2);
    flat(deep, h, wall(WALL), [x, h / 2, mid], 0, -Math.PI / 2);
    flat(x * 2, h, wall(WALL), [0, h / 2, front], 0, Math.PI);
    // floor: big soft squares, two close tones
    const f = new Build();
    f.add(new THREE.PlaneGeometry(x * 2, deep), '#c06a40', place([0, 0, mid], [-Math.PI / 2, 0, 0]));
    for (let i = 0; i < 9; i++)
      for (let j = 0; j < 11; j++)
        if ((i + j) % 2 && back + j * 0.6 < front - 0.3)
          f.add(new THREE.PlaneGeometry(0.6, 0.6), '#d58652', place([-x + 0.3 + i * 0.6 - 0.25, 0.002, back + 0.3 + j * 0.6], [-Math.PI / 2, 0, 0])); // prettier-ignore
    g.add(f.mesh({ shadow: false, kind: 'ground', rim: 0, drift: 0 }));
    // panelling, rails, beams
    const b = new Build();
    for (const s of [-1, 1]) {
      b.box([0.03, 0.96, deep], LOW, [(x - 0.012) * s, 0.48, mid], { r: 0.004 });
      b.box([0.06, 0.05, deep], WOOD2, [(x - 0.02) * s, 0.98, mid]);
      for (let i = 0; i < 9; i++) b.box([0.045, 0.9, 0.04], '#6a2f30', [(x - 0.014) * s, 0.5, 0.2 + i * 0.5], { r: 0.004 }); // prettier-ignore
      // the posts the shelves run between
      b.box([0.16, h, 0.5], WOOD, [(x - 0.08) * s, h / 2, back + 0.5]);
      b.box([0.2, 0.1, 0.56], WOOD2, [(x - 0.09) * s, 0.05, back + 0.5]);
    }
    for (const z of [0.9, 2.5]) b.box([x * 2, 0.14, 0.16], DARK, [0, h - 0.07, z]);
    // the board over the shelves, and the rail they slide on
    b.box([x * 2, 0.5, 0.1], WOOD, [0, 2.59, back + 0.74]);
    b.box([x * 2, 0.05, 0.16], WOOD2, [0, 2.33, back + 0.74]);
    b.cyl(0.018, 0.018, x * 2, '#ffd56b', [0, 2.285, back + 0.7], { rot: [0, 0, Math.PI / 2], n: 10 });
    g.add(b.mesh());
    // our name, cut out and hung on the board
    const name = new Build();
    name.box([2.5, 0.42, 0.05], '#f2552c', [0, 0, 0], { r: 0.02 });
    name.box([2.38, 0.31, 0.056], '#d13048', [0, 0, 0], { r: 0.02 });
    const s = name.mesh({ gloss: 0.3 });
    s.position.set(0, 2.6, back + 0.83);
    s.rotation.z = -0.018;
    s.add(
      sheet([2.34, 0.36], art(1404, 216, (q, w, k) => words(q, 'TOP SHELF', w / 2, k / 2 + 6, w * 0.9, 190, '#fff3d6', { lean: 0, side: '#4a2747' })), [0, 0, 0.032], { cut: true }), // prettier-ignore
    );
    g.add(s);
    // the window: a square of evening behind a curtain, and what it throws on the floor
    const win = new THREE.Group(),
      sky = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.25), new THREE.MeshBasicMaterial({ map: evening() })),
      fr = new Build();
    win.add(sky);
    for (const [w, k, px, py] of [[1.5, 0.1, 0, 0.66], [1.5, 0.1, 0, -0.66], [0.1, 1.4, -0.7, 0], [0.1, 1.4, 0.7, 0], [0.05, 1.3, 0, 0], [1.3, 0.05, 0, 0.16]]) fr.box([w, k, 0.08], CREAM, [px, py, 0.02]); // prettier-ignore
    fr.box([1.66, 0.05, 0.24], CREAM, [0, -0.73, 0.1]);
    fr.cyl(0.016, 0.016, 1.9, '#ffd56b', [0, 0.84, 0.12], { rot: [0, 0, Math.PI / 2], n: 8 });
    for (const q of [-1, 1])
      for (let i = 0; i < 5; i++) fr.cyl(0.055, 0.075 + i * 0.004, 1.5, i % 2 ? '#e8447a' : '#f26a8f', [q * (0.9 - i * 0.075), 0.08, 0.12], { n: 10 }); // prettier-ignore
    capsule(fr, 0.07, '#8fe3cf', [-0.3, -0.7, 0.13]);
    toyTop(fr, 0.09, '#ffd56b', '#f2552c', [0.28, -0.7, 0.13]);
    win.add(fr.mesh({ shadow: false }));
    win.position.set(-x + 0.02, 1.72, 1.55);
    win.rotation.y = Math.PI / 2;
    g.add(win);
  }
  counter() {
    const { x, top } = SIZE,
      b = new Build(),
      z = 0;
    // boards along the front in two tones, a wide pale top, a kick board
    b.box([x * 2, top - 0.05, 0.5], '#23605f', [0, (top - 0.05) / 2, z - 0.04]);
    for (let i = 0; i < 12; i++) b.box([0.38, top - 0.24, 0.03], i % 2 ? '#3f9a92' : '#358680', [-x + 0.2 + i * 0.408, 0.5, z + 0.215], { r: 0.01 }); // prettier-ignore
    b.box([x * 2, 0.12, 0.06], '#1d3f4a', [0, 0.06, z + 0.22]);
    b.box([x * 2 - 0.02, 0.06, 0.66], '#e59a56', [0, top - 0.03, z - 0.01], { r: 0.02 });
    b.box([x * 2 - 0.02, 0.022, 0.675], '#b9663a', [0, top - 0.066, z - 0.01], { r: 0.006 });
    this.root.add(b.mesh({ gloss: 0.12 }));
    // where the chosen thing turns: a little round stage
    const s = new Build();
    s.cyl(0.25, 0.23, 0.035, '#4a2747', [0, 0.018, 0], { n: 48 });
    s.cyl(0.215, 0.215, 0.02, '#ffd56b', [0, 0.044, 0], { n: 48 });
    s.cyl(0.18, 0.18, 0.006, '#fff1d6', [0, 0.056, 0], { n: 48 });
    this.plate = s.mesh();
    this.plate.position.set(-0.27, top, 0.02);
    this.root.add(this.plate);
    this.stand = new THREE.Group();
    this.stand.position.set(-0.27, top + 0.06, 0.02);
    this.root.add(this.stand);
    // the test bowl, with somebody's top still going
    const w = new Build();
    w.lathe([[0.1, 0], [0.19, 0.012], [0.215, 0.07], [0.2, 0.078], [0.17, 0.045], [0.09, 0.026], [0, 0.022]], '#8fd0ee', [0, 0, 0], { n: 44 }); // prettier-ignore
    w.ring(0.207, 0.012, '#fff1d6', [0, 0.075, 0], { rot: [Math.PI / 2, 0, 0], n: 44 });
    w.ring(0.09, 0.004, '#3f7fc0', [0, 0.027, 0], { rot: [Math.PI / 2, 0, 0], n: 32, m: 4 });
    const bowl = w.mesh({ gloss: 0.3 });
    bowl.position.set(1.17, top, 0.12);
    this.root.add(bowl);
    const p = new Build();
    toyTop(p, 0.06, '#f2552c', '#ffd56b', [0, 0, 0]);
    for (let i = 0; i < 3; i++) p.ball(0.012, '#fff1d6', [Math.cos(i * 2.094) * 0.05, 0.053, Math.sin(i * 2.094) * 0.05], { n: 8 }); // prettier-ignore
    this.tiny = p.mesh({ gloss: 0.4, alone: true });
    this.tinyAt = new THREE.Group();
    this.tinyAt.add(this.tiny);
    this.tinyAt.position.copy(bowl.position);
    this.root.add(this.tinyAt);
    this.lucky();
    this.till();
  }
  /** a street cat in china: one ear bitten, a patch over the eye, a capsule on its collar. The paw beckons */
  lucky() {
    const b = new Build(),
      white = '#fff3dc';
    b.lathe([[0, 0], [0.105, 0], [0.125, 0.04], [0.112, 0.12], [0.078, 0.18], [0, 0.2]], white, [0, 0, 0], { n: 28, smooth: 1 }); // prettier-ignore
    b.ball(0.098, white, [0, 0.245, 0.01], { s: [1.12, 0.92, 0.95], n: 24 });
    b.ball(0.055, '#f7a63f', [0.055, 0.285, 0.05], { s: [1, 0.85, 0.7], n: 14 });
    b.ball(0.06, '#4a2747', [-0.07, 0.1, -0.05], { s: [0.8, 1.1, 1], n: 14 });
    for (const s of [-1, 1]) {
      const bitten = s < 0;
      b.cut([[-0.036, 0], [0.036, 0], ...(bitten ? [[0.024, 0.036], [0.008, 0.034], [0.006, 0.056]] : [[0.004, 0.07]]), [-0.014, 0.05]], 0.026, s > 0 ? '#f7a63f' : white, [s * 0.064, 0.31, 0], { rot: [0, 0, -s * 0.25], bevel: 0.004 }); // prettier-ignore
      b.ball(0.0115, '#1e1b45', [s * 0.038, 0.25, 0.098], { s: [1, 1.5, 0.5], n: 12 });
      b.ball(0.02, '#ff9d9d', [s * 0.064, 0.222, 0.086], { s: [1, 0.6, 0.4], n: 10 });
      b.ball(0.036, white, [s * 0.052, 0.022, 0.105], { s: [1, 0.7, 1.2], n: 14 });
    }
    b.ball(0.01, '#e8447a', [0, 0.229, 0.107], { s: [1.2, 0.8, 0.8], n: 10 });
    b.ring(0.079, 0.013, '#e8447a', [0, 0.172, 0.006], { rot: [Math.PI / 2 + 0.1, 0, 0] });
    capsule(b, 0.026, '#ffd56b', [0, 0.118, 0.09]);
    b.box([0.24, 0.03, 0.2], '#c23a4a', [0, -0.006, 0.02]);
    b.rope([[0.06, 0.04, -0.09], [0.14, 0.05, -0.1], [0.17, 0.12, -0.06], [0.15, 0.17, -0.04]], 0.017, '#f7a63f'); // prettier-ignore
    const cat = b.mesh({ gloss: 0.7, alone: true });
    const p = new Build();
    p.rope(
      [
        [0, 0, 0],
        [-0.03, 0.05, 0.02],
        [-0.03, 0.12, 0.035],
      ],
      0.027,
      white,
      { m: 10 },
    );
    p.ball(0.036, white, [-0.03, 0.135, 0.045], { n: 14 });
    this.paw = p.mesh({ gloss: 0.7, alone: true });
    this.paw.position.set(-0.094, 0.14, 0.03);
    cat.add(this.paw);
    cat.position.set(1.52, SIZE.top + 0.02, -0.06);
    cat.rotation.y = -0.42;
    cat.scale.setScalar(1.15);
    this.root.add(cat);
  }
  till() {
    const b = new Build();
    b.box([0.4, 0.14, 0.32], '#8fe3cf', [0, 0.07, 0], { r: 0.02 });
    b.box([0.36, 0.09, 0.02], '#59bdbb', [0, 0.07, 0.16]);
    b.ball(0.014, '#ffd56b', [0, 0.07, 0.178], { n: 10 });
    b.in(place([0, 0.14, -0.02], [-0.5, 0, 0]), () => {
      b.box([0.36, 0.2, 0.12], '#8fe3cf', [0, 0.07, 0], { r: 0.02 });
      for (let i = 0; i < 12; i++) b.cyl(0.018, 0.018, 0.03, ['#fff1d6', '#f2552c', '#ffd56b'][i % 3], [-0.11 + (i % 4) * 0.073, 0.035 + ((i / 4) | 0) * 0.052, 0.07], { rot: [Math.PI / 2, 0, 0], n: 12 }); // prettier-ignore
    });
    b.box([0.3, 0.13, 0.09], '#8fe3cf', [0, 0.36, -0.1], { r: 0.03 });
    b.box([0.24, 0.08, 0.02], '#1e1b45', [0, 0.36, -0.054]);
    b.rope(
      [
        [0.2, 0.12, 0],
        [0.26, 0.14, 0.02],
        [0.27, 0.22, 0.03],
      ],
      0.01,
      '#fff1d6',
    );
    b.ball(0.024, '#f2552c', [0.27, 0.235, 0.03], { n: 12 });
    const m = b.mesh({ gloss: 0.3 });
    m.position.set(-1.5, SIZE.top, -0.02);
    m.rotation.y = 0.3;
    this.root.add(m);
  }
  /** everything else that makes it a room */
  bits() {
    const { x, h, back } = SIZE,
      g = this.root,
      b = new Build(),
      glass = new Build();
    // lamps over the counter: enamel shades, and a flat cone of light under each
    this.lamps = [-1.45, 1.4].map((px, i) => {
      const l = new THREE.Group(),
        s = new Build(),
        glow = new THREE.Mesh(
          new THREE.SphereGeometry(0.055, 16, 10),
          new THREE.MeshBasicMaterial({ color: '#fff0c0' }),
        );
      s.cyl(0.006, 0.006, 0.62, '#1e1b45', [0, 0.44, 0], { n: 6 });
      s.lathe([[0.19, 0], [0.182, 0.02], [0.13, 0.09], [0.045, 0.135], [0.034, 0.18], [0, 0.185]], ['#f2552c', '#ffd56b', '#8fe3cf'][i], [0, 0, 0], { n: 32 }); // prettier-ignore
      s.lathe(
        [
          [0.03, 0.11],
          [0.12, 0.085],
          [0.18, 0.004],
        ],
        '#fff1d6',
        [0, 0, 0],
        { n: 32 },
      );
      glow.position.y = 0.035;
      l.add(s.mesh({ gloss: 0.5, shadow: false }), glow);
      l.position.set(px, h - 0.5, 0.12);
      g.add(l);
      return l;
    });
    // bunting
    const line = (i) => [-x + (i / 14) * x * 2, 2.62 - Math.sin(((i % 7) / 7) * Math.PI) * 0.16, 0.78];
    b.rope(Array.from({ length: 15 }, (_, i) => line(i)), 0.005, '#fff1d6', { n: 60, m: 4 }); // prettier-ignore
    // it is tied up: to a nail in each wall, and in the middle to the beam
    b.rope([[0, 2.62, 0.78], [0, 2.67, 0.8], [0, 2.73, 0.84]], 0.005, '#fff1d6', { n: 8, m: 4 });
    for (const [px, py, pz] of [[-x + 0.01, 2.62, 0.78], [0, 2.71, 0.835], [x - 0.01, 2.62, 0.78]]) b.ball(0.014, '#ffd56b', [px, py, pz], { n: 8 }); // prettier-ignore
    for (let i = 0; i < 28; i++) {
      const a = line(i / 2);
      b.cut([[-0.075, 0], [0.075, 0], [0, -0.17]], 0.004, TOYS[(i * 2) % 8], [a[0], a[1], a[2]], { rot: [0, 0, 0.06 * (i % 2 ? 1 : -1)] }); // prettier-ignore
    }
    // right wall: posters, a clock, a shelf with a plant. Left wall: the window, one poster
    for (const [k, px, py, pz, s, r] of [
      ['rip', x, 1.78, 1.3, 1, 0.02],
      ['cat', x, 1.62, 2.0, 0.86, -0.03],
      ['cup', x, 1.86, 2.68, 0.9, 0.025],
      ['new', -x, 1.7, 3.1, 1, -0.02],
    ])
      g.add(sheet([0.6 * s, 0.84 * s], poster(k), [px - Math.sign(px) * 0.012, py, pz], { rot: [0, (-Math.sign(px) * Math.PI) / 2, r] })); // prettier-ignore
    // hooks with cords on the right, near the counter
    b.box([0.05, 0.07, 0.9], WOOD2, [x - 0.03, 1.95, 0.25]);
    for (let i = 0; i < 5; i++) {
      const z = -0.1 + i * 0.17,
        c = ['#e8447a', '#ffd56b', '#8fe3cf', '#f2552c', '#b9a5e8'][i],
        low = 0.42 + (i % 2) * 0.12;
      b.cyl(0.008, 0.008, 0.08, '#ffd56b', [x - 0.08, 1.95, z], { rot: [0, 0, Math.PI / 2], n: 8 });
      b.rope([[x - 0.1, 1.95, z - 0.01], [x - 0.09, 1.95 - low * 0.6, z - 0.045], [x - 0.09, 1.95 - low, z], [x - 0.09, 1.95 - low * 0.6, z + 0.045], [x - 0.1, 1.95, z + 0.01]], 0.011, c, { n: 26 }); // prettier-ignore
      b.box([0.03, 0.09, 0.05], '#1e1b45', [x - 0.09, 1.95 - low - 0.04, z]);
    }
    // the machine with the capsules, on the left by the window
    b.in(place([-1.95, 0, 0.72], [0, 0.55, 0]), () => {
      b.box([0.5, 0.62, 0.46], '#f2552c', [0, 0.31, 0], { r: 0.04 });
      b.box([0.42, 0.2, 0.03], CREAM, [0, 0.44, 0.235]);
      b.cyl(0.06, 0.06, 0.05, '#ffd56b', [0, 0.44, 0.27], { rot: [Math.PI / 2, 0, 0] });
      b.box([0.1, 0.025, 0.03], '#1e1b45', [0, 0.44, 0.3]);
      b.box([0.18, 0.12, 0.03], '#1e1b45', [0, 0.2, 0.235]);
      const r = dice(5);
      for (let i = 0; i < 34; i++) {
        const a = i * 2.4,
          q = Math.sqrt((i % 11) / 11) * 0.17;
        capsule(b, 0.052, TOYS[(r() * 9) | 0], [Math.cos(a) * q, 0.63 + ((i / 11) | 0) * 0.088, Math.sin(a) * q], [r() * 3, r() * 3, r() * 3]); // prettier-ignore
      }
      b.cyl(0.24, 0.2, 0.08, '#d13048', [0, 1.09, 0]);
      b.ball(0.04, '#ffd56b', [0, 1.15, 0], { n: 12 });
    });
    glass.in(place([-1.95, 0, 0.72]), () => glass.lathe([[0.22, 0.6], [0.265, 0.72], [0.265, 0.94], [0.22, 1.06]], '#e6f4f0', [0, 0, 0], { n: 32, smooth: 1 })); // prettier-ignore
    // two stools, a basket of capsules, a rug, a plant
    for (const [px, pz, c] of [
      [-0.75, 0.95, '#8fe3cf'],
      [1.35, 1.05, '#ffd56b'],
    ]) {
      // prettier-ignore
      b.cyl(0.17, 0.18, 0.07, c, [px, 0.62, pz], { n: 28 });
      b.cyl(0.175, 0.175, 0.02, CREAM, [px, 0.58, pz], { n: 28 });
      for (let i = 0; i < 4; i++) b.cyl(0.017, 0.013, 0.6, '#5a2a2c', [px + Math.cos(i * 1.571 + 0.78) * 0.14, 0.29, pz + Math.sin(i * 1.571 + 0.78) * 0.14], { rot: [Math.sin(i * 1.571 + 0.78) * -0.12, 0, Math.cos(i * 1.571 + 0.78) * 0.12], n: 8 }); // prettier-ignore
      b.ring(0.14, 0.009, '#ffd56b', [px, 0.22, pz], { rot: [Math.PI / 2, 0, 0] });
    }
    b.lathe(
      [
        [0, 0],
        [0.2, 0],
        [0.27, 0.26],
        [0.25, 0.27],
        [0.22, 0.2],
        [0, 0.2],
      ],
      '#d98a4a',
      [1.95, 0, 1.75],
      { n: 26 },
    );
    b.ring(0.262, 0.02, '#b9663a', [1.95, 0.265, 1.75], { rot: [Math.PI / 2, 0, 0] });
    const r = dice(9);
    for (let i = 0; i < 15; i++) {
      const a = i * 2.4,
        q = Math.sqrt(i / 15) * 0.19;
      capsule(b, 0.066, TOYS[(i * 4) % 9], [1.95 + Math.cos(a) * q, 0.2 + (i < 6 ? 0.075 : 0), 1.75 + Math.sin(a) * q], [r() * 3, r() * 3, r() * 3]); // prettier-ignore
    }
    b.lathe(
      [
        [0, 0],
        [0.13, 0],
        [0.17, 0.28],
        [0.15, 0.29],
        [0, 0.25],
      ],
      '#3f4bd1',
      [-2.1, 0, 2.75],
      { n: 26 },
    );
    const leaf = (len, w) => {
      const s = new THREE.Shape();
      s.moveTo(0, 0);
      s.quadraticCurveTo(w, len * 0.45, 0, len);
      s.quadraticCurveTo(-w, len * 0.45, 0, 0);
      return s;
    };
    for (let i = 0; i < 11; i++) b.cut(leaf(0.5 + (i % 3) * 0.12, 0.13), 0.008, i % 2 ? '#2f7a55' : '#4a9a62', [-2.1, 0.24, 2.75], { rot: [0.35 + (i % 3) * 0.22, i * 2.4, 0] }); // prettier-ignore
    b.box([0.09, 0.17, 0.02], '#fff1d6', [x - 0.09, 1.96, back + 0.76], { r: 0.008 });
    b.rope([[x - 0.09, 1.96, back + 0.76], [x - 0.12, 1.92, back + 0.88], [x - 0.29, 1.93, back + 0.97], [x - 0.32, 2.05, back + 0.97]], 0.015, '#fff1d6'); // prettier-ignore
    g.add(b.mesh({ gloss: 0.15 }));
    const rug = new Build();
    for (const [
      q,
      c,
      y,
    ] of [[1.02, '#3a3478', 0.006], [0.88, '#ffd56b', 0.009], [0.8, '#e8447a', 0.012], [0.44, '#fff1d6', 0.015], [0.34, '#3f4bd1', 0.018]]) // prettier-ignore
      rug.cyl(q, q, 0.006, c, [0.25, y, 2.15], { n: 56, s: [1.15, 1, 0.8] });
    g.add(rug.mesh({ shadow: false, kind: 'ground', rim: 0, drift: 0 }));
    // the fan, high on the right: an arm from the post carries it, and it turns on the end of that arm
    const base = new Build(),
      blades = new Build(),
      cage = new Build();
    base.cyl(0.05, 0.06, 0.11, '#8fe3cf', [0, 0, -0.03], { rot: [Math.PI / 2, 0, 0] });
    const petal = new THREE.Shape();
    petal.moveTo(0, 0.02);
    petal.bezierCurveTo(0.09, 0.04, 0.12, 0.17, 0.03, 0.185);
    petal.bezierCurveTo(-0.04, 0.17, -0.02, 0.08, 0, 0.02);
    for (let i = 0; i < 3; i++) blades.cut(petal, 0.006, '#8fd0ee', [0, 0, 0.045], { rot: [0, 0.25, i * 2.094] });
    blades.ball(0.034, '#f2552c', [0, 0, 0.055], { n: 14 });
    cage.ring(0.2, 0.009, '#fff1d6', [0, 0, 0.05], { n: 40 });
    cage.ring(0.11, 0.004, '#fff1d6', [0, 0, 0.09], { n: 32, m: 5 });
    for (let i = 0; i < 8; i++) cage.rope([[0, 0, 0.1], [Math.cos(i * 0.785) * 0.12, Math.sin(i * 0.785) * 0.12, 0.09], [Math.cos(i * 0.785) * 0.2, Math.sin(i * 0.785) * 0.2, 0.05]], 0.0035, '#fff1d6', { n: 8, m: 4 }); // prettier-ignore
    this.fan = new THREE.Group();
    this.blades = blades.mesh({ gloss: 0.3, shadow: false });
    this.fan.add(base.mesh({ gloss: 0.4, shadow: false }), this.blades, cage.mesh({ shadow: false }));
    this.fan.position.set(x - 0.32, 2.1, back + 1.0);
    g.add(this.fan);
    this.glass = glass.mesh({ kind: 'glass', opacity: 0.22, shadow: false });
    g.add(this.glass);
  }
  shelves(goods) {
    const { bay, back } = SIZE,
      D = 0.42,
      ROWS = [0.98, 1.36, 1.74, 2.08];
    this.things = {};
    this.gear = new THREE.Group();
    this.root.add(this.gear);
    this.bays = SHELVES.map((S, i) => {
      const g = new THREE.Group(),
        b = new Build(),
        glass = new Build(),
        rnd = dice(77 + i * 131),
        W = bay - 0.02;
      b.box([W, 2.26, 0.03], S.back, [0, 1.13, 0.015], { r: 0.004 });
      for (const s of [-1, 1]) b.box([0.045, 2.26, D], WOOD, [(s * (W - 0.045)) / 2, 1.13, D / 2]);
      for (const y of ROWS) b.box([W - 0.08, 0.028, D - 0.02], WOOD2, [0, y - 0.014, D / 2]);
      b.box([W, 0.94, D], '#8a4430', [0, 0.47, D / 2]);
      for (const s of [-1, 1]) {
        b.box([W * 0.46, 0.72, 0.02], '#a4552f', [(s * W) / 4, 0.5, D], { r: 0.008 });
        b.ball(0.018, '#ffd56b', [s * 0.07, 0.62, D + 0.02], { n: 10 });
      }
      // the name of the shelf
      b.box([0.86, 0.2, 0.03], '#4a2747', [0, 2.17, D + 0.012], { r: 0.012, rot: [0, 0, -0.02] });
      const label = sheet([0.8, 0.18], art(480, 108, (x, w, h) => {
        x.fillStyle = S.tone;
        x.fillRect(0, 0, w, h);
        words(x, S.name.toUpperCase(), w / 2, h / 2 + 3, w * 0.86, 84, '#1e1b45', { lean: 0 });
      }), [0, 2.17, D + 0.03], { rot: [0, 0, -0.02] }); // prettier-ignore
      // goods on the two rows you look at, the rest of the shop round them
      const list = (goods[S.slot] || []).filter((p) => !p.given && !p.hidden).slice(0, FULL),
        half = Math.ceil(list.length / 2);
      list.forEach((p, k) => {
        const row = k < half ? 1 : 0,
          n = row ? half : list.length - half,
          q = k - (row ? 0 : half),
          holder = new THREE.Group();
        holder.position.set((q - (n - 1) / 2) * Math.min(0.37, 1.4 / n), ROWS[row + 1] + 0.012, 0.25);
        holder.userData = { slot: S.slot, id: p.id };
        g.add(holder);
        this.things[S.slot + ' ' + p.id] = holder;
        b.box([0.24, 0.012, 0.2], CREAM, [holder.position.x, holder.position.y - 0.006, 0.26], { r: 0.004 });
      });
      // below: tins and packets. Above: boxes up to the board
      for (let px = -W / 2 + 0.14, k = 0; px < W / 2 - 0.1; k++) {
        const w = 0.12 + rnd() * 0.07;
        if (k % 4 === 1) jar(b, glass, w * 0.55, 0.24, [px + w * 0.4, ROWS[0], 0.24], rnd);
        else if (k % 4 === 3) tin(b, w * 0.5, 0.17 + rnd() * 0.08, TOYS[(rnd() * 9) | 0], TOYS[(rnd() * 9) | 0], [px + w * 0.4, ROWS[0], 0.25]); // prettier-ignore
        else packet(b, w, 0.2 + rnd() * 0.1, 0.12, TOYS[(rnd() * 9) | 0], TOYS[(rnd() * 9) | 0], [px + w * 0.4, ROWS[0], 0.24], (rnd() - 0.5) * 0.3); // prettier-ignore
        px += w + 0.025;
      }
      books(b, 0.34, 0.15, 0.2, [-W / 2 + 0.05, ROWS[3], 0.2], rnd);
      for (let k = 0; k < 3; k++) capsule(b, 0.062, TOYS[(k * 4 + i) % 9], [W / 2 - 0.13 - k * 0.135, ROWS[3], 0.22], [rnd(), rnd() * 3, 0.3]); // prettier-ignore
      g.add(b.mesh({ gloss: 0.1 }), glass.mesh({ kind: 'glass', opacity: 0.2, shadow: false }), label);
      g.position.z = back + 0.12;
      this.gear.add(g);
      return g;
    });
    this.lay();
  }
  /** the wall behind the shelves: a pegboard, the tools somebody paints with, and one big sheet of pictures */
  wall() {
    const { x, back } = SIZE,
      b = new Build(),
      glass = new Build(),
      rnd = dice(409),
      z = back + 0.03,
      g = (this.racks = new THREE.Group());
    b.box([x * 2 - 0.3, 1.5, 0.03], '#d98a55', [0, 1.62, z]);
    b.box([x * 2 - 0.3, 0.94, 0.34], '#8a4430', [0, 0.47, z + 0.17]);
    b.box([x * 2 - 0.3, 0.035, 0.36], WOOD2, [0, 0.95, z + 0.18]);
    // the rod the sheet hangs on
    b.cyl(0.014, 0.014, x * 2 - 0.3, '#ffd56b', [0, 2.225, z + 0.1], { rot: [0, 0, Math.PI / 2], n: 10 });
    // left and right of the sheet: ribbon on a rod, and under it brushes, each on its hook
    for (const s of [-1, 1]) {
      b.cyl(0.012, 0.012, 0.8, '#ffd56b', [s * 1.38, 1.98, z + 0.1], { rot: [0, 0, Math.PI / 2], n: 10 });
      for (const q of [-1, 1]) b.box([0.03, 0.07, 0.11], '#8a4430', [s * 1.38 + q * 0.39, 1.98, z + 0.055], { r: 0.006 });
      for (let i = 0; i < 4; i++) {
        const px = s * (1.11 + i * 0.18),
          c = TOYS[(i * 2 + (s > 0 ? 3 : 0)) % 9],
          r = 0.05 + ((i * 3) % 4) * 0.007,
          low = 0.13 + ((i * 5) % 4) * 0.045;
        b.cyl(r, r, 0.1, c, [px, 1.98, z + 0.1], { rot: [0, 0, Math.PI / 2], n: 24 });
        for (const q of [-1, 1]) b.cyl(0.07, 0.07, 0.01, CREAM, [px + q * 0.055, 1.98, z + 0.1], { rot: [0, 0, Math.PI / 2], n: 24 }); // prettier-ignore
        b.box([0.09, low, 0.005], c, [px, 1.98 - low / 2, z + 0.1 + r], { r: 0.001 });
      }
      b.box([0.78, 0.045, 0.02], '#8a4430', [s * 1.38, 1.62, z + 0.025], { r: 0.006 });
      for (let i = 0; i < 4; i++) {
        const px = s * (1.08 + i * 0.2),
          c = TOYS[(i * 3 + 1) % 9];
        b.cyl(0.006, 0.006, 0.06, '#ffd56b', [px, 1.62, z + 0.05], { rot: [Math.PI / 2, 0, 0], n: 8 });
        b.ring(0.016, 0.004, '#4a2747', [px, 1.605, z + 0.055], { n: 14, m: 5 });
        b.cyl(0.012, 0.016, 0.28, c, [px, 1.45, z + 0.055], { n: 12 });
        b.cyl(0.024, 0.024, 0.05, '#ffd56b', [px, 1.29, z + 0.055], { n: 14 });
        b.lathe([[0, 0], [0.012, 0.02], [0.03, 0.065], [0.024, 0.09]], i % 2 ? CREAM : c, [px, 1.18, z + 0.055], { n: 14 }); // prettier-ignore
      }
    }
    for (let i = 0; i < 17; i++) {
      const px = -x + 0.32 + i * 0.27;
      if (i % 4 === 2) jar(b, glass, 0.07, 0.17, [px, 0.968, z + 0.2], rnd);
      else tin(b, 0.075, 0.13 + (i % 3) * 0.02, TOYS[(i * 5) % 9], TOYS[(i * 5 + 4) % 9], [px, 0.968, z + 0.2]);
    }
    g.add(b.mesh({ gloss: 0.1 }), glass.mesh({ kind: 'glass', opacity: 0.2, shadow: false }));
    this.map = art(SHEET.px, SHEET.py, () => {});
    this.paper = sheet([SHEET.w, SHEET.h], this.map, [0, 0, 0]);
    this.hung = new THREE.Group();
    const clip = new Build();
    for (const s of [-1, 1]) clip.box([0.05, 0.09, 0.03], '#4a2747', [s * SHEET.w * 0.4, SHEET.h / 2 + 0.012, 0.005], { r: 0.006 }); // prettier-ignore
    this.hung.add(this.paper, clip.mesh());
    this.hung.position.set(SHEET.x, SHEET.y, z + 0.13);
    this.gone = 0; // where the sheet is on its rod
    this.leaving = null;
    g.add(this.hung);
    this.root.add(g);
  }
  side(looks, now) {
    if (looks && !this.racks) this.wall();
    this.up = looks ? 1 : 0;
    if (now) this.rise = this.up;
    this.raise();
  }
  raise() {
    this.gear.position.y = this.rise * HIGH;
    this.gear.visible = this.rise < 0.995;
    if (this.racks) this.racks.visible = this.rise > 0.005;
  }
  /** next: { rack, items: [[p, hidden]], pics: new Map() }. way: 1 it comes from the right, -1 from the left, 0 it is simply there */
  hang(next, way = 0) {
    this.next = next;
    if (!way) return this.draw(next);
    this.leaving = way;
  }
  draw(q) {
    const { px: W, py: H } = SHEET,
      x = this.map.image.getContext('2d'),
      n = Math.max(1, q.items.length),
      top = 124,
      cols = n <= 5 ? n : n <= 12 ? Math.ceil(n / 2) : n <= 21 ? Math.ceil(n / 3) : Math.ceil(n / 4),
      rows = Math.ceil(n / cols),
      cell = Math.min((W - 56) / cols, (H - top - 24) / rows, 300);
    this.shown = q;
    q.at = new Map();
    x.fillStyle = q.rack.back;
    x.fillRect(0, 0, W, H);
    x.fillStyle = q.rack.tone;
    x.fillRect(0, 0, W, 104);
    words(x, q.rack.name.toUpperCase(), W / 2, 56, W * 0.8, 88, '#1e1b45', { lean: 0 });
    q.items.forEach(([p, dark], i) => {
      const row = Math.floor(i / cols),
        inRow = row === rows - 1 ? n - row * cols : cols,
        cx = W / 2 + ((i % cols) - (inRow - 1) / 2) * cell,
        cy = top + (H - top - 24 - rows * cell) / 2 + (row + 0.5) * cell,
        a = cell * 0.45;
      x.fillStyle = dark ? '#8a7cc4' : CREAM;
      x.fillRect(cx - a, cy - a, a * 2, a * 2);
      q.at.set(p, [cx, cy, a]);
    });
    q.dark = new Map(q.items);
    for (const [p, c] of q.pics) this.stick(p, c);
    this.map.needsUpdate = true;
  }
  stick(p, c) {
    const at = this.shown.at.get(p);
    if (!at) return;
    const x = this.map.image.getContext('2d');
    // hidden looks are drawn in a light tone, for dark ground. This card is light
    if (this.shown.dark.get(p) && isLook(p)) x.filter = 'brightness(.42)';
    x.drawImage(c, at[0] - at[2], at[1] - at[2], at[2] * 2, at[2] * 2);
    x.filter = 'none';
  }
  pin(on, p, canvas) {
    on.pics.set(p, canvas);
    if (this.shown !== on) return;
    this.stick(p, canvas);
    this.wet = true;
  }
  /** called when no more pictures are coming for now: they go to the graphics card together */
  dry() {
    if (this.wet) this.map.needsUpdate = true;
    this.wet = false;
  }
  spot(slot, id, out) {
    if (!this.up) {
      const h = this.things[slot + ' ' + id];
      if (h) h.getWorldPosition(out).y += 0.1;
      return !!h;
    }
    for (const [p, [x, y]] of this.shown?.at || [])
      if (p.slot === slot && p.id === id) {
        out.set((x / SHEET.px - 0.5) * SHEET.w, (0.5 - y / SHEET.py) * SHEET.h, 0.02);
        this.hung.updateWorldMatrix(true, false);
        out.applyMatrix4(this.hung.matrixWorld);
        return true;
      }
    return false;
  }
  /** puts the bays where the slide has got to. They go round in a ring behind the walls */
  lay() {
    const n = this.bays.length;
    this.bays.forEach((g, i) => {
      const k = ((((i - this.at + n / 2) % n) + n) % n) - n / 2;
      g.position.x = k * SIZE.bay - 0.12;
    });
  }
  stock(slot, id) {
    return this.things[slot + ' ' + id];
  }
  turn(i, now) {
    const n = this.bays.length,
      d = ((((i - this.want + n / 2) % n) + n) % n) - n / 2;
    this.want += d === -n / 2 ? n / 2 : d;
    if (now) {
      this.at = this.want;
      this.speed = 0;
      this.lay();
    }
  }
  update(dt) {
    this.t += dt;
    const t = this.t;
    // heavy, then it gives, runs, and knocks against its stop
    this.speed += ((this.want - this.at) * 70 - this.speed * 11.5) * dt;
    this.at += this.speed * dt;
    if (Math.abs(this.speed) > 1e-4) this.lay();
    if (this.rise !== this.up) {
      this.rise += Math.sign(this.up - this.rise) * Math.min(Math.abs(this.up - this.rise), dt / 0.42);
      this.gear.position.y = this.rise ** 2 * (3 - 2 * this.rise) * HIGH;
      this.gear.visible = this.rise < 0.995;
      this.racks.visible = this.rise > 0.005;
    }
    if (this.racks?.visible) {
      // off its rod to one side, and the next one in from the other
      if (this.leaving) {
        this.gone -= this.leaving * dt * 17;
        if (Math.abs(this.gone) > SHEET.off) {
          this.gone = this.leaving * SHEET.off;
          this.leaving = null;
          this.draw(this.next);
        }
      } else if (this.gone) {
        this.gone *= Math.exp(-13 * dt);
        if (Math.abs(this.gone) < 0.001) this.gone = 0;
      }
      this.hung.position.x = SHEET.x + this.gone;
    }
    this.fan.rotation.y = -0.35 + Math.sin(t * 0.5) * 0.5;
    this.blades.rotation.z = -t * 9;
    this.paw.rotation.x = 0.25 + Math.max(0, Math.sin(t * 2.2)) * -0.75;
    const a = t * 1.35,
      r = 0.085 + 0.03 * Math.sin(t * 0.41);
    this.tinyAt.position.set(1.17 + Math.cos(a) * r, SIZE.top + 0.024 + r * r * 1.9, 0.12 + Math.sin(a) * r);
    this.tinyAt.rotation.set(0.12 * Math.sin(a * 1.9), 0, 0.14 * Math.cos(a * 1.9));
    this.tiny.rotation.y = t * 17;
    this.lamps.forEach((l, i) => (l.rotation.z = Math.sin(t * 0.7 + i * 2) * 0.012));
  }
}
