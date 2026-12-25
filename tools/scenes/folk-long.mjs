// What twenty people cost in a long place: 200 m of path, everybody spread along it, and you walk from one end to the other.
//   node tools/look.mjs tools/scenes/folk-long.mjs     N=20 LONG=200
export default async ({ page, log }) => {
  await page.play('title');
  const r = await page.eval(
    async (N, long) => {
      const { default: Folk } = await import('/js/rip/folk/folk.js'),
        { CAST } = await import('/js/cast/index.js'),
        { NEIGHBOURS } = await import('/js/rip/folk/neighbours.js');
      await rip.visit('mexico');
      await rip.go('nothing').catch(() => {});
      rip.ui.replaceChildren();
      // a bare trail far away from the city, in the air: nothing but people on it
      const n = Math.round(long / 2.5),
        pts = Array.from({ length: n }, (_, i) => [300 + Math.sin(i / 4) * 3, 0, i * 2.5]),
        stands = pts.filter((_, i) => i % 2).map(([x, , z], i) => ({ id: 's' + i, tag: i % 3 ? 'look' : 'idle', x: x + (i % 2 ? 1.2 : -1.2), y: 0, z, yaw: i }));
      const all = [...CAST.filter((p) => p.id !== 'p01' && p.id !== 'p14'), ...NEIGHBOURS].slice(0, N);
      const place = { name: 'long' + long, spots: {}, seats: [], stands, paths: { points: pts, links: pts.slice(1).map((_, i) => [i, i + 1]) }, folk: { people: all.filter((p) => p.id[0] !== 'p'), cast: all.filter((p) => p.id[0] === 'p').map((p) => p.id), rounds: Object.fromEntries(all.map((p, i) => [p.id, [['s' + Math.floor((i / N) * stands.length), 'peer', 30], ['s' + (Math.floor((i / N) * stands.length) + 1), 'idle', 30]]])) } }; // prettier-ignore
      const t0 = performance.now();
      const you = { x: 300, y: 0, z: 0, yaw: 0, vx: 0, vz: 0 },
        folk = new Folk(rip, place, { me: 'p01', now: 100 }),
        made = performance.now() - t0;
      for (let i = 0; i < 2000 && folk.wanted.length; i++) folk.update(1 / 60, you), await new Promise((r) => setTimeout(r));
      for (let i = 0; i < 90; i++) folk.update(1 / 60, you);
      const out = { day: +made.toFixed(0), people: folk.people.length };
      const gl = rip.R.r.info;
      gl.autoReset = false;
      const shot = () => { gl.reset(); rip.R.render(0.0001, rip.focus); return [gl.render.calls, gl.render.triangles]; }; // prettier-ignore
      for (const [name, back] of [['along', 0], ['away', Math.PI]]) {
        const l = [];
        let seen = 0, poses = 0, draws = 0, tris = 0, k = 0;
        for (let i = 0; i < 900; i++) {
          // back: at the far end of the trail, looking out of it
          you.z = back ? -4 : (i / 900) * (long - 20);
          you.x = 300;
          rip.cam.position.set(300, 1.9, you.z - 3);
          rip.cam.lookAt(300, 1.2, you.z + (back ? -20 : 20));
          rip.cam.updateMatrixWorld();
          rip.focus.position.set(300, 0.5, you.z);
          const t = performance.now();
          folk.update(1 / 60, you);
          l.push(performance.now() - t);
          poses += folk.purse.made;
          if (i % 90 === 45) {
            const a = shot();
            folk.root.visible = false;
            const b = shot();
            folk.root.visible = true;
            draws += a[0] - b[0], tris += a[1] - b[1], k++, (seen += folk.people.filter((p) => p.root.visible).length);
            await new Promise((r) => setTimeout(r));
          }
        }
        l.sort((a, b) => a - b);
        out[name] = { mid: +l[450].toFixed(3), mean: +(l.reduce((a, b) => a + b) / 900).toFixed(3), p95: +l[855].toFixed(2), poses: +(poses / 900).toFixed(1), seen: seen / k, draws: Math.round(draws / k), tris: Math.round(tris / k) }; // prettier-ignore
      }
      // how large they are, by distance
      out.one = folk.people.map((p) => p.one?.mesh.geometry.index?.count / 3 || 0).reduce((a, b) => a + b, 0) / folk.people.length;
      gl.autoReset = true;
      folk.leave();
      return out;
    },
    +(process.env.N || 20),
    +(process.env.LONG || 200),
  );
  log(JSON.stringify(r));
};
