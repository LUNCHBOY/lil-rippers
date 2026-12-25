// The first battle in Mexico City, from its first second on: is the city there behind the bowl?   WHO=mexico-1,mexico-2
import { seed } from './ui-box.mjs';
export default async ({ page, shot, wait, log }) => {
  await page.play('title');
  await page.eval(`(async()=>{ await ${seed(3)}; rip.save.data.stats.wins = 3; const { tour } = await import('./js/rip/tour/index.js'); tour(rip).go('mexico'); })()`); // prettier-ignore
  await page.play('roam', { at: 'mexico' });
  for (let i = 0; i < 300 && !(await page.eval('!!rip.screen?.folk?.you')); i++) await page.run(0.1), await wait(50);
  await page.run(1);
  const how = () =>
    page.eval(`(() => { const R = rip.R, c = R.cam, i = R.r.info.render; return JSON.stringify({ screen: rip.name, place: rip.place.name, shown: rip.place.group.visible, cam: c.position.toArray().map((v) => +v.toFixed(2)), square: [rip.square.x, rip.square.y, rip.square.z], calls: i.calls, tris: i.triangles, lost: R.r.getContext().isContextLost(), phase: rip.screen?.now?.session?.battle.phase, over: [...document.body.children].map((e) => e.className || e.id || e.tagName).join(), top: document.elementsFromPoint(640, 400).slice(0, 4).map((e) => e.className?.baseVal ?? (e.className || e.tagName)).join(' > ') }); })()`); // prettier-ignore
  for (const who of (process.env.WHO || 'mexico-1').split(',')) {
    await page.eval(`void rip.screen.folk.battle('${who}')`);
    for (let i = 0; i < 100 && !(await page.eval(`rip.name === 'battle' && !!rip.screen?.now?.session`)); i++) await wait(100); // prettier-ignore
    let t = 0;
    for (const k of [0.2, 1.5, 3, 5]) {
      await page.run(k - t);
      t = k;
      log(who, k, await how());
      await shot(`first-${who}-${k}`);
    }
  }
};
