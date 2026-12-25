// The menu over a screen that goes on, buttons that stay held down, and the title in another place. Place and screen are made up here.
export default async ({ page, shot, wait }) => {
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await page.play('title');
  await page.eval(`(async()=>{
    const {SCREENS,PLACES}=await import('./js/rip/screens.js'), {open}=await import('./js/rip/progress/save.js'), {openMenu}=await import('./js/rip/ui/menu.js');
    const mod=(t)=>URL.createObjectURL(new Blob([t],{type:'text/javascript'})), m=new Map();
    rip.save=open({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}); rip.save.first('p08',{core:'cat',name:'Lady Trouble'});
    window.openMenu=openMenu; window.frames=0;
    window.pad={axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0})),connected:true,mapping:'standard'};
    SCREENS.walk=mod('export default (app)=>({enter(){app.ui.innerHTML="<p class=mine2>walking</p>";app.cam.position.set(-2,1.3,2.5);app.cam.lookAt(0.5,1,0)},update(){window.frames++}})');
    PLACES.alley=mod('export default async (R,app)=>{const p=await (await import("'+location.origin+'/js/rip/home/home.js")).default(R);p.name="alley";p.spots.main={x:-0.4,z:0.2,yaw:Math.PI};return p}');
  })()`);
  const at = () => page.eval(`rip.name+' / '+(document.querySelector('.notyet')?.textContent||document.querySelector('.pg')?.className||'no page')+' / '+document.activeElement.textContent.slice(0,16)`); // prettier-ignore
  const key = async (code, repeat) => {
    const vk = { Enter: 13, Escape: 27, ArrowDown: 40 }[code];
    await page.send('Input.dispatchKeyEvent', { type: 'keyDown', code, key: code, windowsVirtualKeyCode: vk, autoRepeat: !!repeat, ...(code === 'Enter' && { text: '\r' }) }); // prettier-ignore
    if (!repeat)
      await page.send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: code, windowsVirtualKeyCode: vk });
    await page.run(0.2);
  };
  await page.play('walk');
  await page.eval(
    `window.shut=0; window.M=openMenu(rip,{onClose:()=>shut++}); window.cam=rip.cam.position.toArray().join()`,
  );
  await page.run(0.4);
  await shot('menu-over');
  console.log('menu:', await at());
  await key('ArrowDown');
  console.log('down:', await at());
  await page.eval(`document.querySelector('[data-id=settings]').click()`);
  await page.run(0.2);
  console.log('settings open:', await page.eval(`!!document.querySelector('.sheet')`));
  await key('Escape');
  await key('Escape');
  console.log('closed:', await page.eval(`[M.open, shut, document.querySelectorAll('.pg').length, document.querySelector('.mine2').textContent, 'camera still: '+(cam===rip.cam.position.toArray().join()), 'frames '+(frames>10)].join(', ')`)); // prettier-ignore
  await key('ArrowDown');
  console.log('keys after closing:', await at());
  await page.eval(`openMenu(rip,{}); document.querySelector('[data-id=box]').click()`);
  await wait(400);
  await page.run(0.4);
  console.log('box from the menu:', await at());
  await key('Escape');
  await wait(300);
  await page.run(0.2);
  console.log('back out:', await at());
  // held down
  await page.eval(`rip.save.reset(); rip.pads=()=>[pad]`);
  await page.play('title');
  await page.run(0.1);
  await page.eval('pad.buttons[0].pressed=true');
  await page.run(0.1);
  await wait(500);
  await page.run(0.8);
  console.log('A held for a second:', await at());
  await page.eval('pad.buttons[0].pressed=false; rip.pads=()=>[]');
  await page.play('title');
  await page.send('Input.dispatchKeyEvent', {
    type: 'keyDown',
    code: 'Enter',
    key: 'Enter',
    windowsVirtualKeyCode: 13,
    text: '\r',
  });
  await page.run(0.2);
  await wait(500);
  for (let i = 0; i < 5; i++) await key('Enter', true);
  console.log('Enter held:', await at());
  await page.play('title', { at: 'alley' });
  await page.run(1);
  await wait(700);
  await shot('title-alley-standin');
  console.log('title:', await page.eval('rip.place.name'));
};
