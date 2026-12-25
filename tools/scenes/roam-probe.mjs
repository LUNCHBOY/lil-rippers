// Numbers, no pictures: whose shapes are broken, what a frame costs, whether anything stays behind.
export default async ({ page, log }) => {
  await page.play();
  await page.eval(async () => {
    const S = rip.save;
    if (!S.data.rippers.length) S.first('p04', { core: 'cat', name: 'Biscuit' });
    S.data.who = 'p09';
    await rip.go('roam', { at: 'alley' });
  });
  await page.run(1);
  log('NaN', JSON.stringify(await page.eval(() => {
    const bad = [];
    rip.scene.traverse((o) => {
      const p = o.geometry?.attributes?.position;
      if (!p) return;
      let n = 0;
      for (let i = 0; i < p.array.length; i++) if (p.array[i] !== p.array[i]) n++;
      if (!n) return;
      const up = [];
      for (let q = o; q; q = q.parent) up.push(q.name || q.type);
      bad.push([n, p.array.length, up.join(' < ')]);
    });
    return bad;
  }))); // prettier-ignore
  await page.eval(() => {
    rip.screen.body.put(-1.6, 0, 10, -1.5708);
    rip.screen.view.yaw = -1.5708;
  });
  await page.key('KeyW');
  for (let i = 0; i < 12; i++) {
    await page.key('Space', i % 3 < 2);
    await page.run(0.2);
  }
  await page.key('Space', false);
  await page.key('KeyW', false);
  for (let i = 0; i < 4; i++) {
    await page.run(0.4);
    log(
      'fall',
      JSON.stringify(await page.eval(() => [rip.screen.me.x, rip.screen.me.y, rip.screen.me.z, rip.screen.me.move])),
    );
  }
  // what stays: the same walk through two places, twice
  const count = () => page.eval(() => { const g = rip.R.r.info; let n = 0; rip.scene.traverse(() => n++); return { nodes: n, geo: g.memory.geometries, tex: g.memory.textures, prog: g.programs.length, body: document.body.children.length, movers: rip.phys.movers.length }; }); // prettier-ignore
  for (let i = 0; i < 4; i++) {
    for (const at of ['home', 'alley']) {
      await page.eval((at) => rip.go('roam', { at }), at);
      await page.run(1);
    }
    log('round', i, JSON.stringify(await count()));
  }
  log('who makes textures', JSON.stringify(await page.eval(async () => {
    const gl = rip.R.r.getContext(), live = new Map(), mk = gl.createTexture.bind(gl), rm = gl.deleteTexture.bind(gl); // prettier-ignore
    gl.createTexture = () => { const t = mk(); live.set(t, new Error().stack.split('\n').slice(2, 12).map((s) => s.trim().replace(/https?:\/\/[^/]+/, '')).join(' | ')); return t; }; // prettier-ignore
    gl.deleteTexture = (t) => (live.delete(t), rm(t));
    const say = [];
    for (let i = 0; i < 2; i++) for (const at of ['home', 'alley']) { live.clear(); await rip.go('roam', { at }); for (let k = 0; k < 20; k++) rip.step(1 / 60); rip.R.render?.(0.016); await new Promise((r) => setTimeout(r, 300)); say.push(at + ': ' + live.size); if (i) say.push(...live.values()); } // prettier-ignore
    delete gl.createTexture;
    delete gl.deleteTexture;
    return say;
  }))); // prettier-ignore
  // the cost of a step without drawing, while running through the lane
  await page.key('KeyW');
  log('cost', JSON.stringify(await page.eval(() => {
    const t = [], f = rip.screen, folk = f.folk; // prettier-ignore
    let u = 0;
    const was = folk?.update;
    if (folk) folk.update = function (...a) { const s = performance.now(); was.apply(this, a); u += performance.now() - s; }; // prettier-ignore
    for (let i = 0; i < 240; i++) {
      const s = performance.now();
      f.update(1 / 60);
      t.push(performance.now() - s);
    }
    if (folk) folk.update = was;
    t.sort((a, b) => a - b);
    return { half: +t[120].toFixed(2), most: +t[228].toFixed(2), folk: +(u / 240).toFixed(2), calls: rip.R.r.info.render.calls, tris: rip.R.r.info.render.triangles };
  }))); // prettier-ignore
  await page.key('KeyW', false);
};
