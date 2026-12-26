// The surfers of Malibu: near them while they wait, paddle, ride and fall, and as one sees them from the steps. node tools/look.mjs tools/scenes/malibu-surfers.mjs
export default async ({ page, shot, log, wait }) => {
  await page.play();
  await wait(900);
  await page.until('window.rip?.ready');
  await page.eval('rip.hold = true');
  await page.eval(async () => { await rip.visit('malibu'); const w = console.warn; console.warn = () => {}; await rip.go('nobody', { at: 'malibu' }); console.warn = w; rip.ui.replaceChildren(); }); // prettier-ignore
  await wait(700);
  const look = (at, to, fov) => page.eval(({ at, to, fov }) => { rip.R.setLens(fov, 0); rip.cam.position.set(...at); rip.cam.lookAt(...to); rip.focus.position.set(to[0], 0, to[2]); }, { at, to, fov }), // prettier-ignore
    who = () => page.eval(() => { const o = []; rip.scene.traverse((m) => { const q = /^surfer (\d) (\w+)$/.exec(m.name); if (q && m.visible) o.push([+q[1], q[2], ...m.position.toArray().map((v) => +v.toFixed(1)), +m.rotation.y.toFixed(2)]); }); return o; }), // prettier-ignore
    got = {};
  let last = {};
  for (let i = 0; i < +(process.env.N || 45) && Object.keys(got).length < 5; i++) {
    await page.run(+(process.env.STEP || 2));
    const L = await who();
    if (i % 4 === 0) log(i, L.map((o) => o.slice(0, 5).join(' ')).join(' | '));
    for (const [n, is, x, y, z] of L) {
      const key = is === 'lie' && last[n] === 'ride' ? 'after' : is;
      last[n] = is;
      if (got[key] && !(key === 'ride' && got.ride < 3)) continue;
      got[key] = (got[key] || 0) + 1;
      await look([x + 1.5, 1.5, z + 4.2], [x, y + 0.6, z], 48);
      await page.run(0.02);
      await shot(`near-${key}-${got[key]}`);
      if (key === 'ride' && got.ride === 2) {
        for (const [name, a, b, f] of [['steps', [12.9, 3.35, 14.2], [10, 1.2, -20], 55], ['arrive', [13.2, 3.45, 24.6], [12.4, 2.7, 14], 62], ['sand', [2.2, 1.7, -9.4], [x, 1.0, z], 58]]) await look(a, b, f), await page.run(0.02), await shot(name); // prettier-ignore
      }
    }
  }
  // the last metres of a ride, as whoever stands at the edge of the water sees them
  for (let i = 0; i < 160; i++) {
    await page.run(+(process.env.STEP || 2) / 2);
    const o = (await who()).find((o) => o[1] === 'ride' && o[4] > -20.5 && o[2] > -2 && o[2] < 16);
    if (!o) continue;
    await look([o[2] - 2.5, 1.7, -10.2], [o[2], 1.3, o[4]], 55), await page.run(0.02), await shot('last');
    log('last metres', JSON.stringify(o));
    break;
  }
  log('calls', JSON.stringify(await page.eval('rip.R.r.info.render')));
};
