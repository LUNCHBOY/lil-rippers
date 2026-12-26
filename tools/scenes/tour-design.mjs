// Play the optional excursions with the same keyboard inputs as the normal HUD.
import assert from 'node:assert/strict';
async function move(page, x, z, yaw, y = 0, pitch = -0.03) {
  await page.eval(
    (x, y, z, a, b) => {
      const { body, view } = rip.screen;
      body.put(x, y, z, a);
      view.yaw = a;
      view.pitch = b;
      view.snap();
    },
    x,
    y,
    z,
    yaw,
    pitch,
  );
  await page.run(0.6);
}
async function key(page, k) {
  await page.key(k);
  await page.run(0.1);
  await page.key(k, false);
  await page.run(0.16);
}

export default async ({ page, shot, log }) => {
  await page.play();
  await page.eval(async () => {
    if (!rip.save.data.rippers.length) rip.save.first('p04', { core: 'cat', name: 'Biscuit' });
    (await import('/js/rip/tour/cities.js')).TEST.all = true;
  });
  async function visit(id, ...args) {
    await page.eval(async (id) => {
      (await import('/js/rip/tour/index.js')).tour(rip).go(id);
      await rip.go('roam', { at: id });
    }, id);
    await page.run(0.9);
    await move(page, ...args);
  }
  const hud = () => page.eval('document.body.innerText');
  const use = () => key(page, 'KeyE');
  const riding = () => page.eval('!!rip.screen.me.ride');
  await visit('cincinnati', 11.56, -6.92, Math.PI / 2, 2.9);
  assert.match(await hud(), /Feed the giraffe/i);
  await shot('deck');
  await use();
  await page.run(0.85);
  await shot('lettuce');
  await page.run(1.4);
  await shot('chew');
  await page.run(2.8);
  await visit('mexico', -30.7, 0.1, -Math.PI / 2);
  assert.match(await hud(), /Play ring toss/i);
  await use();
  await page.run(0.17);
  await shot('aim');
  for (const t of [0, 0.15, 0.17]) {
    await page.run(t);
    await use();
    await page.run(0.26);
    await page.run(0.54);
  }
  assert.match(await hud(), /All three in 3 throws/i);
  await shot('winner');
  await page.run(2.15);
  await use();
  await page.key('KeyW');
  await page.run(0.3);
  await page.key('KeyW', false);
  assert.equal(await page.eval('rip.screen.me.pose'), null);
  await visit('met', 0.35, -61.54, Math.PI);
  await shot('samurai');
  await move(page, -0.55, -64.6, 2.96);
  assert.match(await hud(), /Turn the armor/i);
  await use();
  await page.run(0.29);
  await shot('inspect');
  await page.run(1.6);
  await shot('turn');
  await page.run(4.2);
  await visit('anatolia', 14.1, 8.9, 1.61, 1.05);
  await use();
  assert.ok(await riding());
  await page.run(3);
  await shot('balloon');
  await key(page, 'Space');
  await page.run(3);
  assert.ok(await page.eval('rip.screen.me.y>10'));
  await shot('valley');
  await page.run(15.7);
  assert.ok(!(await riding()));
  assert.ok(await page.eval('Math.abs(rip.screen.me.y-1.05)<.14'));
  await shot('landed');
  assert.deepEqual(page.errors, []);
  log('Giraffe feeding, three ring throws, the armor and the balloon round trip passed.');
};
