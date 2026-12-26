// Catch a Wave: is what one sees what counts? The rider is held at every height, things come past, and the drawn corners of board, body, buoy and pelican
// are compared with the rule in cities/malibu/surf.js.   WHO=p01 node tools/look.mjs tools/scenes/malibu-wave-seen.mjs
export default async ({ page, shot, log, wait }) => {
  const id = process.env.WHO || 'p04';
  await page.play();
  await wait(600);
  await page.until('window.rip?.ready');
  await page.eval(async (id) => { rip.hold = true; rip.save.data.rippers.length || rip.save.first(id, { core: 'cat', name: 'Biscuit' }); await rip.go('roam', { at: 'malibu' }); return 0; }, id); // prettier-ignore
  await page.run(1);
  await page.eval(() => {
    const g = rip.place.secrets.list.find((q) => q.id === 'malibu.wave'), [x, y, z] = g.o.at; // prettier-ignore
    rip.screen.body.put(x + 0.4, rip.phys.ground(x + 0.4, y + 1, z + 0.4, 0, 'crew'), z + 0.4, 0), g.begin();
  });
  await page.run(0.3);
  await page.eval(() => {
    const root = rip.scene.getObjectByName('the wave'), s = root.userData.game, b = rip.screen.body.a; // prettier-ignore
    s.step = () => {};
    const V = root.position.clone();
    /** every corner of what is drawn, measured from the foot of the wave: [ahead, up, off the wall] */
    window.corners = (o) => {
      const L = [];
      o.updateWorldMatrix(true, true);
      o.traverseVisible((m) => {
        if (!m.isMesh) return;
        const P = m.geometry.attributes.position;
        for (let i = 0; i < P.count; i++) { m.getVertexPosition ? m.getVertexPosition(i, V) : V.fromBufferAttribute(P, i); V.applyMatrix4(m.matrixWorld).sub(root.position); L.push([V.x, V.y, V.z]); } // prettier-ignore
      });
      return L;
    };
    window.wave = { root, s, b };
  });
  // both kinds beside the rider, the rider at the limits of the rule: how far apart are the drawn corners (float: from its middle, minus its size)
  for (const [high, h] of [[false, 0.2], [false, 0.48], [false, 0.53], [true, 0.43], [true, 0.46], [true, 0.6]]) {
    await page.eval(([high, h]) => { const { s } = wave; Object.assign(s, { h, u: 4, vh: 0, t: 6 }); s.list = [{ t: 6 - (17 - 4) / 4.8, high, done: true }]; }, [high, h]); // prettier-ignore
    await page.run(1);
    log(high ? 'pelican' : 'floats', 'rider at', h, JSON.stringify(await page.eval(async ([high]) => {
      const { root, s, b } = wave, surf = await import('/js/rip/cities/malibu/surf.js'), R = root.position, V = R.clone(); // prettier-ignore
      const M = []; root.traverseVisible((m) => m.isMesh && M.push(m)); // prettier-ignore
      const at = surf.place(high, 4, s.tall), thing = root.children.filter((g) => g.visible && Math.abs(g.position.x - 4) < 0.35 && Math.abs(g.position.y - at.y) < 0.4 && Math.abs(g.position.z - at.z) < 0.3); // prettier-ignore
      const T = thing.flatMap((g) => corners(g)), P = corners(b.root), out = { rule: s.touch(s.list[0]), things: thing.length }; // prettier-ignore
      if (high) { const y = Math.min(...T.map((q) => q[1])), t = Math.max(...P.filter((q) => q[0] > 2.8 && q[0] < 5.2).map((q) => q[1])); Object.assign(out, { gap: +(y - t).toFixed(3) }); } // prettier-ignore
      else { const board = root.children.filter((g) => Math.abs(g.rotation.z - 0) < 9 && g.visible && !thing.includes(g)).flatMap((g) => corners(g)); let d = 9; for (const q of [...P, ...corners(root.getObjectByName('board') || b.root)]) for (const [y, z] of [[at.y, at.z], [at.y - 0.1, at.z + surf.PAIR]]) d = Math.min(d, Math.hypot(q[0] - 4, q[1] - y, q[2] - z)); out.gap = +(d - surf.FLOAT).toFixed(3); out.n = board.length; } // prettier-ignore
      return out;
    }, [high])));
    await shot(`${high ? 'pelican' : 'floats'}-${h}`);
  }
  await shot('ride-' + id);
};
