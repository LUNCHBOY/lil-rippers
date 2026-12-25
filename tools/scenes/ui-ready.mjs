// Before a battle: the sheet, another ground, another tip, off. From the hub, and from the menu while walking about.
import { seed } from './ui-box.mjs';
export default async ({ page, shot, wait }) => {
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await page.play('title');
  await page.eval(seed(1));
  await page.play('menu');
  await page.run(0.6);
  await page.eval(`document.querySelector('[data-id=battle]').click()`);
  await page.run(0.4);
  await wait(200);
  await shot('ready');
  const h2 = () => page.eval(`document.querySelector('.ready h2').textContent`);
  const key = (code) => page.eval(`dispatchEvent(new KeyboardEvent('keydown',{code:'${code}'}))`);
  const was = [await h2()];
  for (let i = 0; i < 5; i++) {
    await key('KeyE');
    was.push(await h2());
    if (i === 1) await shot('ready-2');
  }
  console.log('grounds:', was.join(', '));
  await page.eval(`document.querySelectorAll('.ready .part')[2].click()`);
  await page.run(0.2);
  await shot('ready-tip');
  console.log(
    'tip now:',
    await page.eval(`rip.save.active().tip+' / '+document.querySelector('.ready .what2').textContent`),
  );
  await page.eval(`[...document.querySelectorAll('.ready .go button')].find(b=>b.textContent==='Bench').click()`);
  await wait(600);
  await page.run(0.4);
  await key('Escape');
  await wait(400);
  await page.run(0.3);
  await page.eval(`document.querySelector('[data-id=battle]').click()`);
  await page.run(0.2);
  console.log('after the bench still:', await h2());
  await page.eval(`document.querySelector('.ready .go .hot').click()`);
  await wait(2500);
  await page.run(0.5);
  await wait(300);
  console.log('battle:', await page.eval(`rip.name+' / '+(document.querySelector('.notyet')?.textContent||'')`));
  await shot('ready-battle');
  await page.play('roam', { at: 'alley' });
  await wait(1500);
  await page.run(0.5);
  await page.eval(`dispatchEvent(new KeyboardEvent('keydown',{code:'Escape'}))`);
  await page.run(0.4);
  console.log('menu while walking:', await page.eval(`!!document.querySelector('.pg.over')`));
  await shot('menu-over');
  await page.eval(`document.querySelector('.pg.over [data-id=battle]')?.click()`);
  await page.run(0.3);
  await shot('ready-over');
  await key('Escape');
  await page.run(0.2);
  console.log(
    'after Esc:',
    await page.eval(
      `rip.name+', sheet '+!!document.querySelector('.ready')+', menu '+!!document.querySelector('.pg.over')`,
    ),
  );
};
