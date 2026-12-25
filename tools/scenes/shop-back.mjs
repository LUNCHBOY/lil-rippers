// Going in and out again gives back exactly what was there: light, room, focus. And how long it takes, and what a frame costs
export default async ({ page, shot, log }) => {
  await page.play();
  const r = await page.eval(async () => {
    const { SKY, L } = await import('/js/paint/light.js');
    if (!rip.save.data.rippers.length) rip.save.first('juno', { core: 'crab', name: 'Biscuit' });
    rip.save.data.coins = 900;
    const state = () =>
        JSON.stringify([
          SKY, rip.R.rich, rip.R.dome.mesh.visible, rip.place.group.visible, rip.bowl.visible, rip.focus.position,
          ['uRoomA', 'uRoomB', 'uRoomL', 'uSunDir', 'uLit'].map((k) => L[k].value.toArray()),
          rip.scene.children.length, rip.cam.near,
        ]), // prettier-ignore
      gl = rip.R.r.getContext(),
      px = new Uint8Array(4),
      cost = (n) => {
        const t = performance.now();
        for (let i = 0; i < n; i++) rip.step(1 / 60);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        return (performance.now() - t) / n;
      };
    await rip.go('hub'); // twice: the first time it has one thing more in it
    await rip.go('hub');
    cost(20);
    const was = state(),
      mem = [],
      times = [];
    const diff = []; // [visit, which of the state, before, after]
    for (let i = 0; i < 3; i++) {
      const t = performance.now();
      await rip.go('shop');
      const bad = document.querySelector('.notyet');
      if (bad) return { bad: bad.textContent };
      times.push(Math.round(performance.now() - t));
      const t2 = performance.now();
      rip.step(1 / 60);
      times.push(Math.round(performance.now() - t2));
      cost(60);
      await rip.go('hub');
      cost(20);
      const a = JSON.parse(state()),
        b = JSON.parse(was);
      a.forEach((x, k) => JSON.stringify(x) !== JSON.stringify(b[k]) && diff.push([i, k, b[k], x]));
      mem.push(rip.R.r.info.memory.geometries + '/' + rip.R.r.info.memory.textures);
    }
    await rip.go('shop');
    cost(300);
    const ms = cost(120);
    let js = 0;
    const t = performance.now();
    for (let i = 0; i < 600; i++) rip.screen.update(1 / 60);
    js = (performance.now() - t) / 600;
    return {
      same: !diff.length,
      diff,
      times,
      mem,
      ms: ms.toFixed(1),
      js: js.toFixed(2),
    };
  });
  log(JSON.stringify(r, null, 1));
};
