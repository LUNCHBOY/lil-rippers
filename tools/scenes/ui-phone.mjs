// A telephone: the frame, upright and sideways, with real fingers.   node tools/look.mjs tools/scenes/ui-phone.mjs --out previews/ui --url none
// PART=1 the frame, fingers, turning it, writing a name   2 the pictures: hub, box, battle   ROOM=ABCD a link   IOS=1 says it is an iPhone
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1'; // prettier-ignore
export default async ({ page, shot, wait, log }) => {
  const part = process.env.PART || '1',
    hold = (up) => page.send('Emulation.setDeviceMetricsOverride', { width: up ? 390 : 844, height: up ? 844 : 390, deviceScaleFactor: 2, mobile: true, screenOrientation: up ? { type: 'portraitPrimary', angle: 0 } : { type: 'landscapePrimary', angle: 90 } }); // prettier-ignore
  await hold(true);
  await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  if (process.env.IOS) await page.send('Emulation.setUserAgentOverride', { userAgent: IPHONE, platform: 'iPhone' });
  await page.goto(process.env.ROOM ? `/?room=${process.env.ROOM}` : '/');
  const G = `document.querySelector('#game').contentWindow`,
    inside = (code) => page.eval(`${G}.eval(${JSON.stringify(code)})`);
  await page.until(`${G}.rip?.ready`, 60000);
  await wait(1500);
  log('outside: rip', await page.eval('String(window.rip)'), location(await page.eval('document.location.href')));
  log(
    'inside:',
    await inside(`[innerWidth, innerHeight, matchMedia('(orientation:landscape)').matches, rip.name].join(' ')`),
  );
  await inside(`window.id = Math.random(); window.saw = []; for (const t of ['pointerdown','pointermove','pointerup','pointercancel']) addEventListener(t, (e) => saw.push([t.slice(7), e.pointerId, Math.round(e.clientX), Math.round(e.clientY), e.target.id || e.target.className || e.target.tagName].join(' ')), true); 0`); // prettier-ignore
  let up = true;
  // a point of the game, where it is on the glass
  const glass = ([x, y]) => (up ? [390 - y, x] : [x, y]),
    touch = (type, ...p) => page.send('Input.dispatchTouchEvent', { type, touchPoints: p.map((q, id) => ({ x: glass(q)[0], y: glass(q)[1], id })) }), // prettier-ignore
    tap = async (p) => (await touch('touchStart', p), await wait(60), await touch('touchEnd'), await wait(500)),
    at = (q) => inside(`(() => { const e = [...document.querySelectorAll('button, input')].filter((b) => b.textContent.trim() === ${JSON.stringify(q)} || (/^[.[#]|^input/.test(${JSON.stringify(q)}) && b.matches(${JSON.stringify(q)}))).at(-1); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`), // prettier-ignore
    press = async (q) => {
      const p = await at(q);
      if (!p) return log('NOT THERE:', q);
      await tap(p);
    },
    turn = async (u) => ((up = u), await hold(u), await wait(700));
  if (part === '1') {
    await shot('phone-title-up');
    if (process.env.ROOM) return;
    await press('.sheet.home .hot');
    await inside('saw.length = 0');
    await touch('touchStart', [500, 100]);
    for (let i = 1; i <= 10; i++) await touch('touchMove', [500 + i * 20, 100 + i * 5]);
    await touch('touchEnd');
    log(
      'a finger from 500,100 to 700,150 arrives as',
      await inside('saw[0] + " ... " + saw.at(-1) + ", " + saw.length'),
    );
    await inside('saw.length = 0');
    await touch('touchStart', [300, 200], [600, 250]);
    await touch('touchMove', [280, 200], [640, 250]);
    await touch('touchEnd');
    log(
      'two fingers at 300,200 and 600,250:',
      await inside('saw.join(" | ")'),
      'zoom',
      await page.eval('visualViewport.scale'),
    );
    await press('Play offline');
    await wait(1500);
    log('after Play:', await inside('rip.name'), 'fullscreen', await page.eval('!!document.fullscreenElement'));
    await shot('phone-who-up');
    await press('Pick');
    await wait(1500);
    await press('.one');
    await wait(1500);
    await press('Next');
    await wait(1000);
    await shot('phone-name-up');
    await press('input');
    await shot('phone-letters-up');
    for (const c of ['T', 'O', 'F', 'U']) await press(c);
    await press('.letters .hot');
    log('written:', await inside(`document.querySelector('input').value`));
    await turn(false);
    await shot('phone-name-side');
    log('turned: same page', await inside('typeof id'), await inside('[innerWidth, innerHeight].join()'));
    await turn(true);
    log('and back', await inside('typeof id'), await inside('[innerWidth, innerHeight].join()'));
    return;
  }
  await inside(`(async()=>{ const { save } = await import('./js/rip/ui/deps.js'), { SAMPLES } = await import('./js/rip/words.js'); save().first('p02', { ...SAMPLES[0] }); await rip.go('title') })()`); // prettier-ignore
  await wait(1200);
  await shot('phone-title-up');
  await turn(false);
  await shot('phone-title-side');
  for (const [n, o] of [['hub'], ['box'], ['bench'], ['battle']]) {
    await turn(true);
    await inside(n === 'battle' ? `import('./js/rip/ui/menu.js').then((m) => m.toBattle(rip, { arena: 'round' }))` : `rip.go('${n}', ${JSON.stringify(o || {})})`); // prettier-ignore
    await wait(n === 'hub' ? 5000 : 3500);
    await shot(`phone-${n}-up`);
    await turn(false);
    await shot(`phone-${n}-side`);
  }
  log('still the same page:', await inside('typeof id'));
};
const location = (u) => u.replace(/^.*?:\d+/, '');
