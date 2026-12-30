// Every Big Ripper in every feeling, as the strip that cuts in: one row for each of them.
//   node tools/look.mjs tools/scenes/fx-faces.mjs      RIGHT=1 (from the other side)  OUT=<folder>  WHO=p01,p14   FEEL=dealt,edge   AT=0.42 (seconds)
import fs from 'node:fs';
import path from 'node:path';
export default async ({ page, log }) => {
  const out = process.env.OUT || 'previews/fx';
  fs.mkdirSync(out, { recursive: true });
  await page.play();
  const who = await page.eval(
    async (list) => {
      const { blank } = await import('/js/rip/words.js'),
        { CAST } = await import('/js/cast/index.js');
      await rip.go('battle', { seats: ['cat', 'crab'].map((core, i) => ({ person: ['p01', 'p13'][i], ripper: { ...blank(), id: 'f' + i, core } })), me: 0, seed: 5, skill: 0 }); // prettier-ignore
      rip.screen.now.session.bots = {};
      window.faces = rip.screen.now.fx.faces;
      return list || CAST.map((p) => p.id);
    },
    process.env.WHO?.split(',') || null,
  );
  const feels = (process.env.FEEL || 'dealt,took,cool,edge,saved,spent,lock').split(','),
    at = +process.env.AT || 0.42;
  for (const w of who) {
    await page.eval(
      async ([id, right]) => {
        const { personOf } = await import('/js/cast/index.js');
        faces.people[0] = personOf(id);
        faces.left = right ? 1 : 0;
        faces.list = [[faces.people[0].look, right ? -1 : 1]];
        await faces.warm();
      },
      [w, !!process.env.RIGHT],
    );
    for (const f of feels) {
      await page.eval(
        (feel, at) => {
          const f = faces;
          f.room = () => ({ y: 0.8, n: 0 });
          f.covers = () => false;
          f.a = f.next = null;
          f.over.clear();
          f.begin({ feel, seat: 0, key: 'x' });
          for (let i = 0; i < at * 60; i++) f.one(f.a, 1 / 60, false), f.over.update(1 / 60, f.fx.axes, 0);
          f.update = () => (f.one(f.a, 0, false), f.over.update(0, f.fx.axes, 0));
          rip.step(1e-5);
        },
        f,
        at,
      );
      const r = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 86, clip: { x: process.env.RIGHT ? 720 : 0, y: 0, width: 560, height: 270, scale: 0.8 } }); // prettier-ignore
      fs.writeFileSync(path.join(out, `.faces-${who.indexOf(w).toString().padStart(2, '0')}${feels.indexOf(f)}.jpg`), Buffer.from(r.data, 'base64')); // prettier-ignore
    }
  }
  log(who.length + ' people ' + (await page.eval(`String(rip.err || 'ok')`)));
};
