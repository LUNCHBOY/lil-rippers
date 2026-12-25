// Every drawing of fx/shapes.js in the colours it has in a battle (WHAT=frog,bat only those, larger), and the still pictures of the trails.
// The page draws both sheets itself: shapes.jpg, trails.jpg.
import fs from 'node:fs';
import path from 'node:path';
export default async ({ page, log }) => {
  const i = process.argv.indexOf('--out'),
    out = path.resolve(i > 0 ? process.argv[i + 1] : 'previews/look');
  await page.until('window.rip?.ready');
  const r = await page.eval(async (what) => {
    const { atlas, cell, SHAPES } = await import('/js/rip/fx/shapes.js'),
      { drawTrail, TRAILS } = await import('/js/rip/fx/trails.js'),
      src = atlas().image,
      names = what ? what.split(',') : SHAPES,
      px = what ? 300 : 180,
      wide = what ? 5 : 9,
      sheet = (w, h, bg) => {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const x = c.getContext('2d');
        x.fillStyle = bg;
        x.fillRect(0, 0, w, h);
        return [c, x];
      },
      [S, s] = sheet(wide * px, Math.ceil(names.length / wide) * (px + 14), '#2f6f7a'),
      [q, x] = sheet(256, 256, '#000');
    names.forEach((id, i) => {
      const [u, v, w, h] = cell(id);
      x.clearRect(0, 0, 256, 256);
      x.drawImage(src, u * src.width, v * src.height, w * src.width, h * src.height, 0, 0, 256, 256);
      const im = x.getImageData(0, 0, 256, 256),
        d = im.data,
        M = i % 2 ? [63, 75, 209] : [242, 85, 44];
      for (let k = 0; k < d.length; k += 4) {
        const c = d[k + 2] > 127 ? [30, 27, 69] : d[k] > 127 ? [255, 250, 240] : M;
        d[k + 3] = d[k + 1];
        d[k] = c[0], d[k + 1] = c[1], d[k + 2] = c[2]; // prettier-ignore
      }
      x.putImageData(im, 0, 0);
      const X = (i % wide) * px,
        Y = ((i / wide) | 0) * (px + 14);
      s.drawImage(q, X, Y, px, px);
      s.fillStyle = '#fff';
      s.font = '12px sans-serif';
      s.fillText(id, X + 4, Y + px + 10);
    });
    const [T, t] = sheet(12 * 150, 2 * 150 + 2 * 64, '#efe2c8');
    let y = 0;
    for (const [bg, n] of [
      ['#fff8e8', 150],
      ['#2a2553', 150],
      ['#fff8e8', 64],
      ['#2a2553', 64],
    ]) {
      // prettier-ignore
      Object.keys(TRAILS).forEach((id, i) => {
        const [c, k] = sheet(n, n, bg);
        drawTrail(k, id, n, { a: '#f2552c', b: '#3f4bd1' });
        t.drawImage(c, i * n, y);
      });
      y += n;
    }
    return { n: SHAPES.length, shapes: S.toDataURL('image/jpeg', 0.9), trails: T.toDataURL('image/jpeg', 0.9) };
  }, process.env.WHAT || '');
  fs.mkdirSync(out, { recursive: true });
  for (const k of ['shapes', 'trails']) fs.writeFileSync(path.join(out, k + '.jpg'), Buffer.from(r[k].split(',')[1], 'base64')); // prettier-ignore
  log(r.n + ' drawings');
};
