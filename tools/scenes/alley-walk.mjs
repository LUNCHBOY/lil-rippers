// The alley as somebody sees it who walks through it. ONLY=down,back,top,yard,roof,spots,cost picks some. EYE=1.0 for a child
const LANE = [
  [0, 19], [0, 15], [0, 11], [0.1, 7.6], [1.8, 4.6], [4, 1.8], [5, -2], [4.6, -6], [4, -10], [4, -14], [3.9, -18],
]; // prettier-ignore
export default async ({ page, shot, log }) => {
  const only = (process.env.ONLY || 'top,down').split(','),
    eye = +process.env.EYE || 1.6;
  const t0 = Date.now();
  await page.play();
  await page.eval(async () => {
    const t = performance.now();
    await rip.visit('alley');
    window.took = performance.now() - t;
    const w = console.warn;
    console.warn = () => {};
    await rip.go('nobody', { at: 'alley' }); // no screen: nobody else moves the camera
    console.warn = w;
    rip.ui.replaceChildren();
  });
  log('place built in', Math.round(await page.eval('took')), 'ms,', Date.now() - t0, 'ms with the first pictures');
  const view = async (n, p, l, fov = 66) => {
    await page.eval((p, l, fov) => {
      rip.R.setLens(fov, 0);
      rip.cam.position.set(...p);
      rip.cam.lookAt(...l);
      rip.focus.position.set(p[0] + (l[0] - p[0]) * 0.5, 0.3, p[2] + (l[2] - p[2]) * 0.5);
    }, p, l, fov); // prettier-ignore
    await page.run(0.1);
    await shot(n);
  };
  if (only.includes('dye')) {
    await view('entry', [1.2, 1.7, -9.45], [-5.4, 1.44, -9.45]);
    await view('arrival', [-3.4, 2.0, -9.5], [-11.1, 1.65, -5.25]);
    await view('passage', [-10.2, 1.56, 9.6], [-10.9, 1.86, -1]);
    await view('loft', [-13.4, 4.38, -4.87], [-13.42, 3.9, 3.1]);
  }
  if (only.includes('top')) {
    await view('top', [3, 46, 0.5], [3, 0, 0], 58);
    await view('over', [-14, 17, 26], [3, 0, 2], 55);
  }
  if (only.includes('down'))
    for (let i = 0; i < LANE.length - 1; i++) {
      const [a, b] = LANE[i], [c, d] = LANE[i + 1];
      await view('down-' + String(i).padStart(2, '0'), [a, eye, b], [a + (c - a) * 1.5, eye * 0.97, b + (d - b) * 1.5]);
    } // prettier-ignore
  if (only.includes('back'))
    for (let i = LANE.length - 1; i > 0; i--) {
      const [a, b] = LANE[i], [c, d] = LANE[i - 1];
      await view('back-' + String(i).padStart(2, '0'), [a, eye, b], [a + (c - a) * 1.5, eye * 0.97, b + (d - b) * 1.5]);
    } // prettier-ignore
  for (const [k, p, l, f] of [
    ['yard', [3.4, 1.7, 1.6], [8, 1.5, -5], 66],
    ['yard2', [11, 1.7, -7.6], [4, 1.6, 0], 66],
    ['roof', [10.8, 4.6, 4.6], [3, 2.6, -4], 66],
    ['roof2', [-3.4, 5, 8.6], [4, 2, 2], 66],
    ['wide', [0.1, 1.9, 17.6], [0.2, 1.7, 8], 66],
    ['home', [0, 1.6, 12.6], [0.2, 1.8, 20], 60],
    ['shop', [2.2, 1.5, 7.4], [-0.1, 1.8, 3], 62],
  ])
    if (only.includes(k)) await view(k, p, l, f);
  if (process.env.AT) {
    const a = JSON.parse(process.env.AT);
    for (const [i, q] of a.entries()) await view('at-' + i, q.slice(0, 3), q.slice(3, 6), q[6] || 60);
  }
  if (only.includes('cost')) {
    const out = await page.eval(async () => {
      const r = rip.R.r;
      const L = [];
      for (const [n, p, l] of [['spawn', [0, 1.7, 18.5], [0, 1.6, 8]], ['yard', [3.4, 1.7, 1.6], [8, 1.5, -5]], ['roof', [10.8, 4.6, 5.4], [3, 2, -4]], ['back', [4, 1.7, -17], [4, 1.6, 0]]]) {
        rip.cam.position.set(...p); rip.cam.lookAt(...l);
        r.info.autoReset = false;
        const q = [];
        for (let i = 0; i < 6; i++) { r.info.reset(); rip.step(1 / 60); q.push([r.info.render.calls, r.info.render.triangles]); }
        L.push(n + ' draws ' + Math.max(...q.map((a) => a[0])) + ' (' + Math.min(...q.map((a) => a[0])) + '), triangles ' + Math.max(...q.map((a) => a[1])) + ' (' + Math.min(...q.map((a) => a[1])) + ')');
      }
      return L.concat(rip.place.group.children.length + ' meshes ' + JSON.stringify(rip.place.map?.stats)).join('\n');
    }); // prettier-ignore
    log(out);
  }
};
