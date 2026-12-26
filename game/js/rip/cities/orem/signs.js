// Every word in the mall. All shops are invented. Plain English as it stands over shops in Utah, painted as fat shaded letters and neat small boards.
// The lobby uses the mall's period name and a sego lily, Utah's state flower.
import { word, bow, oval, poly, line, fill, plate, border, rays, PIC, SERIF } from '../kit/signs.js';
import { signer } from '../kit/draw.js';
const INK = '#1e1b45',
  CREAM = '#fff1d6',
  RED = '#d8402f',
  BUTTER = '#ffd56b',
  PINK = '#e8447a',
  TEAL = '#1f7f78',
  PLUM = '#4b3a78',
  { PI, sin, cos } = Math;
/** letters on their own, with a coloured side */
const shop = (text, c, side, o = {}) => ({ w: o.w || 3, h: o.h || 0.56, k: 144, draw: (x, W, H) => word(x, text, W / 2, H * 0.5, H * (o.s || 0.86), c, { side, fat: o.fat ?? 0.06, max: W * 0.94, face: o.face, weight: o.weight, style: o.style }) }); // prettier-ignore
/** the lily: three petals and a gold heart */
export const lily = (x, a, b, s, c = CREAM) => {
  for (let i = 0; i < 3; i++) PIC.leaf(x, a + cos((i / 3) * 2 * PI - PI / 2) * s * 0.27, b + sin((i / 3) * 2 * PI - PI / 2) * s * 0.27, s * 0.62, c, (i / 3) * 2 * PI); // prettier-ignore
  oval(x, a, b, s * 0.13, s * 0.13, '#f7a63f');
  oval(x, a, b, s * 0.06, s * 0.06, '#b8504c');
};
/** what a counter sells, big enough to read from the table. No prices */
const menu =
  (title, L, back, ink, head = ink) =>
  (x, W, H) => {
    fill(x, W, H, back);
    word(x, title, W / 2, H * 0.13, H * 0.15, head, { max: W * 0.84, fat: 0.05 });
    L.forEach(([t, c], i) => {
      const y = H * (0.32 + (i * 0.66) / L.length);
      oval(x, W * 0.1, y, W * 0.035, W * 0.035, c);
      word(x, t, W * 0.18, y, H * 0.105, ink, { align: 'left', max: W * 0.76 });
    });
  };
/** the mall from above, with a dot where you are: x, z */
const planOf = (px, pz) => ({
  w: 1.28,
  h: 1.6,
  k: 230,
  draw(x, W, H) {
    fill(x, W, H, '#2b2458');
    word(x, 'University Mall', W / 2, H * 0.065, H * 0.077, BUTTER, { max: W * 0.86, fat: 0.05 });
    word(x, 'OREM, UTAH   /   EST. 1973', W / 2, H * 0.126, H * 0.031, CREAM, { space: 0.08 });
    const k = (W * 0.94) / 91,
      X = (u) => W / 2 + (u + 15.2) * k,
      Y = (v) => H * 0.66 + (v + 4) * k * 1.18,
      R = (a, b, c, d, f) => {
        x.fillStyle = f;
        x.fillRect(X(a), Y(b), (c - a) * k, (d - b) * k * 1.18);
      };
    // halls
    for (const [a, b, c, d] of [
      [-9, -9, 9, 9],
      [-3.6, 9, 3.6, 17],
      [-3.6, -30, 3.6, -9],
      [-25, -3.6, -9, 3.6],
      [-32.2, -9, -25, 3.6],
      [-30.8, 3.6, -26.4, 10],
      [-53.5, -9, -32.2, -1.8],
      [9, -3.6, 19, 3.6],
      [18.8, -5.8, 25.5, 5.8],
      [-31.8, -14, -29.2, -9],
      [-49, -14, -46.4, -9],
    ])
      R(a, b, c, d, '#ffe6c2');
    R(3.6, -26.4, 30, -14.6, '#ff9f7a'),
      R(-7.8, -42, 7.8, -29.6, '#8fd0a0'),
      R(-60, -11, -53.5, 0.2, '#ffe6c2'),
      R(-58.3, -11, -55.3, 0.2, '#6fc4dc');
    // the three big stores, and the shops along the walls
    R(-66, -11, -60, 0.2, '#8f3f5a'), R(25.5, -5.8, 32, 5.8, '#3f6fb0'), R(-7.8, -48, 7.8, -42, '#7a5fc0');
    const C = ['#2f55a0', '#e8447a', '#46a981', '#c9593f', '#8a5fc0', '#e0982f', '#2f8f9a'];
    [
      [-53.5, -11.6, -49, -9],
      [-46.4, -11.6, -41.6, -9],
      [-41.6, -11.6, -36.9, -9],
      [-36.9, -11.6, -31.8, -9],
      [-53.5, -1.8, -48, 0.8],
      [-48, -1.8, -42.8, 0.8],
      [-42.8, -1.8, -37.5, 0.8],
      [-37.5, -1.8, -32.2, 0.8],
      [-25, -6.2, -19.7, -3.6],
      [-19.7, -6.2, -14.5, -3.6],
      [-14.5, -7.6, -9, -3.6],
      [-25, 3.6, -19.7, 6.2],
      [-19.7, 3.6, -14.5, 6.2],
      [-14.5, 3.6, -9, 6.2],
      [-9, -11.6, -3.6, -9],
      [3.6, -11.6, 9, -9],
      [-9, 9, -6.2, 11.6],
      [6.2, 9, 9, 11.6],
      [-6.2, 9, -3.6, 15],
      [3.6, 9, 6.2, 15],
      [12, -6.2, 18.8, -3.6],
      [12, 3.6, 18.8, 6.2],
      [-6.2, -26, -3.6, -17],
      [4.4, -29, 12.8, -26.4],
      [12.8, -29, 21.2, -26.4],
      [22, -29, 29.4, -26.4],
      [10.2, -14.6, 18.6, -12],
      [18.6, -14.6, 27, -12],
    ].forEach(([a, b, c, d], i) => R(a + 0.2, b + 0.2, c - 0.2, d - 0.2, C[(i * 3) % 7]));
    oval(x, X(0), Y(0), k * 2.6, k * 2.9, '#5f9a6a'),
      oval(x, X(0), Y(0), k * 1.4, k * 1.6, CREAM),
      poly(
        x,
        [
          [X(-4), Y(-40)],
          [X(-7), Y(-32)],
          [X(-1), Y(-32)],
        ],
        '#d9604a',
      );
    const S = H * 0.042,
      T = (t, u, v, c, m) => word(x, t, X(u), Y(v), S, c, { max: k * m });
    T('Tree house', 0, -51, CREAM, 34),
      T('Seasons', 17, -20.5, INK, 22),
      T('Bowl', 11, 13.5, CREAM, 16),
      T('Stream', -52, -17, CREAM, 20),
      T('Doors', 0, 21, CREAM, 18),
      T('Doors', -28.6, 14, CREAM, 18),
      T('Doors', 27, -33, CREAM, 18);
    oval(x, X(px), Y(pz), k * 1.9, k * 2.1, CREAM),
      oval(x, X(px), Y(pz), k * 1.5, k * 1.7, RED),
      T('You are here', px, pz + (pz > 0 ? 18 : -15), RED, 32);
  },
});
/** Wayfinding uses one type size and one colour per district. The arrow
 * is drawn separately so it reads even when the lettering is foreshortened. */
const direction = (title, c, kind, turn = 0) => {
  return {
    w: 4,
    h: 0.7,
    k: 114,
    draw(x, W, H) {
      fill(x, W, H, c);
      const cy = H / 2,
        cx = cy;
      oval(x, cx, cy, H * 0.385, H * 0.385, CREAM);
      x.save();
      x.translate(cx, cy);
      x.scale(H / 100, H / 100);
      if (kind === 'tree') {
        poly(
          x,
          [
            [-25, 14],
            [0, -28],
            [25, 14],
          ],
          c,
        );
        x.fillStyle = c;
        x.fillRect(-5, 12, 10, 13);
      } else if (kind === 'climb') {
        poly(
          x,
          [
            [-31, 14],
            [-8, -19],
            [2, -1],
            [12, -14],
            [30, 14],
          ],
          c,
        );
      } else if (kind === 'photo') {
        x.fillStyle = c;
        x.fillRect(-25, -14, 50, 32);
        x.fillRect(-14, -20, 24, 7);
        oval(x, 0, 1, 12, 12, CREAM);
        oval(x, 0, 1, 8, 8, c);
      } else if (kind === 'food') {
        for (const a of [-20, -12, -4])
          line(
            x,
            [
              [a, -20],
              [a, -2],
              [-12, 3],
              [-12, 22],
            ],
            c,
            5,
          );
        oval(x, 12, -8, 9, 14, c);
        line(
          x,
          [
            [12, -4],
            [12, 22],
          ],
          c,
          5,
        );
      } else if (kind === 'race') {
        for (let i = -2; i < 2; i++)
          for (let j = -2; j < 2; j++)
            if ((i + j) % 2) {
              x.fillStyle = c;
              x.fillRect(i * 12, j * 10, 12, 10);
            }
      } else if (kind === 'exit') {
        x.fillStyle = c;
        x.fillRect(-18, -23, 36, 46);
        oval(x, 9, 0, 4, 4, CREAM);
      } else lily(x, 0, 0, 38, c);
      x.restore();
      if (kind === 'welcome') {
        word(x, title, W * 0.508, H * 0.385, H * 0.51, CREAM, { max: W * 0.66, space: 0.02 });
        word(x, 'Orem, Utah', W * 0.508, H * 0.765, H * 0.24, BUTTER, { space: 0.11 });
      } else word(x, title, W * 0.508, cy, H * 0.56, CREAM, { max: W * 0.66, space: 0.025 });
      const a = W - H * 0.48;
      x.save();
      x.translate(a, cy);
      x.rotate((turn * PI) / 2);
      x.translate(-a, -cy);
      line(
        x,
        [
          [a, cy + H * 0.218],
          [a, cy - H * 0.218],
        ],
        BUTTER,
        H * 0.072,
      );
      line(
        x,
        [
          [a - H * 0.171, cy - H * 0.036],
          [a, cy - H * 0.218],
          [a + H * 0.171, cy - H * 0.036],
        ],
        BUTTER,
        H * 0.072,
      );
      x.restore();
    },
  };
};
export const SIGNS = {
  arrival: direction('University Mall', '#4e3670', 'welcome'),
  atrium: direction('Center Court', '#4e3670'),
  leftCourt: direction('Center Court', '#4e3670', 'lily', -1),
  rightCourt: direction('Center Court', '#4e3670', 'lily', 1),
  out: direction('Mall Exit', '#9c363c', 'exit'),
  northWalk: direction('Tree House', '#236754', 'tree'),
  cafe: direction('Seasons Food Court', '#ac3935', 'food'),
  eastWalk: direction('Photos & Bakery', '#9b375e', 'photo'),
  westWalk: direction('Climb & Race', '#255578', 'climb'),
  toRace: direction('Race Start', '#255578', 'race'),
  cinema: shop('Cinema', '#ffd077', '#8a3452', { w: 1.95, h: 0.42, face: SERIF, weight: 700 }),
  coats: shop('Warm Things', CREAM, '#8f2f4a', { w: 3.2 }),
  sweets: shop('Sugar Drawer', CREAM, '#a02460', { w: 3.4 }),
  books: shop('Page & Lamp', BUTTER, '#1f2f63', { w: 3.2, face: SERIF, weight: 700, fat: 0.02 }),
  fish: shop('Little Fins', CREAM, '#17587c', { w: 2.9 }),
  soda: shop('Soda & Cream', PINK, CREAM, { w: 2.9 }),
  fry: shop('Fry Sauce', CREAM, '#8f2f1f', { w: 2.6 }),
  cups: shop('Noodle Cup', CREAM, '#1f5a58', { w: 2.7 }),
  arcade: shop('Pixel Barn', '#8fe3cf', '#b03a8f', { w: 3.8, h: 0.66 }),
  pizza: shop('Golden Slice', BUTTER, '#8f2f1f', { w: 3.0 }),
  tops: shop('Spin Around', CREAM, '#2a2092', { w: 3.6, h: 0.6 }),
  records: shop('Side B', INK, BUTTER, { w: 1.9 }),
  shoes: shop('Lace Up', CREAM, '#17587c', { w: 2.4 }),
  quilts: shop('Nine Patch', CREAM, '#7a2f5a', { w: 3.2, face: SERIF, weight: 700, fat: 0.02 }),
  hair: shop('Good Hair Day', CREAM, '#1f5a58', { w: 3.3 }),
  pretzel: { w: 2.3, h: 0.44, k: 240, draw: (x, W, H) => word(x, 'Twist & Salt', W / 2, H * 0.5, H * 0.84, CREAM, { side: '#8a4f3e', fat: 0.05, max: W * 0.95 }) },
  cocoa: { w: 1.7, h: 0.36, k: 250, draw: (x, W, H) => word(x, 'Hot cocoa', W / 2, H * 0.5, H * 0.84, CREAM, { side: '#5e2f3a', fat: 0.05, max: W * 0.95 }) },
  booth: { w: 1.5, h: 0.3, k: 260, draw: (x, W, H) => word(x, 'Photos', W / 2, H * 0.5, H * 0.86, INK, { fat: 0.03, max: W * 0.9 }) },
  sodamenu: { w: 1.5, h: 0.7, k: 215, draw: menu('Mix your own', [['Cola, coconut, lime', '#8a4f3e'], ['Root beer, vanilla', '#c9834a'], ['Orange, cream', '#ff9f4a']], '#fff1d6', PLUM, PINK) },
  frymenu: { w: 1.5, h: 0.7, k: 215, draw: menu('Today', [['Burger and fries', '#c9753a'], ['Sweet potato fries', '#f08a3a'], ['Extra fry sauce', '#f7a08a']], '#8f2f3a', CREAM, BUTTER) },
  cupsmenu: { w: 1.5, h: 0.7, k: 215, draw: menu('Pick a cup', [['Chicken and corn', BUTTER], ['Mushroom', '#c9a48a'], ['Tofu and greens', '#8fc06a']], '#1f6f68', CREAM, BUTTER) },
  pizzamenu: { w: 1.5, h: 0.7, k: 215, draw: menu('By the slice', [['Cheese', BUTTER], ['Pepperoni', RED], ['Pineapple', '#f7c63f']], '#fff1d6', '#7a2f3a', RED) },
  store: shop('Thimble & Pine', PLUM, '#e8c89a', { w: 4.9, h: 0.74, face: SERIF, weight: 700, fat: 0.02 }),
  store2: shop('Lark & Linden', CREAM, '#24407f', { w: 4.4, h: 0.72, face: SERIF, weight: 700, fat: 0.02 }),
  store3: shop('High Meadow', PLUM, '#ffd9b0', { w: 4.3, h: 0.76 }),
  // along the street
  bears: shop('Two Buttons', CREAM, '#7a2a3a', { w: 3.0 }),
  clocks: shop('Half Past', BUTTER, '#23405f', { w: 2.5, face: SERIF, weight: 700, fat: 0.02 }),
  camp: shop('Kettle & Pine', CREAM, '#7a3a24', { w: 3.2 }),
  clay: shop('Blue Bowl', CREAM, '#1f3f7a', { w: 2.6 }),
  letters: shop('Paper Bird', RED, CREAM, { w: 2.6, face: SERIF, weight: 700, fat: 0.02 }),
  kites: shop('Windy Day', CREAM, '#b03a4f', { w: 2.6 }),
  photo: shop('Hold Still', BUTTER, '#3a2a68', { w: 2.4 }),
  small: shop('Little Steps', PLUM, '#ffd0dc', { w: 2.8 }),
  rain: shop('Puddles', CREAM, '#1f4f8f', { w: 2.3 }),
  soap: shop('Suds & Sage', CREAM, '#2f6a58', { w: 2.8 }),
  workshop: { w: 2.0, h: 0.34, k: 240, draw: (x, W, H) => word(x, 'Whitlock', W / 2, H * 0.5, H * 0.84, CREAM, { side: '#5a3a34', fat: 0.04, max: W * 0.9 }) },
  pans: shop('Copper Ladle', BUTTER, '#7a2f24', { w: 3.0 }),
  stones: shop('Desert Stones', CREAM, '#7a3a5f', { w: 3.2 }),
  slippers: shop('Warm Toes', CREAM, '#8f4a24', { w: 2.7 }),
  maps: shop('Lost & Drawn', BUTTER, '#1f4a4f', { w: 2.9, face: SERIF, weight: 700, fat: 0.02 }),
  flowers: shop('Bloom', CREAM, '#a03a6a', { w: 1.6 }),
  hats: shop('Brim', BUTTER, '#4a2a5f', { w: 1.5 }),
  trains: shop('Little Rails', CREAM, '#1f5f48', { w: 3.0 }),
  bread: shop('Crumb', CREAM, '#8f4a1f', { w: 2.0 }),
  puzzles: shop('One Piece Left', CREAM, '#2a2f8f', { w: 3.3 }),
  skis: shop('Fresh Snow', CREAM, '#1f4f9f', { w: 3.3, h: 0.6 }),
  taco: shop('Little Taco', BUTTER, '#b03a24', { w: 2.7 }),
  pie: shop('Pie Window', CREAM, '#8f3a4f', { w: 2.8 }),
  rice: shop('Rice & Greens', CREAM, '#3f6f2f', { w: 3.0 }),
  ice: shop('Cold Spoon', PLUM, '#ffd9e6', { w: 2.8 }),
  tacomenu: { w: 1.5, h: 0.7, k: 215, draw: menu('Two for lunch', [['Beans and corn', BUTTER], ['Chicken, lime', '#8fc06a'], ['Hot salsa', RED]], '#24706a', CREAM, BUTTER) },
  piemenu: { w: 1.5, h: 0.7, k: 215, draw: menu('Today', [['Cherry', RED], ['Apple', '#8fc06a'], ['Pumpkin', '#f08a3a']], '#fff1d6', '#7a2f3a', '#a03a5a') },
  ricemenu: { w: 1.5, h: 0.7, k: 215, draw: menu('Fill a bowl', [['Salmon', '#f7907a'], ['Egg and peas', BUTTER], ['All the greens', '#8fc06a']], '#2f5a3a', CREAM, '#cfe88f') },
  icemenu: { w: 1.5, h: 0.7, k: 215, draw: menu('Scoops', [['Huckleberry', '#8a5fc0'], ['Honey', '#f7b04a'], ['Mint', '#8fe3cf']], '#fff1f4', PLUM, PINK) },
  nuts: { w: 1.7, h: 0.36, k: 250, draw: (x, W, H) => word(x, 'Hot nuts', W / 2, H * 0.5, H * 0.84, CREAM, { side: '#6a3424', fat: 0.05, max: W * 0.95 }) },
  caps: { w: 1.7, h: 0.36, k: 250, draw: (x, W, H) => word(x, 'Caps & hats', W / 2, H * 0.5, H * 0.8, CREAM, { side: '#24406f', fat: 0.05, max: W * 0.95 }) },
  days: { w: 1.7, h: 0.36, k: 250, draw: (x, W, H) => word(x, 'Calendars', W / 2, H * 0.5, H * 0.8, INK, { side: '#ffc24a', fat: 0.05, max: W * 0.95 }) },
  back: { w: 1.1, h: 0.3, k: 280, draw: (x, W, H) => (fill(x, W, H, CREAM), word(x, 'Back soon', W / 2, H * 0.5, H * 0.66, RED, { max: W * 0.86, fat: 0.03 })) },
  // on the wall of the workshop: a brass plate, polished every week
  since: { w: 0.9, h: 0.42, k: 300, draw(x, W, H) {
    fill(x, W, H, '#e0b050');
    word(x, 'Upkeep', W / 2, H * 0.34, H * 0.4, '#5a3424', { max: W * 0.8, fat: 0.03 }), word(x, 'since 1973', W / 2, H * 0.74, H * 0.26, '#7a4a2f', { max: W * 0.74 });
  } },
  library: { w: 2.6, h: 0.5, k: 210, draw(x, W, H) {
    PIC.book(x, W * 0.1, H * 0.5, H * 0.8, BUTTER, CREAM);
    word(x, 'Library', W * 0.58, H * 0.5, H * 0.84, CREAM, { side: '#1f3f63', fat: 0.05, max: W * 0.76 });
  } },
  violins: shop('Violin lessons', BUTTER, '#6d2f3a', { w: 2.9, h: 0.44, face: SERIF, weight: 700, fat: 0.02 }),
  dance: shop('Dance studio', CREAM, '#a02460', { w: 2.7, h: 0.44 }),
  candles: shop('Candle Room', BUTTER, '#3a2a68', { w: 2.7, h: 0.46 }),
  yarn: shop('Yarn Bowl', CREAM, '#1f5a48', { w: 2.3, h: 0.46 }),
  glasses: shop('Clear View', CREAM, '#2a2092', { w: 2.4, h: 0.46 }),
  climb: shop('Red Rock Gym', CREAM, '#7a2f3a', { w: 3.1, h: 0.5 }),
  // the plan of the mall, wide as the mall is. The red dot stands where the board does
  plan: planOf(-2.75, 8.3),
  plan2: planOf(-25.5, -4.46),
  notes: { w: 1.0, h: 0.8, k: 300, draw(x, W, H) {
    fill(x, W, H, '#e0ae74');
    const N = (a, b, w, h, c, t, L) => { x.save(), x.translate(W * a, H * b), x.rotate(t), (x.fillStyle = c), x.fillRect((-w * W) / 2, (-h * H) / 2, w * W, h * H), oval(x, 0, -h * H * 0.42, W * 0.013, W * 0.013, RED), L.forEach((s, i) => word(x, s, 0, h * H * (-0.14 + i * 0.27), h * H * 0.21, INK, { max: w * W * 0.86 })), x.restore(); };
    N(0.24, 0.27, 0.4, 0.4, CREAM, -0.05, ['Lost: one', 'red mitten']);
    N(0.72, 0.25, 0.44, 0.38, '#ffe08a', 0.04, ['Ice skating', 'Friday at 6']);
    N(0.28, 0.74, 0.44, 0.38, '#bfe4f2', 0.05, ['Skis to give', 'away. Small.']);
    N(0.75, 0.73, 0.38, 0.42, '#ffc4d0', -0.04, ['Found: a', 'left mitten']);
  } },
  coins: { w: 2.0, h: 0.3, k: 230, draw(x, W, H) {
    fill(x, W, H, CREAM);
    word(x, 'Your coins buy library books', W / 2, H * 0.52, H * 0.6, PLUM, { max: W * 0.92 });
  } },
  // the hall as it was: a photograph in two browns
  photo: { w: 1.56, h: 0.94, k: 230, draw(x, W, H) {
    fill(x, W, H, '#fff3dc');
    x.save(), x.translate(W * 0.04, H * 0.06), x.scale(0.92, 0.76);
    fill(x, W, H, '#e8c49a');
    poly(x, [[0, 0], [W * 0.34, H * 0.3], [W * 0.34, H * 0.62], [0, H]], '#c99a78'), poly(x, [[W, 0], [W * 0.66, H * 0.3], [W * 0.66, H * 0.62], [W, H]], '#d9ac86');
    poly(x, [[0, H], [W * 0.34, H * 0.62], [W * 0.66, H * 0.62], [W, H]], '#a87a68');
    for (const [a, b] of [[0.08, 0.17], [0.21, 0.27]]) poly(x, [[W * a, H * (0.28 + a * 0.4)], [W * b, H * (0.28 + b * 0.4)], [W * b, H * (0.86 - b * 0.7)], [W * a, H * (0.94 - a * 0.7)]], '#f4dcb8');
    for (const [a, b] of [[0.83, 0.92], [0.73, 0.79]]) poly(x, [[W * a, H * 0.36], [W * b, H * 0.32], [W * b, H * 0.88], [W * a, H * 0.76]], '#f4dcb8');
    oval(x, W * 0.5, H * 0.8, W * 0.17, H * 0.1, '#7a5560'), oval(x, W * 0.5, H * 0.785, W * 0.145, H * 0.075, '#f4e2cc');
    for (const u of [-0.07, 0, 0.07]) line(x, [[W * 0.5, H * 0.78], [W * (0.5 + u * 0.6), H * 0.42], [W * (0.5 + u), H * 0.76]], '#fff8ea', W * 0.01);
    x.restore();
    word(x, 'The fountain, 1983', W / 2, H * 0.91, H * 0.1, '#7a5560', { max: W * 0.7, face: SERIF, weight: 700 });
  } },
}; // prettier-ignore
export const sign = signer(SIGNS);
export { INK, TEAL, bow, line, border, rays, plate };
