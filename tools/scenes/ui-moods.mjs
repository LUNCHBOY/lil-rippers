// Everybody's head close by, as each screen really shows it: the title's three, and all fourteen on the hub and where you pick yourself.
// Big open eyes, brows level or up, a real smile, for every one of them (docs/BATTLE.md 3).    ONLY=title,hub,start,cup
// cup: the cut-out pictures of versus and online
import { seed } from './ui-box.mjs';
export default async ({ page, shot, log, wait }) => {
  const only = (process.env.ONLY || 'title,hub,start,cup').split(',');
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await page.play('title');
  await wait(1200);
  await page.run(1);
  // the same view through a longer lens: k-th person from the left. Returns how many there are
  const near = (k) =>
    page.eval((k) => {
      const c = rip.cam,
        heads = [];
      c.clearViewOffset();
      c.updateMatrixWorld();
      rip.scene.traverse((o) => {
        if (o.name !== 'face' || !o.skeleton) return;
        for (let q = o; q; q = q.parent) if (!q.visible) return;
        const b = o.skeleton.bones.find((b) => b.name === 'head'),
          up = (y) => b.localToWorld(c.position.clone().set(0, y, 0)).project(c),
          a = up(0.1),
          h = up(0.3);
        if (Math.abs(a.x) < 1 && a.z < 1) heads.push([a.x, a.y, Math.abs(h.y - a.y)]);
      });
      const h = heads.sort((a, b) => a[0] - b[0])[k];
      if (h) {
        const W = innerWidth, H = innerHeight, hh = h[2] * H * 0.95, w = (hh * W) / H; // prettier-ignore
        c.setViewOffset(W, H, ((h[0] + 1) / 2) * W - w / 2, ((1 - h[1]) / 2) * H - hh / 2, w, hh);
      }
      document.querySelectorAll('body > *:not(canvas)').forEach((e) => e.contains(document.querySelector('canvas')) || (e.style.opacity = 0)); // prettier-ignore
      return heads.length;
    }, k);
  const show = () => page.eval(`rip.cam.clearViewOffset(); document.querySelectorAll('body > *').forEach((e) => (e.style.opacity = ''))`); // prettier-ignore
  if (only.includes('title')) {
    await shot('mood-title');
    for (let k = 0; k < 3; k++) {
      log('title: ' + (await near(k)) + ' heads');
      await page.run(0.05);
      await shot('mood-title-' + k);
    }
    await show();
  }
  await page.eval(seed(1));
  for (const s of ['hub', 'start'])
    if (only.includes(s)) {
      if (s === 'start') await page.play('start'), await page.run(0.5), await wait(600);
      for (let i = 0; i < 14; i++) {
        const id = 'p' + String(i + 1).padStart(2, '0');
        if (s === 'hub') {
          await page.eval((id) => void (rip.save.data.who = id), id);
          await page.play('menu');
        } else await page.eval(`document.querySelectorAll('.names button')[${i}].focus()`);
        await page.run(0.9);
        if (!(await near(0))) log(s, id, 'no head');
        await page.run(0.05);
        await shot(`mood-${s}-${id}`);
        await show();
      }
    }
  if (only.includes('cup')) {
    await page.eval(async () => {
      const { reel, who } = await import('/js/rip/cup/people.js'),
        d = document.createElement('div');
      d.style.cssText = 'position:fixed;inset:0;background:#5b3b6b;display:grid;grid-template-columns:repeat(7,1fr);align-content:start;z-index:9'; // prettier-ignore
      document.body.append(d);
      for (let i = 1; i < 15; i++) {
        const f = reel(rip.R, who('p' + String(i).padStart(2, '0')), { n: 1, w: 560, h: 560, mid: 0.86, tall: 0.3, turn: i % 2 ? 0.42 : -0.42, start: 0.8 }); // prettier-ignore
        await f.ready;
        f.canvas.style.width = '100%';
        f.canvas.style.objectFit = 'contain';
        d.append(f.canvas);
      }
    });
    await shot('mood-cup');
    // the one whose smile is easily lost under a moustache, as large as in versus
    await page.eval(
      `(()=>{const d=document.body.lastElementChild,c=d.children[7];d.style.display='block';c.style.width='540px';d.replaceChildren(c)})()`,
    );
    await shot('mood-cup-p08');
  }
};
