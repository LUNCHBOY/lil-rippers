// The six calls of roam/secrets, each tried with real keys on a thing made only for this: does it begin, count, end, and let go?
//   node tools/look.mjs tools/scenes/roam-secrets.mjs --out previews/roam-secrets       every line says ok or NOT
export default async ({ page, shot, log }) => {
  await page.play();
  await page.eval(async () => {
    const S = rip.save;
    if (!S.data.rippers.length) S.first('p04', { core: 'cat', name: 'Biscuit' });
    await rip.go('roam', { at: 'alley' });
  });
  await page.run(0.8);
  const ok = (what, yes, more = '') => log(yes ? 'ok ' : 'NOT', what, more);
  const tap = async (k) => (await page.key(k), await page.run(0.1), await page.key(k, false), await page.run(0.05));
  await page.eval(() => {
    const L = rip.place.secrets,
      box = (out) => out.box([0, 0.3, 0], [0.5, 0.6, 0.5], { m: 'wall', c: '#f2552c' });
    window.T = { log: [] };
    T.find = L.find('test.find', { at: [0, 0.8, 9], words: 'Look', act: (f) => T.log.push('find ' + f) });
    L.climb('test.climb', { at: [0.9, 0, 7], r: 0.6 });
    T.g = L.gather('test.gather', { at: [[0, 0.5, 12], [0, 0.5, 11], [0, 0.5, 10], [0, 0.5, 9], [0, 0.5, 8]], draw: box }); // prettier-ignore
    T.c = L.course('test.course', { from: [0, 0, 16, Math.PI], gates: [[0, 0, 14], [0, 0, 11], [0, 0, 8]], secs: 6, draw: box }); // prettier-ignore
    T.k = L.game('test.game', { at: [0, 0.8, 11], words: 'Play', start(api) { T.api = api; api.time(20); api.say('Dip'); api.camera([0, 2, 13], [0, 0.6, 11], 45); return { step: () => (api.hands.hit && api.score(api.points + 1), api.points >= 3 && api.done(true)), end: () => T.log.push('game over') }; } }); // prettier-ignore
    T.r = L.ride('test.boat', { at: [0, 0, 7], yaw: 0, words: 'Row', pose: 'sit', draw: box, far: 1, solid: 0.6, step(s, h, dt) { s.yaw -= h.mx * dt; s.x += Math.sin(s.yaw) * h.mz * 3 * dt; s.z += Math.cos(s.yaw) * h.mz * 3 * dt; } }); // prettier-ignore
    T.at = (x, z, yaw) => (rip.screen.body.put(x, 0, z, yaw), (rip.screen.view.yaw = yaw), rip.screen.view.snap());
    T.has = (id) => rip.place.secrets.store.has(id);
  });
  const at = (x, z, yaw) => page.eval(([x, z, yaw]) => T.at(x, z, yaw), [x, z, yaw]);
  const has = (id) => page.eval((id) => T.has(id), id);
  await at(0, 9.7, Math.PI);
  await page.run(0.3);
  await tap('KeyE');
  await page.run(0.7);
  await shot('found');
  ok('find', await has('test.find'), await page.eval(() => T.log.join()));
  await at(0.9, 7, Math.PI);
  await page.run(0.2);
  ok('climb', await has('test.climb'));
  await at(0, 13.4, Math.PI);
  await page.key('KeyW');
  await page.run(2.6);
  await page.key('KeyW', false);
  ok('gather', await has('test.gather'), await page.eval(() => T.g.map((q) => +q.gone).join('')));
  await at(0, 16.4, Math.PI);
  await page.run(0.2);
  await tap('KeyE');
  await page.run(1);
  ok('course waits', await page.eval(() => T.c.state === 'set' && T.c.t === 0));
  await page.key('KeyW');
  await page.run(0.7);
  await shot('course');
  await tap('KeyE');
  ok('again at once', await page.eval(() => T.c.i === 0 && Math.abs(rip.screen.me.z - 16) < 1), await page.eval(() => rip.screen.me.z)); // prettier-ignore
  await page.run(3.6);
  await page.key('KeyW', false);
  ok('course', await has('test.course'), await page.eval(() => [T.c.state, T.c.t.toFixed(2), T.c.i].join(' ')));
  await page.run(5.4);
  ok('course lets go', await page.eval(() => !rip.screen.parts.hold));
  await at(0, 11.8, Math.PI);
  await page.run(0.3);
  await tap('KeyE');
  await page.run(0.8);
  await shot('game');
  for (let i = 0; i < 3; i++) await tap('Space'), await page.run(0.2);
  ok('game', await has('test.game'), await page.eval(() => String(T.k.on)));
  await page.run(1.5);
  ok('game lets go', await page.eval(() => !rip.screen.parts.hold && !T.k.on && !rip.screen.parts.hands.game), await page.eval(() => T.log.join())); // prettier-ignore
  await tap('KeyE');
  await page.run(0.3);
  await tap('KeyQ');
  await page.run(0.2);
  ok('leaving a game', await page.eval(() => !T.k.on && !rip.screen.parts.hold));
  await at(0, 8, Math.PI);
  await page.run(0.3);
  await tap('KeyE');
  await page.run(0.4);
  await page.key('KeyW');
  await page.run(1.5);
  await shot('ride');
  await page.key('KeyW', false);
  ok('ride', await page.eval(() => T.r.on && rip.screen.me.ride === 'test.boat' && T.r.s.z > 9), await page.eval(() => JSON.stringify([rip.screen.me, T.r.s]))); // prettier-ignore
  await page.run(0.5);
  await tap('KeyE');
  await page.run(0.3);
  ok('gets off', await page.eval(() => !T.r.on && !rip.screen.me.ride && !rip.screen.parts.ride), await page.eval(() => JSON.stringify([rip.screen.me.x, rip.screen.me.y, rip.screen.me.z]))); // prettier-ignore
  await at(0.8, 18.6, Math.PI);
  await page.run(16);
  ok('it comes back', await page.eval(() => Math.abs(T.r.s.z - 7) < 0.1));
  for (const e of page.errors.slice(0, 8)) log('error', e);
};
