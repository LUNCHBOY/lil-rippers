// Public geography, hand-painted local signs and fictional shops.
import { word, plate, border, fill, oval, poly, line } from '../kit/signs.js';
import { signer } from '../kit/draw.js';
import { PICTURES } from './paintings.js';
const INK = '#1e2b5e',
  CREAM = '#fff6e4',
  RED = '#e8452c',
  TEAL = '#1f8f9f',
  BUTTER = '#ffd56b';
const tone2 = (c, j) => (j === 1 ? c : '#5f7890');
export const SIGNS = {
  ...PICTURES,
  zuma: { w: 3.65, h: 1.17, k: 205, draw(x, W, H) {
    fill(x, W, H, '#1b4a67');
    // The profile of Point Dume, with its flat-topped bluff and sea stacks.
    oval(x, W * .166, H * .44, H * .3, H * .3, BUTTER);
    poly(x, [[W*.019,H*.36],[W*.12,H*.4],[W*.144,H*.45],[W*.152,H*.64],[W*.025,H*.71]], '#bf6942');
    for (let i=0; i<3; i++) {
      const y = H * (.64 + i * .107);
      line(x, Array.from({length:18}, (_,k) => [W * (.04+.012*k), y + H * .024 * Math.sin(k*.67+i)]), i===1 ? CREAM : '#7fd0cf', H*.044);
    }
    word(x, 'ZUMA BEACH', W*.615, H*.40, H*.405, CREAM, { max: W*.699, fat:.024 });
    word(x, 'MALIBU    CALIFORNIA', W*.615, H*.76, H*.142, BUTTER, { max: W*.657, space:.15 });
    border(x, W, H, CREAM, H*.018);
  } },
  pch: { w: 4.4, h: 1.28, k: 165, draw(x, W, H) {
    fill(x, W, H, '#136948');
    border(x, W, H, CREAM, H * .025);
    const route = [[.046,.21],[.135,.13],[.225,.21],[.214,.62],[.135,.87],[.057,.62]];
    line(x, [...route, route[0]].map(([a,b]) => [a*W,b*H]), CREAM, H*.029);
    word(x, 'CALIFORNIA', W*.135, H*.282, H*.105, CREAM, {max:W*.148});
    word(x, '1', W*.135, H*.55, H*.389, CREAM);
    word(x, 'Pacific Coast Hwy', W*.61, H*.33, H*.26, CREAM, {max:W*.672});
    word(x, '←  Ventura', W*.416, H*.705, H*.174, CREAM, {max:W*.275});
    word(x, 'Santa Monica  →', W*.778, H*.705, H*.174, CREAM, {max:W*.356});
  } },
  lagoon: { w: 1.66, h:.72, k:235, draw(x,W,H) {
    fill(x,W,H,'#275746');
    word(x, 'TRANCAS LAGOON', W*.5, H*.3, H*.245, CREAM, {max: W*.9});
    word(x, 'Coastal wetland', W*.5, H*.58, H*.14, BUTTER, {space:.065});
    for (let i=0;i<2;i++) line(x, Array.from({length:28}, (_,k)=>[W*(.11+k*.029), H*(.79+i*.08+.024*Math.sin(k*.91))]), '#a4d6b4', H*.027);
  } },
  surf: { w: 2.06, h: .84, k: 230, draw(x, W, H) {
    fill(x, W, H, INK);
    oval(x, W * .154, H * .395, H * .225, H * .225, BUTTER);
    for (let j = 0; j < 2; j++) {
      const y = H * (.49 + j * .095);
      poly(x, [[W*.04,y], [W*.17, y-H*.13], [W*.261,y+H*.045], [W*.042,y+H*.07]], j ? TEAL : CREAM);
    }
    word(x, 'SURF', W*.606, H*.36, H*.53, CREAM, { max: W*.6, side: RED, fat: .044 });
    word(x, 'TAKE A BOARD', W*.5, H*.81, H*.19, BUTTER, { max: W*.89, space: .08 });
  } },
  // the tower's number. The real ones have numbers too, painted with a stencil
  eleven: { w: 0.62, h: 0.62, k: 200, draw: (x, W, H) => word(x, '11', W / 2, H * 0.52, H * 0.86, '#2b2a3a', { max: W * 0.9 }) },
  hut: { w: 3.9, h: 0.72, k: 200, draw(x, W, H) {
    fill(x, W, H, CREAM);
    word(x, 'The Noon Hut', W * 0.53, H * 0.53, H * 0.74, RED, { max: W * 0.74, side: '#a8323a', fat: 0.05 });
    oval(x, W * 0.075, H * 0.5, H * 0.3, H * 0.3, BUTTER);
    oval(x, W * 0.95, H * 0.5, H * 0.2, H * 0.2, TEAL);
  } },
  lunch: { w: 2.1, h: 1.15, k: 200, draw(x, W, H) {
    fill(x, W, H, BUTTER);
    oval(x, W * 0.5, H * 1.02, W * 0.36, H * 0.42, '#ff8f5e');
    word(x, 'Tacos', W * 0.5, H * 0.32, H * 0.42, RED, { max: W * 0.8, side: '#a8323a', fat: 0.05 });
    word(x, 'and lemonade', W * 0.5, H * 0.8, H * 0.19, CREAM, { max: W * 0.62 });
  } },
  // painted along the counter: a wave, and fish that all swim one way but one
  catch: { w: 3.3, h: 0.62, k: 150, draw(x, W, H) {
    const fish = (a, b, l, c, s = 1) => {
      oval(x, a, b, l * 0.5, l * 0.24, c), poly(x, [[a - s * l * 0.38, b], [a - s * l * 0.74, b - l * 0.25], [a - s * l * 0.66, b], [a - s * l * 0.74, b + l * 0.25]], c);
      line(x, [[a + s * l * 0.12, b - l * 0.18], [a + s * l * 0.04, b], [a + s * l * 0.12, b + l * 0.18]], INK, l * 0.035);
      oval(x, a + s * l * 0.3, b - l * 0.05, l * 0.06, l * 0.06, CREAM), oval(x, a + s * l * 0.31, b - l * 0.05, l * 0.03, l * 0.03, INK);
    };
    line(x, Array.from({ length: 60 }, (_, i) => [(W * i) / 59, H * (0.84 + 0.07 * Math.sin(i * 0.72))]), '#8fd8d0', H * 0.07);
    line(x, Array.from({ length: 60 }, (_, i) => [(W * i) / 59, H * (0.95 + 0.05 * Math.sin(i * 0.72 + 2))]), '#5fb4bc', H * 0.05);
    [[0.09, 0.4, '#ff8f5e'], [0.25, 0.52, BUTTER], [0.42, 0.34, '#ff8f5e'], [0.76, 0.5, BUTTER], [0.91, 0.36, '#ff8f5e']].forEach(([a, b, c]) => fish(W * a, H * b, H * 0.62, c));
    fish(W * 0.59, H * 0.46, H * 0.5, '#f0608f', -1);
  } },
  ices: { w: 0.82, h: 0.5, k: 240, draw(x, W, H) {
    word(x, 'Cold!', W * 0.5, H * 0.42, H * 0.62, CREAM, { max: W * 0.9, side: '#a82a55', fat: 0.05 });
    word(x, 'ices, one coin', W * 0.5, H * 0.87, H * 0.17, BUTTER, { max: W * 0.8 });
  } },
  menu: { w: 0.95, h: 1.15, k: 240, draw(x, W, H) {
    fill(x, W, H, INK);
    word(x, 'Today', W / 2, H * 0.13, H * 0.14, BUTTER, { max: W * 0.8 });
    [['Fish tacos', '#ff8f5e'], ['Corn', '#ffd23e'], ['Melon', '#f0608f'], ['Lemonade', '#ffe98a'], ['Iced tea', '#c98a4c']].forEach(([t, c], i) => {
      const y = H * (0.31 + i * 0.145);
      oval(x, W * 0.14, y, W * 0.055, W * 0.055, c);
      word(x, t, W * 0.25, y, H * 0.1, CREAM, { align: 'left', max: W * 0.68 });
    });
  } },
  // who has won how often this summer
  tally: { w: 0.76, h: 0.96, k: 240, draw(x, W, H) {
    fill(x, W, H, '#33304f');
    word(x, 'This summer', W / 2, H * 0.12, H * 0.1, BUTTER, { max: W * 0.84 });
    [['June', 13], ['Bea', 9], ['Sol', 7], ['Pip', 4], ['a gull', 1]].forEach(([n, k], i) => {
      const y = H * (0.3 + i * 0.145);
      word(x, n, W * 0.08, y, H * 0.075, CREAM, { align: 'left', max: W * 0.34 });
      for (let j = 0, a = W * 0.46; j < k; j++) {
        if (j % 5 === 4) line(x, [[a - W * 0.135, y + H * 0.035], [a - W * 0.005, y - H * 0.035]], '#ff9f8a', H * 0.011), (a += W * 0.03);
        else line(x, [[a, y - H * 0.04], [a + W * 0.004, y + H * 0.04]], CREAM, H * 0.011), (a += W * 0.034);
      }
    });
    poly(x, [[W * 0.1, H * 0.245], [W * 0.09, H * 0.2], [W * 0.13, H * 0.225], [W * 0.16, H * 0.19], [W * 0.19, H * 0.225], [W * 0.23, H * 0.2], [W * 0.22, H * 0.245]], BUTTER);
  } },
  // today's news from the tower, in chalk
  news: { w: 0.96, h: 1.06, k: 240, draw(x, W, H) {
    fill(x, W, H, '#2f4a4c');
    word(x, 'Tower 11 says', W / 2, H * 0.11, H * 0.1, BUTTER, { max: W * 0.84 });
    line(x, [[W * 0.08, H * 0.19], [W * 0.92, H * 0.18]], '#8fb8b0', H * 0.008);
    [['Water', 'cold, then lovely'], ['Waves', 'steep shorebreak'], ['Wind', 'good for kites'], ['Jellyfish', 'one. Her name is Olive']].forEach(([a, b], i) => {
      const y = H * (0.28 + i * 0.135);
      word(x, a, W * 0.07, y, H * 0.06, '#ff9f8a', { align: 'left', max: W * 0.3 });
      word(x, b, W * 0.39, y, H * 0.06, CREAM, { align: 'left', max: W * 0.55 });
    });
    // Olive
    const [a, b, r] = [W * 0.8, H * 0.83, H * 0.07];
    x.fillStyle = '#f0a0c0', x.beginPath(), x.arc(a, b, r, Math.PI, 0), x.fill();
    for (let i = 0; i < 4; i++) line(x, [0, 1, 2, 3].map((j) => [a - r * 0.75 + i * r * 0.5 + (j % 2) * r * 0.16, b + j * r * 0.34]), '#f0a0c0', r * 0.12);
    oval(x, a - r * 0.3, b - r * 0.35, r * 0.1, r * 0.1, '#2f4a4c'), oval(x, a + r * 0.3, b - r * 0.35, r * 0.1, r * 0.1, '#2f4a4c');
    word(x, 'Swim where I can see you', W * 0.37, H * 0.87, H * 0.05, BUTTER, { max: W * 0.6 });
  } },
  // the waves of today, in chalk and without a word: how high in the morning, at noon, in the evening; where the wind comes from; when the water is low
  waves: { w: 1.2, h: 1.12, k: 220, draw(x, W, H) {
    fill(x, W, H, '#2f4058');
    const curve = (f, c, l, a = 0, b = 1) => line(x, Array.from({ length: 41 }, (_, i) => { const t = a + ((b - a) * i) / 40; return [W * t, H * f(t)]; }), c, H * l);
    // one large wave that rolls over, somebody on it
    poly(x, [...Array.from({ length: 25 }, (_, i) => [W * (0.06 + 0.42 * (i / 24)), H * (0.5 - 0.3 * Math.sin((i / 24) * Math.PI * 0.62) ** 2)]), ...Array.from({ length: 13 }, (_, i) => { const a = -1.15 + (i / 12) * 3.6; return [W * (0.56 + 0.085 * Math.cos(a)), H * (0.33 + 0.12 * Math.sin(a))]; }), [W * 0.5, H * 0.5]], '#4fa3b8');
    line(x, Array.from({ length: 22 }, (_, i) => { const a = -2.3 + (i / 21) * 4.6; return [W * (0.56 + 0.095 * Math.cos(a)), H * (0.33 + 0.135 * Math.sin(a))]; }), CREAM, H * 0.022);
    line(x, [[W * 0.24, H * 0.27], [W * 0.38, H * 0.21]], BUTTER, H * 0.028);
    line(x, [[W * 0.295, H * 0.235], [W * 0.3, H * 0.17], [W * 0.325, H * 0.115]], CREAM, H * 0.022), oval(x, W * 0.335, H * 0.085, H * 0.024, H * 0.024, CREAM);
    line(x, [[W * 0.26, H * 0.15], [W * 0.318, H * 0.13], [W * 0.375, H * 0.12]], CREAM, H * 0.015);
    // the sun, and the wind with its cheeks full
    oval(x, W * 0.86, H * 0.14, H * 0.07, H * 0.07, BUTTER);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; line(x, [[W * 0.86 + Math.cos(a) * H * 0.095, H * 0.14 + Math.sin(a) * H * 0.095], [W * 0.86 + Math.cos(a) * H * 0.125, H * 0.14 + Math.sin(a) * H * 0.125]], BUTTER, H * 0.012); }
    for (let i = 0; i < 3; i++) curve((t) => 0.33 + i * 0.045 + 0.012 * Math.sin(t * 40), '#a9d3e0', 0.011, 0.76 + i * 0.02, 0.95 - i * 0.03);
    // three times of the day: small, large, small. A hand high, a child high
    [[0.18, 0.05, '#ffb48a'], [0.5, 0.1, '#7fd0e6'], [0.82, 0.065, '#b9a5e8']].forEach(([a, h, c]) => {
      for (let j = 0; j < 3; j++) curve((t) => 0.72 - h * Math.abs(Math.sin((t - a) * 24 + j * 0.12)) + j * 0.03, j ? tone2(c, j) : CREAM, 0.012, a - 0.125, a + 0.125);
    });
    // high water, low water
    line(x, [[W * 0.05, H * 0.8], [W * 0.95, H * 0.8]], '#5f7890', H * 0.007);
    curve((t) => 0.88 + 0.05 * Math.sin(t * 11), TEAL, 0.03, 0.05, 0.95), curve((t) => 0.875 + 0.05 * Math.sin(t * 11), '#bfe6de', 0.01, 0.05, 0.95);
  } },
  ...Object.fromEntries([['Water', CREAM], ['Tower 11', CREAM], ['Lunch', INK], ['Boats', CREAM]].map(([t, c]) => ['arm ' + t, { w: 0.74, h: 0.18, k: 240, draw: (x, W, H) => word(x, t, W / 2, H / 2, H * 0.8, c, { max: W * 0.95 }) }])),
  up: { w: 1.0, h: 0.2, k: 220, draw: (x, W, H) => word(x, 'Point Dume', W / 2, H * 0.52, H * 0.8, CREAM, { max: W * 0.94 }) },
  mind: { w: 0.66, h: 0.2, k: 240, draw(x, W, H) {
    word(x, 'Stay on the trail', W / 2, H * 0.52, H * 0.44, INK, { max: W * 0.92 });
  } },
  nest: { w: 0.62, h: 0.42, k: 240, draw(x, W, H) {
    fill(x, W, H, CREAM);
    word(x, 'Quiet, please', W / 2, H * 0.26, H * 0.24, TEAL, { max: W * 0.88 });
    word(x, 'Three eggs live here', W / 2, H * 0.52, H * 0.14, INK, { max: W * 0.88 });
    for (let i = 0; i < 3; i++) oval(x, W * (0.4 + i * 0.1), H * 0.79, H * 0.07, H * 0.095, BUTTER);
  } },
  coast: { w: 1.15, h: 1.1, k: 240, draw(x, W, H) {
    plate(x, W, H, CREAM, 0.05, TEAL);
    word(x, 'Pacific Coast Hwy', W / 2, H * 0.14, H * 0.15, TEAL, { max: W * 0.8 });
    // the shore, the road along it, a dot for each stop
    poly(x, [[W * 0.06, H * 0.95], [W * 0.06, H * 0.62], [W * 0.3, H * 0.5], [W * 0.5, H * 0.62], [W * 0.74, H * 0.46], [W * 0.94, H * 0.4], [W * 0.94, H * 0.95]], '#f2cf98');
    line(x, [[W * 0.1, H * 0.78], [W * 0.34, H * 0.68], [W * 0.54, H * 0.76], [W * 0.78, H * 0.6], [W * 0.92, H * 0.56]], RED, H * 0.03);
    for (const [a, b] of [[0.14, 0.765], [0.34, 0.68], [0.54, 0.76], [0.78, 0.6]]) oval(x, W * a, H * b, H * 0.035, H * 0.035, CREAM), oval(x, W * a, H * b, H * 0.02, H * 0.02, INK);
    border(x, W, H, TEAL, W * 0.012);
  } },
}; // prettier-ignore
export const sign = signer(SIGNS);
