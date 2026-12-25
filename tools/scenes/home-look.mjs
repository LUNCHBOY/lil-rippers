// The house as somebody sees it who stands in it.
//   ONLY=living,piano   which views (names below, or the start of one).  EYE=1.0  a child's height.  AT='[[x,y,z, x,y,z, lens]]'  any other
//   ONLY=plan           both floors from above, as a plan.     COST=1   draws and triangles of each view
const UP = 3.36,
  VIEWS = {
    'living-fire': [[0.6, 0, 4.2], [-0.2, 1.9, -4.4], 78],
    'living-gallery': [[1.6, 0, -3.8], [-0.6, 1.7, 4.7], 78],
    'living-south': [[3.2, 0, 1.6], [-4.6, 1.2, -0.6], 74],
    'living-north': [[-3.2, 0, -1.4], [4.6, 1.3, 0.6], 74],
    'living-dining': [[-0.8, 0, -1.6], [2.9, 1.3, 5.5], 66],
    'dining': [[3.9, 0, 5.2], [3.0, 1.1, 12], 72],
    'dining-garden': [[1.7, 0, 9.3], [5.2, 1.1, 6], 72],
    'kitchen': [[1.7, 0, 10.2], [4.4, 1.1, 14.4], 76],
    'kitchen-back': [[1.9, 0, 14.3], [3.6, 1.1, 7], 72],
    'entry-door': [[-0.6, 0, 11.4], [-7, 1.2, 11.9], 70],
    'entry-in': [[-6.4, 0, 11.7], [1, 1.2, 11.2], 72],
    'entry-stairs': [[0.4, 0, 12.6], [-0.6, 1.5, 6], 72],
    'piano-west': [[-4.2, 0, 10.6], [-4.6, 1.1, 4.8], 74],
    'piano-east': [[-3.0, 0, 5.3], [-5.0, 1.0, 10.3], 76],
    'stairs-first': [[-1.15, 0, 9.4], [-1.1, 2.1, 5], 74],
    'stairs-second': [[0.35, 1.87, 5.4], [0.4, 3.9, 9], 74],
    'lattice': [[0.12, 1.87, 5.6], [0, 0.9, -1.5], 66],
    'hall': [[0.8, UP, 12.45], [-2.4, UP + 1.2, 12.5], 78],
    'hall-back': [[-1.6, UP, 12.55], [1.3, UP + 1.1, 12.3], 76],
    'landing': [[0.6, UP, 10.9], [-1.9, UP + 1.0, 9.0], 78],
    'den': [[-4.4, UP, 12.55], [-9.6, UP + 1.1, 11.75], 76],
    'den-orange': [[-6.3, UP, 10.25], [-7.7, UP + 1.0, 14.25], 76],
    'den-grey': [[-6.3, UP, 13.65], [-7.7, UP + 1.0, 9.75], 76],
    'craft': [[1.5, UP, 9.6], [5.2, UP + 1.0, 6.8], 78],
    'craft-back': [[4.6, UP, 5.6], [2.6, UP + 1.0, 10.4], 76],
    'craft-table': [[3.3, UP, 8.9], [3.35, UP + 0.75, 7.0], 60],
    'director': [[-1.0, UP, 11.0], [-1.25, UP + 1.3, 13.2], 66],
    'bedroom': [[1.45, UP, 12.55], [5.4, UP + 1.0, 14.35], 82],
    'bedroom-back': [[4.0, UP, 12.55], [2.9, UP + 1.0, 16.45], 78],
    'dress': [[2.2, UP, 15.55], [2.05, UP + 1.1, 19.2], 70],
    'bath': [[2.05, UP, 18.45], [2.35, UP + 1.1, 21.95], 88],
    'bath-left': [[1.6, UP, 18.85], [4.6, UP + 1.2, 19.65], 78],
    'bath-back': [[2.8, UP, 20.65], [1.6, UP + 1.1, 18.55], 80],
    'loft': [[0.2, 0, 15.6], [-3.4, 1.2, 16.6], 78],
    'loft-under': [[-1.9, 0, 16.4], [-2.2, 0.8, 13.6], 70],
    'loft-back': [[-2.9, 0, 17.0], [-0.9, 1.4, 13.6], 80],
    'mud': [[2.1, 0, 14.6], [2.2, 1.1, 18.2], 78],
    'mud-back': [[2.3, 0, 17.8], [1.9, 1.2, 14.7], 78],
    'wash': [[3.6, 0, 15.7], [6.2, 1.1, 16.2], 82],
    // more corners
    'as-03': [[0.2, UP, 11.75], [-4.8, UP + 0.75, 12.8], 98],
    'corridor': [[-1.0, UP, 12.45], [-4.6, UP + 1.1, 12.5], 74],
    'corridor-back': [[-4.3, UP, 12.45], [1.1, UP + 1.1, 12.5], 74],
    'as-06': [[2.9, UP, 12.7], [2.6, UP + 1.0, 16.45], 92],
    'as-07': [[1.15, UP, 12.6], [5.0, UP + 0.85, 13.9], 98],
    'as-05': [[2.35, UP, 18.6], [2.0, UP + 0.95, 21.5], 98],
    'as-04': [[2.0, UP, 18.75], [4.4, UP + 1.0, 19.3], 98],
    'as-09': [[0.38, 1.0, 5.6], [0.4, 3.9, 9], 80],
    'as-14': [[1.75, 0, 10.4], [-3.0, 1.0, 11.75], 84],
    'as-16': [[3.4, 0, 15.95], [6.2, 0.95, 16.3], 98],
    'as-17': [[2.2, 0, 14.9], [2.15, 0.95, 18.2], 98],
    'as-18': [[2.45, 0, 4.9], [3.3, 1.2, 10], 92],
  }; // prettier-ignore
export default async ({ page, shot, log }) => {
  const only = (process.env.ONLY || '').split(',').filter(Boolean),
    eye = +process.env.EYE || 1.6;
  const t0 = Date.now();
  await page.play();
  log('ready after', Date.now() - t0, 'ms');
  await page.eval(async () => {
    const w = console.warn;
    console.warn = () => {};
    await rip.go('nobody', { at: 'home' }); // no screen: nobody else moves the camera
    console.warn = w;
    rip.ui.replaceChildren();
    rip.place.wake?.();
  });
  const view = async (n, p, l, fov = 70) => {
    await page.eval((p, l, fov) => {
      rip.R.setLens(fov, 0);
      rip.cam.position.set(...p);
      rip.cam.lookAt(...l);
      rip.focus.position.set(p[0] + (l[0] - p[0]) * 0.5, p[1] - 1, p[2] + (l[2] - p[2]) * 0.5);
    }, p, l, fov); // prettier-ignore
    await page.run(0.2);
    if (process.env.COST)
      log(n, await page.eval(() => {
        const r = rip.R.r, q = [];
        r.info.autoReset = false;
        for (let i = 0; i < 6; i++) { r.info.reset(); rip.step(1 / 60); q.push([r.info.render.calls, r.info.render.triangles]); }
        r.info.autoReset = true;
        return `draws ${Math.min(...q.map((a) => a[0]))} to ${Math.max(...q.map((a) => a[0]))}, triangles ${Math.max(...q.map((a) => a[1]))}, rooms ${[...rip.place.house.seen].map((id) => { let n = 0; rip.place.house.rooms[id].g.traverseVisible((m) => (n += !!m.isMesh)); return id + ' ' + n; })}`;
      })); // prettier-ignore
    if (process.env.PICS !== '0') await shot(n);
  };
  if (process.env.AT)
    for (const [i, q] of JSON.parse(process.env.AT).entries())
      await view('at-' + i, q.slice(0, 3), q.slice(3, 6), q[6]);
  for (const [k, [p, l, f]] of Object.entries(VIEWS))
    if (only.some((o) => k.startsWith(o))) await view(k, [p[0], p[1] + eye, p[2]], l, f);
  if (only.includes('plan'))
    for (const [n, up] of [
      ['ground', 0],
      ['upper', 1],
    ]) {
      await page.eval((up) => {
        const h = rip.place.house;
        h.look = () => {
          for (const id in h.rooms) {
            h.make(id);
            h.rooms[id].g.visible = id === 'stairs' ? !up : ['hall', 'corridor', 'den', 'craft', 'bedroom', 'dress', 'bath'].includes(id) === !!up;
          }
        };
        rip.cam.up.set(1, 0, 0); // north is up
      }, up); // prettier-ignore
      await view('plan-' + n, [-0.4, 36, 7.8], [-0.4, 0, 7.81], 28);
    }
};
