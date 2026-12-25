// The whole first start without a mouse, once with a controller and once with the keyboard, until a battle is on. Then box and bench.
export default async ({ page, shot, wait }) => {
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await page.play('title');
  await page.eval(`(async()=>{ const {open}=await import('./js/rip/progress/save.js'); window.anew=()=>{const m=new Map(); rip.save=open({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)})};
    window.pad={axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0})),connected:true,mapping:'standard'}; window.realPads=rip.pads; })()`);
  const at = () =>
    page.eval(
      `rip.name+' / '+document.querySelector('.pg')?.className+' / '+(document.activeElement.getAttribute('aria-label')||document.activeElement.textContent||document.activeElement.tagName).trim().slice(0,22)`,
    );
  const B = { ok: 0, back: 1, alt: 3, prev: 4, next: 5, up: 12, down: 13, left: 14, right: 15 },
    K = {
      ok: 'Enter',
      back: 'Escape',
      alt: 'KeyR',
      prev: 'KeyQ',
      next: 'KeyE',
      up: 'ArrowUp',
      down: 'ArrowDown',
      left: 'ArrowLeft',
      right: 'ArrowRight',
    };
  for (const how of ['pad', 'keys']) {
    await page.eval(`anew(); rip.pads=${how === 'pad' ? '()=>[pad]' : '()=>[]'}`);
    const press = async (k) => {
      if (how === 'pad') {
        await page.eval(`pad.buttons[${B[k]}].pressed=true`);
        await page.run(0.05);
        await page.eval(`pad.buttons[${B[k]}].pressed=false`);
      } else {
        // real keys, through the browser, so that Enter presses the button that has the focus
        const code = K[k],
          key = code
            .replace('Key', '')
            .toLowerCase()
            .replace('enter', 'Enter')
            .replace('escape', 'Escape')
            .replace(/^arrow(.)/, (_, c) => 'Arrow' + c.toUpperCase());
        const vk = {
          Enter: 13,
          Escape: 27,
          ArrowLeft: 37,
          ArrowUp: 38,
          ArrowRight: 39,
          ArrowDown: 40,
          KeyR: 82,
          KeyQ: 81,
          KeyE: 69,
        }[code];
        await page.send('Input.dispatchKeyEvent', {
          type: 'keyDown',
          code,
          key,
          windowsVirtualKeyCode: vk,
          ...(code === 'Enter' && { text: '\r' }),
        });
        await page.send('Input.dispatchKeyEvent', { type: 'keyUp', code, key, windowsVirtualKeyCode: vk });
      }
      await page.run(0.25);
      await wait(60);
    };
    const say = async (w) => console.log(how.padEnd(5), w.padEnd(16), await at());
    await page.play('title');
    await say('title');
    await press('ok');
    await wait(200);
    await say('play');
    await press('down');
    await press('right');
    await say('down, right');
    await press('ok');
    await page.run(1.6);
    await say('picked');
    await press('right');
    await say('right');
    await press('ok');
    await page.run(0.3);
    await say('core taken');
    await press('right');
    await press('ok');
    await press('alt');
    await say('colour, surprise');
    for (let i = 0; i < 12 && !/ Next$/.test(await at()); i++) await press('down');
    await say('down to Next');
    await press('ok');
    await say('name');
    await press('down');
    await say('down');
    await press('ok'); // a suggestion
    for (let i = 0; i < 8 && !/ Done$/.test(await at()); i++) await press('down');
    await say('down to Done');
    await press('ok');
    await page.run(3.2);
    await wait(1500);
    await page.run(0.3);
    await say('off');
    console.log(
      how,
      'owns:',
      await page.eval(
        `JSON.stringify(rip.save.data.rippers.map(r=>[r.name,r.core,r.paint.pattern]))+' as '+rip.save.data.who`,
      ),
    );
    await shot('hands-' + how + '-battle');
    await page.play('menu');
    await press('down');
    await press('down');
    await say('hub, 2 down');
    await press('ok');
    await wait(150);
    await say('box');
    await press('right');
    await say('right');
    await press('left');
    await press('ok');
    await say('ok on ripper');
    await press('ok');
    await wait(200);
    await say('bench');
    await press('next');
    await say('next tab');
    await press('back');
    await wait(150);
    await say('back');
    await press('back');
    await wait(150);
    await say('back');
  }
};
