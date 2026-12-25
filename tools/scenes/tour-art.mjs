// The drawings of the tour, flat on a page. WHAT=world,cards,pencil,stamps
export default async ({ page, shot, size }) => {
  const what = (process.env.WHAT || 'world,cards').split(',');
  await page.until('window.rip?.ready');
  await page.eval('rip.hold = true');
  for (const w of what) {
    await page.eval(
      async (w, [W, H]) => {
        const D = await import('/js/rip/tour/draw.js');
        let html = '';
        if (w === 'world')
          html = (await import('/js/rip/tour/world.js')).world().replace(/width="1600" height="900"/, `width="${W}" height="${H}"`); // prettier-ignore
        else {
          const m = await import(w === 'stamps' ? '/js/rip/tour/stamps.js' : '/js/rip/tour/cards.js');
          const l = w === 'stamps' ? m.sheet() : Object.keys(m.CARDS).map((id) => m.card(id));
          html = l.map((s) => `<div style="width:${w === 'stamps' ? 24.5 : 49}%;margin:.4%">${(w === 'pencil' ? D.pencil(s) : s).replace(/width="\d+" height="\d+"/, 'width="100%"')}</div>`).join(''); // prettier-ignore
        }
        document.body.innerHTML = `<div style="position:fixed;inset:0;background:#fff1d6;display:flex;flex-wrap:wrap;overflow:hidden;z-index:999">${html}</div>`;
      },
      w,
      size,
    );
    await page.eval('new Promise((r) => setTimeout(r, 250))');
    await shot('art-' + w);
  }
};
