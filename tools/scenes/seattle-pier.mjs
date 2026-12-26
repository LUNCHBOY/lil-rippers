// Headless trip to Seattle's waterfront. Run with tools/look.mjs.
import assert from 'node:assert/strict';
export default async ({ page, log, shot, wait }) => {
  await page.play();
  await page.eval(async () => {
    if (!rip.save.data.rippers.length) rip.save.first('p04', { core: 'cat', name: 'Picnic' });
    (await import('/js/rip/tour/cities.js')).TEST.all = true;
    (await import('/js/rip/tour/index.js')).tour(rip).go('seattle');
    await rip.visit('seattle');
    await rip.go('roam', { at: 'seattle' });
  });
  await wait(700);
  await page.run(1.35);
  const say = async () => log(await page.eval('document.body.innerText.slice(-190)'));
  const pose = async (name, x, y, z, yaw, pitch = -0.15) => {
    await page.eval(
      (x, y, z, yaw, pitch) => {
        const { body, view } = rip.screen;
        body.put(x, y, z, yaw);
        view.yaw = yaw;
        view.pitch = pitch;
        view.snap();
      },
      x,
      y,
      z,
      yaw,
      pitch,
    );
    await page.run(0.42);
    await shot(name);
  };
  const city = (name, x, y, z, yaw, pitch) => pose(name, -x, y, -160 - z, yaw + Math.PI, pitch);
  const press = async () => {
    await page.key('KeyE');
    await page.run(0.08);
    await page.key('KeyE', false);
    await page.run(0.07);
  };
  const mode = process.env.SHOW || 'views,wheel,lookout,fish';
  const deck = -13.05;
  if (mode.includes('views')) {
    await pose('overlook', 0.9, 0, -4.7, Math.PI, -0.27);
    await pose('beach', -13, -13.95, -19.5, 2.15, -0.09);
    await pose('gate', 10.8, -14, -20, Math.PI, -0.035);
    await pose('terminal', 27, deck, -110.8, 0, 0.07);
    await city('walk', 10.8, deck, -35.7, -2.53, 0.015);
    await city('aquarium', -0.86, deck, -42.65, Math.PI, 0.12);
    await city('market', 9.2, deck + 6.35, -37.82, -0.27, 0.19);
    await city('pavilion', -0.86, deck, -46, 0, 0.19);
    await city('city', -3.9, deck + 6.35, -38.22, -0.53, 0.19);
    await city('needle', 24, deck, -52, 1.43, 0.15);
    await city('rainier', -25.7, deck, -53.05, -1.33, 0.14);
    await city('stairs', 14, deck, -52.87, 0.45, 0.17);
    await city('north', 21.5, deck, -45, 1.54, 0.09);
    await city('play', -14, deck, -43.6, 0.13, 0.19);
    await city('wheel', -13, deck, -43, -2.56, 0.38);
  }
  if (mode.includes('wheel')) {
    await city('platform', -18, deck, -48.58, Math.PI, -0.09);
    await say();
    await press();
    await page.run(0.36);
    await shot('boarding');
    assert(await page.eval('!!rip.screen.me.ride'));
    await page.run(4.63);
    await shot('rising');
    await page.run(4.83);
    await shot('sky');
    assert(await page.eval('rip.screen.me.y > 3'));
    await page.run(10.54);
    await shot('exit');
    assert(!(await page.eval('rip.screen.me.ride')));
    await say();
  }
  if (mode.includes('lookout')) {
    await city('lookout', 6.9, -6.7, -38.16, Math.PI);
    await say();
    await press();
    await page.run(2.23);
    await shot('breach');
    assert(await page.eval('Math.abs(rip.screen.me.x + 6.9) < 0.1 && rip.screen.me.z > -121.6'));
  }
  if (mode.includes('fish')) {
    await city('fishing', 25.4, deck, -53.7, Math.PI);
    await say();
    await press();
    await page.run(0.77);
    await shot('cast');
    for (let j = 0; j < 3; j++) {
      for (let i = 0; i < 30; i++) {
        if (await page.eval("document.body.innerText.includes('A bite!')")) break;
        await page.run(0.22);
      }
      await say();
      if (!j) await shot('bite');
      await press();
      await page.run(0.48);
      if (!j) await shot('catch');
    }
    await page.run(0.99);
    await say();
    await shot('win');
    assert(await page.eval("document.body.innerText.includes('Three salmon')"));
  }
  if (mode.includes('cancel')) {
    await city('cat', 3.6, deck + 6.35, -35.16, 0, -0.16);
    await say();
    await press();
    await city('early', 25.4, deck, -53.7, Math.PI);
    await press();
    await page.run(0.7);
    await press();
    await page.run(0.2);
    assert(await page.eval("document.body.innerText.includes('Too early!')"));
    await city('short', -18, deck, -48.58, Math.PI, -0.09);
    await press();
    await page.run(5);
    assert(await page.eval('!!rip.screen.me.ride'));
    await press();
    await page.run(0.6);
    assert(await page.eval('!rip.screen.me.ride && rip.screen.me.y < -12.6'));
  }
  assert.deepEqual(page.errors, []);
};
