// Two whole games on a host that only has files, as on GitHub Pages: they find each other through public relays (js/net/meet.js) and battle.
//   HOW=code (one opens a room, the other types the code) or HOW=world (both press Join Server)
//   AT=http://127.0.0.1:24790/lil-rippers/  node tools/look.mjs tools/scenes/meet-two.mjs --url none
export default async ({ page, shot, wait, log }) => {
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await page.send('Page.navigate', { url: process.env.AT });
  await wait(500);
  await page.until('window.rip?.ready', 60000);
  const mine = async (who, i) => {
    const at = (p) => new URL(p, document.baseURI).href,
      { save } = await import(at('js/rip/ui/deps.js')),
      { SAMPLES } = await import(at('js/rip/words.js')),
      { current } = await import(at('js/rip/net/screen.js'));
    rip.save = null;
    save().first(who, { ...SAMPLES[i] });
    window.room = current;
    sessionStorage.clear();
    rip.hold = false;
    await rip.go('online');
    return true;
  };
  await page.eval(`(${mine})('p02', 0)`);
  await page.eval(() => {
    const f = document.createElement('iframe');
    f.id = 'other';
    f.src = location.href;
    f.style.cssText = 'position:fixed;right:0;bottom:0;width:640px;height:360px;border:0;z-index:999';
    document.body.append(f);
  });
  await page.until(`document.querySelector('#other').contentWindow.rip?.ready`, 60000);
  const B = (code) => page.eval(`(document.querySelector('#other').contentWindow.eval(${JSON.stringify(code)}))`),
    untilB = (code, ms) => page.until(`document.querySelector('#other').contentWindow.eval(${JSON.stringify(code)})`, ms);
  await B(`(${mine})('p05', 1)`);
  const t0 = Date.now(),
    secs = () => ((Date.now() - t0) / 1000).toFixed(1) + ' s',
    who = `JSON.stringify({ code: room()?.code, host: room()?.hosting, shared: !!room()?.shared, people: room()?.doc.people.length, said: document.querySelector('.nwhy')?.textContent })`;
  try {
    if (process.env.HOW === 'world') {
      const press = `document.querySelector('[data-k=server]').click()`;
      await page.eval(press);
      await B(press);
      await page.until(`window.room()?.doc.people.length === 2`, 45000);
      await untilB(`window.room()?.doc.people.length === 2`, 5000);
      log('in the same world after', secs(), await page.eval(who), await B(who));
      return await shot('meet-world');
    }
    await page.eval(`document.querySelector('[data-k=open]').click()`);
    await page.until(`document.querySelector('.ncode')`, 20000);
    const code = await page.eval('room().code');
    log('open after', secs(), code);
    await B(`{const i=document.querySelector('.code input');i.value='${code}';i.dispatchEvent(new Event('input'))}`);
    await untilB(`document.querySelector('.ncode')`, 30000);
    log('joined after', secs(), await page.eval(who), await B(who));
    await B(`document.querySelector('[data-k=go]').click()`);
    await page.until(`!document.querySelector('[data-k=go]').disabled`);
    await page.eval(`document.querySelector('[data-k=go]').click()`);
    await page.until(`rip.name === 'battle' && room().game?.session.battle.phase === 2`, 40000);
    await wait(3000);
    const how = `(() => { const s = room().game?.session; return JSON.stringify({ tick: s?.cur, phase: s?.battle.phase, ping: Math.round(s?.ping), desync: s?.stats.desync, points: s?.points }) })()`;
    log('A', await page.eval(how));
    log('B', await B(how));
    await shot('meet-battle');
  } catch (e) {
    log('BAD', e.message, await page.eval(who), await B(who));
    await shot('meet-bad');
  }
};
