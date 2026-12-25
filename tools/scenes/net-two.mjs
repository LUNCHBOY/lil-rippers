// Two whole games in one browser, a real connection between them: one opens a room, the other types the code, they battle, one is gone for
// a while, and both must say the same at the end. The second one is a frame on top of the first.
export default async ({ page, shot, wait, log }) => {
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await page.until('window.rip?.ready');
  const mine = async (who, i) => {
    const { save } = await import('/js/rip/ui/deps.js'),
      { SAMPLES } = await import('/js/rip/words.js'),
      { current } = await import('/js/rip/net/screen.js');
    rip.save = null;
    save().first(who, { ...SAMPLES[i] });
    window.room = current;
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
  const B = (code) => page.eval(`(document.querySelector('#other').contentWindow.eval(${JSON.stringify(code)}))`),
    untilB = (code, ms) =>
      page.until(`document.querySelector('#other').contentWindow.eval(${JSON.stringify(code)})`, ms);
  await B(`(${mine})('p05', 1)`);
  await page.eval(`document.querySelector('[data-k=open]').click()`);
  await page.until(`document.querySelector('.ncode')`);
  const code = await page.eval('room().code');
  await B(`{const i=document.querySelector('.code input');i.value='${code}';i.dispatchEvent(new Event('input'))}`);
  await untilB(`document.querySelector('.ncode')`);
  // the host picks what to battle on
  await page.eval(`document.querySelector('[data-k=land]').click()`);
  await page.eval(`document.querySelectorAll('.nground')[3].click()`);
  await wait(1500);
  log(
    'before the start',
    await page.eval('room().arena'),
    await B(`room().arena + ' ' + document.querySelector('.nland b').textContent`),
  );
  await shot('two-room');
  await B(`document.querySelector('[data-k=go]').click()`);
  await page.until(`!document.querySelector('[data-k=go]').disabled`);
  await page.eval(`document.querySelector('[data-k=go]').click()`);
  await page.until(`rip.name === 'battle' && room().game?.session.battle.phase === 2`, 40000);
  // presses on both sides, as two people would
  const press = `window.hit = setInterval(() => { for (const [t, c] of [['keydown','Space'],['keyup','Space'],['keydown', Math.random()<.5?'KeyA':'KeyD'],['keyup','KeyA'],['keyup','KeyD']]) dispatchEvent(new KeyboardEvent(t,{code:c,bubbles:true})) }, 420)`;
  await page.eval(press);
  await B(press);
  await wait(3000);
  await shot('two-battle');
  const how = `(() => { const s = room().game?.session; return s && JSON.stringify({ arena: s.battle.arena, tick: s.cur, sure: s.sure, phase: s.battle.phase, ping: Math.round(s.ping), depth: s.depth, desync: s.stats.desync, again: s.stats.rolls, points: s.points, wires: room().wires.size }) })()`;
  log('A', await page.eval(how));
  log('B', await B(how));
  // B stands still: its page does nothing for some seconds
  await B(
    `rip.hold = true, window.tick = room().tick, room().tick = () => {}, window.pack = room().game.session.packet, room().game.session.packet = () => {}`,
  );
  await wait(3500);
  await shot('two-waiting');
  await B(`rip.hold = false, room().tick = tick, room().game.session.packet = pack`);
  await page.until(`rip.name !== 'battle' || room().game?.session.over`, 90000);
  await wait(3500);
  await shot('two-end');
  const end = `JSON.stringify(room().doc.matches.map((m) => [m.id, m.on, m.winner, m.points])) + (room().game?.session.winner) + ' coins ' + rip.save.data.coins + ' desync ' + room().game?.session.stats.desync`;
  log('A', await page.eval(end));
  log('B', await B(end));
};
