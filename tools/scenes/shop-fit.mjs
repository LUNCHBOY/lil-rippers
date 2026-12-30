// Does everything fit: no line of a part wraps, no paper runs under the shelves, no speech touches her head or hat. Prints what does
import { LINES } from '../../game/js/rip/shop/logic.js';
export default async ({ page, shot, log }) => {
  await page.play();
  await page.eval(() => {
    const S = rip.save;
    if (!S.data.rippers.length) S.first('juno', { core: 'crab', name: 'Biscuit' });
    S.data.coins = 700;
    S.data.settings.shop = { been: 1 };
    return rip.go('shop');
  });
  await page.run(4);
  for (let i = 0; i < 10; i++) {
    const bad = await page.eval(() => {
      const out = [],
        q = (s) => document.querySelector(s);
      for (const b of document.querySelectorAll('.it')) {
        b.click();
        const p = document.querySelector('.ware > p:not(.on, .need)');
        if (!p) continue; // what a part is for only shows when you point at it
        const lines = Math.round(p.getBoundingClientRect().height / parseFloat(getComputedStyle(p).lineHeight)),
          low = q('.ware').getBoundingClientRect().bottom + 6 - q('.shelves').getBoundingClientRect().top;
        if (lines > (p.matches('.how') ? 2 : 1)) out.push(`${b.dataset.id}: ${lines} lines: ${p.textContent}`);
        if (low > 0) out.push(`${b.dataset.id}: paper ${low.toFixed(0)}px under the shelves`);
      }
      document.querySelector('.it').focus();
      return out;
    });
    log(i, bad.length ? bad.join('\n   ') : 'fits');
    await page.run(1.6);
    await shot('fit-' + i);
    await page.key('KeyE', true);
    await page.key('KeyE', false);
    await page.run(0.2);
  }
  // speech: every act that speaks, with the longest line it can have
  const long = (k) => LINES[k].reduce((a, b) => (b.length > a.length ? b : a));
  for (const [act, k] of [
    ['hello', 'hello'],
    ['gasp', 'rare'],
    ['clap', 'sold'],
    ['comfort', 'short'],
    ['hush', 'locked'],
    ['fetch', 'kept'],
    ['bye', 'bye'],
  ]) {
    // prettier-ignore
    const r = await page.eval(
      (act, line) => {
        const pom = rip.screen.pom,
          v = pom.root.position.clone(),
          o = v.clone();
        let worst = 1e9,
          right = 0;
        pom.act(act, line);
        for (let i = 0; i < 210; i++) {
          rip.screen.update(1 / 60);
          const s = document.querySelector('.say');
          if (!s.classList.contains('on')) continue;
          rip.cam.updateMatrixWorld();
          let x = 0;
          // every corner of hat and hair, not its box
          for (const m of pom.hat.children) {
            const p = m.geometry.attributes.position;
            for (let k = 0; k < p.count; k += 3) (v.fromBufferAttribute(p, k).applyMatrix4(m.matrixWorld), rip.R.project(v, o), (x = Math.max(x, o.x * innerWidth))); // prettier-ignore
          }
          const b = s.getBoundingClientRect();
          worst = Math.min(worst, b.left - x);
          right = Math.max(right, b.right - innerWidth);
        }
        return [Math.round(worst), Math.round(right)];
      },
      act,
      long(k),
    );
    log(act, 'gap to her hat', r[0], 'px, past the edge', r[1], 'px');
  }
};
