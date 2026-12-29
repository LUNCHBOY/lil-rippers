// The shop on a phone lying on its side, with real fingers.   node tools/look.mjs tools/scenes/shop-phone.mjs --url none --out previews/shop/phone-844
// SIZE=844x390   ALL=1 nothing is locked   COINS=99999   TEXT=1.25 large text   FLOW=1 taps through trying, buying, naming and leaving instead of measuring   KEYS=1 a low window on a computer
const E = process.env;
export default async ({ page, shot, wait, log }) => {
  const [W, H] = (E.SIZE || '844x390').split('x').map(Number);
  await page.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2, mobile: !E.KEYS, screenOrientation: { type: 'landscapePrimary', angle: 90 } }); // prettier-ignore
  if (!E.KEYS) await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await page.goto('/');
  await page.play();
  await page.eval(
    async (all, coins, text) => {
      const { save } = await import('/js/rip/ui/deps.js'),
        { SAMPLES } = await import('/js/rip/words.js'),
        { LOOKS, PARTS, part } = await import('/js/rip/parts/catalogue.js'),
        { stateOf } = await import('/js/rip/shop/logic.js'),
        S = save();
      S.first('p02', { ...SAMPLES[0] });
      S.data.coins = coins;
      S.data.settings.text = text;
      if (all) {
        const why = S.why.bind(S);
        S.why = (slot, id) =>
          why(slot, id) === 'locked' ? (part(slot, id).price > S.data.coins ? 'coins' : '') : why(slot, id);
      }
      S.data.settings.shop = { been: 1, seen: [...Object.values(PARTS), ...Object.values(LOOKS)].flat().filter((p) => stateOf(S, p) !== 'locked').map((p) => `${p.slot} ${p.id}`) }; // prettier-ignore
      return rip.go('shop');
    },
    !!E.ALL,
    +(E.COINS || 700),
    +(E.TEXT || 1),
  );
  await page.run(4);
  log(W, H, 'html:', await page.eval('document.documentElement.className'), 'body:', await page.eval('document.body.className')); // prettier-ignore
  const touch = (type, ...p) => page.send('Input.dispatchTouchEvent', { type, touchPoints: p.map(([x, y], id) => ({ x, y, id })) }); // prettier-ignore
  const at = (q) =>
    page.eval((q) => {
      const e = [...document.querySelectorAll('button,input')].filter((b) => (/^[.[]/.test(q) ? b.matches(q) : b.textContent.trim().startsWith(q))).at(-1); // prettier-ignore
      if (!e) return null;
      const r = e.getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2];
    }, q);
  const tap = async (q, s = 0.8) => {
    const p = await at(q);
    if (!p) return log('NOT THERE:', q);
    await touch('touchStart', p);
    await wait(50);
    await touch('touchEnd');
    await wait(80);
    await page.run(s, 'window.speech?.()');
    log('tap', q, '->', await page.eval(() => [rip.name, document.querySelector('.ware h2')?.textContent, rip.save.data.coins, document.querySelector('.ware')?.className, [...document.querySelectorAll('.ware button')].map((b) => b.textContent).join('/')].join(' | '))); // prettier-ignore
  };
  if (E.FLOW) {
    // every frame: what she says is on the screen and not on her hat or face
    await page.eval(() => {
      window.off = {};
      window.speech = () => {
        const s = document.querySelector('.say.on'),
          pom = rip.screen?.pom;
        if (!s || !pom) return;
        const b = s.getBoundingClientRect(),
          v = pom.root.position.clone(),
          o = v.clone();
        let l = 1e9,
          t = 1e9,
          r = 0,
          d = 0;
        for (const m of pom.hat.children) {
          const p = m.geometry.attributes.position;
          for (let k = 0; k < p.count; k += 5) {
            rip.R.project(v.fromBufferAttribute(p, k).applyMatrix4(m.matrixWorld), o);
            (l = Math.min(l, o.x * innerWidth)), (r = Math.max(r, o.x * innerWidth)), (t = Math.min(t, o.y * innerHeight)), (d = Math.max(d, o.y * innerHeight)); // prettier-ignore
          }
        }
        d += (d - t) * 0.45; // the chin
        const q = (off[s.textContent.replace('\n', ' ')] ||= { edge: -1e9, head: -1e9 });
        q.edge = Math.max(q.edge, Math.round(b.right - innerWidth), Math.round(-b.left));
        q.head = Math.max(q.head, Math.round(Math.min(b.right - l, r - b.left, b.bottom - t, d - b.top)));
      };
    });
    await tap('Tips');
    await tap('Try');
    await shot('flow-try');
    await tap('Off');
    await tap('Buy', 3.6);
    await shot('flow-bought');
    await tap('Equip now', 1.2);
    await shot('flow-fitted');
    await tap('Keep looking', 1.2);
    await tap('Cores');
    await tap('Buy', 4.6);
    await shot('flow-name');
    await tap('OK', 1.2);
    await shot('flow-named');
    await tap('Take along', 1.2);
    // push the row along with a finger, then press the last part
    const r = await page.eval(() => {
      const r = document.querySelector('.things').getBoundingClientRect();
      return [r.right - 60, r.top + r.height / 2];
    });
    await touch('touchStart', r);
    for (let i = 1; i <= 15; i++) await touch('touchMove', [r[0] - i * 30, r[1]]), await wait(16);
    await touch('touchEnd');
    await wait(500);
    log('pushed', await page.eval(() => { const e = document.querySelector('.things'); return `${Math.round(e.scrollLeft)} of ${e.scrollWidth - e.clientWidth}`; })); // prettier-ignore
    await shot('flow-pushed');
    await tap('.corner', 2.5);
    await wait(500);
    log('speech, px past the edge and into the head (less than 0 is clear):', await page.eval('JSON.stringify(off)'));
    log('at the end:', await page.eval('rip.name'));
    return;
  }
  const RACKS = ['crown', 'core', 'weight', 'tip', 'cord', 'pattern', 'sticker', 'finish', 'trail', 'topper'];
  for (let i = 0; i < RACKS.length; i++) {
    const r = await page.eval((slot) => {
      const tab = () => document.querySelector(`.shelves button[data-slot=${slot}]`);
      if (!tab()) document.querySelector('.shelves .side').click();
      tab().click();
      rip.step(1 / 60);
      const bad = [],
        q = (s) => document.querySelector(s),
        box = (e) => e.getBoundingClientRect(),
        least = {};
      const seen = (name, e, id) => {
        const r = box(e);
        if (r.left < -0.5 || r.top < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5) bad.push(`${id}: ${name} leaves the screen`); // prettier-ignore
        // a round button has no corners
        const at = e.matches('.corner') ? [[0.5, 0.5], [0.5, 0.08], [0.5, 0.92], [0.08, 0.5], [0.92, 0.5]] : [[0.5, 0.5], [0.06, 0.12], [0.94, 0.12], [0.06, 0.88], [0.94, 0.88]]; // prettier-ignore
        for (const [x, y] of at) {
          // prettier-ignore
          const h = document.elementFromPoint(r.left + r.width * x, r.top + r.height * y);
          if (!e.contains(h) && !(h && h.contains(e) && !h.matches('.ware,.tray'))) bad.push(`${id}: ${name} covered at ${x},${y} by ${h?.className || h?.tagName}`); // prettier-ignore
        }
        const l = (least[name] ||= [1e9, 1e9]);
        l[0] = Math.min(l[0], Math.round(r.width));
        l[1] = Math.min(l[1], Math.round(r.height));
      };
      for (const b of document.querySelectorAll('.it')) {
        b.click();
        const id = b.dataset.id,
          w = q('.ware'),
          kids = [...w.children].filter((e) => !e.matches('.need') && box(e).height);
        b.scrollIntoView({ inline: 'nearest', block: 'nearest' });
        seen('part', b, id);
        for (const e of w.querySelectorAll('.do button')) seen(e.matches('.try') ? 'Try' : 'Buy', e, id);
        // words of the paper on each other, on the shelves or over its edge
        const tray = box(q('.shelves')).top;
        const all = [...w.querySelectorAll('h2,.rarity,p,dt,dd,.do button,.far')].filter((e) => box(e).height);
        for (const e of all) {
          if (box(e).bottom > tray + 1)
            bad.push(`${id}: ${e.className || e.tagName} ${Math.round(box(e).bottom - tray)}px under the shelves`);
          // the paper's right side is slanted: at the top the cream ends at 87 parts of 100, at the bottom at 80
          const p = box(w),
            g = document.createRange();
          g.selectNodeContents(e);
          const over = g.getBoundingClientRect().right - (p.left + p.width * (0.87 - (0.07 * (box(e).bottom - p.top)) / p.height)); // prettier-ignore
          if (over > 0 && g.getBoundingClientRect().width)
            bad.push(`${id}: "${e.textContent}" ${Math.round(over)}px off the paper`);
          if (box(e).top < 0) bad.push(`${id}: ${e.className || e.tagName} over the edge`);
        }
        const text = (e) => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); }; // prettier-ignore
        for (let i = 0; i < all.length; i++)
          for (let j = i + 1; j < all.length; j++) {
            // prettier-ignore
            const a = text(all[i]), c = text(all[j]); // prettier-ignore
            if (all[i].contains(all[j]) || !a.width || !c.width) continue;
            const x = Math.min(a.right, c.right) - Math.max(a.left, c.left),
              y = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top);
            if (x > 2 && y > 4)
              bad.push(`${id}: "${all[i].textContent}" on "${all[j].textContent}" ${Math.round(y)}px`);
          }
        if (kids.length < 2) bad.push(id + ': empty paper');
      }
      for (const b of document.querySelectorAll('.shelves button')) seen('shelf', b, b.textContent);
      if (q('.corner') && getComputedStyle(q('.corner')).display !== 'none') seen('way out', q('.corner'), 'corner');
      else bad.push('no way out to press');
      return { bad, least: JSON.stringify(least), n: document.querySelectorAll('.it').length };
    }, RACKS[i]);
    log(RACKS[i], r.n, 'things', r.least, r.bad.length ? '\n   ' + r.bad.slice(0, 14).join('\n   ') + (r.bad.length > 14 ? `\n   and ${r.bad.length - 14} more` : '') : 'all right'); // prettier-ignore
    if (E.SHOTS !== '0') {
      await page.eval((k) => [...document.querySelectorAll('.it')].at(k).click(), !E.ALL ? -1 : i === 1 ? 2 : 1);
      await page.run(1.5);
      await shot(`shelf-${i}`);
    }
  }
};
