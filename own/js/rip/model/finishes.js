// The finishes: how light lies on a Lil Ripper. One small picture each, so that a new one costs the graphics card nothing (rlShine in skin.js).
//   over    r g b (linear light) and how much of it lies over the paint. The colours somebody chose stay theirs: never more than .4
//   more    how much its colour turns with the angle (pearl), how much light comes from inside (jade, glass)
//   shine   paints the picture: the toy from above with you at the lower edge. Inside .53 is its flat top, outside of that its flanks.
//           red: a lighter kind of its own colour. green: white. blue: its shade. It turns with you and not with the toy: calm at any speed
const { PI, sin, cos } = Math,
  UP = '#f00',
  WHITE = '#0f0',
  SHADE = '#00f';
const spot = (x, u, v, r, c, k = 1, turn = 0) => {
  x.fillStyle = c;
  x.beginPath();
  x.ellipse(u, -v, r, r * k, -turn, 0, 7);
  x.fill();
};
/** a beam from the middle outwards, a: where it points, w: half its width */
const beam = (x, a, w, c, r = 1) => {
  x.fillStyle = c;
  x.beginPath();
  x.moveTo(0, 0);
  x.arc(0, 0, r, -a - w, -a + w);
  x.fill();
};
const ring = (x, r, w, c, a = 0, b = 2 * PI) => {
  x.strokeStyle = c;
  x.lineWidth = w;
  x.lineCap = 'round';
  x.beginPath();
  x.arc(0, 0, r, -b, -a);
  x.stroke();
};
/** A: where the main light lies, in front and to the left: further back the creature's head would hide it. B: the other side */
const A = 3.95,
  B = 5.75,
  at = (r, a = A) => [cos(a) * r, sin(a) * r];
export const FINISHES = {
  clay: { over: [0, 0, 0, 0], more: [0, 0] },
  // one round light, a drop next to it, and the flank catches some
  gloss: {
    over: [0, 0, 0, 0],
    more: [0, 0],
    shine(x) {
      spot(x, ...at(0.41), 0.105, WHITE, 0.5, A - PI / 2);
      spot(x, ...at(0.41, A + 0.42), 0.036, WHITE);
      ring(x, 0.8, 0.1, UP, A - 0.35, A + 0.35);
    },
  },
  // turned: beams of light and the dark between them
  metal: {
    over: [0.5, 0.56, 0.68, 0.22],
    more: [0, 0],
    shine(x) {
      for (const a of [B, B - PI]) beam(x, a - 0.62, 0.3, SHADE), beam(x, a, 0.32, UP), beam(x, a + 0.05, 0.11, WHITE);
    },
  },
  // many coats: one long thin bow of light all along the front, and deep flanks
  lacquer: {
    over: [0.3, 0.012, 0.012, 0.16],
    more: [0, 0],
    shine(x) {
      ring(x, 0.8, 0.3, SHADE);
      ring(x, 0.41, 0.036, WHITE, A - 0.75, B - 0.2);
    },
  },
  // it ran while it was hot: a pale edge that drips inwards, thick and shining on top
  glaze: {
    over: [0.55, 0.74, 0.8, 0.12],
    more: [0, 0.2],
    shine(x) {
      ring(x, 0.48, 0.13, UP);
      for (let i = 0; i < 9; i++) spot(x, ...at(0.4 - (i % 3) * 0.03, i * 0.7 + 0.2), 0.06, UP);
      spot(x, ...at(0.4, A - 0.25), 0.06, WHITE, 0.7);
    },
  },
  pearl: {
    over: [0.9, 0.82, 0.8, 0.1],
    more: [0.5, 0.15],
    shine(x) {
      spot(x, ...at(0.38), 0.075, WHITE);
    },
  },
  // rings from the lathe, a little off the middle, and no light of its own at all
  wood: {
    over: [0.5, 0.235, 0.09, 0.3],
    more: [0, 0],
    shine(x) {
      x.save();
      x.translate(0.05, 0.045);
      for (const [r, w] of [[0.2, 0.03], [0.275, 0.018], [0.35, 0.04], [0.425, 0.018], [0.485, 0.03]]) ring(x, r, w, SHADE); // prettier-ignore
      x.restore();
      ring(x, 0.8, 0.12, SHADE);
    },
  },
  // light goes in and comes out again: no hard spot, only a wide pale one, and the edge glows
  jade: {
    over: [0.13, 0.5, 0.29, 0.34],
    more: [0, 0.8],
    shine(x) {
      ring(x, 0.38, 0.17, UP, A - 0.4, A + 0.5);
      ring(x, 0.8, 0.2, UP, B - 0.7, B + 0.9);
    },
  },
  // warm and hammered: two rows of wide dents, each a crescent of shade round a lighter middle, and one short bow of light
  brass: {
    over: [0.52, 0.29, 0.06, 0.4],
    more: [0, 0],
    shine(x) {
      for (const [r, n, k] of [[0.42, 11, 0.082], [0.25, 8, 0.066]]) // prettier-ignore
        for (let i = 0; i < n; i++) {
          const a = ((i + (n % 2) / 2) * 2 * PI) / n;
          spot(x, ...at(r, a), k, SHADE);
          spot(x, cos(a) * r + 0.016, sin(a) * r - 0.02, k * 0.86, UP);
        }
      ring(x, 0.515, 0.03, WHITE, A - 0.35, A + 0.45);
      ring(x, 0.8, 0.12, UP, A - 0.6, A + 0.6);
    },
  },
  // a thin bright edge, a window in it, and light on the far side of where it came in
  glass: {
    over: [0.62, 0.86, 0.95, 0.16],
    more: [0, 0.6],
    shine(x) {
      ring(x, 0.495, 0.024, WHITE);
      ring(x, 0.4, 0.09, UP, B - 0.5, B + 0.6);
      x.rotate(-(A - PI / 2));
      x.fillStyle = WHITE;
      for (const u of [-0.095, 0.012]) for (const v of [0.31, 0.395]) x.fillRect(u, -v - 0.068, 0.083, 0.068);
    },
  },
  // a star of light
  gold: {
    over: [1.0, 0.6, 0.09, 0.4],
    more: [0, 0.25],
    shine(x) {
      for (let i = 0; i < 4; i++) beam(x, B + (i * PI) / 2 + PI / 4, 0.3, SHADE), beam(x, B + (i * PI) / 2, 0.27, UP);
      for (let i = 0; i < 4; i++) beam(x, B + (i * PI) / 2, 0.09, WHITE);
      ring(x, 0.5, 0.03, WHITE);
    },
  },
};
/** its picture on a canvas of size x size */
export function drawShine(x, id, size) {
  x.save();
  x.translate(size / 2, size / 2);
  x.scale(size * 0.48, size * 0.48);
  FINISHES[id]?.shine?.(x);
  x.restore();
}
