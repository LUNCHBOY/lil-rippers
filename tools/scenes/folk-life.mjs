// The alley with everybody in it. Pictures of the places, a strip of moments, and what it costs.
//   NOW=100   the clock to begin with     SPOTS=yard,lane     STRIP=8  so many pictures, a second and a quarter apart
const VIEWS = {
  yard: [
    [3.0, 2.1, 0.9],
    [7.2, 0.8, -3.9],
  ],
  yardwide: [
    [2.9, 3.4, 1.0],
    [7.5, 0.5, -4.2],
  ],
  bench: [
    [7.4, 1.5, -1.2],
    [10.2, 0.7, -3.7],
  ],
  bowl: [
    [6.8, 1.9, 0.2],
    [6.8, 0.5, -3.8],
  ],
  lane: [
    [0.2, 1.7, 17.4],
    [0, 1.0, 9],
  ],
  sweets: [
    [1.0, 1.6, 9.2],
    [-2.4, 0.9, 7.0],
  ],
  upper: [
    [4.0, 1.8, -9.6],
    [4.4, 0.9, -18],
  ],
};
export default async ({ page, shot, log }) => {
  await page.play('title');
  await page.eval(
    async (now) => {
      const { default: Folk } = await import('/js/rip/folk/folk.js');
      await rip.visit('alley');
      await rip.go('nothing').catch(() => {});
      rip.ui.replaceChildren();
      rip.save.data.settings.folk = {};
      window.you = { x: 0, y: 0, z: 25, yaw: 0, vx: 0, vz: 0 };
      window.folk = new Folk(rip, rip.place, { me: 'p01', now });
      window.look = (a, b) => (
        rip.cam.position.set(...a),
        rip.cam.lookAt(...b),
        rip.cam.updateMatrixWorld(),
        rip.focus.position.set(b[0], 0.5, b[2])
      );
      window.ms = [];
      window.tick = (dt) => {
        const t = performance.now();
        folk.update(dt, you);
        ms.push(performance.now() - t);
      };
      window.built = performance.now();
      for (let i = 0; i < 60 && folk.wanted.length; i++) folk.update(1 / 60, you);
      window.built = performance.now() - built;
    },
    +(process.env.NOW || 100),
  );
  log('bodies made in ms', await page.eval(() => built | 0), 'people', await page.eval(() => folk.people.length));
  for (const v of (process.env.SPOTS || 'yard,bench,lane,sweets').split(',')) {
    await page.eval((v) => {
      rip.R.setLens(38, 0);
      look(...v);
      ms.length = 0;
    }, VIEWS[v]);
    await page.run(1.2, 'tick(1/60)');
    log(
      v,
      await page.eval(() => {
        const l = ms.slice(12).sort((a, b) => a - b);
        return {
          mean: +(l.reduce((a, b) => a + b, 0) / l.length).toFixed(2),
          worst: +l[l.length - 1].toFixed(2),
          seen: folk.people.filter((p) => p.seen).length,
          calls: rip.R.renderer?.info?.render?.calls ?? rip.R.gl?.info?.render?.calls,
        };
      }),
    );
    await shot('life-' + v);
    for (let i = 1; i < +(process.env.STRIP || 0); i++) {
      await page.run(1.25, 'tick(1/60)');
      await shot(`life-${v}-${i}`);
    }
  }
};
