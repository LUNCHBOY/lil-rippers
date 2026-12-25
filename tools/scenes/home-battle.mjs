// A battle in the living room, a few stills in each arena: are bowl and rippers the clearest thing in the picture?
//   ARENAS=soup,track,hill   T=1.5,4,9 (seconds)   ME=0|1   whose side
export default async ({ page, shot, log }) => {
  const E = process.env;
  await page.play('title');
  const all = await page.eval(async () =>
    Object.keys((await import('/js/rip/sim/arenas.js').catch(() => ({}))).ARENAS || {}),
  );
  log('arenas', all.join(' '));
  for (const arena of (E.ARENAS || 'bowl,track,hill').split(',')) {
    await page.eval(async ([arena, me]) => {
      const { Local } = await import('/js/rip/sim/local.js'),
        { Bot } = await import('/js/rip/cup/bot.js'),
        { specOf } = await import('/js/rip/parts/catalogue.js'),
        { SAMPLES } = await import('/js/rip/words.js'),
        { shoutOf, whole } = await import('/js/rip/stage/who.js');
      const seats = ['p01', 'p13'].map((person, i) => ({ person, cord: 'string', ripper: { ...SAMPLES[i], bond: 60 } })),
        session = new Local({ seed: 7, arena, specs: seats.map((s) => specOf(s.ripper, { ...s, person: shoutOf(whole(s.person)) })), me: [], bots: [0, 1].map((seat) => new Bot({ seat, seed: 7 + seat, skill: 0.75 })) });
      await rip.go('battle', { seats, session, me, seed: 7, onEnd() {} });
    }, [arena, +(E.ME || 0)]); // prettier-ignore
    let t = 0;
    for (const k of (E.T || '1.5,4,9').split(',')) {
      await page.run(+k - t);
      t = +k;
      await shot(`battle-${arena}-${k}`);
    }
  }
};
