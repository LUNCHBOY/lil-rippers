// Draws the icons of the app into game/icons: one of our own Lil Rippers, on the orange stroke
import fs from 'node:fs';
export default async ({ page, log }) => {
  await page.play('title');
  for (const [name, px, room] of [
    ['192', 192, 0.98],
    ['512', 512, 0.98],
    ['180', 180, 0.94],
    ['maskable', 512, 0.74], // Android cuts a circle out of the middle
  ]) {
    const d = await page.eval(`(async () => {
      const { RipperMesh } = await import('/js/rip/model/ripper.js'), { shoot } = await import('/js/rip/model/booth.js'), { SAMPLES } = await import('/js/rip/words.js');
      const m = new RipperMesh(rip.R, { ...SAMPLES[0], paint: { a: '#e8447a', b: '#fff1d6', c: '#3f4bd1', pattern: 'swirl', sticker: 'star' } });
      m.sweep.visible = false; m.t = 1; m.pose({ angle: 0, spin: 0 });
      for (let i = 0; i < 12; i++) m.update(0.05);
      const top = shoot(rip.R, m.root, { px: 1024, turn: 0.3, pitch: 0.42, middle: [0, 0.088, 0], radius: 0.142 });
      m.dispose?.();
      const n = 1024, c = document.createElement('canvas'), x = c.getContext('2d');
      c.width = c.height = n;
      x.fillStyle = '#2f9a94'; x.fillRect(0, 0, n, n);
      const band = (col, y, h, tilt) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, y + tilt); x.lineTo(n, y); x.lineTo(n, y + h); x.lineTo(0, y + h + tilt); x.fill(); };
      band('#ffd56b', 500, 700, 150); band('#f2552c', 570, 700, 170);
      const s = n * ${room}; x.imageSmoothingQuality = 'high'; x.drawImage(top, (n - s) / 2, (n - s) / 2, s, s);
      const o = document.createElement('canvas'); o.width = o.height = ${px};
      const q = o.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(c, 0, 0, ${px}, ${px});
      return o.toDataURL('image/png').split(',')[1];
    })()`); // prettier-ignore
    fs.writeFileSync(`game/icons/${name}.png`, Buffer.from(d, 'base64'));
    log(name, fs.statSync(`game/icons/${name}.png`).size);
  }
};
