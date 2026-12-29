// Every place from straight above, as a plan: is there room to move, and where do things crowd together?   PLACES=mexico,orem   CUT=2.6 leaves out what is higher over the ground
export default async ({ page, shot, log, wait }) => {
  await page.until('window.rip?.ready', 60000);
  await page.play();
  await page.eval(() => { if (!rip.save.data.rippers.length) rip.save.first('p04', { core: 'cat', name: 'Biscuit' }); });
  for (const id of (process.env.PLACES || 'mexico').split(',')) {
    await page.eval((id) => void rip.go('roam', { at: id }), id);
    for (let i = 0; i < 400 && !(await page.eval((id) => !!rip.screen?.me && rip.place?.group.visible, id)); i++) await page.run(0.05), await wait(30);
    const covered = () => page.eval(async () => (await import('/js/rip/roam/wipe.js')).wipe.on);
    for (let i = 0; i < 300 && (await covered()); i++) await page.run(0.1), await wait(60);
    await page.run(0.6);
    const r = await page.eval(async (cut) => {
      const { THREE } = await import('/js/render.js'), R = rip.R, p = rip.place, P = p.paths.points, X = P.map((q) => q[0]), Z = P.map((q) => q[2]), Y = P.map((q) => q[1]).sort((a, b) => a - b), b = [Math.min(...X) - 7, Math.max(...X) + 7, Math.min(...Z) - 7, Math.max(...Z) + 7];
      const w = b[1] - b[0], d = b[3] - b[2], turn = d > w, asp = R.W / R.H, half = Math.max((turn ? w : d) / 2, (turn ? d : w) / 2 / asp), c = new THREE.OrthographicCamera(-half * asp, half * asp, half, -half, 0.1, 400), top = Y[Y.length - 1] + cut;
      c.position.set((b[0] + b[1]) / 2, top, (b[2] + b[3]) / 2); c.up.set(turn ? 1 : 0, 0, turn ? 0 : -1); c.lookAt(c.position.x, -100, c.position.z); c.updateMatrixWorld(); rip.ui.style.visibility = 'hidden';
      R.render(0, rip.focus); R.r.setRenderTarget(null); R.r.outputColorSpace = 'srgb'; R.r.render(R.scene, c); window.__plan = 1;
      const s = document.createElement('canvas'); s.width = R.W; s.height = R.H; s.getContext('2d').drawImage(R.r.domElement, 0, 0); s.id = 'plan'; s.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:9999'; document.body.append(s); R.r.outputColorSpace = 'srgb-linear';
      return `${w.toFixed(0)} x ${d.toFixed(0)} m, floors ${Y[0].toFixed(1)} to ${Y[Y.length - 1].toFixed(1)}`;
    }, +(process.env.CUT || 2.6));
    await shot(`plan-${id}`);
    await page.eval(() => document.querySelector('#plan').remove());
    log(id, r);
  }
};
