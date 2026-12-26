// Every word on the mountain. The jokes are the ranger's: small boards, painted in winter.
import { word, oval, poly, line, fill, plate, border, PIC } from '../kit/signs.js';
import { signer } from '../kit/draw.js';
const INK = '#3a2a44', CREAM = '#fff3da', WOOD = '#8a5638', DARK = '#5f3a30', PINE = '#2f6656', RED = '#d9402f', GOLD = '#f2b33d', SKY = '#3f86c8', VIOLET = '#6a4fcf', // prettier-ignore
  /** a plank with routed letters filled in cream */
  plank = (x, W, H, c = WOOD) => { fill(x, W, H, c); x.globalAlpha = 0.25; for (let i = 0; i < 5; i++) line(x, [[0, H * (0.14 + i * 0.19)], [W * 0.4, H * (0.11 + i * 0.19)], [W, H * (0.15 + i * 0.185)]], DARK, H * 0.018); x.globalAlpha = 1; }, // prettier-ignore
  /** a board that points somewhere, far: written small behind it */
  way = (t, far, d, c = WOOD) => ({ w: 1.05, h: 0.24, k: 250, draw(x, W, H) {
    const e = H * 0.5, P = [[0, 0], [W - e, 0], [W, H / 2], [W - e, H], [0, H]];
    poly(x, d > 0 ? P : P.map(([a, b]) => [W - a, b]), c);
    word(x, t, W * (d > 0 ? 0.06 : 0.13), H * 0.52, H * 0.54, CREAM, { align: 'left', max: W * 0.52 });
    if (far) word(x, far, W * (d > 0 ? 0.86 : 0.94), H * 0.54, H * 0.32, GOLD, { align: 'right', max: W * 0.26 });
  } }), // prettier-ignore
  /** the long back of the mountain, as everybody here can draw it */
  BACK = [[0, 0.86], [0.07, 0.66], [0.13, 0.7], [0.22, 0.44], [0.27, 0.5], [0.34, 0.3], [0.39, 0.36], [0.45, 0.14], [0.49, 0.2], [0.54, 0.16], [0.6, 0.34], [0.65, 0.28], [0.7, 0.42], [0.77, 0.38], [0.84, 0.6], [0.91, 0.58], [1, 0.84]], // prettier-ignore
  back = (x, a, b, w, h, c, snow) => { poly(x, [[a, b + h], ...BACK.map(([u, v]) => [a + u * w, b + v * h]), [a + w, b + h]], c); if (snow) for (const [u, v, s] of [[0.36, 0.5, 0.12], [0.5, 0.42, 0.16], [0.62, 0.56, 0.1]]) poly(x, [[a + u * w, b + v * h], [a + (u + s * 0.4) * w, b + (v + 0.05) * h], [a + (u + s) * w, b + (v + 0.3) * h], [a + (u + s * 0.4) * w, b + (v + 0.26) * h]], snow); }, // prettier-ignore
  bloom = (x, k, a, b, s) => {
    line(x, [[a, b + s], [a, b]], '#6f8f45', s * 0.09);
    if (k === 0) for (const [i, c] of [[-0.3, '#ff7a3a'], [0.3, '#ff9a4a'], [0, RED]]) poly(x, [[a + i * s * 0.3 - s * 0.14, b + s * 0.3], [a + i * s * 1.1, b - s * 0.42], [a + i * s * 0.3 + s * 0.14, b + s * 0.3]], c); // prettier-ignore
    if (k === 1) for (let i = 0; i < 6; i++) oval(x, a, b + s * (0.42 - i * 0.17), s * (0.26 - i * 0.035), s * 0.1, i > 3 ? '#b9a5f5' : VIOLET); // prettier-ignore
    if (k === 2) for (let i = 0; i < 10; i++) { const t = (i / 10) * 6.283; oval(x, a + Math.cos(t) * s * 0.26, b + Math.sin(t) * s * 0.26, s * 0.17, s * 0.09, i % 2 ? '#8f9df2' : '#ffffff', t); } // prettier-ignore
    if (k === 3) for (const [i, j] of [[-0.28, 0], [0.04, -0.16], [0.32, 0.08]]) oval(x, a + i * s, b + j * s, s * 0.13, s * 0.2, '#4a78e8'); // prettier-ignore
    if (k === 4) for (let i = 0; i < 9; i++) { const t = (i / 9) * 6.283; oval(x, a + Math.cos(t) * s * 0.26, b + Math.sin(t) * s * 0.26, s * 0.17, s * 0.085, GOLD, t); } // prettier-ignore
    if (k === 2 || k === 4) oval(x, a, b, s * 0.13, s * 0.13, k === 4 ? '#8a4a2c' : GOLD);
  };
export { back, BACK };
export const SIGNS = {
  head: { w: 2.5, h: 0.5, k: 220, draw(x, W, H) {
    plank(x, W, H, DARK);
    word(x, 'Mount Timpanogos', W / 2, H * 0.52, H * 0.56, CREAM, { max: W * 0.9, side: '#3f2430' });
  } },
  map: { w: 1.5, h: 0.92, k: 240, draw(x, W, H) {
    fill(x, W, H, '#f6e6c4');
    back(x, W * 0.02, H * 0.04, W * 0.96, H * 0.5, '#c9b3a6', '#fff8f0');
    poly(x, [[0, H * 0.54], [W * 0.4, H * 0.46], [W, H * 0.58], [W, H], [0, H]], '#a9bf6a');
    poly(x, [[W * 0.5, H * 0.76], [W * 0.8, H * 0.66], [W, H * 0.72], [W, H], [W * 0.5, H]], '#7fa05a');
    oval(x, W * 0.38, H * 0.6, W * 0.075, H * 0.06, '#2fa39a');
    const T = [[0.9, 0.9], [0.76, 0.82], [0.7, 0.7], [0.58, 0.72], [0.6, 0.86], [0.46, 0.84], [0.44, 0.68], [0.5, 0.56], [0.36, 0.48], [0.22, 0.4], [0.3, 0.27], [0.45, 0.13]].map(([a, b]) => [a * W, b * H]);
    x.setLineDash([H * 0.035, H * 0.025]);
    line(x, T, RED, H * 0.022);
    x.setLineDash([]);
    oval(x, W * 0.45, H * 0.12, H * 0.032, H * 0.032, GOLD);
    PIC.top(x, W * 0.27, H * 0.63, H * 0.13, RED, CREAM);
    poly(x, [[W * 0.84, H * 0.96], [W * 0.88, H * 0.84], [W * 0.92, H * 0.96]], '#f07a3a');
    word(x, 'Aspen Grove', W * 0.7, H * 0.95, H * 0.055, INK, { max: W * 0.24, align: 'right' });
    word(x, 'Emerald Lake', W * 0.39, H * 0.68, H * 0.062, INK, { max: W * 0.27 });
    word(x, 'Summit', W * 0.58, H * 0.105, H * 0.067, INK, { max: W * 0.22 });
    word(x, 'Snowfield slalom', W * 0.17, H * 0.79, H * 0.06, INK, { max: W * 0.26 });
    border(x, W, H, DARK, W * 0.018);
  } },
  rules: { w: 0.62, h: 0.86, k: 240, draw(x, W, H) {
    fill(x, W, H, PINE);
    border(x, W, H, CREAM, W * 0.02);
    ['Pick no flowers.', 'Feed no goats.', 'Wave at everybody.', 'Sing if you like.'].forEach((t, i) => word(x, t, W / 2, H * (0.17 + i * 0.155), H * 0.085, CREAM, { max: W * 0.84 }));
    PIC.top(x, W / 2, H * 0.74, H * 0.24, GOLD, CREAM);
  } },
  stand: { w: 2.1, h: 0.46, k: 230, draw(x, W, H) {
    plate(x, W, H, RED, 0.16, CREAM, 0.06);
    PIC.top(x, W * 0.11, H * 0.44, H * 0.62, GOLD, CREAM);
    word(x, 'Camp Stand', W * 0.56, H * 0.52, H * 0.6, CREAM, { max: W * 0.74 });
  } },
  cocoa: { w: 0.5, h: 0.6, k: 240, draw(x, W, H) {
    plate(x, W, H, CREAM, 0.12, RED, 0.04);
    x.fillStyle = SKY;
    x.fillRect(W * 0.3, H * 0.26, W * 0.34, H * 0.32);
    oval(x, W * 0.47, H * 0.26, W * 0.17, H * 0.045, '#7a4430');
    x.lineWidth = W * 0.05; x.strokeStyle = SKY; x.beginPath(); x.arc(W * 0.67, H * 0.41, W * 0.07, -1.5, 1.5); x.stroke();
    for (const a of [0.4, 0.52]) oval(x, W * a, H * 0.235, W * 0.05, H * 0.035, '#ffffff');
    word(x, 'Cocoa', W / 2, H * 0.77, H * 0.2, RED, { max: W * 0.8 });
  } },
  food: { w: 0.86, h: 0.36, k: 250, draw(x, W, H) {
    plate(x, W, H, GOLD, 0.14, INK, 0.05);
    const a = W * 0.17, b = H * 0.52, s = H * 0.3;
    for (const q of [-1, 1]) oval(x, a + q * s * 0.72, b - s * 0.66, s * 0.34, s * 0.34, DARK);
    oval(x, a, b, s, s * 0.92, DARK); oval(x, a, b + s * 0.34, s * 0.5, s * 0.38, '#e0b184'); oval(x, a, b + s * 0.14, s * 0.18, s * 0.12, INK);
    for (const q of [-1, 1]) oval(x, a + q * s * 0.38, b - s * 0.18, s * 0.1, s * 0.12, CREAM);
    word(x, 'Your food goes', W * 0.64, H * 0.33, H * 0.22, INK, { max: W * 0.6 });
    word(x, 'in here. Thanks!', W * 0.64, H * 0.66, H * 0.22, INK, { max: W * 0.6 });
  } },
  ranger: { w: 1.0, h: 0.3, k: 240, draw(x, W, H) {
    plate(x, W, H, PINE, 0.2, GOLD, 0.06);
    word(x, 'Ranger', W / 2, H * 0.52, H * 0.58, CREAM, { max: W * 0.8 });
  } },
  marsh: { w: 0.8, h: 0.3, k: 240, draw(x, W, H) {
    plank(x, W, H);
    word(x, 'Golden,', W / 2, H * 0.3, H * 0.34, GOLD, { max: W * 0.84 });
    word(x, 'not black', W / 2, H * 0.69, H * 0.34, CREAM, { max: W * 0.84 });
  } },
  'to-lake': way('Emerald Lake', '', -1),
  'to-summit': way('Summit', 'yes, up', -1, RED),
  'to-camp': way('Camp', 'down', 1, PINE),
  'to-lake2': way('Lake', '', -1),
  'to-top': way('Summit', '', -1, RED),
  'to-top2': way('Summit', 'nearly', 1, RED),
  lake: { w: 1.3, h: 0.36, k: 240, draw(x, W, H) {
    plank(x, W, H, '#1f7f80');
    word(x, 'Emerald Lake', W / 2, H * 0.52, H * 0.54, CREAM, { max: W * 0.86 });
  } },
  cold: { w: 0.66, h: 0.26, k: 240, draw(x, W, H) {
    plank(x, W, H);
    word(x, 'Cold. We asked.', W / 2, H * 0.52, H * 0.4, CREAM, { max: W * 0.86 });
  } },
  hut: { w: 1.2, h: 0.28, k: 240, draw(x, W, H) {
    plank(x, W, H, DARK);
    word(x, 'Open for everybody', W / 2, H * 0.52, H * 0.46, CREAM, { max: W * 0.88 });
  } },
  goats: { w: 0.96, h: 0.44, k: 240, draw(x, W, H) {
    plate(x, W, H, GOLD, 0.12, INK, 0.05);
    const a = W * 0.2, b = H * 0.52, s = H * 0.3;
    oval(x, a, b, s * 0.95, s * 0.55, '#ffffff'); oval(x, a + s * 0.95, b - s * 0.5, s * 0.36, s * 0.3, '#ffffff', 0.4);
    for (const q of [-0.6, -0.3, 0.35, 0.62]) line(x, [[a + q * s, b + s * 0.3], [a + q * s, b + s * 1.05]], '#ffffff', s * 0.17);
    for (const q of [0.78, 0.95]) line(x, [[a + q * s, b - s * 0.72], [a + (q - 0.12) * s, b - s * 1.2]], INK, s * 0.1);
    poly(x, [[a + s * 1.0, b - s * 0.28], [a + s * 1.2, b - s * 0.25], [a + s * 1.06, b + s * 0.12]], '#ffffff');
    word(x, 'Goats have', W * 0.66, H * 0.35, H * 0.21, INK, { max: W * 0.56 });
    word(x, 'right of way', W * 0.66, H * 0.64, H * 0.21, INK, { max: W * 0.56 });
  } },
  snow: { w: 0.98, h: 0.42, k: 240, draw(x, W, H) {
    plate(x, W, H, SKY, 0.14, CREAM, 0.05);
    word(x, 'Snowfield slalom', W / 2, H * 0.33, H * 0.24, CREAM, { max: W * 0.86 });
    word(x, '7 of 8 gates in 13 seconds', W / 2, H * 0.68, H * 0.17, '#ffe9a8', { max: W * 0.86 });
  } },
  kinds: { w: 1.3, h: 0.62, k: 240, draw(x, W, H) {
    fill(x, W, H, CREAM);
    border(x, W, H, WOOD, W * 0.02);
    ['Paintbrush', 'Lupine', 'Columbine', 'Bluebell', 'Sunflower'].forEach((t, i) => { bloom(x, i, W * (0.12 + i * 0.19), H * 0.32, H * 0.3); word(x, t, W * (0.12 + i * 0.19), H * 0.75, H * 0.1, INK, { max: W * 0.17 }); });
    word(x, 'Who found all five?', W / 2, H * 0.9, H * 0.075, RED, { max: W * 0.6 });
  } },
  height: { w: 1.25, h: 0.5, k: 240, draw(x, W, H) {
    plank(x, W, H, PINE);
    word(x, 'Summit', W / 2, H * 0.32, H * 0.36, CREAM, { max: W * 0.8 });
    word(x, '11,752 ft', W / 2, H * 0.7, H * 0.22, GOLD, { max: W * 0.82 });
  } },
  book: { w: 0.62, h: 0.24, k: 250, draw(x, W, H) {
    plate(x, W, H, CREAM, 0.16, RED, 0.06);
    word(x, 'Sign the book', W / 2, H * 0.52, H * 0.42, RED, { max: W * 0.82 });
  } },
  jump: { w: 0.62, h: 0.26, k: 250, draw(x, W, H) {
    plank(x, W, H, SKY);
    word(x, 'Deep enough', W / 2, H * 0.52, H * 0.44, CREAM, { max: W * 0.84 });
  } },
  behind: { w: 0.74, h: 0.24, k: 250, draw(x, W, H) {
    plank(x, W, H);
    word(x, 'Behind the water', W / 2, H * 0.52, H * 0.42, CREAM, { max: W * 0.86 });
  } },
  /** what people have scratched into the shelter's paint */
  marks: { w: 0.9, h: 0.5, k: 240, draw(x, W, H) {
    const c = '#6d7690';
    word(x, 'M + J', W * 0.22, H * 0.3, H * 0.17, c, { roll: -0.1 });
    word(x, 'We made it!', W * 0.62, H * 0.24, H * 0.15, RED, { roll: 0.05 });
    word(x, '9 times', W * 0.3, H * 0.66, H * 0.15, SKY, { roll: 0.07 });
    word(x, 'my legs', W * 0.72, H * 0.62, H * 0.13, c, { roll: -0.06 });
    PIC.top(x, W * 0.55, H * 0.8, H * 0.24, GOLD, RED);
  } },
}; // prettier-ignore
export const sign = signer(SIGNS);
