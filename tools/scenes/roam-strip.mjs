// Film strips of somebody who walks about, for judging movement. One sheet for each part.
//   WHO=p14 WHAT=run,turn,crate,climb,roof,room,ripper,menu AT=alley node tools/look.mjs tools/scenes/roam-strip.mjs --out previews/roam
export default async ({ page, shot, log }) => {
  const who = process.env.WHO || 'p04',
    at = process.env.AT || 'alley',
    list = (process.env.WHAT || 'run,turn').split(',');
  await page.play();
  await page.eval(
    async (at, who) => {
      const S = rip.save;
      if (!S.data.rippers.length) S.first(who, { core: 'cat', name: 'Biscuit' });
      S.data.who = who;
      S.data.settings.learned = { 'roam run': 9, 'roam look': 9, 'roam jump': 9, 'roam sprint': 9, 'roam ripper': 9 };
      await rip.go('roam', { at });
    },
    at,
    who,
  );
  await page.run(1);
  const put = (x, y, z, yaw) =>
      page.eval((x, y, z, yaw) => {
        const s = rip.screen;
        s.body.put(x, y ?? rip.phys.ground(x, 1.2, z, 0, 'crew'), z, yaw);
        s.view.yaw = yaw;
        s.view.pitch = -0.02;
        s.view.snap();
      }, x, y, z, yaw), // prettier-ignore
    keys = async (l, on) => {
      for (const k of l) await page.key(k, on);
    },
    strip = async (name, n, step, on = {}) => {
      for (let i = 0; i < n; i++) {
        if (on[i]) await on[i]();
        await page.run(step);
        await shot(`strip-${name}-${who}-${String(i).padStart(2, '0')}`);
      }
      log(name, who, JSON.stringify(await page.eval(() => { const m = rip.screen?.me; return m && { x: +m.x.toFixed(2), y: +m.y.toFixed(2), z: +m.z.toFixed(2), move: m.move }; }))); // prettier-ignore
    };
  if (process.env.HOLDS) log('holds', JSON.stringify(await page.eval(() => rip.place.holds.map((h) => Object.fromEntries(Object.entries(h).map(([k, v]) => [k, typeof v === 'number' ? +v.toFixed(2) : v])))))); // prettier-ignore
  const does = {
    async stand() {
      // seen from behind for a while, then from the front
      await put(0.2, null, 15, Math.PI);
      await strip('stand', 7, 1.5);
      await page.eval(() => (rip.screen.view.yaw += Math.PI - 0.5));
      await page.run(0.5);
      await strip('front', 1, 0.2);
    },
    async run() {
      await put(0, null, 16.5, Math.PI);
      await page.run(0.3);
      await strip('run', 12, 0.07, { 0: () => keys(['KeyW'], true), 7: () => keys(['ShiftLeft'], true) });
      await keys(['KeyW', 'ShiftLeft'], false);
    },
    async turn() {
      await put(0, null, 9, Math.PI);
      await page.run(0.3);
      await strip('turn', 12, 0.1, { 0: () => keys(['KeyW'], true), 3: () => keys(['KeyD'], true), 6: () => keys(['KeyW', 'KeyD'], false), 7: () => keys(['KeyS'], true) }); // prettier-ignore
      await keys(['KeyS'], false);
    },
    async crate() {
      // the first thing that is as high as a crate, wherever the alley has it now
      const c = await page.eval(() => {
        const me = rip.screen.me;
        let best = null;
        for (let x = -2; x < 12; x += 0.25)
          for (let z = -18; z < 18; z += 0.25) {
            const y = rip.phys.ground(x, 1.3, z, 0, 'crew');
            if (y < 0.4 || y > 0.95) continue;
            for (const [dx, dz, yaw] of [
              [0, 1.7, Math.PI],
              [0, -1.7, 0],
              [1.7, 0, -Math.PI / 2],
              [-1.7, 0, Math.PI / 2],
            ]) {
              // prettier-ignore
              if (Math.abs(rip.phys.ground(x + dx, 1.3, z + dz, 0, 'crew')) > 0.1) continue;
              const d = Math.hypot(x - me.x, z - me.z);
              if (!best || d < best.d) best = { d, x: x + dx, z: z + dz, yaw, y };
            }
          }
        return best;
      });
      log('crate', JSON.stringify(c));
      if (!c) return;
      await put(c.x, 0, c.z, c.yaw);
      await page.run(0.3);
      await strip('crate', 12, 0.08, { 0: () => keys(['KeyW'], true), 2: () => keys(['Space'], true), 6: () => keys(['Space', 'KeyW'], false) }); // prettier-ignore
    },
    async climb() {
      const [x, y, z, yaw] = JSON.parse(process.env.FROM || '[0,null,8,-1.57]');
      await put(x, y, z, yaw);
      await page.run(0.3);
      await strip('climb', 18, 0.12, { 0: () => keys(['KeyW'], true), 1: () => keys(['Space'], true), 6: () => keys(['Space'], false), 7: () => keys(['Space'], true), 11: () => keys(['Space'], false), 12: () => keys(['Space'], true) }); // prettier-ignore
      await keys(['KeyW', 'Space'], false);
    },
    async roof() {
      // over the crates onto the roof of the bicycles, steered as a hand would: the view turns to the next point, W, and Space again and again
      await put(-1.2, 0, 10.2, -Math.PI / 2);
      await page.run(0.3);
      await page.eval(() => {
        const way = [[-2.6, 10.1, 0], [-3.4, 9.98, 0.75], [-4.4, 9.98, 1.35], [-4.4, 8.6, 3.1], [-3, 7.4, 3]]; // prettier-ignore
        let i = 0,
          t = 0;
        window.steer = () => {
          const m = rip.screen.me,
            q = way[i];
          t += 1 / 60;
          if (!q) return rip.keys.clear(), dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW' }));
          if (Math.hypot(q[0] - m.x, q[1] - m.z) < 0.4 && m.y > q[2] - 0.35) return void i++;
          const a = Math.atan2(q[0] - m.x, q[1] - m.z) - rip.screen.view.yaw,
            d = Math.atan2(Math.sin(a), Math.cos(a));
          rip.screen.view.yaw += Math.max(-0.07, Math.min(0.07, d));
          dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' }));
          const up = t % 0.7 < 0.35 && q[2] > m.y + 0.2;
          dispatchEvent(new KeyboardEvent(up ? 'keydown' : 'keyup', { code: 'Space' }));
        };
      });
      for (let i = 0; i < 16; i++) {
        await page.run(0.35, 'steer()');
        await shot(`strip-roof-${who}-${String(i).padStart(2, '0')}`);
      }
      log('roof', who, JSON.stringify(await page.eval(() => [rip.screen.me.x, rip.screen.me.y, rip.screen.me.z])));
      await keys(['KeyW', 'Space'], false);
    },
    async house() {
      // the house: in at the front, up the stairs, through the door into the den, and down in the living room
      // (the plan says where the den is: the house is still being moved about)
      const [F, denX, denZ] = await page.eval(async () => {
        const { F, ROOMS, DOORWAYS } = await import('/js/rip/home/plan.js'),
          d = DOORWAYS.find((q) => q.id === 'den');
        return [F, ROOMS[d.a].x[0] + 1.6, d.at];
      });
      for (const [name, x, y, z, yaw, n] of [
        ['entry', -3.4, 0, 11.8, Math.PI / 2, 4],
        ['stairs', -1.18, 0, 9.4, Math.PI, 5],
        ['den', denX, F, denZ, -Math.PI / 2, 6],
        ['living', -2.9, 0, 6.6, Math.PI, 5],
      ]) {
        await put(x, y, z, yaw);
        await page.run(0.3);
        await strip(name, n, 0.22, { 0: () => keys(['KeyW'], true) });
        await keys(['KeyW'], false);
      }
    },
    async room() {
      // indoors: across the room, along a wall, into a corner and round
      await put(2.5, null, 2.6, Math.PI);
      await page.run(0.3);
      await strip('room', 12, 0.18, { 0: () => keys(['KeyW'], true), 4: () => keys(['ArrowLeft'], true), 7: () => keys(['ArrowLeft'], false), 9: () => keys(['ArrowRight'], true) }); // prettier-ignore
      await keys(['KeyW', 'ArrowRight'], false);
    },
    async ripper() {
      await strip('belt', 1, 0.5);
      await page.key('KeyF');
      await page.key('KeyF', false);
      await strip('ripper', 11, 0.16);
      await page.run(1);
      await page.key('KeyF');
      await page.key('KeyF', false);
      await strip('rback', 4, 0.12);
    },
    async menu() {
      await page.key('Escape');
      await page.key('Escape', false);
      await page.run(0.5);
      await strip('menu', 1, 0.1);
      await page.key('Escape');
      await page.key('Escape', false);
      await page.run(0.3);
      await strip('after', 1, 0.1);
    },
  };
  for (const w of list) await does[w]();
};
