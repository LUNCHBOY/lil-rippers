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
  // Tap a little before the cart crosses the ring. Keep aiming while the
  // previous throw flies. No knowledge of the phase or future basket path.
  await page.eval(() => { window.toss = { g: rip.place.secrets.list.find((q) => q.id === 'home.sock'), keys: {}, wait: 0 }; });
  // Two rapid pairs of taps on the rail. Both shots of a pair must move
  // immediately, even before the first lands. Miss four and retry on press.
  await page.eval(async () => {
    const { SOCK } = await import('/js/rip/home/hidden.js');
    const g = window.toss.g, t = rip.place.life.toss;
    if (t.shots.length || g.api.left) throw Error('Entering threw a sock or started the clock');
    for (const side of [-0.7, -0.65, -0.7, -0.65]) {
      const p = rip.cam.position.clone().set(SOCK.from[0] - side, SOCK.basket[1] + t.rim, SOCK.basket[2]).project(rip.cam);
      const data = {bubbles:true, cancelable:true, pointerType:'touch', pointerId:31,
        clientX:(p.x+1)*innerWidth/2, clientY:(1-p.y)*innerHeight/2};
      const n = t.shots.length;
      for (const name of ['pointerdown','pointerup']) rip.R.r.domElement.dispatchEvent(new PointerEvent(name, data));
      rip.step(1 / 60);
      if (t.shots.length !== n + 1 || Math.abs(t.shots[n].side - side) > 0.005 || !t.shots[n].age)
        throw Error('Tap did not throw immediately to its mark');
      for (let i = 0; i < 4; i++) rip.step(1 / 60);
    }
    if (t.pending !== 4) throw Error('Overlapping throws blocked');
    for (let i = 0; i < 31; i++) rip.step(1 / 60);
    if (!g.api?.over || g.api.won) throw Error('Four misses should offer a retry');
    dispatchEvent(new KeyboardEvent('keydown', {code:'KeyE', bubbles:true}));
    rip.step(1 / 60);
    dispatchEvent(new KeyboardEvent('keyup', {code:'KeyE', bubbles:true}));
    rip.step(1 / 60);
    if (!g.on || rip.place.life.toss === t || rip.place.life.toss.shots.length || g.api.left)
      throw Error('New rack did not open cleanly on the retry press');
  });
  log('Four live touch throws and immediate retry passed');
  await page.run(0.55);
  const go = (secs, snap) =>
    page.eval((secs, snap) => {
      const q = window.toss, game = q.g, t = rip.place.life.toss;
      const key = (code, down) => {
        if (!!q.keys[code] === down) return;
        q.keys[code] = down;
        window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', {code, bubbles:true}));
      };
      for (let i = 0; i < secs * 60 && game.on; i++) {
        const play = !game.api.over && !t.over && !!t.left;
        const right = t.speed > 0, target = right ? 0.25 : -0.25;
        const ready = t.basket + t.speed * 0.36;
        key('KeyD', play && target - t.side > 0.021);
        key('KeyA', play && target - t.side < -0.021);
        const press = play && --q.wait <= 0 && Math.abs(ready - t.side) < 0.038;
        key('KeyE', press);
        if (press) q.wait = 15;
        const n = t.shots.length;
        rip.step(1 / 60);
        if (press && (t.shots.length !== n + 1 || !t.shots[n].age)) throw Error('A toss failed to move on the input frame');
        if (snap === 'press' && press) return 'immediate';
        if (snap === 'fly' && t.shots[0]?.age > 0.23) return 'fly';
      }
      return {in: t.inside, left: t.left};
    }, secs, snap);
  log(await go(4, 'press'));
  await shot('2-press');
  log(await go(1, 'fly'));
  await shot('3-fly');
  await go(4);
  await shot('4-later');
  const result = await go(16);
  log(result);
  if (result.in !== 10) throw Error('A correctly led shot missed');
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
