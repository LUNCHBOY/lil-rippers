// The people in the sea at Malibu, close by: the camera goes along with one of them. One picture for each moment, all in one sheet.
//   node tools/look.mjs tools/scenes/surfers.mjs --out previews/surfers      WHO=0,1  DO=wait,catch,ride,fall,shore  FAR=5
import fs from 'node:fs';
import path from 'node:path';
import { arrive } from './timp-look.mjs';
const E = process.env,
  AT = { far: [0.2], wait: [0.5, 2, 4, 6, 8, 10], catch: [0.4, 0.8, 1.2, 1.6, 2, 2.4], ride: [0.1, 0.3, 0.6, 1, 1.8, 3], fall: [0.1, 0.3, 0.5, 1.4, 1.8, 2.1], shore: [0.5, 3, 6, 9, 11, 14, 17, 20] };
export default async ({ page, log }) => {
  await arrive(page, log, 'malibu');
  await page.run(7);
  await page.eval((far) => {
    const { view } = rip.screen,
      own = view.follow;
    window.film = null;
    rip.ui.style.visibility = 'hidden';
    view.follow = function (...a) {
      own.apply(this, a);
      if (!film) return;
      const c = rip.cam,
        [x, y, z, dx, dz] = film();
      c.position.set(x + dx * far, y + 1.3, z + dz * far);
      c.lookAt(x, y + 0.75, z);
      c.updateMatrixWorld(true);
    };
    window.of = (i) => rip.place.group.getObjectByName('board ' + i).userData.of;
  }, +E.FAR || 5);
  const out = path.resolve(E.OUT || 'previews/surfers');
  fs.mkdirSync(out, { recursive: true });
  for (const what of (E.DO || 'wait,catch,ride,fall').split(','))
    await page.eval((n, rows) => {
      const c = (window.sheet = document.createElement('canvas'));
      c.width = n * 420;
      c.height = rows * 300;
    }, AT[what].length, (E.WHO || '0,1').split(',').length),
      await (async () => {
        for (const [row, i] of (E.WHO || '0,1').split(',').entries()) {
          await page.eval((i, what) => {
            if (what === 'shore') return void (film = () => { const p = rip.place.group.getObjectByName('shore ' + i).userData.of, s = p.w?.s || { x: 24, y: 0.5, z: 0 }; return [s.x, s.y, s.z, -0.35, 0.94]; }); // prettier-ignore
            const p = of(+i);
            film = () => [p.x, p.y, p.z, 0.55, 0.83];
            if (what === 'wait') return;
            (p.is = what === 'fall' ? 'ride' : what), (p.t = 0), (p.falls = what === 'fall' ? 0 : 99), (p.carve = 1), (p.k = 0), (p.dir = p.x > 13 ? -1 : 1);
          }, i, what); // prettier-ignore
          let t = 0;
          for (const [col, at] of AT[what].entries()) {
            await page.run(at - t);
            t = at;
            await page.eval((x, y) => {
              const s = rip.R.r.domElement,
                w = (s.height * 420) / 300;
              rip.step(1e-4);
              sheet.getContext('2d').drawImage(s, (s.width - w) / 2, 0, w, s.height, x, y, 420, 300);
            }, col * 420, row * 300); // prettier-ignore
          }
        }
        const data = await page.eval(() => sheet.toDataURL('image/jpeg', 0.9));
        fs.writeFileSync(path.join(out, what + '.jpg'), Buffer.from(data.split(',')[1], 'base64'));
        log('saved', what);
      })();
  log('errors:', JSON.stringify(page.errors.slice(0, 6)));
};
