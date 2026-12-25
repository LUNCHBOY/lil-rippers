// The river camp in sheets of eight, so that one run shows a lot. Pictures: <SET>-1.jpg ..
//   SET=walk   (nothing: both) from where the player walks, the player in the picture      SET=look  from anywhere: what is hidden, the mirror, the boats
//   ONLY=word  only the views whose name has it
// Under every picture: draws and thousands of triangles, for the eye and for the shadows together.
import fs from 'node:fs';
import path from 'node:path';
const WALK = [
  ['arrive', null], ['landing stage', [0.6, 0, 1.5, -1.57, 0]], ['yard', [5.2, 0, -5.6, 3.0, 0]], ['bowl', [13.4, 0, 0.6, -1.4, -0.05]],
  ['fire', [6.2, 0, 11.6, -1.5, 0]], ['stand', [13.6, 0, 6.0, 0.8, 0]], ['kitchen', [9.6, 0, 9.8, 0.75, 0]], ['maps', [12.4, 0, -8.2, 2.6, 0]],
  ['other bank', [-27.8, 0, 0.2, -1.7, 0]], ['cantina', [-29.6, 0, -2.6, -2.1, 0]], ['looking back', [-27.4, 0, -1.2, 1.5, 0.03]], ['house', [-31.0, 0, 5.8, -1.7, 0]],
  ['sandbank', [-14.6, -0.2, 5.8, 1.8, 0]], ['ford', [-6.0, -0.3, -16.2, -1.2, 0]], ['hide', [0.4, 0, 14.6, -0.6, 0]], ['truck', [21.4, 0, -4.6, 1.2, 0]],
]; // prettier-ignore
// from x y z, to x y z, lens
const LOOK = [
  ['hippos', -11, 0.6, 1.6, -17.4, -0.2, -0.4, 40], ['lechwe', -20, 1.2, -9, -28, 0.6, -13.5, 40], ['zebra', -28, 1.6, -7, -44, 0.8, -9, 36], ['giraffe', -30, 2, -6, -70, 3, -14, 20],
  ['crocodile', -20.5, 1.0, -6.6, -24, 0, -8.4, 40], ['eagle', -7.4, 3.2, -8.2, -10.6, 4.2, -11.4, 30], ['tree top', 1.8, 6.6, -14.6, -8, 1, -3, 60], ['from high', 16, 13, 18, -8, 0, -2, 50],
]; // prettier-ignore
export async function arrive(page, log, opts = {}) {
  await page.play();
  // as if the place were open already
  await page.eval(async (opts) => {
    if (!rip.save.data.rippers.length) rip.save.first('p04', { core: 'cat', name: 'Biscuit' });
    rip.save.data.tour = {
      v: 1,
      at: 'cuando',
      cities: { cuando: { been: 1, found: 0, done: 0, beat: {}, ...opts.city } },
    };
    window.T0 = performance.now();
    void rip.go('roam', { at: 'cuando', ...opts });
  }, opts);
  for (let i = 0; i < 400 && !(await page.eval(() => !!rip.screen?.me)); i++) await page.run(0.05);
  const t = await page.eval(() => performance.now() - T0);
  const covered = () => page.eval(async () => (await import('/js/rip/roam/wipe.js')).wipe.on);
  for (let i = 0; i < 400 && (await covered()); i++) await page.run(0.1);
  log('there after', Math.round(t), 'ms, open after', Math.round(await page.eval(() => performance.now() - T0)), 'ms');
  await page.run(1);
}
export default async ({ page, log }) => {
  const dir = process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : 'previews/cuando',
    set = process.env.SET || 'all',
    all = [...(set === 'look' ? [] : WALK), ...(set === 'walk' ? [] : LOOK)].filter(
      (v) => !process.env.ONLY || process.env.ONLY.split(',').some((w) => v[0].includes(w)),
    );
  await arrive(page, log);
  for (let i = 0; i < all.length; i += 8) {
    const [jpg, say] = await page.eval(async (V) => {
      const C = document.createElement('canvas'), W = 960, H = 540, g = C.getContext('2d'), src = rip.R.r.domElement, say = []; // prettier-ignore
      C.width = W * 2;
      C.height = H * Math.ceil(V.length / 2);
      for (const [n, v] of V.entries()) {
        const walk = v.length === 2;
        const { body, view } = rip.screen, r = rip.R.r; // prettier-ignore
        if (walk && v[1]) body.put(...v[1].slice(0, 4)), (view.yaw = v[1][3]), (view.pitch = v[1][4]), view.snap();
        if (!walk) body.put(9, 0, 9, 0), view.snap();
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
        say.push(`${v[0]} ${r.info.render.calls}/${Math.round(r.info.render.triangles / 1000)}k`);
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
