// One hand paints everything: the sky, the leaves and the edges of every shadow come from the same brush, drawn here on a canvas.
import * as THREE from 'three';

/** small, repeatable random numbers */
export const dice = (seed) => {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
/** One stroke of a flat brush: a bundle of hairs that start and stop at slightly different places.
 *  o: { dry 0..1 how ragged the ends are, bend, hairs, taper, ink(i) colour of one hair } */
export function stroke(x, r, X, Y, len, wide, ang, o = {}) {
  const n = o.hairs || Math.max(5, Math.min(26, Math.round(wide / 1.6))),
    dry = o.dry ?? 0.35,
    bend = (o.bend ?? 0.12) * (r() - 0.5) * 2 * len,
    w = wide / n;
  x.save();
  x.translate(X, Y);
  x.rotate(ang);
  if (dry < 0.15 && !o.ink) {
    // a wet brush leaves one clean shape: blunt where it starts, thinner where it lifts
    const L = len / 2,
      W = wide * 0.66;
    x.fillStyle = x.strokeStyle;
    x.beginPath();
    x.moveTo(-L, bend * 0.2);
    x.bezierCurveTo(-L * 1.02, bend - W, L * 0.35, bend - W, L, -bend * 0.2);
    x.bezierCurveTo(L * 0.5, bend + W * 0.8, -L * 0.98, bend + W * 1.1, -L, bend * 0.2);
    x.fill();
    x.restore();
    return;
  }
  x.lineCap = 'butt';
  x.lineWidth = w * 1.5;
  let a = 0,
    b = 0;
  for (let i = 0; i < n; i++) {
    const v = (i + 0.5) / n - 0.5,
      round = Math.sqrt(Math.max(0, 1 - (v * 2) ** 2 * (o.taper ?? 0.55)));
    a = a * 0.55 + (r() - 0.35) * dry * 0.45 * len;
    b = b * 0.45 + (r() - 0.25) * dry * 0.8 * len;
    const L = (len / 2) * round,
      y = v * wide;
    if (o.ink) x.strokeStyle = o.ink(i, n);
    const at = -L + a * 0.6,
      to = L - b * 0.6;
    if (to - at < 1) continue;
    x.beginPath();
    x.moveTo(at, y);
    x.quadraticCurveTo(0, y + bend, to, y);
    x.stroke();
    // a hair that ran out of paint touches down once more
    if (dry > 0.2 && r() < dry * 0.5) {
      const g = to + (0.02 + r() * 0.06) * len;
      x.beginPath();
      x.moveTo(g, y);
      x.lineTo(g + (0.02 + r() * 0.08) * len, y);
      x.stroke();
    }
  }
  x.restore();
}
const canvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d', { willReadFrequently: true })];
};
/** Brushwork for walls and floors (paint/glsl.js K_BRUSHED), a tile of SHEET metres. Every stroke is flat: light, dark or none, so the shader can cut
 *  its edge as sharp as any other. Strokes without a tone lie over the others and take bites out of them. n: points a side */
export const SHEET = 6.4;
export function brushSheet(n = 1024) {
  const [c, x] = canvas(n, n),
    r = dice(41),
    m = n / SHEET;
  x.fillStyle = '#808080';
  x.fillRect(0, 0, n, n);
  const lay = (count, len, wide) => {
    for (let i = 0; i < count; i++) {
      const v = [235, 128, 20, 128, 235, 20][i % 6],
        X = r() * n,
        Y = r() * n,
        L = len * m * (0.6 + r() * 0.8),
        W = wide * m * (0.65 + r() * 0.7),
        a = (r() + r() - 1) * 0.75 - 0.12,
        s = (r() * 1e9) | 0;
      for (const dx of [-n, 0, n])
        for (const dy of [-n, 0, n])
          if (X + dx > -L && X + dx < n + L && Y + dy > -L && Y + dy < n + L)
            stroke(x, dice(s), X + dx, Y + dy, L, W, a, { dry: 0.24, bend: 0.1, taper: 0.7, hairs: Math.max(5, Math.round(W / (m * 0.016))), ink: () => `rgb(${v},${v},${v})` }); // prettier-ignore
    }
  };
  lay(66, 1.15, 0.27);
  lay(84, 0.5, 0.1);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  return t;
}
/** Four dabs side by side, white on nothing: 0 a leaf, 1 two leaves, 2 a blossom, 3 blades of grass */
export function dabTexture(n = 256) {
  const [c, x] = canvas(n * 4, n),
    r = dice(91);
  const cell = (i, f) => {
    x.save();
    x.beginPath();
    x.rect(i * n + 3, 3, n - 6, n - 6);
    x.clip();
    x.translate(i * n + n / 2, n / 2);
    f();
    x.restore();
  };
  /** one leaf, clean edged, its tip up */
  const leaf = (X, Y, L, W, a) => {
    x.save();
    x.translate(X * n, Y * n);
    x.rotate(a);
    x.fillStyle = '#fff';
    x.beginPath();
    x.moveTo(0, (L / 2) * n);
    x.bezierCurveTo(-W * n, L * 0.22 * n, -W * 0.8 * n, -L * 0.2 * n, W * 0.1 * n, (-L / 2) * n);
    x.bezierCurveTo(W * 0.95 * n, -L * 0.12 * n, W * 0.85 * n, L * 0.3 * n, 0, (L / 2) * n);
    x.fill();
    x.restore();
  };
  cell(0, () => leaf(0, 0, 0.92, 0.33, 0));
  cell(1, () => {
    leaf(-0.12, 0.04, 0.84, 0.26, -0.3);
    leaf(0.14, 0.1, 0.72, 0.24, 0.42);
  });
  cell(2, () => {
    // a blossom: five round petals
    x.fillStyle = '#fff';
    for (let i = 0; i < 5; i++) {
      const a = i * 1.2566 + 0.3;
      x.beginPath();
      x.ellipse(Math.cos(a) * n * 0.23, Math.sin(a) * n * 0.23, n * 0.23, n * 0.17, a, 0, 7);
      x.fill();
    }
  });
  cell(3, () => {
    x.fillStyle = '#fff';
    for (let i = 0; i < 6; i++) {
      const b = (i / 5 - 0.5) * n * 0.46,
        t = b * 1.75 + (r() - 0.5) * n * 0.1,
        h = n * (0.62 + r() * 0.32) * (1 - Math.abs(i - 2.5) * 0.09),
        w = n * (0.045 + r() * 0.02);
      x.beginPath();
      x.moveTo(b - w, n * 0.5);
      x.quadraticCurveTo(b - w * 0.9, n * 0.5 - h * 0.55, t, n * 0.5 - h);
      x.quadraticCurveTo(b + w * 1.3, n * 0.5 - h * 0.5, b + w, n * 0.5);
      x.fill();
    }
  });
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  return t;
}
