// node tools/look.mjs tools/scenes/orem-director.mjs --out previews/orem-director
// SHOW=entry,court,west to check a subset of the mall. The camera follows the player.
import { SPAWN } from '../../game/js/rip/cities/orem/plan.js';
const views = [
  ['entry', SPAWN.x, SPAWN.z, (SPAWN.yaw * 180) / Math.PI],
  ['from-climb', -11.84, -1.8, 0],
  ['street', -17.4, 1.55, 180],
  ['junction', -28.5, -5.9, -91],
  ['directory', -28.7, -3.62, 106],
  ['corner', -28.68, -2.7, -49],
  ['counter', 15.8, -1.65, 42],
  ['branch', -0.6, -19, 94],
  ['tables', 10.6, -19.14, 77],
  ['lounge', -2.8, 0.42, -99],
  ['court', 0, 6.45, 180],
  ['arcade', 0, -10.5, 102],
  ['tops', 4.68, -4.99, 163],
  ['east', 8.5, 0, 90],
  ['west', -7.2, 0, -90],
  ['center', -2.4, -1.9, 45],
  ['carts', -20.45, 1.2, 110],
  ['presents', -21, -1.8, 100],
  ['bend', -25.3, 1.8, -141],
  ['far', -33.8, -6.95, -91],
  ['workshop', -51, -5.1, 184],
  ['stream', -52.5, -5.4, -90],
  ['back', -59.4, -5.4, 90],
  ['food', 2.1, -20.5, 90],
  ['kitchen', 20.8, -16.5, -170],
  ['food-return', 8.64, -21.5, -85],
  ['race-return', -35.86, -3.48, 112],
  ['north', 0, -22.5, 180],
  ['play', 0, -30.1, -146],
  ['log', 1.5, -31.56, 120],
  ['dino', 5.8, -38.9, 12],
  ['chow', 28.2, -20.73, -95],
  ['bakery', 20.2, -1.22, 135],
  ['hearth', 25.5, -0.85, 74],
  ['lodge', 27.16, 0, 90],
  ['look-out', 27.14, 0.8, -80],
  ['acorns', 0.12, -31.36, 162],
  ['playground', -1.1, -37.8, 107],
  ['cinema', 28.56, -22, 115],
  ['glass', 27.55, -18.65, 106],
  ['porch', 22.4, 0, -90],
  ['home', 0, 0, 0],
  ['stand', 4.6, -2.8, 170],
];
export default async ({ page, shot, log, wait }) => {
  await page.play('title');
  await page.eval(async () => {
    rip.save.first('p04', { core: 'cat', name: 'Biscuit' });
    (await import('/js/rip/tour/cities.js')).TEST.all = true;
    (await import('/js/rip/tour/index.js')).tour(rip).go('orem');
    await rip.go('roam', { at: 'orem' });
  });
  if (!(await page.eval('!!rip.screen?.body'))) {
    log(page.errors);
    throw new Error(await page.eval('document.body.innerText'));
  }
  await page.run(0.75);
  await wait(350);
  for (const [name, x, z, angle, y = 0] of views) {
    if (process.env.SHOW && !process.env.SHOW.split(',').includes(name)) continue;
    await page.eval(
      (x, z, yaw, y) => {
        const { body, view } = rip.screen;
        body.put(x, y, z, yaw);
        view.yaw = yaw;
        view.snap();
      },
      x,
      z,
      (angle * Math.PI) / 180,
      y,
    );
    await page.run(0.68);
    await shot(name);
  }
  log(page.errors);
  if (page.errors.length) throw Error('Mall console errors');
};
