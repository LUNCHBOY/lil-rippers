// The way back: with the mouse, Escape and a controller, from every page and from a sheet on a sheet. And the pause in a battle.  PART=pages|pause
const part = process.env.PART || 'pages';
export default async ({ page, shot, wait }) => {
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await page.play('title');
  await page.eval(async () => {
    const { save } = await import('/js/rip/ui/deps.js'),
      { SAMPLES } = await import('/js/rip/words.js');
    rip.save = null;
    const S = save();
    for (let i = 0; i < 3; i++) S.first('p02', { ...SAMPLES[i % 3] });
    S.data.coins = 740;
    S.data.settings.learned = { lesson: 1, battle: 1, house: 1, journal: 1, door: 1 };
    S.data.settings.film = 1;
    window.G = { connected: true, mapping: 'standard', index: 0, id: 'test', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
    window.pad = (on) => (navigator.getGamepads = () => (on ? [G, null, null, null] : [null, null, null, null]));
    pad(false);
  });
  const now = () => page.eval(() => [rip.name, [...document.querySelectorAll('#ui .sheet, #ui .tpass, #ui .halt')].map((e) => e.className).join(' | '), document.querySelector('.waybar:not([hidden])')?.innerText.replace(/\s+/g, ' ') || '-', document.activeElement?.innerText?.trim().slice(0, 18) || ''].join(' / ')),
    settle = async (s = 0.4) => (await page.run(s), await wait(350)),
    hit = async (i) => {
      await page.eval((i) => (pad(true), (G.buttons[i].pressed = true)), i);
      await page.run(0.05);
      await page.eval((i) => (G.buttons[i].pressed = false), i);
      await page.run(0.05);
      await page.eval(() => pad(false));
      await settle();
    },
    esc = async () => (await page.key('Escape'), await settle()),
    click = async (t) => (await page.eval((t) => [...document.querySelectorAll('#ui button')].reverse().find((q) => q.offsetParent && (q.textContent.trim() === t || (t[0] === '.' && q.matches(t))))?.click(), t), await settle()),
    back = { mouse: () => click('.goback'), esc, pad: () => hit(1) },
    say = async (t) => console.log(t.padEnd(26), await now());
  if (part === 'pages') {
    const ways = Object.keys(back);
    let i = 0;
    for (const [name, o, more] of [['box'], ['bench'], ['cup'], ['online'], ['tour', { page: 'me' }], ['start', { change: true }], ['shop'], ['tour']]) {
      const how = ways[i++ % 3];
      await page.play(name, o);
      await settle(name === 'shop' ? 4 : 1);
      await say(name);
      await back[how]();
      await settle(name === 'shop' ? 3 : 1);
      await say('  ' + how);
    }
    await page.play('roam', { at: 'home' });
    await settle(1);
    await esc();
    await say('menu');
    for (const t of ['Settings', 'Battle']) for (const how of ['mouse', 'pad']) await click(t), await say(' ' + t), await back[how](), await say('  ' + how);
    await click('Settings');
    await click('Profile');
    await click('Erase');
    await say(' erase?');
    await esc();
    await say('  esc');
    await esc();
    await esc();
    await say('  twice more: walking');
    await page.key('Tab');
    await settle();
    await say('Tab without a room');
    await click('Ranked & rooms');
    await settle(1);
    await say(' Online');
    return;
  }
  await page.play('battle');
  await page.run(3);
  await esc();
  await say('pause');
  await page.key('ArrowDown');
  await page.key('ArrowDown');
  await say(' down twice');
  await click('Settings');
  await say(' settings');
  await page.key('ArrowRight'), await settle();
  await say(' right');
  await page.key('ArrowLeft'), await settle(), await say(' left');
  await page.eval(() => document.querySelector('.sets input[type=range]').focus());
  for (let i = 0; i < 3; i++) await page.key('ArrowLeft');
  await page.run(0.2);
  console.log('sound is', await page.eval(() => rip.save.data.settings.sound));
  await shot('ways-slider');
  await esc();
  await say(' esc');
  await esc();
  await say(' esc: on with it');
  await hit(9);
  await say('start');
  await hit(9);
  await say(' start: on with it');
  await hit(9), await hit(13), await say('start, down');
  await hit(1);
  await say(' B: on with it');
  await esc(), await click('How to play'), await settle(1), await say('how to play');
  await esc(), await say(' pause'), await click('Skip practice'), await settle(1), await say(' skipped');
  await esc(), await click('Leave'), await settle(1), await say('left');
};
