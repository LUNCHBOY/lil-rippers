// Verify both slips and the return crossing using the live interaction prompts.
import assert from 'node:assert/strict';
export default async ({ page, shot, log }) => {
  await page.play();
  await page.eval(async () => {
    if (!rip.save.data.rippers.length) rip.save.first('p04', { core: 'cat', name: 'Biscuit' });
    (await import('/js/rip/tour/cities.js')).TEST.all = true;
    (await import('/js/rip/tour/index.js')).tour(rip).go('seattle');
    await rip.go('roam', { at: 'seattle' });
  });
  await page.run(1);
  await shot('trail');
  const hud = () => page.eval('document.body.innerText');
  const pose = () => page.eval('(()=>{const {x,y,z,ride}=rip.screen.me;return [x,y,z,ride]})()');
  const use = async () => {
    await page.key('KeyE');
    await page.run(0.09);
    await page.key('KeyE', false);
    await page.run(0.2);
  };
  await page.eval(() => {
    const { body, view } = rip.screen;
    body.put(10.8, -13.05, -28.2, Math.PI);
    view.yaw = Math.PI;
    view.pitch = -0.05;
    view.snap();
  });
  await page.run(0.6);
  await shot('winslow');
  log(await hud(), await pose());
  assert.match(await hud(), /Ferry to Seattle/i);
  await use();
  await page.run(1.6);
  await shot('outbound');
  await page.run(4);
  const [x, y, z, ride] = await pose();
  log([x, y, z, ride]);
  assert.equal(ride, 'seattle.ferry');
  assert.ok(z < -63 && z > -81 && y > -12);
  await shot('sound');
  await page.run(4.5);
  await shot('city');
  await page.run(2.7);
  log(await hud(), await pose());
  await shot('colman');
  const [cx, cy, cz, off] = await pose();
  assert.ok(!off && Math.abs(cx - 27) < 0.3 && Math.abs(cy + 13.05) < 0.17 && cz < -105);
  // Walk back to the slip before taking the return sailing.
  await page.eval(() => {
    const { view } = rip.screen;
    view.yaw = 0;
    view.snap();
  });
  await page.key('KeyW');
  await page.run(0.81);
  await page.key('KeyW', false);
  await page.run(0.62);
  log(await hud(), await pose());
  await shot('return');
  assert.match(await hud(), /Ferry to Bainbridge Island/i);
  await use();
  await page.run(4.2);
  await shot('inbound');
  await use();
  await page.run(0.6);
  log(await hud(), await pose());
  await shot('home');
  const [bx, by, bz, end] = await pose();
  assert.ok(!end && Math.abs(bx - 10.8) < 0.3 && Math.abs(by + 13.05) < 0.17 && bz > -30);
  assert.deepEqual(page.errors, []);
};
