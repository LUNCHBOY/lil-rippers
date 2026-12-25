// The painted letters: every name of the cast in its own paint, the darkest and lightest paints, small and large, and what ends a round
export default async ({ page, shot }) => {
  await page.play('title');
  const show = async (name, f) => {
    await page.eval(`(async () => {
      const { shout, deep } = await import('/js/ui/shout.js'), { RIVALS, rival } = await import('/js/rip/cup/rivals.js'), { COLOURS } = await import('/js/rip/ui/logic.js'), { CAST } = await import('/js/cast/index.js');
      const d = document.createElement('div');
      d.style.cssText = 'position:fixed;inset:0;z-index:99;display:flex;flex-wrap:wrap;align-content:space-evenly;justify-content:space-evenly;align-items:center;gap:0 1.2rem;background:linear-gradient(90deg,#a97a3f 0 25%,#2f9a94 25% 50%,#3b3186 50% 75%,#ecdfd2 75%)';
      const put = (t, how, px) => { const e = document.createElement('div'); e.innerHTML = shout(t, how, { still: true }); e.firstChild.style.fontSize = px + 'px'; d.append(e); },
        paint = (c) => ({ color: c, deep: deep(c) });
      (${f})({ put, paint, RIVALS, rival, COLOURS, CAST });
      document.querySelector('#letters')?.remove(); d.id = 'letters'; document.body.append(d);
      await document.fonts.ready;
    })()`); // prettier-ignore
    await shot(name);
  };
  await show('letters-cast', ({ put, paint, RIVALS, rival }) => RIVALS.forEach((q) => { const r = rival(q.id, 'alley').ripper; put(r.name, paint(r.paint.a), 54); })); // prettier-ignore
  await show('letters-people', ({ put, paint, CAST }) => CAST.forEach((q) => put(q.name, paint(q.colour), 64)));
  await show('letters-paints', ({ put, paint, COLOURS }) => [...COLOURS, '#000000', '#ffffff', '#6b4226'].forEach((c) => put('Lil Squid 1', paint(c), 50))); // prettier-ignore
  await show('letters-small', ({ put, paint, RIVALS, rival, COLOURS }) => [...RIVALS.map((q) => rival(q.id, 'alley').ripper).map((r) => [r.name, r.paint.a]), ...COLOURS.map((c) => ['Lord Squid', c])].forEach(([n, c]) => put(n, paint(c), 24))); // prettier-ignore
  await show('letters-ends', ({ put, paint, COLOURS }) => { for (const t of ['Ring out', 'Spun out', 'Sudden death']) for (const m of [paint(COLOURS[0]), paint('#8a4fe0'), paint('#1e1b45'), 'good', 'bad', 'big']) put(t, m, 44); }); // prettier-ignore
};
