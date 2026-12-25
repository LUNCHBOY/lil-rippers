// Everybody where they really are: each seat, wall and stand that is used in the next minutes, from where a player walks (behind and beside)
// and from the side, four people a picture.
//   AT=alley|home|mexico   ONLY=sit,lean   MINS=12   node tools/look.mjs tools/scenes/folk-spots.mjs --out previews/folk/real
import fs from 'node:fs';
import path from 'node:path';
export default async ({ page, log }) => {
  const at = process.env.AT || 'alley',
    only = process.env.ONLY?.split(','),
    dir = process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : 'previews/folk/real';
  await page.play('title');
  const stops = await page.eval(
    async (at, mins, only) => {
      const { default: Folk } = await import('/js/rip/folk/folk.js');
      await rip.visit(at);
      await rip.go('nothing').catch(() => {});
      rip.ui.replaceChildren();
      rip.save.data.settings.folk = {};
      window.you = { x: 0, y: -50, z: 60, yaw: 0, vx: 0, vz: 0 };
      window.folk = new Folk(rip, rip.place, { me: 'p01', now: 100 });
      // until everybody has a body
      for (let i = 0; i < 90 || (i < 900 && folk.people.length < folk.day.people.length); i++)
        folk.update(1 / 60, you), await new Promise((r) => setTimeout(r));
      const met = new Set(),
        l = [];
      for (let t = 100; t < 100 + mins * 60; t += 2)
        for (const p of folk.people) {
          const o = folk.day.where(p.id, t, {});
          if (o.walk || !o.act || o.act === 'duel' || o.act === 'chat') continue;
          const key = `${o.place?.name || Math.round(o.x) + ',' + Math.round(o.z)} ${o.act}`;
          if (met.has(key) || (only && !only.includes(o.act))) continue;
          met.add(key);
          l.push({ key, id: p.id, t: t + 3 });
        }
      return l;
    },
    at,
    +(process.env.MINS || 12),
    only,
  );
  log(stops.length, 'stops', stops.map((s) => s.key + ' ' + s.id).join(' · '));
  const PER = 8;
  for (let i = 0; i < stops.length; i += PER) {
    const data = await page.eval(
      async (l) => {
        const W = 330,
          H = 300,
          c = document.createElement('canvas');
        c.width = W * 4;
        c.height = H * 4;
        const g = c.getContext('2d'),
          src = rip.R.r.domElement;
        g.font = '14px sans-serif';
        for (let k = 0; k < l.length; k++) {
          const { id, t, key } = l[k],
            p = folk.by[id];
          folk.now = t - 2.5;
          p.behind = 0;
          p.new = true;
          for (const side of [0, 1]) {
            for (let n = 0; n < (side ? 2 : 170); n++) {
              const s = p.s,
              yaw = s.yaw + (side ? Math.PI / 2 : 0.55),
              d = side ? 2.6 : 3.4,
              // the camera goes no further than the next wall
              far = Math.max(1.3, Math.min(d, rip.phys.ray(s.x, s.y + 1.1, s.z, Math.sin(yaw), 0, Math.cos(yaw), d, 0, 0, 'sight') - 0.15)); // prettier-ignore
              rip.R.setLens(44, 0);
              rip.cam.position.set(s.x + Math.sin(yaw) * far, s.y + (side ? 1.1 : 1.65), s.z + Math.cos(yaw) * far);
              rip.cam.lookAt(s.x, s.y + 0.8, s.z);
              rip.cam.updateMatrixWorld();
              rip.focus.position.set(s.x, s.y + 0.5, s.z);
              folk.update(1 / 60, you);
              if (n % 40 === 39) await new Promise((r) => setTimeout(r));
            }
            rip.R.render(0.0001, rip.focus);
            const cw = (src.height * W) / H,
              x = (k % 4) * W,
              y = (Math.floor(k / 4) * 2 + side) * H;
            g.drawImage(src, (src.width - cw) / 2, 0, cw, src.height, x, y, W - 2, H - 2);
          }
          g.fillStyle = '#fff';
          g.fillRect((k % 4) * W, Math.floor(k / 4) * 2 * H, 190, 20);
          g.fillStyle = '#222';
          g.fillText(`${key} ${id}`, (k % 4) * W + 4, Math.floor(k / 4) * 2 * H + 15);
        }
        return c.toDataURL('image/jpeg', 0.86).split(',')[1];
      },
      stops.slice(i, i + PER),
    );
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `spots-${at}-${i / PER + 1}.jpg`), Buffer.from(data, 'base64'));
    log('saved', `spots-${at}-${i / PER + 1}`);
  }
};
