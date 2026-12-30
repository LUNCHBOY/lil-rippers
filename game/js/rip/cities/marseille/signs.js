// Every word of the old port, as it is written there today. No shop of these exists.
//   Hôtel de ville town hall · Accastillage ship chandler's · Cordages voiles peinture ropes, sails, paint · Presse newspapers · Toupies tops
//   Pièces et réparations parts and repairs · Poissons du jour fish of the day · Quai de la Fraternité market quay · La Criée theatre in the old fish hall
//   Boulangerie bakery · Navettes the boat-shaped biscuits of Marseille · Panisses fried chickpea cakes · Voilerie sail loft · Plongée diving
//   Thé à la menthe mint tea · Fleurs flowers · Ferry-boat the little ferry, called so by everybody · Montée stair street · Baignade interdite no swimming
//   Savon de Marseille soap of Marseille · Les Calanques the white cliffs behind the town · Pain chaud hot bread · Fait maison home made · Bibliothèque library
import { word, bow, oval, poly, line, fill, plate, border, PIC, SERIF } from '../kit/signs.js';
import { signer } from '../kit/draw.js';
const INK = '#1f2a5c',
  CREAM = '#fff4dd',
  RED = '#e0442f',
  BLUE = '#2467c9',
  DEEP = '#1c4a94',
  BUTTER = '#ffd060',
  TEAL = '#1f8f8a',
  PINK = '#e8628a',
  { sin, cos, PI } = Math;
/** a fish from the side, looking left. s: its length */
const fish = (x, a, b, s, c, c2 = CREAM, o = {}) => {
  const h = s * (o.fat || 0.3);
  x.save();
  x.translate(a, b);
  if (o.flip) x.scale(-1, 1);
  x.rotate(o.roll || 0);
  poly(x, [[s * 0.28, 0], [s * 0.5, -h * 0.62], [s * 0.44, 0], [s * 0.5, h * 0.62]], o.fin || c); // prettier-ignore
  poly(
    x,
    [
      [-s * 0.14, -h * 0.4],
      [s * 0.02, -h * 0.82],
      [s * 0.18, -h * 0.3],
    ],
    o.fin || c,
  );
  x.fillStyle = c;
  x.beginPath();
  x.moveTo(-s * 0.5, 0);
  x.quadraticCurveTo(-s * 0.16, -h * 1.0, s * 0.34, 0);
  x.quadraticCurveTo(-s * 0.16, h * 1.0, -s * 0.5, 0);
  x.fill();
  x.fillStyle = c2;
  x.beginPath();
  x.moveTo(-s * 0.46, h * 0.1);
  x.quadraticCurveTo(-s * 0.14, h * 0.98, s * 0.3, h * 0.02);
  x.quadraticCurveTo(-s * 0.1, h * 0.3, -s * 0.46, h * 0.1);
  x.fill();
  oval(x, -s * 0.33, -h * 0.1, s * 0.04, s * 0.04, '#ffffff');
  oval(x, -s * 0.335, -h * 0.1, s * 0.022, s * 0.022, INK);
  line(x, [[-s * 0.22, -h * 0.34], [-s * 0.19, 0], [-s * 0.22, h * 0.3]], o.fin || INK, s * 0.012); // prettier-ignore
  x.restore();
};
/** prices in chalk on a slate, one line for each fish */
const slate = (title, L) => (x, W, H) => {
  plate(x, W, H, '#2a3352', 0.04, '#b9814f', 0.03);
  word(x, title, W / 2, H * 0.14, H * 0.13, BUTTER, { max: W * 0.8 });
  L.forEach(([t, p], i) => {
    const y = H * (0.32 + (i * 0.62) / L.length);
    word(x, t, W * 0.09, y, H * 0.095, CREAM, { align: 'left', max: W * 0.56 });
    word(x, p, W * 0.91, y, H * 0.095, '#9fe0d8', { align: 'right', max: W * 0.28 });
  });
};
/** the blue plate with the name of a street */
const street = (a, b) => (x, W, H) => {
  plate(x, W, H, DEEP, 0.08, CREAM, 0.05);
  border(x, W, H, DEEP, H * 0.03);
  word(x, a, W / 2, H * 0.32, H * 0.24, CREAM, { max: W * 0.8, face: SERIF, weight: 700 });
  word(x, b, W / 2, H * 0.67, H * 0.31, CREAM, { max: W * 0.86, face: SERIF, weight: 700 });
};
/** letters painted on a hull */
const name = (t, c = INK) => (x, W, H) => word(x, t, W / 2, H * 0.52, H * 0.8, c, { max: W * 0.95, face: SERIF, style: 'italic', weight: 700 }); // prettier-ignore
const waves = (x, W, y, h, c, n = 9) => {
  x.fillStyle = c;
  x.beginPath();
  x.moveTo(0, y + h * 4);
  for (let i = 0; i <= n; i++) x.quadraticCurveTo(((i - 0.5) * W) / n, y - h, (i * W) / n, y + (i % 2 ? h * 0.4 : 0));
  x.lineTo(W, y + h * 9);
  x.lineTo(0, y + h * 9);
  x.fill();
};
export const SIGNS = {
  // ---------- the town hall and the long blocks
  hotel: { w: 3.2, h: 0.32, k: 200, draw: (x, W, H) => word(x, 'HÔTEL DE VILLE', W / 2, H * 0.52, H * 0.72, '#a07f72', { max: W * 0.95, face: SERIF, weight: 700, space: 0.12 }) },
  accastillage: { w: 3.0, h: 0.56, k: 220, draw(x, W, H) {
    plate(x, W, H, INK, 0.1, BUTTER, 0.05);
    word(x, 'Accastillage', W * 0.5, H * 0.52, H * 0.56, BUTTER, { max: W * 0.86, fat: 0.03 });
  } },
  cordages: { w: 0.66, h: 0.86, k: 230, draw(x, W, H) {
    plate(x, W, H, CREAM, 0.05, INK, 0.02);
    ['Cordages', 'Voiles', 'Peinture', 'Laiton poli'].forEach((t, i) => word(x, t, W / 2, H * (0.18 + i * 0.215), H * 0.13, i % 2 ? RED : INK, { max: W * 0.82 }));
  } },
  presse: { w: 1.7, h: 0.44, k: 230, draw: (x, W, H) => word(x, 'Presse', W / 2, H * 0.52, H * 0.86, CREAM, { side: '#1b5d59', fat: 0.05, max: W * 0.9 }) },
  journal: { w: 0.62, h: 0.84, k: 230, draw(x, W, H) {
    fill(x, W, H, '#fffaf0');
    border(x, W, H, RED, W * 0.03);
    word(x, 'Grand vent', W / 2, H * 0.17, H * 0.12, INK, { max: W * 0.8 });
    word(x, 'demain', W / 2, H * 0.31, H * 0.12, INK, { max: W * 0.8 });
    poly(x, [[W * 0.2, H * 0.82], [W * 0.5, H * 0.4], [W * 0.5, H * 0.82]], BLUE), poly(x, [[W * 0.54, H * 0.82], [W * 0.54, H * 0.48], [W * 0.8, H * 0.82]], BUTTER), poly(x, [[W * 0.14, H * 0.85], [W * 0.88, H * 0.85], [W * 0.76, H * 0.94], [W * 0.26, H * 0.94]], RED);
  } },
  toupies: { w: 2.1, h: 0.52, k: 230, draw(x, W, H) {
    const K = [CREAM, BUTTER, '#9fe6dc', '#ffc0b0', CREAM, BUTTER, '#9fe6dc'], T = [...'Toupies'];
    x.font = `${H * 0.92}px "Risky Split",Risky,sans-serif`;
    const w = T.map((t) => x.measureText(t).width), k = Math.min(1, (W * 0.92) / w.reduce((a, b) => a + b, 0));
    let a = (W - w.reduce((p, q) => p + q, 0) * k) / 2;
    T.forEach((t, i) => (word(x, t, a + (w[i] * k) / 2, H * (i % 2 ? 0.47 : 0.57), H * 0.9 * k, K[i], { side: '#123a78', fat: 0.05 }), (a += w[i] * k)));
  } },
  pieces: { w: 1.0, h: 0.42, k: 230, draw(x, W, H) {
    plate(x, W, H, CREAM, 0.14, RED);
    PIC.top(x, W * 0.17, H * 0.48, H * 0.62, BLUE, BUTTER);
    word(x, 'Pièces et', W * 0.62, H * 0.32, H * 0.27, RED, { max: W * 0.6 });
    word(x, 'réparations', W * 0.62, H * 0.67, H * 0.27, RED, { max: W * 0.62 });
  } },
  grandlarge: { w: 3.4, h: 0.62, k: 200, draw: (x, W, H) => word(x, 'Le Grand Large', W / 2, H * 0.52, H * 0.84, CREAM, { side: '#7a2f42', fat: 0.05, max: W * 0.95 }) },
  ardoise: { w: 0.6, h: 0.84, k: 240, draw: slate('Midi', [['Soupe de poisson', ''], ['Aïoli', ''], ['Panisses', ''], ['Tarte au citron', '']]) },
  // ---------- the market
  magali: { w: 2.6, h: 0.56, k: 230, draw(x, W, H) {
    word(x, 'Chez Magali', W * 0.5, H * 0.52, H * 0.86, CREAM, { side: '#a02c22', fat: 0.06, max: W * 0.94 });
  } },
  poissons: { w: 1.6, h: 0.42, k: 220, draw(x, W, H) {
    plate(x, W, H, CREAM, 0.16, BLUE);
    fish(x, W * 0.15, H * 0.5, W * 0.2, RED, '#ffd9c0');
    word(x, 'Poissons du jour', W * 0.6, H * 0.52, H * 0.4, BLUE, { max: W * 0.66 });
  } },
  prix: { w: 0.52, h: 0.66, k: 260, draw: slate('Le kilo', [['Rascasse', '24 €'], ['Rouget', '26 €'], ['Daurade', '19 €'], ['Sardine', '8 €'], ['Poulpe', '16 €']]) },
  prix2: { w: 0.52, h: 0.5, k: 240, draw: slate('Ce matin', [['Loup', '27 €'], ['Merlan', '14 €'], ['Oursins', '9 €']]) },
  nuit: { w: 1.6, h: 0.38, k: 220, draw(x, W, H) {
    plate(x, W, H, INK, 0.16, '#9fe0d8', 0.05);
    word(x, 'Quai de la Fraternité', W / 2, H * 0.52, H * 0.46, CREAM, { max: W * 0.86 });
  } },
  fleurs: { w: 1.3, h: 0.4, k: 220, draw(x, W, H) {
    word(x, 'Fleurs', W / 2, H * 0.52, H * 0.86, CREAM, { side: '#1b5d59', fat: 0.05, max: W * 0.64 });
    PIC.flower(x, W * 0.09, H * 0.5, H * 0.6, PINK), PIC.flower(x, W * 0.91, H * 0.5, H * 0.6, BUTTER, RED);
  } },
  // ---------- round the water
  ferryboat: { w: 2.0, h: 0.32, k: 230, draw: (x, W, H) => word(x, 'Ferry-boat', W / 2, H * 0.52, H * 0.88, CREAM, { side: '#0f3a80', fat: 0.05, max: W * 0.94 }) },
  ligne: { w: 1.1, h: 0.62, k: 220, draw(x, W, H) {
    plate(x, W, H, BLUE, 0.1, CREAM, 0.05);
    word(x, 'Mairie', W * 0.5, H * 0.24, H * 0.25, CREAM, { max: W * 0.8 });
    word(x, 'Place aux Huiles', W * 0.5, H * 0.76, H * 0.22, CREAM, { max: W * 0.84 });
    line(x, [[W * 0.24, H * 0.5], [W * 0.76, H * 0.5]], BUTTER, H * 0.05), poly(x, [[W * 0.24, H * 0.4], [W * 0.24, H * 0.6], [W * 0.15, H * 0.5]], BUTTER), poly(x, [[W * 0.76, H * 0.4], [W * 0.76, H * 0.6], [W * 0.85, H * 0.5]], BUTTER);
  } },
  baignade: { w: 0.56, h: 0.7, k: 220, draw(x, W, H) {
    plate(x, W, H, CREAM, 0.08, INK, 0.02);
    oval(x, W / 2, H * 0.36, W * 0.34, W * 0.34, RED), oval(x, W / 2, H * 0.36, W * 0.26, W * 0.26, CREAM);
    oval(x, W * 0.6, H * 0.3, W * 0.055, W * 0.055, INK), line(x, [[W * 0.36, H * 0.38], [W * 0.52, H * 0.34], [W * 0.62, H * 0.4]], INK, W * 0.05), line(x, [[W * 0.33, H * 0.46], [W * 0.43, H * 0.44], [W * 0.54, H * 0.46], [W * 0.66, H * 0.44]], BLUE, W * 0.03);
    line(x, [[W * 0.3, H * 0.52], [W * 0.7, H * 0.2]], RED, W * 0.07);
    word(x, 'Baignade', W / 2, H * 0.74, H * 0.1, INK, { max: W * 0.8 }), word(x, 'interdite', W / 2, H * 0.87, H * 0.1, INK, { max: W * 0.8 });
  } },
  mireille: { w: 0.9, h: 0.2, k: 200, draw: name('Mireille', CREAM) },
  zou: { w: 0.5, h: 0.22, k: 200, draw: name('Zou !', CREAM) },
  esperance: { w: 1.0, h: 0.2, k: 200, draw: name('Espérance', CREAM) },
  bonnemere: { w: 1.1, h: 0.2, k: 200, draw: name('Bonne Mère', CREAM) },
  tramontane: { w: 2.2, h: 0.36, k: 200, draw: name('La Tramontane', BUTTER) },
  // ---------- the south quay
  halle: { w: 6.4, h: 0.72, k: 130, draw: (x, W, H) => word(x, 'LA CRIÉE  ·  THÉÂTRE NATIONAL', W / 2, H * 0.52, H * 0.74, DEEP, { max: W * 0.95, face: SERIF, weight: 700, space: 0.06 }) },
  voilerie: { w: 2.4, h: 0.5, k: 190, draw: (x, W, H) => word(x, 'Voilerie', W / 2, H * 0.52, H * 0.88, CREAM, { side: '#123a78', fat: 0.05, max: W * 0.92 }) },
  panisses: { w: 2.8, h: 0.52, k: 190, draw: (x, W, H) => word(x, 'Panisses', W / 2, H * 0.52, H * 0.88, BUTTER, { side: '#7a2f42', fat: 0.06, max: W * 0.92 }) },
  menthe: { w: 2.9, h: 0.46, k: 190, draw: (x, W, H) => word(x, 'Thé à la menthe', W / 2, H * 0.52, H * 0.86, CREAM, { side: '#1b5d59', fat: 0.05, max: W * 0.95 }) },
  plongee: { w: 2.2, h: 0.54, k: 190, draw(x, W, H) {
    plate(x, W, H, CREAM, 0.14, BLUE);
    fish(x, W * 0.15, H * 0.5, W * 0.17, BUTTER, '#fff0b8', { fin: RED });
    word(x, 'Plongée', W * 0.6, H * 0.52, H * 0.6, BLUE, { max: W * 0.62, fat: 0.03 });
  } },
  pizza: { w: 2.0, h: 0.5, k: 190, draw: (x, W, H) => word(x, 'Pizza au feu de bois', W / 2, H * 0.52, H * 0.6, CREAM, { max: W * 0.95, fat: 0.03 }) },
  // ---------- the old quarter
  accoules: { w: 0.9, h: 0.46, k: 230, draw: street('Montée', 'des Accoules') },
  lenche: { w: 0.8, h: 0.46, k: 230, draw: street('Place', 'de Lenche') },
  quaiport: { w: 0.8, h: 0.46, k: 230, draw: street('Quai', 'du Port') },
  riveneuve: { w: 0.9, h: 0.46, k: 230, draw: street('Quai de', 'Rive Neuve') },
  boulangerie: { w: 2.5, h: 0.48, k: 220, draw: (x, W, H) => word(x, 'Boulangerie', W / 2, H * 0.52, H * 0.84, CREAM, { side: '#8a3f3a', fat: 0.05, max: W * 0.94 }) },
  navettes: { w: 0.92, h: 0.5, k: 230, draw(x, W, H) {
    plate(x, W, H, CREAM, 0.12, '#c9743a');
    for (const [a, r] of [[0.28, -0.25], [0.5, 0.1], [0.72, 0.3]]) x.save(), x.translate(W * a, H * 0.32), x.rotate(r), oval(x, 0, 0, W * 0.13, H * 0.1, '#e2a052'), line(x, [[-W * 0.08, 0], [W * 0.08, 0]], '#a8602e', H * 0.025), x.restore();
    word(x, 'Navettes', W / 2, H * 0.72, H * 0.27, '#a8502e', { max: W * 0.82 });
  } },
  platanes: { w: 2.5, h: 0.42, k: 210, draw: (x, W, H) => word(x, 'Café des Platanes', W / 2, H * 0.52, H * 0.82, CREAM, { side: '#1b5d59', fat: 0.05, max: W * 0.96 }) },
  fort: { w: 1.5, h: 0.32, k: 220, draw(x, W, H) {
    fill(x, W, H, DEEP);
    word(x, 'Fort Saint-Jean', W * 0.54, H * 0.52, H * 0.56, CREAM, { max: W * 0.74 });
    poly(x, [[W * 0.05, H * 0.5], [W * 0.13, H * 0.2], [W * 0.13, H * 0.8]], BUTTER);
  } },
  vue: { w: 1.1, h: 0.4, k: 200, draw(x, W, H) {
    plate(x, W, H, CREAM, 0.12, DEEP);
    word(x, 'Belle vue', W * 0.5, H * 0.52, H * 0.5, DEEP, { max: W * 0.8 });
  } },
  // the story everybody tells: in 1780 a ship called Sartine sank across the entrance. One letter later it was a sardine
  recit: { w: 0.94, h: 0.7, k: 280, draw(x, W, H) {
    plate(x, W, H, CREAM, 0.05, DEEP, 0.03);
    fish(x, W / 2, H * 0.22, W * 0.5, BLUE, '#dfeaf4');
    ['1780 : la Sartine coule', 'à l’entrée du port.', 'Depuis, on raconte', 'que c’était une sardine.'].forEach((t, i) => word(x, t, W / 2, H * (0.45 + i * 0.13), H * 0.098, INK, { max: W * 0.86 }));
  } },
  // an old advertisement painted straight on a wall: the sun has eaten half of its colour
  savon: { w: 3.3, h: 3.9, k: 120, draw(x, W, H) {
    fill(x, W, H, '#c9c68c'), border(x, W, H, '#f6e8c4', H * 0.022);
    word(x, 'Savon', W / 2, H * 0.17, H * 0.2, '#fbf0d2', { max: W * 0.8 });
    const a = W * 0.3, b = H * 0.4, s = W * 0.4;
    poly(x, [[a, b], [a + s, b], [a + s * 1.2, b - s * 0.2], [a + s * 0.24, b - s * 0.2]], '#eef0b4');
    poly(x, [[a + s, b], [a + s * 1.2, b - s * 0.2], [a + s * 1.2, b + s * 0.76], [a + s, b + s]], '#75803f');
    poly(x, [[a, b], [a + s, b], [a + s, b + s], [a, b + s]], '#a3ad58');
    poly(x, [[a + s * 0.1, b + s * 0.1], [a + s * 0.9, b + s * 0.1], [a + s * 0.9, b + s * 0.9], [a + s * 0.1, b + s * 0.9]], '#8f9a4a');
    word(x, '72 %', a + s / 2, b + s * 0.5, s * 0.36, '#eef0b4', { max: s * 0.7 });
    word(x, 'de Marseille', W / 2, H * 0.865, H * 0.115, '#8a4a3c', { max: W * 0.8, face: SERIF, style: 'italic', weight: 700 });
  } },
  // the white cliffs behind the town, as on the posters of the railway
  calanques: { w: 1.05, h: 1.55, k: 230, draw(x, W, H) {
    fill(x, W, H, '#ffd98a'), oval(x, W * 0.7, H * 0.2, W * 0.13, W * 0.13, '#fff6dc');
    poly(x, [[0, H * 0.3], [W * 0.2, H * 0.2], [W * 0.38, H * 0.34], [W * 0.5, H * 0.62], [0, H * 0.66]], '#f7ead6');
    poly(x, [[W * 0.2, H * 0.2], [W * 0.38, H * 0.34], [W * 0.5, H * 0.62], [W * 0.24, H * 0.62], [W * 0.28, H * 0.4]], '#d9a9a0');
    poly(x, [[W, H * 0.36], [W * 0.84, H * 0.33], [W * 0.7, H * 0.46], [W * 0.62, H * 0.62], [W, H * 0.66]], '#f7ead6');
    poly(x, [[W * 0.84, H * 0.33], [W * 0.7, H * 0.46], [W * 0.62, H * 0.62], [W * 0.78, H * 0.62]], '#d9a9a0');
    x.fillStyle = '#1f8fb4', x.fillRect(0, H * 0.58, W, H * 0.42);
    waves(x, W, H * 0.7, H * 0.012, '#2467c9', 7);
    poly(x, [[W * 0.42, H * 0.66], [W * 0.7, H * 0.66], [W * 0.64, H * 0.71], [W * 0.47, H * 0.71]], RED), poly(x, [[W * 0.55, H * 0.645], [W * 0.55, H * 0.43], [W * 0.7, H * 0.645]], CREAM);
    x.fillStyle = DEEP, x.fillRect(0, H * 0.82, W, H * 0.18);
    word(x, 'Les Calanques', W / 2, H * 0.912, H * 0.1, CREAM, { max: W * 0.86 });
    border(x, W, H, CREAM, H * 0.02);
  } },
  // the painted wall in the lane: a sardine as long as the harbour is wide, between the two forts, and nobody gets past
  sardine: { w: 8.6, h: 3.4, k: 118, draw(x, W, H) {
    fill(x, W, H, '#8ed0ea');
    oval(x, W * 0.14, H * 0.2, H * 0.11, H * 0.11, '#fff3c4');
    for (const [a, b, s] of [[0.36, 0.14, 1], [0.7, 0.1, 0.8], [0.86, 0.22, 0.6]]) for (const [d, e, r] of [[-0.05, 0, 0.055], [0, -0.03, 0.075], [0.05, 0, 0.06]]) oval(x, W * (a + d * s), H * (b + e * s), H * r * s * 1.6, H * r * s, '#ffffff');
    waves(x, W, H * 0.66, H * 0.028, '#2b8fc0', 13);
    // the two forts
    for (const [a, w, h, c] of [[0, 0.11, 0.42, '#f3cfae'], [0.89, 0.11, 0.36, '#f3cfae']]) {
      x.fillStyle = c, x.fillRect(W * a, H * (0.74 - h), W * w, H * h);
      x.fillStyle = '#dba98a', x.fillRect(W * (a + w * 0.62), H * (0.74 - h), W * w * 0.38, H * h);
      for (let i = 0; i < 4; i++) (x.fillStyle = c), x.fillRect(W * (a + (w * i) / 4 + 0.003), H * (0.74 - h - 0.045), W * w * 0.15, H * 0.05);
      x.fillStyle = '#7a4a6a', x.fillRect(W * (a + w * 0.36), H * (0.84 - h), W * w * 0.14, H * 0.09);
    }
    // herself
    const Y = H * 0.55, L = W * 0.74, X = W * 0.5, h = H * 0.21, body = (k, c) => {
      x.fillStyle = c;
      x.beginPath();
      x.moveTo(X - L * 0.5, Y);
      x.bezierCurveTo(X - L * 0.38, Y - h * 1.25 * k, X + L * 0.12, Y - h * 1.2 * k, X + L * 0.42, Y - h * 0.16);
      x.lineTo(X + L * 0.42, Y + h * 0.16);
      x.bezierCurveTo(X + L * 0.12, Y + h * 1.0, X - L * 0.38, Y + h * 1.05, X - L * 0.5, Y);
      x.fill();
    };
    poly(x, [[X + L * 0.39, Y], [X + L * 0.53, Y - h * 1.15], [X + L * 0.48, Y], [X + L * 0.53, Y + h * 1.15]], '#1c4a94');
    poly(x, [[X - L * 0.04, Y - h * 0.8], [X + L * 0.03, Y - h * 1.6], [X + L * 0.13, Y - h * 0.72]], '#1c4a94');
    body(1, '#2467c9');
    x.save(), x.beginPath(), x.rect(0, Y - h * 0.18, W, H), x.clip(), body(1, '#cfe2ef'), x.restore();
    x.save(), x.beginPath(), x.rect(0, Y + h * 0.3, W, H), x.clip(), body(1, '#f4f7fa'), x.restore();
    for (let i = 0; i < 9; i++) oval(x, X - L * 0.2 + i * L * 0.062, Y - h * 0.03 - (i % 2) * h * 0.05, L * 0.011, L * 0.011, '#1c4a94');
    for (let j = 0; j < 2; j++) for (let i = 0; i < 9 - j; i++) x.strokeStyle = '#a9c6da', (x.lineWidth = L * 0.004), x.beginPath(), x.arc(X - L * 0.2 + (i + j * 0.5) * L * 0.058, Y + h * (0.24 + j * 0.22), L * 0.022, -1.3, 1.3), x.stroke();
    x.strokeStyle = '#1c4a94', (x.lineWidth = L * 0.008), x.beginPath(), x.ellipse(X - L * 0.3, Y, L * 0.035, h * 0.72, 0, -1.4, 1.4), x.stroke();
    oval(x, X - L * 0.385, Y - h * 0.17, L * 0.03, L * 0.03, '#ffffff'), oval(x, X - L * 0.39, Y - h * 0.15, L * 0.018, L * 0.018, INK), oval(x, X - L * 0.396, Y - h * 0.2, L * 0.006, L * 0.006, '#ffffff');
    // she is a little sorry about it, and rather pleased
    x.beginPath(), x.arc(X - L * 0.43, Y + h * 0.06, L * 0.036, 0.35, 1.75), (x.strokeStyle = '#1c4a94'), (x.lineWidth = L * 0.007), (x.lineCap = 'round'), x.stroke();
    oval(x, X - L * 0.35, Y + h * 0.26, L * 0.018, L * 0.011, '#f7a9a0');
    waves(x, W, H * 0.77, H * 0.03, '#1c72ae', 11), waves(x, W, H * 0.9, H * 0.03, '#155a96', 9);
    // who has to wait: three small boats
    [[0.24, 0.8, RED, 1], [0.52, 0.86, BUTTER, 1.25], [0.76, 0.81, '#ffffff', 1]].forEach(([a, b, c, k]) => {
      const s = H * 0.09 * k, u = W * a, v = H * b;
      poly(x, [[u - s, v], [u + s, v], [u + s * 0.66, v + s * 0.5], [u - s * 0.66, v + s * 0.5]], c);
      poly(x, [[u, v - s * 0.12], [u, v - s * 1.5], [u + s * 0.8, v - s * 0.12]], CREAM), line(x, [[u, v], [u, v - s * 1.6]], INK, s * 0.07);
    });
  } },
}; // prettier-ignore
export const sign = signer(SIGNS);
/** a sign for a thing that moves: a page and THREE are only asked for when it is made. w: metres */
export let board = () => ({});
export const boards = (THREE) =>
  (board = (id, w) => {
    const S = SIGNS[id],
      c = document.createElement('canvas');
    c.width = S.w * S.k;
    c.height = S.h * S.k;
    S.draw(c.getContext('2d'), c.width, c.height);
    const t = new THREE.CanvasTexture(c),
      g = new THREE.PlaneGeometry(w, (w * S.h) / S.w),
      m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false });
    t.colorSpace = THREE.SRGBColorSpace;
    return { mesh: new THREE.Mesh(g, m), drop: () => (t.dispose(), g.dispose(), m.dispose()) };
  });
export { fish, bow, sin, cos, PI };
