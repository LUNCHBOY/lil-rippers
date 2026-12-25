// Every screen that happens in the home, one picture each: is the house still a good room for it?   ONLY=title,hub,box,bench,start,roam
export default async ({ page, shot, wait }) => {
  const only = (process.env.ONLY || 'title,hub,box,bench,roam').split(',');
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await page.play('title');
  await page.eval(async () => {
    const { save } = await import('/js/rip/ui/deps.js'),
      { SAMPLES } = await import('/js/rip/words.js');
    rip.save = null;
    const S = save();
    for (let i = 0; i < 3; i++) S.first('p02', { ...SAMPLES[i % 3] });
  });
  for (const s of only) {
    await page.play(s, s === 'roam' ? { at: 'home', door: 'alley' } : {});
    await page.run(1.4);
    await wait(300);
    await shot('screen-' + s);
  }
};
