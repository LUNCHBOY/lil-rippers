// Which way does a head go when the bowl stands turned? In every place: the angle between where the head goes and where the other one
// stands, once with the direction in the bowl's own coordinates and once in the world's. AT=alley,home
export default async ({ page, shot }) => {
  await page.play('title');
  await page.eval(() => rip.save.first('p01', { core: 'cat', name: 'Pickle' }));
  for (const at of (process.env.AT || 'alley').split(',')) {
    await page.play('battle', { at, seats: [{ person: 'p01' }, { person: 'p13' }], me: -1, seed: 11, skill: 0.7 });
    const got = await page.eval(async () => {
      for (let n = 0; n < 1500; n++) {
        rip.step(1 / 60);
        if (rip.screen?.now?.session.battle.rippers.every((r) => r.spin > 0.6 && r.y < 0.05) && n > 300) break;
        if (n % 25 === 24) await new Promise((r) => setTimeout(r));
      }
      const s = rip.screen.now,
        [A, B] = s.rippers,
        V = A.root.position.constructor,
        deg = (v) => Math.round((Math.atan2(v.x, v.z) * 180) / Math.PI),
        world = B.root.getWorldPosition(new V()).sub(A.root.getWorldPosition(new V())),
        own = B.root.position.clone().sub(A.root.position),
        out = { yaw: Math.round((rip.bowl.rotation.y * 180) / Math.PI), other: deg(world) };
      for (const [name, d] of [
        ['bowl', own],
        ['world', world],
      ]) {
        A.react('');
        for (let i = 0; i < 60; i++) A.update(1 / 60);
        const top = () => A.parts.core.localToWorld(new V(0, 0.15, 0)),
          a = top();
        A.react('dealt', { x: d.x, z: d.z });
        for (let i = 0; i < 12; i++) A.update(1 / 60);
        out[name] = deg(top().sub(a));
      }
      return out;
    });
    console.log(at, JSON.stringify(got));
    await shot('turned-' + at);
  }
};
