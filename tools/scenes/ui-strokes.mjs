// Does the painted stroke of any button, chosen or not, run over a word beside it that has no paint of its own?   SIZES=1280x720,844x390
// `strokes(page)` can be used by every scene, on whatever is on the screen: it gives back a list of "button > word, so many pixels"
import { seed } from './ui-box.mjs';
export const strokes = (page) =>
  page.eval(() => {
    const top = document.querySelector('.sheet, .letters') || document.body, // what lies under a sheet is not asked
      out = [],
      seen = (e) => {
        const c = getComputedStyle(e);
        return e.getClientRects().length && c.visibility !== 'hidden' && +c.opacity > 0.05;
      },
      rem = parseFloat(getComputedStyle(document.documentElement).fontSize),
      words = [];
    // every word on the page: where it is, and which painted thing it stands on
    const w = document.createTreeWalker(top, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) {
      const n = w.currentNode,
        e = n.parentElement;
      if (!n.data.trim() || !e || e.closest('script,style,.sr,svg') || !seen(e)) continue;
      const r = document.createRange();
      r.selectNodeContents(n);
      for (const q of r.getClientRects()) if (q.width) words.push([n, q]);
    }
    const painted = (e, at) => {
      const c = getComputedStyle(e, at);
      return c.display !== 'none' && c.content !== 'none' && c.borderImageSource !== 'none' && c;
    };
    for (const b of top.querySelectorAll('button, .slab')) {
      if (!seen(b) || b.disabled) continue;
      const a = painted(b, '::before'),
        s = painted(b, '::after'),
        // without paint now, but it gets some when it is chosen
        later = !a && b.matches('button') && getComputedStyle(b, '::before').display !== 'none';
      if (!a && !s && !later) continue;
      const r = b.getBoundingClientRect(),
        k = r.width / b.offsetWidth || 1,
        over = Math.max(a || later ? -parseFloat(getComputedStyle(b, '::before').right) * k + r.width * 0.03 : 0, s ? -parseFloat(s.right) * k : 0), // prettier-ignore
        right = r.right + over + (b.matches('button') ? 0.28 * rem : 0),
        hi = r.top + r.height * 0.15,
        low = r.bottom - r.height * 0.1;
      for (const [n, q] of words) {
        if (b.contains(n.parentElement) || q.left < r.left + r.width / 2 || q.left > right - 2) continue;
        if (Math.min(low, q.bottom) - Math.max(hi, q.top) < q.height * 0.35) continue;
        const own = n.parentElement.closest('button, .slab');
        if (own && painted(own, '::before')) continue;
        out.push(`${b.textContent.trim().slice(0, 14) || b.className} > ${n.data.trim().slice(0, 14)}: ${Math.round(right - q.left)}`); // prettier-ignore
      }
    }
    return [...new Set(out)];
  });
export default async ({ page, wait }) => {
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await page.play('title');
  await page.eval(seed(14));
  // CSS='...' tries a rule on all pages
  if (process.env.CSS) await page.eval((c) => document.head.append(Object.assign(document.createElement('style'), { textContent: c })), process.env.CSS); // prettier-ignore
  const only = process.env.ONLY?.split(',');
  for (const size of (process.env.SIZES || '1280x720,844x390,1024x640,390x844').split(',')) {
    const [width, height] = size.split('x').map(Number);
    await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    for (const [name, screen, o, click] of [
      ['title', 'title'],
      ['settings', 'title', {}, '.menu button:last-child'],
      ['menu', 'menu'],
      ['ready', 'menu', {}, '[data-id=battle]'],
      ['core', 'start', { step: 'core' }],
      ['paint', 'start', { step: 'paint' }],
      ['name', 'start', { step: 'name' }],
      ['box', 'box'],
      ['bench', 'bench'],
      ['bpaint', 'bench', { tab: 'paint' }],
      ['bname', 'bench', { tab: 'name' }],
      ['shop', 'shop'],
      ['cup', 'cup'],
      ['tour', 'tour'],
      ['online', 'online'],
      ['room', '', {}, '[data-k=open]'],
      ['swap', ''],
    ]) {
      if (only && !only.includes(name)) continue;
      if (screen) await page.play(screen, o || {});
      await page.run(0.8);
      await wait(200);
      if (click) await page.eval((c) => document.querySelector(c)?.click(), click);
      await page.run(0.4);
      await wait(name === 'room' ? 900 : 100);
      // between two rounds of a cup online: the row with the biggest button. Stood in the room, it has the same sizes there
      if (name === 'swap')
        await page.eval(() => {
          const f = document.createElement('div');
          f.className = 'cbtns nfoot nswap';
          f.style.cssText = 'position:absolute;left:2em;top:12em;z-index:99;background:#5b3b6b';
          f.innerHTML = '<b class="ntime">0:42</b><button class="hot big">Ready</button><button class="txt">Parts</button><button class="txt">Leave</button>'; // prettier-ignore
          document.querySelector('.nroom').append(f);
        });
      const bad = await strokes(page);
      console.log(size, name, bad.length ? 'BAD ' + bad.join(' | ') : 'ok');
    }
  }
};
