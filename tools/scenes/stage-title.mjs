// One big thing at a time: the arena's name and a face that cuts in never share the picture.   -> previews/stage/title.jpg
//   1 the name stands   2 the first face of a real battle   3 a strip forced in while the name still stands, the very first picture of it
import fs from 'node:fs';
const E = process.env;
export default async ({ page, log }) => {
  await page.play('title');
  const shots = [],
    take = async (said) => {
      const r = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
      shots.push([r.data, said]);
      log(said);
    },
    open = () =>
      page.eval(async (seed) => {
        const { Bot } = await import('/js/rip/cup/bot.js');
        await rip.go('battle', {
          seats: [{ person: 'p01' }, { person: 'p13' }],
          me: 0,
          seed,
          arena: 'round',
          onEnd() {},
        });
        const s = (window.s = rip.screen.now);
        s.session.bots = {
          0: new Bot({ seat: 0, seed, skill: 0.9 }),
          1: new Bot({ seat: 1, seed: seed + 1, skill: 0.9 }),
        };
        window.sign = () => {
          const g = document.querySelector('.bt .gnd');
          return g ? (g.classList.contains('on') ? 'stands' : 'fades') : 'gone';
        };
      }, +E.SEED || 5);
  await open();
  await page.run(0.6);
  await take(await page.eval(() => 'name ' + sign()));
  await take(
    await page.eval(() => {
      const b = s.session.battle;
      let n = 36,
        both = 0;
      while (!s.cam.quiet && n < 1500) rip.step(1 / 60), n++;
      const at = `${(n / 60).toFixed(2)} s, phase ${b.phase}, ${b.phaseT} ticks into it`;
      for (let i = 0; i < 12; i++) rip.step(1 / 60), (both += s.cam.quiet && sign() !== 'gone');
      return `first face at ${at}: name ${sign()}`;
    }),
  );
  await open();
  await page.run(0.6);
  await take(
    await page.eval(() => {
      const was = sign();
      s.fx.on({ type: 'shout', seat: 0, move: 'swap', tick: 1, key: 'x', first: true });
      let n = 0;
      while (!s.cam.quiet && n < 60) rip.step(1 / 60), n++;
      const at = sign();
      for (let i = 0; i < 16; i++) rip.step(1 / 60);
      return `strip forced while the name ${was}: name ${at} in its first picture (${n} frames)`;
    }),
  );
  await page.eval(async (list) => {
    const c = (window.sheet = document.createElement('canvas'));
    c.width = 1280;
    c.height = 720 * list.length;
    const g = c.getContext('2d');
    g.font = 'bold 22px sans-serif';
    for (let i = 0; i < list.length; i++) {
      const m = new Image();
      m.src = 'data:image/jpeg;base64,' + list[i][0];
      await m.decode();
      g.drawImage(m, 0, i * 720);
      g.fillStyle = '#1e1b45';
      g.fillText(list[i][1], 12, i * 720 + 705);
    }
  }, shots);
  fs.writeFileSync('previews/stage/title.jpg', Buffer.from(await page.eval(() => sheet.toDataURL('image/jpeg', 0.88).split(',')[1]), 'base64')); // prettier-ignore
};
