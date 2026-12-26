// node tools/look.mjs tools/scenes/check-journal.mjs
import assert from 'node:assert/strict';
import { seed } from './ui-box.mjs';

export default async ({ page, wait, log, shot }) => {
  const size = (width, height) =>
    page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
  await size(667, 375);
  await page.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await page.goto('/');
  await page.play('title');
  await page.eval(`(async()=>{ await ${seed(3)}; (await import('./js/rip/tour/cities.js')).TEST.all = true; })()`);
  const cities = await page.eval("import('./js/rip/screens.js').then(m => m.CITIES)");
  for (const at of cities) {
    await page.eval(async (id) => { (await import('./js/rip/tour/index.js')).tour(rip).go(id); }, at);
    await page.play('roam', { at });
    await page.until('rip.screen.folk?.you && rip.screen.town?.state');
    await page.run(.25);
    const counts = await page.eval(() => {
      const { town, folk } = rip.screen;
      return [town.state.marks.filter(m => folk.of(m.who)).length, document.querySelectorAll('.townmarks .on').length];
    });
    log(at, counts);
    assert.equal(counts[0], 5);
    // Put a rival in clear view even if the entrance faces away from everybody.
    const visible = await page.eval(() => {
      const { town, folk, me } = rip.screen;
      const { cam } = rip;
      for (const m of town.state.marks) {
        const person = folk.of(m.who);
        const { x, y, z } = person.s;
        for (let i = 0; i < 8; i++) {
          const a = i * Math.PI / 4;
          me.x = x + 4 * Math.sin(a);
          me.z = z + 4 * Math.cos(a);
          cam.position.set(me.x, y + person.high, me.z);
          cam.lookAt(x, y + person.high, z);
          cam.updateMatrixWorld();
          m.look = 0;
          town.update(1 / 60);
          const rect = m.n.getBoundingClientRect();
          if (m.n.classList.contains('on') && rect.width >= 20 && rect.bottom < innerHeight / 2) return true;
        }
      }
      return false;
    });
    assert.ok(visible, at);
    if (at !== 'mexico') continue;
    await wait(300);
    await shot('marks');
    assert.ok(counts[1] > 0);
    for (const [w, h] of [[667, 375], [390, 844]]) {
      await size(w, h);
      await page.eval("document.querySelector('#turn')?.remove()");
      await page.play('tour', { page: at, back: { at } });
      await wait(500);
      const pt = await page.eval(() => {
        const b = document.querySelector('.tpass .tback'), r = b.getBoundingClientRect();
        const x = r.x + r.width / 2, y = r.y + r.height / 2;
        return r.width >= 44 && r.height >= 44 && document.elementFromPoint(x,y) === b && { x, y };
      });
      await shot('book-' + w);
      assert.ok(pt);
      await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pt] });
      await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.until("rip.name === 'roam' && !document.querySelector('.tpass') && rip.screen.town?.state");
      await page.run(.3);
      log('Closed', w, h);
    }
    await size(667, 375);
  }
};
