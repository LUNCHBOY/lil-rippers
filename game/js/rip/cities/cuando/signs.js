// Every word on the river. English on the Zambian bank with Silozi's welcome, Portuguese on the other. All names are invented.
import { word, plate, border, fill, oval, poly, line, PLAIN } from '../kit/signs.js';
const NAVY = '#22264f',
  CREAM = '#fff1d6',
  RED = '#e2492f',
  SUN = '#ffc93f',
  TEAL = '#1f8a8f',
  CORAL = '#ff8558',
  { sin, cos, PI } = Math;
/** an animal as a stroke of a wide brush: elephant, hippo, zebra, lechwe, croc, egret */
const beast = {
  elephant(x, a, b, s, c) {
    oval(x, a, b, s * 0.34, s * 0.24, c), oval(x, a + s * 0.36, b - s * 0.06, s * 0.17, s * 0.17, c);
    for (const q of [-0.24, -0.1, 0.12, 0.25]) x.fillRect(a + s * q - s * 0.05, b, s * 0.1, s * 0.42);
    line(x, [[a + s * 0.5, b], [a + s * 0.56, b + s * 0.2], [a + s * 0.52, b + s * 0.36], [a + s * 0.6, b + s * 0.38]], c, s * 0.075);
    oval(x, a + s * 0.27, b - s * 0.06, s * 0.12, s * 0.16, CREAM), oval(x, a + s * 0.26, b - s * 0.06, s * 0.1, s * 0.14, c);
  },
  hippo(x, a, b, s, c) {
    oval(x, a, b + s * 0.08, s * 0.38, s * 0.2, c), oval(x, a + s * 0.38, b + s * 0.02, s * 0.17, s * 0.13, c), oval(x, a + s * 0.5, b + s * 0.08, s * 0.1, s * 0.1, c);
    for (const q of [-0.27, -0.12, 0.12, 0.26]) x.fillRect(a + s * q - s * 0.05, b + s * 0.1, s * 0.1, s * 0.26);
    oval(x, a + s * 0.3, b - s * 0.13, s * 0.04, s * 0.05, c);
  },
  zebra(x, a, b, s, c) {
    oval(x, a, b, s * 0.28, s * 0.14, c), poly(x, [[a + s * 0.16, b], [a + s * 0.36, b - s * 0.34], [a + s * 0.56, b - s * 0.2], [a + s * 0.42, b - s * 0.18], [a + s * 0.27, b + s * 0.08]], c);
    for (const q of [-0.22, -0.14, 0.14, 0.22]) x.fillRect(a + s * q - s * 0.025, b, s * 0.05, s * 0.4);
    for (let i = 0; i < 6; i++) line(x, [[a - s * 0.2 + i * s * 0.08, b - s * 0.12], [a - s * 0.18 + i * s * 0.08, b + s * 0.11]], CREAM, s * 0.022);
  },
  lechwe(x, a, b, s, c) {
    oval(x, a, b, s * 0.26, s * 0.12, c), poly(x, [[a + s * 0.16, b], [a + s * 0.27, b - s * 0.3], [a + s * 0.44, b - s * 0.24], [a + s * 0.33, b - s * 0.18], [a + s * 0.25, b + s * 0.07]], c);
    for (const q of [-0.22, -0.15, 0.15, 0.21]) x.fillRect(a + s * q - s * 0.018, b, s * 0.036, s * 0.4);
    line(x, [[a + s * 0.29, b - s * 0.29], [a + s * 0.2, b - s * 0.45], [a + s * 0.26, b - s * 0.6]], c, s * 0.03);
  },
  croc(x, a, b, s, c) {
    poly(x, [[a - s * 0.6, b + s * 0.1], [a - s * 0.2, b - s * 0.06], [a + s * 0.2, b - s * 0.08], [a + s * 0.6, b + s * 0.04], [a + s * 0.58, b + s * 0.1], [a + s * 0.2, b + s * 0.13], [a - s * 0.2, b + s * 0.14]], c);
    for (let i = 0; i < 7; i++) poly(x, [[a - s * 0.4 + i * s * 0.09, b], [a - s * 0.36 + i * s * 0.09, b - s * 0.1], [a - s * 0.31 + i * s * 0.09, b]], c);
    for (const q of [-0.2, 0.2]) line(x, [[a + s * q, b + s * 0.08], [a + s * q - s * 0.05, b + s * 0.2]], c, s * 0.05);
  },
  egret(x, a, b, s, c) {
    oval(x, a, b, s * 0.17, s * 0.09, c, -0.3), line(x, [[a + s * 0.12, b - s * 0.05], [a + s * 0.2, b - s * 0.2], [a + s * 0.12, b - s * 0.32], [a + s * 0.19, b - s * 0.42]], c, s * 0.045);
    line(x, [[a + s * 0.19, b - s * 0.42], [a + s * 0.36, b - s * 0.4]], SUN, s * 0.03), line(x, [[a, b], [a - s * 0.02, b + s * 0.38]], c, s * 0.02), line(x, [[a + s * 0.05, b], [a + s * 0.05, b + s * 0.38]], c, s * 0.02);
  },
}; // prettier-ignore
const river = (x, W, H, a, w, c) => line(x, Array.from({ length: 30 }, (_, i) => [W * (a + 0.05 * sin(i * 0.33) + 0.02 * sin(i * 0.8)), (H * i) / 29]), c, w); // prettier-ignore
const map = (x, W, H, big) => {
  fill(x, W, H, '#f3e0b6');
  // Angola to the left, Zambia to the right
  poly(x, [[0, 0], [W * 0.45, 0], [W * 0.5, H * 0.5], [W * 0.44, H], [0, H]], '#e6cf92');
  for (const [a, b, r, q] of [[0.14, 0.3, 0.1, 0.07], [0.24, 0.72, 0.13, 0.08], [0.78, 0.25, 0.1, 0.08], [0.72, 0.8, 0.12, 0.07]]) oval(x, W * a, H * b, W * r, H * q, '#b9b85f');
  river(x, W, H, 0.46, H * 0.15, '#a9d3c4'), river(x, W, H, 0.46, H * 0.09, TEAL), river(x, W, H, 0.42, H * 0.02, '#5fb0a8');
  for (const [k, a, b, s] of [['elephant', 0.2, 0.2, 0.2], ['hippo', 0.38, 0.62, 0.15], ['zebra', 0.14, 0.52, 0.17], ['lechwe', 0.27, 0.86, 0.15]]) (x.fillStyle = '#7a5150'), beast[k](x, W * a, H * b, H * s, '#7a5150');
  // the way over, dashed, and a cross for the camp
  for (let i = 0; i < 7; i++) line(x, [[W * (0.34 + i * 0.05), H * (0.42 - 0.03 * sin(i))], [W * (0.36 + i * 0.05), H * (0.42 - 0.03 * sin(i + 0.5))]], RED, H * 0.022);
  for (const s of [-1, 1]) line(x, [[W * 0.72 - H * 0.05, H * (0.42 - 0.05 * s)], [W * 0.72 + H * 0.05, H * (0.42 + 0.05 * s)]], RED, H * 0.026);
  if (big) word(x, 'ANGOLA', W * 0.17, H * 0.94, H * 0.075, '#9a7040', { face: PLAIN, weight: 700, space: 0.2 }), word(x, 'ZAMBIA', W * 0.82, H * 0.94, H * 0.075, '#9a7040', { face: PLAIN, weight: 700, space: 0.2 });
  word(x, 'Kwando', W * 0.56, H * 0.14, H * 0.1, '#fff6e0', { edge: TEAL, rim: 0.3 });
  for (let i = 1; i < 4; i++) line(x, [[(W * i) / 4, 0], [(W * i) / 4, H]], '#ffffff55', H * 0.006);
  line(x, [[0, H / 2], [W, H / 2]], '#ffffff55', H * 0.006);
}; // prettier-ignore
const tally = (x, a, b, n, s, c) => {
  for (let i = 0; i < n; i++) i % 5 === 4 ? line(x, [[a + (i - 4) * s * 0.2 - s * 0.1, b + s * 0.4], [a + (i - 1) * s * 0.2 + s * 0.1, b - s * 0.4]], c, s * 0.09) : line(x, [[a + i * s * 0.2, b - s * 0.42], [a + i * s * 0.2, b + s * 0.42]], c, s * 0.09); // prettier-ignore
};
const named = (t, c, c2 = NAVY) => ({ w: 0.74, h: 0.12, k: 260, draw: (x, W, H) => word(x, t, W / 2, H * 0.52, H * 0.92, c, { max: W * 0.94, edge: c2 === null ? 0 : undefined }) }); // prettier-ignore
export const SIGNS = {
  welcome: { w: 2.0, h: 0.62, k: 220, draw(x, W, H) {
    plate(x, W, H, SUN, 0.14, RED, 0.06);
    word(x, 'Mu amuhezwi', W * 0.5, H * 0.37, H * 0.46, RED, { max: W * 0.8, side: '#a8323a', fat: 0.04 });
    word(x, 'Welcome to the river', W * 0.5, H * 0.79, H * 0.17, NAVY, { max: W * 0.74 });
  } },
  today: { w: 1.25, h: 0.6, k: 230, draw(x, W, H) {
    plate(x, W, H, NAVY, 0.08, '#8f6248', 0.05);
    word(x, 'Today', W * 0.27, H * 0.3, H * 0.26, SUN, { max: W * 0.4 });
    word(x, 'bream & buhobe', W * 0.5, H * 0.58, H * 0.17, CREAM, { max: W * 0.86 });
    word(x, 'more tomorrow', W * 0.5, H * 0.81, H * 0.13, CORAL, { max: W * 0.7 });
    oval(x, W * 0.74, H * 0.28, H * 0.17, H * 0.09, CORAL), poly(x, [[W * 0.67, H * 0.28], [W * 0.59, H * 0.17], [W * 0.59, H * 0.39]], CORAL), oval(x, W * 0.785, H * 0.26, H * 0.018, H * 0.018, NAVY);
  } },
  meal: { w: 0.42, h: 0.16, k: 220, draw: (x, W, H) => word(x, 'maize', W / 2, H / 2, H * 0.8, RED, { max: W * 0.9 }) },
  map: { w: 1.54, h: 0.86, k: 230, draw: (x, W, H) => map(x, W, H, 1) },
  map2: { w: 1.3, h: 0.72, k: 170, draw: (x, W, H) => (map(x, W, H), border(x, W, H, '#8f6248', H * 0.04)) },
  count: { w: 0.95, h: 1.05, k: 230, draw(x, W, H) {
    fill(x, W, H, '#28404a');
    border(x, W, H, '#8f6248', H * 0.022);
    word(x, 'Who came to drink', W * 0.5, H * 0.11, H * 0.082, SUN, { max: W * 0.84 });
    [['elephant', 11], ['hippo', 7], ['zebra', 9], ['lechwe', 14], ['croc', 1]].forEach(([k, n], i) => {
      const y = H * (0.265 + i * 0.137);
      x.fillStyle = CREAM;
      beast[k](x, W * 0.2, y - H * 0.012, H * 0.115, CREAM), (tally(x, W * 0.4, y, n, H * 0.1, i % 2 ? CORAL : CREAM));
    });
    word(x, 'and one goat', W * 0.62, H * 0.935, H * 0.06, CORAL, { max: W * 0.6 });
  } },
  hush: { w: 0.8, h: 0.46, k: 230, draw(x, W, H) {
    plate(x, W, H, CREAM, 0.1, TEAL, 0.06);
    word(x, 'Whisper.', W * 0.5, H * 0.35, H * 0.34, TEAL, { max: W * 0.8 });
    word(x, 'They hear with their feet', W * 0.5, H * 0.74, H * 0.13, NAVY, { max: W * 0.84 });
  } },
  stand: { w: 1.75, h: 0.4, k: 230, draw(x, W, H) {
    plate(x, W, H, NAVY, 0.2, SUN, 0.07);
    word(x, 'Thorn & Paddle', W * 0.5, H * 0.52, H * 0.6, SUN, { max: W * 0.86, side: '#a8323a', fat: 0.03 });
  } },
  yard: { w: 1.5, h: 0.5, k: 230, draw(x, W, H) {
    plate(x, W, H, SUN, 0.1, CORAL, 0.06);
    word(x, 'Mubita Boats', W * 0.5, H * 0.4, H * 0.42, NAVY, { max: W * 0.86 });
    word(x, 'they always come back', W * 0.5, H * 0.79, H * 0.16, RED, { max: W * 0.7 });
  } },
  zambia: { w: 1.5, h: 0.72, k: 220, draw(x, W, H) {
    plate(x, W, H, TEAL, 0.08, CREAM, 0.05);
    word(x, 'ZAMBIA', W * 0.5, H * 0.3, H * 0.4, CREAM, { max: W * 0.8, side: '#125a64', fat: 0.03 });
    word(x, 'Hippos have right of way', W * 0.5, H * 0.66, H * 0.13, SUN, { max: W * 0.86 });
    word(x, 'Angola is that way, 24 paddle strokes', W * 0.5, H * 0.84, H * 0.09, CREAM, { max: W * 0.86, face: PLAIN, weight: 700 });
  } },
  angola: { w: 1.5, h: 0.72, k: 220, draw(x, W, H) {
    plate(x, W, H, RED, 0.08, SUN, 0.05);
    word(x, 'ANGOLA', W * 0.5, H * 0.3, H * 0.4, SUN, { max: W * 0.8, side: '#8f2634', fat: 0.03 });
    word(x, 'Bem-vindos', W * 0.5, H * 0.67, H * 0.19, CREAM, { max: W * 0.8 });
    word(x, 'Os hipopótamos passam primeiro', W * 0.5, H * 0.86, H * 0.09, CREAM, { max: W * 0.86, face: PLAIN, weight: 700 });
  } },
  cantina: { w: 2.0, h: 0.36, k: 230, draw(x, W, H) {
    fill(x, W, H, SUN);
    word(x, 'Cantina da Luzia', W * 0.5, H * 0.53, H * 0.74, RED, { max: W * 0.9, side: '#a8323a', fat: 0.03 });
  } },
  hoje: { w: 0.46, h: 0.7, k: 250, draw(x, W, H) {
    plate(x, W, H, NAVY, 0.06, '#8f6248', 0.03);
    word(x, 'Hoje', W * 0.5, H * 0.17, H * 0.17, SUN, { max: W * 0.8 });
    ['peixe', 'funge', 'manga', 'sombra'].forEach((t, i) => word(x, t, W * 0.5, H * (0.38 + i * 0.16), H * 0.115, i > 2 ? CORAL : CREAM, { max: W * 0.8 }));
  } },
  plate: { w: 0.5, h: 0.14, k: 240, draw: (x, W, H) => (plate(x, W, H, SUN, 0.2, NAVY, 0.08), word(x, 'SLOW 1', W / 2, H * 0.53, H * 0.72, NAVY, { max: W * 0.86, face: PLAIN, weight: 700 })) },
  // on the painted house: two cranes that dance, a sun, the river
  cranes: { w: 1.3, h: 0.95, k: 180, draw(x, W, H) {
    oval(x, W * 0.5, H * 0.3, H * 0.17, H * 0.17, RED);
    for (let i = 0; i < 9; i++) { const a = PI + (i / 8) * PI; line(x, [[W * 0.5 + cos(a) * H * 0.21, H * 0.3 + sin(a) * H * 0.21], [W * 0.5 + cos(a) * H * 0.28, H * 0.3 + sin(a) * H * 0.28]], SUN, H * 0.028); }
    for (const s of [-1, 1]) {
      const a = W * (0.5 + s * 0.3), q = (u, v) => [a - s * u * H, v * H];
      line(x, [q(0.0, 0.55), q(0.1, 0.36), q(0.05, 0.22), q(0.1, 0.15)], NAVY, H * 0.045), line(x, [q(0.1, 0.15), q(0.22, 0.17)], RED, H * 0.03);
      poly(x, [q(0.1, 0.5), q(-0.04, 0.44), q(-0.3, 0.42), q(-0.2, 0.6), q(0.0, 0.66)], NAVY), poly(x, [q(-0.02, 0.5), q(-0.24, 0.47), q(-0.14, 0.59)], CREAM);
      line(x, [q(-0.02, 0.62), q(0.0, 0.88)], NAVY, H * 0.02), line(x, [q(-0.08, 0.62), q(-0.13, 0.74), q(-0.04, 0.78)], NAVY, H * 0.02);
      for (const k of [-1, 0, 1]) line(x, [q(0.06, 0.13), q(0.03 + k * 0.035, 0.05)], SUN, H * 0.018);
    }
    for (let j = 0; j < 2; j++) line(x, Array.from({ length: 40 }, (_, i) => [(W * i) / 39, H * (0.9 + j * 0.055 + 0.018 * sin(i * 0.8 + j))]), j ? TEAL : '#7fd0b4', H * 0.03);
  } },
  slowly: named('Slowly', CREAM), devagar: named('Devagar', SUN), lumela: named('Lumela', RED), bomdia: named('Bom Dia', CREAM), patience: named('Patience', NAVY),
}; // prettier-ignore
export { beast };
