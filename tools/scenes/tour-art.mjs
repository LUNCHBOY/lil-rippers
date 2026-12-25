// The drawings of the tour, flat on a page. WHAT=world,cards,pencil,stamps   FROM=0,4,8: beginning with the first, fifth and ninth place
export default async ({ page, shot, size }) => {
  const what = (process.env.WHAT || 'world,cards').split(',');
  // on a page without the game (--url /js/rip/words.js) it is there at once and needs no graphics card
  if (process.env.PLAIN)
    await page.eval(`new Promise((ok) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/css/rip/base.css'; l.onload = l.onerror = () => document.fonts.load('40px Risky').then(ok, ok); document.head.append(l); })`); // prettier-ignore
  else await page.until('window.rip?.ready'), await page.eval('rip.hold = true');
  for (const from of (process.env.FROM || '0').split(',').map(Number))
    for (const w of what) {
      await page.eval(
        async (w, [W, H], from) => {
          const D = await import('/js/rip/tour/draw.js');
          let html = '';
          if (w === 'world')
            html = (await import('/js/rip/tour/world.js')).world().replace(/width="1600" height="900"/, `width="${W}" height="${H}"`); // prettier-ignore
          else {
            const m = await import(w === 'stamps' ? '/js/rip/tour/stamps.js' : '/js/rip/tour/cards.js');
            const l =
              w === 'stamps'
                ? m.sheet().slice(from * 3, from * 3 + 15)
                : Object.keys(m.CARDS)
                    .slice(from, from + 4)
                    .map((id) => m.card(id));
            html = l.map((s) => `<div style="width:${w === 'stamps' ? 19 : 49}%;margin:.4%">${(w === 'pencil' ? D.pencil(s) : s).replace(/width="\d+" height="\d+"/, 'width="100%"')}</div>`).join(''); // prettier-ignore
          }
          document.body.innerHTML = `<div style="position:fixed;inset:0;background:#fff1d6;display:flex;flex-wrap:wrap;overflow:hidden;z-index:999">${html}</div>`;
        },
        w,
        size,
        from,
      );
      await page.eval('new Promise((r) => setTimeout(r, 250))');
      await shot('art-' + w + (from || ''));
    }
};
