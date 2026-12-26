// What a player finds once the museum is open: the map, its page, the stamp, the stand with the new parts, and the shop counter with the blue hippo.
import { BAD, far } from './tour-map.mjs';
export default async ({ page, shot, wait, log }) => {
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await page.play('title');
  // the real people first: far() puts made-up ones where nobody is
  await page.eval(async () => void (await (await import('/js/rip/tour/index.js')).load('met')));
  const see = async (n, o, name) => {
    await page.eval(far(n));
    await page.eval('rip.save.data.coins = 4000, 0');
    await page.play('tour', o);
    for (let i = 0; i < 10; i++) await page.run(0.06);
    await wait(500);
    await shot(name);
    log(name, (await page.eval(BAD)) || 'ok');
  };
  await see(4, { to: 'met' }, 'open-map0');
  await wait(1800), await page.run(0.3), await shot('open-map');
  await see(5, { page: 'met' }, 'open-page');
  await see(6, { page: 'met', crest: true, back: {} }, 'open-crest');
  await see(3, { stand: 'met' }, 'open-stand');
  await page.eval(far(6));
  await page.eval('rip.save.data.coins = 4000, 0');
  await page.eval(() => void rip.go('shop', { slot: 'core', id: 'faience' }));
  for (let i = 0; i < 6; i++) await page.run(1.5), await wait(300);
  await shot('open-shop');
  // the Riplord where she stands, seen from her side
  await page.play('roam', { at: 'met' });
  await page.run(1), await wait(1200), await page.run(1);
  log('riplord', await page.eval(() => { const p = rip.screen.folk.of('met-riplord').s, a = (p.yaw || 0) + 0.45, { body, view } = rip.screen, x = p.x + Math.sin(a) * 1.7, z = p.z + Math.cos(a) * 1.7; body.put(x, p.y || 0, z, a + Math.PI + 0.32), (view.yaw = a + Math.PI + 0.32), view.snap(); return [p.x, p.y, p.z].map((v) => +v.toFixed(2)).join(); })); // prettier-ignore
  await page.run(0.6);
  await shot('open-riplord');
};
