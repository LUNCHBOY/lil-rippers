// A real start on a phone, with fingers only: does the stick walk, and steer a battle?  UP=1 upright
export default async ({ page, shot, wait, log }) => {
  const up = process.env.UP === '1';
  await page.send('Emulation.setDeviceMetricsOverride', { width: up ? 390 : 844, height: up ? 844 : 390, deviceScaleFactor: 2, mobile: true, screenOrientation: up ? { type: 'portraitPrimary', angle: 0 } : { type: 'landscapePrimary', angle: 90 } });
  await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await page.send('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1', platform: 'iPhone' });
  await page.goto('/');
  const G = `window`,
    I = (c) => page.eval(`${G}.eval(${JSON.stringify(c)})`),
    P = ([x, y]) => [x, y],
    T = (type, ...p) => page.send('Input.dispatchTouchEvent', { type, touchPoints: p.map((q, id) => ({ x: P(q)[0], y: P(q)[1], id })) });
  await page.until(`${G}.rip?.ready`, 60000);
  await I(`window.L=[]; for (const t of ['pointerdown','pointermove','pointerup','pointercancel','blur']) addEventListener(t,(e)=>L.push(t.slice(-4)+':'+Math.round(e.clientX)+','+Math.round(e.clientY)+'>'+(e.target.id||e.target.className||e.target.tagName)),true);0`);
  const press = async (q) => {
    const p = await I(`(()=>{const e=[...document.querySelectorAll('button')].filter(b=>(b.textContent.trim().toLowerCase()===${JSON.stringify(q.toLowerCase())}||(${JSON.stringify(q)}[0]==='.'&&b.matches(${JSON.stringify(q)})))&&b.offsetWidth).at(-1);if(!e)return null;const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`).catch(() => null);
    if (!p) return log('not there:', q);
    await T('touchStart', p); await wait(60); await T('touchEnd'); await wait(1300);
  };
  log('frame', await page.eval(`!!document.querySelector('#game')`), 'classes', await I('document.documentElement.className'));
  await wait(1000);
  if (up) { await shot('turn'); await T('touchStart', [195, 420]); await wait(60); await T('touchEnd'); await wait(400); log('note gone', await I(`!document.querySelector('#turn')`)); }
  await press('.sheet.home .hot');
  await press('Play offline');
  await press('Pick');
  await press('.one');
  await press('Next'); await press('Next');
  log('at', await I('rip.name'), await I(`[...document.querySelectorAll('button')].filter(b=>b.offsetWidth).map(b=>b.textContent.trim()).join('|')`));
  for (const q of ['Rip', 'Done', 'Go', 'Start']) if ((await I('rip.name')) === 'start') await press(q);
  if ((await I('rip.name')) !== 'hub') await I(`(async()=>{ const { save } = await import('./js/rip/ui/deps.js'), { SAMPLES } = await import('./js/rip/words.js'); if(!save().data.rippers.length) save().first('p02', { ...SAMPLES[0] }); rip.go('hub') })()`);
  await wait(6000);
  const me = () => I(`JSON.stringify([rip.name, +rip.screen.me?.x.toFixed(2), +rip.screen.me?.z.toFixed(2)])`);
  const drag = async (sec) => {
    await I('L.length=0');
    await T('touchStart', [90, 300]);
    for (let i = 1; i <= 8; i++) { await T('touchMove', [90, 300 - i * 7]); await wait(20); }
    await wait(sec * 1000);
    log('events', (await I('L.slice(0,3).concat(L.slice(-2)).join(" ")')));
  };
  log('walk before', await me());
  await drag(1.2);
  await shot('walk');
  await T('touchEnd');
  log('walk after', await me());
  // a finger whose end is never told: does the next one still work?
  await I(`dispatchEvent(new PointerEvent('pointerdown',{pointerId:77,pointerType:'touch',isPrimary:true,clientX:80,clientY:300,bubbles:true}));0`);
  await drag(0.6); await T('touchEnd'); log('after a lost finger', await me());
  await I(`import('./js/rip/ui/menu.js').then((m) => m.toBattle(rip, { arena: 'round' }))`);
  await wait(5000);
  await T('touchStart', [up ? 195 : 420, 250]); await wait(500); await T('touchEnd'); await wait(1500);
  await drag(0.4);
  await shot('fight');
  log('battle', await I(`(()=>{const s=rip.screen;const h=s.hands||s.parts?.hands;return rip.name+' '+JSON.stringify(h&&{th:h.thumb,dev:h.device})+' stick '+document.querySelector('.stick')?.className})()`));
  await T('touchEnd');
};
