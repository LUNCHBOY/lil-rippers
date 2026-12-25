// The three kinds of far: whole, small, tiny, side by side, seen from where each begins, and large
import fs from 'node:fs';
import path from 'node:path';
export default async ({ page, log }) => {
  const dir = process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : 'previews/folk/real';
  await page.play('title');
  const r = await page.eval(async () => {
    const { default: Folk } = await import('/js/rip/folk/folk.js');
    await rip.visit('mexico');
    await rip.go('nothing').catch(() => {});
    rip.ui.replaceChildren();
    window.you = { x: 0, y: -50, z: 60, yaw: 0, vx: 0, vz: 0 };
    window.folk = new Folk(rip, rip.place, { me: 'p01', now: 100 });
    for (let i = 0; i < 900 && (folk.wanted.length || i < 60); i++) folk.update(1 / 60, you), await new Promise((r) => setTimeout(r));
    folk.leave();
    const l = folk.wanted.length ? [] : Object.values(folk.town.people).slice(0, 6), out = [];
    const { Person } = await import('/js/rip/folk/person.js');
    const c = document.createElement('canvas'), W = 1500, H = 420;
    c.width = W; c.height = H * 4;
    const g = c.getContext('2d'), src = rip.R.r.domElement;
    const ps = l.map((w, i) => { const p = new Person(rip.R, w, rip.phys); p.go(-2.4 + i * 0.95, 0, 6.6, 0); p.act(['idle', 'watch', 'cheer', 'idle', 'sweep', 'peer'][i], { t: 2, left: 9, goes: false, seat: 0, back: 0 }); rip.scene.add(p.root); return p; });
    for (const [row, how, d] of [[0, 'all', 8], [1, 'small', 8], [2, 'small', 13], [3, 'tiny', 13]]) {
      for (let n = 0; n < 40; n++) {
        rip.R.setLens(d > 9 ? 28 : 44, 0);
        rip.cam.position.set(0, 1.6, 6.6 + d); rip.cam.lookAt(0, 0.9, 6.6); rip.cam.updateMatrixWorld();
        for (const p of ps) p.draw(1 / 60, rip.cam, null), p.join(), p.one.show(how, false);
        if (n % 20 === 19) await new Promise((r) => setTimeout(r));
      }
      rip.R.render(0.0001, rip.focus);
      const sw = src.height * (W / H) * 0.6, sh = src.height * 0.6;
      g.drawImage(src, (src.width - sw) / 2, src.height * 0.22, sw, sh, 0, row * H, W, H - 3);
      out.push([how, d, ps.map((p) => Math.round(p.one.mesh.geometry.index.count / 3))]);
    }
    return { jpg: c.toDataURL('image/jpeg', 0.9).split(',')[1], out, tiny: ps.map((p) => p.one.rough.tiny.count / 3) };
  });
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'far.jpg'), Buffer.from(r.jpg, 'base64'));
  log(JSON.stringify(r.out), r.tiny);
};
