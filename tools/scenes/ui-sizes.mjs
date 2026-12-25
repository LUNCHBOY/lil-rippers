// Every page at other sizes, and driven by a controller that is not there.  SIZES=844x390,1024x640,390x844,3840x2160   BIG=1: largest text
import { seed } from './ui-box.mjs';
export default async ({ page, shot, wait }) => {
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await page.play('title');
  await page.eval(seed(14));
  // every tip, and one spare of each: the longest row there is
  await page.eval(
    `(()=>{const t=rip.save.data.owned.tip; for(const id of ['marble','cone','flat','rubber','needle','spring','wheel']) t[id]=30})()`,
  );
  if (process.env.BIG) await page.eval('rip.save.data.settings.text = 1.3');
  for (const size of (process.env.SIZES || '844x390,1024x640,390x844').split(',')) {
    const [width, height] = size.split('x').map(Number);
    await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    await wait(200);
    const only = process.env.ONLY?.split(',');
    for (const [name, screen, o] of [
      ['title', 'title'],
      ['menu', 'menu'],
      ['who', 'start'],
      ['core', 'start', { step: 'core' }],
      ['paint', 'start', { step: 'paint' }],
      ['name', 'start', { step: 'name' }],
      ['box', 'box'],
      ['bench', 'bench'],
      ['bpaint', 'bench', { tab: 'paint' }],
      ['settings', 'menu'],
      ['ready', 'menu'],
    ]) {
      if (only && !only.includes(name)) continue;
      await page.play(screen, o || {});
      if (name === 'settings') await page.eval(`document.querySelector('[data-id=settings]').click()`);
      if (name === 'ready') await page.eval(`document.querySelector('[data-id=battle]').click()`);
      await page.run(0.8);
      await wait(name === 'title' || name === 'who' ? 700 : 300);
      // anything to press that is off the picture or under another button
      const bad = await page.eval(`(() => {
        const l = document.querySelector('.sheet, .letters') || document.querySelector('.pg'), out = [];
        for (const b of l.querySelectorAll('button, input')) {
          const r = b.getBoundingClientRect(); if (!r.width || b.disabled || getComputedStyle(b).visibility === 'hidden') continue;
          const x = r.left + r.width / 2, y = r.top + r.height / 2, scroll = (() => { for (let e = b.parentElement; e && e !== l; e = e.parentElement) { const c = getComputedStyle(e); if (/auto|scroll/.test(c.overflowY + c.overflowX)) return e; } })();
          const s = scroll?.getBoundingClientRect(), hid = s && (((y < s.top || y > s.bottom) && scroll.scrollHeight > scroll.clientHeight + 2) || ((x < s.left || x > s.right) && scroll.scrollWidth > scroll.clientWidth + 2));
          if (hid) continue;
          if (r.left < -2 || r.right > innerWidth + 2 || r.top < -2 || r.bottom > innerHeight + 2) out.push('off ' + (b.getAttribute('aria-label') || b.textContent).slice(0, 18));
          else { const t = document.elementFromPoint(x, y); if (!b.contains(t)) out.push('covered ' + (b.getAttribute('aria-label') || b.textContent).slice(0, 18) + ' by ' + (t?.className?.baseVal ?? t?.className)); }
        }
        return out.join(', ') })()`);
      const words = await page.eval(
        `((document.querySelector('.sheet') || document.querySelector('.pg')).innerText.match(/[\\p{L}\\d/]+/gu) || []).length`,
      );
      console.log(size, name, bad ? 'BAD: ' + bad : 'ok', words + ' words');
      await shot(`size-${size}-${name}`);
    }
  }
};
