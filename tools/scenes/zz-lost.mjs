// A finger whose end nobody tells us about: does the stick still work for the next one?
export default async ({ page, wait, log }) => {
  await page.send('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 1, mobile: true });
  await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await page.goto('/');
  await wait(1500);
  const fr = await page.eval(`!!document.querySelector('#game')`),
    G = fr ? `document.querySelector('#game').contentWindow` : 'window',
    I = (c) => page.eval(`${G}.eval(${JSON.stringify(c)})`),
    T = (type, ...p) => page.send('Input.dispatchTouchEvent', { type, touchPoints: p.map(([x, y], id) => ({ x, y, id })) });
  await page.until(`${G}.rip?.ready`, 60000);
  await I(`(async()=>{ const { save } = await import('./js/rip/ui/deps.js'), { SAMPLES } = await import('./js/rip/words.js'); if(!save().data.rippers.length) save().first('p02', { ...SAMPLES[0] }); rip.go('hub') })()`);
  await wait(6000);
  const me = () => I(`JSON.stringify([rip.name, +rip.screen.me?.x.toFixed(2), +rip.screen.me?.z.toFixed(2)])`),
    drag = async (dy) => {
      await T('touchStart', [90, 250]);
      for (let i = 1; i <= 8; i++) { await T('touchMove', [90, 250 + (i * dy) / 8]); await wait(20); }
      await wait(500);
      await T('touchEnd');
      await wait(300);
    };
  log('frame', fr, 'start', await me());
  await drag(-56); log('up', await me());
  await I(`dispatchEvent(new PointerEvent('pointerdown',{pointerId:77,pointerType:'touch',isPrimary:true,clientX:80,clientY:300,bubbles:true}));0`);
  await drag(56); log('down, after a lost finger', await me());
  await drag(-56); log('up again', await me());
};
