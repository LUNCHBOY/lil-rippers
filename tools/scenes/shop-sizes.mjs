// Large text, and a controller all the way through: buy something without touching a key
export default async ({ page, shot, log }) => {
  await page.play();
  await page.eval(
    (big) => {
      const S = rip.save;
      if (!S.data.rippers.length) S.first('juno', { core: 'crab', name: 'Biscuit' });
      S.data.coins = 700;
      S.data.settings.text = big;
      S.data.settings.shop = { been: 1 };
      window.pad = { axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
      rip.pads = () => [pad];
      return rip.go('shop');
    },
    +(process.env.TEXT || 1),
  );
  await page.run(4);
  await shot('size-counter');
  const press = async (i) => {
    await page.eval((i) => (pad.buttons[i].pressed = true), i);
    await page.run(0.05);
    await page.eval((i) => (pad.buttons[i].pressed = false), i);
    await page.run(0.9);
  };
  const where = () => page.eval(() => [document.activeElement.dataset.id || document.activeElement.textContent, document.querySelector('.ware h2')?.textContent, rip.save.data.coins, rip.name].join(' | ')); // prettier-ignore
  log('start', await where());
  await press(5);
  log('RB', await where());
  await shot('size-cores');
  await press(5);
  await press(15);
  log('RB, right', await where());
  await press(3);
  log('Y', await where());
  await press(0);
  log('A', await where());
  await press(0);
  await page.run(3);
  log('A', await where());
  await shot('size-bought');
  await press(0);
  log('A', await where());
  await page.run(1);
  await press(0);
  await page.run(1);
  log('A', await where());
  await press(1);
  await page.run(2.2);
  log('B', await where());
};
