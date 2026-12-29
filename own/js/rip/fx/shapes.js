// The big drawn shapes of the moves: one sheet of flat pictures with three planes each. Red: the lit plane. Green: the whole shape.
// Blue: the drawn details. Marks (marks.js) puts the colours in: a lit, b shade, e details. Drawn once, on a canvas, 200 units a cell.
import { THREE } from '../../render.js';
import { more } from './shapes-more.js';
const S = 256,
  COLS = 10,
  ROWS = 8;
const LIT = '#ff0',
  BODY = '#0f0',
  INK = '#0ff';
/** a path from numbers: [x, y] a corner, [x, y, x, y] a bend, [x, y, x, y, x, y] a double bend. The first is the start */
const go = (x, l) => {
  x.beginPath();
  l.forEach((p, i) => {
    if (!i) x.moveTo(...p);
    else if (p.length === 2) x.lineTo(...p);
    else if (p.length === 4) x.quadraticCurveTo(...p);
    else x.bezierCurveTo(...p);
  });
  x.closePath();
};
const fill = (x, c, l) => {
    x.fillStyle = c;
    go(x, l);
    x.fill();
  },
  round = (x, c, a, b, r, s = r, t = 0) => {
    x.fillStyle = c;
    x.beginPath();
    x.ellipse(a, b, r, s, t, 0, 7);
    x.fill();
  },
  line = (x, c, w, l) => {
    x.strokeStyle = c;
    x.lineWidth = w;
    x.beginPath();
    l.forEach((p, i) =>
      !i
        ? x.moveTo(...p)
        : p.length === 2
          ? x.lineTo(...p)
          : p.length === 4
            ? x.quadraticCurveTo(...p)
            : x.bezierCurveTo(...p),
    );
    x.stroke();
  },
  /** the lit plane: the same shape again, cut by a line of light */
  lit = (x, path, cut) => {
    x.save();
    go(x, path);
    x.clip();
    fill(x, LIT, cut);
    x.restore();
  };
/** a round open eye with a light in it, and a brow that is up: whatever these creatures do, they are having fun */
const eye = (x, a, b, r, s) => {
  round(x, INK, a, b, r, r * 1.2);
  round(x, LIT, a - r * 0.3, b - r * 0.45, r * 0.36);
  line(x, INK, r * 0.42, [[a - r * 0.9, b - r * (1.75 + 0.2 * s)], [a, b - r * 2.35, a + r * 0.9, b - r * (1.75 - 0.2 * s)]]); // prettier-ignore
};
export const DRAW = {
  // a cat's paw, toes up, claws out
  paw(x) {
    for (const [a, b, t] of [
      [-62, -28, -0.42],
      [-22, -60, -0.12],
      [24, -60, 0.12],
      [64, -26, 0.42],
    ]) {
      x.save();
      x.translate(a, b);
      x.rotate(t);
      fill(x, INK, [[-11, -14], [-6, -30, 6, -52], [16, -28, 11, -14]]); // prettier-ignore
      round(x, BODY, 0, 0, 23, 27);
      round(x, LIT, -4, -6, 16, 18);
      x.restore();
    }
    const p = [[-70, 48], [-72, 0, -34, -10, -26, -24], [-14, -42, 16, -42, 28, -24], [38, -8, 74, 2, 72, 48], [70, 92, 26, 76, 0, 80], [-26, 78, -68, 90, -70, 48]]; // prettier-ignore
    fill(x, BODY, p);
    // the lit plane is the pad again, a little smaller and up to the left, as on the toes
    fill(
      x,
      LIT,
      p.map((q) => q.map((v, i) => (i % 2 ? (v - 24) * 0.76 + 16 : v * 0.78 - 5))),
    );
  },
  // one half of a crab's claw, its hinge at the left, biting downwards. The other half is the same, mirrored
  jaw(x) {
    const p = [[-94, 26], [-104, -30, -50, -72, 6, -66], [60, -60, 92, -22, 96, 34], [80, 14, 62, 8, 52, 12], [46, 24, 40, 28, 32, 30], [28, 18, 18, 14, 10, 18], [4, 32, -4, 34, -12, 34], [-16, 24, -24, 22, -34, 26], [-54, 44, -84, 50, -94, 26]]; // prettier-ignore
    fill(x, BODY, p);
    lit(x, p, [[-110, -90], [110, -90], [96, -10], [40, -26, -20, -20], [-60, -14, -110, 10]]); // prettier-ignore
  },
  // the bluebird coming straight at you, wings spread, its tuft on end
  gull(x) {
    fill(x, BODY, [[-13, 62], [-26, 98], [0, 88], [26, 98], [13, 62]]);
    // four feathers to a wing, from the shoulder, each with a pale tip
    for (const s of [-1, 1])
      for (const [a, b, k] of [[56, 58, 13], [78, 40, 14], [92, 14, 15], [92, -18, 16]]) {
        const n = Math.hypot(a - 14, b - 20),
          [u, v] = [(a - 14) / n, (b - 20) / n],
          q = (l, w) => [s * (14 + u * l + v * w), 20 + v * l - u * w];
        fill(x, BODY, [q(0, -13), [...q(n * 0.6, -k * 1.25), ...q(n, -k * 0.6)], [...q(n + k * 0.8, 0), ...q(n, k * 0.6)], [...q(n * 0.6, k * 1.25), ...q(0, 13)]]); // prettier-ignore
        const [cx, cy] = q(n - k * 0.25, 0);
        round(x, LIT, cx, cy, k * 0.62, k * 0.42, Math.atan2(v, s * u));
      }
    // three feathers that no comb has ever beaten
    for (const [a, b, w] of [[-24, -84, 7], [2, -98, 8], [25, -80, 7]]) fill(x, BODY, [[a * 0.3 - w, -46], [a * 0.5 - w, b * 0.8, a, b], [a * 0.6 + w, b * 0.8, a * 0.3 + w, -46]]); // prettier-ignore
    round(x, BODY, 0, 34, 36, 44);
    round(x, BODY, 0, -18, 45, 41);
    // its breast. The face is the colour of the rest, with pale rings round the eyes, and the beak is small, open: it sings
    fill(x, LIT, [[-25, 32], [0, 20, 25, 32], [26, 62, 0, 68], [-26, 62, -25, 32]]);
    for (const s of [-1, 1]) {
      round(x, LIT, 19 * s, -20, 17, 19);
      round(x, INK, 17 * s, -19, 10, 12.5);
      round(x, LIT, 17 * s - 3.5, -25, 4.2);
    }
    fill(x, LIT, [[-13, -4], [0, -17, 13, -4], [5, 4, 0, 9], [-5, 4, -13, -4]]);
    fill(x, INK, [[-9, 1], [0, 8, 9, 1], [6, 17, 0, 18], [-6, 17, -9, 1]]);
  },
  // a blown-up puffer, holding its breath
  puffer(x) {
    const p = [];
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 - Math.PI / 2,
        r = i % 2 ? 70 : 98;
      p.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    fill(x, BODY, p);
    round(x, BODY, 0, 0, 78);
    round(x, LIT, -6, -8, 66, 64);
    for (const s of [-1, 1]) {
      eye(x, 30 * s, -12, 15, s);
      round(x, BODY, 46 * s, 20, 13, 9);
    }
    line(x, INK, 7, [[-13, 20], [0, 33, 13, 20]]); // prettier-ignore
  },
  // the head of a bulldog, down and forwards
  bulldog(x) {
    const p = [[-64, -58], [-92, -74, -96, -34, -76, -24], [-84, 8, -90, 30, -78, 54], [-66, 84, -34, 78, -24, 70], [-10, 84, 10, 84, 24, 70], [34, 78, 66, 84, 78, 54], [90, 30, 84, 8, 76, -24], [96, -34, 92, -74, 64, -58], [34, -84, -34, -84, -64, -58]]; // prettier-ignore
    fill(x, BODY, p);
    lit(x, p, [[-110, -100], [110, -100], [60, -12], [14, 4], [0, -34], [-14, 4], [-72, 10], [-110, 0]]); // prettier-ignore
    for (const s of [-1, 1]) {
      eye(x, 38 * s, -14, 13, s);
    }
    fill(x, INK, [[-22, 2], [0, -10, 22, 2], [18, 22, 0, 24], [-18, 22, -22, 2]]); // prettier-ignore
    // a grin with its tongue out
    line(x, INK, 7, [[-52, 34], [-26, 58, 0, 34], [26, 58, 52, 34]]); // prettier-ignore
    fill(x, INK, [[-17, 48], [0, 40, 17, 48], [18, 74, 0, 76], [-18, 74, -17, 48]]); // prettier-ignore
    round(x, LIT, 0, 62, 9, 9);
  },
  // a moth with its wings open
  moth(x) {
    for (const s of [-1, 1]) {
      const p = [[6 * s, -18], [30 * s, -78, 88 * s, -84, 96 * s, -56], [98 * s, -20, 70 * s, 4, 44 * s, 8], [72 * s, 22, 66 * s, 74, 38 * s, 72], [18 * s, 66, 8 * s, 34, 6 * s, 20]]; // prettier-ignore
      fill(x, BODY, p);
      lit(x, p, s < 0 ? [[-110, -100], [0, -100], [0, 30], [-60, 0]] : [[0, -100], [110, -100], [60, -34], [0, 10]]); // prettier-ignore
      round(x, INK, 62 * s, -42, 14, 15);
      round(x, LIT, 60 * s, -45, 6, 6);
      line(x, INK, 5, [[4 * s, -40], [10 * s, -70, 30 * s, -84]]); // prettier-ignore
    }
    round(x, INK, 0, 4, 12, 42);
  },
  // a hanging lamp, lit
  lamp(x) {
    line(x, INK, 7, [[0, -100], [0, -60]]); // prettier-ignore
    fill(x, INK, [[-18, -66], [18, -66], [24, -44], [-24, -44]]); // prettier-ignore
    round(x, BODY, 0, 16, 62, 62);
    round(x, LIT, -6, 10, 50, 50);
    line(x, BODY, 8, [[-22, 26], [-12, -4, 0, 16], [12, -4, 22, 26]]); // prettier-ignore
  },
  chili(x) {
    const p = [[-34, -62], [4, -84, 52, -62, 56, -14], [58, 40, 14, 88, -70, 92], [-20, 66, -8, 34, -20, 2], [-28, -20, -52, -44, -34, -62]]; // prettier-ignore
    fill(x, BODY, p);
    lit(x, p, [[-60, -90], [40, -90], [26, -10], [18, 40, -80, 100], [-30, 40, -60, -20]]); // prettier-ignore
    fill(x, INK, [[-44, -56], [-22, -78, 4, -72], [2, -92, 16, -100], [26, -94], [16, -84, 20, -70], [44, -68, 48, -46], [20, -58, 8, -48], [-10, -60, -44, -56]]); // prettier-ignore
  },
  // an octopus arm coming up and curling over, suckers inside
  arm(x) {
    const p = [[-34, 100], [-52, 30, -46, -40, 2, -72], [44, -98, 92, -68, 86, -22], [82, 20, 32, 26, 24, -8], [22, -26, 40, -36, 50, -26], [46, -4, 64, -6, 62, -26], [58, -54, 22, -56, 6, -30], [-12, 0, 6, 46, 30, 100]]; // prettier-ignore
    fill(x, BODY, p);
    lit(x, p, [[-70, 110], [-70, -110], [110, -110], [92, -44], [40, -86, -8, -40], [-34, 0, -18, 60], [-14, 110]]); // prettier-ignore
    for (const [a, b, r] of [
      [10, 74, 11],
      [-1, 44, 10],
      [-8, 14, 9],
      [-3, -14, 8],
      [12, -38, 7],
      [36, -46, 6],
    ])
      round(x, INK, a, b, r, r * 0.8, 0.6);
  },
  bolt(x) {
    const p = [[18, -98], [-62, 12], [-12, 10], [-34, 98], [66, -26], [12, -20], [46, -92]]; // prettier-ignore
    fill(x, BODY, p);
    lit(x, p, [[18, -100], [-70, 14], [-8, 4], [-24, 60], [24, -30], [2, -28], [34, -100]]); // prettier-ignore
  },
  // six arms of ice
  snow(x) {
    for (let i = 0; i < 6; i++) {
      x.save();
      x.rotate((i * Math.PI) / 3);
      fill(x, BODY, [[-9, 0], [-13, -44], [-34, -62], [-26, -74], [-12, -66], [0, -98], [12, -66], [26, -74], [34, -62], [13, -44], [9, 0]]); // prettier-ignore
      fill(x, LIT, [[-9, 0], [-13, -44], [-34, -62], [-26, -74], [-12, -66], [0, -98], [0, 0]]); // prettier-ignore
      x.restore();
    }
    round(x, INK, 0, 0, 15);
  },
  ghost(x) {
    const p = [[-60, 82], [-70, -10, -62, -88, 4, -90], [68, -88, 70, -8, 62, 82], [44, 60, 38, 62, 24, 84], [12, 62, 2, 62, -14, 86], [-26, 62, -38, 60, -60, 82]]; // prettier-ignore
    fill(x, BODY, p);
    lit(x, p, [[-100, -100], [50, -100], [30, -20, 20, 100], [-100, 100]]); // prettier-ignore
    for (const s of [-1, 1]) round(x, INK, 22 * s, -28, 10, 16);
    round(x, INK, 0, 10, 9, 12);
  },
  // an anchor, its ring at the top
  anchor(x) {
    const f = (c, w, o) => {
      line(x, c, w, [[o, -56], [o, 70]]); // prettier-ignore
      line(x, c, w, [[-40 + o, -30], [40 + o, -30]]); // prettier-ignore
      line(x, c, w, [[-70 + o, 18], [-56 + o, 74, o, 74], [56 + o, 74, 70 + o, 18]]); // prettier-ignore
      x.beginPath();
      x.arc(o, -74, 15, 0, 7);
      x.stroke();
    };
    f(BODY, 22, 0);
    for (const s of [-1, 1]) fill(x, BODY, [[92 * s, 34], [70 * s, -14], [40 * s, 28]]); // prettier-ignore
    f(LIT, 9, -3);
  },
  hand(x) {
    for (const [c, w, o] of [
      [BODY, 36, 0],
      [LIT, 22, -4],
    ]) {
      for (const [a, b, d, e] of [
        [-36, 6, -48, -48],
        [-12, 0, -16, -74],
        [14, 0, 18, -72],
        [38, 10, 50, -44],
        [40, 44, 82, 14],
      ])
        line(x, c, w, [[a + o, b + o], [d + o, e + o]]); // prettier-ignore
      round(x, c, o, 38 + o, w === 36 ? 58 : 48, w === 36 ? 54 : 44);
    }
  },
  // turned round and home again
  back(x) {
    for (const o of [0, 82]) {
      fill(x, BODY, [[-90 + o, 0], [0 + o, -72], [0 + o, 72]]); // prettier-ignore
      fill(x, LIT, [[-90 + o, 0], [0 + o, -72], [0 + o, 0]]); // prettier-ignore
    }
  },
  swap(x) {
    for (const q of [1, -1]) {
      const p = [[-88 * q, -52 * q], [-20 * q, -84 * q, 34 * q, -52 * q], [44 * q, -84 * q], [92 * q, -14 * q], [8 * q, -2 * q], [18 * q, -26 * q], [-20 * q, -48 * q, -88 * q, -22 * q]]; // prettier-ignore
      fill(x, q > 0 ? LIT : BODY, p);
    }
  },
  // where something heavy came down
  crack(x) {
    for (const q of [
      [0, 0, 22, -40, 4, -96],
      [0, 0, 48, -8, 94, -34],
      [0, 0, 34, 36, 84, 58],
      [0, 0, -8, 46, 12, 96],
      [0, 0, -46, 26, -86, 66],
      [0, 0, -38, -24, -96, -20],
      [0, 0, -30, -52, -58, -84],
    ]) {
      const dx = (q[3] / 90) * 13,
        dy = (-q[2] / 90) * 13;
      fill(x, BODY, [[dx, dy], [q[2] + dx * 0.8, q[3] + dy * 0.8], [q[4], q[5]], [q[2] - dx * 0.8, q[3] - dy * 0.8], [-dx, -dy]]); // prettier-ignore
    }
    round(x, BODY, 0, 0, 20);
  },
  // a short wall of six bricks
  wall(x) {
    fill(x, BODY, [[-96, -66], [94, -72], [98, 68], [-92, 74]]); // prettier-ignore
    for (const [a, b, w] of [
      [-90, -62, 82],
      [0, -64, 90],
      [-90, -18, 46],
      [-36, -20, 78],
      [50, -22, 42],
      [-88, 26, 82],
      [2, 24, 88],
    ])
      fill(x, LIT, [[a, b], [a + w, b - 2], [a + w, b + 34], [a, b + 37]]); // prettier-ignore
  },
  // a round bumper with a star on it
  bumper(x) {
    round(x, BODY, 0, 0, 94);
    round(x, LIT, 0, 0, 78);
    const p = [];
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2,
        r = i % 2 ? 26 : 58;
      p.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    fill(x, INK, p);
  },
  // a fat roller with spokes
  wheel(x) {
    round(x, BODY, 0, 0, 94);
    round(x, LIT, 0, 0, 70);
    for (let i = 0; i < 5; i++) {
      x.save();
      x.rotate((i * Math.PI * 2) / 5);
      fill(x, BODY, [[-10, -14], [-16, -74], [16, -74], [10, -14]]); // prettier-ignore
      x.restore();
    }
    round(x, INK, 0, 0, 20);
  },
  heart(x) {
    const p = [[0, 80], [-120, 0, -84, -84, -40, -72], [-16, -68, -4, -52, 0, -36], [4, -52, 16, -68, 40, -72], [84, -84, 120, 0, 0, 80]]; // prettier-ignore
    fill(x, BODY, p);
    lit(x, p, [[-110, -100], [70, -100], [30, 0], [-110, 50]]); // prettier-ignore
  },
  chev(x) {
    fill(x, BODY, [[-48, -78], [18, -78], [78, 0], [18, 78], [-48, 78], [10, 0]]); // prettier-ignore
    fill(x, LIT, [[-48, -78], [18, -78], [78, 0], [10, 0]]); // prettier-ignore
  },
  // four fat points: metal catching the light
  glint(x) {
    fill(x, BODY, [[0, -98], [10, -12, 98, 0], [10, 12, 0, 98], [-10, 12, -98, 0], [-10, -12, 0, -98]]); // prettier-ignore
    fill(x, LIT, [[0, -60], [6, -8, 60, 0], [6, 8, 0, 60], [-6, 8, -60, 0], [-6, -8, 0, -60]]); // prettier-ignore
  },
  // a bone, for somebody stubborn
  bone(x) {
    for (const [c, o] of [
      [BODY, 0],
      [LIT, 7],
    ]) {
      line(x, c, 34 - o * 2, [[-52, 20], [52, -20]]); // prettier-ignore
      for (const [a, b] of [
        [-62, 2],
        [-52, 40],
        [62, -2],
        [52, -40],
      ])
        round(x, c, a, b, 24 - o);
    }
  },
  drop(x) {
    const p = [[4, -92], [28, -36, 64, -2, 58, 38], [52, 90, -52, 90, -58, 38], [-62, 0, -18, -36, 4, -92]]; // prettier-ignore
    fill(x, BODY, p);
    lit(x, p, [[-90, -100], [40, -100], [6, 20, 26, 100], [-90, 100]]); // prettier-ignore
  },
  // ---- the eight of the World Tour
  // three frills on each side, and the widest smile there is
  axolotl(x) {
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++) {
        line(x, BODY, 22, [[54 * s, -18 + i * 24], [80 * s, -34 + i * 34, 86 * s, -70 + i * 58]]); // prettier-ignore
        line(x, LIT, 8, [[60 * s, -20 + i * 24], [78 * s, -34 + i * 34, 83 * s, -64 + i * 56]]); // prettier-ignore
      }
    round(x, BODY, 0, 10, 74, 60);
    round(x, LIT, -4, 4, 64, 49);
    for (const s of [-1, 1]) {
      eye(x, 38 * s, 2, 11, s);
      round(x, BODY, 46 * s, 26, 10, 6);
    }
    line(x, INK, 7, [[-26, 24], [0, 48, 26, 24]]); // prettier-ignore
  },
  // coming at you, wings up, with a beak like a needle
  colibri(x) {
    fill(x, BODY, [[-14, 50], [14, 50], [24, 98], [0, 84], [-24, 98]]); // prettier-ignore
    for (const s of [-1, 1]) {
      const p = [[10 * s, 0], [22 * s, -66, 98 * s, -96], [100 * s, -44, 72 * s, -4], [44 * s, 26, 14 * s, 26]]; // prettier-ignore
      fill(x, BODY, p);
      lit(x, p, [[-110, -110], [110, -110], [70 * s, -44], [20 * s, 6], [0, 10]]); // prettier-ignore
    }
    round(x, BODY, 0, 14, 36, 48);
    round(x, LIT, -4, 6, 28, 36);
    for (const s of [-1, 1]) eye(x, 15 * s, -4, 9, s);
    fill(x, INK, [[-7, 12], [0, 6, 7, 12], [0, 74]]); // prettier-ignore
  },
  bee(x) {
    for (const s of [-1, 1]) {
      round(x, BODY, 64 * s, -34, 34, 50, 0.95 * s);
      round(x, LIT, 64 * s, -36, 25, 40, 0.95 * s);
      line(x, BODY, 8, [[12 * s, -36], [14 * s, -66, 28 * s, -80]]); // prettier-ignore
      round(x, BODY, 30 * s, -82, 9);
    }
    round(x, BODY, 0, 20, 66, 62);
    round(x, LIT, -4, 14, 57, 53);
    for (const s of [-1, 1]) eye(x, 25 * s, 2, 12, s);
    line(x, INK, 6, [[-12, 22], [0, 34, 12, 22]]); // prettier-ignore
    line(x, INK, 12, [[-52, 40], [0, 66, 52, 40]]); // prettier-ignore
    line(x, INK, 10, [[-34, 64], [0, 82, 34, 64]]); // prettier-ignore
  },
  // three toes, from below
  raptor(x) {
    for (const t of [-0.95, 0, 0.95]) {
      x.save();
      x.translate(0, 52);
      x.rotate(t);
      line(x, BODY, 38, [[0, 0], [0, -84]]); // prettier-ignore
      line(x, LIT, 24, [[0, 0], [0, -82]]); // prettier-ignore
      // the claw
      fill(x, INK, [[-19, -92], [-14, -124, 6, -146], [20, -118, 19, -92]]); // prettier-ignore
      x.restore();
    }
    round(x, BODY, 0, 56, 36, 30);
    round(x, LIT, -2, 53, 28, 22);
  },
  sealion(x) {
    for (const s of [-1, 1]) round(x, BODY, 64 * s, -18, 10, 18, 0.5 * s);
    round(x, BODY, 0, 6, 70, 72);
    round(x, LIT, -4, -4, 60, 58);
    for (const s of [-1, 1]) {
      round(x, BODY, 19 * s, 34, 26, 21);
      round(x, LIT, 18 * s, 31, 20, 15);
      eye(x, 32 * s, -8, 14, s);
      line(x, INK, 4, [[40 * s, 32], [64 * s, 26, 92 * s, 30]]); // prettier-ignore
      line(x, INK, 4, [[38 * s, 42], [60 * s, 44, 84 * s, 54]]); // prettier-ignore
    }
    round(x, INK, 0, 18, 14, 10);
    line(x, INK, 6, [[-18, 50], [0, 66, 18, 50]]); // prettier-ignore
  },
  // to the right, with everything it can carry
  pelican(x) {
    fill(x, BODY, [[-80, -40], [-96, 30, -84, 98], [-24, 98], [-52, 40, -26, -10]]); // prettier-ignore
    fill(x, BODY, [[-30, -20], [96, -16], [84, 60, 26, 62], [-24, 58, -36, 0]]); // prettier-ignore
    round(x, BODY, -46, -42, 38);
    round(x, LIT, -49, -46, 30);
    fill(x, LIT, [[-24, -52], [40, -44, 98, -30], [98, -14], [30, -20, -24, -20]]); // prettier-ignore
    eye(x, -36, -46, 9, 0);
    line(x, INK, 5, [[-26, -16], [30, -16, 90, -12]]); // prettier-ignore
    line(x, LIT, 8, [[-70, 10], [-78, 44, -70, 88]]); // prettier-ignore
  },
  // looking out from under its shell
  tortoise(x) {
    for (const s of [-1, 1]) round(x, BODY, 62 * s, 58, 24, 17);
    const p = [[-98, 46], [-98, -88, 98, -88, 98, 46], [0, 62, -98, 46]]; // prettier-ignore
    fill(x, BODY, p);
    lit(x, p, [[-110, -110], [110, -110], [84, -4], [0, 26, -110, 22]]); // prettier-ignore
    for (const l of [
      [[-34, -42], [34, -42], [52, 0], [34, 30], [-34, 30], [-52, 0], [-34, -42]],
      [[-34, -42], [-50, -62]],
      [[34, -42], [50, -62]],
      [[-52, 0], [-92, 6]],
      [[52, 0], [92, 6]],
    ])
      line(x, INK, 6, l); // prettier-ignore
    round(x, BODY, 0, 52, 40, 37);
    round(x, LIT, -3, 48, 33, 29);
    for (const s of [-1, 1]) eye(x, 15 * s, 46, 8, s);
    line(x, INK, 5, [[-10, 64], [0, 72, 10, 64]]); // prettier-ignore
  },
  // to the right, its mane in the wind
  horse(x) {
    const p = [[-34, 98], [-46, 40, -44, -14], [-38, -58, 0, -70], [4, -96], [20, -68], [52, -44, 90, 6], [98, 30, 78, 44], [52, 52, 32, 34], [16, 40, 14, 60], [18, 82, 30, 98]]; // prettier-ignore
    fill(x, BODY, p);
    lit(x, p, [[-60, -110], [60, -110], [100, 4], [40, 12, 6, 14], [-14, 40, -10, 110], [-60, 110]]); // prettier-ignore
    fill(x, INK, [[-20, 98], [-90, 84, -84, 60], [-66, 60], [-98, 20, -86, -6], [-70, 4], [-84, -50, -50, -68], [-44, -50], [-20, -88, 10, -76], [-20, -40, -22, 10], [-24, 60, -20, 98]]); // prettier-ignore
    eye(x, 22, -24, 9, 0);
    round(x, INK, 80, 18, 5, 7, 0.4);
    line(x, INK, 5, [[50, 36], [66, 38, 80, 32]]); // prettier-ignore
  },
};
// ---- the pieces of the trails (trails.js, trail-still.js)
Object.assign(DRAW, {
  // one petal of a cherry blossom, its notch at the top
  petal(x) {
    const p = [[0, 92], [-74, 40, -76, -52, -26, -92], [-8, -80, 0, -58], [8, -80, 26, -92], [76, -52, 74, 40, 0, 92]]; // prettier-ignore
    fill(x, BODY, p);
    lit(x, p, [[-110, -110], [60, -110], [26, -10, -4, 96], [-110, 110]]); // prettier-ignore
    line(x, INK, 7, [[0, 78], [-3, 40, 0, 8]]); // prettier-ignore
  },
  // a leaf with a stalk, a point and three teeth to a side
  leaf(x) {
    const p = [[0, 70], [-48, 60], [-40, 38], [-78, 16], [-54, -4], [-68, -42], [-34, -46], [0, -100], [34, -46], [68, -42], [54, -4], [78, 16], [40, 38], [48, 60]]; // prettier-ignore
    fill(x, BODY, p);
    lit(x, p, [[-110, -110], [0, -110], [0, 110], [-110, 110]]); // prettier-ignore
    line(x, BODY, 11, [[0, -60], [0, 60], [4, 84, 14, 100]]); // prettier-ignore
  },
  // hollow: only its skin and the window in it
  bubble(x) {
    line(x, BODY, 15, [[88, 0], [88, 118, -88, 118, -88, 0], [-88, -118, 88, -118, 88, 0]]); // prettier-ignore
    line(x, LIT, 15, [[-58, -10], [-54, -46, -18, -58]]); // prettier-ignore
    round(x, LIT, 34, 44, 10);
  },
  // half a turn of a band, lying: it is thin where it turns over
  twist(x) {
    const p = [[-106, 0], [-60, -84, -20, -92, 14, -80], [60, -66, 86, -24, 106, 0], [60, 40, 20, 74, -14, 70], [-60, 64, -86, 24, -106, 0]]; // prettier-ignore
    fill(x, BODY, p);
  },
  // a small beetle with its lamp on
  firefly(x) {
    for (const s of [-1, 1]) {
      x.save();
      x.rotate(s * 0.62);
      round(x, INK, 40 * s, -18, 46, 19);
      x.restore();
    }
    round(x, BODY, 0, 42, 40, 50);
    round(x, LIT, -4, 40, 29, 38);
    round(x, INK, 0, -26, 21, 25);
  },
});
Object.assign(DRAW, more({ LIT, BODY, INK, fill, round, line, lit, eye }));
const NAMES = Object.keys(DRAW),
  cells = new Map(NAMES.map((n, i) => [n, [(i % COLS) / COLS, Math.floor(i / COLS) / ROWS, 1 / COLS, 1 / ROWS]]));
export const SHAPES = NAMES;
export const cell = (n) => cells.get(n) || cells.get('glint');
let sheet = null;
export function atlas() {
  if (sheet) return sheet;
  const c = document.createElement('canvas');
  c.width = S * COLS;
  c.height = S * ROWS;
  const x = c.getContext('2d');
  x.fillStyle = '#000';
  x.fillRect(0, 0, c.width, c.height);
  x.lineJoin = x.lineCap = 'round';
  NAMES.forEach((n, i) => {
    x.save();
    x.beginPath();
    x.rect((i % COLS) * S, Math.floor(i / COLS) * S, S, S);
    x.clip();
    x.translate(((i % COLS) + 0.5) * S, (Math.floor(i / COLS) + 0.5) * S);
    x.scale(S / 216, S / 216);
    DRAW[n](x);
    x.restore();
  });
  sheet = new THREE.CanvasTexture(c);
  sheet.flipY = false;
  sheet.generateMipmaps = true;
  sheet.minFilter = THREE.LinearMipmapLinearFilter;
  sheet.anisotropy = 4;
  return sheet;
}
