// Everything one can touch in the house, touched once in the real page: what moves, what is heard, and whether one gets near enough.
export default async ({ page, shot, log }) => {
  await page.play('roam', { at: 'home', door: 'alley' });
  await page.run(0.5);
  const list = await page.eval(() => rip.place.touch.map((t) => [t.id, t.words, t.x, t.y, t.z]));
  for (const [id, words, x, y, z] of list) {
    const r = await page.eval(async (id) => {
      const { fit } = await import('/js/rip/roam/near.js'),
        { MAKE } = await import('/js/rip/home/sound.js'),
        P = rip.place, t = P.touch.find((q) => q.id === id), h = P.house, heard = []; // prettier-ignore
      // the spot from which it fits best, among places where one can stand
      let best = null, d = 9; // prettier-ignore
      const floor = t.y > 3.3 ? 3.36 : 0;
      for (let a = 0; a < 24; a++) for (const k of [0.5, 0.75, 1, 1.25]) { // prettier-ignore
        const X = t.x + Math.sin(a * 0.2618) * k, Z = t.z + Math.cos(a * 0.2618) * k; // prettier-ignore
        if (Math.min(...[0.5, 1, 1.6].map((v) => rip.phys.near(X, floor + v, Z, 0, 'crew').d)) < 0.28) continue;
        const f = fit({ x: X, y: floor, z: Z, yaw: Math.atan2(t.x - X, t.z - Z) }, t.x, t.y - 0.6, t.z, t.r, false);
        if (f < d) (d = f), (best = [X, Z]);
      }
      const was = Object.fromEntries(Object.keys(MAKE).map((k) => [k, MAKE[k]]));
      for (const k in MAKE) MAKE[k] = (...a) => (heard.push(k), was[k](...a));
      const look = () => JSON.stringify(Object.values(h.rooms).flatMap((q) => Object.entries(q.live || {}).map(([n, g]) => [n, ...g.rotation.toArray().slice(0, 3), ...g.position.toArray(), ...g.scale.toArray(), g.visible]))); // prettier-ignore
      for (const k in h.rooms) h.make(k);
      const a = look(); // prettier-ignore
      t.act();
      for (let i = 0; i < 20; i++) P.update(1 / 60, rip.cam.position);
      const b = look();
      Object.assign(MAKE, was);
      const A = JSON.parse(a), B = JSON.parse(b), m = B.filter((q, i) => q.some((v, j) => typeof v === 'number' && Math.abs(v - A[i][j]) > 0.02)).map((q) => q[0]); // prettier-ignore
      return `${best ? 'from ' + best.map((v) => v.toFixed(2)) + ' fits ' + d.toFixed(2) : 'NOBODY GETS THERE'} | moves: ${m} | audio ${heard.length ? heard : 'off or too far'}`;
    }, id); // prettier-ignore
    log(id.padEnd(9), words.padEnd(18), r);
  }
  // every sound, recorded without a loudspeaker: how loud its peak is, when it is over
  for (const l of await page.eval(async () => {
    const { MAKE } = await import('/js/rip/home/sound.js'), P = await import('/js/rip/fx/speaker.js'), out = []; // prettier-ignore
    for (const k in MAKE) {
      const A = new OfflineAudioContext(2, 32000 * 4, 32000);
      MAKE[k](new P.Take(P.build(A), 1, 0, 0.35), k === 'piano' ? [[0, 0, 1], [4, 0.5, 1], [7, 1, 1], [12, 1.5, 2], [-12, 0, 2]] : undefined); // prettier-ignore
      const d = (await A.startRendering()).getChannelData(0);
      let peak = 0, end = 0, bad = 0; // prettier-ignore
      for (let i = 0; i < d.length; i++) {
        const v = Math.abs(d[i]);
        if (!(v < 9)) bad++;
        if (v > peak) peak = v;
      }
      for (let i = 0; i < d.length; i++) if (Math.abs(d[i]) > peak * 0.02) end = i / 32000;
      out.push(
        `sound ${k.padEnd(7)} peak ${peak.toFixed(2)}, ${end.toFixed(1)} s${bad ? ', BROKEN' : ''}${peak < 0.03 ? ', SILENT' : ''}`,
      );
    }
    return out;
  }))
    log(l);
  // the DIRECTORS ROOM has answered, the puppets still dance
  await page.eval(async () => {
    await rip.go('nobody', { at: 'home' }).catch?.(() => 0);
    rip.ui.replaceChildren();
    rip.R.setLens(62, 0);
    rip.cam.position.set(-0.4, 4.9, 11.0);
    rip.cam.lookAt(-0.1, 4.55, 13.2);
    rip.focus.position.set(-0.3, 3.4, 12);
    const P = rip.place, t = P.touch.find((q) => q.id === 'director'); // prettier-ignore
    t.act();
    for (let i = 0; i < 260; i++) P.update(1 / 60, rip.cam.position);
  });
  await page.run(0.2);
  await shot('touch-director');
};
