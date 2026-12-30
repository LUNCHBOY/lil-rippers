// What is painted in Sailport: the banners of the regions, the pennants by the carpet, the trades on the stalls, the long wall of waves round the
// hall. Pure, runs in node; only draw() needs a browser.
import { flat, disc, tone, rect } from '../kit/draw.js';
import { fill, line, oval, poly, rays, word } from '../kit/signs.js';
import { region, REGIONS } from '../../tour/cities.js';
const { PI, sin, cos } = Math,
  INK = '#202555',
  CREAM = '#fff6db',
  GOLD = '#ffbb32';
/** a big spinning top, s wide, its middle at a, b */
function bigTop(x, a, b, s, c, c2, c3, lean = 0) {
  x.save();
  x.translate(a, b);
  x.rotate(lean);
  x.fillStyle = c3;
  x.beginPath(), x.roundRect(-s * 0.05, -s * 0.5, s * 0.1, s * 0.4, s * 0.04), x.fill();
  x.beginPath(), x.roundRect(-s * 0.1, -s * 0.53, s * 0.2, s * 0.09, s * 0.04), x.fill();
  // the belly, down to its point
  x.fillStyle = tone(c, -0.18);
  x.beginPath(), x.moveTo(-s * 0.5, -s * 0.06), x.quadraticCurveTo(-s * 0.38, s * 0.22, 0, s * 0.52), x.quadraticCurveTo(s * 0.38, s * 0.22, s * 0.5, -s * 0.06), x.fill(); // prettier-ignore
  oval(x, 0, -s * 0.06, s * 0.5, s * 0.17, c);
  oval(x, 0, -s * 0.085, s * 0.35, s * 0.11, c2);
  oval(x, 0, -s * 0.11, s * 0.17, s * 0.055, c3);
  x.restore();
}
/** water along the lower edge: from y down, n crests */
const water = (x, W, H, y, a, n, c, ph = 0) => poly(x, [[0, H], ...Array.from({ length: 41 }, (_, i) => [(W * i) / 40, y + a * cos((i / 40) * n * 2 * PI + ph)]), [W, H]], c); // prettier-ignore
/** a cloth ends in two tails */
const tails = (x, W, H, k) => {
  x.globalCompositeOperation = 'destination-out';
  poly(x, [[0, H + 1], [W / 2, H - k], [W, H + 1]], '#000');
  x.globalCompositeOperation = 'source-over';
};
const NAMES = { alley: 'ALLEY', cuando: 'NAMIBIA • ANGOLA' };
/** three banners for every region: its top, its name, its sails */
const banner = (id, kind) => ({
  w: 1.6,
  h: 4.46,
  k: 88,
  draw(x, W, H) {
    const c = region(id).colour,
      deep = tone(c, -0.38);
    fill(x, W, H, c);
    if (kind === 0) {
      rays(x, W / 2, H * 0.36, 11, tone(c, 0.18), H);
      bigTop(x, W / 2, H * 0.36, W * 0.84, CREAM, GOLD, INK, -0.1);
      water(x, W, H, H * 0.68, H * 0.022, 1, deep);
      water(x, W, H, H * 0.76, H * 0.022, 1, CREAM, 2);
      water(x, W, H, H * 0.79, H * 0.022, 1, deep, 2.3);
    } else if (kind === 1) {
      for (const e of [0.09, 0.91]) line(x, [[W * e, 0], [W * e, H]], GOLD, W * 0.035); // prettier-ignore
      word(x, NAMES[id] || region(id).name.toUpperCase(), W / 2, H * 0.46, W * 0.6, CREAM, { roll: -PI / 2, max: H * 0.82, space: 0.03 }); // prettier-ignore
    } else
      for (let i = 0; i < 4; i++) {
        const y = H * (0.3 + i * 0.2), s = W * 0.86; // prettier-ignore
        const on = (P) => P.map(([u, v]) => [W * 0.07 + s * u * 0.95, y - v * s * 0.66]);
        poly(x, on(SAIL), i % 2 ? GOLD : CREAM), poly(x, on(SAIL2), i % 2 ? tone(GOLD, -0.16) : '#c3dbe4');
      }
    x.fillStyle = GOLD;
    x.fillRect(0, 0, W, H * 0.018);
    tails(x, W, H, W * 0.34);
  },
});
const pennant = (c, c2, c3) => ({
  w: 1.25,
  h: 1.83,
  k: 190,
  draw(x, W, H) {
    fill(x, W, H, c);
    rays(x, W / 2, H * 0.4, 13, tone(c, 0.14), H);
    bigTop(x, W / 2, H * 0.4, W * 0.76, c2, CREAM, c3, 0.12);
    water(x, W, H, H * 0.76, H * 0.024, 1.5, CREAM);
    water(x, W, H, H * 0.8, H * 0.024, 1.5, GOLD, 0.4);
    tails(x, W, H, W * 0.24);
  },
});
/** what a trade shows on the sides and the back of its stall, on nothing: the boards are the ground */
const trade = (draw) => ({ w: 1.1, h: 1.1, k: 150, draw: (x, W, H) => (x.clearRect(0, 0, W, H), draw(x, W, H)) });
export const PICTURES = {
  ...Object.fromEntries(REGIONS.flatMap((id) => [0, 1, 2].map((k) => ['banner ' + id + k, banner(id, k)]))),
  pennant0: pennant('#1b5fa8', '#ff4f9a', INK),
  pennant1: pennant('#138d92', '#ffbb32', INK),
  pennant2: pennant('#5b46a8', '#3fe0b4', INK),
  noodles: trade((x, W, H) => {
    for (const q of [0.36, 0.52, 0.68]) line(x, Array.from({ length: 9 }, (_, i) => [W * (q + 0.035 * sin(i * 0.9)), H * (0.1 + i * 0.032)]), CREAM, W * 0.035); // prettier-ignore
    line(x, [[W * 0.95, H * 0.18], [W * 0.5, H * 0.52]], GOLD, W * 0.035), line(x, [[W * 0.99, H * 0.26], [W * 0.54, H * 0.54]], GOLD, W * 0.035); // prettier-ignore
    oval(x, W * 0.5, H * 0.5, W * 0.42, H * 0.1, '#ffd98a');
    x.fillStyle = '#ff4f9a';
    x.beginPath(), x.moveTo(W * 0.06, H * 0.5), x.quadraticCurveTo(W * 0.12, H * 0.92, W * 0.5, H * 0.92), x.quadraticCurveTo(W * 0.88, H * 0.92, W * 0.94, H * 0.5), x.quadraticCurveTo(W * 0.5, H * 0.68, W * 0.06, H * 0.5), x.fill(); // prettier-ignore
  }),
  lamingtons: trade((x, W, H) => {
    for (const [a, b] of [[0.27, 0.72], [0.73, 0.72], [0.5, 0.34]]) {
      poly(x, [[W * (a - 0.21), H * (b - 0.13)], [W * a, H * (b - 0.23)], [W * (a + 0.21), H * (b - 0.13)], [W * a, H * (b - 0.03)]], CREAM); // prettier-ignore
      poly(x, [[W * (a - 0.21), H * (b - 0.13)], [W * a, H * (b - 0.03)], [W * a, H * (b + 0.23)], [W * (a - 0.21), H * (b + 0.13)]], '#a8603c'); // prettier-ignore
      poly(x, [[W * (a + 0.21), H * (b - 0.13)], [W * a, H * (b - 0.03)], [W * a, H * (b + 0.23)], [W * (a + 0.21), H * (b + 0.13)]], '#7f4238'); // prettier-ignore
      for (const s of [-1, 1]) line(x, [[W * (a + s * 0.21), H * (b + 0.01)], [W * a, H * (b + 0.1)]], '#ffd64a', W * 0.03); // prettier-ignore
    }
  }),
  ice: trade((x, W, H) => {
    poly(x, [[W * 0.3, H * 0.52], [W * 0.7, H * 0.52], [W * 0.5, H * 0.97]], '#ffb45e');
    poly(x, [[W * 0.52, H * 0.52], [W * 0.7, H * 0.52], [W * 0.5, H * 0.97]], '#d9823f');
    oval(x, W * 0.36, H * 0.42, W * 0.18, W * 0.17, '#ff4f9a'), oval(x, W * 0.64, H * 0.42, W * 0.18, W * 0.17, '#38b8ff'), oval(x, W * 0.5, H * 0.23, W * 0.19, W * 0.18, CREAM); // prettier-ignore
    oval(x, W * 0.55, H * 0.06, W * 0.055, W * 0.055, '#ff5a5a');
  }),
  tops: trade((x, W, H) => bigTop(x, W * 0.5, H * 0.5, W * 0.92, '#3fe0b4', CREAM, '#ff4f9a', -0.14)),
  lanterns: trade((x, W, H) => {
    line(x, [[W * 0.5, 0], [W * 0.5, H * 0.12]], CREAM, W * 0.03);
    oval(x, W * 0.5, H * 0.5, W * 0.42, H * 0.36, '#ff9a3c'), oval(x, W * 0.5, H * 0.5, W * 0.24, H * 0.36, '#ffd64a');
    for (const y of [0.34, 0.5, 0.66]) line(x, [[W * (y === 0.5 ? 0.09 : 0.14), H * y], [W * (y === 0.5 ? 0.91 : 0.86), H * y]], '#c9603f', W * 0.02); // prettier-ignore
    x.fillStyle = CREAM;
    x.fillRect(W * 0.3, H * 0.11, W * 0.4, H * 0.06), x.fillRect(W * 0.3, H * 0.83, W * 0.4, H * 0.06);
  }),
  prizes: trade((x, W, H) => {
    // a bear, for who hits
    for (const q of [0.24, 0.76]) oval(x, W * q, H * 0.24, W * 0.15, W * 0.15, '#c98a5c'), oval(x, W * q, H * 0.24, W * 0.08, W * 0.08, '#ffc9b0'); // prettier-ignore
    oval(x, W * 0.5, H * 0.52, W * 0.4, H * 0.38, '#dba06c'), oval(x, W * 0.5, H * 0.65, W * 0.2, H * 0.16, CREAM);
    for (const q of [0.35, 0.65]) oval(x, W * q, H * 0.45, W * 0.045, W * 0.06, INK);
    oval(x, W * 0.5, H * 0.59, W * 0.06, W * 0.045, INK);
    line(x, Array.from({ length: 9 }, (_, i) => [W * (0.4 + i * 0.025), H * (0.68 + 0.05 * sin((i / 8) * PI))]), INK, W * 0.025); // prettier-ignore
  }),
};
/** a strip between two lines, in upright cuts. f, g: its lower and its upper edge at x */
export const strip = (put, x0, x1, f, g, c, n = 10) => {
  for (let i = 0; i < n; i++) {
    const [a, b] = [x0 + ((x1 - x0) * i) / n, x0 + ((x1 - x0) * (i + 1)) / n];
    put([[a, f(a)], [b, f(b)], [b, g(b)], [a, g(a)]], c); // prettier-ignore
  }
};
/** a shell of the roof, as a sail: its foot from 0 to 1, its point at 0.9, 1. SAIL2: the side that lies in the shade */
const bend = (a, b, c, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1].map((k) => u * u * a[k] + 2 * u * t * b[k] + t * t * c[k]); }), // prettier-ignore
  luff = bend([1, 0], [1.08, 0.56], [0.9, 1]);
export const SAIL = [...luff, ...bend([0.9, 1], [0.14, 0.72], [0, 0], 9).slice(1)],
  SAIL2 = [...luff, ...bend([0.9, 1], [0.86, 0.6], [0.62, 0]).slice(1)];
/** the painted sea at the foot of the hall. It runs on from bay to bay (w wide each), and somebody is always on their way over it */
export function sea(o, i, w, y0, y1, z, c) {
  const h = y1 - y0,
    k = (2 * PI) / w,
    low = () => y0,
    lay = (n) => (pts, col) => flat(o, pts, z + n * 0.012, col),
    crest = (a, b, n, ph) => (x) => y0 + h * (a + b * cos(k * n * x + ph));
  lay(0)(rect(-w / 2, y0, w / 2, y1), '#2c4c9c');
  if (i % 3 === 0) flat(o, disc(0.5, y0 + h * 0.52, h * 0.34, 18), z + 0.012, '#ffd98a');
  strip(lay(2), -w / 2, w / 2, low, crest(0.44, 0.1, 1, 0.6), '#2f7fc0');
  if (i % 3 === 1) {
    // a top that rides the swell
    const a = -0.12, m = [-0.25, y0 + h * 0.5], r = h * 0.36, q = (pts) => pts.map(([x, y]) => [m[0] + x * cos(a) - y * sin(a), m[1] + x * sin(a) + y * cos(a)]); // prettier-ignore
    const put = (pts, n, col) => flat(o, q(pts), z + n * 0.012, col);
    put(rect(-r * 0.09, r * 0.2, r * 0.09, r * 1.0), 3, CREAM);
    put([[0, -r * 1.05], [r * 0.5, -r * 0.55], [r * 0.95, 0.05], [-r * 0.95, 0.05], [-r * 0.5, -r * 0.55]], 3, tone(c, -0.2)); // prettier-ignore
    put(disc(0, 0.06, r, 18, r * 0.34), 4, c), put(disc(0, 0.11, r * 0.66, 16, r * 0.2), 5, CREAM);
  }
  if (i % 3 === 2) {
    const x = 0.2, y = y0 + h * 0.42; // prettier-ignore
    lay(3)([[x - 0.72, y], [x - 0.5, y - 0.26], [x + 0.5, y - 0.26], [x + 0.78, y]], CREAM); // prettier-ignore
    lay(3)([[x + 0.04, y + 0.08], [x + 0.72, y + 0.08], [x + 0.04, y + h * 0.5]], c);
    lay(3)([[x - 0.05, y + 0.08], [x - 0.05, y + h * 0.4], [x - 0.52, y + 0.08]], GOLD);
  }
  strip(lay(6), -w / 2, w / 2, crest(0.22, 0.07, 1, 2.4), crest(0.26, 0.07, 1, 2.4), CREAM);
  strip(lay(6), -w / 2, w / 2, low, crest(0.22, 0.07, 1, 2.4), '#16a3a8');
}
