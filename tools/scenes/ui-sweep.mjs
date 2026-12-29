// Every menu of the game in one run, for looking at the interface as a whole.  ONLY=title,menu,...  TOUCH=1 as on a phone (--size 844x390)
const only = process.env.ONLY?.split(',');
export default async ({ page, shot, wait }) => {
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  const look = async (name, f, secs = 1.2, ms = 700) => {
    if (only && !only.includes(name)) return;
    try {
      await f();
      await page.run(secs);
      await wait(ms);
      await shot(name);
    } catch (e) {
      console.log(name, 'failed:', e.message);
    }
  };
  const click = (t) =>
    page.eval((t) => {
      const b = [...document.querySelectorAll('#ui button')].reverse().find((q) => q.offsetParent && (q.textContent.trim() === t || (t[0] === '.' && q.matches(t))));
      b?.click();
      return !!b;
    }, t);
  if (process.env.TOUCH) await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await page.play('title');
  if (process.env.TOUCH) await page.eval(() => dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch' })));
  await page.eval(async () => {
    const { save } = await import('/js/rip/ui/deps.js'),
      { SAMPLES } = await import('/js/rip/words.js');
    rip.save = null;
    const S = save();
    for (let i = 0; i < 3; i++) S.first('p02', { ...SAMPLES[i % 3] });
    S.data.coins = 740;
    S.data.settings.learned = { lesson: 1, battle: 1, house: 1, journal: 1, door: 1 };
    S.data.settings.film = 1;
  });
  await look('title', () => page.play('title'));
  await look('settings', () => click('Settings'), 0.4);
  await look('controls', () => click('Controls'), 0.3);
  await look('profile', () => click('Profile'), 0.3);
  await look('menu', () => page.play('menu'));
  await look('ready', () => click('Battle'), 0.5);
  await look('box', () => page.play('box'));
  await look('bench', () => page.play('bench'));
  await look('bench-paint', () => click('Paint'), 0.5);
  await look('bench-name', () => click('Name'), 0.5);
  await look('shop', () => page.play('shop'), 3);
  await look('cup', () => page.play('cup'));
  await look('cup-board', () => page.eval(() => !!document.querySelector('.ccup:not(.shut)').click()), 3);
  await look('online', () => page.play('online'));
  await look('tour', () => page.play('tour'), 3, 2500);
  await look('journal', () => page.play('tour', { page: 'alley' }), 2);
  await look('passport', () => page.play('tour', { page: 'me' }), 2);
  await look('who', () => page.play('start', { change: true }));
  // in a room: who is here
  await look('friends', async () => {
    await page.play('roam');
    await page.eval(async () => {
      const { openFriends } = await import('/js/rip/ui/friends.js'),
        f = (id, name, person, o) => ({ id, name, person, place: 'mexico', ...o });
      openFriends(rip, { net: { current: () => ({ code: 'ABCD', shared: true }), friends: () => [f('a', 'Avi', 'p03', { doing: 'walk' }), f('b', 'Lou', 'p05', { doing: 'battle', watch: true })] } });
    });
  }, 0.6);
  await look('invite', () => click('Invite friends'), 0.4);
  await look('roam-menu', async () => (await page.play('roam'), await page.run(1), await page.key('Escape')), 0.6);
  await look('pause', async () => (await page.play('battle'), await page.run(3), await page.key('Escape')), 0.4);
  await look('pause-settings', () => click('Settings'), 0.4);
};
