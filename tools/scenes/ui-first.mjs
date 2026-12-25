// The first minutes of somebody new, with an empty save and only what they can press.  PART=1 to the alley and the menu, 2 a battle and what comes after, 3 only the shop
export default async ({ page, shot, wait, log }) => {
  const part = process.env.PART || '1';
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await page.play();
  await page.eval(
    `(async()=>{ window.WIPE=(await import('/js/rip/roam/wipe.js')).wipe; rip.save.reset(); rip.go('title') })()`,
  );
  const go = async (s) => {
      for (let i = 0; i < s * 4; i++) await page.run(0.25);
      await wait(250);
    },
    now = () => page.eval(`rip.name+' / '+rip.place?.name+' / '+(document.querySelector('.notyet')?.textContent||'')+' / '+[...document.querySelectorAll('button')].map(b=>b.textContent.trim()||b.ariaLabel).join(' | ').slice(0,300)`), // prettier-ignore
    see = async (n) => (await shot(`first-${n}`), log(n, await now())),
    click = async (t) => {
      const ok = await page.eval((t) => {
        const b = [...document.querySelectorAll('button')].filter((q) => q.textContent.trim() === t || (/^[.[]/.test(t) && q.matches(t)));
        b.at(-1)?.click();
        return !!b.length;
      }, t); // prettier-ignore
      if (!ok) log(`NO BUTTON ${t}:`, await now());
    },
    tap = async (k) => (await page.key(k), await page.run(0.1), await page.key(k, false));
  const arrive = async (name) => {
    const t = Date.now();
    for (let i = 0; i < 60 && (await page.eval(`rip.name!=='${name}' || WIPE.on`)); i++) await go(0.25);
    await page.until(
      `rip.name==='${name}' && rip.screen && !WIPE.on && !document.querySelector('.pg.shut') && (rip.name!=='hub' || rip.screen.me)`,
    );
    log(`${name} after ${Date.now() - t} ms`);
    await go(2);
  };
  await arrive('title');
  if (part === '1') await see('1-title');
  await click('.hot.big');
  await arrive('start');
  if (part === '1') await see('2-who');
  const next = async (q, there, n) => {
    await click(q);
    for (let i = 0; i < 20 && !(await page.eval(`!!document.querySelector('${there}')`)); i++) await page.run(0.25);
    await go(1);
    if (part === '1') await see(n);
  };
  await next('.go .hot', '.one', '3-core');
  await next('.one', '.go .hot', '4-paint');
  await next('.go .hot', '.chips button', '5-name');
  await click('.chips button');
  await next('.go .hot', '.fill', '6-off');
  await go(2);
  await arrive('hub');
  if (part === '1') {
    await see('7-home');
    await page.key('KeyW');
    await go(1.5);
    await see('8-run');
    await page.key('KeyW', false);
    await tap('Escape');
    await go(0.5);
    await see('9-menu');
    await click('Title');
    await arrive('title');
    await see('9b-title');
    return;
  }
  if (part === '3') {
    await tap('Escape');
    await go(0.5);
    await click('Shop');
    await arrive('shop');
    return see('f-shop');
  }
  await tap('Escape');
  await go(0.5);
  await click('Battle');
  await go(0.5);
  await see('a-ready');
  await click('.ready .go .hot');
  await arrive('battle');
  await see('b-battle');
  await tap('Enter');
  const over = `[...document.querySelectorAll('button')].some(b=>b.textContent.trim()==='Again')`;
  for (let i = 0; i < 90 && !(await page.eval(over)); i++) {
    await page.run(1);
    if (i === 6) await see('c-battle');
    if (i % 5 === 4) await tap('Space');
  }
  await go(1);
  await see('d-result');
  await click('.go button:last-child');
  if (rip2(await now()) === 'battle') await page.eval(`[...document.querySelectorAll('button')].at(-1).click()`);
  await arrive('hub');
  await see('e-back');
  for (const [n, t] of [['f-shop', 'Shop'], ['g-box', 'Box']]) {
    await page.eval(`rip.go('hub',{at:'alley'})`);
    await arrive('hub');
    await tap('Escape');
    await go(0.5);
    await click(t);
    await arrive(t.toLowerCase());
    await see(n);
  } // prettier-ignore
  await click('Bench');
  await arrive('bench');
  await see('h-bench');
};
const rip2 = (s) => s.split(' / ')[0];
