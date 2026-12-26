// Leshan in sheets of eight, so that one run shows a lot. Pictures: <SET>-1.jpg ..
//   SET=walk   (nothing: both) from where the player walks, the player in the picture      SET=look  from anywhere
//   ONLY=word  only the views whose name has it
// Under every picture: draws and thousands of triangles, for the eye and for the shadows together, and the draws of the place alone.
import fs from 'node:fs';
import path from 'node:path';
const WALK = [
  ['arrive', null], ['court', [50.0, 1.5, 9.6, -2.6, 0]], ['tea', [44.4, 1.5, -0.6, 2.7, 0]], ['lane', [40.6, 1.5, 9.4, 3.0, 0]], ['bridge', [37.0, 1.6, 2.6, -1.57, 0.05]],
  ['gallery', [24.6, 2, 5.6, -0.9, 0]], ['exit', [16.4, 2, 7.25, -1.57, 0.25]], ['its feet', [9.0, 1.4, 9.6, -2.2, 0.75]], ['turns', [-12, 1.4, 13.0, -2.2, 0.4]],
  ['beside its head', [15.4, 34, -5.0, -1.9, 0.05]], ['west terrace', [-13.4, 34, -5.0, 1.9, 0.05]], ['temple', [0, 34.6, -18.9, 3.14, 0.08]], ['pond', [4.6, 34.6, -22.6, 2.2, -0.15]],
  ['pagoda', [15.6, 34, -4.6, 2.6, 0.2]], ['village', [56, 1.5, 9.4, 2.6, 0]], ['looking back', [6, 1.4, 12.6, 1.9, 0]],
  // the climb, with the player on it: SET=walk ONLY=climb
  ['climb foot', [6.05, 5.6, 2.6, 3.0, 0.35]], ['climb knee', [4.6, 10.85, 0.7, -2.6, 0.3]], ['climb between the knees', [1.0, 14.9, -2.9, 1.7, 0.2]], ['climb hand', [6.2, 20.5, -1.6, 2.9, 0.3]],
  ['climb sleeve', [8.9, 24.6, -6.6, -2.2, 0.25]], ['climb fold', [-2.0, 22.0, -5.9, 1.7, 0.25]], ['climb shoulder', [5.6, 31.2, -9.2, -1.6, 0.25]], ['climb ear', [3.0, 33.5, -8.6, -2.6, 0.2]],
  ['climb behind the head', [0.8, 35.5, -11.2, 1.2, 0.2]], ['climb hair', [0.8, 39.0, -11.1, 0.0, 0.2]], ['climb top', [0, 40.6, -7.4, 0.5, -0.05]], ['climb down', [0, 40.6, -6.6, 0.0, -0.8]],
  ['climb shelf', [-10.3, 19.3, -5.0, 0.6, 0]], ['climb rock', [-10.2, 12.9, -3.6, 1.2, 0.3]], ['climb knee down', [6, 20.5, 0, 0.3, -0.7]], ['climb top west', [0, 40.6, -7.4, -1.7, -0.1]],
]; // prettier-ignore
// from x y z, to x y z, lens
const LOOK = [
  ['hint', 54.4, 2.9, 16.6, 8, 16, 0, 26], ['throat', 1, 3, 13, 0, 32, -7, 24], ['tunnel', 17.2, 3.8, 7.3, 11, 3, 7.3, 70], ['niche', -3, 2.4, 13.5, 11, 14, 0, 70],
  ['up', 9.6, 3.0, 8.0, 0, 24, -2, 78], ['face', 0, 33, 16, 0, 35.5, -6, 45], ['face from the terrace', 15.5, 35.7, -7, 0, 35.6, -6, 60], ['whole', 6, 14, 60, 4, 20, 0, 66],
  ['hands', 0, 16, 17, 0, 14, 0, 56], ['stream', 30, 3, 12, 30, 9, -14, 66], ['old road', 32, 9, -4, 24.6, 9, -9, 60], ['tea room', 43.0, 3.2, -1.4, 47, 2.7, -8.6, 66],
  ['tea table', 46.2, 2.95, -4.3, 45.9, 2.4, -6.5, 44], ['macaque', 21.6, 35.7, -14.0, 23.0, 34.4, -16.1, 34, [20.8, 34, -14.2]], ['bell', 19.4, 3.6, 9.4, 21.1, 3.2, 7.5, 50, [22.6, 2, 7.6]], ['lotus', 5.2, 36.0, -21.6, 5.9, 35.0, -23.3, 40, [4.0, 34.6, -21.8]],
  ['ways right', 13, 13, 24, 4, 16, 0, 62], ['ways left', -12, 14, 22, -4, 16, -2, 66], ['ways up', 0, 26, 18, 0, 30, -6, 66], ['ways head', 9, 37, -1, 0, 36.5, -9, 60],
  ['jade', 40.0, 1.3, 14.4, 39.9, 0.0, 16.6, 46, [41.6, -0.5, 14.6]], ['from the river', 26, 2.0, 27, 40, 5, -4, 60], ['toes', -9, 3.0, 14.6, 0, 3, 5, 56], ['pagoda and bamboo', 6, 40, -12, 19.6, 40, -12, 56],
]; // prettier-ignore
export async function arrive(page, log, opts = {}) {
  await page.play();
  // a shape with a hole in its numbers says who it is
  await page.eval(async () => {
    const { THREE } = await import('/js/render.js'), was = THREE.BufferGeometry.prototype.computeBoundingSphere; // prettier-ignore
    window.NANS = [];
    THREE.BufferGeometry.prototype.computeBoundingSphere = function () {
      was.call(this);
      if (Number.isNaN(this.boundingSphere?.radius)) NANS.push(this);
    };
  });
  await page.eval(async (opts) => {
    if (!rip.save.data.rippers.length) rip.save.first('p04', { core: 'cat', name: 'Biscuit' });
    rip.save.data.tour = {
      v: 1,
      at: 'leshan',
      cities: { leshan: { been: 1, found: 0, done: 0, beat: {}, ...opts.city } },
    };
    window.T0 = performance.now();
    (await import('/js/rip/tour/cities.js')).test('leshan', { riplord: !!opts.lord });
    void rip.go('roam', { at: 'leshan', ...opts });
  }, opts);
  for (let i = 0; i < 400 && !(await page.eval(() => !!rip.screen?.me)); i++) await page.run(0.05);
  const t = await page.eval(() => performance.now() - T0);
  const covered = () => page.eval(async () => (await import('/js/rip/roam/wipe.js')).wipe.on);
  for (let i = 0; i < 400 && (await covered()); i++) await page.run(0.1);
  log('screen', await page.eval('rip.name'), 'errors', JSON.stringify(page.errors.slice(0, 4)));
  log('there after', Math.round(t), 'ms, open after', Math.round(await page.eval(() => performance.now() - T0)), 'ms');
  await page.run(1);
}
export default async ({ page, log }) => {
  const dir = process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : 'previews/leshan',
    set = process.env.SET || 'all',
    all = [...(set === 'look' ? [] : WALK), ...(set === 'walk' ? [] : LOOK)].filter(
      (v) => !process.env.ONLY || process.env.ONLY.split(',').some((w) => v[0].includes(w)),
    );
  await arrive(page, log);
  await page.eval(() => {
    // what of the place itself is in the picture: one draw each
    window.PLACE_DRAWS = () => {
      let n = 0;
      const see = (o) => { if (!o.visible || o.name === 'life') return; if (o.isMesh && o.userData.drawn === rip.R.r.info.render.frame) n++; o.children.forEach(see); }; // prettier-ignore
      see(rip.place.group);
      return n;
    };
    rip.place.group.traverse((o) => { if (o.isMesh) { const was = o.onAfterRender; o.onAfterRender = function (r, s, cam, ...q) { if (cam === rip.cam || cam === rip.R.cam) o.userData.drawn = r.info.render.frame; was.call(this, r, s, cam, ...q); }; } }); // prettier-ignore
  });
  log('holes', await page.eval(() => JSON.stringify(NANS.map((g) => { let n = '?'; rip.R.scene.traverse((o) => { if (o.geometry === g) { n = o.name; for (let p = o.parent; p; p = p.parent) n = p.name + ' > ' + n; } }); const a = g.attributes.position; let k = 0; for (let i = 0; i < a.array.length; i++) if (Number.isNaN(a.array[i])) k++; return n + ' ' + k + ' of ' + a.array.length + ' ' + Object.keys(g.attributes); })))); // prettier-ignore
  for (let i = 0; i < all.length; i += 8) {
    const [jpg, say] = await page.eval(async (V) => {
      const C = document.createElement('canvas'), W = 960, H = 540, g = C.getContext('2d'), src = rip.R.r.domElement, say = []; // prettier-ignore
      C.width = W * 2;
      C.height = H * Math.ceil(V.length / 2);
      for (const [n, v] of V.entries()) {
        const walk = v.length === 2;
        const { body, view } = rip.screen, r = rip.R.r; // prettier-ignore
        if (walk && v[1]) body.put(...v[1].slice(0, 4)), (view.yaw = v[1][3]), (view.pitch = v[1][4]), view.snap();
        if (!walk) v[8] ? body.put(...v[8], 0) : body.put(v[2] > 30 ? -3 : 46, v[2] > 30 ? 34.6 : 1.5, v[2] > 30 ? -31 : 10, 0), view.snap();
        for (let k = 0; k < 40; k++) rip.step(1 / 60);
        r.info.autoReset = false;
        if (!walk) {
          rip.R.setLens(v[7], 0);
          rip.cam.position.set(v[1], v[2], v[3]);
          rip.cam.lookAt(v[4], v[5], v[6]);
          rip.cam.updateMatrixWorld();
          rip.focus.position.set(v[4], v[5], v[6]);
        }
        r.info.reset();
        rip.R.render(0.0001, rip.focus);
        const own = PLACE_DRAWS(); // prettier-ignore
        say.push(`${v[0]} ${r.info.render.calls} (${own})/${Math.round(r.info.render.triangles / 1000)}k`);
        r.info.autoReset = true;
        g.drawImage(src, 0, 0, src.width, src.height, (n % 2) * W, ((n / 2) | 0) * H, W - 3, H - 3);
        g.font = '20px sans-serif';
        g.fillStyle = '#fff';
        g.fillText(say.at(-1), (n % 2) * W + 12, ((n / 2) | 0) * H + 26);
        await new Promise((r) => setTimeout(r));
      }
      return [C.toDataURL('image/jpeg', 0.88).split(',')[1], say.join(' · ')];
    }, all.slice(i, i + 8)); // prettier-ignore
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `${set}-${i / 8 + 1}.jpg`), Buffer.from(jpg, 'base64'));
    log(say);
  }
  log('errors:', JSON.stringify(page.errors.slice(0, 6)));
};
