// People and dogs at home.  ONLY=room,faces,dogs,pet,rooms,luna,close,duel,cost   ME=p01   DAY=5 (which 15 minutes: who is there)
const only = (process.env.ONLY || 'room,dogs,pet,duel,cost').split(',');
export default async ({ page, shot, log }) => {
  await page.play();
  if (process.env.DAY) await page.eval((n) => void (Date.now = () => n * 900000 + performance.now()), +process.env.DAY);
  await page.eval((me) => {
    const S = rip.save;
    if (!S.data.rippers.length) S.first(me, { core: 'cat', name: 'Biscuit' });
    S.data.settings.folk = {};
    void rip.go('roam', { at: 'home' });
  }, process.env.ME || 'p01');
  for (let i = 0; i < 80 && !(await page.eval(() => !!rip.screen?.me)); i++) await page.run(0.05);
  // until the place says so itself
  if (!(await page.eval(() => !!rip.place.folk))) {
    log('home has no folk yet: set here');
    await page.eval(
      () => ((rip.place.folk = true), void rip.go('roam', { at: 'home', stand: { x: -1.6, y: 0, z: 3.3, yaw: 2.6 } })),
    );
    await page.run(0.3);
  }
  for (let i = 0; i < 100 && !(await page.eval(() => rip.screen?.folk?.dogs?.list.length === 2)); i++)
    await page.run(0.05);
  const at = (x, z, yaw, pitch = 0) =>
      page.eval(
        (x, z, yaw, pitch) => {
          rip.screen.body.put(x, 0, z, yaw);
          rip.screen.view.yaw = yaw;
          rip.screen.view.pitch = pitch;
          rip.screen.view.snap?.();
        },
        x,
        z,
        yaw,
        pitch,
      ),
    clock = (t) => page.eval((t) => ((rip.screen.folk.now = Math.floor(rip.screen.folk.now / 900) * 900 + t), rip.screen.folk.people.forEach((p) => ((p.new = true), (p.behind = 0)))), t), // prettier-ignore
    who = () =>
      page.eval(
        () =>
          rip.screen.folk.people.map((p) => `${p.id} ${p.what || 'walks'} @${p.where?.place.id}`).join(' · ') +
          ' | ' +
          rip.screen.folk.dogs.list
            .map((d) => `${d.id} ${d.do} ${d.pose} ${d.s.x.toFixed(1)},${d.s.z.toFixed(1)}`)
            .join(' · '),
      );
  if (only.includes('room')) {
    await at(-1.6, 3.3, 2.6);
    for (const [i, t] of [130, 400, 700].entries()) {
      await clock(t);
      await page.run(2);
      log(await who());
      await shot('home-' + (i + 1));
    }
  }
  // a camera of our own: [from, to, fov], set after roam's
  await page.eval(() => {
    const u = rip.screen.update;
    window.eye = null;
    rip.screen.update = (dt) => {
      u.call(rip.screen, dt);
      const e = window.eye?.();
      if (!e) return;
      rip.cam.position.set(...e[0]);
      rip.cam.lookAt(...e[1]);
      rip.cam.fov = e[2];
      rip.cam.updateProjectionMatrix();
      rip.cam.updateMatrixWorld();
    };
  });
  // everybody from close by, as they are just now
  if (only.includes('faces')) {
    await at(-1.6, 3.3, 2.6);
    await clock(+(process.env.NOW || 400));
    await page.run(2);
    for (const id of await page.eval(() => rip.screen.folk.people.map((p) => p.id))) {
      await page.eval((id) => {
        const p = rip.screen.folk.of(id);
        window.eye = () => {
          const { x, y, z, yaw } = p.s,
            h = y + p.high;
          return [[x + Math.sin(yaw + 0.4) * 1.9, h + 0.1, z + Math.cos(yaw + 0.4) * 1.9], [x, h - 0.3, z], 36];
        };
      }, id);
      await page.run(0.5);
      await shot('home-face-' + id);
    }
    await page.eval(() => void (window.eye = null));
  }
  if (only.includes('dogs')) {
    await at(-1.4, 3.2, 1.2);
    for (let i = 0; i < 6; i++) {
      if (i === 2) await at(2.9, 1.8, 2.9);
      await page.run(1.1);
      await shot('home-dog-' + (i + 1));
    }
    log(await who());
    await at(1.6, -2.95, 1.6, 0.35);
    await page.run(1.2);
    await shot('home-luna');
  }
  if (only.includes('pet')) {
    for (const id of ['ichi', 'luna']) {
      await page.eval((id) => {
        const d = rip.screen.folk.dogs.of(id),
          b = rip.screen.body,
          yaw = d.s.yaw + (id === 'luna' ? 0 : Math.PI);
        d.way.length = 0;
        const x = d.s.x - Math.sin(yaw) * 0.9, z = d.s.z - Math.cos(yaw) * 0.9; // prettier-ignore
        const q = rip.phys.near(x, 0.6, z, 0, 'crew').d > 0.25 ? [x, z] : [d.s.x - 0.9, d.s.z + 0.2];
        b.put(q[0], 0, q[1], Math.atan2(d.s.x - q[0], d.s.z - q[1]));
        rip.screen.view.yaw = Math.atan2(d.s.x - q[0], d.s.z - q[1]) - 0.5;
        rip.screen.view.snap?.();
      }, id);
      await page.run(0.3);
      log('offer', await page.eval(() => JSON.stringify(rip.screen.folk.near(rip.screen.me))));
      await page.run(0.1);
      await page.key('KeyE');
      await page.run(0.1);
      await page.key('KeyE', false);
      for (let i = 0; i < 3; i++) await page.run(0.75), await shot(`home-pet-${id}-${i + 1}`);
    }
  }
  if (only.includes('duel')) {
    await at(-1.0, 3.35, 2.9);
    await clock(225 + 12); // a battle is only in every third slot of 75 s
    await page.run(1);
    await page.run(22);
    log(await who());
    await shot('home-duel-1');
    await page.run(6, 'window.loud = Math.max(window.loud || 0, rip.screen.folk.duel.stirred)');
    await shot('home-duel-2');
    log('stirred', await page.eval(() => window.loud));
  }
  // what they do in the other rooms: the first moment of the day somebody is at it
  if (only.includes('rooms'))
    for (const tag of ['piano', 'table', 'nook', 'cook', 'stool']) {
      const id = await page.eval((tag) => {
        const f = rip.screen.folk,
          day0 = Math.floor(f.now / 900) * 900;
        for (let t = 30; t < 880; t += 3)
          for (const p of f.people) {
            const o = f.day.where(p.id, day0 + t, {});
            if (o.walk || o.place.tag !== tag || o.t < 3 || o.left < 6) continue;
            f.now = day0 + t;
            f.people.forEach((q) => ((q.new = true), (q.behind = 0)));
            const k = 1.2;
            rip.screen.body.put(o.x + Math.sin(o.yaw + 2.6) * k, o.y, o.z + Math.cos(o.yaw + 2.6) * k, o.yaw);
            window.eye = () => {
              const { x, y, z, yaw } = p.s,
                a = yaw + (tag === 'nook' ? 0.35 : tag === 'cook' ? 2.2 : 1.45);
              return [[x + Math.sin(a) * 2, y + 1.45, z + Math.cos(a) * 2], [x, y + 0.75, z], 50];
            };
            return p.id;
          }
        return null;
      }, tag);
      log(tag, id);
      if (!id) continue;
      await page.run(1.6);
      await shot('home-room-' + tag);
    }
  if (only.includes('luna')) {
    await clock(400);
    await at(1.75, -2.55, 1.9);
    await page.run(0.2);
    await page.eval(() => void (window.eye = () => { const { s } = rip.screen.folk.dogs.of('luna'); return [[s.x - 0.9, 0.7, s.z + 1.1], [s.x, 0.15, s.z], 42]; })); // prettier-ignore
    await page.run(1.2);
    await shot('home-luna-asleep');
    await page.eval(() => void (window.eye = null));
    log('offer', await page.eval(() => JSON.stringify(rip.screen.folk.near(rip.screen.me))));
    await page.key('KeyE');
    await page.run(0.1);
    await page.key('KeyE', false);
    for (let i = 0; i < 2; i++) await page.run(0.9), await shot('home-luna-pet-' + (i + 1));
  }
  // the dogs from a dog's height
  if (only.includes('close')) {
    await at(-1.0, 3.35, 2.9);
    await clock(225 + 34);
    await page.run(5);
    for (const [name, f] of [
      [
        'ichi',
        () => {
          const { s } = rip.screen.folk.dogs.of('ichi');
          return [[s.x + Math.sin(s.yaw + 0.6) * 1.5, 0.5, s.z + Math.cos(s.yaw + 0.6) * 1.5], [s.x, 0.32, s.z], 42];
        },
      ],
      [
        'luna',
        () => {
          const { s } = rip.screen.folk.dogs.of('luna');
          return [[s.x - 1.1, 0.75, s.z + 0.9], [s.x, 0.12, s.z], 42];
        },
      ],
      [
        'floor',
        () => {
          const p = rip.screen.folk.people.find((q) => q.what === 'floor') || rip.screen.folk.people[0];
          return [
            [p.s.x + Math.sin(p.s.yaw + 0.5) * 2, 0.9, p.s.z + Math.cos(p.s.yaw + 0.5) * 2],
            [p.s.x, 0.5, p.s.z],
            42,
          ];
        },
      ],
      ['round', () => [[-3.6, 2.5, 3.9], [0.5, 0.2, -0.6], 62]],
    ]) {
      await page.eval(`void (window.eye = ${f})`);
      await page.run(0.5);
      await shot('home-close-' + name);
    }
    await page.eval(() => void (window.eye = null));
  }
  if (only.includes('cost')) {
    await at(-3, 2.9, 2.2);
    await clock(400);
    await page.run(1.5);
    log(
      await page.eval(() => {
        const f = rip.screen.folk, r = rip.R.r, auto = r.info.autoReset; // prettier-ignore
        r.info.autoReset = false;
        const n = () => (r.info.reset(), rip.R.render(1 / 60, rip.focus), r.info.render.calls),
          l = (on) => ((f.root.visible = on), [n(), n(), n(), n()].join(' ')),
          out = { with: l(true), without: l(false) };
        f.root.visible = true;
        let ms = 0, dogs = 0; // prettier-ignore
        const u = f.dogs.update;
        f.dogs.update = function (...a) { const t = performance.now(); u.apply(this, a); dogs += performance.now() - t; }; // prettier-ignore
        for (let i = 0; i < 90; i++) { const t = performance.now(); f.update(1 / 60, rip.screen.me); ms += performance.now() - t; } // prettier-ignore
        delete f.dogs.update;
        r.info.autoReset = auto;
        return JSON.stringify({
          ...out,
          ms: (ms / 90).toFixed(2),
          dogs: (dogs / 90).toFixed(2),
          pose: f.purse.cost.toFixed(2),
        });
      }),
    );
  }
};
