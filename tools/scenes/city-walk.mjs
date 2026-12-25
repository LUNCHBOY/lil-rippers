// A city as somebody sees it who walks through it, nobody else there. CITY=mexico, ONLY=top,walk,cost, EYE=1.0 for a child
//   AT='[[x,y,z, lookx,looky,lookz, fov], ..]'     any places
const WALK = {
  mexico: [
    ['arrive', [0.2, 1, 17.2], [0, 1.02, 0]], ['street', [0.4, 1, 12.4], [-1, 1.05, 0]], ['south', [0, 1, 8.4], [0, 1, -8]], ['bakery', [4.2, 1, 5.4], [9.4, 1.1, 7.2]],
    ['cafe', [5.6, 1, -2.4], [11.2, 1.3, 0.4]], ['books', [4.6, 1, -5.0], [9, 1.2, -7.6]], ['north', [1.6, 1, -5.4], [0, 1.9, -11.4]], ['flowers', [-3.8, 1, -5.6], [-8.2, 1.15, -6.9]],
    ['west', [-4.4, 1, 1.4], [-11.2, 1.3, -0.4]], ['patio', [-13.6, 1, 0.1], [-21, 0.8, -1.4]], ['basin', [-18.4, 1, -1.2], [-21, 0.4, -3.4]], ['stairs', [-20.6, 1, -2.0], [-15.5, 1.2, 3.6]],
    ['roof', [-13.4, 3.18, 1.2], [4, 0.6, 1]], ['southwest', [-1.5, 1, 4.6], [-8.4, 1.4, 8.6]], ['toys', [-0.6, 1, 13.4], [-4.4, 0.95, 14.8]], ['back', [0, 1, -8.6], [0, 1.1, 18]],
  ],
  malibu: [
    ['arrive', [12.9, 1.75, 14.9], [-3, 1.2, -4]], ['way', [10.9, 1, 8.9], [-6, 1.6, -9]], ['bowl', [4.9, 1, 3.9], [-7, 2.0, -9]], ['water', [2.6, 1, -6.2], [0, 0.8, -30]],
    ['back', [2.6, 1, -9.6], [1, 1.8, 14]], ['hut', [0.6, 1, 7.7], [1.4, 1.4, 11.6]], ['tower', [-2.6, 1, -3.0], [-7.4, 2.0, -9]], ['porch', [-4.7, 1.9, -9.4], [8, 0.6, -14]],
    ['under', [-4.6, 1, -6.6], [-9.4, 0.8, -10]], ['pools', [-16.2, 1, -11.8], [-19.4, 0.4, -15.6]], ['boat', [-16.8, 1, -11.4], [-19.6, 0.6, -9]], ['ledge', [-17.6, 3.2, 1.0], [-10, 2.6, -12]],
    ['lookout', [-16.6, 3.2, -4.6], [-10, 1.5, -26]], ['trail', [-14.6, 1, 9.4], [-19, 2.2, 5]], ['kites', [-9.2, 1, 7.4], [-7.4, 1.2, 10.6]], ['shed', [14.2, 1, 10.6], [17.4, 1.2, 6]],
    ['whale', [10.4, 1, 3.4], [16, 1.5, 4.6]], ['nest', [15.4, 1, -4.6], [20, 0.6, -6]], ['court', [12.4, 1, -4.2], [5, 1.4, -9]], ['roof', [3.4, 3.1, 12.0], [-2, 3.0, 6]],
  ],
  orem: [
    ['arrive', [0, 1.45, 14.4], [0, 1.3, 0]], ['like', [3.0, 0.95, 9.4], [-1.6, 3.0, -3]], ['court', [-6.6, 1.1, 8.0], [2.4, 1.9, -3]], ['court2', [7.2, 1.1, 2.2], [-4, 1.7, -4]], ['west', [-6.4, 1.1, 1.0], [-20, 1.5, -0.6]],
    ['stream', [-14.9, 1.1, 2.6], [-19, 0.8, -3.4]], ['store', [-15.2, 1.1, 1.2], [-21, 1.5, 0]], ['north', [0.4, 1.1, -7.2], [-0.4, 1.4, -21]], ['trees', [2.6, 1.1, -15.2], [-2, 1.5, -21]],
    ['bones', [-0.6, 1.2, -18.0], [4, 0.6, -21.4]], ['east', [6.6, 1.1, -0.4], [21, 1.8, 0]], ['food', [12.6, 1.1, 5.8], [20, 1.7, -2.4]], ['food2', [19.8, 1.1, 0.6], [11, 1.5, -5]],
    ['back', [0.6, 1.1, -8.2], [0, 1.7, 9]], ['doors', [-1.4, 1.1, 9.4], [0.6, 1.3, 17]], ['bowl', [0, 1.05, 4.6], [0, 1.6, -6]], ['log', [1.2, 1, -15.4], [6.4, 0.9, -17.2]],
  ],
  anatolia: [
    ['arrive', [14.6, 1.9, 4.7], [-3, 1.2, -1.2]], ['steps', [9.6, 1.66, 3.1], [-10, 1.9, 0]], ['bowl', [3.4, 1, 2.6], [-1, 1.3, -20]], ['house', [1.5, 1, -4.5], [-2.5, 1.2, 6.6]],
    ['west', [4.5, 1, 1], [-16, 2.6, -1]], ['breakfast', [-9.2, 2.31, 2.6], [-14, 2.0, -5]], ['over breakfast', [-13.4, 2.31, 2.4], [8, 0.4, -4]], ['upper', [-9.4, 3.62, 9.6], [6, 3.4, 11]],
    ['balcony', [-3, 3.62, 8.2], [2, 0.6, -14]], ['doors', [-1.5, 3.62, 8.2], [-7, 4.0, 16]], ['long stair', [4.6, 3.62, 9.8], [14, 0.8, 7]], ['garden', [4.6, -0.6, -8.9], [-16, -0.6, -10.8]],
    ['garden back', [-14.6, -0.37, -11.2], [8, 0.5, -9]], ['roof', [-15.4, 5.69, 9.1], [2, 0.9, -2]], ['lamp room', [-0.6, 1, 7.6], [-3.6, 0.7, 12]], ['back', [11, 1.66, -4], [9, 1.7, 12]], ['pottery', [-11, -0.6, -11.6], [-11.4, -0.5, -5]],
  ],
}; // prettier-ignore
const TOP = { malibu: [['top', [0, 46, 1], [0, 0, 0.5], 56], ['over', [17, 18, 27], [-3, 0, -3], 50], ['far', [-17.6, 5.0, -6], [6, 1.5, 2], 60], ['out', [-3, 9, 8], [4, 2, -40], 60]], mexico: [['top', [-2, 44, 0.5], [-2, 0, 0], 56], ['over', [15, 19, 27], [-2, 0, 0], 50], ['far', [-13.2, 5.1, 0], [12, 7.5, 2.5], 60]], orem: [['top', [0, 26, 26], [0, 0, -4], 60]], anatolia: [['top', [-1, 46, 1], [-1, 0, 0.5], 56], ['over', [17, 21, -23], [-3, 1, 3], 50], ['far', [22, 9, -14], [-8, 5, 4], 60]] }; // prettier-ignore
export default async ({ page, shot, log }) => {
  const id = process.env.CITY || 'mexico',
    only = (process.env.ONLY || 'top,walk').split(','),
    eye = +process.env.EYE || 1.6,
    t0 = Date.now();
  await page.play();
  await page.eval(async (id) => {
    const t = performance.now();
    await rip.visit(id);
    window.took = performance.now() - t;
    const w = console.warn;
    console.warn = () => {};
    await rip.go('nobody', { at: id }); // no screen: nobody else moves the camera
    console.warn = w;
    rip.ui.replaceChildren();
  }, id);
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
  const e = ([x, y, z]) => [x, y * eye, z],
    names = WALK[id].map((w) => w[0]);
  if (only.includes('top')) for (const v of TOP[id]) await view(...v);
  for (const [n, p, l] of WALK[id])
    if (only.includes('walk') || only.includes(n)) await view(n, e(p), [l[0], l[1] * eye, l[2]]);
  if (process.env.HIDE) await page.eval(() => rip.place.hide.act()), await page.run(1);
  if (process.env.AT)
    for (const [i, q] of JSON.parse(process.env.AT).entries()) await view('at-' + i, q.slice(0, 3), q.slice(3, 6), q[6] || 60); // prettier-ignore
  if (only.includes('cost'))
    log(await page.eval((W, eye) => {
      const r = rip.R.r, L = [];
      r.info.autoReset = false;
      for (const [n, p, l] of W) {
        rip.R.setLens(66, 0);
        rip.cam.position.set(p[0], p[1] * eye, p[2]); rip.cam.lookAt(l[0], l[1] * eye, l[2]);
        rip.focus.position.set(p[0] + (l[0] - p[0]) * 0.5, 0.3, p[2] + (l[2] - p[2]) * 0.5);
        const q = [];
        for (let i = 0; i < 5; i++) { r.info.reset(); rip.step(1 / 60); q.push([r.info.render.calls, r.info.render.triangles]); }
        L.push(n + ' ' + Math.max(...q.map((a) => a[0])) + ' draws, ' + Math.max(...q.map((a) => a[1])) + ' triangles');
      }
      const M = [];
      rip.place.group.traverse((m) => m.isMesh && M.push([((m.geometry.index || m.geometry.attributes.position).count / 3) * (m.isInstancedMesh ? m.count : m.geometry.instanceCount < 1e9 ? m.geometry.instanceCount || 1 : 1) | 0, m.name || m.parent?.name || m.type, m.castShadow ? 'shadow' : '']));
      M.sort((a, b) => b[0] - a[0]);
      return L.concat(JSON.stringify(rip.place.map?.stats), M.slice(0, 14).map((m) => m.join(' ')), M.length + ' meshes').join('\n');
    }, WALK[id], eye)); // prettier-ignore
  log('errors:', JSON.stringify(page.errors.slice(0, 6)), names.length);
};
