// The very first start, step by step.  ONLY=who,core,paint,name,off
const only = (process.env.ONLY || 'who,core,paint,name,off').split(',');
export default async ({ page, shot, wait }) => {
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await page.play('title');
  if (only.includes('who')) {
    await page.play('start');
    await wait(200);
    await page.run(1.4);
    await wait(300);
    await shot('start-who');
    await page.eval(`document.querySelectorAll('.names button')[6].focus()`);
    await wait(150);
    await page.run(0.8);
    await wait(300);
    await shot('start-who-2');
    await page.eval(`document.querySelector('.go button').click()`);
    await page.run(0.5);
    await wait(400);
    await shot('start-who-picked');
  }
  if (only.includes('core')) {
    await page.play('start', { step: 'core' });
    await page.run(1);
    await wait(300);
    await shot('start-core');
    await page.eval(`document.querySelectorAll('.one')[2].focus()`);
    await page.run(0.8);
    await wait(300);
    await shot('start-core-2');
  }
  if (only.includes('paint')) {
    await page.play('start', { step: 'paint' });
    await page.run(1);
    await wait(300);
    await shot('start-paint');
    await page.eval(`[...document.querySelectorAll('button')].find(b=>b.textContent==='Surprise me').click()`);
    await page.run(0.6);
    await wait(200);
    await shot('start-paint-2');
  }
  if (only.includes('name')) {
    await page.play('start', { step: 'name' });
    await page.run(1);
    await wait(300);
    await shot('start-name');
    if (!(await page.eval(`document.querySelectorAll('.chips button').length`))) throw new Error('no names to pick: ' + (await page.eval(`rip.ui.textContent.slice(0, 200)`)) + page.errors.join(' | ')); // prettier-ignore
    await page.eval(`document.querySelectorAll('.chips button')[2].click()`);
  }
  if (only.includes('off')) {
    await page.eval(`document.querySelector('.go .hot').click()`);
    await page.run(1.4);
    await wait(900);
    await shot('start-off');
  }
};
