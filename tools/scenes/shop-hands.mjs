// The keyboard all the way through, then a press on a thing on the shelf
export default async ({ page, log }) => {
  await page.play();
  await page.eval(() => {
    const S = rip.save;
    if (!S.data.rippers.length) S.first('juno', { core: 'crab', name: 'Biscuit' });
    S.data.coins = 700;
    S.data.settings.shop = { been: 1 };
    return rip.go('shop');
  });
  await page.run(4);
  const where = () => page.eval(() => [document.activeElement.dataset.id || document.activeElement.textContent, document.querySelector('.ware h2')?.textContent, rip.save.data.coins, rip.name].join(' | ')); // prettier-ignore
  // real keys, from the browser itself: Enter on a button is the browser's own doing
  const VK = { Enter: 13, Escape: 27, ArrowRight: 39 };
  const key = async (code, s = 0.9) => {
    const k = { code, key: code.replace(/^Key/, ''), windowsVirtualKeyCode: VK[code] || code.charCodeAt(3) };
    await page.send('Input.dispatchKeyEvent', { type: 'keyDown', ...k, ...(code === 'Enter' && { text: '\r' }) });
    await page.run(0.05);
    await page.send('Input.dispatchKeyEvent', { type: 'keyUp', ...k });
    await page.run(s);
    log(code, await where());
  };
  log('start', await where());
  await key('KeyE');
  await key('KeyE');
  await key('ArrowRight');
  await key('KeyR');
  await key('Enter');
  await key('Enter', 4);
  await key('Enter', 2);
  await key('Enter', 2);
  // places read off the picture of the weights shelf at 1280 x 720
  for (const [x, y] of [
    [497, 148],
    [700, 148],
    [499, 255],
    [600, 660],
  ]) {
    await page.eval(([x, y]) => {
      const e = document.elementFromPoint(x, y);
      e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: x, clientY: y }));
    }, [x, y]); // prettier-ignore
    await page.run(1);
    log(`press ${x},${y}`, await where());
  }
  await key('Escape', 1);
  await key('Escape', 3);
};
