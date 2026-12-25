// Shapes on a sheet, painted without a browser: quick, any time, no queue. Flat colours and one light, so for shapes only, not for finishes.
//   node tools/model-sheet.mjs gear [ids]                  each from above, from the side at a slant, and 64 px as a dark shape
//   node tools/model-sheet.mjs toppers [ids]
//   node tools/model-sheet.mjs heads party,sunhat [cores]  every head with these on it, from the front, the side and above
//   node tools/model-sheet.mjs figure dragon,goat          on their feet, front and side (standing straight)
// -> previews/model/sheet-<what>.png
import fs from 'node:fs';
import zlib from 'node:zlib';
import { Soup, T } from '../game/js/rip/model/geo.js';
import { GEAR } from '../game/js/rip/model/gear.js';
import { HEADS, SEAT } from '../game/js/rip/model/heads.js';
import { BODIES } from '../game/js/rip/model/bodies.js';
import { COATS, FACTORY, shades } from '../game/js/rip/model/colours.js';
import { TOPS, crownOf } from '../game/js/rip/model/toppers.js';
const [what = 'gear', a1, a2] = process.argv.slice(2),
  W = 1920,
  rows = [];
let img = Buffer.alloc(0),
  H = 0;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const colours = (paint, core, topper) => {
  const p = shades(paint).map(rgb),
    c = (COATS[core] || COATS.cat).map(rgb);
  while (c.length < 9) c.push(c[7]);
  return [...p, ...c, ...(TOPS[topper]?.paint || ['#888888', '#888888', '#888888', '#888888']).map(rgb)];
};
/** a shape into a box of the sheet. turn and pitch of the eye, middle and reach of what is to be seen */
function paint(g, cols, x0, y0, n, { turn = 0, pitch = 0, mid = [0, 0, 0], reach = 1, flat }) {
  const z = new Float32Array(n * n).fill(-1e9),
    [ct, st, cp, sp] = [Math.cos(turn), Math.sin(turn), Math.cos(pitch), Math.sin(pitch)],
    k = n / 2 / reach,
    see = (x, y, w) => {
      const u = x * ct - w * st,
        v = x * st + w * ct;
      return [u, y * cp - v * sp, y * sp + v * cp];
    },
    P = g.position,
    N = g.normal;
  for (let i = 0; i < P.length; i += 9) {
    const q = [0, 3, 6].map((j) => see(P[i + j] - mid[0], P[i + j + 1] - mid[1], P[i + j + 2] - mid[2])),
      [A, B, C] = q.map(([x, y, w]) => [n / 2 + x * k, n / 2 - y * k, w]),
      area = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
    if (Math.abs(area) < 1e-6) continue;
    const back = area > 0,
      c = back ? [255, 0, 255] : cols[g.look[(i / 3) * 4]] || [255, 0, 255];
    if (back) continue;
    for (
      let y = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1])));
      y <= Math.min(n - 1, Math.max(A[1], B[1], C[1]));
      y++
    )
      for (
        let x = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0])));
        x <= Math.min(n - 1, Math.max(A[0], B[0], C[0]));
        x++
      ) {
        const s = ((B[0] - A[0]) * (y + 0.5 - A[1]) - (B[1] - A[1]) * (x + 0.5 - A[0])) / area,
          r = ((x + 0.5 - A[0]) * (C[1] - A[1]) - (y + 0.5 - A[1]) * (C[0] - A[0])) / area,
          t = 1 - s - r;
        if (s < 0 || r < 0 || t < 0) continue;
        const w = t * A[2] + r * B[2] + s * C[2];
        if (w <= z[y * n + x]) continue;
        z[y * n + x] = w;
        const nn = [0, 1, 2].map((d) => t * N[i + d] + r * N[i + 3 + d] + s * N[i + 6 + d]),
          m = see(...nn),
          l = flat ? 0 : Math.max(0, (m[0] * -0.45 + m[1] * 0.7 + m[2] * 0.56) / (Math.hypot(...m) || 1)),
          o = ((y0 + y) * W + x0 + x) * 3;
        if (y0 + y < H && x0 + x < W) for (let d = 0; d < 3; d++) img[o + d] = flat ? [42, 32, 80][d] : Math.min(255, c[d] * (0.5 + 0.56 * l)); // prettier-ignore
      }
  }
}
const grid = (cells, n, across) => {
  H = Math.ceil(cells.length / across) * n;
  img = Buffer.alloc(W * H * 3);
  for (let i = 0; i < img.length; i += 3) (img[i] = 205), (img[i + 1] = 196), (img[i + 2] = 214);
  cells.forEach((f, i) => f((i % across) * n, Math.floor(i / across) * n, n));
};
const ids = (x) => x && x.split(',');
const shape = (draw, smooth) => {
  const s = new Soup();
  draw(s);
  return s.finish(smooth);
};
if (what === 'gear') {
  const cells = [];
  for (const slot of ['crown', 'weight', 'tip'])
    for (const id of ids(a1) || Object.keys(GEAR[slot])) {
      if (!GEAR[slot][id]) continue;
      const g = shape((s) => GEAR[slot][id](s)),
        f = FACTORY[slot]?.[id] || { a: '#f2552c', b: '#fff1d6', c: '#3f4bd1' },
        c = colours(f, 'cat'),
        o = { crown: [0.155, 0.09], weight: [0.143, 0.055], tip: [0.045, 0.022] }[slot];
      rows.push(id);
      // as build.js does for every weight
      if (slot === 'weight') for (let i = 0; i < g.look.length; i += 4) g.look[i] = [1, 0, 2, 4, 3, 5, 6, 7, 9, 8][g.look[i]] ?? g.look[i]; // prettier-ignore
      cells.push(
        (x, y, n) => {
          paint(g, c, x, y, n, { pitch: slot === 'tip' ? 0.15 : 1.5, mid: [0, o[1], 0], reach: o[0] });
          paint(g, c, x + n, y, n, { pitch: 0.55, turn: 0.4, mid: [0, o[1], 0], reach: o[0] });
        },
        () => {},
        (x, y) => paint(g, c, x, y, 64, { pitch: { crown: 0.95, weight: 0.4, tip: 0.12 }[slot], turn: 0.3, mid: [0, o[1], 0], reach: o[0], flat: true }), // prettier-ignore
      );
    }
  grid(cells, 210, 9);
} else if (what === 'toppers') {
  const cells = (ids(a1) || Object.keys(TOPS)).map((id) => {
    rows.push(id);
    const g = shape((s) => TOPS[id].draw(s), 50),
      c = colours({ a: '#f2552c', b: '#fff1d6', c: '#3f4bd1' }, 'cat', id);
    return (x, y, n) => {
      paint(g, c, x, y, n, { turn: 0.35, pitch: 0.3, mid: [0, 0.5, 0], reach: 1.15 });
      paint(g, c, x, y, 64, { turn: 0.35, pitch: 0.3, mid: [0, 0.5, 0], reach: 1.15, flat: true });
    };
  });
  grid(cells, 274, 7);
} else if (what === 'heads') {
  const cells = [];
  for (const id of ids(a2) || Object.keys(HEADS))
    for (const top of a1.split(',')) {
      rows.push(id + ' ' + top);
      const [k, y, back] = SEAT[id] || SEAT.cat,
        g = shape((s) => {
          s.push(T().move(0, y, 0).turn('x', -back).scale(k)); // prettier-ignore
          s.hat = !!TOPS[top];
          HEADS[id].draw(s, 0.16);
          crownOf(s, id, top);
          s.pop();
        }, 50),
        c = colours({ a: '#f2552c', b: '#fff1d6', c: '#3f4bd1' }, id, top);
      for (const v of [{ pitch: 0.35, turn: 0.25 }, { pitch: 0.95 }, { pitch: 0.2, turn: 1.35 }]) cells.push((x, y2, n) => paint(g, c, x, y2, n, { ...v, mid: [0, y + 0.024, 0], reach: 0.112 })); // prettier-ignore
    }
  grid(cells, 160, 12);
} else {
  const cells = [];
  for (const id of ids(a1)) {
    rows.push(id);
    const B = BODIES[id],
      g = shape((s) => {
        const at = (p, f) => p && (s.push(T().move(...p)), f(), s.pop());
        B.body?.(s, 0.076);
        at(B.head, () => HEADS[id].draw(s, 0.095, true));
        at(B.head, () => B.mouth && s.both === undefined);
        for (const e of [1, -1]) {
          const m = (p) => p && [p[0] * e, p[1], p[2]];
          if (B.arm) at(m(B.armAt), () => (B.arm(s, 0.076), at(m(B.foreAt), () => B.fore?.(s, 0.076))));
          if (B.leg) at(m(B.legAt), () => B.leg(s, 0.076));
        }
        if (B.tail) at(B.tailAt, () => B.tail(s, 0.076));
      }, 50),
      c = colours({ a: '#f2552c', b: '#fff1d6', c: '#3f4bd1' }, id);
    for (const v of [{ pitch: 0.12, turn: 0.2 }, { pitch: 0.12, turn: 1.3 }, { pitch: 0.12, turn: 3 }]) cells.push((x, y, n) => paint(g, c, x, y, n, { ...v, mid: [0, B.head[1] * 0.68, 0], reach: B.head[1] * 0.95 })); // prettier-ignore
  }
  grid(cells, 480, 4);
}
const crc = (b) => zlib.crc32(b),
  chunk = (t, d) => {
    const o = Buffer.alloc(d.length + 12);
    o.writeUInt32BE(d.length);
    o.write(t, 4);
    d.copy(o, 8);
    o.writeUInt32BE(crc(o.subarray(4, d.length + 8)), d.length + 8);
    return o;
  },
  raw = Buffer.alloc((W * 3 + 1) * H),
  head = Buffer.alloc(13);
for (let y = 0; y < H; y++) img.copy(raw, y * (W * 3 + 1) + 1, y * W * 3, (y + 1) * W * 3);
head.writeUInt32BE(W, 0);
head.writeUInt32BE(H, 4);
head.set([8, 2, 0, 0, 0], 8);
fs.mkdirSync('previews/model', { recursive: true });
fs.writeFileSync(`previews/model/sheet-${what}.png`, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])); // prettier-ignore
console.log(rows.join(' '), `${W}x${H}`);
