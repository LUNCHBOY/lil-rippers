// Real battles between two computer players on each arena, as the battle screen shows them. One sheet: a row for each arena, five moments.
//   ONLY=hill,twin   SEED=4   GEAR='[{"tip":"wheel"},{"tip":"cone"}]'   AT=1.2,2.4,3.6,5,6.4 (seconds of the first fight)   PICS=1: the third moment large as well
//   node tools/look.mjs tools/scenes/arena-fight.mjs --out previews/arena
export default async ({ page, shot, log, size: [W, H] }) => {
  const E = process.env,
    only = (E.ONLY || 'round,deep,hill,gaps,track,twin').split(','),
    at = (E.AT || '1.2,2.4,3.6,5,6.4').split(',').map(Number),
    cell = 420,
    high = Math.round((cell * H) / W),
    seed = +E.SEED || 4,
    gear = JSON.parse(E.GEAR || '[{},{}]');
  await page.play('title');
  await page.eval(
    async (w, h) => {
      const { SAMPLES } = await import('/js/rip/words.js');
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      window.AF = { SAMPLES, c, g: c.getContext('2d') };
    },
    cell * at.length,
    high * only.length,
  );
  for (const [row, arena] of only.entries()) {
    await page.eval(
      async ({ arena, seed, gear }) => {
        const { Local } = await import('/js/rip/sim/local.js'),
          { Bot } = await import('/js/rip/cup/bot.js'),
          { specOf } = await import('/js/rip/parts/catalogue.js'),
          seats = ['p01', 'p13'].map((person, i) => ({ person, cord: 'string', ripper: { ...AF.SAMPLES[i], ...gear[i], bond: 60 } })), // prettier-ignore
          session = new Local({ arena, seed, specs: seats.map((s) => specOf(s.ripper, s)), me: [], bots: [0, 1].map((seat) => new Bot({ seat, seed: seed + seat, skill: 0.75 })) }); // prettier-ignore
        await rip.go('battle', { seats, session, me: 0, onEnd() {} });
        AF.b = session.battle;
      },
      { arena, seed, gear },
    );
    for (const [i, t] of at.entries()) {
      // to the next moment with nothing stopped
      const said = await page.eval((t) => {
        const b = AF.b;
        for (let k = 0; k < 1500 && !(b.phase >= 3 || (b.phase === 2 && b.bag.fightT >= t * 60 && !b.freeze)); k++) rip.step(1 / 60); // prettier-ignore
        for (let k = 0; k < 6; k++) rip.step(1 / 60);
        return `${b.arena} ${(b.bag.fightT / 60).toFixed(1)}`;
      }, t);
      const r = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 85, clip: { x: 0, y: 0, width: W, height: H, scale: cell / W } }); // prettier-ignore
      await page.eval(
        async (d, x, y, w, h, said) => {
          const m = new Image();
          m.src = 'data:image/jpeg;base64,' + d;
          await m.decode();
          AF.g.drawImage(m, x, y, w, h);
          AF.g.font = 'bold 14px sans-serif';
          AF.g.fillStyle = '#fff';
          AF.g.fillText(said, x + 6, y + 16);
        },
        r.data, i * cell, row * high, cell, high, said,
      ); // prettier-ignore
      if (E.PICS && i === 2) await shot('fight-' + arena);
    }
    log(arena);
  }
  await page.eval(() => {
    AF.c.style.cssText =
      'position:fixed;left:0;top:0;z-index:999;width:100vw;height:100vh;object-fit:contain;background:#000';
  });
  const data = await page.eval(() => AF.c.toDataURL('image/jpeg', 0.88).split(',')[1]);
  const fs = await import('node:fs');
  fs.mkdirSync('previews/arena', { recursive: true });
  fs.writeFileSync(`previews/arena/${E.NAME || 'fights'}.jpg`, Buffer.from(data, 'base64'));
  log('saved previews/arena/' + (E.NAME || 'fights') + '.jpg');
};
