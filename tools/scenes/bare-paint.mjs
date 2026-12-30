// A lit thing without normals, of each kind of material the game uses: no shader may fail, and all of them look alike.
//   node tools/look.mjs tools/scenes/bare-paint.mjs --size 814x430 --out previews/x
import assert from 'node:assert/strict';
export default async ({ page, shot, wait, log }) => {
  await page.play('title');
  const q = await page.eval(async () => {
    const T = await import('three'),
      out = {},
      R = rip.R,
      cam = new T.PerspectiveCamera(30, 1, 0.1, 20),
      N = 128,
      to = new T.WebGLRenderTarget(N, N),
      px = new Uint8Array(N * N * 4),
      seen = (scene) => {
        R.r.setRenderTarget(to);
        R.r.setClearColor(0, 0);
        R.r.clear();
        R.r.render(scene, cam);
        R.r.readRenderTargetPixels(to, 0, 0, N, N, px);
        R.r.setRenderTarget(null);
        let n = 0, sum = 0; // prettier-ignore
        for (let i = 0; i < px.length; i += 4) if (px[i] + px[i + 1] + px[i + 2] > 0) n++, (sum += px[i] + px[i + 1] + px[i + 2]);
        return [n, n ? Math.round(sum / n) : 0];
      };
    cam.position.set(0, 0.25, 0.9);
    cam.lookAt(0, 0.08, 0);
    for (const K of ['MeshLambertMaterial', 'MeshStandardMaterial', 'MeshPhysicalMaterial']) {
      const s = new T.Scene(), g = new T.SphereGeometry(0.15, 24, 16); // prettier-ignore
      g.deleteAttribute('normal');
      s.add(new T.Mesh(g, new T[K]({ color: '#e05030' })));
      out[K] = seen(s);
    }
    return out;
  });
  log(JSON.stringify(q));
  await wait(500);
  assert.deepEqual(page.errors, []);
  for (const [k, v] of Object.entries(q)) assert.ok(v[0] > 200 && Math.abs(v[1] - q.MeshStandardMaterial[1]) < 6, `${k} ${v}`);
};
