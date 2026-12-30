// Draws the icons of the app into game/icons: the Bluebird in the top everybody gets it in at the start, on the colours of the logo.
//   node tools/look.mjs tools/scenes/ui-icons.mjs && node steam/scripts/build-icons.mjs      the second makes those for Windows, Mac and Linux of them
import fs from 'node:fs';
export default async ({ page, log }) => {
  await page.play('title');
  const all = await page.eval(`(async () => {
    const { RipperMesh } = await import('/js/rip/model/ripper.js'), { shoot } = await import('/js/rip/model/booth.js'), { blank } = await import('/js/rip/words.js'), { part } = await import('/js/rip/parts/catalogue.js');
    const m = new RipperMesh(rip.R, { ...blank(), core: 'gull', paint: { ...blank().paint, ...part('core', 'gull').paint } });
    m.sweep.visible = false; m.t = 1; m.pose({ angle: 0, spin: 0 });
    for (let i = 0; i < 12; i++) m.update(0.05);
    const n = 1024, canvas = (px) => { const c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; return [c, x]; };
    const [top, t] = canvas(n);
    t.drawImage(shoot(rip.R, m.root, { px: n, turn: 0.3, pitch: 0.4, middle: [0, 0.1, 0], radius: 0.17 }), 0, 0, n, n);
    m.dispose?.();
    // where it really is in there, from its tuft to the tip it spins on
    const d = t.getImageData(0, 0, n, n).data;
    let l = n, r = 0, u = n, o = 0;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (d[(y * n + x) * 4 + 3] > 40) (l = Math.min(l, x)), (r = Math.max(r, x)), (u = Math.min(u, y)), (o = Math.max(o, y));
    return [['192', 192, 0.97], ['512', 512, 0.97], ['180', 180, 0.95], ['maskable', 512, 0.74]].map(([name, px, room]) => { // Android cuts a circle out of the middle
      const [c, x] = canvas(n);
      // blue stands out most on orange, and the pale top on navy, also when it is as small as a tab
      x.fillStyle = '#f2552c'; x.fillRect(0, 0, n, n);
      const band = (col, y, h, tilt) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, y + tilt); x.lineTo(n, y); x.lineTo(n, y + h); x.lineTo(0, y + h + tilt); x.fill(); };
      band('#ffd56b', 540, 700, 150); band('#1e1b45', 610, 700, 170);
      const s = (n * room) / Math.max(r - l, o - u);
      x.drawImage(top, n / 2 - ((l + r) / 2) * s, n / 2 - ((u + o) / 2) * s, n * s, n * s);
      const [e, q] = canvas(px);
      q.drawImage(c, 0, 0, px, px);
      return [name, e.toDataURL('image/png').split(',')[1]];
    });
  })()`); // prettier-ignore
  for (const [name, d] of all) {
    fs.writeFileSync(`game/icons/${name}.png`, Buffer.from(d, 'base64'));
    log(name, fs.statSync(`game/icons/${name}.png`).size);
  }
};
