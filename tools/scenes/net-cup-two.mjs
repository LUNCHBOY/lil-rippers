// An online cup in two whole games, a real connection between them. The second one is a frame on top of the first. Bots hold both cords.
//   PART=1   the first round for real, then other parts, then the next round begins with them
//   PART=2   rounds one and two are only written down as won. Other parts, then the final between the two for real, up to the coins
const part = +(process.env.PART || 1);
export default async ({ page, shot, wait, log }) => {
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await page.until('window.rip?.ready');
  const mine = async (who, i) => {
    const { save } = await import('/js/rip/ui/deps.js'),
      { SAMPLES } = await import('/js/rip/words.js'),
      { current } = await import('/js/rip/net/screen.js'),
      { Bot } = await import('/js/rip/cup/bot.js');
    rip.save = null;
    save().first(who, { ...SAMPLES[i] });
    for (const p of ['cone', 'flat', 'rubber']) rip.save.data.owned.tip[p] = 1;
    window.room = current;
    // a bot instead of hands: it goes in where the battle screen gives its inputs to the session
    window.hands = (skill) =>
      setInterval(() => {
        const G = room()?.game;
        if (!G || G.seat < 0 || G.session.handed) return;
        const s = (G.session.handed = G.session),
          b = new Bot({ seat: G.seat, seed: 7, skill, style: 'mirror' }),
          own = s.advance.bind(s);
        s.advance = (dt, I = []) => ((I = [...I]), (I[G.seat] = b.think(s.battle)), own(dt, I));
      }, 30);
    sessionStorage.clear();
    rip.hold = false;
    await rip.go('online');
    return true;
  };
  await page.eval(`(${mine})('p02', 0)`);
  await page.eval(() => {
    const f = document.createElement('iframe');
    f.id = 'other';
    f.src = '/';
    f.style.cssText = 'position:fixed;right:0;bottom:0;width:640px;height:360px;border:0;z-index:999';
    document.body.append(f);
  });
  await page.until(`document.querySelector('#other').contentWindow.rip?.ready`, 60000);
  const A = (c) => page.eval(c),
    B = (c) => page.eval(`(document.querySelector('#other').contentWindow.eval(${JSON.stringify(c)}))`),
    both = async (c) => [await A(c), await B(c)],
    until = async (c, ms) => {
      await page.until(c, ms);
      await page.until(`document.querySelector('#other').contentWindow.eval(${JSON.stringify(c)})`, ms);
    },
    click = (q) => `document.querySelector('${q}').click()`,
    t0 = Date.now(),
    say = (...l) => log(((Date.now() - t0) / 1000).toFixed(0) + ' s', ...l);
  const card = `[...document.querySelectorAll('.bt-card button')].find((q) => q.textContent === 'Room')`,
    room = async () => (await until(`!!${card}`, 25000), await both(`${card}.click(), 0`));
  await B(`(${mine})('p05', 1)`);
  await A(click('[data-k=open]'));
  await page.until(`document.querySelector('.ncode')`);
  await B(
    `{const i=document.querySelector('.code input');i.value='${await A('room().code')}';i.dispatchEvent(new Event('input'))}`,
  );
  try {
    await until(`room()?.doc.people.length === 2`, 40000);
  } catch (e) {
    throw new Error('no second one in the room: ' + JSON.stringify(await both(`document.querySelector('.pg')?.innerText.slice(0, 200)`)) + e.message.slice(0, 60)); // prettier-ignore
  }
  await A(`hands(1)`);
  await B(`hands(1)`);
  await A(click('[data-k=ccup]'));
  await until(`room().doc.mode === 'cup'`, 5000);
  say('the room shows', await both('room().arena'));
  if (part === 2) await both(`window.real = rip.go, rip.go = async () => {}, 0`);
  await B(click('[data-k=go]'));
  await page.until(`!document.querySelector('[data-k=go]').disabled`);
  await A(click('[data-k=go]'));
  const cup = `JSON.stringify(room().cup)`,
    on = `JSON.stringify((({ session: s, seat }) => ({ arena: s.battle.arena, tick: s.cur, points: s.points, desync: s.stats.desync, seats: room().match(room().game.match).seats.map((q) => [q.name || q.ripper.name, q.ripper.tip, q.gentle].join(' ')) }))(room().game))`; // prettier-ignore
  if (part === 1) {
    await until(`rip.name === 'battle' && room().game?.session.battle.phase === 2`, 60000);
    say('round one', await both(on));
    await until(`room().game.session.over`, 110000);
    say('ended', await both(on));
    await wait(1200);
    await shot('cup2-end');
    // back to the board, as with the button at the end of a battle
    await room();
  } else {
    for (const round of [0, 1]) {
      await until(`room().playing`, 40000);
      await A(`for (const m of room().doc.matches) { const w = m.seats.findIndex((s) => s.who); for (const s of m.seats) if (s.who) room().report(s.who, { m: m.id, winner: w, points: [w ? 0 : 3, w ? 3 : 0], hash: 1 }) }`); // prettier-ignore
      await until(`!room().playing`, 9000);
      await both(`room().stop(), 0`);
      if (round) await both(`rip.go = real, 0`);
      if (round) continue;
      await until(`room().swap`, 20000);
      await both(`room().set({ ready: true }), 0`);
    }
    say('two rounds written down');
  }
  await until(`rip.name === 'online' && room().swap?.go`, 40000);
  say('time to change', await both(`room().swap.left.toFixed(1) + ' ' + room().arena`));
  await wait(800);
  // whoever lost round one is out, has no parts to change, and watches. The other page must show the same all the same
  const inn = await both(`!!document.querySelector('[data-k=parts]')`),
    who = async (c) => (inn[0] && (await A(c)), inn[1] && (await B(c)));
  say('still in', inn);
  if (!inn[0] && !inn[1]) return say('both lost round one: nothing to see, run it again');
  await who(click('[data-k=parts]'));
  await wait(500);
  if (inn[0]) await A(click('.nfit [data-id=flat]'));
  if (inn[1]) await B(click('.nfit [data-id=cone]'));
  await wait(700);
  await shot('cup2-parts' + part);
  const wear = `[1, 2].map((id) => room().wear(id).tip) + ', in the box: ' + rip.save.active().tip`;
  say('tips', await both(wear));
  await who(click('.nfit .hot'));
  const on2 = `rip.name === 'battle' && room().game?.session.battle.phase === 2`;
  if (inn[0]) await page.until(on2, 60000);
  if (inn[1]) await page.until(`document.querySelector('#other').contentWindow.eval(${JSON.stringify(on2)})`, 60000);
  const same = await both(cup);
  say(same[0] === same[1] ? 'the same cup on both' : 'NOT THE SAME CUP');
  say('next battle', [inn[0] ? await A(on) : 'out', inn[1] ? await B(on) : 'out']);
  say('tips in the cup', await both(`room().cup.seats.filter((q) => ['Joice', 'Tristan'].includes(q.name)).map((q) => q.name + ' ' + q.ripper.tip).join(', ')`)); // prettier-ignore
  await shot('cup2-next' + part);
  if (part === 1) return;
  await until(`room().game.session.over`, 110000);
  say('ended', await both(on));
  await room();
  await until(`rip.name === 'online' && document.querySelector('.nfoot .pay')`, 30000);
  await wait(2500);
  await shot('cup2-won');
  const last = await both(cup);
  say(last[0] === last[1] ? 'the same cup on both' : 'NOT THE SAME CUP', await both(`room().cup.seats[room().cup.champion].name + ' won, coins ' + rip.save.data.coins`)); // prettier-ignore
};
