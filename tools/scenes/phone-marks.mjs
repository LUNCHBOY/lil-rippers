// node tools/look.mjs tools/scenes/phone-marks.mjs
import assert from 'node:assert/strict';
import { seed } from './ui-box.mjs';

export default async ({ page, wait, shot, log }) => {
  const size = (width, height) =>
    page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
  await size(844, 390);
  await page.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await page.goto('/');
  await page.play('title');
  await page.eval(seed(1));
  await page.play('roam', { at: 'alley' });
  await page.until('rip.screen.folk?.you && rip.screen.town?.state');
  await page.run(.7);
  await wait(800);
  await shot('alley-phone');
  const ids = () => page.eval(() => rip.screen.town.state.marks.map(m => m.who).sort());
  assert.deepEqual(await ids(), ['n1','n2','n3','n4','n5','n6','n7','n8']);
  for (const id of ['n1', 'n7']) {
    // At talking distance, looking at the neighbour from the third-person camera.
    const clip = await page.eval((id) => {
      const { town, folk, me } = rip.screen, { cam } = rip;
      const m = town.state.marks.find(m => m.who === id);
      const p = folk.of(id), { x, y, z } = p.s;
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6;
        me.x = x + 1.5 * Math.sin(a);
        me.z = z + 1.5 * Math.cos(a);
        cam.position.set(x + 4 * Math.sin(a), y + p.high, z + 4 * Math.cos(a));
        cam.lookAt(x, y + p.high, z);
        cam.updateMatrixWorld();
        m.look = 0;
        town.update(1 / 60);
        if (m.on) {
          const r = m.n.getBoundingClientRect();
          return { x: r.left, y: r.top - 8, width: r.width, height: r.height + 8, scale: 1 };
        }
      }
    }, id);
    assert.ok(clip, id);
    await wait(350);
    const { data } = await page.send('Page.captureScreenshot', { format: 'png', clip });
    const count = await page.eval(async (png, colour) => {
      const image = new Image();
      image.src = 'data:image/png;base64,' + png;
      await image.decode();
      const c = document.createElement('canvas').getContext('2d');
      c.drawImage(image, 0, 0);
      const a = c.getImageData(0, 0, image.width, image.height).data;
      let pixels = 0;
      for (let i = 0; i < a.length; i += 4) {
        if (colour.every((v, j) => Math.abs(a[i+j] - v) < 4)) pixels++;
      }
      return pixels;
    }, data, id === 'n1' ? [47,157,143] : [242,85,44]);
    log(id, count, 'marker pixels');
    assert.ok(count > 12);
    await page.eval((id) => { rip.place.met(id); }, id);
  }
  assert.ok(!(await ids()).includes('n1') && (await ids()).includes('n7'));
  await page.eval(async () => {
    const { tour } = await import('./js/rip/tour/index.js');
    rip.save.data.stats.wins = 3;
    tour(rip).go('mexico');
  });
  await page.play('roam', { at: 'mexico' });
  await page.until('rip.screen.town?.state && rip.screen.folk?.you');
  await page.run(.6);
  await page.eval(async () => { (await import('./js/rip/ui/found.js')).tally(rip, { n: 5, have: 2 }); });
  for (const [w,h] of [[844,390],[568,320],[390,844],[1280,720]]) {
    await size(w,h);
    await page.eval("document.querySelector('#turn')?.remove()");
    await wait(650);
    const gap = await page.eval(() => {
      const a = document.querySelector('.townpips'), b = document.querySelector('.stats.edge .tally');
      return a.checkVisibility({opacityProperty:true}) && b.checkVisibility({opacityProperty:true})
        && b.getBoundingClientRect().top - a.getBoundingClientRect().bottom;
    });
    log(w,h,'gap',gap);
    await shot('tallies-' + w);
    assert.ok(gap >= 6);
  }
};
