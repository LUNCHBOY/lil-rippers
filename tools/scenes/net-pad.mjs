// Everything of a room with a (made-up) controller only: pick the arena, then a cup, and other parts between two rounds.
// Prints where the focus is after every press, saves previews/net/pad-*.jpg
export default async ({ page, shot, wait, log }) => {
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await page.play('title');
  await page.eval(async () => {
    const { save } = await import('/js/rip/ui/deps.js'),
      { SAMPLES } = await import('/js/rip/words.js');
    rip.save = null;
    save().first('p02', { ...SAMPLES[0], name: 'Pickle' });
    const o = rip.save.data.owned;
    for (const [s, l] of [['tip', ['cone', 'flat', 'rubber']], ['crown', ['petal', 'ring']], ['weight', ['cog']]]) for (const p of l) o[s][p] = 1; // prettier-ignore
    sessionStorage.clear();
    window.pad = { index: 0, id: 'made up', connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; // prettier-ignore
    rip.pads = () => [pad];
  });
  const at = () =>
      page.eval(() => {
        const e = document.activeElement;
        return (e.getAttribute('aria-label') || e.textContent || e.tagName).trim().slice(0, 40);
      }),
    B = { A: 0, B: 1, RB: 5, up: 12, down: 13, left: 14, right: 15 },
    press = async (...l) => {
      const way = [];
      for (const k of l) {
        await page.eval(`pad.buttons[${B[k]}].pressed = true`);
        await page.run(0.05);
        await page.eval(`pad.buttons[${B[k]}].pressed = false`);
        await page.run(0.1);
        await wait(90);
        way.push(`${k} -> ${await at()}`);
      }
      log(way.join('   '));
    };
  await page.play('online');
  await page.run(0.5);
  log('door:', await at());
  await press('A');
  await page.until(`document.querySelector('.ncode')`);
  await page.eval(async () => {
    const { current } = await import('/js/rip/net/screen.js'),
      { Room } = await import('/js/rip/net/room.js'),
      { BadNet } = await import('/js/net/transport.js'),
      { rival } = await import('/js/rip/cup/rivals.js'),
      air = new BadNet({ ping: 24, jitter: 6 }),
      [a, b] = air.pair();
    window.room = current();
    window.guest = new Room({ me: { ...rival('p05', 'alley'), name: 'Nils' }, print: room.print });
    room.link(b);
    guest.link(a);
    setInterval(() => (air.pump(), guest.tick()), 15);
  });
  await wait(900);
  // ---- the arena
  log('room:', await at());
  await press('up', 'up', 'up');
  for (let i = 0; i < 6 && !(await at()).startsWith('Battle on'); i++) await press('right');
  await press('A', 'right', 'right', 'down');
  await page.run(0.3);
  await shot('pad-land');
  await press('A');
  log('picked', await page.eval(`room.doc.arena + ', the guest sees ' + guest.arena`));
  await press('A', 'B');
  log('B closes it, still', await page.eval('room.doc.arena'));
  // ---- a cup, its first round won without a battle
  await page.eval(`room.choose({ mode: 'cup' }), guest.set({ ready: true })`);
  await wait(400);
  await page.eval(`window.go = rip.go, rip.go = async () => {}, room.start()`);
  await wait(500);
  await page.eval(() => {
    for (const m of room.doc.matches) {
      const w = m.seats.findIndex((s) => s.who);
      for (const s of m.seats) if (s.who) room.report(s.who, { m: m.id, winner: w, points: [w ? 0 : 3, w ? 3 : 0], hash: 1 }); // prettier-ignore
    }
  });
  await wait(300);
  await page.eval(`room.stop(), guest.stop()`);
  await page.until(`room.swap?.go`, 20000);
  await page.run(2.5);
  await shot('swap-board');
  log('board:', await at(), await page.eval(`room.swap.left.toFixed(1)`));
  for (let i = 0; i < 4 && (await at()) !== 'Parts'; i++) await press('right');
  await press('A', 'down', 'right', 'right');
  await page.run(0.3);
  await shot('swap-parts');
  await press('A');
  const wear = `JSON.stringify([room.wear(1).tip, guest.wear(1).tip, rip.save.active().tip])`;
  log('tip here, there, in the box:', await page.eval(wear));
  await press('RB', 'RB', 'down', 'right', 'right', 'A');
  await page.run(0.3);
  await shot('swap-fit');
  log(await page.eval(`JSON.stringify([room.wear(1), guest.wear(1)])`), 'left', await page.eval(`room.swap.left.toFixed(1)`)); // prettier-ignore
  await page.eval(`room.fit('tip', 'wheel')`);
  await page.run(0.2);
  await shot('swap-no');
  for (let i = 0; i < 6 && (await at()) !== 'Ready'; i++) await press(i % 2 ? 'left' : 'down');
  await press('A');
  log('ready', await page.eval(`room.who(1).ready`), 'focus on', await at());
  await page.eval(`guest.set({ ready: true })`);
  await wait(500);
  log('started', await page.eval(`JSON.stringify([room.playing, guest.playing, room.swap, room.arena, guest.arena])`));
};
