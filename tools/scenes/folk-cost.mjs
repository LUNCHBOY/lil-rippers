// What everybody costs a frame, and which part of it. NOW=100
export default async ({ page, log }) => {
  await page.play('title');
  await page.eval(
    async (now) => {
      const { default: Folk } = await import('/js/rip/folk/folk.js');
      await rip.visit('alley');
      await rip.go('nothing').catch(() => {});
      rip.ui.replaceChildren();
      window.you = { x: 0, y: 0, z: 25, yaw: 0, vx: 0, vz: 0 };
      window.folk = new Folk(rip, rip.place, { me: 'p01', now });
      for (let i = 0; i < 90; i++) folk.update(1 / 60, you);
      const sum = (window.sum = {}),
        wrap = (o, k, name) => {
          const f = o[k];
          o[k] = function (...a) {
            const t = performance.now(),
              r = f.apply(this, a);
            sum[name] = (sum[name] || 0) + performance.now() - t;
            return r;
          };
        };
      wrap(folk, 'one', 'one');
      wrap(folk, 'part', 'part');
      wrap(folk, 'stirred', 'duel');
      wrap(folk.slip, 'update', 'slip');
      wrap(folk, 'pet', 'cat');
      const P = Object.getPrototypeOf(folk.people[0]);
      wrap(P, 'draw', 'draw');
      wrap(P, 'sample', 'pose');
      for (const p of folk.people) wrap(p.actor, 'update', 'actor'), wrap(p.held, 'update', 'held');
    },
    +(process.env.NOW || 100),
  );
  for (const [n, a, b] of [
    ['yard', [3, 2.1, 0.9], [7.2, 0.8, -3.9]],
    ['lane', [0.2, 1.7, 17.4], [0, 1, 9]],
    ['upper', [4, 1.8, -9.6], [4.4, 0.9, -18]],
  ]) {
    // prettier-ignore
    const r = await page.eval((a, b) => {
      rip.cam.position.set(...a), rip.cam.lookAt(...b), rip.cam.updateMatrixWorld();
      for (let i = 0; i < 60; i++) folk.update(1 / 60, you);
      for (const k in sum) sum[k] = 0;
      const l = []; let made = 0;
      for (let i = 0; i < 300; i++) { const t = performance.now(); folk.update(1 / 60, you); l.push(performance.now() - t); made += folk.purse.made; }
      l.sort((x, y) => x - y);
      return { mean: +(l.reduce((x, y) => x + y, 0) / 300).toFixed(2), p95: +l[285].toFixed(2), poses: +(made / 300).toFixed(1), each: +folk.purse.cost.toFixed(2), seen: folk.people.filter((p) => p.seen).length, near: folk.people.filter((p) => p.seen && p.far < 12).length, ...Object.fromEntries(Object.entries(sum).map(([k, v]) => [k, +(v / 300).toFixed(2)]).filter(([, v]) => v > 0.08)) };
    }, a, b);
    log(n, JSON.stringify(r));
  }
  await page.eval(() => folk.leave());
};
