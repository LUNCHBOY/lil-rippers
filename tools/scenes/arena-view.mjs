// A battle at the bowl of a place, seen from every camera the battle has.   PLACES=orem,timp   SHOTS=battle,all   ME=0,1
export default async ({ page, shot, log, wait }) => {
  const E = process.env,
    ids = (E.PLACES || 'orem').split(','),
    names = (E.SHOTS || 'launch,battle,wide,sudden,finish,all').split(','),
    mes = (E.ME || '0').split(',').map(Number);
  await page.play('title');
  for (const id of ids) {
    const t0 = Date.now();
    for (const me of mes) {
      await page.eval(
        async (id, me) => {
          const { SAMPLES } = await import('/js/rip/words.js'),
            { Local } = await import('/js/rip/sim/local.js'),
            { Bot } = await import('/js/rip/cup/bot.js'),
            { specOf } = await import('/js/rip/parts/catalogue.js'),
            { PLACE } = await import('/js/rip/tour/cities.js'),
            seats = ['p01', 'p13'].map((person, i) => ({ person, cord: 'string', ripper: { ...SAMPLES[i], bond: 60 } })),
            arena = PLACE[id]?.arena || 'round',
            session = new Local({ arena, seed: 4, specs: seats.map((s) => specOf(s.ripper, s)), me: [], bots: [0, 1].map((seat) => new Bot({ seat, seed: 4 + seat, skill: 0.75 })) });
          await rip.go('battle', { at: id, seats, session, me, onEnd() {} });
          window.AF = session.battle;
        },
        id,
        me,
      );
      await page.eval(`(async()=>{ for (let k=0;k<900 && !(AF.phase===2 && AF.bag.fightT>=90);k++){ rip.step(1/60); if(k%30===29) await new Promise(r=>setTimeout(r)); } })()`);
      for (const n of names) {
        await page.eval((n) => {
          const c = rip.screen.now.cam;
          c.shot(n, { seat: 0, x: 0.3, z: -0.8, tall: 1.7 }, true);
          c.shot = () => {};
        }, n);
        await page.run(0.15);
        await shot(`${id}-${me}-${n}`);
        await page.eval(() => delete rip.screen.now.cam.shot);
      }
    }
    log(id, ((Date.now() - t0) / 1000).toFixed(0), 's', JSON.stringify(page.errors.slice(0, 2)));
  }
};
