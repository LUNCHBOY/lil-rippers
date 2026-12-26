// The four secrets of the house in the real page: the marbles are walked to, the cabinet climbed, the moon touched, a round of socks played.
export default async ({ page, shot, log }) => {
  await page.play();
  await page.eval(async () => {
    if (!rip.save.data.rippers.length) rip.save.first('p04', { core: 'cat', name: 'Biscuit' });
    await rip.go('roam', { at: 'home', door: 'alley' });
  });
  await page.run(0.5);
  const state = () => page.eval(() => JSON.stringify({ finds: rip.save?.data?.finds, bits: rip.save?.data?.bits, bests: rip.save?.data?.bests })); // prettier-ignore
  const put = (...a) => page.eval((...a) => rip.screen.body.put(...a), ...a);
  log('before', await state());
  await put(2.1, 3.36, 19.3, 0.6);
  await page.run(0.4);
  await shot('0-offer');
  log('offer', await page.eval(() => JSON.stringify(rip.screen.near && [rip.screen.near.id, rip.screen.near.words])));
  await page.eval(() => rip.place.touch.find((t) => t.id === 'home.sock').act());
  await page.run(0.8);
  await shot('1-ready');
  // Aim out ahead of the rolling basket and release as the ring reaches rim depth.
  await page.eval(() => { window.toss = { g: rip.place.secrets.list.find((q) => q.id === 'home.sock'), keys: {} }; });
  const go = (secs, snap) =>
    page.eval((secs, snap) => {
      const q = window.toss, game = q.g, t = rip.place.life.toss;
      const key = (code, down) => {
        if (!!q.keys[code] === down) return;
        q.keys[code] = down;
        window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', {code, bubbles:true}));
      };
      for (let i = 0; i < secs * 60 && game.on; i++) {
        const charge = (t.dist - 0.79) / (1.42 - t.weight * 0.15) / t.pace;
        const remain = t.held ? charge - t.t / t.pace : charge;
        const side = -0.77 * Math.cos(t.phase + (remain + 0.17 + t.air) * t.speed);
        const play = !game.api.over && !t.fly;
        key('KeyD', play && side - t.side > 0.016);
        key('KeyA', play && side - t.side < -0.016);
        key('KeyE', play && (t.held ? remain > 0.008 : Math.abs(side - t.side) < charge * 1.45));
        rip.step(1 / 60);
        if (snap === 'held' && t.held && remain < 0.06) return 'held';
        if (snap === 'fly' && t.fly?.gone && t.fly.t > 0.3) return 'fly';
      }
      return {in: t.inside, left: t.left};
    }, secs, snap);
  log(await go(4, 'held'));
  await shot('2-held');
  log(await go(4, 'fly'));
  await shot('3-fly');
  await go(9);
  await shot('4-later');
  log(await go(30));
  await page.run(1.2);
  log('after the socks', await state());
  await shot('5-after');
  // the other three: into a marble, onto the cabinet, a hand on the moon
  await put(-3.95, 0, 5.75, Math.PI);
  await page.run(0.2);
  await shot('6-marble');
  await put(-3.95, 0, 5.3, Math.PI);
  await page.run(0.25);
  await shot('7-hop');
  await page.run(1.5);
  log('one marble', await state());
  await shot('8-gone');
  await put(5.42, 4.5, 5.46, 0.9);
  await page.run(1);
  await shot('9-high');
  log('up there', await state());
  await put(-3.4, 0, 15.0, -2.4);
  await page.run(0.5);
  log('moon', await page.eval(() => { const m = rip.place.touch.find((t) => t.id === 'home.nook'); m?.act(); return !!m; })); // prettier-ignore
  await page.run(1.5);
  await shot('10-moon');
  log('all', await state());
};
