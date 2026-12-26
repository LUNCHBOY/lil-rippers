// The cave hotels in sheets of eight, so that one run shows a lot. Pictures: <SET>-1.jpg ..
//   SET=walk   (nothing: both) from where the player walks, the player in the picture      SET=look  from anywhere
//   ONLY=word  only the views whose name has it
// Under every picture: draws and thousands of triangles, for the eye and for the shadows together, and the draws of the place alone.
import fs from 'node:fs';
import path from 'node:path';
const WALK = [
  ['arrive', null], ['bowl', [5.4, 0, 3.4, -2.1, 0]], ['potter', [-9.4, -2.2, -10.6, -0.5, 0]], ['wheel', [-9.6, -2.2, -9.0, -0.9, 0]], ['breakfast', [-9.0, 2.1, 3.0, -2.6, 0.1]],
  ['ledge', [-14.2, 7.55, -1.7, 2.7, 0.45]], ['loom', [-9.6, 4.2, 10.6, -0.2, 0]], ['garden', [1.0, -2.2, -8.6, -1.9, 0]], ['balloon', [12.6, 1.05, 10.6, 1.9, 0.1]],
]; // prettier-ignore
// from x y z, to x y z, lens
const LOOK = [
  ['tall rock', -3, 5, 4, -16.5, 8.5, -2.6, 62], ['rock from the bowl', 4, 2, 5, -16.5, 8, -2.6, 50], ['steps', -12.0, 10.6, -7.6, -16.4, 9.6, -3, 60], ['top', -13.6, 14.6, 0.4, -16.6, 13.6, -2.8, 56],
  ['wheel near', -12.4, -0.9, -9.6, -10.8, -1.35, -7.7, 44, [-6, -2.2, -9.6]], ['tulip', -1.4, 6.9, -9.2, -3, 6.0, -11, 46, [-6, -2.2, -9.6]], ['dove', 4.4, -0.2, -10.3, 5.8, -0.4, -10.9, 40, [3.6, -2.2, -9.6]],
  ['wools', 6.6, -0.9, -8.4, 5.0, -2.1, -9.9, 50, [3.6, -2.2, -9.0]],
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
      at: 'anatolia',
      cities: { anatolia: { been: 1, found: 0, done: 0, beat: {}, ...opts.city } },
    };
    window.T0 = performance.now();
    (await import('/js/rip/tour/cities.js')).test('anatolia', { riplord: !!opts.lord });
    void rip.go('roam', { at: 'anatolia', ...opts });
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
  const dir = process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : 'previews/anatolia',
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
