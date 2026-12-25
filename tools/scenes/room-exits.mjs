// Every screen that leads back to the hub really gets there
export default async ({ page, log, shot }) => {
  await page.play('title');
  await page.eval(() => rip.save.first('p01', { core: 'cat', name: 'Pickle' }));
  for (const door of ['online', 'shop', 'cup', 'box']) {
    await page.eval((d) => rip.go('hub', { door: d }), door);
    await page.run(0.2);
    log(door, await page.eval(() => rip.name + (document.querySelector('.notyet') ? ' BROKEN' : ' ok')));
  }
  await page.eval(() => rip.go('shop'));
  await page.run(1);
  await page.eval(() => rip.go('hub', { at: 'shop' }));
  await page.run(0.2);
  log('unknown place:', await page.eval(() => rip.name + (document.querySelector('.notyet') ? ' BROKEN' : ' ok')));
  await shot('exits');
};
