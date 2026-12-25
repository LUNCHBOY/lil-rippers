// The faces of all fourteen, close: nobody ever looks evil.   node tools/look.mjs tools/scenes/stage-faces.mjs   -> previews/stage/faces.jpg
// WHO=p01,p02   MOODS=eager,joy
import fs from 'node:fs';
import path from 'node:path';
const E = process.env;
export default async ({ page, log, size: [W, H] }) => {
  const who = E.WHO ? E.WHO.split(',') : Array.from({ length: 14 }, (_, i) => 'p' + String(i + 1).padStart(2, '0')),
    moods = (E.MOODS || 'eager,effort,joy,glad,ouch,wow,aw').split(','),
    c = 170;
  await page.play('title');
  await page.eval(
    ([w, h]) => {
      const c = (window.sheet = document.createElement('canvas'));
      c.width = w;
      c.height = h;
      window.pen = c.getContext('2d');
      pen.font = 'bold 13px sans-serif';
    },
    [c * who.length, c * moods.length],
  );
  for (let x = 0; x < who.length; x++) {
    await page.eval(async (id) => {
      await rip.go('battle', {
        seats: [{ person: id }, { person: id === 'p13' ? 'p01' : 'p13' }],
        me: 0,
        seed: 5,
        onEnd() {},
      });
      const { STAND } = await import('/js/anim/pose.js'),
        s = (window.s = rip.screen.now),
        p = s.people[0],
        me = { up: 0, turn: 0, face: 'neutral' };
      s.hud.show(false);
      s.cam.shot('person', { seat: 0, tall: p.tall, step: p.step }, true);
      rip.step(1 / 60);
      rip.step(1 / 60);
      p.turn(s.eye, true);
      p.play({ at: (o) => (o.set(STAND), me) });
      window.me = me;
    }, who[x]);
    for (let y = 0; y < moods.length; y++) {
      const at = await page.eval((m) => {
        me.face = m;
        for (let i = 0; i < 18; i++) rip.step(1 / 60);
        const a = s.people[0].a.B.head,
          v = a.getWorldPosition(rip.cam.position.clone());
        v.y += 0.09;
        const q = rip.R.project(v, v.clone());
        return [q.x, q.y];
      }, moods[y]);
      const w = H * 0.36,
        r = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 86, clip: { x: at[0] * W - w / 2, y: at[1] * H - w / 2, width: w, height: w, scale: c / w } }); // prettier-ignore
      await page.eval(
        async ([data, x, y, c, t]) => {
          const m = new Image();
          m.src = 'data:image/jpeg;base64,' + data;
          await m.decode();
          pen.drawImage(m, x, y, c, c);
          pen.fillStyle = '#1e1b45';
          pen.fillText(t, x + 5, y + 14);
        },
        [r.data, x * c, y * c, c, (x ? '' : moods[y] + ' ') + (y ? '' : who[x])],
      );
    }
  }
  const f = path.resolve('previews/stage', (E.NAME || 'faces') + '.jpg');
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, Buffer.from(await page.eval(() => sheet.toDataURL('image/jpeg', 0.9).split(',')[1]), 'base64'));
  log('saved ' + f);
};
