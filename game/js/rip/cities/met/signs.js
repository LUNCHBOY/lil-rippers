// Every word in the museum. Short and plain: where a wing is, what the café sells. No name of a house, no brand.
import { word, oval, poly, line, fill, plate, border, rays, PIC, SERIF } from '../kit/signs.js';
import { signer } from '../kit/draw.js';
const CREAM = '#fff1d6',
  BUTTER = '#ffd56b',
  INK = '#1e1b45';
/** a wing's own board: its colour, its word */
const wing = (text, c, c2 = CREAM, w = 2.2) => ({ w, h: 0.5, k: 150, draw: (x, W, H) => (plate(x, W, H, c, 0.24, c2, 0.05), word(x, text, W / 2, H * 0.52, H * 0.58, c2, { max: W * 0.8, face: SERIF, weight: 700 })) }); // prettier-ignore
const list = (title, L, back, ink) => (x, W, H) => {
  fill(x, W, H, back), border(x, W, H, ink, H * 0.012);
  word(x, title, W / 2, H * 0.13, H * 0.13, BUTTER, { max: W * 0.8, face: SERIF, weight: 700 });
  L.forEach(([t, c], i) => {
    const y = H * (0.31 + (i * 0.64) / L.length);
    oval(x, W * 0.13, y, W * 0.035, W * 0.035, c), word(x, t, W * 0.22, y, H * 0.085, ink, { align: 'left', max: W * 0.7, face: SERIF, weight: 700 }); // prettier-ignore
  });
};
/** a poster: one colour, one picture, one word */
const poster = (text, back, c, draw) => ({ w: 0.8, h: 1.15, k: 190, draw: (x, W, H) => (fill(x, W, H, back), draw(x, W, H), word(x, text, W / 2, H * 0.89, H * 0.1, c, { max: W * 0.84, face: SERIF, weight: 700 })) }); // prettier-ignore
export const SIGNS = {
  egypt: wing('Egypt', '#1f5f6b', BUTTER),
  greece: wing('Greek and Roman Art', '#9c3f38', CREAM, 3.5),
  music: wing('Instruments', '#1f6b5a', BUTTER),
  knights: wing('371  ·  Arms and Armor', '#4a3768', '#ffd9a0', 3.35),
  samurai: wing('Samurai  ·  377–378', '#702033', '#ffda82', 3.5),
  kabuto: wing('Kabuto  ·  Helmets', '#1e2539', '#ffd789', 3.35),
  swords: wing('Japanese Swords', '#1e2539', '#ffd789', 3.35),
  lacing: wing('Lacquer & Silk', '#1e2539', '#ffd789', 3.35),
  armour: wing('Samurai Armor', '#1e2539', '#ffd789', 3.35),
  children: wing('Children', '#f2705a', '#fffaf0'),
  cafe: wing('Café', '#7a3a48', BUTTER, 1.8),
  shop: { w: 2.2, h: 0.5, k: 150, draw: (x, W, H) => word(x, 'Museum Shop', W / 2, H * 0.52, H * 0.66, CREAM, { max: W * 0.94, face: SERIF, weight: 700, side: '#6a1f38' }) }, // prettier-ignore
  coats: { w: 1.6, h: 0.44, k: 150, draw: (x, W, H) => word(x, 'Coats', W / 2, H * 0.52, H * 0.8, BUTTER, { max: W * 0.9, face: SERIF, weight: 700 }) }, // prettier-ignore
  ask: { w: 1.4, h: 0.4, k: 150, draw: (x, W, H) => word(x, 'Ask me', W / 2, H * 0.5, H * 0.78, CREAM, { max: W * 0.9, face: SERIF, weight: 700 }) }, // prettier-ignore
  menu: { w: 1.5, h: 1.2, k: 200, draw: list('Café', [['Tomato soup', '#e8443f'], ['Cheese toast', '#ffc24a'], ['Plum cake', '#8a5ac8'], ['Cocoa', '#b5663a'], ['Lemonade', '#ffe45e']], '#3a2140', CREAM) }, // prettier-ignore
  ways: { w: 1.1, h: 1.45, k: 200, draw: list('Where to', [['Egypt', '#3fb0b8'], ['Greek and Roman', '#e0634a'], ['Arms and Armor', '#9a7ad0'], ['Music', '#4fc08a'], ['Children', '#ffc24a']], '#24305f', CREAM) }, // prettier-ignore
  p1: poster('Blue hippo', '#ffc24a', INK, (x, W, H) => (oval(x, W * 0.45, H * 0.45, W * 0.3, W * 0.19, '#2f9fd6'), oval(x, W * 0.72, H * 0.42, W * 0.16, W * 0.12, '#2f9fd6'), oval(x, W * 0.81, H * 0.45, W * 0.1, W * 0.09, '#2f9fd6'), oval(x, W * 0.7, H * 0.37, W * 0.02, W * 0.02, INK), [0.28, 0.42, 0.54].forEach((k) => (x.fillRect(W * k, H * 0.5, W * 0.09, H * 0.16), 0)), PIC.flower(x, W * 0.42, H * 0.43, W * 0.2, '#173f7a', '#ffe9a0'))), // prettier-ignore
  p2: poster('Play it loud', '#1f6b5a', BUTTER, (x, W, H) => (rays(x, W / 2, H * 0.42, 14, '#2f8a72', W), oval(x, W / 2, H * 0.44, W * 0.3, W * 0.3, '#e8443f'), oval(x, W / 2, H * 0.44, W * 0.22, W * 0.22, CREAM), line(x, [[W * 0.2, H * 0.2], [W * 0.46, H * 0.4]], '#a8623f', W * 0.04), line(x, [[W * 0.8, H * 0.2], [W * 0.56, H * 0.4]], '#a8623f', W * 0.04))), // prettier-ignore
  p3: poster('Arms and Armor', '#4a3768', '#ffd9a0', (x, W, H) => (poly(x, [[W * 0.28, H * 0.2], [W * 0.72, H * 0.2], [W * 0.76, H * 0.5], [W * 0.5, H * 0.7], [W * 0.24, H * 0.5]], '#a9b4cc'), poly(x, [[W * 0.5, H * 0.2], [W * 0.72, H * 0.2], [W * 0.76, H * 0.5], [W * 0.5, H * 0.7]], '#7f8bb0'), x.fillStyle = INK, x.fillRect(W * 0.32, H * 0.36, W * 0.36, H * 0.04), poly(x, [[W * 0.5, H * 0.2], [W * 0.44, H * 0.08], [W * 0.66, H * 0.1]], '#e8443f'))), // prettier-ignore
  p4: poster('Old owls', '#c9563f', CREAM, (x, W, H) => (oval(x, W / 2, H * 0.44, W * 0.26, H * 0.24, '#ffe0b0'), oval(x, W * 0.4, H * 0.34, W * 0.1, W * 0.1, CREAM), oval(x, W * 0.6, H * 0.34, W * 0.1, W * 0.1, CREAM), oval(x, W * 0.41, H * 0.34, W * 0.045, W * 0.045, INK), oval(x, W * 0.59, H * 0.34, W * 0.045, W * 0.045, INK), poly(x, [[W * 0.46, H * 0.39], [W * 0.54, H * 0.39], [W * 0.5, H * 0.45]], '#e08a3a'))), // prettier-ignore
}; // prettier-ignore
export const sign = signer(SIGNS);
