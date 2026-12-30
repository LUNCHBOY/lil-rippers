import { word, fill, border, oval } from '../kit/signs.js';
import { signer, flat, rect, beam } from '../kit/draw.js';
const pine = '#174d49',
  butter = '#ffda74',
  ivory = '#fff3d2';
function plaque(title, subtitle, back = pine, w = 3.6) {
  return {
    w,
    h: subtitle ? 1.03 : 0.68,
    k: 180,
    draw(x, W, H) {
      fill(x, W, H, back);
      border(x, W, H, butter, 4);
      const mid = H * (subtitle ? 0.385 : 0.5);
      word(x, title, W / 2, mid, H * (subtitle ? 0.55 : 0.82), ivory, {
        max: W * 0.85,
        side: '#442443',
        fat: 0.028,
        space: 0.022,
      });
      if (subtitle) word(x, subtitle, W / 2, H * 0.795, H * 0.236, butter, { max: W * 0.85, space: 0.09 });
      for (const a of [W * 0.045, W * 0.955]) oval(x, a, H * 0.5, 5, 5, butter);
    },
  };
}
export const SIGNS = {
  gate: plaque('CINCINNATI ZOO', 'BOTANICAL GARDEN', pine, 5.1),
  hall: plaque('ELEPHANT HOUSE', 'HISTORIC LANDMARK  ·  1905', '#25375c', 4.4),
  ride: plaque('SAFARI TRAIN', 'ALL ABOARD', '#b03837', 3.35),
  shop: plaque('TREETOP TOYS', 'LIL RIPPERS', '#b33440'),
  exit: plaque('WORLD TOUR', null, '#344482'),
  cove: plaque('HIPPO COVE', 'LISTEN FOR A SPLASH', '#26678a'),
  deck: plaque('GIRAFFE RIDGE', 'FEEDING DECK', pine, 2.9),
  lake: plaque('SWAN LAKE', 'TRUMPETER SWANS', '#21607a', 3.14),
  den: plaque('RED PANDAS', null, '#a03d32', 2.7),
  garden: plaque('ZOO BLOOMS', null, pine, 2.85),
  // behind the Elephant House
  west: plaque('PENGUINS & FLAMINGOS', 'THIS WAY', '#26678a', 4.6),
  east: plaque('BIG CATS & CAROUSEL', 'THIS WAY', '#b2502f', 4.6),
  penguins: plaque('PENGUIN COVE', 'FEEDING ALL DAY', '#28577f', 3.6),
  cats: plaque('CAT CANYON', 'SOFT PAWS, BIG TEETH', '#8f3a34', 3.6),
  glass: plaque('BUTTERFLY HOUSE', 'PLEASE CLOSE THE DOOR', '#256a5a', 4.8),
  flamingos: plaque('FLAMINGO LAGOON', null, '#b8476c', 4),
  chili: plaque('CHILI & CONEYS', 'OVER SPAGHETTI, OF COURSE', '#a03d32', 4.8),
  ices: plaque('BLACK RASPBERRY', null, '#5d3568', 3.6),
  carousel: plaque('CAROUSEL', null, '#b03837', 2.9),
  herd: plaque('ELEPHANT YARD', 'THE LITTLE ONE SPLASHES', '#25375c', 3.8),
  play: plaque('CUB CLIMB', null, '#1c7a6c', 2.7),
  meerkats: plaque('MEERKATS', null, '#a0602c', 2.7),
};
const front = signer(SIGNS);
/** a sign as the kit makes it. back: 1 for one that hangs free or stands on posts: three planks and two battens on its other side */
export const sign = (o, name, x, y, z, w, more = {}) => {
  const h = front(o, name, x, y, z, w, more);
  if (more.back)
    o.in(x, y, z, Math.PI, (q) => {
      const a = w / 2 + 0.02,
        b = h / 6;
      for (let i = -1; i <= 1; i++) flat(q, rect(-a, i * 2 * b - b + 0.02, a, i * 2 * b + b - 0.02), 0.007, i ? '#a8623f' : '#b9724a', { m: 'wall' });
      for (const s of [-1, 1]) beam(q, [s * w * 0.34 - 0.06, -h / 2, 0.007], [s * w * 0.34 + 0.06, h / 2, 0.045], '#7a4336');
    });
  return h;
};
