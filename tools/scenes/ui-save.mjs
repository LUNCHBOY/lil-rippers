// Trouble with the save, and starting over.
export default async ({ page, shot, wait }) => {
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await page.play('title'); // first: starting up puts the real save in, over anything set before
  const S = `(await import('./js/rip/progress/save.js'))`,
    mem = `(m=>({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}))`;
  await page
    .eval(`(async()=>{ rip.save=${S}.open(${mem}(new Map([['lil-rippers','{broken']]))); return rip.save.trouble })()`)
    .then((t) => console.log('trouble:', t));
  await page.play('title');
  await page.run(1.2);
  await wait(300);
  await shot('trouble-title');
  const line = () => page.eval(`document.querySelector('.trouble:not([hidden])')?.textContent || 'NO LINE'`);
  console.log('title says:', await line());
  await page.eval(
    `(async()=>{ rip.save=${S}.open(${mem}(new Map())); rip.save.first('p08',{core:'cat',name:'Lady Trouble'}); })()`,
  );
  await page.play('menu');
  await page.eval(`document.querySelector('[data-id=settings]').click()`);
  await page.run(0.5);
  await wait(300);
  await shot('settings-over');
  await page.eval(`[...document.querySelectorAll('.sets button')].find(b=>b.textContent==='Erase').click()`);
  await page.run(0.3);
  await wait(400);
  await shot('start-over');
  console.log('focus on:', await page.eval(`document.activeElement.textContent`));
  await page.eval(`dispatchEvent(new KeyboardEvent('keydown',{code:'Escape'}))`);
  console.log('after Escape:', await page.eval(`rip.save.data.rippers.length+' rippers'`));
  await page.eval(`[...document.querySelectorAll('.sets button')].find(b=>b.textContent==='Erase').click()`);
  await page.eval(`document.querySelector('.ask .hot').click()`);
  await page.run(0.5);
  console.log(
    'after Erase all:',
    await page.eval(
      `rip.save.data.rippers.length+' rippers, '+rip.save.data.coins+' coins, page '+document.querySelector('.pg').className`,
    ),
  );
};
