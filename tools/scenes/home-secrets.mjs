// What is hidden in the house, as somebody sees it who walks past, and close to.   ONLY=marble,moon,sock,cap
const F = 3.36,
  VIEWS = {
    'marble-living': [[0.9, 1.6, -1.6], [2.9, 0, -4.0], 66],
    'marble-piano': [[-3.4, 1.6, 8.6], [-4.0, 0, 5.2], 60],
    'marble-landing': [[-0.4, 2.9, 7.6], [0.7, 1.9, 5.1], 66],
    'marble-den': [[-7.6, F + 1.6, 12.6], [-5.0, F, 11.2], 66],
    'marble-mud': [[2.1, 1.6, 15.2], [1.4, 0, 18], 62],
    'marble-near': [[-3.6, 0.5, 5.9], [-3.95, 0.05, 5.12], 40],
    'moon-far': [[-0.6, 1.6, 16.4], [-3.9, 0.7, 14.0], 66],
    'moon': [[-2.9, 1.35, 15.5], [-4.1, 0.75, 14.0], 62],
    'moon-stars': [[-1.7, 1.6, 16.2], [-3.9, 1.1, 13.9], 70],
    'sock': [[2.0, F + 1.6, 18.5], [2.8, F, 20.4], 62],
    'sock-near': [[2.2, F + 0.8, 19.5], [2.85, F + 0.1, 20.45], 45],
    'cap-door': [[1.6, F + 1.6, 9.5], [5.3, F + 1.2, 5.6], 62],
    'cap': [[4.1, F + 1.7, 6.6], [5.6, F + 1.6, 5.4], 56],
  }; // prettier-ignore
const DRAWS = `(() => {
  const r = rip.R.r, q = [];
  r.info.autoReset = false;
  for (let i = 0; i < 6; i++) { r.info.reset(); rip.step(1 / 60); q.push(r.info.render.calls); }
  r.info.autoReset = true;
  return Math.min(...q) + ' to ' + Math.max(...q);
})()`; // prettier-ignore
export default async ({ page, shot, log }) => {
  const only = (process.env.ONLY || '').split(',').filter(Boolean);
  await page.play();
  await page.eval(async () => {
    console.warn = () => {};
    await rip.go('nobody', { at: 'home' }); // no screen: nobody else moves the camera
    rip.ui.replaceChildren();
  });
  for (const [n, [p, l, fov]] of Object.entries(VIEWS)) {
    if (only.length && !only.some((o) => n.startsWith(o))) continue;
    await page.eval((n, p, l, fov) => {
      rip.R.setLens(fov, 0);
      rip.cam.position.set(...p);
      rip.cam.lookAt(...l);
      rip.focus.position.set((p[0] + l[0]) / 2, p[1] - 1, (p[2] + l[2]) / 2);
      if (n === 'moon-stars') rip.place.life.shine();
    }, n, p, l, fov); // prettier-ignore
    await page.run(n === 'moon-stars' ? 2.5 : 0.2);
    if (n === 'moon-stars') await page.eval(() => { for (let i = 0; i < 150; i++) rip.place.life.update(1 / 60, rip.cam.position); }); // prettier-ignore
    await page.run(0.1);
    await shot(n);
    log(n, 'draws', await page.eval(DRAWS));
  }
  // the dearest view of the house: from the kitchen through the dining room into the living room
  await page.eval(() => {
    rip.R.setLens(70, 0);
    rip.cam.position.set(2.0, 1.6, 13.9);
    rip.cam.lookAt(3.6, 1.0, 6);
    rip.focus.position.set(2.8, 0, 10);
  });
  await page.run(0.2);
  log('kitchen', 'draws', await page.eval(DRAWS));
};
