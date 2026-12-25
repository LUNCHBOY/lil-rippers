// What two Lil Rippers cost to draw. The same picture many times, waiting for the graphics card each time, once with them and once without.
//   battle: at the size of a battle.  near: one fills the picture, which shows what a single point of it costs.  first: until the first picture
// PAINT='{"finish":"jade"}' puts looks on both.   NAME: only for the printout
import { setup } from './model-lib.mjs';
export default async ({ page }) => {
  await page.play('none');
  await setup(page);
  const o = await page.eval(
    async (extra) => {
      const r = rip.R.r,
        gl = r.getContext(),
        px = new Uint8Array(4),
        wait = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px),
        med = (l) => l.sort((a, b) => a - b)[l.length >> 1],
        time = (n) => {
          const l = [];
          for (let i = 0; i < n; i++) {
            const t = performance.now();
            for (let k = 0; k < 4; k++) rip.R.render ? rip.R.render() : r.render(rip.scene, rip.cam);
            wait();
            l.push((performance.now() - t) / 4);
          }
          return med(l);
        },
        out = {};
      const t0 = performance.now(),
        two = [0, 1].map(
          (i) => new L.M.RipperMesh(rip.R, { ...L.W.SAMPLES[i], paint: { ...L.W.SAMPLES[i].paint, ...extra } }),
        );
      out.make = performance.now() - t0;
      two.forEach((m, i) => L.put(m, i ? 0.3 : -0.3, 0, 0));
      let a = 0;
      const go = (n) => {
        for (let i = 0; i < n; i++) {
          for (const m of two) m.pose({ angle: (a += 0.5), spin: 0.8 });
          rip.step(1 / 60);
        }
      };
      L.cam([0, 1.5, 2.2], [0, 0.08, 0], 36);
      const t1 = performance.now();
      go(1);
      wait();
      out.first = performance.now() - t1;
      go(40);
      for (const [name, p, fov] of [
        ['battle', [0, 1.5, 2.2], 36],
        ['near', [-0.3, 0.42, 0.42], 26],
      ]) {
        L.cam(p, [name === 'near' ? -0.3 : 0, 0.08, 0], fov);
        go(4);
        const l = [[], []];
        for (let k = 0; k < 5; k++)
          for (const on of [1, 0]) {
            two.forEach((m) => (m.root.visible = !!on));
            rip.step(0.0001);
            l[on].push(time(12));
            if (!k) {
              r.info.autoReset = false;
              r.info.reset();
              r.render(rip.scene, rip.cam);
              out[name + (on ? 'On' : 'Off')] = [r.info.render.calls, r.info.render.triangles];
              r.info.autoReset = true;
            }
          }
        out[name] = [med(l[1]), med(l[0]), med(l[1]) - med(l[0])];
        two.forEach((m) => (m.root.visible = true));
      }
      return out;
    },
    JSON.parse(process.env.PAINT || '{}'),
  );
  console.log(
    process.env.NAME || 'now',
    JSON.stringify(o, (k, v) => (typeof v === 'number' ? +v.toFixed(3) : v)),
  );
};
