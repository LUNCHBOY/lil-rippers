// Three players in one room. C is the whole game. A and B are real players of the room with real battles, only without a picture of their own:
// two more games would be too much memory. A and B battle, C sees them at the bowl, watches, is back where they stood, finds A in another city,
// asks from afar, and is asked while battling somebody of the town. STEPS=see,watch,drop and STEPS=go,ask,town: two short runs. AT=alley FAR=malibu
export default async ({ page, shot, log, wait }) => {
  const AT = process.env.AT || 'alley', FAR = process.env.FAR || 'malibu', STEPS = (process.env.STEPS || 'see,watch,drop,go,ask,town').split(','); // prettier-ignore
  let bad = 0;
  const ok = (x, what) => (log(x ? 'yes ' : 'NO  ', what), x || bad++, x),
    has = (s) => STEPS.includes(s),
    till = (code, ms, what) => page.until(code, ms).then(() => ok(true, what), () => ok(false, what)); // prettier-ignore
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await page.until('window.rip?.ready');
  await page.eval(async (AT) => {
    const { save } = await import('/js/rip/ui/deps.js'), { SAMPLES } = await import('/js/rip/words.js'), net = await import('/js/rip/net/screen.js'); // prettier-ignore
    rip.save = null;
    save().first('p04', { ...SAMPLES[0] });
    sessionStorage.clear();
    window.net = net;
    window.room = net.current;
    rip.hold = false;
    await rip.go('online');
    document.querySelector('[data-k=open]').click();
  }, AT);
  await page.until(`document.querySelector('.ncode') && room()?.code`, 45000).catch(async (e) => (await shot('three-stuck'), log(await page.eval(`JSON.stringify([rip.name, document.querySelector('.nroom')?.innerText, document.querySelector('[data-k=open]')?.disabled])`)), Promise.reject(e))); // prettier-ignore
  await page.eval(`void rip.go('roam', { at: '${AT}' })`);
  await page.until(`rip.name === 'roam' && rip.screen?.parts?.mates && rip.screen.me && !rip.hold`, 40000);
  await page.eval(async (AT) => {
    const { joinRoom } = await import('/js/rip/net/connect.js'), { SAMPLES } = await import('/js/rip/words.js'), { Bot } = await import('/js/rip/cup/bot.js'), { putStroll } = await import('/js/rip/net/stroll.js'), { putBout } = await import('/js/rip/net/bout.js'), { bowlOf } = await import('/js/rip/roam/bouts.js'); // prettier-ignore
    const bowl = (window.bowl = bowlOf(rip.place, 'p04'));
    const actor = async (name, person, i, side) => {
      const r = await joinRoom(room().code, { name, person, ripper: { ...SAMPLES[i], bond: 145 }, cord: 'string' }),
        a = { r, at: AT, on: null, dead: false, yes: true, s: { x: bowl.x + Math.cos(bowl.yaw) * side, y: 0, z: bowl.z - Math.sin(bowl.yaw) * side, yaw: bowl.yaw, vx: 0, vz: 0, move: 0 } }; // prettier-ignore
      a.s.y = rip.phys.ground(a.s.x, (bowl.y || 0) + 1.5, a.s.z, 0, 'crew');
      a.do = () => r.whereabouts({ at: a.at, do: a.on ? (a.on.me < 0 ? 'watch' : 'battle') : 'walk' });
      r.o.spot = () => ({ at: a.at, x: a.s.x, y: a.s.y, z: a.s.z, yaw: a.s.yaw });
      r.o.busy = () => !!a.on;
      r.on((what, d) => {
        if (what === 'battle') (a.on = d), (a.brain = new Bot({ seat: Math.max(0, d.me), seed: 5 + i, skill: 0.4, style: 'rusher' })), a.at = d.match.at || a.at; // prettier-ignore
        if (what === 'quiet') a.on = null;
        if (what === 'dare' && d.how === 'ask' && a.yes) setTimeout(() => r.dare(d.id), 700);
      });
      return a;
    };
    window.A = await actor('Ana', 'p02', 1, 2.6);
    window.B = await actor('Bo', 'p05', 2, -2.6);
    let was = performance.now(), n = 0; // prettier-ignore
    window.beat = setInterval(() => {
      const now = performance.now(), dt = Math.min(0.25, (now - was) / 1000); // prettier-ignore
      was = now;
      n++;
      for (const a of [A, B]) {
        if (a.dead) continue;
        const s = a.on?.session;
        if (s && !s.closed) {
          const I = [];
          if (a.on.me >= 0) I[a.on.me] = a.brain.think(s.battle);
          s.advance(dt, I);
          if (n % 6 === 0 && a.on.me >= 0 && a === (a.on.match.seats[0].who === a.r.id ? a : B.dead ? A : null)) a.r.show(putBout(a.at, s.battle, (k) => s.view(k), now)); // prettier-ignore
          if (s.over && !a.ends) a.ends = setTimeout(() => ((a.ends = 0), a.r.stop()), 2500);
        }
        if (n % 3 === 0) a.do(), a.r.tick(), a.on || a.r.stroll(putStroll(a.at, a.s, now));
      }
    }, 16);
  }, AT);
  await till(`room().doc.people.length === 3 && [...rip.screen.parts.mates.by.values()].filter((m) => m.w).length === 2`, 15000, 'both are seen walking about'); // prettier-ignore
  // a few steps back from the bowl, looking at it
  const stand = (d = 4.6, turn = 0.9) => page.eval(async ([d, turn]) => {
    const { free } = await import('/js/rip/roam/secrets/ride.js'), me = rip.screen.me; // prettier-ignore
    for (let i = 0; i < 12; i++) {
      const a = bowl.yaw + turn + i * 0.5, p = free(rip, bowl.x + Math.sin(a) * d, bowl.y || 0, bowl.z + Math.cos(a) * d); // prettier-ignore
      if (!p) continue;
      rip.screen.parts.body.put(p[0], p[1], p[2], a + Math.PI);
      rip.screen.view.yaw = a + Math.PI;
      return [me.x, me.y, me.z];
    }
  }, [d, turn]); // prettier-ignore
  const hint = () => page.eval(`document.querySelector('.hint')?.textContent || ''`),
    chums = () => page.eval(`JSON.stringify(net.friends().map((f) => [f.name, f.place, f.doing, f.with, f.busy, f.watch, f.here, f.away]))`), // prettier-ignore
    bodies = () => page.eval(`JSON.stringify([...rip.screen.parts.mates.list, ...rip.screen.parts.mates.extras].map((m) => [m.id, !!m.w, !!m.side, m.side?.state]))`); // prettier-ignore
  await stand();
  await wait(700);
  await shot('three-walk');
  if (has('see') || has('watch') || has('drop')) {
    await page.eval(`A.r.dare(B.r.id)`);
    await till(`A.on && B.on`, 12000, 'A asks, B says yes, both battle');
    await till(`rip.screen.parts.mates.bouts.l.length === 1`, 4000, 'C knows of it');
    await till(`A.on?.session.battle.phase === 2 && rip.screen.parts.mates.bouts.tops?.every((t) => t.root.visible)`, 20000, 'the two tops spin in the bowl'); // prettier-ignore
    await wait(1800);
    log('list', await chums(), 'bodies', await bodies(), 'hint', await hint());
    await shot('three-see');
    await stand(3, 1.5);
    await wait(900);
    ok(/Watch/.test(await hint()), 'at the bowl it reads: ' + (await hint()));
    await shot('three-near');
  }
  if (has('watch')) {
    const was = await page.eval(`[rip.screen.me.x, rip.screen.me.z]`);
    await page.eval(`rip.screen.parts.hint.word.onpointerdown()`);
    await till(`rip.name === 'battle' && room().game?.seat < 0`, 15000, 'E there: C watches');
    await page.eval(async () => { window.wipe = (await import('/js/rip/roam/wipe.js')).wipe; }); // prettier-ignore
    await till(`!wipe.on && room().game?.session.ready && room().game.session.battle.phase === 2`, 30000, 'and sees the fight itself'); // prettier-ignore
    await wait(1500);
    log('watching', await page.eval(`JSON.stringify({ phase: room().game?.session.battle.phase, tick: [room().game?.session.battle.tick, A.on?.session.battle.tick], points: [room().game?.session.battle.points, A.on?.session.battle.points] })`)); // prettier-ignore
    await shot('three-watch');
    ok((await page.eval('rip.place.name')) === AT, 'at the same bowl');
    await page.eval(`room().stop(), void rip.go('roam')`);
    await page.until(`rip.name === 'roam' && rip.screen?.parts?.mates && rip.screen.me`, 20000);
    await wait(900);
    const now = await page.eval(`[rip.screen.me.x, rip.screen.me.z]`);
    await shot('three-back');
    ok(Math.hypot(now[0] - was[0], now[1] - was[1]) < 0.3, `back where C stood: ${was.map((v) => v.toFixed(1))} -> ${now.map((v) => v.toFixed(1))}`); // prettier-ignore
  }
  if (has('drop')) {
    await page.eval(`B.dead = true, B.r.finish('gone'), void 0`);
    await till(`room().who(B.r.id)?.here === false`, 12000, 'B drops out in the middle');
    await wait(1500);
    log('list', await chums(), 'bodies', await bodies());
    ok(await page.eval(`rip.screen.parts.mates.extras.length === 1 && !!rip.screen.parts.mates.extras[0].w`), 'somebody still stands on their side'); // prettier-ignore
    await shot('three-drop');
    await page.eval(`A.r.quit(), (A.on = null), void 0`);
    await till(`!A.on`, 5000, 'A leaves it as well');
    await till(`rip.screen.parts.mates.bouts.l.length === 0 && !rip.place.friends`, 5000, 'and the bowl is free again');
  }
  if (has('go')) {
    await page.eval(async (FAR) => {
      const p = await rip.prepare(FAR),
        s = p.spawn || p.spots.main;
      A.at = FAR;
      Object.assign(A.s, { x: s.x, y: s.y ?? 0, z: s.z, yaw: s.yaw || 0 });
      window.before = JSON.stringify(rip.save.data);
    }, FAR);
    await till(`net.friends().find((f) => f.name === 'Ana').place === '${FAR}'`, 3000, 'the list says where A is');
    ok(await page.eval(`net.goTo(A.r.id)`), 'go to them');
    await till(`rip.name === 'roam' && rip.place.name === '${FAR}' && rip.screen?.me && [...rip.screen.parts.mates.by.values()].some((m) => m.w)`, 40000, 'C is there and sees A'); // prettier-ignore
    await wait(1500);
    log('beside', await page.eval(`JSON.stringify({ metres: Math.hypot(rip.screen.me.x - A.s.x, rip.screen.me.z - A.s.z), guest: rip.place.guest })`)); // prettier-ignore
    ok(await page.eval(`Math.hypot(rip.screen.me.x - A.s.x, rip.screen.me.z - A.s.z) < 3`), 'beside them');
    log('changed in the save', await page.eval(`{ const a = JSON.parse(before), b = rip.save.data; JSON.stringify(Object.keys(b).filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]))) }`)); // prettier-ignore
    await shot('three-far');
  }
  if (has('ask')) {
    await page.eval(`void rip.go('roam', { at: 'home' })`);
    await page.until(`rip.name === 'roam' && rip.place.name === 'home' && rip.screen?.me`, 30000);
    await wait(800);
    await page.eval(async () => { window.wipe = (await import('/js/rip/roam/wipe.js')).wipe; window.said = []; room().on((w, d) => w === 'dare' && said.push(d.id + d.how)); }); // prettier-ignore
    await page.until(`!wipe.on`, 20000);
    ok(await page.eval(`net.ask(A.r.id)`), 'C asks A from another place');
    await till(
      `rip.name === 'battle' && room().game?.seat >= 0 && A.on`,
      45000,
      'A says yes, and both are in a battle',
    );
    await page.eval(`(window.bowls = 0), (B.r.onbout = (id) => id === room().id && bowls++), void 0`);
    await wait(3000);
    ok((await page.eval(`bowls`)) > 10, 'B, who stands there, gets the tops from C');
    log('at', await page.eval(`JSON.stringify([rip.name, rip.place.name, A.at, !!A.on, !!room().game, said, room().where(1), room().where(2), net.wants(A.r.id)])`)); // prettier-ignore
    ok(await page.eval(`rip.place.name === A.at`), 'at the same bowl');
    await shot('three-ask');
    await page.eval(`room().quit(), void rip.go('roam')`);
    await till(`rip.name === 'roam' && rip.place.name === 'home' && rip.screen?.me`, 30000, 'C is home again');
    await page.eval(`A.r.quit(), (A.on = null), void 0`);
    await till(`!A.on`, 5000, 'A leaves it as well');
  }
  if (has('town')) {
    await page.eval(async () => {
      const { SAMPLES } = await import('/js/rip/words.js');
      A.yes = false;
      void rip.go('battle', { seats: [{ person: 'p04', ripper: SAMPLES[0], name: 'C' }, { person: 'p09', ripper: SAMPLES[1], name: 'Somebody' }], me: 0, lesson: false, onLeave: () => rip.go('roam') }); // prettier-ignore
    });
    await page.until(`rip.name === 'battle' && !!rip.screen?.now`, 45000).catch(async (e) => (await shot('three-stuck'), log(await page.eval(`JSON.stringify([rip.name, !!rip.screen, !!rip.screen?.now, rip.err, rip.ui.innerText.slice(0, 200)])`)), Promise.reject(e))); // prettier-ignore
    await wait(1200);
    log('list of A', await page.eval(`JSON.stringify(A.r.where(room().id))`));
    await page.eval(
      `A.r.dare(room().id), (window.bowls = 0), (B.r.onbout = (id) => id === room().id && bowls++), void 0`,
    );
    await wait(2500);
    ok((await page.eval(`bowls`)) > 10, 'against somebody of the town: B, who stands there, gets the tops');
    ok(await page.eval(`rip.name === 'battle' && !net.wants(A.r.id) && !room().game`), 'asked in the middle of a battle: nothing on the screen'); // prettier-ignore
    await shot('three-town');
    await page.eval(`void rip.go('roam')`);
    await page.until(`rip.name === 'roam' && rip.screen?.me`, 20000);
    await till(`net.wants(A.r.id)`, 5000, 'afterwards C sees it');
    await wait(600);
    ok(/^Yes|Yes, battle/.test(await hint()), 'and reads: ' + (await hint()));
    await shot('three-asked');
  }
  log(bad ? `${bad} WRONG` : 'all as it should be', 'errors', JSON.stringify(page.errors.slice(0, 6)));
};
