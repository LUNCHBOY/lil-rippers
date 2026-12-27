// What is written on the trail: burnt or painted into cedar, chalk at the stand. All names are invented. As kit/signs.js draws it.
import { word, plate, border, fill, oval, poly, line, PIC } from '../kit/signs.js';
import { signer } from '../kit/draw.js';
import { WAY, STREAM } from './ground.js';
const INK = '#3b2a3a',
  CREAM = '#fff1d6',
  BUTTER = '#ffd56b',
  RED = '#e8452c',
  SKY = '#8fc7d6',
  MOSS = '#5f8a45',
  WOOD = '#8a5a48';
const { sin, cos } = Math,
  arrow = (x, a, b, s, c, d = 1) => poly(x, [[a - d * s, b - s * 0.22], [a + d * s * 0.2, b - s * 0.22], [a + d * s * 0.2, b - s * 0.6], [a + d * s, b], [a + d * s * 0.2, b + s * 0.6], [a + d * s * 0.2, b + s * 0.22], [a - d * s, b + s * 0.22]], c), // prettier-ignore
  tree = (x, a, b, s, c) => { for (let i = 0; i < 3; i++) poly(x, [[a - s * (0.34 - i * 0.07), b - s * i * 0.26], [a + s * (0.34 - i * 0.07), b - s * i * 0.26], [a, b - s * (0.5 + i * 0.26)]], c); x.fillStyle = WOOD; x.fillRect(a - s * 0.05, b, s * 0.1, s * 0.16); }, // prettier-ignore
  way = (name, d) => ({ w: 1.0, h: 0.24, k: 240, draw(x, W, H) {
    word(x, name, W * (d > 0 ? 0.42 : 0.58), H * 0.52, H * 0.62, CREAM, { max: W * 0.66 });
    arrow(x, W * (d > 0 ? 0.88 : 0.12), H * 0.5, H * 0.3, BUTTER, d);
  } }); // prettier-ignore
const board = (name, c = RED, w = 3.2, h = 0.6, k = 158) => ({
  w,
  h,
  k,
  draw(x, W, H) {
    fill(x, W, H, c);
    border(x, W, H, CREAM, 4);
    word(x, name, W * 0.5, H * 0.51, H * 0.65, CREAM, { max: W * 0.88, space: 0.04, side: '#482d46', fat: 0.021 });
  },
});
export const SIGNS = {
  pier: board('SEATTLE FERRY', '#187778', 4.68, 0.91),
  toSeattle: board('TO SEATTLE', '#187778', 4.4, .78),
  toIsland: board('BAINBRIDGE ISLAND', '#187778', 4.6, .76),
  colman: board('COLMAN DOCK  •  PIER 52', '#187778', 6.2, .9),
  city: board('SEATTLE', '#187778', 6.2, .9),
  market: board('PIKE PLACE MARKET', RED, 5.25, 0.86),
  fish: board('FRESH FISH', '#206886'),
  flower: board('FLOWERS', '#bd305b'),
  fruit: board('ORCHARD', '#428469'),
  reel: board('PIER 62  •  FISHING', '#206886', 3.4, 0.5),
  ride: board('PIER 57  •  GREAT WHEEL', '#206886', 5.8, 0.7),
  walk: board('OVERLOOK WALK', '#206886', 5.6, 0.82),
  scope: board('ELLIOTT BAY', '#187778', 3.2, 0.6),
  aquarium: board('SEATTLE AQUARIUM', '#1c5683', 6.5, 0.9),
  ocean: board('OCEAN PAVILION', '#1c5683', 5.4, 0.78),
  play: board('PIER 58', '#156278', 2.7, .62),
  wharf: board('PIER 59', '#1c5683', 2.8, 0.7),
  north: board('PIER 62', '#186e72', 3.3, 0.96),
  // along the street, on the kitchens and the stands
  curios: board('CURIOS & SHELLS', '#8f4f3e', 4.2, 0.6, 116),
  chowder: board('CHOWDER HOUSE', '#3f6f78', 4.2, 0.6, 116),
  press: board('MORNING TIDE', '#b02836', 4.2, 0.6, 116),
  books: board('RAINY DAY BOOKS', '#7a3f48', 4.2, 0.6, 116),
  loaf: board('WARM BREAD', '#2f5f63', 3.6, 0.6, 116),
  tram: board('WATERFRONT TRAM', '#2f7a52', 4.2, 0.6, 116),
  clam: board('CLAMS & CHIPS', '#206886', 3.6, 0.6, 116),
  donut: board('HOT DONUTS', '#7a4f9a', 3.4, 0.6, 116),
  tickets: board('TICKETS', '#b02836', 2.4, 0.6, 116),
  bikes: board('BORROW A BIKE', '#187778', 3.4, 0.6, 116),
  honey: board('HONEY', '#a8661e', 2.2, 0.6, 116),
  toMarket: board('↑  PIKE PLACE MARKET', '#b02836', 5.3, 0.72),

  // over the board where you arrive
  title: { w: 2.3, h: 0.42, k: 220, draw: (x, W, H) => word(x, 'Bainbridge Island', W * 0.5, H * 0.52, H * 0.78, CREAM, { max: W * 0.94, side: '#4a2f38', fat: 0.04 }) }, // prettier-ignore
  // the trail as somebody has painted it, from above: just as it runs
  map: {
    w: 1.9,
    h: 1.16,
    k: 260,
    draw(x, W, H) {
      const X = (u) => W * (0.5 + u / 78),
        Y = (v) => H * (0.66 + (v - 1) / 94);
      fill(x, W, H, '#cfe0b4');
      // the water with its waves, the beach
      const coast = (z, w) => Array.from({ length: 30 }, (_, i) => { const u = -40 + (80 * i) / 29; return [X(u), Y(z + w * sin(u * 0.31) + 0.5 * w * sin(u * 0.8))]; }); // prettier-ignore
      poly(x, [[0, 0], [W, 0], ...coast(-15, 0.7).reverse()], '#ecd9b4');
      poly(x, [[0, 0], [W, 0], ...coast(-22, 0.8).reverse()], SKY);
      for (const [u, v] of [[-26, -26], [-12, -28.4], [3, -25.4], [18, -28], [30, -25.6]]) line(x, Array.from({ length: 9 }, (_, i) => [X(u + i * 0.7), Y(v + 0.45 * sin(i * 1.5))]), '#eaf6f4', H * 0.009); // prettier-ignore
      for (const [u, v, s, c] of [[-31, 6, 0.15, MOSS], [-27, 14, 0.17, '#4b7a4e'], [-32, 22, 0.16, MOSS], [-9, 26, 0.17, '#4b7a4e'], [2, 29, 0.14, MOSS], [13, 28, 0.15, '#7d9a3a'], [33, 5, 0.16, '#4b7a4e'], [34, 15, 0.14, MOSS], [2, 9.5, 0.12, '#7d9a3a'], [12, 8, 0.13, MOSS], [-9, 6, 0.12, '#4b7a4e'], [21, 7, 0.13, '#e8a83c']]) tree(x, X(u), Y(v), H * s, c); // prettier-ignore
      line(
        x,
        STREAM.map(([u, v]) => [X(u), Y(v)]),
        '#6fb0c4',
        H * 0.022,
      );
      // the way is painted in two coats
      const P = WAY.map(([u, v]) => [X(u), Y(v)]);
      for (const [c, t] of [['#fff6e2', 0.05], [RED, 0.02]]) { let s = []; P.forEach((p, i) => { if (i && Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) > H * 0.09) line(x, s, c, H * t), (s = []); s.push(p); }), line(x, s, c, H * t); } // prettier-ignore
      line(
        x,
        [
          [X(11), Y(-19)],
          [X(11), Y(-30)],
        ],
        WOOD,
        H * 0.034,
      );
      for (let i = 0; i < 4; i++) oval(x, X(11 + i * 2), Y(-31 - i * 3), H * 0.009, H * 0.009, CREAM);
      word(x, 'SEATTLE FERRY', X(0), Y(-48), H * 0.069, INK);
      PIC.top(x, X(0), Y(0.4), H * 0.12), tree(x, X(-16.6), Y(20), H * 0.3, '#2f6a50');
      const say = (t, u, v, s = 0.052) => word(x, t, X(u), Y(v), H * s, INK, { max: W * 0.3 });
      say('Lookout', 0, 7.4),
        say('Big Cedar', -17, 25.6),
        say('Beach', -8, -18.2),
        say('Creek', 13.6, 24.2),
        say('You are here', 26.4, 28.4, 0.056);
      oval(x, X(28.6), Y(24.2), H * 0.026, H * 0.026, RED), oval(x, X(28.6), Y(24.2), H * 0.011, H * 0.011, CREAM);
      border(x, W, H, '#fff6e2', H * 0.018);
    },
  },
  leash: {
    w: 0.62,
    h: 0.4,
    k: 240,
    draw(x, W, H) {
      plate(x, W, H, '#2f6b5e', 0.12, CREAM, 0.05);
      word(x, 'Slugs cross', W * 0.5, H * 0.34, H * 0.24, CREAM, { max: W * 0.8 }),
        word(x, 'slowly', W * 0.5, H * 0.68, H * 0.24, BUTTER, { max: W * 0.7 });
    },
  },
  beach: way('Beach & Ferry', -1),
  waterfront: way('Seattle Ferry', -1),
  lookout: way('Lookout', 1),
  cedar: way('Big Cedar', 1),
  trailhead: way('Trailhead', 1),
  loop: way('Around', -1),
  steep: {
    w: 0.5,
    h: 0.5,
    k: 220,
    draw(x, W, H) {
      x.save(),
        x.translate(W / 2, H / 2),
        x.rotate(Math.PI / 4),
        (x.fillStyle = '#ffc83e'),
        x.beginPath(),
        x.roundRect(-W * 0.34, -W * 0.34, W * 0.68, W * 0.68, W * 0.07),
        x.fill(),
        x.restore();
      line(
        x,
        [
          [W * 0.24, H * 0.4],
          [W * 0.38, H * 0.4],
          [W * 0.38, H * 0.52],
          [W * 0.52, H * 0.52],
          [W * 0.52, H * 0.64],
          [W * 0.68, H * 0.64],
        ],
        INK,
        W * 0.045,
      );
      oval(x, W * 0.45, H * 0.25, W * 0.05, W * 0.05, INK),
        line(
          x,
          [
            [W * 0.45, H * 0.32],
            [W * 0.47, H * 0.42],
          ],
          INK,
          W * 0.045,
        );
    },
  },
  // the stand
  stand: {
    w: 2.3,
    h: 0.5,
    k: 220,
    draw(x, W, H) {
      fill(x, W, H, '#2f7d6a');
      word(x, 'The Dry Spot', W * 0.55, H * 0.54, H * 0.66, CREAM, { max: W * 0.76, side: '#1d4f4c', fat: 0.045 });
      // an umbrella
      const a = W * 0.085,
        b = H * 0.52,
        s = H * 0.36;
      (x.fillStyle = BUTTER), x.beginPath(), x.arc(a, b, s, Math.PI, 0), x.fill();
      for (let i = 0; i < 3; i++) oval(x, a + (i - 1) * s * 0.667, b, s * 0.333, s * 0.16, '#2f7d6a');
      line(
        x,
        [
          [a, b - s * 0.1],
          [a, b + s * 0.8],
          [a + s * 0.24, b + s * 0.92],
          [a + s * 0.36, b + s * 0.7],
        ],
        CREAM,
        H * 0.05,
      );
      PIC.cup(x, W * 0.95, H * 0.52, H * 0.42, CREAM);
    },
  },
  menu: {
    w: 0.8,
    h: 1.02,
    k: 260,
    draw(x, W, H) {
      fill(x, W, H, '#33424e');
      word(x, 'Warm hands', W / 2, H * 0.12, H * 0.115, BUTTER, { max: W * 0.86 });
      for (const [i, [t, c]] of [
        ['Coffee', CREAM],
        ['Cocoa', '#f6b39c'],
        ['Cider', BUTTER],
        ['Chowder', CREAM],
        ['Berry pie', '#d59ad0'],
      ].entries()) {
        word(x, t, W * 0.1, H * (0.28 + i * 0.12), H * 0.088, c, { align: 'left', max: W * 0.6 });
        for (let k = 0; k < 1 + (i % 3); k++)
          oval(x, W * (0.88 - k * 0.09), H * (0.28 + i * 0.12), W * 0.034, W * 0.034, BUTTER);
      }
      word(x, 'Rain? Half price.', W / 2, H * 0.92, H * 0.07, SKY, { max: W * 0.84 });
    },
  },
  lend: { w: 0.62, h: 0.26, k: 240, draw(x, W, H) { word(x, 'Take one,', W * 0.5, H * 0.3, H * 0.4, INK, { max: W * 0.86 }), word(x, 'bring one', W * 0.5, H * 0.74, H * 0.4, RED, { max: W * 0.86 }); } }, // prettier-ignore
  // the plate on the bench, on the rail of the lookout, under the bird house
  bench: { w: 0.62, h: 0.11, k: 300, draw: (x, W, H) => word(x, 'for Walt, who was never late', W * 0.5, H * 0.52, H * 0.66, INK, { max: W * 0.95 }) }, // prettier-ignore
  view: {
    w: 1.24,
    h: 0.42,
    k: 260,
    draw(x, W, H) {
      fill(x, W, H, '#e8d3b4');
      const y = H * 0.66;
      // the mountain, the towers, the needle, a crane: just as they stand out there
      poly(x, [[W * 0.58, y], [W * 0.72, H * 0.3], [W * 0.76, H * 0.2], [W * 0.8, H * 0.22], [W * 0.84, H * 0.34], [W * 0.99, y]], '#9fbcd2'), poly(x, [[W * 0.695, H * 0.37], [W * 0.76, H * 0.2], [W * 0.8, H * 0.22], [W * 0.84, H * 0.34], [W * 0.8, H * 0.38], [W * 0.77, H * 0.32], [W * 0.735, H * 0.41]], '#ffffff'); // prettier-ignore
      for (const [i, h] of [0.2, 0.28, 0.24, 0.36, 0.3, 0.4, 0.33, 0.5, 0.3].entries())
        (x.fillStyle = i % 2 ? '#7f93b0' : '#a3b4c6'), x.fillRect(W * (0.26 + i * 0.034), y - H * h, W * 0.03, H * h);
      line(x, [[W * 0.13, y], [W * 0.14, H * 0.3], [W * 0.15, y]], '#6d7f9c', H * 0.02), oval(x, W * 0.14, H * 0.29, W * 0.026, H * 0.028, '#6d7f9c'), line(x, [[W * 0.14, H * 0.28], [W * 0.14, H * 0.16]], '#6d7f9c', H * 0.014); // prettier-ignore
      for (const u of [0.62, 0.66, 0.7])
        line(
          x,
          [
            [W * u, y],
            [W * u, y - H * 0.12],
            [W * (u + 0.028), y - H * 0.18],
          ],
          RED,
          H * 0.018,
        );
      line(
        x,
        [
          [W * 0.03, y],
          [W * 0.97, y],
        ],
        INK,
        H * 0.014,
      );
      for (const [t, u] of [
        ['The Needle', 0.14],
        ['Downtown', 0.41],
        ['Mt. Rainier', 0.78],
      ])
        word(x, t, W * u, H * 0.83, H * 0.14, INK, { max: W * 0.24 });
    },
  },
  // on days with clouds the mountain is not there, they say here
  out: { w: 0.7, h: 0.3, k: 240, draw(x, W, H) { word(x, 'The mountain', W * 0.5, H * 0.3, H * 0.32, CREAM, { max: W * 0.88 }), word(x, 'is out!', W * 0.5, H * 0.72, H * 0.4, BUTTER, { max: W * 0.7 }); } }, // prettier-ignore
  boat: { w: 0.9, h: 0.2, k: 220, draw: (x, W, H) => word(x, 'Second Try', W * 0.5, H * 0.54, H * 0.8, CREAM, { max: W * 0.95 }) }, // prettier-ignore
};
export const sign = signer(SIGNS);
export { cos };
