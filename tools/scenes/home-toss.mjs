// The four secrets of the house in the real page: the marbles are walked to, the cabinet climbed, the moon touched, a round of socks played.
//   LATE=0.25  seconds between seeing the basket stretch and letting go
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
  const late = +process.env.LATE || 0.2;
  const res = await page.eval(async (late) => {
    const g = rip.place.secrets.list.find((q) => q.id === 'home.sock');
    window.toss = { g, seen: 0, wait: 0.3, n: 0, max: 0 };
    return !!g.on;
  }, late); // prettier-ignore
  log('on', res);
  // the hands: the E key, as somebody presses it
  const go = (secs, snap) =>
    page.eval((secs, late, snap) => {
      const q = window.toss, g = q.g, key = (down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code: 'KeyE', key: 'e', bubbles: true })); // prettier-ignore
      for (let i = 0; i < secs * 60 && g.on; i++) {
        const { good, fly, held } = rip.place.life.toss;
        if (!held && !fly && (q.wait -= 1 / 60) < 0) key(true), (q.seen = 0), (q.wait = 9);
        else if (held && (good || q.seen)) {
          q.seen += 1 / 60;
          if (q.seen > late) key(false), (q.wait = 0.35), (q.seen = 0);
        }
        rip.step(1 / 60);
        if (snap === 'held' && held && good) return 'held';
        if (snap === 'fly' && fly && fly.gone && fly.t > 0.3) return 'fly';
      }
      return (g.on ? 'on' : 'over') + ' in ' + rip.place.life.toss.inside + ' left ' + rip.place.life.toss.left;
    }, secs, late, snap); // prettier-ignore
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
