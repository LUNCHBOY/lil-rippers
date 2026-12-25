// What Mates costs: seven friends who run about you, from made-up packets, no second game. AT=alley
export default async ({ page, shot, log, wait }) => {
  const AT = process.env.AT || 'alley', NAME = process.env.NAME || 'crowd'; // prettier-ignore
  await page.play();
  await page.eval(async (AT) => {
    const S = rip.save;
    if (!S.data.rippers.length) S.first('p04', { core: 'cat', name: 'Biscuit' });
    await rip.go('roam', { at: AT });
  }, AT);
  await page.run(1.5);
  log(await page.eval(async (AT) => {
    const { Mates } = await import('/js/rip/roam/mates.js'), { putStroll } = await import('/js/rip/net/stroll.js'); // prettier-ignore
    const people = ['p01', 'p02', 'p03', 'p05', 'p06', 'p07', 'p08'].map((person, i) => ({ id: i + 2, person, name: 'Friend ' + i, here: true })),
      room = { id: 1, doc: { people, matches: [] }, over: false, sent: 0, who: (id) => people.find((p) => p.id === id), on: () => () => {}, stroll(a) { this.sent += a.length; }, dare() {}, me: { person: 'p04' }, ours: new Map(), theirs: new Map(), clock: () => performance.now(), near: () => true, at: {}, where(id) { return this.at[id] || (this.at[id] = { at: AT, do: 'walk' }); } },
      p = rip.screen.parts, me = rip.screen.me;
    p.mates?.dispose();
    p.mates = new Mates(rip, rip.place, rip.screen.layer, room, { me });
    p.mates.onnew = (q) => p.folk?.without?.(q);
    window.crowd = { room, people, t: 0, feed(dt) { this.t += dt; if ((this.w = (this.w || 0) - dt) > 0) return; this.w += 1 / 15; const now = performance.now(); people.forEach((q, i) => { const a = this.t * (0.5 + i * 0.05) + i * 0.9, r = 1.6 + i * 0.75, w = 0.5 + i * 0.05, X = me.x + Math.sin(a) * r, Z = me.z + Math.cos(a) * r; room.onstroll(q.id, putStroll(AT, { x: X, y: rip.phys.ground(X, me.y + 1.5, Z, 0, 'crew'), z: Z, yaw: a + Math.PI / 2, vx: Math.cos(a) * r * w, vz: -Math.sin(a) * r * w, move: 0 }, now)); }); } }; // prettier-ignore
    return 'made';
  }, AT));
  // real time: the Trail goes by the clock
  const go = (secs, time) => page.eval(async ([secs, time]) => {
    const M = rip.screen.parts.mates, was = M.update, cost = [];
    M.update = function (...a) { const t = performance.now(); was.apply(this, a); cost.push(performance.now() - t); };
    let last = performance.now();
    const end = last + secs * 1000;
    while (performance.now() < end) {
      await new Promise(requestAnimationFrame);
      const t = performance.now(), dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      crowd.feed(dt);
      rip.step(dt);
    }
    delete M.update;
    cost.sort((a, b) => a - b);
    const n = cost.length, r = (v) => +v.toFixed(3);
    return time ? { pictures: n, mean: r(cost.reduce((a, b) => a + b, 0) / n), half: r(cost[n >> 1]), p95: r(cost[Math.floor(n * 0.95)]), most: r(cost[n - 1]), sent: crowd.room.sent, seen: [...M.by.values()].filter((m) => m.w).length } : 0;
  }, [secs, time]);
  await go(3, false);
  log('friends', JSON.stringify(await go(6, true)));
  await shot(NAME);
  // and two of them battle at the bowl
  await page.eval(async (AT) => {
    const { putBout } = await import('/js/rip/net/bout.js'), { SAMPLES } = await import('/js/rip/words.js'), M = rip.screen.parts.mates, { room } = crowd; // prettier-ignore
    room.at[2] = { at: AT, do: 'battle' }, room.at[3] = { at: AT, do: 'battle' };
    room.doc.matches.push({ id: 'm1', n: 1, on: true, arena: '', seats: [2, 3].map((who, i) => ({ who, person: room.who(who).person, name: 'F', ripper: SAMPLES[i] })) }); // prettier-ignore
    M.dirty = true;
    const feed = crowd.feed; let w = 0; // prettier-ignore
    crowd.feed = function (dt) {
      feed.call(this, dt);
      if ((w -= dt) > 0) return;
      w += 0.1;
      const t = this.t * 3, v = (i) => ({ x: Math.sin(t + i * 3) * 0.5, y: 0.08, z: Math.cos(t + i * 3) * 0.5, vx: Math.cos(t + i * 3) * 1.5, vz: -Math.sin(t + i * 3) * 1.5, spin: 0.8, tiltX: 0.05, tiltZ: 0, size: 1 }); // prettier-ignore
      room.onbout(2, putBout(AT, { phase: 2, winner: -1 }, v, performance.now()));
    };
    const b = M.bouts.at, me = rip.screen.me;
    rip.screen.view.yaw = Math.atan2(b.x - me.x, b.z - me.z);
  }, AT);
  await go(2, false);
  log('with a battle', JSON.stringify(await go(6, true)));
  log('bowl', await page.eval(() => { const M = rip.screen.parts.mates, b = M.bouts; return JSON.stringify({ sides: b.l[0]?.sides, shown: !!b.group?.visible, tops: b.tops?.map((m) => m.root.visible), at: b.at, me: [rip.screen.me.x, rip.screen.me.z], near: M.near(() => 9, 0) }); })); // prettier-ignore
  await shot(NAME + '-battle');
  // garbage of Mates alone: many pictures at once, without drawing anything
  log('garbage', JSON.stringify(await page.eval(async () => {
    const M = rip.screen.parts.mates, solid = [];
    if (!performance.memory) return 'no numbers';
    const t0 = performance.now(), h0 = performance.memory.usedJSHeapSize; let n = 0; // prettier-ignore
    for (; n < 600; n++) solid.length = 0, M.update(1 / 60, solid);
    return { ms: +((performance.now() - t0) / n).toFixed(3), bytesAPicture: Math.round((performance.memory.usedJSHeapSize - h0) / n) };
  }))); // prettier-ignore
  log('errors', JSON.stringify(page.errors.slice(0, 5)));
};
