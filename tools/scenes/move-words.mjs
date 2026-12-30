// Does what a move is for fit where it is read? The 16 own moves on "who are you" and in the maker, and the longest three of the Lil Rippers in the
// box, at phone and desk size, with small and large text.   node tools/look.mjs tools/scenes/move-words.mjs --out previews/words
export default async ({ page, shot, wait, log }) => {
  const size = (w, h, z) => page.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false }).then(() => page.eval((z) => (document.documentElement.style.setProperty('--z', z), document.documentElement.classList.toggle('bigtext', z > 1)), z)),
    SIZES = [[814, 430, 1], [814, 430, 1.3], [667, 331, 1.3], [1280, 720, 1], [1280, 720, 1.3]].filter((s) => !process.env.SMALL || (s[1] < 500 && s[2] > 1)); // SMALL=1: the worst two alone
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await page.play('title');
  await page.eval(async () => {
    const { save } = await import('/js/rip/ui/deps.js'), { blank } = await import('/js/rip/words.js'), M = await import('/js/cast/made.js'), { PARTS } = await import('/js/rip/parts/catalogue.js');
    rip.save = null;
    const S = save(), sum = (c) => c.trait.line.length + c.special.line.length + c.signature.line.length;
    window.SIGS = M.SPECIALS;
    for (const sig of M.SPECIALS) S.keepMade(M.idOf(M.roll(Math.random, { name: 'Pal ' + sig, sig })));
    window.IDS = [...PARTS.core].sort((a, b) => sum(b) - sum(a)).slice(0, 3).map((c) => c.id);
    S.first(S.data.made[0], { ...blank(), name: 'Señor Rebote' });
    S.data.rippers[0].bond = 999;
    await rip.go('start', { change: true });
  }); // prettier-ignore
  await page.run(1);
  for (const [w, h, z] of SIZES) {
    await size(w, h, z);
    await page.run(0.2);
    const l = await page.eval(() => {
      const out = [];
      for (const b of document.querySelectorAll('.names button')) {
        b.focus();
        const e = document.querySelector('.pg.who .what'), r = e.getBoundingClientRect(), n = document.querySelector('.pg.who .names').getBoundingClientRect();
        out.push([Math.round(r.left - n.right), Math.round(innerWidth - r.right), Math.round(r.height), e.textContent]);
      }
      const n = new Set(out.map((o) => o[3])).size;
      out.sort((a, b) => a[0] - b[0]);
      [...document.querySelectorAll('.names button')].find((b) => (b.focus(), document.querySelector('.pg.who .what').textContent === out[0][3]));
      return [n, ...out.slice(0, 2)];
    });
    log(w, h, z, 'nearest to the names, room at the right, height:', JSON.stringify(l));
    await page.run(0.4);
    await wait(200);
    await shot(`who-${w}-${z}`);
  }
  for (const id of await page.eval('IDS')) {
    await page.eval((id) => ((rip.save.data.rippers[0].core = id), rip.go('box', { id: rip.save.data.active })), id);
    await page.run(1);
    for (const [w, h, z] of SIZES) {
      await size(w, h, z);
      await page.run(0.2);
      const q = await page.eval(() => {
        const m = document.querySelector('ul.moves'), g = [...document.querySelectorAll('.pg .go')].at(-1), next = m.nextElementSibling;
        // how much air there is under the list, and between the buttons and the lower edge
        return ['under the list', Math.round(next.getBoundingClientRect().top - m.getBoundingClientRect().bottom), 'under the buttons', Math.round(innerHeight - g.getBoundingClientRect().bottom), m.textContent.length];
      });
      log('box', id, w, h, z, JSON.stringify(q));
      if (id === (await page.eval('IDS[0]'))) await wait(200), await shot(`box-${w}-${z}`);
    }
  }
};
