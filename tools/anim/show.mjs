// Pictures of any moment of any clip of the movement meters, without a browser: the real bodies in their real clothes, where the bones carry them.
//
//   node tools/anim/show.mjs out.png "sit p03@2.5" "battle p11@5.1,5.15,5.2"          SEES=front,side,back  SIZE=260  (also: left, top)
//
// One row for each moment, one column for each side it is seen from. For looking at what tests/anim-through.mjs says; the game paints nicer.
import fs from 'node:fs';
import zlib from 'node:zlib';
import { step, INDEX as I } from '../../tests/anim-puppet.mjs';
import { dress, pose, carry, find } from './real.mjs';
const { max, min, floor, ceil, sin, cos } = Math;
// ---- drawing ----
const SIZE = +(process.env.SIZE || 260),
  SEES = (process.env.SEES || 'front,side,back').split(','),
  YAW = { front: 0, quarter: 0.7, side: 1.57, back: 3.14, left: -1.57 };
function draw(o, img, W, x0, y0, see, mid) {
  const Z = new Float32Array(SIZE * SIZE).fill(-9),
    dot = 1.9 / SIZE,
    yaw = YAW[see] ?? 0,
    c = cos(yaw),
    s = sin(yaw),
    top = see === 'top';
  for (const m of [o.skin, o.cloth, o.hair])
    if (m)
      for (let f = 0; f < m.F.length; f += 3) {
        const v = [0, 1, 2].map((k) => {
          const i = m.F[f + k] * 3,
            x = m.O[i] - mid[0],
            y = m.O[i + 1] - mid[1],
            z = m.O[i + 2] - mid[2];
          return top ? [x / dot + SIZE / 2, z / dot + SIZE / 2, y, i] : [(x * c - z * s) / dot + SIZE / 2, SIZE / 2 - y / dot, x * s + z * c, i];
        });
        const all = (v[1][0] - v[0][0]) * (v[2][1] - v[0][1]) - (v[1][1] - v[0][1]) * (v[2][0] - v[0][0]);
        if (Math.abs(all) < 1e-9) continue;
        const x1 = min(SIZE - 1, max(v[0][0], v[1][0], v[2][0])),
          y1 = min(SIZE - 1, max(v[0][1], v[1][1], v[2][1]));
        for (let y = max(0, ceil(min(v[0][1], v[1][1], v[2][1]) - 0.5)); y <= y1; y++)
          for (let x = max(0, ceil(min(v[0][0], v[1][0], v[2][0]) - 0.5)); x <= x1; x++) {
            const X = x + 0.5,
              Y = y + 0.5,
              p = ((v[1][0] - X) * (v[2][1] - Y) - (v[1][1] - Y) * (v[2][0] - X)) / all,
              q = ((v[2][0] - X) * (v[0][1] - Y) - (v[2][1] - Y) * (v[0][0] - X)) / all,
              r = 1 - p - q;
            if (p < 0 || q < 0 || r < 0) continue;
            const z = p * v[0][2] + q * v[1][2] + r * v[2][2];
            if (z <= Z[y * SIZE + x]) continue;
            Z[y * SIZE + x] = z;
            const n = [0, 1, 2].map((k) => p * m.ON[v[0][3] + k] + q * m.ON[v[1][3] + k] + r * m.ON[v[2][3] + k]),
              nx = n[0] * c - n[2] * s,
              nz = top ? n[1] : n[0] * s + n[2] * c,
              light = 0.42 + 0.58 * max(0, min(1, 0.55 * nz + 0.35 * n[1] - 0.25 * nx + 0.15)),
              at = ((y0 + y) * W + x0 + x) * 3;
            for (let k = 0; k < 3; k++) img[at + k] = 255 * Math.pow(max(0, p * m.C[v[0][3] + k] + q * m.C[v[1][3] + k] + r * m.C[v[2][3] + k]), 0.6) * light;
          }
      }
}
function png(file, img, W, H) {
  const raw = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0; y < H; y++) Buffer.from(img.buffer, y * W * 3, W * 3).copy(raw, y * (W * 3 + 1) + 1);
  const part = (n, d) => {
      const b = Buffer.alloc(d.length + 12);
      b.writeUInt32BE(d.length, 0);
      b.write(n, 4, 'latin1');
      d.copy(b, 8);
      b.writeUInt32BE(zlib.crc32(b.subarray(4, d.length + 8)), d.length + 8);
      return b;
    },
    head = Buffer.alloc(13);
  head.writeUInt32BE(W, 0), head.writeUInt32BE(H, 4), head.set([8, 2, 0, 0, 0], 8);
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', head), part('IDAT', zlib.deflateSync(raw)), part('IEND', Buffer.alloc(0))])); // prettier-ignore
}
const [file, ...jobs] = process.argv.slice(2),
  shots = [];
// WIDE=3: so many moments beside each other
for (const j of jobs) {
  const { x, id, at } = find(j),
    o = dress(id),
    p = x.make();
  for (let i = 0, k = 0; k < at.length; i++) {
    x.each?.(p, i / 60, 1 / 60);
    if (!x.o.own && !p.rides?.what) step(p, 1 / 60);
    if (i / 60 < at[k] - 1 / 120) {
      if (i / 60 > at[k] - 0.2) pose(o, (p.actor || p.a).bones);
      continue;
    }
    k++;
    pose(o, (p.actor || p.a).bones);
    const g = {};
    for (const n of ['skin', 'cloth', 'hair'])
      if (o[n]) carry(o[n], o.M), (g[n] = { F: o[n].F, C: o[n].C, O: o[n].O.slice(), ON: o[n].ON.slice() });
    shots.push({ g, mid: [0, 0, 0].map((_, q) => o.M[I.hips * 12 + q * 4 + 3] + [0, 1, 2].reduce((s, r) => s + o.M[I.hips * 12 + q * 4 + r] * o.inv[I.hips][r], 0) - (q === 1 ? (+process.env.LOW || 0) : 0)) }); // prettier-ignore
  }
}
const wide = +(process.env.WIDE || 1),
  W = SIZE * SEES.length * wide,
  H = SIZE * ceil(shots.length / wide),
  img = new Uint8Array(W * H * 3).fill(205);
shots.forEach((s, i) => SEES.forEach((see, k) => draw(s.g, img, W, ((i % wide) * SEES.length + k) * SIZE, floor(i / wide) * SIZE, see, s.mid)));
png(file, img, W, H);
