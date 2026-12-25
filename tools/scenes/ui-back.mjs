// A phone in the middle of an online battle: the sound is cut by a call, then the graphics card throws the picture away. --url none
export default async ({ page, shot, wait, log }) => {
  await page.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true, screenOrientation: { type: 'portraitPrimary', angle: 0 } }); // prettier-ignore
  await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await page.goto('/');
  const at = (sel) => {
    const W = `document.querySelector('${sel}').contentWindow`;
    return [(c) => page.eval(`${W}.eval(${JSON.stringify(c)})`), (c, ms) => page.until(`(() => { try { return ${W}.eval(${JSON.stringify(c)}) } catch { return false } })()`, ms)]; // prettier-ignore
  };
  const [me, meUntil] = at('#game'),
    [host, hostUntil] = at('.host');
  await meUntil('window.rip?.ready', 60000);
  // whoever opens the room is a second game, small, in the corner
  await page.eval(`{ const f = document.createElement('iframe'); f.id = 'game'; f.className = 'host'; f.src = '/?framed'; f.style.cssText = 'position:fixed;left:0;bottom:0;top:auto;right:auto;width:320px;height:180px;border:0;transform:none;z-index:9'; document.body.append(f); }`); // prettier-ignore
  await hostUntil('window.rip?.ready', 60000);
  const mine = (who, i) => `(async () => {
    const { save } = await import('/js/rip/ui/deps.js'), { SAMPLES } = await import('/js/rip/words.js'), { current } = await import('/js/rip/net/screen.js');
    if (${i} === 0) rip.save = null; /* the phone keeps its real one: it has to be there after a reload */ save().first('${who}', { ...SAMPLES[${i}] }); window.room = current; sessionStorage.clear(); await rip.go('online'); return true;
  })()`; // prettier-ignore
  // two tabs have two session stores, two frames share one: the host writes under other names
  await host(
    `{ const P = Storage.prototype; for (const f of ['getItem', 'setItem', 'removeItem']) { const g = P[f]; P[f] = function (k, ...a) { return g.call(this, this === sessionStorage ? 'host-' + k : k, ...a); }; } P.clear = () => {}; }`,
  );
  await host(mine('p02', 0));
  await hostUntil(`document.querySelector('[data-k=open]')`, 8000);
  await host(`document.querySelector('[data-k=open]').click()`);
  await hostUntil(`document.querySelector('.ncode')`, 15000);
  const code = await host('room().code');
  await me(mine('p05', 1));
  await meUntil(`document.querySelector('.code input')`, 8000);
  await me(
    `{ const i = document.querySelector('.code input'); i.value = '${code}'; i.dispatchEvent(new Event('input')); }`,
  );
  await meUntil(`document.querySelector('.ncode')`, 15000);
  await wait(1200);
  await me(`document.querySelector('[data-k=go]').click()`);
  await hostUntil(`!document.querySelector('[data-k=go]').disabled`, 15000);
  await host(`document.querySelector('[data-k=go]').click()`);
  await meUntil(`rip.name === 'battle' && room().game?.session.battle.phase === 2`, 40000);
  // the call: the sound stands still, then a finger touches the glass
  const sound = `import('/js/rip/fx/speaker.js').then((m) => (m.parts() || m.open()).A.state)`;
  await me(`import('/js/rip/fx/speaker.js').then((m) => (m.parts() || m.open()).A.suspend()).then(() => 0)`);
  const cut = await me(sound);
  await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y: 500, id: 0 }] });
  await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await wait(400);
  log('sound:', cut, '> a finger >', await me(sound));
  const how = `(() => { const s = room().game?.session; return s ? 'points ' + s.points + ' tick ' + s.cur + ' desync ' + s.stats.desync : 'no battle ' + rip.name })()`;
  log('before', await me(how));
  const t0 = Date.now();
  await me(`window.old = 1; rip.R.r.getContext().getExtension('WEBGL_lose_context').loseContext(); 0`);
  await wait(900);
  await shot('back-moment');
  await meUntil(`window.rip?.ready && !window.old`, 40000);
  await me(`import('/js/rip/net/screen.js').then((m) => { window.room = m.current; return 0; })`);
  try {
    await meUntil(`rip.name === 'battle' && room()?.game?.session.ready`, 20000);
    log(
      'in the battle again after',
      ((Date.now() - t0) / 1000).toFixed(1),
      's:',
      await me(how),
      '| host:',
      await host(how),
    );
  } catch {
    log('NOT BACK', await me(`rip.name + ' ' + location.search + ' ' + document.querySelector('.pg')?.innerText`), '| host:', await host(how)); // prettier-ignore
  }
  await wait(1500);
  await shot('back-again');
};
