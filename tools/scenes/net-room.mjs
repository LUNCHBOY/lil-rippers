// The online page: the door, a wrong code, a new room, a full one, a cup.   ONLY=door,room,full,land,cup
// The other seven are rooms without a picture, in the same page.
const only = (process.env.ONLY || 'door,room,full,land,cup').split(',');
export default async ({ page, shot, wait }) => {
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await page.play('title');
  await page.eval(async () => {
    const { save } = await import('/js/rip/ui/deps.js'),
      { SAMPLES } = await import('/js/rip/words.js');
    rip.save = null;
    save().first('p02', { ...SAMPLES[0], name: 'Pickle' });
    sessionStorage.clear();
  });
  const look = async (name, s = 0.8) => {
    await page.run(s);
    await wait(500);
    await page.run(0.3);
    await shot(name);
  };
  await page.play('online');
  if (only.includes('door')) {
    await look('door', 1.2);
    await page.eval(() => {
      const i = document.querySelector('.code input');
      i.focus();
      i.value = 'BDK';
      i.dispatchEvent(new Event('input'));
    });
    await look('door-typing');
    await page.eval(() => {
      const i = document.querySelector('.code input');
      i.value = 'BDKW';
      i.dispatchEvent(new Event('input'));
    });
    await page.until(`document.querySelector('.nwhy')`);
    await look('door-wrong');
  }
  await page.eval(`document.querySelector('[data-k=open]').click()`);
  await page.until(`document.querySelector('.ncode')`);
  if (only.includes('room')) await look('room-alone', 1.2);
  await page.eval(async () => {
    const { current } = await import('/js/rip/net/screen.js'),
      { Room } = await import('/js/rip/net/room.js'),
      { BadNet } = await import('/js/net/transport.js'),
      { rival, RIVALS } = await import('/js/rip/cup/rivals.js'),
      air = new BadNet({ ping: 24, jitter: 6 });
    window.room = current();
    window.guests = [];
    window.guest = (i, name) => {
      const r = RIVALS[i],
        s = rival(r.id, 'alley'),
        [a, b] = air.pair(i === 5 ? { ping: 190 } : undefined),
        g = new Room({ me: { ...s, name }, print: room.print });
      room.link(b);
      g.link(a);
      g.wire = a;
      guests.push(g);
    };
    setInterval(() => (air.pump(), guests.forEach((g) => g.gone || g.tick())), 15);
  });
  if (only.includes('full')) {
    await page.eval(`guest(3, 'Nils')`);
    await wait(700);
    await look('room-two');
    await page.eval(`['Anna', '', 'Tomás', 'Bo', 'Magdalena', 'Kit'].forEach((n, i) => guest(i + 4, n))`);
    await wait(2500);
    await page.eval(`guests.slice(0, 4).forEach((g) => g.set({ ready: true }))`);
    await wait(4500);
    await look('room-full', 1.6);
    await page.eval(`guests[5].gone = true, guests[5].wire.stuck = true`);
    await wait(4600);
    await look('room-away');
    await page.eval(`document.querySelector('[data-k=p2]').click()`);
    await look('room-person', 0.3);
    await page.eval(`document.querySelector('.nask').lastChild.click()`);
  }
  if (only.includes('land')) {
    if (!only.includes('full')) await page.eval(`guest(3, 'Nils')`);
    await wait(700);
    await page.eval(`{ const b = document.querySelector('[data-k=land]'); b.focus(); b.click(); }`);
    await look('land-pick', 0.4);
    await page.eval(`document.querySelectorAll('.nground')[6].click()`);
    await wait(300);
    const has = await page.eval(`[room.arena, ...guests.map((g) => g.arena)].join()`);
    console.log('everybody sees', has, '· focus on', await page.eval(`document.activeElement?.dataset?.k`));
    await look('land-host');
    // the same page as a guest sees it
    await page.eval(`Object.defineProperty(room, 'hosting', { get: () => false, configurable: true })`);
    await page.eval(`room.say('note', { what: 'joined', name: 'Nils' })`);
    await look('land-guest', 0.3);
    await page.eval(`delete room.hosting`);
  }
  if (only.includes('cup')) {
    if (!only.includes('full')) await page.eval(`[3, 4, 5, 6].forEach((i) => guest(i, ''))`);
    await wait(1200);
    await page.eval(`room.choose({ mode: 'cup' })`);
    await look('room-cup');
    await page.eval(`guests.forEach((g) => g.set({ ready: true }))`);
    await wait(1200);
    // the battle would take the screen: here only the board is wanted
    await page.eval(`window.go = rip.go, rip.go = async () => {}, room.start()`);
    await wait(600);
    await look('cup-on', 1.5);
  }
};
