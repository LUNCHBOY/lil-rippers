// The page where somebody new picks a special: every special from its first moment to its last, as a strip of pictures.
//   node tools/look.mjs tools/scenes/maker-specials.mjs --size 1280x720 --out previews/specials      ONLY=freeze,zip  EVERY=20 (ticks)
const E = process.env;
export default async ({ page, log, shot }) => {
  await page.until('window.rip?.ready', 60000);
  const took = await page.eval(`(async () => { rip.hold = true; await rip.go('start'); rip.step(1/60);
    const press = (t) => [...document.querySelectorAll('button')].filter((b) => b.textContent.trim() === t && b.getClientRects().length).at(-1).click();
    window.press = press; press('New character'); rip.step(1/60); press('Skip'); for (let i = 0; i < 90; i++) rip.step(1/60);
    const t = performance.now(); press('Next'); for (let i = 0; i < 400 && !window.__on; i++) { await new Promise((r) => setTimeout(r, 25)); rip.step(1/60); window.__on = rip.scene.children.some((o) => o.visible && o.userData.clip); }
    return Math.round(performance.now() - t); })()`);
  log('from Next to the first picture, ms:', took);
  const ids = E.ONLY ? E.ONLY.split(',') : await page.eval(`[...document.querySelectorAll('.mk-sigs button')].map((b) => b.dataset.sig)`),
    every = +(E.EVERY || 20);
  await page.eval(`(async () => { for (let i = 0; i < 70; i++) rip.step(1/60); })()`);
  await shot('page');
  for (const id of ids) {
    const n = await page.eval(`(async () => { document.querySelector('[data-sig=${id}]').click(); await new Promise((r) => setTimeout(r, 30));
      const c = document.querySelector('canvas#c'), W = Math.round(innerWidth * 0.6), H = innerHeight, k = 0.42, k2 = document.createElement('div');
      k2.id = 'strip'; k2.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#222;display:flex;flex-wrap:wrap;gap:3px;align-content:flex-start;visibility:hidden';
      document.body.append(k2); let n = 0;
      for (let i = 1; i < 260 && n < 10; i++) { rip.step(1/60); if (i % ${every}) continue; n++;
        const p = document.createElement('canvas'); p.width = W * k; p.height = H * k; p.getContext('2d').drawImage(c, 0, 0, W * c.width / innerWidth, c.height, 0, 0, p.width, p.height); p.style.width = 'calc(20% - 3px)'; k2.append(p); }
      k2.style.visibility = ''; return n; })()`);
    await shot(id);
    await page.eval(`document.querySelector('#strip').remove()`);
    void n;
  }
  log(page.errors.join('\n') || 'no errors');
};
