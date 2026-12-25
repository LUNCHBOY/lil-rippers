// The title and the hub, and the hub from each of its choices.  ONLY=title,hub,settings
const only = (process.env.ONLY || 'title,settings,hub').split(',');
export default async ({ page, shot, wait }) => {
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await page.play('title');
  await page.eval(async () => {
    const { save } = await import('/js/rip/ui/deps.js'),
      { SAMPLES } = await import('/js/rip/words.js');
    rip.save = null;
    const S = save();
    window.fill = (n = 1, who = 'p02') => {
      for (let i = 0; i < n; i++) {
        S.first(who, { ...SAMPLES[(i + 1) % 3] });
      }
    };
  });
  if (only.includes('title')) {
    await page.play('title');
    await page.run(1.2);
    await wait(900);
    await shot('title-new');
  }
  await page.eval('fill()');
  if (only.includes('title')) {
    await page.play('title');
    await page.run(1.2);
    await wait(900);
    await shot('title');
  }
  if (only.includes('settings')) {
    await page.eval(`document.querySelector('.menu').lastChild.click()`);
    await page.run(0.4);
    await shot('settings');
    await page.eval(`document.querySelectorAll('.sheet [role=tab]')[1].click()`);
    await page.run(0.3);
    await shot('settings-controls');
  }
  if (only.includes('hub')) {
    await page.play('menu');
    await page.run(1);
    await shot('hub-battle');
    for (const id of ['cup', 'box', 'shop', 'online']) {
      await page.eval((id) => document.querySelector(`[data-id=${id}]`).focus(), id);
      await page.run(1.6);
      await shot('hub-' + id);
    }
  }
};
