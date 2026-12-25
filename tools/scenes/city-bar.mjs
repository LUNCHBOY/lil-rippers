// The proof of docs/TOUR.md: a city from where the player walks, the player in the picture, to lay beside the alley. Pictures: bar-<name>.jpg
//   CITY=orem  ONLY=arrive,way,bowl,corner,shop,back    AT='[[x, y, z, yaw, pitch], ..]' any places instead, pitch if you like: bar-at0.jpg ..
const VIEWS = {
  orem: {
    arrive: null, // where you land
    way: [-8.2, 0, 0.6, -1.62], bowl: [1.6, 0, 6.2, -2.62], corner: [-6.9, 0, 5.6, -0.4], shop: [-11.4, 0, -1.7, 3.0], back: [-13.6, 0, 0.4, 1.62],
    stream: [-14.9, 0, -1.6, -2.3], salt: [5.6, 0, 6.9, 0.9], toys: [6.9, 0, -6.2, 2.75], court: [6.0, 0, -1.6, -1.6], north: [0.9, 0, -7.6, 3.0], tree: [1.4, 0, -17.4, -2.9],
    bones: [0.2, 0, -18.9, 2.2], food: [14.0, 0, 1.6, 1.62], fries: [14.6, 0, -3.4, 3.0], window: [20.0, 0, -1.2, 1.57], coins: [15.4, 0, 5.6, -1.4], homeward: [0.7, 0, -6.2, -0.12],
    beams: [4.6, 5.93, 2.5, -2.5],
  },
  anatolia: {
    arrive: null,
    way: [12.6, 1.05, 7.4, -2.35], bowl: [4.3, 0, 4.5, -2.0], corner: [3.4, 0, -4.4, -0.85], shop: [-12.1, -2.2, -9.2, 0.42], back: [-4.4, 0, -4.2, 0.75],
  },
}; // prettier-ignore
export default async ({ page, shot, log, wait }) => {
  const id = process.env.CITY || 'orem',
    V = VIEWS[id] || { arrive: null },
    any = JSON.parse(process.env.AT || '[]'),
    only = process.env.ONLY?.split(',') || (any.length ? [] : Object.keys(V));
  await page.play();
  await page.eval(async (id) => {
    const { STANDS } = await import('/js/rip/tour/cities.js');
    STANDS.add(id);
    if (!rip.save.data.rippers.length) rip.save.first('p04', { core: 'cat', name: 'Biscuit' });
    void rip.go('roam', { at: id });
  }, id);
  for (let i = 0; i < 80 && !(await page.eval(() => !!rip.screen?.me)); i++) await page.run(0.05);
  // the graphics card makes its paints ready in real time, behind a coloured page
  const covered = () => page.eval(async () => (await import('/js/rip/roam/wipe.js')).wipe.on);
  for (let i = 0; i < 400 && (await covered()); i++) await page.run(0.1), await wait(100);
  await page.run(+process.env.WAIT || 2);
  const at = async (n, p) => {
    if (p)
      await page.eval((p) => {
        const { body, view } = rip.screen;
        body.put(p[0], p[1], p[2], p[3]);
        view.yaw = p[3];
        if (p[4] !== undefined) view.pitch = p[4];
        view.snap();
      }, p);
    await page.run(0.7);
    await shot('bar-' + n);
  };
  for (const n of Object.keys(V)) if (only.includes(n)) await at(n, V[n]);
  for (const [i, p] of any.entries()) await at('at' + i, p);
  log('errors:', JSON.stringify(page.errors.slice(0, 6)));
};
