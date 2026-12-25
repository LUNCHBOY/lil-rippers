// The old port of Marseille in sheets of eight, so that one run shows a lot. Pictures: <SET>-1.jpg ..
//   SET=walk   (nothing: both) from where the player walks, the player in the picture      SET=look  from anywhere: what is hidden, the mirror, the boats
//   ONLY=word  only the views whose name has it
// Under every picture: draws and thousands of triangles, for the eye and for the shadows together.
import fs from 'node:fs';
import path from 'node:path';
const WALK = [
  ['arrive', null], ['mirror', [12.6, 0, 6.3, -1.9, 0.35]], ['bowl', [16.2, 0, 4.6, -2.0, -0.05]], ['north quay', [4.6, 0, -11.4, -1.75, 0]],
  ['stair', [0.6, 0, -11.6, 3.0, 0.12]], ['square', [0.2, 3.6, -21.9, -2.4, 0]], ['fort', [-21.6, 0, -12.6, -1.5, 0.12]], ['back over the basin', [-17, 0, 14.8, 1.9, 0]],
  ['terrace', [-32.4, 4.6, -13.4, 0.9, -0.05]], ['cat', [18.3, 0, 0.1, 2.9, 0]], ['south quay', [6.2, 0, 14.9, -1.35, 0]], ['church', [-6, 0, -11.4, 0.12, 0.12]], ['stand', [16.0, 0, -7.2, 2.2, 0]],
  ['lane', [15.0, 3.6, -22.3, -1.6, 0]], ['jetty', [3.8, 0, 7.3, -1.7, 0]], ['stall', [11.4, 0, -0.3, 3.1, 0]], ['looking back', [5.9, 0, 2.0, 1.45, 0.05]],
]; // prettier-ignore
// from x y z, to x y z, lens
const LOOK = [
  ['ferry', -3.4, 2.1, -10.2, -8.5, 0.4, -5.4, 46], ['ship', -9.0, 3.4, -3.0, -19.5, 2.6, -6.8, 50], ['mast top', -14.5, 8.6, -2.6, -19.0, 6.6, -6.7, 46], ['bell', 9.6, 1.7, -11.7, 8.65, 1.6, -14.6, 40],
  ['sardine', -8.8, 5.3, -29.6, -13.4, 5.0, -31.4, 50], ['cicada', -9.4, 5.2, -29.0, -10.5, 5.0, -30.5, 34], ['boules', -5.0, 6.2, -20.6, -6.0, 3.7, -28.5, 48], ['floats: raft', 3.4, 1.4, 0.8, 0.0, -0.1, -1.6, 46],
  ['run from its start', -0.2, 2.2, 18.6, -1.6, 0.5, 8.0, 52], ['boats near', 6.6, 1.5, 6.0, 0.5, 0.0, 4.0, 46], ['painted harbour', -9.5, 5.2, -31.5, -13.5, 5.0, -31.0, 60], ['the Mayor', 11.6, 1.9, -0.8, 11.6, 2.2, -4.2, 44],
  ['church hill', -4, 2.2, -12.6, -30, 17, 55, 34], ['from high', 24, 21, 26, -6, 0, -2, 50], ['mirror from the middle', 14.8, 1.7, 9.8, 11.0, 3.6, 1.0, 62], ['fish hall', -14.8, 1.9, 6.2, -26, 3, 13.5, 54],
]; // prettier-ignore
export async function arrive(page, log, opts = {}) {
  await page.play();
  await page.eval(async (opts) => {
    if (!rip.save.data.rippers.length) rip.save.first('p04', { core: 'cat', name: 'Biscuit' });
    rip.save.data.tour = {
      v: 1,
      at: 'marseille',
      cities: { marseille: { been: 1, found: 0, done: 0, beat: {}, ...opts.city } },
    };
    window.T0 = performance.now();
    void rip.go('roam', { at: 'marseille', ...opts });
  }, opts);
  for (let i = 0; i < 400 && !(await page.eval(() => !!rip.screen?.me)); i++) await page.run(0.05);
  const t = await page.eval(() => performance.now() - T0);
  const covered = () => page.eval(async () => (await import('/js/rip/roam/wipe.js')).wipe.on);
  for (let i = 0; i < 400 && (await covered()); i++) await page.run(0.1);
  log('there after', Math.round(t), 'ms, open after', Math.round(await page.eval(() => performance.now() - T0)), 'ms');
  await page.run(1);
}
export default async ({ page, log }) => {
  const dir = process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : 'previews/marseille',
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
        if (!walk) body.put(v[1] + (v[1] > 6 ? 1.6 : 0), v[2] > 3.6 && v[2] < 6.5 ? 3.6 : 0, v[3], 0), view.snap();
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
