// The sitting room in the east anchor's entrance, as it was in the early 2000s.
// Local +z faces the mall. The front two metres remain clear of the race finish.
import { inside, lit, rect, disc, pool } from '../kit/draw.js';
import { stones, rug } from './doorstep.js';
import { LODGE } from './plan.js';
import { C } from './look.js';
import { pad } from './soft.js';

const wall = (c, o) => ({ m: 'wall', s: null, c, ...o });

function painting(out) {
  const paint = (pts, c, d) => lit.flat(out, pts, d, c);
  paint(rect(-1.12, 1.56, 1.12, 2.73), '#492c40', 0);
  paint(rect(-1.065, 1.61, 1.065, 2.68), '#ffc371', 0.004);
  paint(rect(-1.02, 1.65, 1.02, 2.64), '#ffae87', 0.008);
  paint(disc(0.61, 2.39, 0.142, 18), '#fff4c1', 0.012);
  // Alpenglow on the Wasatch.
  for (const [i, [x, y]] of [
    [-0.69, 2.25],
    [-0.11, 2.52],
    [0.39, 2.28],
  ].entries()) {
    const left = Math.max(-1.02, x - 0.56),
      right = Math.min(1.02, x + 0.63),
      d = 0.016 + i * 0.012;
    paint(
      [
        [left, 1.82],
        [right, 1.82],
        [x, y],
      ],
      '#796297',
      d,
    );
    paint(
      [
        [x - 0.09, 1.82],
        [right, 1.82],
        [x, y],
      ],
      '#ad80a5',
      d + 0.003,
    );
    paint(
      [
        [x - (x - left) * 0.36, y * 0.64 + 1.82 * 0.36],
        [x - 0.04, y - 0.11],
        [x + 0.125, y - 0.175],
        [x, y],
      ],
      '#fff1df',
      d + 0.007,
    );
  }
  paint(rect(-1.02, 1.65, 1.02, 1.83), '#357384', 0.06);
  for (const x of [-0.93, -0.81, 0.74, 0.91]) {
    const h = 1.94 + Math.abs(x) * 0.21;
    paint(
      [
        [x - 0.086, 1.69],
        [x + 0.086, 1.69],
        [x, h],
      ],
      '#224562',
      0.068,
    );
  }
}

function couch(o) {
  const box = (p, s, c) => o.box(p, s, wall(c));
  box([0, 0.18, 0], [1.97, 0.25, 0.76], '#71344a');
  box([0, 0.575, -0.344], [1.98, 0.89, 0.19], '#8e3940');
  for (const s of [-1, 1]) {
    pad(o, [s * 0.436, 0.38, 0.058], [0.86, 0.2, 0.7], 0.06, '#bf5b45', { m: 'wall' });
    pad(o, [s * 0.436, 0.75, -0.235], [0.855, 0.56, 0.2], 0.07, '#ae493c', { m: 'wall', pitch: -0.1 });
    box([s * 0.93, 0.385, 0.015], [0.17, 0.535, 0.8], '#94403d');
    o.rod([s * 0.925, 0.65, -0.38], [s * 0.925, 0.65, 0.41], 0.125, wall('#c46044', { seg: 14 }));
    o.hardBox([s * 0.93, 0.38, 0], [0.16, 0.7, 0.78], { s: 'cloth' });
  }
  o.hardBox([0, 0.23, 0.01], [1.89, 0.46, 0.78], { s: 'cloth' });
  o.hardBox([0, 0.73, -0.307], [1.96, 0.55, 0.24], { s: 'cloth' });
}

export function sittingRoom(out, w, h, top) {
  const { half, depth, sofa } = LODGE;
  inside(out, -half, half, h, depth, '#efbe8b', { floor: '#8a5248' });
  // End walls and roof over the open arch. The display cases on each side stay sealed.
  for (const s of [-1, 1]) {
    out.hardBox([(s * (w / 2 + half)) / 2, top / 2, -0.4], [w / 2 - half, top, 0.8], { s: 'house' });
    out.hardBox([s * (half + 0.08), h / 2, -depth / 2], [0.16, h, depth], { s: 'house' });
    out.in(s * sofa, 0, -1.62, (-s * Math.PI) / 2, couch);
    out.in(s * half, 0, -1.72, (-s * Math.PI) / 2, (q) => {
      // A woven panel over each sofa and a pair of little reading lamps.
      const panel = (pts, z, c) => lit.flat(q, pts, z, c);
      panel(rect(-0.79, 1.46, 0.79, 2.58), 0.032, '#804232');
      panel(rect(-0.74, 1.51, 0.74, 2.53), 0.046, '#e6ac6a');
      panel(rect(-0.7, 1.55, 0.7, 2.49), 0.052, s < 0 ? '#336275' : '#763655');
      for (const x of [-0.44, 0, 0.44]) {
        const diamond = (r) => [
          [x - r, 2.02],
          [x, 2.02 - r * 1.8],
          [x + r, 2.02],
          [x, 2.02 + r * 1.8],
        ];
        panel(diamond(0.21), 0.06, '#ffe0a0');
        panel(diamond(0.13), 0.068, '#dd6a4c');
      }
      for (const x of [-1.2, 1.2]) {
        q.box([x, 1.95, 0.052], [0.17, 0.5, 0.065], wall('#673c44'));
        q.rod([x, 1.85, 0.07], [x, 1.85, 0.23], 0.037, wall('#734051'));
        q.lathe(
          [x, 1.86, 0.23],
          [
            [0, 0],
            [0.15, 0],
            [0.12, 0.34],
            [0, 0.34],
          ],
          { m: 'glow', c: '#ffe699', s: null, seg: 8 },
        );
        for (const y of [1.855, 2.2]) q.box([x, y, 0.23], [0.285, 0.04, 0.285], wall('#a76443'));
      }
    });
    lit.box(out, [s * (half - 0.09), h - 0.14, -depth / 2], [0.16, 0.13, depth], '#643d3d');
    for (let i = 0; i < 9; i++) {
      const z = -0.24 - i * 0.4;
      lit.box(out, [s * (half - 0.035), 0, z], [0.045, 1.17, 0.387], i % 2 ? '#945447' : '#a1634e');
    }
    lit.box(out, [s * (half - 0.08), 1.17, -depth / 2], [0.14, 0.085, depth], '#60383e');
    lit.box(out, [s * 1.91, 0, -depth + 0.19], [0.85, 1.41, 0.28], '#934f3c');
    lit.box(out, [s * 1.91, 1.41, -depth + 0.19], [0.96, 0.07, 0.35], '#5a3645');
    for (let i = 0; i < 6; i++) {
      const x = s * 1.91 - 0.31 + 0.12 * i;
      lit.box(
        out,
        [x, 1.48, -depth + 0.19],
        [0.105, 0.22 + 0.031 * (i % 4), 0.2],
        ['#544a7e', '#bd4b33', '#25766b'][i % 3],
      );
    }
  }
  out.hardBox([0, h / 2, -depth + 0.33], [half * 2, h, 0.68], { s: 'house' });
  // Extend the ceiling above the porch so a jump against the lintel cannot
  // snap a climber on top of the mall.
  out.hardBox([0, h + 3, -depth / 2], [2 * half, 6, depth], { s: 'house' });
  rug(out, 0, -1.57, 0, 3.3, 2.42, ['#7c3040', '#efc271', '#38827c']);
  out.in(0, 0, -depth + 0.32, 0, (q) => {
    stones(q, [-1.41, 0, 1.41, h], C.stones, 52);
    q.box([0, 0.79, 0.126], [1.72, 1.16, 0.1], wall('#312336'));
    q.box([0, 0.13, 0.209], [2.42, 0.26, 0.49], wall('#7a5850'));
    q.hardBox([0, 0.13, 0.2], [2.42, 0.26, 0.5], { s: 'stone' });
    q.box([0, 1.446, 0.135], [2.88, 0.108, 0.32], wall('#652f37'));
    q.in(0, 0, 0.135, 0, painting);
    for (const y of [0.32, 0.44]) q.rod([-0.64, y, 0.254], [0.64, y, 0.254], 0.074, wall('#824133'));
    pool(q, 0, 0.03, 0.9, 1.2, 0.65, { c: '#ffae50', a: 0.55 });
  });
}

// Two banks of little gas flames move independently, behind the guard.
export function flames(q, bank) {
  for (let i = 0; i < 7; i++) {
    const x = -0.54 + i * 0.18,
      h = 0.29 + 0.27 * Math.abs(Math.sin(i * 2.8 + bank)),
      dz = bank * 0.032;
    q.lathe(
      [x, 0, dz],
      [
        [0, 0],
        [0.105, 0.12],
        [0.08, h * 0.55],
        [0, h],
      ],
      { m: 'glow', c: bank ? '#ffbd3b' : '#f26132', s: null, seg: 6 },
    );
    q.lathe(
      [x, 0, dz + 0.056],
      [
        [0, 0],
        [0.063, 0.12],
        [0, h * 0.71],
      ],
      { m: 'glow', c: '#ffed8e', s: null, seg: 6 },
    );
  }
}
