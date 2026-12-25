// How each of the fourteen wins (and with HOW=sorry: how they take it): one row of pictures per person, a fifth of a second apart.
//   node tools/look.mjs tools/scenes/stage-cheers.mjs      previews/stage/cheers-1.jpg, -2 ...
//   WHO=p01,p07   HOW=joy|sorry   N=12 pictures a row   GAP=12 frames   CELL=200   NAME=cheers   FROM=0 frames before the first
import fs from 'node:fs';
import path from 'node:path';
const E = process.env;
export default async ({ page, log, size: [W, H] }) => {
  const all = Array.from({ length: 14 }, (_, i) => 'p' + String(i + 1).padStart(2, '0')),
    who = E.WHO ? E.WHO.split(',') : all,
    how = E.HOW || 'joy',
    n = +E.N || 12,
    gap = +E.GAP || 12,
    w = +E.CELL || 200,
    h = Math.round(w * 1.12),
    name = E.NAME || (how === 'joy' ? 'cheers' : 'sorry'),
    dir = path.resolve('previews/stage');
  fs.mkdirSync(dir, { recursive: true });
  await page.play('title');
  await page.eval(
    ([w, h, n, rows]) => {
      const c = (window.sheet = document.createElement('canvas'));
      c.width = w * n;
      c.height = h * rows;
      window.pen = c.getContext('2d');
      pen.font = 'bold 13px sans-serif';
    },
    [w, h, n, who.length],
  );
  for (let row = 0; row < who.length; row++) {
    const id = who[row];
    await page.eval(async (id) => {
      await rip.go('battle', { seats: [{ person: id }, { person: id === 'p13' ? 'p01' : 'p13' }], me: 0, seed: 5, onEnd() {} }); // prettier-ignore
      const s = rip.screen?.now;
      if (!s) throw new Error('the battle did not open: ' + (rip.err?.stack || rip.err));
      // the picture is the stage's own, only the battle is left out
      for (let i = 0; i < 20; i++) rip.step(1 / 60);
      s.cam.shot('joy', { seat: 0, tall: s.people[0].tall }, true);
      for (let i = 0; i < 2; i++) rip.step(1 / 60);
      s.hud.show(false);
      s.people[0].turn(s.eye, true);
      s.rippers[0].root.visible = s.rippers[1].root.visible = false;
      s.cues.mesh.visible = false;
    }, id);
    await page.eval((how) => rip.screen.now.people[0][how](), how);
    if (E.FROM) await page.run(+E.FROM / 60);
    for (let i = 0; i < n; i++) {
      await page.run(gap / 60);
      const cut = (H * w) / h,
        r = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 82, clip: { x: (W - cut) / 2, y: 0, width: cut, height: H, scale: w / cut } }); // prettier-ignore
      await page.eval(
        async ([data, x, y, w, h, t]) => {
          const m = new Image();
          m.src = 'data:image/jpeg;base64,' + data;
          await m.decode();
          pen.drawImage(m, x, y, w, h);
          pen.fillStyle = '#1e1b45';
          pen.fillText(t, x + 5, y + 14);
        },
        [r.data, i * w, row * h, w, h, i ? '' : id],
      );
    }
    log(id);
  }
  const f = path.join(dir, name + '.jpg');
  fs.writeFileSync(f, Buffer.from(await page.eval(() => sheet.toDataURL('image/jpeg', 0.86).split(',')[1]), 'base64'));
  log('saved ' + f);
};
